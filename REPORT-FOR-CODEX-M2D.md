# D-Final current review report — Codex, 2026-12-08

The complete continuation review packet is [FINAL-REVIEW.md](docs/milestones/evidence/d-final/FINAL-REVIEW.md). It supersedes the historical report below, including its unlimited-warning, budget, 0.1-second matching and no-human-evaluation claims. Current questions: [QUESTIONS-FOR-OWNER.md](QUESTIONS-FOR-OWNER.md).

### D-Final continuation — authoritative current checkpoint, 2026-12-08

Implemented warning reservation, event-aware automatic/explicit feedback, run ownership, shared-resource lifecycle, isolated cosmetic RNG, tapered contact slash, actual phase/locked-direction warnings, combined reduced motion and camera-aware input. Runtime source6d164281cd6991d3762d00fbf94ed582901a202c passed full CI48030584450 (build+31 test jobs, two dispatch-only skips). Four official review exports from engine10557c0 are verified in draft playtests PR11, head `e1dc8e80e02e27250ef91d2d1773d05a1129e56f`; engine draft PR9 targets PR8's branch. No merge or D acceptance is recorded.

The completed rendered run has1203.507 seconds churn+122.576 seconds true idle,12014 requests, all six VFX active counts/warnings0 at idle and Game/VfxSystem/Graphics/GraphicsContext/Text0 after release. Matched snapshot root causes, pool/cache limits and late heap drift are documented. Saturation performance regresses despite practical cases generally improving. Targeted CPU/heap attribution is complete: no speculative runtime optimization was justified; exact final evidence-commit verification is tracked in PR9. Use [the review packet](docs/milestones/evidence/d-final/FINAL-REVIEW.md), [memory analysis](docs/milestones/evidence/d-final/MEMORY-ANALYSIS.md) and [performance](docs/milestones/evidence/d-final/PERFORMANCE.md), not historical claims below.

The owner record remains slash3/5, warning clarity/timing3/5, other nine criteria4/5, Galaxy S23 Ultra, preferred Designed C. No new scores are inferred. Independent technical review and the seven current [owner questions](QUESTIONS-FOR-OWNER.md) remain acceptance gates. E/F/Audio A3 are not started; B2 performance debt and C2's accepted human evaluation remain preserved.

## Historical report — Milestone 2, increment D: professional visual effects and game feel (Claude Code, 2026-12-07)

