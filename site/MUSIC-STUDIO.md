# Music Studio — Library floor

Public room on the Library floor of pianomanuel.com. Rated E.

## Floor choice

The Library is already named as the floor where the crew builds. Music Studio is a making room, so it sits on that floor. Listen stays on its own gated deck and is not used for this room.

Reach the room from:

- `library.html` — Library station menu, Music Studio control
- Ship decks menu on the public pages
- `music-studio.html` directly

## What works now

- Apple audio: `media/studio/studio-etude.mp3` in a standard `<audio>` element (`controls`, `playsinline`)
- Apple video: `media/studio/studio-slate.mp4` in a standard `<video>` element (`controls`, `playsinline`, H.264 + AAC)
- Mac, iPhone, and iPad can `GET data/public-main-catalog.json` with no credentials
- The room code reads that same public catalog

## What is still blocked

The private main database is not opened from this public site.

A live private connection still needs:

1. A server-side gate (this repo is static files)
2. Credentials that stay on the server, never in the client or the repo
3. A Captain decision about which private records, if any, may leave the private trunk

Until those exist, Mac and iOS devices can use the public catalog only.

No Azure. Free static hosting only.
