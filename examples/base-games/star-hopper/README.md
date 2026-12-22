# Star Hopper — the fourth base game (side-view platformer)

Pip, a little green alien, runs and jumps through twelve short levels in three worlds, squashing slimes, riding
platforms over lava and finding the three stars hidden in every level; King Gloop, a horned purple blob, waits at the
end. Landscape, played with touch: two arrow buttons for the left thumb, a big jump button for the right thumb (a short
tap hops, a long press jumps high, a second press in the air jumps again). Made 2026-12-21/22 by a trial agent from
the guides alone (its report: `docs/trials/2026-12-21-star-hopper/TRIAL-REPORT.md`).

**Double jump (the owner, 2026-12-22, after playing):** with one jump "it jumps only once, not twice like other
games, and some walls are too high". The hero now has `maxJumps` 2 (`build/play.py`); measured: a tap rises 1.5
cells, two taps 2.9, a held jump 4, held then tapped 5.3, two held 7.8. The levels were not changed. The trial's route
proofs (one jump) still prove every level can be finished: a press in the air that was a buffered jump before is a
double jump now, but a player can always press after landing instead, so the double jump only adds ways. (A shorter
hop cut, `cut` 0.6, was tried: two taps then reach 4 cells, but the trial's routes for 1-3, 1-4 and 2-1 failed with it,
so it stays 0.45.) Careless players on the double-jump build: `build/proofs-careless-double.json` (below).

**Why landscape:** a side-scroller needs to see ahead; 1280 x 720 shows 21 cells of the level ahead and behind
instead of 12, and both thumbs rest on the bottom corners, away from the hero (the ground under the buttons is
scenery; the hero walks above them).

**Why this art:** Kenney's *Platformer Pack Redux* (`art-library/kenney-platformer-redux`, CC0): a whole side-view
platformer kit (five ground sets, 20+ enemies with their walk/dead poses, springs, spikes, lava, keys and locks,
flags, coins, stars, HUD hearts) in flat, bright vector cartoon, which looks nothing like the 16-pixel *Ninja
Adventure* art of the other three base games. The Superpowers *prehistoric-platformer* pack was the other side-view
choice, but it is by the Ninja Adventure artist and would have looked related. Music and five recorded sounds come
from three other CC0 packs of the art library (Redux has no sound).

| File | What |
|---|---|
| `game.json` | the whole game (open it in Bazisaz; `node scripts/game.mjs check` it; export with `export-web`) |
| `build/build.py` | makes `game.json`: `python3 build/build.py [out.json]` (Pillow, ffmpeg). Reads `levels.py`, `pictures.py`, `boss.py`, `play.py`, `menus.py` |
| `build/levels.py` | **the levels**: one function per level drawing a character map with a few primitives; the legend is at its top; `WORLDS` (name, terrain, background, music, decor) |
| `build/pictures.py` | every picture cut from the pack (terrain autotiles, hero frames, enemies, items, decor, interface) and the sounds and music |
| `build/play.py` | one scene per level, made from its map: objects, HUD, touch controls, the pause / win / fail screens, every rule |
| `build/boss.py` | King Gloop (objects and rules of the last level) |
| `build/menus.py` | the title, the level select, the ending |
| `build/lib.py`, `build/lab.py` | JSON helpers and pack reading; a small driver of the official lab (`game.mjs playtest`, JSON lines) |
| `build/prove.py`, `build/routes.py`, `build/proofs*.json` | plays every level in the lab with ordinary keys along a route (`routes.py`), and a careless and an idle player; results kept |
| `build/features.py`, `build/features.json` | every menu and button in one lab session from the title (23 checks) |
| `build/touch.py`, `build/touch.json` | the on-screen arrows and jump button pressed with synthetic fingers (4 checks) |
| `build/mapview.py`, `maps/l<n>.png` | a picture of each whole level from its map (half size), for reading and checking a level at a glance |
| `build/copy_art.py`, `build/used-files.txt`, `build/used-sounds.txt` | copies the files the last build read into `art/` |
| `build/exp.py` | the first experiment (hero feel, tiles, moving platform, stomp, spring); not part of the game |
| `art/` | only the used files of Kenney's Platformer Pack Redux, in its folders, with its licence; `art/sound-packs/<pack>/` the used sounds with their packs' licences |

## What is in it

