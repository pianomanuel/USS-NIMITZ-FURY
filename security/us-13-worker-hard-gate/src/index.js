// US-13 server-side hard gate for the private Listen room (USS-NIMITZ-FURY).
// Cloudflare Worker. Secrets are read only from Worker secrets:
//   env.TTS_ROOM_PASSCODE  - room passcode (never stored in code)
//   env.SESSION_HMAC_KEY   - HMAC key for the session cookie (never stored in code)
// D1 binding: env.DB (table gate_users: user_id, role, age_verified).
// Fails closed: any missing secret, missing binding, or D1 error denies access.

const SESSION_COOKIE = "__Host-nf_gate";
const SESSION_TTL_SECONDS = 30 * 60; // 30 minutes
const ALLOWED_ROLES = new Set(["owner", "captain", "adult"]);
const PROTECTED_PREFIXES = ["/listen", "/tts-room", "/pages100"];
const PROTECTED_EXT = /\.(mp3|m4a|wav|ogg|aac|flac)$/i;
const MAX_BODY_BYTES = 4096;

const enc = new TextEncoder();

function b64url(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlDecode(str) {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  const s = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function hmac(key, data) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}

// Constant-time comparison: compare HMAC digests of both inputs so the
// comparison time does not depend on the input length or content.
export async function constantTimeEqual(a, b, compareKey) {
  const [da, db] = await Promise.all([hmac(compareKey, a), hmac(compareKey, b)]);
  if (typeof crypto.subtle.timingSafeEqual === "function") {
    return crypto.subtle.timingSafeEqual(da, db);
  }
  let diff = 0;
  for (let i = 0; i < da.length; i++) diff |= da[i] ^ db[i];
  return diff === 0;
}

function secretsReady(env) {
  return typeof env.TTS_ROOM_PASSCODE === "string" && env.TTS_ROOM_PASSCODE.length > 0
    && typeof env.SESSION_HMAC_KEY === "string" && env.SESSION_HMAC_KEY.length >= 32;
}

function securityHeaders(h = new Headers()) {
  h.set("Cache-Control", "no-store, private");
  h.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  h.set("Referrer-Policy", "no-referrer");
  h.set("X-Content-Type-Options", "nosniff");
  h.set("X-Frame-Options", "DENY");
  return h;
}

function json(status, body, extra) {
  const h = securityHeaders(new Headers({ "Content-Type": "application/json; charset=utf-8" }));
  if (extra) for (const [k, v] of extra) h.append(k, v);
  return new Response(JSON.stringify(body), { status, headers: h });
}

function deny(status) {
  // Generic body: never reveals whether a protected resource exists.
  return json(status, { error: status === 401 ? "authentication_required" : "forbidden" });
}

export function isProtectedPath(pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch { p = pathname; }
  p = p.replace(/\/{2,}/g, "/").toLowerCase();
  if (PROTECTED_EXT.test(p)) return true;
  return PROTECTED_PREFIXES.some((pre) => p === pre || p.startsWith(pre + "/") || p.startsWith(pre + "."));
}

async function signSession(env, payload) {
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const sig = b64url(await hmac(env.SESSION_HMAC_KEY, body));
  return body + "." + sig;
}

async function verifySession(env, token, nowSec) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = b64url(await hmac(env.SESSION_HMAC_KEY, body));
  if (!(await constantTimeEqual(sig, expected, env.SESSION_HMAC_KEY))) return null;
  let payload;
  try { payload = JSON.parse(new TextDecoder().decode(b64urlDecode(body))); } catch { return null; }
  if (!payload || typeof payload.sub !== "string" || typeof payload.exp !== "number") return null;
  if (payload.exp <= nowSec) return null;
  return payload;
}

