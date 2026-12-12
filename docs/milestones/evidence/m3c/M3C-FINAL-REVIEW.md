# M3.C-Final — response to the independent M3.C review

Review record: main `3ba6299` (PROJECT-STATE.md), on engine PR #14 head `54d7e1d` and playtests PR #18 head `e0d06c2`.
Reviewer's basis: source inspection, without running anything. Here every finding was **reproduced first**, then corrected.

| | State |
|---|---|
| Implemented | yes, on `claude/friendly-rubin-qnwfip` (revisions below) |
| Tested | focused suites below; full CI: see "CI receipt" |
| Independently reviewed | **no** (this is the review checkpoint) |
| Human validated | **no**: the phone recording test is still the owner's to do |
| Merged | **no** |

Evidence files are in `docs/milestones/evidence/m3c/final/`:

- `repro-before.mjs` and `repro-before.json`: replay, regression and validation, on the pre-fix `scripts/recording.mjs`, with a mock player.
- `repro-recorder-before.mjs` and `repro-recorder-before.json`: the real pre-fix recording player in Chromium, with mocked share, quota and downloads.
- `unit-smoke-before.txt` and `browser-smoke-before.txt`: the new tests run against the pre-fix code (29/31 and 13/16 failed).
- `browser-smoke-after.txt`: the same tests after the fix.
- `cost.json`: the cost of the new checks.

**What is mocked.** `scripts/m3c-final-unit.smoke.mjs` drives the replay tool with a mock player, a tiny deterministic simulation. It tests the tool's bookkeeping and decisions, not the engine. `scripts/m3c-final.smoke.mjs` runs the real player in Chromium; only the browser APIs a desktop cannot use are mocked. Neither is a real phone.

---

## Finding 1 — replay completeness and false "matched"

1. **Suspected.** An incomplete checkpoint history, a capped or stopped replay, a zero-checkpoint prefix, a player error, or incomplete initial storage could be reported as `matched`. The mark hash was not compared.
2. **Reproduction: confirmed defect** (`repro-before.json`):
   - A complete recording with one checkpoint hash missing, or all of them, validated and replayed as `matched`.
   - `stopAt` 30 (before any checkpoint), `stopAt` 150, and `maxFrames` 120 all returned `matched`.
   - A mark whose recorded hash was wrong returned `matched`.
   - Incomplete storage returned `matched`.
   - A page error was listed while the status stayed `matched`.
   - An error thrown in the replayed game escaped as an exception.
   - `limit-events` with `complete: true` validated.
3. **Root cause.**
   - The validator capped the hash count but never required it.
   - Replay skipped a missing expected hash (`if (expected === undefined) continue`).
   - Its final status never asked whether the full range ran or how much was compared.
   - The mark was compared only by its cut display state.
4. **Correction** (`scripts/recording.mjs`, `scripts/browser.mjs`):
   - **The validator requires a consistent finished recording:**
     - exactly `floor(end.frame/60)` hashes;
     - every input before `end.frame`;
     - `complete` only for reason `stopped`.
   - **Results report what was compared.** Replay results carry `scope` (`full`/`prefix`/`mark`) and `claim` (`full-exact`, `full-compatible`, `verified-prefix`, `mark-reproduced`, `experimental` or none). They also carry `coverage`: requested, reached and total frames; checkpoints expected, compared and matched; whether the final hash was compared; inputs dispatched against those expected.
   - **When each status is given:**
     - `matched` only for a full replay with every checkpoint and the final hash compared and equal.
     - A prefix is at best `prefix-matched`, and only when it compared a recorded hash; otherwise `unverified`.
     - `mark: <id>` compares the mark's own full-state hash at its exact frame, including frame 0.
     - Incomplete storage is `unsupported`.
     - A page error, or an error inside the replayed game, is `error` (`errorKind: gameplay`); console noise is not.
     - A legitimately incomplete recording is `incomplete` with `claim: verified-prefix` when its committed prefix fully matched.
   - **Tools.** MCP `inspect_recording` and CLI `--mark` now report `sameAsRecorded` from the mark hash, not from the cut display states.
