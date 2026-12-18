# Notes for Codex (and any other agent)

This project is worked on by two agents in turn, Claude Code and Codex.

0. **Asked to make a game (not to change the engine)?** Read `AGENTS-GAMES.md`: a game is one JSON
   file, and `scripts/game.mjs` makes, checks, plays and photographs it.
   **Designing an engine system** (path finding, crowds, spatial queries, pooling, AI, effects, timelines, input,
   profiling)? First read `docs/research/upstream-adoption.md` (what eight mature engines do, licences, decisions)
   and `docs/roadmap/capability-adoption.md` (the ordered backlog). Defold code must never be copied (its licence
   forbids derivative game engines); other upstream code only with its notice and an entry there.
   **Visual effects** (since D): the system is `src/runtime/vfx.ts` (guide for game makers: `docs/agents/vfx.md`).
   Pool what is made per frame; never make a texture per effect; never destroy a GraphicsContext or texture you
   share (afterimages share the object's): `destroyTree` only on trees that own theirs. Prove a plateau with the
   soak in `scripts/benchmarks/c-memory-probe.mjs --soak-case vfx`.
1. **First, read `HANDOFF.md` in full.** It has where the work stands, how
   to talk to the owner, how to build, test and *see* your work, and the
   session log.
2. Follow the owner's rules in `CLAUDE.md`. They apply to every agent, not
   only Claude. In short:
   - Reply in Finglish, simply and step by step.
   - Games are in English. The goal since 2026-12-18 (owner): a platform on which AI agents make games, not a Persian game maker for people («هدفمون… ساخت یک پلتفرم برای ایجنت هاست نه یه پلتفرم فارسی سازنده بازی توسط ادم ها… اون قسمتش رو میتونیم کنسل کنیم»). The Persian editor for people and `GUIDE-fa.md` are cancelled: do not build on them or keep them in step (their code stays until the owner says to remove it). Making a game cheaply (tokens, money) is set aside for now; the tester and the simulated players stay and are wanted.
   - Finished base games to start from are wanted (owner, 2026-12-16: «قانون بدون تمپلیت رو رها کن», drop the no-template rule).
   - Run `npm run build`, then `npm test`, before calling anything done.
3. **At the end of your session, or when the owner says they are switching
   back,** update `HANDOFF.md`:
   - "Current state"
   - "Next steps"
   - a new dated entry at the top of "Session log"

   Then commit and push with git, as described in the "Git" section of
   `HANDOFF.md`. The repository is on GitHub (public since 2026-11-24, at the owner's request).

## Increment E recovery and authoring boundary

E runtime contracts: `docs/agents/input.md`, `docs/agents/collision.md`, `docs/agents/playtest.md`; implementation/reproduction/CI/export checkpoints: `docs/milestones/evidence/e/STATUS.md`. Resume there; do not restart E or repeat valid expensive experiments. Game authors need the concise guides/catalogue/recipes, not runtime source or milestone history. E evidence/report-only updates reuse the tested implementation revision; verify the exact source SHA and standard CI before claiming integration success. E human ratings and independent implementation review are separate gates. D is accepted/merged; preserve exact historical feedback and B2/D performance debts. No F, Audio A3, Planck replacement or merge without owner approval.

## Current Increment F boundary

Owner authorized F after E/E-Final merge66d6d34. Resume `docs/milestones/evidence/f/STATUS.md` on `codex/f-diagnostics-performance-authoring` (draft PR11); older E-only stop/no-F notes are historical. F0–F5 checkpoints, focused tests and finite resources remain mandatory. Game authors start with `docs/agents/quick-start.md`, then focused guides/catalogue/recipes; they do not need engine history/source. One clean-context run per method is authorized only for the F4 exploratory benchmark, not general implementation delegation. No merge, Audio A3, M3 implementation or economic winner claim. Preserve accepted D/E feedback and B2/D debt. Exact final CI/independent review/owner approval remain distinct gates.

## Current M3.0 / M3.A boundary (authorization471380a)

M2/F merged f00f8b3 (playtests1c5912c) and M2 closed with documented debts; older no-M3/F-draft notes are historical. Only measurement foundations and visual/asset intelligence authorized. Resume `docs/milestones/evidence/m3a/STATUS.md` on `codex/m3a-visual-asset-intelligence`; do not restart completed checkpoints or repeat valid experiments/long soaks. Preserve D/E acceptance and qualitative Pulse Harbor feedback (visual weakness, similar mechanics/logic, better pull communication; no score/winner). Independent authoring trial is authorized once for validation only, not implementation delegation. No M3.B–F, solver/fuzz/restore, arbitrary scripts/second renderer/3D/model training/paid generation, deferred Audio A3 or automatic merge.

## Current M3.B boundary (2026-12-11)

M3.A merged 25f5b14 (playtests 148df9f); the M3.A boundary above is historical. M3.B (agent authoring, game-design intelligence, verified repair knowledge) is authorized on `claude/friendly-rubin-qnwfip`; resume `docs/milestones/evidence/m3b/STATUS.md`. Game authors: quick start, then read_guide `workflow`, `game-design`, one genre skill, `known_repairs` when stuck. Repair records become verified only when the specific reproduced failure passes and the project has no problem left; fewer errors is not verified. One independent game-making agent only, not repeated for a better result. No M3.C–F, solver/fuzzer, snapshot/restore, automated visual review, economic benchmark, Audio A3, model training or merge without owner approval. Preserve owner feedback (Pulse Harbor ratings; Petal "too simple and boring") and B2/D/profiler/E debts.

M3.C boundary (2026-12-12): M3.B merged 235b182 (playtests b1012dc) and was closed by the owner's decision; the M3.B boundary above is historical. M3.C (deterministic replay, opt-in human session recording, frame-associated marks, replay-to-regression proposals, snapshot/restore feasibility only) is authorized on `claude/friendly-rubin-qnwfip`; resume `docs/milestones/evidence/m3c/STATUS.md`. Agents inspecting a human report: read_guide `replay`, then `replay_recording` / `inspect_recording`; a mark is a report, not proof of a defect; a regression stays `proposed` until a person promotes it. Gameplay randomness must use `game.random()`. Recording is opt-in and only in a recording export. No M3.D solver/fuzzer, exposed restore, M3.E review, M3.F benchmark, Audio A3, new independent agent, Last Lamp/Petal redesign or merge without owner approval. Chromium-only evidence; no device determinism claims. Preserve all human evaluations and B2/D/profiler/E debts.

## Current M3.D boundary (authorization f1cbb32, 2026-12-12)

M3.C merged3eeb2f8 (playtests24b8d68); older no-M3.D statements are historical. Resume `docs/milestones/evidence/m3d/STATUS.md` on `codex/m3d-bounded-exploration`. Authorized: bounded solver/fuzzing/timing/strategy/regression evidence, actual runtime and replay prefixes first. Human replay requires the original explicitly supplied file; never fabricate it or publish raw private recording. Projected hashes are not full-state identities. No new game/independent agent, M3.E/F, general restore, Audio A3 or automatic merge.
