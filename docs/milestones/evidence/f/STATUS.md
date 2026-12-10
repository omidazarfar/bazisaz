# Increment F — durable checkpoint

Branch:`codex/f-diagnostics-performance-authoring`, based on accepted main7a55273ec8cf497ddc4de34a1f9226bfe61a871a after E merge66d6d34. Do not restart F or rerun completed measurements for evidence accumulation. Preserve published games/ratings; no merge, Audio A3, M3 implementation or economic benchmark platform.

| Checkpoint | State / exact implementation |
|---|---|
| F0 audit/baseline | Complete:e484911,ff20aef,df26ee2. AUDIT.md, layout-baseline.json, performance-baseline.json, PERFORMANCE.md, upstream pinned source manifest. |
| F1 responsive/runtime/performance | Layout complete:0e07100. Explicit design-space moveTo/glide, compatible runtime default, persistent resize/per-axis coordinates; bounded HUD-safe notices. Navigation/VFX debts measured and retained, no speculative optimization. Fine attribution in navigation-attribution.json. |
| F2 diagnostics/profiling | Implementation/tests complete at this checkpoint commit; optional finite distributions/stop, bounded active/pool/cache resources, runtime diagnostic codes, selective projection, official Lab options. Profiling overhead target remains unproven, not declared passed. |
| F3 batches/context efficiency | Draft pure shared batch module and unit tests exist but are not yet wired into AgentApi/MCP/CLI/editor. Not complete. |
| F4 pilot/demonstration | Pending; one fresh-context run/method only where valid comparison/instrumentation permits. Existing accepted BLINKSTRIKE artifacts preferred. |
| F5 final review | Pending: official batch/recipe/export tests, integration CI, draft engine PR, playtests PR only if new artifacts, closure proposal. Do not call M2 accepted/closed. |

## Verified results

F0 strict fixtures reproduce K3 raw-vs-responsive endpoint plus stale resize, K4 HUD cover and39 unbounded queued notifications. Actual-position pointer mapping/world movement were correct. K5 partly mitigated by existing bulk objects/prefabs; general transactions absent. Original independent report08 and B2/D/E evidence recovered; see AUDIT.md.

F0 performance:18 sequential runs/4320 measured rendered frames, compiled7a55273; player hash checked against immutable accepted-main copy. Late HEAD/dirty-source footer disambiguated in raw metadata. Navigation0.5ms **per manual frame** target not achieved (normally two internal steps); no denominator manipulation. D saturation old comparison admitted different work; matched F0 requests/admissions/occupancy recorded, not claimed optimized. Fine nav2×60 frames separates cached lookup/field/follow/copy/sweep/maintenance inclusive costs; still/moving target debt retained. No long soak/research repetition.

F1 build/typecheck/catalogue passed. `OUT=/workspace/work/f1-layout-final.json node scripts/f-layout.smoke.mjs`:5 asserted viewport shapes; repeated design/runtime move, resize, per-axis anchor, mapped glide, swept-wall stop, pointer pick, notification bound/long label/teardown, reading freeze/reduced motion, restart and invalid-project failure atomicity passed. Saved layout-fixed.json. Unit layout10; catalogue36; E-Final24; C onboarding-ux44; vfx-final27 assertions passed sequentially. Draft label fitting/fixture storage IDs/resize timing corrected before accepting results.

F2 `node scripts/f-profile-unit.smoke.mjs`:bounded distribution/reset/isolation/selection/finite checks passed. `node scripts/f-diagnostics.smoke.mjs`:12 checks passed (selective object values bypass full getState,256 retained samples, resource/overlap counters, state/image association, stop/reset/destroy and Lab profiling:false). E Playtest25 passed. Official `node scripts/playtest.smoke.mjs`:44 passed after confirmed real-time DOM watermark mismatch correction; original exact image assertion preserved. Build/typecheck passed; subsequent F3 draft must pass its own typecheck before next build.

F2 short paired profiler experiment completed:profiling-overhead.json; old/new10/100/300 state equivalence and enabled/disabled equivalence asserted.<2% target **not established** due variance/timer granularity (100 case+8.82%, others apparently faster without corresponding algorithm change). Internal projection measurements/character counts are not tool bytes/tokens/cost. First background-RAF attempt completed no rows, marked incomplete and corrected; no valid results repeated.

## Next actions / exact commands

1. Inspect F2 checkpoint SHA and working tree. `node scripts/f-batch-unit.smoke.mjs` currently passes draft atomic/rollback/path/staging/bounds/security/idempotency checks. Harden unsupported operation handling, then expose one shared applyBatch via AgentApi/MCP/CLI and test official interfaces/export. No arbitrary code/filesystem support.
2. F3 structured targeted errors, bounded grouped quality view, compact discovery/start guide and a few tested compositional recipes; measure equivalent-task operations/actual response bytes/repair/time. Exact provider token/billing metrics unavailable unless instrumentation supplies them.
3. F4 common brief/protocol, clean-context one run/method; user authorizes benchmark agents, not implementation delegation. Heavy browser verification sequential. Human quality remains pending actual feedback. No extra independent E trial/showcase.
4. F5 integrate F suites into package/workflow, narrow F evidence-only CI guard with tests, update requested project/handoff/roadmap/Persian docs before final stable-source full CI; draft PR(s), no merge. Record final source SHA/jobs/URL; preserve independent review and owner approval as pending.

Scratch logs/artifacts:/workspace/work/f1-layout-final.log, f2-checks.log, f2-playtest-fixed.log, f2-profile.json. Immutable players:/workspace/work/f-accepted-main.html (7a55273), f1-before-profile.html (0e07100). No Chromium workload currently required after measurement completes; always inspect processes before launching another.