5. **Assertions.** `m3c-final-unit` F1 (15 checks) covers:
   - all hashes present, one missing, all missing, one extra;
   - a wrong final hash, a changed input, a changed seed;
   - a short recording with no checkpoint, verified by its final hash;
   - stopping before the first checkpoint, stopping between checkpoints, and the `maxFrames` cap;
   - a mark hash that matches, one that does not, and a frame-0 mark;
   - a missing build, an incompatible build, and a compatible replay;
   - incomplete storage, a gameplay error and a page error;
   - a legitimately incomplete recording, and a false `complete`.
6. **Results.** Before the fix the unit suite failed 29 of 31. After it, `m3c-final-unit` passed 31/31 and the existing `m3c-replay` passed 15/15, all original assertions kept.
7. **Limits.**
   - A prefix ending between checkpoints is verified only up to its last hash.
   - Experimental mode reports `unverified` when anything differs. It is not a reproduction.
8. **Compatibility.**
   - The result format is now `bazisaz-replay-result/2`: `matched` is narrower and `prefix-matched` is new.
   - The historical Last Lamp demo recording (`2888` frames) and the M3.C smoke recordings still validate.
   - Recordings ending `page-closed` with `complete: true` (old player) are now refused. None is published.
9. **Revision.** `e7bb444`.

## Finding 2 — regression authority and state completeness

1. **Suspected.** `runRegression` evaluated assertions on the 96-object display state. It could pass on a diverged, incomplete or unverified replay, and it did not check whose fixture it ran.
2. **Reproduction: confirmed defect.** With 120 living objects and a boss beyond the first 96:
   - `object.boss.x absent` **passed**, and so did `count.mob == 96`;
   - a regression on a diverged replay **passed**;
   - a fixture naming another recording and project **passed**;
   - a frame-0 regression returned `not-reached`;
   - `!=` on a missing object passed;
   - a text value for `<` was accepted.
3. **Root cause.**
   - The assertions read the cut `actualStates`.
   - The status depended on the assertions alone.
   - Nothing compared the fixture's source with the recording.
   - Collection skipped frame 0.
4. **Correction.**
   - **Where assertions run.** `evaluateAssertions` is self-contained and runs in the page on the full live `gameplayState()`; only the results come back.
   - **Outcomes:**
     - each assertion gives `passed`, `failed` or `unknown`;
     - `unknown` when objects or values were cut from a stored state, or when several living objects share the id (`instances` reported);
     - a missing value fails with `missing: true` and is never `0`, `false` or "not equal";
     - no type coercion;
     - numeric operators need finite numbers, and `checkAssertions` refuses non-numbers and non-finite values.
   - **Source identity.** `fixtureSourceProblem` checks recording id, mark (frame, type, scene, run), project hash, build, seed, frame range and input count. A mismatch is `invalid`.
   - **Original-build reproduction.** Modes `exact` and `compatible` count only when a recorded hash confirms the frame: the mark's, a checkpoint's or the end's. Then `reproduced: true`. Otherwise the status is `untrusted`, and the assertions' own outcome is still shown.
   - **Corrected-build verification.** Mode `experimental` gives `kind: modified-build` and `reproduced: null`; the assertions decide.
   - **No automatic promotion.** Proposals stay `proposed`.
5. **Assertions.** `m3c-final-unit` F2 (9 checks) covers:
   - more than 96 objects, the omitted target, the full count and real absence;
   - unknown from omission, and ambiguous multiple instances;
   - missing against zero and false, and no coercion;
   - non-finite and wrong-typed values;
   - the wrong recording, mark, project and seed;
   - a diverged baseline whose assertion coincidentally passes, and an unverified baseline;
   - an experimental correction, and a frame-0 assertion.
6. **Results.** `m3c-final-unit` 31/31. `m3c-replay` "regression proposal" and the MCP `propose_regression` check pass; `mcp.smoke` 96/96.
7. **Limits.**
   - `object.<id>` needs a unique living object. Stable-uid selection was not added: uids are not author-visible.
   - Only a frame confirmed by a recorded hash counts as reproduced.
   - The hash is a projection (see "State comparison" below).
8. **Compatibility.**
   - Fixtures carry `source.markFrame`; older fixtures without it still run.
   - `lastRun` records `kind` and `reproduced`.
9. **Revision.** `e7bb444`.

## Finding 3 — discard, retention, privacy

