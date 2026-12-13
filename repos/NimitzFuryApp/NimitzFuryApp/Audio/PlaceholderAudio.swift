import AVFoundation
import Combine
import Foundation

/// Plays Secret Room tracks. If a real MP3 named "<bundleStem>.mp3" is bundled
/// inside the AudioAssets folder reference (falling back to the bundle root),
/// it plays that once. Otherwise it plays silent placeholder audio (a generated
/// 2s silent WAV, looped) while a timer drives the track's displayed duration.
/// No real MP3s are embedded in this project.
final class SecretRoomAudioPlayer: ObservableObject {
    @Published var playingTrackID: UUID?
    @Published var elapsed: TimeInterval = 0

    private var player: AVAudioPlayer?
    private var timer: Timer?
    private var trackDuration: TimeInterval = 0

    /// True when the currently playing track is a real bundled MP3.
    @Published private(set) var isRealRecording = false

    func toggle(_ track: SecretTrack) {
        if playingTrackID == track.id {
            stop()
        } else {
            play(track)
        }
    }

    func stop() {
        timer?.invalidate()
        timer = nil
        player?.stop()
        player = nil
        playingTrackID = nil
        elapsed = 0
        isRealRecording = false
    }

    /// Folder references keep their directory in the app bundle. Also accept
    /// a flattened copy at the bundle root.
    private func bundledRecordingURL(stem: String) -> URL? {
        if let inFolder = Bundle.main.url(
            forResource: stem,
            withExtension: "mp3",
            subdirectory: "AudioAssets"
        ) {
            return inFolder
        }
        return Bundle.main.url(forResource: stem, withExtension: "mp3")
    }

    private func play(_ track: SecretTrack) {
        stop()
        let url: URL?
        if let real = bundledRecordingURL(stem: track.bundleStem) {
            url = real
            isRealRecording = true
        } else {
            url = SilentWAV.url
            isRealRecording = false
        }
        guard let url else { return }
        do {
            try AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
            try AVAudioSession.sharedInstance().setActive(true)
            player = try AVAudioPlayer(contentsOf: url)
            player?.numberOfLoops = isRealRecording ? 0 : -1
            player?.play()
            playingTrackID = track.id
            trackDuration = track.duration
            elapsed = 0
            timer = Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] _ in
                guard let self else { return }
                self.elapsed += 0.5
                if self.elapsed >= self.trackDuration { self.stop() }
            }
        } catch {
            stop()
        }
    }
}

// MARK: - Silent WAV generator (placeholder audio)

private enum SilentWAV {
    private static var cachedURL: URL?

    static var url: URL? {
        if let cachedURL, FileManager.default.fileExists(atPath: cachedURL.path) {
            return cachedURL
        }
        let data = makeSilentWAV(seconds: 2.0)
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("fury-silence.wav")
        do {
            try data.write(to: url)
            cachedURL = url
            return url
        } catch {
            return nil
        }
    }

    /// 16-bit mono PCM silence with a valid WAV header.
    private static func makeSilentWAV(seconds: Double, sampleRate: Int = 44_100) -> Data {
        let channels = 1
        let bitsPerSample = 16
        let blockAlign = channels * bitsPerSample / 8
        let byteRate = sampleRate * blockAlign
        let sampleCount = Int(seconds * Double(sampleRate))
        let dataSize = sampleCount * blockAlign

        var d = Data()
        d.append(contentsOf: "RIFF".utf8)
        d.appendLE(UInt32(36 + dataSize))
        d.append(contentsOf: "WAVE".utf8)
        d.append(contentsOf: "fmt ".utf8)
        d.appendLE(UInt32(16))
        d.appendLE(UInt16(1)) // PCM
        d.appendLE(UInt16(channels))
        d.appendLE(UInt32(sampleRate))
        d.appendLE(UInt32(byteRate))
        d.appendLE(UInt16(blockAlign))
        d.appendLE(UInt16(bitsPerSample))
        d.append(contentsOf: "data".utf8)
        d.appendLE(UInt32(dataSize))
        d.append(Data(count: dataSize)) // zeros = silence
        return d
    }
}

private extension Data {
    mutating func appendLE<T: FixedWidthInteger>(_ value: T) {
        var v = value.littleEndian
        Swift.withUnsafeBytes(of: &v) { append(contentsOf: $0) }
    }
}
