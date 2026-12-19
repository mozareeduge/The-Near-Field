# Release card — Near Field (Nearby Field)

**Release date:** 2026-12-19  
**Commit SHA:** f00398e (HEAD)  
**Version:** Nearby Field v1.0.0  
**Portfolio work:** The Near Field — locative literary web artwork

## Live surfaces

| Surface | URL | Notes |
|---|---|---|
| Web app | https://mozareeduge.github.io/The-Near-Field/ | GitHub Pages; CSP `<meta>` with `connect-src` baked from `VITE_API_BASE` |
| API (Worker) | https://nearby-field-r2.mozareeduge.workers.dev | Cloudflare Worker; `RATE_LIMITER` Durable Object + Workers AI bindings active; `ALLOWED_ORIGINS` locked to the GitHub Pages origin |

## Policy version

**Current release:** model access via the Cloudflare Workers AI binding directly (`GATHERER_MODEL` / `SYNTHESIZER_MODEL` per `.env.example`). The Gatherer/Synthesizer schemas, prompts, validators, and the one-retry repair loop are frozen and tested (see `packages/nearby-narrative/tests/` and `tests/round2-pipeline.test.mjs`).

**Planned (Phase N1):** `near-field-production-v1` — the `mozare-prism` gateway contract from Plan A §A3, replacing direct Workers AI calls so provider credentials, retries, and fallback policy live outside the artwork. This release card will be rewritten when the gateway lands.

## Enabled optional providers

| Provider | State | Behaviour when unset |
|---|---|---|
| ORS routing (`ORS_API_KEY`) | not set | Movement stays `RELATIONAL_UNVERIFIED` (spatial order only; never fabricated as verified) |
| MapTiler geocoding (`MAPTILER_API_KEY`) | not set | Search falls back to the bounded Wikipedia coordinate-search path |
| Workers AI | set (binding) | Model provider for Gatherer / Synthesizer |

## Verification status

**Verdict:** `READY_WITH_KNOWN_RISKS` — see `RELEASE_STATE.md` and `KNOWN_LIMITS.md`.

**Proof actually captured in this environment:**
- Deterministic/static suites green: 35/35 Node tests (app + worker + security + rate limiting), 14/14 canonical Nearby Narrative skill tests, both static UI contracts
- Real builds clean: `npm --workspace apps/web run build`, `npm --workspace apps/worker run check` + `wrangler deploy --dry-run`
- Real local HTTP against a real running Worker (`wrangler dev --local` + `vite dev`)
- Real Playwright interaction against the real `apps/web` component tree (desktop, mobile, narrow 320px, reduced motion)

**Proof gaps (not defects; live-provider behaviour this sandbox cannot reach):**
- Live ORS routing (`VERIFIED` movement against the real API)
- Live Workers AI Gatherer/Synthesizer calls / Round-3 comparative model evaluation
- Live MapTiler geocoding
- Rate limiter against real Cloudflare edge traffic
- OpenFreeMap map-tile rendering (proxy returns 403)

Each gap names exactly what closes it in `KNOWN_LIMITS.md`. No document in this release says "live" where the evidence only says "built" or "dry-run" — every live claim is qualified by its proof boundary.

## One-page state table

| Work item | verified locally | verified in CI/deployment logs | verified live | unverified |
|---|---|---|---|---|
| Web build (Vite + TypeScript) | clean build | GitHub Pages deploy + `actions/deploy-pages` succeeded | — | live pixel/tile rendering |
| Worker build + deploy dry-run | clean `tsc` + `wrangler deploy --dry-run` | Worker deployed via `deploy-worker.yml`; bindings table present | — | rate limiter under real edge traffic |
| Search (Wikipedia fallback) | real local HTTP, clean 400/502 bodies | — | — | live MapTiler geocoding (key unset) |
| Field / gather / synthesize | schema validation + one-retry repair loop tested | — | — | live Workers AI literary calls |
| Movement (VERIFIED / downgrade logic) | tested vs mocked ORS responses | — | — | live ORS routing |
| Rate limiting | 9/9 unit tests vs fake Durable Object stub | binding + `new_sqlite_classes` migration resolve | — | real concurrent edge traffic |
| CORS / security headers | 6 security tests pass | `ALLOWED_ORIGINS` set on deploy | — | `X-Frame-Options` etc. (GitHub Pages cannot serve) |
| Map tiles | layout verified independent of tile rendering | — | — | OpenFreeMap tile rendering (403 via proxy) |

## Schema freeze

The Gatherer/Synthesizer schemas (`GATHERER_SCHEMA` / `SYNTHESIS_SCHEMA` in `apps/worker/src/round2.ts`), role prompts, and test fixtures are frozen before any gateway integration. The canonical skill suite (`packages/nearby-narrative/tests/run_tests.py`, 14/14) and `tests/round2-pipeline.test.mjs` assert the payload boundary directly. No rule or behaviour change is made by this card.

---
*This card is the single dated release record for v1.0.0. Historical notes are marked historical or rewritten; it is the authority for version, URLs, and proof status (Plan A shared rule, layer 4 — Release).*