1. **Suspected.** Discard left the recording exportable, "Keep & continue" allowed a silent overwrite, and cancelling the share sheet downloaded the file anyway.
2. **Reproduction: confirmed defect.** Real pre-fix player, `repro-recorder-before.json`:
   - after Discard the payload stayed in the page, Export was still offered, and it downloaded (1 file), with the pill showing "■ Saved";
   - keep-then-record replaced the kept recording;
   - a cancelled share produced 1 download;
   - with storage full the panel still said "Kept on this phone" and wrote a storage note into the recording's `unsupported` list, which made the file unreplayable;
   - a corrupt kept file was removed silently;
   - a closed page was saved as `complete: true`.
3. **Root cause.**
   - Discard only removed the storage key.
   - The kept-recording card returned to normal consent.
   - The share fallback was `catch(() => download)`.
   - `save()` ignored failure in the UI.
4. **Correction** (`src/player/recorder.ts`):
   - **States.** Explicit states `recording`, `stopped` and `discarded`, plus a retention value (`none`, `saved`, `not-saved`) and an `exported` flag. They are exposed read-only as `window.__bazisazRecorder.status()`.
   - **Discard.** It removes the saved copy and nulls the payload, so nothing can export or save it again. It deletes `window.__bazisazRecording`, releases object URLs and removes the controls.
   - **A kept recording.** The player chooses **Export file**, **Discard**, or **Keep it, play without recording**. One recording is kept per game, and none is overwritten silently.
   - **Share outcomes.** Share is `shared`, `cancelled` (no download) or failed/unsupported (download fallback).
   - **Storage failure.** The stopped panel says "Kept on this phone" only after a successful save. Otherwise it says the recording is not kept and should be exported now. The recording itself is not altered.
   - **A corrupt kept file** is removed and the player is told.
   - **A closed page** is `page-closed`, `complete: false`.
   - **Privacy unchanged.** Consent first, no upload, no telemetry. Ordinary exports never record (checked in `m3c-replay` MCP).
5. **Assertions.** `m3c-final` F3, in Chromium with mocked share, quota and downloads:
   - consent declined;
   - start, stop and export;
   - real discard, with no export and no resave on pagehide or visibility change;
   - reopening after a discard;
   - keep and play without recording;
   - export then discard then a new recording;
   - share cancelled, failing, ok and unsupported;
   - quota full;
   - a corrupt kept file;
   - a closed page.
6. **Results.** Before the fix the browser suite passed 3 checks and failed 10, then hung in the byte-budget check (the old recorder ignores test limits) and was stopped by hand, so 3 checks never ran (`browser-smoke-before.txt`). After it, 16/16 passed (`browser-smoke-after.txt`).
7. **Limits.**
   - Physical erasure of the phone's storage is not claimed.
   - Copies already exported or shared are outside the game.
   - Real Android share-sheet behaviour is untested here: it is mocked.
8. **Compatibility.** UI text changed ("Keep it, play without recording", "■ Not saved"). The recording format is unchanged.
9. **Revision.** `285bc4e` (recorder commit; see `git log`).

## Finding 4 — resource bounds and the committed prefix

1. **Suspected:**
   - an unbounded pending queue;
   - a fixed 4000-byte mark estimate;
   - stored states cut by object count only;
   - scene history not counted;
   - an unclear prefix when recording ends during input processing.
2. **Reproduction:**
   - **Confirmed by inspection, then by tests.** The pre-fix recorder ignores injected test limits, so its overflow paths cannot be driven in a test (`browser-smoke-before.txt`: the events and burst checks failed, kept 16 inputs and kept part of the burst, and the byte check never ended).
   - **By inspection:**
     - `pending` had no bound;
     - a mark was always charged 4000 bytes;
     - bytes were counted as JavaScript characters;
     - scenes were not charged;
     - `limit-events` could end in the middle of a boundary's batch, after some of its inputs were added and dispatched but before the step, so the final hash came from a half-applied boundary.
