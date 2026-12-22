# The ready-made player — `autoplay` (bazisaz-autoplay/1)

Use it to learn whether a game can be won and lost, and what hurts the player, **without writing a bot for the game**.
It plays the real game in the official player with ordinary inputs (arrow keys and taps through the same dispatcher as
replays), driven by a plan of a few lines, and answers in a few lines.

```
node scripts/game.mjs autoplay game.json plan.json [--seconds 300] [--seed 7] [--skill 0.8] [--set char=2] [--scene play] [--pictures dir] [--values-out end.json] [--json]
```

As an MCP tool: `autoplay_game` on the open game, with `plan` (the same JSON), `seconds`, `seed`, `skill`, `scene`,
`set`, and `values: true` for every value at the end (to give to `start_playtest` as `values`). Pictures stay with
the command line; use `take_pictures` or the lab for them.

```
Won at 6:32 (scene win), in scene You win.
Health lost: Stage 1: enemy 46, quake 5; Stage 2: ehit 113, mark 91, enemy 79; Stage 3: enemy 72, bfire 22.
Buttons pressed 20 times.
  0:30 Stage 1 stage 1 level 6 kills 45
  ...
```

## The plan

Every field may be left out. Unknown fields and missing group names are refused in plain words.

| Field | Meaning | Default |
|---|---|---|
| `player` | the hero's group; it is steered with the arrow keys (a `steer` hero follows them, stick or not) | `"player"` |
| `avoid` | `[{tag, radius, weight}]`: runs from visible objects of these groups nearer than `radius` | `[{"tag":"enemy","radius":240}]` |
| `seek` | `[{tag, radius, weight}]`: goes to the nearest of these within `radius` (gems, food) | none |
| `goal` | `[{tag, radius, weight}]`: walks towards the nearest of these while it is farther than `radius` (a shrine to guard, a totem to break) | none |
| `buttons` | `[{id or tag, after, when, then}]`: taps a visible button `after` frames after it shows (sooner with more skill), if `when` (`{variable, op, value}`) holds; `then: {tag, prefer, times, wait, every, while}` taps that many targets of a group after it (e.g. choosing who a special attack hits), preferring groups in `prefer` (boss first), nearest next, never the same one twice in a row | none |
| `screens` | `[{ids or tag, pick, wait}]`: when the game is paused, or the scene has no hero (title, hero choice, game over), taps one of these when shown: `first` or `random` (cards on a level-up screen, a continue button, RETRY). To play on after a death, list RETRY here and leave the game-over scene out of `end` | none |
| `health` | the value it watches (a value that rules subtract from); each loss is put on what hurt the hero, per scene (see "How it sees") | none |
| `watch` | values printed every `every` seconds | none |
| `end` | `[{scene, result}]` or `[{variable, op, value, result}]`: when the run ends | runs to `seconds` |
| `seconds`, `seed`, `skill` | length, the game's random seed, 0–1 (1: sees farther and reacts sooner) | 300, 7, 0.8 |
| `scene`, `set` | start in this scene; start values (`{"char":2}` picks a hero). They hold over the scene's own start rules: a value a start rule resets is put back after them, and the result says which | the game's own |

If the game stays paused for 10 s with nothing the plan can tap, the run ends as `stuck` and says so.

How it sees:
- Distances (`radius`) are from the hero's centre to the object's centre.
- Health lost is put on a thing that touches the hero (or was destroyed touching it) and can hurt: of an `avoid`
  group, or of a group that some rule of the scene names while it subtracts the `health` value. The hero's own
  caltrops, its see-through copy or a gem under it are never blamed; with nothing such, the cause is `other`.
- Hidden objects (`visible` false, `hide`) are not seen: not avoided, not sought, not walked to, not tapped. An object
  with opacity 0 is not hidden: it is seen. So showing a goal only when it matters (an oasis ring shown while the hero
  carries water) makes "walk to the nearest goal" switch by itself.
- A tap on a target (`then`) aims at a point of the target that no on-screen button covers (pause, the special
  attack, any fixed object a tap rule answers to), as a person would. A target that such a button covers completely
  is skipped for the next one; the result says how many taps were skipped.

## Example (Village Survivors, the whole game)

```json
{
  "format": "bazisaz-autoplay/1",
  "scene": "play",
  "avoid": [{"tag": "enemy", "radius": 250}, {"tag": "boss", "radius": 420, "weight": 2}, {"tag": "ehit", "radius": 190, "weight": 2}],
  "seek": [{"tag": "gem", "radius": 600, "weight": 0.8}],
  "goal": [{"tag": "shrine", "radius": 220}, {"tag": "totem", "radius": 150}],
  "buttons": [{"id": "sp-btn", "after": 40, "then": {"tag": "enemy", "prefer": ["boss", "big"], "times": 3, "wait": 40, "every": 20, "while": {"variable": "aim", "op": "==", "value": 1}}}],
  "screens": [{"ids": ["rs-btn"]}, {"ids": ["card1-box", "card2-box", "card3-box"], "pick": "random"}],
  "health": "hp", "watch": ["stage", "level", "kills"], "every": 30,
  "end": [{"scene": "over", "result": "lost"}, {"scene": "win", "result": "won"}]
}
```

## What it is and is not

- It shows that a game **can** be won and lost, how long a run lasts, and what takes the health. Run two or three
  skills and seeds; one run proves little. It does not show that a game is fun: only people can say that.
- It never sets positions, health or values during play (only the start values in `set`).

Output:
- The text: the result, health lost per scene and cause, buttons pressed, start values put back, one line per
  `watch` sample. `--json` gives the same as data: `result`, `seconds`, `scene`, `damage` (scene → cause → health),
  `events` (watch samples, taps and presses; `t` is seconds of this run for all of them), `kept`, `values`, `errors`.
- `--values-out end.json` writes every value at the end of the run. With an `end` at the start of a stage
  (`{"variable":"stage","op":">=","value":4,"result":"arrived"}`), that is the hero exactly as a player arrives there:
  the start values of a test build of that stage (see `docs/agents/base-games.md`).
- It plays in the browser without a GPU, so a long run takes about a third of its game time.
- Compared with `explore` (blind input sequences searched for an objective), it reacts to what it sees each sixth
  of a second. Use `explore` for puzzles and timing; use `autoplay` for action games with enemies and pickups. It steers one hero, so a
  game played by placing and building (tower defense, strategy) is played by a lab script instead: taps on its own
  pads and buttons, a build order, values read after each wave (read_guide `genre-tower-defense`; Shrine Guard's
  `build/bot.py`). For a puzzle's fewest moves use `solve`; to prove a
  side-view level (jumps) use the route player (read_guide `route`).
