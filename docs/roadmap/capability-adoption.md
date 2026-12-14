# Capability adoption roadmap

How the findings in [`docs/research/upstream-adoption.md`](../research/upstream-adoption.md) fit the milestone-2 plan
([`docs/milestones/professional-gameplay.md`](../milestones/professional-gameplay.md) §3). Nothing here is approved
for building beyond increment C; each item goes through its own increment, draft PR and owner review.

Every item needs: a defined problem, a baseline measurement, a bounded design, tests, before/after numbers,
backward compatibility (position hashes of old games), agent-facing integration (schema, catalogue, editor, docs,
lab), documented limits and a review checkpoint. Do not resume audio A3 (owner pause).

## Status of adopted items

Status words (owner instruction 2026-12-05): **proposed** (in this backlog), **implemented** (on a branch, tested),
**merged** (on main), **human-validated** (the owner played it and judged it). Nothing is human-validated by an agent.

| Item | Reference | Status | Evidence |
|---|---|---|---|
| Attack line of sight `attack.wallTag` (+ `ifBlocked`, checked at slot, prepare, aim lock and strike) | Godot RayCast2D, Box2D ray cast, Nez Linecast | merged (PR #5, 011f6b7) | encounter.smoke 3 checks; encounter-lifecycle.smoke 5 checks |
| Crowd grid keeps outsize members aside | Nez SpatialHash | merged (PR #5, 011f6b7) | boss scenario 2× step time → ≈ no change; encounter.smoke 1 check |
| Same-frame spawn reservation (pending spawns count for caps and spacing) | Phaser `Group.maxSize` / Defold factory limits (ideas) | merged (PR #5, 011f6b7) | encounter-lifecycle.smoke 10 checks; 8 failed before the fix |
| Tag index for wall/group queries (`Game.tagged`) | Bevy queries, Phaser groups | merged (PR #5, 011f6b7) | perf table in the B report |
| Per-system step timings | Bevy diagnostics | partly exists (`Game.profile`/`lap`, lab `debug.profile`); navigation has its own meter (B2: lab `navigation`, legacy searches timed while profiling) | backlog 6 |
| Clearance-aware navigation `chase.fit` (+ `ifNoWay`, lab `nav`/`navigation`) | Godot agent-radius erosion, Recast/Detour corridor + string pulling, Nez Dijkstra grid, Box2D overlap, Bevy diagnostics | implemented (B2 draft PR, branch `claude/friendly-rubin-qnwfip`), not merged | navigation.smoke 40 checks; gap probe 1/7 → 7/7; `evidence/b2-navigation-perf.json`; report `docs/milestones/b2-navigation-report.md` |
| Declarative sequences (`scene.sequences`, action `sequence`, trigger `sequenceDone`), tutorials with guidance overlay, input gates, skip/replay/versioned persistence, lab `onboarding` | Phaser Timeline, Godot Tween, Flixel FlxTimer, Bevy state-scoped/messages/virtual time, Defold input focus (ideas only) | implemented (C draft PR, branch `claude/friendly-rubin-qnwfip`), not merged | sequence.smoke 80 checks; onboarding-checks 49; authoring benchmark `evidence/c/authoring-bench.json`; report `docs/milestones/onboarding-c-report.md` |
| B2 hardening: corridor re-validation after displacement, swept-box recovery, owned and bounded navigation resources with a memory breakdown | Detour `dtPathCorridor` (supplementary), Box2D shape cast, Godot closest point (made reach-safe), Bevy asset ownership, Defold limits (ideas) | implemented (PR #6, same branch), not merged | navigation-unit.smoke 32 checks; ownership probe before/after; `evidence/b2-hardening-perf.json`; report §17 |
| C final: sequence ownership (uid, owner, join), multi-owner gate intersection, explicit gate restoration, tutorial-owned `play`, event-time judgement, bounded ends; contextual callout placement (HUD/controls/Skip reserved, hysteresis), step entrance, `why`, `style: "hint"`, lesson queue diagnostics | Godot tooltip placement, Phaser scroll factor, HaxeFlixel HUD/tweens, Bevy state-scoped/messages, Defold input focus (ideas only) | implemented (C draft PR #7, same branch), not merged | onboarding-hardening.smoke 48; onboarding-ux.smoke 43; `evidence/c-final/`; report Part II. Spark Courier A/B: the owner rated objective understanding 1/5 each (other criteria not rated). C (owner): objective understanding 3/5, instruction proximity 4/5, noticeability of step changes 4/5, second stage 4/5, timely new mechanics 2/5, Skip/control 1/5 |
| C final 2: reading phase (lessons freeze the world while read; tutorial clock runs; owned, released on every exit), Continue and Skip in the card (finger-sized in CSS px), reading → practice, tutorial `condition` (stale lessons dropped), validation, quality notes `dangerous-practice`/`dangerous-reading`/`reading-wait-ignored`, run_game passes cards | Godot process modes/SceneTree timers/CanvasLayer, Phaser pause vs sleep/Clock, Bevy virtual time/state-scoped, HaxeFlixel substates (persistentUpdate/Draw), Defold input focus (ideas only) | implemented (PR #7, same branch), not merged | onboarding-reading.smoke 40 checks (27 of 37 fail on the C-final build); slow-reader bot on Spark Courier C2: 0 lives lost, game clock 0.00 s while reading; `evidence/c-final-2/`; report Part III. C2 (owner): 4/5 on all six questions |
| C final resource audit: owned display trees destroyed with their GraphicsContexts (`destroyTree`), `play` demonstrations start at practice, matched memory probe (heap after GC, renderer contexts/GL buffers, snapshots with retainers, real-time soak), ownership policy for D | PixiJS 8.23.0 `Graphics.destroy` / `GCSystem` / `GCManagedHash` (source read; no upgrade), Bevy asset ownership, Defold limits (ideas only) | implemented (PR #7, same branch), not merged | onboarding-reading.smoke scenarios 36–41 (4 fail on the C2 build before the fix); `scripts/benchmarks/c-memory-probe.mjs`, `pixi-repro`; `evidence/c-final-resources/`; report Part IV. Real-time soak: contexts 858 → 58 peak, heap 12.5 → 2.1 MB peak |
| D: native declarative visual effects — `vfx` action (20 presets, named `effects`, aim/contact/follow), styles (`meta.vfx`), `streak` ribbons, `afterimage`, curves over life, budgets with critical priority, sequence ownership, pooled resources, moment/rule yield by kind, lab `vfx` | Effekseer (approach B: curves, layered parts, ribbons, ideas only; runtime A assessed not built; no samples), Phaser particles/emit zones, Godot GPUParticles curves, HaxeFlixel FlxTrail, Nez/Bevy pooling and ownership, Defold limits (ideas only), Box2D (contact point) | implemented (draft PR #8, branch `claude/d-visual-effects`), not merged | vfx.smoke 1–52; mcp/editor/catalogue/learning checks; `evidence/d/` (perf 3 runs, memory probe, 600 s soak, bot runs, independent agent); BLINKSTRIKE A/B/C + `vfx-showcase` (playtests PR #10). Not human-rated |

The owner played BLINKSTRIKE A/B/C (waves 3/3/5, prefers C, no ratings): that is a judgement of the builds, not a
validation of any single item above.

## Ordered backlog

Priority: P0 blocks a planned milestone or fixes a defect; P1 clear value with evidence; P2 only after measurement.

| Order | Capability | Class | Milestone | Depends on | Acceptance |
|---|---|---|---|---|---|
| 1 | Clearance-aware path finding for big enemies — **implemented in B2** (draft PR, awaiting review); see the status table and [`b2-navigation-report.md`](../milestones/b2-navigation-report.md) | Implemented | B2 | — | met: 7/7 offsets, refusal with a reason, hashes unchanged, still-target 100 agents 0.32–0.36 ms/frame; missed narrowly: moving target 0.52–0.60 ms/frame, lab worst grid rebuild 2.1–5.7 ms at 40k cells |
| 1b | Navigation performance debt (B2 + hardening), each only with a measured need: staggered replanning after a wall change; warm-up of size classes and fields at scene start; incremental grid rebuilds (dirty rectangle into the fine mask); fewer allocations per aim (plan key strings, closures); shared connectivity between size classes; moving-target optimisation (reuse a field while the target stays in its cell neighbourhood) | Later, P1 | with the next increment that adds many doors or many chasers | B2 | door-toggle worst frame < 4 ms for 100 agents; cold first-second worst < 8 ms; moving target 100 agents ≤ 0.5 ms/frame; no safety check removed |
| 1c | `check` validates amount shapes (`{ "var": … }` was accepted, then threw at run time) — **implemented** in the B2 hardening (isolated commit on PR #6, `scripts/amounts.smoke.mjs`), not merged | Implemented | B2 hardening | — | met: refused in normal and strict checks (player, editor, CLI, MCP) with the right form; 23 malformed forms; nothing rewritten |
| 2 | Declarative `sequence` — **implemented in C, hardened in C final** (draft PR, awaiting review): steps `do`/`wait`/`when`/`condition`/`together`, timeouts, ownership; tutorials built on the same waiter | Implemented | C (D will use it for effect choreography and boss patterns) | — | met: a 5-step pattern in one block; exact timings in the lab (`onboarding.sequences`); editor shows sequences in words (steps edited as JSON) |
| 3 | VFX primitives with curves over life: slash arc, afterimage, impact ring, energy streak | **Implemented in D** (2026-12-07, branch `claude/d-visual-effects`; see the status table) | D | — | each with `@example` + intent search; ≤ 0.3 ms / 100 live particles headless; owner rating in a comparison build; resource plateau in `c-memory-probe` soak (contexts, GL buffers, heap flat after warm-up; ownership policy in onboarding report IV.9) |
| 4 | Swept box cast (`castBox`) for lunges, dashes, fast bullets, swept glide | Later, P1 | E | — | a lunge never ends in a wall; a 2 000 px/s bullet never tunnels a 20 px wall |
| 5 | Named input actions (InputMap); C gates by input kind meanwhile (C final: gates intersect across owners, so named actions are not needed for correctness) | Later, P2 | E | — | one action bound to key + pad + touch zone; lab can press an action |
| 6 | Per-system step timings in the lab (behaviours, contacts, physics, crowd, render) | Later, P1 | F | — | numbers per system in the observation; overhead < 2 % |
| 7 | Scene-wide object ceiling with reason "limit" | Later, P1 (safety) | F or perf | 6 | runaway spawn stops at the ceiling; no demo reaches it |
| 8 | Pooling for short-lived prefabs (bullets, pickups, particles-as-objects) | Prototype, P2 | perf | 6 + a spawn-churn benchmark | ≥ 20 % fewer long frames; no stale values/slots/contacts/tweens (dedicated tests) |
| 9 | Utility-style choice among an enemy's attacks (weights by distance, crowd, health) | Later, P2 | AI increment after D | B `attack` | a boss with 3 attacks authored in one block; lab shows which was chosen and why |
| 10 | `max_neighbors`-style cap in crowd steering | Prototype, P2 | perf | 6 | only if a profile shows steering dominating at 300+ |
| 11 | Prefab groups / sub-scene instancing for large projects | Later, P2 | after F | — | keeps the single-file package and restricted MCP model; no folder migration |
| 12 | Terrain autotiling | Later, P2 | after F | — | — |

Rejected (see research §1): ECS rewrite; general behavior trees / GOAP; RVO2/ORCA now; Effekseer runtime in the page
now; replacing Planck; a Phaser runtime; any Defold code (licence §4a).

### D-Final continuation status

Implemented, unmerged on `codex/d-final`: finite essential-warning reserve and truthful exhaustion; synchronous event arbitration; sequence run ownership; shared-resource release; fast tapered contact slash; actual encounter locked-direction/progress warning; unified reduced-motion flash/camera channels; camera-aware pointer projection. Native Effekseer-inspired parts remain the chosen architecture. No new runtime dependency. Final memory/performance/full-suite evidence and owner visual acceptance are separate gates, recorded in `docs/milestones/evidence/d-final/STATUS.md`; implementation is not human validation. E, F and Audio A3 are not started.

## Current E continuation (2026-12-08; supersedes historical stage statuses above)

D/PR8 and D-Final/PR9 are merged and human-validated: seven actual4/5 ratings, both Designed Final and Ember Blink enjoyed; no comparative winner. E begins from main b18b9a2 with checkpoints in `docs/milestones/evidence/e/STATUS.md`.

| E capability | Status | Reference / evidence |
|---|---|---|
| Touch-only CSS hit areas and bounded nearest assistance | Implemented, focused-tested; not yet merged or human-rated | Phaser input hit areas/ordering, Godot transforms; E input tests |
| Declarative pointer snapshots, lifecycle cancellation, captured target and independent concurrent fingers | Implemented, focused-tested; not yet merged or human-rated | Bevy touch cancellation tests, HaxeFlixel active-ID lifecycle, Defold ideas only; E input/editor and original D60 |
| Swept casts, opt-in movement/hit ownership, overlap lifecycle | Implemented/focused-tested; final CI/review separately recorded | Box2D cast/TOI tests, exact installed Planck comparison, Nez grid/Mover; no dependency replacement |
| Persistent Lab pointer operations, state-only/selective observations and bounded diagnostics | Implemented/focused-tested; selective state and scripted operations shipped on E branch | Existing manual clock and bounded service; Bevy selective query ideas, no ECS rewrite |
| Named input mapping | Deferred P2 | Existing keys/pad/controller groups plus pointer events cover core E uses; add mapping only with concrete evidence |

Preserve B2 navigation and D saturation performance debts for F. No F, Audio A3 or general engine rewrite. Cost/quality benchmarking remains a future proposal; E records lightweight authoring metrics only.

E4 integration: one clean-context authoring trial succeeded; compact showcase/minimal A-B and final verified exports/checks tracked in E STATUS. This does not close human acceptance or independent code review. Named mapping remains deferred P2; exact arbitrary/moving-shape CCD and broader F dashboards are not claimed. Economic benchmark preparation remains documentation and lightweight metrics only.

## F consolidation checkpoint (2026-12-10)

Implemented: explicit responsive HUD design endpoints/runtime persistence (K3), bounded reservation-aware notifications (K4), optional bounded CPU distributions/resource views, compact selective observations, stable runtime notes, atomic ordered authoring transactions/structured high-value errors (K5), targeted discovery and compositional recipe edits. Source/test/limits and final review gate: [F STATUS](../milestones/evidence/f/STATUS.md).

Measured remaining debt: B2 moving/still100 and moving300 workloads miss the historical0.5ms/manual-frame navigation budget on the F machine; field/validation/crowd costs remain, clearance unchanged. D saturation needs further optimization under truly matched occupancy; ordinary appearance/warning reserve preserved. Default E intelligence work is retained; coarse rules-phase attribution does not establish an isolated disabled-overhead bound. The proposed<2% profiler-disabled overhead is unproven due noisy short paired samples. No unconditional phone/FPS/economic claim.

F4 is exploratory n=1 per Canvas/Phaser/Bazisaz, with normal-tool/instrumentation differences and unavailable provider billing recorded. Quality ratings pending; a full controlled repeated cost–quality study remains a proposed Milestone3 objective. Recast remains supplementary; all eight upstream records/licence restrictions remain. Audio A3 stays deferred. M2 closure requires independent review and owner approval; F does not authorize M3 implementation.

## Strategic agent-first backlog — proposed only (2026-12-11 F supplement)

Permanent additions: Ludra37eabcbe6c08af12ff4b5e0b4fd408caa7adb8fd (MIT), OpenGamec9bea37786af524bf3bbe802f2b67d23816fa5c0 (Apache-2.0), paper2604.18394v1. Preserve original eight upstream projects and supplementary Recast. [Source-backed candidate matrix, licences, risks and required verification](../milestones/evidence/f/STRATEGIC-UPSTREAM.md). All rows below are **proposed**, not implemented/merged/human-validated or authorized by this supplement.

| Priority / M3 candidate | Existing foundation / dependency | Verification gate before any implementation claim |
|---|---|---|
| High: deterministic snapshot/restore contract or replay-first alternative | E manual clock/restart/recordings; Planck preserved; complete ownership/RNG/state inventory required | Equivalent futures including physics contacts, pointer edges, gates, attacks/callbacks, timers/sequences, scene changes; finite snapshot count/bytes/version rejection. Observation JSON is not a save. |
| High: bounded solve/seeded fuzz and suspected-softlock triage (Ludra) | Official inputs and deterministic replay/snapshot contract | Winning witnesses replayed; finite work/history; seeded repeatability; negative/counterexample fixtures; not-found/exhausted never proves impossible. |
| High: human session marks/replay→regression and timing perturbation | Extend existing Lab envelope/assertions, not another runtime | Project hash/version provenance, consent/storage bounds, same/changed/diverged, pointer cancellation/restart, meaningful reviewer-selected assertions, route-local timing slack. |
| High: verified repair knowledge and progressive mechanic routing (OpenGame) | F structured diagnostics, atomic batch dry-run/rollback and targeted discovery | Minimal failing fixture→official validated edit→specific regression pass; no promotion solely because error count falls. Track source/preconditions, false matches and finite records. No learned arbitrary code execution or new starter-template mandate. |
| High research: visibility analysis and provenance-aware asset inspection/synthesis | D warnings/F quality notes, existing asset import sandbox/exporter | Matched render-only probes, false positives; approved asset IDs, corrupt header/media bounds; per-asset/model/provider terms. Synthesis separately scoped/approved; no credentials or demo-IP copying. |
| High: full repeated five-method cost-quality benchmark | Completed small F three-method pilot retained; add Ludra/OpenGame to direct/Phaser/Bazisaz | Matched briefs, fresh contexts/model settings/assets/budgets, provider usage, independent repeats; tooling differences/unsupported parity explicit; setup/infrastructure separate; functional success plus blind human quality, no score-to-enjoyment/$ conversion. |

F only incorporates the strategic records and maps already implemented context/diagnostic/batch/recipe patterns. No solver, fuzzing, state restoration, generation or agent evolution is built now. Keep F review/owner merge gates, B2/D debts, unproven profiler overhead target and deferred Audio A3 unchanged.

## Authorized M3.0 / M3.A implementation boundary (2026-12-11)

M2/F merged/closed under471380a authorization; earlier F/no-M3 stage prose is historical. Only M3.0 and M3.A authorized. [Milestone3 roadmap](../milestones/milestone-3-agent-intelligence.md), [M3A exact receipts](../milestones/evidence/m3a/STATUS.md).

Implemented/focused-tested on the M3.A branch: small actual/null measurement manifest, approved-ID selective media inspection/provenance, strict original vector→offline PNG packs, compact advisory direction, shared official authoring/CLI/editor, one editable animation recipe and bounded visual declaration notes. Uses existing Pixi/image/tile/animation/layout/feedback capabilities; no new renderer or gameplay primitive. Matched Pulse Harbor visual-only declarations and official input/state comparison support no material mechanical change; human visual improvement/quality remains pending actual evaluation. Independent trial/full CI/export/PR status must be read from STATUS, not inferred.

Ludra/OpenGame remain direct competitive/technical references at pinned37eabcbe/c9bea377. M3.A takes safe metadata/cohesive workflow/progressive context ideas independently, rejects arbitrary SVG/scripts/provider calls and automatic palette/beauty judgement. [Source matrix, licensing, risks and tests](../research/upstream-adoption.md#m30--m3a-adoption--bounded-asset-and-visual-intelligence-2026-12-11).

M3.B authoring intelligence/verified repairs; M3.C deterministic replay/human feedback; M3.D autonomous bounded playtesting; M3.E broader quality review; M3.F repeated five-method economic evaluation are **proposed only**, require later authorization. No solver/fuzz/snapshot implementation or model training now. Carry B2/D saturation/profiling/isolated E diagnostics overhead debts unchanged; Audio A3 stays deferred. M3.A ends at independent review and owner visual/gameplay comparison gate; no automatic merge.

## M3.B status (2026-12-11, branch claude/friendly-rubin-qnwfip, not merged)

- Verified repair knowledge (OpenGame-inspired): **implemented and focused-tested** — 6 verified records, specific-failure policy, bounded retrieval and proposals (docs/milestones/evidence/m3b/STATUS.md). Not yet independently reviewed.
- Progressive mechanic routing: **implemented** as `suggest_structure` + read_guide genre skills/compose (deterministic, no classifier model).
- Design guidance (Ludra-inspired): **implemented** as game-design guide, five genre skills, optional `meta.design`, advisory `design_review`. Effect on enjoyment **unproven** until human evaluation of the B5 games.
- Solver/fuzzer, deterministic replay, snapshot/restore, automated visual review and the five-method benchmark remain M3.C–F, not started.

## M3.C status (2026-12-12, branch claude/friendly-rubin-qnwfip, not merged)

- **Deterministic replay** (Ludra-inspired take/fingerprint/interval ideas; Box2D determinism notes): **implemented and focused-tested**.
  - Seeded gameplay RNG, canonical state hash, replay from frame 0, 60-frame checkpoints, divergence as an interval.
  - Chromium evidence only.
- **Human session recording and marks:** **implemented**, opt-in, in a separate recording export only. The phone test is pending.
- **Replay-to-regression:** **implemented** as declarative proposals (status `proposed`, a person promotes). No behaviour-scope repair record was promoted, because no defect was reproduced.
- **Snapshot/restore:** **feasibility only** (`docs/milestones/evidence/m3c/SNAPSHOT-FEASIBILITY.md`). Restricted snapshots are an M3.D candidate, gated by the restore-equivalence tests listed there.
- **Not started:** solver/fuzzer (M3.D), automated visual review (M3.E), the five-method benchmark (M3.F).

## M3.D scoped adoption (2026-12-12)

Authorization f1cbb32: independent bounded actual-player prefix exploration and replayed witnesses; see `docs/milestones/evidence/m3d/UPSTREAM.md` for exact Ludra37eabcbe/OpenGamec9bea377 source hashes, tests inspected, licences, conceptual influence and rejected state-merging/restore/universal-softlock claims. No copied source/assets/services/dependencies. M3.E/F and full restore remain proposed only. Prior eight engine records/Recast/debts retained.

### M3.E authorized and in progress

The owner authorized evidence-based visual/gameplay quality review following M3.D merge727811d. Resume `docs/milestones/evidence/m3e/STATUS.md`; distinguish code implemented from focused tests, independent review and human evaluation. Preserve private recordings and the M3.D recorded-layout limitation. M3.F, Audio A3 and general snapshot/restore remain deferred; no new renderer or mandatory external model.
