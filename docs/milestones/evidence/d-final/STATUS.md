# Current D-Final status — 2026-12-08

[FINAL-REVIEW.md](FINAL-REVIEW.md) is the consolidated review packet; [MEMORY-ANALYSIS.md](MEMORY-ANALYSIS.md) and [PERFORMANCE.md](PERFORMANCE.md) contain actual completed results. The1200-second rendered soak and shorter baseline reference are complete, with12014 final requests, true-idle zeros and released Game/drawing-class zeros. All14 focused cases and all7×3 performance runs completed. Targeted saturation CPU/heap attribution is complete and recorded without a speculative runtime rewrite. Strengthened shared-child scenario61, final build and all four latest-source official exports passed. Exact final evidence/test-head CI is tracked in PR9. Runtime6d16428 full CI48030584450 already passed build+31 test jobs. No owner re-rating, independent final approval or merge is recorded.



## Final export and verification checkpoint

All four official exports were rebuilt and verified from engine `10557c018f05f7a01c88628fb4c6acc82dc950ae` (runtime tree identical to6d16428). Playtests head `e1dc8e80e02e27250ef91d2d1773d05a1129e56f` is pushed to draft PR11. Source/hashes/checks are preserved in [exports/README.md](exports/README.md). Strengthened shared-child browser61 passed, final build passed, and no runtime source changed after the completed measurements/full runtime CI. Exact final evidence/test-head CI is linked and checked in PR9; the prior6d green run is not mislabeled as that final head. No merge, independent final approval or new human score is claimed.
## Historical implementation log (new current status above supersedes pending-work statements)

# D-Final implementation checkpoint

Baseline engine PR #8 remains draft and open at ac3f32e1365f66f2312a15ca8168bd1e90e42e39. Continuation branch codex/d-final starts from that commit. Merge 42cb094 integrates main f3c86c44915c0477ae7a8b4375b9b29670423ef3 and preserves both sides of the PROJECT-STATE append conflict. Playtests main is d1bad207d7491583daf90755d97f4c27ca55ba58.

## Reproduced findings

The executable probe is scripts/vfx-final.smoke.mjs. regressions-before.txt records three failures on the existing runtime after the documentation merge.

- Same-frame shape eviction grew the internal array to 96 against the critical hard limit of 60. Admission now collects dead entries before checking capacity and immediately after an eviction.
- Eighty critical effects with twelve delayed parts each queued 960 pending entries. Pending admission now holds at 96, replaces a lower-priority pending part when available, and counts refused and replaced pending parts separately. Full warning fallback remains pending.
- Expired shapes retained inst and part in shapePool. Those references now become null at release. This confirms one retention path. It does not establish the entire soak drift's cause.
- Inactive streaks retained the live owner as their head. An inactive streak now becomes orphaned immediately and fades from stored samples. Reactivation starts a fresh sample chain. This deliberately discards remaining old samples on reactivation because the implementation keeps one ribbon per owner.
- Arbitrary reduced-motion screen alpha could reach 0.15. The screen renderer now clamps directly to 0.06. The combined legacy flash-source audit remains pending.

## Verification

Baseline npm run build passed. Baseline scripts/vfx.smoke.mjs passed all 52 scenarios. Five new focused regressions pass after the changes. Typecheck passed before the final diagnostic-counter additions and is being repeated. Full npm test, corrected VFX suite and rendered memory probe are running. Their results must be recorded before this checkpoint is treated as verified.

The initial npm ci failed because its default cache directory was outside the writable workspace. Retrying with --cache /workspace/work/npm-cache installed all 266 packages successfully, preserving package-lock.json and dependency versions.

The memory probe's idle phase now removes streak/afterimage behaviors as well as stopping explicit effects. Existing trails and ghosts can then expire naturally. Check census for zero effects, particles, shapes, ghosts, trails and pending entries before labeling a sample true idle. The full memory investigation remains open. Concurrent regression workloads can affect CPU/frame timings and must be disclosed or repeated in isolation.

