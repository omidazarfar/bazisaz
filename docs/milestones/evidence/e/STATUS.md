# Current continuation — E-Final

Human E acceptance is complete (bd34ada): all9 ratings4/5, Galaxy S23 Ultra, mean4.0/5; no noticeable A/B difference, gameplay enjoyed, positive Firefly Post/idea feedback. Playtests PR12 merged f7e0e52. Do not repeat the questionnaire, redesign assistance or infer a winner.

Four independent-review areas were reproduced and hardened at **cedc3a2b2d1172db0241ab3d206a1399b5d83c70**. Single standard CI48318958705 passed40 jobs with2 expected skips and0 failures at integration head3e9ba24. Technical merge-readiness recommendation, current commands, exact receipt and next action: **[E-Final STATUS](e-final/STATUS.md)** and [REVIEW](e-final/REVIEW.md). Focused24/24 plus input28/collision16/controls6/spatial9/Lab25/C48+49/D27+63 passed. All published builds and historical evidence are intact; no new export or human test required. No merge/F/A3/M3 or new broad cycle.

---

## Historical E checkpoint at99eb123 (old pending-gate language below is historical)

# Increment E — durable review checkpoint

Final implementation/tooling/CI source: **d1d0a1b415496aa11859cd0bd9ab1205963f4aba**. Engine draft [PR10](https://github.com/omidazarfar/bazisaz/pull/10), playtests draft [PR12](https://github.com/omidazarfar/bazisaz-playtests/pull/12). CI guard source01399fb/f7fcbe0 compares synchronize before/after SHAs and applies concurrency only to scheduled heavy jobs; source/guide/test/workflow changes always run full CI. Evidence-only runs do not cancel the active source run. The earlier paths-ignore attempt was ineffective for cumulative PR diffs; interrupted runs are not passed. No merge, E human ratings or independent implementation approval. Stop at E review; no F, Audio A3, Planck replacement or full economic benchmark platform.

## Current gate

Standard full [CI run48285274348](https://github.com/omidazarfar/bazisaz/actions/runs/48285274348) **passed:39 successful jobs,2 expected skips,0 failures** at exact **d1d0a1b415496aa11859cd0bd9ab1205963f4aba**. Exact job list, timestamps and conclusions: [ci-final.json](ci-final.json); repaired audio63/63 and recipes56/56: fixture-repair-ci.json. Subsequent commits contain E reports/evidence only; implementation is unchanged. Earlier failed runs remain in ci-final-attempt-1.json/ci-final-attempt-2.json with reproduced causes and fixes.

Stop at E review. Independent engine-code review, actual-device owner ratings and explicit owner merge approval remain pending. No PR merged; no F or Audio A3 started.

## Completed implementation checkpoints

| Checkpoint | Commit / evidence | State |
|---|---|---|
| E0 | a131cbd7f1a3b82ce7c5d94e2023e513bc800d5a; AUDIT.md/baseline.json | Baseline b18b9a2; actual repros before changes |
| E1 | a7663c47c9513b7688182bf2343a70529282ddf4; full CI20f274f/run48107615417 | Touch/pointer/gates;34 CI successes,2 expected skips |
| E2 | e30e7bfec9fe92f8c51e3f93865f369f6daf6b6a; full CIa5ae44f/run48115461788 | Swept queries/hits/overlap;36 successes,2 skips |
| E3 | b76decf7cbe2a8823358db851b33c81d998deac2; E3.md | Lab/observations/diagnostics/scripts; focused tests pass. CI found real catalogue/provenance/MCP-schema issues, fixed in E4; cancelled/superseded, not green |
| E4 | f7de961, d27b087, e55e206, finald1d0a1b | Ownership/availability and authoring integration, verified artifacts/one independent trial complete; full CI passed atd1d0a1b; independent code review/owner ratings pending |

Implemented: CSS-only touch padding/minimum and stable bounded nearest policy; declarative pointer snapshots/lifecycle; indexed conservative queries, opt-in sweeps/casts/explicit hit and overlap lifecycle; deterministic Lab gestures/concurrent pointers; state-only/selective object values; bounded rule/gameplay diagnostics and non-TTY scripts. All official schema/validator/catalogue/MCP/CLI/editor/recipes/Persian docs updated. Named inputs/global touch profiles deferred; existing controllers/prefabs suffice.

Focused evidence:28 input assertions,3 editor,9 spatial units,16 collision scenarios,6 controls/ownership scenarios,25 Lab checks,44 unchanged legacy Lab checks, three new recipes functionally passed through official tools. Before/after defects retained. See COVERAGE.md/E2.md/E3.md/E4-INTEGRATION.md; CI is the final compatibility gate, not inferred from launched commands.

## Artifacts and independent trial

Playtests source **6dcda8a36c9a186267e1e13039b6c98209cbdb54**, PR12. New three-tab e-showcase (10 non-TTY script assertions/80 frames), e-blinkstrike-b (minimal touch changes, Enter→arena verified), e-independent (Firefly Post) exports passed standalone/hash/clock/error/external-request checks. Exact receipts: exports.json/EXPORTS.md and each verification.json. Export runtime build revision is d27b087; later changes were the authored showcase generator and Node selected-health reporting, not bundled frontend runtime changes. A is byte-identical historical accepted HTML/ZIP, original folder untouched. Do not claim a new A test or perfect engine-version isolation.

One fresh-context author used only official docs/catalogue/recipes/CLI/Lab, no runtime source or prescribed field names. One continuous700-frame run verified cancel, wall clip, loss, authored retry and win,162 inputs,6 observations/2 PNGs. Exact successful trial source f3bf08e… is preserved; same-author presentation revision f220df39… changes four outline leaves only, parent strict/export/view checks passed. No second trial/run for more evidence. Initial usage-limit startup produced no work; same agent resumed. Trial is not independent engine-code review or human satisfaction.

Personal authenticated HTTP preview prepared on configured3000 and internally verified; no user tab automatically opened or public draft game deployment. Root contains only prepared export links. Actual-device review link is offered in chat; other reviewers use PR exports. Preview server is intentionally running, not a retained browser session.

## Resource/productivity evidence and limits

Query10/100/300 Node/headless batches and short Lab/owner churn probes completed. e3-lab-benchmark.json identifies its measured E3 working-tree bytes: screenshot398ms mean, state4.30ms, selected2.92ms, no PNG for lightweight modes. Short720-frame/5760-cast post-GC heap approaches6.79MB; custom churn cached roots836→4 for4 live actors. No new20-minute rendered soak justified. Headless measurements are not phone/GPU/FPS evidence. AUTHORING-PRODUCTIVITY.md records real operations/bytes, no invented tokens/billing savings; future controlled cost/quality methodology only.

Conservative AABB/current target pose, not exact arbitrary/rotational/moving-target TOI. Physics.bullet for native Planck bodies; query filters separate. Results/seen IDs64 per motion, callbacks128/recent32, overlap1024 numeric pairs/rule-owner; runtime pointers10/events128/capture tables512. Lab2048 total observations,128 PNG/32MiB,64KiB payload, latest256 or8MiB observation history,4096 inputs,36000 frames/1800call,16 runs. Long-lived piercing ownership can exhaust its explicit total target budget. Rule aggregates256/conventional role sampling; some diagnostics remain string-based. Full contracts in agent guides.

## Reproduction and next action

```
npm run build
node scripts/e-input.smoke.mjs
node scripts/e-editor.smoke.mjs
node scripts/e-spatial-unit.smoke.mjs
node scripts/e-collision.smoke.mjs
node scripts/e-controls.smoke.mjs
node scripts/e-playtest.smoke.mjs
node scripts/playtest.smoke.mjs
RECIPES=e-mobile-selection,e-swept-projectile,e-gesture-overlap node scripts/learning.smoke.mjs
```

Run browsers sequentially. Original E0 script only on the E0 runtime, not as latest-head acceptance. Export/script commands are in EXPORTS.md. Already-valid experiments need not be repeated. Standard CI matrix covers npm test plus existing CI-only suites. Preserve failed/superseded results rather than relabelling them historical flakes.

Next: independent implementation review and owner nine-question checklist/device/preference, then an explicit owner merge decision. Final source full CI is passed; evidence-only follow-up diffs vsd1d0a1b are verified separately. Do not restart E or repeat valid experiments. Owner D acceptance remains seven4/5 ratings, Galaxy S23 Ultra, both games enjoyed, arbitrary selection/no winner. C/D ownership findings, B2 navigation and D saturation performance debts, eight upstream repos/Recast, deferred A3 and future Agent Efficiency proposal remain intact.

### Final CI compatibility repair

Run48162935990 completed with38 successes,2 expected skips and one real failure in navigation scenario L: default Lab observations converted absent guard/attack/nav properties to null. Gameplay navigation assertions A–K passed; this was an E observation contract regression, not a historical flake. Restore undefined/omitted optional default fields; selective unavailable values retain their documented null/status representation. Existing navigation assertion unchanged. Focused `ONLY=L node scripts/navigation.smoke.mjs` passes1 scenario; `node scripts/e-playtest.smoke.mjs` passes25 checks including a new omission regression assertion. Receipts: ci-final-attempt-1.json, navigation-legacy-compat.log, lab-final-compat.log. At that checkpoint, a new standard full CI was required; final run48285274348 later passed the repaired source.

### Final fixture investigation (run48168229969)

Full CI found two fixture failures, retained rather than called green. The new autonomous swept recipe damages before user activation, so responsive feedback can log a Chromium blocked-vibration error. Set meta.feedback:null explicitly in that collision-only recipe, retaining hit/damage/error assertions and all production feedback behavior. Official focused recipe test14/14 passes; one intermediate changes-vs-meta authoring error was caught and corrected, log preserved.

The unchanged UI gain test compared two independently randomized short click waveforms. A24-pair official audioProbe reproduction produced a5.60dB difference once, outside the original6.02±0.3 tolerance; source/probe/test blob hashes match accepted main (audio-ci-investigation.json). Correct the measurement fixture to a deterministic coin waveform on the same UI channel, retain the tolerance and add the quarter-volume12.04dB assertion. Built-in click signal coverage remains. No production audio change or Audio A3 work. Final run48285274348 subsequently passed both fixture repairs; run48168229969 remains failed and was not retried as an alternative to testing repaired source.

Focused deterministic UI gain probe:24/24 pairs passed;6.02dB half,12.05dB quarter (rounded measurements), tolerance unchanged. The local monolithic audio run was deliberately stopped incomplete before its measurement section; owned browser processes closed. Its partial log is not a pass. Full strengthened audio coverage subsequently passed63/63 in final CI. Exact reproduction: `node docs/milestones/evidence/e/audio-noise-probe.mjs /tmp/e-audio-noise.json` (statistical diagnosis, not expected all-green); focused deterministic receipt audio-deterministic-probe.json.
