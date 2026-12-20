# Stone Temple — the second base game (grid puzzle)

A young ninja walks the 24 rooms of a temple on a grid and must reach the stairs of each. Stones can be pushed,
never pulled; plates open gates; pits swallow stones; keys open locks; ice slides you on; arrow tiles let you cross
one way; an orb swaps orange and blue pillars. Four worlds of six rooms, one new idea every few rooms, then mixed.
Portrait, touch: swipe anywhere (or tap the on-screen arrows). UNDO takes back a move, RESTART begins the room
again; three stars for the fewest moves the room allows. Made 2026-12-20 by a trial agent from the guides alone.

| File | What |
|---|---|
| `game.json` | the whole game (open it in Bazisaz; `node scripts/game.mjs check` it; export with `export-web`) |
| `build/build.py` | makes `game.json`: `python3 build/build.py [out.json]` (Pillow and ffmpeg). It reads `pictures.py`, `play.py`, `menus.py` |
| `build/levels.py` | the rooms (maps, names, tips, lessons) |
| `build/model.py` | the rules of a move in Python, the same as the game's rules, and a breadth-first search for the fewest moves |
| `build/solutions.json` | for each room: fewest moves, one shortest solution, positions searched (written by `build.py`) |
| `build/art.py`, `pictures.py`, `lib.py` | room pictures from the tilesets; every other picture and sound; JSON helpers |
| `art/` | only the used files of the Ninja Adventure pack, in its folders, with its licence (`build/used-files.txt` lists them) |
| `build/prove.py`, `proofs.json` | the proof of every room in the lab (see "How to test it") |
| `build/features.py` | the menus and buttons in one lab run with assertions |
| `build/labtest.py`, `coverage.py`, `testlevels.py` | the game's rules compared with `model.py` move by move in the lab |
| `build/design.py`, `analyse_all.py`, `analysis.json` | level-design tools: analyse a room, search, simplify, tidy; the numbers of every room |
| `build/gallery.py` | a picture of each room as the game draws it |
| `build/copy_art.py` | copies the used pack files into `art/` |

## The rules (model.py and play.py follow them exactly)

- A move is one swipe in a direction. It counts only if something happened; a blocked move is a soft knock.
- The ninja walks into floor, ice, plates, filled pits and the stairs. Walls, pits, shut gates, locks without a key,
  raised pillars and orbs stop him.
- Walking into a stone pushes it one cell if that cell is free (no stone, no key, not the stairs, not a wall). A
  stone pushed into a pit fills it and is gone; the cell is floor from then on.
- Plates: every plate pressed (a stone on it, or the ninja standing on it) opens every gate of the room. A gate does
  not shut on something standing in it. Gates are worked out again after each move.
- Keys are picked up by walking over them; walking into a lock with a key opens it (the key is used up).
- Ice: whoever ends a step on ice (the ninja or a stone) slides on until something stops them; plain floor stops a
  slide on its first cell. A sliding ninja stops before a stone, he does not push it.
- One-way tiles: a tile can be entered and left only the way its arrow points, by the ninja and by stones.
- The orb: walking into it swaps the pillars (orange up and blue down at the start). The ninja cannot step onto a
  raised pillar; one that rises under him (or under a stone) lifts it: he can step off, a stone there cannot be
  pushed until the pillar goes down again.
- Stars: 3 at the fewest moves the room allows (found by search, shown with the star in the bottom bar), 2 up to
  `par + ceil(par / 3) + 1`, 1 otherwise. The best stars and best moves of each room, and the rooms open, are kept
  on the phone.

## The rooms

Fewest moves: the breadth-first search of `model.py` over every position the room can reach (positions: how many
there are). Each was then **played in the official lab** by `build/prove.py`: the shortest solution swiped from the
room's start wins after exactly that many moves, and the game's state equals the model's after every move; two
shuffled orders of the same moves were swiped too and did not win. Dead ends: the share of reachable positions from
which the stairs can no longer be reached (a mistake there needs UNDO). Random: how often random swipes, three times
the fewest moves long, win (1000 tries).

