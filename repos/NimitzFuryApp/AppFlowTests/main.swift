import Foundation

// VM test: logical backout + file/folder structure for NimitzFuryApp.
// Mirrors the exact state machines from the SwiftUI sources (which need
// Xcode to compile): AuthSession, ContentView routing, SecretRoomView
// phases, SecretRoomAudioPlayer toggle/stop. Run on the VM with:
//   swiftc -O AppFlowTests/main.swift -o /tmp/appflow-tests && /tmp/appflow-tests <app-root>
// Exits 0 only if every check passes.

var passed = 0
var failed = 0
func check(_ name: String, _ c: Bool) {
    if c { passed += 1; print("PASS  \(name)") }
    else { failed += 1; print("FAIL  \(name)") }
}

// MARK: - Logic mirrors (faithful to the SwiftUI sources)

// AuthSession (Auth/AuthSession.swift): isSignedIn starts false;
// signInDemo(name:) sets true; signOut() sets false.
struct SessionMirror {
    var isSignedIn = false
    var displayName = "Robert"
    mutating func signInDemo(name: String) { displayName = name; isSignedIn = true }
    mutating func signOut() { isSignedIn = false }
}

// ContentView routing: isSignedIn ? BridgeView : LoginView
func route(_ s: SessionMirror) -> String { s.isSignedIn ? "BridgeView" : "LoginView" }

// SecretRoomView phases (Views/SecretRoomView.swift) with AccessCodeStore
// (Security/AccessCodeStore.swift): first launch has no code -> setup mode
// (enter + confirm, saved to Keychain); afterwards -> unlock mode.
// The mirror uses an in-memory stand-in with identical logic.
enum Phase { case locked, keypad, unlocked }
struct SecretRoomMirror {
    var phase: Phase = .locked
    var code = ""
    var confirmCode = ""
    var isSetup = false
    var storedCode: String? = nil // stand-in for the Keychain
    var keypadError: String?
    mutating func tapEnterCode() {
        code = ""; confirmCode = ""; keypadError = nil
        isSetup = (storedCode == nil); phase = .keypad
    }
    /// validateCode(): setup -> set+confirm then save; unlock -> compare.
    /// Returns true when the room unlocks.
    mutating func validate() -> Bool {
        if isSetup {
            guard !code.isEmpty, code == confirmCode else {
                keypadError = code.isEmpty ? "Enter a code first." : "Codes don't match. Try again."
                return false
            }
            storedCode = code; isSetup = false; phase = .unlocked
            return true
        }
        if code == storedCode { phase = .unlocked; return true }
        keypadError = "That code doesn't open this door. Try again."; code = ""
        return false
    }
    mutating func lock() { phase = .locked; code = ""; confirmCode = ""; keypadError = nil }
}

// SecretRoomAudioPlayer toggle/stop (Audio/PlaceholderAudio.swift)
struct AudioMirror {
    var playingID: String? = nil
    mutating func toggle(_ id: String) { playingID = (playingID == id) ? nil : id }
    mutating func stop() { playingID = nil } // onDisappear + Lock both call stop()
}

// MARK: - Backout tests

// 1. Cold start routes to Login.
var s = SessionMirror()
check("cold start -> LoginView", route(s) == "LoginView")

// 2. Sign in (Apple or demo) routes to Bridge.
s.signInDemo(name: "Robert")
check("sign-in -> BridgeView", route(s) == "BridgeView")

// 3. BACKOUT: Log Out returns to Login (BridgeView toolbar).
s.signOut()
check("backout: log out -> LoginView", route(s) == "LoginView" && !s.isSignedIn)

// 4. Secret Room: first launch -> setup mode (no code stored yet).
var room = SecretRoomMirror()
check("room starts locked", room.phase == .locked)
room.tapEnterCode()
check("first launch -> setup mode", room.phase == .keypad && room.isSetup)

// 5. Setup: mismatched confirm rejected; matching confirm saves + unlocks.
room.code = "s3cr3t"; room.confirmCode = "nope"
check("setup rejects mismatched confirm", !room.validate() && room.phase == .keypad)
room.code = "s3cr3t"; room.confirmCode = "s3cr3t"
check("setup saves code and unlocks", room.validate() && room.phase == .unlocked && !room.isSetup)

