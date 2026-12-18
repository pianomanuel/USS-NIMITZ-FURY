-- US-13 server-side hard gate: idempotent D1 migration (2026-12-17).
-- Adds ONE new table, gate_users. Does not drop, alter, or modify any existing table.
-- Stores no passcode, no secret, and no private file names or titles.
-- Rows are added separately by Robert/Eve after review (no seed data here).

CREATE TABLE IF NOT EXISTS gate_users (
  user_id       TEXT PRIMARY KEY,              -- stable user id (e.g. login subject), not an email required
  role          TEXT NOT NULL DEFAULT 'member' -- allowed by Worker: owner, captain, adult
                CHECK (role IN ('owner', 'captain', 'adult', 'member')),
  age_verified  INTEGER NOT NULL DEFAULT 0     -- 1 = 18+ verified; anything else is denied
                CHECK (age_verified IN (0, 1)),
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_gate_users_role ON gate_users (role);
