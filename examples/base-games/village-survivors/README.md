# Village Survivors — the first base game

A finished action game that agents start from (owner, 2026-12-18: "good enough as a first base game"). Four
stages with their own map, enemies, boss and goal; four ninjas with their own special attack; five shared weapons in
three forms each and five fusions, plus the Night Ninja's own weapon and fusion; a shop with lasting upgrades.
Portrait, touch: a joystick wherever the thumb lands.

| File | What |
|---|---|
| `game.json` | the whole game (open it in Bazisaz; `node scripts/game.mjs check` it; export with `export-web`) |
| `build/build.py`, `menus.py`, `maps.py`, `lib.py` | what makes `game.json`: `python3 build/build.py [out.json]` (Pillow and ffmpeg) |
| `art/` | only the used files of the Ninja Adventure pack, with its licence |
| `autoplay-plan.json` | the plan with which `node scripts/game.mjs autoplay` plays the whole game |
| `build/start_at.py`, `build/arrival-stage4.json` | a test build for a person that starts at a later stage (title and ninja choice kept), with the hero as a player really arrives there: `python3 build/start_at.py 4 build/arrival-stage4.json game.json test.json` |
| Making a new arrival file | `node scripts/game.mjs autoplay game.json plan.json --set char=2 --skill 0.4 --values-out arrival.json`, with a plan whose `end` is `{"variable":"stage","op":">=","value":4,"result":"arrived"}`: every value the moment stage 4 starts. `start_at.py` takes that file as it is (it skips saved values and sets `stage` itself) |
| `build/arrival-stage4-night.json` | the same for the Night Ninja (level 26, Cluster Mines): captured 2026-12-20 from an autoplay run whose plan ends when `stage` is 4 and watches every value (`every` 5), so it is the last sample, a few seconds before the arrival |

## What is in it

- **Stage 1, cherry village:** survive; King Toad jumps and sends quake waves.
- **Stage 2, frozen valley:** guard the shrine (its blue ring heals; if it falls, the boss starts angry); Blue Shogun
  makes shadow copies that dash.
- **Stage 3, burnt lands:** break three fire totems (a sign beside the hero shows the way; each one makes the dragon
  12% weaker); Sky Dragon shows red dots, then breathes a line of fire (three lines when angry).
- **Stage 4, sun desert** (added 2026-12-19 by a trial agent): bring three waters to the dry oasis in the middle, one
  at a time from the ends of three roads (the sign shows the way; the ring around the oasis shows while you carry).
  Carrying slows you 15% and brings gold racoons that knock the water out of your hands; each water heals 25 and makes
  the tengu 12% weaker; the full oasis heals you in its ring. New foes: snakes, blue lizards, a grey rex that charges,
  red eyes that throw fans of three, moles that dig in, mark where you stand and burst out there a second later.
  Storm Tengu flies up; its shadow hunts you, stops and turns red, and it falls there with a ring of feathers (a second
  ring and four whirlwinds when angry). Winning it ends the game.
- Every boss gets angry at half its life: faster, bigger attacks.
- **Special attack:** kills fill a meter; full, a button shows (only then, so it never sits under the moving thumb).
  Time nearly stops, the player taps a target, the ninja strikes and comes back. Blue: one hard blow. Crimson: a line
  of fire across the screen. Green: a storm around the target. Night: three smoke clones step out where it lands and
  hunt on their own for 5.5 s (they go for the boss if the boss was picked).
