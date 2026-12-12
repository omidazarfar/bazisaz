# M3.D targeted source adoption

Exact source hashes in upstream-sources.json. Existing eight engine references and supplementary Recast remain
unchanged; no broad survey or repeat upstream experiments. No code, assets, dependencies or model services copied.

| Reference | Actual source/test | Existing equivalent / gap | Decision and verification |
|---|---|---|---|
| Ludra37eabcbe6c08af12ff4b5e0b4fd408caa7adb8fd (MIT) | core/src/solve.ts (enter/cellKey, goTo replay/save, beam, bounded step); core/test/solve-long.test.ts independently plays winning InputScript; gameplay.test.ts | M3.C official replay, no solver/restore | Conceptual influence only: finite action expansion + stable beam ranking + fresh independent witness replay. Reject cell-key state equivalence and universal unwinnability inference. Test real terminal assertions, finite exhaustion, coincidental heuristic, same seed/work/witness. |
| Same Ludra revision | core/src/fuzz.ts (random sessions, total work, seeded generator, isStuck), world.ts canSave/save/restore | Seeded Lab exists, no policy exploration | Independent seeded random/cycle/defined/guided/inactive policies using real inputs. No world.save transfer to Planck. Ludra isStuck uses restored worlds, place keys and solve.exhausted; Bazisaz only reports suspected/recovered, never universal softlock from finite budget. Verify recovery and deliberate invariant violation separately. |
| Same | solve.ts TimingWindow/probe continuation; input.ts, assertions.ts | M3.C scheduling/assertions | Reuse own shared assertion/dispatcher, explicit action-relative timing/coordinate perturbation, sparse tested samples only. No human timing/fairness guarantee. |
| OpenGamec9bea37786af524bf3bbe802f2b67d23816fa5c0 (Apache2.0) | debug-skill/src/{validator,runner,debug-loop}.ts | F structured notes/batch, M3.B repair gate, M3.C proposed regression | Progressive context and evidence→specific assertion→repair→retest guidance retained. Do not copy model-driven loop or its weaker `verified = success OR fewer errors` rule. No provider invocation/paper reproduction. A proposed assertion fixture is not verified repair knowledge. |

Benefits expected: fewer repeated model input decisions, selected evidence instead of candidate dumps and reusable
regression proposals. Actual local response-byte/work measurements are recorded separately, never converted into
provider tokens or monetary savings. Risk: incorrect restore, lossy observation merging, unsupported input semantics,
expensive prefix replay, false softlocks or design-bug conflation. Mitigation: exact initial/build/seed identity,
no restore/dedup, finite work including verification, full live assertions, sequential contexts, negative fixtures.

Licensing: these are independent implementations of general algorithms and conceptual workflow influence, no
MIT/Apache source adaptation requiring a copied notice. Root code licences would not grant demo-art/model rights;
none imported. Defold ideas-only restriction remains. No irrelevant new Box2D/renderer/navigation research.