## Remaining requested work

D-Final is incomplete. Keep the original brief as the acceptance checklist.

- Complete mandatory context recovery across both main and implementation revisions and the historical evidence.
- Implement and test bounded essential warning communication, including all-critical exhaustion and truthful unrepresented counts.
- Replace approximate time-window deduplication with an event-aware contract, including rejected replacement and immediate side-effect behavior.
- Complete shared graphics/texture ownership audit across all replacement, redraw, exception, editor and teardown paths.
- Complete matched memory cases, heap snapshots/retainers, rendered soak, true idle, teardown analysis and repeated isolated performance comparisons.
- Verify sequence run ownership, nested and independent child behavior, one-shot host actions and outlive semantics.
- Complete the full trail lifecycle matrix, low-frame-rate sampling and teleport analysis.
- Audit reduced motion across legacy and VFX flash sources. Verify cosmetic RNG and gameplay/timing equivalence.
- Investigate and improve Slash and actual encounter attack warnings, including synchronized cancellation and danger geometry.
- Investigate automatic defaults and A/B similarity, update official authoring interfaces, recipes, catalogue and Persian guidance.
- Record focused upstream patterns with exact revisions/files and licensing.
- Produce official Designed Final, justified showcase/Minimal Final and Ember Blink exports. Preserve historical builds and the independent artifact.
- Perform a separate clean-context authoring trial if available. Prepare the owner evaluation checklist and request actual ratings only after publishing reviewable builds.
- Complete all existing and new regression suites, final-commit CI, draft engine continuation and draft playtests PR, and all persistent handoff/report updates.

Human evaluation remains the main record on main. Slash and warnings received 3/5. Nine other criteria received 4/5. The reported device was Galaxy S23 Ultra. Preferred C Designed. Verbatim feedback is preserved in PROJECT-STATE.md. No new human ratings exist.

Engine and playtests merges require owner authorization. E, F and Audio A3 remain deferred.

## Resume group 1 — critical warnings and synchronous event arbitration

Implemented a 32-slot essential-warning reserve independent of decorative instances, particle/shape caps and delayed-part queues. Warning-derived effects reserve their first ring or beam, including its delay/lifetime/curves. A warning without ring/beam gets a source outline. Overflow is finite and reported through warnings.active/capacity/admitted/degraded/unrepresented. Owner cancellation, expiry, scene cleanup and light mode are covered. This reserve does not infer a game's actual attack area. Future encounter authoring must supply the correct geometry and timing.

Automatic D VFX defer until the end of one synchronous action execution. An admitted explicit effect of the same kind and target suppresses the deferred automatic effect before immediate actions or delayed parts execute. Rejected explicit admission leaves automatic feedback available. Separate action executions at the same timestamp are independent. Named preset-derived effects keep kind identity. Custom-parts effects without a base preset layer. Nested action calls share the execution. Queued moments and explicit arbitration entries are each bounded at 96. Arbitration overflow is counted and matching can be incomplete after exhaustion. Legacy feedback-profile side effects retain their existing contract, pending the combined audit.

Completed verification for this source group: build, 12 focused Node probes and all 53 browser VFX scenarios (the original 52 plus an actual damage-entry regression). Commands: npm run build; node scripts/vfx-final.smoke.mjs; node scripts/vfx.smoke.mjs. Evidence: group1-focused.txt and group1-vfx.txt. Exact implementation commit is the commit adding this section (git log -- docs/milestones/evidence/d-final/group1-vfx.txt).

Previous concurrent local regression and memory processes were stopped on resume after no complete result. The 1200-second soak is unverified. See verification-interruption.txt. Checkpoint CI 47905339375 has successful build, original VFX and focused VFX jobs; the overall run still had jobs in progress when checked. No full CI success is claimed.

Remaining groups are resource/lifecycle audit, visual improvements, exports, isolated memory/performance/full regression and final CI. Original remaining-work list remains applicable except where superseded by this implemented group.

