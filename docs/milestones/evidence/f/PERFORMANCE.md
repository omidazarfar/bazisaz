# F matched performance evidence

## F0 accepted-main baseline

Compiled source7a55273ec8cf497ddc4de34a1f9226bfe61a871a. Raw [performance-baseline.json](performance-baseline.json) contains player/fixture hashes, machine, all sample distributions and resource counts. Measurement finished while draft source files were edited but **not rebuilt**; its late `revision/runtimeDiff` footer is not the loaded runtime revision. Immutable accepted-main HTML hash was checked before copying this record. No competing Chromium workload.

Command: `node scripts/benchmarks/f-performance.mjs --warm 120 --frames 240 --runs 3 --out /workspace/work/f0-performance.json`. Each run: strict validated fixture,120 warmup manual frames,240 measured manual frames, fresh context. Total18 runs,4320 measured rendered frames. CPU timing includes opt-in coarse profiler and count-only aim/GL wrappers in all runs. RAF every10 frames is outside step/draw timing; wall time includes scheduling/software GL. These are CPU timings in cloud headless Chromium, not GPU time or phone FPS.

| Workload | Actual entities / opted-in agents | Navigation mean per manual frame,3 runs (ms) | Simulation mean,3 runs (ms/frame) | Draw submission p95,3 runs (ms) |
|---|---|---|---|---|
| Still100 |119 /100 |2.329,2.562,2.716 |11.325,13.684,12.539 |4.7,4.5,4.8 |
| Moving100 |119 /100 |4.952,4.686,3.256 |18.589,16.505,13.891 |8.7,5.9,4.5 |
| Moving300 |319 /300 |8.856,9.270,9.338 |49.704,48.132,49.521 |4.7,5.2,4.8 |
| Dynamic door100 |120 /100 |2.962,3.077,3.444 |14.605,12.318,14.072 |4.4,5.1,4.6 |
| Ordinary VFX |41 /0 |n/a |1.017,.463,.687 |3.1,4.1,1.0 |
| Saturated VFX |41 /0 |n/a |.931,1.233,2.048 |7.1,8.7,8.9 |

B2 debt remains: **0.5ms/frame target not achieved on this workload/environment**. NavMeter begins per `advance` frame, not per internal update. Navigation runs240 frames/480 internal updates (239 completed NavMeter samples; its final open frame is not flushed). Do not divide by two to claim the historical frame target passed. Valid-start variant deterministically resamples agents initially inside/within24px of walls, retaining four footprint classes and normal crowd overlap. Old historical benchmarks/machine/spawn positions differ, so this is not proof of an unconditional regression since B2.

Measured cost separation: still100 had zero measured field/class/grid rebuilds yet2.3–2.7ms/frame navigation, so rebuild-only changes cannot solve total cost. Moving100 run0 built65 fields (worst31.3ms) with zero class/grid rebuilds; moving300 run0 built68 fields (worst38.6ms),1100 deferred requests. Door100 run0 rebuilt8 grids (worst2.6ms),32 classes (worst10.8ms) and48 fields (worst35.1ms). Coarse dominant phase is behaviors/bodies, then encounter/crowd; navigation is a subset of behaviors. Exact path-smoothing/route-copy/cached-aim/crowd subphase attribution needs targeted profiling before a safe optimization. Existing budget and field reuse already exist; do not weaken clearance, corners, door correctness or change legacy chase to manufacture speed. Fine attribution and any justified correction remain F work.

VFX ordinary requested/admitted40/40 per measured run, zero drops; run0 particle mean18.625/worst26, shapes2, effects mean2.588. Saturated requested/admitted480/122 each run, dropped358 effect requests, run0 particle mean472.317/cap480, shapes mean44.371/cap48, effects mean63.221/cap64, one warning maximum; zero unrepresented essential warnings. GL calls ordinary720 total/run; saturated run0 15826. No trails or afterimages requested in these fixtures (counts0); this does not cover every VFX type. Big-impact feedback intentionally includes slow motion/hit stop: saturated run0 advanced140 internal updates rather than480, so compare actual internal-step counts, not fictitious equal simulated gameplay seconds. Manual clock request was240×1/60. Requests/admissions/occupancy are recorded, not assumed equal to historical D work. CPU effect-update and render submission remain separate. Existing D debt remains unresolved; these figures do not establish an optimization or real-device speed.

Preflight nav10/ordinary20 frames passed (performance-preflight.json). No new long soak or speculative pool/resource rewrite. Existing successful C/D/E ownership evidence retained. F1 layout fixes do not alter nav/VFX production mechanics; later profiling/resource work will use short targeted matched tests rather than repeat all18 runs merely for evidence.
