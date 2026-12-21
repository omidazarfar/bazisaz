# Notes for Claude

- **Asked to make a game rather than change the engine?** Start with `docs/agents/quick-start.md` (a base game: `docs/agents/base-games.md`) and use `scripts/game.mjs`; `AGENTS-GAMES.md` is the long reference. A game maker does not need `HANDOFF.md` or the project history below.
- **Start by reading `HANDOFF.md`.** The owner switches between Claude Code and
  Codex, and that file says what the other agent did last. At the end of a
  session, or when the owner says they are switching, update it: current
  state, next steps, and a dated log entry at the top. These rules apply to
  Codex too (see `AGENTS.md`).
- Reply in Finglish (Persian in Latin letters): Persian script renders badly
  in the owner's terminal. Ask questions in plain text with numbered options,
  not pop-up dialogs.

- The owner is a founder, not a programmer. Answer simply and step by step
  (in Finglish, as above), and explain each step you take with an example.
- Visual effects (hits, slashes, ribbons, styles): `docs/agents/vfx.md`; the engine side and its resource rules
  (pools, shared contexts never destroyed) are in `AGENTS.md` item 0.
- Designing an engine system? Read `docs/research/upstream-adoption.md` and `docs/roadmap/capability-adoption.md`
  first (upstream study of Phaser, Godot, Nez, Defold, Box2D, Effekseer, Bevy, HaxeFlixel; licences; backlog).
- What the product is, the decisions made so far and what is still unverified:
  the section "Where the project stands" in `README.md`.
- **The goal since 2026-12-18 (owner):** a platform on which AI agents make games, not a Persian game maker for people («هدفمون… ساخت یک پلتفرم برای ایجنت هاست نه یه پلتفرم فارسی سازنده بازی توسط ادم ها… اون قسمتش رو میتونیم کنسل کنیم»). The Persian editor for people and `GUIDE-fa.md` are cancelled: do not build on them or keep them in step (their code stays until the owner says to remove it). Making a game cheaply (tokens, money) is set aside for now; the tester and the simulated players stay and are wanted.
- Games are in English. Finished base games to start from are wanted (owner, 2026-12-16: «قانون بدون تمپلیت رو رها کن», drop the no-template rule).
  Ads, sign-up and hosting are set aside for now.
- Before saying a change is done: `npm run build`, then `npm test` (needs Chrome;
  set `CHROME_PATH` if it is not in the usual place).

## Increment E recovery and authoring boundary

E runtime contracts: `docs/agents/input.md`, `docs/agents/collision.md`, `docs/agents/playtest.md`; implementation/reproduction/CI/export checkpoints: `docs/milestones/evidence/e/STATUS.md`. Resume there; do not restart E or repeat valid expensive experiments. Game authors need the concise guides/catalogue/recipes, not runtime source or milestone history. E evidence/report-only updates reuse the tested implementation revision; verify the exact source SHA and standard CI before claiming integration success. E human ratings and independent implementation review are separate gates. D is accepted/merged; preserve exact historical feedback and B2/D performance debts. No F, Audio A3, Planck replacement or merge without owner approval.

## Current Increment F boundary

Owner authorized F after E/E-Final merge66d6d34. Resume `docs/milestones/evidence/f/STATUS.md` on `codex/f-diagnostics-performance-authoring` (draft PR11); older E-only stop/no-F notes are historical. F0–F5 checkpoints, focused tests and finite resources remain mandatory. Game authors start with `docs/agents/quick-start.md`, then focused guides/catalogue/recipes; they do not need engine history/source. One clean-context run per method is authorized only for the F4 exploratory benchmark, not general implementation delegation. No merge, Audio A3, M3 implementation or economic winner claim. Preserve accepted D/E feedback and B2/D debt. Exact final CI/independent review/owner approval remain distinct gates.

## Current M3.0 / M3.A boundary (authorization471380a)

M2/F merged f00f8b3 (playtests1c5912c) and M2 closed with documented debts; older no-M3/F-draft notes are historical. Only measurement foundations and visual/asset intelligence authorized. Resume `docs/milestones/evidence/m3a/STATUS.md` on `codex/m3a-visual-asset-intelligence`; do not restart completed checkpoints or repeat valid experiments/long soaks. Preserve D/E acceptance and qualitative Pulse Harbor feedback (visual weakness, similar mechanics/logic, better pull communication; no score/winner). Independent authoring trial is authorized once for validation only, not implementation delegation. No M3.B–F, solver/fuzz/restore, arbitrary scripts/second renderer/3D/model training/paid generation, deferred Audio A3 or automatic merge.

## Current M3.B boundary (2026-12-11)

M3.A merged 25f5b14 (playtests 148df9f); the M3.A boundary above is historical. M3.B (agent authoring, game-design intelligence, verified repair knowledge) is authorized on `claude/friendly-rubin-qnwfip`; resume `docs/milestones/evidence/m3b/STATUS.md`. Game authors: quick start, then read_guide `workflow`, `game-design`, one genre skill, `known_repairs` when stuck. Repair records become verified only when the specific reproduced failure passes and the project has no problem left; fewer errors is not verified. One independent game-making agent only, not repeated for a better result. No M3.C–F, solver/fuzzer, snapshot/restore, automated visual review, economic benchmark, Audio A3, model training or merge without owner approval. Preserve owner feedback (Pulse Harbor ratings; Petal "too simple and boring") and B2/D/profiler/E debts.

