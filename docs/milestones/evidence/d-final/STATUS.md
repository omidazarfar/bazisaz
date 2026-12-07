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
