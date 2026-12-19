# Nearby Field — All Versions Completion Plan (Skill → MCP Plugin → Distributions)

> **For Hermes:** Execute task-by-task in this session's loop. Per the owner's standing rule
> (AUTO-CONTINUE): run to the end of each version, deliver a "test me" handover line, then
> **keep going** into the next version without waiting. Pause only at owner gates.

**Goal:** Finish all three distribution versions of Nearby Field from the existing spec: (A) the portable
skill v7.1.0 (≈90% done), (B) the remote MCP server + App UI plugin (0% built, spec ready), (C) the
ChatGPT / Claude / Claude-Code / generic distributions (spec + scaffolds ready in the handoff zip).

**Authority chain (do not violate):**
1. Owner explicit instruction (this chat) →
2. `MULTIHOST_EXECUTION_PLAN.md` (repo root — the sequencing truth) →
3. `NEXT_ROUND_INPUT/authority/*.md` (product/design lock, especially `10_`, `12_`, `15_`) →
4. Handoff zip `~/Downloads/Nearby_Field_Multihost_Claude_Code_Handoff_v1.0.zip` (`05_MCP_TOOL_CONTRACT.md`,
   `06_CHATGPT_DISTRIBUTION.md`, `07_CLAUDE_INTERACTIVE_DISTRIBUTION.md`, `08_CLAUDE_CODE_PLUGIN.md`, `scaffolds/`) →
5. `CLAUDE.md` / `HANDOFF-2026-09-06.md` (repo operating rules) →
6. This plan's concrete file choices.

**Repo:** `C:\Users\Zarinpal\Documents\Personal Formal Documents\Artworks\digital art\The Near Field\The-Near-Field`
(github.com/mozareeduge/The-Near-Field). Current `main` @ `f00398e`; two **uncommitted R4 edits**
(`apps/web/src/App.tsx`, `apps/worker/src/index.ts`, `QA_ROUND4_SCENARIOS.md`) — separate workstream,
DO NOT commit or revert them from this plan's tasks; commit R4 separately before Task 1.1 or carry as-is.

**Harness loop model (every version):**
1. Build task-by-task, each gated on a runnable suite (TDD; deterministic-first — no credentials needed).
2. Commit per task with conventional messages. Never merge across builds; evidence binds to the SHA.
3. When a version reaches READY_FOR_OWNER_TEST: post a handover block (live URL/path + 3 concrete things
   to try + expected latency + honest known limits) — per `handover-qa-discipline`, adversarial cases
   driven BEFORE declaring ready, no "prototype/fallback/TODO" strings visible, video/screenshot proof of
   the main flow.
4. Immediately continue to the next version's Phase 0. Owner test results fold in when they arrive.
5. Owner gates G1–G4 (below) are hard pauses for a *decision*, not for building — scaffold around them,
   flag, keep moving on gate-free work.

---

## Owner gates (blockers by design — resolve by asking, do not guess)

| Gate | Decision | Blocks | Plan behavior |
|---|---|---|---|
| **G1** | License for the portable skill (frontmatter `license:`) — attribution is an artistic decision | Skill publish (A6) | Build A1–A5 anyway; at A6 ask. Default proposal if he says "pick": `MIT` with a NOTICE naming Mozare as author. |
| **G2** | Do MapTiler/ORS keys ever ship, or is the fallback state the released aesthetic? | MCP Phase 5 verdict | Proceed with fallback state (current live aesthetic); flag before the final verdict. |
| **G3** | Host literary-equivalence verdict (Workers AI vs ChatGPT vs Claude vs harness, same frozen packets) | after live-host QA | Record comparative evidence; verdict is the owner's. |
| **G4** | Mozare-wiki registration of the multihost release | Phase 6.5 | Only on explicit approval; never write into wikis otherwise. |

---

## VERSION A — Portable skill `nearby-narrative` v7.1.0 → publishable v7.1.1 (docs+packaging only, no rule changes)

**Ground truth already verified (2026-09-12):**
- `packages/nearby-narrative/` = v7.1.0, suite **18/18 PASS** (ran: `python packages/nearby-narrative/tests/run_tests.py`).
- Byte-identical to master package (`~/Downloads/nearby-narrative-v7.1.0-master-package.zip`,
  `NEARBY_NARRATIVE_FINAL/skill/nearby-narrative/`) for SKILL.md, RETRIEVAL, RUNTIME, all 4 schemas, all 5 scripts, tests.
