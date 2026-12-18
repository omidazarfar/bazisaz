# Credits

Art and sound made by others that Bazisaz ships with. Only CC0 assets (public domain) or assets the owner has
bought may be added; record each pack here: what it is, who made it, its licence, where it came from, where it
is in the repository and what uses it.

| Pack | Author | Licence | From | In the repository | Used by |
|---|---|---|---|---|---|
| New Platformer Pack 1.0 (2025): characters, enemies, tiles, backgrounds, ten sounds | Kenney (www.kenney.nl) | CC0 1.0 (public domain) | opengameart.org/content/new-platformer-pack (mirror of kenney.nl) | `src/editor/packs/kenney-platformer/` (the default spritesheets with their XML atlases, the sounds, License.txt) | Sky Quest, the flagship game (`src/editor/games.ts` buildPlatformer, `src/editor/flagship.ts`); since 2026-12-04 also every agent's library (`src/editor/packs/library.ts`: `library`/`use_picture` ids `kenney:…`) |
| UI Pack 2.0 (2024): buttons, panels, sliders, stars, icons, three sounds | Kenney (www.kenney.nl) | CC0 1.0 | opengameart.org/content/ui-pack | `src/editor/packs/kenney-ui/` (the double-size pictures used, the sounds, License.txt) | Sky Quest's menus and HUD (`src/editor/flagship.ts`) |
| Kenney Future (font, in the UI Pack) | Kenney | CC0 1.0 | as above | `src/runtime/kenney-future.ttf` | the font list of every game; the flagship's titles and buttons |
| DM Sans (font; like Fredoka, Bangers and Press Start 2P, from an npm package) | Colophon Foundry, Google Fonts | SIL Open Font License 1.1 (may be bundled and shipped in games) | npm `@fontsource/dm-sans` | `node_modules`, bundled into the player by `src/runtime/fonts.ts` | the minimal style's letters |

Kenney asks for nothing in return; crediting 'Kenney' or 'www.kenney.nl' is welcome and is done here.

## Art kits (M4.B-Final): `assets/kits/`

| What | Author | Licence | Source | Where |
|---|---|---|---|---|
| Kit **ember-dungeon** (characters, monsters, shots, items, dungeon floor, window pieces recoloured), pack `ninja-adventure` | Pixel-boy | CC0 1.0 | github.com/sparklinlabs/superpowers-asset-packs, commit `e8674a0` | `assets/kits/ember-dungeon/` |
| Kit **green-village** (same artist and pack; grass and flowers cut from the same tileset, windows recoloured) | Pixel-boy | CC0 1.0 | same, commit `e8674a0` | `assets/kits/green-village/` |
| Base game **Village Survivors** (village and floor tiles, ninja, samurai, monsters, effects, items) | Pixel-boy and AAA | CC0 1.0 | github.com/pixel-boy/NinjaAdventure `6ac7823` and superpowers-asset-packs `e8674a0`; file by file, and where each licence is stated: `examples/village-survivors/art/SOURCES.md` | `examples/village-survivors/` |
| Kit **pixel-space** (pack `space-shooter`: ships, shots, items, planets, star background) | Pixel-boy | CC0 1.0 | same, commit `e8674a0` | `assets/kits/pixel-space/` |

The licence text (`assets/kits/LICENSE-CC0.txt`) is the repository's `LICENSE.txt` at that commit and covers every pack in it. Each picture is cut or recoloured by `scripts/kits/*.py` from the original files (native 16 px, never smoothed; one artist and one pixel scale per kit); the sha256 of every shipped file is in `assets/kits/SHA256SUMS.txt`, and each picture put into a game records it in its `sourceInfo`. Pixel-boy asks for nothing in return; naming him here is welcome. Other art sources that were checked but are not used yet: `docs/roadmap/art-sources.md`.
