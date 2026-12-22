# Changing a finished base game

A base game (`examples/base-games/<name>/`) is a finished game made by a builder script. Change the **builder**, not
`game.json`: the JSON is one long line of rules, pictures and sounds that the builder writes, so a hand edit is lost
at the next build.

The base games: `village-survivors` (action survival, four stages and four ninjas), `stone-temple` (a grid puzzle of
24 rooms, `genre-puzzle`), `shrine-guard` (tower defense, three maps, four defenders, `genre-tower-defense`), `star-hopper` (a side-view platformer held sideways, 12 levels in 3 worlds and a boss,
`genre-platformer`, proved with read_guide `route`). The first three use the `ninja-adventure` pack and Star Hopper
a Kenney pack; a new game from nothing should take a pack of its own (read_guide `art-library`).

## The loop

1. Read the game's `README.md`: what is in it, and its **map of the builder**: where each stage, enemy, boss and goal
   is made, and every place that counts the stages, the weapons, the fusions and the heroes. Adding one of those means
   changing all of its places, not only its table entry. (A README that lacks such a list for what you add: write it
   as you find the places, for the next agent.)
2. Change the builder. Rebuild: `python3 build/build.py` (writes `game.json`; needs Pillow).
3. `node scripts/game.mjs check game.json`: it must say "It runs". The base game's own warnings are listed in its
   README; a new one is yours.
4. Play the part you changed, without playing the whole game first:
   - `node scripts/game.mjs autoplay game.json autoplay-plan.json --scene play4 --set level=20,char=2 --seconds 180`
     (a mid-game hero in stage 4; `docs/agents/autoplay.md`). Run a weak hero too (`--skill 0.4`, a lower level):
     a stage only the strong can live through is too hard for most people.
   - For a close look (one attack, one goal), the lab: `node scripts/game.mjs playtest game.json --out lab --scene play4
     --set level=20 --picture-scale 2` (`docs/agents/playtest.md`). It is recorded as a fixture start. Start values
     hold over the stage's own start rules (a reset of its clock, or of everything); set the ones that belong together
     (a high `level` with a small `xpNeed` opens the level-up screen at once).
   - **A real arrival** (the hero as a player reaches a stage): `autoplay` with an `end` at that stage's start and
     `--values-out arrival.json`; a test build or a lab start from it is fair, a hand-made hero rarely is (the owner
     lost a stage again and again with a hero far weaker than any real one).
5. Then the whole game once with `autoplay` (the plan in the folder plays it from the title), with all heroes if there
   are several.
6. Look at the pictures (`--pictures dir`): is the new part as readable on a phone as the old ones?
7. Export and see it run: `node scripts/game.mjs export-web game.json --out game.zip --check` opens the exported page
   as a phone would, says whether it runs (scene, page errors, network requests: none expected) and leaves a picture
   beside the zip.

## Traps that cost the last agent time

- **Shared lists.** A base game often gives every stage the same effects, prefabs and rules, switched by the stage
  number. A new stage must not reuse a picture or tag that a shared rule treats specially (in Village Survivors the
  explosion `eboom` is a bomb: it hurts the hero and every enemy touching it, the boss too). Search the builder for a
  tag before you give it to something new.
- **Places that count the stages.** Adding a stage means more than its table entry: the retry after a death, the
  last stage's "you win", the result words, the boss's face. The README lists them.
- **Hidden is not gone.** A hidden object is not drawn and touches nothing, but rules still read its values (a boss's
  life read by its bar) and its timers run. To take a boss "off the ground", move it away; to remove it, destroy it.
- **Spawned things are centred** on the object they are made at.
- **Invisible helpers** (walls under houses, hit areas, anchors) have opacity 0. Lab and autoplay pictures do not show
  them: a test item put on a wall may be pushed out at once.
