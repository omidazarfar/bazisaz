# M3.C status — deterministic replay, human recording, regression intelligence

Branch `claude/friendly-rubin-qnwfip` from main `829fdc6`. Brief: owner's M3.C brief (2026-12-11).
Not merged. No M3.D solver/fuzzer, M3.E review, M3.F benchmark, Audio A3 or new independent agent.

## C0 — Determinism and recording audit — done

- Revision: this commit (docs only).
- Work: `DETERMINISM-AUDIT.md` (classified table, contract decision, Ludra 37eabcbe references).
- Gameplay-relevant nondeterminism found: unseeded `Math.random` in 17 gameplay sites; navigation
  wall-clock build budget; reduced-motion changes hitstop; native async input/blur/resize; gamepads,
  tilt, text fields; initial localStorage.
- Tests: none (audit).
- Next: C1 — seeded gameplay RNG (`game.random()`), deterministic nav mode, canonical gameplay state
  hash, Lab `seed`/`viewport`/`storage`/`deterministic` start options.

## C1 — Canonical replay format and simulation identity — done (4aca102, 904140c)

- Seeded gameplay RNG `GameplayRandom` (mulberry32; `Game.random()`); all 17 gameplay `Math.random` sites moved; cosmetic RNGs untouched.
- `GameOptions.seed / deterministic / reducedMotion`; deterministic navigation budgets builds by count (`NavWorld.deterministic`).
- `Game.gameplayState()` gives a canonical, ordered state with positions rounded to 1e-3. `stateHash` is cyrb53 over it.
- Format `bazisaz-recording/1` (`docs/agents/replay.md`).
  - Identity: project sha256; player build = hash of the player page.
  - Modes: exact / compatible / experimental.
- Lab `seed`/`deterministic`/`reducedMotion` options. The Lab manifest records the actual seed.
- Tests: playtest.smoke 44/44, e-playtest 25/25, e-controls 6/6 scenarios, f-diagnostics 13/13 after the dispatcher move. tsc clean.

## C2 — Human session recording — done (4aca102, 7bcf1e0; REC moved to top centre in C7)

