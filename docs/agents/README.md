# Bazisaz for AI agents

Material and tools for an AI agent that makes games with Bazisaz without reading the engine code or writing code.

- **The MCP server** (`server/mcp.mjs`): Bazisaz's own tools for any agent that speaks MCP (Claude Code, Claude
  desktop, Codex, Cursor…). Setup below.
- **`catalogue.md`**: every block a game is made of (triggers, conditions, actions, behaviors, visuals and
  amounts), each with its purpose, its fields (type, allowed values, editor range, value when absent, which are
  required), one small JSON example and related blocks; and the parts of a project (scenes, objects, prefabs,
  values, rules, screens, groups) in short.
- **`catalogue.json`**: the same, for tools. The MCP tool `search_catalogue` reads it.
- **`start-here.md`**: read first: how a game is made and the loop (plan, build, check, run, look at pictures, fix).
- **`recipes.md`** (made from `recipes.json` by `npm run learning`): 17 small working pieces of a game, each the tool
  calls in order, learned from the genre games and Night Survivors; `scripts/learning.smoke.mjs` builds and plays
  every one through the MCP tools, so they work as written.
- **`playtest.md`**: persistent MCP/JSON-lines CLI play, exact frame inputs, observation and cleanup contracts.
- **`quality-bar.md`**: what makes a game feel finished.
- **`EXAM.md`**: the agent exam: three fresh agents with only the MCP tools made three games, twice; what stuck
  them, what was fixed, and what they wanted from the engine.

Through the MCP server: the tool `read_guide` (topic start, quality, recipes or a recipe id), the same as resources
(`bazisaz://guide/start`, `bazisaz://guide/quality`, `bazisaz://recipes`, `bazisaz://recipes/<id>`), and two
prompts: `make-game` (an idea → a whole game, the Bazisaz way) and `finish-game` (bring a game up to the quality bar).

## The MCP server

### Once, in the engine folder

```sh
npm install
npm run build      # the tools use the built editor and player, in headless Chrome
```

Run `npm run build` again after pulling new engine code. Chrome or Chromium must be installed; set `CHROME_PATH`
if it is not in the usual place. Before authoring, run `node scripts/game.mjs preflight` from the same
environment: it opens both built pages and verifies the editor check API and player frame. This shared engine
uses private loopback HTTP by default; no separately running server is required for file-based game authoring.
The headless editor runs in standalone mode (no live-agent polling or Android server health checks).
HTTP failures include the method, URL and response status.
Set `BAZISAZ_BROWSER_TRANSPORT=file` in the CLI or MCP environment only for the legacy local-file workflow.
Report a failed preflight with the URL rather than disabling managed browser policies. The separately running
editor server configured by `--editor` remains necessary for `open_editor`.

### Start it

```sh
node server/mcp.mjs --games "<the games folder>"     # or: npm run mcp -- --games "<folder>"
```

The agent's program starts it for you (see below); you never run it by hand. `--games` is the folder the agent may
use; it is made if it is not there. Without it: `BAZISAZ_GAMES`, else the engine's own `games/` folder (not in git).
`--editor http://localhost:<port>`: where the editor's local server is, for `open_editor` (default port 5180).

**The hard limit.** The tools only read and change games: the `.json` files in the games folder, plus playtest snapshots/records/PNGs, the web
`.zip` and `MISSING.md` they write there, and the game open in the editor (through the local server, on this computer
only). A game is named by a plain file name (no folders, `..`, drive or slash); a
file in the folder that is a link to elsewhere is not used. No tool runs a command, writes code or changes the
engine or editor. `scripts/mcp.smoke.mjs` tests it.

### Setup, copy and paste

Replace `C:/project/engine-week1/engine` with where the engine folder is, and `C:/Users/me/Bazisaz games` with the
games folder. Forward slashes work on Windows too.

**Claude Code** (in a terminal):

```sh
claude mcp add bazisaz -- node "C:/project/engine-week1/engine/server/mcp.mjs" --games "C:/Users/me/Bazisaz games"
```

**Claude desktop**: Settings → Developer → Edit Config opens `claude_desktop_config.json`; add (then restart Claude):

```json
{
  "mcpServers": {
    "bazisaz": {
      "command": "node",
      "args": ["C:/project/engine-week1/engine/server/mcp.mjs", "--games", "C:/Users/me/Bazisaz games"]
    }
  }
}
```

**Codex**: in `~/.codex/config.toml` (or `codex mcp add bazisaz -- node <the same arguments>`):

