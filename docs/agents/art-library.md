# The art library: real pictures and sounds to build a game from

`art-library/` holds 14 picture and sound packs, every one **CC0** (public domain: use, change and ship them,
commercial games too; no credit needed, though a line in your README is kind). Each pack keeps its own licence as
`LICENSE.txt`, its own picture as `preview.png`, and `index.json` (every file with its size, frames and seconds).
Use them instead of drawn shapes: real art is what makes a game look finished.

```bash
node scripts/game.mjs art-library                       # the packs: view, style, what each is for
node scripts/game.mjs art-library --view side           # top-down, side, front, first-person (mixed packs always shown)
node scripts/game.mjs art-library prehistoric-platformer   # one pack: its folders, sizes, notes
node scripts/game.mjs art-library find slime            # files by name ("slim" finds Slime); --pack, --kind sound
node scripts/game.mjs art-library find --pack space-shooter --kind sound   # no words: every sound (or picture) of a pack
node scripts/game.mjs art-library sheet art-library/prehistoric-platformer/monsters --out monsters.png
```

As an MCP tool: `find_art` (no words: the packs; `pack`: one pack; `words`: files). `sheet` is command line only.
(`game.mjs art` is something else: the drawn art kit of `dress`.)

## Choose a pack: a look of its own

| View | Packs |
|---|---|
| top-down | `ninja-adventure`, `medieval-fantasy`, `top-down-shooter`, `space-shooter`, `kenney-tower-defense`, `kenney-roguelike-rpg`, `kenney-space-shooter` |
| side | `prehistoric-platformer`, `backgrounds` (parallax skies and scenes), `kenney-platformer-redux`, `kenney-scribble-platformer` |
| front | `rpg-battle-system` (battle scenes, big animated monsters) |
| first-person | `western-fps-2d` (bandits facing you, guns in hand) |
| mixed | `kenney-1bit` (one-colour tiles for every kind of game) |

- **The three base games all use `ninja-adventure`.** A new game in another genre should usually take another pack,
  so the games do not all look alike. The Superpowers packs (`prehistoric-platformer` … `western-fps-2d`) are by the
  same artist as Ninja Adventure: they sit well beside it but look related. The Kenney packs look different: flat
  vector cartoon (`kenney-platformer-redux`, `kenney-space-shooter`, `kenney-tower-defense`), one colour
  (`kenney-1bit`), hand-drawn scribbles (`kenney-scribble-platformer`).
- **Look before you choose:** open `preview.png` (the Kenney packs also have `Sample*.png`: the pack in a game), then
  make a sheet of the folders you mean to use and look at it.
  Say in your design plan's `identity` line which pack and why.
- **Interface and sound come separately.** `art-library <pack>` says what interface pieces (buttons, panels, HUD)
  and sounds each pack has. Most packs have no buttons or panels and no sounds: plan to take them from another pack
  of a close style, or draw plain ones (a rounded box in the pack's colours, a nine-slice panel). Many sounds are
  only numbered (`sound/23.ogg`): list them with `find --pack <id> --kind sound` and choose by length, or by name in
  `ninja-adventure` and `kenney-space-shooter`, whose sounds are named.
- **One look per game.** Do not mix pixel art with vector cartoon, or pixel packs of different pixel sizes, in one
  scene. Scale pixel art by whole numbers (×2, ×3, ×4) so the pixels stay square.

## Use the files

- Copy only the files you use into your game's `art/` folder, keeping the pack's paths, and the pack's `LICENSE.txt`
  beside them; your builder embeds them in `game.json`. The base games do this (`build/copy_art.py`). Keep the game
  small: every file is carried inside it, so take two or three music tracks, not twenty.
- **Strips:** `name-6f.png` is an animation of 6 frames side by side (`index.json` gives the frame size `w` x `h`, the
  milliseconds per frame `ms`, and `cols` when the frames wrap into rows). They were animated GIFs.
- **Frames of one animation may differ in size** (Kenney's "Variable sizes" players): pad them to one canvas,
  centred across and on the bottom, or the hero jumps as it walks.
- **Sprite sheets** (most character and monster files) hold many frames in a grid: find the frame size from the
  transparent gaps on a sheet picture, or from the pack's notes. `kenney-1bit` and `kenney-roguelike-rpg` are only
  sheets: 16 × 16 tiles with 1 px between them (`_packed` sheets have none).
- Sounds are OGG (WAV converted; long music at 56 kbit/s). `index.json` gives each one's seconds.

## Adding a pack

Only a pack whose licence is CC0, with its licence file: this repository is public, so a pack that says "free, but
do not redistribute" (most itch.io packs) may not go in, and neither may bought art. Add it to
`art-library/build/packs.py` and run `art-library/build/import.py` (its first lines say how).
