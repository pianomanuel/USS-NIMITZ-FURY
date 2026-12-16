# Zephyr Triple — cycle mapping (2026-12-16)

Trifecta for this work: PENDING parent filing (new Jira ticket + new Confluence page + GitHub branch link).
Once filed, add `trifecta: required` plus the three real links here so ZC-3 strict lint enforces them.
(SQA-600 below is the open item named in the order, status not re-verified here.)

| Cycle | Name | Trigger | Checks | Entry | Exit (pass gate) |
|---|---|---|---|---|---|
| ZC-1 | Smoke | PR + push to main / sqa/** / ci/** | gate/private404, JS syntax, seed-page links (≤12 pages) | Any commit | All checks pass; broken internal link = fail |
| ZC-2 | Regression | Nightly cron 07:17 UTC + manual | ZC-1 + deep crawl (≤60 pages) + trifecta lint (warn) | ZC-1 green on main | No new broken links vs prior artifact |
| ZC-3 | Go-Live | Manual dispatch only, `prod` environment | ZC-2 deep (≤120 pages) + trifecta lint **strict** | Release candidate built dev→www | **ZC-3 PASS required before prod publish** |

## Test cases → automation

| Zephyr case | Check in `scripts/sqa_check.py` | Cycles |
|---|---|---|
| TC-GATE-01 Private paths absent (404) | `gate_private404.private_404` | ZC-1/2/3 |
| TC-GATE-02 Public pages gated (gate.js referenced + present) | `gate_private404.gated_pages` | ZC-1/2/3 |
| TC-JS-01 All same-origin JS parses | `js_syntax` (`node --check`) | ZC-1/2/3 |
| TC-LINK-01 No broken internal links | `links.broken` | ZC-1 shallow, ZC-2/3 deep |
| TC-TRI-01 Work record carries Jira+Confluence+GitHub | `trifecta` (opt-in `trifecta: required`) | ZC-2 warn, ZC-3 strict |

Prevention rule baked in (Dec 15 lesson): publish requires **both** private-absent
**and** public-gated — TC-GATE-01 and TC-GATE-02 run in every cycle, never one alone.

## Open-item mapping

| Item | State per order | Mapped cycle | Action |
|---|---|---|---|
| SQA-600 | open (named in Robert's order; not re-verified in this staging) | ZC-1 entry blocker candidate | Confirm scope/status in Jira; link its test cases to TC-* above, then close only on ZC-3 evidence artifact |
| Zephyr licence/trial | Earlier local record (Oct 2026 workflow note) said Zephyr retired, cases tracked as Jira issues — **conflicts with this order's Zephyr naming** | — | Keep ZC-1/2/3 names either way: cycles live in Zephyr if active, else as Jira test issues with same IDs. No paid tier, no card. Parent to confirm which. |

## Evidence
Each run uploads `sqa-<cycle>.json` artifact. Attach/link that artifact (or its run URL)
to the Jira ticket + Confluence page — that closes the trifecta for the release.
