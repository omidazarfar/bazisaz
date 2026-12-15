# M4.A independent trial (A7) — one fresh-context agent, not repeated

Status: executed once; **the agent did not use the presentation capabilities and did not finish a playable game.**
No replacement trial is run. The output is preserved unchanged in `raw/independent/` (`deep-lantern.json`, `ops.json`).

## Setup (as run)
- Agent: fresh context, the cheapest model class available in this session (haiku family) to match the "inexpensive agent" mission. This is a different, weaker model than the M3.F calibration (Sonnet 5.5); the two are not comparable.
- Brief: original product-level game "Deep Lantern" (deep-sea diver, draining lantern light, pearls, risky vs safe routes, deepening challenge, win/loss/retry, menu, HUD, animated central object, fitting sound). No tool sequence, no feature names, no source, showcase or template given.
- Instructions: start from `docs/agents/quick-start.md` and `AGENTS-GAMES.md`, use the official CLI, no engine source/tests/milestone docs, 20-minute cap, no external assets.
- Platform usage (observed): 113,460 subagent tokens, 18 tool uses, 112 s wall time. The agent's own report claims it "hit the 20-minute limit"; the platform's wall time (112 s) contradicts that, so its timing statements are not trusted. Provider cost: not available.

## What happened (agent's report; project file independently re-checked)
- ~14 CLI calls: `--help`, `preflight`, `new blank`, `structure`, `check`, `batch` (one failed attempt with an unsupported `addScene` op), `part` (startscreen, gameover, score), one 6 s `run`.
- Docs read: quick-start, game-design, genres/survival, batch, part of recipes/catalogue. It did **not** read `docs/agents/presentation.md`, and did not verify reading AGENTS-GAMES.md.
- Result: 3 scenes (19/4/4 objects), only 4 assets (from `part` commands), no `meta.presentation`, rectangles + text for all art, built-in sound names only. `check` passes ("no warnings"), but the Start scene has no Play button, there is no win screen, the "shy fish" does not flee light, there is no playtest/shots/export. The agent stated these gaps honestly.
- `node scripts/game.mjs check` on the preserved file: runs, no warnings.

## Diagnosis (separate from the output)
Supported by evidence:
1. **Discovery failure, not capability failure.** The quick-start did contain the presentation step (loop step 3), but the agent's saved summary of it shows it focused on structure/batch/parts. The step was a long paragraph, after the gameplay steps; a cheap agent that runs out of its self-imposed budget never reached it.
2. **The CLI `--help` did not list `present`, `environment` or `inspect-presentation`** (they existed and were documented only in AGENTS-GAMES.md and the guide). An agent that starts from `--help` could not see them. This is a verified defect found by the trial. *Corrected after the trial* in `scripts/game.mjs` (help now lists the three commands); the trial's own result is not changed by this and was not re-run.
3. `check` passes a game whose Start scene is blank, and nothing in the loop nudges the agent toward presentation unless it uses the MCP `check_game` (the CLI `check` has no presentation advisory).
Hypotheses (not established): the agent (small model) prioritised mechanics under a perceived time cap; long onboarding docs reduce adherence; the presentation step should be a command the `new`/`structure` output points to.

## What this means
The brief's question "does an independent agent naturally discover and use the new capabilities?" is, for this one run: **no.** It does not show that the capabilities are unhelpful (they were never invoked) nor that they would be found with the corrected help. Possible follow-ups (not done, not authorised): make CLI `check` print the one-line presentation advisory; make `structure`/`new` output name `present --suggest`. One run on one weak model proves nothing general.
