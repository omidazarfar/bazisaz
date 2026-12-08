# D-Final — independent review packet

Engine continuation: [draft PR9](https://github.com/omidazarfar/bazisaz/pull/9), branch `codex/d-final`, targeting `claude/d-visual-effects`. Playable artifacts: [draft playtests PR11](https://github.com/omidazarfar/bazisaz-playtests/pull/11). Neither PR is merged. PR8 is also left unmerged. E, F and Audio A3 are not started.

This continuation preserves PR8's history and integrates the owner's existing human evaluation. The original implementation report is historical; this packet and the current owner questions supersede its acceptance and technical claims.

## Resulting behavior

- Essential warnings use a separate finite32-indicator reserve. Expensive decoration may be dropped while a lightweight danger cue survives. Exhausting the reserve reports unrepresented warnings honestly; it never changes attacks or damage.
- Automatic feedback is resolved per synchronous action execution. An admitted explicit effect suppresses only the same kind and target in that execution, in either ordering, before immediate host feedback. Rejected explicit replacements leave automatic feedback intact. Distinct rapid events and slash+defeat coexist; asynchronous waits/rules are separate executions.
- Sequence cancellation follows run IDs, including nested/shared children, rather than cancelling every run with the same stable label. Intentional outlive effects and already-executed bounded host one-shots retain their documented lifecycle.
- Particle/shape/pending arrays and pools have finite budgets; dead shapes release instance/definition references. Ghosts share source resources without owning them, discard invalid contexts/textures, and reset pooled references. Source redraw detaches shared graphics ghosts first. A missing trail feed or inactive owner detaches immediately; reactivation starts a fresh ribbon.
- Normal/heavy slash have a short entrance and pointed taper with contact placement. No particle-count increase was used. Custom old parts keep their prior rendering contract. Actual encounter wind-up now communicates locked direction, lunge endpoint and progress, cancelling with phase/target/behavior changes. These are visual indicators; collision/targeting is unchanged.
- Combined legacy/D reduced motion suppresses camera shake/punch and VFX hit-stop, rate-limits full-screen/local feedback and caps screen alpha at.06. Authored gameplay slowMotion remains deliberate. There is no general photosensitivity certification.
- Cosmetic VFX/camera RNG is isolated from gameplay. Audio preserves varied output using its own seed. Native pointer projection and lab bounds follow the scenery camera transform while HUD overlays remain stable.
- Player pagehide and audio-clock callbacks no longer retain destroyed Game owners; editor Preview releases its matching global. Heap-probe readiness handles are disposed so DevTools does not manufacture a false leak.

## Playable comparison

Four official self-contained exports are in PR11: `blinkstrike-vfx-designed-final/`, `blinkstrike-vfx-minimal-final/`, `vfx-showcase-final/`, `ember-blink/`. Each contains HTML, ZIP, project JSON, actual visitor screenshot and source/hash verification. Historical published directories are preserved.

Designed Final's generator asserts full nonvisual-data equality: gameplay rules, artwork and audio match historical Designed after removing only allowed VFX actions and display title. Warning source cues match existing.45/1/.5-second waits. Gunner chooses aim at firing, so it has a source cue rather than a false locked trajectory. Bomb death remains immediate. Minimal's project differs only in display title; useful automatic attack indicators come from the engine. Arbitrary custom blink meaning still needs authored effects. Showcase reproduces old preset data on the corrected renderer and labels that limitation. Ember's exact original artifact is preserved separately and its export project remains semantically equal.

Unedited contact screenshots and provenance are in [visuals](visuals/README.md). The explicitly authorized fresh-context [independent author trial](independent-trial/) used only official docs/CLI/lab from a blank game and observed locked aim, progress, normal-input dodge and contact presentation. It is an authoring trial, not independent code review or human playtest.

## Technical evidence

[Memory root causes and completed soak](MEMORY-ANALYSIS.md): matched before/after snapshots, actual strong GC-root paths, live renderer resource counts, focused workloads, reload bookkeeping, held/released teardown, completed1203.507-second churn+122.576-second true idle,12014 requests. Final idle has all six VFX active counts and warnings0; released Game/VfxSystem/Graphics/GraphicsContext/Text all0. Baseline retained Game and drawing wrappers through module/listener ownership. The heap trend reflects bounded engine pool warm-up, V8 compiled code and renderer caches; a small late drift and Pixi's globally reused batch cache remain explicit limits, rather than a claim of a universal byte-flat heap or GPU-byte cap.

[Isolated production performance](PERFORMANCE.md): three fresh runs per case, real software WebGL, fixed valid wrap fixtures, DPR1. Most practical rows are equal or better, but saturated step/draw submission p95 regresses3.0/7.1→4.1/12.5ms with more admitted effects/shape occupancy. The raw result is retained. It is not a phone FPS claim. See targeted diagnostics for attribution and limits.

[Resource ownership audit](RESOURCE-AUDIT.md), [requirement/test mapping](COVERAGE.md), [chronological implementation status](STATUS.md). The upstream research preserves all eight engines and Recast; native Effekseer-inspired declarative parts remain the chosen approach, offline authoring is assessed/unbuilt, runtime integration rejected. No new runtime dependency, copied upstream code or unlicensed sample asset.

## Regression and CI

Runtime6d164281cd6991d3762d00fbf94ed582901a202c passed [full CI48030584450](https://github.com/omidazarfar/bazisaz/actions/runs/48030584450): build plus31 test jobs, with two dispatch-only plan/bot jobs intentionally skipped. This includes the original52 VFX assertions plus new cases through63, focused27, C270 and audio63. The local monolithic npm test was interrupted during slow screenshot-heavy authoring; it is not claimed as a local pass. CI covers all29 npm-test commands plus agent/cloud-agent suites. Exact final evidence/test commit CI will be linked in PR9 after completion; an earlier green runtime is not mislabeled as that final commit.

## Owner and reviewer acceptance

The owner previously rated slash3/5 and warning clarity/timing3/5, all nine other criteria4/5, on Galaxy S23 Ultra, preferring Designed C. Verbatim: “the version C was much more better, I could not see that much difference between a and b but c was really good”. These scores remain unchanged.

[QUESTIONS-FOR-OWNER.md](../../../../QUESTIONS-FOR-OWNER.md) contains seven current questions: slash, warning clarity, warning timing, readability, balance, overall visual feel and perceived smoothness. Proposed bar: slash/clarity/timing/readability≥4/5, with no material balance/smoothness regression. Also inspect rapid ribbon reactivation and reduced-motion comfort. Automated results do not assign these scores or establish approval.

Recommendation: submit this implementation to independent technical review and owner re-evaluation; do not close D or merge until those gates are satisfied. Review hardest: finite-warning exhaustion semantics, event scope across waits, shared resource invalidation, nested/shared sequence ownership, saturated performance, and the heap/cache distinctions above. Preserve the existing B2 navigation performance debt and pre-existing touch-reference validation gap; no unrelated E work was added.


## Final export and verification checkpoint

All four official exports were rebuilt and verified from engine `10557c018f05f7a01c88628fb4c6acc82dc950ae` (runtime tree identical to6d16428). Playtests head `e1dc8e80e02e27250ef91d2d1773d05a1129e56f` is pushed to draft PR11. Source/hashes/checks are preserved in [exports/README.md](exports/README.md). Strengthened shared-child browser61 passed, final build passed, and no runtime source changed after the completed measurements/full runtime CI. Exact final evidence/test-head CI is linked and checked in PR9; the prior6d green run is not mislabeled as that final head. No merge, independent final approval or new human score is claimed.
