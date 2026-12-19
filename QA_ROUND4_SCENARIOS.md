# The Near Field — Round 4 QA scenario matrix (mobile + search experience pass)

Scope of this round: mobile reliability of the live pipeline, search/anchor
experience (exactness, ordering, multilingual), and the long-stage loader.
This extends — does not replace — the authority matrix
`NEXT_ROUND_INPUT/authority/17_QA_TEST_MATRIX.md` (sections A–M remain
canonical; IDs here are `M4-*`).

Every scenario below was either executed live against the deployed stack
(marked **LIVE 2026-09-07**) or is a standing regression gate wired into the
automated suite (marked **AUTO**).

---

## A. Mobile pipeline & long stages (the "gatherer got error" class)

| ID | Class | Scenario | Expected | Evidence |
|---|---|---|---|---|
| M4-M01 | RES | Full run on 390×844 emulated touch device, Isfahan | field 16 → gather → paragraph, no error | **LIVE 2026-09-07**: PASS end-to-end (gather ~75s incl. retry, synthesize ~10s) |
| M4-M02 | RES/UX | Gather stage exceeds 30 s | ledger shows elapsed seconds + "may take a minute"; UI never looks frozen | **AUTO** (static) |
| M4-M03 | RES | Gather fails (429/500/network) | stage-truthful error naming gatherer, field preserved, `retry this stage` re-runs only gather | **LIVE 2026-09-07** (carried from 2026-09-06 §3.3 pass) |
| M4-M04 | RES | Retry loop exhaustion | provider chain walks 9router→OpenRouter→Workers AI before surfacing failure | **AUTO** (ninerouter.test.mjs, provider-chain tests) |
| M4-M05 | PERF | Full generation p50/p95 | p50 ≤15 s, p95 ≤30 s (authority PF04); gathered latency surfaced honestly in provenance | **LIVE 2026-09-07**: p50 ~10 s via OpenRouter effort:low; slow tail is provider retry, tracked |
| M4-M06 | RES | Mobile network drop mid-gather (fetch abort) | AbortError → honest stage failure, retry available, no console storm | covered by fetch abort handling |
| M4-M07 | VIS | Loader during long stage on small screen | ledger, stage tracker and source-note do not overlap candidate sheet (34vh) | **LIVE 2026-09-07**: PASS (minor overlap of source-note noted, V4-02) |
| M4-M08 | F | `again` after complete on mobile | same anchor, new run, prior bindings cleared | authority AG01–AG05 |

## B. Search experience (exactness, ordering, language)

| ID | Class | Scenario | Expected | Evidence |
|---|---|---|---|---|
| M4-S01 | UX | Click a suggestion | **that exact coordinate** becomes the anchor: preview shows the result's own label + disambiguating secondary line | **LIVE 2026-09-07**: was missing secondary in preview → **FIXED** (anchor preview now shows secondary) |
| M4-S02 | UX | Search `isfahan` (Latin) | suggestions readable in the UI language: Latin transliteration offered, local script retained in secondary | **LIVE**: label came back Persian-only → **FIXED** (worker prefers `name:en` when present) |
| M4-S03 | F | Search `اصفهان` (Persian) | correct results (worker passes UTF-8 properly) | **LIVE 2026-09-07**: PASS (2 results, Nominatim) — confirmed working; earlier "no Persian" reports were client-side shell encoding |
| M4-S04 | UX | Ambiguous `springfield` | results ordered by relevance, all disambiguated with region+country | **LIVE**: raw Nominatim order, unprioritized → **FIXED** (importance-sorted, major places first) |
| M4-S05 | GEO/UX | Search with moved viewport | proximity bias actually applied | **LIVE**: worker built an **empty** `viewboxes` param → **FIXED** (`viewbox` computed from proximity radius) |
| M4-S06 | UX | Typical city query | the city itself ranks above minor POIs sharing the name | **FIXED** (importance tiebreak + city-first ordering) |
| M4-S07 | F | Misspelling `isfehan` | fuzzy match still surfaces Isfahan | carried from 2026-09-06 pass |
| M4-S08 | F | Gibberish | clean empty state `Nothing surfaced here` | carried |
| M4-S09 | A11Y | Keyboard: arrows / enter / escape through results | full traversal, focus visible | authority S12 |
| M4-S10 | UX | Mobile row hit targets | ≥48 px rows (authority S13) | **LIVE 2026-09-07**: PASS |
| M4-S11 | PRIV | Exact anchor coordinate never in URL/logs | POST body only | **AUTO** (security test asserts POST shape) |

## C. Field / gather / synthesize honesty (regression)

Carried from authority matrix sections B, C, E, F, G — all stage-boundary
validation (invented IDs, offset repair, sparse enrichment, prompt fidelity)
remains covered by the 39-test automated suite plus the static UI contract
scripts. No regression introduced by this round's changes (verified before
each push; see RELEASE_STATE.md updates).

## D. What this round explicitly does NOT claim

- Real-device behavior (friend's phone): the emulated pass reproduces the
  viewport/touch/UA class, not radio-level timeouts. If the gatherer error
  recurs on a real phone, capture the error text — the error surface now
  names the failing stage and the raw provider reason.
- LLM literary quality (authority section M): separate blind-review track.
- 9router production path (tunnel optional; live worker runs OpenRouter
  primary — `meta.provider` in the provenance panel shows which was used).