3. **Root cause.** Accounting was approximate, and ending was not tied to a step boundary.
4. **Correction:**
   - **The committed-prefix contract.** The recording ends at a boundary: frame N, N steps done, none of frame N's inputs given. Before refitting or dispatching anything, each boundary checks whether its whole batch fits in events and bytes. `end()` adds frame N's checkpoint if it is due, so there is exactly one hash per 60 frames. `finalHash` is of the same state. After the end, nothing changes.
   - **Pending inputs.** At most 256 inputs wait for a step; one more ends the recording (`limit-pending`) before any of them is kept, and the game goes on.
   - **Byte budget.** The budget is real UTF-8 bytes: the start is measured exactly, then each addition's JSON plus one byte. 512 bytes are reserved for ending. Marks, scenes, keyframes and viewport changes are all charged. New end reasons are `limit-pending` and `limit-scenes`; the scene limit is 10,000.
   - **Stored states.** `boundedState` cuts to 96 objects, 256 variables, 64 texts, 64 values per object and 200 characters per text, and records `objectsOmitted` and `truncated`. The hash stays of the full state.
   - **Saved-value snapshot.** It is counted in UTF-8, the same as the validator.
   - **Test limits.** Tests can only lower the bounds (`__BAZISAZ_RECORDER_LIMITS__`).
5. **Assertions.** `m3c-final` F4 covers:
   - the events limit;
   - a burst past the pending bound (6 fingers in one touch event);
   - a byte budget with Persian notes (actual UTF-8 size at or under the budget, and accounted size within 64 bytes above it);
   - the frame limit (ends at exactly 120);
   - closing with a touch pending;
   - immutability after the end;
   - bounded stored states.

   Every ended recording is checked to:
   - validate;
   - have every input before `end.frame`;
   - replay as `incomplete` with `claim: verified-prefix`, all hashes compared and the final hash matched.
6. **Results.** 16/16 in Chromium. Costs: `cost.json`. Validating the 15 KB demo takes 0.73 ms from text. Three assertions on 400 objects take 0.014 ms. UTF-8 accounting of one input takes about 1 µs. Not measured on a phone.
7. **Limits.**
   - Move coalescing stays: several moves of one finger before a step keep only the last. Recording and replay give the game the same single move, so this is part of the recording's input semantics.
   - A page killed without `pagehide` keeps only its last save. That save is made when the page is hidden, with `end: null`, and is reported as never finished.
8. **Compatibility.**
   - Stored states over the new bounds now carry `truncated`. The hash format is unchanged.
   - Lower byte budgets do not affect existing recordings.
9. **Revision.** As Finding 3.

## Finding 5 — ordering, marks, keyframes, bounded validation

1. **Suspected.**
   - A same-frame viewport event after a pointer event could strand later inputs.
   - Mark and keyframe integrity were not checked.
   - Validation work was not bounded.
2. **Reproduction: confirmed defect.**
   - A trailing same-frame viewport validated, and its replay skipped every later input (`diverged`).
   - Duplicate mark ids, an `inputIndex` past the end, an input at the end frame, an off-schedule keyframe and a keyframe hash disagreeing with its checkpoint all validated.
   - Mark context listed an input of the mark's own frame as "before" it.
   - States with 50,000 fields or 300,000 entries validated.
3. **Root cause.**
   - Replay handled only leading viewport events and never checked what it had consumed.
   - The validator checked mark and keyframe fields one by one but not against each other.
   - The recursive walk had no node budget.
4. **Correction.**
   - **One canonical order.** A frame's viewport changes come first (as the recorder writes them). A trailing one is rejected, never reordered.
   - **Replay checks what it dispatched.** It counts every dispatched input against those expected and returns `invalid` instead of skipping. It cannot stall.
   - **Marks.** Ids are unique. `inputIndex` must equal the inputs of earlier frames. Frame, scene and run must fit the scene history. The hash and stored-state shape are checked.
   - **Mark context** splits inputs by `inputIndex`.
   - **Keyframes** must be on the 600-frame schedule, in order, equal to their checkpoint hash, and a valid stored state.
   - **The walk** is iterative and bounded: 600,000 values, 4,096 fields per object, 65,536 characters per text, at most 20 errors. The same rules apply to parsed objects and to file text.
   - **Coordinates across a resize.** A touch is stored in view pixels as fitted when it happened. If the screen changes before its step, the game reads the same view pixels after refitting, in recording and replay alike. Replay stays exact, but the physical spot may differ slightly; this is documented.