## Resume group 2 — resource ownership, run identity and cosmetic randomness

Group 1 implementation commit is bd17dfcac8627cf9133de315de7b994b340ae017.

Sequence VFX now carry a run UID independently of the stable sequence:<id> owner label. Stopping a run releases its owned instances, reserved warnings and deferred automatic moments, with UID matching. Outlive effects retain their intended lifetime. Host one-shots follow their existing bounded finishing policy after execution. Delayed host parts are owned and cancelled.

Ghost admission and the update path validate shared textures, texture sources and GraphicsContexts. Invalid-resource ghosts release their references before rendering. Ghost destruction preserves source ownership. Mixed sprite/graphics pools now share one total cap of 64. Critical ghosts can evict lower-priority ghosts, and a cosmetic per-owner request cannot evict a critical ghost. Tile redraw now calls forget before replacing the view. Editor preview teardown explicitly destroys owned contexts and previews carry preset kind metadata.

Graphics ghosts intentionally share in-place source drawing changes (including bar redraws). Full view replacement releases them first. Sprite ghosts retain their captured texture frame. A missing streak behavior now stops its live head on the first update that receives no sample. Reactivation keeps the provisionally accepted fresh-chain policy.

The existing tile/sky seeded algorithm was extracted without changing their seeds or algorithm. VFX and D particle curves use an independent cosmetic stream. Camera jitter and audio variation/noise also use cosmetic streams. Audio uses browser entropy for its initial seed so variation survives fresh-page restarts. An interim fixed audio seed produced a real variation regression and was corrected; the audio suite is being repeated. Existing deterministic traces that depended on cosmetic calls to global Math.random can change. Game definitions and damage/collision logic remain unchanged by these RNG corrections.

Source inspection found that the module-level audio clock callback could retain its Game after destruction. setAudioClock now returns owner-aware cleanup, including dropping its captured read callback when another clock/offline rendering owns the active clock. Game releases it on scene clock replacement and destruction. Heap impact remains to be quantified with matched snapshots. This finding alone does not establish that the soak drift is resolved.

Before-fix probes against bd17dfc reproduce run-cancellation, invalid shared context/texture retention, shared gameplay RNG, missing-streak latency, combined ghost-pool growth, audio-clock disposal and ghost-priority defects. Evidence is group2-before.txt. Current build, 20 focused probes and 54 browser VFX scenarios pass. Earlier resource/lifecycle iteration passed all 270 C checks (80 sequence, 49 validation, 48 hardening, 44 UX and 49 reading/resources); committed logs preserve those executions. These suites and audio must run again on the final engine commit. The final audio rerun is still in progress at this group checkpoint.

Exact group 2 implementation commit is the commit adding group2-focused.txt. Reproduction commands: npm run build; node scripts/vfx-final.smoke.mjs; node scripts/vfx.smoke.mjs; node scripts/sequence.smoke.mjs; node scripts/onboarding-checks.smoke.mjs; node scripts/onboarding-hardening.smoke.mjs; node scripts/onboarding-ux.smoke.mjs; node scripts/onboarding-reading.smoke.mjs; node scripts/audio.smoke.mjs.

## Resume group 3 — contact, actual-phase warnings and combined motion channels

Built normal/heavy slash fast entrance and pointed taper without increasing particles; custom legacy parts keep their prior sweep. Corrected overlapping contact direction. Added bounded attack-behavior locked-direction/progress indicators using actual telegraph state, with automatic style opt-in, explicit direction/none, cancellation and no gameplay changes. Custom warning intent supports exact authored phase durations. Agent recipes, MCP description, editor quality advice, catalogue and Persian guidance reflect those interfaces.