- `GATHERER.md` differs: in-repo is the 349-word CI-condensed variant (350-word budget); master is 237-word
  pre-condense. **Keep in-repo** (it passed the CI release gate; the condensed rules are mirrored in the
  worker's embedded prompt — record this divergence in the traceability note, do not "re-sync").
- Missing entirely: `INSTALL.md`, trigger evals, `license:` frontmatter field, `CHANGELOG.md` in-repo,
  plugin manifests (see Version C for those).
- Skill body is 49 lines (< 500 limit ✓); description is 236 chars (< 1024 ✓) but lacks plain-phrase triggers.

### Task A1 — Description trigger upgrade + conformance audit (no behavior change)
**Files:** Modify `packages/nearby-narrative/SKILL.md` frontmatter only.
1. Rewrite `description:` for strangers, adding plain phrases per `agent-skill-packaging`:
   current keywords (locative, cartographic, micro-narrative) PLUS: "write a story about where I am",
   "nearby places paragraph", "story from real places around me", "Wikipedia-grounded fiction",
   "place-based story". Keep ≤ 1024 chars, "Use for X; use when Y" shape.
2. Run the spec conformance checklist (name matches dir ✓, body < 500 lines ✓, portable-core frontmatter only).
   Note: frontmatter currently uses `compatibility` + `metadata` — both portable-legal; do NOT add
   host-specific keys.
3. Verify: `python packages/nearby-narrative/tests/run_tests.py` still 18/18 (SKILL.md not parsed by tests,
   but run anyway — regression discipline).
4. Commit: `docs(skill): rewrite description for plain-phrase triggering`.

### Task A2 — Trigger eval suite (~20 queries)
**Files:** Create `packages/nearby-narrative/tests/trigger_evals.json` + `tests/README-trigger.md`.
1. Write 20 eval queries in JSON: ≥8 should-trigger (incl. no-code phrasings: "write a story about where I
   am", "a paragraph about the streets near me", "turn these three real places into one paragraph"),
   ≥8 should-NOT ("write any short story", "summarize this Wikipedia page", "give me driving directions",
   "write a poem", "translate this paragraph"), ≥4 edge ("a story set in Yazd" — trigger;
   "fix my essay about Paris" — no-trigger; "map my walk" — no-trigger; "near field communication" — no-trigger).
2. Each entry: `{query, expect: trigger|no_trigger, note}`. This is a reviewed artifact, not an automated
   harness — the fresh-context test (Handover A) executes it manually.
3. Commit: `test(skill): 20-query trigger eval set`.

### Task A3 — INSTALL.md with all paths incl. MANUAL_TWO_CHAT
**Files:** Create `packages/nearby-narrative/INSTALL.md`.
Content (per plan task 4.2 and `agent-skill-packaging` step 4):
1. **Bare-copy path** (zero friction): copy the `nearby-narrative/` dir into the client's discovery path
   (`.agents/skills/`, `.claude/skills/`, Hermes `~/AppData/Local/hermes/skills/`, Codex equivalent).
   State the 3 prerequisites: Python 3 for `scripts/`, optional network, two fresh model calls.
2. **claude.ai / Skills API zip upload path**: zip the directory (no parent folder), note
   cross-client frontmatter rule.
3. **MANUAL_TWO_CHAT walkthrough** (the no-code path, from `references/RUNTIME.md` P1/P2 profiles):
   numbered copy-paste recipe a human runs in ANY chat tool: (a) paste location → Gatherer prompt +
   candidate payload (use prepared field or let the tool search), (b) copy gatherer output through
   `scripts/validate.py` logic described in prose, (c) paste into fresh chat with Synthesizer prompt,
   (d) self-check the 7 invariants. Label it non-isolated when same-context.
4. **Capability profile table** copied from RUNTIME.md: P2_DIRECT / P2_AGENT / P1_COMPAT / MANUAL_TWO_CHAT.
5. Commit: `docs(skill): INSTALL.md with plugin-less install paths and MANUAL_TWO_CHAT walkthrough`.

### Task A4 — Carry CHANGELOG + traceability into the repo
**Files:** Create `packages/nearby-narrative/CHANGELOG.md` (copy from master package `NEARBY_NARRATIVE_FINAL/CHANGELOG.md`,
then append a v7.1.1 entry: docs/packaging only, no rule changes — list A1–A3); Create
`packages/nearby-narrative/TRACEABILITY.md` (skill version, suite size, SHA256 of SKILL.md + both role files,
note on the GATHERER.md CI-condense divergence + mirrored embedded prompt in worker, master-package SHA
reference from `SHA256SUMS.txt`).
Commit: `docs(skill): changelog + traceability chain`.

### Task A5 — License field (G1)
1. Ask the owner (one question, options: MIT / CC BY 4.0 / CC BY-NC / all-rights-reserved / "you pick").
2. Set `license:` in SKILL.md frontmatter + a LICENSE note in INSTALL.md attribution section.
3. Commit: `feat(skill): set license (G1 decision)`.

### Task A6 — Package + fresh-context test handover (READY_FOR_OWNER_TEST #1)
1. Zip the skill directory: `$LOCALAPPDATA/Temp/nf_skill_v7.1.1.zip` → verify by re-extract + run suite
   from the extracted copy (18/18).
2. Run the conformance checklist from `agent-skill-packaging` (all boxes).
3. **Handover block to owner:** install into a FRESH Hermes profile (or `.agents/skills/` in a scratch
   Claude Code repo) and run 3 trials: (a) trigger check with 3 eval queries, (b) one full Taft-style
   run end-to-end, (c) one no-code MANUAL_TWO_CHAT run in a plain chat. Expected: paragraph, ≤8 relations,
   honest unverified-route note.
4. Do NOT stop: proceed to Version B Phase 0.

---

## VERSION B — Remote MCP server (`apps/mcp/`) + shared core (`packages/encounter-core/`) + App UI (`apps/mcp-ui/`)

Spec source: handoff zip `05_MCP_TOOL_CONTRACT.md` (frozen five-tool semantics) + `03_TARGET_MULTIHOST_ARCHITECTURE.md`
+ repo `NEXT_ROUND_INPUT/authority/14_TECHNICAL_ARCHITECTURE.md` + `16_DATA_CONTRACTS.md`.
Read both from the extracted zip `$LOCALAPPDATA/Temp/nf_audit/handoff/` (extract once in B0).

### Task B0 — Extract handoff, re-verify base, R4 hygiene
1. Extract handoff zip to `$LOCALAPPDATA/Temp/nf_audit/handoff/` (already listed; make persistent).
2. Resolve the R4 uncommitted work FIRST (separate commit, owner's R4 thread — commit as its own change
   before touching anything shared, or park with `git stash` only if owner confirms).
3. Commit whatever R4 decision produced, so B starts from a clean tree.

### Task B1 — `packages/encounter-core/` extraction (plan Phase 1, TDD)
**Files:** Create `packages/encounter-core/` (TS package, mirrors worker's build setup) containing exactly:
contracts/types, Gatherer + Synthesizer schemas, `validateGatherer`/`validateSynthesis`, payload builders,
movement truth/ordering, routing-verification adapter boundary, commit-selection validation,
render-binding validation. Must NOT contain `env.AI.run(...)`, any MCP bridge, any provider call.
1. Write the 10 mandated shared-core tests FIRST (handoff `10_QA_AND_ACCEPTANCE.md` §B): candidate identity
   mismatch; enrichment-as-place; duplicate selection; unknown place/evidence; invalid binding offsets;
   raw/rejected extracts absent from synth_input; commit-tamper; no VERIFIED without real route proof;
   standalone & MCP share validators; **no model provider call in core** (structural import test).
2. Run → expect FAIL (package doesn't exist).
3. Extract the logic from `apps/worker/src/round2.ts` / `index.ts` as a **pure refactor**; worker imports
   from encounter-core. No behavior change.
4. Run worker suite (39/39 at last record) + new core tests 10/10 + `bash qa-release.sh` → all green.
5. Commit: `refactor(core): extract host-neutral encounter-core from worker (pure)`.

### Task B2 — `apps/mcp/` remote Streamable HTTP MCP server (plan Phase 2)
**Files:** Create `apps/mcp/` (new Cloudflare Worker, mirrors `apps/worker/` tooling: wrangler.jsonc, tsconfig).
Implements the five host-neutral tools with frozen semantics from `05_MCP_TOOL_CONTRACT.md`:
`open_field`, `search_place`, `prepare_field`, `commit_selection`, `render_field`.
1. Write conformance test file first: initialize handshake, tools/list = 5, resource read, valid calls per
   tool, invalid-call rejection, **commit-token tamper rejection** (server-verified opaque tokens — never
   trust client field copies), Taft sparse-field regression preserved.
2. Run → FAIL. Implement against `@modelcontextprotocol/sdk` Streamable HTTP transport.
3. Truthful tool annotations: `readOnlyHint`, `openWorldHint`, `destructiveHint` per tool; provider
   secrets never serialized into tool output; source text passes as untrusted content blocks.
4. Local verification: run with `wrangler dev` (or miniflare), drive with MCP Inspector (`npx
   @modelcontextprotocol/inspector`) — conformance output pasted into the commit's evidence block.
5. Deploy as its OWN worker (`nearby-field-mcp`) — repo's Cloudflare pipeline is proven; do not touch
   `nearby-field-r2`. Blast-radius isolation per plan §3.
6. Mark anything needing a live host `UNPROVED` in `MULTIHOST_QA_STATE.md` (never "PASS").
7. Commit: `feat(mcp): five-tool host-neutral MCP worker + conformance tests`, then deploy + record run ID.

### Task B3 — `apps/mcp-ui/` MCP App resource (plan Phase 3)
**Files:** Create `apps/mcp-ui/` — the locked design (map ⇄ prose composite) as an MCP App resource +
runtime adapter. **Design authority:** `authority/10_PRODUCT_AND_INTERACTION.md` + `12_VISUAL_CARTOGRAPHIC_SYSTEM.md`
are LOCKED — no fork into a third visual codebase; one adapter interface, shared with web's components
where the framework allows.
1. Specify the **UI fallback ladder first** (plan 3.2): (a) full MCP App UI → (b) structured-text rendering
   (paragraph + bindings + provenance in design vocabulary) → (c) bare tool I/O. Rungs (b)/(c) must never
   read as chat. Write the ladder spec as `apps/mcp-ui/FALLBACK_LADDER.md` before any code.
2. Build rung (a): resource manifest + component tree reusing the web app's `MapView`/`App` structure,
   map style from `mapStyle.ts` (deep ground `#0B0C0C` locked).
3. Build rung (b) renderer from `render_field` structured output.
4. Playwright checks against the real component tree with existing fixtures (Taft, Harpers Ferry):
   viewport matrix (320/768/1440), reduced-motion, from `QA_ROUND4_SCENARIOS.md` conventions.
5. Commit: `feat(mcp-ui): locked-design MCP App resource + fallback ladder` (+ Playwright evidence).

### Task B4 — Fresh-context test handover #2 (MCP server)
1. Adversarial matrix first (`handover-qa-discipline`): tampered commit token, single-place sparse field,
   gibberish query, provider-failure path, MCP Inspector malformed request.
2. Handover: `npx @modelcontextprotocol/inspector` against `https://nearby-field-mcp.<sub>.workers.dev/mcp`,
   concrete calls to try (search "Isfahan", "veni", gibberish), expected tool count (5), honest UNPROVED
   list (nothing host-live has been exercised).
3. Continue to Version C without waiting.

---

## VERSION C — Distributions (Claude Code plugin, ChatGPT, Claude, generic)

### Task C1 — `distributions/claude-code/` (plan 4.1)
**Files:** Create from handoff scaffolds (`scaffolds/claude-code-plugin/`): `.claude-plugin/plugin.json`
(name `nearby-field`, version mirrors SKILL.md version — not the app's), `.mcp.json` pointing at the
deployed MCP server URL, `skills/nearby-field-host/SKILL.md` — orchestration hint ONLY (when/how to invoke
the five tools), never a second literary apparatus (owner rule).
1. Adapt scaffold contents to real URLs/versions.
2. Validate manifests reference real paths (`agent-skill-packaging` step 3).
3. Test: `claude /plugin marketplace add mozareeduge/The-Near-Field` in a scratch repo (if Claude Code
   available on this machine — it is), then `/plugin install nearby-field`; verify tool list appears.
   If unavailable, mark UNPROVED with exact closing condition.
4. Commit: `feat(claude-code): plugin packaging + host-orchestration skill`.

### Task C2 — `distributions/chatgpt/` (plan 4.3)
**Files:** Create from `scaffolds/chatgpt/APP_METADATA_TEMPLATE.md` + handoff `06_CHATGPT_DISTRIBUTION.md`:
app metadata (name, description, actions → MCP server), reviewer cases (the 5 tools' happy + adversarial
calls, from B2's evidence), setup doc for users ("connectors → create → paste server URL" flow).
Check `13_EXTERNAL_PLATFORM_RESEARCH_2026-08-30.md` (in the zip) for the current ChatGPT app-submission
mechanics before writing — platform rules may have shifted since 08-30; re-verify with a web search,
record deltas in the doc.
Commit: `docs(chatgpt): distribution metadata + reviewer cases`.

### Task C3 — `distributions/claude/` (plan 4.4)
**Files:** From `scaffolds/claude-interactive/CONNECTOR_TEMPLATE.md` + `07_CLAUDE_INTERACTIVE_DISTRIBUTION.md`:
connector metadata (MCP server URL, auth = none/OAuth per server config), setup doc
(claude.ai Settings → Connectors → Add custom connector), desktop-app notes.
Commit: `docs(claude): connector metadata + setup`.

### Task C4 — `distributions/generic/` (plan 4.5)
**Files:** One `README.md` + `server-manifest.json`: one server URL + tool manifest + per-host notes for
Claude Code, Codex, Hermes (this machine — executable: register via `hermes` MCP config and verify with a
live `open_field` call), Gemini CLI, generic MCP clients.
Commit: `docs(generic): vendor-neutral MCP registration`.

### Task C5 — Hermes live registration (doable NOW, from this machine)
1. Register the MCP server in Hermes (`setup_mcp` consent card → user approves).
2. Drive one full run through Hermes itself: `open_field(Taft)` → `prepare_field` → `commit_selection`
   → `render_field`; paste tool I/O as evidence.
3. This is also conformance evidence for plan 5.3 (harness campaigns).

### Task C6 — Docs suite + host matrix (plan Phase 6.1–6.2)
**Files:** Create `MULTIHOST_ARCHITECTURE.md`, `MULTIHOST_HOST_MATRIX.md`, `MULTIHOST_QA_STATE.md`,
`MULTIHOST_DEPLOYMENT.md`, `MULTIHOST_KNOWN_LIMITS.md` — same honesty discipline as `RELEASE_STATE.md`;
host matrix rows exactly per plan §4 6.2 (no audience API keys anywhere; capability columns per host).
Commit: `docs(multihost): release documentation suite`.

### Task C7 — Fresh-context test handover #3 (full matrix)
Handover: (a) Claude Code plugin install + one run; (b) ChatGPT connector URL to paste; (c) Claude
connector URL; (d) Hermes live path (already verified). Per-gate: what each host should show, expected
differences (capability-probed UI), known UNPROVED items.

---

## VERSION D — Live-host QA campaigns + release freeze (needs owner accounts)

### Task D1 — Baseline non-regression (plan 5.1)
Re-verify the standalone edition untouched: Pages 200, `/health` ok, REST contracts, provider chain,
privacy repairs. Suite + live fetches. Commit evidence to `MULTIHOST_QA_STATE.md`.

### Task D2 — Live-host campaigns (plan 5.2, needs owner: ChatGPT + Claude accounts)
Taft sparse case, Harpers Ferry multi-node case, provider-failure recovery — per host, evidence per
candidate/commit. Owner performs interactive steps; agent prepares exact scripts + checklists.

### Task D3 — Host literary-equivalence comparison (plan 5.4 → owner gate G3)
Same frozen packets through Workers AI / ChatGPT host / Claude host / harness host; comparative evidence
packaged for G3. **Never silently resolve** differences.

### Task D4 — Candidate identity freeze (plan 6.3)
git SHA, lockfile identity, MCP server version, App resource version, skill digest, plugin metadata
versions → one traceability table. Final verdict vocabulary: `READY / READY_WITH_KNOWN_RISKS /
VERIFICATION_INCOMPLETE` (never invented readiness).

### Task D5 — Mozare-wiki registration (G4 — explicit owner approval only)

---

## Loop order (execution queue)

1. R4 hygiene commit (B0) → **A1→A6** → handover #1 (keep going)
2. **B0→B1→B2→B3→B4** → handover #2 (keep going)
3. **C1→C4** (mechanical, no accounts needed) → **C5** (Hermes live, needs one consent card)
   → C2/C3 docs (verified against current platform rules)
4. Stop only when remaining work is exclusively owner-gated (D2 accounts, G1 already asked at A5,
   G3/G4). At that point deliver the consolidated handover + gate list.

## Verification ladder (per version)
- Skill: `python packages/nearby-narrative/tests/run_tests.py` = 18/18 + conformance checklist + trigger
  eval review.
- Core: new 10/10 + worker 39/39 + `qa-release.sh` green.
- MCP: Inspector conformance transcript + deploy health + tamper-rejection + sparse-field regression.
- Distributions: manifests validate, URLs resolve, at least one real end-to-end per host that we can
  reach from this machine; the rest UNPROVED with named closing conditions.
- Every ready-claim backed by shown output, per `validate_repo.py --full` ethos: evidence never upgraded
  by fluency.

## Risks
- R4 uncommitted edits entangle with B0 — resolve/commit them first as their own change (owner's thread).
- MCP App UI spec volatility → fallback ladder makes rich UI optional by design.
- ChatGPT/Claude submission flows are platform-external → docs + reviewer cases prepared; submission
  itself is the owner's act.
- `GATHERER.md` divergence (in-repo condensed vs master) → documented, not silently reconciled.