- `src/player/recorder.ts`, only in a recording export (`webPage(project, {recording: true})`, MCP `export_web recording`, CLI `export-web --recording`).
  - Consent card first: Start recording / Play without recording.
  - The ● REC control pauses the game and opens marks, an optional note (200 chars), Resume and Stop.
  - After Stop: Export file (download, or the phone's share sheet), Discard, Back to game.
  - Kept in localStorage until exported or discarded. No network.
- Capture-phase listeners record the game's own inputs:
  - pointer ids remapped to 1–10; moves coalesced per frame; allowed keys only, no key repeats;
  - window blur and visibility recorded as `blur`;
  - a resize fits the game at the step boundary and is recorded as a `viewport` event.
- Recorder UI events are shielded: none reaches the game, and none is recorded (verified: 0 inputs while the panel was open).
- Defects found and fixed while building:
  - a stale view on resize (replay reported `incompatible`, as designed, until fixed);
  - spurious element `blur`;
  - the panel's own events.

## C3 — Deterministic replay and divergence detection — done (904140c)

- `replayRecording` runs in-page 600-frame chunks on the manual clock.
  - Hash compare every 60 frames, bounded keyframes every 600 frames.
  - Statuses: matched / diverged / incompatible / incomplete / unsupported / unverified.
  - Divergence report: first different checkpoint, last matching one, changed fields, inputs around it. Not the exact step.
- `validateRecording` treats imported files as untrusted:
  - whitelist, depth 12, finiteness, order, pointer schedule, sizes;
  - storage only for `save:<appId>:`;
  - forbidden keys `__proto__`, `constructor`, `prototype`.

## C4 — Human marks and incident inspection — done (904140c)

- Ten mark types, each with frame, scene, run, inputIndex, state hash and bounded state.
- `markContext` and MCP `inspect_recording` replay to the exact mark frame. They return:
  - the mark (the note is labelled as an observation);
  - the inputs in a window before it;
  - the replayed state compared with the recorded one;
  - the game's own rules, input and gameplay diagnostics there, with an optional object filter.
- CLI: `replay <game> <recording> --mark m1`.

## C5 — Replay-to-regression — done (904140c)

- `proposeRegression` / `runRegression` / MCP `propose_regression` / CLI `--propose`.
  - Format `bazisaz-regression/1`, status `proposed`.
  - Declarative assertions only: whitelisted paths; ops `== != < <= > >= exists absent`.
- Hostile paths and ops are rejected.
- **No behaviour-scope verified repair record was promoted.** No defect was reproduced in M3.C. The Last Lamp demo fixture documents correct refusal behaviour, so it stays `proposed`.

## C6 — Snapshot/restore feasibility — done (904140c)

- `SNAPSHOT-FEASIBILITY.md`: state ownership table and options A–E.
  - A (replay from frame 0) is implemented and recommended.
  - D (restricted snapshots) is the M3.D candidate, gated by the listed restore-equivalence tests.
- No restore API is exposed.

## C7 — Controlled verification and integration — done (this checkpoint)

- `scripts/m3c-replay.smoke.mjs`, 15/15 checks:
  - encounter fixture: a live recording with trusted CDP touches, then 3 replays matched (8/8 checkpoints);
  - negatives: changed input, seed, project, build; truncated file;
  - mark inspection and regression proposal;
  - input/transition fixture: two fingers, a cancel, two resizes, victory, retry, a saved value, then 3 replays matched;
  - a missing saved value is caught, and a wrong screen is incompatible;
  - 11 hostile files rejected;
  - MCP replay / inspect / propose / export: a normal export has no recorder flag, a recording export has it.
- In `npm test` and the CI matrix.
- `mcp.smoke` 96/96 (three new tools listed); `learning.smoke` 60/60.
- Last Lamp Final controlled demo (playtests e0d06c2, `m3c-last-lamp-recording/evidence/`), labelled as not the owner's session.
  - 2,888 frames, 84 inputs, 15,436 bytes.
  - 3 replays matched (48/48 checkpoints each).
  - The refused tap at frame 2344: oil 0 before and after, shade health unchanged.
  - The beam after regen at 2592: oil 2→1, health −1.
  - Brute hit 3→2→1.
  - The mark at 2572 replays to the recorded state.
  - Regression `proposed`, passes.
  - In an earlier run, replay showed a tap the script believed was at 0 oil had in fact landed at 1 oil. The analysis therefore reads the replayed state.
- Overhead: `PERFORMANCE.md`. Checkpoints cost about 1 % of the gameplay step; Last Lamp is about 20 KB per minute.
- Recording build `m3c-last-lamp-recording/` (playtests): the same project as Last Lamp Final (sha256 identical).
  - Phone-size check `evidence/verification.json`: consent first, no outside requests, the exported recording validates.
  - Two placement fixes found in C7. A screenshot showed the REC control over the game's timer at the top-left. At the bottom-right, the demo showed it catching taps on shades rising from the sea: each tap opened the panel and paused the game. It now sits small at the top centre.
- Upstream: `UPSTREAM.md`.
- Next: full CI on the final source, draft PRs, independent review, then the owner's phone test (QUESTIONS-FOR-OWNER.md).

## C7 CI fixture correction

- **What failed:** the first full CI on 93ae542 (run 48908115939) had 57 jobs succeed, 2 dispatch-only skips and 1 failure: `vfx.smoke` check 58.
- **Cause:** the test made gameplay randomness repeatable by replacing `Math.random`. Since C1, gameplay draws come from the game's own seeded stream. Each run therefore got a fresh seed, and `n` differed (760 / 565 / 829).
- **This was not a VFX regression.** It was the old seeding method going stale.
- **Correction:** the test gives the game the matched seed (`playOptions.seed`). It still replaces and counts `Math.random`, so any VFX use of it still fails the check. It now also compares the gameplay stream's state and draw count, which is stricter than before. No assertion was removed.
- **Result:** vfx.smoke 63/63 locally.

## Final CI

- Full CI run 48911030734 (https://github.com/omidazarfar/bazisaz/actions/runs/48911030734) on source a01e5df80edda55c95846978071ebb9c27dd1d9d: 58 jobs succeeded (including `test (m3c-replay.smoke)`), 2 dispatch-only skips (`plan`, `bot`), 0 failed. An earlier run, 48908115939 on 93ae542, failed only `vfx.smoke` check 58; the cause and fixture correction are above.
- Later commits change Markdown only; source is identical to a01e5df.
- Next: independent review of omidazarfar/bazisaz#14 and omidazarfar/bazisaz-playtests#18, the owner's phone test, then the owner's merge decision.

## M3.C-Final (review fixes)

The independent review (main 3ba6299) found five issues: replay completeness, regression authority, recorder discard/retention, resource bounds, viewport order/validation. All were reproduced as confirmed defects and fixed on this branch. The checkpoint, revisions and CI receipt are in [M3C-FINAL-STATUS](M3C-FINAL-STATUS.md); the per-finding report is [M3C-FINAL-REVIEW](M3C-FINAL-REVIEW.md). The C0–C7 evidence above stays valid as history. Replay results are now `bazisaz-replay-result/2` (scope/claim/coverage).