## Current M3.C boundary (2026-12-12)

M3.B merged 235b182 (playtests b1012dc) and was closed by the owner's decision; the M3.B boundary above is historical. M3.C (deterministic replay, opt-in human session recording, frame-associated marks, replay-to-regression proposals, snapshot/restore feasibility only) is authorized on `claude/friendly-rubin-qnwfip`; resume `docs/milestones/evidence/m3c/STATUS.md`. Agents inspecting a human report: read_guide `replay`, then `replay_recording` / `inspect_recording`; a mark is a report, not proof of a defect; a regression stays `proposed` until a person promotes it. Gameplay randomness must use `game.random()`. Recording is opt-in and only in a recording export. No M3.D solver/fuzzer, exposed restore, M3.E review, M3.F benchmark, Audio A3, new independent agent, Last Lamp/Petal redesign or merge without owner approval. Chromium-only evidence; no device determinism claims. Preserve all human evaluations and B2/D/profiler/E debts. M3.C-Final (review fixes, same branch): resume `docs/milestones/evidence/m3c/M3C-FINAL-STATUS.md`; a prefix or mark replay is never a full reproduction, a truncated display state is never assertion evidence, a discarded recording is gone from the recorder.

## Current M3.D boundary (authorization f1cbb32, 2026-12-12)

M3.C merged3eeb2f8 (playtests24b8d68); older no-M3.D statements are historical. Resume `docs/milestones/evidence/m3d/STATUS.md` on `codex/m3d-bounded-exploration`. Authorized: bounded solver/fuzzing/timing/strategy/regression evidence, actual runtime and replay prefixes first. Human replay requires the original explicitly supplied file; never fabricate it or publish raw private recording. Projected hashes are not full-state identities. No new game/independent agent, M3.E/F, general restore, Audio A3 or automatic merge.

## Current agent-platform boundary (2026-12-18)

Branch `claude/agent-platform` merged into main with the owner's yes (PR #19, e80f7a7, 2026-12-18). The first base game is `examples/base-games/village-survivors/` (the version the owner played and called good enough; `examples/village-survivors*` is the earlier attempt). Done there: six engine gaps the game met (`sin`/`cos`/`angle`/`dist` in formulas, value triggers see objects destroyed this frame, `barOf`/`barMax` bars, `signpost` behavior, `setBehavior` group, a steering thumb is not taken by an object walking under it) and `autoplay`, a ready-made player driven by a short plan (`docs/agents/autoplay.md`). Then (PR #20, 59caaf8, 2026-12-20): stage 4 by a fresh agent from the guides alone (`docs/trials/2026-12-19-stage4/`), the gaps it met closed (autoplay taps beside on-screen buttons, Lab `--scene/--set`, quieter `check`, `docs/agents/base-games.md`, `cli.md`, weather `sand`), and stage 4 balanced with the owner (test builds from a captured real arrival: `build/start_at.py`). Then (PR #21, 9269dfc, 2026-12-20): a fourth ninja by a fresh agent (`docs/trials/2026-12-20-night-ninja/`) and the gaps it met closed (start values hold over start rules, autoplay RETRY and honest damage, `--values-out`, Lab `pictureScale`, `export-web --check`). Then (PR #22, 49e55ab, 2026-12-20): the second base game, Stone Temple (`examples/base-games/stone-temple/`, a 24-room grid puzzle made from nothing by a fresh agent: `docs/trials/2026-12-20-stone-temple/`), and the gaps it met closed (`solve`: fewest moves by the game's own rules, `docs/agents/solve.md`; `remember`/`undo` actions; arrow keys; levels as data counted by `check`; `genres/puzzle.md`). Then (PR #23, 166b779, 2026-12-21): the third base game, Shrine Guard (`examples/base-games/shrine-guard/`, a tower defense by a fresh agent: `docs/trials/2026-12-20-shrine-guard/`), MCP tools `autoplay_game` and `solve_puzzle`, and the gaps it met closed (`gameSpeed`, a button over the game takes the tap, `route.start` nearest, `shoot` `range`/`aimAt`, `barMaxOf`, genre guide `tower-defense`). Owner (2026-12-21): the games look alike (one art pack); worried a genre with no base game gives a poor game. Then (PR #24, 65d894c, 2026-12-21): the art library `art-library/` (14 CC0 packs; `game.mjs art-library`, MCP `find_art`, `docs/agents/art-library.md`); only CC0 art may be added (the repository is public). Next: a fresh agent makes a side-view platformer with a library pack other than ninja-adventure. Push notes to main only after a merge's CI run has finished (a push cancels it). Cost/economic work (M3.F follow-ups, token trials) waits for the owner. Every later merge still needs the owner's yes.
