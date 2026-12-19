# The Near Field (Nearby Field)

## How to work here (any harness, any model) - these project rules win over any global rules
1. Read this file, then the `Now` line and the top item of BACKLOG.md. Nothing else until the task needs it.
2. "Where are we?" = Now line + Open titles + Waiting. If `git log -1` is newer than the Now date, say the Now line may be stale and read `git log -5 --oneline`.
3. "Continue" = take the top open item (or the one named). Update the Now line; do it; run its check.
4. Done only when its check passes AND covers every `done means` line. Never edit or write the check of the item you are doing: a `frozen:` check is fixed; if a check is missing or wrong, say so under `state:` and leave the item open. Close only with `tk tool proj done <id>` (it refuses a failing or changed check); never move an item to Done by hand.
5. Small ask = a fix, rename, wording or question that fits one sitting and adds no feature. Just do it and check it. No backlog item, no report file, no gate, no receipt, no versions.py copy (git keeps history). One Done line is optional.
6. New work he asks for: add it to Open with his words, a done-means and a real check, where he says (default: bottom).
7. Durable knowledge (a decision, a fact, a lesson) goes in the wiki (`Wiki:` line), never in BACKLOG.md or here.
8. Do not use Core, Jimmy, missions.py, .maws, 0xBrain or any board for this project, even if global rules say so.
## This project
Locative literary web artwork: a place becomes a bounded Wikipedia evidence field, a selection of 1-5 places, an optional verified walking route and one English paragraph that depends on that local field. It must not read as AI chat, a trip planner, a GIS dashboard or a SaaS product. Live: https://mozareeduge.github.io/The-Near-Field/ (web), https://nearby-field-r2.mozareeduge.workers.dev (API).
Layout: `apps/web` (React + TypeScript + MapLibre), `apps/worker` (Cloudflare Worker), `packages/nearby-narrative` (canonical skill), `NEXT_ROUND_INPUT/` (frozen authority and evidence). Sequencing truth: `MULTIHOST_EXECUTION_PLAN.md`.
Run/Check: `npm test` (39 tests), `python packages/nearby-narrative/tests/run_tests.py` (18 tests), `npm run qa`.
Wiki: README.md (no separate wiki yet: durable knowledge is `NEXT_ROUND_INPUT/authority/`, `ARCHITECTURE.md`, `KNOWN_LIMITS.md`)

## His rules here (old long CLAUDE.md and the 6 Sep handoff: docs/archive/)
- Design is locked: read `NEXT_ROUND_INPUT/authority/10_PRODUCT_AND_INTERACTION.md` and `12_VISUAL_CARTOGRAPHIC_SYSTEM.md` before any UI change; LOCKED sections are not reinterpreted; deep-ground `#0B0C0C` stays. Authority docs win over StyleSeed.
- StyleSeed is only a craft gate (`/ss-score`, `/ss-review`, `/ss-lint`, `/ss-a11y`, `/ss-verify`); never run its setup/build/restyle or adopt its Tailwind/shadcn scaffold (`STYLESEED.md`).
- 9router calls must stream (`stream:true`); the free tier rate-limits, so space heavy runs 2-3 minutes apart. Worker deploys are path-filtered to `apps/worker/**`; web-only commits need `gh workflow run deploy-worker.yml`.
- Test the adversarial cases before saying ready; render and screenshot before any visual claim.
