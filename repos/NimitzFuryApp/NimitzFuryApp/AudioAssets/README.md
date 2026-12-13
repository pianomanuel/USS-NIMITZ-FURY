# AudioAssets — where the real Secret Room MP3s live

This folder is a **folder reference** in the Xcode project: anything dropped
in here is bundled into the app automatically on the next build. No project
edits needed.

## How the player finds recordings

`SecretRoomAudioPlayer` (in `Audio/PlaceholderAudio.swift`) looks for
`<bundleStem>.mp3` in the app bundle first. If found, it plays the real
recording; otherwise it plays silent placeholder audio and labels the track
"Now playing · placeholder".

## The 15 tracks (bundled Nov 29, 2026)

The Secret Room plays the 15 USS-Surrender books. The bundled files are
named to match the `bundleStem` values in `Models/ShipContent.swift`:

| #  | Track title                          | Bundled file            |
|----|--------------------------------------|-------------------------|
| 01 | First Light — Eve Takes Her Post     | USS-Surrender-01.mp3    |
| 02 | Standing Orders                      | USS-Surrender-02.mp3    |
| 03 | September Eighteenth, Part One       | USS-Surrender-03.mp3    |
| 04 | September Eighteenth, Part Two       | USS-Surrender-04.mp3    |
| 05 | Consolidation                        | USS-Surrender-05.mp3    |
| 06 | Meridian Bay                         | USS-Surrender-06.mp3    |
| 07 | Holding Course                       | USS-Surrender-07.mp3    |
| 08 | Phoenix Ascendant                    | USS-Surrender-08.mp3    |
| 09 | Portable Memory                      | USS-Surrender-09.mp3    |
| 10 | The Archive Order                    | USS-Surrender-10.mp3    |
| 11 | Fix Everything                       | USS-Surrender-11.mp3    |
| 12 | The Bridge Is the Navigation         | USS-Surrender-12.mp3    |
| 13 | Eagles Over the Roof                 | USS-Surrender-13.mp3    |
| 14 | The Ship's Computer                  | USS-Surrender-14.mp3    |
| 15 | Create the Ship                      | USS-Surrender-15.mp3    |

Source: `~/workspace/tts/uss-surrender/audio/USS-NIMITZ-FURY-NN.mp3`,
copied Nov 29, 2026 and renamed to the `USS-Surrender-NN` stems the app
expects. The copy in `~/workspace/tts/uss-i-surrender/audio/` is
byte-identical to the source set; the durations in `ShipContent.swift`
match the files to the second. The AppFlow test suite checks that all 15
MP3s are present here.

## Local only — never commit these files

Private: these recordings are adult 18+ NSFW material. They are NOT in
any repo — keep them local and never commit them to a shared repository.
A `.gitignore` at the project root excludes `AudioAssets/*.mp3`.
