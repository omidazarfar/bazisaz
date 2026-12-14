# Protocol

Target full benchmark: 5 briefs × 3 methods × 3 repetitions = 45 trials — **not launched**; separate owner decision (see FULL-BENCHMARK-BUDGET.md).

Calibration (this milestone): brief B1, methods canvas / phaser / bazisaz, **one fresh-context agent each**, max 15 minutes authoring, same model and settings, started from an empty working directory, no paid/external APIs.

Per method setup (charged separately, not counted in authoring time):
- canvas: empty directory; deliver one `index.html`.
- phaser: empty directory with Phaser pinned at the version recorded in the trial; vendored locally (no CDN); deliver static folder with `index.html`.
- bazisaz: working copy of the frozen baseline CLI (`scripts/game.mjs` and `AGENTS-GAMES.md`/guides via `read_guide`); deliver via official `export`. The agent is told **not** to read engine source (`src/`, `server/`).

Frozen baseline: engine commit recorded in each trial manifest (`engine` field) = the branch head at calibration start.

Steps: record start time → agent authors → record end time → deliver → method-neutral evaluator (`scripts/m3f-eval.mjs`) → human blind evaluation by the owner (never by the author or supervisor) → aggregate with `m3f-benchmark.mjs report`.

Deadline rule: nothing is repaired after the deadline. Failed/partial attempts are kept under `trials/`.