Combined legacy and D reduced-motion checks now cover shared full-screen flash admission, local flash coalescing, alpha caps, camera shake/punch and VFX hit-stop. Scenery feedback owns the real camera transform; native pointer projection and lab screen boxes use it. Seeded input equivalence under mixed-priority saturation passes. A visual capture caught a progress-arc path from canvas origin; explicit moveTo fixes it and the focused probe checks the path.

Verification: build passed; 25 focused Node checks passed; all 60 browser VFX scenarios passed before the final arc-only fix; scenario 57 and the 25 focused probes were repeated after that fix and passed. Eight actual showcase captures completed without errors and were inspected. Full exact-source regression remains pending. Audio after the lifecycle fix passed all 63 scenarios (group2-release-audio.txt). Checkpoint CI 47905339375 has completed successfully; it does not verify later commits.

Reproduce: npm run build; node scripts/vfx-final.smoke.mjs; node scripts/vfx.smoke.mjs; node scripts/vfx/final-games.mjs ../bazisaz-playtests /workspace/work/d-final-games; node scripts/vfx/capture.mjs /workspace/work/d-final-games/vfx-showcase-final.json /workspace/work/d-final-shots --at .05.

The generator checks complete nonvisual game-data equality for Designed Final. Melee warning follows actual .6/.8 s telegraph; spiker/gunner warnings last .45 s; Warden ring-shot source warning lasts 1 s and fan precursor .5 s. Gunner targeting is chosen at firing time, so no false locked direction is drawn. Bombs still explode immediately on death: no predictive delay was added. Final playable exports, memory investigation, performance, full regression/CI and owner re-evaluation remain open. No new human scores exist.

## Resume group 4 — official exports and authoring verification

Engine runtime commit a47f65e3b85a88f41cb76c87317c0faf5e180f98 is exported to new playtests directories in draft PR https://github.com/omidazarfar/bazisaz-playtests/pull/11, commit44e3b885b3308960501203244fa772b107c664d8. All four official exports (Designed Final, Minimal Final, focused Showcase Final and original Ember Blink) verified their own bytes, clock/title, first Enter where applicable, no page error and no outside request. Screenshots were inspected. No historical directory was changed; Ember's exact original bytes are included separately and exported JSON is semantically equal. These draft artifacts have not been merged or publicly deployed.

Focused verification now has27 Node probes including rapid repeated trail reactivation at15 fps and quality-note positive/negative cases. Browser scenario61 passes: cancelling nested children clears their run VFX while independent and outlive warning effects survive, and already-executed host shake finishes its bounded lifecycle. Prior original52 assertions remain unchanged. Full runtime CI47921488526 succeeded: build and31 test jobs, including C270 and VFX60. The two dispatch-only plan/bot jobs skipped intentionally. Latest evidence/test commit CI will be checked separately. Local npm test was interrupted to isolate measurements after screenshot-heavy authoring advanced very slowly; it is not counted as a pass (local-regression-interruption.txt).

A small additional independent authoring agent has been assigned only game data and official authoring docs/tools; results are pending. Full resource-path audit and targeted exact-upstream follow-up are now recorded. Measurement instrumentation is still uncommitted: matched source/hash metadata, actual request counts, durable checkpoints, real completed duration, true-idle assertions, held/released teardown, root-reachable heap paths and explicit disposal of the readiness JSHandle. A preflight identified the probe's DevTools handle as a false teardown retainer; do not use that preflight as final leak evidence.

## Measurement instrumentation and confirmed teardown retainers

The corrected heap probe exposes real counts (bundled Pixi class aliases normalized), root-reachable strong-edge paths, source/build hashes, actual request counts and completed duration. Readiness handles are explicitly disposed; otherwise DevTools itself retained Game and hid engine retainers. A subsequent snapshot identified player pagehide's captured Game. Replaced that capture with current-owner lookup, and editor Preview cleanup releases its matching global. Preflight after dropping Game: Game/VfxSystem/Graphics/GraphicsContext/Text all0, versus1/1/54/2/2 before the pagehide fix. The deliberate held-Game phase remains distinct. Pagehide regression verifies normal quit marks still save. These are preflights, not final perf or soak results.

