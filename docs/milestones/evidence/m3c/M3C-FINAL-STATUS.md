# M3.C-Final status (durable checkpoint)

Branch `claude/friendly-rubin-qnwfip`. Base: M3.C head `54d7e1d` + main's review record `3ba6299`, merged as `6de92bd`.
Scope: the five findings of the independent M3.C review only (see `M3C-FINAL-REVIEW.md`). No M3.D–F, no Audio A3,
no new game or agent, no Last Lamp redesign, no merge.

## Checkpoint R — reproduction (before any production change)

Revision: `6de92bd` (pre-fix `scripts/recording.mjs`).

- `scripts/m3c-final-unit.smoke.mjs` (new, Node only, mock player) run with `REPRO=1` against the pre-fix code:
  2 of 31 passed, 29 failed → `final/unit-smoke-before.txt`. Some failures are only the new result fields; the
  defects themselves are isolated by `final/repro-before.mjs` → `final/repro-before.json`:
  - F1: a complete recording missing one or all checkpoint hashes validated and replayed as `matched`; `stopAt` 30
    (no checkpoint), `stopAt` 150, `maxFrames` 120 and a mark with a wrong recorded hash all returned `matched`;
    incomplete initial storage `matched`; a page error was listed in `playerErrors` but the status stayed `matched`;
    an error thrown inside the replayed game escaped as an exception; `limit-events` with `complete: true` validated.
  - F2: with 120 living objects (a boss beyond the first 96), `object.boss.x absent` and `count.mob == 96` both
    **passed**; a regression on a diverged replay **passed**; a fixture naming another recording/project **passed**;
    a frame-0 regression returned `not-reached`; `!=` on a missing object passed; a text value for `<` was accepted.
  - F5: a viewport event after a pointer event of the same frame validated, and its replay skipped the stranded
    inputs (status `diverged` over all 180 frames); duplicate mark ids, an inputIndex past the end, an input at the end
    frame, an off-schedule keyframe and a keyframe hash disagreeing with its checkpoint all validated; mark context
    listed an input of the mark's frame (played after the mark) as "before"; a 50 000-field or 300 000-entry state
    inside a mark validated.
- F3/F4 (recorder) reproduced in Chromium before the recorder was changed: `final/repro-recorder-before.mjs` →
  `final/repro-recorder-before.json` (discarded payload still exportable, pill still "■ Saved"; keep-then-record
  overwrote the kept file; a cancelled share downloaded; with storage full the panel still said "Kept on this phone";
  a corrupt kept file vanished silently; `page-closed` saved with `complete: true`). The new browser smoke on the
  pre-fix recorder: 3 pass, 10 fail before it hung in the byte-budget case (the old recorder has no test limits) and
  was stopped by hand → `final/browser-smoke-before.txt`.

Next: fix `scripts/recording.mjs` (F1, F2, F5).

## Checkpoint 1 — replay, regression and validation fixed

Revision: `e7bb444`. `scripts/recording.mjs` rewritten in its validation/replay/regression parts;
`server/mcp.mjs` and `scripts/game.mjs` use the mark-hash comparison; `scripts/browser.mjs` reports `pageErrors`.
`node scripts/m3c-final-unit.smoke.mjs`: 31/31. The historical Last Lamp demo recording and the M3.C smoke
recordings still validate.

Next: reproduce F3/F4 in the real recorder (Chromium), then fix `src/player/recorder.ts`.

## Checkpoint 2 — recorder lifecycle and resources fixed

Revision: `285bc4e` (+ `ad2761a`, which adds `m3c-final-unit.smoke` and `m3c-final.smoke` to `npm test` and the CI
matrix). `src/player/recorder.ts`: real discard (payload released, no export, no resave), no silent overwrite
("Keep it, play without recording"), share outcomes shared/cancelled/downloaded (cancel never downloads), honest
retention (`saved` / `not-saved`), corrupt-file notice, bounded pending queue (256), UTF-8 byte accounting with an
end reserve, scenes/marks/keyframes charged, committed-prefix end, `page-closed` incomplete. `src/runtime/replay.ts`:
`STORED_STATE` bounds with `truncated` / `objectsOmitted`.

Tests: `m3c-final.smoke` 16/16 (Chromium, mocked share/storage/download/limits) → `final/browser-smoke-after.txt`;
`m3c-final-unit.smoke` 31/31; `m3c-replay.smoke` 15/15 unchanged; `tsc --noEmit` clean; `npm run build` OK.
Focused cost (`scripts/m3c-final-cost.mjs` → `final/cost.json`): validating the 15 436-byte demo 0.73 ms (text) /
0.27 ms (parsed); 3 assertions on 400 objects 0.014 ms; UTF-8 accounting ≈1 µs per input.

