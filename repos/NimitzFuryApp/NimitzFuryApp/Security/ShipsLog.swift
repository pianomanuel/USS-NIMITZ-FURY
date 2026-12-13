import Foundation

/// The Ship's Log — an append-only, hash-chained audit log of SYSTEM events.
///
/// Boundary rule (the Captain's, Oct 21 2026): the Ship's Log records the
/// system processes and is the app's public-grade record; the TTS log is
/// private and lives elsewhere. Accordingly this type is fed ONLY system
/// events — launch, lock, unlock, integrity check, update — never user
/// content, never titles, never anything from the private collection.
///
/// Tamper evidence: every entry stores the SHA-256 of the previous entry
/// and its own hash over all its fields. Editing, deleting or reordering
/// any line breaks the chain and `verify()` fails — the log can be
/// audited the way a ship's log should be. The file is local-only; this
/// type performs no networking, ever.
final class ShipsLog {
    struct Entry: Codable, Equatable {
        var seq: Int            // 1-based, strictly increasing
        var timestamp: String   // ISO 8601, UTC
        var event: String       // e.g. "session.unlock"
        var detail: String      // system metadata only, e.g. "method=totp"
        var previousHash: String
        var hash: String
    }

    enum LogError: Error { case corruptLine(Int) }

    let fileURL: URL
    private let now: () -> Date
    private let lock = NSLock()
    private var lastSeq = 0
    private var lastHash = String(repeating: "0", count: 64) // genesis link

    private static let iso: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime]
        f.timeZone = TimeZone(identifier: "UTC")
        return f
    }()

    init(fileURL: URL, now: @escaping () -> Date = { Date() }) throws {
        self.fileURL = fileURL
        self.now = now
        if !FileManager.default.fileExists(atPath: fileURL.path) {
            _ = FileManager.default.createFile(atPath: fileURL.path, contents: nil)
        }
        if let last = try Self.readEntries(from: fileURL).last {
            lastSeq = last.seq
            lastHash = last.hash
        }
    }

    // MARK: - Write (append-only)

    @discardableResult
    func append(event: String, detail: String = "") throws -> Entry {
        lock.lock()
        defer { lock.unlock() }
        let entry = Entry(
            seq: lastSeq + 1,
            timestamp: Self.iso.string(from: now()),
            event: event,
            detail: detail,
            previousHash: lastHash,
            hash: "" // filled in below; excluded from its own hash input
        )
        var stamped = entry
        stamped.hash = Self.digest(of: entry)
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        var line = try encoder.encode(stamped)
        line.append(contentsOf: [0x0a]) // newline
        let handle = try FileHandle(forWritingTo: fileURL)
        defer { try? handle.close() }
        _ = try handle.seekToEnd()
        try handle.write(contentsOf: line)
        lastSeq = stamped.seq
        lastHash = stamped.hash
        return stamped
    }

    // MARK: - Read & verify

    func entries() throws -> [Entry] { try Self.readEntries(from: fileURL) }

    /// Recomputes the whole chain: sequence continuity, hash linkage and
    /// every entry's digest. Any tampering with the file returns false.
    func verify() -> Bool {
        guard let all = try? entries() else { return false }
        var expectedSeq = 1
        var expectedPrev = String(repeating: "0", count: 64)
        for entry in all {
            guard entry.seq == expectedSeq,
                  entry.previousHash == expectedPrev,
                  entry.hash == Self.digest(of: entry) else { return false }
            expectedSeq += 1
            expectedPrev = entry.hash
        }
        return true
    }

    static func readEntries(from url: URL) throws -> [Entry] {
        let data = try Data(contentsOf: url)
        guard !data.isEmpty else { return [] }
        let decoder = JSONDecoder()
        var out: [Entry] = []
        for (index, line) in data.split(separator: 0x0a).enumerated() {
            guard let entry = try? decoder.decode(Entry.self, from: Data(line)) else {
                throw LogError.corruptLine(index + 1)
            }
            out.append(entry)
        }
        return out
    }

    private static func digest(of entry: Entry) -> String {
        let canonical = "\(entry.seq)\n\(entry.timestamp)\n\(entry.event)\n\(entry.detail)\n\(entry.previousHash)"
        return SHA256.hash(Data(canonical.utf8)).hexString
    }
}
