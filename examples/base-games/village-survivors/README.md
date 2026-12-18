# Village Survivors — the first base game

A finished action game that agents start from (owner, 2026-12-18: "good enough as a first base game"). Four
stages with their own map, enemies, boss and goal; three ninjas with their own special attack; five weapons in three
forms each and five fusions; a shop with lasting upgrades. Portrait, touch: a joystick wherever the thumb lands.

| File | What |
|---|---|
| `game.json` | the whole game (open it in Bazisaz; `node scripts/game.mjs check` it; export with `export-web`) |
| `build/build.py`, `menus.py`, `maps.py`, `lib.py` | what makes `game.json`: `python3 build/build.py [out.json]` (Pillow and ffmpeg) |
| `art/` | only the used files of the Ninja Adventure pack, with its licence |
| `autoplay-plan.json` | the plan with which `node scripts/game.mjs autoplay` plays the whole game |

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
  of fire across the screen. Green: a storm around the target.
- **Fusion:** two weapons at level 3 give a gold card; taken, they become one (a short slow-motion scene, a badge that
  stays). The pause menu has a fusion book.
- Each stage ends on a result screen (rank S/A/B/C); a death retries that stage with the weapons you had.

## Checked, and not

- Simulated players (`autoplay`, and earlier per-game bots): skilled and average players win; with all changes of
  2026-12-18 every one of the last six runs won, so it may now be on the easy side.
- Played by the owner on his phone (Android): "runs smoothly", "fun". Not tried on an iPhone or a weak phone.
- Music is picked by name from the pack; no one has judged how it sounds.
- Stage 4 has been played only by `autoplay` and in the playtest lab, not by a person, and not on a phone.

## Credits

Art and sounds: [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) by Pixel-Boy and AAA, CC0
(`art/LICENSE.txt`). Some tile joins and a fallback panel come from `examples/village-survivors/art/` (see its
`SOURCES.md`). The game's code and rules: this project.
