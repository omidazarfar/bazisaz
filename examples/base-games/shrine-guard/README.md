# Shrine Guard — the third base game (tower defense)

Monsters walk a road to a mountain shrine; the player builds defenders on the stone pads beside the road, paid with
the coins of their kills, and upgrades or sells them. A monster that reaches the shrine takes lives (bosses take
10 or 15); no lives left and the shrine falls. Three maps, unlocked one by one, stars by the lives kept. Portrait,
played with taps. Made 2026-12-20 by a trial agent from the guides alone.

**Made before four blocks existed** (added from its trial's gaps; read_guide `genre-tower-defense`): the action
`gameSpeed` (here 2x is a value `spd` threaded through every speed and timer), `shoot` `range` and `aimAt` "first"
(here each defender is two objects, a picture and an invisible range circle, and aims at the nearest foe), `route`
`start` "nearest" (here road copies per segment for the King Slime's children) and `barMaxOf` (here foe life is baked
into prefabs per map). The game works as it is; a new tower defense, or a deep change to this one, should use them.

| File | What |
|---|---|
| `game.json` | the whole game (open it in Bazisaz; `node scripts/game.mjs check` it; export with `export-web`) |
| `build/build.py` | makes `game.json`: `python3 build/build.py [out.json]` (Pillow and ffmpeg). Reads `data.py`, `pictures.py`, `play.py`, `menus.py` |
| `build/data.py` | **every number of the game**: defenders, foes, maps (roads, pads), waves, stars, the news lines |
| `build/maps.py` | the map pictures (grass and road autotile, scenery), `check_map`; `python3 build/maps.py` prints each map in letters and its problems |
| `build/pictures.py`, `art.py`, `lib.py` | every picture and sound cut from the pack; reading the pack; JSON helpers |
| `build/play.py` | one play scene per map: objects, prefabs, rules (waves, foes, defenders, building, panels, screens) |
| `build/menus.py` | the title and the map select |
| `build/lab.py` | a small driver of the official lab (`game.mjs playtest`, JSON lines) |
| `build/bot.py` | a scripted player: builds by a plan with ordinary taps, plays a map to the end (`PLANS`) |
| `build/suite.py`, `build/proofs.json` | runs several plans two at a time and keeps their results |
| `build/features.py` | every menu and button in one lab session, 36 checks |
| `build/bosses.py`, `build/phone.py` | a close look at each boss (fixture start at the last wave); a picture of each map mid-wave on a tall phone |
| `docs/trials/2026-12-20-shrine-guard/trial-evidence/` | the pictures looked at (mid-wave, tall phone, bosses, export, every scene) |
| `build/copy_art.py`, `build/used-files.txt` | copies the pack files the last build read into `art/` |
| `art/` | only the used files of the Ninja Adventure pack, in its folders, with its licence |

## What is in it

| Map | Look | Roads | Pads | Waves | Start coins | Foe life | Boss |
|---|---|---|---|---|---|---|---|
| 1 Bamboo Meadow (easy) | green meadow | one, 44 cells | 11 | 8 | 220 | x1.3 | King Slime: splits into 6 slimes where it falls |
| 2 Frost Pass (medium) | snow | two that meet (39, 40 cells) + flyers straight down | 11 | 10 | 240 | x1.0 | Blue Shogun: armour 6, dashes every 8 s |
| 3 Ember Ruins (hard) | burnt ruins | two apart that meet at the end (34, 37 cells) + flyers | 13 | 12 | 340 | x0.85 | Demon Cyclops: armour 5, calls 3 bats every 7 s |

Each map starts with 20 lives; the first wave comes when the player taps START. Between waves a clock counts 12 s
(14 on map 3); CALL NOW sends the next wave at once and pays 1.5 coins for each second left. 2x speeds the whole game
up, II pauses (RESUME, RESTART, MAPS). Stars: 3 for 18+ lives, 2 for 10+, 1 otherwise; the best is kept, and a won
map opens the next.

| Defender | Role | Hits | Cost (build / up / up) | Damage | Every (s) | Range (px) | Extra |
|---|---|---|---|---|---|---|---|
| Archer | long range, quick shots | ground and flyers, physical | 70 / 80 / 140 | 9 / 15 / 26 | 0.8 / 0.7 / 0.55 | 175 / 195 / 220 | |
| Ninja | heavy blows for big foes | ground only, physical | 90 / 110 / 170 | 26 / 44 / 76 | 1.1 / 1.0 / 0.9 | 125 / 135 / 150 | armour counts only 3/4 |
| Monk | slows every ground foe near him | ground only, magic | 80 / 90 / 150 | 3 / 6 / 10 | 1.6 / 1.4 / 1.2 | 120 / 135 / 150 | speed to 55 / 45 / 35 % for 1.8 s |
| Mage | magic blasts on a crowd | ground and flyers, magic | 110 / 130 / 200 | 16 / 28 / 46 | 1.3 / 1.2 / 1.1 | 155 / 165 / 180 | blast radius 62 / 74 / 88 |

Levels look different: level 1 the pack character with a banner on the pad; level 2 the same on a tower from
`TilesetTowers` (archer: stone watchtower, ninja: sand fort, monk: leaf shrine, mage: grey dome); level 3 an elite
character (CamouflageRed, NinjaDark, Master, NinjaMageBlack) on a finer tower, with a banner and a gold glow. A
defender shows its attack pose for a moment when it strikes. Selling gives back 60 % of what was spent on it.

| Foe | Life | Speed | Armour | Coins | Lives | What it asks for | First seen |
|---|---|---|---|---|---|---|---|
| Slime | 46 | 46 | 0 | 4 | 1 | anything | map 1 wave 1 |
| Racoon | 32 | 96 | 0 | 4 | 1 | fast: archers, monks | map 1 wave 3 |
| Spider | 15 | 66 | 0 | 2 | 1 | swarms of 14 to 30: mages | map 1 wave 5 |
| Shellback | 120 | 32 | 8 | 10 | 2 | armour: arrows do 1/4; ninjas, mages | map 2 wave 3 |
| Bat | 40 | 68 | 0 | 6 | 1 | flies straight to the shrine: archers, mages | map 2 wave 4 |
| Spirit | 80 | 42 | 0 | 8 | 1 | heals 16 to every foe within 120 px every 2.4 s: focus it | map 3 wave 2 |
| King Slime | 2500 | 22 | 0 | 80 | 10 | splits into 6 slimes where it falls | map 1 wave 8 |
| Blue Shogun | 2600 | 24 | 6 | 120 | 10 | dashes (x2.6 for 1.3 s) | map 2 wave 10 |
| Demon Cyclops | 5200 | 20 | 5 | 150 | 15 | calls bats | map 3 wave 12 |

Life is multiplied by the map's "foe life". An **elite** (`slime+` in `data.py`, a red outline) has 1.6 times the life
and 1.4 times the coins. The first time a kind (or elites) comes, a line under the WAVE banner says what it is
(`NEWS` in `data.py`). The bar at the bottom shows the next wave: up to three kinds with their numbers.

Waves (number and kind; A and B are the roads, F the flyers):

- Map 1: 6 slime · 10 slime · 6 slime, 5 racoon · 6 racoon, 10 slime · 18 spider, 5 slime · 10 racoon, 8 slime+ ·
  24 spider, 6 racoon+, 6 slime+ · King Slime, 8 slime, 14 spider
- Map 2: 8 slime A · 6 slime B, 6 racoon A · 4 shellback A, 8 slime B · 6 bat, 8 racoon B · 6 shellback B, 18 spider A ·
  8 bat, 8 slime+ A, 10 racoon B · 7 shellback A, 7 shellback B, 22 spider A · 12 racoon+ B, 12 bat, 12 slime+ A ·
  8 shellback+ A, 30 spider B, 10 bat · Blue Shogun A, 6 shellback+ B, 10 bat, 10 racoon+ B
- Map 3: 6 slime A, 6 slime B · 8 racoon A, 2 spirit B, 6 slime B · 4 shellback B, 14 spider A · 6 bat, 2 spirit A,
  8 slime A · 10 racoon B, 5 shellback A, 14 spider B · 3 spirit B, 5 shellback B, 6 bat, 6 slime+ A ·
  24 spider A, 24 spider B, 8 racoon+ A · 5 shellback+ A, 3 spirit A, 5 shellback+ B, 8 bat ·
  14 racoon+ B, 12 slime+ A, 3 spirit B, 8 bat · 8 shellback+ B, 30 spider A, 5 spirit A, 12 bat ·
  16 slime+ A, 16 racoon+ B, 6 shellback+ A, 5 spirit B, 12 bat · Demon Cyclops B, 6 shellback+ A, 4 spirit B, 30 spider A, 10 bat

## The rules (play.py)

- **Building.** A tap on a pad selects it (a light pad, a panel). An empty pad opens the build panel: the first tap on
  a card picks it (its words and its range circle show), the second builds it if the coins allow. A built pad opens
  the upgrade panel (stats now and next, UPGRADE, SELL, its range). The panel sits at the bottom of the map, or at
  its top when the pad is low (centre below y 640). X, Esc or a tap on open ground closes it.
- **A defender** is two prefabs made on the pad: its picture `m{m}-tw{k}{l}` and an invisible round range circle
  `m{m}-rg{k}{l}` (2 x range across). Every `rate / spd` seconds (`eachEvery` on the circle's group) it attacks if the
  circle touches a foe (`walker` for ground-only kinds): `shoot` `aimed` at the nearest, with a homing shot.
  The pad keeps the kind, level and coins spent in its own values `k`, `l`, `s`; both prefabs keep the pad's number `n`.
- **Damage.** A foe's life is its own value `hp` (its bar: `barOf`). Arrows: `max(d - armour, d / 4)`; shuriken:
  `max(d - armour * 0.25, d / 4)`; a mage orb makes a blast whose every foe loses `d` (armour ignored); the monk's
  pulse takes `d` and slows. `hp <= 0`: coins, a puff, gone.
- **Slowing.** A slowed foe keeps the factor in `sf` and the seconds left in `slw`; its `route` speed is multiplied
  by `sf` once, and by `1/sf` when `slw` runs out (a stronger monk does not stack on a slowed foe).
- **Speed (2x).** There is no time scale in the engine: `spd` (1 or 2) multiplies every foe's `route` speed (now
  and at birth), divides every attack, heal, dash and summon interval, the wave clock, the countdown and the slow
  timer, and multiplies shot speeds. Animations and effect lengths do not change.
- **Waves** are data: lists `ST{m}` (seconds into the wave), `SK{m}` (which prefab), `WI{m}`/`WE{m}` (first and last
  entry of each wave), `PK{m}`/`PN{m}` (the preview), `NEWS{m}`/`HASNEWS{m}`. Rule `m{m}-tick` (every 0.05 s) runs the
  wave clock `wt`, spawns, then the countdown `cd`, then checks the win (last wave out, no foe left).
- **Leaks.** A foe touching the shrine (`exit`) takes its `lv` lives (and counts them in `lk.<kind number>`).

## Map of the builder (read `docs/agents/base-games.md` first)

| What | Where |
|---|---|
| Defenders, foes, elites, maps, waves, stars, news lines | `data.py`: `TOWERS`, `SELL`, `FOES`, `ELITE`, `NEWS`, `MAPS`, `STARS` |
| A map's roads, pads, coins, lives, waves | `MAPS[m]`: `paths` (corner points; `F` = flyers), `spots`, `coins`, `lives`, `gap` (countdown), `hpx`, `waves` |
| Map pictures | `maps.py`: `map_picture` (autotile `LAND`, scenery `DECOR` per land), check `check_map` |
| Defender pictures | `pictures.py`: `TOWERPIC` (built from `char` in `TOWERS`, the tower cells `TB`, the banners `FLAG`), attack poses `twa{k}{l}` |
| Foe pictures | `pictures.py`: `FOEFACES` (from `sheet`), `BOSSFR` (from `boss`), faces for the preview `face-{kind}` |
| Shots and effects | `pictures.py` (arrow, shuriken, orb, blast, pulse, heal ring, puff, cut, spark, summon ring) and their prefabs in `play.py` |
| A foe | `play.py` `foe_prefab` (values `hp`, `mhp`, `ar`, `gold`, `lv`, `sf`, `slw`, `init`, `seg`, `split`, `kd`); one prefab per (kind, elite, road) a map uses: `foe_codes` |
| Waves into lists | `play.py` `wave_lists`, `wave_news`; the rules `tick`, `nextwave`, `preview`, `call`, `callshow`, `spawnk` |
| Defender rules | `play.py`: `fire{k}{l}` (one per kind and level), `hitp`, `hitn`, `hitm`, `blast`, `pulse` |
| Foe rules | `play.py`: `kill` (with the King Slime's split by `seg`), `seg`, `leak`, `healer`/`healhit`, `dash`, `summon`, `slowtick`/`unslow` |
| Building, panels | `play.py`: `spot`, `placepan`, `closepan`, `close`, `tapmap`, `card` (+ `card_info` words), `place`, `upginfo`, `upg`, `sell`, `veils` |
| Buttons and screens | `play.py`: `speed`, `pause`, `resume`, `retry`, `maps`, `nextmap`, `win`, `lose`; screens `build`, `upg`, `pause`, `win`, `lose` |
| Title, map select | `menus.py` (`DIFF`, the cards' "New:" lines, the boss face of each map) |
| Values and tables | `build.py`: `var(...)` list, `C.kl` (cost to reach level l of kind k), `R.kl` (range), text values `pinfo`, `tname`, `tinfo`, `tnext`, `news` |

**Places that count the maps** (change all when adding one): `MAPS` (build.py makes a scene `play{m}` and the lists of
each), saved `st.{m}`, `unl`'s cap and the "NEXT MAP" button (`m < max(MAPS)`), the last map's "YOU SAVED THE LAND!",
`menus.py`: the card rows (`y = 160 + (m - 1) * 300`: three fit), `DIFF`, the "New:" line and the boss face of each map;
`bot.py` `PLANS` and `features.py` (map 2 is the one unlocked and lost there).

**Places that count the waves**: only `MAPS[m]['waves']` (lists, the preview, `nw`, the boss banner on the last wave
and `NEWS` follow). The boss music starts on the last wave whatever it holds.

**Places that count the defenders** (change all when adding one): `TOWERS` (`cost`, `dmg`, `rate`, `range`, `char`,
`shot`, `hits`), `TB` and `FLAG` in `pictures.py`, the shot prefab in `play.py` (`arrow`/`shuriken`/`orb`/`pulse`, and
a hit rule if it is a new kind of shot), the four cards of the build panel (x = 12 + i x 176: four fit), `card_info`,
`stats` in the upgrade words, the title's row, `bot.py` (`A_, N_, M_, G_`, card x `98 + 176 (k - 1)`).

**Places that count the foes** (change all when adding one): `FOES` (and `NEWS`), `pictures.py` (`FOEFACES` takes a
16 px four-way sheet; a boss needs a branch in `BOSSFR`), `kd` and `lk.{i}` follow the order of `FOES` (the preview's
`face-` frames too: keep new kinds at the end), special powers in `play.py` (`healer`, `dash`, `summon`, the split in
`kill`) and the title's row of foes.

## How to test it

1. `python3 build/build.py` (add `PK="<pack folder>/"` to read the pack itself, then `python3 build/copy_art.py`), then
   `node scripts/game.mjs check examples/base-games/shrine-guard/game.json`: "It runs, and the editor has no warnings".
2. `python3 build/features.py`: 36 lab checks of every menu and button (about 1.5 min here).
3. `python3 build/bot.py <map> <plan> [--speed 1|2] [--call] [--shots]`: one scripted build played to the end in the
   lab, with a line per wave (lives, coins, which kinds got through); `python3 build/suite.py` runs them all and keeps
   `build/proofs.json`. The bot taps the real pads, cards and buttons and plays at 2x unless told otherwise.
4. `python3 build/maps.py`: every map in letters, and any pad on the road, off the map or out of reach.
5. `node scripts/game.mjs export-web examples/base-games/shrine-guard/game.json --out game.zip --check`.

`check` notes that belong to the game as it is: none since the check counts a lose screen (it used to ask for "stakes", a Game over scene; here losing is a
screen over the map, with RETRY and MAPS, tested in `features.py`).

## Checked, and not

Build `a106612c…` of `game.json` (sha-256), 2026-12-20, in the official lab (Chromium, no GPU):

- `check`: it runs, no editor warnings; standard 6 of 6 since the check counts a lose screen (5 of 6 when made).
- `features.py`: 36 of 36 checks (`test-results/shrine-guard-features/features.json`).
- Scripted builds (`bot.py` plans, 2x unless said; every defender built and upgraded through the game's own panel;
  lives kept of 20; "leaks" are the lives each kind took):

| Map | Plan (`bot.py` `PLANS`) | Result | Leaks |
|---|---|---|---|
| 1 | good: 2 archers, ninja, mage, monk, then upgrades | won, 20 lives (3 stars); the same at 1x speed | none |
| 1 | archers only, 8 of them, never upgraded | won, 10 lives (2 stars) | King Slime 10 |
| 1 | poor: 2 archers on far pads, nothing more | lost in wave 5 | slimes 10, racoons 10 |
| 1 | good, but every wave called at once | won, 12 lives, 88 s instead of 125 | slimes 5, racoons 3 |
| 2 | good: archers, ninja, mage, monk, archers, 2nd mage, upgrades | won, 19 lives (3 stars) | bat 1 |
| 2 | no area: archers and ninjas only | lost in wave 8 | bats 18, racoons 2 |
| 2 | poor: ninjas only | lost in wave 8 | bats 20 |
| 3 | good: archers on the pads both roads reach, ninjas, a monk | won, 13 lives (2 stars; 12 in another run) | bats 3, slimes 2, spirits 2 |
| 3 | mages: the same with three mages | won, 7 lives (1 star) | bats 8, slimes 3, spirits 2 |
| 3 | poor: archers only | lost in wave 7 | slimes 8, shellbacks 4, spirits 4, bats 3, racoons 2 |
| 3 | good, but every wave called at once | lost in wave 6 | spiders 7, bats 5, slimes 4, racoons 3, spirit 1 |

- Bosses (`bosses.py`, a fixture start at the last wave with 1500 coins and the good build: a close look, not a
  playthrough): the King Slime split where it fell (seg 3) and its children walked on toward marker 4, not back to
  the start; the Blue Shogun dashed at 125 px/s (walks 48 at 2x); the Demon Cyclops called 3 bats beside it. The
  dash measured at 1x without defenders: 24 → 62 px/s for 1.3 s every 8 s.
- Pictures looked at: `docs/trials/2026-12-20-shrine-guard/trial-evidence/` (mid-wave on each map, a tall phone 390 x 844 on each map, the bosses, the export,
  every scene from `check`). Readable on a phone in the lab; never seen on a real phone.
- Not checked: whether a person finds it fun or fair (no person played it), sounds and music (chosen by name),
  a real phone and a weak one, that stars and unlocked maps survive closing the app (`saved: true`; the lab's
  storage is fresh each session). Runs repeat exactly for the same taps except where the game uses randomness
  (`scatter` of the King Slime's children and the Cyclops's bats).

## Credits

Art and sounds: [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) by Pixel-Boy and AAA, CC0
(`art/LICENSE.txt`). The elite outline, the tinted rings (slow, heal, summon) and the lighter selected pad are the
pack's pictures changed by the builder. The game's code and rules: this project.
