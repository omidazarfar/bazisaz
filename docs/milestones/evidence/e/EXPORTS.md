# E exported builds

Three new standalone exports passed the official exporter/visitor: showcase, BLINKSTRIKE B and Firefly Post. Exact receipts: exports.json. A HTML/ZIP are copied byte-for-byte from accepted Designed Final, with historical verification retained, not a new verification claim. All historical published folders remain untouched.

Actual commands used sequentially from the engine checkout (absolute checkout paths shortened here):

```
node scripts/game.mjs playtest ../bazisaz-playtests/e-showcase/project.json --out ../bazisaz-playtests/e-showcase/lab-final --script ../bazisaz-playtests/e-showcase/playtest.json
node scripts/benchmarks/export-game.mjs ../bazisaz-playtests/e-showcase/project.json ../bazisaz-playtests/e-showcase
node scripts/benchmarks/export-game.mjs ../bazisaz-playtests/e-blinkstrike-b/project.json ../bazisaz-playtests/e-blinkstrike-b --press Enter --expect-scene arena
node scripts/benchmarks/export-game.mjs ../bazisaz-playtests/e-independent/project.json ../bazisaz-playtests/e-independent
```

The first showcase render exposed a center-text authoring error; it was corrected and the10-assertion script/export rerun on the changed game. The independent original trial is preserved; only four label outline leaves were repaired by its author and strict/diff/export/view checks repeated on that presentation. No successful gameplay trial was repeated for extra evidence. Visitor startup checks are not a bot victory or human evaluation.

Local owner preview root serves only these prepared export folders, bound on configured HTTP port3000 with internal200/listener verification. The Cloud link is authenticated/personal/temporary, not publication for other people or an assertion that the owner's browser loaded it. Public deployment/merges remain owner decisions; preview was not automatically opened.
