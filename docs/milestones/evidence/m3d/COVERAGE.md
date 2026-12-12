# M3.D requirement → executable evidence

Final implementation source:c6ace64861909fe656863a681e4ce17093fc77dc; authoritative CI receipt in STATUS. Local focused results below;
standard full CI conclusion is recorded in STATUS/ci-final.json only after completion.

| Area | Executable coverage | Result / limit |
|---|---|---|
| Human session | human-replay-gate.json, matching public project/player, coordinate-preflight | Original JSON missing; zero human checks/final compared. View-height concern explicit. |
| Contract/security | m3d-unit.smoke |22/22: approved objective paths, malformed/unknown/executable input refusal, nonfinite/bounds/seed/depth/work, prototypes, exact pointer lifecycle, multi-pointer/cancel, timing compilation. |
| Truthful negatives | m3d-negative.smoke |15/15 mock decision tests (includes selected-value ambiguity): wrong initialized seed/player/project/storage, divergence, heuristic≠objective, execution/page errors, verification cancellation, unsupported inputs, deterministic seeded inputs/work, failed cleanup, wholly invalid policies. Mock is never real-game evidence. |
| Actual solver | m3d.smoke |21/21 full local combined: real score2 witness and separate replay, repeated fixed-work witness equality, budget exhaustion and action-space unreachable, absent verification budget, cancellation, ambiguity. |
| State equivalence | actual delayed-action fixture in m3d.smoke | Deferred score after wait still solved/replayed; equal projected observations are not merged. No snapshot copied/restored. |
| Fuzz/reproduction | actual deliberate resource fixture | Declared underflow violated; exact separate replay reproduces; original+minimized retained; proposed regression fails before and passes experimental corrected fixture. No production game made defective; no repair record promoted. |
| Recovery | prefix wait + explicit alternate/wait/tap recovery | Suspicion becomes recovered through independently verified inputs. No universal softlock proof. |
| Timing | sparse scheduling/coordinate/omission variants + timing-sensitive fixture | Earlier offset−10 fails, later+10 separately verifies; no exact universal window/fairness claim. |
| Strategy/economy/pressure | correct resource fixture | Regeneration strategy verified; rapid shortage refused and counted. Samples show declared pressure1→3. No automatic design correction. |
| Input/lifecycle | existing M3.C transitionFixture via exploration | Concurrent pointers, move, cancel, release, win transition, saved best, retry and exact independent replay. |
| Existing game | m3d-existing-game.mjs + last-lamp.json | One accepted game, two804frame episodes. Actual title projection preflight; selected oil/lives/score. No full win or human-session claim. |
| Efficiency | m3d-efficiency.mjs + efficiency.json | One scripted-surrogate manual arm vs algorithmic arm; actual operations/bytes/work; provider metrics null, setup/verification differences explicit. |
| Official tools | m3d-interfaces.smoke |9/9: discovery/guide, MCP independently replayed witness, sandbox recording export, traversal/symlink refusal, structured request errors, cooperative cancel, nonTTY CLI + artifacts. |
| Resource/cost | context counters, performance.json, byte bounds | One peak/zero active contexts after successful probes; conservative charged frames include verifications; no measured JS/GPU heap/phoneFPS or long soak. |
| Compatibility | standard fullCI includes unchanged M3.C/A–F suites | Source tests/workflow registered. Runtime/player source unchanged; historical exports unmodified. Final CI receipt required. |

## Exact reproduction commands

```sh
npm run build
node scripts/m3d-unit.smoke.mjs
node scripts/m3d-negative.smoke.mjs
node scripts/m3d.smoke.mjs
node scripts/m3d-interfaces.smoke.mjs
node scripts/m3d-efficiency.mjs
node scripts/m3d-existing-game.mjs /path/to/accepted/playtests/m3c-last-lamp-recording/project.json
```

Run browser commands sequentially. Last two measurements already valid; do not repeat solely for evidence.
The accepted game source is playtests24b8d68 and its hash is recorded; do not replace it with a reauthored game.
`M3D_TAIL=1` is a local debug shortcut requiring ignored partial test-output receipts; final CI uses full default
suite and never relies on that shortcut. Standard workflow is `.github/workflows/test.yml`.

M3.D-Final targeted correction coverage and its current status are tracked in [M3D-FINAL-STATUS.md](M3D-FINAL-STATUS.md); the prior successful CI above applies to c6ace64, not subsequent implementation changes. The supplied human recording was validated but exact replay stopped at the viewport mismatch before inputs and checkpoints.
