# Audio / video format policy — USS-NIMITZ-FURY

Robert, Dec 22 2026.

- MP3: 320 kbps floor. MP3 is lossy, never lossless.
- Lossless master: WAV (PCM) kept beside every MP3.
- Video: MP4 only (H.264 + AAC, playsinline for iPhone).
- Eve voice only: EveVoice pauses track/video audio before speaking,
  rate clamped 0.8–1.0, stop() cancels speech.
- Audit Dec 22 2026 (prod): 1 MP3 (studio-etude, was 35 kbps — now
  320 kbps + WAV master, re-encoded up; no detail added), 2 MP4
  (studio-slate, opening 45s b64). No m4a/ogg/webm/mov on prod.
- Binary ships as .b64 blob-decoded (GitHub connector is text-only).
