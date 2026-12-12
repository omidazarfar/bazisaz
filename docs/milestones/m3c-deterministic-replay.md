# Milestone 3, Increment C — Deterministic replay, human session recording, regression intelligence

Status: implemented and tested on branch `claude/friendly-rubin-qnwfip`. Not independently reviewed, not human-validated, not merged.
Evidence and checkpoints are in `docs/milestones/evidence/m3c/STATUS.md`.

## Why

In M3.B the owner reported that Last Lamp "became very hard" and that "tapping the ghosts sometimes did nothing". The session had not been recorded.
The agent could reproduce similar symptoms but could not establish what happened in the owner's own play.
M3.C makes a human session reproducible.

## What exists now

| Part | Where |
|---|---|
| Determinism audit, contract decision | `evidence/m3c/DETERMINISM-AUDIT.md` |
| Seeded gameplay random stream (cosmetic streams stay separate) | `src/runtime/random.ts` `GameplayRandom`, `Game.random()`, all 17 gameplay `Math.random` sites |
| Deterministic navigation budget (count, not milliseconds) | `navigation.ts` `NavWorld.deterministic`, `GameOptions.deterministic` |
| Canonical gameplay state and hash | `Game.gameplayState()`, `replay.ts` `stateHash` |
| One input dispatcher for the Lab, recorder and replay | `src/runtime/replay.ts` `dispatchReplayInput` (the Lab's code, moved) |
| Opt-in recording player with consent, marks, export and discard; never in an ordinary export | `src/player/recorder.ts`, `webPage(project, {recording})` |
| Recording format `bazisaz-recording/1`, untrusted-file validator | `scripts/recording.mjs`, `docs/agents/replay.md` |
| Replay with checkpoint comparison and divergence report (exact / compatible / experimental) | `replayRecording` |
| Mark inspection (bounded) | `markContext`, MCP `inspect_recording`, CLI `replay --mark` |
| Replay-to-regression proposals (declarative assertions only, `proposed` until a person promotes) | `proposeRegression`, `runRegression`, MCP `propose_regression` |
| Lab start options `seed`, `deterministic`, `reducedMotion`; the seed is always recorded | `scripts/playtest.mjs` |
| Snapshot/restore feasibility (no restore exposed) | `evidence/m3c/SNAPSHOT-FEASIBILITY.md` |
| Recording and replay cost | `evidence/m3c/PERFORMANCE.md` |
| Upstream references (Ludra, OpenGame, Box2D, Phaser, Godot) | `evidence/m3c/UPSTREAM.md` |
| Tests | `scripts/m3c-replay.smoke.mjs` (15 checks, in `npm test` and CI), fixtures `scripts/m3c-fixtures.mjs` |
| Last Lamp recording build and controlled demo (not the owner's session) | playtests `m3c-last-lamp-recording/` |

## Guarantees and their limits

- **Gameplay determinism holds under the contract in `docs/agents/replay.md`.** That means the same project hash, build, seed, saved values, view size, reduced-motion setting and Chromium engine.
- **Pixels, particles and sound timing are not claimed.**
- **Evidence is Chromium-only (headless, this container).** No Android device, Firefox or Safari evidence.
- **Divergence is reported as an interval** (last matching checkpoint, first different checkpoint). The exact first different step is not claimed.
- **Replay starts from frame 0.** Snapshot/restore is a documented future option (D) gated on the verification in the feasibility report.
- **Not recorded:** tilt, gamepads, text fields and mouse hover. A recording that needs tilt is marked unsupported.

## For M3.D (what exploration can rely on)

- **Usable now:**
  - seeded, replayable runs from frame 0;
  - checkpoint hashes every 60 frames;
  - bounded replay work (72,000 frames);
  - declarative assertions over the canonical state;
  - the exact / compatible / experimental distinction.
- **Restore:** not available. Branching means replaying a prefix.
- **A solver or fuzzer must keep these outcomes distinct:**
  - a witnessed strategy (a replayable input file);
  - "none found within budget", which is never "impossible";
  - unsupported semantics (tilt, text, hover);
  - a suspected softlock;
  - a confirmed reproducible defect (a recording plus a failing assertion).

## Recommendation for M3.D

1. Build the solver and fuzzer on replay-from-start with a work budget.
2. Emit every finding as a `bazisaz-recording/1` file, so a human or agent can inspect it with the same tools.
3. Add restricted snapshots (option D) only after the restore-equivalence tests in the feasibility report pass.
