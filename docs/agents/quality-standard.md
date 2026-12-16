# The quality standard (automatic)

`check` / `check_game` now run this standard on every game and print `Standard (automatic): N of M met` with the exact fix for each failure. Nobody has to ask for it. It is deterministic (no browser, no model). Meeting it does not prove the game is fun; failing it means a known weakness.

| Id | Rule | Where the standard comes from |
|---|---|---|
| feedback | every hit / kill / pickup rule gives 2+ kinds of feedback (burst, flash, shake, floating number, sound, effect) | `game-feel` skill, tiers table (small 0.1-0.2 shake, medium 0.3-0.5 + 0.04-0.06 s hit-stop, large 0.7-1.0 + 0.10-0.15 s) |
| touch-target | buttons at least 44 CSS px on a 390 px wide phone | `game-ui-ux` skill, accessibility minimums |
| text-size | text at least 12 CSS px | same |
| variety | shooter/survival games have 3+ enemy kinds that behave differently | game-design practice; Bazisaz `cast` identities |
| choice | a pick-one-of-three moment with a price | game-design practice (Ash Arena upgrade cards) |
| one-style | pictures of one game share one pixel scale / one kit | `create-game-assets` skill (palette, view, scale, line weight invariant) |
| retry | every end screen restarts in one tap | `game-loop` skill |
| stakes | the player can lose and retry | game-design practice |
| progression | waves or levels change the challenge | game-design practice |

## Sources checked (public GitHub, read through raw files)
- `gamedev-skills/awesome-gamedev-agent-skills` (Apache-2.0, 82 skills for coding agents; skills `game-feel`, `game-ui-ux`, `create-game-assets`, `game-visuals`, `game-loop`). Rules above are paraphrased, with the numbers kept; nothing is copied. It also lists, for later study: `ellisonleao/magictools` (MIT), `dawdle-deer/awesome-learn-gamedev` (CC0), `Roobyx/awesome-game-design` (CC-BY-4.0), `bytecauldron/awesome-level-design` (CC0), `hzoo/awesome-gametalks` (MIT).
- Not yet mined: the art-direction brief and asset manifest templates inside `create-game-assets`, and the renderer lighting references in `game-visuals`.

## What this does not solve
Art taste and depth of design cannot be measured by rules. The owner's verdict on the kits (2026-12-16): the art itself and simple gameplay are the problem. The standard flags missing stakes and progression; it does not make art beautiful.