| Room | Name | New idea | Fewest moves | Pushes | Positions | Dead ends | Random |
|---|---|---|---|---|---|---|---|
| 1 | The Antechamber | walking (lesson: swipe) | 12 | 0 | 13 | 0% | 9.4% |
| 2 | A Stone in the Way | pushing (lessons: push, UNDO) | 10 | 1 | 45 | 24% | 7.2% |
| 3 | Mind the Corners | the order of pushes | 15 | 4 | 390 | 14% | 1.8% |
| 4 | The Heavy Plate | plate and gate (lesson) | 18 | 4 | 1561 | 79% | 0.4% |
| 5 | Two Plates | two plates | 24 | 9 | 9324 | 80% | 0 |
| 6 | The Sun Court | three stones, two plates | 33 | 14 | 27143 | 78% | 0 |
| 7 | The Pit | pits (lesson) | 17 | 6 | 624 | 71% | 0 |
| 8 | Bridge or Plate | pit or plate | 25 | 10 | 15642 | 86% | 0 |
| 9 | Sinkholes | which pits to fill | 27 | 9 | 5751 | 90% | 0 |
| 10 | The Key | key and lock (lesson) | 20 | 2 | 3124 | 8% | 0 |
| 11 | Keys Beyond the Pits | keys and pits | 28 | 8 | 1327 | 71% | 0 |
| 12 | Hall of Locks | pits, plate, key together | 36 | 12 | 13118 | 88% | 0 |
| 13 | Slippery Floor | ice (lesson) | 11 | 0 | 21 | 0% | 5.0% |
| 14 | A Stone to Stop On | a stone as a stop on ice | 14 | 1 | 105 | 55% | 0.4% |
| 15 | Sliding Stones | stones slide onto plates | 22 | 10 | 10862 | 87% | 0 |
| 16 | One-Way Tiles | arrow tiles (lesson) | 13 | 0 | 48 | 60% | 5.8% |
| 17 | The Arrow Hall | stones and an arrow | 29 | 9 | 10116 | 92% | 0 |
| 18 | Frozen Hall | ice, a stone, a plate | 26 | 4 | 721 | 80% | 0 |
| 19 | The Orb | orb and pillars (lesson) | 16 | 0 | 92 | 0% | 0.2% |
| 20 | Raised Stones | a stone on a raised pillar | 23 | 6 | 2006 | 78% | 0 |
| 21 | Twin Orbs | two orbs, stones, plates | 38 | 14 | 32758 | 92% | 0 |
| 22 | Orbs on the Ice | pillars as stops on ice | 14 | 0 | 58 | 0% | 0.2% |
| 23 | The Inner Shrine | pits, key, plate, orb | 40 | 11 | 17902 | 91% | 0 |
| 24 | The Heart of the Temple | everything | 45 | 10 | 56654 | 87% | 0 |

