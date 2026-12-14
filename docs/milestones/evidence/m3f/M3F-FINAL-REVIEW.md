# M3.F-Final — finding-by-finding disposition

Engine PR #17, playtests PR #19; both remain open, unmerged, for Codex review. Source commits are listed in REPORT-FOR-CODEX-M3F.md.

| # | Independent review finding | Disposition | Evidence |
|---|---|---|---|
| 1 | Contradictory completed trial (unplayable, no win, no retry, 5/5 requirements, all ratings 5) passed validation and was accepted | **Confirmed and fixed.** `outcome.required {win,loss,retry}`; contradictions, zero requirements and impossible status combinations are rejected; `technical()` gate puts any explicit failure ahead of ratings; human acceptance cannot override it; unverified required functionality stays unknown | `m3f-final-benchmark.smoke`: exact reproduction + permutations |
| 2 | Unknown reported as 0 (functional / defect-free / accepted rates) | **Confirmed and fixed.** Per-metric coverage (total, evaluated, passed, failed, unknown, evaluated rate, lower bound); null rate when nothing evaluated; separate messages for unknown vs zero-after-complete-evaluation vs missing cost vs real zero cost; targets report unmeasured | same suite |
| 3 | Duplicate trial counted twice, report exited 0 | **Confirmed and fixed.** Official reports need a clean set (duplicates, mixed brief/task, model, settings, budget, baseline revision, brief digest, asset rules, unrecorded fields); otherwise exit 1 with no output files; `--descriptive` prints a labelled report | CLI exit-code tests |
| 4 | `tapChangedFrame` compared screenshots of animated games | **Confirmed.** Old observation kept as historical (`raw/eval-*.json`). Evaluator v2: PNG decoded to grayscale grid, matched no-input control, read-only lane state before/after real taps, four bounded strategies for start/loss/restart/victory, hard deadline and browser cleanup. Pixel test is inconclusive for animated games and says so; victory unknown for all three | `m3f-eval-unit.smoke`, `raw/eval2-*.json` |
| 5 | Protocol vs manifests: nulls for baseline, model, budget, brief identity | **Partly recoverable; recovered where supportable.** See PROVENANCE.md; start/end timestamps and token splits stay null | PROVENANCE.md |
| 6 | Human pipeline incomplete | **Fixed.** Persian page v2 (draft, reset confirm, no forced ratings, best≠worst, copy fallback, calibration+nonce binding); `import-ratings` with schema/range/assignment/duplicate checks; roundtrip with SYNTHETIC fixtures only; page driven in mobile Chromium incl. all three links. **Not deployed**: future URL `https://omidazarfar.github.io/bazisaz-playtests/m3f-blind-b1/` (live only after review and merge; not checked from the cloud session) | `scripts/m3f-blind-page-check.mjs` (6 checks), importer tests |
| 7 | Owner questions mixed with history | **Fixed.** Short Persian current-action section on top; history archived verbatim below | QUESTIONS-FOR-OWNER.md |
| 8 | Method→label mapping in owner-facing text | **Fixed.** Removed from RESULTS.md; kept only in `raw/sealed/` | RESULTS.md |

Updated existing assertions (deliberate, not weakened): `m3f-benchmark.smoke` pending trial now `accepted:null` (unknown, was `false`); the three-method consistency test now needs full configuration; the CLI report test uses `--descriptive` for unconfigured fixtures. All 18 original checks still pass.

Remaining limits: n=1 calibration; no cost or token split; victory unverified; evaluator adapters are game-specific; page not deployed; no human ratings; model identity recovered, not independently verified.
