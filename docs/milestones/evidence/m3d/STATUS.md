# M3.D durable checkpoint

Branch `codex/m3d-bounded-exploration`, base/authorization `f1cbb326d9cb8625dd3c3236580477f57abec551` (latest main fetched 2026-12-12). M3.C engine `3eeb2f8`, playtests `24b8d68` merged. Implementation complete; final fullCI passed. Historical chronological entries below are superseded by this current summary.

**Current source:** `c6ace64861909fe656863a681e4ce17093fc77dc`; draft [PR15](https://github.com/omidazarfar/bazisaz/pull/15). [Final standard CI49019550445](https://github.com/omidazarfar/bazisaz/actions/runs/49019550445) **success:64successful jobs,2expected skips,0failures**. [Per-job receipt](ci-final.json). No source changes planned. Evidence/report-only seal reuses this exact tested source. Next: independent review and original human recording attachment; no automatic merge. Human replay remains blocked: original JSON absent. No merge/M3.E/F/Audio A3.


## Checkpoint disposition at final source

| Checkpoint | Disposition | Evidence / limit |
|---|---|---|
| D0 | Audit complete; human replay blocked | Original recording missing; public identities recovered, zero human checkpoints compared. |
| D1/D2 | Implemented/tested | Strict exploration contract, explicit objectives/action space/initial state/work bounds;22contract checks. |
| D3 | Implemented/tested | Actual-player beam search, independently verified score2 witness; no projected-state dedup/restore. |
| D4 | Implemented/tested | Seeded policies, separately reproduced fixture assertion failure, bounded minimization, suspected/recovered cases. |
| D5 | Implemented/tested | Sparse timing/coordinate/duration/omission variants; no universal timing window claim. |
| D6 | Implemented/tested with limited practical horizon | Generic resources/pressure/strategy; Last Lamp2×804frames, wave1 only. |
| D7 | Implemented/tested | M3.C proposal export; proposed/untrusted, no repair knowledge promotion. |
| D8 | Measured, qualified | Fresh prefixes only; bounded sequential contexts; scripted-surrogate efficiency comparison, provider usage/cost null. |
| D9 | FullCI passed; independent review pending | Sourcec6ace64861909fe656863a681e4ce17093fc77dc; run49019550445:64success/2expected skips/0failures. |

Reproduction commands and requirement coverage: [COVERAGE.md](COVERAGE.md). Workload/measurement limits:
[PERFORMANCE.md](PERFORMANCE.md). Do not rerun valid measurements solely to accumulate evidence.
The following sections preserve the chronological implementation history; later authoritative entries supersede
older pending/final labels.

## D0 — audit and human replay entry gate
- Scope: recover accepted infrastructure and original human recording; preserve all historical evidence.
- Searched workspace and temporary file inventory for `df273625a059a7d7` / `game-recording`; original file absent. Requested explicit attachment. **Human replay blocked, not verified**; metadata is not a recording and will not be reconstructed. Raw human file must remain private unless publication explicitly authorized.
- M3.C official replay, assertion evaluator, shared input dispatcher and isolated `Engine.replay` opener recovered. Projected hashes omit timers/closures/physics state and must never be branch dedup keys.
- Decision: replay every branch from frame zero in one sequential browser context at a time; no snapshot/restore. Successful candidates require a separately opened official replay with every checkpoint/final hash and objective assertion confirmed.
- All prior human evaluations and B2/D/profiler/E/intermittent-transition debts preserved. No new game/trial, no M3.E/F, Audio A3 or merge.
- Tests: recovery/read-only audit only; no implementation test pass claimed.
- Next: bounded exploration request contract and execution adapter; focused preflight before experiments. Resume this file after interruption.

## D1/D2 — contract foundation (source checkpoint)
- D0 committed `5616c5d`; original human recording still absent.
- Implemented strict96KiB/plain-JSON request, approved M3.C assertion paths, finite budgets, explicit initial seed/storage/viewport, bounded official input normalization and stable action sequence compilation. No executable expressions or projected-state dedup.
- Focused Node contract suite `node scripts/m3d-unit.smoke.mjs`:21/21 passed. `npm run build`:passed (accepted player remains hash0ab3b843dd84b3; Node-only implementation so far).
- First browser preflight interrupted at actual wall budget; no solved claim. Second small preflight showed~0.76–1.43s context startup, no runtime errors; unsuccessful early taps exposed the existing scene-start tap grace in the fixture, not an engine input defect. Corrected fixture waits through normal inputs; no game/runtime bypass. Browser correctness suite in progress, not yet passed.
- Next: finish D3–D7 actual-runtime implementation and focused browser verification; record exact costs and official interface tests. No fullCI launched yet.

## D0 published identity preparation
Recovered playtests main `24b8d68` in a detached read-only source worktree. Last Lamp project SHA exactly matches owner metadata and current accepted player hash is0ab3b843dd84b3 (also embedded in published recording HTML). Receipt `human-replay-gate.json`. Original human JSON still missing; zero human checkpoints/final hashes compared. No raw human recording published.

## D3–D7 shared execution implementation
Actual player prefix execution, heuristic beam search (no hash dedup), seeded policy runs including guided lookahead,
separately verified M3.C witnesses, conservative suspected/recovered investigation, local timing perturbation,
selective resource/pressure samples, independently replayed assertion violations, bounded deletion minimization and
M3.C proposed regressions implemented. Shared execution/limits make these one coherent source group; no restore.
Focused contract21/21 and negative decision10/10 pass. Browser cases through timing/economy pass; tail5/5 covers
policy/guided/multi-pointer transition/retry/divergence/cleanup. Full combined suite not yet claimed (fixture corrections
preserved in final report). MCP/CLI integration in progress. Original human replay remains blocked.
Next: complete official interface tests, one bounded existing-game run, one qualified efficiency comparison, final
combined focused checks/build, then standard fullCI on stable source. No additional games/agents/benchmarks/soaks.

## D8 — bounded measurement checkpoint
- Source group d1c65da plus final hardening in working tree (no runtime/player change).
- Full current real-player suite21/21 passed, contract21/21, negative decisions12/12. Final official interface repeat9/9 passed. Build passed. Focused scripts are registered in standard fullCI; not yet launched.
- Last Lamp only:1608frames/2policy episodes,804frames each,1peak/0remaining contexts,27.68s wall. Correct fitted-screen point from real frame24 preflight; first missed-title run retained as invalid gameplay evidence. Inactive score0/lives2/oil6, repeated ability score3/lives3/oil5 at the tested end. No victory found/attempted beyond this short horizon; no fairness conclusion. Declared oil and lives, not generic enemy/player classification, establish these facts.
- Owner metadata CSS411x791 gives view720x1386 here, while reviewer metadata says720x1384. Preliminary environment/viewport compatibility concern only; missing original file prevents actual human replay diagnosis. No hashes/identities edited.
- One scripted-surrogate comparison: manual official Lab8operations/4state observations/72frames/score2/6421raw bytes; algorithmic1request/410simulated frames/49verification frames/1995raw summary bytes/verified score2. Cold manual setup vs warm algorithmic setup differ;30.09s vs9.66s descriptive total only. Model calls/tokens/cost unavailable/null except zero model calls inside algorithm. No economic superiority claim.
- Receipts: fixture-results/performance/efficiency/last-lamp JSONs and selected official witness/failure/minimized/proposal artifacts. No human raw recording or new public game.
- Next: final source commit + draft engine PR + standard fullCI once; record actual conclusions. Preserve incomplete runs/fixture corrections in report. No repeated broad benchmark/soak.

## D9 — stable source preparation
All four M3.D focused suites complete locally:21contract +12negative +21actual-player +9official-interface checks.
`npm run build` passed; `git diff --check` and CI scope guard self-test pass. No runtime/player source changed from
accepted M3.C. Standard fullCI on the next implementation commit is the final integration gate; do not infer pass
until job conclusions recorded here. Draft engine PR pending. Existing public games unchanged; no playtests PR needed.

## Focused self-review correction after initial integration source
Confirmed before production change: selected `object.mob.health` with2living instances reported first health3 as
available because the scalar inspector used an `exists` assertion (existence is valid but a scalar identity is
ambiguous). Terminal objectives already used comparison assertions and were correct. Correction uses the same
M3.C scalar comparison resolver for selected values, returning null/unavailable with ambiguity reason; no runtime
or M3.C contract change. Before/after regression in m3d-negative:12passed +1failed →13/13passed. Official MCP/CLI
suite9/9passed again; contract21/21passed. Prior single-instance resource/efficiency observations remain valid and
are not repeated. Initial fullCI48987860299 on d21e428 had57success/2expected skips/7pending at correction; no
failures observed. It is superseded, not final-source evidence. New stable correction commit requires fullCI.

## Exact final-source CI in progress (resume here)
Final corrected source **9653279fadec9786c445e799eb546c536458a989**, draft engine PR15
https://github.com/omidazarfar/bazisaz/pull/15 . Standard fullCI **48988461039**:
https://github.com/omidazarfar/bazisaz/actions/runs/48988461039 . Last observed58successful/2expected skips/6running,
zero failures. Do not restart or blindly rerun; inspect these exact job conclusions. All4M3D suites and M3.C replay
have passed in this run. Initial d21e428 run48987860299 completed58success/6cancelled/2expected skips because the
new correction source superseded it; no failures. Next: finish CI, capture all per-job receipt, seal evidence/report
only, update PR body, stop for independent review. Missing original human recording remains explicit. No merge.

## Bounded scalar-preview correction (confirmed before change)
A selected10000-character text was returned in full before the aggregate result-size guard. This could amplify
intermediate observation payloads. Reproduced by new explicit mock test (13pass/1fail). Scalar text previews in
per-frame probes/assertion details are now capped200chars+ellipsis and flagged; full-state assertion outcomes and
hashes remain computed before compaction. Replay assertion previews are compacted too. Collection length/field
count now capped4096 before traversal, including sparse host arrays, alongside existing byte/node/depth limits.
Focused results22/22contract,14/14negative decisions,9/9official interfaces pass. No shipping runtime or historic
recording change, no repeated valid gameplay/performance experiments. Source9653279 CI was62success/2expected
skips/2pending at this correction, no failures; final corrected source must have its own fullCI receipt.

## Current final source — resume this CI, do not restart
**90a49aa376fb37e3e5d2b9ad6b03a49a8038c57b**, draftPR15, full standardCI **48991203751**
https://github.com/omidazarfar/bazisaz/actions/runs/48991203751 . Running, not yet claimed success. All implementation
is committed/pushed; only final CI/evidence/report sealing remains.22contract/14negative/9MCP-CLI focused checks
pass;21actual-player checks passed locally and in prior integration CI. No further source/feature experiment planned.
Next: observe every job conclusion, diagnose any actual failure rather than blindly retrying; capture per-job receipt,
update report+PR, commit evidence-only seal, stop at independent-review gate. Raw human recording still absent.

## Final cleanup-admission correction
Strengthened existing cleanup-failure regression reproduced2context attempts: verification was admitted after a
candidate disposal failed. Runs already returned error eventually, but admission must stop immediately. Now a
failed disposal changes the candidate to error before witness verification, verification disposal failure stops
later policy episodes, and the official Engine escalates to its owned browser teardown. Focused22contract,
15negative decisions (candidate and verification failure paths),9official interface checks pass. No runtime/game
change or replay experiment repeated. This is the last source correction; finalize its standardCI and report.

## FINAL implementation source (supersedes earlier pending rows)
**3f3d48ef779134242558e94a9a47e16a9c65d3d4**. Standard fullCI **48991883045**:
https://github.com/omidazarfar/bazisaz/actions/runs/48991883045 . Draft engine PR15, not merged. Source frozen;
22contract/15negative/9MCP-CLI focused checks passed;21real-player checks passed locally and in earlier CI.
Only observe this final CI, capture conclusions, seal evidence/report and update PR. No more feature/research/game
experiments. Human replay remains blocked by original file absence. If interrupted, resume this exact run rather
than restarting any checkpoint or repeating valid experiments.

## Final integration failure investigated — M3.C negative fixture
Run48991883045/source3f3d48e failed m3c-replay at line130: changed input returned matched instead of asserted
diverged. This is **not** the previously monitored transition/again failure. CI uploaded no recording because
its fixture wrote test-results while the uploader retains test-output; exact first-event timing in that CI run
is unavailable. Do not label it a historical flake or claim a recorder production defect.
Confirmed fixture design issue: mutating an arbitrary first touch has no guaranteed gameplay consequence.
Actual-engine minimal reproduction changes an ignored frame0 tap and correctly remains matched (receipt
ignored-input-repro.json). Original targeted local test passed, not an exact reproduction of the lost CI timing.
Corrected synthetic recorder fixture: wait24committed frames, perform one held/consumed native drag, assert actual
hero displacement>10px, retain it through a checkpoint, then mutate that entire balanced lifecycle. The expected
diverged assertion is unchanged; added preflight assertions and bounded committed-frame waits strengthen it.
Synthetic diagnostics now copied to test-output for CI; no owner recording or runtime code changed. Targeted case
passed, full m3c-replay15/15passed (including native transition and3× replays); logs/first-gesture receipt retained.
Tracked historical test-results artifacts were restored after the run. All M3.D source features remain as3f3d48e;
next source commit includes this fixture correction and needs standard fullCI. Do not blindly retry old workflow.

## FINAL source after CI fixture correction — authoritative resume
Source **49ffd683299680ecdc9c0108e5b472d946066e21**, draft engine PR15. Standard fullCI **48993344734**:
https://github.com/omidazarfar/bazisaz/actions/runs/48993344734 . Pending/running, not success. Source frozen;
22contract/15negative/21actual-player/9MCP-CLI focused checks and corrected M3.C replay15/15passed. No further
implementation/experiment planned. Observe this exact run, diagnose actual failures without blind retries, capture
all per-job conclusions, seal evidence/report only, update PR and STOP for review. Original human recording absent.

## Final legacy smoke failure — confirmed startup-read race
Run48993344734/source49ffd68 completed63success/1failure(smoke)/2expected skips. Four Lab40 assertions read
entirely initial state (lvl.3/total/read/c1/c2/c3 all0; lists unchanged). This is a newly observed failure, not labelled
historical/harmless. Actual-engine controlled reproduction using the exact Lab40 fixture under manual clock reads
the identical initial values before frame1; one official committed frame passes all four original assertions.
Receipt lab40-startup-repro.json (player0ab3b843dd84b3, exact old smoke source hash). Production runtime is unchanged.
Scoped fixture correction: await Game.time>=1/60 after loaded, with an added precondition check before reading.
No desired-result wait/retried actions or weakened assertions. Exact normal automatic-clock Lab40 block passes8/8
(first-frame, all4original cases, no-error and2validator negatives); log lab40-focused-after.txt. Source correction
is test synchronization only. Next source commit gets standard fullCI; preserve this failure receipt and stop blind
reruns. All other63jobs, including M3D and corrected M3C replay, passed on49ffd68.

## AUTHORITATIVE current source and CI after Lab40 correction
Source **c6ace64861909fe656863a681e4ce17093fc77dc**, draft engine PR15, standard fullCI **49019550445**
https://github.com/omidazarfar/bazisaz/actions/runs/49019550445 . Queued/running, not success. Source frozen;
M3D22contract/15negative/21actual-player/9MCP-CLI, corrected M3C15/15, exact Lab40 block8/8passed focused.
Previous49ffd68 fullCI63success/1smoke failure/2expected skips; the startup race is reproduced and fixed with a
frame precondition, all original assertions intact. No more source work/experiments planned. Resume this run,
record final per-job conclusions, seal evidence/report only, update PR, stop at independent-review checkpoint.
Original human recording still absent; do not reconstruct or publish it. No merge/M3.E/F/Audio A3.

## FINAL REVIEW CHECKPOINT — authoritative outcome

Source **c6ace64861909fe656863a681e4ce17093fc77dc** passed the standard full workflow
[49019550445](https://github.com/omidazarfar/bazisaz/actions/runs/49019550445): **64successful jobs,2expected skips,
0failed/cancelled jobs**. All66job receipts captured in [ci-final.json](ci-final.json); bot plan/matrix are the two
expected skips. All4M3D suites, M3.C replay, smoke, navigation and encounter lifecycle passed. No source changes
after this result; the final documentation/evidence seal is scope-guard eligible and does not require repeating CI.

Draft [engine PR15](https://github.com/omidazarfar/bazisaz/pull/15) remains unmerged. Report is
[REPORT-FOR-CODEX-M3D.md](../../../../REPORT-FOR-CODEX-M3D.md). Historical game/export/playtests source is unchanged;
no playtests PR needed. Earlier partial/failing CI evidence remains intact; no assertion weakened or failure hidden.

**Exact next action:** independent technical review, then owner disposition. Original
`game-recording-df273625a059a7d7.json` must be privately attached before official human replay verification;
validate unchanged identities and compare all11checkpoints/final/input coverage. Zero human checkpoints compared
so far. Do not reconstruct the recording, merge automatically, start M3.E/F or deferred Audio A3, or rerun valid
measurements. M3.E recommendation only: use bounded verified witnesses as evidence, not universal quality claims.

## M3.D-Final continuation
Original human recording supplied privately; exact replay returned incompatible at view-size check before input/checkpoint execution. Four independent review concerns reproduced and targeted corrections under focused verification. See [M3D-FINAL-STATUS.md](M3D-FINAL-STATUS.md) for latest exact status; previous M3.D final-CI receipt does not certify changed implementation. No automatic merge.