5. **Assertions.** `m3c-final-unit` F5 (7 checks) covers:
   - a leading viewport against a trailing one;
   - two viewports in one frame with inputs right after;
   - an input at the end frame;
   - 7 mark corruptions;
   - mark context at the mark's own frame;
   - 4 keyframe corruptions;
   - bounded validation: a 50,000-field object, 19,000 bad inputs and 300,000 entries, all within 3 s and at most 20 errors.

   The 11 hostile files of `m3c-replay` are still rejected, and real resizes are covered by its transition session.
6. **Results.** 31/31 unit; 15/15 `m3c-replay`.
7. **Limits.** Different screen layouts are never treated as interchangeable: such a recording is `incompatible`.
8. **Compatibility.** No published recording breaks.
9. **Revision.** `e7bb444`.

---

## State comparison (unchanged, stated precisely)

**What the hash covers.** The checkpoint hash is of `Game.gameplayState()`: scene, time, random-stream state and draws, variables, texts, camera, and every living object's uid, id, position, velocity, size, angle, health, visibility and own values, rounded to 1/1000.

**What it does not cover:**

- pending waits and delayed actions;
- sequence and tutorial progress;
- rule cooldowns;
- attack-slot ownership;
- navigation caches;
- held input;
- Planck's internal solver and contact state.

Equal checkpoints therefore mean equal hashed fields at those frames. They do not mean equal future behaviour, and the hash is not a solver state identity. This is written in `docs/agents/replay.md`.

## Final contracts (where they live)

These are defined in `docs/agents/replay.md`:

- replay statuses with scope, claim and coverage;
- full, prefix and mark verification;
- regression authority (reproduction versus experimental verification);
- keeping and discarding;
- the bounds;
- the committed prefix;
- canonical order.

## What M3.D may rely on (and may not)

**May rely on:**

- seeded gameplay;
- fixed 1/60 s steps;
- inputs only at boundaries, in canonical order;
- a committed-prefix file;
- full replay from frame 0 with per-60-frame hash coverage;
- in-page authoritative assertions;
- project, build and seed identity;
- replay work limits (`maxFrames`, chunking).

**May not rely on:**

- hash equality as full-state equality;
- restoring from a snapshot (not implemented; see `SNAPSHOT-FEASIBILITY.md`);
- other browsers or devices;
- different layouts.

A future solver must keep these apart: a witnessed strategy, no strategy within budget, unsupported semantics, a suspected defect, a reproduced defect, and unverified state equivalence.

## The Last Lamp demonstration

- **Kept as history.** The M3.C demonstration recording (2,888 frames, 84 inputs, 15,436 bytes, 3 × 48/48) is kept unedited. It still validates.
- **No longer an exact reproduction.** It was made with the pre-fix player (`1809a76f7948ac`); the corrected export is `0ab3b843dd84b3`. Replayed against the corrected player (playtests `evidence/historical-compat.json`): mode `exact` → `incompatible` ("the player build differs"); mode `compatible` → `matched` / `full-compatible`, 48/48 checkpoints, final hash compared and equal, 84/84 inputs; its mark m1 at frame 2572 → `mark-reproduced` (recorded hash = actual). Its build identity was not edited.
- **Updated build.** `m3c-last-lamp-recording/` re-exported with the corrected player; `project.json` unchanged. The phone check (`evidence/verify.mjs` → `verification.json`, 390×844 touch) made one small new recording with it: consent first; play without recording keeps nothing; a mark with a note; resume; stop (valid, complete, `stopped`); export (one download); discard leaves no recording, saved copy, REC control or Export button while the game runs; reload shows the consent card; no outside requests; the panel adds no game inputs. No separate scripted demo was re-recorded: the compatible replay above already shows the gameplay still reproduces.

## CI receipt

