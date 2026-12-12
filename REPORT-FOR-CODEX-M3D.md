# M3.D — bounded gameplay evidence, review checkpoint

Implementation is in progress on `codex/m3d-bounded-exploration` from authorized main f1cbb32.
Authoritative exact source/checkpoint/test/CI receipts: [STATUS](docs/milestones/evidence/m3d/STATUS.md).
No merge, M3.E/F, Audio A3, new game or independent game-making agent.

## Human replay gate

Original `game-recording-df273625a059a7d7.json` is missing in this workspace; attachment requested. No reconstruction,
raw public upload or human replay claim. Published project SHA and current/published player identity match the
owner's metadata; [receipt](docs/milestones/evidence/m3d/human-replay-gate.json). Eleven human checkpoints and final
hash remain **unverified**. This explicit limitation does not block independent algorithmic fixture preparation.

## What to review

1. `scripts/exploration-contract.mjs`: finite JSON/objective/action/identity/budget validation; no executable data.
2. `scripts/exploration.mjs`: actual full live state, shared dispatcher, fresh-prefix execution, heuristic beam,
   seeded policies, separately replayed witnesses, conservative work accounting, bounded artifacts and cleanup.
3. Timing, recovery, invariant reproduction/minimization and M3.C proposed regression semantics. Never merge
   projected hashes, infer impossibility from exhaustion, or infer bug/fairness/fun from failed policies.
4. `scripts/gametools.mjs` and MCP/CLI integration: isolated sequential players, release validation renderer,
   one latest finite artifact, sandboxed selective retrieval/export/cancel.
5. Focused executable contracts and real fixtures, plus unchanged M3.C and standard full CI.

## Evidence available

Contract21/21, negative decisions (latest count in STATUS), official interfaces9/9 and real-player focused cases
through solver/exhaustion/recovery/timing/economy/proposed regression; final combined focused run and fullCI pending.
Deliberate defect exists only in a test fixture; corrected fixture assertion passes experimentally; no behavior-scope
repair record promoted. Historical published games are untouched. One existing Last Lamp practical exploration and
one small scripted-surrogate manual-vs-algorithmic comparison are being measured, not a full economic benchmark.

Detailed supported semantics/configuration/result contract: [exploration guide](docs/agents/exploration.md).
Targeted pinned upstream source record: [UPSTREAM](docs/milestones/evidence/m3d/UPSTREAM.md).
No source/demo art copied, dependency/service added or prior upstream benchmark repeated.

## Remaining limits / review disposition

Explicit finite action spaces, view coordinates, authored priorities; no automatic omniscient human-performance claim.
No complete temporal objective language, universal softlock proof or general restore. Independent verification is
exact within the existing projected-hash/Chromium contract, never full simulator equivalence/cross-device proof.
Provider token/cost metrics remain null. Timing variants are local tested samples, not universal windows.
Technical acceptance, actual human replay, independent review and merge are separate gates.

Carry all prior owner feedback including partial Last Lamp engagement and accepted D/E; all B2/D/profiler/E and
M3.C transition debts remain. Recommend M3.E only after review/authorization: bounded quality evidence can consume
these witnesses, never turn bot success into enjoyment or automatically promote repairs. No M3.E implemented.

## Stable implementation and local verification

Source `d21e42843f92e88f050b247c269f9dcf106b8012`, draft engine [PR15](https://github.com/omidazarfar/bazisaz/pull/15).
Full local focused suites21+12+21+9passed and build passed. Standard full CI running:
https://github.com/omidazarfar/bazisaz/actions/runs/48987860299 (not yet a success claim).
Coverage/commands and exact measured costs: [COVERAGE](docs/milestones/evidence/m3d/COVERAGE.md),
[PERFORMANCE](docs/milestones/evidence/m3d/PERFORMANCE.md). No playtests PR needed: no new public artifact.

Practical examples are committed: verified score2 witness; deliberately failing underflow fixture with original,
minimized and proposed regression; recovered suspicion; early/late timing outcomes; regeneration vs shortage
strategy; one unchanged Last Lamp short run. No fabricated production defect or verified repair knowledge.
All later changes for final CI receipts must remain evidence/report-only; source/test changes require new evidence.

## Self-review correction

After initial integration d21e428, a mocked two-instance scalar query reproduced misleading first-instance health
in selective probes. Fixed through the existing M3.C resolver; ambiguous values now unavailable/null. Objectives
were already conservative. Negative suite13/13, contract21/21 and official interfaces9/9pass. Initial source CI
is superseded by final corrected-source CI (see STATUS). No broad experiment repeated or runtime changed.