Engine PR [omidazarfar/bazisaz#8](https://github.com/omidazarfar/bazisaz/pull/8) and playtests PR
[omidazarfar/bazisaz-playtests#10](https://github.com/omidazarfar/bazisaz-playtests/pull/10), both draft, **not
merged**. Branch `claude/d-visual-effects` in both (engine from `main` `c82c34d`). This is the D review checkpoint: E,
F and audio A3 were not started. Detail: [`docs/milestones/d-visual-effects-report.md`](docs/milestones/d-visual-effects-report.md);
evidence: `docs/milestones/evidence/d/`.

## Kholase baraye owner (Finglish)

- **Che sakhtim:** motor hala mitune "hes-e zarbe"-ye bazi-haye harfei ro neshun bede. Hame-ash ba JSON neveshte mishe
  (agent ya editor), na ba code.
  - **20 effect-e amade:** zarbe, zarbe-ye sangin, nabudi, asib, shamshir, hoshdar, enfejar-e bozorg, blink…
    Mesal: `{"type":"vfx","effect":"slash","at":"first","toward":"second"}` yani "ye shamshir roo avvali, be samt-e
    dovvomi".
  - **6 sabk:** tamiz, neon, retro, minimal, fantezi, pixeli. Ba ye field (`meta.vfx`) kol-e bazi avaz mishe.
  - **Nur-e posht-e sar** (`streak`) va **saye-haye posht-e sar** (`afterimage`) baraye blink va dash.
  - **Budge:** hichvaght bish az 480 tike ruye safhe nist; hoshdar-ha (critical) hichvaght hazf nemishan.
- **Bazi-haye ghadimi:** daghighan mesl-e ghabl-and (BLINKSTRIKE baseline: 0 effect-e jadid).
- **BLINKSTRIKE 3 nesakhe:** baseline (bedun-e taghir), minimal (faghat sabk-e neon), designed (24 effect ba dast).
  Faghat effect-ha fargh daran; seda va ghavanin yeki-and.
- **Agent-e mostaghel** ye bazi sakht (Ember Blink) va 2 bug peyda kard: effect-ha do bar pakhsh mishodan, va
  tozih-e `afterimage` dar catalogue ghalat bud. Har do eslah shod, har kodum ba test.
- **Hafeze:** 10 daghighe effect-e pey dar pey: tedad-e chiz-haye GPU sabet; heap 1.9–2.9 MB. Roo goushi
  andaze-giri nashode.
- **Kar-e shoma:** bazi va nomre (QUESTIONS-FOR-OWNER §1, 12 soal). Hich adami hanuz in-ha ro nadide.

## What changed (for the reviewer)

**Engine** (`src/format/vfx.ts` data/presets/styles/checks, `src/runtime/vfx.ts` `VfxSystem`,
`src/blocks/actions/vfx.ts`, `src/blocks/behaviors/streak.ts`, hooks in `Game.ts`, `particleView.ts`,
`sequence.ts`):
- curves resolved once per piece into 4 floats;
- ribbons: a fixed 48-sample ring, sampled by distance and aged by time, with a teleport break;
- afterimages share the object's texture or context, are never destroyed with them, and are detached before
  `destroyTree`;
- slash crescents; parts composition with delays;
- budgets: 480/48/64/24/64/96, critical +25 %, light devices half;
- flashing limit and reduced motion;
- sequence ownership (`actingOwner`, `releaseOwner`, `outlive`);
- the moment/rule yield by kind (`MOMENT_YIELD` 0.1 s);
- lab `vfx` (counts, at most 8 recent).

**Authoring:**
- validator: errors apart from quality notes; staged authoring kept, so an effect may come before its users and a
  sound part may name a sound not yet stored;
- catalogue;
- MCP `effects` / `set_effect`, `read_guide "vfx"`, `bazisaz://guide/vfx`;
- CLI `effects`, `vfx-style`;
- 10 recipes (appended, existing bytes unchanged);
- `docs/agents/vfx.md`;
- editor panel with its own canvas-renderer preview;
- GUIDE-fa.

**Defects fixed, each with a test:**
1. A pooled particle view kept its tint, blend and turn (vfx 51).
2. Moment effects doubled under `meta.vfx` (vfx 52). The first fix yielded to any effect, which removed the kill
   burst under a slash in BLINKSTRIKE; it was narrowed to the same kind.
3. The catalogue generator took notes inside a nested `{ }` as the next block's purpose (`afterimage`; and `show`,
   since B) (catalogue.smoke).
4. Unescaped apostrophes in an MCP tool description crashed the server (mcp/learning/playtest smokes).

**Evidence:**
- **Perf:** 3 runs a case, headless with software GL. Step p95 ≤ 0.6 ms with effects every 0.05 s, and 1.3 ms when
  saturated with the budget holding; draw p95 16.7 ms when saturated.
- **Memory:** 5100 effects add 0.82 MB, all returned at teardown; renderer counts flat.
- **600 s soak:** contexts 63, buffers 12–14, heap 1.9–2.9 MB, with a small drift **not proven to plateau**.
- **Bots on BLINKSTRIKE A/B/C:** 0 effects dropped; peak 143 of 480 pieces.
- **Not measured:** a phone, and GPU memory.

**Tests:**
- vfx.smoke 1–52, plus catalogue, mcp, editor and learning checks;
- the 270 C onboarding checks pass;
- local regression: 26 of 28 suites in full; only known flakes failed (smoke "floating words", editor "applied
  particles"; smoke "basket" passed on rerun);
- CI on `7fa8b0d` (all code of this checkpoint): [run 47852907389](https://github.com/omidazarfar/bazisaz/actions/runs/47852907389) — **success**, build and all test jobs passed (31 jobs; `plan` and `bot` skipped, they run only on manual dispatch); later commits change docs only.

**Upstream:** Effekseer approach B (native, ideas only):
- A, the runtime in the page, was assessed and not built;
- C was rejected;
- no Effekseer sample asset was used, because its redistribution rights were not established;
- no upstream code was copied (research §2.9).

**For review, please look hardest at:**
1. The yield-by-kind rule: is 0.1 s and "same base preset" the right contract?
2. Afterimage context sharing versus `destroyTree` (`src/runtime/vfx.ts`, the detach before scene teardown).
3. The soak's heap drift.
4. Whether `effects` (named profiles) is justified: report §4 D6.

## D-Final implementation in progress — 2026-12-07

Codex continuation `codex/d-final` begins at PR #8 head `ac3f32e1365f66f2312a15ca8168bd1e90e42e39` and integrates main `f3c86c44915c0477ae7a8b4375b9b29670423ef3` through merge `42cb094`, preserving historical records. Baseline build and all 52 D VFX scenarios passed. Focused probes reproduced same-frame shape-array growth (96 against hard cap 60), critical pending-queue growth (960 against cap 96), and shape-pool instance/definition retention. Fixes also cover inactive/restarted trail heads and the arbitrary reduced-motion screen alpha cap of 0.06. Five focused probes pass. Detailed evidence, verification status and remaining acceptance work are in `docs/milestones/evidence/d-final/STATUS.md`. D-Final remains incomplete. Full regression and memory investigation are in progress. Warning fallback, event-aware feedback semantics, complete ownership audit, visual improvements, new playable exports and human re-evaluation remain open. No D-Final acceptance or merge is recorded.

### D-Final continuation group 3

Implemented fast pointed normal/heavy slash, actual locked-aim/progress warning, phase-accurate custom warning intent, combined legacy/D reduced motion, and camera-aware native pointer projection. No collision, damage or targeting change. The reproducible final-game generator asserts Designed's nonvisual data matches its historical source. Details and completed test evidence: docs/milestones/evidence/d-final/STATUS.md. Runtime and authoring are implemented; official exports and final memory/performance/full-suite verification are still pending. Existing owner ratings remain unchanged.

### D-Final official export checkpoint

Review builds: https://github.com/omidazarfar/bazisaz-playtests/pull/11 (draft, unmerged). Four official exports from a47f65e; every verification.json has source and byte hashes. Complete nonvisual Designed equality and original Ember preservation were checked. Full runtime CI47921488526 succeeded, including all C suites. Latest27 focused probes and nested VFX61 pass locally. See d-final/STATUS.md and RESOURCE-AUDIT.md. Memory/performance final evidence remains in progress; no human re-rating is inferred.