Every level: three hearts per try, coins, three stars, one or more green checkpoint flags, the yellow exit flag. The
level card keeps the best number of stars (and the best coins in `bc.<n>`); winning a level opens the next.

| World (new in it) | Level | Size (cells) | Coins | Enemies | Mechanics | Hazards |
|---|---|---|---|---|---|---|
| 1 Clover Hills (jumping, squashing, springs, flies, bees) | 1-1 Hello, Hills | 112 x 12 | 26 | 2 slime | 1 checkpoint | water |
| | 1-2 Slime Slopes | 122 x 12 | 26 | 6 slime, 3 blue slime | 2 checkpoints (squash bounce reaches two stars) | |
| | 1-3 Spring Fling | 118 x 18 (camera climbs) | 22 | 4 slime, 3 fly | 5 springs, 2 checkpoints | |
| | 1-4 Bridge Run | 126 x 12 | 16 | 5 slime, 2 blue slime, 3 fly, 2 bee | bridges with gaps, 2 springs, 2 checkpoints | water |
| 2 Sunbaked Dunes (spikes, crumbling bricks, moving platforms) | 2-1 Cactus Spikes | 124 x 12 | 21 | 5 snail | 2 checkpoints | 8 rows of spikes |
| | 2-2 Crumble Canyon | 126 x 12 | 14 | 1 snail, 5 mouse | 33 crumbling bricks, 2 checkpoints | 2 rows of spikes |
| | 2-3 Drifting Sands | 124 x 14 | 18 | 3 snail, 1 mouse, 3 bee | 6 moving platforms (one a lift), 3 checkpoints | 2 rows of spikes |
| | 2-4 Dune Gauntlet | 130 x 12 | 16 | 2 snail, 3 mouse, 2 bee | 15 crumbling bricks, 2 moving platforms, 1 heart, 3 checkpoints | 5 rows of spikes |
| 3 Frost Fort (saws, lava and fireballs, key and gate, the boss) | 3-1 Frozen Steps | 126 x 14 | 8 | 2 blue slime | 2 springs, 2 checkpoints | 7 saws on rails |
| | 3-2 Lava Moat (inside the fort) | 126 x 12 | 14 | 4 blue slime | 2 moving platforms, 1 heart, 3 checkpoints | lava, 6 fireballs |
| | 3-3 Key Keep | 124 x 16 | 7 | 5 blue slime | a spring to the shelf, 1 key, a locked gate, 2 moving platforms, 1 heart, 3 checkpoints | lava, 2 fireballs, 4 saws |
| | 3-4 King Gloop | 28 x 12 (one hall) | 0 | King Gloop + the slimes he drops | two side platforms | his fireballs |

| Enemy | Moves | Squash? | Speed |
|---|---|---|---|
| Slime (green) | walks its floor, turns at walls, edges and spikes | yes | 80 px/s |
| Blue slime | same | yes | 150 |
| Snail | same | yes | 45 |
| Mouse | same | yes | 210 |
| Fly | up and down (`fly` cells) | yes | 100 |
| Bee | right and back (`bee` cells) | yes | 120 |
| Saw | on a rail (`saws`), spins | no: a hazard | 60–150 |
| Fireball | leaps out of lava and falls back (`fires` cells) | no | 260 |
| King Gloop | walks the hall hopping; 3 hits; after a hit glows 1.5 s and drops two blue slimes; from the 2nd hit spits a fireball each way along the floor every 3 s after a 0.8 s warning (mouth open, orange flash); with 1 life left also a fan of three upward | land on his head | 120 |

| Thing | What it does |
|---|---|
| Coin | +1 coin (a squash gives a coin too) |
| Star | three per level; the best count is kept per level; the select screen shows it; `{tst}` of 36 on the title |
| Heart | +1 heart (at most 3) |
| Key / locked gate | the key opens the whole gate (every locked block) at once; touching it without the key says "LOCKED: find the key" |
| Spring | landing on it throws Pip up 7.8 cells |
| Crumbling brick | cracks when touched, falls 0.45 s later, comes back 2.5 s after |
| Checkpoint | the green flag's whole column counts (a jump over it too); a fall sends Pip back there |
| Exit flag | its whole column counts: the win screen (stars, coins, best), NEXT / REPLAY / LEVELS |