- **Final full CI:** run [48962240600](https://github.com/omidazarfar/bazisaz/actions/runs/48962240600) on source `741db8b888164f0d24b5be09bc65ea0a74b11b83`: 60 jobs succeeded (including `test (m3c-final-unit.smoke)`, `test (m3c-final.smoke)` and `test (m3c-replay.smoke)`), 2 dispatch-only skips (`plan`, `bot`), 0 failed.
- **Unresolved intermittent failure (not called a flake).** The two earlier runs on the same production source failed one job each: `test (m3c-replay.smoke)`. These were [48960751464](https://github.com/omidazarfar/bazisaz/actions/runs/48960751464) on `519e638` and [48961643588](https://github.com/omidazarfar/bazisaz/actions/runs/48961643588) on `5c9d6b0`; in each, 53 jobs succeeded and 6 were cancelled.
  - **The failure:** in the transition session, after the tap on `win`, the `again` object was not there (`TypeError: Cannot read properties of null (reading 'x')`).
  - **Not reproduced here:** 3 local runs passed, including with 4× and 12× CPU throttling.
  - **Not seen on M3.C:** the same test passed on CI runs 48911030734 and 48913975968.
  - **Diagnostic added:** `741db8b` changes only the smoke test, and adds no assertion. A missing object now fails with the page's scene, recorder state, recent inputs, objects and recorder overlays; on that run the job passed.
  - **Cause unknown.** Candidates: the test's wall-clock waits on a slow runner, or a recorder timing change. If it recurs, the new message will show which.

## Final independent review corrections

The second review (main `047e34f`, head `3366d7e`) accepted the five findings above and raised five targeted points. Each was reproduced first: `final/unit-review2-before.txt` is the new unit suite run on the old `scripts/recording.mjs` (32 passed, 23 failed); `final/unit-review2-after.txt` is the same suite after the fix (55/55). Implementation: `c00e65b` (Node-side replay tools, MCP/CLI result fields, `docs/agents/replay.md`). No player, runtime or recorder code changed, so the recording build in playtests PR #18 is unchanged.

### A — final-frame hash at stopAt / mark / regression
- **Concern.** The final hash was compared only on a full attempt (no `stopAt`, no mark); `runRegression` always passes one, so a regression at the recording's end never compared it.
- **Reproduction.** Confirmed defect. Before: stopAt at the end did not compare the final hash; a final-hash mismatch at an explicit end came back `prefix-matched`; a final-frame regression without a mark (A4) and a 40-frame recording (A5) were `untrusted` (A1–A10 failed).
- **Root cause.** `fullAttempted` decided both the claim and whether the final boundary was checked.
- **Correction.** `coverage.reachedEnd` is separate from `fullAttempted`. The final hash is compared whenever the replay reaches `end.frame`, whatever was requested. A mismatch there is `diverged`. A stop at the end stays a prefix (`fullAttempted: false`) with accurate final-boundary evidence. A regression at the end is confirmed by the final hash.
- **Tests.** `m3c-final-unit` A1–A10: full replay; stopAt at a checkpoint end; stopAt at a non-checkpoint end (250); final-frame regression without a mark; 40-frame recording; final-hash mismatch at an explicit end; mark at the final frame (both hashes); one frame before the end (no final claim); work-limited replay (no final claim); incomplete recording (`limit-events`) with its committed end verified.
- **Result.** 10/10 pass. Existing checkpoint coverage rules unchanged.

### B — experimental regressions need a valid execution
- **Concern.** Experimental mode returned the assertion outcome even when the replay was `error` or `invalid`.
- **Reproduction.** Confirmed defect (mock player): with a page error, an experimental run returned `passed`.
- **Correction.** `runRegression` builds `execution: { valid, problems }`. A run is invalid if any of these hold:
  - the status is error, invalid, incompatible or unsupported;
  - the requested frame was not reached;
  - inputs dispatched ≠ inputs expected up to that frame;
  - no assertions were evaluated.

  Invalid runs return that status (or `not-reached`). The assertion outcome is kept, marked "evidence only". `reproduced` stays `null` in experimental mode. Nothing is promoted. A new `maxFrames` option is passed through to the replay.
- **Tests.** B1 valid correction; B2 assertions pass + page error; B3 coverage invalid; B4 frame not reached; B5 assertions fail on a valid run; B6 unknown stays unknown (119 instances of one id); B7 intentional state divergence with a valid run. B1 also checks that experimental mode makes no reproduction claim.
- **Result.** 7/7 pass.

### C — project and player identity, independently
- **Concern.** "Modified build" was decided from the project hash only; a changed player with the same project looked like the original.
- **Reproduction.** Confirmed defect: build-only change → `original-build`.
- **Correction.** `identity: { project: same|changed, player: same|changed|unknown }` comes from the recording's existing `project.hash` and `build.playerHash`. No new identity system. The `kind` field is one of:
  - `original`;
  - `modified-project`;
  - `modified-player`;
  - `modified-project-and-player`;
  - `unknown-player`;
  - `modified-project-unknown-player`.

  A confirmed reproduction reports `reproduction: exact` only for the same player in exact mode, otherwise `compatible`. MCP/CLI `lastRun` records identity, reproduction and execution. The old test expectation `modified-build` became `modified-project` (same meaning, finer name).
- **Tests.** C1–C6: same/same; project only; player only (compatible); both; missing build; experimental against a changed engine with unchanged declarations.
- **Result.** 6/6 pass.

### D — assertions on cut display state
- **Concern.** The text cut check tests `length > 200`; a string cut to exactly 200 would look complete.
- **Reproduction.** Partly confirmed.
  - **Texts and variables: existing correct behaviour.** The only producer, `boundedState`, cuts to 200 chars plus "…", so 201 chars. A 300-char text therefore reads 201 and is detected; a 200-char text is kept whole and is complete.
  - **Object values: a real gap.** They had no cut check. The engine's object values are numeric, so the gap was not reachable from engine output.
- **Correction.** The same "cut" rule now applies to object values. A comparison on a cut value is `unknown` for `==` and `!=` alike, and so is an omitted item in a cut collection. Authoritative in-page assertions (full state) are untouched.
- **Tests.** D (one check, seven cases): short text; text at 200; text cut to the bound; `==` and `!=` on a cut text; missing item in a cut collection; full-state evaluation unaffected.
- **Result.** Passes.

### E — the intermittent transition failure
- **Concern.** CI runs 48960751464 and 48961643588 failed `m3c-replay.smoke`: after tapping `win`, `again` was absent.
- **Investigation.**
  - **The test synchronised on wall-clock time.** It waited `n × 17 ms` after each input, but the recorder steps on its own clock. On a slow runner fewer frames are committed in that time, so a 20-"frame" wait after `win` can end before the scene change has been simulated.
  - **The resize hypothesis was probed** (`final/transition-probe.mjs` → `.json`, real recorder, Chromium). A `win` tap sent immediately after a resize, before the recorder refits, and one sent after the recorded viewport, both reached scene `end` (view 720×1329). Not reproduced.
  - **Throttled runs did not reproduce it.** Earlier local runs at 4× and 12× CPU throttling passed with the old test.
- **Classification.** **Unresolved.** The leading candidate is test synchronisation; it is plausible, not proven. There is no evidence of a production defect, so no production code changed.
- **Correction (test only).** The transition test now:
  - waits for committed recorder frames (`__bazisazRecorder.status().frame`) instead of wall time;
  - waits after each resize for the recorder to commit a viewport input of that CSS size;
  - after each `win` / `again` tap, waits for the target scene and its next object to exist.

  Each input is sent once and nothing is retried. All waits are bounded (30 s). On timeout the test fails with the page's evidence: view, CSS size, scene, game time, recorder status (committed frame, pending), recent inputs, scene history, live objects and recorder overlays. All original assertions are unchanged.
- **Runs.** One ordinary run (15/15) and one run with 6× CPU throttling (15/15, `final/replay-throttled-6x.txt`). That is two runs, not a statistical claim. If the failure recurs, the message shows which condition never arrived.

### CI receipt (second review)
- **Final full CI (second review):** run [48975316500](https://github.com/omidazarfar/bazisaz/actions/runs/48975316500) on source `9d550c9c5f840053daee711824c1b1370458e7dd`: 60 jobs succeeded (including `test (m3c-final-unit.smoke)`, `test (m3c-final.smoke)`, `test (m3c-replay.smoke)` with the transition test), 2 dispatch-only skips (`plan`, `bot`), 0 failed. One green run does not prove the intermittent failure is gone; its cause remains unresolved.

### Limitations kept
- The gameplay hash is still a projection, not a full simulator snapshot.
- A stop at the end is still a prefix result, even with the final hash compared.
- `object.<id>` still addresses the first living instance and is `unknown` when several share the id.
- None of this is real-device evidence.
