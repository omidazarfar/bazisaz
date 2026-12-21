# solve: a puzzle's fewest moves, by the game's own rules

```
node scripts/game.mjs solve game.json plan.json [--set room=3] [--seconds 300] [--max-states 100000] [--no-dead-ends] [--json]
```

As an MCP tool: `solve_puzzle` on the open game, with `plan` (the same JSON), `set`, `scene`, `seconds` (at most
600) and `maxStates`; the answer is the same text.

It searches every position a room can reach, breadth first, **playing the game itself**: before each move it puts the
position back in a moment (the same snapshot the actions `remember`/`undo` use), makes the move as a player would (a
swipe, a key, a tap), lets the game settle, and reads the new position. Equal positions reached by different paths
are searched once. So you write the rules once (in the game), and the answer is about the game, not about a copy of
it. Every answer is then **played again from a fresh start**, move after move with nothing put back; the result says
"Checked" only if it wins after exactly that many moves.

It tells: the fewest moves and one shortest answer; how many positions; the share of **dead ends** (positions from
which no win can be reached any more: a mistake there needs undo); values that change on their own (left out); and,
when the search does not merge, the part that keeps equal positions apart.

## The plan (bazisaz-solve/1)

```json
{
  "scene": "play",
  "set": { "lv": 3 },
  "moves": [{ "name": "U", "swipe": "up" }, { "name": "D", "swipe": "down" }, { "name": "L", "swipe": "left" }, { "name": "R", "swipe": "right" }],
  "ignore": ["moves", "H"],
  "goal": { "variable": "won", "op": "==", "value": 1 }
}
```

| Field | What | Default |
|---|---|---|
| `scene`, `set` | where to start and the start values (they hold over the scene's own start rules); a room of a one-scene level game is a value here | the game's own |
| `moves` | each `{name, swipe}` (up/down/left/right, across the middle of the screen), `{name, key}` (a key code: "ArrowUp"…) or `{name, tap: {"id": …}}` / `{x, y}` | required |
| `goal` | `{variable, op, value}` or `{scene}`: a win | required |
| `fail` | the same shape: a loss (not searched on). A move that leaves the scene ends that path too | none |
| `ignore` | values and lists that are not part of a position: a moves counter, an undo history, a best score | none |
| `key` | instead of `ignore`: only these values and lists make a position (fastest, and position counts like a hand count) | all not ignored |
| `groups` | object groups whose place, visibility, own values and frame are part of the position and are put back | none |
| `frames`, `still` | a move may take up to `frames` frames to settle; it is over when nothing changed for `still` frames and no rule waits | 60, 2 |
| `maxStates`, `seconds` | when to stop | 100000, 300 |
| `deadEnds` | search every position (to measure dead ends), not only up to the first win | true |

## Rules for a solvable game

- **Keep the puzzle's state in values and lists** (and, if needed, objects of named groups). A move's rules should
  finish within a few frames (an animation can go on; the state should not wait on it), or raise `frames`.
- **Leave counters and histories out of the position** (`ignore`): the moves counter, the undo list, stars. If the
  search does not stop, it names the part that keeps equal positions apart.
- Values that change with no move (a clock, a blink counter) are found in the first 2.5 s and left out; a slower one
  goes in `ignore`.
- No tutorial is shown during a search.
- Objects made or destroyed by a move cannot be put back by snapshots in general: hide and show instead, or keep that
  state in values. A move that changes scene ends its path.

## Checked against a second copy of the rules

On Stone Temple (`examples/base-games/stone-temple/`), whose trial agent wrote its rules again in Python to search
them, `solve` gave the same fewest moves in all ten rooms tried (rooms 1–4, 7, 10, 13, 16, 19, 22; 10 to 20 moves),
each played again and won. It counts more positions than a hand model (it sees every value: the way the ninja faces,
the last move's events), so its numbers are larger and its search slower: 3 s for room 1, 46 s for room 3 (8,243
positions), 475 s for room 10 (92,482). Name the position's values in `key` to search like a hand model does.

## For level design

Search while you design: a room whose fewest moves is tiny, whose dead ends are 0% with many positions, or that
random swipes solve, is not a puzzle yet (see `docs/agents/genres/puzzle.md`).
