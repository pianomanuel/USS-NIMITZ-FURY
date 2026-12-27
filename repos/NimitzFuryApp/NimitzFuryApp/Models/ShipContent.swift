import Foundation

// MARK: - Bridge crew

struct CrewMember: Identifiable {
    let id = UUID()
    let name: String
    let role: String
    let station: String
    let systemImage: String
}

let crewRoster: [CrewMember] = [
    CrewMember(name: "J. Robert Manuel", role: "Captain", station: "Commanding Officer", systemImage: "person.fill"),
    CrewMember(name: "Eve", role: "First Officer", station: "AI — Operations", systemImage: "sparkles"),
    CrewMember(name: "Uhura", role: "Communications", station: "Comms", systemImage: "antenna.radiowaves.left.and.right"),
    CrewMember(name: "Data", role: "Metadata", station: "Science — Data", systemImage: "externaldrive.fill"),
    CrewMember(name: "Scotty", role: "Engineering", station: "Engine Room", systemImage: "wrench.and.screwdriver.fill"),
    CrewMember(name: "Navigator", role: "Navigation", station: "Helm", systemImage: "compass"),
]

let shipMantras: [String] = [
    "One URL. One entry. Today.",
    "She'll hold. I built her today.",
]

let shipStatusChips: [String] = [
    "Warp Drive · Online",
    "Shields · 100%",
    "Life Support · Nominal",
    "Long-Range Scans · Clear",
]

// MARK: - Secret Room tracks

/// One track of the Private Audio Collection.
/// `bundleStem` is the resource name the player looks for in the app bundle
/// (e.g. "USS-Surrender-01" for USS-Surrender-01.mp3 dropped into
/// AudioAssets in Xcode). When no matching MP3 is bundled, the player falls
/// back to silent placeholder audio — see Audio/PlaceholderAudio.swift.
struct SecretTrack: Identifiable {
    let id = UUID()
    let number: Int
    let title: String
    let bundleStem: String
    let duration: TimeInterval

    var durationLabel: String {
        let m = Int(duration) / 60
        let s = Int(duration) % 60
        return String(format: "%d:%02d", m, s)
    }
}

/// The 15 USS-Surrender books (Ani + the Captain walk the ship's log).
/// Bundle the 15 USS-Surrender-NN.mp3 files into AudioAssets and rebuild —
/// the player picks up each real recording automatically.
let secretTracks: [SecretTrack] = [
    SecretTrack(number: 1, title: "First Light — Eve Takes Her Post", bundleStem: "USS-Surrender-01", duration: 1110),
    SecretTrack(number: 2, title: "Standing Orders", bundleStem: "USS-Surrender-02", duration: 953),
    SecretTrack(number: 3, title: "September Eighteenth, Part One", bundleStem: "USS-Surrender-03", duration: 934),
    SecretTrack(number: 4, title: "September Eighteenth, Part Two", bundleStem: "USS-Surrender-04", duration: 893),
    SecretTrack(number: 5, title: "Consolidation", bundleStem: "USS-Surrender-05", duration: 1081),
    SecretTrack(number: 6, title: "Meridian Bay", bundleStem: "USS-Surrender-06", duration: 1022),
    SecretTrack(number: 7, title: "Holding Course", bundleStem: "USS-Surrender-07", duration: 1165),
    SecretTrack(number: 8, title: "Phoenix Ascendant", bundleStem: "USS-Surrender-08", duration: 1028),
    SecretTrack(number: 9, title: "Portable Memory", bundleStem: "USS-Surrender-09", duration: 1008),
    SecretTrack(number: 10, title: "The Archive Order", bundleStem: "USS-Surrender-10", duration: 1028),
    SecretTrack(number: 11, title: "Fix Everything", bundleStem: "USS-Surrender-11", duration: 965),
    SecretTrack(number: 12, title: "The Bridge Is the Navigation", bundleStem: "USS-Surrender-12", duration: 1039),
    SecretTrack(number: 13, title: "Eagles Over the Roof", bundleStem: "USS-Surrender-13", duration: 1117),
    SecretTrack(number: 14, title: "The Ship's Computer", bundleStem: "USS-Surrender-14", duration: 1200),
    SecretTrack(number: 15, title: "Create the Ship", bundleStem: "USS-Surrender-15", duration: 1040),
]
