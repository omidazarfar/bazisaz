# Calibration results (B1 "Tide Hopper", one fresh agent per method)

Descriptive only. n=1 per method, one brief. **No winner, no significance, no cost.** Raw: `trials/*.json`, `raw/calibration-report.*`, `raw/eval-*.json`, `raw/candidates/`.

| | Canvas | Phaser 3.90.0 | Bazisaz |
|---|---|---|---|
| Platform-reported total tokens (no split, no cost) | 72,171 | 71,339 | 109,574 |
| Agent wall time (Agent tool) | 123.6 s | 70.2 s | 197.9 s |
| Tool calls (Agent tool) | 3 | 5 | 19 |
| Used of 15 min budget | ~14% | ~8% | ~22% |
| Evaluator: renders, fits 390 px, no JS errors, no external requests | yes | yes | yes |
| Evaluator: real taps changed the frame (4/4) | yes | yes | yes |
| Author-reported: lose + retry verified | yes | yes (idle run) | yes |
| Author-reported: victory verified | **no** | only by skipping the clock | **no** |
| Full 60 s course verified by author | no (bot died at 44.6 s) | no | no |

## What this does and does not show
- All three agents finished far inside the 15-minute budget with **unverified victory paths**. This is the main quality gap and it is method-independent.
- Bazisaz used ~50% more platform tokens and ~1.6–2.8× the wall time than Canvas/Phaser for this one small game. Plausible reasons (hypotheses, not shown): reading guides and learning the CLI; the other methods start from knowledge in the model. That is the **opposite** of the product goal at this scale, on this brief.
- Bazisaz returned an export the author never opened offline; Canvas/Phaser outputs were run directly. The evaluator confirmed the exported file runs offline with no requests.
- Evaluator limits: a WebGL canvas can read back blank, so the "distinct colours" sample (1 for Phaser and Bazisaz) is **not** evidence of a blank screen; the screenshot-based frame-change checks are the usable signals. The evaluator does not test win/loss/restart or fun.
- Authors worked in a shared container with isolation by instruction only (FAIRNESS.md).
- Human ratings: **none yet**. Blind page: `bazisaz-playtests` branch `claude/m3f-blind-b1`, labels A/B/C; the mapping is kept separately in `raw/sealed/` (not shown in owner-facing documents). Unavoidable clues: Phaser/Bazisaz identifiers exist in page source (view-source only).

## M3.F-Final-2: 90 s evaluator re-run (unchanged candidates)
Five sequential strategies x 90 s per candidate (idle, tap 500/800/1200 ms, reactive dodge using read-only obstacle positions and real taps only); `raw/eval3-*.json`. Start, loss and restart verified for all three; **victory unknown for all three**. Max game time reached in the best strategy: 18.2 s, 9.9 s and 53 s (of a 60 s course); the last was still in play when the real-time budget ended, so a longer budget might have produced a win. Not evidence of impossibility, fun or fairness. No console errors, no external requests. Candidate hashes unchanged.

## M3.F-Final update: evaluator v2 and unknowns
Evaluator v2 (`raw/eval2-40s/*.json` (superseded by the 90 s run below); real touch input, read-only state adapters, 4 strategies × 40 s): start, loss and retry **verified** for all three candidates; input response **state-verified** for all three (screenshot test inconclusive: every game animates); victory **unknown** for all three. The calibration report now reads functional completeness, defect-freedom and acceptance as **unevaluated (unknown)**, not 0. Details and hashes: PROVENANCE.md; findings: M3F-FINAL-REVIEW.md.
