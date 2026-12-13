import SwiftUI

/// TTS Secret Room: ornate locked door → access-code entry → the 15-book
/// USS-Surrender collection. The access code is set by the Captain on first
/// launch and kept in the device Keychain — it never appears in source.
struct SecretRoomView: View {
    private enum Phase { case locked, keypad, unlocked }

    @State private var phase: Phase = .locked
    @State private var code = ""
    @State private var confirmCode = ""
    @State private var isSetup = false
    @State private var shakeCount = 0
    @State private var keypadError: String?
    @StateObject private var audio = SecretRoomAudioPlayer()

    private let columns = [
        GridItem(.flexible(), spacing: 12),
        GridItem(.flexible(), spacing: 12),
    ]

    var body: some View {
        ZStack {
            FuryTheme.black.ignoresSafeArea()
            switch phase {
            case .locked: lockedDoor
            case .keypad: keypad
            case .unlocked: collection
            }
        }
        .navigationTitle("Secret Room")
        .navigationBarTitleDisplayMode(.inline)
        .onDisappear { audio.stop() }
    }

    // MARK: - Locked door

    private var lockedDoor: some View {
        VStack(spacing: 28) {
            Spacer()
            ZStack {
                // Ornate arched door built from SwiftUI shapes.
                RoundedRectangle(cornerRadius: 90)
                    .fill(Color(red: 0.28, green: 0.08, blue: 0.08))
                    .frame(width: 220, height: 340)
                    .overlay(
                        RoundedRectangle(cornerRadius: 90)
                            .stroke(FuryTheme.goldGradient, lineWidth: 6)
                    )
                VStack(spacing: 12) {
                    Image(systemName: "lock.fill")
                        .font(.system(size: 44))
                        .foregroundColor(FuryTheme.gold)
                    Text("SECRET ROOM")
                        .font(.title2)
                        .fontWeight(.bold)
                        .foregroundColor(FuryTheme.gold)
                    Text("ACCESS RESTRICTED")
                        .font(.caption)
                        .fontWeight(.bold)
                        .foregroundColor(.red)
                        .padding(.horizontal, 10)
                        .padding(.vertical, 4)
                        .overlay(
                            RoundedRectangle(cornerRadius: 4)
                                .stroke(Color.red, lineWidth: 1.5)
                        )
                        .rotationEffect(.degrees(-8))
                    Text("LOCKED")
                        .font(.caption)
                        .foregroundColor(FuryTheme.textSecondary)
                }
            }
            Button("Enter Access Code") {
                code = ""
                confirmCode = ""
                keypadError = nil
                isSetup = !AccessCodeStore.hasCode
                phase = .keypad
            }
            .fontWeight(.bold)
            .foregroundColor(FuryTheme.black)
            .frame(maxWidth: .infinity)
            .padding()
            .background(FuryTheme.goldGradient)
            .cornerRadius(12)
            .padding(.horizontal, 40)
            Spacer()
        }
    }

    // MARK: - Keypad

    private var keypad: some View {
        VStack(spacing: 24) {
            Spacer()
            Text(isSetup ? "Set Your Access Code" : "Enter Access Code")
                .font(.title2)
                .fontWeight(.bold)
                .foregroundColor(FuryTheme.gold)
            SecureField(isSetup ? "New access code" : "Access code", text: $code)
                .textFieldStyle(.plain)
                .autocapitalization(.none)
                .disableAutocorrection(true)
                .font(.title2)
                .foregroundColor(FuryTheme.textPrimary)
                .multilineTextAlignment(.center)
                .padding()
                .background(FuryTheme.cardBackground)
                .cornerRadius(10)
                .overlay(
                    RoundedRectangle(cornerRadius: 10)
                        .stroke(FuryTheme.goldDim.opacity(0.5), lineWidth: 1)
                )
                .modifier(ShakeEffect(animatableData: CGFloat(shakeCount)))
                .padding(.horizontal, 60)
            if isSetup {
                SecureField("Confirm access code", text: $confirmCode)
                    .textFieldStyle(.plain)
                    .autocapitalization(.none)
                    .disableAutocorrection(true)
                    .font(.title2)
                    .foregroundColor(FuryTheme.textPrimary)
                    .multilineTextAlignment(.center)
                    .padding()
                    .background(FuryTheme.cardBackground)
                    .cornerRadius(10)
                    .overlay(
                        RoundedRectangle(cornerRadius: 10)
                            .stroke(FuryTheme.goldDim.opacity(0.5), lineWidth: 1)
                    )
                    .padding(.horizontal, 60)
            }
            if let keypadError {
                Text(keypadError)
                    .foregroundColor(.red)
                    .font(.callout)
            }
            Button(isSetup ? "Set Code" : "Unlock") {
                validateCode()
            }
            .fontWeight(.bold)
            .foregroundColor(FuryTheme.black)
            .frame(width: 160)
            .padding()
            .background(FuryTheme.goldGradient)
            .cornerRadius(12)
            Spacer()
        }
    }

