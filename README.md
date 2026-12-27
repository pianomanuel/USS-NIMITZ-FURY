# NimitzFuryApp — native iOS app (SwiftUI)

Black-and-gold starship app: **Login → Bridge → TTS Secret Room**.
Local-only build; nothing has been pushed to GitHub.

## Open and build (on the Mac)

1. Open `NimitzFuryApp.xcodeproj` in **Xcode 15+** on the Mac.
2. Select the **NimitzFuryApp** scheme, target **iOS 17+** (any iPhone simulator or device).
3. Signing: set your own **Development Team** in Signing & Capabilities
   (CODE_SIGN_STYLE is Automatic; the team is intentionally blank).
4. Enable the **Sign in with Apple** capability if not already on
   (entitlement `com.apple.developer.applesignin` is declared in
   `NimitzFuryApp/NimitzFuryApp.entitlements`).
5. Build & run (⌘R).

> Written on Linux without Xcode — the Swift was written carefully against
> the iOS 17 SDK but has not been compiled. Expect to fix small issues on
> first build; the project structure, target, and phases are standard.

## App flow

- **LoginView** — "Nice to see you Robert. We are one." Real
  `ASAuthorizationAppleIDButton` for Apple; mock "Sign in with Google"
  button (clearly marked demo). No password field anywhere.
- **BridgeView** — six crew stations (Captain J. Robert Manuel, First
  Officer Eve-AI, Uhura Comms, Data Metadata, Scotty Engineering,
  Navigator), ship status chips, the Captain's mantras, and the door to
  the Secret Room. Styling reuses the `FuryTheme` black-and-gold theme
  from the `NimitzFury` Swift package scaffold (`~/workspace/native/NimitzFury/`).
- **SecretRoomView** — ornate locked door ("Secret Room", "Access
  Restricted") → access-code keypad (wrong codes shake and are rejected;
  **your access code** unlocks) → 15-book Private Audio Collection grid with
  play/pause, progress, and a "Lock the Secret Room" button.

## Audio: what's mock vs real

- **Real:** the 15 USS-Surrender recordings are bundled in
  `NimitzFuryApp/AudioAssets/` (local-only, never committed). The player
  plays the real MP3 when it finds one and falls back to the placeholder
  for any track without a bundled file.
- **Placeholder:** a track without a bundled MP3 plays generated silent
  audio (2s silent WAV looped via `AVAudioPlayer`) while a timer drives
  the displayed duration. The UI labels these "Now playing · placeholder".
- **Adding the real recordings:** the 15 MP3s are bundled in
  `NimitzFuryApp/AudioAssets/` (see its README for the exact filenames
  and source). `AudioAssets` is a folder reference, so new files are
  bundled automatically. The player prefers a bundled MP3 over the
  placeholder with no code changes.

## Project layout

```
NimitzFuryApp/
├── NimitzFuryApp.xcodeproj/      # Xcode project (iOS 17, SwiftUI lifecycle)
└── NimitzFuryApp/
    ├── NimitzFuryApp.swift        # @main entry
    ├── ContentView.swift           # Login → Bridge flow switch
    ├── FuryTheme.swift             # black-and-gold theme (from scaffold)
    ├── Info.plist
    ├── NimitzFuryApp.entitlements  # Sign in with Apple
    ├── Models/ShipContent.swift    # crew, mantras, 15 USS-Surrender books
    ├── Auth/AuthSession.swift      # demo session + real Apple auth handler
    ├── Views/{Login,Bridge,SecretRoom}View.swift
    ├── Audio/PlaceholderAudio.swift# silent-audio player + WAV generator
    ├── AudioAssets/                # folder reference — drop real MP3s here
    └── Assets.xcassets/            # AppIcon (empty) + gold AccentColor
```

## Rules honored

- SwiftUI only, no storyboards. No secrets or keys in code. No network calls.
- Bundle id: `com.pianomanuel.nimitzfury`.
