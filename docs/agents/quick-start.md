# Start here: Bazisaz authoring

A mobile game is one JSON project: scenes contain objects/prefabs with visuals, tags and behaviors; rules declare when/if/then. Games are English; editor UI is Persian. No runtime JavaScript is needed.

## The loop

1. Plan the player's action, goal, the decision that changes outcomes, how the challenge changes, failure and retry: `read_guide {topic:"game-design"}` once, then only your genre skill (`suggest_structure` names it); store a few lines with `design_review {plan, save:true}`. A working, good-looking game can still be boring. Confirm a requested visual style; available styles are classic/minimal. Use an existing genre when appropriate, or blank for a distinct mechanic.
2. `create_game` / `open_game`, then `game_summary`. Read `get_details` only for declarations you will edit.
3. Make it look and sound like its own game as a normal step, not polish: after the gameplay objects exist, run `dress_game` (CLI `dress file.json`): one call, no choices, rules and hitboxes untouched. To choose each piece yourself instead: `suggest_visuals` → ONE `apply_presentation` (theme, palette, objects by identity: boat, coin, tree, robot, crate...) → `compose_environment` for each play scene → `inspect_presentation`; topic presentation (about 1 page). A plain rectangle for the player and the default sounds are the prototype look. Hand-drawn art (topic visual-assets, `author_art_pack`) is for what the identities cannot say. Discover selectively: `search_catalogue {search:"swept dash"}` for intent/mechanic, `{block:"glide"}` for exact fields. `read_guide {topic:"recipes"}` lists recipes; retrieve only relevant ids. Input/collision/vfx guides explain accepted contracts.
4. Use incremental tools or `batch_edit` for related objects, rules, behaviors, scene settings, sequences/tutorials/effects. Read topic batch for1–64 atomic operations, dry run and exact failure paths. A failed transaction changes nothing; repair only the named operation.
5. `check_game`; structured grouped notes are available when requested. Errors prevent execution; heuristics suggest inspection, not proof of fun or impossibility.
6. Start one official Playtest session. Schedule inputs, advance explicit frames, inspect `mode:"state"` with selected fields/variables/diagnostics. Waiting does not move gameplay. Capture a screenshot when inspecting appearance; close the session.
7. Diagnose using `known_repairs {message:<a check line>}` for known mistakes, topic diagnostics, rule stages, collision admission/execution, input gates and bounded profile/resource counters. Reproduce the actual defect before repairing.
8. `design_review` again: answer each concern by changing the game or stating the reason in the plan; prove stated decisions in the Lab. Check again, test win/loss/retry and phone layout, inspect pictures, then use the official verified web exporter. Preserve earlier published versions.

Which tool for which job: topic workflow. Progressive reference: topic reference is the complete authoring guide; quality, playtest, input, collision, vfx and level-design are focused guides. Engine PROJECT-STATE, research and runtime source are not prerequisites for game making. Tool-response bytes are not tokens or monetary cost.

Fix only reproduced defects. `run_game` is a short sanity check; `take_pictures` inspects every changed scene. Use persistent Playtest for gestures/state. If a capability is missing, `report_missing` records the friction instead of hiding it with runtime code.

Raw project JSON and change operations differ: omit an optional enum field or use its listed value (for example `sky:"none"`); `sky:null` is invalid raw JSON. In change/batch `changes`, null removes an optional field, except explicitly nullable condition/background/music. Read the validator's suggested values rather than copying a change payload into a declaration.

Algorithmic exploration (M3.D): read_guide `exploration`, then `explore_game` / `inspect_exploration` (CLI `game.mjs explore`). Explicit objectives/action space/seed/budget; only independently replayed witnesses count, exhaustion is not unwinnability, a failed policy is not automatically a bug.
