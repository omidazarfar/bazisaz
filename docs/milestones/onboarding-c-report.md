# C — Onboarding and declarative sequences: report

Milestone 2, increment C. Date 2026-12-06. Branch `claude/friendly-rubin-qnwfip` from main `82ec0c3` (B2 merged).
**Status: implemented and tested; draft PRs; not merged.** This is the C review checkpoint. D, E, F and audio A3
have not been started.

The aim was not to put words on the screen. It was to give game-making agents one reliable, reusable way to teach a
mechanic and to run a timed gameplay moment (a boss's entrance, a door opening, a reward), without rebuilding the
timers, flags, highlight objects, input locks and their clean-up in rules for every game.

Code: `src/runtime/sequence.ts` (sequences and the shared `Waiter`), `src/runtime/tutorial.ts` (tutorials, overlay,
persistence), input gates and hooks in `src/runtime/Game.ts`, the blocks in `src/blocks/actions/sequence.ts` and
`src/blocks/triggers/sequenceDone.ts`, limits in `src/format/limits.ts`, checks in `src/format/validate.ts`
(`checkOnboarding`), the editor section `src/editor/OnboardingPanel.tsx`. Evidence: [`evidence/c/`](evidence/c/).

## 1. Baseline (what existed before C)

Read before writing anything: the rule engine (`runRules`, triggers keyed by rule id), the `wait` action, messages,
input, the on-screen UI, saving, the playtest lab, and BLINKSTRIKE's own onboarding.

| Area | What there was | Why it fell short for onboarding |
|---|---|---|
| Timing | `wait` inside a rule: the rest of that rule's actions are queued at `time + seconds` (`Game.waiting`). | No step that waits for an *event*; no timeout; nothing owns the queued actions, so a scene change or a second start cannot cancel or restart them; no way to ask "is it running?". |
| Coordination | Messages (`send` → next step), variables as flags. | A 3-step lesson needs a step variable and one rule per step guarded by it (§7). Every exit path (done, skip, scene end) must be written by hand. |
| Input | Taps, swipes, keys, the stick, pad buttons, all always live. | No way to hold input back during a lesson, or to let only the taught target through. Turning a behaviour off by setting its speed to 0 works but must be undone on every exit. |
| UI | Text objects, `say`, `floatText`, screens. | No highlight, no pointer that follows a target or points off-screen, no gesture hint, no Skip, no progress. Everything is a hand-placed object. |
| Saving | Saved variables (`save:<appId>:<name>`), guarded localStorage. | Enough to remember "seen", but the author writes it; no versioning ("show it again after I changed it"). |
| Lab | Observes variables, objects, rules fired. | Cannot say which lesson step is showing, what it waits for, or what input is held. |
| BLINKSTRIKE | A one-line how-to on the title and wave banners. Owner: "no effective tutorial, it took me a while to understand the game". | Findings C1 in [`professional-gameplay.md`](professional-gameplay.md). |

## 2. Architecture

```
scene.sequences[]  ── SequenceDirector (one per game, reset with the scene)
   run: step index, Waiter | do | wait | together(children), owner of its gate and its children
scene.tutorials[]  ── TutorialRunner (one showing at a time, queue ≤ 8)
   active: step, Waiter, overlay (Pixi Container in screen space), gate "tutorial:<id>"
Waiter (shared): a trigger asked as a rule with its own id (seq:<id>:<n>, tut:<id>:<step>), a condition,
   a wait, a timeout. Listens from the pass after the step began. Asked with the rules (observe), read after them.
Game: gates (per owner: kinds + allowed target) → applyGates() before play, restoreGates() in finally
```

Order within one game step: `takeTaps` (Skip and "tap to continue") → `applyGates` → physics/behaviours →
`runRules` (ended sequences/tutorials become visible to `sequenceDone`/`tutorialDone`; waiting steps **observe**
their triggers; the rules run) → queued `wait` actions → `sequences.step` → `tutorials.step` → effects →
`restoreGates` (finally). The overlay is drawn after the shade, in screen space, hidden while paused.

### C1 Sequences

A sequence is a list of steps; each step is exactly one of `do` (actions, run at once), `wait` (seconds or an
amount), `when` (+ optional `condition`), `condition` (waits until it holds) or `together` (start other sequences
and wait for all). Any waiting step may have `timeout` with `ifTimeout` `next` | `stop`. Options: `autoStart`,
`again` (`ignore` | `restart`), `block` (input kinds held while it runs).

Semantics (each guarded by a test, §5):

- **One run per sequence.** Starting a running one does nothing (`again: ignore`) or stops and restarts it.
- **Same-moment rules.** A run started during a pass first moves in the next pass; any number of immediate steps
  (`do`, satisfied waits) run in one moment, capped at 64 per run per moment (the rest continue next moment).
- **A trigger listens from the next pass**, so the tap that ended one step never ends the next.
- **Waits are anchored** to when the step began, so a chain of waits does not drift with frame time.
- **The step sees what the rules saw.** Waiting steps ask their trigger at the same moment as the scene's rules,
  before any rule acts. Found by the authoring benchmark (§7): a rule that destroys the coin the player touched
  used to hide the touch from a step listed after it. Test S.
- **Ownership.** A `together` group owns its children: stopping the group stops them. Stopping a run releases its
  trigger memory (`forgetRule`), its gate and its children. A scene change ends everything.
- **Ends are events.** `sequenceDone {name, how: any|finished|stopped|timedOut}` fires once, in the next step.

### C2 Tutorials

A tutorial is a list of steps shown one at a time: `text` (≤ 160 characters), optional `target` (ringed), `gesture`
(`tap`, `doubleTap`, `hold`, `drag`, `swipeLeft/Right/Up/Down`, `arrow`), `block`, `do` (on entering), `done` (on
completing), and what ends it: `when` and/or `condition`, `wait` (seconds), or nothing (a tap continues). Options:
`start` (`firstPlay` default, `always`, `action`), `version`, `skippable` (default true), `finish` (actions on both
complete and skip), `ifGone` (`wait` | `next`), `timeout` + `ifTimeout` (`next` | `skip`).

One shows at a time; others queue (≤ 8). `tutorialDone {name, how: any|completed|skipped}`. The action
`tutorial {name, op: start|replay|skip|forget}`.

### C3 Visual guidance

Drawn by the engine, nothing for the author to place: an instruction panel that moves away from the target and from
the on-screen controls; progress dots; a pulsing ring around the target, or an arrow at the screen edge when the
target is off-screen; an animated gesture hint; a Skip button; a tick when a step is done. Respects reduced motion,
hidden while the game is paused. At most 6–7 overlay objects at a time (measured, §8).

Rejected: dimming the rest of the screen. It hides the game the player is being taught to read, and for a moving
target it would need a per-frame mask; the ring and the panel were enough in every recipe.

### C4 Input gating

Kinds: `move`, `jump`, `tap`, `swipe`, `drag`, `keys`, `pad`. Each owner (`tutorial:<id>`, `sequence:<id>`) holds a
set; the game holds the union. `applyGates()` drops held-back taps, swipes, drags, pad presses and key presses, and
swaps the live key, pointer and tilt maps for filtered views for the step; `restoreGates()` puts them back in
`finally`, so nothing is lost even if a rule throws. A tap on the step's own target always gets through. The jumper,
the climb code and on-screen controls respect `blocked('jump')` and the control kind. Released on every exit (done,
skipped, timed out, stopped, scene end); a key still held then counts again, so nothing sticks. Not applied while
paused.

### C5 Skip, replay, persistence

Skip: the button, or `tutorial {op: skip}`; runs `finish`. Persistence: when a tutorial completes or is skipped,
its `version` is stored under `save:<appId>:#tutorial.<id>`; `firstPlay` starts it only if the stored version is
lower. Raising `version` shows it again to everyone. Storage that throws (private mode) falls back to memory and the
lab says so. `replay` starts it again whatever was stored; `forget` deletes the stored version. The editor's
"دوباره نشان دادن در پیش‌نمایش" deletes it for the preview.

### C6 Lab diagnostics

`observe` returns `onboarding`: the tutorial showing (step id, text, what it waits for — `input` | `event` |
`condition` | `timer` | `tap to continue` —, the completion in words, waited seconds, timeout left, target state
`shown` | `offscreen` | `hidden` | `gone` | `none`, held input, Skip box, overlay visible, a note saying why a step
was passed or what is missing), the known tutorials with stored versions, each running sequence (step, kind, wait
left, children, held input), input gates by owner, storage mode, the last ended runs with how and why, and counts
(started, ended, steps, overlay built/destroyed, overlay objects). Null for a scene with none (old games unchanged).

## 3. Schema and example

```json
"tutorials": [{ "id": "basics", "version": 1, "finish": [{ "type": "setVariable", "name": "ready", "op": "set", "amount": 1 }],
  "steps": [
    { "id": "hello", "text": "Welcome! Tap to begin." },
    { "id": "move", "text": "Drag to reach the flag", "target": { "by": "id", "id": "flag" }, "gesture": "drag",
      "when": { "type": "touch", "a": { "by": "id", "id": "player" }, "b": { "by": "id", "id": "flag" } } },
    { "id": "zap", "text": "Tap the drone!", "target": { "by": "id", "id": "drone" }, "gesture": "tap", "block": ["move"],
      "when": { "type": "tapObject", "target": { "by": "id", "id": "drone" } }, "ifGone": "next" }
  ] }],
"sequences": [{ "id": "door-open", "block": ["move"], "steps": [
  { "do": [{ "type": "shake", "strength": 8 }] }, { "wait": 0.6 },
  { "do": [{ "type": "glide", "target": { "by": "id", "id": "door" }, "x": 250, "y": -80, "seconds": 0.8 }] },
  { "wait": 0.9 }, { "do": [{ "type": "setVariable", "name": "open", "op": "set", "amount": 1 }] } ] }]
```

The catalogue (`docs/agents/catalogue.*`) documents `Sequence`, `SequenceStep`, `Tutorial`, `TutorialStep`, the two
actions and the two triggers, with examples taken from the sample game it validates.

**Validation** (`checkOnboarding`, the same checks for the CLI, MCP, editor and player) refuses, with where and how to
fix: unknown fields and wrong types; over the limits; a step that is not exactly one kind; `wait` inside `do`;
triggers that cannot work in a step (`start`, `called`, `asked`); `together` naming a missing sequence, itself, a
circle, or nesting deeper than 4; a sequence that restarts itself with no time between (a zero-time loop); tutorial
ids not unique in the game; a target or gesture that does not exist; a `wait` mixed with `when`/`condition`; a
timeout without something to wait for; a step that blocks the very input it waits for (e.g. `block: ["tap"]` and a
`tap` trigger). 49 checks in `onboarding-checks.smoke.mjs` (N, Q).

A strict "this sequence is never started" check was tried and removed: building a game step by step through MCP
adds the sequence before the rule that starts it, so the check refused every second call (found while writing the
recipes).

## 4. Upstream patterns: adopted and rejected

Sparse clones at the revisions listed in [`../research/upstream-adoption.md`](../research/upstream-adoption.md) §0.
**No code was copied**; the files below were read as design references.

| Source (revision, file) | Pattern | Decision |
|---|---|---|
| Phaser `b7a2fd6`, `src/time/Timeline.js` | Every event that is due runs in the same update, not one per frame. | **Adopted**: immediate steps run in one moment (capped at 64). |
| Godot `5ba7e0a`, `scene/animation/tween.cpp` | Time left over after a step is carried into the next; an infinite-loop guard; tweens bound to a node die with it; pause modes. | **Adopted**: anchored waits; the zero-time loop check and the per-moment cap; runs owned by the scene; nothing moves while paused. |
| HaxeFlixel `8438eb1`, `flixel/util/FlxTimer.hx` | A looping timer subtracts its period rather than resetting to zero (no drift). | **Adopted** (same idea as anchoring). |
| Bevy `f346067`, `crates/bevy_state/src/state_scoped.rs` | Entities scoped to a state are removed when it is left. | **Adopted**: sequences, tutorials, gates and trigger memory are scene-scoped and cleared on reset. |
| Bevy `f346067`, `crates/bevy_ecs` messages (double buffer) | A message is readable for exactly the update after it was sent. | **Adopted**: `sequenceDone`/`tutorialDone` see an end in the next step, once (`endedNow`/`endedLast`), as messages already did. |
| Bevy `f346067`, `crates/bevy_time/src/virt.rs` | A pausable virtual clock separate from real time. | **Confirmed**: game time already stops on pause; the overlay's own animation uses the unscaled clock. |
| Defold `712ea9b`, `engine/gameobject/src/gameobject/gameobject.cpp` (`DispatchInput`, input focus stack) | Whoever holds input focus may consume an action; consumed actions do not reach those below. | **Idea only** (licence §4a): gates are owners that consume input kinds; implemented independently, no code or structure taken. |
| Effekseer `b570008` | — | Not relevant to C (effects: increment D). Not consulted. |
| Full-screen dimming with a cut-out (common in mobile tutorial kits) | — | **Rejected** (§2, C3). |
| Named input actions (Godot InputMap, Defold input bindings) | Gate by action name instead of by kind. | **Later**: Bazisaz has no named actions; kinds cover every control it has. |

## 5. Test results

`scripts/sequence.smoke.mjs` plays every scenario in the real player on a manual clock, with games made only of
official blocks: **80 checks, 80 passed** (A–M, O, P, R, and S added in this increment). `scripts/onboarding-checks.smoke.mjs`:
**49 checks, 49 passed** (N invalid configurations, Q backward compatibility). Both run in `npm test` and CI.

| | Scenario | Guards against |
|---|---|---|
| A | Steps in order, waits anchored | drift, skipped steps |
| B | A trigger step does not end on the event that ended the previous step | double advance |
| C | Timeouts: `next` and `stop` | stuck runs |
| D | `together`: waits for all; stopping the group stops the children | orphans |
| E | Restart and ignore | duplicate runs |
| F | Scene change mid-run | leaks across scenes |
| G | Tutorial: one at a time, queue | overlapping lessons |
| H | Input gates: held kinds dropped, the target's tap allowed, released on every exit | stuck input |
| I | Persistence: first play, version raise, replay, forget | lesson every time / never again |
| J | Storage that throws | crash in private mode |
| K | Pause | lesson moving while paused |
| L | Skip button and "tap to continue" do not leak a tap to the game | accidental actions |
| M | Tap grace after a scene starts | the PLAY tap ending step 1 |
| O | 15 fps | frame-rate dependence |
| P | Stress: 32 sequences restarting each other, tutorial started/skipped 20×/s, 20 s | unbounded growth |
| R | A tutorial step spawning enemies that navigate round a wall (B2) under attack slots (B) | integration |
| S | A step waiting for the event a rule answers by destroying an object | missed events |
| N | Invalid configurations refused with where and how to fix | silent failure |
| Q | Every shipped game passes exactly as before; a game with none starts none | silent enabling |

The 7 recipes (§6) are each built with the MCP tools and played by `learning.smoke.mjs`.

## 6. Authoring support

- **Recipes** (`docs/agents/recipes.json`/`.md`): `first-run-movement`, `tap-to-attack`, `collect-and-unlock`,
  `contextual-ability`, `gameplay-sequence`, `boss-intro`, `skip-and-replay`.
- **AGENTS-GAMES.md**: section "Tutorials and timed sequences". **docs/agents/playtest.md**: the `onboarding`
  observation. **GUIDE-fa.md**: "آموزش قدم‌به‌قدم و دنباله‌ی کارها".
- **MCP**: no new tool. `change_scene` takes `tutorials` and `sequences` (its description says so); a tool only to
  raise the count was not added.
- **Editor**: section "آموزش و دنباله‌ها" in the game panel: a tutorial's start, Skip, version and each step's words;
  add a read step, remove a step or tutorial; reset "seen" for the preview; sequences described in words with
  `autoStart` and `again`. Targets, triggers and blocks are edited as JSON by agents (limit, §10).

## 7. Authoring productivity (measured, not claimed)

`scripts/benchmarks/c-authoring-bench.mjs`, output in [`evidence/c/authoring-bench.json`](evidence/c/authoring-bench.json).
The same 3-step tutorial (reach the flag, collect the coin, tap the enemy with movement held), first play only,
with Skip and replay, written (1) with the rules that existed before C and (2) with a tutorial. Both pass the
validator; both are then played in the real player.

| Onboarding part only (the game is the same) | Rules before C | Tutorial |
|---|---|---|
| Rules | 6 | 1 (replay) |
| Actions | 35 | 2 |
| Helper objects (hint text, pointer, Skip button) | 3 | 0 |
| Helper variables (step, done) | 2 | 0 |
| Lifecycle actions (show/hide, move pointer, step and done flags, speed lock/unlock) | 28 | 0 |
| Conditions on the step number | 4 | 0 |
| JSON written | 3 698 bytes | 808 bytes |
| MCP calls (one per rule/object/value, one `change_scene`) | 11 | 2 |
| First draft worked | **No**: step 2 never ended (rule order) | Yes |
| Drafts to a working tutorial | 2 | 1 |
| Ends only when done · movement held on step 3 · completes · movement back · stays finished after reload · replay · Skip · movement back after Skip | all yes (2nd draft) | all yes |

What the numbers do not show: the rule version's "highlight" is a box moved by hand (no ring, no off-screen arrow,
no gesture, no progress, no panel placement), and each new exit path needs its own clean-up actions. The first
draft failed because the coin rule, listed first, destroyed the coin before the tutorial's rule asked about it;
the same failure existed in the engine's tutorial too, and is fixed (§2, test S).

