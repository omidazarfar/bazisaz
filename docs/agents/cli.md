# The same tools from a command line

With no MCP, every tool has a command: `node scripts/game.mjs <command>` (alone, it prints all of them; a command
used wrongly prints its own usage). A guide topic is the file `docs/agents/<topic>.md` (`reference` is
`start-here.md`, `genre-x` is `genres/x.md`).

| MCP tool | Command line |
|---|---|
| `create_game` | `new <genre or blank> file.json` |
| `read_guide {topic}` | read `docs/agents/<topic>.md` |
| `search_catalogue` | search `docs/agents/catalogue.md` |
| `check_game` | `check file.json` |
| `batch_edit` | `batch file.json ops.json` |
| `dress_game` | `dress file.json` |
| `design_review` | `design file.json [--plan plan.json]` |
| `suggest_structure` | `structure --genre .. --objective ..` |
| `known_repairs` | `repairs file.json --message "<a check line>"` |
| `run_game` | `run file.json` |
| `take_pictures` | `shots file.json` |
| `start_playtest`, `advance_playtest`, `observe_playtest` | `playtest file.json --out dir` (JSON lines on stdin) |
| `explore_game` | `explore file.json request.json` |
| `autoplay_game` (ready-made player) | `autoplay file.json plan.json` (`--values-out` writes the values that `values: true` lists) |
| `play_route` (route player) | `route file.json route.json` (a side-view level played by a route of steps; `docs/agents/route.md`) |
| `find_art` (the art library) | `art-library [pack]`, `art-library find <words>`, `art-library sheet <folder>` (`docs/agents/art-library.md`) |
| `solve_puzzle` (puzzle solver) | `solve file.json plan.json` (fewest moves by the game's own rules; `docs/agents/solve.md`) |
| export | `export-web file.json --out game.zip [--check]` (`--check` opens the export like a phone and pictures it) |
