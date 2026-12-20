# Genre skill: grid puzzle and logic

**Loops that work.** Plan → execute → evaluate → improve; learn a rule → apply it → meet a constraint that bends it.
**Design opportunities.** Few rules, many consequences; a limited number of moves/uses; order matters (Firefly Post:
several lanterns per flight); par/optimal solutions as optional mastery (stars for the fewest moves).
**Common failures.** Puzzles solved by any order or by random swipes; a single board; unclear rules; failure without
a way to undo or retry quickly; rooms that only look hard (clutter the solution never touches); timers that turn
thinking into reflex without intent.

## How a grid puzzle is built here (what Stone Temple, the second base game, does)

- **State in values and lists, one scene for all levels.** The board is cells in values (`T.1`…`T.90`, read with
  `T[i]`) or lists; the hero's cell in `px`/`py`; the level in a value (`lv`) that the start rules read to build the
  room. Objects only draw the state. A level select sets `lv` and restarts the scene. `check` counts such a value as
  levels.
- **A move is a function** (a rule with the trigger `called`) run by each swipe, arrow key and on-screen arrow:
  work out the target cell, decide (wall, push, slide…), change the values, then draw. Keep the decision instant;
  animations (glide, whose time may be a formula such as `{"formula":"0.06 * cells"}`) only show it.
- **Undo is two actions**: `remember` just before a move changes anything (`count` gives the steps left, for the
  UNDO button), `undo` to go back one step, `undo` with `clear` on restart. Values, lists and the objects of
  `groups` come back; hide rather than destroy what a move takes away.
- **Input:** `swipe` (up/down/left/right) anywhere, on-screen arrows (`tapObject`) for people who prefer to tap, and
  the arrow keys through those same buttons (`tapObject` `key` "ArrowUp"…). A swipe also fires `tap`: do not use
  `tap` for moves.
- **Lessons:** a tutorial per new idea, the first time it appears (at most 16 in a scene; one tutorial can hold
  several cards).
- **Win:** a value (`won`) set when the goal is met; a win screen with the moves, the stars and NEXT.

## Proving and measuring levels: solve

`node scripts/game.mjs solve game.json plan.json --set lv=3` (read_guide `solve`) searches every position by the
game's own rules: fewest moves (and one answer, played again from a fresh start), positions, and **dead ends** (the
share of positions from which no win is reachable). Leave the moves counter and the undo list out of a position
(`ignore`). Use it while designing, not only at the end.

## Designing levels (a method that worked)

1. **One new idea per few rooms, then combine.** Teach it in a room where it is the only thing to do; test it in one
   where it must be used in an order; twist it (an old rule used in a surprising way); then mix two ideas.
2. **Start from a small hand layout around the idea**, then search: if the fewest moves are tiny or the idea is not
   in the answer (no push in a "push" room), change the layout. Move one thing at a time and search again.
3. **Remove clutter:** take out every wall, stone, arrow or pillar the answer never needs, then check the fewest moves
   did not drop. Wall off cells nothing can reach. Clutter makes a room look hard and read badly.
4. **Measure:** fewest moves rising slowly across a world (about 10 → 35), dead ends present after the teaching rooms
   (a stuck stone is the failure; undo is the retry), and random swipes three times the fewest moves long almost never
   winning (try a few hundred random runs in the lab or with `autoplay`). Two shuffled orders of the answer's moves
   should not win.
5. **Name and tip every room** (one line under its name) and give stars for the fewest moves (3) and a little more (2).

**Engine features.** `swipe`, `tapObject` with `key`, functions (`called`/`call`), numbered values `name[i]`, lists,
`remember`/`undo`, `glide`, `tiles`/grid placement, `snap`, `step`, `swap`, `slideAll`, `settle`, `shuffle` (simple
boards: `step` and `slideAll` have no undo, ice, pits or keys of their own), `draggable` + `snap` trigger,
`e-gesture-overlap`, `key-and-door`.
**Input and visuals.** Clear cell states (a pressed plate, an open gate), a visible goal, a moves counter, a soft
knock on a blocked move, sounds for push, fall, unlock.
**Functional verification.** `solve` for every room (fewest moves, played again); the lab for the menus: undo,
restart, the level select unlocking, stars (read_guide `playtest`).
**Human review.** Was there an "aha"? Did later puzzles need the earlier lessons? Did any room feel like busywork?