Iterations recorded while writing the 7 recipes with the MCP tools (every one caught by the validator with a fix):
`floatText` needs `size`; `flash` needs `seconds`; `"powerUp"` is not a feedback event; a rule naming a tutorial or
sequence before it exists; plus one test-length fix. None reached the player. Not measured: wall-clock time of a
person or a model (no controlled experiment was run).

## 8. Performance

Headless Chromium in this container (not a phone; no device claims). `scripts/benchmarks/c-onboarding-bench.mjs`:
a game of 120 moving objects, 1200 frames at 60 fps on a manual clock, 3 runs per case; time per game step.

Final run (`bench-3.json`, engine with the observe fix), ms per game step; "runs" are the three run means:

| Case | Mean | p95 | Worst | Runs | Owned at the end |
|---|---|---|---|---|---|
| No onboarding, this build | 0.161 | 0.40 | 3.6 | 0.161 / 0.155 / 0.166 | trigger memory 1 |
| No onboarding, baseline build `82ec0c3` (before C) | 0.230 | 0.50 | 2.4 | 0.256 / 0.181 / 0.254 | trigger memory 1 |
| A tutorial showing (ring, gesture, panel, gate) | 0.180 | 0.43 | 2.9 | 0.200 / 0.168 / 0.170 | 1 gate, 6 overlay objects |
| 32 sequences waiting on a touch trigger | 0.434 | 0.73 | 3.5 | 0.334 / 0.479 / 0.488 | 32 runs, trigger memory 33 |
| 32 sequences waiting on a condition | 0.226 | 0.53 | 3.7 | 0.250 / 0.251 / 0.176 | 32 runs |
| 32 sequences restarting every ~0.06 s | 0.243 | 0.57 | 2.6 | 0.288 / 0.217 / 0.224 | 32 runs, ~10 000 started/ended |
| Tutorial + 32 timer sequences | 0.333 | 0.77 | 2.5 | 0.315 / 0.337 / 0.347 | 32 runs, 1 gate, 6 overlay |

Reading: **idle cost is nil** — with no onboarding this build is not slower than the build before C (the difference
is within the run-to-run spread, e.g. 0.181–0.256 ms for the baseline). A tutorial showing adds about 0.02 ms. A
waiting `when` step costs what the same trigger costs in a rule: 32 touch waits add about 0.27 ms (each is a touch
query), conditions and timers about 0.07–0.08 ms. Worst frames (2.4–3.7 ms) are of the same size in every case,
including the baseline (garbage collection and the headless browser), not caused by onboarding. Earlier runs
(`bench-1.json`, `bench-2.json`) agree within noise.

Ownership after 20 s: trigger memory 1 + one per waiting `when` step (33 with 32 touch waits), overlay objects ≤ 6,
`started = ended + running` in every case; the history of ended runs is capped at 16 (the reading shows the last 8). The stress test P (20 s, 3 000+
sequences, 400 tutorials) ends with overlay built − destroyed = 1 (the one showing).
`bench-1.json` is kept as recorded; its "touch" case was invalid (the 32 sequences finished at once because the
movers touched the hero), fixed in `bench-2.json` by an unreachable target.

## 9. Backward compatibility

`sequences` and `tutorials` are optional. A game without them: no runner work (an early return), `readOnboarding()`
null, nothing drawn, no input filtered. Every game and fixture in the repository passes `validateProject` exactly as
before (Q). No tutorial is ever added to an old project (no migration, no default). The catalogue's counts grew by 2
triggers and 2 actions.

## 10. Demo

**Spark Courier** (`docs/milestones/demos/make-spark-courier.mjs`): an original portrait game. Collect six sparks
(they charge PULSE), zap drones by tapping, PULSE clears every drone; when all sparks are taken, the door-opening
**sequence** runs (camera, shake, the door glides away, "DOOR OPEN"); past the door, the Hive Core's entrance
**sequence** (input held, it glides in, title, shake, then the fight).

- **Build A — minimal onboarding**: one line of instructions that disappears after 5 s, as a game had before C.
- **Build B — tutorial**: welcome → move (ring on the spark, drag hint, taps held) → collect two more (condition) →
  zap the drone (movement held) → PULSE (two drones appear, movement held) → a combined step (grab a spark while a
  drone chases; 25 s timeout) → good luck. First play only; Skip throughout.

The builds differ only in onboarding (`make-spark-courier.mjs --check`). Both pass `game.mjs check` with no
warnings. `verify-spark-courier.mjs` plays each from the title to the boss's defeat in the real player: B shows all
7 steps in order and completes; both sequences finish in both builds; no page errors. Exported through the editor's
exporter into the playtests repository (`spark-courier-a/`, `spark-courier-b/`). Not yet played by a person.

BLINKSTRIKE (all builds) and Narrow Ways were not touched.

## 11. Commits, PRs, CI

