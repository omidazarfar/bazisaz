# The agent exam (Phase 5 of the agent-friendly plan), 2026-11-30

**The question:** can an AI agent that knows nothing about Bazisaz learn it from its MCP tools alone and make a
good game?

**The exam:** three fresh agents (Claude Opus 5.5 subagents) each got one request, written as a user would put it.
- They had **only the MCP tools**: the server's tools, guides, prompts and recipes, through a small shell command.
- They were told not to read anything else: no engine code, no files on disk, no web.
- They were asked to work until the game was finished and checked (about 150 tool calls), then report honestly.

**The requests:**
1. **Platformer:** a fox collecting berries, 3 levels getting harder, a patrolling enemy, a moving platform, spikes,
   a checkpoint, start and win screens.
2. **Top-down adventure:** a knight in a castle of 3+ rooms. An old man says the key is in the garden; the key opens
   the treasure room. Bats take hearts, 3 hearts and it is game over. Start, game-over and win screens.
3. **Survivor (like Vampire Survivors):** a wizard steered by an on-screen joystick fires magic bolts on his own.
   Slimes come from off screen, more and faster over time. Gems lead to a level-up screen that pauses the game to
   choose 1 of 3 upgrades. Survive 3 minutes. Start screen, and a game-over screen with the time survived.

**How it ran:** round 1 ran on the tools as Phase 4 left them. What stuck the agents was fixed in the tools, errors
and guides, not in the engine; the engine got one bug fix, found by the exam. Round 2 then ran with three new
agents and the same requests.

## Results

| | calls | refused, with what to fix | tool failures | minutes in the tools | finished |
|---|---|---|---|---|---|
| Round 1: platformer | 296 | 4 | **3** (genre game timed out ×3) | 28 | yes, built from blank |
| Round 1: adventure | 120 | 2 | **6** (time-outs, a crash) | 45 | yes |
| Round 1: survivor | 280 | 2 | 0 (one picture hung 10 min) | 25 | yes |
| Round 2: platformer | 217 | 1 | **0** | 22 | yes, from the platform genre |
| Round 2: adventure | 143 | 3 | **0** | 40 | yes |
| Round 2: survivor | 282 | 10 | **0** | 31 | yes |

