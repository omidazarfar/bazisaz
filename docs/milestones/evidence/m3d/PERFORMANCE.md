# D8 measured work, ownership and agent context

These are cloud Chromium/SwiftShader CPU wall observations, not phone FPS, GPU execution or GPU memory.
Exact per-fixture mean/median/p95/worst/sample count and prefix workload are in performance.json. Prefix lengths
vary, so these distributions describe exploration cost and must not be presented as a matched optimization.

Discrete score2 search (seed7,2actions,beam2,depth3):410 known committed frames,433 charged frames,10 executions
(includes1independent verification of49frames),9 expansions,192 prefix frames,4peak generated next candidates,
1peak/0remaining contexts. A second fixed-work run produced the same witness and work totals; wall times differ.
No projected-state dedup or restoration. The initial rejected short tap fixture was a normal scene-start grace
issue; the corrected action space waits24frames. Warm context preflight roughly0.76–1.43s for a much smaller
objective1 fixture; startup/renderer/IPC can dominate short paths. These observations support small finite defaults,
not universal runtime throughput claims. Snapshot restoration remains unjustified/unverified in this scope.

## One existing game

Unchanged Last Lamp, public project SHA a9d2a480…2234e3, player0ab3b843dd84b3, seed2280285343, CSS411x791,
fitted view720x1386. Two804frame (~13.4s from title) policy episodes,1608total frames,2executions,1peak/0remaining
contexts,27.68s observed wall. No objective victory in this horizon. Inactive:score0/lives2/oil6;
repeated ability:score3/lives3/oil5. Both wave1. Selected declared resources, not generic player/enemy-tag density,
are the meaningful evidence here. No full-game difficulty/fairness/enjoyment conclusion. Missing original human
recording is a separate blocker; its reported view720x1384 has not been reproduced or edited to force compatibility.

Two missed-title attempts are not successful gameplay measurements. The first is retained as last-lamp-missed-title;
second stopped with an explicit gameplay-entry preflight failure before publishing a result. A focused coordinate
probe established world360,758 → actual view360,864; corrected static policy uses that view point. No game change.

## One qualified agent-efficiency comparison

Same tiny game/objective/seed/initial storage/action space. Manual arm is a scripted observation-driven surrogate,
not another independent model trial.8official operations (start+3advances+4state observations),6421raw JSON result
bytes,72frames,score2,0PNGs. Algorithmic arm:1request,1995raw JSON summary bytes,410frames including49verification,
verified score2,0PNGs and0model calls inside the search loop. Model calls/tokens/billed cost are unavailable/null.
Details were retained separately, not silently counted as zero storage.

Manual30.09s includes cold browser/editor setup; algorithmic9.66s uses the warmed process and additionally verifies
its witness. Isolated setup/testing/model decision times were not measured. This is valid workflow/context evidence
and a partial comparison, not a controlled economic ranking or proof of token/cost savings. Full repeated M3.F
benchmark remains unauthorized.

## Resource and compatibility evidence

Contexts opened/disposed are counted separately from attempts; cleanup failure invalidates the run's success claim.
All real probes closed their player contexts; each standalone runner closes its Engine/browser/listeners. No shared
textures changed, no shipping runtime/player changes, no long soak. Measured JS heap/GPU bytes remain null.
Request/work/path/retention/payload caps are in the guide. Recorded trace is never silently cut into a successful
witness; oversize artifacts fail explicitly after optional samples are omitted. Final implementation-source CI is recorded in STATUS/ci-final.json; earlier source runs are historical only.

Measurement instrumentation limitation: the local metrics were captured during the implementation working tree
before its final commit, with exact project/player pins but no separate hash of every Node tool file at collection.
They are descriptive pilot receipts, not an exact-final-Node-byte optimization comparison. The final ambiguity
correction changes only multi-instance scalar inspection; all measured resources were single-instance values and
are preserved without rerunning valid measurements. Final source/CI is recorded in STATUS.

Counter interpretation: `prefixFrames` is the part of each executed plan before its final action. In branching
search this measures re-executed prefix portions; in a continuous policy episode it includes ordinary earlier
actions and is **not** a claim of redundant replay overhead. Total observed/charged frames and executions are
the authoritative work totals. No matched restore/optimization throughput comparison is claimed.
