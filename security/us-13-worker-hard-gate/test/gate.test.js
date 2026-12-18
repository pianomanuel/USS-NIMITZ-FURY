// Local tests for the US-13 server-side hard gate. No network, no real secrets.
// Test secrets are random per run and never printed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import worker, { isProtectedPath, constantTimeEqual } from "../src/index.js";

const MIGRATION = readFileSync(new URL("../migrations/0001_gate_users.sql", import.meta.url), "utf8");
const TEST_PASSCODE = randomBytes(12).toString("hex");
const TEST_HMAC = randomBytes(32).toString("hex");
const PROTECTED_MARKER = "PROTECTED-BODY-MARKER-" + randomBytes(4).toString("hex");

function d1(db) {
  return {
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...a) { args = a; return stmt; },
        async first() { return db.prepare(sql).get(...args) ?? null; },
        async run() { return db.prepare(sql).run(...args); },
        async all() { return { results: db.prepare(sql).all(...args) }; },
      };
      return stmt;
    },
  };
}

function setup({ bindPrivate = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE existing_keep (id INTEGER PRIMARY KEY, v TEXT); INSERT INTO existing_keep (v) VALUES ('keep');");
  db.exec(MIGRATION);
  db.exec(MIGRATION); // idempotent: second run must not fail
  const ins = db.prepare("INSERT INTO gate_users (user_id, role, age_verified) VALUES (?, ?, ?)");
  ins.run("user-verified", "owner", 1);
  ins.run("user-unverified", "adult", 0);
  ins.run("user-badrole", "member", 1);
  const calls = [];
  const env = {
    DB: d1(db),
    TTS_ROOM_PASSCODE: TEST_PASSCODE,
    SESSION_HMAC_KEY: TEST_HMAC,
    ASSETS: { async fetch(req) { calls.push("public"); return new Response("PUBLIC-PAGE " + new URL(req.url).pathname, { status: 200 }); } },
  };
  if (bindPrivate) env.PRIVATE_ASSETS = { async fetch() { calls.push("private"); return new Response(PROTECTED_MARKER, { status: 200 }); } };
  return { db, env, calls };
}

const ORIGIN = "https://gate-dev.example";
const req = (path, init = {}) => new Request(ORIGIN + path, init);
const unlock = (env, body, headers = {}) =>
  worker.fetch(req("/gate/unlock", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) }), env);
const cookieFrom = (res) => (res.headers.get("Set-Cookie") || "").split(";")[0];

test("unauthenticated request to protected route -> 401, zero protected body leaked", async () => {
  const { env, calls } = setup();
  for (const p of ["/listen/", "/listen/index.html", "/listen", "/pages100/pages/listen-01.html", "/tts-room/"]) {
    const res = await worker.fetch(req(p), env);
    assert.equal(res.status, 401, p);
    assert.match(res.headers.get("Cache-Control"), /no-store/);
    const body = await res.text();
    assert.ok(!body.includes(PROTECTED_MARKER), "protected body leaked on " + p);
  }
  assert.ok(!calls.includes("private"), "private origin must not be called");
});

test("audio file request without session -> 401 (no direct audio bypass)", async () => {
  const { env, calls } = setup();
  const res = await worker.fetch(req("/media/clip.mp3"), env);
  assert.equal(res.status, 401);
  assert.ok(!calls.includes("public"));
});

test("authenticated user with age_verified = 0 -> 403", async () => {
  const { env } = setup();
  const u = await unlock(env, { user_id: "user-unverified", passcode: TEST_PASSCODE });
  assert.equal(u.status, 403);
  assert.equal(u.headers.get("Set-Cookie"), null);
  // Even with a hand-made valid session for that user, D1 re-check denies.
  const ok = await unlock(env, { user_id: "user-verified", passcode: TEST_PASSCODE });
  // simulate: user verified at unlock, then flag revoked
  const cookie = cookieFrom(ok);
  env.DB.prepare; // no-op
  const { db, env: env2 } = setup();
  const ok2 = await unlock(env2, { user_id: "user-verified", passcode: TEST_PASSCODE });
  db.prepare("UPDATE gate_users SET age_verified = 0 WHERE user_id = 'user-verified'").run();
  const res = await worker.fetch(req("/listen/", { headers: { Cookie: cookieFrom(ok2) } }), env2);
  assert.equal(res.status, 403);
  assert.ok(!(await res.text()).includes(PROTECTED_MARKER));
  assert.ok(cookie.length > 0);
});

test("user with disallowed role -> 403", async () => {
  const { env } = setup();
  const u = await unlock(env, { user_id: "user-badrole", passcode: TEST_PASSCODE });
  assert.equal(u.status, 403);
});

test("unknown user with correct passcode -> 403", async () => {
  const { env } = setup();
  const u = await unlock(env, { user_id: "nobody", passcode: TEST_PASSCODE });
  assert.equal(u.status, 403);
});

