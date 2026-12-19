# Backlog: The Near Field
Now: Worker deployed with LLM/API hard timeouts (fixes indefinite api/gather hang); web changes (API timeouts + orientation intro + identity) committed and pushed but GitHub Pages deployment blocked by account billing; next is Version A packaging of the nearby-narrative skill (docs only)

## Open (top = next)
### S1 Skill v7.1.1: trigger description, evals, INSTALL, CHANGELOG, TRACEABILITY (plan Version A, tasks A1-A4)
- ask: Version A of the multihost plan (docs/archive/hermes/2026-09-12_all-versions-completion.md, old plan file kept as history; sequencing truth MULTIHOST_EXECUTION_PLAN.md)
- done means: packages/nearby-narrative has a plain-phrase trigger description (at most 1024 characters), tests/trigger_evals.json (20 queries), INSTALL.md (bare copy, zip upload, MANUAL_TWO_CHAT), CHANGELOG.md and TRACEABILITY.md (notes the CI-condensed GATHERER.md divergence); no rule or behaviour change; the skill suite stays 18/18
- check: `python -c "import os,sys;sys.exit(not all(os.path.isfile('packages/nearby-narrative/'+f) for f in ('INSTALL.md','CHANGELOG.md','TRACEABILITY.md','tests/trigger_evals.json')))" packages/nearby-narrative/INSTALL.md && python packages/nearby-narrative/tests/run_tests.py`
- state: none of the four files exists today; the skill suite passes 18/18 and `npm test` 39/39 (both run 9 Dec); A5 (licence) waits on him

### S2 Version B: remote MCP server and App UI plugin
- ask: none (open in MULTIHOST_EXECUTION_PLAN.md; 0% built, spec in the handoff zip 05_MCP_TOOL_CONTRACT.md)
- done means: MCP server per the contract runs on the worker with its deterministic suite green, using the fallback map state; no credentials needed to test
- check: `node --experimental-strip-types --test tests/mcp.test.mjs`
- state: not started; the test file tests/mcp.test.mjs is still to be written (the existing 39 tests pass)

## Waiting on Mohammad
- G1 licence for the portable skill (frontmatter `license:`; proposal MIT with a NOTICE if he says "pick"); G2 whether MapTiler/ORS keys ever ship or the fallback map is the released look; G3 the verdict on literary equivalence across hosts; G4 whether to register the multihost release in mozare-wiki
- Decide the 2 uncommitted Round-4 edits (apps/web/src/App.tsx, apps/worker/src/index.ts) and QA_ROUND4_SCENARIOS.md: commit, park or discard; agents must not guess
- 9router for production: run the tunnel (`node scripts/expose-9router.mjs`) and add two repo secrets, or stay on OpenRouter (live now, no machine dependency); optional repo variable `VITE_MAPTILER_KEY` for faster tiles
- Design overhaul (Workstream B): his pick of direction, palette and font (everything open)
- The workflow comments in .github/workflows/deploy-pages.yml and deploy-worker.yml still say "see NEXT_STEPS.md", now archived under docs/archive/ (cosmetic)

## Done (newest first, one line each)
