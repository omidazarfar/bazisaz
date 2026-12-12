# M3.D-Final targeted technical review — implementation review checkpoint

This document is the implementer's report, not independent review. Exact implementation source c88bdd2f433cc763e037c7e89d87a58b85318a2b passed [full CI 49030111451](https://github.com/omidazarfar/bazisaz/actions/runs/49030111451):64 successful jobs,2 expected skips,0 failures. Remaining work is in [M3D-FINAL-STATUS.md](M3D-FINAL-STATUS.md). Prior full CI 49019550445 certifies c6ace64861909fe656863a681e4ce17093fc77dc, not this correction.

## A — global fatal stop and resource ownership
Confirmed with mock: after a suspected failure, disposal failure on context 4 was followed by a fifth open during minimization. Root cause: no shared fatal admission guard, and minimization ignored cleanup errors. `run` and `verify` now check a shared fatal latch; disposal and runtime errors prevent further admission. Failed disposal remains in active context accounting until confirmed closed; Engine attempts owned-browser close and reports its outcome. Tests assert exact opening counts for candidate, verification and minimization disposal failures and retained evidence. Browser/process failures remain bounded by cooperative cancellation, not a hard OS deadline.

## B — observed versus independently reproduced failure
Confirmed with mock: first reproduction diverged; second reproduced, but the suspected first artifact blocked regression creation. The first unverified incident is retained as `suspectedFailure`; `failure` and proposed regression refer to the first independently reproduced violation. Deletion minimization requires that original and the same invariant, re-executes and independently replays each accepted shrink, retaining the original. Proposals remain untrusted. Focused tests cover earlier unverified and later verified findings, no-minimize unverified, and original survival on shrinking; broader combinations remain subject to independent review.

## C — recovery classification
Confirmed with mock: a short incomplete prefix with no evidence of a trap became `suspected-softlock`. It is now `recovery-exploration`; only independently replayed success becomes `recovered`. No finite failed attempts prove a trap; no universal softlock classification is provided. Existing selected no-progress notes remain explicitly heuristic.

## D — effective timing
Confirmed: index 2 for a one-action strategy with depth3 compiled the unchanged baseline. The index must now exist in the actual strategy; no-op schedules are labelled and not counted as verified modifications. Schedule comparison includes elapsed frames, so changing a wait duration remains meaningful without input events. Existing lifecycle, coordinates and path limits apply. Sparse timing trials are not universal timing-window estimates.

## Private human recording
Official validator accepted the original; project SHA and player hash match. Exact replay returned `incompatible` before dispatch: Chromium fitted 720×1386 versus recorded 720×1384. Thus no inputs, checkpoints or final hash were compared. The fit code rounds the design width times the mount aspect ratio; CSS viewport and recorded view alone do not establish the original mount rectangle or root cause. No viewport check was disabled or recording altered. A faithful explicit layout mode would need separate correctness and resize evidence; it remains unresolved here. The owner's raw file stays private.

The B2 navigation, D VFX, profiler and isolated E diagnostic debts, M3.C transition uncertainty, projected-hash and general-restore limits, partial engagement and unproven economics remain. M3.E should consume bounded verified evidence for quality-review research only after independent review and authorization; no enjoyment or fairness claim follows from these tests.

The requested exhaustive edge-case matrix is not fully represented by dedicated tests; see STATUS for specific coverage gaps. This is an implementer review checkpoint requiring independent reviewer disposition, not a claim of independent acceptance.

## Acceptance pass — pending final verification
Two new concerns were reproduced before correction: a rejected browser shutdown was swallowed and allowed a second launch; a changed wait after a frame-zero success was reported as verified timing evidence. The proposed fixes retain unresolved ownership and gate timing evidence by actual reached input prefixes and action boundaries. See STATUS for current tests and exact revision. An explicit replay-layout implementation was not accepted because initial layout and resize/coordinate equivalence cannot be established from view dimensions alone within this pass; native replay compatibility checks remain enforced. This is implementation evidence, not an independent review.