- **The Night Ninja** (added 2026-12-20 by a trial agent; the pack's NinjaDark): starts with **Caltrops**, a weapon
  only he is offered (card 19, `lvl.19`): spikes laid where he stands (levels 1-2), dynamite that blows a second
  later (3-4), crates with a big blast (5); the crowd that follows him walks into them. Fused with the kunai ring
  (card 20, `lvl.20`): **Cluster Mines**, a crate that bursts into a ring of kunai. His blasts are purple so they
  never look like the bombers' orange ones that hurt you.
- **Fusion:** two weapons at level 3 give a gold card; taken, they become one (a short slow-motion scene, a badge that
  stays). The pause menu has a fusion book.
- Each stage ends on a result screen (rank S/A/B/C); a death retries that stage with the weapons you had.

## Map of the builder (read `docs/agents/base-games.md` first)

| What | Where |
|---|---|
| The stages | `build.py`, `STG = {1: …, 4: …}`: name, map (`land`, made in `maps.py` as `S1`–`S4`), weather, ground colour, music, `bt` (second the boss comes), `hurt` (contact damage), `boss` (name, life), `foes` (five per stage: swarm, fast, big, shooter, special), `runs` (stampede seconds), `waves` (from, to, spawn rates) |
| Foe numbers by stage | the loop right after `STG`, which scales every foe's life and speed |
| A stage's rules | `rules(n, …)`; goals in `goal_rules` (2 shrine, 3 totems, 4 water), stage 4 extras in `stage4_rules`, stampede and other skill tests in `skill_rules` |
| Bosses | pictures in `boss(n)`; behaviour in `rules()`: a clock `bt` (+1 every 0.1 s, 0.085 s when angry), `bc = bt % c4`; walk until `c1`, wind up to `c2`, strike to `c3`, tired to `c4`; `at(k, …)` sub-rules act on one tick; the `pose` formula picks the frame; `rage` at half life |
| Shared by every stage | the effects and prefab list `E` (stage 4 keeps only its own; stages 1–3 keep all: that is the three "prefabs are never made" warnings) |
| Places that count the ninjas (change all when adding one) | `hero` (walk sheet per `pl-cN`), `HR` (hero prefabs), `SHADE`/`GL` (the dash shade), `bigbtn`/`sp-btn` frames, the `born` sub-rules in `rules()` (starting weapon, button picture, button word), `aim` sub-rules (the words while picking), `strike`/`strike2-`/`strike3-` (one blow function per ninja), `menus.py`: the choose cards (`SPC`, the card loop), `pick-N`, `all-open`, the shop cards and `buy-*` rules |
| Cards and fusions (change all when adding a weapon) | `names`/`descs`/`tags` (card c, level l at `(c - 1) * 5 + l`; 1-5 weapons, 6-10 boosts, 11-15 fusions, 16-18 gifts, 19-20 the Night Ninja's), `fuseHint` and the `hint` rule, the pictures `up-N` and the `pic` formula in `offer`, `UPF` and the card icons' frames, `fus` and `card1` in `offer`, `consider`/`consider19`, `apply` (`evo`, `ap-f`, `ap-m`), `fused` (reads `fpa`..`fpn`), `BADGES` and `FV` in `recompute`, the `BOOK` rows |
| Places that count the stages (change all when adding one) | the retry rule `r-69` in `menus.py` (one sub-rule per stage from 2), the boss face tuple near `boss-face` in `build.py`, the stampede animals `RUN`, the goal line `goal-t`, the maps preview loop in `maps.py`. `nxt` (win after the last stage) and the "YOU SAVED US!" words follow `max(STG)` by themselves |

`check` warnings that belong to the game as it is: three "prefabs are never made" lines (stages 1–3) and `r-69`
(sub-rules under a condition with "otherwise", on purpose); five small plain dots (`ldot`, `bdot`: warning dots).

## Checked, and not

- Simulated players (`autoplay`, and earlier per-game bots): skilled and average players win; with all changes of
  2026-12-18 every one of the last six runs won, so it may now be on the easy side.
- Played by the owner on his phone (Android): "runs smoothly", "fun". Not tried on an iPhone or a weak phone.
- Music is picked by name from the pack; no one has judged how it sounds.
- Stage 4 (2026-12-19). The owner lost the trial's stage 4 again and again: the test file started him at level 12
  with three weapons, far weaker than a player arrives (level 27, six weapons and a fusion for a weak `autoplay`
  player); that file lost even for an average simulated player in 33 s. A softened stage with a real-arrival hero he
  found too easy ("between this and that"). Now: the trial's crowd, foe life and contact damage (8), the tengu at
  27,000 instead of 28,000, the dive 22 instead of 26, the whirlwinds 13 instead of 16, thieves every 4 s and two to
  four per water instead of every 3.5 s and three to five. From the real arrival, weak and average simulated players
  lost 92 to 154 health and won (the trial's stage: 141 to 201; the softened one: 34 to 108). Test builds use the
  real arrival (`arrival-stage4.json`). The fusion matters most: the same hero without its fusion lost in under a
  minute. Whether a person finds it fair is for the owner to say.
- The Night Ninja (2026-12-20, `autoplay` only, never by a person): the whole game won in 3 of 3 runs (skill 0.8
  seed 7, 0.4 seed 3, 0.6 seed 11), 7:00 to 7:58, losing 309 to 525 health (mean 7:32, 445); the other three ninjas on
  the same skills and seeds: 6:34 to 8:37, 206 to 807 (means: blue 7:00 434, crimson 7:42 530, green 7:35 454). Stage
  4 from his own real arrival (`arrival-stage4-night.json`, a weaker hero than the crimson one: level 26, three
  weapons at level 2): won by weak players losing 226 and 86, an average one 204, a skilled one 126 (the crimson
  arrival: 130 to 140 weak, 36 average, 36 skilled). The crimson arrival with his special instead of the fire cut lost
  82 and 134 (weak); with his fusion instead of the blizzard 51 and 116.

## Credits

Art and sounds: [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) by Pixel-Boy and AAA, CC0
(`art/LICENSE.txt`). Some tile joins and a fallback panel come from `examples/village-survivors/art/` (see its
`SOURCES.md`). The game's code and rules: this project.
