# Choosing the tool (and how much to read)

Pick the smallest tool that does the job, then prove it worked. Fewer calls are not the goal; fewer wasted calls are.

The tools are named as MCP tools; with only a command line, `docs/agents/cli.md` gives each one's
`node scripts/game.mjs` command. Changing a finished base game: `docs/agents/base-games.md`.

| You want to… | Use | Not |
|---|---|---|
| change one thing | the single tool (`change_object`, `add_rule`…) | a 1-operation batch file |
| add or change several related things together (a level's objects and their rules) | `batch_edit` (dryRun first when unsure); CLI `game.mjs batch` takes the same file | a script that edits the JSON file, or ten single calls |
| a known working piece (timer, crowd, tutorial…) | `read_guide {topic:<recipe id>}` and its calls | rebuilding it from the catalogue |
| a starting structure for a genre | `suggest_structure`, then the genre skill it names | reading every genre skill |
| a mechanic combination | `read_guide {topic:"compose"}` | inventing an opaque generator |
| recognisable objects, a coherent look, a sound set, an environment | `suggest_visuals` → `apply_presentation` → `compose_environment` → `inspect_presentation` (topic presentation) | leaving rectangles and the default sounds |
| original art | `author_art_pack` (topic visual-assets) | SVG, URLs, scripts |
| a block's exact fields | `search_catalogue {block:"glide"}` | reading catalogue.md (230 KB) |
| why it cannot run | `check_game` (structured:true for codes and paths) → `known_repairs {message}` | guessing, or editing until the error count falls |
| whether the design works | `design_review`, then the Lab | adding objects until it feels bigger |
| declare a game-wide number value (score, oil…) | MCP `add_value`; CLI: batch `{"op":"addVariable","value":{"name":"oil","initial":6}}` | reusing a stock part only for its value |
| whether it can be won and lost, what hurts the player | `game.mjs autoplay game.json plan.json` with a few-line plan (topic autoplay) | writing a bot for the game |
| a value or position in play | Lab `observe_playtest {mode:"state", fields…}` | a screenshot |
| how it looks | Lab screenshot or `take_pictures` | state dumps |
| to hand it over | verified export (`export_web` / benchmarks/export-game.mjs) | a hand-made page |

Repairs: reproduce the failure first (the exact check line or Lab observation). Look it up with `known_repairs`;
apply its change yourself with an explicit call; done means **that** failure is gone and `check_game` is clean, not
that there are fewer errors. A new reusable lesson can be offered with `known_repairs {propose:{…}}`: it is stored as
"proposed" for the owner and is not used until it is reviewed and verified by a test.

## How much to read (layers)

1. `read_guide` start (≈3 KB): the loop and the tools.
2. `game-design` once (≈5 KB) and **one** genre skill (≈2 KB).
3. Only the recipes and catalogue blocks you will use (1–4 KB each).
4. `diagnostics`, `known_repairs` results (≈1 KB each) when something fails.
5. Full references (`reference`, `playtest`, `vfx`, catalogue) only for the part you need.

Project history, milestone evidence, research and engine source are never needed to make a game. Bytes are not
tokens and not cost; measured sizes per layer: docs/milestones/evidence/m3b/context-bytes.json.