Losing: an enemy, spikes, a saw or a fireball takes a heart and pushes Pip back (1.2 s safe, blinking); water, lava or a
fall takes a heart and sends Pip back to the last flag. No hearts left: the "OUT OF HEARTS" screen, TRY AGAIN restarts
the level with three hearts. II (or P) pauses: RESUME, RESTART, SOUND on/off (kept on the phone), LEVELS.

The hero: run 360 px/s (full speed in 4 frames), jump 1080 px/s with the "pro" feel, coyote time 0.1 s, jump buffer
0.12 s, variable height (cut 0.45). Measured in the lab (`build/prove.py`'s routes rely on it):

| Jump button held (frames) | 3 | 8 | 12 | 16 | 20 | 25 | 30+ |
|---|---|---|---|---|---|---|---|
| height (px; a cell is 60) | 91 | 148 | 184 | 211 | 229 | 239 | 243 |
| length at full run (px) | 210 | 252 | 276 | 300 | 318 | 324 | 342 |

Level rules of thumb used (`levels.py` docstring): rises up to 3 cells, gaps up to 4 (5 is hard), never a platform
right over a take-off (Pip bonks it), never a hazard's rail running to the edge of a ledge with a gap after it.

## Map of the builder (read `docs/agents/base-games.md` first)

| What | Where |
|---|---|
| A level's layout | `levels.py`: `l<n>()` (a `Map` and primitives `ground`, `gap`, `pond`, `fill`, `plat`, `row`, `coins`, `arc`, `put`); `moves`, `saws`, `fires`, `tips`, `fly`, `bee`, `goal`, `failtip`, `fort`, `boss`, `music` |
| The order of the levels | `levels.py` `LEVELS` (the scene ids `l1`..`l12` follow it) |
| A world's look and sound | `levels.py` `WORLDS` / `FORT`; terrain sets and backgrounds in `pictures.py` (`TERRAIN`, `BG`, `MUSIC`) |
| How a map letter becomes objects | `play.py` `level_scene` (one block per letter) |
| Enemies | `play.py` `ENEMY` (letter → pictures, size, speed, squashed picture, kind); pictures in `pictures.py` (`E_*`) |
| HUD, touch controls, screens | `play.py` `hud`, `screen_panel` |
| Rules (pickups, squash, hurt, fall, lose, springs, bricks, flags, exit, buttons) | `play.py` `level_rules` (a rule is only added when the level has the thing) |
| The boss | `boss.py` (`boss_objects`, `boss_rules`) |
| Title, select, ending | `menus.py` |
| Values | `build.py`: saved `unl`, `snd`, `st.<n>`, `bc.<n>`; per try `hp`, `hurt`, `dead`, `won` (0 playing, 1 won, 2 lost), `coins`, `sn`, `key`, `opened`, `bst`, `tst`, `bhp` |

**Places that count the levels** (change all when adding one): `LEVELS`; `menus.py` (four cards a row, three rows:
`n = (w - 1) * 4 + i + 1`; a 13th level needs a fourth row or a fifth column, and the "/ 36" texts follow `3 * NL`);
the level names "W-L" computed from `n` (`(n - 1) // 4 + 1`) in `play.py` and `menus.py`; `play.py` `nxt` (the last
level goes to `end`); the boss card colour (`boss` flag); `routes.py` (a route per level) and `features.py` (1-1 and
1-2 are the ones played there).

**Places that count the enemies** (adding a kind): a letter in `ENEMY` (`play.py`) with pictures in `pictures.py`
(`enemy(...)`, flipped to face right is not needed: `flip` mirrors), the legend in `levels.py`, `mapview.py` (`one`).
A squashable kind gets its squash prefab from `ENEMY` automatically.

**Places that count the pickups/mechanics** (adding one): a letter in the legend, a block in `level_scene`, a rule
in `level_rules` (and its entry in `has` there, so levels without it get no rule), `mapview.py`.

**Lists read in order:** `moves`, `saws`, `fires` and `tips` follow the letters left to right (top to bottom in one
column). A wrong order silently gives a saw the wrong rail (it happened once; check `maps/l<n>.png`).

## How to test it

Fast: the route player (`docs/agents/route.md`): `node scripts/game.mjs route examples/base-games/star-hopper/game.json
examples/base-games/star-hopper/build/routes/1-1.json` plays 1-1 in seconds (`build/routes/` keeps routes in its
format; the other eleven are still only in `build/routes.py` for `build/prove.py`, which plays through the lab and
takes minutes a level).

1. `python3 build/build.py` (`PK=<art-library>/kenney-platformer-redux/ SK=<art-library>/` reads the packs
   themselves; then `python3 build/copy_art.py`), then `node scripts/game.mjs check examples/base-games/star-hopper/game.json`:
   "It runs, and the editor has no warnings".
2. `python3 build/features.py`: 23 lab checks of every menu and button from the title (about 4 minutes here);
   `python3 build/touch.py`: the three touch buttons with synthetic fingers (run both ways, low and high jump, a
   running jump with two fingers; `build/touch.json`).
3. `python3 build/prove.py <n> [-v]`: the route of level n in the lab (a fixture start in scene `l<n>`), with ordinary
   keys; `all` runs every route and writes `build/proofs.json`; `all --careless --idle` the two weak players
   (`build/proofs-careless.json`, both players per level); `11 --careless-after 2700` follows 3-3's route past the
   locked gate, then plays carelessly (`build/proofs-careless-after-11.json`). A route is a list of steps in hero
   x positions (the docstring of `prove.py` lists them: run to, jump for n frames, wait for a moving thing, squash
   an enemy, jump over a saw, cross a fireball's column on a platform, the boss loop).
4. `python3 build/mapview.py` redraws `maps/`.
5. `node scripts/game.mjs export-web examples/base-games/star-hopper/game.json --out game.zip --check`.

`check` notes that belong to the game as it is: the automatic standard asks for text of at least 40 px everywhere;
here the secondary lines (tips, card names, the goal line) are 27–36 px on a 1280 x 720 landscape design, which the
phone pictures show readable; titles, buttons and the HUD are 40+.

## Checked, and not

On the final build (`game.json` sha256 starting `9c1844d561e92875`), all in the lab with ordinary keys:

- **Every level won by its route with all 3 stars** (hearts left 1–3; 22–51 game seconds a level; `build/proofs.json`;
  with one jump, before the double jump, which only adds ways).
- **With the double jump** (route player, `build/proofs-careless-double.json`): a careless tapper (right held, two
  short taps every 1.2 s) and a careless double-jumper (right held, a full double jump every 2.3 s) lose 20 of the 24
  runs, and two never finish (the tapper in 1-3 until time runs out, the double-jumper at 3-3's gate); the
  double-jumper finishes 1-4 and the tapper 2-2, each lost by the other. The double jump made the game kinder, as the owner asked.
- **A careless player** (holds right, a full jump every 0.6 s) **loses every level** in 6–22 s, except 3-3, where it
  never gets the key and waits at the gate; following 3-3's route past the gate and then playing carelessly loses all
  three hearts at the first lava pool (game seconds 21–26). **An idle player** (holds right, never jumps) loses every
  level but 1-1 (stuck at the first step) and 3-3 (stuck at the gate) (`build/proofs-careless*.json`).
- 23 of 23 menu checks (`build/features.json`): unlocking, best stars, pause/resume/restart, win, fail and retry,
  sound kept.
- 4 of 4 touch-control checks (`build/touch.json`): the arrows run 227 px and 167 px in 40 and 30 frames, a tap on
  jump rises 91 px and a long press 243 px (the same as the keys), and a second finger jumps while the first runs.
- `check`: it runs, no editor warnings, standard 6 of 7 (the text size note above); `export-web --check`: runs, no
  errors, no network requests.

Not checked: whether a person finds it fun or fair, a real phone, how the sounds and music sound (chosen by name and
loudness, never heard), that saved stars survive closing the app (the lab's storage is fresh each session).

## Credits

Pictures: [Platformer Pack Redux](https://kenney.nl/assets/platformer-pack-redux) by Kenney, CC0 (`art/LICENSE.txt`).
Music and sounds: *Prehistoric Platformer*, *Medieval Fantasy* and *RPG Battle System* (Superpowers asset packs) and
Kenney's *Space Shooter* bonus sounds, all CC0 (`art/sound-packs/*/LICENSE.txt`). The plain boxes of buttons and
panels, the white button discs and the triangle arrows are the builder's (the pack has no interface pieces); the
crack on the crumbling brick is drawn over the pack's brick. The game's rules and code: this project.
