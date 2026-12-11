# Petal Afterglow — independent M3.A trial

Completed one original compact touch game in 8.61 minutes from the recorded authoring start (2026-12-11T10:53:27+00:00 → 2026-12-11T11:02:03.851125+00:00). The first official-doc read preceded that recorded start by a few seconds; exact earlier timing is unavailable.

Hold a finger to guide a folded ivory moth around a midnight paper-cut garden. Collect four blossoms before the 22-second dusk clock expires. A serrated rose thorn glides across the centre. Both outcomes offer a retry. The title explains the action before the countdown begins. Original assets share six colors, angular cut leaves, cream flowers and gold accents; audio is intentionally silent; no audio assets were imported.

`game.json` is editable. `art-pack.json` preserves five original vector declarations with author/license/usage. The official rasterizer embeds verified PNG provenance in the game. Asset discovery found no stock moth; original pack authoring and selected metadata/palette/provenance inspection were used. A single 38-operation batch created objects and rules. No starter game, source inspection, engine changes, arbitrary gameplay code, dependencies or external assets/providers were used.

Restricted check: **It runs**, no editor warnings. One heuristic notes the single playable scene; that matches the compact brief. The continuous Lab session started at the title, gathered four flowers and won at frame 290 (score 4/dusk 18), retried through the actual button, hit the bramble and lost at frame 405, retried and waited until dusk 0 at frame 1850. Nine observations (five state, four PNG), ten normalized inputs, no errors. Both sessions released their resources; the initial non-TTY session cancelled on EOF without observations and the completed session closed normally. Four representative Lab images and eight design/tall survey images were inspected: goal, timer, threat and control remain readable, with no clipped text. No screenshot-driven redesign was needed. Alternate moth wing poses appear in the survey.

Official export `export/export-web.zip` and `export/index.html` passed own-byte loading, game title, running clock, no page errors and no outside requests. Exact export/build hashes and byte counts are in `op-7.stdout`. This is technical verification, not physical-device acceptance or enjoyment evidence.

Repairs/friction:
- My original backdrop canvas height 1280 exceeded the documented 1024 limit. The official tool rejected it atomically; I rescaled the safe declaration and retried successfully.
- CLI batch with the guide's MCP-shaped `{operations:[...]}` wrapper returned `batch.limit`; a bare 38-item array succeeded. Reproduce with `batch.json` vs `batch-cli.json`. The CLI file shape should be explicit in docs; no engine bypass was needed.
- This host needs `tty:true` to keep interactive stdin open. Non-TTY launch closed on EOF; restarting with TTY resolved it.

`operations.jsonl` captures actual wrapped CLI stdout/stderr byte counts, durations and exit codes. Early discovery/preflight and interactive envelopes were not byte-captured; Lab observation payload measurements are retained separately in `metrics.json`. Scripts only build declarative data, capture subprocess evidence or summarize metrics. Provider tokens/cost and unavailable model-call accounting are null; bytes are not converted into tokens or money. The bounded trial has no human enjoyment or cost-superiority conclusion.
