# Persistent playtesting — contract bazisaz-playtest/2

Version2 accepts historical bazisaz-playtest/1 key/tap inputs unchanged; recordings identify both supported input versions.

Use this loop to assess actual play: start → observe → advance with normal inputs → observe → decide again.
The CLI and MCP share `PlaytestLab` and the existing authoritative `Game`; there is no second simulator.
Use `run_game` for independent quick probes and `take_pictures` for scene surveys. Their `values`/`move` overrides
are isolated fixtures, not proof of a real playthrough.

**A close look at a late part of a game** (stage 4 of 4, a boss): start the lab there with `scene` and `values`
(CLI `--scene play4 --set level=20,char=2`; MCP `start_playtest` `{"scene":"play4","values":{"level":20}}`).
The pinned copy is changed before frame zero, nothing changes during play, and the recording says
`initialization.fixtureStart` (scene, values, the unchanged game's revision): a fixture start, never evidence of a
playthrough from the game's own start. Lab restart starts the same fixture again.
The values hold over the scene's own start rules (a stage that resets its clock or every value at its start): after
the first frame's rules, any value a rule changed is put back, and the first advance says which (`note`; the
recording keeps it as `fixtureStart.kept`). A game may react to a value at once: a high `level` with a small `xpNeed`
opens a level-up screen, so set the values that belong together (or take a real arrival from
`autoplay --values-out`, `docs/agents/autoplay.md`).

**Bigger pictures:** `pictureScale` 2 or 3 (CLI `--picture-scale 2`) draws and captures the same layout at two or three
times the pixels, for a close look at small pixel art. **Assert paths** read value names with dots:
`variables.lvl.19` is the value `lvl.19`.

## MCP

Open a game with `open_game` or `open_editor`, then:

```json
{"name":"start_playtest","arguments":{}}
{"name":"observe_playtest","arguments":{"session":"<returned id>","entityIds":["runner"]}}
{"name":"advance_playtest","arguments":{"session":"<returned id>","frames":25,"inputs":[{"frame":24,"type":"tap","x":480,"y":385}]}}
```

Continue with that same session id. `start_playtest` pins a deep copy of the validated project; later authoring edits
cannot change it. One live lab per Engine/server. The start response identifies the project SHA-256; the recording
also contains built player/editor SHA-256 and git HEAD. Built bytes identify local modifications even before commit.

| Tool | Arguments beyond `session` | Result |
|---|---|---|
| `start_playtest` | none; uses open project, no session argument | frame-zero session, snapshot and recording paths |
| `advance_playtest` | `frames` OR `seconds`, optional `inputs` | compact current frame, scene/time, held keys, errors |
| `observe_playtest` | optional `mode`, `entityIds`, `instances`, `tags`, `variables`, `fields`, `diagnostics`, `ruleIds`, `limit` | bounded selected state, optional matching PNG, saved paths |
| `control_playtest` | `paused` and/or `step` | debugger freeze/resume or explicit one-frame step |
| `restart_playtest` | none | same session, new run, fresh storage, frame zero |
| `playtest_recording` | none | initialization, builds, exact normalized inputs, observations, saved path |
| `close_playtest` | none | release keys/pointer, close idle player, retain last record |
| `cancel_playtest` | optional session | interrupt running work, release/close, retain last acknowledged frame |

`cancel_playtest` bypasses the MCP authoring queue. Other operations are serialized. On idle timeout (10 minutes)
or orderly server shutdown the active lab is cancelled and its final record saved. Only the most recent closed
session remains queryable in memory; saved records remain on disk. A hard process kill cannot guarantee a final save.
Each run has an isolated browser context, so other legacy probes or editor pages cannot clear its storage.
Restart/close/cancel also dispose that context. MCP writes `.snapshot`, `.playtest`, and `.png` files inside its configured games folder, under the existing path
and symlink restrictions. Snapshot files contain editable project JSON; copy to a `.json` name to open normally.
These are additional game artifacts; no new declarative blocks were added to the block catalogue.
`read_guide` topic `playtest` exposes this document; tool discovery returns all eight schemas.