How the rooms were made: rooms 1, 2 and 19 by hand; the others started from a hand-made layout (walls, the stairs
behind what the room is about) and `design.search` moved the things and changed walls (often mirrored) to make the
shortest solution longer and the dead ends more, keeping the room's ideas in the shortest solution; then
`design.simplify` took away every pillar, arrow, ice cell or wall that the puzzle did not need, `design.tidy` walled
off what nothing can reach, and some were edited by hand (room 15's stairs). Ice rooms 13 and 14 came from random
rock placements kept for the longest solution. A person has not played them yet: whether they are fun, and whether
the difficulty rises evenly, is for the owner to say.

## Map of the builder (read `docs/agents/base-games.md` first)

| What | Where |
|---|---|
| The rooms | `levels.py` `LEVELS`: name, tip, map (letters in `model.py` `CH`), `lesson` (with `more` for a second card) |
| The rules of a move, in Python | `model.py` `Level.move` and `_enter`; the cell codes (0 void … 16 orb) are the numbers the game keeps in `T.1`…`T.90` |
| The same rules, in the game | `play.py`: functions `move` → `push` / `walk` / orb, `bArrive`, `bSlide`, `arrive`, `pick`, `slide`, `gates`, `after`; the formulas `OKP` (can the ninja enter), `OKB` (can a stone enter), `LEAVE` (one-way tiles) |
| The state | values `pc` (ninja's cell), `bp.k`/`bs.k` (stone k: cell, 1 on the floor or 2 in a pit), `kp.k` (key k's cell, 0 taken), `held`, `nu`/`du.k` (locks opened), `lev` (orb), `moves`; the cells `T.i` (terrain), `O.i` (stone there), `K.i` (key there) |
| Undo | `SNAP` in `build.py` (the values kept before each move, in the list `H`); `snap`, `unsnap`, `undo`, then `rebuild` |
| Loading a room | rule `load`: the lists `LT` (terrain of every room), `LI` (ninja, stones, keys), `PAR`, `PAR2`, `NM`, `TIP`; `rebuild`, `scan` (finds plates, gates, locks, pillars, orbs, stairs), `place` (puts the pooled objects) |
| Pictures follow the state | `render(now)` in `play.py`: `render` glides, `renderNow` puts at once |
| Pools of objects | `build.py`: `NB, NK, ND, NG, NP, NRB, NLV` (stones 6, keys 3, locks 3, gates 3, plates 4, pillars 16, orbs 2); the build stops if a room needs more |
| Sounds and effects of a move | `fx`, `sink` (a stone in a pit), `bump` in `play.py`; sounds at the end of `pictures.py` |
| Winning and stars | `win`, `won`, the win screen `WIN` and its buttons; `PAR2` in `build.py` |
| Lessons | `TUT` in `play.py` from `levels.py`; **at most 8 lessons in a scene** (check refuses a ninth): join cards with `more` |
| Room pictures and worlds | `art.py` `WORLDS` (floor, walls, stairs, colour outside, music of each world) and `room_picture` |
| Menus | `menus.py`: title, room select (a row of six per world), the end |

**Places that count the rooms** (change all when adding rooms): `LEVELS` (everything that says `NL` follows it: the
saved `st.n`/`bm.n`, the lists, the star total, `unl`'s cap, the last room's FINISH and the end scene); `WPER = 6`
rooms a world and `WORLDS` in `art.py` (a 25th room needs a fifth world there, with music) ; the room select's
rows in `menus.py` (`y0 = 150 + (w - 1) * 236`: four rows fit) and the button position in `features.py` and
`gallery.py` (`room_xy`).

**Places that count the kinds of cell** (change all when adding a mechanic): `model.py` (code, letter in `CH`,
`_enter`, `move`), `play.py` (`OKP`, `OKB`, `LEAVE`, the move functions, `scan` and a pool and `place` and `render`
if it changes during play), `art.py` `room_picture` if it is still, `design.py` (its count in `analyse`), the
letters in the `levels.py` docstring, and "The rules" above. Then rebuild and run `coverage.py` on rooms that use it.

## How to test it

1. `python3 build/build.py` (it searches only rooms whose map changed; `solutions.json` keeps the rest), then
   `node scripts/game.mjs check examples/base-games/stone-temple/game.json`: "It runs".
2. `python3 build/prove.py [first last]`: every room in the lab (about a minute a room here). Lessons are passed with
   a tap. Writes `build/proofs.json`.
3. `python3 build/features.py`: title, room select (locked rooms refuse), a lesson, UNDO, RESTART, a 3-star win, NEXT,
   a 2-star win, ROOMS, the stars and locks on the room select: 28 lab assertions.
4. `python3 build/coverage.py <room> [moves] [seed] [--undo]`: a walk that seeks every kind of event (pushes, pits,
   keys, locks, orb, slides, gates, blocked moves, undo) played in the lab and compared with `model.py` after every
   move. For new rules, `LEVELS=testlevels python3 build/build.py test.json` builds three test rooms that hold every rule
   together, then `LEVELS=testlevels GAME=test.json python3 build/coverage.py 1`.
5. `python3 build/gallery.py <dir> [first last]`: pictures of the rooms through the real room select; look at them.
6. `node scripts/game.mjs export-web examples/base-games/stone-temple/game.json --out game.zip --check`.

`check` notes that belong to the game as it is: "stakes" (no losing, on purpose: a stuck stone is the failure and
UNDO/RESTART the retry), "progression" and "one playable scene" (all 24 rooms are one data-driven scene; check counts
scenes), and `inspect-presentation`'s "generic-audio" (every sound is the pack's own, played by rules; the finding
looks only at the engine's moment sounds) and "placeholder-ui" for `t-shade` (a see-through shade behind the title,
not a button).

## A second proof: the engine's solver (2026-12-20)

`node scripts/game.mjs solve examples/base-games/stone-temple/game.json examples/base-games/stone-temple/build/solve-plan.json --set lv=3`
searches a room by the game's own rules (not `model.py`) and plays its answer again from a fresh start
(`docs/agents/solve.md`; `moves` and the undo list `H` are left out of a position). Rooms 1, 2, 3, 4, 7, 10, 13, 16,
19 and 22 gave the same fewest moves as `model.py`, each checked. It counts more positions (it also sees the way the
ninja faces and the last move's event values), so large rooms take minutes (room 10: 92,482 positions, 8 minutes here).

The game's undo is hand-built (24 values pushed to `H`); the engine now has `remember`/`undo` actions that do the same
in one step each. Not changed here.

## Checked, and not

- Every room: solvable, fewest moves known (search over all positions), the shortest solution wins in the lab in
  exactly that many moves, two shuffled orders of the same moves fail (`proofs.json`; build `c6c140b3…` of
  `game.json`). In those runs the game's state equalled `model.py`'s after every one of 1668 swipes (556 of the
  solutions, 1112 of the wrong orders). Coverage walks with UNDO on rooms 9, 15, 18, 21, 23 and 24 of the same
  build: 480 more moves (64 of them UNDO), the same; earlier builds: 900 moves on the three test rooms.
- Not played by a person. Sounds and music are chosen by name from the pack; nobody has listened to them. Not tried on a
  phone (only the lab's Chromium). Keyboard: E undoes, R restarts, Esc goes to the rooms, Enter is NEXT; the arrow keys
  do nothing (rules cannot read them).

## Credits

Art and sounds: [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) by Pixel-Boy and AAA, CC0
(`art/LICENSE.txt`). The stones' sunk look, the sunk pillars, the dark stars and the wall colours of worlds 2 and 4
are the pack's pictures darkened or tinted by the builder. The game's code and rules: this project.