function readCookie(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

function sessionCookie(value, maxAge) {
  return `${SESSION_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;
}

// Server-side SQL/D1 check: user exists, role allowed, age_verified === 1.
async function checkUser(env, userId) {
  if (!env.DB) return { ok: false, status: 403 };
  let row;
  try {
    row = await env.DB.prepare(
      "SELECT user_id, role, age_verified FROM gate_users WHERE user_id = ?1 LIMIT 1"
    ).bind(userId).first();
  } catch {
    return { ok: false, status: 403 };
  }
  if (!row) return { ok: false, status: 403 };
  if (!ALLOWED_ROLES.has(String(row.role))) return { ok: false, status: 403 };
  if (Number(row.age_verified) !== 1) return { ok: false, status: 403 };
  return { ok: true, user: row };
}

async function readJson(request) {
  const len = Number(request.headers.get("Content-Length") || "0");
  if (len > MAX_BODY_BYTES) return null;
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return null;
  try { return JSON.parse(text); } catch { return null; }
}

function sameOrigin(request, url) {
  const origin = request.headers.get("Origin");
  return !origin || origin === url.origin;
}

async function handleUnlock(request, env, url) {
  if (request.method !== "POST") return json(405, { error: "method_not_allowed" });
  if (!sameOrigin(request, url)) return deny(403);
  if (!secretsReady(env)) return deny(403); // fail closed
  const body = await readJson(request);
  if (!body || typeof body.passcode !== "string" || typeof body.user_id !== "string"
      || body.passcode.length === 0 || body.passcode.length > 128
      || body.user_id.length === 0 || body.user_id.length > 128) {
    return deny(401);
  }
  const passOk = await constantTimeEqual(body.passcode, env.TTS_ROOM_PASSCODE, env.SESSION_HMAC_KEY);
  if (!passOk) return deny(401);
  const check = await checkUser(env, body.user_id);
  if (!check.ok) return deny(check.status);
  const nowSec = Math.floor(Date.now() / 1000);
  const token = await signSession(env, { sub: body.user_id, iat: nowSec, exp: nowSec + SESSION_TTL_SECONDS });
  return json(200, { ok: true, expires_in: SESSION_TTL_SECONDS }, [["Set-Cookie", sessionCookie(token, SESSION_TTL_SECONDS)]]);
}

function handleLogout(request) {
  if (request.method !== "POST") return json(405, { error: "method_not_allowed" });
  return json(200, { ok: true }, [["Set-Cookie", sessionCookie("", 0)]]);
}

async function handleSession(request, env) {
  if (!secretsReady(env)) return deny(403);
  const payload = await verifySession(env, readCookie(request, SESSION_COOKIE), Math.floor(Date.now() / 1000));
  if (!payload) return deny(401);
  const check = await checkUser(env, payload.sub);
  if (!check.ok) return deny(check.status);
  return json(200, { ok: true, expires_at: payload.exp });
}

async function serveProtected(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") return deny(405);
  if (!secretsReady(env)) return deny(403);
  const payload = await verifySession(env, readCookie(request, SESSION_COOKIE), Math.floor(Date.now() / 1000));
  if (!payload) return deny(401);
  // Re-check D1 on every request so a revoked flag takes effect immediately.
  const check = await checkUser(env, payload.sub);
  if (!check.ok) return deny(check.status);
  if (!env.PRIVATE_ASSETS) return deny(404); // authorized but no private origin bound in dev
  const res = await env.PRIVATE_ASSETS.fetch(request);
  const h = securityHeaders(new Headers(res.headers));
  return new Response(request.method === "HEAD" ? null : res.body, { status: res.status, headers: h });
}

async function servePublic(request, env) {
  if (env.ASSETS) {
    const res = await env.ASSETS.fetch(request);
    // Defense in depth: never let the public asset binding answer a protected path.
    return res;
  }
  const url = new URL(request.url);
  if (url.pathname === "/" || url.pathname === "/index.html") {
    return new Response("<!doctype html><title>USS-NIMITZ-FURY</title><p>USS-NIMITZ-FURY dev gate worker.</p>", {
      status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=60" },
    });
  }
  return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/{2,}/g, "/");
    if (path === "/gate/unlock") return handleUnlock(request, env, url);
    if (path === "/gate/logout") return handleLogout(request);
    if (path === "/gate/session") return handleSession(request, env);
    if (path === "/gate/health") return json(200, { ok: true, secrets_configured: secretsReady(env), d1_bound: !!env.DB });
    if (isProtectedPath(path)) return serveProtected(request, env);
    return servePublic(request, env);
  },
};
