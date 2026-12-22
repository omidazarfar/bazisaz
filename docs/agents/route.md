# Route player: prove a side-view level can be finished

`autoplay` steers a hero and never jumps; `solve` is for grid puzzles. For a platformer or any side-view game, write
the route a good player takes, and the route player plays it on the real game, with the game's own keys, frame by
frame in the page: a 40-second level takes a few seconds, not minutes as through the lab.

```bash
node scripts/game.mjs route game.json route.json [--scene l3] [--hero hero] [--set lv=3] [--pictures dir] [--json]
```

As an MCP tool: `play_route` on the open game, with `route` (the same JSON), `scene` and `set`.

```json
{
  "hero": "l1-hero", "scene": "l1",
  "goal": { "variable": "won", "op": "==", "value": 1 },
  "fail": { "variable": "won", "op": "==", "value": 2 },
  "watch": ["hp", "coins", "stars"],
  "steps": [["right", 700], ["jump", 20], ["right", 1240], ["jump", 14], ["land"],
            ["stop"], ["until", "saw-1", "x", "<=", 3370], ["right", 3220], ["jump", 30], ["wait", 10], ["land"],
            ["meet", "slime-2"], ["land"], ["right", 6500]]
}
```

- `hero`: the id of the object the player moves; `scene`: where the route starts (else the game's first scene).
- `goal` and `fail`: a value test (`{"variable", "op", "value"}`) or `{"scene": "win"}`. `watch`: values whose
  changes are listed (a lost heart shows where it was lost). `keys`: `{"left", "right", "jump"}` codes (default
  ArrowLeft, ArrowRight, Space). `set`: start values. `limit`: frames a step may take before it counts as stuck
  (600). `seconds`: the most game time (180). A hero sent back more than 300 px at once (a fall, a lost life back to a
  checkpoint) ends the route as lost; `"stopWhenSentBack": false` plays on.

| Step | Does |
|---|---|
| `["right", x]`, `["left", x]` | hold the arrow until the hero's left edge passes x (stuck if it stops moving for 2 s) |
| `["jump", frames]` | press jump for that many frames (default 20) while the arrows stay as they are; the steps go on meanwhile. A short press hops, a long one jumps high; pressed again in the air, a double jump if the game has one |
| `["wait", frames]` | let frames pass |
| `["stop"]` | let go of the arrows |
| `["land"]` | wait until the hero stands on something |
| `["until", id, field, op, value]` | wait until an object's field passes (a moving platform's `x`, a fireball's `y`) |
| `["value", name, op, value]` | wait until a game value passes (a door opened, a key taken) |
| `["meet", id, lo, hi, hold, dir]` | jump onto an enemy: run at it (dir 1 right, -1 left, 0 wait for it) and jump when you will meet lo..hi frames later (30–48), holding jump `hold` frames (20) |
| `["over", id, lo, hi, hold]` | jump over a moving hazard: run right and jump when its edge is lo..hi frames away (6–14) |
| `["tap", x, y]`, `["key", code, frames]` | a tap at view pixels; any other key pressed for some frames |

It says `Won`, `Lost`, `Out of time` or `Stuck` with the step, the frame, where the hero is and what the watched
values did. Tune a route by reading where it got stuck, changing one step and playing again.

**Prove both ways, per level:** a route that wins (keep the routes beside the game, e.g. `build/routes/`), and a
careless player that loses: `autoplay` holding right, or a route of plain running and jumping every 0.6 s. A careless
player that survives somewhere (a safe corner) is a design fault worth fixing. Star Hopper
(`examples/base-games/star-hopper/`) proved its 12 levels with the Python route player this tool grew from
(`build/prove.py`, through the lab); its level 1-1 route is `build/routes/1-1.json` in this format.
