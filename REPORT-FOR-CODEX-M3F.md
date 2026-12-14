# REPORT-FOR-CODEX-M3F

Branch `claude/m3f-agent-economics-benchmark`. Not merged. Playtests draft branch `claude/m3f-blind-b1`.

## Implemented / tested
- `server/benchmark.mjs`, `scripts/m3f-benchmark.mjs`: trial schema wrapping manifest v1, validation, aggregation, acceptance, blinding, deterministic reports. `scripts/m3f-benchmark.smoke.mjs` 18/18 locally; registered in `npm test` and the CI matrix.
- `scripts/m3f-eval.mjs`: observational browser evaluator (not in CI).
- No runtime/engine behaviour changed.

## Evidence
Audit (Last Lamp log verified: 62 calls, 8 failures, 863,094 B stdout, 96% playtest; stored vs delivered unknown; observe 89% of playtest bytes; `shots` 40 s at 1 s settle vs 229 s at 6 s; MCP schemas 96 KB). Calibration (B1, n=1): tokens Canvas 72,171 / Phaser 71,339 / Bazisaz 109,574 (platform totals only), time 124 / 70 / 198 s; none verified victory properly. No human ratings; no cost.

## Not claimed
Cheaper, faster or better: **not shown**. Ludra/OpenGame not run. Human acceptance pending. Independent review pending.

## M3.F-Final correction pass
Disposition table: `docs/milestones/evidence/m3f/M3F-FINAL-REVIEW.md`; provenance: `PROVENANCE.md`.
- Tests (local): `m3f-benchmark.smoke` 18/18 (original; three deliberate assertion updates listed in the review doc), `m3f-final-benchmark.smoke` 13/13, `m3f-eval-unit.smoke` 7/7, `m3-measurement.smoke` pass; page driven in mobile Chromium by `scripts/m3f-blind-page-check.mjs` 6/6 (needs the playtests checkout; not in CI).
- Evaluator runs: `scripts/m3f-eval.mjs <index.html> --adapter canvas|phaser|bazisaz --seconds 40` → `raw/eval2-*.json`.
- Commands: `node scripts/m3f-benchmark.mjs report <trials…> [--descriptive]`, `blind <seed> <trials…>`, `import-ratings <ratings.json> --assignment <file> --out-dir <dir> <trials…>`.
- Playtests PR #19 is ready for publication review; future URL `https://omidazarfar.github.io/bazisaz-playtests/m3f-blind-b1/`, **not deployed**.

## CI
Final source `a2574d3` (earlier run on `07ef07d` was cancelled by this later push, not failed): run [49365802595](https://github.com/omidazarfar/bazisaz/actions/runs/49365802595) completed success, 77 success, 2 expected skips, 0 failures; the three M3.F suites passed. Later commits are Markdown/evidence only.

## M3.F-Final-2 (2026-12-14)
- Blind assignment now bound by a canonical digest (schema, calibration, salt, labels, map, candidate hashes, trial identities); importer checks bijection and served hashes. Exact map preserved. Page exports `bazisaz-blind-ratings/3`.
- Evaluator v3: 5 strategies x 90 s incl. reactive dodge; no victory verified (unknown); max game time 18.2 / 9.9 / 53 s of 60 s. 40 s runs kept in `raw/eval2-40s/`.
- Tests: m3f-benchmark 18, m3f-final-benchmark 17, m3f-eval-unit 7, blind page 6 (mobile touch). Candidate hashes unchanged. CI: see REPORT-FOR-CODEX-M3F.md (recorded after completion).
- **CI (source `11722a83a4c6f71a62ea1a766351afb9689357dc`, run 49392916270):** attempt 1 completed `failure`: 79 jobs, 76 success, 2 expected dispatch-only skips, 1 failure = `test (smoke)` with 2 of 478 physics checks failing (`jump-through: ... lands on top`, `water: a light crate floats at the surface`). Neither area was touched (no `src/` change since the last green run; only benchmark/evaluator code). Only the failed job was re-run (attempt 2): workflow conclusion `success`. Per-job counts for attempt 2 could not be fetched (GitHub API 502). The two physics failures are an unexplained intermittent, not shown to be environmental beyond the passing retry; not investigated further here. Later pushes are Markdown-only.
