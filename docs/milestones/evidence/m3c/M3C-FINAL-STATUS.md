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
- F3/F4 (recorder) reproduced in Chromium before the recorder is changed: see checkpoint R2.

Next: fix `scripts/recording.mjs` (F1, F2, F5).

## Checkpoint 1 — replay, regression and validation fixed

Revision: (this commit). `scripts/recording.mjs` rewritten in its validation/replay/regression parts;
`server/mcp.mjs` and `scripts/game.mjs` use the mark-hash comparison; `scripts/browser.mjs` reports `pageErrors`.
`node scripts/m3c-final-unit.smoke.mjs`: 31/31. The historical Last Lamp demo recording and the M3.C smoke
recordings still validate.

Next: reproduce F3/F4 in the real recorder (Chromium), then fix `src/player/recorder.ts`.
