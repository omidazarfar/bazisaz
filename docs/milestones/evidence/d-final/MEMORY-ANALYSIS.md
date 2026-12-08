# D-Final memory investigation

Status: matched mixed/reload/teardown, all14 focused cases, production performance and the rendered final1200-second churn+120-second idle are complete. Targeted saturation snapshots and CPU profiling are complete; see the evidence below.

## What was actually measured

`memory/mixed.json`, `reload.json` and `teardown.json` compare ac3f32e1365f66f2312a15ca8168bd1e90e42e39 with3350167725236d8d60ab13c4c9e0c7cd4f3221f7. Both runtimeDiff fields are empty. Each file records the exact HTML hash and probe hash. These accelerated tests use readable builds for real constructor counts, a360×640 design and DPR0.5 (180×320 framebuffer); this reduces software-GL pixel cost while retaining the same world data and resource operations. Both builds receive the same validated wrap fixtures and requested workload. All rendering is real WebGL in headless Chromium; it is not a phone measurement or GPU-memory-byte measurement.

Strict preflight rejects invalid game data. Every fixture owns its definitions; the no-effect case cannot acquire another case's VFX behaviors. The initial benchmark's unsupported mover bounce value, missing speedVariable and a later shared-definition issue were corrected. The earlier incomplete invalid-fixture/unbatched runs are excluded. Presentation opportunities occur between bounded batches; actual request counts and batch completion are recorded.

## Resident mixed workload

100 requests warm up each build;2000 additional requests complete (2100 total). Both mixed fixtures keep an active ribbon and ghosts.

| Observation | Before | Final |
|---|---:|---:|
| Post-GC heap growth at500 additional requests, KB |506.1|550.0|
| Post-GC heap growth at2000, KB |828.5|847.8|
| Live renderer GraphicsContexts, warm→2000 |73→73|74→74|
| Live GL buffer entries |24→24|28→28|
| Live GL texture entries |9→16|8→16|
| Heap Graphics objects |78→78|79→79|
| Heap GraphicsContexts |75→75|76→76|
| Heap Text objects |3→3|3→3|
| Heap Buffer objects |28→28|32→32|
| Particle views in inactive pool at end |76|91|
| Shape / ghost views in inactive pool at end |3 /1|3 /1|

The extra essential-warning channel has a measurable cost: one live context and four GL buffer entries in this workload. No GPU bytes are inferred from those counts. Heap constructor counts include contexts that were never uploaded; they therefore differ from renderer registry counts.

This is not evidence that the final resident heap grew less: the measured deltas are similar. The retained-object evidence identifies a different cause from unbounded drawing allocation. Heap-snapshot code self-size grew721.6KB before and736.4KB final. Large growers are V8 InstructionStream, TrustedByteArray, code/deoptimization data and compiled Pixi transform/uniform/batcher/GC methods. Strong paths name the actual methods. Native/browser timing records also grew, including200 PerformanceLongAnimationFrameTiming records. Live drawing-class counts stayed fixed; ordinary JS object self-size grew only12.0/12.5KB. Snapshot self sizes and CDP heap usage are different observations taken at different instants; do not subtract them as identical accounting systems. These findings distinguish VM/browser warm-up from engine resource ownership. The completed real-time trend below distinguishes bounded engine pools from VM and renderer warm-up.

## Confirmed ownership retainers

- Shape-pool entries formerly retained instance/part references. The focused before/after probe reproduced and removes them.
- The first heap probe itself retained its readiness JSHandle. A DevTools-console root held Game; explicit boolean readiness and disposal remove that instrumentation artifact.
- With that handle removed, the player pagehide listener still captured Game after teardown. It now looks up the current owner at dispatch time. Editor Preview cleanup releases its matching global reference.
- The audio module's clock callback also captured Game. Identity-aware cleanup resets that captured callback; the dedicated before/after probe verifies disposal without breaking a newer/offline clock owner.

The actual1000-request teardown comparison separates intentionally retaining the destroyed Game from dropping it. After dropping it, baseline retains Game1, VfxSystem1, Graphics54, GraphicsContext2 and Text2. Final retains0 of all five. The final post-GC heap is1304.9KB below its post-warm-up reference; baseline1038.9KB below. Negative values are expected because the reference still contained the active Game. These values do not imply that the entire browser heap should return to a cold-page value. Modules, compiled code and browser caches remain after Game release. Held destroyed JS wrappers are not the same as live GL allocations.

## Scene reload and registry bookkeeping

