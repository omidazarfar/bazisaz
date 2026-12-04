# Needle Run — Relay Crossing

An original short movement/timing/interaction benchmark: jump a 140px gap, activate the relay near the far bank,
then pass its gate and reach the flag. Walk into the gap or jump too late to fail. Retry uses the game's own button.
Four authored scenes: title, crossing, failure, complete. Minimal dusk, built-in hero/coin/flag/buttons, native
terrain/gate/UI shapes, built-in music/sounds/font. No imported artwork. Editable project: `project.json`.

## Reproduce

```sh
npm run build
node scripts/benchmarks/needle-run.mjs
npm run test:cloud-agent
npm run test:playtest
npm run benchmark:needle-scripted
node scripts/benchmarks/export-needle.mjs
```

The builder uses official `picture` and strict `check` APIs. For manual editing, open `project.json` in the editor.
For a real browser, unzip the officially exported `test-output/phase-1a/release/needle-run-web.zip` and open its
`index.html`. The exported file runs by itself, contains the project, uses the ordinary runtime and does not need
manual-clock injection or an editor server. The export verification records actual bytes/hash, not just HTTP status.

The scripted regression writes `test-output/benchmarks/needle-run-scripted/`: correlated PNGs, tool calls with durations/decision notes,
continuous-recording.json, normalized inputs.json, CLI inputs.jsonl, final recording and results.json. Run 0 is the
continuous genuine demonstration. Run 1 is an explicitly restarted fresh input re-execution, not part of that victory.
For the equivalent CLI re-execution, keep the same built revision and run:

```sh
node scripts/game.mjs playtest benchmarks/needle-run/project.json --out test-output/cli-rerun < test-output/benchmarks/needle-run-scripted/inputs.jsonl
```

No entity moves, variable assignments, forced scenes or victory commands are available in these playtest calls.
The project contains ordinary authored game rules; fixture-only component tests live in `scripts/playtest.smoke.mjs`.

## Technical baseline and measurements

Canonical project SHA-256: `e8dd5cd26454636b9d8c4573e8ca127b95f098a242dfb390a1966deb8d763580`.
Build hashes and exact engine HEAD are stored in each recording, since game JSON alone does not identify runtime bytes.

| Measurement | Setting / observed evidence |
|---|---|
| Design and lab time | 960×540 landscape; 60Hz, initialized frame 0, no time passed between decisions |
| Controller | walker 240px/s; ArrowLeft/Right; Space jump; ordinary touch control UI also included |
| Ground movement | retry frame132 x100 → frame182 x300 = 200px / 50 frames = 4px/frame |
| Jump | speed650, gravity1600, fixed jump (`variable:false`); no coyote-time claim |
| Timing decision | late jump at frame97 after bank edge fails; retry jump at frame182 from x300 succeeds |
| Gap and interaction | left bank ends350; right bank starts490; relay near-range120, ACTIVATE opens gate only when near |
| Retry and completion | normal Retry at131; completion by328 (5.467 lab seconds including title/failure), failures1 |
| Observation | matching PNG hash + frame/run/state; airborne frame207, landing232, relay257/258, completion328 |
| Performance | operation wall times in calls.json; runtime existing CPU profile in observations; no device-latency claim |

The first adaptive CLI demonstration was run before final source commit; its byte hashes pin that local build.
The final MCP run is a **fixed-input scripted regression** rerun against the committed implementation (correction 2026-12-04: earlier wording called it acceptance). It replays the plan learned in the
first CLI exploration, with state checks at each decision; it is not an independent fresh-agent creativity exam. Exact results and all logs travel in the
review package. Fixed-input legacy `run` starts a fresh page per call; it cannot observe then change its plan in
that same page. Its recorded failed fixed plan is a limitation of that plan, not proof the old runtime cannot win.
The new loop observes a real failure, retries normally, advances to a grounded takeoff, adjusts jump timing, observes
landing, chooses the relay tap and finishes within the same session/run.

## Owner's short human playtest

Conducted 2026-12-04: **3/100**. See [HUMAN-EVALUATION.md](HUMAN-EVALUATION.md). The procedure below is kept as written.

Use the exported HTML in a normal desktop browser first, then a real phone in landscape. Record browser/device,
build hash, participant, date and input method. Do not show the scripted inputs before the first attempt.

1. Read the title and play for up to 3 minutes without help. Try arrows+Space or the on-screen arrows/jump.
2. Deliberately fail once. Use Retry. Check whether failure cause and recovery feel clear and quick.
3. Cross the gap, approach the coin, tap ACTIVATE, then reach the flag. Try Pause/Resume once during a separate attempt.
4. Note attempts, completion time, confusing moments, missed inputs, readable/unreadable UI and any audio problem.
5. Ask: what did you think would happen, what surprised/frustrated you, and would you try a harder crossing?
   Optional 1–5 ratings for control/readability/fun are **actual participant responses only**, plus one concrete reason.

No participants or ratings are claimed. Technical completion establishes useful evaluation tools; it does not
establish professional game quality. Next milestone recommendation: run these owner tests, tune this benchmark from
observed friction, add one contrasting benchmark only after review, and measure authoring quality against an equally
constrained direct-programming task. Seeded replay, full snapshots, multi-touch and video remain later work.

Actual validation outcomes, initial failures and limitations: [RESULTS.md](RESULTS.md).