// 6. BACKOUT: Lock the Secret Room returns to the locked door.
room.lock()
check("backout: lock -> locked door", room.phase == .locked)

// 7. Next visit -> unlock mode (code now stored); wrong code stays out.
room.tapEnterCode()
check("return visit -> unlock mode", room.phase == .keypad && !room.isSetup)
room.code = "wrongcode"
check("backout: wrong code keeps room locked", !room.validate() && room.phase == .keypad && room.keypadError != nil && room.code.isEmpty)

// 8. Right code unlocks the collection.
room.code = "s3cr3t"
check("right code -> unlocked", room.validate() && room.phase == .unlocked)

// 7. Audio: play -> playing; toggle same track -> stopped; stop() clears.
var audio = AudioMirror()
audio.toggle("track-01")
check("audio play sets playing track", audio.playingID == "track-01")
audio.toggle("track-01")
check("backout: toggle same track stops", audio.playingID == nil)
audio.toggle("track-02")
audio.stop() // onDisappear / Lock the Secret Room
check("backout: stop() clears audio state", audio.playingID == nil)

// 10. Full round trip: login -> setup code -> unlock -> play -> lock -> logout.
s.signInDemo(name: "Robert"); room.tapEnterCode(); room.code = "s3cr3t"; room.confirmCode = "s3cr3t"; _ = room.validate()
audio.toggle("track-07")
room.lock(); audio.stop(); s.signOut()
check("round trip backout lands on LoginView, room locked, audio silent",
      route(s) == "LoginView" && room.phase == .locked && audio.playingID == nil)

// MARK: - File/folder structure tests

let fm = FileManager.default
// Project root: explicit arg wins; otherwise try $HOME first, then the
// current directory, then NSHomeDirectory(). (NSHomeDirectory() returns
// /root under Linux Swift even when $HOME is /home/hatch, so it cannot
// be trusted as the first choice here.)
let root: String = {
    if CommandLine.arguments.count > 1 { return CommandLine.arguments[1] }
    var candidates: [String] = []
    if let home = ProcessInfo.processInfo.environment["HOME"] {
        candidates.append(home + "/workspace/native/NimitzFuryApp")
    }
    candidates.append(fm.currentDirectoryPath)
    candidates.append(NSHomeDirectory() + "/workspace/native/NimitzFuryApp")
    for c in candidates {
        if fm.fileExists(atPath: (c as NSString).appendingPathComponent("NimitzFuryApp/Models/ShipContent.swift")) {
            return c
        }
    }
    return candidates.first ?? NSHomeDirectory() + "/workspace/native/NimitzFuryApp"
}()
func exists(_ rel: String) -> Bool {
    fm.fileExists(atPath: (root as NSString).appendingPathComponent(rel))
}

let expectedDirs = ["NimitzFuryApp", "NimitzFuryApp/Auth", "NimitzFuryApp/Views",
                    "NimitzFuryApp/Models", "NimitzFuryApp/Audio", "NimitzFuryApp/AudioAssets",
                    "NimitzFuryApp/Security", "SecurityTests", "AppFlowTests"]
for d in expectedDirs { check("dir exists: \(d)", exists(d)) }

let expectedFiles = [
    "README.md",
    "NimitzFuryApp/NimitzFuryApp.swift",
    "NimitzFuryApp/ContentView.swift",
    "NimitzFuryApp/FuryTheme.swift",
    "NimitzFuryApp/NimitzFuryApp.entitlements",
    "NimitzFuryApp/Auth/AuthSession.swift",
    "NimitzFuryApp/Views/LoginView.swift",
    "NimitzFuryApp/Views/BridgeView.swift",
    "NimitzFuryApp/Views/SecretRoomView.swift",
    "NimitzFuryApp/Models/ShipContent.swift",
    "NimitzFuryApp/Models/ShipContent.swift",
    "NimitzFuryApp/Audio/PlaceholderAudio.swift",
    "NimitzFuryApp/AudioAssets/README.md",
    "NimitzFuryApp/Security/SHA1.swift",
    "NimitzFuryApp/Security/SHA256.swift",
    "NimitzFuryApp/Security/TOTP.swift",
    "NimitzFuryApp/Security/ShipsLog.swift",
    "NimitzFuryApp/Security/LockSession.swift",
    "NimitzFuryApp/Security/IntegrityCheck.swift",
    "NimitzFuryApp/Security/README.md",
    "SecurityTests/main.swift",
    "AppFlowTests/main.swift",
]
for f in expectedFiles { check("file exists: \(f)", exists(f)) }

