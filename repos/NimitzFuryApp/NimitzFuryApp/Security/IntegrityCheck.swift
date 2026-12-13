import Foundation

/// At-rest integrity verification for the app's bundled data files.
///
/// A manifest lists each protected file with the SHA-256 of its contents
/// (built at packaging time). At launch — and whenever the Captain asks —
/// the app re-hashes the files on disk and compares. A mismatch means the
/// data on the device is not the data that shipped: corruption, tampering
/// or a bad update, and the app can refuse to use it and say so plainly.
///
/// This is the same discipline FDA's June 2025 cybersecurity guidance
/// expects of device software (integrity of software and data at rest);
/// here it is adopted voluntarily — the app is not an FDA-regulated
/// device — because the Captain's data deserves it anyway.
enum IntegrityCheck {
    struct Manifest: Codable, Equatable {
        var formatVersion: Int = 1
        var generatedAt: String            // ISO 8601
        var files: [String: String]        // relative file name -> SHA-256 hex
    }

    enum FileStatus: Equatable {
        case ok
        case missing
        case mismatch(expected: String, actual: String)
    }

    static func sha256Hex(ofFileAt url: URL) throws -> String {
        try SHA256.hash(Data(contentsOf: url)).hexString
    }

    /// Builds a manifest over `fileNames` inside `directory`.
    static func generateManifest(directory: URL, fileNames: [String], now: Date = Date()) throws -> Manifest {
        var hashes: [String: String] = [:]
        for name in fileNames {
            hashes[name] = try sha256Hex(ofFileAt: directory.appendingPathComponent(name))
        }
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime]
        f.timeZone = TimeZone(identifier: "UTC")
        return Manifest(generatedAt: f.string(from: now), files: hashes)
    }

    /// Verifies every manifest entry against the files now on disk.
    /// Extra files not in the manifest are ignored by design — the
    /// manifest protects what it names.
    static func verify(directory: URL, manifest: Manifest) -> [String: FileStatus] {
        var results: [String: FileStatus] = [:]
        for (name, expected) in manifest.files {
            let url = directory.appendingPathComponent(name)
            guard FileManager.default.fileExists(atPath: url.path) else {
                results[name] = .missing
                continue
            }
            do {
                let actual = try sha256Hex(ofFileAt: url)
                results[name] = (actual == expected)
                    ? .ok
                    : .mismatch(expected: expected, actual: actual)
            } catch {
                results[name] = .missing
            }
        }
        return results
    }

    static func allOK(_ results: [String: FileStatus]) -> Bool {
        results.values.allSatisfy { $0 == .ok }
    }

    static func save(_ manifest: Manifest, to url: URL) throws {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        try encoder.encode(manifest).write(to: url)
    }

    static func load(from url: URL) throws -> Manifest {
        try JSONDecoder().decode(Manifest.self, from: Data(contentsOf: url))
    }
}
