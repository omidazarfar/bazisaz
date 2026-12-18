# Presentation: make it look and sound like its own game (M4.A)

A plain coloured rectangle for the player, the default click/jump/hit/coin sounds and a flat colour behind everything read as a prototype, whatever the gameplay. Bazisaz draws recognisable objects, a coherent look and a distinct sound set for you, in a few calls, **without touching gameplay**: position, size, hitbox, behaviours and rules stay exactly as declared.

## The fastest path (1 call, M4.B)

`dress_game` (CLI: `node scripts/game.mjs dress my-game.json`) does steps 1-4 below for you, with no choices needed. It works out who is who from controls, behaviours, rules, health, size and speed (names count only second, as whole words: a "card" is never a car): the player, each kind of enemy (a different silhouette for fast, heavy, shooter), shots (friendly and hostile differ), pickups, buttons, upgrade cards, large plain scenery. It picks a theme, palette, scenery and sound set from the game's own name and words (top-down arena → ash palette, arena floor, `neon-arcade` sounds), draws them, and replies in about 0.7 KB: what changed, what was left alone and why. Rules, behaviours, hitboxes, sizes and difficulty are never touched; the picture of a small character may be drawn larger than its box (`visual.grow`, picture only). Run it twice = nothing more happens. `--dry-run`, `--theme id`, `--no-environment`, `--out file`. A game marked `meta.presentation.intent: "abstract"` is left alone. Exporting through the CLI or MCP dresses a COPY when every gameplay object is still a plain shape (original file untouched, one line says so; `--plain` / `plain:true` turns it off; exports from the editor never change).

Use the four steps below when you want to choose each piece yourself (a different identity for an object, a second theme, your own keepClear).

## The normal path (4 calls)

1. `suggest_visuals {need:"player boat on a river, rocks, coins"}` → at most 6 identities with a ready request, plus 2 art directions that fit. (CLI: `game.mjs present --suggest "..."`.)
2. Build the gameplay objects first (right size, hitbox, tags). Then ONE `apply_presentation`:
   `{"theme":"candy-cartoon","palette":"lagoon","audio":"river-adventure","objects":[{"id":"player","identity":"boat"},{"id":"rock","identity":"rock"},{"id":"coin","identity":"coin"}]}`
   It gives each object a picture (drawn by the engine, deterministic, cached, shared by identical objects), an idle animation where the identity has one, the theme's font, text outline and background, and a sound set. Returns a ~1 KB summary, never geometry.
3. `compose_environment {scene, kind:"river"|"meadow"|"space"|"city"|"cave"|"arena", theme, keepClear:[the play area], hide:[old plain scenery ids]}`: a backdrop plus deterministic decor (trees, bushes, rocks, clouds) placed only outside `keepClear`, tagged `decor`, never a hazard.
4. `inspect_presentation`: plain-shape stand-ins, flat scenes, default sounds, mixed art directions. Each finding says evidence or hypothesis, its confidence, the cheapest fix and how to verify. `check_game` and a screenshot of every scene finish it.

`dryRun:true` on any of these changes nothing; each is one undo step and idempotent (same request, same project).

## Choosing

- **Directions** (`preview_theme {id}` lists identities, palettes, fonts, sound set): `candy-cartoon` (bright, inked, glossy: casual), `pixel-retro` (blocky 8-bit), `neon-grid` (dark glass, glowing edges: sci-fi, arcade), `storybook` (soft, no outlines: cozy). They differ in shape language, shading, type, UI and sound, not only colour. `seed` varies the art; `palette` is a name or `{main, second, accent, dark, light, water}` overrides: give hazards and the player contrasting colours so they never blend into the background.
- **Identities** (41, in 5 families): vehicles (boat, car, spaceship, drone), characters (hero, robot, slime, bird, enemy, boss), environment (tree, rock, bush, cloud, island, building, platform, water, log, ripple), gameplay (coin, gem, heart, key, chest, door, portal, shield, star, crate, spikes, mine, `shot` bolt/spit/orb, `icon` damage/speed/health/multishot/rate/shield), top-down (`ranger` player; enemies `grunt`, `swarmer` fast, `brute` heavy, `spitter` shooter), interface (`panel` (plain, ribbon, dark), `button`: stretchable nine-slice). Pick the identity by meaning, a `variant` for variety, then check the picture.
- **Sound sets** (`audio`): candy-pop, storybook-calm, river-adventure, robot-lab, fantasy-magic, retro-arcade, neon-arcade. Each moment can list alternatives (`"splash|bubble"`): one is played, never the same twice in a row. A game keeps its own per-moment sounds (`meta.audio.sounds`) when you set them afterwards.
- **Animation**: pictures swap gently (buoyancy, bob, flap, float-shine...). With reduced motion on, only the first picture shows.

## Keep expert control

- Your own art (`author_art_pack`) and library pictures (`use_picture`) still work; presentation only replaces the visual of objects you name.
- A deliberately plain, shape-based game: set `meta.presentation.intent: "abstract"` and the diagnostics stay quiet. Procedural art is valid; what is flagged is an *unexplained* rectangle where the object has a clear identity.
- Never resize or re-hitbox through presentation. If the picture looks wrong at the object's size, change the object with `batch_edit` on purpose.
- Mixed directions look unplanned: re-apply the same theme to the objects that differ.
