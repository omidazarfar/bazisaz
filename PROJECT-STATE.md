# Bazisaz — living project state and recovery checkpoint

Last updated: 2026-12-12
Owner: project owner; ChatGPT: architecture, planning, critical review; Claude Code: implementation and test evidence; independent game-making agents: benchmark creation. Owner makes final product and merge decisions.

## Mandatory continuity protocol
Every agent working on Bazisaz must read this file before starting. Update it at every completed increment, human evaluation, material decision, PR/merge, blocker or handoff, before ending the session. Keep it on main, coordinate concurrent edits, and preserve the decision history. Record exact commit/PR links, evidence, unverified claims, owner scores verbatim, next action and acceptance gate. Never infer approval from a score or claim a merge/test without verification. If a chat is lost, start here, then read the linked milestone and current PR. This file is a checkpoint, not a substitute for detailed milestone reports.

## M3.C — current implementation checkpoint, 2026-12-12

Branch `claude/friendly-rubin-qnwfip` from main 829fdc6 (M3.B engine merge 235b182, playtests b1012dc). Resume from [M3.C STATUS](docs/milestones/evidence/m3c/STATUS.md); increment doc [m3c-deterministic-replay](docs/milestones/m3c-deterministic-replay.md); reviewer report [REPORT-FOR-CODEX-M3C](REPORT-FOR-CODEX-M3C.md); agent guide `docs/agents/replay.md`.

Owner's M3.B-Final closing feedback, preserved verbatim, no numbers: "نمره ندادم چون بازی همون چیزیه که قبلا بود، فقط یکم صربه ها بهتر شده بود، بنظرم بهتره بریم سراغ قسمت بعدی". All 36 earlier M3.B ratings unchanged.