- **Every agent finished its game,** and `check_game` found nothing wrong in any of them ("It runs, and the editor
  has no warnings").
- **Round 2 had no tool failures at all;** round 1 had 9.
- **Refusals are the good kind:** a change that would break the game is refused with where, what and how to fix it.
  Every agent fixed each one in its next call. Round 2's survivor had 10, all of that kind: fields left out, a
  function called before it was made.
- **How they learned:**
  - The `make-game` prompt and the start guide come first; the loop and "start from the nearest genre" are what the
    agents named most.
  - Then the recipes; the most used were level-up-choice, shooting, key-and-door, dialogue, platform-player and
    lives.
  - Then `search_catalogue` with `block` for the exact fields.
  - `game_summary` with `scene` was how they understood a genre game before changing it.

Pictures from round 2 (made by the agents, with the tools' `take_pictures`):

| | |
|---|---|
| ![](exam/r2-fox-level2.png) | ![](exam/r2-castle-old-man.png) |
| ![](exam/r2-survivor-play.png) | ![](exam/r2-survivor-levelup.png) |

Round 1: [the fox](exam/r1-fox.png), [the castle garden](exam/r1-castle-garden.png), [the survivor](exam/r1-survivor.png).

## What stuck them, and what was done

### Fixed after round 1

- **A genre game took too long to make on a busy computer.** It failed at 60 s three times, and the agent built the
  whole platformer from blank.
  - Waits are now 4 minutes, and the browser's limit 10.
  - In round 2 the platform genre loaded the first time.
- **`take_pictures` waited minutes on a paused game** (a level-up screen, the pause menu).
  - It stops when the game's clock stands still, and says the game was paused.
  - `speech: "show"` keeps a speech box in the picture.
- **Trying one part of a game meant editing it and putting it back.** `run_game` and `take_pictures` take:
  - `values`: start values for this try only;
  - `move`: the player put elsewhere for this try only.

  The file is not changed. Every try also starts with nothing saved: best scores from earlier tries used to show.
- **`add_value {}` crashed.** Every tool now says which argument is missing or unknown, and lists its arguments.
- **Errors sent agents to a file they could not open** (docs/agents/catalogue.md). They now point to
  `search_catalogue {"block": "…"}`.
- **`search_catalogue` on a word that is not a block** now shows what searching for it finds.
- **Parts added rules that did what the agent's rules already did.** For example, `hearts` took a life on touch, so
  a life went twice. `add_part` now lists every rule it added and anything it changed.
- **Objects in lists and errors were only ids** like `obj-x8k2p1`. Their names are shown too.
- **Level maker bug:** the pause menu's "Menu" button, which goes to the start screen, was taken for the way the
  level is won. It was rewired to the next level. A goal now counts far more than a button, and a start screen,
  menu or list of levels is never taken as the win.
- **`steer`'s description** now says that the joystick is drawn, and that arrow keys steer too.

### Fixed after round 2

- **Engine bug:** a scene paused as it starts never took a tap. Examples: a "Ready?" screen, or a level-up screen
  opened at once.
  - Cause: a tap is ignored for the scene's first 0.35 s, and that time was counted on the game's clock, which stops
    while paused.
  - Fix: it is now counted in play time, pause included (`Game.age`).
  - Test: smoke Lab 42b.
- **Visual effects:** an agent could not find what settings each effect takes.
  - `search_catalogue {"block": "effects"}` (or "VisualEffect") lists every effect with its settings, and how to
    write one.
  - A setting written beside `kind` instead of inside `settings` is now refused for agents. Before, it was accepted
    and did nothing.
- **Other names agents tried:** "TileKind", "Sky", "sound", "font" now lead to the right entry.
- **`library` with a word that matches no picture** printed every part (65 KB). It now says "No picture matches",
  with the kinds of pictures there are.
- **`change_object` with `"field": null` for a field the object does not have** said "Changed". It now says there
  was nothing to take away.
- **`run_game` description:** says a held jump key jumps once, and to use `tapEvery` with `tapAt` on the jump
  button.
- **The note on `setTextVariable`** said `{names}` in it are filled in; they are not (the text is kept as written).
  The note now says so, and how to show values.
- **The editor's live link:** it counts as there for 15 s after its last question (it was 5 s). On a slow computer
  the editor sometimes took longer than that, and the agent was told the editor was not open.

## For the owner to choose: what the agents wanted that Bazisaz does not have

These are engine or library matters, not the tools'. The agents wrote them with `report_missing`.

1. **Pictures:**
   - An old man / villager / wizard (two of three adventure and survivor agents).
   - Berries and other small fruit.
   - A full-body animated fox (the library fox is a still head).
   - A way for an agent to add its own picture.
2. **Drawing order set while making the game** (a "bring to front" field). Objects added later draw on top: a HUD
   added after the level-up screen showed over it. Agents worked around it with the `layer` action at start.
3. **Entrance animations (`enter`) do not play while the game is paused,** so the cards of a pausing screen stayed
   invisible until the agent removed them.
4. **A time format** (m:ss) for texts. Agents built it from three values and formulas.
5. **"While touching" in the adventure genre:** its hurt rule uses `touch`, which happens once. A bat that stays on
   the knight hurts him only once. The agent fixed it with "every 0.25 s, if touching".
6. **A "count" condition** ("if there are enemies"); agents compared with a helper value.
7. **Tests that play like a person:** steering a whole route, pressing jump at a time. `run_game` holds keys and
   taps; agents tested each part of a level on its own with `move`.
8. **Bigger changes in one call:** adding many objects at once, or removing a level with its level-select button and
   unlock values (26 calls in round 2).
9. **Speed:** a picture takes 1–2 minutes on this cloud computer with a big game, and each call 10–60 s. The tools
   do one call at a time.

## How to run it again

The exam needs nothing but the MCP server and an agent.
1. Start `node server/mcp.mjs --games <an empty folder>` for each agent.
2. Give each agent one request, the rule to use only the tools, and the report it must give: finished?, how it
   learned, where it got stuck (exact errors), what it could not do, what would have made it easier, and its best
   pictures.
3. Count its calls and failures from the server's replies.