The reload probe requests three effects per reload round. Actual requests are102 after warm-up,204 at the nominal100 checkpoint and603 at the nominal500 checkpoint:201 reload rounds in total, not500 reloads. Live renderer contexts remain58 before /59 final. Both hashes have8844 null context slots after the last checkpoint. A separate diagnostic renderer-GC sweep leaves them unchanged because the compaction threshold was not reached; this is reported, not called reclamation.

Pixi8.23.0 GCManagedHash removal replaces entries with null. GCSystem.runOnHash compacts when it encounters10000 null slots. `memory/registry-threshold.json` calls the actual installed method on diagnostic plain hashes:9999 null slots remain;10000 and20000 compact to0 while preserving the live entry. Source SHA256 is recorded. This establishes the library's sweep behavior, not a hard cap on transient keys between sweeps. Null keys retain bookkeeping, not the destroyed GraphicsContexts. No Pixi code or dependency was changed.

## Bounds and interpretation

D owns finite budgets: ordinary particles480/shapes48/effects64 with finite critical overflow600/60/80; pending96; essential indicators32; active ghosts64 and combined inactive sprite/graphics ghost pool64; trails24 with48 samples each. Mixed ghost types can therefore have active plus inactive views; the pool64 limit is not a claim that the total can never exceed64. Shared resources are never destroyed by a ghost. Source redraw releases shared Graphics ghosts first.

The original idle phase was not true VFX idle. The corrected real-time probe stops explicit requests and removes streak/afterimage behaviors, then asserts effects, particles, shapes, ghosts, trails and pending all0, plus warnings0. The readable-build teardown assertion first requires one live named Game/VfxSystem before accepting zero afterwards, avoiding a vacuous pass on minified class names. Completed real-time results and their limits follow below.

## Focused cases completed

`memory/focused.json` records seven cases on both sources: no effect, high-frequency slash,64-particle bursts, repeated3-second glows, bigImpact saturation, continuous trail and afterimages. Request-based cases complete100 warm-up+2000 requests; no-effect/trail/afterimage cases complete at least2000 additional manual frames, with actual rounds in the file. Final checkpoints stay within effect/particle/shape/ghost/trail/pending bounds and inactive pool caps. The focused trail remains active1; afterimages remain5; the no-effect case has all six VFX active counts0.

Post-GC growth (before/final KB): no effect83.6/81.8; slash443.9/469.0; bursts305.6/308.9; persistent glow368.2/376.0; saturation457.9/859.2; trail418.1/417.6; afterimages431.0/442.9. The saturation difference is material enough to investigate separately with retained-object snapshots; it is not classified as harmless merely because active counts are bounded. The completed targeted follow-up is recorded below. No source change is inferred from this number alone.

## Completed real-time rendering, source6d164281cd6991d3762d00fbf94ed582901a202c

`memory/soak-final.json` records actual1203.507 seconds of churn and122.576 seconds of idle, DPR1, readable build, empty runtimeDiff. There were12014 actual VFX requests,12004 after the initial snapshot reference. This is a completed run, not the requested duration inferred from a command. All601 essential warnings were represented; degraded/unrepresented were0. Particle drops77, effect drops1 and intentionally rate-limited screen parts627 are exposed rather than hidden.

At true-idle end, effects/particles/shapes/ghosts/trails/pending and warning active/visible are all0. Inactive pools are480 particles,45 shapes and5 ghosts. Renderer live contexts fall to54, GL buffer entries to2; live textures are31, text textures1. Snapshot constructor counts include pooled/unuploaded objects: Graphics109, GraphicsContexts106, Text7; they are not the live renderer counts. After Game teardown and dropping its reference, Game/VfxSystem/Graphics/GraphicsContext/Text are all0; post-GC heap delta is−54.1KB relative to the warm reference. The guard first verifies one real named Game/VfxSystem, so these zeros are meaningful.

![Completed post-GC heap trend](memory/soak-final-trend.png)

The heap oscillates, rather than forming a byte-flat plateau. Churn windows100–300/300–600/600–900/900–1205 seconds have median deltas2367.9/2607.7/2687.05/2802.95KB; the last window ranges2664.4–3917.8KB. Idle ends at2570.4KB. The lower envelope and median approach a stable region after warm-up, but a small late drift remains; this observation does not establish a universal cold-heap ceiling. The drawing pools and resource counts have finite observed high-water marks and return on Game release.

