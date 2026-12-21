# Art library

Real pictures and sounds for games made on Bazisaz: 14 packs, every one CC0 (public domain). Each folder is one
pack: its files, its own licence (`LICENSE.txt`), its own picture (`preview.png`) and `index.json` (every file with
its size, frames and seconds). `catalogue.json` describes the packs: who made them, where they came from, the view,
the style, what they hold and what they suit.

How to use it: `docs/agents/art-library.md` (read_guide `art-library`), the command `node scripts/game.mjs
art-library`, and the MCP tool `find_art`.

| Pack | By | View | Taken from |
|---|---|---|---|
| ninja-adventure | Pixel-boy and AAA | top-down | github.com/pixel-boy/NinjaAdventure |
| prehistoric-platformer, backgrounds, rpg-battle-system, space-shooter, top-down-shooter, medieval-fantasy, western-fps-2d | Pixel-boy (Sparklin Labs) | side, side, front, top-down, top-down, top-down, first-person | github.com/sparklinlabs/superpowers-asset-packs |
| kenney-1bit, kenney-scribble-platformer, kenney-tower-defense, kenney-roguelike-rpg, kenney-space-shooter, kenney-platformer-redux | Kenney (kenney.nl) | mixed, side, top-down, top-down, top-down, side | Kenney's own zips, each with his CC0 licence, as kept at github.com/ETdoFresh/kenney.nl |

What was changed from the downloads (all allowed by CC0): animated GIFs with no PNG beside them became PNG strips
(`name-<N>f.png`); WAV sounds became OGG and long music was re-encoded at 56 kbit/s; vector, editor, map, preview-GIF
and double-size duplicate files were left out. `build/import.py` does all of it from `build/packs.py`.

Only CC0 packs may be added: this repository is public, so art whose licence forbids sharing its files cannot be kept
here, even when it is free to use in a game.
