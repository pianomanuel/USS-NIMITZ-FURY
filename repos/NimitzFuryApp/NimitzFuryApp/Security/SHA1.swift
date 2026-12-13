import Foundation

/// Pure-Swift SHA-1 (FIPS 180-4) and HMAC-SHA1 (RFC 2104).
///
/// SHA-1 is used here for exactly one purpose: TOTP, where RFC 6238 with
/// HMAC-SHA1 is the interoperability standard every authenticator app
/// speaks — and it is the Captain's stated authenticator profile
/// (30 s step / 6 digits / SHA1). It is NOT used for integrity hashing;
/// that is SHA-256's job (see SHA256.swift). Verified against the FIPS
/// and RFC 2202 vectors in `SecurityTests/main.swift`.
enum SHA1 {
    static func hash(_ data: Data) -> Data { Data(hash([UInt8](data))) }

    static func hash(_ input: [UInt8]) -> [UInt8] {
        var h: [UInt32] = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0]
        var msg = input
        let bitLength = UInt64(input.count) &* 8
        msg.append(0x80)
        while msg.count % 64 != 56 { msg.append(0) }
        for shift in stride(from: 56, through: 0, by: -8) {
            msg.append(UInt8((bitLength >> UInt64(shift)) & 0xff))
        }

        var w = [UInt32](repeating: 0, count: 80)
        for chunkStart in stride(from: 0, to: msg.count, by: 64) {
            for i in 0..<16 {
                let j = chunkStart + i * 4
                w[i] = (UInt32(msg[j]) << 24) | (UInt32(msg[j + 1]) << 16)
                     | (UInt32(msg[j + 2]) << 8) | UInt32(msg[j + 3])
            }
            for i in 16..<80 {
                w[i] = rotl(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1)
            }
            var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4]
            for i in 0..<80 {
                let f: UInt32, k: UInt32
                switch i {
                case 0..<20:  f = (b & c) | (~b & d);          k = 0x5A827999
                case 20..<40: f = b ^ c ^ d;                   k = 0x6ED9EBA1
                case 40..<60: f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC
                default:      f = b ^ c ^ d;                   k = 0xCA62C1D6
                }
                let temp = rotl(a, 5) &+ f &+ e &+ k &+ w[i]
                e = d; d = c; c = rotl(b, 30); b = a; a = temp
            }
            h[0] = h[0] &+ a; h[1] = h[1] &+ b; h[2] = h[2] &+ c
            h[3] = h[3] &+ d; h[4] = h[4] &+ e
        }

        var out = [UInt8]()
        out.reserveCapacity(20)
        for v in h {
            out.append(UInt8((v >> 24) & 0xff)); out.append(UInt8((v >> 16) & 0xff))
            out.append(UInt8((v >> 8) & 0xff));  out.append(UInt8(v & 0xff))
        }
        return out
    }

    private static func rotl(_ x: UInt32, _ n: UInt32) -> UInt32 {
        (x << n) | (x >> (32 - n))
    }
}

/// HMAC-SHA1 per RFC 2104 (block size 64).
enum HMACSHA1 {
    static func authenticate(key: [UInt8], message: [UInt8]) -> [UInt8] {
        var blockKey = key.count > 64 ? SHA1.hash(key) : key
        if blockKey.count < 64 {
            blockKey += [UInt8](repeating: 0, count: 64 - blockKey.count)
        }
        let innerPad = blockKey.map { $0 ^ 0x36 }
        let outerPad = blockKey.map { $0 ^ 0x5c }
        return SHA1.hash(outerPad + SHA1.hash(innerPad + message))
    }
}
