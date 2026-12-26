# Combined projects

Recorded 2026-12-26. One ship: USS-NIMITZ-FURY.

## Live

- https://pianomanuel.com is live. GitHub DNS is configured.
- Source repo: https://github.com/pianomanuel/pianomanuel.com (default branch USS-NIMITZ-FURY).
- Pages stay on that repo until a separate hosting decision.

## Projects under this ship

| Project | Role | Status |
| --- | --- | --- |
| pianomanuel/USS-NIMITZ-FURY | Public-clean monorepo. Source of truth for the public site snapshot. | This repo |
| pianomanuel/pianomanuel.com | Live site. Trunk USS-NIMITZ-FURY. | Live |
| pianomanuel/NimitzFuryApp | Native iOS app. | Separate, to fold in |
| pianomanuel/STARSHIP-USS-NIMITZ-FURY | Starship build. | Separate, to fold in |
| pianomanuel/USS-NIMITZ-FURY-mirror | Mirror. | Private |
| pianomanuel/USS-NIMITZ-FURY-private-archive | Private archive. | Private |
| pianomanuel/workflows-starter-template | Starter. | Archived |

## Combine rule

One source of truth. Other repos point here or are imported under `repos/<name>/`. Do not delete a last working copy. Private archive and mirror stay private.
