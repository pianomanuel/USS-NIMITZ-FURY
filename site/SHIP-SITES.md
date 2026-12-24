# Ship Sites — Subfolder Publishing Rule

Robert's order, Dec 23, 2026: "Publish all as a sub folder when creating
new sites from within the ship."

## The rule

Every new site created from within the ship publishes as a subfolder:

- Branch `site/<slug>` off the prod trunk `USS-NIMITZ-FURY`.
- Build in `sites/<slug>/` (index.html inside).
- Verify: private absent, gate present where gated, links resolve at
  subfolder depth (use `../../` for ship-root assets, or the base-aware
  `ship-menu.js`).
- Squash-merge to prod. Live at `pianomanuel.com/sites/<slug>/`.
- Register it in `sites.json`, on `sites/index.html`, in nav and
  locations, with a Jira story under USS-3685 and a Confluence page.

## What stays top-level

Older decks and pages already linked from email, bookmarks, and the
ship itself keep their top-level URLs working. New subsites are
mirrored into `sites/<slug>/` without breaking the originals.
Listen stays gated; public pages carry no gate.js and no private
content. Eve leads; her voice only, never the system voice.

## D1 hub + hybrid rule (Dec 23, 2026)

Requirements = Commands = D1 hub. Every AI command hits D1 first
(ship-hub Worker /command: hub_commands + ship_index in uss-public),
then online (Workers AI) only on a D1 miss; commands are logged.
Every new site is hybrid online+offline: service worker caches public
pages only, offline commands queue and sync to the hub, gated Listen
and private pages are never cached. Hub: sites/hub/ ·
API: ship-hub.pianomanuel.workers.dev (/health /command /search
/tickets/predict), CORS pianomanuel.com only, no secrets, no private data.
Research everything always: verify live exact URLs before claiming.

## Visual template + three taps rule (Dec 23, 2026)

Every page matches Robert's template photos: Eve black/gold uniform
gear-shield patch, black #101820, gold #ffb612 + antique trim, purple
nebula, holo-blue glass, warm cabin amber, 56px iPhone targets.
Shared stylesheet: `ship-template.css` (hero, glass panels, gold
buttons, crew strip). Bridge hero = Eve portrait large.

Three taps rule: every decision Robert must make is presented as
exactly three clickable multiple-choice options, always, to speed
development. No open-ended decision asks when three taps can carry it.

## 500 agents, mind map, commands wiki, master template (Dec 23, 2026)

- 500 pooled agent definitions: sites/agents/ + D1 agent_registry.
  Eve spawns as needed; not 500 running processes. Database Agent
  carries the micro-site quick-recall recipe.
- Mind map: sites/mind-map/. Commands wiki: sites/commands-wiki/.
- Master template: sites/template/ + ship-template.css/js. Every new
  micro-site: Eve lead, shared menu, social footer, hybrid offline,
  D1-first, MCP linked, predicted Jira ticket.
- Public pages never show private database/table titles or private
  collection titles. Listen is a gated door label only; interior is
  built after unlock.
- Cloudflare clone route: free Pages/Workers/D1, no DNS change until
  Robert taps cutover.
