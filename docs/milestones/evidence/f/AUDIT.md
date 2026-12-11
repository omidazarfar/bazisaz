# F0 audit

Accepted source:7a55273ec8cf497ddc4de34a1f9226bfe61a871a, E merge66d6d34. Historical engine/game evidence remains unchanged. This audit classifies current evidence rather than reopening accepted work.

| Finding | Current classification | Reproduction / disposition |
|---|---|---|
| K3 fixed moveTo placement | Confirmed resize defect; coordinate contract/discovery friction | Strict small fixtures at360×640,390×844,844×390,1280×720. Initial responsive placement differs from raw moveTo endpoint; actual hit projection follows actual position correctly. Resize restores stale original coordinates. `layout-baseline.json`; F1 explicit design option preserves runtime default and world coordinates. |
| K4 banner covers HUD | Confirmed defect/resource bound gap | Banner intersects fixed HUD at every tested viewport;40 distinct achievements produce39 queued notices. F1 reuse C reservations with finite queue and deferral. |
| K5 individual editing | Authoring friction; bulk objects/prefabs partly already resolved | Original independent report08 and milestone table:~120 tool calls,3 generators/~20 rebuilds,~300 rules/~40 objects. Current MCP has bulk objects/prefabs and clone/validate/undo per edit; no general multi-kind atomic transaction. F3 targeted batch interface, not sandbox replacement. Historical calls/characters are not measured tokens or cost. |
| B2 navigation moving target | Measurable performance debt | Original navigation/hardening JSON plus b2-navigation-report §17. Current valid-start matched maze subset in progress. Existing field/class/grid caches and bounded schedules already implemented; preserve rectangular clearance, doors, no corner cutting/no-path behavior. Budget0.5ms is historically per manual frame, normally two internal steps. |
| D saturation | Measurable debt; old comparison confounded by admitted work | D-Final admitted more effects than earlier build. F0 matched ordinary/saturated fixtures count requested/admitted/dropped, occupancy and GL submissions. Existing warning reserve, finite pools, cosmetic RNG isolation already resolved; no speculative pooling rewrite. |
| E-Final touch/collision ownership | Already resolved/accepted | Exact before padded/nearest selection, pointer reuse, final-pose feedback and at-most-once callback admission have focused review/tests. Do not reopen absent regression. |
| E spatial shapes | Documented limitation | Conservative AABB, current-target pose rather than relative continuous moving-body TOI; finite result/callback/seen limits retained. No Planck replacement. |
| E observations | Already state-only/selective; remaining internal serialization friction | State payload bounded64KiB,2048 observations,128 PNGs,32MiB PNG budget. `observe` still calls full `getState` twice before selective projection; profile/measure in F2. Do not remove finite budgets. |
| Profiling | Partial capability / authoring friction | `Game.startProfile`, coarse phase totals, NavMeter and lab profile already exist. Missing bounded per-phase distributions/stop/selective resource view. Extend, not duplicate. |
| Quality diagnosis | Partial capability | Rule-stage intelligence, callback diagnostics, onboarding checks exist. Group high-value actionable notes; heuristics cannot prove fun or reachability. |
| Audio A3 | Deferred feature by explicit owner decision | No F implementation. Preserve descriptive audio mean3.2/10 without inventing remediation acceptance. |
| Complete economic benchmark | Deferred M3 proposal | F only exploratory one run/method where comparable, quality pending actual human feedback. Exact provider usage/billed costs may be unavailable. |

## Reproduction

`npm run build` at accepted main; `BASELINE=1 OUT=/workspace/work/f0-layout.json node scripts/f-layout.smoke.mjs`. Saved raw result:layout-baseline.json.

Performance fixture preflight: `node scripts/benchmarks/f-performance.mjs --cases nav10,vfxOrdinary --warm 10 --frames 20 --runs 1 --out /workspace/work/f0-preflight.json`. Strict validation caught an initial VFX fixture screen/world mismatch before measurement; corrected fixture record:performance-preflight.json. Full subset command/status in STATUS.md. Production source may be edited during measurement, but compiled baseline bytes remain unchanged until completion; verify player hash against the immutable accepted-main copy.

## Historical owner evidence preserved

Needle Run3/100; improved Needle Run13.5/100; original BLINKSTRIKE48/100; audio-designed BLINKSTRIKE descriptive audio mean3.2/10. Spark Courier C2 six criteria4/5; D-Final seven4/5; E nine4/5 (mean4.0/5). D/E device Galaxy S23 Ultra. Owner enjoyed Designed Final and Ember Blink; also Firefly Post and its idea. No significant E A/B control difference, no comparative winner, no inferred ratings and no controlled trend across different questionnaires. D/E human acceptance is complete.
