# D-Final isolated performance

Before: ac3f32e1365f66f2312a15ca8168bd1e90e42e39. Corrected runtime:6d164281cd6991d3762d00fbf94ed582901a202c. Empty runtimeDiff on both; build and benchmark hashes are recorded in before.json/final.json. Production builds, headless Chromium/software GL,360×640,DPR1. Each case has three fresh-page runs,120 warm-up frames and300 measured manual frames (five simulation seconds), with presentation opportunities every10 frames. The cases ran sequentially without other browser tests or exports.

Times are JS game-step and render-submission durations excluding RAF pacing. They are neither end-to-end GPU frame times nor phone FPS. The table gives the median of three per-run p95 values, milliseconds, before / corrected.

|Case|Step p95|Draw submission p95|
|---|---:|---:|
|none|3.3 / 0.9|1.5 / 1.4|
|old-burst|4.4 / 3.8|5.0 / 2.6|
|hits-10|4.7 / 1.4|4.8 / 1.8|
|mixed-20|2.6 / 2.2|4.0 / 2.9|
|saturate|3.0 / 4.1|7.1 / 12.5|
|ribbons-24|5.5 / 5.6|5.4 / 5.7|
|light-mixed-20|2.9 / 2.3|4.9 / 4.7|

Most practical cases improve or stay close in this sample. Deliberate saturation regresses: step p95 3.0→4.1ms and draw submission7.1→12.5ms. Individual step p95 runs are2.8/3.0/3.0 before and4.1/3.3/5.5 corrected; draw7.1/10.2/5.5 before and13.8/8.0/12.5 corrected. This is recorded as a regression, not averaged away or called a phone smoothness result.

The corrected saturated run starts330 effects in every run versus316–318 before. It ends at64 effects,480 particles and48 shapes; baseline shape occupancy varies39/44/48. Immediate dead-slot reclamation increases useful admitted work; the corrected cosmetic PRNG is repeatable whereas baseline uses gameplay Math.random. Equal budgets therefore do not imply equal rendered work. This explains a workload difference, not a complete attribution of every timing difference. Targeted CPU diagnostics follow; practical raw results remain authoritative and are not replaced with a chosen seed.

## Targeted CPU profile: no speculative runtime rewrite

`cpu-before.json` / `cpu-final.json` and their raw `.cpuprofile` files record a sequential readable-build diagnostic on the same saturated fixture, DPR0.5,120 warm-up+300 measured frames,100µs CDP sampling. A light wrapper counts collection calls/potential slots without scanning them; these timings cannot be substituted for the uninstrumented production benchmark.

Corrected collection ran3819 times, with1,998,456 potential array slots across calls. Sampled `collectDead` self-time summed21.03ms across300 frames (about.070ms/frame), plus wrapper self-time. This does not establish it as the primary source of the practical p95 regression. The largest non-idle drawing work includes Pixi path/line geometry building and attribute packing; corrected admits more visual work. Browser idle dominates both profiles, reflecting software-renderer/presentation waits. Baseline lacks the collection method. No new dirty-flag optimization was added on this weak attribution, and no budget was lowered to disguise the result.

The diagnostic narrows the cause to drawing/admission workload and cloud timing variability; it does not prove a complete causal partition of the12.5ms saturated p95. Preserve the measured regression for independent review and the owner's phone smoothness check. Practical workloads and deterministic gameplay-equivalence tests remain separate evidence.
