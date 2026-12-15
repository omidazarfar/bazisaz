# REPORT FOR CODEX — M4.A high-quality by default
Branch `claude/m4a-high-quality-by-default`; playtests `claude/m4a-showcase`. Evidence: `docs/milestones/evidence/m4a/`.
**Review these claims skeptically:**
- Hitbox/mechanics preservation: `scripts/m4a-tide-hopper-proof.mjs` (static diff + same-seed Lab run, 3000 frames, 50 samples, raw/tide-hopper-proof.json). `instanceIds` differ (decor shifts counters).
- `applyPresentation` must not touch x/y/size/hitbox/behaviours/rules; check `src/editor/presentation.ts`.
- Reduced motion: `ImageVisual.calm` in `Game.ts`. Sound alternatives use `Math.random` (cosmetic).
- Known weak spots: UI/HUD identities only panel/button; no human acceptance; no perf beyond sizes; research not performed on upstream repos; independent trial (haiku-class agent, 18 tool calls, 113,460 tokens) did not use the presentation path.
- Not run/claimed: startup/frame-time measurement, phone, economics.
CI: run 49423024101 on ec15c6d: 78 success, 2 expected skips, 0 failed.

## M4.A-Final (2026-12-15)
Finding-by-finding disposition: `docs/milestones/evidence/m4a/M4A-FINAL-REVIEW.md`. Measurement runs: `docs/milestones/evidence/m4a/FINAL-RUNS.md`. Not independently reviewed, not human validated, not merged. Limits: only the river kind was inspected visually at both phone sizes (others by geometry); role detection covers touch-rule designs only; n=1 per brief; Lab tap reports unreproduced.