    private func validateCode() {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) {
            if isSetup {
                guard !code.isEmpty, code == confirmCode else {
                    keypadError = code.isEmpty
                        ? "Enter a code first."
                        : "Codes don't match. Try again."
                    withAnimation(.default) { shakeCount += 1 }
                    return
                }
                guard AccessCodeStore.save(code) else {
                    keypadError = "Couldn't save the code. Try again."
                    return
                }
                isSetup = false
                withAnimation(.easeInOut(duration: 0.6)) { phase = .unlocked }
            } else if code == AccessCodeStore.load() {
                withAnimation(.easeInOut(duration: 0.6)) { phase = .unlocked }
            } else {
                keypadError = "That code doesn't open this door. Try again."
                withAnimation(.default) { shakeCount += 1 }
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { code = "" }
            }
        }
    }

    // MARK: - Unlocked collection

    private var collection: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("Private Audio Collection")
                    .font(.title)
                    .fontWeight(.bold)
                    .foregroundColor(FuryTheme.gold)
                    .padding(.horizontal)
                Text("Exclusive Content Unlocked · 15 books")
                    .font(.subheadline)
                    .foregroundColor(FuryTheme.textSecondary)
                    .padding(.horizontal)
                LazyVGrid(columns: columns, spacing: 12) {
                    ForEach(secretTracks) { track in
                        trackCard(track)
                    }
                }
                .padding(.horizontal)
                Button("Lock the Secret Room") {
                    audio.stop()
                    withAnimation { phase = .locked }
                }
                .foregroundColor(FuryTheme.gold)
                .frame(maxWidth: .infinity)
                .padding()
                .padding(.bottom, 24)
            }
            .padding(.top)
        }
    }

    private func trackCard(_ track: SecretTrack) -> some View {
        let isPlaying = audio.playingTrackID == track.id
        return FuryCard {
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Text(String(format: "%02d", track.number))
                        .font(.caption)
                        .fontWeight(.bold)
                        .foregroundColor(FuryTheme.gold)
                    Spacer()
                    Text(track.durationLabel)
                        .font(.caption)
                        .foregroundColor(FuryTheme.textSecondary)
                }
                Text(track.title)
                    .font(.headline)
                    .foregroundColor(FuryTheme.textPrimary)
                if isPlaying {
                    ProgressView(value: audio.elapsed, total: track.duration)
                        .tint(FuryTheme.gold)
                    Text(audio.isRealRecording ? "Now playing · recording" : "Now playing · placeholder")
                        .font(.caption2)
                        .foregroundColor(FuryTheme.textSecondary)
                }
                Button {
                    audio.toggle(track)
                } label: {
                    HStack {
                        Image(systemName: isPlaying ? "pause.fill" : "play.fill")
                        Text(isPlaying ? "Pause" : "Play")
                    }
                    .font(.callout)
                    .fontWeight(.semibold)
                    .foregroundColor(FuryTheme.black)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 8)
                    .background(FuryTheme.goldGradient)
                    .cornerRadius(8)
                }
            }
        }
    }
}

// MARK: - Shake effect for wrong codes

private struct ShakeEffect: GeometryEffect {
    var animatableData: CGFloat

    func effectValue(size: CGSize) -> ProjectionTransform {
        ProjectionTransform(
            CGAffineTransform(translationX: 10 * sin(animatableData * .pi * 3), y: 0)
        )
    }
}