Start/end snapshot type self-size differences identify2454.3KB of code,1300.6KB native backing/VM data,517.4KB ordinary object data,223.1KB arrays and276.2KB numbers. These snapshot categories are not additive accounting for the separately sampled CDP JS-heap delta. Strong paths identify compiled VFX.step/Game.placeInputs and deoptimization data;480 pooled particle sprites/curve arrays; pooled shapes and floating text; and renderer batch/index buffers retained via sprite GPU data. Native index-buffer backing stores are approximately904KB at the idle snapshot. The root paths and exact counts are in the raw JSON.

After teardown, Pixi's module-scoped `batchPool` still holds68 Batch objects and27 DefaultBatcher wrappers. `returnBatchToPool` clears elements but retains the batcher's reference; the pool reuses its high-water allocation and `GlobalResourceRegistry.clear` can clear it globally. Its source is installed Pixi8.23.0 `lib/rendering/batcher/shared/Batcher.mjs`. It has no fixed numeric global capacity; do not describe it as a new engine-enforced cap, or clear a global registry from an individual Game while another renderer may use it. Batcher.destroy nulls its indexBuffer/geometry and destroys its attributeBuffer; retained wrappers alone do not prove live GPU allocations or retained active buffer backing stores. This module cache is distinct from the corrected Game/resource ownership retainers and live GL handles. No dependency or global cleanup policy was changed. A broader multi-renderer cache policy remains outside this focused correction.

`memory/soak-before.json` is a shorter root-cause reference, not a matched20-minute trend:122.251 seconds churn+121.647 idle,1231 actual requests/1220 after reference. Its released snapshot still holds Game1/VfxSystem1/Graphics54/GraphicsContext2/Text1 through the audio clock root. This agrees with the independent matched teardown test. Do not compare its shorter heap curve as a same-duration performance win.

Real-time ticker deltaMS is capped at100ms. Raw frame intervals therefore are not uncapped end-to-end rendering timings; the cloud software renderer often presents only about8–14 frames per wall second. The first sample includes pre-reference frames. None of these observations predicts Galaxy S23 Ultra FPS or GPU memory bytes.

## Saturation snapshot follow-up completed

`memory/saturation-snapshots.json` repeats100 warm-up+2000 requests per source, with actual retained-object snapshots. Post-GC deltas are803.3KB before and875.6KB corrected: the earlier focused difference of401.3KB is not a reproducible fixed added allocation; this instrumented run differs by72.3KB. Snapshot overhead/warm-up changes the absolute baseline, so these runs remain separate rather than replacing the focused result.

Both retain exactly102 Graphics,104 GraphicsContexts,182 BatchableGraphics,1 Game and1 VfxSystem from warm to end. Renderer live contexts101 and textures4 stay constant. GL buffer entries grow72→98 on both; snapshot Buffer78→104 and DefaultBatcher36→49 match the same warm-up of13 shape geometry batches. Code self-size grows514.0KB before/529.9KB corrected; ordinary object data21.3/20.9KB. Array growth138.7/213.4KB is rooted in live GraphicsPath/ShapePath geometry; native backing stores and compiled/deoptimization data account for other recorded growth. These are bounded live-shape geometry/batch caches and VM warm-up, not a rising population of retained Game/Graphics wrappers. This does not turn the original unexplained number into a universal leak-free guarantee. Raw roots/counts distinguish the causes and the completed long-run trend supplies the separate time-domain evidence.

## Reproduction

Build the chosen checkout with `npm ci`, `npm run build`, then `npx vite build --minify false --outDir dist-memory`. Use a separate worktree for baselineac3f32e; do not switch a working checkout under an active measurement. The probe's strict fixture validator is loaded from the corrected checkout.

- Matched saturation snapshots: `node scripts/benchmarks/c-memory-probe.mjs --build before=<baseline>/dist-memory/index.html --build final=dist-memory/index.html --counts 0,2000 --cases vfx-saturation --dpr .5 --snapshots --out <report.json>`.
- Completed real-time protocol: `node scripts/benchmarks/c-memory-probe.mjs --build final=dist-memory/index.html --counts 0 --cases none --soak-case vfx --soak 1200 --idle 120 --dpr 1 --snapshots --assert-released --out <report.json>`. Every raw report records the requested and completed durations and hashes.
- Production performance: `node scripts/benchmarks/vfx-perf.mjs --dist dist --runs 3 --seconds 5 --out <report.json>`.
- Diagnostic CPU: `node scripts/benchmarks/vfx-saturation-profile.mjs --dist dist-memory --out <report.json>`.

Run browser workloads sequentially. Preserve the raw output even on failure; partial/progress files are not completed results. Never accept minified zero constructor counts as teardown proof. Generated readable builds are local measurement artifacts, excluded from commits.
