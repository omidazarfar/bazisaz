# M3.C-Final — reviewer handoff (replay integrity, regression correctness, recording privacy, resource safety)

Same branch `claude/friendly-rubin-qnwfip`, engine PR #14 and playtests PR #18 (both draft, unmerged). Scope: only the five findings of the independent M3.C review (main 3ba6299).

- Full report, one section per finding (reproduction, root cause, correction, assertions, results, limits, compatibility, revision, CI): [M3C-FINAL-REVIEW](docs/milestones/evidence/m3c/M3C-FINAL-REVIEW.md).
- Durable checkpoint and CI receipt: [M3C-FINAL-STATUS](docs/milestones/evidence/m3c/M3C-FINAL-STATUS.md).
- Agent contract (statuses, coverage, regression semantics, hash projection, bounds, ordering, keeping/discarding): [docs/agents/replay.md](docs/agents/replay.md).

**Status:** all five findings reproduced as confirmed defects before any production change; fixed; focused-tested (Node unit smoke with a mock player + Chromium smoke with mocked share/storage/limits). Not independently reviewed, not human-validated (phone test pending), not merged. Final CI [48962240600](https://github.com/omidazarfar/bazisaz/actions/runs/48962240600) on 741db8b: 60 succeeded, 2 dispatch-only skips, 0 failed. Please look at the unresolved intermittent `m3c-replay.smoke` failure recorded in M3C-FINAL-REVIEW "CI receipt".

**What to review first:**
1. `scripts/recording.mjs`: `validateRecording` (checkpoint count, end consistency, viewport order, marks, keyframes, bounded walk), `replayRecording` (scope/claim/coverage, final hash, mark hash, errors), `evaluateAssertions` (runs in the page on full state; unknown vs failed), `fixtureSourceProblem`, `runRegression` (original vs modified build; `reproduced` only with a confirmed frame).
2. `src/player/recorder.ts`: discard path (payload released, no resave), the saved-recording card, `exportFile` outcomes, `save()` retention, `queue()` bound, byte accounting and `end()` at a committed boundary, pagehide.
3. `src/runtime/replay.ts`: `STORED_STATE`, `boundedState` truncation metadata.

**Not claimed:** the gameplay hash is a projection (pending waits, sequence progress, Planck internals, cooldown timers are not hashed); Chromium-only; share/storage behaviour verified with deterministic browser test doubles, not on a real phone; no secure erasure of copies already exported.

---

# M3.C — reviewer handoff (Deterministic Replay, Human Session Recording & Regression Intelligence)

Branch `claude/friendly-rubin-qnwfip` from main 829fdc6 (M3.B engine merge 235b182; playtests b1012dc).

- Durable checkpoint and exact revisions: [STATUS](docs/milestones/evidence/m3c/STATUS.md).
- Increment doc: [m3c-deterministic-replay](docs/milestones/m3c-deterministic-replay.md).
- Agent guide: [docs/agents/replay.md](docs/agents/replay.md) (also `read_guide "replay"`).

**Status of every claim:** implemented and focused-tested in headless Chromium. Not independently reviewed, not human-validated (the owner's phone test is pending), not merged. Final CI: run [48911030734](https://github.com/omidazarfar/bazisaz/actions/runs/48911030734) on a01e5df: 58 succeeded, 2 dispatch-only skips, 0 failed. One fixture was corrected (`vfx.smoke` 58 now seeds the game's own gameplay stream); see STATUS.

## Why

The owner reported in M3.B that Last Lamp "got very hard and tapping the ghosts did nothing". The session was not recorded, so the agent could reproduce similar symptoms but never the owner's own moment. M3.C makes a session recordable, replayable and inspectable.

## What to review first

1. `src/runtime/random.ts` (`GameplayRandom`) and every gameplay `Math.random` replaced in `src/runtime/Game.ts`, `formula.ts`, `encounter.ts` and the `blocks/actions` / `spawner` files.
   - Cosmetic randomness must stay unseeded and separate.
   - Gameplay randomness must all come from `game.random()`.
2. `Game.gameplayState()`: which fields are in the canonical state, the 1e-3 rounding, and the creation order of objects.
   - Does it miss gameplay-relevant state? Pending waits, sequence progress, Planck internals and cooldown timers are deliberately not hashed.
   - Their effects show up in positions and values within one or more checkpoints.
3. `src/runtime/replay.ts` `dispatchReplayInput`: the Lab's dispatcher, moved, so the Lab, recorder and replay share one input path.
4. `src/player/recorder.ts`:
   - consent;
   - capture-phase listeners and the isolation of the recorder UI;
   - pointer id remapping;
   - `refit()` at the step boundary on resize;
   - limits;
   - localStorage persistence.
5. `scripts/recording.mjs`: `validateRecording` (untrusted input), `replayRecording` (status logic, divergence report), `proposeRegression`/`checkAssertions` (whitelisted paths and ops).
6. `server/mcp.mjs`: `replay_recording`, `inspect_recording`, `propose_regression`, and `export_web recording`. Files are names in the games folder only, and size is checked before read.

## Determinism contract (what is and is not claimed)

**Claimed:** gameplay-state equality at every 60-frame checkpoint and at the end, when all of these match:

- project hash;
- player build;
- seed;
- initial saved values;
- view size and resize events;
- reduced-motion setting;
- deterministic navigation;
- Chromium.

**Not claimed:**

- pixels, particles or sound timing;
- Firefox, Safari or a real Android device (no evidence yet: the owner's phone test is the first);
- the exact first divergent step (only an interval is reported);
- tilt, gamepads or text fields (marked unsupported);
- snapshot/restore (not exposed; see SNAPSHOT-FEASIBILITY).

## Evidence

- **`m3c-replay.smoke` 15/15:**
  - encounter recording with trusted touches, 3 replays matched;
  - changed input, seed, project, build and a truncated file are all detected;
  - mark inspection and regression proposal;
  - transition recording with two fingers, a cancel, resizes, victory, retry and a saved value, 3 replays matched;
  - 11 hostile files rejected;
  - MCP tools and the export flag.
- Existing suites after the dispatcher move: playtest 44/44, e-playtest 25/25, e-controls, f-diagnostics 13/13, mcp 96/96, learning 60/60.
- **Last Lamp Final controlled demo** (playtests `m3c-last-lamp-recording/evidence/`):
  - a scripted player on the real recording build: beams, FLARE, oil drained, quick taps at about 0 oil, a "Tap didn't work" mark, regen, a brute;
  - 3 replays matched;
  - the refused tap is identified from the replayed state (oil 0 before and after, no damage);
  - a `proposed` fixture asserting oil stays 0.
  - In one earlier run the script believed oil was 0, but the replay showed 1: the tap had worked. The replayed state, not the script's live reading, decides.
  - **This is not the owner's session.**
- **Overhead** (PERFORMANCE.md): checkpoints add about 1 % to the gameplay step; recordings run about 20 KB per minute.

## Final correctness gate (second review)

Five targeted points, see M3C-FINAL-REVIEW "Final independent review corrections": final hash at any reached end (`coverage.reachedEnd`); regressions need `execution.valid`; independent project/player `identity` and `kind`; cut object values are `unknown`; the transition test waits on committed frames instead of wall time. The intermittent CI failure remains unresolved (not reproduced); no production code changed in this pass. Unit 55/55, m3c-replay 15/15 (also 6× throttled), mcp 96/96. Full CI 48975316500 on 9d550c9: 60 succeeded, 2 expected skips, 0 failed (one green run is not proof the intermittent failure is gone).

## Known limits and debts

- **Replay from frame 0 only.** M3.D branching must replay prefixes until restricted snapshots pass their equivalence tests.
- **The recording build uses deterministic navigation** (count budgets). Navigation-heavy games may path slightly differently from ordinary play; this does not affect replay equality.
- **Recordings use the game's view as recorded.** A different phone screen gives `incompatible`, not a guess.
- **Unchanged debts:** B2 navigation budget, D saturated VFX cost, profiler overhead target, isolated E diagnostic overhead.
- **Not done:** no M3.D solver/fuzzer, M3.E review, M3.F benchmark, Audio A3 or independent game agent. Last Lamp and Petal were not redesigned.