Independent clean-context trial completed via official authoring CLI/lab, using agent-facing docs only: independent-trial/. Actual locked aim persisted while the player moved, progress advanced, normal input dodged, and contact slash was observed at victim edge. Official check/run passed. It found malformed string touch refs accepted by the checker (corrected to documented Ref objects), TTY requirement and slow lab initialization. These are recorded limitations, not new human scores or a general validation guarantee. All trial browsers closed before isolated measurements.

## Measurement fixture correction and final warning cancellation edge

Strict validation exposed the existing benchmark mover fixture's unsupported atEdge:"bounce" and missing required speedVariable. Both memory and performance fixtures now use valid wrap movement, keeping effects in view. Focused-case mutations also exposed shared hero definitions in the memory probe; every case now owns cloned definitions, with assertions that no-effect has no VFX behavior, mixed retains streak+afterimage and focused cases remain separate. Earlier original-fixture runs are excluded from final comparison, including the incomplete batched run. New script hashes and requested DPR are recorded; accelerated resource tests may use DPR0.5 to reduce software-GL pixel cost while retaining the same world data. Performance and final real-time soak use DPR1. These are container workloads, not phone or GPU-byte measurements.

A targeted source check prompted browser63, which reproduced stale reduced-motion warning tint after removing attack behavior: own flash remained0.65 s although reserved direction had cancelled. afterSteps now clears the owned warning before resetting state, and normal warning flashes also track their own returned flash. Retest57+63 passed after build. The correction changes presentation cancellation only. Baseline/current fixtures contain no attack behavior, but final measurements will be restarted on the committed corrected tree anyway.

Probe preflight with corrected owned wrap fixture: active trail1, ghosts4 and normal VFX counts; strict validation passes. Performance no-effect preflight passed. Long soak still NOT completed; do not infer completion from queued commands. Pixi8.23 GCManagedHash uses null registry entries; GCSystem.runOnHash compacts at10,000 null slots. Reload measurements record an explicit diagnostic renderer-GC sweep separately from normal observations to establish this cache behavior.

## Completed corrected matched memory cases (source3350167725236d8d60ab13c4c9e0c7cd4f3221f7)

Actual validated wrap fixtures and owned definitions, DPR0.5, readable builds. Both builds' runtimeDiff empty; before ac3f32e, final3350167. `memory/mixed.json`:100 warm-up+2000 requested effects completed on each. Graphics78→78 before,79→79 final; GraphicsContexts75→75 before,76→76 final (heap constructor counts). Renderer contexts73/74 and GL buffers24/28 stayed constant; textures warmed to16 on each. Post-GC heap delta828.5KB before,847.8KB final. Snapshot code self-size growth721.6KB before and736.4KB final, with strong roots in Pixi compiled methods/deoptimization data; this is distinguished from stable live drawing counts and modest pool growth. Do not equate snapshot/native self size directly with CDP heap deltas or claim the long real-time trend yet.

`memory/reload.json` completed0/100/500 requested effects (reload round requests3, actual counts recorded). Explicit renderer-GC sweep is separate from ordinary checkpoints. `memory/teardown.json` completed100 warm-up+1000 requests each. After dropping the deliberately held destroyed Game, baseline retains Game1/VfxSystem1/Graphics54/GraphicsContext2/Text2; final all five0. Held Game and released Game phases remain separate. This confirms lifecycle release, not a claim that arbitrary JS heap growth is a leak.

Focused-case strict validation caught a missing authored sparks shape before workload launch; added shape:dot without relaxing validation. A guard now refuses vacuous teardown assertions on minified constructor names: real-time retained-object soak must use the readable build. Remaining queue: focused matched cases,3-run production performance, readable-build1200-second rendered final soak+120-second true idle+teardown, shorter before soak, final exports/CI/report. All completed and incomplete runs are distinguished; no soak completion is claimed.
