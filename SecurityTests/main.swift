import Foundation
#if os(Linux)
import Glibc
#endif

// VM test harness for the Foundation-only security core.
// Not part of the Xcode app target — run it on the VM with:
//   swiftc -O NimitzFuryApp/Security/*.swift SecurityTests/main.swift -o /tmp/security-tests
//   /tmp/security-tests

var passed = 0
var failed = 0

func check(_ name: String, _ condition: Bool) {
    if condition { passed += 1; print("PASS  \(name)") }
    else { failed += 1; print("FAIL  \(name)") }
}

func checkEqual<T: Equatable>(_ name: String, _ actual: T, _ expected: T) {
    if actual == expected { passed += 1; print("PASS  \(name)") }
    else { failed += 1; print("FAIL  \(name)\n      expected: \(expected)\n      actual:   \(actual)") }
}

func tempDir(_ label: String) -> URL {
    let url = FileManager.default.temporaryDirectory
        .appendingPathComponent("fury-tests-\(label)-\(UUID().uuidString)")
    try! FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
    return url
}

// MARK: - SHA-256 (FIPS 180-4 vectors)

checkEqual("SHA256 empty",
           SHA256.hash(Data()).hexString,
           "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855")
checkEqual("SHA256 abc",
           SHA256.hash(Data("abc".utf8)).hexString,
           "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
checkEqual("SHA256 quick brown fox",
           SHA256.hash(Data("The quick brown fox jumps over the lazy dog".utf8)).hexString,
           "d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592")
checkEqual("SHA256 million a",
           SHA256.hash([UInt8](repeating: 0x61, count: 1_000_000)).hexString,
           "cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0")

// MARK: - SHA-1 (FIPS 180-4 vectors)

checkEqual("SHA1 empty",
           SHA1.hash(Data()).hexString,
           "da39a3ee5e6b4b0d3255bfef95601890afd80709")
checkEqual("SHA1 abc",
           SHA1.hash(Data("abc".utf8)).hexString,
           "a9993e364706816aba3e25717850c26c9cd0d89d")

// MARK: - HMAC-SHA1 (RFC 2202)

checkEqual("HMAC-SHA1 RFC2202 case 1",
           Data(HMACSHA1.authenticate(key: [UInt8](repeating: 0x0b, count: 20),
                                      message: [UInt8]("Hi There".utf8))).hexString,
           "b617318655057264e28bc0b6fb378c8ef146be00")
checkEqual("HMAC-SHA1 RFC2202 case 2",
           Data(HMACSHA1.authenticate(key: [UInt8]("Jefe".utf8),
                                      message: [UInt8]("what do ya want for nothing?".utf8))).hexString,
           "effcdf6ae5eb2fa2d27416d5f184df9c259a7c79")

// MARK: - Base32 (RFC 4648)

let rfcSeed = Data("12345678901234567890".utf8) // RFC 4226/6238 SHA-1 seed
checkEqual("Base32 decode of RFC seed",
           Base32.decode("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ") ?? Data(),
           rfcSeed)
checkEqual("Base32 encode of RFC seed",
           Base32.encode(rfcSeed),
           "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ")
check("Base32 rejects bad characters", Base32.decode("GEZ!") == nil)

// MARK: - HOTP (RFC 4226 Appendix D)

let hotpVectors = ["755224", "287082", "359152", "969429", "338314",
                   "254676", "287922", "162583", "399871", "520489"]
for (counter, expected) in hotpVectors.enumerated() {
    checkEqual("HOTP counter \(counter)",
               HOTP.code(secret: rfcSeed, counter: UInt64(counter)),
               expected)
}

// MARK: - TOTP (RFC 6238 Appendix B, SHA-1)
// Note: some secondary sources misprint the T=20000000000 SHA-1 value as
// 35313082. The RFC's own table prints 65353130, which this implementation
// reproduces; independently cross-checked against Python/OpenSSL hmac.

let totpVectors: [(TimeInterval, String)] = [
    (59, "94287082"), (1111111109, "07081804"), (1111111111, "14050471"),
    (1234567890, "89005924"), (2000000000, "69279037"), (20000000000, "65353130"),
]
for (t, expected) in totpVectors {
    checkEqual("TOTP 8-digit T=\(Int(t))",
               TOTP.code(secret: rfcSeed, at: Date(timeIntervalSince1970: t), digits: 8),
               expected)
}
checkEqual("TOTP 6-digit T=59 (Captain's profile)",
           TOTP.code(secret: rfcSeed, at: Date(timeIntervalSince1970: 59)),
           "287082")
checkEqual("TOTP 6-digit T=1234567890 keeps leading zeros",
           TOTP.code(secret: rfcSeed, at: Date(timeIntervalSince1970: 1234567890)),
           "005924")

// TOTP.verify: current step, window edges, and rejection outside the window.
let t0 = Date(timeIntervalSince1970: 59)
check("TOTP verify current step",
      TOTP.verify(code: "287082", secret: rfcSeed, at: t0))
check("TOTP verify same step, late in window",
      TOTP.verify(code: "287082", secret: rfcSeed, at: Date(timeIntervalSince1970: 75)))
check("TOTP verify previous step inside window",
      TOTP.verify(code: "755224", secret: rfcSeed, at: t0))
check("TOTP verify rejects code 3 steps away",
      !TOTP.verify(code: HOTP.code(secret: rfcSeed, counter: 4), secret: rfcSeed, at: t0))
check("TOTP verify rejects malformed code",
      !TOTP.verify(code: "28708", secret: rfcSeed, at: t0)
      && !TOTP.verify(code: "abcdef", secret: rfcSeed, at: t0))

// MARK: - Ship's Log (append-only, hash-chained)

do {
    let dir = tempDir("log")
    defer { try? FileManager.default.removeItem(at: dir) }
    let logURL = dir.appendingPathComponent("ships-log.jsonl")
    var clock = Date(timeIntervalSince1970: 1_700_000_000)
    let log = try ShipsLog(fileURL: logURL, now: { clock })
    try log.append(event: "app.launch", detail: "build=vm-test")
    clock.addTimeInterval(5)
    try log.append(event: "integrity.check", detail: "result=ok")
    clock.addTimeInterval(5)
    try log.append(event: "session.unlock", detail: "method=totp")

    let entries = try log.entries()
    checkEqual("Ship's Log entry count", entries.count, 3)
    checkEqual("Ship's Log sequence", entries.map(\.seq), [1, 2, 3])
    check("Ship's Log chain verifies", log.verify())
    check("Ship's Log genesis link", entries[0].previousHash == String(repeating: "0", count: 64))

    // A fresh instance resumes the chain instead of restarting it.
    let resumed = try ShipsLog(fileURL: logURL, now: { clock })
    let fourth = try resumed.append(event: "session.lock", detail: "method=manual")
    checkEqual("Ship's Log resume continues sequence", fourth.seq, 4)
    check("Ship's Log still verifies after resume", resumed.verify())

    // Tampering with history breaks the chain.
    let raw = try String(contentsOf: logURL, encoding: .utf8)
    try raw.replacingOccurrences(of: "app.launch", with: "app.lauNch")
        .write(to: logURL, atomically: false, encoding: .utf8)
    check("Ship's Log detects tampering", !resumed.verify())
} catch {
    check("Ship's Log suite threw: \(error)", false)
}

// MARK: - IntegrityCheck (at-rest hash verification)

do {
    let dir = tempDir("integrity")
    defer { try? FileManager.default.removeItem(at: dir) }
    try Data("crew roster".utf8).write(to: dir.appendingPathComponent("roster.json"))
    try Data("ship mantra".utf8).write(to: dir.appendingPathComponent("mantra.txt"))

    let manifest = try IntegrityCheck.generateManifest(
        directory: dir, fileNames: ["roster.json", "mantra.txt"])
    let okResults = IntegrityCheck.verify(directory: dir, manifest: manifest)
    check("Integrity all ok on clean files", IntegrityCheck.allOK(okResults))

    let manifestURL = dir.appendingPathComponent("manifest.json")
    try IntegrityCheck.save(manifest, to: manifestURL)
    checkEqual("Integrity manifest save/load round trip",
               try IntegrityCheck.load(from: manifestURL), manifest)

    try Data("crew roster EDITED".utf8).write(to: dir.appendingPathComponent("roster.json"))
    let afterEdit = IntegrityCheck.verify(directory: dir, manifest: manifest)
    if case .mismatch = afterEdit["roster.json"]! {
        check("Integrity detects modified file", true)
    } else {
        check("Integrity detects modified file", false)
    }
    check("Integrity untouched file still ok", afterEdit["mantra.txt"] == .ok)

    try FileManager.default.removeItem(at: dir.appendingPathComponent("mantra.txt"))
    let afterDelete = IntegrityCheck.verify(directory: dir, manifest: manifest)
    check("Integrity detects missing file", afterDelete["mantra.txt"] == .missing)
} catch {
    check("Integrity suite threw: \(error)", false)
}

// MARK: - LockSession (TOTP unlock, inactivity lock, backoff lockout)

do {
    let dir = tempDir("session")
    defer { try? FileManager.default.removeItem(at: dir) }
    let log = try ShipsLog(fileURL: dir.appendingPathComponent("ships-log.jsonl"))
    var clock = Date(timeIntervalSince1970: 59)
    let session = LockSession(secret: rfcSeed, log: log, now: { clock },
                              inactivityLimit: 300, maxFailures: 3, baseLockout: 30)

    func wrongCode(at date: Date) -> String {
        let valid = (-1...1).map { HOTP.code(secret: rfcSeed,
                                             counter: UInt64(Int64(date.timeIntervalSince1970) / 30 + Int64($0))) }
        for candidate in ["000000", "999999", "123456", "654321"] where !valid.contains(candidate) {
            return candidate
        }
        return "111111"
    }

    check("Session starts locked", session.state == .locked && !session.isUnlocked)
    check("Session rejects wrong code", !session.unlock(code: wrongCode(at: clock)))
    check("Session unlocks with the authenticator code",
          session.unlock(code: TOTP.code(secret: rfcSeed, at: clock)))
    check("Session reports unlocked", session.isUnlocked)

    clock.addTimeInterval(100)
    check("Activity inside the limit does not lock", !session.recordActivity() && session.isUnlocked)
    clock.addTimeInterval(301)
    check("Inactivity auto-locks", session.recordActivity() && session.state == .locked)

    // Three consecutive failures trigger a lockout; even the right code
    // is refused during it; after it expires the right code works again.
    _ = session.unlock(code: wrongCode(at: clock))
    _ = session.unlock(code: wrongCode(at: clock))
    _ = session.unlock(code: wrongCode(at: clock))
    checkEqual("Lockout after max failures", session.state, .lockedOut)
    check("Right code refused during lockout",
          !session.unlock(code: TOTP.code(secret: rfcSeed, at: clock)))
    clock.addTimeInterval(31)
    check("Right code works after lockout expires",
          session.unlock(code: TOTP.code(secret: rfcSeed, at: clock)))

    let events = try log.entries().map(\.event)
    check("Ship's Log captured the session story",
          events.contains("session.unlock")
          && events.contains("session.unlock.failed")
          && events.contains("session.lockout")
          && events.contains("session.lock"))
    check("Session log chain verifies", log.verify())

    // The failure streak survives lockout expiry, so the next lockout doubles
    // (base 30s, then 60s) instead of starting over at the base interval.
    var backoffClock = Date(timeIntervalSince1970: 1_700_000_000)
    let backoff = LockSession(secret: rfcSeed, now: { backoffClock },
                              maxFailures: 3, baseLockout: 30)
    _ = backoff.unlock(code: wrongCode(at: backoffClock))
    _ = backoff.unlock(code: wrongCode(at: backoffClock))
    _ = backoff.unlock(code: wrongCode(at: backoffClock))
    checkEqual("Backoff baseline lockout", backoff.state, .lockedOut)
    backoffClock.addTimeInterval(31)
    let secondLockoutStart = backoffClock
    check("One failure after expiry locks out again",
          !backoff.unlock(code: wrongCode(at: backoffClock)) && backoff.state == .lockedOut)
    backoffClock = secondLockoutStart.addingTimeInterval(31)
    check("Doubled lockout still holds past the base interval",
          !backoff.unlock(code: TOTP.code(secret: rfcSeed, at: backoffClock))
          && backoff.state == .lockedOut)
    backoffClock = secondLockoutStart.addingTimeInterval(61)
    check("Doubled lockout accepts the right code once it expires",
          backoff.unlock(code: TOTP.code(secret: rfcSeed, at: backoffClock)))
} catch {
    check("LockSession suite threw: \(error)", false)
}

// MARK: - Summary

print("----")
print("RESULT: \(passed) passed, \(failed) failed, \(passed + failed) total")
exit(failed == 0 ? 0 : 1)