```toml
[mcp_servers.bazisaz]
command = "node"
args = ["C:/project/engine-week1/engine/server/mcp.mjs", "--games", "C:/Users/me/Bazisaz games"]
startup_timeout_sec = 30
tool_timeout_sec = 300
```

**Cursor**: Settings → MCP → Add new MCP server, or in `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "bazisaz": {
      "command": "node",
      "args": ["C:/project/engine-week1/engine/server/mcp.mjs", "--games", "C:/Users/me/Bazisaz games"]
    }
  }
}
```

Then ask the agent: "With the bazisaz tools, make me a game about …". Some tools take a while (a genre game about
20 s, a run up to a minute of game time): give the client a tool timeout of a few minutes where it has one.

### The tools

| Tool | What it does |
|---|---|
| `open_editor` | work on the game open in the owner's editor, live (below) |
| `list_games`, `create_game`, `open_game`, `save_game` | the games in the folder; a new one, blank or from a finished genre game (platform, adventure, shooter, puzzle, physics, rescue, tower, bricks, runner, hopper); open one; save a copy |
| `game_summary`, `get_details` | the open game in short (values, each scene's objects, prefabs and rules, one line each); one thing's full JSON |
| `change_settings` | name, screen, background, font, start scene, sound |
| `add_/change_/remove_` `scene`, `object`, `prefab`, `value`, `rule` | the parts of a game |
| `group_rules`, `rename_group`, `remove_group` | rule groups (folders in the editor's rules list) |
| `set_controller` | how a player moves: a controller profile (precise, action, adventure, heavy, topdown) written into its walker, jumper and steer as plain values |
| `library`, `use_picture`, `add_part` | library pictures and ready-made parts (score, hearts, pause menu, buttons…) |
| `check_game`, `run_game`, `take_pictures` | what stops it from running; play it headlessly and say what happened; pictures of scenes, as images |
| `start_playtest`, `advance_playtest`, `observe_playtest` | play and observe the same pinned game across decisions; see [playtest.md](playtest.md) |
| `control_playtest`, `restart_playtest`, `playtest_recording`, `close_playtest`, `cancel_playtest` | debugger, fresh restart, exact records and resource cleanup |
| `make_levels`, `export_web` | harder levels after a level; the web .zip, written to the games folder |
| `search_catalogue` | every block, by name or by what it does, with its fields and an example |
| `read_guide` | start here, the quality bar, the recipes |
| `report_missing` | something Bazisaz cannot do: written to `MISSING.md` in the games folder for the owner |
| `undo` | the last changes, in this session |

The open game is written to its file after every change, so the owner can open it in the editor at any time
(«باز کردن فایل»). Every change is checked first: one that would stop the game from running is refused, with
where, what and how to fix it, and nothing changes. If the file is changed outside (the owner saved it from the
editor), the next change starts from what is in it.

### Live, in the open editor

When the owner runs the editor from the local server (`npm start`, then http://localhost:5180 in the browser),
`open_editor` makes the tools work on the game open there instead of a file:

- every change appears in the editor at once, as ONE undo step whose words are «هوش مصنوعی: …» (on the undo
  button), and the top bar shows «🤖 وصل است: …», what the agent just did;
- the owner can change things by hand between the agent's calls: each call starts from what the editor has then;
- `undo` is the editor's own undo, and only while the last step there is the agent's;
- the owner's switch «اجازه به هوش مصنوعی» in the top bar stops the agent: every request is refused until it is on
  again (it is on unless the owner turned it off; the editor remembers it).

The MCP server reaches the editor through the local server (`POST /api/agent/request` in server/index.mjs, which
the editor's `src/editor/agentLink.tsx` asks for the next request). `--editor <url>` (or `BAZISAZ_EDITOR`) sets
where it is when not at http://127.0.0.1:5180; only this computer is allowed. Nothing is written to the games folder
while working in the editor; `save_game` saves a copy there.

The tools are the same engine as `scripts/game.mjs` (shared in `scripts/gametools.mjs`) and the editor's
`src/editor/agentApi.ts`; there is no second engine.

## The catalogue

Both forms are made from the engine code by `npm run catalogue` (scripts/catalogue.mjs): a block's purpose is the
note on its type in `src/format/types.ts` or its block file, its example its `@example` (or what the editor starts
it with), its fields the type's members joined with the editor's fields. Do not edit them by hand; `npm test`
(scripts/catalogue.smoke.mjs) fails when they are out of date, when a block has no purpose or example, or when an
example does not pass the checks.

How to make a game, step by step, with the command line instead of MCP: `AGENTS-GAMES.md` at the top of the engine
folder.
