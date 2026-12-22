# Trial report: a fourth base game, Star Hopper (side-view platformer)

Made by a fresh agent from the guides alone (`docs/agents/…`, the three base games' READMEs and builders), without
reading `src/`, `docs/milestones/`, `docs/trials/`, `HANDOFF.md` or `PROJECT-STATE.md`. The work was **interrupted
once by a usage limit** (after level 11's first route attempts) and resumed later from the files on disk;
nothing was lost.

## What I made

`examples/base-games/star-hopper/` — a landscape platformer for phones: Pip the green alien runs and jumps through
**12 short levels in 3 worlds** and beats **King Gloop**. Built by `build/build.py` from level maps (`build/levels.py`),
like the other base games (builder → `game.json`, used art in `art/` with licences, README with a map of the builder,
the places that count levels, enemies and pickups, and how to test).

- **Controls (landscape 1280 x 720):** two arrow buttons for the left thumb, one big jump button for the right thumb;
  a short tap hops (91 px), a long press jumps high (243 px). Arrow keys and Space also work, P pauses. Landscape
  because a side-scroller needs to see ahead (21 cells instead of 12) and both thumbs sit in the bottom corners.
- **Feel:** run 360 px/s reached in 4 frames, "pro" jump feel, coyote 0.1 s, jump buffer 0.12 s, variable height;
  enemies and hazards have an inset hit box; checkpoints and the exit count their whole column (a jump over the flag
  counts); a hurt gives 1.2 s of blinking safety and a push back.
- **Genre basics:** 3 hearts per try; falls/water/lava send you back to the last green flag; coins; 3 stars per level
  with the best kept per level and shown on the level select; levels unlock as they are won; pause (resume, restart,
  sound on/off kept, levels); a win screen (stars, coins, best; NEXT / REPLAY / LEVELS) and an "OUT OF HEARTS" screen
  (TRY AGAIN / LEVELS); a title, a level select and an ending scene. Every level shows its name and goal for 3 s and
  a sign with a one-line tip where something new appears.

| World (what it adds) | Levels | Enemies | Hazards and mechanics |
|---|---|---|---|
| 1 Clover Hills (grass) | 1-1 Hello, Hills · 1-2 Slime Slopes · 1-3 Spring Fling · 1-4 Bridge Run | slimes, blue slimes, flies, bees | gaps, water ponds, springs, squash bounce (higher than a jump: two stars need it), bridges over a lake |
| 2 Sunbaked Dunes (sand) | 2-1 Cactus Spikes · 2-2 Crumble Canyon · 2-3 Drifting Sands · 2-4 Dune Gauntlet | snails, mice (fast), bees | spikes, crumbling bricks, moving platforms and a lift, a heart |
| 3 Frost Fort (snow, then a stone fort) | 3-1 Frozen Steps · 3-2 Lava Moat · 3-3 Key Keep · 3-4 King Gloop | blue slimes, the boss and his slimes | saws on rails, lava with leaping fireballs, platforms over lava, a key and a locked gate, the boss fight |

| Pickup / thing | What it does |
|---|---|
| Coin (26 / 26 / 22 / 16 / 21 / 14 / 18 / 16 / 8 / 14 / 7 / 0 per level) | +1; a squash gives one too |
| Star (3 per level, 36 in all) | the best number per level is kept and shown |
| Heart (2-4, 3-2, 3-3) | +1 heart, at most 3 |
| Key and locked gate (3-3) | the key opens the whole gate |
| Spring, crumbling brick, moving platform, checkpoint, exit flag | see the README |

**King Gloop** (3-4, one hall with two side platforms): walks and hops; land on his head 3 times. After a hit he glows
1.5 s (harmless from above, cannot be hurt) and drops two blue slimes; from the second hit he spits a fireball each
way along the floor every 3 s after a 0.8 s warning (mouth open, orange flash); on his last life also a fan of three
upward. Touching him from the side hurts again and again (no hiding inside him). Beaten: slow motion, he melts, his
slimes and fireballs vanish, the exit flag appears.

**Art pack: `kenney-platformer-redux`** (Kenney's Platformer Pack Redux, CC0) — a complete side-view platformer kit in
flat bright vector cartoon (ground sets for grass, sand, snow and stone, 20+ enemies with walk and dead poses, springs,
spikes, lava, water, keys, locks, flags, coins, stars, HUD hearts and digits, backgrounds). It looks nothing like the
pixel art of the three base games. `prehistoric-platformer` was the other side-view kit but is by the Ninja Adventure
artist (the guide says so) and would look related. Files used: 122 pictures (`examples/base-games/star-hopper/build/used-files.txt`,
copied to `art/` with `LICENSE.txt`). Redux has no sounds, so music and five recorded sounds come from
`prehistoric-platformer`, `medieval-fantasy`, `rpg-battle-system` and `kenney-space-shooter`
(`build/used-sounds.txt`, copied to `art/sound-packs/<pack>/` with each pack's licence); coin, star, squash, spring,
checkpoint and button sounds are the engine's described built-ins. `game.json` is 2.9 MB (the other base games:
2.6–6.7 MB).

## Where I got stuck or lost time (roughly in order)

1. **The tile map's kinds are not documented.** `catalogue.md` gives `tiles.kinds: Record<string, TileKind>` and
   stops; `TileKind` (its `asset`, `autotile`, `tags`, `separate`, `joins`, `style`) appears nowhere in the guides
   (grep of `docs/agents` and `AGENTS-GAMES.md`). I learned it from the JSON of `game.mjs new platform` (a genre
   template) and **deduced the order of the 16 `autotile` pictures** (neighbour bits up 1, right 2, down 4, left 8)
   from the template's asset names. Then whether a kind with no tags is solid (I used a separate tiles object with
   `tags: []` for water and lava pictures, and invisible hazard boxes under the surface). ~30 min, 2 tries.
2. **No tool proves a platformer level.** `autoplay` steers with arrow keys and never jumps (autoplay.md lists
   avoid/seek/goal/buttons, no jump); `explore` replays every candidate from frame zero and is far too slow for
   40-second levels on this machine; `solve` is for grid puzzles. So I wrote a route runner myself
   (`build/prove.py`, ~250 lines: run to x, jump n frames, wait for a moving thing, squash an enemy by predicting
   its meeting time, jump over a saw, cross a fireball's column while riding, a boss loop) and a route per level
   (`build/routes.py`). Tuning 12 routes was **by far the biggest cost: ~5 hours, 3–9 runs per level, 1–6 min per
   run**. On the good side, the runs found real design faults (item 9).
3. **The lab is slow for a closed-loop player.** Every `advance` draws two frames, so a call costs 0.1–0.3 s whatever
   its length (measured: 1 frame 0.18 s, 30 frames 0.27 s; an observation only 5 ms). A bot that looks every 2–4
   frames plays at 1/3–1/10 of real time; I added frame-skipping by predicted distance to make it bearable.
4. **Checkpoints did not register** when the hero jumped or fell over the flag (the `touch` needs the boxes to meet;
   a hero dropping from a ledge sails over a 76-px flag). The symptom was confusing: after a fall the hero came back
   at the level start (or near it), and I first suspected `respawn`. Fix: an invisible zone the height of the level
   at each flag and at the exit. No guide warns about it (`checkpoint` in the catalogue, the platformer genre skill).
   ~30 min.
5. **`openScreen` did not pause the game.** The catalogue says `pause` "When absent: true"; with it absent the hero
   still ran behind the pause screen (lab: `gamePaused` false, x 122 → 418 with ArrowRight held for 60 frames).
   In one change I wrote `pause: true` and added the `pause` action after `openScreen` (and `resume` before leaving);
   that fixed it, so I do not know whether `pause: true` written out alone would have. Found only by
   `build/features.py`; ~15 min.
6. **`setBehavior` on a `patrol`'s `speed` makes the object jump** to another place (King Gloop jumped from x 1187
   to 334 in one step), apparently because the patrol position follows time × speed. I dropped the boss speed-up and
   made later phases harder by attacks instead. Not in the guides. ~25 min.
7. **First-contact `touch` made hazards safe after one hit.** `touch` fires when contact starts, so after the first
   hurt (1.2 s safe) the hero could stand inside the walking boss unharmed, and — found late, from an action picture
   of 2-3 showing the hero standing in a spike pit with hearts to spare — a hero who lands back on spikes during the
   safe time can then stand and walk on them. `phase: "stay"` with `every` (documented in `collision.md`) fixed both;
   the lives recipe's first-contact hurt is a trap for any hazard you can stay on. ~20 min, and one more full proof
   run because it changed every level.
8. **The art library pack has no interface pieces and no sounds.** Redux has no buttons, panels or arrows; the guide
   does not say which packs have UI. I repainted the pack's item boxes into plain button and panel boxes (nine-slice),
   and drew a round button and triangle arrows with Pillow (a sign board turned into an arrow did not read; 2 tries).
   Sounds of the other packs have names like `sounds/7.ogg` (medieval-fantasy) or `sound/23.ogg` (rpg-battle-system),
   so they cannot be chosen by name; `art-library find "" --kind sound` is refused (it needs words), so I read
   `index.json`; music was chosen by name, length and measured loudness only — **never heard**. Picking the pack
   itself was easy: `art-library --view side`, the pack's `preview.png`/`Sample*.png` and `art-library sheet` for
   each folder were exactly what I needed (~15 min). One more thing the guide could say: the "Variable sizes" player
   frames differ in size, so they must be padded to one canvas (bottom-centred) before they animate without jumping.
9. **Level design faults that only playing showed** (each cost a run or two and a change in `levels.py`): a crate
   tower 4 cells high in the main path (a pixel-perfect jump; 1-2), a block right after spikes leaving no take-off
   room, a star no jump arc could reach and spikes on a block top (2-1), a fast mouse pacing just before spikes at the
   start (2-4), bees sitting exactly in the arcs of star jumps (2-4), a saw rail ending at a ledge edge with a gap
   after it (3-1, 3-3), two fireballs on one forced platform ride (3-2, 3-3), a gate of three locked blocks that one
   key opened only one of (3-3), the hero starting under a platform it bonks (boss hall), and the boss level's exit
   appearing right under a star (taking the star would have ended the level). The genre skill's advice ("measure the
   jump in the lab, gaps 70–85 %") was right; I measured a jump table early (README) and still needed the runs.
10. **My own slips the platform made easy to find:** a parameter list (`saws`) in the wrong order for one level, a
    fireball letter that replaced its lava cell, wrong object ids in routes — the lab's refusal with "did you mean"
    and the list of the scene's objects caught the ids at once.
11. **`check` notes that needed thought:** the automatic standard wants all text ≥ 40 px (hard in a 720-px-tall
    landscape design: tips, card names and the goal line stay at 27–36 px, readable in the phone pictures);
    an invisible trigger named "exit zone" was reported as "a door drawn as a plain rect" (renamed); translucent shape
    touch buttons were reported as placeholder UI (replaced by a picture); rules shared by every level warned for
    levels without that thing (the builder now adds a rule only where needed); and "every event uses the engine's
    default built-in sounds" (fair: I then took music and five sounds from the art library).
12. **A careless player was safe in a corner of the boss hall.** The first careless run of 3-4 survived the whole
    120 s pressed against the right wall: King Gloop's patrol turned 60 px before the wall. The patrol now reaches
    the wall (`build/boss.py`, `dist`), and the careless and idle players lose. Only the careless runs found it.
13. **Interrupted by a usage limit** after the first route attempts of 3-3. I resumed later from the files on disk; the build, the proof scripts and the per-level JSON results made it quick to see where I was (~10 min).
14. **Smaller things:** `game.mjs new platform` (useful to learn from) is a portrait game with five levels; the
    check's "LOOK AT THIS PICTURE" is one 20955 × 648 strip for 15 scenes that I had to cut to read; a route is
    sensitive to when the level started (a fixture start vs arriving from the menus), so open-loop jumps near enemies
    had to become waits on the enemy's position; the spring triggers only `from: above`, so the player (and the bot)
    must hop onto it; the export check's picture is a tall phone even for a landscape game (above).

## Which guides helped, which were missing or misleading

- **Helped:** `quick-start.md` (where to begin), `art-library.md` (views, the warning that the Superpowers packs look
  related, `sheet`), `catalogue.md` (behaviors, triggers with `from`/`phase`, actions — nearly everything I needed was
  there), `recipes.md` (platform player, lives, levels, pause), `playtest.md` (JSON lines, input timing, limits),
  `collision.md` (`phase: stay`), `level-design.md` and `genres/platformer.md` (short, right), the base games' builders
  (`stone-temple/build/lib.py` gave me the shape of a builder in minutes).
- **Missing:** `TileKind` (item 1); a way to prove platformer levels (item 2); that `openScreen` may not pause
  (item 5) and that `setBehavior` on a patrol moves it (item 6); that a flag should be a full-height trigger (item 4);
  that a body rides a moving `patrol` platform (it does; I tested it) and that a hidden object is not solid (it is not;
  tested); which art-library packs have UI and named sounds (item 8).
- **Misleading:** the `openScreen` default (item 5); `autoplay.md` presents itself as the ready-made player for action
  games, but it cannot jump.

## Checks and proofs (final build)

All on the final build: `examples/base-games/star-hopper/game.json`, sha256 starting `9c1844d561e92875`
(after the last change, the hazard `phase: "stay"` of item 7; every result below was run again on it).

- **`node scripts/game.mjs check`**: "It runs, and the editor has no warnings." Standard (automatic) 6 of 7: the one
  not met is `text-size` (81 texts under 40 px: tips, card names, goal lines, the win screen's small lines at
  27–36 px; explained in the game's README). Every earlier warning was understood and fixed (item 11).
- **Menus in the lab, `build/features.py`: 23 of 23 passed** (`build/features.json`): opens on the title; PLAY → level
  select; only 1-1 open at first; a locked card does nothing; II pauses (hero x 122 → 122 with the right arrow held
  60 frames); RESUME goes on (→ 418); RESTART; the flag opens the win screen; the run's stars kept as 1-1's best;
  winning 1-1 unlocks 1-2 (1-3 still locked); the win screen and the 1-1 card show 3 stars; NEXT and LEVELS; three
  falls open the fail screen; TRY AGAIN restarts with 3 hearts; SOUND off and on, kept.
- **Touch controls in the lab, `build/touch.py`: 4 of 4 passed** (`build/touch.json`; synthetic pointer events, two
  fingers): holding the right arrow runs 227 px in 40 frames, the left arrow back 167 px in 30; a tap on jump rises
  91 px, a long press 243 px (the same as Space); one finger on the right arrow while another presses jump makes a
  running jump. The routes themselves use the arrow keys and Space (the same `walker`/`jumper`).
- **Every level, `build/prove.py`** (lab, ordinary keys only, a fixture start in scene `l<n>`; the route player knows
  the level; the careless one holds right and does a full jump every 36 frames; the idle one holds right and never
  jumps; 120 game seconds at most). Files: `build/proofs.json`, `build/proofs-careless.json`,
  `build/proofs-careless-after-11.json`.

| Level | Route (knows the level) | Careless (holds right, jumps every 0.6 s) | Idle (holds right, never jumps) |
|---|---|---|---|
| 1-1 Hello, Hills | **won**, 3★, 3♥ left, 16 coins, 22.2 s | lost (17.8 s, x 2029) | not finished in 120 s (x 784, 3♥ left) |
| 1-2 Slime Slopes | **won**, 3★, 3♥ left, 24 coins, 50.1 s | lost (8.6 s, x 984) | lost (5.0 s, x 701) |
| 1-3 Spring Fling | **won**, 3★, 2♥ left, 18 coins, 37.7 s | lost (14.5 s, x 1777) | lost (8.8 s, x 1348) |
| 1-4 Bridge Run | **won**, 3★, 1♥ left, 11 coins, 34.3 s | lost (12.1 s, x 4272) | lost (5.7 s, x 879) |
| 2-1 Cactus Spikes | **won**, 3★, 1♥ left, 19 coins, 34.0 s | lost (9.9 s, x 3363) | lost (4.3 s, x 1504) |
| 2-2 Crumble Canyon | **won**, 3★, 2♥ left, 13 coins, 27.5 s | lost (7.9 s, x 2680) | lost (7.4 s, x 2503) |
| 2-3 Drifting Sands | **won**, 3★, 3♥ left, 20 coins, 51.3 s | lost (5.8 s, x 1015) | lost (4.5 s, x 649) |
| 2-4 Dune Gauntlet | **won**, 3★, 1♥ left, 19 coins, 34.6 s | lost (7.6 s, x 609) | lost (4.7 s, x 613) |
| 3-1 Frozen Steps | **won**, 3★, 1♥ left, 8 coins, 37.9 s | lost (8.2 s, x 2589) | lost (5.9 s, x 810) |
| 3-2 Lava Moat | **won**, 3★, 3♥ left, 13 coins, 46.1 s | lost (8.8 s, x 2118) | lost (5.0 s, x 802) |
| 3-3 Key Keep | **won**, 3★, 2♥ left, 7 coins, 37.8 s | not finished in 120 s (x 2404, 3♥ left) | not finished in 120 s (x 2404, 2♥ left) |
| 3-4 King Gloop | **won**, 3★, 3♥ left, 0 coins, 42.8 s | lost (21.7 s, x 1564) | lost (57.2 s, x 1564) |

  3-3's careless and idle players cannot win (the gate needs the key on the shelf) but do not lose either, so one
  more run follows 3-3's route past the gate (to x 2514) and then plays carelessly: **lost**, all 3 hearts gone at
  the first lava pool between game seconds 21 and 26 (x 2878). So every level is won by its route with all 3 stars,
  and every level is lost by a careless player (3-3 once past the gate). Wall-clock: 1–6 minutes per route run,
  about 42 minutes for the 12 routes and 36 for the 24 weak-player runs (the two sets side by side on 2 cores).
- **`export-web … --out out/star-hopper.zip --check`**: `{"runs": true, "scene": "Title", "errors": [],
  "networkRequests": 0}`, a 5.09 MB zip (`out/` is not committed). Its picture (`trial-evidence/export-check.png`)
  is a tall phone (390 x 844) with the landscape game as a band across the middle: right for this build, but it
  does not show the game the way a phone held sideways would.
- **Pictures I looked at** (all committed): `trial-evidence/check-scenes-1.png` … `-3.png` (the check's 15-scene
  strip cut in three: title, select, all 12 levels, the end: hero visible, text fits, HUD and buttons clear of the
  play area); `trial-evidence/screens-pause-win-fail-select.png` (the pause, win and fail screens and the level select
  with stars and locks after a win); `trial-evidence/action-l3.png`, `action-l7.png`, `action-l10.png` (mid-level
  moments: springs, moving platforms over spikes, fireballs over lava; taken before the hazard fix, and the 2-3 one
  shows the spike fault of item 7); `examples/base-games/star-hopper/maps/l1.png` … `l12.png` (each whole level from its map; I read every one
  while designing and after each change).

## What I could not verify

- Whether a person finds it fun, fair or too hard (no person played it); the routes show every level and every star
  can be done, by a player that knows the level, not that it is learnable.
- A real phone: touch latency, thumb comfort, readability at real size (only the lab's synthetic fingers and its
  phone pictures).
- How the music and sounds sound (chosen by name and loudness).
- That saved stars and unlocked levels survive closing the app (the lab's storage is fresh each session; within one
  session `features.py` shows them kept).
- Runs with the boss are not exactly repeatable: his slimes appear with `scatter` (random); the boss loop in
  `prove.py` decides by what it sees, so it still won each time I ran it.
