# M3.D durable checkpoint

Branch `codex/m3d-bounded-exploration`, base/authorization `f1cbb326d9cb8625dd3c3236580477f57abec551` (latest main fetched 2026-12-12). M3.C engine `3eeb2f8`, playtests `24b8d68` merged. D0 in progress; no solver result claimed.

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
