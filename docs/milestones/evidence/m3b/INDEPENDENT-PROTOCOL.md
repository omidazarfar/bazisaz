# M3.B experiment 2 — one clean-context independent game-making agent

Commissioned once, after B1–B4 were committed and focused-tested; not repeated to obtain a better game. A fresh agent
(new context, the session's own model and settings, no override) receives only the brief and the rules below. It may
read AGENTS-GAMES.md and docs/agents/ (quick start, guides, genre skills, recipes, catalogue) and use the official CLI
(`scripts/game.mjs`: structure, design, repairs, batch, art, check, run, shots, playtest) and the official exporter
(`scripts/benchmarks/export-game.mjs`). Forbidden: engine source, tests, milestone evidence, research, other games'
projects and this experiment's expected solution; engine edits; scripts that write game JSON instead of the tools;
external or paid assets; new dependencies.

Brief (different genre from Petal Afterglow): "Create a compact original mobile game in which a lone lighthouse keeper
defends the lamp from shadow creatures that come out of the sea at night. Make the player's decisions matter and the
challenge change during a run, with a clear win, loss and retry. Choose a cohesive visual style with original assets;
no external art or audio."

Budget: 25 minutes soft. Every CLI call goes through a wrapper that logs time, arguments, exit code and stdout bytes
(calls.jsonl). Recorded: start/end, discovery of design guidance (topics/commands used), whether a plan was saved and
reviewed, recipes and repairs used, validation failures and repairs, Lab operations (state vs screenshot), export, and
the agent's own friction report. Provider tokens and cost: recorded only if the platform reports them; otherwise null.
Parent browser workloads are stopped while it runs. No human score is inferred; the game goes to the owner's checklist.
