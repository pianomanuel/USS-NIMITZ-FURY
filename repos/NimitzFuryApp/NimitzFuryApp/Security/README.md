# Security core (Foundation-only)

Implements the VM-testable security subset from
`~/workspace/fda/FEATURE-MATRIX-2026-10-21.md`:

- **ShipsLog.swift** — the Ship's Log in code: append-only, hash-chained audit
  log of *system events only* (launch, lock, unlock, integrity check). No user
  content, no private-collection material — per the Captain's boundary, the
  Ship's Log is the system record; the TTS log is private and lives elsewhere.
- **IntegrityCheck.swift** — SHA-256 manifest verification of bundled data
  files at rest (ok / missing / mismatch).
- **TOTP.swift** (+ `SHA1.swift`) — RFC 4226/6238 one-time codes at the
  Captain's authenticator profile: 30 s step, 6 digits, HMAC-SHA1. Works with
  Microsoft/Google Authenticator and Apple Passwords.
- **LockSession.swift** — lock state machine over TOTP: inactivity auto-lock,
  exponential lockout after repeated failures, every transition logged.
- **SHA256.swift** — pure-Swift SHA-256 + hex + constant-time compare.

Why hand-rolled hashes: the app has zero third-party dependencies (its SBOM is
the Swift standard library + Foundation), and CryptoKit does not exist on the
Linux VM where this core is built and tested. On the Mac the hash files can be
swapped for CryptoKit without touching callers.

## Tests (VM)

```bash
export PATH=~/workspace/swift/swift-6.2.3-RELEASE-ubuntu24.04/usr/bin:$PATH
cd ~/workspace/native/NimitzFuryApp
swiftc -O NimitzFuryApp/Security/*.swift SecurityTests/main.swift -o /tmp/security-tests
/tmp/security-tests   # 57 passed, 0 failed (2026-10-21)
```

## Mac step still owed

Add this `Security/` folder to the app target in Xcode (the project uses
explicit file references), then wire `LockSession` into the Secret Room
keypad and store the TOTP secret in the Keychain. See matrix rows 9–12.
