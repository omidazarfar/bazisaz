# M4.A-Final: the two authorised measurement runs

Engine source for both runs: the Part 1 corrections (commit 15f5822, built into a private copy; the later commit only moved the `structure` pointer to stderr). Agent: fresh context, Sonnet-class model (`sonnet` alias in this session, same family as M3.F; the exact served model is not reported by the platform here). Prompt: the frozen brief verbatim plus setup (engine folder, start from AGENTS-GAMES.md, no engine source/tests/milestone docs, no network, deliver game.json and an `export-web` zip, say what was and was not proven). **The prompt did not mention the presentation tools.** Each brief states a 15-minute budget; the platform cannot enforce it and the agents were not stopped. No repeat, no replacement, outputs preserved unchanged (`raw/final-runs/`, `screenshots/final-runs/`, playtests `m4a-run-a-tide-hopper`, `m4a-run-b-ash-arena`).

| | M3.F Bazisaz (B1) | **Run A (B1)** | **Run B (B3)** | M3.F Canvas (B1) | M3.F Phaser (B1) |
|---|---|---|---|---|---|
| Platform tokens | 109,574 | **122,388** | **215,569** | 72,171 | 71,339 |
| Tool calls (platform) | 19 | **32** | **91** | 3 | 5 |
| Wall time | 197.9 s | **634 s (10.6 min)** | **1,486 s (24.8 min; over the 15-min budget)** | 123.6 s | 70.2 s |
| Failed tool calls (tool-level errors in the transcript; a non-zero exit inside a shell call may not be counted) | not recorded here | 1 | 3 | | |

Provider cost: not available. n = 1 per brief: these are numbers, not a winner. **Bazisaz is still more expensive than Canvas and Phaser on the one brief both were measured on** (Run A used about 12% more tokens than the earlier Bazisaz run and about 70% more than Canvas, and took longer). Run B has no Canvas/Phaser counterpart, so no comparison is possible.

## Did the agent find the presentation tools?
- **Run A: yes.** First `present --suggest` call was its 9th tool call; it then used `present` (boat, rock, coin; candy-cartoon, lagoon palette, river audio profile) and `environment` (river). Log, whirlpool and gem stayed plain shapes; Start/Win/Over screens are plain text on flat blue.
- **Run B: no.** Zero presentation commands. Everything is plain circles and rectangles. The `Look and sound:` hint text appears once in its transcript and was not acted on. This is a second data point that discovery is not reliable.
Both facts are from the agents' transcripts (command inspection), not from their reports.

## Win and loss proven in the Lab? (agents' reports; I did not re-run either Lab session)
- **Run A: both claimed in the Lab**: loss by an idle bot (lives 0, Over scene); win by a reactive bot that reached the Win scene at t = 60 with 3 lives and score 300 (frame 3669). Not verified by the agent: retry path end to end, the exported zip opened in a browser, any real device, audio.
- **Run B: neither proven in the Lab.** Win and loss exist only as `run` fixtures (the win used a 300-HP fixture; with the shipped 6 HP no winning run was shown, so whether a person can win is **unknown**; idle and wall-hugging players lost by waves 2-4). Unknown stays unknown.

## Quality (one reader, screenshots only, no human rating)
Run A looks clearly better than a rectangle game on the play screen (boat, trees, banks), but the lane rectangles are scene-sized so a flat teal band shows at the bottom on a 390x844 phone, and a plain brown blob (whirlpool) sits at the top. Run B is plain shapes on dark grey. Neither has been played or rated by the owner.

## Possible engine/Lab issues the agents reported, NOT investigated here
Run A: taps in the first ~20 Lab frames did nothing; text objects marked `fixed:true` seemed to stop `tap` from firing. Run B: in the Lab, taps in the Arena scene never registered (could not pick an upgrade), cause not found. These could be agent mistakes, Lab semantics or real defects; they cost Run B many calls. Reproduce before any change (next step, not authorised in this pass).

## What this says
The corrected engine makes a better-looking game when the agent finds the tools (Run A), not when it does not (Run B). Cost did not fall. The biggest cost signal is Run B's 91 calls spent on Lab input and verification, not on art.