test("wrong passcode -> 401, no cookie", async () => {
  const { env } = setup();
  const u = await unlock(env, { user_id: "user-verified", passcode: TEST_PASSCODE + "x" });
  assert.equal(u.status, 401);
  assert.equal(u.headers.get("Set-Cookie"), null);
});

test("valid passcode + verified user -> 200 with HttpOnly; Secure; SameSite=Strict cookie, then protected 200", async () => {
  const { env } = setup();
  const u = await unlock(env, { user_id: "user-verified", passcode: TEST_PASSCODE });
  assert.equal(u.status, 200);
  const sc = u.headers.get("Set-Cookie");
  assert.match(sc, /HttpOnly/);
  assert.match(sc, /Secure/);
  assert.match(sc, /SameSite=Strict/);
  assert.match(sc, /Max-Age=1800/);
  const res = await worker.fetch(req("/listen/", { headers: { Cookie: cookieFrom(u) } }), env);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), PROTECTED_MARKER);
  assert.match(res.headers.get("Cache-Control"), /no-store/);
  assert.match(res.headers.get("X-Robots-Tag"), /noindex/);
});

test("authorized but no private origin bound (dev default) -> 404, nothing leaked", async () => {
  const { env } = setup({ bindPrivate: false });
  const u = await unlock(env, { user_id: "user-verified", passcode: TEST_PASSCODE });
  const res = await worker.fetch(req("/listen/", { headers: { Cookie: cookieFrom(u) } }), env);
  assert.equal(res.status, 404);
});

test("tampered session cookie -> 401", async () => {
  const { env } = setup();
  const u = await unlock(env, { user_id: "user-verified", passcode: TEST_PASSCODE });
  const c = cookieFrom(u);
  const tampered = c.slice(0, -2) + (c.endsWith("AA") ? "BB" : "AA");
  const res = await worker.fetch(req("/listen/", { headers: { Cookie: tampered } }), env);
  assert.equal(res.status, 401);
});

test("logout clears cookie; cleared cookie cannot open protected route", async () => {
  const { env } = setup();
  const out = await worker.fetch(req("/gate/logout", { method: "POST" }), env);
  assert.equal(out.status, 200);
  assert.match(out.headers.get("Set-Cookie"), /Max-Age=0/);
  assert.match(out.headers.get("Set-Cookie"), /HttpOnly/);
  const res = await worker.fetch(req("/listen/", { headers: { Cookie: "__Host-nf_gate=" } }), env);
  assert.equal(res.status, 401);
});

test("public E-rated route -> unaffected", async () => {
  const { env, calls } = setup();
  for (const p of ["/", "/index.html", "/resume.html", "/about/"]) {
    const res = await worker.fetch(req(p), env);
    assert.equal(res.status, 200, p);
    assert.equal(await res.text(), "PUBLIC-PAGE " + p);
    assert.equal(res.headers.get("Set-Cookie"), null);
  }
  assert.ok(!calls.includes("private"));
});

test("fails closed when secrets are missing", async () => {
  const { env } = setup();
  delete env.TTS_ROOM_PASSCODE;
  const u = await unlock(env, { user_id: "user-verified", passcode: "anything" });
  assert.equal(u.status, 403);
  const res = await worker.fetch(req("/listen/"), env);
  assert.equal(res.status, 403);
});

test("cross-origin unlock rejected", async () => {
  const { env } = setup();
  const u = await unlock(env, { user_id: "user-verified", passcode: TEST_PASSCODE }, { Origin: "https://evil.example" });
  assert.equal(u.status, 403);
});

test("path normalization: encoded and doubled-slash protected paths are gated", async () => {
  assert.equal(isProtectedPath("/%6Cisten/x"), true);
  assert.equal(isProtectedPath("//listen//x"), true);
  assert.equal(isProtectedPath("/LISTEN/"), true);
  assert.equal(isProtectedPath("/listening-guide"), false);
  assert.equal(isProtectedPath("/resume.html"), false);
});

test("constant-time compare matches only equal strings", async () => {
  assert.equal(await constantTimeEqual("abc", "abc", TEST_HMAC), true);
  assert.equal(await constantTimeEqual("abc", "abcd", TEST_HMAC), false);
  assert.equal(await constantTimeEqual("", "a", TEST_HMAC), false);
});

test("migration is idempotent and leaves existing tables untouched", async () => {
  const { db } = setup();
  db.exec(MIGRATION);
  const row = db.prepare("SELECT v FROM existing_keep").get();
  assert.equal(row.v, "keep");
  const cols = db.prepare("PRAGMA table_info(gate_users)").all().map((c) => c.name);
  for (const c of ["user_id", "role", "age_verified"]) assert.ok(cols.includes(c));
});
