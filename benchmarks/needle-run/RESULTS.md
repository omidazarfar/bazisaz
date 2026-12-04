# Phase 0 / Phase 1A — measured results, 2026-12-04

> **Correction, added 2026-12-04 after an independent review (historical text below is kept unchanged).**
> 1. The "Official MCP acceptance" row describes a **fixed input script** (`scripts/benchmarks/needle-run-scripted.mjs`,
>    formerly `acceptance.mjs`): every input frame, including the deliberately late jump at frame 97 that fails, was
>    fixed in advance. Its "decisions" were narration. It is a scripted regression showing the benchmark stays
>    completable, not adaptive or independent gameplay and not acceptance of quality.
> 2. The owner then played the official export: **3/100** on the owner rubric (see `HUMAN-EVALUATION.md`).
>    Technical completion and human enjoyment are separate measurements; this benchmark passed the first and failed the second.

Implementation code tested at `4bdf0f58a708bedb320022fb7438f4f66a12a433`; later review/handoff edits are documentation
only. Main remains `ce340a3995daba221ea2d3e3cd2098e552084b6f`. Draft review: https://github.com/omidazarfar/bazisaz/pull/2.
The reviewed transport prerequisites and exclusion of Paper Alibi are documented in `benchmarks/README.md`.

Environment: Cloud Linux, Node v24.22.3, Chromium 156.0.8078.79. Built player SHA-256
`b5e10dbd1e3b82f39735a568fb0765c53a8fb0de1ce359e0acf2783988d43f31`; editor SHA-256
`6cf91b8e8d1318b249ed1dca812e175f3caf85809939c764f5b8cd6cfeee8c24`.

## Technical results

| Check | Actual outcome |
|---|---|
| `npm run build` | Exit 0: TypeScript + player/editor Vite builds |
| Initial full `npm test` (`TIME_SCALE=1`) | Exit 1: 997 PASS, 4 FAIL in editor; stopped there before later suites |
| Initial catalogue/runtime/contact/fixtures/stress/art suites | 35 / 477 / 32 / 24 / 5 / 57 PASS, zero FAIL |
| Initial editor suite | 367 PASS; three memory assertions and Play transition timed out |
| Unchanged memory/start/2048 sections, isolated rerun (`TIME_SCALE=3`) | 15 PASS, zero FAIL, including all four previous failures |
| `npm run test:cloud-agent` | Exact-route/origin/cleanup tests and blank-project preflight/style/check/run/shots PASS |
| Final web / server / MCP / learning suites (`TIME_SCALE=3`) | 12 / 33 / 74 / 30 PASS, zero FAIL; run sequentially after initial editor exited |
| Final `playtest.smoke.mjs` | 35 PASS, zero FAIL, including isolated session storage, frame zero, aligned rendering, inputs, pause/slow motion/hit stop, freeze/step, restart, cancellation and MCP/CLI cleanup |
| Final `agent.smoke.mjs` | 18 PASS, zero FAIL; original random example plus a separate fixed-spawner loss fixture |
| Official MCP acceptance | PASS: continuous run 0, normal title → real failure → normal Retry → corrected jump → relay → normal completion at frame 328; no runtime errors |
| Fresh MCP input re-execution | PASS: new run 1 reaches normal completion; no deterministic replay claim |
| JSON-lines CLI re-execution | PASS: every operation acknowledged `ok:true`; closed at 328, last observation complete, failures=1, score=1, held keys empty |
| Official standalone export | PASS: actual exported HTML in a fresh normally ticking browser, external HTTP blocked, normal Play click; no external requests/errors; ZIP CRC and exact HTML extraction verified |
| GitHub Actions | PASS: build + all 14 suites at `4bdf0f5`, including full editor 371/0 ([Actions run144](https://github.com/omidazarfar/bazisaz/actions/runs/47314711838)) |

Initial failures remain in the raw logs; they have not been relabelled as a successful `npm test` invocation.
All four editor failures passed in an isolated rerun of the same assertions, with the existing Cloud/CI time scale.
Rendering contention/timing is a plausible contributor; the exact cause of the initial full-run timeouts was not
proven. No runtime semantics were changed to satisfy those assertions. Full independent CI coverage is reported above.

Two other compatibility findings were corrected rather than hidden: the schema security test mistook a keyboard
`code` field for executable source (now a fixed supported-key enum, with a precise security assertion and arbitrary
source rejection test); the old CLI test incorrectly required random Star Catch to exhaust five lives in 25 s
(CI observed one life left). Its unmodified example is still checked/run/photographed, and a separately named
fixed-spawner COPY covers the real miss/life/game-over rules. Neither component fixture is acceptance gameplay.

The server regression uses its existing fake Gradle harness. No real Android APK, phone test, full genre-bot matrix,
human enjoyment rating or direct-programming comparison is claimed.

## Evidence and interpretation

The private review ZIP contains editable project JSON, official standalone HTML/ZIP, correlated PNGs and observations,
exact inputs, MCP call durations/decision notes, authoring operations/timings, source patch, human procedure and raw
logs (including failed initial runs). `evidence/image-index.json` maps PNG hashes to session/run/frame/scene.
`evidence/final-mcp/continuous-recording.json` is the run 0 proof; the final recording also includes explicitly
restarted run 1. `evidence/first-adaptive-cli/` preserves the earlier stepwise exploration that moved the jump earlier
after observing failure. The MCP script verifies that learned plan; it is not a new independent creative-agent exam.
Component fixture records are separate and do not count as wins.

Canonical project SHA-256: `e8dd5cd26454636b9d8c4573e8ca127b95f098a242dfb390a1966deb8d763580`.
Standalone HTML SHA-256: `591259808f83c9e4219948941ab7d03a07aa340ac677ebd0439e4e9b1f8c4c75`.
Movement measured 200px over 50 frames =240 px/s. Lab time ended at 5.467 s while real elapsed decision/tool time was longer;
scene time resets on Retry/transitions and follows the existing pause/slow-motion/hit-stop semantics.
Authoring durations cover measured asset/check calls and data assembly, not model reasoning or total creation time.

## Remaining limits and next recommendation

One lab per process, one primary tap pointer, bounded sessions/observations and no text-entry/drag/multi-touch/video
contract yet. Native randomness is uncontrolled; no full-state restoration or deterministic replay. Keep the tool code
and built HTML unchanged during a session/re-execution; builds are identified at startup, not archived for restart.
Cancelled in-flight chunks have an explicit unknown interval beyond the last acknowledged frame. Saved recordings
survive orderly completion; hard kills cannot guarantee a final save. Cloud downloads are temporary for the lifetime
of this environment/server; source and editable benchmark remain on the review branch.

Contact-condition inconsistency and a pathfinding goal inside a blocked cell remain tracked, unchanged. No human
participants or ratings exist. Next: owner plays the exported game with the short README procedure, then use observed
control/readability/retry friction to tune the benchmark and plan one constrained comparison with direct programming.
Stop for owner review before merging or implementing another milestone. Technical playthrough success establishes
an evaluation foundation; it does not establish professional enjoyment or the overall product superiority claim.

The final report/handoff commit changes Markdown only and skips duplicate CI; the complete source validation
above is pinned to code commit `4bdf0f5`. No implementation changed after that successful run.
