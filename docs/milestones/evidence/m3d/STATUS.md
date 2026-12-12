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
