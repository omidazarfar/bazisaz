# M3.F status
Branch `claude/m3f-agent-economics-benchmark` (engine, base main `03e21c0`); playtests branch `claude/m3f-blind-b1`.
Implemented+tested: benchmark schema/CLI (`m3f-benchmark.smoke`, 18 checks); evaluator `scripts/m3f-eval.mjs` (run on the 3 candidates, not in CI).
Done: audit, protocol, fairness, 5 briefs, calibration (3 trials), results, opportunities, budget, blind page.
Pending: owner ratings (human); independent review; final CI receipt (see REPORT-FOR-CODEX-M3F.md); not merged.

## M3.F-Final (2026-12-14)
Benchmark validation/acceptance/coverage/set checks fixed; evaluator v2; provenance recovered (PROVENANCE.md); blind page v2 + `import-ratings`; owner questions cleaned. Disposition table: M3F-FINAL-REVIEW.md. Not done by design: no new trials, no optimization, no M4. Pending: independent review, owner ratings, merge.

## M3.F-Final-2 (2026-12-14)
- Blind assignment now bound by a canonical digest (schema, calibration, salt, labels, map, candidate hashes, trial identities); importer checks bijection and served hashes. Exact map preserved. Page exports `bazisaz-blind-ratings/3`.
- Evaluator v3: 5 strategies x 90 s incl. reactive dodge; no victory verified (unknown); max game time 18.2 / 9.9 / 53 s of 60 s. 40 s runs kept in `raw/eval2-40s/`.
- Tests: m3f-benchmark 18, m3f-final-benchmark 17, m3f-eval-unit 7, blind page 6 (mobile touch). Candidate hashes unchanged. CI: see REPORT-FOR-CODEX-M3F.md (recorded after completion).