Next: focused suites (mcp, learning, playtest, e-playtest, web, f-diagnostics), regenerate
`m3c-last-lamp-recording/` in playtests PR #18, docs, one full CI.

## Checkpoint 3 — focused suites, recording build, docs

Focused suites on 285bc4e/ad2761a (Chromium, one at a time): mcp 96/96, learning 60/60, playtest 44/44, e-playtest 25/25, web 12/12, f-diagnostics 13/13.

Playtests PR #18 commit 5abd41a: `m3c-last-lamp-recording/` re-exported with the corrected player (`0ab3b843dd84b3`; project unchanged). Extended phone check passed (see M3C-FINAL-REVIEW "The Last Lamp demonstration"). The historical demo recording replays on the new player as `full-compatible` 48/48 + final hash and its mark as `mark-reproduced`; exact mode refuses it (different build), as intended.

Docs: PROJECT-STATE, HANDOFF, REPORT-FOR-CODEX-M3C, QUESTIONS-FOR-OWNER (short phone test, no ratings), replay.md, STATUS, CLAUDE.md boundary note.

Next: one full CI on the stable source; record it below; update PR bodies; stop at the review checkpoint.

## Checkpoint 4 — final CI

- **Final full CI:** run [48962240600](https://github.com/omidazarfar/bazisaz/actions/runs/48962240600) on source `741db8b888164f0d24b5be09bc65ea0a74b11b83`: 60 jobs succeeded (including `test (m3c-final-unit.smoke)`, `test (m3c-final.smoke)` and `test (m3c-replay.smoke)`), 2 dispatch-only skips (`plan`, `bot`), 0 failed.
- **Unresolved intermittent failure (not called a flake).** The two earlier runs on the same production source failed one job each: `test (m3c-replay.smoke)`. These were [48960751464](https://github.com/omidazarfar/bazisaz/actions/runs/48960751464) on `519e638` and [48961643588](https://github.com/omidazarfar/bazisaz/actions/runs/48961643588) on `5c9d6b0`; in each, 53 jobs succeeded and 6 were cancelled.
  - **The failure:** in the transition session, after the tap on `win`, the `again` object was not there (`TypeError: Cannot read properties of null (reading 'x')`).
  - **Not reproduced here:** 3 local runs passed, including with 4× and 12× CPU throttling.
  - **Not seen on M3.C:** the same test passed on CI runs 48911030734 and 48913975968.
  - **Diagnostic added:** `741db8b` changes only the smoke test, and adds no assertion. A missing object now fails with the page's scene, recorder state, recent inputs, objects and recorder overlays; on that run the job passed.
  - **Cause unknown.** Candidates: the test's wall-clock waits on a slow runner, or a recorder timing change. If it recurs, the new message will show which.

Next: independent review of omidazarfar/bazisaz#14 and omidazarfar/bazisaz-playtests#18, the owner's phone test, then the owner's merge decision. Stopped here; nothing merged.

## Checkpoint 5 — final correctness gate (second review, main `047e34f`)

Scope: five targeted points (A final-boundary hash, B experimental execution validity, C project/player identity, D cut display-state assertions, E intermittent transition failure). Details: M3C-FINAL-REVIEW "Final independent review corrections".

- Reproduced first: `final/unit-review2-before.txt` (old `recording.mjs`: 32 passed, 23 failed). A, B, C confirmed defects; D correct for texts, gap for object values; E not reproduced (`final/transition-probe.*`).
- `c00e65b`: `recording.mjs` (`reachedEnd`, final hash at any reached end, `execution`, `identity`/`kind`/`reproduction`, `maxFrames`, cut object values unknown), MCP/CLI `lastRun` fields, `replay.md`. Unit suite 55/55 (`final/unit-review2-after.txt`).
- E: transition test synchronised on committed recorder frames, recorded viewports and scene/object presence (bounded, inputs sent once, evidence on timeout); assertions unchanged. Ordinary 15/15; 6× CPU throttled 15/15 (`final/replay-throttled-6x.txt`). Cause still unresolved; no production change.
- No player/runtime/recorder change → playtests PR #18 recording build unchanged (`5abd41a`).
- Focused: mcp 96/96; m3c-final.smoke and learning run before CI (see below).

Focused before CI: m3c-final.smoke 16/16, learning 60/60.
- **Final full CI (second review):** run [48975316500](https://github.com/omidazarfar/bazisaz/actions/runs/48975316500) on source `9d550c9c5f840053daee711824c1b1370458e7dd`: 60 jobs succeeded (including `test (m3c-final-unit.smoke)`, `test (m3c-final.smoke)`, `test (m3c-replay.smoke)` with the transition test), 2 dispatch-only skips (`plan`, `bot`), 0 failed. One green run does not prove the intermittent failure is gone; its cause remains unresolved.

Next: independent review of PR #14 / #18, the owner's phone test, then the owner's merge decision. Stopped here; nothing merged.
