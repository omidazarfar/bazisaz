> Trial of 2026-12-20, after the owner's «اوکی» to a new base game in another genre: one fresh agent, only the guides and the first base game, no engine source or project history, in a separate copy of main (33f8e88), made a second base game from nothing: Stone Temple, a 24-room grid puzzle. It was stopped once by the account's usage limit and resumed. The game is in `examples/base-games/stone-temple/` on this branch; its pictures and evidence are in `trial-evidence/` here. Left out: the 4.6 MB web export and its working folders.

# Trial report: a second base game, Stone Temple (grid puzzle)

Made 2026-12-20 by a fresh agent from the guides alone (quick-start, genre puzzle, base-games, cli, game-design,
level-design, workflow, playtest, exploration, autoplay, start-here, the long AGENTS-GAMES.md, and the catalogue for
the blocks used). Engine source, `docs/milestones/`, `docs/trials/`, HANDOFF and PROJECT-STATE were not read. The
engine and the shared scripts were not changed.

## What I made

`examples/base-games/stone-temple/`: **Stone Temple**, a portrait grid puzzle in the Ninja Adventure pixel style. A
young ninja (the pack's NinjaGreen) walks 24 temple rooms, one cell per swipe (or a tap on the on-screen arrows), to
reach the stairs of each.

- **Rules:** stones are pushed, never pulled; every plate pressed (by a stone, or by the ninja while he stands there)
  opens the gates, which do not shut on something in them; a stone pushed into a pit fills it; keys open locks;
  whoever stops on ice slides on until stopped (plain floor stops a slide); one-way tiles are crossed only the way they
  point, by the ninja and by stones; walking into the orb swaps orange and blue pillars (you cannot climb a raised one;
  one that rises under you lifts you, and a stone on it cannot be moved). Full text: the game's README, "The rules".
- **Four worlds of six rooms** (Sandstone Court, Sunken Halls, Frost Shrine, Shadow Sanctum), each with its own
  floor, walls, stairs colour and music; a new idea every few rooms, then mixed; the last room uses all of them.
- **Around the puzzle:** a moves counter; the fewest moves shown with a star; UNDO (any number of moves; E on a
  keyboard), RESTART (R), a room select with the rooms opening as the one before is cleared and the stars of each
  (kept on the phone), a win screen (three stars at the fewest moves the room allows, two up to `par + ceil(par/3) + 1`,
  one otherwise; best moves), NEXT ROOM, a title, an end screen after room 24 with the star total. Eight lessons (nine
  cards: walking, pushing, UNDO, plates, pits, keys, ice, one-way tiles, the orb) the first time each idea appears, next to
  the thing they are about; a one-line tip under every room name.
- **Feedback:** a step sound, a knock when blocked, a scrape and a dust puff (the pack's smoke) for a push, a thud,
  a shake and a puff when a stone sinks, a coin and +KEY for a key, a chime and "GATE OPEN" with a ring at each gate, a
  whoosh for slides, a clank and a small shake for the orb, a sparkle over the stairs, a jingle, a burst and the
  ninja's arms-up pose for a cleared room, popping stars.

How it is built: one data-driven `play` scene for all rooms. The terrain is kept in values `T.1`…`T.90` (indexed as
`T[n]`), the stones and keys in `O.*`/`K.*` and `bp.k`/`kp.k`; a move is a chain of functions (`called` rules with
sub-rules, `repeat` for slides) that changes the values, then `render` glides pooled objects to where the values say.
UNDO keeps 24 values per move in a list and rebuilds the cells. The same rules are written in Python
(`build/model.py`); a breadth-first search there gives each room's fewest moves, and lab runs compare the game with
the model after every swipe.

### The rooms

| Room | Name | New idea | Fewest moves | How proven |
|---|---|---|---|---|
| 1 | The Antechamber | walking | 12 | BFS (13 positions) + lab replay |
| 2 | A Stone in the Way | pushing, UNDO | 10 | BFS (45) + lab |
| 3 | Mind the Corners | order of pushes | 15 | BFS (390) + lab |
| 4 | The Heavy Plate | plate and gate | 18 | BFS (1 561) + lab |
| 5 | Two Plates | two plates | 24 | BFS (9 324) + lab |
| 6 | The Sun Court | three stones, two plates | 33 | BFS (27 143) + lab |
| 7 | The Pit | pits | 17 | BFS (624) + lab |
| 8 | Bridge or Plate | pit or plate | 25 | BFS (15 642) + lab |
| 9 | Sinkholes | which pits to fill | 27 | BFS (5 751) + lab |
| 10 | The Key | key and lock | 20 | BFS (3 124) + lab |
| 11 | Keys Beyond the Pits | keys and pits | 28 | BFS (1 327) + lab |
| 12 | Hall of Locks | pits, plate, key | 36 | BFS (13 118) + lab |
| 13 | Slippery Floor | ice | 11 | BFS (21) + lab |
| 14 | A Stone to Stop On | a stone as a stop on ice | 14 | BFS (105) + lab |
| 15 | Sliding Stones | stones slide onto plates | 22 | BFS (10 862) + lab |
| 16 | One-Way Tiles | one-way tiles | 13 | BFS (48) + lab |
| 17 | The Arrow Hall | stones and a one-way tile | 29 | BFS (10 116) + lab |
| 18 | Frozen Hall | ice, stone, plate | 26 | BFS (721) + lab |
| 19 | The Orb | orb and pillars | 16 | BFS (92) + lab |
| 20 | Raised Stones | a stone on a raised pillar | 23 | BFS (2 006) + lab |
| 21 | Twin Orbs | two orbs, stones, plates | 38 | BFS (32 758) + lab |
| 22 | Orbs on the Ice | pillars as stops on ice | 14 | BFS (58) + lab |
| 23 | The Inner Shrine | pits, key, plate, orb | 40 | BFS (17 902) + lab |
| 24 | The Heart of the Temple | everything | 45 | BFS (56 654) + lab |

"BFS (n)": `model.py` searched all n positions the room can reach, so the number is the true minimum *under the
model's rules*. "lab": `build/prove.py` swiped that shortest solution in the official lab (`playtest --script`, fresh
start of the room, lessons passed with a tap): the game said won after exactly that many moves, its counter showed
the same, and its state equalled the model's after every move. Two shuffled orders of the same moves per room were
swiped as well: none won (48 of 48). Dead-end share and random-swipe win rate of each room are in the game's README:
from room 4 on, random swipes (three times the fewest moves) win at most 0.4% of 1000 tries except the two intro rooms
13 (5.0%) and 16 (5.8%); rooms 1 and 2 (9.4%, 7.2%) are the 2-minute teaching start.

Files: `build/build.py` (writes `game.json`; reads `pictures.py`, `play.py`, `menus.py`), `levels.py` (rooms),
`model.py` (rules + search), `art.py` (room pictures), `lib.py`, `solutions.json`, `proofs.json`, `analysis.json`,
the test tools `prove.py`, `features.py`, `labtest.py`, `coverage.py`, `testlevels.py`, `gallery.py`, the design tools
`design.py`, `analyse_all.py`, `copy_art.py`, and `art/` (43 pack files in the pack's folders, with `LICENSE.txt`).
The README has the map of the builder and the places that count rooms and kinds of cell.

## Where I got stuck or lost time

In order of cost. "Attempts" are build/test cycles for that point.

1. **Designing 22 good puzzles (by far the largest cost).** `level-design.md` is about platformers (gaps, jumps,
   checkpoints); `genres/puzzle.md` has 16 lines (good principles: one idea at a time, a wrong order must fail, prove
   par) but no method: nothing on dead ends, on measuring that random moves do not solve a room, on rooms that only
   look hard. My first hand designs were either trivial (a "two stones" room solved without a push) or unsolvable
   (about 8 attempts for rooms 2–3). I then wrote tools: a hill climb over a hand-made layout (moves things and
   mirrored walls to lengthen the shortest solution and raise dead ends while the room's idea stays in the solution),
   `simplify` (removes every pillar, arrow, ice cell or wall the puzzle does not need: the first generated rooms were
   cluttered with 10–14 pillars or arrows), `tidy` (walls off what nothing reaches), and a random sampler for ice
   rooms. Then about 40 search runs over several batches (some templates were invalid: the stairs on the board's edge,
   too many positions for the search limit, the stairs reachable around the lock), and hand edits. Whether the rooms
   are fun is not known: nobody has played them.
2. **Proving "fewest moves" with the platform's tools: not possible; a second copy of the rules.** puzzle.md says
   "No general solver is provided; prove the solutions you claim." `explore` (exploration.md) is a heuristic beam
   search that replays every candidate from frame zero, without merging equal positions. I gave it room 1 (12 moves,
   13 positions; four swipes and an "open the room" action, `test-results/explore/room1.json`, copied to
   `trial-evidence/`): it stopped at its 180 s wall-clock maximum after 122 executions with no witness (best path 7
   actions). So the minimum comes from my Python BFS, and the lab proves the solution and that the game follows the
   model (1668 swipes in the proofs, 480 more in coverage walks, all equal). The rules now exist twice (`model.py` and
   the rules in `play.py`); the README lists both places, but a future change to one alone would silently break the
   proofs. A solver for declared grid rules, or explore with position merging and snapshots, would remove this.
3. **No undo in the engine; the genre guide offers only "restartScene as undo-by-retry".** I built it: 24 values
   pushed to a list before each move, popped and the cells rebuilt on UNDO. It worked first time (checked by more than
   100 undos in lab walks), but it took a design pass and is the kind of piece a recipe should give.
4. **Keyboard arrows cannot be read by rules.** `padButton` does not fire for the arrow keys (probe: `pad` stayed 0
   after ArrowRight/ArrowUp), and `tapObject.key` offers only Escape, KeyP, Enter, Space, KeyE, KeyR, KeyM and
   Digit1–3. A grid game on the web has no arrow keys. Work-around: swipes and the on-screen pad; E undoes, R
   restarts, Esc opens the rooms, Enter is NEXT. 1 probe. Not fixed.
5. **Indexed values: a guide/validator mismatch.** AGENTS-GAMES.md says `lvl[pick]` works in "list actions' into";
   `check` refused `listGet … into "T[i]"` ("not one of the game's values"). Work-around: `listGet` into `t`, then
   `setVariable T[i] = t`. 1 attempt. Everything else about indexed values, `call`/`called`, `repeat` and lists worked
   as documented (3 small probe games first; `in1` is a global value, so a nested call overwrites it).
6. **At most 8 tutorials in a scene, not in the guides.** With all rooms in one scene, the ninth lesson made the
   game not run ("has 9 tutorials; a scene can have 8"). I joined two lessons into one with two cards. 1 attempt.
7. **Object pools and generated rules, because some fields take only numbers.** `ValueCheck.where.value` is a
   number, so "the lock whose cell is c" cannot be chosen by a value; `glide.seconds` is a number (only `tween` takes an
   Amount), so a slide's time cannot follow its length (two fixed durations instead). Result: pools of objects
   (6 stones, 3 keys, 3 locks, 3 gates, 4 plates, 16 pillars, 2 orbs) and one generated sub-rule per pooled object;
   `render` alone has about 60 sub-rules, and the game has 443 values. It works, but it is verbose for an editor user
   and a room cannot have more than the pool (the build checks it).
8. **check and design_review count levels as scenes.** For a data-driven 24-room scene, check's standard still says
   "progression: add waves or levels" and "one playable scene"; design_review says "one-unchanging-situation" and
   "no-retry" (the end screen's ROOMS button goes to the room select). "stakes" asks for a way to lose; a puzzle with
   UNDO has none on purpose. The plan in `meta.design` (written by the builder) explains them; they stay.
9. **inspect-presentation's findings did not fit.** "generic-audio: every event uses the engine's default built-in
   sounds" although every sound is the pack's own, played by rules (it seems to look only at engine-moment sounds), and
   "placeholder-ui" for a see-through shade behind the title. Left as they are; noted in the README.
10. **Lab timing that cost re-runs.** Scripted swipes in lesson rooms were taken by the lesson card (fresh storage in
    each lab run): 3 rooms "not proved" until the scripts tapped Continue first (playtest.md does say storage is fresh).
    In my picture script, a tap 50 frames after a scene change was swallowed (the fade plus the 0.35 s entry grace; the
    fade's length is not in the guide), and a tap on a card that has not been up 0.6 s is ignored: rooms were skipped
    in the pictures (3 attempts).
11. **Small things.** The `variable` trigger needs `op` and `value` (my mistake; check's message was clear). A sliced
    image's `frameBy` did not seem to switch (room buttons looked the same locked and open), so I used a second object
    over the locked ones; not investigated further. The Theme Wood panel needs a slice of 6 source pixels (24 at 4x) or
    its inner border stretches (seen in a picture, 1 fix). A swipe also fires the `tap` trigger (probe). check flags text
    under 23 px only a few at a time (two rounds).
12. **Time lost to the usage-limit stop** in the middle of the session (while starting the World 1 designs): a pause
    and a restart from my notes, not a platform gap.

## Guides: what helped, what was missing or misleading

- **Helped:** quick-start and cli (the loop and every command), base-games (what a base game folder must hold),
  the catalogue (every field I used was there and right, apart from point 5), AGENTS-GAMES.md §3 (indexed values,
  functions, lists, screens), playtest.md (script mode, swipes, assertions; precise and correct), the village-survivors
  builder (how pixel art is cut, scaled and embedded).
- **Missing:** a grid-puzzle recipe (state in values, a move function, undo, a level list in one scene); puzzle level
  design (dead ends, par, random-solve checks, teach-test-twist with puzzle examples); the 8-tutorial limit; how long a
  scene change takes before taps count; any way to read arrow keys.
- **Misleading:** "list actions' into" for indexed names (refused by check); puzzle.md's engine features (`step`,
  `slideAll`, `settle`, `swap`) suggest a grid game is built from them, but `step` has no undo, ice, pits or keys,
  so a real puzzle game needs the value-and-function approach; level-design.md's checks are for platformers.

## Checks and results

- `node scripts/game.mjs check examples/base-games/stone-temple/game.json`: "It runs, and the editor has no warnings";
  standard 5 of 7 (stakes and progression: see point 8); quality note "one playable scene" (point 8).
- Proofs of every room: `examples/base-games/stone-temple/build/proofs.json` (24 of 24 proved, 48 of 48 wrong orders
  failed; `game.json` sha256 `c6c140b30530b137…`, the committed build).
- Menus and buttons: `build/features.py`, 28 lab assertions passed: locked room refused, room 1 opens, lesson card,
  2 moves then UNDO (moves 1, ninja one cell back), RESTART (moves 0), the shortest solution gives 3 stars, best 12,
  room 2 opened; NEXT goes to room 2 with 0 moves; 4 extra moves give 2 stars; ROOMS shows 3 and 2 stars, room 3 open,
  room 4 locked.
- Rules equal to the model: every proof swipe (1668), coverage walks with UNDO on rooms 9, 15, 18, 21, 23, 24 (480
  moves, 64 undos), and 900 moves on three test rooms that hold every rule together (`build/testlevels.py`).
- Export: `node scripts/game.mjs export-web examples/base-games/stone-temple/game.json --out out/stone-temple.zip
  --check` → runs, scene Title, no page errors, no network requests; `out/stone-temple.zip` (4.6 MB, music is most of
  it), picture `out/stone-temple-check.png`.
- The builder rebuilds `game.json` byte for byte from `art/` alone (checked against a build from the full pack).
- Pictures (all in `trial-evidence/`): every room as the game draws it `room-01.png`…`room-24.png` and one sheet per
  world `world-1.png`…`world-4.png`; title, room select, play and end on a tall phone `menus-tall-phone.png`; the
  feature run (room select, two win screens, stars on the room select) `features-obs-*.png`; the exported page
  `export-check.png`; the explore request and result `room1.json`, `room1-result.json`.
- My look at the pictures: readable at phone size (80 px cells, 5x pixel art, the ninja, stones, plates, gates,
  keys, locks, pillars and orbs are distinct; the room fills the width); text 23 px or more except the Press Start 2P
  labels, which check accepts. In my eyes close to the first base game's finish (same pack, same panels), with less
  motion: the rooms are still pictures and only the ninja, the stones and the sparkle move.

## What I could not verify

- Whether it is fun, whether the difficulty rises evenly, whether the generated rooms read as designed rooms or as
  noise to a person, whether the lessons are enough (no person played it).
- How the sounds and music sound (chosen by file name; nobody listened). Phone feel of swipes (lab Chromium only;
  no device), and an iPhone or a weak phone.
- That saved progress (stars, open rooms) survives closing the app: `saved: true` values were checked only within
  one lab session (the lab starts each session with fresh storage).
- The fewest moves are minimal under `model.py`'s rules; they equal the game's rules on every move tested, but no tool
  checks the two copies of the rules against each other in general.