// No binaries / non-UTF8 text among sources (push constraint: text only).
var badFiles: [String] = []
if let e = fm.enumerator(atPath: root) {
    for case let p as String in e {
        let full = (root as NSString).appendingPathComponent(p)
        var isDir: ObjCBool = false
        guard fm.fileExists(atPath: full, isDirectory: &isDir), !isDir.boolValue else { continue }
        if p.hasSuffix(".swift") || p.hasSuffix(".md") || p.hasSuffix(".entitlements") || p.hasSuffix(".plist") || p.hasSuffix(".pbxproj") || p.hasSuffix(".json") {
            if let d = fm.contents(atPath: full), String(data: d, encoding: .utf8) == nil {
                badFiles.append(p)
            }
        } else if p.hasPrefix("NimitzFuryApp/AudioAssets/") && p.hasSuffix(".mp3") {
            // Bundled Secret Room recordings: local-only, never committed.
            continue
        } else if !(p.hasSuffix(".gitignore") || p.hasSuffix(".DS_Store")) {
            // flag anything that isn't a known text type
            badFiles.append(p + " (non-text type)")
        }
    }
}
check("no binaries / non-UTF8 sources", badFiles.isEmpty)
if !badFiles.isEmpty { print("      offending: \(badFiles.joined(separator: ", "))") }

// Entitlements carry the Apple sign-in capability.
if let ent = try? String(contentsOfFile: (root as NSString).appendingPathComponent("NimitzFuryApp/NimitzFuryApp.entitlements"), encoding: .utf8) {
    check("entitlements declare Sign in with Apple", ent.contains("com.apple.developer.applesignin"))
} else {
    check("entitlements readable", false)
}

// No hardcoded access code anywhere in source (Keychain only).
// (This test file itself is excluded — it names the forbidden string to scan for it.)
var hardcoded: [String] = []
if let e = fm.enumerator(atPath: root) {
    for case let p as String in e where p.hasSuffix(".swift") && !p.hasSuffix("AppFlowTests/main.swift") {
        let full = (root as NSString).appendingPathComponent(p)
        if let body = try? String(contentsOfFile: full, encoding: .utf8),
           body.contains("goodboy") {
            hardcoded.append(p)
        }
    }
}
check("no hardcoded access code in source", hardcoded.isEmpty)
if !hardcoded.isEmpty { print("      offending: \(hardcoded.joined(separator: ", "))") }

// SecretTrack list carries the 15 real USS-Surrender bundle stems.
if let sc = try? String(contentsOfFile: (root as NSString).appendingPathComponent("NimitzFuryApp/Models/ShipContent.swift"), encoding: .utf8) {
    let stems = (1...15).map { String(format: "USS-Surrender-%02d", $0) }
    check("15 real USS-Surrender stems", stems.allSatisfy { sc.contains($0) })
    check("no fictional midnight-echoes stems remain", !sc.contains("midnight-echoes"))
} else {
    check("ShipContent readable", false)
}

// The 15 real recordings are bundled in AudioAssets (local-only).
let audioMissing = (1...15).map { String(format: "NimitzFuryApp/AudioAssets/USS-Surrender-%02d.mp3", $0) }.filter { !exists($0) }
check("15 USS-Surrender MP3s bundled in AudioAssets", audioMissing.isEmpty)
if !audioMissing.isEmpty { print("      missing: \(audioMissing.joined(separator: ", "))") }

print("----")
print("RESULT: \(passed) passed, \(failed) failed, \(passed + failed) total")
exit(failed == 0 ? 0 : 1)
