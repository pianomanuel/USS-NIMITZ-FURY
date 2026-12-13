import Foundation

/// The local lock layer that sits beneath the identity layer.
///
/// `AuthSession` (Auth/AuthSession.swift) answers "who are you" with
/// Sign in with Apple / Google. This type answers "is the private side of
/// the ship open right now": it starts locked, unlocks with a TOTP code
/// from the Captain's authenticator (30 s / 6 digits / SHA1, see
/// TOTP.swift), re-locks after inactivity, and backs off exponentially
/// after repeated wrong codes so a guessed code is never cheap.
///
/// Every transition is written to the Ship's Log (system events only —
/// no code, no secret, no user content is ever logged).
final class LockSession {
    enum State: Equatable {
        case locked
        case unlocked
        case lockedOut
    }

    private let secret: Data
    private let log: ShipsLog?
    private let now: () -> Date
    private let inactivityLimit: TimeInterval
    private let maxFailures: Int
    private let baseLockout: TimeInterval

    private(set) var state: State = .locked
    private var consecutiveFailures = 0
    private var lockoutUntil: Date?
    private var lastActivity: Date?

    var isUnlocked: Bool { state == .unlocked }

    init(secret: Data,
         log: ShipsLog? = nil,
         now: @escaping () -> Date = { Date() },
         inactivityLimit: TimeInterval = 300,
         maxFailures: Int = 5,
         baseLockout: TimeInterval = 30) {
        self.secret = secret
        self.log = log
        self.now = now
        self.inactivityLimit = inactivityLimit
        self.maxFailures = maxFailures
        self.baseLockout = baseLockout
    }

    /// Attempts an unlock with a TOTP code from the Captain's authenticator.
    @discardableResult
    func unlock(code: String) -> Bool {
        let t = now()
        if let until = lockoutUntil {
            guard t >= until else {
                _ = try? log?.append(event: "session.unlock.rejected", detail: "reason=lockout")
                return false
            }
            lockoutUntil = nil
            // Leave consecutiveFailures intact so the next lockout's backoff
            // keeps doubling. Only a successful unlock clears the streak.
            state = .locked
        }
        if TOTP.verify(code: code, secret: secret, at: t, window: 1) {
            state = .unlocked
            consecutiveFailures = 0
            lastActivity = t
            _ = try? log?.append(event: "session.unlock", detail: "method=totp")
            return true
        }
        consecutiveFailures += 1
        _ = try? log?.append(event: "session.unlock.failed",
                         detail: "consecutiveFailures=\(consecutiveFailures)")
        if consecutiveFailures >= maxFailures {
            var backoff = baseLockout
            for _ in 0..<(consecutiveFailures - maxFailures) {
                backoff = min(backoff * 2, 900)
            }
            lockoutUntil = t.addingTimeInterval(backoff)
            state = .lockedOut
            _ = try? log?.append(event: "session.lockout", detail: "seconds=\(Int(backoff))")
        }
        return false
    }

    func lock() {
        if state == .unlocked {
            _ = try? log?.append(event: "session.lock", detail: "method=manual")
        }
        state = lockoutUntil != nil ? .lockedOut : .locked
        lastActivity = nil
    }

    /// Call on any interaction. Auto-locks when the inactivity limit has
    /// passed; returns true when this call performed the auto-lock.
    @discardableResult
    func recordActivity() -> Bool {
        guard state == .unlocked, let last = lastActivity else { return false }
        let t = now()
        if t.timeIntervalSince(last) > inactivityLimit {
            state = .locked
            lastActivity = nil
            _ = try? log?.append(event: "session.lock", detail: "method=inactivity")
            return true
        }
        lastActivity = t
        return false
    }
}