Engine branch `claude/friendly-rubin-qnwfip` (from main `82ec0c3`), draft PR
[omidazarfar/bazisaz#7](https://github.com/omidazarfar/bazisaz/pull/7):

| Commit | What |
|---|---|
| `eaf89934a30d1afbb2c9ddeb03048e864290fb31` | C1–C5: sequences, tutorials, guidance overlay, input gates, persistence |
| `cb5cb71d08e604723a587275accdcc5940cacf62` | Authoring: 7 recipes, docs, editor panel, MCP description, lab doc, benchmark |
| `825a745af3207460938ad18887528430238249fb` | Steps observe their triggers with the rules (test S); authoring benchmark; demo; report and docs |
| `34398a29eaf95e4b36fff4effa9c03a97ee8a4a6` | CI matrix runs `onboarding-checks.smoke` and `sequence.smoke` (the demos are exported from this engine) |
| `539aa4a523c487520cbf87b7a1157e3bea1fd5d3` | Codex report (last commit CI ran on) |
| later commits | report and handoff text only |

Playtests: branch `claude/friendly-rubin-qnwfip`, commit `6164dcf1594a99fcd0c244a6c860beb5649aa7de`, draft PR
[omidazarfar/bazisaz-playtests#7](https://github.com/omidazarfar/bazisaz-playtests/pull/7).

**CI** on `539aa4a`: [run 47669799837](https://github.com/omidazarfar/bazisaz/actions/runs/47669799837): build
success, **26 of 26 test suites success**, including the new `onboarding-checks.smoke` and `sequence.smoke`.
`navigation.smoke` took 31 min (15 min on the previous run); it passed, and the slower run is classified as runner
speed, not a failure. The run on `34398a2` was cancelled by the next push (concurrency), not failed.

**Local run** (this container, `CHROME_PATH=/opt/pw-browsers/chromium`): every suite of the `npm test` chain was run.
Everything passed except 4 checks, all **known timing flakes** recorded as failing in this container before C
(PROJECT-STATE, B checkpoint): smoke "floating words: they rise" and "day and night"; art "entrances: a pop waits
its delay"; editor "applied particles survive reopening the editor". They are real-clock checks; all pass in CI.
`npm test` itself stops at the first failing suite (smoke.mjs), so the suites after it were run one by one.
Totals: catalogue … navigation all pass; onboarding-checks 49/49; sequence 80/80; smoke 475/477; contact 32/32;
fixtures 24/24; stress 5/5; art 56/57; editor 370/371; web 12/12; server 33/33; mcp 87/87; learning 39/39 (with
the 7 new recipes); playtest passes.

## 12. Limits and what is not done

- **Gestures**: the lab can tap but cannot drag or swipe, so drag/swipe steps are tested through the keyboard and
  triggers, not as real drags. Real-touch gestures belong to E.
- **No named input actions**: gating is by kind (`move`, `tap`…); "hold back only the dash button" is done by
  `block: ["tap"]` plus the button as the step's target.
- **Editor**: edits texts and settings; targets, triggers, blocks and sequence steps are JSON (agents write them).
- **Overlay vs HUD**: the panel avoids the target and the on-screen controls, but the Skip button sits top-right
  regardless of the game's own HUD (in the demo the Lives text was moved). A HUD-aware placement is a follow-up.
- **One tutorial at a time** by design; a second waits in the queue.
- **No human rating yet**; no device measurement.

## 13. Recommendations for D

- Use sequences for effect choreography (a hit's flash → shake → particles → slow-motion as steps) instead of
  `wait` chains, so D's effects inherit ownership and clean-up.
- Effects started by a sequence step should end with it (owner = the run), as gates do.
- Keep the overlay's draw budget (≤ 7 objects) as a reference for D's effect budgets.

---

# Part II — C final: technical hardening and onboarding UX (2026-12-06)

Started from the independent review of engine head `8f8ced3` and the owner's evaluation recorded on main `6a65198`
(merged into this branch, all records kept). Human result so far: objective understanding **A = 1/5, B = 1/5**; the
other 7 criteria were **not rated**; no preferred version. Owner's words (verbatim): "The A doesn'thave any tutorial at
all, so nothing from that, but the tutorial on B was not that good, it was ok at pointing and showing something, but
the text must come near the pointing area, I didn't notice that the text is changing. Also it just was the guide for
level1, I didn'tknow what to do in next level, for new things it must say something". A bot completing B was never
taken to mean B was understood.

What each problem was (§3 of the brief):

| Problem | Kind |
|---|---|
| Groups adopting running sequences; stop by id after a restart; parent losing a restarted child | engine capability defect |
| One gate owner's exception opening another owner's block; a permitted tap reaching objects underneath and "tap anywhere" | engine capability defect |
| `restoreGates` guessing a scene change from an empty filtered map (a finger held through a move gate was lost) | engine capability defect |
| `ifGone: next` pre-empting the player's observed tap; condition judged only after the rules | engine capability defect |
| Unbounded `endedNow` under churn (200 ends in one moment = 200 entries, `sequenceDone` fired 200 times) | engine capability defect |
| The words in a panel far from the pointed object; a step change hard to notice | engine default-design problem |
| No way to say *why*; no lesson queue diagnostics; no hint style | engine default-design / capability gap |
| Only level 1 taught; nothing when the door opened or at the Hive Core | agent-authoring / game-specific design problem (the engine already allowed per-scene and `start: "action"` lessons) |
| Objective not on screen | agent-authoring problem (recipe, no new field) |

## A. Technical hardening

### A1. Verification of every concern (deliverable 1) — before/after

`scripts/onboarding-hardening.smoke.mjs` (48 checks, scenarios 1–3, 5–23) was written **before** the fixes and run on
the unfixed engine: [`evidence/c-final/hardening-before-fix.log`](evidence/c-final/hardening-before-fix.log) — 23 pass,
**22 fail**, confirming: adoption (2), parent lost on restart (3), no ownership note (1), unbounded ends (6), exception
bypass and missing conflict diagnostics (11–13), lost held finger (14), overlap leak (18), no tutorial-owned
demonstration (7), `ifGone` pre-empting the tap (19–20), gone/done not distinguished (21), condition after the rules
(23). Two scenario set-ups were wrong at first and were corrected (14 read the position after steering began; 23's
coin touched the hero before the step existed); the corrected scenarios were re-run on the unfixed engine and fail
there too ([`hardening-before-fix-revised-14-23.log`](evidence/c-final/hardening-before-fix-revised-14-23.log): 3 of
6 fail — finger lost, condition). After the fixes: [`hardening-after-fix.log`](evidence/c-final/hardening-after-fix.log)
**48/48**. Scenario 4 (restart invalidating the parent) is covered by 3; 9–10 by the scene-change scenario.

### A2. Sequence ownership policy (deliverables 2–3)

- Every run has a **uid**; a restart is a new run. A `together` step keeps `{id, uid, owned}` per child.
- A group **owns only the runs it starts**. A sequence already running (on its own, or owned by another group) is
  **waited for by uid, never adopted, restarted or stopped** by that group; the lab note says who owns it
  (`"group-b" waits for "child", owned by "sequence:group-a"; it does not own it …`).
- A child is done when no run with its uid exists. `again: "restart"` by an action keeps the run's owner and parent,
  and the group's entry takes the new uid, so the group waits for the new run.
- Stop and timeout stop only **owned** children **with the matching uid** (recursively); a bystander or a run started
  again by someone else survives.
- Nesting is bounded (depth 4, as before); a group that would wait for one of its own ancestors is refused at runtime
  with a note (the validator already refused static cycles).
- `ifStopped` (new, optional): actions when a run is stopped or times out (not on finish, not on scene end); nested
  stops bounded (8).
- Ends are coalesced: one `sequenceDone` entry per sequence and outcome per moment, with `count`; at most 32 distinct
  per moment (note if more); `endedKept()` reports the peak (scenario 6: 200 start/stop pairs → peak ≤ 32, the rule
  fires once).

### A3. Gating and pointer semantics (deliverable 4)

- **Intersection**: input of a kind gets through only where every owner holding it allows it. A tap allowed by the
  tutorial on the drone is held back while a cut-scene holds all taps; when the cut-scene ends the tutorial's own
  exception works again; releasing one owner keeps the others (scenarios 11–13).
- A tap let through carries `only` (the objects it may reach): `tapObject`, `hitsTag` (jump buttons, `asked`), the
  interact prompt honour it; `useItem` and "tap anywhere" (`tap`, `screenTapped`) ignore it (scenario 18).
- **Essential navigation**: an object a `tapObject` rule answers with `pause` is never held back; Skip is the
  tutorial's own and is taken before the gates.
- On-screen buttons pass only if every owner holding their kind names their group.
- Lab: `inputConflicts` (owners whose exceptions cannot all hold) and `inputDecisions` (last 8 taps: let through for
  which objects, or held back by which owner).
- **Pointers**: `restoreGates` now knows a scene began during the step from a scene counter set by `loadScene`, not
  from an empty filtered map. Held through a gate → steers again after (14); released while held back → not
  resurrected (15); two fingers, one dragging during a move gate → both survive (16); scene change → fingers held
  over, none live, no gate (17); restore runs in `finally` (an exception in the step still restores). Pointer cancel
  takes the same window listener path as pointer up. Pause: gates are not applied while paused (the step does not
  run). These are synthetic PointerEvents in headless Chromium (pointerType touch); **no real-touch validation**.
- Not done: named input actions (increment E).

### A4. Tutorial-owned work (deliverable 5)

Contract: a step's **`play: "<sequence>"`** is a demonstration owned by `tutorial:<id>`, started when the step begins
and stopped (by uid, with its `ifStopped` clean-up) when the step ends in any way: done, Skip, timeout, target gone,
replay, scene change (scene change: quietly, the objects go anyway). If that sequence already runs, the step does not
take it (note). Everything in `do`, `done`, `finish` is the game's and persists (scenario 8: a sequence started by
`do` survives Skip). The validator refuses `play` of a missing or `autoStart` sequence. Scenarios 7–10: no orphaned
sequence, gate, queued action, trigger memory or shown object; replaying twice never runs two demonstrations.

### A5. Event and missing-target semantics (deliverable 6)

Order in one moment: Skip / tap-to-continue → gates → waiting steps **observe** their triggers with the scene's rules,
before any rule acts → rules → queued actions → sequences → tutorial: **an observed event first** (done), then
`ifGone` (gone), then timeout. `lastStep.how`: `done` | `gone` | `timeout` | `skip` | `stopped`; `done` actions run
only for `done`, exactly once (19–21). Hidden is not gone (22: `target: "hidden"`, the step waits). A condition with
an observed trigger counts if it held **at the event** or **after that moment's rules** (23 and sequence.smoke B both
hold).

### A6. Bounds (§9)

| What | Bound |
|---|---|
| runs | one per sequence, 32 sequences per scene |
| `together` | 8 wide, 4 deep; ancestor refused at runtime |
| ended per moment | 32 distinct (sequence × outcome), counted |
| history | 16 sequences, 12 tutorials (consecutive identical ends coalesced) |
| immediate steps | 64 per run per moment |
| nested stops (`ifStopped`) | 8 |
| tutorial queue | 8 |
| notes | 8 each |
| input decisions | 8 |
| HUD boxes considered | 24 |
| contexts | one per run / tutorial, replaced (not accumulated) |


## B. Onboarding UX

### B1. Placement architecture (deliverable 7) — "the text must come near the pointing area"

`src/runtime/callout.ts` (pure, testable) + `tutorial.ts`:

- With a `target`, four candidates (below, above, right, left) at a gap from the target's screen box, each pushed
  inside the safe area (screen minus a margin). Score = distance to the target (normalised) + covering the target ×4
  + covering a reserved box (on-screen controls incl. the resting stick ×3, HUD = `fixed` objects ×1.5, Skip ×3; any
  cover costs at least half its weight) + how far it was pushed from the edge ×0.6; a tiny order bias breaks ties.
- **Hysteresis**: the side used last stays unless another is better by 0.25 or the kept one covers something; the
  card follows its place smoothly (exponential, ~70 ms), snapping only on a new step or with reduced motion.
- A **pointer** (triangle) joins the card's facing edge to the target; wide targets (HUD lines) get a rounded frame,
  not a huge ring.
- **Off screen**: the edge arrow, and the words placed next to the arrow (`mode: "edge"`).
- **Gone or hidden target**: the panel (the first layout) with `fallback` "the target is gone/hidden" in the lab.
- `placement`: `auto` (default) | `above` | `below` | `left` | `right` (forced, still kept on screen) | `panel` (the
  first C layout, for a game that wants it). No target → the panel as before. Old projects without tutorials are not
  touched; a project with a targeted step gets the contextual card (no migration needed).
- Text is laid out **once per step** (card built on step entry; per frame only position, alpha, scale and a few
  Graphics redrawn): scenario 31 checks `overlayBuilt` does not change while the target moves.

Upstream (ideas, no code; §17): Godot `5ba7e0a` `scene/main/viewport.cpp` `Viewport::_gui_show_tooltip_at` (place
beside, flip on overflow, clamp to the visible rect — re-read for this); Phaser `b7a2fd6`
`src/gameobjects/components/ScrollFactor.js` and camera `ignore` (UI at scroll factor 0 = Bazisaz's `fixed`, reserved
here); Godot `Control` anchors / `CanvasLayer` (the overlay is screen-space over the camera, as in C3); HaxeFlixel
HUD cameras and `FlxTween` (screen-space HUD; eased entrance); Bevy state-scoped clean-up and events (ownership and the
one-moment `sequenceDone`, §A); Defold input focus and GUI anchoring (**ideas only**, licence §4a). Effekseer is kept for
D. Rejected: full-screen dimming with a cut-out (hides the game; per-frame mask).

### B2. Noticeable step changes (deliverable 8) — "I didn't notice that the text is changing"

A new step's card fades in (0.28 s) and grows from 0.86 with a small overshoot; its border flashes white and a halo
shrinks over 0.9 s (accent). Reduced motion (`meta.reducedMotion` or the system setting): fade and a steady bright
border only, no scaling. Only a new step does this — a moving target never replays it (36). Completion is distinct:
the ✓ appears where the words were, and the step's `done` actions (feedback, sound) run; the next card enters after.
No new audio work: games use their existing `done` sounds.

### B3. Objectives (deliverable 9)

Audit: text objects already show values (`"Sparks {sparks}/6"`), `setText` changes them, `fixed` keeps them on the
screen, rules give feedback. That covers goal text, progress, updates from rules and completion feedback, so **no
objective field** was added: recipe `objective-line`. The engine gap was the *reason*: new step field **`why`** (≤ 100
letters, smaller, under the action), so goal (HUD line), action (`text`) and reason (`why`) are separate. A step can
target the objective line itself (fixed HUD target) to introduce it.

### B4. Progressive onboarding (deliverable 10)

Already possible and now documented as the pattern (recipes `lesson-per-level`, `contextual-ability`): one tutorial
per scene with `firstPlay` (stage entry), and `start: "action"` lessons started by the rule that makes the new thing
appear. Each lesson is remembered on its own id (25). Several eligible lessons show one at a time, in the order asked
(24; lab `tutorialQueue` with each one's reason, and `startedBy` on the active one). New: **`style: "hint"`** for
optional nudges — no Skip, never takes a tap, may not `block` (validator), ends by trigger/condition/wait; started by
an ordinary rule (`after` + a condition, recipe `stuck-hint`) (26). No global movement lock; no AI director.

### B5. Agent guidance (deliverable 11)

AGENTS-GAMES.md "Onboarding that players understand": the owner's feedback, **14 principles**, genre patterns
(action, puzzle, platformer, collection) and a quality checklist; the tutorial section documents `why`, `placement`,
`style`, `play`, `ifStopped`, the ownership and gate policies and the order in one moment. Recipes (built by the MCP
tools and played by `learning.smoke`): `objective-line`, `lesson-per-level`, `stuck-hint`. Lab doc
(`docs/agents/playtest.md`) lists the new readings. Editor: "why", "placement" (for targeted steps) and "type"
(lesson / hint) fields; GUIDE-fa updated.

### B6. HUD and accessibility (§15)

Reserved: Skip (top right, fixed place), the card itself, progress dots inside it, the objective/HUD (`fixed`
objects), on-screen controls and the resting stick. Tested (`scripts/onboarding-ux.smoke.mjs`, 43 checks): small
portrait 320×568 and wide landscape 960×540 (34), the longest allowed text and Persian RTL words (35, shaped by the
browser; size and placement checked, not read by a person), a target next to a jump button and a HUD line (28), a
target under Skip (29), reduced motion (36). "Large text" (a system text-size setting) has no equivalent in the canvas
player and was not tested. Screenshots: [`evidence/c-final/ux-shots/`](evidence/c-final/ux-shots/).

### B7. Diagnostics (§16)

`onboarding.tutorial.placement` {mode, side, reason (best / kept (hysteresis) / forced), box, target, distance,
covers, fallback, candidates with scores}, `entrance`, `card` {alpha, scale}, `why`, `style`, `startedBy`, `lastStep`,
`playing`; `onboarding.tutorialQueue`; `inputConflicts`, `inputDecisions`; sequences' `owner`, `waitsWithoutOwning`;
notes for ownership refusals and limits.

## C. Performance (§21, deliverable 15)

`scripts/benchmarks/c-onboarding-bench.mjs --compare <previous C dist>`: every case on the previous C build (`8f8ced3`,
built in a separate worktree) and on this one, alternating, 3 runs × 1200 frames each, headless Chromium in this
container (manual clock, 360×640). Heap: garbage collected before and after the frames through the DevTools
protocol; "grew" is before the second collection (a rough view of short-lived allocation, not a count: V8 may collect
during the frames), "kept" after it. Raw numbers: [`evidence/c-final/bench-compare.json`](evidence/c-final/bench-compare.json).
**No phone or device was measured; nothing here is a device claim.**

| Case | Build | Mean ms | p95 ms | Worst ms | Heap grew KB | Heap kept KB | Overlay objects / built | Instances | Gates | Runs | Ended kept / peak | Queue | Waiting actions |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| no onboarding (current build) | previous C | 0.19 | 0.433 | 3.7 | 2373 | 202 | – / – | 122 | – | – | – / n/a | n/a | – |
|  | current | 0.172 | 0.433 | 2.6 | 2459 | 224 | – / – | 122 | – | – | – / n/a | n/a | – |
| a tutorial showing (ring, gesture, panel, gate) | previous C | 0.242 | 0.567 | 3 | 2919 | 261 | 6 / 1 | 122 | 1 | 0 | 0 / n/a | n/a | 0 |
|  | current | 0.228 | 0.5 | 2.6 | 2437 | 259 | 6 / 1 | 122 | 1 | 0 | 0 / 0 | 0 | 0 |
| 32 sequences waiting on a touch trigger | previous C | 0.469 | 0.833 | 2.3 | 2058 | 194 | 0 / 0 | 122 | 0 | 32 | 0 / n/a | n/a | 0 |
|  | current | 0.368 | 0.7 | 2.7 | 2603 | 240 | 0 / 0 | 122 | 0 | 32 | 0 / 0 | 0 | 0 |
| 32 sequences waiting on a condition | previous C | 0.219 | 0.533 | 4.5 | 1922 | 204 | 0 / 0 | 122 | 0 | 32 | 0 / n/a | n/a | 0 |
|  | current | 0.186 | 0.433 | 3.7 | 1938 | 190 | 0 / 0 | 122 | 0 | 32 | 0 / 0 | 0 | 0 |
| 32 sequences restarting every ~0.06 s (timers, events) | previous C | 0.247 | 0.633 | 2.8 | 4451 | 149 | 0 / 0 | 122 | 0 | 32 | 8 / n/a | n/a | 0 |
|  | current | 0.272 | 0.6 | 3.9 | 4208 | 162 | 0 / 0 | 122 | 0 | 32 | 8 / 32 | 0 | 0 |
| tutorial + 32 timer sequences | previous C | 0.293 | 0.7 | 3.2 | 4894 | 257 | 6 / 1 | 122 | 1 | 32 | 8 / n/a | n/a | 0 |
|  | current | 0.289 | 0.733 | 4.6 | 5735 | 255 | 6 / 1 | 122 | 1 | 32 | 8 / 32 | 0 | 0 |
| tutorial following a moving target (camera, HUD, control) | previous C | 0.269 | 0.6 | 2.8 | 2445 | 289 | 6 / 1 | 125 | 0 | 0 | 0 / n/a | n/a | 0 |
|  | current | 0.263 | 0.633 | 2.1 | 2840 | 343 | 6 / 1 | 125 | 0 | 0 | 0 / 0 | 0 | 0 |

Reading: frame time is the same within this machine's noise (every mean between 0.17 and 0.47 ms, both builds; the
largest gap, 32 sequences on a touch trigger, is the current build faster). The card is built once per step
(`overlayBuilt` 1, also while the target moves: case "tutorial following a moving target", and UX scenario 31); the
overlay stays at 6 objects. Ended records are bounded: 8 kept, at most 32 in one moment (`ENDED_PER_MOMENT`), where the
previous build has no peak reading. Heap kept after 1200 frames is 150–340 KB in both builds, including with no
onboarding at all, so most of it is the renderer, not tutorials. The builds differ by up to ~55 KB per case, in both
directions (current higher: moving target 343 vs 289, touch trigger 240 vs 194, no onboarding 224 vs 202; current lower:
condition 190 vs 204, tutorial 259 vs 261); with 3 runs this is within what the no-onboarding case shows, but it was not
studied further and is not claimed to be zero. Instances, gates and running
sequences are equal in both builds. The B2 navigation performance debt recorded earlier is unchanged by C final.

## D. Spark Courier C (§18, §22; deliverables 16, 17, 19)

Built by `docs/milestones/demos/make-spark-courier.mjs` as a third build, `C`, from the same blank game; **A and B are
not overwritten** (rebuilt from the same engine they are byte-identical to the published `spark-courier-a/` and
`-b/`). `--check a b c`: only onboarding differs (C: the GOAL line and its `goal-`/`teach-` rules and its tutorials).

| Owner's feedback | What C does |
|---|---|
| "the text must come near the pointing area" | every step with a target uses the contextual card (`placement: auto`), with a pointer |
| "I didn't notice that the text is changing" | each step enters (fade, grow, accent), dots show the step, a ✓ when a step is done |
| "it just was the guide for level1" | a GOAL line (fixed, top left) changes at each stage: "6 sparks open the door" → "Go through the open door" → "Destroy the Hive Core" → "GOAL COMPLETE!" |
| "for new things it must say something" | `door-lesson` when the door opens (action lesson started by the door rule); `core-lesson` (2 steps) after the Core's entrance; `nudge-move` hint if the player has not moved |

Every step has a short `why` ("The door leads to the Hive Core", "Drones take a life if they touch you", …).

**Export and bot (deliverable 15).** Exported with the verified exporter from engine `a88dd79`
(`export-game.mjs --press Enter --expect-scene yard`: Enter starts the yard, no page errors, no outside request),
then `verify-spark-courier.mjs` played the exported page from the title to the finale with the real 3 lives:

- 10 tutorial steps, each `mode: callout`, 27 px from its target, covering **nothing** (no control, HUD line or Skip):
  welcome below the GOAL line, move right of the spark, collect left, zap left, pulse above the PULSE button, together
  above, go below the GOAL line, door below the door, Core hit below the Core, Core pulse above PULSE.
- GOAL line through its 4 stages; both sequences finished; the Core beaten after 19.2 s of game time; back to the title.
- No page errors, no requests leaving the page, nothing left after play (gates 0, sequences 0, pointers 0).
- `courier-basics` and `core-lesson` completed; **`door-lesson` "stopped" (the scene ended)**: the bot walks through
  the door within the lesson's 2.5 s. A stopped lesson is not remembered as seen, so a player who does the same sees
  it again next time. Kept as found (limitation below).

Pictures, one per step, taken from the exported page after each card's entrance (a separate pictures run, which keeps
lives at 3 so it reaches the Core; not the check run):
[`evidence/c-final/spark-courier-c/shots/`](evidence/c-final/spark-courier-c/shots/). Seen in them: the GOAL line's
frame touches the "Lives" line above it (the frame's padding); cosmetic, noted.

Playtests: new folder `spark-courier-c/` (page, zip, project, `verification.json`, `visitor.png`, `check.json`),
`games.json`, the index and READMEs, in a new draft PR,
[omidazarfar/bazisaz-playtests#8](https://github.com/omidazarfar/bazisaz-playtests/pull/8). **Not played by a
person.** The owner checklist (6 questions, 1–5, and free text) is `QUESTIONS-FOR-OWNER.md` §1; the 4/5 target is a
proposal, not a result.

## E. Independent authoring (§19, deliverable 12)

**Who.** A separate agent with a **clean context** (a general-purpose subagent started by this session; it did not see
the implementation conversation, the engine source or the tests). **Limits of the independence:** it is the same model
family, run from the same session, and its brief was written by the implementer. The brief named the requirements
(objective with progress, words next to targets, a new thing taught in level 2, a hint, Skip safe). It also named the
lab fields to measure (`onboarding.tutorial.placement`), so finding that diagnostic was **given, not discovered**. It is
not a test with a person or with an unrelated tool. Allowed: AGENTS-GAMES.md, CLAUDE.md, `docs/agents/*.md`, and the
`game.mjs` help and tools. Forbidden: `src/`, tests, benchmarks, `docs/milestones/`. **Checked from its own
transcript:** 48 tool calls, and none read a forbidden path or ran a build or a test.

**Task.** An original two-level platformer with onboarding.

**Result.** "Pip and the Gem Trail": Start, Gem Meadow, Saw Mill, Win, Game over. Files in
[`evidence/c-final/independent-agent/`](evidence/c-final/independent-agent/): `game.json`, `log.md` (every command and
error, verbatim), `verification.json`, `build.mjs`, `shots/`.

| Measure (§19) | Result |
|---|---|
| Found the capabilities | Yes. AGENTS-GAMES.md's "Tutorials and timed sequences" and "Onboarding that players understand" led it to the recipes `objective-line`, `lesson-per-level`, `stuck-hint`, `first-run-movement`. It used `why`, `start: "action"` lessons started by `near`, `style: "hint"` and `firstPlay` per level, unprompted. |
| Authoring operations | 48 tool calls (about 45 shell). 7 edit iterations of the game file. 6 lab sessions. |
| Validation errors | The first `check` gave 29 problems from 2 causes: `condition: null` missing on rules (the docs wrote it as optional), and a guessed `effect` field name. After that: 0. Quality notes: 2 (controller feel, fixed jump height), fixed with `controller … action`. |
| Iterations | 7. Some were game design (saw spacing, the rolling-saw lesson split into its own `near`-started lesson, a shorter floatText that was cut off at the screen edge). |
| Does the flow complete | Yes. `check --restricted`: "It runs, and the editor has no warnings." Lab on a fresh device: Start → L1 → L2 → Win with 3 hearts; and again pressing Skip on three lessons, with both hints shown. **Re-run by me after it finished** (its own bot scripts, fresh lab): both runs reach Win with 3 hearts (66 and 94 observations). |
| Lessons at the intended times | Yes. Level 1 at 0 / 3.0 / 4.3 s. Level 2 arrival at 0 s. Saw lesson asked at ~0.8 s, shown at 3.0 s, after the arrival lesson (1.05 s when that was skipped). Rolling saw at 5.6 s. Move hint at 12.0 s idle. Flag hint 10 s after the exit opened. Every step: `callout`, 27 px, covers nothing. |

**What it found** (its list of 12), and what was done in C final:

| Finding | Kind | Done |
|---|---|---|
| The lab said `skippable: true` for a hint, which is drawn with no Skip | engine diagnostic defect | **Fixed** (`tutorial.ts`). New UX check 26 failed before the fix and passes after: onboarding-ux 44/44. |
| `patrol` described as "around where it was placed"; it goes from there to +distance | documentation defect | **Fixed** in `types.ts` (catalogue regenerated) and AGENTS-GAMES.md |
| `condition: null` required, `effect` field names not shown | docs | **Fixed**: AGENTS-GAMES.md format section |
| A step whose condition is already true passes unseen; the jump button is an arrow, not "JUMP"; a queued lesson can be late | onboarding authoring pitfalls | **Documented** under the 14 principles |
| Held keys survive a scene change; `advance` frame under `result.frame`; observation budget; patrol `vx` 0 | lab docs | **Documented** in `docs/agents/playtest.md` |
| `startedAt` per lesson, and a history of the steps shown | diagnostics wish | Backlog (it worked around it with `sceneTime − entrance`) |
| Recipes are MCP-only (no CLI apply); `new` overwrites without warning | tooling | Backlog |
| Parts described only in Persian in `library parts`, so it avoided `pause-menu`/`hearts` (its game has no pause menu, which the quality bar asks for) | tooling / docs | Backlog. Not changed here: part notes are user-facing (Persian editor) |
| AGENTS-GAMES.md points at `src/` files | docs | Noted. Those links are for the owner's agents working on the engine |
| It chose a look without asking the owner (no one to ask) | process | Noted |

What this shows: an agent with only the docs used the C-final capabilities correctly and produced a working two-stage
onboarding flow on its first complete attempt. Its errors were in the general file format, not in onboarding.
What it does not show: whether a **person** understands that game; that was not tested.

## F. Tests, commits and CI (deliverables 14, 20)

**Commits on `claude/friendly-rubin-qnwfip`** (after merging main, `2ce8555`):

| SHA | What |
|---|---|
| `036b897` | Regression scenarios and the pre-fix baseline: 23 pass, 22 fail (`evidence/c-final/hardening-before-fix.log`) |
| `67801c8` | Part A fixes (ownership, gates, restore, `play`, order, bounds) |
| `db7c91c` | Part B UX (callout, entrance, `why`, hint, queue diagnostics) |
| `6ee9e35` | Docs and the 3 recipes; editor fields |
| `1a06eb5` | Spark Courier C builder, verify readings, bench compare, stick reserved, wide-target frame |
| `a88dd79` | Bench heap; C evidence. **The Spark Courier C export was made from this commit** |
| `d30279a` | Independent authoring evidence; the hint `skippable` fix it found (+ check); docs |
| (this commit) | Report section F only (docs) |

**CI** (GitHub Actions "Tests", one job per suite):

| Run | Commit | Result | Class |
|---|---|---|---|
| [47696381457](https://github.com/omidazarfar/bazisaz/actions/runs/47696381457) | `d30279a` (last code) | **success**: build and all 28 suites pass (including onboarding-hardening, onboarding-ux, sequence, onboarding-checks, learning); 2 skipped (`plan`, `bot`: manual-dispatch only) | success |
| [47695440506](https://github.com/omidazarfar/bazisaz/actions/runs/47695440506) | `a88dd79` | 24 success, 5 cancelled by the next push, 2 skipped | cancelled (superseded) |
| [47678479202](https://github.com/omidazarfar/bazisaz/actions/runs/47678479202) | `1a06eb5` | 1 failure: audio.smoke "the slider lowers interface sounds once too" (62/63); every other suite passed | **flake**: no audio file changed on this branch, the `click` sound has a random noise part, it passed on `a88dd79` and `d30279a` and locally |
| [47676873763](https://github.com/omidazarfar/bazisaz/actions/runs/47676873763) | `67801c8` | 26 success, 2 cancelled by the next push | cancelled (superseded) |

**Local, on the `d30279a` tree** (headless Chromium in this container; each suite on its own so one failure does not
hide the rest):

| Result | Suites (checks) |
|---|---|
| All pass | catalogue 35, amounts 10, authoring 20, interaction 7, assets 16, demos 10, audio 63, encounter 50, encounter-lifecycle 36, navigation-unit 32, navigation 40, onboarding-checks 49, **sequence 80**, **onboarding-hardening 48**, **onboarding-ux 44**, contact 32, fixtures 24, stress 5, web 12, server 33, mcp 87, **learning 42**, playtest 43 |
| One failure each, known timing flakes | smoke 476/477 ("floating words: they rise"), art 56/57 ("entrances: a pop waits its delay"), editor 370/371 ("applied particles survive reopening"). All three are recorded before C, and all pass in CI. |

The original C checks are all kept and pass: sequence 80/80, onboarding-checks 49/49. No assertion was weakened. In
hardening tests 14 and 23 the setup was fixed (the reading was taken too late, and the coin started already touching).
Both still fail on the pre-fix engine (`hardening-before-fix-revised-14-23.log`).

## G. Limits that remain (deliverable 21)

- **No person has played C.** The owner's ratings are still A = 1/5 and B = 1/5 on objective understanding, with every
  other criterion not rated. Whether C fixes "I didn't understand" is unknown until the owner plays it.
- **No device measurement**: all timings come from headless Chromium in this container.
- **The door lesson can be cut short**: a lesson whose scene ends while it shows is "stopped", not remembered, and
  shown again next time. In Spark Courier C a fast player goes through the door within its 2.5 s. Options for later:
  end it on touching the door (`when`), or have a stop count as seen when the lesson's only step already showed. The
  engine was not changed for this; the behaviour is documented.
- **Cosmetic**: the frame around a wide HUD target (the GOAL line) touches the HUD line above it (Spark Courier C shots 01/07).
- **Persian (RTL) words** in a card are laid out by the browser. Their size and placement are tested, but no person
  has read them. A "large text" system setting has no equivalent in the canvas player and was not tested.
- **Lab**: no drag or swipe (E); no `startedAt` per lesson and no history of the steps shown (found by the independent
  agent; it is backlog).
- **Tooling found by the independent agent** (backlog): recipes can only be applied through MCP; `new` overwrites
  without asking; part notes are only in Persian.
- **Independence**: one clean-context agent of the same model family, with a brief written by the implementer
  (section E). It is not a human, and it is not an unrelated agent.
- **The A/B builds were not re-exported**, and are unchanged. The C export is from `a88dd79`. The hint `skippable`
  reading fix came after it; it changes only the lab reading, not what the page draws or does.
- **Earlier debt is unchanged**: the B2 navigation performance debt (backlog 1b); audio A3 deferred (audio quality 3/10
  against a target of 5/10); the 4 local timing flakes in smoke, art and editor.

## H. Recommendation for D (deliverable 23)

**Do not start D yet.** First, the owner plays Spark Courier C and answers `QUESTIONS-FOR-OWNER.md` §1. The proposed bar
is objective understanding ≥ 4/5, with words-near-target and noticing the step changes rated as well.

- If C reaches the bar: review, then merge engine PR #7 and playtests PR #8 with the owner's approval, then start D.
- If not: a short C2 pass on what the owner names. Keep it to authoring or defaults where possible; the engine work
  is general.

For D:
- Build effect choreography as sequence steps (flash → shake → particles → slow motion), owned by the run.
  Effects then end and clean up with their owner, the way gates do.
- Keep the callout's reserved-box idea for effects that must not cover the HUD.
- Keep the C bench cases as a regression guard.

---

# Part III — C final 2: tutorial safety, readability and contextual timing (2026-12-06)

Same branch `claude/friendly-rubin-qnwfip`, engine PR [omidazarfar/bazisaz#7](https://github.com/omidazarfar/bazisaz/pull/7)
(updated, draft, **not merged**); new playtests PR
[omidazarfar/bazisaz-playtests#9](https://github.com/omidazarfar/bazisaz-playtests/pull/9) (`spark-courier-c2/`,
draft, **not merged**). Playtests PR #8 (Spark Courier C) was merged by ChatGPT at `55237cc`. The human evaluation of
C is recorded on `main` at `fa111c3`. D, E, F and audio A3 were not started.

Principle: **a player must never be punished merely for taking the time to understand an instruction.**

## III.1 The owner's evaluation of C (recorded as given)

| Criterion | C |
|---|---|
| Objective understanding | 3/5 |
| Instruction proximity | 4/5 |
| Noticeability of step changes | 4/5 |
| Second stage | 4/5 |
| Timely new mechanics | 2/5 |
| Skip/control | 1/5 |

Descriptive mean 3.0/5. A and B were rated 1/5 on objective understanding only; their other criteria were not rated,
so no improvement percentage is computed. Verbatim: "من اسکیپی ندیدم که بزنم، اما موقع آموزش بازی استاپ نمیشه، باید
استاپ بشه که متن رو بخونم، موقع اموزش شکست خوردم چون داشتم متن رو میخوندم، اما بهتر بود و اوکیه" — "I did not see a
Skip button to press. The game does not stop during the tutorial, but it should stop so I can read the text. I lost
during the tutorial because I was reading the text. However, it was better and generally okay." The device and the
step at which the owner lost were not reported; "did not see Skip" does not prove Skip was absent or broken.

## III.2 Reproduction (P0) — before any change

A slow-reader mode was added to the bot (`verify-spark-courier.mjs --read <s>`: no input for that long at each new
lesson card, real 3 lives). On C (evidence `c-final-2/slow-reader-c-before.json`, `slow-reader-c-core-before.json`):

- welcome, move, collect, zap: safe (no hazard yet).
- **pulse: lives 3 → 1.** 29.8 s of game time passed while the card was read; the nearest drone came to 75 px. The
  step's `do` spawned two chasers while its `block: ["move"]` held the player still.
- together: 1 → 0, the run lost during the tutorial.
- Hive Core (started there): `core-lesson` and the waves started at the same moment (the intro set `fight = 1`);
  lives 3 → 0 while the lesson was read, with up to 5 drones. PULSE was taught after the drones were already there.
- Skip: drawn top right, small, black at 50 % opacity, far from the card the player was reading (pictures
  `c-final-2/shots-before-cfinal/`).

Root causes:

| Problem | Kind |
|---|---|
| Nothing stopped while a card was read | engine default-design problem |
| Skip far from the card, low contrast | engine default-design problem |
| A step blocking move while its `do` brought chasers | agent-authoring problem (now a quality note) |
| Core waves starting with the lesson; PULSE taught late | agent-authoring problem |
| Door lesson running while drones moved (`wait: 2.5`) | authoring + engine default |
| A queued lesson shown after its moment had passed | engine capability gap (`Tutorial.condition`) |

## III.3 The reading phase (engine)

`reading: "pause" | "none"` on a tutorial and on a step (the step wins). **Default `pause` for lessons**; a hint never
pauses (and `pause` on a hint is refused).

- **Reading:** `Game.update` checks the freezes after the pause check; a frozen frame runs `updateFrozen` instead of
  the world: game time does not advance; no rules, sequences, waiting actions, behaviors, physics, spawns or effects;
  slow motion, sky and weather hold. The card draws on the real elapsed time (the UI clock), so its entrance, ring and
  pointer animate. Every tap and key press goes to the card except the game's own pause button (taps on it are set
  aside first). Held keys stay held; nothing is "pressed" for the world (`taps`, `pressed`, swipes, drops are cleared
  each frozen frame).
- **Continue** (yellow, in the card), **Skip** (outlined, in the card). Both ≥ 44 CSS px (`viewPerCssPixel`: the
  canvas is scaled to fit, so view pixels are not the page's); the words are at least 16 CSS px. Continue answers
  after 0.3 s, Skip after 0.25 s; a tap anywhere or Enter/Space after 0.6 s also continues (so a double tap does not pass
  the next card unread).
- **Practice:** a step with nothing to do completes on Continue. A step with something to do starts its practice: its
  waiter (and timeout) is created then, the freeze is released, the card is rebuilt in place without an entrance, with
  "Your turn!" where Continue was and Skip at the same place. The Continue tap never reaches the target or the next step.
- **Ownership:** `freezes: Map<owner, {reason, since}>`, owner `tutorial:<id>`; released in `end()` (completion,
  Skip, stop, timeout), `next()`, Continue, a replay; `loadScene` clears all freezes; a freeze whose owner is no
  longer the active tutorial is dropped with a note; an exception in the frozen frame clears tutorial freezes and stops
  the lesson (`stopForError`). Two lessons never freeze together: the queue shows them in turn.
- **Contextual timing:** `Tutorial.condition`, checked when the lesson's turn comes; if false it is not shown
  (`ended` how `stopped`, reason "its condition no longer held when its turn came").

Clock policy:

| Clock | Reading | Practice / play |
|---|---|---|
| Game time (`every`, `after`, sequence `wait`, action `wait`, slow motion, sky, weather) | stopped | runs from where it stopped (no catch-up) |
| World (behaviors, physics, rules, sequences, spawns, damage) | not run | runs |
| Tutorial UI clock (entrance, ring, pointer) | runs | runs |
| Pause menu (ordinary `pause`) | can open; card hidden | as before |
| `frozenSeconds` (diagnostic) | counts | — |

Validation: `reading` must be `pause`/`none` (tutorial and step); a hint with `pause` is an error; `Tutorial.condition`
is checked like any condition. Quality notes: `dangerous-practice` (high: a step blocks `move` while its `do` spawns a
chaser), `dangerous-reading` (medium: `reading: "none"` with a chaser coming), `reading-wait-ignored` (low). On the C
project the new check reports `dangerous-practice` for its PULSE step (`c-final-2/sc-c-quality-notes-now.txt`); C2 has
none. Exposed through the schema (`types.ts`), catalogue/`blockShapes` (`npm run catalogue`), the editor ("موقع
خواندن" per lesson), MCP (`run_game` passes reading cards with Continue and logs where Skip is), CLI checks and the lab
(`phase`, `reading`, `readingFor`, `continueButton`, `buttonsInCard`, `frozen` {owners, worldClock}, `frozenSeconds`).

Compatibility: tutorials were never on `main` before C, old games have none and migration adds none; published pages
carry their own player. A, B and C are generated with `reading: "none"` (as they were published); rebuilt, they equal
the published projects apart from that field. The earlier suites set `reading: "none"` in their fixtures to keep
testing the earlier behaviour; no assertion was changed.

## III.4 Tests (scenarios 1–35)

`scripts/onboarding-reading.smoke.mjs`, in `npm test` and in the CI matrix: **40 checks, 40 pass.** The same
scenarios 1–32 on the C-final build (`DIST=… SOFT=1`, `c-final-2/reading-suite-before-cfinal.txt`): 10 pass, 27 fail
(the 10 that pass are lifecycle checks that held before too: Skip, scene change, timeout, cycles, hints, legacy mode).
33–35 check source (validation, migration, quality notes) and were not run against the old build.

| # | Scenario | Result |
|---|---|---|
| 1–7 | 30 s slow reader: chaser, falling rock, flying shot, `every` timer, sequence and rule waits, damage all hold; the card animates; the freeze names its owner; no burst after Continue | pass |
| 8–13 | Continue completes a read step without a leaked tap; a tap on the target while reading only ends the reading; practice after Continue; timeout counts from practice; double tap does not pass a card; held arrow does not move, Enter continues; the game's pause button works | pass |
| 14–21 | Skip in reading and in practice; replay during reading (one owner); scene change; restart; practice timeout; an error while reading (game not left frozen); 25 rounds of Continue/Skip (owners ≤ 1, overlays made = destroyed + 1, empty queue) | pass |
| 22–25 | stale queued lesson dropped with its reason; two lessons in turn, one owner each; hazard started by the lesson's finish comes after reading; hints never freeze | pass |
| 26–30 | Continue/Skip in the card, on screen, apart, ≥ 44 CSS px on 360×640, 640×360, 320×568; in practice the card stays, Skip at the same place in it; the readout | pass |
| 31–35 | `reading: "none"` keeps the old behaviour; the step's `reading` wins; validation; no freeze without tutorials and migration adds no `reading`; quality notes | pass |

The 221 earlier onboarding checks (onboarding-checks 49, sequence 80, onboarding-hardening 48, onboarding-ux 44) pass
unchanged. Screens are emulated viewports in headless Chromium; taps are synthetic. **This is not real-device
testing.**

## III.5 Spark Courier C2

Built by `make-spark-courier.mjs` as a fourth build (`C2`); A, B and C unchanged and not re-exported. Changes beyond
the reading phase, each documented in the generator: GOAL 1/3–3/3 and GOAL COMPLETE, and a first card that names the
whole mission; the PULSE step no longer blocks move; the practice drone is a target only (tag `dummy`, its own zap
rule — in C walking into it removed it and the zap lesson was passed unseen); until the yard tutorial ends a drone's
touch costs no life ("Training: no life lost", rule `hurt-training`, existing conditions, no invulnerability after);
the door cut-scene (which holds the player) clears the drones first and none come until it ends; `door-lesson` read
with the game still and dropped if the door is not open; at the Core the drones start after `core-lesson` (variable
`waves` from its finish, or at once on a later play via `coretaught`), and the lesson explains PULSE before them.

Exported with `export-game.mjs --press Enter --expect-scene yard` from `7d186ce`; the bot on the exported page, real 3
lives (`c-final-2/sc-c2-export-*.json`, pictures `sc-c2-shots/`):

| Path | Cards | Lives lost | Game time while reading | Won | Errors / outside requests | Left after play |
|---|---|---|---|---|---|---|
| Normal | 10 | 0 | — | yes | 0 / 0 | gates 0, sequences 0, pointers 0 |
| Slow reader (30 s per card) | 10 | 0 | 0.00 s on every card | yes | 0 / 0 | same |
| Skip at the first card | 4 | 0 | — | yes | 0 / 0 | same |

All 10 cards: `callout`, covering nothing. **Not yet played by a person.**

## III.6 Performance (`c-final-2/bench-c2-vs-cfinal.json`, headless Chromium in this container; not a phone)

Each case: 20 s of a game with 120 movers, 3 runs, interleaved with the C-final build. The C cases now set
`reading: "none"` so they measure what they measured before.

| Case | C final 2 mean / p95 ms | C final mean / p95 ms |
|---|---|---|
| no onboarding | 0.224 / 0.533 | 0.202 / 0.533 |
| a tutorial showing | 0.240 / 0.567 | 0.285 / 0.633 |
| 32 sequences waiting on a touch | 0.429 / 0.800 | 0.374 / 0.800 |
| 32 sequences waiting on a condition | 0.221 / 0.500 | 0.196 / 0.467 |
| 32 sequences restarting | 0.269 / 0.633 | 0.269 / 0.733 |
| tutorial + 32 timer sequences | 0.322 / 0.800 | 0.284 / 0.700 |
| tutorial following a moving target | 0.255 / 0.633 | 0.325 / 0.700 |
| a lesson being read (world frozen) | **0.045 / 0.167** | 0.233 / 0.600 (no reading phase: the world runs) |
| a lesson in practice after Continue | 0.240 / 0.600 | 0.275 / 0.700 |
| Continue and Skip again and again | 0.103 / 0.433 | 0.248 / 0.567 |

Differences of a few hundredths of a millisecond in both directions are within this machine's run-to-run noise.
Ownership at the end of each case: freeze owners 0 (or 1 while a card is up), overlay drawings made = destroyed (+1
showing), waiting actions 0, tutorial queue 0.

Heap (an open finding, not caused by this change): repeated card rebuilds retain heap. Without drawing, ~11 KB per
card; when drawing every 15th frame, ~60–80 KB per card, mostly Pixi batching and buffer objects of destroyed
Graphics. The C-final build shows the same growth in the same probe (`heap-old-render`: +1.2 MB per 21 cards, current
+1.6 MB). Engine-side owners and overlays are released (counts above). It may be Pixi's deferred GPU clean-up; this
was not established. Proposed follow-up: a long run with real rendering to see whether it levels off.

*Resolved in Part IV (2026-12-07): the cause was GraphicsContexts left registered by `destroy({ children: true })`;
the comparison above did unequal work and is withdrawn (IV.1).*

## III.7 Upstream (focused)

`docs/research/upstream-adoption.md` §2.8: Godot `5ba7e0a` (`Node::_can_process`, `SceneTree::process_timers`,
`Timer`, `CanvasLayer`), Phaser `b7a2fd6` (`Systems.pause`/`sleep`, `Clock.update`), Bevy `f346067` (`virt.rs`
max delta, `state_scoped.rs`), HaxeFlixel `8438eb1` (`FlxState.persistentUpdate/Draw`, `FlxSubState`), Defold
`712ea9b` input focus (idea only, §4a). Nothing copied; no dependency added; Effekseer stays reserved for D; Recast
remains supplementary.

## III.8 Agents

AGENTS-GAMES: "Reading safely" (principles, clock policy table, reading vs practice, safe practice without
invulnerability, checks, diagnostics, compatibility); principle 14 and the checklist. Recipes updated rather than
duplicated: `first-run-movement` (reading → practice), `tap-to-attack` (safe explanation), `contextual-ability`
(ability before combat, `condition` for stale lessons), `skip-and-replay` (Skip in the card; its test taps the card's
Skip); one new recipe, `safe-new-hazard` (explain, then let it come; first touches harmless by a rule). `playtest.md`
documents the readings. GUIDE-fa has a section for the owner. `run_game` passes cards with Continue. The independent
authoring trial was not repeated for C2: the same session writing another example would not be independent.

## III.9 Owner checklist (QUESTIONS-FOR-OWNER §1)

Six questions, 1–5, plus free text: read without losing? Continue clear? Skip visible? mechanics explained before
needed? objective clear? reading → practice natural? Proposed bar: 4/5 on reading safety, Skip, mechanic timing and
objective. Reading safety also passes deterministic tests (III.4, III.5); the human part is open.

## III.10 Limits

- No person has played C2; no device; synthetic taps only.
- The heap finding in III.6 is open. *(Closed in Part IV.)*
- A tap anywhere also continues (after 0.6 s): a player who taps the target while reading ends the reading and must
  tap again in practice. Chosen so Continue is never the only way; noted for the owner's play.
- Training safety in C2 is authored (a rule), not an engine feature, by design (no blanket invulnerability).
- B2 debt and A3 remain as recorded; nothing else reopened.

## III.11 Regression and CI

Local (this container, headless Chromium, `npm run build` then each suite separately, `CHROME_PATH` set):

| Suite(s) | Result | Class |
|---|---|---|
| catalogue 35, amounts 10, authoring 20, interaction 7, assets 16, demos 10, audio 63, encounter 50, encounter-lifecycle 36, navigation-unit 32, navigation 40, onboarding-checks 49, sequence 80, onboarding-hardening 48, onboarding-ux 44, **onboarding-reading 40**, contact 32, fixtures 24, stress 5, web 12, server 33, mcp 87, learning 43, playtest 43, agent 16, cloud-agent | all pass | success |
| smoke 476/477 ("floating words: they rise", 641 → 606), rerun 475/477 (+ "day and night") | fail locally | flake (pre-existing): same check fails on the C-final build (643 → 607); passes on CI |
| art 56/57 ("entrances: a pop waits its delay"), rerun the same | fail locally | flake (pre-existing): fails identically on the C-final build; passes on CI |
| editor 370/371 ("applied particles survive reopening"), rerun the same | fail locally | flake (known local timing; editor save before reload, no tutorial code); passes on CI |
| smoke with `TIME_SCALE=3`: "sling" once | fail locally once | flake (timing) |

CI on `532530c` (the code and docs of this checkpoint): [run 47716414772](https://github.com/omidazarfar/bazisaz/actions/runs/47716414772)
— **success**: build and all 29 test jobs passed (onboarding-reading included); `plan` and `bot` skipped (they run
only on manual dispatch). Human criteria: **unverified-human** (C2 not yet played).

# Part IV — C final resource audit and D readiness (2026-12-07)

Brief: "Bazisaz — C Final Resource Audit and D Readiness". Same engine PR
[omidazarfar/bazisaz#7](https://github.com/omidazarfar/bazisaz/pull/7), draft, not merged. The A, B, C and C2 builds
that have been published are not changed. D, E, F and audio A3 have not been started. Evidence is in
`docs/milestones/evidence/c-final-resources/`. Every number comes from headless Chromium in this container, with
software WebGL. None of them is a phone measurement. "Heap" means the V8 JS heap after a forced garbage collection
(run twice); it is **not** GPU memory. GPU-side resources are counted, not weighed: the number of buffers, textures
and contexts the renderer still holds.

## IV.1 The earlier comparison was invalid (corrected)

The C2 bench case "Continue and Skip again and again" drove the card through `continueButton`. The C-final build has
no such button. On the C2 build the driver therefore built 22 cards and destroyed 21 (864.8 KB), while on the
C-final build it built 1 card and destroyed none (236.5 KB). The two builds did different work, so that comparison
is withdrawn; it is kept in `c-final-2/` as history.

Corrections:
- `c-onboarding-bench.mjs` now drives this case only through what both builds have: `tutorials.command` (replay and
  skip) and `g.tap()`.
- Every row records `cardsBuilt`, and compare mode prints **NOT MATCHED** when the two builds built different
  numbers of cards.
- A new probe, `scripts/benchmarks/c-memory-probe.mjs`, stops at an exact number of built cards (`overlayBuilt`)
  after a 20-card warm-up, so "500 cards" means 500 on every build.
- The earlier "1.2 MB vs 1.6 MB per 21 cards" render probe is reproduced by the probe's `churn-render` case. It
  shows the same growth on both builds, about 65 KB per card, and that growth is identical between C final and C2
  (table below).

**The C2 bench, re-run with the matched driver** (`bench-matched-vs-cfinal.json`). Each case runs for 20 s, 3 runs,
alternating between the two builds. The "current" build includes the fix.

| Case | Cards built (current / C final) | Mean / p95 frame ms (current) | Mean / p95 frame ms (C final) |
|---|---|---|---|
| A tutorial showing | 1 / 1 | 0.268 / 0.567 | 0.233 / 0.567 |
| A lesson being read | 1 / 1 | 0.045 / 0.133 | 0.223 / 0.600 (on this build the world runs) |
| A lesson in practice after Continue | 2 / 1, **NOT MATCHED** (C final has no Continue) | — | — |
| Cards gone through again and again | **22 / 22** (was 22 / 1) | 0.128 / 0.600 | 0.250 / 0.667 |

The other cases (no onboarding; 32 sequences, in three variants; a tutorial with 32 timers; a tutorial following a
moving target) are within ±0.05 ms of each other.

The bench's "heap retained" after a 20 s run reflects warm-up, not a trend. In the cycling case it is 838 KB on the
current build and 562 KB on C final. The two builds build the same number of cards, but each card differs: a C2 card
adds Continue and Skip (Text and buttons) and is read with the world frozen. That means more entries in the
measurement LRU and more text textures in the first seconds. Whether memory keeps growing is answered by the probe
(IV.2–IV.6), not by this number.

## IV.2 Matched experiments (`matched-0-1000.json`; three builds; the same game and lesson)

The game is 360×640, with 40 movers, a hero and a HUD line. The lesson has two read-only steps (`reading: "none"`,
so that the C-final and C2 builds show the same card). Cards are counted by `overlayBuilt`. Heap growth is in MB
after GC, measured at 0, 100, 500 and 1000 cards. "ctx" is the number of graphics contexts the renderer holds at
1000 cards.

| Case | C final | C2 (before the fix) | C2 (after the fix) |
|---|---|---|---|
| idle (no tutorial) | 0.00 / 0.01 / 0.06 / 0.06; ctx 53 | the same | 0.10 / 0.06 / 0.12 / 0.12; ctx 53 |
| one persistent tutorial | 0.00 / 0.03 / 0.20 / 0.20; ctx 53 | the same | the same |
| churn without rendering | 0.00 / 1.16 / 4.10 / 7.27; ctx 53 | the same | the same (see IV.5) |
| churn with rendering | 0.01 / 7.17 / 33.31 / **65.33**; ctx **5153** | 65.34; ctx 5153 | 0.01 / 0.79 / 1.50 / **1.81**; ctx **58** |
| reading → practice | n/a (no reading phase) | 85.80; ctx 4129 | **1.48**; ctx 57 |
| Skip and replay | 87.82; ctx 5153 | 87.82; ctx 5153 | **1.89**; ctx 58 |
| scene reload ×1000 | 178.43; ctx **50,033** | 178.44; ctx 50,033 | **2.64**; ctx 58 |
| full Game teardown (after 1000 cards) | 65.31 → **5.74** after teardown | 5.74 | 1.83 → **0.23** |

Before the fix, the renderer also held one GL buffer per destroyed card: 82 → 1282 buffers after 300 cards. This is
GPU memory that the JS heap figure does not show. After the fix it stayed at 8.

## IV.3 Heap snapshots and retainers (`snapshots-unminified.json`; unminified builds, so class names are visible)

**Before the fix, 300 cards (churn with rendering):** the snapshot grew from 16.3 MB to 46.2 MB.
- Object counts:
  - GpuGraphicsContext 153 → 1653
  - BatchableGraphics 311 → 3611
  - GraphicsContextRenderData 40 → 640
  - InstructionSet 41 → 641
  - Batch 42 → 642
  - Bounds 493 → 5293
- The largest grower was 15 MB of `ShapePath` primitive arrays.
- Its retainer path: `GCManagedHash.items → _GraphicsContext._gpuData → GpuGraphicsContext.geometryData`, rooted in
  the renderer's `graphicsContext._managedContexts`.
- With scene reloads it grew from 18.6 MB to 86.3 MB, with GpuGraphicsContext at 1033 → 15,733.

**After the fix:** the snapshot grew from 14.5 MB to 15.8 MB (churn) and from 14.4 MB to 16.2 MB (scene reload). No
Pixi drawing class grows. The only growers are these:
- 920 `TextStyle` objects, each with its `Events` object, plus their measurements;
- `string`s.

All of them are held by `CanvasTextMetrics._measurementCache`, an LRU capped at 1000 entries whose key includes each
style's id.

## IV.4 Root cause (PixiJS 8.23.0 source, confirmed by a reproduction without the engine)

- `Graphics.destroy(options)` destroys the GraphicsContext that the Graphics created for itself only when `options`
  is absent or `false`, or when it contains `context: true` (`scene/graphics/shared/Graphics.ts`).
- `Container.destroy({ children: true })` passes **the same options object** to every child.
- So every overlay, toast, dialogue, sky and bag that the engine destroyed with `{ children: true }` left each of its
  Graphics' contexts registered in `renderer.graphicsContext._managedContexts`. That registry holds strong
  references, together with the context's GPU data: batches, geometry, instruction sets and a GL buffer.
- `scripts/benchmarks/pixi-repro` (Pixi only, 200 Graphics in a container) shows this:

| How the container is destroyed | Contexts the renderer still holds |
|---|---|
| `destroy({ children: true })` | 200 of 200 |
| `destroy({ children: true, context: true })` | 0 |
| `destroy()` | 0 |

This is documented API behaviour rather than an upstream bug: passing an options object opts out of destroying the
context. It is an easy pitfall, and it is not a defect to report upstream. PixiJS was not changed and is still pinned
at 8.23.0.

**Why the growth stays bounded in real time but not in the tests.** PixiJS's resource GC (`GCSystem`: active,
unloads after 60 s unused, runs every 30 s, on wall-clock time, and only in `postrender`) eventually unloads those
contexts. In accelerated runs, and when nothing is drawn, no wall-clock time passes and the GC never runs, so the
growth looks unbounded there. The real-time soak (IV.6) shows the old build held about 850 contexts (about 12 MB of
heap) at 4 cards per second, and returned to its baseline after 2 minutes idle. So the old behaviour was a large
cache bounded by GC timing, not an unbounded leak. Two things still made it a real problem:
- the held memory scales with how fast cards are made;
- a game that stops drawing (paused, hidden, or in the lab) never releases it.

## IV.5 Fix

- `src/runtime/dispose.ts`: `destroyTree(view)` = `view.destroy({ children: true, context: true })`. The engine's
  `{ children: true }` destroys now use it: the tutorial overlay and runner, the sky, the bag, Game's entity views,
  toasts, dialogue, the scene teardown and `app.destroy`.
- Textures and texture sources are **not** destroyed, because they may be shared (images, gradients, text textures in
  the pool). Every Graphics in the engine owns its context, so destroying those contexts is safe.
- No PixiJS version change and no new dependency.

A second finding concerns runs that draw nothing.

**Churn without rendering** grew about 7 KB per card on every build, 7.27 MB at 1000 cards. The C2 change did not
cause it, and the C2 fix does not change it. The snapshot (`after-unminified`, 300 cards) shows the cause:
- destroyed Graphics and Text are held by `RenderGroup.childrenToUpdate`;
- PixiJS 8.23 queues every changed object there once per frame, the moving boxes included, and only a render resets
  the queue;
- one render walks the queue and sets its index to 0, but leaves the walked entries in place (`clearList` nulls only
  the entries past the index);
- the next render overwrites them and nulls the rest.

Measured (`norender-one-render.json`, 1000 cards, both builds the same):

| Measurement | Heap |
|---|---|
| No render | 7.43 MB |
| After one render | 7.27 MB |
| After two renders | **0.72 MB** |

A game that is running draws every frame, so it holds at most the previous frame's queue. Only the manual clock is
affected: the agent's lab, the bots and the tests.

**Fix (lab only):** `scripts/playtest.mjs` `advance` draws two frames when it ends. This changes no game state and
keeps a lab session bounded by one call (at most 1800 frames). It is pinned by a new playtest.smoke check:
- without the fix, a 600-frame advance that makes and destroys objects leaves 396 destroyed objects queued;
- with it, 0 (`lab-queue-before-fix.txt`, `lab-queue-after-fix.txt`).

The game runtime is not changed for this, so B2's per-frame budgets are not affected.

**Emptied hash slots** remain in `GCManagedHash`: their keys are set to `null`. PixiJS compacts them only when a GC
run finds 10,000. The 5000-card accelerated runs have 25,095 such slots for churn and 245,975 for scene reload, where
GC never ran (`after-fix-0-5000.json`). The heap at 5000 cards was 3.0 MB for churn and 7.6 MB for scene reload; it
was 1.8 MB and 2.6 MB at 1000. Most of the difference is these slots and the measurement LRU filling towards its cap.
A full teardown after 5000 cards returns to **−0.14 MB** relative to the start. The long real-time soak (IV.6) shows
whether a running game compacts them.

## IV.6 Soak in real time (`soak-real-time.json`)

Each build was run in real time: the game's own ticker, every frame rendered, a new card every 250 ms of wall
clock for 150 s (about 295 cards), then 120 s idle, then teardown. Samples were taken every 10 s, with the heap
measured after GC. PixiJS's resource GC therefore ran as it would in a real game.

| Build | Heap at 10 s → peak while churning | After 2 min idle | Contexts (peak → idle) | GL buffers (peak → idle) | After teardown |
|---|---|---|---|---|---|
| C final | 1.7 → 12.5 MB (sawtooth: GC unloads every 30 s) | 2.9 MB | 858 → 53 | 644 → 2 | 1.6 MB |
| C2 before the fix | 1.8 → 12.0 MB (the same sawtooth) | 2.9 MB | 843 → 53 | 634 → 2 | 1.6 MB |
| **C2 after the fix** | 0.7 → **2.1 MB** | **1.65 MB** (flat for the last 100 s) | **58 → 53** | **8 → 2** | **0.5 MB** |

- **Before the fix:** the renderer held each destroyed card's context and GL buffer for 60–90 s. The amount held
  rose with the card rate, and PixiJS's GC trimmed it in steps of about 200 contexts every 30 s. When idle it
  returned to the baseline. It was bounded, but large.
- **After the fix:** contexts and GL buffers stay at the live count. The heap grows slowly while new cards are made,
  because each new `TextStyle` takes an entry in Pixi's measurement LRU (capped at 1000), and it stays flat when idle.
- **Frame times** (the ticker's deltas): p50 16.7 ms and p99 16.8 ms in every build, because headless Chromium caps
  at 60 Hz. A few single frames of 33–67 ms occurred in all builds. At this scale, frame times cannot tell the builds
  apart, and this is not a device measurement.

**Long soak, fixed build** (`soak-long-after-fix.json`): 600 s of churn (1114 cards) and 90 s idle, sampled every
10 s.

| Window | Heap after GC | Contexts | GL buffers |
|---|---|---|---|
| 10 s → 200 s (warm-up, to about 400 cards) | 0.5 → 2.1 MB | 53–58 | 8 |
| 200 s → 600 s (about 400 → 1114 cards) | **2.0–2.7 MB, no trend** (oscillates with the LRU and V8) | 53–58 | 8 |
| 90 s idle | 2.26–2.33 MB, flat | 53 | 8 → 2 |
| After teardown | 0.73 MB | — | — |

Memory reaches a plateau after warm-up. Two things still grow during this soak, both bounded by PixiJS:
- **Emptied hash slots:** 110 → 5570, at about 5 per card. Each is a `null` value under a numeric key. PixiJS
  compacts them when a GC run finds 10,000, which this soak did not reach, so their number cannot exceed about
  10,000.
- **The measurement LRU:** 1000 entries at most.

Frame times: p99 16.8 ms in every sample, and single frames of 33–100 ms appear now and then. In headless Chromium
these do not tell the builds apart and do not stand for a device.

## IV.7 Reusing the overlay (evaluated, not implemented)

`card-cost.json` (3 × 200 frames, alternating between the two cases):

| Case | Mean ms per frame (three rounds) |
|---|---|
| Render only, card already built | 0.32 / 0.24 / 0.12 |
| Rebuild the card, then render | 1.28 / 1.09 / 0.86 |
| Heap after 500 further rebuilds | +268 KB; contexts live 17 |

A card is built twice per step: when the step shows, and at Continue. That costs about 1 ms of main-thread time
once each, and after the fix it releases its drawing data at once. Making the overlay persistent and pooled would
save roughly 1 ms twice per lesson step. It would also add ownership state: reset rules for text, layout, buttons and
hit areas, and the risk of stale input regions. It cannot reduce what is retained, because nothing is retained any
more. **Not implemented.** The principle carries over to D: pool objects made many times per second (particles,
floating numbers); objects made a few times per minute (cards, toasts) are rebuilt and destroyed correctly.

## IV.8 The four review concerns

| # | Concern | Reproduced? | Classification | Action |
|---|---|---|---|---|
| 1 | `stepFade` runs before the freeze check | Yes | **Intended** | The fade-out cannot run under a frozen lesson: `step()` checks `host.leaving()` before it enters a step, so no lesson starts while a scene is leaving. The fade-in has to run during reading, because the curtain is drawn above the card. Game time stays frozen. Pinned by test 36. |
| 2 | The pause-object exception runs the whole matching rule | Yes | **Intended** | The rule runs once in full (pause plus its other actions, such as a spawn). The world still does not move while reading, and nothing takes damage. Documented in AGENTS-GAMES "Edges of 'stands still'". Pinned by test 37. |
| 3 | A `play` sequence starts on entry but cannot advance while frozen | Yes | **Defect, fixed** | The demonstration now starts at practice (`enter` when not reading, or `acknowledge`). A read-only step read with the game frozen does not start it; the lab note and a new quality note, `demonstration-not-shown`, say why. Test 38. |
| 4 | A tap anywhere after 0.6 s ends reading | Yes | **Intended** | Continue must never be the only way out (check 11). The tap ends the reading only: it fires no tap rule, no tapped-object rule and does not advance the step. Test 39. Recorded as a limitation for the owner to judge while playing. |

Before the fix, the new scenarios run on the C2 build: 5 pass, 4 fail (38 ×2, 40, 41). After the fix: 9 of 9 pass
(`concerns-before-fix.txt`, `concerns-after-fix.txt`).

## IV.9 Resource ownership policy (and what it means for D)

1. **Whoever creates a display object destroys it.** An owned tree is destroyed with `destroyTree`, never with
   `{ children: true }` alone.
2. A leaf that is not a container (Graphics, Sprite, Text) may be destroyed with `destroy()` and no options, which
   also destroys its own context.
3. **Shared** textures, GraphicsContexts and texture sources are never destroyed by the object that uses them.
   Their owner (the asset loader, or a pool) destroys them.
4. Each distinct string drawn as Text leaves a small key in the text system's table. Each new `TextStyle` takes up to
   1000 entries in the measurement LRU. For D's floating numbers, reuse a few `TextStyle` objects, and prefer
   `BitmapText` or a fixed set of digits over a new `Text` per number.
5. **Particles and trails in D:** use persistent or pooled Graphics, or Sprites from one shared texture, and clear
   and redraw them (`clear()`) instead of creating and destroying them every frame. Run D's effect benchmarks through
   the memory probe's soak (contexts, GL buffers and heap must reach a plateau) before claiming them.
6. PixiJS's GC is driven by rendering and wall-clock time. Never rely on it for anything that must be released while
   the game is not drawing.

## IV.10 Tests and CI

Local run in this container: `npm run build`, then each suite separately with `CHROME_PATH` set.

| Suite(s) | Result | Class |
|---|---|---|
| catalogue 35, amounts 10, authoring 20, interaction 7, assets 16, demos 10, audio 63, encounter 50, encounter-lifecycle 36, navigation-unit 32, navigation 40, onboarding-checks 49, sequence 80, onboarding-hardening 48, onboarding-ux 44, **onboarding-reading 49** (40 + 9 new, scenarios 36–41), contact 32, fixtures 24, stress 5, web 12, server 33, mcp 87, learning 43, **playtest 44** (+1 lab queue), cloud-agent | all pass | success |
| smoke 475/477 ("floating words: they rise", "day and night"); a rerun failed the same two | fail locally | flake (pre-existing): the same checks fail on the C-final build; they pass on CI |
| art 56/57 ("entrances: a pop waits its delay") | fail locally | flake (pre-existing), as recorded in III.11 |
| editor 370/371 ("applied particles survive reopening") | fail locally | flake (known local timing), as recorded in III.11 |

The 221 earlier onboarding checks (49 + 80 + 48 + 44) pass with their assertions unchanged.

New regression tests:
- onboarding-reading scenarios 36–41: on the C2 build before the fix, 4 fail and 5 pass; after the fix, 9 of 9 pass.
- playtest.smoke lab queue check: 396 destroyed objects still queued before the fix, 0 after.

CI on `4647705` (the code and docs of this checkpoint, with `main` merged in): [run 47809575646](https://github.com/omidazarfar/bazisaz/actions/runs/47809575646) — **success**: the build and all 29 test jobs passed (`plan` and `bot` skipped; they run only on manual dispatch). An earlier run on `12bc4c5` failed one audio check ("the slider lowers interface sounds once too"). No audio code changed, that check passes locally and on this run, so it is classed as a flake. The runs on `6dcfaef` and `824c7d0` did not start because the PR conflicted with `main`; the merge fixed that.

## IV.11 Recommendation

**Merge PR #7 once the owner approves.** The memory question that blocked the merge is answered:
- the cause is known and reproduced without the engine;
- it is fixed at the point of ownership;
- the fixed build reaches a plateau in real time;
- teardown releases what the game used.

The change is small (one helper and ten call sites, a `play` timing fix and one lab line). The human gate is met:
the owner rated C2 4/5 on all six questions ("اوکی بود کاملا", recorded on `main` in `d733b51`). This audit
changes nothing the owner sees.

For D, adopt IV.9 as the resource policy. Each effect primitive proves a flat soak (contexts, GL buffers and heap)
with `c-memory-probe.mjs` before it is rated.

What remains unverified:
- GPU memory in bytes;
- any phone or tablet;
- PixiJS's compaction of emptied slots at 10,000 (not reached in 600 s);
- the human play of C2.

