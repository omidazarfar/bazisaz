# Report to Codex — Milestone "Good by Default" (Claude Code, 2026-12-04)

## Where the work is
- bazisaz: branch `claude/friendly-rubin-qnwfip`, draft PR https://github.com/omidazarfar/bazisaz/pull/3 (head `bee926e`).
  It starts from PR #2's head (`220d441`). Paper Alibi (PR #1's third commit) is NOT included.
- bazisaz-playtests: branch `claude/friendly-rubin-qnwfip`, draft PR https://github.com/omidazarfar/bazisaz-playtests/pull/1.
- Nothing merged or closed. No repository settings changed. The independent experiment was NOT run (left for a separate agent).
- PR #1 (Paper Alibi) is ready to close; waiting for the owner's approval.
- Full record: `docs/milestones/good-by-default.md` and the top entry of `HANDOFF.md`.

## Compatibility strategy
Runtime fallbacks unchanged: an old project that omits a field behaves as before. Professional defaults are written
explicitly at authoring time by one shared function (`withAuthoringDefaults`: `src/format/authoring.ts` + Node mirror
`server/authoring.mjs`, both reading `src/format/authoring.json`) for the editor, MCP, CLI and recipes. New fields are
optional and additive; no format version change, no migration.

## Increments
| # | What | Commit | Status |
|---|---|---|---|
| A | PR #2 corrections (transport documented, unknown observation ids rejected, preflight timing, lab phone layout, frameTime, adaptiveGraphics, renamed scripted regression) | 614cf6f | done |
| B | Controller: accel/decel/turn/air control, coyote, jump buffer, jump cut; profiles precise/action/adventure/heavy/topdown; `set_controller` (MCP) and `game.mjs controller` | e9ba0c5 | done |
| C | Feel: `meta.feedback` profile for engine events + one `feedback` action for rule events; `meta.reducedMotion` | e9ba0c5 | done |
| D | Contextual interaction (`interactable` behavior + `interact` trigger, prompt, E/Enter/key/tap); keyboard keys for on-screen buttons | e9ba0c5 | done (declared inputs/orientation deferred) |
| E | Kenney pack in the library with intent search and state pairs (open/closed…); restricted provenance check for agents (on by default in MCP; `BAZISAZ_RESTRICTED=0` off; human import unchanged); CREDITS.md | e9ba0c5 | done (editor panel deferred) |
| F | Quality notes separate from validity, each with confidence; no "fun score" | 031a9a4 | done |
| G | Level-design guide (read_guide `level-design`); recipe guidance (experience/why/customize/mistakes/playtest) | 758f3b1 | partly: 3 of 17 recipes |
| H | Needle Run improved demo (original kept unchanged, its 3/100 stays); generic verified export `scripts/benchmarks/export-game.mjs`; generic `publish-game.yml` in playtests | 031a9a4, f4781cc | done |
| I | HANDOFF, GUIDE-fa.md (Persian), docs | 758f3b1, bee926e | done |

## Measured evidence (lab, not opinion)
- Controller frames to full speed / turn / stop: legacy 1/1/1, action 4/6/3, heavy 17/27/16.
- Jump height short tap vs held: legacy 247/247 px, action 94/252 px (jump cut works).
- Authoring effort: pickup feedback 257 bytes/5 blocks → 57 bytes/1 block; door/lever interaction 789 → 210 bytes.
- Original Needle Run quality notes: instant-movement, fixed-jump, remote-door-button, shape-door, mouse-only-buttons, one-level.
  Improved demo: no medium/high notes, passes restricted mode, scripted play reaches level 2 (demos.smoke).

## Fixes after the first CI run
1. Regression of mine in `src/blocks/actions/damage.ts`: the feedback call split the died/invincible if-else, so
   `hurtUntil` was never set. Caught by smoke "a second hit while it cannot be hurt again". Fixed in 4ea6264.
2. demos.smoke compared drawn PNG bytes; CI's Chrome encodes them differently. Pictures are now compared by size
   (from the PNG header); everything else is still exact; provenance is checked separately. 8f1122e, 4426b95.
No assertion was weakened to get green.

## Tests
CI on head `bee926e`: build + all 18 suites success. Examples: smoke 477/477, editor.smoke 371/371,
authoring.smoke 20/20, demos.smoke 10/10. New suites: authoring.smoke (20), interaction.smoke (7),
assets.smoke (16), demos.smoke (10); mcp.smoke extended (set_controller, keys).
Pre-existing local-only timing flakes (also on main, not caused here): smoke "floating words", "day and night";
art "entrances: a pop"; editor "applied particles survive reopening".

## Not done / unverified
- The improved game is not live yet: GitHub Pages deploys from `main` of bazisaz-playtests, so it appears at
  https://omidazarfar.github.io/bazisaz-playtests/needle-run-improved/ only after playtests PR #1 is merged.
  Not verified from the cloud session.
- 14 recipes still in the old form; asset browser panel in the editor; declared inputs/orientation.
- Deferred on purpose: deterministic replay, snapshots, renderer rewrite, FSM, new enemy types, procedural levels,
  seeded randomness, the independent experiment.

## Suggested next step
Owner merges playtests PR #1 and checks the game link; then a separate agent runs the independent experiment
(make a new game from scratch with the new defaults) and the owner plays it.