Implemented and focused-tested (not independently reviewed, human-validated or merged): seeded gameplay RNG and deterministic navigation mode; canonical gameplay state and hash; one input dispatcher for Lab/recorder/replay; opt-in recording player (consent, ● REC marks with note, export/discard, local only) in a separate recording export only; `bazisaz-recording/1` format with untrusted-file validation; replay from frame 0 with 60-frame checkpoints and statuses matched/diverged/incompatible/incomplete/unsupported/unverified (divergence as an interval); bounded mark inspection; declarative replay-to-regression proposals (status proposed, only a person promotes); MCP `replay_recording`/`inspect_recording`/`propose_regression`, `export_web recording`, CLI `replay`/`export-web --recording`; snapshot/restore feasibility report (no restore exposed). Evidence: m3c-replay.smoke 15/15 (3× matched replays on two fixtures, negatives, 11 hostile files, MCP); Last Lamp Final controlled demo (not the owner's session) in playtests `m3c-last-lamp-recording/`, with the recording build for the owner's phone test. Chromium-only evidence; no device determinism claimed. No verified behaviour-scope repair record (no defect reproduced). Full CI 48911030734 succeeded on a01e5df (58 jobs, 2 expected skips; one vfx.smoke fixture moved to the seeded gameplay stream). Draft PRs: engine #14, playtests #18. Next gates: independent review, owner phone test (QUESTIONS-FOR-OWNER.md), owner merge approval. No M3.D–F, Audio A3, new independent agent or Last Lamp/Petal redesign. B2/D/profiler/E-diagnostic debts unchanged.

## M3.B — checkpoint, 2026-12-11 (merged 235b182; M3.B-Final closed by owner decision)

Branch `claude/friendly-rubin-qnwfip` from main 90b4cd71426fb29a099b4c29150f05000e2d841c (M3.A engine merge 25f5b14, playtests 148df9f). Resume from [M3.B STATUS](docs/milestones/evidence/m3b/STATUS.md); increment doc [m3b-agent-game-design-intelligence](docs/milestones/m3b-agent-game-design-intelligence.md); reviewer report [REPORT-FOR-CODEX-M3B](REPORT-FOR-CODEX-M3B.md).

Owner findings carried in verbatim: Pulse Harbor visual edition (Galaxy S23 Ultra) overall graphics 4, identity 4, character/environment 4, UI/typography 3, colour/composition 4, animation/VFX 3, readability 4, pull clarity 4, control 4, smoothness 5, enjoyment 3. Petal Afterglow (M3.A independent trial): "too simple and boring" despite acceptable graphics; no numerical ratings, and Pulse Harbor's are not assigned to it. Technical correctness, visual quality, design quality, human enjoyment and authoring efficiency are separate dimensions.

Implemented and focused-tested (not independently reviewed, human-validated or merged): optional bounded `meta.design` plan; advisory `design_review` (no score, never blocks); read_guide game-design/compose/workflow/repairs and five genre skills; `suggest_structure`; three composition recipes; verified repair knowledge (6 verified + 1 deprecated records, specific-failure verification policy, bounded `known_repairs`, reviewable proposals); CLI/batch fixes from the B0 audit; measured context layers. B5 experiment 1: Petal Afterglow designed edition in playtests `m3b-petal-afterglow-designed/` (Lab bots: deliberate wins, careless/rim-only/idle lose; no human play yet). B5 experiment 2: one clean-context agent, results in STATUS. Next gates: full CI receipt, independent review, owner evaluation (A/B/C checklist in QUESTIONS-FOR-OWNER.md), owner merge approval. No M3.C–F, solver/fuzzer, snapshot/restore, automated visual review, economic benchmark, Audio A3 or model training. B2/D/profiler/E-diagnostic debts unchanged.

## M3.0 / M3.A — implementation checkpoint, 2026-12-11 (merged 25f5b14)

Authorization471380a657923541e307e0af4337fb63c2d986df; M2/F engine mergedf00f8b3a0323d727fd8f56d1ad864a9b8c36da70, playtests1c5912c5b50d273d0a2cba78936f78fe1d381308. M2 is closed with debts explicitly retained. New branch `codex/m3a-visual-asset-intelligence`; recover exact progress/commands/results from [M3A STATUS](docs/milestones/evidence/m3a/STATUS.md). M3.0 small measurement manifest; A0 audit564c74b; A1 bounded asset/provenance/original-vector foundation20d7681; A2 official cohesive pack interfaces3f4f130. A3 focused guidance/diagnostics implemented; A4 matched comparison/independent trial/export/final-CI receipts are authoritative in STATUS and recorded only after completion, with no pass inferred from a launched process. Human acceptance/merge remain pending. [Roadmap](docs/milestones/milestone-3-agent-intelligence.md), [increment report](docs/milestones/m3a-visual-asset-intelligence.md).

Owner qualitative Pulse Harbor evaluation: Bazisaz somewhat visually weaker, mechanics/logic approximately similar across three candidates, pull magnitude better communicated in Bazisaz. No numerical ratings, device or winner inferred. Prior D/E acceptance remains unchanged. Original F timings271/251/415s are descriptive with unequal verification, unavailable provider usage/cost and n=1, not economic ranking. Original f-pilot-* paths remain untouched; new comparison uses one separate m3a-pulse-harbor-visual path after official export.

Architecture: bounded approved-ID metadata with measured/sampled/declared distinction; strict original JSON vector primitives rasterized offline to PNG, explicit rights/hash/provenance, compact optional direction and atomic editable packs. Existing Pixi/Planck/image/animation/layout/export and ownership contracts remain. Safe authoring tools share implementation, no executable SVG/drawing code or new renderer. Proposed M3.B–F remain unauthorized implementation work; no solver/fuzz/complete restore, Audio A3, paid generation, model training or automatic merge. B2/D saturation/profiling/isolated E diagnostics overhead debts carried unchanged. M3.A stops at review/human comparison gate.

### Historical F checkpoints (superseded by merge/closure above)

## Increment F — current implementation checkpoint, 2026-12-10

F is authorized from main7a55273 after E/E-Final merged as PR10 at66d6d34c0ff702572c8df6966366f0c7291c4be8. Current branch `codex/f-diagnostics-performance-authoring`, draft [engine PR11](https://github.com/omidazarfar/bazisaz/pull/11). Recover from [F STATUS](docs/milestones/evidence/f/STATUS.md); do not restart E/F or repeat valid expensive experiments. F0 audit/baseline commits e484911/ff20aef/df26ee2; F1 responsive layout0e07100; F2 profiling/resources fb34c7a; F3 atomic authoring/compact discovery2c0ee3b (format-only c3ead88). Exact F5 integration SHA/CI/export receipts and review recommendation are authoritative in STATUS/REPORT-FOR-CODEX-M2F.md and are recorded only after completion; do not infer a pass from an active workflow. E and all historical exports remain intact.

K3 explicit design-space HUD move/glide and runtime resize persistence, K4 bounded reservation-aware notifications, optional bounded CPU distributions/resource diagnostics, compact selective observations, atomic MCP/CLI/live-editor authoring and structured errors are implemented with focused tests. B2 navigation0.5ms/manual-frame target is not achieved on the measured F workload; D saturation debt remains; disabled-profiler<2% target is unproven under noisy short measurements. Do not trade safety/warnings for performance or claim phone FPS. F4 completed one exploratory fresh-context run/method (Canvas/Phaser/Bazisaz); exact provider tokens/billed costs unavailable and human quality pending. No economic winner is inferred.

Owner acceptance preserved: Needle Run3/100; improved13.5/100; original BLINKSTRIKE48/100; audio-designed descriptive audio mean3.2/10. C2 six criteria4/5, D-Final seven4/5, E nine4/5 (mean4.0/5). D/E device Galaxy S23 Ultra. Owner enjoyed Designed Final and Ember Blink, plus Firefly Post/idea; no significant E A/B control difference and no comparative winner. These questionnaires are not a controlled historical trend. E Playtests PR12 merged f7e0e52. D/E human acceptance is complete; F/Milestone2 closure still require independent review and owner approval. Audio A3/M3 implementation and automatic merge remain out of scope.

### F strategic supplement — source unchanged, 2026-12-11

F0–F5 implementation is at review checkpoint: source09ccb066528747d03663089683b7025af3d54d4f, [full CI48625585026](https://github.com/omidazarfar/bazisaz/actions/runs/48625585026) completed46 successful jobs/two dispatch-only skips; sealed report head30bd698. Draft engine PR11/playtests PR14 remain open/unmerged. Independent review/debt disposition and owner merge/M2 closure approval remain pending.

Owner added **Ludra**37eabcbe6c08af12ff4b5e0b4fd408caa7adb8fd (MIT) and **OpenGame**c9bea37786af524bf3bbe802f2b67d23816fa5c0 (Apache-2.0; paper2604.18394v1) to permanent upstream adoption and competitive evaluation alongside eight existing references; Recast remains supplementary. Actual implementation/tests inspected; Ludra53 selected tests plus a tiny seeded bounded probe passed, OpenGame execution/paper benchmark reproduction not claimed. [Candidate-by-candidate evidence/disposition](docs/milestones/evidence/f/STRATEGIC-UPSTREAM.md), [adoption record](docs/research/upstream-adoption.md), [proposed roadmap](docs/roadmap/capability-adoption.md).

Direct F relevance: structured actionable review, compact progressive context and official atomic repair/recipe workflows already implemented; no new runtime change. High-priority **proposed M3**: deterministic snapshot/replay contract, bounded solve/fuzz/suspected-softlock triage/timing analysis, human recording→regression, verified repair knowledge and provenance-aware asset investigation. Search exhaustion never proves impossibility; fewer errors does not verify a repair; paper scores do not establish enjoyment or savings. Future full benchmark includes direct coding, Phaser, Bazisaz, Ludra and OpenGame; current F pilot remains unchanged. No copied code/assets, second runtime, arbitrary gameplay scripts, 3D, new dependency, M3/Audio A3 implementation or automatic merge.

### Historical E checkpoint (superseded by merged acceptance above)

## Increment E — implementation and review checkpoint, 2026-12-08

D is closed and merged (PR9 7e6b3f9, PR8 486f82c, state b18b9a2). All seven submitted D-Final ratings are4/5 on Galaxy S23 Ultra. Both Designed Final and Ember Blink were enjoyed; the selection was arbitrary, not a comparative winner. E implementation is on `codex/e-touch-collision-playtest`, draft engine PR10. E0 a131cbd, E1 a7663c4 (full CI20f274f passed), E2 e30e7bf (full CIa5ae44f passed), E3 b76decf, E4 source f7de961e206b4eec1a3b70fd24d610c6a7bfcf7a. Touch assistance/pointer formulas, conservative swept queries/explicit hits/overlap lifecycle, scheduled Lab gestures, selective no-PNG observations and bounded diagnostics/scripted tests are implemented. One source-free independent authoring trial succeeded (Firefly Post); this is not independent implementation review or human validation. Current exact CI, export, PR and remaining-gate evidence: [E STATUS](docs/milestones/evidence/e/STATUS.md) and [E report](docs/milestones/e-touch-collision-playtest-report.md). E3 CI found real metadata/schema failures, repaired in E4; final CI must be checked, never inferred. Stop at E review; no merge without owner approval. Preserve C/D ownership findings, B2 navigation and D saturation debts for F. No F, Audio A3, Planck replacement or full economic benchmark platform.

### Historical D-Final implementation checkpoint

### D-Final continuation — authoritative current checkpoint, 2026-12-08

Implemented warning reservation, event-aware automatic/explicit feedback, run ownership, shared-resource lifecycle, isolated cosmetic RNG, tapered contact slash, actual phase/locked-direction warnings, combined reduced motion and camera-aware input. Runtime source6d164281cd6991d3762d00fbf94ed582901a202c passed full CI48030584450 (build+31 test jobs, two dispatch-only skips). Four official review exports from engine10557c0 are verified in draft playtests PR11, head `e1dc8e80e02e27250ef91d2d1773d05a1129e56f`; engine draft PR9 targets PR8's branch. No merge or D acceptance is recorded.

The completed rendered run has1203.507 seconds churn+122.576 seconds true idle,12014 requests, all six VFX active counts/warnings0 at idle and Game/VfxSystem/Graphics/GraphicsContext/Text0 after release. Matched snapshot root causes, pool/cache limits and late heap drift are documented. Saturation performance regresses despite practical cases generally improving. Targeted CPU/heap attribution is complete: no speculative runtime optimization was justified; exact final evidence-commit verification is tracked in PR9. Use [the review packet](docs/milestones/evidence/d-final/FINAL-REVIEW.md), [memory analysis](docs/milestones/evidence/d-final/MEMORY-ANALYSIS.md) and [performance](docs/milestones/evidence/d-final/PERFORMANCE.md), not historical claims below.

The owner record remains slash3/5, warning clarity/timing3/5, other nine criteria4/5, Galaxy S23 Ultra, preferred Designed C. No new scores are inferred. Independent technical review and the seven current [owner questions](QUESTIONS-FOR-OWNER.md) remain acceptance gates. E/F/Audio A3 are not started; B2 performance debt and C2's accepted human evaluation remain preserved.

## Product north star
Agent-first, declarative 2D game engine for genuinely engaging, polished, publishable games. Agents create game JSON (scenes, objects, behaviors, rules) through official MCP/CLI, validate, play adaptively, inspect observations, iterate and export. Improve general reusable engine capabilities, not one benchmark via bespoke hacks. Human enjoyment is distinct from automated validity and creative realization.

## Workflow and guardrails
Independent game experiment → human playtest → classify root causes (engine, assets, documentation, tooling, design, environment) → scoped increment → tests and comparison builds → owner review → merge only with owner approval. Preserve historical builds and backwards compatibility; make professional defaults visible and overridable; distinguish measured evidence from subjective or device-unverified claims. Do not silently advance stages.

## Repositories and sources
- Engine: https://github.com/omidazarfar/bazisaz
- Playtests: https://github.com/omidazarfar/bazisaz-playtests
- Agent guide: AGENTS-GAMES.md; docs/agents/; HANDOFF.md
- Milestone 1: docs/milestones/good-by-default.md
- Milestone 2: docs/milestones/professional-gameplay.md (currently in engine PR #4)
- Independent experiment: https://github.com/omidazarfar/bazisaz-playtests/blob/main/blinkstrike/docs/08-ENGINE-EVALUATION.md

## Roadmap and evidence
- Phase 0 persistent agent playtesting: engine PR #2, completed.
- Milestone 1 Good by Default: engine PR #3, completed. Controller profiles, feedback, interactions, assets, diagnostics, verified exports.
- Human scores (distinct games/builds): Needle Run 3/100; improved Needle Run 13.5/100; BLINKSTRIKE 48/100. Original BLINKSTRIKE and engine-A audio both 0/10.
- Milestone 2 Professional Gameplay Experience:
  - A Audio foundations: implemented.
  - A2 Audio content/design: implemented; current human evaluation gate. Three profiles: retro-arcade, neon-arcade, minimal-electronic. Curated CC0 effects/music, sound discovery, signal measurements, redesigned BLINKSTRIKE audio.
  - B Encounters: spawn constraints, group caps, spread, attack slots, telegraphs.
  - C Onboarding: declarative tutorial.
  - D Visuals: streaks, afterimages, slash/impact, abstract assets.
  - E Touch and lab: aim assist, swept collision, pointer inputs, state observations and diagnostics.
  - F Diagnostics and demonstrations: authoring helpers and controlled comparison.
  - B Encounters: IN PROGRESS on branch claude/friendly-rubin-qnwfip (engine), see checkpoint B below.
  - B2 Clearance-aware navigation (`chase.fit`): implemented 2026-12-06 on branch claude/friendly-rubin-qnwfip, draft PR, NOT merged; see "B2 checkpoint" below.
  - Historical original plan: C–F not started at this point; later C acceptance and current D continuation are recorded below.

## Historical checkpoint (2026-12-06; current D-Final checkpoint above)
- Playtests PR #4: https://github.com/omidazarfar/bazisaz-playtests/pull/4 — verified merged.
- Engine PR #4: https://github.com/omidazarfar/bazisaz/pull/4 — merged by ChatGPT on explicit owner approval, merge SHA f498889c0f9e1fe0ab068471396c085a523c91c1.
- Owner played redesigned BLINKSTRIKE; human evaluation received (see below). Audio quality gate not met.
- Audition: https://omidazarfar.github.io/bazisaz-playtests/audio-audition/
- Redesigned game: https://omidazarfar.github.io/bazisaz-playtests/blinkstrike-audio-designed/
- Audio target: human score >=5/10; device/listening quality not established by signal tests.
- Next: Encounters B, per explicit owner decision. Audio A3 deferred; audio quality debt remains (3/10 vs target 5/10).
- Chat context recovered from repository docs and PRs, not the lost conversation. Full independent source audit/test run not yet performed.

## Checkpoint B (2026-12-05, at the owner review gate) — Encounters + upstream adoption
Date / increment / status: 2026-12-05 / M2-B / implemented, tested, draft PRs open, NOT merged. Waiting for the owner's play of the three BLINKSTRIKE builds and an explicit merge decision.
PRs (draft): engine https://github.com/omidazarfar/bazisaz/pull/5 (branch claude/friendly-rubin-qnwfip); playtests https://github.com/omidazarfar/bazisaz-playtests/pull/5 (same branch, commit b200952; builds exported from engine 08d4425).
Owner decision: proceed with B; no audio A3; no new dependency; no folder refactor. Supplementary brief (same day): strategic open-source capability adoption (Phaser, Godot, Nez, Defold, Box2D, Effekseer, Bevy, HaxeFlixel); research + B-relevant adoption only; later items go to the backlog.
Baseline (merged engine 44670fb, BLINKSTRIKE, lab bot): from wave 4 enemies overlap in 22–64% of steps (worst 0.9 of the smaller box), up to 3–4 pressing the player. Cause: chase `spread` centre-to-centre (80 px) vs 84–210 px enemies; contact = attack.
Changes: B1 spawning rules on spawn/spawner (maxAlive, awayFrom+minDistance, apart, maxNearby, clearOf, tries ≤50, ifNoRoom, scatter, inView/inScene); B2 chase `space`/`stopAt`, crowd resolution; B3/B4 behavior `attack` + scene attackSlots + trigger attackPhase; lab `encounter` + entity `attack`; editor fields/warnings; profiles gentle/fair/intense (MCP set_encounter, CLI encounter); recipe enemy-crowd; docs. From the upstream study: `attack.wallTag` (line of sight) and the crowd grid keeping outsize members aside (2 bosses no longer double step time: 100 chasers 1.48→0.9 ms, 200: 3.7→2.0 ms).
Compatibility: all opt-in; 5 deterministic fixtures hash identically to 44670fb.
Tests: encounter.smoke 50/50 (in npm test + CI). Local suites pass except known flakes: editor "applied particles survive reopening" (also fails on 44670fb here), smoke "day and night" (also fails on 44670fb here), smoke "floating words", art "entrances pop" (timing). CI on PR #5 decides; one real B regression found by CI (optional spawn-rule groups flagged as missing) was fixed in c523458.
Research: docs/research/upstream-adoption.md (pinned upstream SHAs, licences, 31 items classified); backlog docs/roadmap/capability-adoption.md. Licence note: Defold License §4a forbids derivative game engine products → ideas only; Godot's rvo2 is Apache-2.0. Nothing copied from upstream.
Findings / limits: big enemies cannot path-find through gaps < 2 of their cells (pre-existing; backlog #1); crowds queue at chokepoints; device performance and fun unmeasured.
Next: owner plays baseline/minimal/redesigned and fills QUESTIONS-FOR-OWNER.md; owner decides on both PRs. Then the owner picks the next increment from the backlog (clearance path finding, C onboarding, D visuals with native VFX primitives). Gate: no merge without explicit approval.

## Decision log
- 2026-12-05: Owner confirmed reconstructed project direction and requested a durable, mandatory per-stage checkpoint to survive chat loss. Created this file. Owner reported asking Claude Code to merge and playing the new build; evaluation pending.

## Human evaluation — Audio A2 (2026-12-05)

Build: https://omidazarfar.github.io/bazisaz-playtests/blinkstrike-audio-designed/ . One game evaluated; device not specified in this submission.

| Metric | Owner score /10 |
|---|---:|
| Overall sound quality | 3 |
| Music quality | 2 |
| Strike and kill satisfaction | 3 |
| Movement and Blink | 4 |
| Power and combo | 4 |
| Audio-event synchronization | 4 |
| Music/SFX volume balance | 5 |
| Sound diversity | 3 |
| Lack of repetition fatigue | 2 |
| Professional sound design | 2 |

Equal-weight descriptive mean: 3.2/10 (32/100); not an owner-supplied final score. Overall sound quality 3/10 vs previous recorded 0/10; target >=5/10 not met. Owner did not supply final score, formal comparison selection or preferred profile. All three profiles, individual effects, tracks, and dynamic systems remain individually unevaluated, not zero.

Owner feedback (verbatim): یه بازی بیشتر نبود که صداش عوض شده باشه، واسه همین من نمیتون مراجع به همه نظر بدم، اما این بازی اخر صداهاش بهتر شده بود

Analysis: balance is strongest; music, repetition fatigue and professional feel weakest. Combat satisfaction and diversity also low. Content and contextual sound design are plausible bottlenecks, not proven root causes. Do not infer individual asset or profile quality from this one game.

Deferred A3 (owner explicitly paused audio work; not started): controlled playable versions with identical gameplay and differing audio direction; compare music and combat SFX independently, test repeated encounters, verify on actual device, preserve A2 baseline. Prefer reusable role-based defaults and sound design guidance over bespoke game hacks. Acceptance: owner explicitly rates overall audio >=5/10, with improvements in weak dimensions; no technical regressions. Do not lower gate or count merge as acceptance.

## Decision — 2026-12-05: advance beyond audio
Owner explicitly authorized merging and requested no further audio work for now. A2 merged despite unmet subjective target; retain scores as quality debt, do not claim acceptance. Encounters B is next, not yet started. Playtests #4 already merged. Engine #1 remains open: two transport commits already incorporated through #2; remaining Paper Alibi export was explicitly excluded from earlier milestones. Do not blindly merge superseded branch; resolve separately. No independent post-merge tests run by ChatGPT.

## Architecture / dependency assessment
Existing engine uses TypeScript, PixiJS, Planck (2D Box2D port), Vite and Capacitor. Source directories already modular; agent game workspace intentionally flat, with single JSON files and path sandbox. Consider optional manifest-based modular authoring only when measured large-game authoring friction justifies it; preserve single-file export and security. No folder refactor now.
External candidates reviewed: Jolt (3D physics, reject for current 2D engine), Terrain3D and Godot Voxel Tools (3D Godot-specific, reject), Effekseer (promising offline spritesheet authoring for milestone D; runtime integration only after mobile/export proof), Recast Navigation (reference for future top-down pathfinding; prefer lightweight native 2D grid/steering initially, no dependency now). No external dependency adopted.
Sources: https://github.com/jrouwe/JoltPhysics ; https://github.com/TokisanGames/Terrain3D ; https://github.com/effekseer/Effekseer ; https://github.com/Zylann/godot_voxel ; https://github.com/recastnavigation/recastnavigation .

## Required update template
Date / increment / status:
Owner decision and scores:
Changes and rationale:
PRs and exact commit IDs:
Tests and evidence (including failures/skips):
Unverified areas and blockers:
Next action and acceptance gate:

## B review checkpoint — 2026-12-05
Engine PR #5 https://github.com/omidazarfar/bazisaz/pull/5 remains draft/unmerged at 960d010449dd0773b89a8db1e6db81d84c83be1a; CI success https://github.com/omidazarfar/bazisaz/actions/runs/47560870476. Playtests PR #5 merged by ChatGPT under owner authorization, merge fe0e364237374c5d419e5fbcd4922be1c6951bae. Three comparison exports share engine 08d4425; verification records inspected, no independent runtime/device test. Owner human ratings pending. Review: same-frame spawn reservations/caps need verification and correction before engine merge; wallTag gates attack initiation, not necessarily every later strike. Pathfinding clearance proposed separately. Upstream adoption roadmap reviewed on PR branch; no additional dependencies approved. Next: human A/B/C evaluation, focused spawn regression fix and review, then engine merge decision. Audio remains deferred.

## B human evaluation — 2026-12-05
Owner played A baseline (wave 3), B minimal (wave 3), C redesigned (wave 5). Preferred C. All nine qualitative criteria for all three builds were explicitly unevaluated; no per-build comments or numerical quality ratings. Do not assign zero or infer an overall score. Two additional waves and preference are positive but not causal proof: learning/order, randomness, difficulty and differing attack mechanics may contribute. Owner selected `review` (merge engine only after review and fixes) and `recommended` (fix B, then clearance-aware pathfinding, then C onboarding). Engine PR #5 status at recording: open, merged=false, head=960d010449dd0773b89a8db1e6db81d84c83be1a. No merge performed in this evaluation. Next: focused B correction for same-frame spawn reservations including cap/spacing/density semantics; verify wallTag contract and tests for obstruction changes during warning, slot cleanup and legacy compatibility. Re-run CI and review revised PR before merging; then bounded clearance-aware navigation, then C. Preserve comparison builds and scores; audio remains deferred. No independent tests run in this evaluation.

## Permanent upstream adoption tracking — owner instruction 2026-12-05
The owner explicitly wants the eight selected references kept in this recovery file and revisited throughout development, with useful capabilities actually delivered rather than research abandoned. At each relevant milestone, compare current Bazisaz gaps against the references, record exact upstream revision/source/license, adoption method and rationale, implementation PR, tests and measured agent/game benefit. Track proposed vs implemented vs merged vs human-validated separately. No automatic wholesale engine integration, scope creep, or unnecessary dependency. Respect licensing; Defold ideas only under current assessment, Effekseer assets require individual provenance.

| Reference | Repository | Focus |
|---|---|---|
| Phaser | https://github.com/phaserjs/phaser | Web 2D lifecycle, groups, input, camera, authoring |
| Godot | https://github.com/godotengine/godot | Navigation2D, scene composition, signals, animation, input, editor |
| Nez | https://github.com/prime31/Nez | Spatial hash, clearance pathfinding, AI, steering |
| Defold | https://github.com/defold/defold | Spawn limits, resource lifecycle, mobile performance (ideas only) |
| Box2D | https://github.com/erincatto/box2d | Spatial queries, swept collision, physics; retain Planck unless evidence warrants change |
| Effekseer | https://github.com/effekseer/Effekseer | Professional VFX, curves, offline generation; evaluate at D |
| Bevy | https://github.com/bevyengine/bevy | Data-oriented queries, scheduling, profiling; no ECS rewrite |
| HaxeFlixel | https://github.com/HaxeFlixel/flixel | Pooling, groups, lifecycle, particles |

Claude investigated 31 candidates; detailed research and ordered backlog are currently on unmerged engine PR #5: https://github.com/omidazarfar/bazisaz/blob/960d010449dd0773b89a8db1e6db81d84c83be1a/docs/research/upstream-adoption.md and https://github.com/omidazarfar/bazisaz/blob/960d010449dd0773b89a8db1e6db81d84c83be1a/docs/roadmap/capability-adoption.md . After merge use their main-branch paths. Existing B work includes wallTag line-of-sight initiation, outsize crowd-grid optimization, tag-index query; not yet merged. Backlog: clearance-aware pathfinding, sequence, VFX curves/primitives, swept box cast, named input, per-system timings, object ceiling, pooling prototype, utility attack choice, neighbor cap prototype, prefab groups, terrain autotiling. Recast remains an optional navigation reference. Keep audio A3 deferred.

Next task: final B corrections on existing engine PR #5 (same-frame spawn reservation/caps/spacing/density, wallTag semantics, slot cleanup and regression review); integrate latest main documentation without overwriting human evaluation or this section. Stop at review checkpoint; then merge after owner/reviewer approval, then bounded clearance-aware navigation, then C. No new implementation authorized by this documentation change alone.

## B hardening checkpoint — 2026-12-05 (final review gate)
Date / increment / status: 2026-12-05 / M2-B final review and hardening / implemented and tested on engine PR #5 (draft, NOT merged). Stop at owner/reviewer review. Owner evaluation recorded above is unchanged (A wave 3, B wave 3, C wave 5, C preferred, no ratings given, not causal proof).
PR: https://github.com/omidazarfar/bazisaz/pull/5, branch claude/friendly-rubin-qnwfip. Final SHA and CI run: in the PR body and REPORT-FOR-CODEX-M2B.md (a file cannot hold its own commit id). Playtests PR #5 merged at fe0e364; the three published builds are untouched (no material experience change → no new build).
Spawn (P0): root cause — spawner spawns wait in the step's `spawned` list until the end of the behaviour step, so a second spawner (or a second spawn of the same spawner) in the same frame did not count or avoid them. Fix: `Game.spawnWorld()` = live tagged index + pending spawns of this step (reservation); used by spawn action and spawner. Hard limits (maxAlive incl. countTags, clearOf) are never bypassed, even with ifNoRoom "anyway"; soft rules (near/awayFrom, apart, maxNearby) are relaxed by "anyway", picking the try with fewest soft failures. Destroy frees its place at once; a failed spawn reserves nothing. 8 regression checks failed before the fix (evidence/b-hardening-spawn-before-fix.log).
wallTag (P0): one target locked from engage to recover; aim fixed at telegraph start (does not follow the player); line of sight (attacker centre → target centre at aim lock, aim point at strike) checked when asking for a slot, at prepare, at aim lock and at the strike; ifBlocked "cancel" (default, slot freed, tally `cancelled`) or "strike". wallTag does not stop projectiles or lunges; walls made/destroyed mid-attack are seen at the next check.
Slots (P0): fixed leaks — hidden attacker kept its slot (2 attacked with 1 slot), attack switched off by state `onlyIn` leaked its slot forever, hidden target still struck, destroyed target redirected mid-warning. Now: hidden attacker skips its step; afterSteps resets any known attacker that is dead/hidden/without attack and frees its slot. Already correct (tested): unreachable target, multiple targets, kinds + total, priority without starvation, zero-length phases, 15 fps, scene restart/transition.
Crowd (P1): end-of-step resolution moves a member at most max(8 px, 20 % of its size) per step (pile of 20 burst at 7 480 px/s → ~1 450 px/s). Knockback, fast chasers, 4 bosses: no lasting overlap. Members without `space` are not crowd members (by design).
Authoring (P1): set_encounter/CLI encounter only write real changes and report old → new, keep scene slot kinds, ignore other targets, are repeatable, refuse unknown profiles.
Tests: scripts/encounter-lifecycle.smoke.mjs 36 checks (in npm test + CI); encounter.smoke unchanged and passing; old games' position hashes unchanged.
Performance (headless, relative, same machine, ±15 % run noise): arena100 0.78→0.87, arena300 2.77→2.95, bosses4 0.81→0.82–0.99, spawners8 0.67→0.65, churn 0.58→0.61, slots60 0.37–0.45→0.46 ms/step. No device claims.
B2 plan: docs/milestones/b2-navigation-plan.md (proposed, not built). Baseline: a 210 px chaser passes a 260 px gap at only 1 of 7 offsets today; "≤ 10 % more path time" is not measurable as written and is replaced by explicit budgets.
Upstream tracking status (proposed / implemented / merged / human-validated): see docs/roadmap/capability-adoption.md.
Next action and gate: owner/reviewer reviews PR #5; merge only with explicit approval; then B2 (bounded), then C. Audio A3 stays deferred.

## B final merge and B2 authorization — 2026-12-06
Owner explicitly authorized merge after ChatGPT review and requested the next prompt. Engine PR #5 merged by ChatGPT, reviewed head 757a441ed44b27808fb89de76d043a42cb530d65, merge commit 011f6b7e294fdf2784baf79edaeeb372663cf901. CI at reviewed head successful: https://github.com/omidazarfar/bazisaz/actions/runs/47572496519. Playtests #5 already merged at fe0e364. Human preference C, A/B wave 3, C wave 5; no numerical ratings. B technically accepted for merge, not blanket human quality certification. No independent execution of tests or real-device validation by ChatGPT. Current next task B2 clearance-aware navigation, then C onboarding/sequence; audio A3 remains deferred. Follow docs/milestones/b2-navigation-plan.md, docs/research/upstream-adoption.md and docs/roadmap/capability-adoption.md on main. Reviewer recommends opt-in compatibility, conservative footprint/edge clearance, explicit unreachable behavior rather than blind straight chase, bounded caches and replanning, baseline path instrumentation, <=0.5 ms/frame mean for 100 fit chasers in four sizes in 2000x1400 maze (headless), report p95/max and <=2 ms grid rebuild at 40000 cells as proposed target, legacy code path unchanged with measured compatibility. Validate across seven or more gap offsets, dynamic obstacle invalidation, mixed sizes, target near wall, large world and multiple targets; stop at draft PR review. No B2 implementation performed by ChatGPT.

## B2 checkpoint — 2026-12-06 (review gate)

**Date / increment / status:** 2026-12-06 / M2-B2 clearance-aware navigation / implemented and tested. Draft PRs,
**NOT merged**. Stopped at the B2 review checkpoint. C, D, E, F and audio A3 were not started.

**Owner decision and scores:** B2 approved by the owner after the PR #5 merge (`011f6b7`). There are no new human
scores. The demo has not been played by the owner.

**Changes and rationale:**

- **Opt-in `chase.fit`** (plus `ifNoWay`: `closest` by default, or `wait`) in `src/runtime/navigation.ts`.
  - Per wall group: a 4 px wall mask with a summed-area table (O(1) box test).
  - Per footprint: walkable cells, safe for any centre in a cell; rectangles per axis.
  - Dijkstra fields shared per (size, goal).
  - Bounded caches: 16 fields, 12 classes per grid. Build budgets: 2 + 2 per step, ≤ 1 ms.
  - Rebuilds happen only around a change, at most one per group per step, with every field of the group dropped.
  - String pulling with a footprint line test.
  - Explicit failure with a lab reason.
- **Legacy `findPath` unchanged.** It is timed only while the lab profiles.
- **Rationale:** the legacy grid found a gap only when it happened to be aligned with the grid. A 260 px gap passed a
  210 px chaser at 1 of 7 offsets.

**PRs and exact commit IDs:**

- Engine: draft PR from `claude/friendly-rubin-qnwfip` (link, final SHA and CI run in the PR body and
  REPORT-FOR-CODEX-M2B.md §16).
- Playtests: draft PR from the same branch, with the demo `narrow-ways-navigation/` exported from engine `9b9e5c0`.

**Tests and evidence (including failures and skips):**

- `navigation.smoke`: 40/40 (scenarios A–K plus legacy), in npm test and CI.
- Gap probe:
  - 260 px gap / 210 px chaser: 1/7 → 7/7;
  - 140 px gap / 210 px chaser: 0/7, now with the reason `too big for the way`;
  - 400 px gap / 210 px chaser: 6/7 → 7/7;
  - 120 px gap / 72 px chaser: 5/7 → 7/7.
- Performance (`docs/milestones/evidence/b2-navigation-perf.json`; headless, 4 vCPU Xeon, two repeats):

  | Measure | Result | Target |
  |---|---|---|
  | 100 agents, 4 sizes, still target | 0.32–0.36 ms/frame | met |
  | 100 agents, 4 sizes, moving target | 0.52–0.60 ms/frame | narrowly missed |
  | Grid rebuild at 40k cells, worst in the lab | 2.1–5.7 ms (Node: 0.5–0.7 ms) | ≤ 2 ms missed at the worst |
  | Rebuilds per group | ≤ 1 per step | met |
  | Legacy, for comparison | p95 6–8.5 ms, worst 20–34 ms | — |
  | Fit spikes | cold first second 11–20 ms; door toggles 6–16 ms with 100 agents | — |

- Full local suite: report §14 / PR body.

**Unverified areas and blockers:**

- No phone measurements. No human play of the demo.
- The spike fixes (backlog 1b) are not done.
- A pre-existing `check` gap: an amount written as `{var}` is accepted, then throws when the game runs (backlog 1c).

**Next action and acceptance gate:** the owner and reviewer review both draft PRs. Merge only with explicit
approval. Then C (onboarding / declarative `sequence`), unless the review asks for B2 fixes first. Audio A3 stays
deferred.

**Upstream tracking:**

| Reference | Status |
|---|---|
| Godot agent-radius erosion | implemented (B2), not merged |
| Recast/Detour corridor and string pulling (ideas) | implemented (B2), not merged |
| Nez Dijkstra grid | implemented (B2), not merged |
| Box2D overlap query (idea) | implemented (B2), not merged |
| Bevy diagnostics | implemented (B2), not merged |
| Per-agent A*, navmesh, RVO/ORCA, distance transform | rejected, with reasons in docs/research/upstream-adoption.md §2.4 |

Nothing has been human-validated.

## B2 independent review checkpoint — 2026-12-06
Engine PR #6 draft/unmerged, reviewed head a95030eb50ac7b671d83f9b91677ae7927c63a06, GitHub Actions success https://github.com/omidazarfar/bazisaz/actions/runs/47644640735. Playtests PR #6 draft/unmerged at dfc96b0bb81697e86d84e4685451d0eceee0a869; Narrow Ways export verification inspected, not independently played. B2 report and upstream research in PR branch. Gap results 1/7→7/7 (210px/260px), invalid 140px refused with reason; 40 navigation checks reported. Positive architecture review: opt-in footprint grid, shared fields, safe-path intent, diagnostics. Remaining review concerns: NavAgent retains NavClass references after LRU eviction and per-agent path copies; memoryKB only counts cached grids/fields, not all retained classes/routes; grid map lacks global group limit; diagnostic whyNot can build point class outside class budget; step budgets are not hard frame budgets. Cached aims reused without checking current origin after crowd displacement; nearestWalkable recovery segment not explicitly footprint checked. Require targeted regression and bounded resource accounting before engine merge; performance misses explicitly recorded (moving 100 agents 0.523–0.596 ms/frame, worst grid rebuild 5.7 ms, door spikes up to 16.4 ms). Do not require full optimization now if owner accepts documented debt after correctness/resource review. Recommend separate amount-schema validation fix before C. No PR merged or independent tests run in this review. Next: owner approval to publish demo, focused B2 hardening/review, then merge and C. Audio deferred; maintain upstream tracking.

## B2 demo publication — 2026-12-06
Owner requested merge and next steps following review recommendation. Playtests PR #6 merged at 90fe2bfb271912716def1e2d8ccb5afa910fd784; demo https://omidazarfar.github.io/bazisaz-playtests/narrow-ways-navigation/ (live URL not independently verified). Engine PR #6 remains draft pending targeted B2 correctness/resource hardening and review. Human demo evaluation pending. Next: existing PR #6 hardening, separate bounded amount-validator fix before C, then review and merge, then C onboarding/sequence. Performance misses remain documented, no blanket waiver of correctness or resource bounds; no independent tests performed.

## B2 final review and hardening checkpoint — 2026-12-06 (review gate)

**Date / increment / status:** 2026-12-06 / M2-B2 hardening / implemented and tested on engine PR #6
(https://github.com/omidazarfar/bazisaz/pull/6, branch `claude/friendly-rubin-qnwfip`), draft, **NOT merged**. This is
the final review checkpoint. No merge was performed. C, D, E, F and audio A3 were not started.

**Owner decisions and scores:** none new. The Narrow Ways demo is published (playtests #6 merged at `90fe2bf`) and
not yet played by the owner. The scores recorded above are unchanged.

**Changes and rationale:**

- **Review concerns checked against the source and with tests on `a95030e`:**
  - confirmed: the agent kept an evicted class; a field kept an evicted class; old grids were kept; routes were not
    counted; there was no group limit; memory exceeded the advertised limits; cached aims were unsafe after
    displacement (1, 17 and 400 unsafe aims in three tests); the recovery segment was not swept; `whyNot` ran
    outside the budget; a hash-collision risk existed; the amount validator defect;
  - a wording issue only: step versus frame budgets.
- **Fixes, `src/runtime/navigation.ts`:**
  - owned and bounded resources (policy in the B2 report §17.3);
  - `read().memory` breakdown (grids, classes, components, fields, routes, history, total), with object overhead
    estimated at 96 B;
  - cached aims re-checked from the current position;
  - swept-box recovery, with `no safe way out`;
  - diagnostics inside the class budget (`checking why`);
  - an exact wall signature;
  - a soft limit of 8 grids, with `gridsOver`.
- **Amount validation:** an isolated, separately reviewable commit `73d3c1d`, with its own suite `amounts.smoke`.
  A separate PR was not possible because the session may push only to its branch. It can be cherry-picked.

**PRs and commit IDs:**

- Hardening commits: `ba9410c`, `73d3c1d`, `46d695e`, `1155e29`, then docs.
- The final SHA and CI run are in the PR #6 body and `REPORT-FOR-CODEX-M2B.md` §17.

**Tests and evidence:**

- `navigation-unit.smoke` 32/32 (new; mandatory scenarios 1–13); `amounts.smoke` 10/10 (scenario 14); `navigation.smoke`
  40/40.
- The gap probe and the full local suite are in the report.
- Evidence files: `b2-hardening-ownership-before.txt` and `-after.txt`, `b2-hardening-perf.json` (the B2
  `b2-navigation-perf.json` is kept unchanged as "before"), `amount-check-cli.txt`.

**Performance** (headless, same machine, noise about ±20 %, no device claims):

| Measure | Before | After |
|---|---|---|
| 100 agents, still target | 0.32–0.36 ms/frame | 0.48–0.49 (target 0.5 met, narrowly) |
| 100 agents, moving target | 0.52–0.60 | 0.55–0.61 (miss unchanged) |
| Moving 300 | 1.2–1.3 | 1.9–2.2 |
| Door worst frame | 6–16.4 ms | 7–7.5 ms |
| Cold first-second p95 | — | up (still 100: 1.4–1.7 → 5.1–5.2) |

**Unverified and debt:**

- No phone measurements. No owner play of Narrow Ways.
- Performance debt is in backlog 1b (staggered replanning, warm-up, incremental rebuilds, fewer allocations, shared
  connectivity, moving-target optimisation).
- Memory object overhead is an estimate, and there is no hard memory cap.
- The grid limit is soft by design.

**Next action and gate:**

1. Reviewer and owner review PR #6, including the isolated amount commit.
2. Merge only with explicit approval.
3. Then C (onboarding / `sequence`).

Audio A3 stays deferred. Upstream tracking: Detour corridor re-validation (supplementary), the Box2D shape-cast idea,
the Godot closest point (made reach-safe), Bevy asset ownership and Defold limits (ideas) are implemented, not
merged, and not human-validated (docs/research/upstream-adoption.md §2.5).

## B2 final independent review — 2026-12-06
Reviewed Engine PR #6 head 77daf1a59b562c80e4a32a7b687010324b4e2964; draft/unmerged, mergeable, latest CI success https://github.com/omidazarfar/bazisaz/actions/runs/47656718687. Inspected navigation ownership, aim/recovery, memory diagnostics and isolated amount validator 73d3c1d. Reported 72/72 navigation checks, 10/10 amount checks, gap 7/7, 12000-step resource probe. Positive review; no independent test execution. Remaining limitations: soft grid limit rather than global memory cap; recovery when already overlapping can aim toward a nearest cell even if no safe way out and relies on collision; amount validator improves supported shapes but is not comprehensive validation of every nested ref/where or runtime-generated expression. Performance debt: 100 still 0.481–0.494 ms/frame; moving 100 0.551–0.611; moving 300 1.884–2.202, one 54.7 ms outlier not reproduced; cold p95 worse; doors worst 7–7.5 ms. Recommend accepting bounded scope/debt and merging after explicit owner approval, then C onboarding/sequence; retain backlog 1b and validation edge cases. Published Narrow Ways predates hardening; human test pending. No merge performed. Audio deferred; maintain upstream adoption tracking.

## B2 merge and C authorization — 2026-12-06
Owner explicitly approved merge and requested next prompt, accepting documented B2 performance debt. Engine PR #6 merged at 624221191b2dda2c25c6e7e12d9f0c560d2b60a3. Reviewed code head 77daf1a59b562c80e4a32a7b687010324b4e2964 (CI success https://github.com/omidazarfar/bazisaz/actions/runs/47656718687). Documentation-only merge conflict resolved preserving both records in 765d70e7c681fe33b973336d9219abadcb5a8d05; compare verified only PROJECT-STATE.md changed. No independent post-merge tests run. Amount validator 73d3c1d included. Playtests #6 already merged 90fe2bf; Narrow Ways predates hardening, human feedback pending. B2 closed technically with documented limitations, not full human/device validation. Next: C professional onboarding and reusable declarative sequence, based on milestone plan and upstream adoption roadmap (Godot/Phaser primarily, Defold/Bevy lifecycle concepts as relevant). Keep old projects unchanged, agent authoring declarative, bounded sequence lifecycle and input gating; skip/replay/save tutorial progress explicitly; test mobile/keyboard and publish controlled demo in separate PR. Stop at review, no merge without owner approval. Do not start D/E/F or audio A3. Navigation performance backlog 1b and validator nested edge cases retained. Continue permanent eight-repository adoption tracking.

## C checkpoint — 2026-12-06 (review gate)
Increment C (onboarding and declarative sequences) implemented on branch claude/friendly-rubin-qnwfip: engine draft PR https://github.com/omidazarfar/bazisaz/pull/7, playtests draft PR https://github.com/omidazarfar/bazisaz-playtests/pull/7. Not merged. New: scene.sequences (do/wait/when/condition/together, timeouts, ownership, sequenceDone), scene.tutorials (engine-drawn guidance, gestures, input gates by kind per owner, Skip, versioned first-play persistence, replay/forget, tutorialDone), lab onboarding observation, checkOnboarding validation, editor section, 7 recipes. Tests: sequence.smoke 80/80, onboarding-checks 49/49. CI run 47669799837 on 539aa4a: 26/26 suites success. Local: all pass except the 4 known timing flakes (smoke floating words/day and night, art entrances pop, editor applied particles). Authoring benchmark (same 3-step tutorial): rules 6 rules/35 actions/3698 B/2 drafts vs tutorial 1/2/808 B/1; it found and fixed a real defect (a step missed an event a rule answered by destroying the object). Performance (headless, not a device): idle cost nil vs baseline 82ec0c3; tutorial showing +0.02 ms; 32 touch waits +0.27 ms. Demo Spark Courier A (one-line hint) / B (tutorial), same game otherwise, exported from 34398a2, bot-played to the end on the exported pages; not yet played by a person. Limits: no lab drag/swipe (E), no named input actions, editor edits texts/settings only, Skip not HUD-aware. Report docs/milestones/onboarding-c-report.md. Next: owner plays A then B (8-question checklist), review; D/E/F/A3 not started.

## C independent review checkpoint — 2026-12-06
Engine PR #7 draft, head 8f8ced381f574e93a3cede085b4f5095731cf111; latest CI in progress at review https://github.com/omidazarfar/bazisaz/actions/runs/47673140851. Prior CI https://github.com/omidazarfar/bazisaz/actions/runs/47669799837. Playtests #7 draft head 6164dcf1594a99fcd0c244a6c860beb5649aa7de; both Spark Courier exports use engine 34398a29eaf95e4b36fff4effa9c03a97ee8a4a6 with matching player/editor hashes; verification records inspected, no independent play or tests. Positive C architecture and reported 80+49 checks; authoring sample 6→1 rules, 35→2 actions, 3698→808 bytes, 11→2 MCP calls (not controlled agent productivity trial). Reviewer source concerns: SequenceDirector.start may adopt already running children or return success for a child owned by another parent; stop unconditionally stops listed children by ID even if ownership changed; check considers other-parent child done. Require explicit conflict policy and regression for competing parents, restarts and cancellation. Game.allowedTap/allowedButton allow exceptions from ANY gate rather than all relevant blocking owners, possibly bypassing another sequence's block; restoreGates infers scene change from empty filtered pointer map and may clear held raw pointers in ordinary move-gated steps. Require tests for held pointer restoration and multi-owner intersection; validate tutorial skip/replay/scene cleanup and actions starting sequences (ownership contract), event-before-target-destroy behavior including ifGone next/done actions. Inspect actual touch behavior where possible (lab lacks drag/swipe); do not claim device validation. Verify bounded ended-event queues under repeated rule actions. Recommend owner approval to merge playtests only for human A then B comparison; focused C hardening then engine review/merge, D next. No merge performed. Keep eight upstream references and B2 performance debt, audio deferred.

## C comparison publication — 2026-12-06
Owner requested merge and game links for evaluation following C review recommendation. Playtests PR #7 merged at 17366b127928bce247ad762aa741ecea1e8d6905. A https://omidazarfar.github.io/bazisaz-playtests/spark-courier-a/ then B https://omidazarfar.github.io/bazisaz-playtests/spark-courier-b/ ; live Pages deployment not independently verified. Engine PR #7 remains unmerged pending C lifecycle/input-gating hardening and review. Human evaluation pending; preserve both comparison builds. Next: collect owner feedback, focused C corrections, review and merge with approval, then D. Audio A3 deferred.

## C human evaluation — Spark Courier A/B — 2026-12-06
Owner submitted the following actual ratings (scale 1–5): understanding the game's objective A=1, B=1. All seven other criteria for both versions explicitly unevaluated (14 missing ratings, not zero): tutorial progression, visual guidance clarity, control comfort, pacing, skip/replay, readiness, integration. Preferred version: none. Do not infer overall scores, a winner, or a numerical tutorial quality rating.

Verbatim owner feedback: "The A doesn'thave any tutorial at all, so nothing from that, but the tutorial on B was not that good, it was ok at pointing and showing something, but the text must come near the pointing area, I didn't notice that the text is changing. Also it just was the guide for level1, I didn'tknow what to do in next level, for new things it must say something "

Interpretation: A's minimal instruction was not experienced as a tutorial; B's pointing/highlighting was useful to some extent, but instructions were spatially disconnected from the focus and step changes went unnoticed. Neither build communicated the game objective adequately (1/5 each). Onboarding failed to cover subsequent progression/new mechanics. This is negative human evidence about the tested experience, not proof that the underlying reusable system is incapable of contextual tutorials. Do not infer control, timing, skip or progression ratings. Device, exact later level/mechanic and play order were not reported.

Next C hardening must address prior technical review findings AND human usability: (1) reusable target-anchored contextual instruction placement, with collision/safe-area/HUD-aware positioning, sensible fallback for offscreen or missing targets, readable text and proximity to highlight; (2) conspicuous but restrained step-change cue, respecting reduced motion; (3) explicit overall objective and immediate next action, not merely gesture guidance; (4) contextual progressive onboarding for new mechanics, encounters, abilities or stages using existing declarative tutorial/sequence hooks where possible, including later Spark Courier progression/door/boss as applicable after auditing actual design. Do not assume the user identified a particular boss or door. Distinguish engine capability gaps from game authoring/design gaps. Add generic recipes, diagnostics, validation and tests as justified; do not hardcode Spark Courier behavior. Preserve A/B historical builds; create separately named corrected C comparison/demo with same underlying gameplay where practical, verified export, owner retest focusing on objective clarity, instruction proximity/noticeability and new-mechanic guidance. Do not start D before C review checkpoint. No merge performed in this evaluation. Engine PR #7 at recording: open, merged=false, head 8f8ced381f574e93a3cede085b4f5095731cf111. Audio deferred; maintain upstream adoption tracking.

## C final checkpoint — 2026-12-06 (review gate; nothing merged)
Brief: "Increment C Final: Technical Hardening and Professional Onboarding UX".
Branch `claude/friendly-rubin-qnwfip`; engine draft PR https://github.com/omidazarfar/bazisaz/pull/7 (updated); new
playtests draft PR https://github.com/omidazarfar/bazisaz-playtests/pull/8 (`spark-courier-c/`, commit 85f9be9,
exported from engine a88dd79). Spark Courier A and B were not changed; rebuilt from the same engine they are
byte-identical to the published ones.

Commits after the merge of main (2ce8555):
- 036b897 tests and the pre-fix baseline: 23 pass, 22 fail;
- 67801c8 Part A fixes;
- db7c91c Part B UX;
- 6ee9e35 docs and recipes;
- 1a06eb5 Spark Courier C and the bench compare;
- a88dd79 bench heap and C evidence;
- then the final commit with the docs and the agent-found fix (its SHA and CI are in the PR body).

Hardening (each reviewer concern was reproduced by a test before it was fixed):
- sequence runs have a uid, parent and owner; join without adoption; uid-checked stop; `ifStopped`;
- gates are intersected across owners; a permitted tap reaches only its target; the essential pause passes;
- gates are restored by an explicit scene serial;
- tutorial steps `play` sequences they own;
- events are judged when they happen; `met` comes before `ifGone`;
- ends are coalesced and capped at 32 per moment.

Tests: onboarding-hardening 48/48.

UX:
- the words go next to the target (`callout.ts`: four scored sides, HUD/controls/Skip reserved, hysteresis, edge and
  panel fallback);
- each step enters visibly; reduced motion is respected;
- `why`, `placement`, `style: "hint"`;
- lesson queue diagnostics;
- recipes objective-line, lesson-per-level and stuck-hint;
- AGENTS-GAMES has 14 onboarding principles.

Tests: onboarding-ux 44/44.

Spark Courier C: a GOAL line through 4 stages, door and Core lessons, a move hint. The bot ran on the exported page
with 3 lives: 10/10 steps sit beside their target and cover nothing; the game is won; no errors.

Performance against the previous C build (headless, not a device): frame time is the same within noise; the card is
built once per step.

Independent authoring: a clean-context agent working from the docs only (checked from its transcript) made a 2-level
platformer with progressive onboarding. It completes, and the lessons start on time. This was re-run by the
implementer. It found 1 diagnostic defect (a hint was reported as skippable), which is fixed and tested, plus several
doc gaps, which are fixed or in the backlog. It is the same model family, and it is not a human.

Human evidence is unchanged: A = 1/5, B = 1/5 on objective understanding; the other criteria were not rated; there is
no preferred version. C has not been played. Owner checklist: QUESTIONS-FOR-OWNER §1 (6 questions; the 4/5 target is
proposed).

Known flakes:
- local: smoke "floating words" and "day and night", art "entrances pop", editor "applied particles";
- CI: audio "interface sounds once" failed once (1a06eb5), then passed on a88dd79. It is unchanged code with a random
  noise source.

Kept:
- the B2 performance debt;
- audio A3 deferred;
- the eight upstream references, with Recast as a supplementary one.

Next: the owner plays C. Then review, and merge only with approval. D only after C reaches the bar.
Report: docs/milestones/onboarding-c-report.md Part II.

## C-final independent review checkpoint — 2026-12-06
Engine PR #7 draft/unmerged head ca453b4d02a74b2d4fc35c518d6e745623ee1f54, mergeable, latest CI independently confirmed success https://github.com/omidazarfar/bazisaz/actions/runs/47699946766. Playtests PR #8 draft/unmerged head 85f9be9b4dfdc10a607f45c83215a04a9ef8535f. Inspected sequence uid/ownership, gate intersection/scene serial, tutorial event ordering, callout placement and export/check records. Reported tests 80+49+48+44=221; no independent execution. Technical findings substantially addressed, positive scoped review. Remaining caveats: ended-event cap can discard distinct outcomes (diagnostic emitted), callout avoidance is scored rather than absolute, smoothed/animated actual placement may differ from candidate diagnostics, Skip remains fixed top right, door lesson stopped on transition and not persisted. No evidence of blocker in tested demo; retain these as explicit limitations and regression targets, not universal safety guarantees. Spark Courier C export a88dd79 predates hint diagnostic-only fix; check.json reports ten callouts 27px away with no reserved-box coverage, four goals, boss defeated, zero page errors/network requests, no remaining gates/sequences/pointers. No independent human/device play. Clean-context same-family agent Pip and the Gem Trail: 48 tool calls, 7 edits, 6 lab sessions, initial 29 validation issues from two causes, final zero; not independently audited transcript, not human or cross-model validation. Recommend recurring clean-context authoring evaluations in later increments as proposal. Owner A/B objective 1/5 each remains unchanged, C human scores pending; proposed target >=4/5 objective, proximity, step-change noticeability and later guidance. Recommend explicit approval to merge playtests #8 only, owner retest C, then engine merge if accepted (or focused usability fix); D not started. No PR merged. Preserve A/B, upstream tracking, B2 debt and audio deferral.

## Spark Courier C publication — 2026-12-06
Owner requested merge and game link following C-final review. Playtests PR #8 successfully merged at 55237cc88e4cd366a0533e0cc058142cb919fb63. URL https://omidazarfar.github.io/bazisaz-playtests/spark-courier-c/ ; Pages deployment not independently verified. Engine PR #7 remains unmerged pending owner human evaluation and approval. Preserve A/B/C builds. Six human criteria: objective clarity, instruction proximity, step-change noticeability, second-stage clarity, timely new-mechanic guidance, skip/replay/control restoration. Proposed target 4/5, no scores yet. D pending acceptance. Audio deferred.

## Spark Courier C human evaluation — 2026-12-06
Owner submitted actual ratings (1–5): objective understanding 3; instruction proximity 4; step-change noticeability 4; second-stage clarity 4; timely new-mechanic guidance 2; Skip/control behavior 1. Descriptive mean 3.0/5 (18/30), not a comparable overall A/B score because other A/B criteria were unevaluated. Objective improved from A=1 and B=1 to C=3. Three of six criteria meet proposed 4/5 target; objective, timely guidance and Skip/controls do not.
Verbatim owner feedback: "من اسکیپی ندیدم که بزنم، اما موقع آموزش بازی استاپ نمیشه، باید استاپ بشه که متن رو بخونم، موقع اموزش شکست خوردم چون داشتم متن رو میخوندم، اما بهتر بود و اوکیه"
Interpretation: owner reports improved experience and broadly positive qualitative acceptance, but did not see Skip and lost while reading instructions because gameplay continued. Do not infer Skip was absent/broken or controls independently failed; combined rating 1/5. No explicit merge authorization or waiver of human targets in this evaluation. Device and exact failure step not reported.
Recommended focused C follow-up before engine merge: generic opt-in/appropriate default reading-phase world freeze for instructional lessons (not ordinary pause that hides overlay), keep tutorial UI/Skip and explicit Continue responsive, preserve input/lifecycle ownership; resume gameplay when actual interaction is required so event/condition steps cannot deadlock. Consider author-configurable safe practice or staged threats for active learning; hints remain nonintrusive and non-pausing by default. Separate simulation time from tutorial UI time, prevent damage/death during reading, no accumulated time catch-up, restore correctly on skip, completion, timeout, restart, scene transition and overlapping owners; test keyboard and synthetic touch, document real-device limits. Investigate actual Skip visibility/discoverability and safe-area/HUD contrast/placement and timing; verify early and later lessons occur before danger/new mechanic, clarify goal/action/reason. Distinguish engine defaults from Spark Courier authoring gaps. Preserve A/B/C builds; use narrowly scoped corrected demo if needed, retest human criteria without inventing scores. D not started; audio deferred, upstream tracking and B2 debt retained. Engine PR #7 state=open, merged=false, head=ca453b4d02a74b2d4fc35c518d6e745623ee1f54. No PR merged or source changed in this evaluation.

## C final 2 checkpoint — 2026-12-06 (review gate; nothing merged)
Brief: "Increment C Final 2: Tutorial Safety, Readability and Contextual Timing". Principle: a player must never be
punished merely for taking the time to understand an instruction. Engine PR #7 (same branch `claude/friendly-rubin-qnwfip`,
draft, NOT merged; head recorded in HANDOFF and the PR); new playtests PR
https://github.com/omidazarfar/bazisaz-playtests/pull/9 (`spark-courier-c2/`, draft, NOT merged). A, B and C builds
are unchanged. Report: docs/milestones/onboarding-c-report.md Part III; REPORT-FOR-CODEX-M2C.md (top section).

Reproduced first (slow-reader bot on C, evidence c-final-2/slow-reader-c-*.json): reading the PULSE card cost 2 lives
(the step's `do` brought chasers while its `block` held the player); the Hive Core lesson and its waves started
together (3 → 0 lives); Skip was small, top right and far from the card. Root causes split: engine defaults (nothing
stopped while reading; Skip placement) and Spark Courier authoring (blocked practice with chasers; waves before the
lesson).

Engine: a reading phase (`reading: "pause" | "none"`, default pause for lessons, never for hints): game time and the
whole world stop while a card is read; the card's UI clock runs; Continue (yellow) and Skip (outlined) are inside the
card, ≥ 44 CSS px; Continue starts practice (the step's waiter and timeout begin then) or completes a read-only step;
freezes have owners (`tutorial:<id>`) released on every exit path; `Tutorial.condition` drops a stale queued lesson;
validation and quality notes (`dangerous-practice`, `dangerous-reading`, `reading-wait-ignored`); diagnostics
(`phase`, `readingFor`, `frozen`, `frozenSeconds`); editor, catalogue, MCP `run_game`, recipes (`safe-new-hazard` new),
AGENTS-GAMES, GUIDE-fa. Old A/B/C projects keep their published behaviour (`reading: "none"`); old games have no
tutorials; no migration change.

Tests: new onboarding-reading.smoke 40/40 (scenarios 1–35); the same scenarios on the C-final build: 10 pass, 27 fail.
Earlier onboarding suites 221/221 unchanged assertions. Spark Courier C2 on the exported page with real lives: normal,
30 s-per-card slow reader and Skip paths all won with 0 lives lost, 0.00 s game time per read card, 0 errors.
Performance (headless, not a device): reading frame 0.045 ms mean vs 0.233 ms when the world ran; other cases within
noise. Open finding: card rebuilds retain heap (~60 KB per card with drawing), same on the C-final build; cause not
established (Pixi deferred clean-up or a leak).

CI on 532530c: success https://github.com/omidazarfar/bazisaz/actions/runs/47716414772 (build + 29 test jobs). Local: known timing flakes only (smoke floating words/day-night, art entrances pop, editor applied particles), the first two pre-existing on the C-final build.

Human: C ratings as given (3,4,4,4,2,1; mean 3.0/5); C2 not played. Owner checklist QUESTIONS-FOR-OWNER §1 (6
questions; proposed 4/5 on reading safety, Skip, mechanic timing, objective). Kept: B2 debt, audio A3 deferred, the 8
upstream references + Recast, known flakes. D, E, F and A3 not started. Next: owner plays C2; review; merge only with
approval.

## C-final 2 independent review — 2026-12-07
Engine PR #7 draft/unmerged head 9a8e644299fb62e9e33ddd392bb25f527ee644ce, mergeable, latest CI independently confirmed success https://github.com/omidazarfar/bazisaz/actions/runs/47718781365. Playtests #9 draft/unmerged head 5b9072321ee404e74052c859f010d389ccb82d42. Inspected Game.update/updateFrozen/frame and TutorialRunner enter/acknowledge/takeTaps, export verification and slow-reader/skip records. Reported 40 new checks + 221 prior, all pass; 29 CI test jobs reported, local timing flakes remain. No independent execution or human/device play. Reading freeze architecture positive for tested cases; default pause for lessons, hints nonpausing, explicit none compatibility, Continue/Skip in card, stale lesson condition. C2 export 7d186ce, reported normal/30s per card/skip routes win with zero lives lost; training safety is authored, not generic invulnerability. Remaining source caveats: frame-level stepFade runs before freeze check; pause-object exception executes entire matching rule, not solely pause action; step.play sequence is started on entry but cannot advance during reading, read-only steps may stop it before any demonstration runs; tap-anywhere after 0.6s may accidentally dismiss reading. These are inspection findings, not independently reproduced. Explicitly document/test fade and demonstration semantics and pause rule side effects before claiming universal freeze guarantees. Open heap growth ~60–80KB/card in render probe, old +1.2MB vs new +1.6MB/21 cards; not proven leak or deferred GPU cleanup. Require focused long-render soak with forced GC/retained object analysis before engine merge decision, preferably as part of D readiness, not another broad UX pass; fix if sustained unbounded retention. Recommend owner approval to publish playtests #9 only, retest six criteria (4/5 proposed for safety, Skip, timing, objective), then scoped technical disposition and owner approval to merge engine. No PR merged. D not begun; B2 debt/audio deferral and upstream tracking retained.

## C2 publication and memory investigation — 2026-12-07
Owner authorized publication and requested memory check. Playtests #9 merged at 1a46f28020aafc787aec4de064da31fe895e9243, URL https://omidazarfar.github.io/bazisaz-playtests/spark-courier-c2/ ; deployment not verified (local DNS unavailable). Engine #7 remains draft. Inspected tutorial.ts clearOverlay/build/destroy: removes children, recursively destroys, clears references; reading→practice rebuilds the entire card. PixiJS pinned 8.23.0. Official docs https://pixijs.download/v8.23.0/docs/core-concepts-6.html distinguish GPU resource GC from JS heap. Raw bench-c2-vs-cfinal.json: current replay case 22 builds/21 destroys, 864.8KB post-GC growth; previous C comparison only 1 build/0 destroys, 236.5KB; unequal churn because driver uses continueButton absent in old build, so not valid matched comparison. Reported separate render probe +1.2MB vs +1.6MB per 21 cards not independently reproduced. Need matched churn, actual rendered frames and wall-clock GC idle, heap snapshots/retainer paths, renderer resource counts, stable plateau after warmup, compare pooling/reuse vs correct explicit destruction; do not indiscriminately destroy shared textures/context. No runtime test executed: network DNS blocked in local environment. Recommend focused Claude investigation before engine merge and D, preserve demo builds. No source modifications.

## Spark Courier C2 human evaluation — 2026-12-07
Owner submitted actual ratings (1–5): reading instructions without damage or defeat 4; Continue clarity 4; Skip visibility 4; timely introduction of new mechanics 4; overall objective clarity 4; natural reading-to-practice transition 4. Descriptive mean 4.0/5 (24/30); all six criteria meet 4/5, including all four proposed acceptance gates (reading safety, Skip, timing, objective). Verbatim feedback: "اوکی بود کاملا". Positive human acceptance of the tested C2 onboarding experience; device, exact play path and individual observed events not specified. Do not infer universal correctness or a perfect score.
Comparable objective clarity A=1/5, B=1/5, C=3/5, C2=4/5. Timely mechanics C=2/5, C2=4/5. C combined Skip/control=1/5 vs C2 Skip visibility=4/5 is a related but not identical metric. C mean 3/5 vs C2 mean 4/5 is descriptive only, questionnaires differ; no overall improvement percentage. No more onboarding UX iteration recommended absent new material defects. Human C acceptance gate met. Engine merge remains contingent on focused graphics resource audit (matched churn, long rendered soak, heap retainer evidence and disposition of remaining technical review concerns), review of latest CI and explicit owner authorization. D next after C merge; do not begin prematurely. Engine PR #7 state=open, merged=false, head=9a8e644299fb62e9e33ddd392bb25f527ee644ce. Preserve A/B/C/C2 builds, B2 debt, audio deferral and upstream adoption records. No PR merged or runtime source changed in this evaluation.

## C final resource audit and D readiness — 2026-12-07 (review gate; nothing merged)
Brief: "Bazisaz — C Final Resource Audit and D Readiness". Engine PR #7 (same branch, draft, NOT merged); no
playtests change; the A/B/C/C2 builds are unchanged. Report: docs/milestones/onboarding-c-report.md Part IV;
REPORT-FOR-CODEX-M2C.md (top). Evidence: docs/milestones/evidence/c-final-resources/.

**Methodology corrected.**
- The C2 Continue/Skip heap comparison is withdrawn. Its driver used `continueButton`, which the C-final build lacks:
  22 cards were built against 1.
- The bench now uses only common commands, records `cardsBuilt` and flags NOT MATCHED.
- New `scripts/benchmarks/c-memory-probe.mjs`:
  - stops at exact card counts;
  - reports the JS heap after forced GC (not GPU memory) and the renderer's contexts and GL buffers;
  - takes unminified heap snapshots with retainer paths;
  - runs a real-time soak.

**Root cause (PixiJS 8.23.0 source, Pixi-only reproduction in `scripts/benchmarks/pixi-repro`).**
- `container.destroy({ children: true })` does not destroy the Graphics' own GraphicsContexts.
- Those contexts stay in `renderer.graphicsContext._managedContexts`, with their batches, geometry and a GL buffer,
  until GCSystem unloads them (60 s unused, checked every 30 s, only while rendering).
- The same happens on the C-final build. It is not a C2 defect and not an upstream bug (documented options
  semantics). PixiJS is unchanged.

**Fix.** `destroyTree` (`children: true, context: true`) for every owned tree (tutorial, sky, bag, Game views,
toasts, dialogue, scene, app). Textures are not destroyed.

| Measure | Before the fix | After the fix |
|---|---|---|
| 1000 cards rendered: heap | 65.3 MB | 1.8 MB |
| 1000 cards rendered: contexts | 5153 | 58 |
| 1000 scene reloads: heap | 178 MB | 2.6 MB |
| Teardown after 1000 cards | 5.7 MB | 0.2 MB (−0.14 MB after 5000) |
| Real-time soak, peak heap | 12.5 MB | 2.1 MB |
| Real-time soak, peak contexts | 858 | 58 |
| Real-time soak, peak GL buffers | 644 | 8 |

A 600 s soak (1114 cards) plateaus at 2.0–2.7 MB.

**Lab finding.** On the manual clock, PixiJS keeps changed and destroyed objects in its update queue until two
renders have run. This is on every build and holds 7.3 MB per 1000 cards. Lab `advance` now draws two frames
(playtest.smoke check: 396 destroyed objects queued → 0).

**Overlay reuse.** Evaluated and not implemented: a rebuild costs about 1 ms twice per step, retains nothing after
the fix, and reuse would add reset state.

**Review concerns.**
- Fixed: `play` starts at practice; a read-only step with `play` gets a lab note and the quality note
  `demonstration-not-shown`.
- Intended, pinned by onboarding-reading 36–41 and documented in AGENTS-GAMES: the fade, the pause rule running in
  full, and tap anywhere ending reading only.

**Ownership policy for D (report IV.9).** Pool per-frame effects. Use `destroyTree` for owned trees. Never destroy
shared textures or contexts. Reuse TextStyles and prefer BitmapText for numbers. Prove a plateau with the soak.

CI on `4647705` (the code and docs of this checkpoint, with `main` merged in): [run 47809575646](https://github.com/omidazarfar/bazisaz/actions/runs/47809575646) — **success**: the build and all 29 test jobs passed (`plan` and `bot` skipped; they run only on manual dispatch). An earlier run on `12bc4c5` failed one audio check ("the slider lowers interface sounds once too"). No audio code changed, that check passes locally and on this run, so it is classed as a flake. The runs on `6dcfaef` and `824c7d0` did not start because the PR conflicted with `main`; the merge fixed that.

**Kept:**
- owner ratings;
- B2 debt;
- audio A3 deferred;
- the upstream references;
- the merge records.

D, E, F and A3 have not been started.

## C resource audit independent review — 2026-12-07
Reviewed engine PR #7 head 1896ecceac438d0eacc930aa440ac526f445aeb1, draft, mergeable, unmerged. Confirmed CI success at code checkpoint 46477054314ad909a1773dd2cbe22ce379a74cdc https://github.com/omidazarfar/bazisaz/actions/runs/47809575646; comparison to reviewed head changes only HANDOFF.md, PROJECT-STATE.md, REPORT-FOR-CODEX-M2C.md, onboarding-c-report.md. Latest head CI https://github.com/omidazarfar/bazisaz/actions/runs/47813415352 still in progress at review. Inspected runtime diffs, destroyTree, minimal Pixi repro, matched benchmark driver, lab render fix, regression additions and committed matched/soak/snapshot summaries. Evidence supports owned GraphicsContext retention until renderer GC as root cause; explicit context destruction resolves tested live resource growth. 1000 cards 65.34→1.81 MB retained heap; 1000 scene reloads 178.44→2.64 MB; 600s real-render soak 1114 cards, stable ~2.0–2.7 MB after warmup, live contexts 53–58 and buffers 8. GPU bytes/device performance not measured, empty hash compaction threshold not reached, accelerated no-render retention addressed in lab by two renders per successful advance; not universal proof of boundedness. No independent execution or raw heap snapshot analysis; reviewed committed summaries. Future shared GraphicsContexts need distinct ownership, do not apply destroyTree indiscriminately to shared contexts. Pause rule side effects intentionally allowed, fade and tap-anywhere documented; demonstration starts at practice, read-only demonstration diagnosed. Report IV.11 incorrectly lists C2 human play unverified; owner evaluated published C2 all 4/5, final resource-patched runtime not separately human tested. Recommend C merge after latest CI status check and explicit owner approval, no more UX iteration; D next with resource soak gates, preserved historical builds, B2 debt and audio deferral. No merge or runtime changes performed by reviewer.

## C closed; D authorized — 2026-12-07
Owner explicitly authorized merge and next prompt. Engine PR #7 merged at bc9419700a16601de43567eab3bb6efc3834763d. Resolved main-only PROJECT-STATE.md append conflict preserving both branches via b9337127587ec1426cabb1b058f7c6ab7ef42512; verified only PROJECT-STATE.md changed relative to reviewed head. Last code CI success 47809575646; documentation-head CI 47813415352 still in progress at merge, no fresh post-merge execution. C2 human gate 4/5 all six, resource audit accepted with documented limitations. C closed. D authorized: professional visual effects/game feel, Effekseer primary reference, native declarative primitives and reusable profiles, ownership and bounded rendering resources, matched demos and human evaluation, clean-context authoring trial, upstream provenance. Preserve all prior builds; no E/F/A3, no automatic merge. B2 performance debt retained.

## D checkpoint — 2026-12-07 (review gate; nothing merged)
Increment D (professional visual effects and game feel) built on engine branch `claude/d-visual-effects` from main `c82c34d`, draft PR https://github.com/omidazarfar/bazisaz/pull/8; playtests branch `claude/d-visual-effects`, draft PR https://github.com/omidazarfar/bazisaz-playtests/pull/10. Not merged. E, F, audio A3 not started; B2 perf debt and audio debt retained.

**Built:**
- Native declarative effects (Effekseer approach B: ideas adopted, no runtime, no samples; A assessed not built, C rejected): `vfx` action with 20 presets and named `effects`; six styles (`meta.vfx`); `streak` and `afterimage`; curves; budgets with critical priority; sequence ownership; pools; bounded lab diagnostics.
- Engine moments under `meta.vfx` yield to a rule's own effect of the same kind on the same object.
- Authoring: validator (errors apart from quality notes, no premature-reference checks), catalogue, MCP, CLI, 10 recipes, agent guide, Persian editor panel with preview, GUIDE-fa.

**Evidence:** `docs/milestones/d-visual-effects-report.md`, `docs/milestones/evidence/d/`.
- vfx.smoke 1–52 pass. The 270 C onboarding checks pass.
- Local full regression: 26/28 suites in full; known flakes only (smoke floating words; editor applied particles; basket passed on rerun).
- Perf: 3 runs a case; step p95 ≤ 0.6 ms with effects every 0.05 s, 1.3 ms saturated with the budget holding.
- Memory: churn 5100 effects +0.82 MB, all returned on teardown; renderer contexts/buffers/textures flat. 600 s real-time soak: contexts 63, buffers 12–14, heap 1.9–2.9 MB with a small drift not proven a plateau.
- CI on `7fa8b0d` (all code of this checkpoint): [run 47852907389](https://github.com/omidazarfar/bazisaz/actions/runs/47852907389) — **success**, build and all test jobs passed (31 jobs; `plan` and `bot` skipped, they run only on manual dispatch); later commits change docs only.
- Headless container only: not a phone, not GPU memory.
- BLINKSTRIKE A (byte-identical), B (1 change), C (24 visual-only changes). Bots: 0 effects dropped, about 260 effects a minute in C, peak 143 of 480 pieces.
- Independent clean-context agent made Ember Blink; its findings fixed: the doubling, the catalogue generator, and doc gaps. Its limits are listed.

**Ratings kept unchanged:** Needle Run 3/100; improved 13.5/100; BLINKSTRIKE 48/100; audio-designed audio 3.2/10; C2 onboarding 4/5. **No human has rated any D build.** Owner checklist: report §13 (12 criteria).
## D independent review checkpoint — 2026-12-07
Engine PR #8 draft/unmerged head ac3f32e1365f66f2312a15ca8168bd1e90e42e39, CI independently confirmed success https://github.com/omidazarfar/bazisaz/actions/runs/47858804093 (last code 7fa8b0de07301d7d6c3e0f9f850f3d18014e24fd CI 47852907389; only four docs changed). Playtests #10 draft/unmerged head 91b505609883323b43cf67738d54d859c95fbe34, file list only new demos/evidence and index/catalogue/README. Recommend publish playtests only with owner approval; no human ratings yet. Reviewed VfxSystem, action, Game integration, sequence excerpts, soak JSON. Positive named effects, native Effekseer-inspired implementation (no runtime/offline asset workflow built), agent experiment and diagnostics. Source findings requiring focused hardening before engine merge: (1) critical effects can be dropped at hard cap (80 instances, 600 pieces nominal full mode, 60 shapes); pending critical bypasses 96 cap and ghost/trail caps do not distinguish priority; reserve/fallback for gameplay-critical telegraphs, truthful limits, stress all-critical and same-frame bursts. Dead entries remain until step, so repeated evictions can inflate arrays and distort budgets. (2) ownAt suppression recorded before admission, removes existing moment before replacement accepted; 0.1s same-kind/entity can conflate distinct hits, cannot undo immediate flash/shake/hitstop/sound/text; test order, rejected replacement, rapid independent hits and explicit event identity/opt-out where justified. (3) killShape retains inst/part in shapePool, inst can retain removed entity; clear references and inspect heap retainer paths. Existing scene detach/forget protects shared contexts in main paths; tile redraw path bypasses forget (verify whether shared owner possible), verify all view replacement/destruction paths and reset pools. (4) sequence ownership only tracks pieces/shapes/ghosts/pending; host shake/hitstop/punch/flash/screen/text/sound not necessarily cancellable; distinguish one-shot versus owned persistent effects and test; D style/preset changes to hitstop may change effective gameplay timing even with identical JSON rules, clarify controlled comparison and test RNG isolation/behavior equivalence. (5) drawTrail uses owner head even when behavior on=false and retains old samples; test disabled/slow/hidden and reactivation, low FPS sampling and teleport semantics. (6) reduced motion screen alpha runtime multiply 0.3 ×0.5 =0.15 possible vs reported <=0.06; test arbitrary valid parts and combined flash sources, document actual policy. These are inspection findings, not independently reproduced. Soak raw confirms 6039 effects/600s, 63 live contexts during churn, heap drift not proven plateau, idle still runs 4–5 ghosts and 1 trail; run true idle and targeted heap snapshots with matched workload, longer soak and all primitive/budget cases. No independent execution or phone measurement. Report inconsistent Effekseer approach labels; use names not letters. Keep A/B/C builds unchanged, no engine merge before disposition and human evaluation, E/F/A3 not started. D acceptance proposed 4/5 on slash/blink/defeat/warnings/readability, not achieved yet. No PR merged or runtime changed in review.

## D playtests publication — 2026-12-07
Owner authorized publication after independent D review. Playtests PR #10 merged at d1bad207d7491583daf90755d97f4c27ca55ba58. New URLs: https://omidazarfar.github.io/bazisaz-playtests/vfx-showcase/ ; https://omidazarfar.github.io/bazisaz-playtests/blinkstrike-vfx-baseline/ ; https://omidazarfar.github.io/bazisaz-playtests/blinkstrike-vfx-minimal/ ; https://omidazarfar.github.io/bazisaz-playtests/blinkstrike-vfx-designed/ . Live Pages deployment not independently verified. Engine PR #8 remains unmerged; D human evaluation and technical hardening/resource audit pending. Preserve historical builds. No E/F/A3 authorized.

## D human evaluation — 2026-12-07
Owner evaluated published D playtests, device reported verbatim: "galaxy s23 ultra". Actual ratings (1–5): Slash quality 3; Blink effect 4; strike direction clarity 4; enemy defeat satisfaction 4; player damage clarity 4; attack warning clarity/timing 3; explosions/big moments 4; readability amidst effects 4; effect/shake balance 4; perceived device smoothness 4; six showcase styles distinction/appeal 4. Preferred build C (Designed). Verbatim feedback: "the version C was much more better, I could not see that much difference between a and b but c was really good". Descriptive mean 42/55 = 3.82/5 (~76.36/100), 9/11 criteria at 4/5. Proposed D human gates slash, blink, defeat, warning, readability: 3/5 gates met; slash and warnings remain 3/5, not a full acceptance. Ratings were submitted once, not separately per build; do not infer missing A/B/C numerical scores or measured FPS. Perceived smoothness 4/5 on Galaxy S23 Ultra is actual human/device feedback, not instrumented device performance or evidence for all devices. C preference and weak perceived A/B difference support value of deliberate effect composition; one-field neon defaults may need clearer feedback/authoring guidance, not proof of missing effects or a requirement to increase intensity globally. Preserve readability and balance rated 4/5. Recommended scoped D-Final: investigate slash legibility/shape/timing/direction and warning anticipation/contrast/duration/priority, review actual moment presets versus designed effects and improve useful defaults/recipes where evidence supports, avoid overloading screen; distinguish engine/preset/authoring gaps, preserve gameplay/audio and historical builds, publish separate corrected comparison build if visible changes made and retest targeted criteria. Resolve prior technical review findings (critical budget/fallback, pending bounds, admission and event dedup semantics, pooled reference retention/shared contexts, sequence ownership, trail disable/reactivation, reduced-motion limits, matched resource soak/heap drift, RNG and timing equivalence). Do not start E/F/A3 or merge engine without review and explicit owner authorization. Engine PR #8 state=open, merged=false, head=ac3f32e1365f66f2312a15ca8168bd1e90e42e39. No runtime source changes or PR merges in this evaluation.

## D-Final implementation in progress — 2026-12-07

Codex continuation `codex/d-final` begins at PR #8 head `ac3f32e1365f66f2312a15ca8168bd1e90e42e39` and integrates main `f3c86c44915c0477ae7a8b4375b9b29670423ef3` through merge `42cb094`, preserving historical records. Baseline build and all 52 D VFX scenarios passed. Focused probes reproduced same-frame shape-array growth (96 against hard cap 60), critical pending-queue growth (960 against cap 96), and shape-pool instance/definition retention. Fixes also cover inactive/restarted trail heads and the arbitrary reduced-motion screen alpha cap of 0.06. Five focused probes pass. Detailed evidence, verification status and remaining acceptance work are in `docs/milestones/evidence/d-final/STATUS.md`. D-Final remains incomplete. Full regression and memory investigation are in progress. Warning fallback, event-aware feedback semantics, complete ownership audit, visual improvements, new playable exports and human re-evaluation remain open. No D-Final acceptance or merge is recorded.

## D-Final continuation group 4 (2026-12-08, authoritative latest checkpoint)

Implemented groups1–3 on continuation PR9, runtime a47f65e3b85a88f41cb76c87317c0faf5e180f98. Its full CI47921488526 succeeded (build+31 test suites; two dispatch jobs skipped). New verified official playtests are in draft PR11, commit44e3b885b3308960501203244fa772b107c664d8: Designed Final, Minimal Final, focused Showcase Final and original Ember Blink. Historical builds and owner ratings are preserved. No new public deployment or human scores.27 focused Node probes and nested-VFX scenario61 pass. Read docs/milestones/evidence/d-final/STATUS.md for reproduction and outstanding matched memory/performance/full final-commit verification. Independent authoring trial is running. Local npm test was interrupted after slow screenshot-heavy progress and is not reported as passed. No PR was merged. Do not start E/F/Audio A3 or close D before independent technical review and owner visual gates.

## D-Final completion review — 2026-12-08
Reviewed Codex continuation engine PR #9 (base PR #8 branch), exact head e5f43e5c2235d75defd337d37d5ddb066f53e597, draft/unmerged; exact head CI independently confirmed success https://github.com/omidazarfar/bazisaz/actions/runs/48085228762. Runtime identical to measured checkpoint 6d164281cd6991d3762d00fbf94ed582901a202c (compare shows only docs/evidence/benchmark and one strengthened test after checkpoint). Playtests PR #11 head e1dc8e80e02e27250ef91d2d1773d05a1129e56f draft/unmerged; verified records of four exports from 10557c018f05f7a01c88628fb4c6acc82dc950ae; matching player/editor hashes, no errors/outside requests, no historical game directory changed. Inspected VfxSystem source excerpts, final review, memory analysis and performance reports. D-Final addressed earlier budget, event arbitration, ownership, trail, reduced-motion and RNG concerns with documented finite limits and targeted tests. Completed 1203.507s rendered churn, 12014 requests, 601/601 essential warnings represented, 122.576s true idle with all active VFX counts zero. Matched teardown baseline retains Game1/VfxSystem1/Graphics54/GraphicsContext2/Text2, final all zero. Small late heap drift remains; matched snapshots distinguish compilation/native caches and finite pools from corrected runtime retainers. Pixi global batch pool is high-water cache without fixed global numeric cap, not universal memory-flat guarantee. Accept tested resource ownership correction; no repeated long soak needed absent new evidence. Performance debt for F: saturated step p95 3.0→4.1ms and draw submission p95 7.1→12.5ms, more admitted work, cloud software GL only; preserve raw figures, investigate under representative matched work and devices. No independent execution or human play by reviewer. Local monolithic suite incomplete, exact-head CI green. Finite warning reserve32 can exhaust, overflow reported; event arbitration per synchronous execution, not async global dedup; executed bounded host one-shots not undone. Recommend publishing playtests #11 with owner approval, then targeted human evaluation of slash, warning clarity/timing, readability, balance, overall feel and smoothness. Technical review favorable with documented limitations, no more broad hardening cycle proposed absent material new finding. D not yet human accepted. PR #9 targets PR #8 branch, not main: eventual merge requires preserving both branches and main records, review final combined tree and exact CI. No PR merged, no runtime changes in this review. E/F/A3 remain deferred.

## D-Final playtests publication — 2026-12-08
Owner explicitly authorized playtests publication. PR #11 merged at 160baa0f58214e4c90b1511e33e69323e5b9ff52 (reviewed head e1dc8e80e02e27250ef91d2d1773d05a1129e56f). New URLs: https://omidazarfar.github.io/bazisaz-playtests/vfx-showcase-final/ ; https://omidazarfar.github.io/bazisaz-playtests/blinkstrike-vfx-minimal-final/ ; https://omidazarfar.github.io/bazisaz-playtests/blinkstrike-vfx-designed-final/ ; https://omidazarfar.github.io/bazisaz-playtests/ember-blink/ . Live Pages deployment not independently verified. Engine PRs #8/#9 remain unmerged pending targeted human re-evaluation and explicit authorization. Preserve all prior builds. No E/F/A3 authorized.

## D-Final human evaluation and acceptance — 2026-12-08
Owner submitted seven actual ratings (1–5): Slash quality 4; enemy attack warning clarity 4; pre-attack warning timing 4; readability amid effects 4; effect/shake balance 4; professional visual feel 4; perceived phone smoothness 4. Device: Galaxy S23 Ultra. Descriptive mean 28/35 = 4.0/5 (80/100). Selected form option: Designed Final. Verbatim owner feedback: "ببین بازی دیزاین فاینال و امبر بلینک باهم فرق داشتن، من دوتا بازی رو دوست داشتم واقعا. خوشم اومد. ولیوخب واسه انتخاب همینجوری زدم دیزاین فاینال". Interpretation: owner explicitly enjoyed both distinct games; selection was arbitrary, not evidence of a comparative winner. Ratings supplied once, not separately per game; no separate Ember Blink or Designed Final overall game rating, no claim other two demos were played. Positive human signal for a clean-context agent-authored game (Ember Blink) and reuse across games, not proof of reliable general game quality or lower agent cost. Compared with prior D: Slash 3→4; prior combined warning clarity/timing 3, now separate clarity4/timing4; readability, effect/shake balance and perceived smoothness remain4. No overall percentage improvement inferred across different questionnaires. Perceived smoothness is not instrumented FPS. All proposed D-Final human gates (slash, warning clarity, warning timing, readability >=4/5, no reported balance/smoothness regression) met. Technical review already favorable at b297409, with finite warning reserve, late heap/cache caveats and saturation performance debt retained for F. Recommend closing D after explicit owner merge authorization, preserving PR8/PR9 history and main records, checking combined tree and CI. Engine PR9 observed head e5f43e5c2235d75defd337d37d5ddb066f53e597, state open, merged=false. Playtests PR11 already published at 160baa0. No new runtime changes or merges authorized by this evaluation. No further D iteration recommended absent new material defects; E next after engine merge, F and Audio A3 remain deferred. Agent efficiency and controlled direct coding/Phaser/Bazisaz cost-quality benchmark remain proposed future work, not measured by this evaluation.

## D closed; E authorized — 2026-12-08
Owner explicitly authorized engine merge and next prompt. PR9 merged into PR8 branch at 7e6b3f9a7ceb1bbd92b8ab7b90bfd5b93abd8c7d; PR8 merged into main at 486f82cc0126f1a27f19095fc40d157007584de7. Main-only review and human evaluation records preserved via two-parent docs reconciliation 552e53c9319450135056d0b32f0eea3d734f0b14. Verified combined PR8 head differed from exact green reviewed e5f43e5c2235d75defd337d37d5ddb066f53e597 only in PROJECT-STATE.md. No independent post-merge execution. D-Final human gates all met, both Designed Final and Ember Blink enjoyed, no comparative winner inferred. D closed. E authorized: mobile input/target assistance, swept collision queries and declarative hit detection, playtest pointer operations and bounded observations/values/state-only mode, scoped checkpoints and official exports. Preserve D warning/resource policy, saturation debt and B2 performance debt for F; A3 deferred. Avoid repeating valid heavy evidence; cost-quality benchmark and agent efficiency remain future proposals, collect lightweight authoring metrics where practical. No E implementation or F/A3 authorization.

## E implementation review and playtests publication — 2026-12-09
Owner requested review and conditional merge if satisfactory. Engine PR10 draft/unmerged head 99eb1232f0aa013899e3c6037d4e67313280121e. Independently verified full runtime CI at d1d0a1b415496aa11859cd0bd9ab1205963f4aba https://github.com/omidazarfar/bazisaz/actions/runs/48285274348 (reported 39 passed, 2 expected skips), exact-head run https://github.com/omidazarfar/bazisaz/actions/runs/48291788952 success; compare contains only seven report/evidence files. Inspected reports, Game.ts pointer/scene/motion paths, swept.ts, spatial.ts, contacts.ts, overlap.ts, cast.ts, playtest-input.mjs and export receipts. Strong E implementation: CSS touch-only bounds, nearest assistance, conservative swept AABB/current target poses, explicit callbacks, bounded lifecycle and state-only/selective Lab. Planck retained. Named inputs/global touch profiles deferred, no relative moving-target TOI. Reported selective observation 2.92ms/866B vs screenshot 398.1ms/7542B JSON plus PNG; ~136x operation time and 88.5% JSON reduction in headless measurement, not token/cost savings. Short resource probe 6.69→6.79MB, no universal leak-free claim. Firefly Post independent official-tools trial completed, human quality pending. Source review edge cases to clarify/test before engine acceptance: Game.pickTap combines exact geometric and padded hit tests into one reverse-order search, so later padded target can intercept genuine exact hit on an earlier target; verify intended precedence and overlap behavior. Game.pointerContexts stores per-rule pointer bindings at down, but does not delete old binding on up/cancel during the event loop nor clear it on a later down miss; same pointer ID reused with multiple down/up pairs in one simulation batch may deliver later events to previous owner. Reproduce and correct if confirmed; add focused assertions without broad refactor. Also verify swept mover/attack feedback samples and last position use final wall-clipped pose rather than provisional pose, and callback cancellation/overflow semantics; these are source-review concerns, not independently reproduced defects. No independent execution or phone play. Playtests PR12 reviewed head 6dcda8a36c9a186267e1e13039b6c98209cbdb54 merged at f7e0e52b021d0fdda57cdd6749a567ec226f7eab. Only new folders/evidence; historical games unchanged. URLs https://omidazarfar.github.io/bazisaz-playtests/e-showcase/ ; https://omidazarfar.github.io/bazisaz-playtests/e-blinkstrike-a/ ; https://omidazarfar.github.io/bazisaz-playtests/e-blinkstrike-b/ ; https://omidazarfar.github.io/bazisaz-playtests/e-independent/ . A exact accepted D artifact; B E runtime and six touch declarations/one assistance rule; imperfect version isolation; Firefly export includes four presentation-only outline repairs after trial. New export receipts source d27b0879843ff9508a6c3c555f948a247ed1bce7, not final-head binary claim. Live Pages not independently verified. Engine merge held pending focused edge-case disposition and actual owner E ratings (touch/selection/hit clarity >=4/5, no material D regression). Preserve B2/D performance debts, A3 deferral, no F yet. No runtime source changes by reviewer.

## E human evaluation — 2026-12-09
Owner submitted nine actual ratings (1–5): ease of tapping/selecting targets 4; intended enemy selection 4; natural targeting assistance 4; fast movement/collision accuracy 4; understandable hits/misses 4; Drag/Swipe/Hold responsiveness 4; overall control satisfaction 4; readability/visual effects 4; perceived phone smoothness 4. Device: Galaxy S23 Ultra. Descriptive mean 36/45 = 4.0/5 (80/100); all nine rated 4/5. Selected comparison option: equal (no noticeable difference between A/B). Verbatim feedback: "من خیلی تفاوتی بین نسخه ها حس نکردم، ولی کلا حس و حال بازی خوب بود، از بازی جدید و ایده‌ش هم خوشم  firefly postاومد، بازی". Owner explicitly liked the new Firefly Post game and its idea; positive human signal for another clean-context official-tools authoring trial, following Ember Blink. No separate per-game numerical ratings or comparative winner inferred; no causal improvement or objective equivalence of A/B established. No evidence that assistance must be intensified merely to make the difference visible. All proposed E human rating gates met (touch/selection/hit clarity >=4/5; no material D readability/smoothness regression reported); subjective device experience is not measured FPS. No token/cost or general agent success-rate claim. Engine PR10 observed head 99eb1232f0aa013899e3c6037d4e67313280121e, state open, merged=false. Human gate satisfied; remaining technical gate: focused disposition of d391823 review concerns (exact versus padded target precedence, reused pointer ID capture lifetime in a single batch, final clipped pose feedback/last-position and callback cancellation/overflow semantics). These are inspection findings not independently reproduced. Recommend a small E-final technical checkpoint, no broad new UX iteration or repeated expensive benchmarks absent evidence; verify focused regressions and CI before merge, preserve existing exports, B2/D performance debts, deferred Audio A3 and future cost-quality benchmark. Playtests PR12 already merged f7e0e52. No runtime changes or merges performed by this evaluation; F not authorized.

## E-Final focused technical hardening — 2026-12-09

Continued existing PR10 from reviewed99eb123 and reconciled main d391823/bd34ada via docs-only merge80b144a. Human E acceptance above is complete and unchanged: all nine4/5, Galaxy S23 Ultra, mean4.0/5; positive gameplay/Firefly Post and idea feedback, no noticeable A/B difference, no winner or new rating inferred. Playtests PR12 already merged f7e0e52; no published game/artifact changed.

Reproduced exact-vs-padding interception, reused-ID stale capture, provisional swept feedback/last-position and callback admission/reset/drop defects. Targeted fixes at cedc3a2b2d1172db0241ab3d206a1399b5d83c70 preserve geometry/visual exact order, CSS bounds/HUD/gates, capture outside target, only defer opted-in swept mover/attack pose consumers, and keep finite callback/result/seen/history limits. Rejection no longer consumes once admission; admitted later-cancelled callbacks remain consumed by documented policy. Declarative scene requests retain end-of-step commit timing; actual reset cancels pending/in-flight callbacks. Focused24/24 plus existing E input28/collision16/controls6/spatial9/Lab25, C gates48/reading49 and D source27/rendered63 passed. Exact final source-CI head/status, reproductions, limitations and reviewer merge recommendation are in docs/milestones/evidence/e/e-final/STATUS.md and REVIEW.md. Do not infer pass from launching CI.

No new general UX work or stronger assistance, export/human test, independent trial/game, upstream research, successful benchmark repetition or long soak is required. Existing builds remain representative of accepted quality while retaining their historical binaries; they do not contain the fixes. Return engine PR10 for focused reviewer confirmation and explicit owner merge approval; no merge performed. Preserve D acceptance, C/D ownership findings, B2/D performance debts for F, deferred Audio A3, eight upstream/Recast and future Agent Efficiency/cost-quality proposals. F/A3/M3 not started.

## E-Final independent completion review — 2026-12-09
Engine PR10 draft/unmerged, mergeable, reviewed head 2aa2168366c61023a2bc776710e302c107352c85. Full CI at integration 3e9ba244c9a4bbefbd0fe9a9b8203c69b81fa328 success https://github.com/omidazarfar/bazisaz/actions/runs/48318958705 (reported 40 jobs passed, 2 expected skips); exact review-head workflow success https://github.com/omidazarfar/bazisaz/actions/runs/48323723851; intervening five files are reports/evidence only. Inspected actual Game.ts/swept.ts patches, focused regression assertions, REVIEW/STATUS and commit history. All four prior review areas reproduced and addressed: geometric hits before padding before nearest assistance; per-pointer lifecycle capture release including reused IDs and gated terminal events; final clipped pose for opted-in swept mover/attack visuals; callback admission before hit-once reservation, reset generation and bounded rejection/cancellation diagnostics. Accept explicit at-most-once admission rather than guaranteed damage; admitted cancelled callbacks remain consumed, rejected past paths not replayed, physical stop independent of notification, declarative transitions retain end-of-step timing. Reported 24 new focused checks and 271 other targeted checks passed (295 total across ten listed suites); no independent execution or comprehensive audit. Existing limits remain conservative current-pose AABB, finite result/seen/callback budgets and no relative moving-target TOI. Existing published E builds do not include final edge-case fixes but human acceptance remains representative; no further export or broad human retest recommended absent evidence of material regression. Owner E all9 ratings4/5, no A/B winner, positive Firefly Post feedback preserved. Technical recommendation: ready for merge after explicit owner authorization; no additional E development cycle needed. Preserve main-only records when reconciling PR, verify combined diff and CI provenance. B2/D performance debts for F, Audio A3 deferred, future cost-quality benchmark not implemented. No PR merged or runtime changed in this review; F not authorized.

## E closed; F authorized — 2026-12-09
Owner explicitly authorized merge and preparation of F. Engine PR10 merged into main at 66d6d34c0ff702572c8df6966366f0c7291c4be8. Main independent review preserved by two-parent docs reconciliation 38a1e1da7c5f2737a418d8243456559b5bccf14b; verified diff from reviewed 2aa2168366c61023a2bc776710e302c107352c85 only PROJECT-STATE.md. Full source CI 48318958705 and review-head CI 48323723851 successful before reconciliation; no independent post-merge execution. E human acceptance all nine4/5, Galaxy S23 Ultra, no noticeable A/B difference, positive Firefly Post feedback. E-Final four technical concerns addressed, documented admission/collision limits accepted. E closed. F authorized: original K3 fixed-object responsive moveTo and K4 achievement HUD overlap reproduction, authoring batch helpers, targeted B2 and D performance debt, bounded diagnostics/profiling, controlled demonstrations, compact agent-facing authoring and first small controlled cost-quality benchmark pilot subject to available model/usage instrumentation. No large benchmark platform, no invented cost/token metrics; preserve future Milestone3 scope. Proportionate tests and durable checkpoints, no repeated valid expensive experiments. Preserve all published builds, prior acceptance, upstream adoption records and Audio A3 deferral. No F implementation yet; no Audio A3 or Milestone3 authorized.

## F independent review and merge — 2026-12-11
Owner explicitly requested review and conditional merge. Reviewed engine PR11 head 41e3cc460fc97a536f6717b5dae9ddbb627fe841, actual batch.ts/profiling.ts/diagnostics.ts/agentApi.ts, selected Game.ts and MCP integration paths, focused batch assertions, reports, pilot and strategic upstream evidence. Full implementation CI independently verified success at 09ccb066528747d03663089683b7025af3d54d4f, run48625585026 (reported 46 successful jobs, two dispatch-only skips). Compared all post-source files: documentation/evidence only. Latest documentation-head workflow48758056431 was in progress at merge, not claimed passed. No independent execution or comprehensive audit. Engine PR11 merged into main f00f8b3a0323d727fd8f56d1ad864a9b8c36da70, playtests PR14 merged 1c5912c5b50d273d0a2cba78936f78fe1d381308. Historical game directories unchanged. Technical F acceptance with explicit remaining debts: B2 .5ms/manual-frame target unmet (still100 2.329–2.716ms; moving100 3.256–4.952; moving300 8.856–9.338); D saturation debt not optimized; <2% disabled profiler overhead unproven, E isolated shipping diagnostics overhead not established. No phone/GPU speedup claim. Accept measured debt disposition rather than unsafe optimization; carry into future roadmap. K3/K4 fixes, finite profiling/resource/quality diagnostics, atomic64-operation batch, compact discovery and two recipe conversions delivered. Equivalent microtask4→1 calls,410→326 response bytes, same2728B JSON; not token/cost proof. Pilot Canvas271s/Phaser251s/Bazisaz415s, verification asymmetry, n=1, unavailable provider usage/billing, different packaging scopes; no winner or controlled economic conclusion. Bazisaz agent used Python JSON helper rather than batch_edit; actual official Lab2402 frames/263 inputs/9 state/1 PNG, win/loss/retries/wall stop. Optional human pilot ratings pending. URLs https://omidazarfar.github.io/bazisaz-playtests/f-pilot-canvas/ ; https://omidazarfar.github.io/bazisaz-playtests/f-pilot-phaser/ ; https://omidazarfar.github.io/bazisaz-playtests/f-pilot-bazisaz/ ; live Pages not independently verified. Ludra MIT37eabcbe6c08af12ff4b5e0b4fd408caa7adb8fd and OpenGame Apache-2.0 c9bea37786af524bf3bbe802f2b67d23816fa5c0 permanently added to adoption/competitive program; 53 selected upstream Ludra tests and bounded tiny probe reported passed, OpenGame source inspected not executed, paper benchmark not reproduced. Future five-method quality/cost study, deterministic record/replay, solver/fuzz/timing windows, human marks, visual review, asset inspection/generation, verified repair knowledge and progressive context are M3 candidates, not implemented. F implementation merged/technically accepted; M2 implementation cycle complete, optional pilot human feedback and explicit final milestone closure/next-scope decision remain. Audio A3 remains deferred; no M3 implementation authorized. No runtime edits by reviewer.

## F Pulse Harbor pilot — owner qualitative evaluation, 2026-12-11
Owner reports playing the comparison games. Verbatim feedback: "بازی کردم، کمی از لحاظ گرافیکی بازیساز ضعیف تر بود، وگرنه بنظرم اینکه میشد مقدار کشش رو محاسبه کرد تو بازیساز بهتر بود. یکم گرافیکی ضعیف تر بود وگرنه منطق و خود بازی تقریبا شبیه هم بودن". Qualitative interpretation: Bazisaz was perceived as somewhat visually weaker than the alternatives, its ability to judge/estimate pull magnitude was preferred, and game logic/gameplay were perceived as approximately similar. No numerical ratings, separate Canvas/Phaser ranking, overall winner, device, measured FPS or causal engine-level graphics deficiency inferred. Single exploratory brief, different game designs and verification effort, n=1 per method, provider usage/cost unavailable; does not establish economic superiority or general gameplay equivalence. Prior F timings Canvas271s/Phaser251s/Bazisaz415s remain descriptive only. Prior D/E accepted scores unchanged. Proposed M3 implications: prioritize visual/asset authoring and art direction, distinguish renderer capabilities from assets and agent design decisions, preserve useful pull-strength communication, investigate visual review and asset workflow using Ludra/OpenGame, alongside agent efficiency, bounded automated gameplay exploration and reusable verified repair knowledge. Test comparable briefs, asset budgets and quality/cost/verification access in future repeated five-method study. F engine and pilot PRs already merged; no new runtime edits, no M3 implementation or new scope authorization in this feedback turn.

## Milestone 2 closed; Milestone 3 initiated — 2026-12-11
Owner explicitly approved entering M3 after F merge and qualitative Pulse Harbor evaluation. M2 closed with documented performance debts and deferred Audio A3; no claim all historical targets met. M3 title: Agent Intelligence, Visual Quality & Economic Advantage. Proposed ordered roadmap: M3.0 measurement/baseline; M3.A visual and asset intelligence (first implementation increment); M3.B agent authoring intelligence/verified repair knowledge; M3.C deterministic replay and human marks, snapshot feasibility; M3.D bounded solver/fuzz/timing-window exploration; M3.E automated visual/quality review; M3.F repeated five-method economic/quality benchmark. M3.0 and scoped M3.A authorized as initial work; subsequent increments require separate review/scope decisions. Prioritize observed visual gap, preserve preferred pull-strength feedback, distinguish renderer/assets/art direction/agent decisions. First increment: audit existing asset/export sandbox and current pilot artifacts, record measurable baseline and minimal usage instrumentation, implement bounded provenance-aware declarative asset inspection and authoring workflow, cohesive art direction/asset packs with safe offline generation/import where justified, focused visual review and matched original-vs-polished Pulse Harbor comparison, one independent authoring trial only if useful. No arbitrary gameplay scripts, external runtime network, 3D, model training, provider credentials or paid external asset generation without separate authorization. Preserve single-file verified export, Android/web support, historical builds and all accepted A-E behavior. Ludra/OpenGame pinned reference records retained; no repeated broad upstream surveys. Carry B2/D saturation/profiling/E diagnostic overhead debts, address only measured issues relevant to current increment. Future full benchmark includes Canvas/Phaser/Ludra/OpenGame/Bazisaz; matched briefs/assets/model/budget/verification, repeated runs, actual provider usage where available, blinded human quality; no fabricated cost. Initial M3.A gate: focused correctness/compatibility, provenance and resource limits, official exports, human visual comparison without gameplay regression; no automatic merge. F supplementary documentation-head CI48758056431 still in progress when checked, not asserted green; exact implementation CI48625585026 green. No runtime edits made by reviewer in this transition.

## M3.A independent review and playtest publication — 2026-12-11
Owner requested review and conditional merge. Engine draft PR12 at 522a339233471feb0d00b4ce9412e7ff53d47c0d, main471380a, mergeable. Independently verified exact implementation CI48771963918 success at20fa45d8d43b235f823fe9a84a8073c0768eed66; reported53 successful jobs/2 expected skips; post-source diff report/evidence only. Reviewed actual assetIntelligence.ts, art.ts, provenance.ts, images.ts, validator, MCP/API and focused unit/import assertions; no independent execution or comprehensive audit. Good safe declarative raster-only architecture, shared tools, explicit rights/hash semantics and finite pack/inspection limits. Reported bitmap closure and BMP compatibility fixes, prior failure history retained. Focused source-review concerns to disposition before engine acceptance: aggregate original-art128 assets/16M pixels/16MiB characters limits are enforced in authorArtPack but not visible in validateProject/provenance raw-project path; verify restricted check/export enforcement against directly authored valid vector proofs exceeding aggregate budget. readImage trusts header dimensions before bitmap decode and lacks post-decode dimension check; inspectAssets has a post-decode check; verify malformed/header-vs-decoder mismatch and animated format limits, with targeted tests, no broad media rewrite. Browser-dependent byte-exact raster proof and legacy trim-name provenance documented limitations, not proof of legal ownership. These are inspection findings, not independently reproduced. Human visual acceptance also pending; engine remains unmerged. Playtests PR15 exact head da2b8a98aaffe6c53b76b0a4efda90e1cd1a39d7 merged148df9f4432eaed8d1ef2eaee78712d389ef2583; only new M3A folders/root registry, historical builds unchanged. URLs https://omidazarfar.github.io/bazisaz-playtests/m3a-pulse-harbor-visual/ and https://omidazarfar.github.io/bazisaz-playtests/m3a-petal-afterglow/ ; baseline https://omidazarfar.github.io/bazisaz-playtests/f-pilot-bazisaz/ . Live Pages not independently verified. Reported matched263 inputs/2402 frames each/11 samples and exact mechanics declarations,4 original assets, pull cues preserved; independent Petal Afterglow5 assets/38-op batch/1850 frames/9 observations,516.851125s qualified elapsed, usage/cost unavailable. Selected asset projection2538 vs43536 raw bytes (~94.2% reduction), not tokens/cost. No owner ratings inferred. Recommend focused disposition and owner visual comparison, no repeated broad trial/soak. M3.B–F and Audio A3 remain deferred; prior performance debts preserved. No runtime edits by reviewer.

## M3.A human evaluation — 2026-12-11
Owner submitted eleven actual ratings (1–5) for the new Pulse Harbor visual comparison form: overall graphics 4; visual identity/art style 4; character/environment design 4; UI/text 3; color/composition 4; animation/VFX 3; readability 4; pull-strength clarity 4; control quality 4; perceived smoothness 5; enjoyment 3. Device: Galaxy S23 Ultra. Descriptive mean 42/55 = 3.818/5 (76.36/100), eight of eleven criteria >=4; no cross-questionnaire historical trend inferred. Improvement over previous Bazisaz version: better. Comparison with Canvas/Phaser: approximately equal. Verbatim feedback: "نسخه جدید از لحاظ گرافیکی بهتر بود، تقریبا هم سطح نسخه های انجین های دیگه که قبلا داده بود. اما بازی جدید خیلی ساده و خسته کننده بود، اما بازم گرافیکش بد نیود". Interpretation: owner perceived meaningful visual improvement and approximate visual parity with alternatives for this specific brief; pull clarity/control/readability remained satisfactory, no reported material gameplay regression; perceived smoothness is not measured FPS. New independent game (Petal Afterglow, as identified by the form context) was described as too simple and boring despite acceptable graphics. Do not assign it the Pulse Harbor form's numerical ratings or infer a separate score. Human M3.A primary gates satisfied; remaining UI/text and animation/VFX ratings 3/5 are quality opportunities, not a demand to reopen D or redesign M3.A. Independent trial demonstrates tool discovery/original asset creation/batch use and functional completion, not enjoyment or reliable game-design quality. M3.B candidate priorities: concise game-design planning (core loop, meaningful decisions, progression, challenge variety, pacing, feedback), verified reusable mechanic/genre recipes and repair knowledge, avoid adding arbitrary complexity, assess human enjoyment separately from correctness and aesthetics. Preserve actual/null measurement and future matched repeated five-method economic benchmark; no causal engine-wide parity or cost advantage established. Engine PR12 remains unmerged pending focused technical disposition recorded in66b05c5 (aggregate original-art limits across raw-project restricted validation/export and post-decode image import bounds); recommend small M3.A-Final checkpoint, no broad visual iteration, new independent trial, repeated benchmarks or long soak absent evidence. Playtests PR15 already merged148df9f. No runtime edits or merges performed by this evaluation; M3.B–F and Audio A3 implementation not authorized.

## M3.A-Final technical disposition — 2026-12-11
Scope: only the two findings recorded in 66b05c5; human acceptance b5e5360 unchanged (Pulse Harbor visual 42/55, Galaxy S23 Ultra; Petal Afterglow "too simple and boring", no rating assigned). Both reproduced before code changes and classified as confirmed defects. (1) Directly written JSON with 129 original-art assets or 17,825,792 declared pixels passed strict check, restricted provenance and the official exporter at 522a339; now one shared arithmetic rule in src/format/art.ts (128 assets / 16,777,216 pixels / 16 MiB src) is applied by validateProject (runtime start, check, restricted CLI/MCP check, MCP export, batch), authorArtPack, the official exporter and provenance (refused without re-raster). Stock/Kenney/imported images and sounds are outside it; all 31 published Bazisaz projects (playtests 148df9f) check clean. (2) Real Chromium decodes a GIF with a 16×16 header to 5000×16 / 2100×2100; readImage accepted it, atlas/Tiled had the same gap. readImage, atlas sheets, Tiled tilesets and inspection now check decoded size (finite, ≤4096 side, ≤4M pixels, header agreement either way round) and close bitmaps on every path; this cannot undo the decoder's own allocation (documented). Animated GIF flattened to first frame (tested); animated WebP/APNG untested. Fix da7bd62, tests 50175bc (m3-final-unit, m3-final), docs and evidence in docs/milestones/evidence/m3a/M3A-FINAL-REVIEW.md, exact final source 98230b7d679fb9a85474bf2959fd65e4ebe93167, standard CI https://github.com/omidazarfar/bazisaz/actions/runs/48814874295 success (55 successful jobs, 2 dispatch-only skips, 0 failures). Published builds remain representative; no re-export, game, independent agent, soak or benchmark. Implemented and tested; independent review of these fixes and owner merge approval pending; engine PR12 not merged. M3.B (agent authoring and game-design intelligence: loops, decisions, depth, variety, progression, difficulty, pacing, genre skills, mechanic combinations, OpenGame-style Template/Debug Skills, Ludra-style guidance, verified repair knowledge, efficient tools/context, enjoyment rated separately) and the five-method benchmark (Canvas/JS, Phaser, Ludra, OpenGame, Bazisaz; no economic advantage established) remain future work; M3.B–F and Audio A3 not started. Debts B2 navigation, D saturated VFX, profiler <2% and E shipping diagnostics overhead unchanged.

## M3.A-Final independent review and merge — 2026-12-11
Owner explicitly requested review and conditional merge of Claude's work. Reviewed PR12 head56671843dc19042e79abde75328d50ea38b6e96f, actual production patches in art.ts/validate.ts/agentApi.ts/provenance.ts/assetIntelligence.ts/images.ts/atlas.ts/tiled.ts and focused unit/browser/official-tool regression assertions. Both prior findings confirmed and corrected: shared aggregate vector-v1 original-art limits across authoring, validation, provenance and official export, with stock/imported assets excluded; post-decode dimension/area/header agreement checks (orientation swap allowed), retaining preflight and bitmap closure. Claude reported real Chromium GIF header16x16 decoding5000x16 and other mismatches, now rejected, normal PNG/JPEG/EXIF/WebP/BMP/GIF and atlas/Tiled preserved; animated GIF flattened. Arithmetic/test-double evidence distinguished from actual browser evidence; post-decode checks cannot prevent decoder's initial allocation. Reported31 published projects check clean. Independently verified exact-source CI48814874295 at98230b7d679fb9a85474bf2959fd65e4ebe93167 success,55 successful jobs/2 expected skips; post-source changes only four Markdown files; latest docs-head CI48820353276 in progress at merge, not claimed green. PR12 merged at25f5b14d94b6805c0b7de3aeeaa96bfe0f2ad3c6; prior main review/human records incorporated in branch before merge. Playtests PR15 previously merged148df9f. No independent execution or post-merge tests, no runtime changes by reviewer. Existing accepted exports remain representative, no new human evaluation required for these safety fixes. M3.0/M3.A closed and technically accepted with human visual acceptance (42/55, better than prior Bazisaz, approximately visual parity with alternatives, Galaxy S23 Ultra); Petal Afterglow described as simple/boring despite acceptable art. Preserve UI/animation 3/5 opportunities, resource/rights limitations, B2/D/profiler/E performance debts and Audio A3 deferral. Recommend next M3.B Agent Authoring & Game Design Intelligence (core loops, meaningful decisions, depth/challenge variety/pacing, genre skills, verified repair knowledge and efficient discovery/authoring), not yet authorized or implemented. Future five-method cost-quality benchmark remains unproven; no economic claim.

## M3.B independent review / playtest publication — 2026-12-11
Owner supplied M3.B task and explicitly requested conditional merge of Claude work. Engine PR13 head7cef43990c28bdc647ea717b5ac5bea22e64e1b6; independently confirmed source CI48851165813 at eeeb53554263407a81c11f255cafe61103504170 success,57 jobs/2 expected skips; post-source changes only HANDOFF/report/STATUS Markdown. Latest head CI48855582142 was in progress at initial check. Reviewed actual repairs.mjs, repair book, designReview/design schema, MCP integration and focused test assertions. Good optional plan, genre/structure guidance, three compositional recipes, six validation/authoring repair records, one deprecated, proposals separated from trusted book, batch addVariable and CLI fixes. Focused review findings requiring disposition before engine merge: (1) findRepairs explicit-ID fallback to book.records.find bypasses formatVersion filter for active records; includeInactive also bypasses compatibility; repairHints omits version. batch-op-key signature `Unknown operation type` also matches an invalid explicit op, not only mistaken type key; negative test needed. (2) designReview retryFromEveryEnding expression `endings.length>0 && endings.every(...) || actionsOf(s.rules).some(restartScene)` is evaluated inside every callback per source, but any ending restart is treated as retry even if it restarts the ending; transitions are only declarations, not proof of retry. Review the exact implementation and distinguish missing/unproven from declared valid return; add mixed endings regression. (3) repairVerified uses regex even for allowed code+block-only signatures; `new RegExp(undefined)` matches everything. Retrieval/verification need same bounded signature semantics, no false verified record. Existing six records have patterns; no automatic execution. These are source inspection findings, not independently executed; no broad rewrite required. Human enjoyment gate pending. Playtests PR16 exact head39d824d16539007565a7598bb2b89e2cf9ec0263 merged1f83870178fcb37e9f31924d8f6e4ddc40d7bfb2; new directories plus root registry only. URLs https://omidazarfar.github.io/bazisaz-playtests/m3a-petal-afterglow/ ; https://omidazarfar.github.io/bazisaz-playtests/m3b-petal-afterglow-designed/ ; https://omidazarfar.github.io/bazisaz-playtests/m3b-last-lamp/ . Live Pages not independently verified. Petal redesign same art direction (five original PNGs re-rasterized due known browser proof limitation), carry/bank/risk/reward/3 lives/regrowth/3 watches; four scripted strategies reported deliberate win31.3s zero hits, careless loss17.9s, rim-only loss56.2s, idle dusk loss, retry; unannounced threat repaired with2s harmless phase. 2392 calls/1182 state observations, no proof efficiency. Last Lamp one clean-context trial, 62 wrapped CLI calls/863094 stdout bytes/8 nonzero exits/~22min/217237 unsplit platform tokens, cost and separated provider metrics unavailable; 96 batch ops/11 assets; scheduled beam+flare wins, idle/beam-only lose, retry8/8; wrapper prevented live decisions, no controlled comparison or human fairness claim. Discovered avatarless review and addVariable fixed; CLI add scene/rename/delete, spawn-at-tag docs and slow shots remain recorded. No new game/trial/soak recommended. M3.C–F and Audio A3 remain deferred; prior performance debts preserved. Engine unmerged, no runtime edits or independent test execution by reviewer.

## M3.B human evaluation — 2026-12-11
Owner evaluated all three published games on Galaxy S23 Ultra. Criteria in order: enjoyment, desire to continue, meaningful decisions, mechanical depth, challenge variety, difficulty fairness, progression/mastery, objective clarity, controls, graphics, readability/feedback, perceived smoothness. Actual A (Petal original): [1,1,1,2,1,1,1,3,2,2,2,5], 22/60 (36.67/100). Actual B (Petal redesigned): [2,2,3,3,3,3,3,3,4,3,3,5], 37/60 (61.67/100). Actual C (Last Lamp): [3,3,4,3,3,3,3,3,3,3,3,5], 39/60 (65/100). These are descriptive equal-weight aggregates, not objective game scores. B vs A +15/60 (+25 percentage points), nine criteria improved, three unchanged, none decreased; enjoyment and desire to continue only1→2. C preferred explicitly, enjoyment/desire3/5, meaningful decisions4/5. Raw feedback: "بازی اول که اصلا خیلی ساده و الکی، بازی دوم هم خیلی جالب نبود، حتی بازی سوم هم خیلی جالب نبود، ولی باز بهتر از بقیه بود، اما یه جایی خیلی سخت شد و بعدش هرجی میزدم روی شبح ها از بین نمیرفتن و کار نمیکردن، باید چتدبار میزدم". Human relative improvement supported, absolute engagement remains weak; no general causal claim for design tools, C different brief/author, no economic advantage established. All perceived smoothness5/5, not measured FPS. Human reported Last Lamp late difficulty spike and repeated taps apparently ineffective. Reviewer inspected published m3b-last-lamp/project.json: shade tap rule rule-tc7ccz consumes1 oil and damages1 only if lamp oil>0; otherwise floatText No oil! at lamp; lamp starts6 oil, regen1 per1.1s, cap6, cask+3 every9s, flare costs5 and damages all shades3; crawler/wisp health1, brute health3 and bite2; tide3 introduces brute every5s, tide4 adds spawn every0.9s alongside existing spawns; six oil pips change opacity every0.1s, wave3 banner says3 beams for2.5s. Plausible resource depletion, multi-hit brute or late pressure/unclear feedback, not confirmed root cause of actual human incident; touch/assist regression not excluded. Recommend targeted reproduction with official Lab: selected oil/target health/tap admission/feedback/wave and realistic portrait inputs, distinguish no-oil, valid multi-hit, misses and overload; human-readable local feedback for hit/remaining health/empty oil, tune pacing if evidence supports, reusable design/diagnostic/verified gameplay repair pattern if actually verified; preserve original exports and avoid broad new games/trials. Human relative M3.B acceptance partial, not full enjoyment acceptance. Engine PR13 remains unmerged with three technical findings in b98703d. Recommend focused M3.B-Final addressing those and the reported Last Lamp issue, then owner comparison of targeted revised build if visible/gameplay changes. No runtime edits or merge in this evaluation turn; no M3.C–F or Audio A3 implementation authorized.

## M3.B-Final checkpoint — 2026-12-11 (Claude)
Scope: the three findings of b98703d, the Last Lamp complaint recorded in 445a1c5 (ratings and raw feedback above,
unchanged), a targeted revision, reusable knowledge. Details: [M3B-FINAL-REVIEW](docs/milestones/evidence/m3b/M3B-FINAL-REVIEW.md);
checkpoint [M3B-FINAL-STATUS](docs/milestones/evidence/m3b/M3B-FINAL-STATUS.md). (1) Repair compatibility: reproduced
(id fallback and includeInactive returned an incompatible record; hints without version), fixed with one compatibility
filter, `applicable`/`compatibility` on every result, `history` for labelled inspection, version-aware check_game and
CLI hints (94ac46c). (2) Signatures: batch-op-key matched an unsupported explicit op and a code+block record without
pattern verified anything; one `signatureMatch` now serves retrieval and verification, batch-op-key matches only the
type-vs-op diagnostic, verified records state `verification.scope:"validation"` and claim only validation (94ac46c).
(3) Retry: restartScene in an ending counted as retry; now per-ending `declared-return`/`restarts-ending-only`/
`unproven`/`missing`, `retryVerified:false` (c047364). Last Lamp (Lab, published project, portrait taps): all taps on
visible shades admitted (exact/padded/assisted), damage correct, brutes 3 taps; refused taps at 0 oil answered only by
"No oil!" at the lamp; tide-4 demand 2.65 hp/s vs ~1.24 oil/s; frequent tapper 33/55 taps refused in tide 4, up to 20
shades; no acting bot lost a flame (density and refused taps, not proven unfair losses). Classification: resource
exhaustion + insufficient feedback + intended multi-hit; not input, not damage. Targeted `m3b-last-lamp-final/`
(playtests 9936e49, official batch of 8 ops, export at engine c047364, same player hash): No oil at the tapped shade,
brute countdown, FLARE readiness, banners, surge 0.9→1.4 s; verified in the Lab (attacks, countdown, refusal and
recovery, victory/defeat/retry). Knowledge: design-review fact `blockedTaps` and concern `blocked-tap-unexplained`;
arena and game-design guidance. No repair record promoted (perception-dependent; advisory). Implemented and tested;
not independently reviewed; Final not played by a person; nothing merged. M3.C replay / M3.D solver-fuzz / M3.E
quality-review requirements recorded, not implemented. Debts B2, D saturation, profiler, E diagnostics unchanged.


## M3.B-Final independent technical acceptance and merge — 2026-12-12
Owner requested review and conditional merge. Engine PR13 head985153f129afaf4aedc88fba280af9b2f05e0497 reviewed actual repairs.mjs, designReview.ts, MCP/CLI diffs and reports; verified full source CI48890776293 at265853310edee9ffc81091ee4be57512574d3903 success57 jobs/2 expected skips, later changes three Markdown files only; docs-head CI48896726749 in progress at merge. Engine merged235b1828d3a49149ac75d6dbbf5e3b219365b4ab. Main human/review records incorporated. F1 compatibility filters consistent including ID/history, version-aware hints; F2 shared signatureMatch, narrower type-vs-op pattern, all six verified records explicitly validation-only; F3 per-ending declared-return vs self-restart/missing/unproven, retryVerified false. Future behaviour-scope record still requires actual Lab assertion and reviewed promotion; current repairVerified helper checks validation evidence only, no behaviour records promoted. Unknown version labelled unknown, not proved compatible; heuristics advisory. Reported23/23 repairs,17/17 design,60/60 learning,96/96 MCP. No independent execution or postmerge test by reviewer. Playtests PR17 merged b1012dc0e2b6e57be9fcfab677a5721fdca2a0c6, only new Last Lamp Final folder and README/index, historical builds unchanged; games.json not updated in PR17, direct URL https://omidazarfar.github.io/bazisaz-playtests/m3b-last-lamp-final/ ; live Pages not independently verified. Original https://omidazarfar.github.io/bazisaz-playtests/m3b-last-lamp/ . Reviewed verification receipt at c047364, same player hash reported, no errors/outside requests. Claude's original Lab cases A-F showed correct tested damage/touch, oil exhaustion, brute3 hits and far-away no-oil feedback; exact owner incident not reproduced (no human recording). Tide4 estimated hp arrival2.65→2.25/s vs1.24 oil/s including all casks, not equivalent attack requirement due flare/travel. All acting scripted policies won original and final tested runs, no unfair-loss proof. Final8-op authored changes local no-oil warning, oil-pip pulse, brute countdown, flare readiness, banners, surge0.9→1.4s; density frequent16→11/selective20→17/imperfect19→13/slow19→16/spam11→7, frequent refused33→31 and selective8→12 (not universal resource improvement); idle still loses; retry both endings reported. New blocked-tap-unexplained advisory and compact arena/design guidance, no gameplay repair promoted. Technical acceptance/merge separate from human engagement acceptance: prior A22/B37/C39 out of60 and enjoyment1/2/3 remain partial; Last Lamp Final human comparison pending. M3.B implementation merged, final product closure pending targeted human feedback; no new game/trial/soak recommended, no M3.C–F or Audio A3 implementation authorized. Prior debts retained, no economic advantage established. No runtime edits by reviewer.

## M3.B-Final human feedback and closure — 2026-12-12
Owner evaluated Last Lamp Final qualitatively. All eight optional numerical criteria were explicitly unevaluated; do not infer scores or carry forward old scores as Final ratings. Apparent attack issue: improved, not fully resolved. Comparison with original: better. Verbatim feedback: "نمره ندادم چون بازی همون چیزیه که قبلا بود، فقط یکم صربه ها بهتر شده بود، بنظرم بهتره بریم سراغ قسمت بعدی". Interpretation: modest perceived improvement in attacks, essentially the same game, no demonstrated enjoyment improvement or complete resolution. Device for this Final evaluation not supplied; previous evaluation used Galaxy S23 Ultra. Owner explicitly prefers moving on instead of further game-specific tuning. Close M3.B implementation/product checkpoint by owner decision, technical acceptance achieved, human design/engagement acceptance remains partial; residual gameplay complaint retained for future replay and quality analysis, not erased or labelled fully resolved. Prior 36 numerical ratings unchanged. No further Last Lamp revision, independent game trial, or repeat evaluation requested. Next authorized planning direction M3.C — Deterministic Replay & Human Feedback: reliable input/session capture, exact project/build/run/frame association, human marks, selected state around incidents, replay from initial state and divergence detection, reviewed replay-to-regression fixtures, bounded storage/privacy/consent, snapshot/restore feasibility only until fidelity demonstrated. Prioritize actual reproducibility before M3.D solver/fuzzing; no M3.D–F or Audio A3 implementation. Existing merge commits235b182 engine and b1012dc playtests unchanged. No runtime edits or new merge in this feedback turn; detailed M3.C implementation scope to be specified separately. Prior performance debts, partial enjoyment results and unproven economic advantage remain.
