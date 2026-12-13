# USS-NIMITZ-FURY

Top-level home of the USS-NIMITZ-FURY ship. This repository is the source of truth.

## Codespaces

A lean config lives in `.devcontainer/devcontainer.json` (KAN-123, KAN-124, KAN-126). It uses the default Codespaces image so the base container does not count against storage. Features add git and the GitHub CLI. After create it syntax-checks the Bridge scripts and runs the offline tests.

Free use on a personal Free account is two meters, and either one can stop you:

- Compute: 120 core-hours a month. A 2-core machine (this config) is about 60 hours of wall time.
- Storage: 15 GB-month. A stopped codespace still counts. Delete it when the session is done.

Start: Code → Codespaces → Create codespace on `main`. Stop it when you leave the Bridge. Set the idle timeout under 30 minutes in your Codespaces settings. Watch both meters at https://github.com/settings/billing. No secrets. No public DNS.

## Three-way links

- Jira: [KAN-105](https://uss-nimitz-fury.atlassian.net/browse/KAN-105) — Create top repo USS-NIMITZ-FURY
- Jira: [KAN-106](https://uss-nimitz-fury.atlassian.net/browse/KAN-106) — Import other repos into top repo USS-NIMITZ-FURY
- Jira: [KAN-123](https://uss-nimitz-fury.atlassian.net/browse/KAN-123) — Codespaces devcontainer
- Jira: [KAN-124](https://uss-nimitz-fury.atlassian.net/browse/KAN-124) — P1 free-hour note and default image
- Jira: [KAN-126](https://uss-nimitz-fury.atlassian.net/browse/KAN-126) — Merge Dev Container onto main
- Confluence parent: [Backlog 2026-11-16 Dev Lifecycle](https://uss-nimitz-fury.atlassian.net/wiki/spaces/USSDOCS/pages/6914049/Backlog+2026-11-16+Dev+Lifecycle)
- Confluence: [KAN-105 Top repo USS-NIMITZ-FURY](https://uss-nimitz-fury.atlassian.net/wiki/spaces/USSDOCS/pages/7372802/KAN-105+Top+repo+USS-NIMITZ-FURY)
- Existing docs repo (source, to be archived after verified import): [pianomanuel/uss-nimitz-fury-docs](https://github.com/pianomanuel/uss-nimitz-fury-docs)

## Imported repositories

Copies live under `repos/<name>/` on `main` after KAN-106 was squash-merged on 2026-11-19 (merge commit `63b4ce2854fa617fd1578a7b977e83f99a93a08c`). `import/all-repos` was the historical review branch. Upstream sources remain intact; none were archived, deleted, renamed, or transferred by this merge. Any later archival requires a separate review because archiving a GitHub Pages source can stop its live site.

| Source | Method | Verified | Notes |
| --- | --- | --- | --- |
| [uss-nimitz-fury-docs](https://github.com/pianomanuel/uss-nimitz-fury-docs) | git subtree | 1 = 1 files (head 9ee57d32) | history preserved |
| [uss-nimitz-fury-wiki](https://github.com/pianomanuel/uss-nimitz-fury-wiki) | git subtree | 1 = 1 files (head 668d17d2) | history preserved |
| [chosen-s6e1-dawning-study](https://github.com/pianomanuel/chosen-s6e1-dawning-study) | git subtree | 3 = 3 files (head a1c0427b) | history preserved; public GitHub Pages site |
| [star-ship](https://github.com/pianomanuel/star-ship) | git subtree | 120 = 120 files (head 5db402c2) | history preserved |
| [cautious-octo-invention-demo-repository](https://github.com/pianomanuel/cautious-octo-invention-demo-repository) | git subtree | 5 = 5 files (head 42fed493) | history preserved |
| [sand-arch-ocean-garden](https://github.com/pianomanuel/sand-arch-ocean-garden) | git subtree | 181 = 181 files (head c409b584) | history preserved |
| [social-two-way](https://github.com/pianomanuel/social-two-way) | git subtree | 6 = 6 files (head acc8795d) | history preserved |
| [pianomanuel.github.io](https://github.com/pianomanuel/pianomanuel.github.io) | plain copy | 12 of 13 files (head 72fa26ce) | history not copied; one TTS / Deck 13 related file omitted; public GitHub Pages site |
| [pixel-frost-delta-prism](https://github.com/pianomanuel/pixel-frost-delta-prism) | git subtree | 178 = 178 files (upstream main 06932d53) | KAN-152; upstream left intact; preview client secret omitted |
| [MainDB](https://github.com/pianomanuel-com/MainDB) | placeholder | 0 files (empty, no commits) | source left intact |
| [pianomanuel.com](https://github.com/pianomanuel/pianomanuel.com) | plain copy (squash) | 12 files (branch `USS-NIMITZ-FURY`, head dc7bfc4) | 2026-12-13. Default branch only. Open pull requests on that repo are not included. Source left intact. |
| [NimitzFuryApp](https://github.com/pianomanuel/NimitzFuryApp) | plain copy (squash) | 29 files (main 6879f49) | 2026-12-13. Source left intact. The earlier partial tree under `left-brain/native/NimitzFuryApp` was not overwritten. |

## One branch

`main` contains the KAN-106 import merge `63b4ce2854fa617fd1578a7b977e83f99a93a08c`, and later work sits on top of that commit. The rebuild reads the checked out branch, the directories under `repos/`, and the `origin` refs. It does not keep a frozen branch list. A ref that is behind this history and whose checkout would remove files already held here is recorded as superseded and is not merged. The pianomanuel-com project boards numbered 6, 12, 14, 15, and 16 are recorded against the checked out branch. Those boards are not deleted. A second run leaves era notes, event text, and repo notes already stored.

The database rebuild is `python3 left-brain/sql/topdown_rebuild.py --db /tmp/captainslog.sqlite`. It applies the shipped CREATE scripts first, then `left-brain/sql/016_ship_captainslog.sql`, parent before child. It does not drop tables. The SQL Server form, for the Mac when SQL Server is online, is `left-brain/sql/016_ship_captainslog.mssql.sql` (KAN-118). The rebuild registers `META_MUSE` (`left-brain/custom-connectors/META_MUSE`) on that database. Its key is the `META_AI_API_KEY` environment variable and is not stored. Public DNS stays off.

## Not imported

- `pianomanuel/USS-NIMITZ-FURY` — this repository (the source of truth).
- `pianomanuel/glowing-invention` — empty repository; nothing to import or verify.
- `pianomanuel/TTS-i-SURRENDER` — a repository with this name is visible as **private** in GitHub metadata (checked 2026-11-20). Its relationship to Deck 13 is not verified. Metadata only was inspected: no files, source, text, audio, credentials, or backup contents were opened. It was not imported or copied. Private visibility is confirmed; exclusive Captain Robert access is **not** verified by this metadata check. Keep it source-only and private; do not copy, index, publish, archive, or change permissions without explicit Captain authorization.
- Named repos not found under `pianomanuel` or `pianomanuel-com`: uss-surrender, uss-nimitz-fury-site, revelation-study, uss-nimitz-fury-fleet, uss-nimitz-fury-work. (STARSHIP is imported as `star-ship`.)
- `pianomanuel/STARSHIP-USS-NIMITZ-FURY` (head 06932d53, 178 files) matches `repos/pixel-frost-delta-prism` already on `main`. It was not copied again.
- `pianomanuel/USS-NIMITZ-FURY-mirror` is a mirror of this repository. It was not nested inside itself.
- Private surrender repositories were not copied.

## Rules

- No secrets in this repository. `.env` and credential files are left out of imports.
- Never overwrite or delete the last working version.
- Private TTS / Deck 13 content is not imported here. A private repository is visible in account metadata, but Captain-only collaborator access has not been independently verified.
- To unarchive a source repository later: GitHub → the repo → Settings → Danger Zone → Unarchive this repository, or `gh repo unarchive OWNER/REPO`.