## Start options: phone layout, slower devices, adaptive graphics

`start_playtest` (CLI: `--layout`, `--fps`, `--adaptive-graphics`) takes:

- `layout`: `design` (default, the game's own shape), `phone-landscape` (844×390) or `phone-portrait` (390×844). Phone
  layouts fill the screen edge to edge exactly as an exported game does, so the visible area (`view` in each observation)
  can be wider or taller than the design, and fixed controls sit where a phone player sees them. Taps are in view pixels:
  anywhere in that view (`phone-portrait` on a 720-wide game: 720 × 1558, not 1280), so a bar anchored to the bottom
  is tapped where it shows. A tap outside the view is refused with its size. Each `advance` lists its first 16 taps in
  `taps`: where the tap landed (`view`), `result` (`accepted` with the objects it `hit`, `hit nothing` with the
  `nearest` button and its distance, or `ignored` and why: the scene's first 0.35 s, a pause or reading, an input gate).
- `fps`: 60 (default), 30, 20 or 15. Each lab frame then advances the runtime by that frame time. Below 30 fps the runtime
  slows the game down rather than skipping ahead (`MAX_FRAME`), as it does on a slow device; `labSeconds` counts
  wall-equivalent time. Use 20 to see what a weak phone player sees.
- `adaptiveGraphics`: `true` lets the player drop costly effects after 3 s below 28 fps, as exports do; observations
  report `graphicsLightened`.

Each observation also has `feedback`: the game's profile (`meta.feedback`, or null), whether reduced motion is on, and
the last eight moments answered (`recent`: event, scene time, object id, shake px, hit-stop s). Use it to confirm a
coin, a hit or a door really answered the player, and that nothing was answered twice.

`observe_playtest` refuses `entityIds` that are not objects or prefabs of the current scene, and unknown `variables`,
listing what exists (with a "did you mean"), instead of silently returning nothing. An id that is defined but has no
copy alive at that moment (not spawned yet, destroyed) is listed in `absent`.

## CLI: one process, multiple decisions

```sh
node scripts/game.mjs playtest benchmarks/needle-run/project.json --out test-output/my-playtest
```

It prints a JSON start response and then accepts one JSON object per stdin line. Keep stdin/process open between
decisions; each stdout line is an acknowledgement. Arguments match the MCP operations without `session`:

```json
{"operation":"observe","entityIds":["runner"]}
{"operation":"advance","frames":25,"inputs":[{"frame":24,"type":"tap","x":480,"y":385}]}
{"operation":"observe","entityIds":["runner"]}
{"operation":"advance","frames":50,"inputs":[{"frame":25,"type":"hold","code":"ArrowRight","frames":50}]}
{"operation":"recording"}
{"operation":"close"}
```

The CLI saves `project.json`, `recording.json` after each successful operation, and each observed PNG with its
run/frame/observation number. Errors are explicit `{ok:false,error}` lines; they do not imply success. EOF,
SIGINT/SIGTERM and orderly close release resources. CLI requests are sequential: a `cancel` line is processed
between advances; use SIGINT/SIGTERM for an in-flight CLI interruption. MCP supports concurrent cancellation.

## Time and inputs

Frame **0** is the initialized and rendered start scene, before the first simulation advance. Normal runtime scene-entry tap grace (0.35 seconds) still applies: an immediate frame-zero tap can be ignored.
Advance past that grace before a title tap (Needle Run taps at frame24); keyboard state can be delivered at frame0.
There is no automatic
ticker in this lab; waiting for a tool/model/screenshot does not move gameplay. Normal exports keep their automatic
ticker. Lab advancement uses the runtime at 60 Hz. `frames:0` may enqueue inputs without advancing them.
`seconds` rounds up to whole frames (`ceil(seconds*60)`); prefer frames when exact boundaries matter.

- An event at frame N is delivered **before** advancing N → N+1. Frame N must be at least the current lab frame.
  Same-frame events follow array order, then call order. A whole invalid input batch is rejected before enqueueing.
- `keyDown`/`keyUp` take `code`. A key remains held across calls until `keyUp`, restart, close or cancellation.
  **A scene change does not release it**: release movement keys when a level ends, or the player walks on in the next one.
  For a one-frame key press, use `hold` with `frames:1`. Repeated keyDown sends `repeat:true`; hold is a convenience expanded into exact down/up records.
  A hold of 10 frames at 30 releases at 40, when frame 40 is actually advanced; observing frame 40 does not release it.
- Supported codes: ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Space, KeyX, ShiftLeft, ShiftRight, KeyW, KeyS.
  These use normal runtime keyboard handlers, including the game's configured controller behavior.
- `tap` takes finite `x,y` in the project's design-screen pixels, origin top-left. It is not a world coordinate.
  The service maps through the actual canvas rectangle; the runtime handles camera and fixed UI. It dispatches
  ordinary pointerdown/up for a single primary touch (pointerId1) before advancing. Version2 adds a complete pointer lifecycle below. New input types can extend this versioned event envelope.

Lab seconds = acknowledged frame / 60 within the current run. Scene time is the runtime's simulation clock:
it resets on normal scene changes, stops for gameplay pause/hit stop, and scales under slow motion/debug speed.
Real elapsed seconds measure wall time since lab creation, including initialization and decisions. Input gesture/
dialogue timing uses the lab's unscaled manual clock; CPU profiling still uses real performance timings.
The runtime's existing UI/unscaled clock continues through game pause, so a normal pause menu accepts Resume taps.
Hit stop preserves the runtime's early-return behavior: input events are delivered and the lab input clock advances,
but queued gameplay/UI consumption may wait until the hit stop expires. Debug freeze is different: advance is refused and queues no inputs;
`control` with `step:true` explicitly advances one frozen frame and processes due inputs. Resume with `paused:false`.
Lab restart is fresh initialization; use the game's own Retry button to demonstrate ordinary retry in one continuous run.

## Observation and records

`observe` renders the current canvas, reads state and captures that canvas while the ticker remains stopped.
`advance` also draws two frames when it ends (nothing changes in the game): PixiJS keeps every object changed or
destroyed since the last drawn frame until frames are drawn, so a long session would otherwise hold what it destroyed.
PNG SHA-256, frame, run, observation index and session correlate image and state. Scene, scene time, game/debug
pause, camera, selected variables, entity position/velocity/health/ground contacts, recent fired rules and existing
profile counters help diagnose failure. Runtime instance IDs distinguish copies of a prefab; pair them with the
session and run (a fresh restart can reuse IDs). Filters name **definition** ids. Players come first by default.
Profiles measure runtime CPU work in this browser, not device input latency or a general performance guarantee.

Onboarding (milestone 2, C): `onboarding` is null for a scene with no tutorials or sequences (and none ran). Otherwise:
`tutorial` (the one showing: `stepId`, `text`, `waitingFor` = `input` | `event` | `condition` | `timer` | `tap to
continue`, `completion` in words, `waited` and `timeoutIn` seconds, `target` = `shown` | `offscreen` | `hidden` |
`gone` | `none`, `blocks`, `skippable`, `skipButton` {x, y, width, height} in view pixels, `overlayVisible`, `note`
saying why a step was passed or what is missing, `why`, `style`, `startedBy` (why it started), `placement` {`mode` =
`callout` | `edge` | `panel` | `fallback`, `side`, `reason` (best, kept, forced), `box` and `target` in view pixels,
`distance`, `covers` (control, HUD, Skip: should be empty), `fallback`, `candidates` with scores}, `entrance` (seconds
since the card appeared), `card` {alpha, scale}, `lastStep` {id, how = `done` | `gone` | `timeout` | `skip` |
`stopped`}, `playing` (the demonstration it owns)), `tutorialQueue` (waiting lessons in order, with why), `tutorials`
(id, version, version seen), `sequences` (each run: `step`, `stepName`, `waitingFor` = `timer` | `event` |
`condition` | `together`, `waited`, `timeoutIn`, `wakeIn`, `parent`, `owner`, `children`, `waitsWithoutOwning`,
`number`), `inputBlocked` ({owner, blocks, allow}), `inputConflicts` (owners whose exceptions cannot all hold),
`inputDecisions` (the last taps a gate let through or held back, and by whom), `ended` (recent ends with `how` and
`reason`), `notes`, `storage` (`device` or memory only) and `counts` (runs and drawings made and let go). Storage is
fresh for each lab session and restart, so a firstPlay tutorial shows every time: press Skip (or let a rule skip it)
to play as a returning player would.

Reading (C final 2): a lesson's card is read with the game standing still. While it is, `tutorial.phase` is
`reading`, `waitingFor` is `continue`, `readingFor` counts the seconds on this card, `continueButton` and `skipButton`
are in the card (`buttonsInCard`: true; tap the middle of one to press it), and `onboarding.frozen` is {`owners`:
[{`owner` "tutorial:<id>", `reason`, `for`}], `worldClock`: `stopped`}; `frozenSeconds` adds up the time held still.
After Continue a step with something to do is in `practice` (the world runs, `frozen` is null, no `continueButton`).
`tutorial.reading` is the step's mode (`pause` or `none`). A good onboarding loses nothing to a slow reader: wait
seconds on a card and check that game time, lives and positions did not change.

Encounters (milestone 2, B): `encounter` measures the stretch since the previous observation (the lab turns it on
for every session; a game played by a person never pays for it): `crowd` (members chasing something, now/max and by
group), `overlapping` (pairs whose boxes overlap by more than a quarter of the smaller one: now/max/mean per step),
`worstOverlap` (0–1), `pressing` (members within 24 px of what they chase), `spawns` (`made`, `tries`, `refused` by
reason: full, near, apart, crowded, blocked, noArea), `attacks` (`phases` now, `slots` used/limit, `mostAtOnce`
striking, `started`, `waited` seconds, `longestWait`, `shortestWarning`), `moving` (mean px/s of the crowd: a settled
crowd that shakes shows here) and `stepMs` (mean/worst). Each entity with the attack behavior also has `attack`:
`phase`, `slot` (held or null) and `turns` (slots granted so far). Headless step times compare settings; they are
not a phone's frame time.

Navigation (milestone 2, B2): each entity whose chase has `fit` has `nav`: `status` (`moving`, `arrived`, `closest`:
no way fits, so it waits at the reachable place nearest the target, `waiting`, `unstuck`: pressed into a wall by a
crowd and stepping out), `reason` when it is not coming (`too big for the way`: the smallest object would get there, so
every way is too narrow for this one; `target walled off`: nothing gets there; `no room at the target`: the target
stands where this size never fits; `target outside the world`; `no room here`; `no safe way out`: it is clear where
it stands (pushed by a crowd or a knockback into a spot too tight for its size), but every way to a place it fits
crosses a wall, so it stays rather than cut through, and tries again when it moves or the walls change; `checking
why`: no way for it, the exact reason follows when a step's budget allows; `field pending`: this step's build
budget is spent, it waits a step), `needs` (the width and height of gap it needs, in px), `cell`, `waypoint` (where it
heads now) and `replans`. The observation's `navigation` says what navigation cost since the previous observation:
`ms` per frame (mean, median, p95, worst, frames), `rebuilds` of the wall grid (and the worst, ms), `classBuilds` and
`fieldBuilds` (with the worst), `deferred` (builds left to the next step by the budget), `fields`, `grids`, `classes`
and `memoryKB` kept (`gridsOver`: grids kept beyond the limit of 8 because more wall groups than that are navigated
against at once), `memory` (KB by part: `gridsKB`, `classesKB`, `componentsKB`, `fieldsKB`, `routesKB`, `historyKB`,
`totalKB` = `memoryKB`, and `agents` remembered; typed arrays counted exactly, each object's own overhead estimated
at 96 bytes), `agents` by status, `cellPx` and `legacyQueries` (old-style searches by chasers without `fit`). Build
budgets are per step (2 fields, 2 size classes or connectivity passes, ≤ 1 ms after the first of each), not per frame:
a frame may hold more than one step.
It is null when nothing in the game navigates.

Limits: 1800 frames/30 lab seconds per call; 36000 total frames across runs; 4096 normalized inputs; 2048 state observations /128 screenshots (see E bounds below)
(observe at decisions, not every few frames: schedule inputs ahead with frame numbers and observe after them);
16 runs; at most 32 entities and 32 variables per observation (default 12 entities), last 12 rules/errors and bounded
text (dialogue at most 320 characters, with original length). An `advance` answer has the frame under `result.frame`.
Objects moved by `patrol` (and tweens) report `vx` 0: their speed is not a body velocity; compare `x` between two
observations for their direction. Truncation flags are explicit. Full input/observation records are requested separately, not dumped per advance.
Future scheduled inputs remain in the record with `dispatched:false` until acknowledged. Closing releases held keys
without simulating another gameplay frame. In-flight cancellation may interrupt part of a 30-frame browser chunk:
`interruptedChunk` marks that interval as unknown; the final frame is the last fully acknowledged one. Do not treat
such a cancelled recording as an exact replay trace beyond that frame.

Ordinary input re-execution: start/restart the pinned project, feed that run's normalized events at their original
frames and advance to its last frame, taking new observations to compare. `npm run benchmark:needle-scripted` (a fixed-input scripted regression) performs
this for Needle Run and checks the expected normal outcome. Randomness is native and uncontrolled; no seeded,
bit-identical or deterministic replay claim, snapshot restoration, or simulation rollback is provided.

See `benchmarks/README.md` for the six quality directions and `benchmarks/needle-run/README.md` for the benchmark,
scripted-regression evidence, human procedure and current limits.

Build discipline: keep the server code and built HTML unchanged during a lab session and its re-execution.
Build hashes are recorded at start; the lab does not archive runtime binaries. To change the engine, close the
server, rebuild, and start a new tool process/session. Rebuilding files under a running server is unsupported.
When re-submitting normalized input records, copy only `frame`, `type`, `code` (keys), `x/y` (taps) or version2 `version/pointerId/space/x/y` (pointer events); omit
record metadata (`sequence`, `run`, `dispatched`). The scripted regression demonstrates this ordinary re-execution.


## E pointer gestures and observation recipes

All gestures dispatch synthetic browser PointerEvents through the real player's handlers. This tests browser semantics, **not physical touch latency/device hardware**. No gameplay time passes while tools or screenshots wait. Absolute frames refer to the current run. A duration ending at frame40 releases only when frame40 advances. Normal0.35s entry grace applies; advance24 frames before testing a title tap. After a scene change the grace starts again, and the change itself fades out and in (0.14 s + 0.2 s): wait about 40 frames after a `goToScene` before a tap. A card or screen that has just opened may ignore a tap for a moment too. A swipe also fires the `tap` trigger (a rule on `tap` runs on every swipe). With fresh storage every lab run shows the game's lessons again: tap their Continue (or Skip) before scripted moves.

```json
{"operation":"advance","frames":32,"inputs":[
 {"version":2,"frame":24,"type":"hold","pointerId":2,"x":100,"y":1100,"frames":6},
 {"version":2,"frame":25,"type":"hold","pointerId":3,"x":600,"y":1100,"frames":2}
]}
```

This holds one control while tapping another. Legacy `tap` uses pointer1; choose a different ID for concurrent fingers. At most10 concurrent IDs. `pointerDown`, `pointerMove`, `pointerUp`, `pointerCancel` take `pointerId` (default1), finite x/y and `space` (`view` default, `world`, or canvas-local actual `css` pixels). World positions transform through the current camera, including punch/shake; HUD controls use view/css coordinates. Moves/releases may be outside the canvas. Invalid lifecycles reject the whole batch before queueing. Schedule cancellation explicitly; cancellation does not complete a swipe or sling.

`hold` takes either keyboard `code` or pointer x/y, plus `frames`. `drag`/`swipe` take x/y, `toX/toY`, frames and optional ID/space. They interpolate one continuous pointer lifecycle each frame, never repeated taps. For a curved path replace toX/toY with `points:[{"at":5,"x":300,"y":500},{"at":10,"x":400,"y":600}]`; at is an increasing frame offset and the last equals frames. Maximum128 path points,4096 normalized session events. `release` defaults `up`; `cancel` aborts; `held` leaves the pointer down for a later explicit event. A10-frame interpolated drag creates12 events (down,10 moves,up); release may share the final move's frame.

```json
{"operation":"observe","mode":"state","tags":["enemy"],"fields":["health","attack","values.charges","values.cooldown"],"variables":["score"],"diagnostics":["collision","rules"]}
```

`state` has no PNG/render capture. `screenshot` is the compatible default, with image hash/run/frame; `summary` omits entity rows. Select `entityIds` (definition IDs), `instances` (runtime numeric IDs) or `tags` (any selected tag); combined filters intersect. Object `values.*` are independent of project variables. `fields` accepts the literal names `x`, `y`, `width`, `height`, `vx`, `vy`, `health`, `visible`, `grounded`, `ground`, `against`, `guard`, `attack`, `nav`, `tags`, `values` (and `values.<name>`). Conceptual names such as `position`, `size` and `velocity` are not field keys, with instance and definition always present. Default rows include at most32 custom values. Requested missing values return null and `unavailable`; destroyed copies return `absent`/`absentInstances`. Unknown definition IDs/game variables are actionable errors. `variables:[]` or `diagnostics:[]` omits those payloads. Limit≤32 entities/fields/variables. No internal JavaScript/functions/browser handles are exposed.

Diagnostics select input, collision, rules, gameplay, feedback, onboarding, navigation or vfx. State defaults to the first four; screenshots retain existing rich observations. Rule aggregate counters distinguish evaluated, matched, passed/failed condition, actual executed actions, otherwise actions, sub-rules, skips and input-gate/freeze candidates. Legacy `ran` means condition passed; **ran:false can accompany an executed otherwise branch**, now explicit. Use `ruleIds` to select up to32 aggregate rule IDs. Recent matched rules≤40, aggregate rule IDs≤256 (overflow explicit). Unmatched rules use counters, not an event per frame. Recent status/reason and input gate/onboarding state explain absence of actions; a gate candidate is not proof a physical tap happened.

Gameplay summaries report declared damage attempts/confirmed actions, player damage amounts/sources, swept hit attempts/hit callbacks (separate from stop callbacks; hidden/removed callback drops are explicit), idle time (player movement<4 world units/s), and enemy/foe-tag density within160 world units sampled every0.125 game seconds (64 unique results; truncation explicit). Auto player sampling uses tags player/hero/بازیکن; `playerObserved:false` explicitly marks unavailable samples for games using other conventions. It does not infer arbitrary actor roles. Rule aggregates reset at scene entry; recent matched-rule rows retain their scene labels. Source IDs may be null for source-free actions. These do not infer fun, time-to-react or phone performance. Feedback/vfx observations expose warning/feedback events independently of damaging geometry.

Bounds per session:36000 frames (1800/call),4096 normalized input events,2048 total observations,128 screenshots and32MiB PNG bytes,64KiB per JSON observation. Retain the latest256 observations or8MiB JSON, whichever fills first; `observationsOmitted` identifies evicted history. Save important observations externally before eviction. Input records remain bounded;16 runs maximum. Screenshot exhaustion permits state-only calls. State exhaustion requires a new session. Close/cancel/restart release every held ID and player context. Engine/server idle timeout remains10 minutes. PNG files are artifacts, with recording metadata and hashes, not base64 histories.

## Non-interactive script (data only)

```sh
node scripts/game.mjs playtest game.json --out work/trial --script work/test.json
```

```json
{"version":1,"steps":[
 {"operation":"advance","frames":24},
 {"operation":"observe","mode":"state","entityIds":["player"],"fields":["health"],"diagnostics":[]},
 {"operation":"assert","path":"entities.0.health","op":"gt","value":0},
 {"operation":"restart"},
 {"operation":"close"}
]}
```

Open is implicit with normal start options; the same Lab implements every operation. At most256 steps/256KiB script. Assertions read the last observation through a bounded dot path; operators eq/ne/lt/lte/gt/gte/exists/includes. No expressions, code, arbitrary object writes or runtime overrides. A failed assertion stops, saves the recording and closes the session; CLI exits nonzero. stdout is JSON with dispatched inputs/frames/assertions/errors/final observation/artifact paths; result.json, recording.json and requested PNGs are saved. Native game randomness remains uncontrolled, so recorded inputs guarantee scheduling, not identical random outcomes. JSON-lines stdin remains available for interactive and piped decisions.

### F: focused profiling and resources

`start_playtest` accepts `profiling:false` to omit CPU timing and encounter sampling. Default true preserves existing Lab behavior. Ordinary exported games do not enable these profilers. Existing E input/rule/gameplay diagnostics retain their bounded contracts.

Use `observe_playtest` with `mode:"state"`, selected object fields and `diagnostics:["profile","resources","quality"]` for technical diagnosis; omit unwanted categories with `diagnostics:[]`. These extend the existing operation, not a second Lab. At most12 diagnostic category names are accepted; existing64KiB payload/observation/image/history limits remain. CLI and scripted Playtest forward these same operations/options.

`profile` preserves summed `ms`, step/frame count and worst step. Its `distributions` hold at most32 categories ×256 recent samples. Mean/worst/count cover the lifetime since `startProfile`; median/p95/windowMean/windowWorst cover the retained window. `stopProfile` releases the history and detaches NavMeter; start resets. Phase times are CPU elapsed time, not self-time or GPU execution. Navigation is nested inside behaviors; resources do not consume its measurement window. Explicit Lab screenshot render submission and observation projection are separate categories. Observation projection excludes browser-tool transport, PNG encoding and later Node JSON serialization. No profiler claims every subsystem has a separately isolated timer.

`resources` separates active counters, pools, caches, retained entries, notification state and renderer object counts. Navigation bytes include exact typed-array lengths plus existing estimates for JS state. Counts are not GPU-memory bytes. Runtime does not collect JS heap; a separate CDP experiment can do so when justified. Overlap counters cover declared scene/custom rules and live owners; compiled sub-rules and empty/weak states are explicitly excluded. Pending inputs are Lab-owned and reported separately. Read counters before/after scene changes without mutating gameplay; a retained destroyed Game can still own retained arrays even though its canvas and simulation have stopped.

`quality` returns bounded runtime facts/notes with stable codes, severity, scene/path, observed/expected condition and suggested repair. Callback rejection/truncation, overlap capacity, unrepresented warnings, decorative drops, input-gate intersections and deferred notices are distinguishable. Decorative drops and intentional notice deferral are notes, not proof of a defective or unfun game. Counters follow their existing lifecycle scopes; use collision/onboarding details for reasons before changing gameplay.

The official Lab disables the exported player's five-second DOM branding overlay: its real-time timer is outside the manual gameplay clock and otherwise changes same-frame screenshots. Published/exported games keep the watermark. Gameplay, native input and canvas rendering are unchanged.
