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
