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

## CI
Run [49353973550](https://github.com/omidazarfar/bazisaz/actions/runs/49353973550) on `df52aae` (all M3.F source): completed, 75 success, 2 expected skips, 0 failures; `m3f-benchmark.smoke` passed. Later commits are Markdown-only.
