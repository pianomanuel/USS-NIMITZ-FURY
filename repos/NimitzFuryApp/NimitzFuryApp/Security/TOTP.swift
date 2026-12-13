import Foundation

/// One-time codes, exactly the Captain's authenticator profile:
/// RFC 4226 HOTP / RFC 6238 TOTP, HMAC-SHA1, 30-second step, 6 digits.
///
/// This is the same algorithm Microsoft Authenticator, Google
/// Authenticator and Apple Passwords generate, so a code from any of
/// them verifies here and vice versa. Verified against the official
/// RFC 6238 test vectors in `SecurityTests/main.swift`.

/// Base32 (RFC 4648) — the encoding authenticator setup secrets use.
enum Base32 {
    private static let alphabet = [UInt8]("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".utf8)

    static func decode(_ string: String) -> Data? {
        var values: [UInt8] = []
        for ch in string.uppercased() where ch != "=" && !ch.isWhitespace {
            guard let idx = alphabet.firstIndex(of: UInt8(ch.utf8.first ?? 0)) else { return nil }
            values.append(UInt8(idx))
        }
        var out = Data()
        var buffer: UInt32 = 0
        var bits = 0
        for v in values {
            buffer = (buffer << 5) | UInt32(v)
            bits += 5
            if bits >= 8 {
                bits -= 8
                out.append(UInt8((buffer >> UInt32(bits)) & 0xff))
            }
        }
        return out
    }

    static func encode(_ data: Data) -> String {
        var out = ""
        var buffer: UInt32 = 0
        var bits = 0
        for byte in data {
            buffer = (buffer << 8) | UInt32(byte)
            bits += 8
            while bits >= 5 {
                bits -= 5
                out.append(Character(UnicodeScalar(alphabet[Int((buffer >> UInt32(bits)) & 0x1f)])))
            }
        }
        if bits > 0 {
            out.append(Character(UnicodeScalar(alphabet[Int((buffer << UInt32(5 - bits)) & 0x1f)])))
        }
        while out.count % 8 != 0 { out.append("=") }
        return out
    }
}

enum HOTP {
    static func code(secret: Data, counter: UInt64, digits: Int = 6) -> String {
        var bigEndianCounter = counter.bigEndian
        let counterBytes = withUnsafeBytes(of: &bigEndianCounter) { [UInt8]($0) }
        let mac = HMACSHA1.authenticate(key: [UInt8](secret), message: counterBytes)
        // Dynamic truncation, RFC 4226 §5.3.
        let offset = Int(mac[mac.count - 1] & 0x0f)
        let binary = (UInt32(mac[offset] & 0x7f) << 24)
                   | (UInt32(mac[offset + 1]) << 16)
                   | (UInt32(mac[offset + 2]) << 8)
                   | UInt32(mac[offset + 3])
        var modulus: UInt32 = 1
        for _ in 0..<digits { modulus *= 10 }
        var text = String(binary % modulus)
        while text.count < digits { text = "0" + text }
        return text
    }
}

enum TOTP {
    /// The Captain's profile: 30 s step, 6 digits, HMAC-SHA1.
    static let period = 30
    static let digits = 6

    static func code(secret: Data, at date: Date, period: Int = TOTP.period, digits: Int = TOTP.digits) -> String {
        let counter = UInt64(date.timeIntervalSince1970) / UInt64(period)
        return HOTP.code(secret: secret, counter: counter, digits: digits)
    }

    /// Verifies a user-entered code, accepting the steps either side of
    /// `date` (clock skew and slow typing are normal for a human).
    static func verify(code entered: String, secret: Data, at date: Date,
                       period: Int = TOTP.period, digits: Int = TOTP.digits, window: Int = 1) -> Bool {
        let cleaned = entered.filter { !$0.isWhitespace }
        guard cleaned.count == digits, cleaned.allSatisfy({ $0.isNumber }) else { return false }
        let base = Int64(date.timeIntervalSince1970) / Int64(period)
        for delta in (-window)...window {
            let step = base + Int64(delta)
            guard step >= 0 else { continue }
            let candidate = HOTP.code(secret: secret, counter: UInt64(step), digits: digits)
            if constantTimeEqual(candidate, cleaned) { return true }
        }
        return false
    }
}
