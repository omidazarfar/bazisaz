# Start here: Bazisaz authoring

A mobile game is one JSON project: scenes contain objects/prefabs with visuals, tags and behaviors; rules declare when/if/then. Games are English; editor UI is Persian. No runtime JavaScript is needed.

**Starting from a finished base game** (`examples/base-games/`; wanted over an empty page): read_guide `base-games`
(`docs/agents/base-games.md`), then the game's own README. Change its builder, not its JSON.

**A tower defense?** Start from `shrine-guard`; read_guide `genre-tower-defense`. **A puzzle?** read_guide `genre-puzzle`; `solve` (MCP `solve_puzzle`) proves each level's fewest moves by the game's own rules. A side-view level: read_guide `route` (MCP `play_route`).

**Only a command line, no MCP?** `docs/agents/cli.md` gives each tool's command (`node scripts/game.mjs …`).

## The loop

1. Plan the player's action, goal, the decision that changes outcomes, how the challenge changes, failure and retry: `read_guide {topic:"game-design"}` once, then only your genre skill (`suggest_structure` names it); store a few lines with `design_review {plan, save:true}`. A working, good-looking game can still be boring. Confirm a requested visual style; available styles are classic/minimal. Use an existing genre when appropriate, or blank for a distinct mechanic.
2. `create_game` / `open_game`, then `game_summary`. Read `get_details` only for declarations you will edit.
3. Looks come from real art or an ART KIT, not from shapes. Real pictures look finished: read_guide `art-library` (14 CC0 packs of pictures and sounds; the base games build from them; take a pack the base games do not use). The kit is the quick way: `create_game` (CLI `new file.json blank "short description"`) picks a kit and prints its roles: hero, enemy.basic, enemy.fast, enemy.shooter, enemy.heavy, boss, shot, shot.enemy, pickup, hazard, obstacle, ground, panel, button, card, slot, icon.1-5. Give every gameplay object `"visual":{"role":"enemy.fast"}` when you add it (the tools turn it into a real picture; hitbox stays your width/height; `--kit <id>` or `kit` chooses another kit). Never draw a player, enemy, shot or pickup as a rectangle or ellipse. Already built it with shapes? `dress_game` (CLI `dress file.json`) is one call that swaps every plain gameplay object for its role picture, hides plain scenery, adds ground, fonts, sound; rules and hitboxes untouched. Discover selectively: `search_catalogue {search:"swept dash"}`; `read_guide {topic:"recipes"}` lists recipes (they already use roles).
4. Use incremental tools or `batch_edit` for related objects, rules, behaviors, scene settings, sequences/tutorials/effects. Read topic batch for1–64 atomic operations, dry run and exact failure paths. A failed transaction changes nothing; repair only the named operation.
5. `check_game` also prints `Standard (automatic): N of M met` with a fix for each miss (stakes, progression, variety, feedback, touch size; topic quality-standard): fix them all. (CLI `check file.json`): it saves a picture of every scene on a tall phone and prints its path. LOOK AT THAT PICTURE and fix what is wrong (player hidden, text outside its panel, a plain shape left). It lists any gameplay object that is still a plain shape with the exact role to use. `check_game` structured grouped notes are available when requested. Errors prevent execution; heuristics suggest inspection, not proof of fun or impossibility.
6. Start one official Playtest session. Schedule inputs, advance explicit frames, inspect `mode:"state"` with selected fields/variables/diagnostics. Waiting does not move gameplay. Capture a screenshot when inspecting appearance; close the session.
7. Diagnose using `known_repairs {message:<a check line>}` for known mistakes, topic diagnostics, rule stages, collision admission/execution, input gates and bounded profile/resource counters. Reproduce the actual defect before repairing.
8. `design_review` again: answer each concern by changing the game or stating the reason in the plan; prove stated decisions in the Lab. Check again, test win/loss/retry and phone layout, inspect pictures, then use the official verified web exporter. Preserve earlier published versions.

Which tool for which job: topic workflow. Progressive reference: topic reference is the complete authoring guide; quality, playtest, input, collision, vfx and level-design are focused guides. Engine PROJECT-STATE, research and runtime source are not prerequisites for game making. Tool-response bytes are not tokens or monetary cost.

Fix only reproduced defects. `run_game` is a short sanity check; `take_pictures` inspects every changed scene. Use persistent Playtest for gestures/state. If a capability is missing, `report_missing` records the friction instead of hiding it with runtime code.

Raw project JSON and change operations differ: omit an optional enum field or use its listed value (for example `sky:"none"`); `sky:null` is invalid raw JSON. In change/batch `changes`, null removes an optional field, except explicitly nullable condition/background/music. Read the validator's suggested values rather than copying a change payload into a declaration.

Ready-made player: read_guide `autoplay`, then `game.mjs autoplay game.json plan.json` (MCP `autoplay_game`): a plan of a few lines (what to run from, pick up, walk to, which button and card to tap) plays the real game and says won/lost when, what took the health, how values grew. Write the plan, not a bot.

Algorithmic exploration (M3.D): read_guide `exploration`, then `explore_game` / `inspect_exploration` (CLI `game.mjs explore`). Explicit objectives/action space/seed/budget; only independently replayed witnesses count, exhaustion is not unwinnability, a failed policy is not automatically a bug.
