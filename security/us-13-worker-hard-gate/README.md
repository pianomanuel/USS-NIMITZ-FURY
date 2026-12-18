# US-13 · Server-side Worker hard gate (dev only)

Server-side replacement for relying on client-side `gate.js` for the private Listen room.
Nothing here is deployed. `wrangler.toml` targets a **new dev Worker** `uss-nimitz-fury-gate-dev`
on workers.dev only: no routes, no custom domains, no `pianomanuel.com`.

## What it enforces
- `POST /gate/unlock` with `{ user_id, passcode }`:
  - passcode compared with Worker secret `TTS_ROOM_PASSCODE` using a constant-time comparison
    (HMAC both sides, then timing-safe compare);
  - D1 lookup in `gate_users`: user must exist, `role` in (owner, captain, adult), `age_verified = 1`;
  - on success issues `__Host-nf_gate`, an HMAC-SHA256 signed cookie (`HttpOnly; Secure; SameSite=Strict`, 30 min TTL).
- `POST /gate/logout` clears the cookie. `GET /gate/session` reports session state. `GET /gate/health` reports config state only.
- Protected paths (`/listen`, `/listen/*`, `/pages100/*`, `/tts-room/*`, and any audio file extension):
  - no/invalid/expired session -> **401**; valid session but user missing, role not allowed, or `age_verified != 1` -> **403**;
  - D1 is re-checked on every request, so a revoked flag applies immediately;
  - all denials use `Cache-Control: no-store` and a generic body that reveals nothing.
- Public E-rated paths pass through to the `ASSETS` binding unchanged.
- Fails closed if `TTS_ROOM_PASSCODE`, `SESSION_HMAC_KEY` (>= 32 chars) or `DB` is missing.

## Secrets (never stored in code, files, or docs)
```
npx wrangler secret put TTS_ROOM_PASSCODE --name uss-nimitz-fury-gate-dev
npx wrangler secret put SESSION_HMAC_KEY  --name uss-nimitz-fury-gate-dev
```

## D1 migration
`migrations/0001_gate_users.sql` is idempotent (`CREATE TABLE IF NOT EXISTS`) and adds only the new
`gate_users` table. It does not drop or alter existing tables and seeds no rows. **Not applied** to remote D1.

## Tests
```
npm test
```

## Known limits before any prod cutover
- `pianomanuel.com` is served by GitHub Pages, which cannot run Worker code. A server-side gate on the
  live domain needs the hostname proxied through Cloudflare with a Worker route, which is a DNS/prod change
  and needs Robert's explicit confirmation.
- The audio host is a separate Pages project; direct audio URLs there bypass this Worker until that host is
  also routed through the gate (US-13 residual audio-edge risk).
- `PRIVATE_ASSETS` (private content origin) is intentionally unbound; authorized requests get 404 until a
  private origin is chosen.
