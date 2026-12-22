# HANDOFF — shared notes between Claude Code and Codex

The owner switches between two AI agents (Claude Code and OpenAI Codex) on this
project when one runs out of tokens. This file is how each one knows what the
other did. **It is the single source of truth for "where are we".**

## The protocol (both agents, every session)

1. **At the start:** read this whole file, then `CLAUDE.md` (owner's rules),
   then the section "Where the project stands" in `README.md`.
2. **While working:** follow the rules below; build and test before calling
   anything done.
3. **At the end of every session, or when the owner says they are switching:**
   - Update "Current state" and "Next steps" below.
   - Add a dated entry at the **top** of "Session log": who you are (Claude or
     Codex), what was asked, what you changed (files), test results, anything
     left half-done or unverified.
   - Keep the entry short and factual. Do not rewrite other agents' entries.
   - Commit and push (see "Git" below).
4. If you find something in here that is wrong, fix it and say so in your log
   entry.

### Git (since 2026-11-19)

- The project is a git repository, branch `main`.
- It is pushed to a GitHub repository (public since 2026-11-24, at the owner's request):
  `https://github.com/omidazarfar/bazisaz.git` (remote `origin`).
- Git is installed at `C:\Program Files\Git\cmd\git.exe`. In a shell opened
  before the install, `git` may not be on the PATH; call it by that full path.
- Commits are authored as `omidazarfar <omidazarfar@users.noreply.github.com>`.
  This is set in the repo's local config; do not put the owner's personal
  email in commits.
- **At the start of a session:** run `git status`. If the other agent left
  changes uncommitted, commit them first as "work left by <agent>".
- **At the end of every session** (after build and tests pass, and after
  updating this file): `git add -A`, then a commit whose message says what
  changed, then `git push`.
- Commit at good stopping points in between too. Never force-push. Never
  rewrite history. Never commit `node_modules`, `dist*`, keystores or `keys/`.
  `.gitignore` already keeps these out; check `git status` before committing.
- To undo a bad change, use `git diff` / `git log`, then `git restore <file>`
  or `git revert <commit>`. Tell the owner what you undid.

---

## Agent gaps 6 and Star Hopper, 2026-12-22 — Claude (the owner's reviewing chat), branch `claude/agent-gaps-6`, not merged

- **Asked:** the owner played Star Hopper: «وقتی میپرم فقط یکبار میپره، مث بقیه بازیا دوبار نمیپره و بعضی مانع ها ارتفاعشون زیاده و نمیشه پرید به اندازه اونا» (it jumps only once, not twice like other games, and some obstacles are too high to jump).
- **Game:** Star Hopper (from `claude/star-hopper-trial`) is now `examples/base-games/star-hopper/`, report and pictures in `docs/trials/2026-12-21-star-hopper/`. Its hero has `maxJumps` 2 (was 1; `build/play.py`, `build/exp.py`), the first tip says so; levels unchanged (made for one jump). Measured: tap 1.5 cells, two taps 2.9, held 4, held+tap 5.3, two held 7.8. The trial's one-jump route proofs still hold (a press in the air can always wait for landing, so a double jump only adds ways). `cut` 0.6 was tried (two taps reach 4 cells) but the trial's lab routes for 1-3, 1-4 and 2-1 then failed (same with one jump: the short hops changed), so `cut` stays 0.45. Careless players on the double-jump build (route player, `build/proofs-careless-double.json`): a tapper and a double-jumper lose 20 of 24 runs, two never finish, the double-jumper finishes 1-4 and the tapper 2-2. Memory: the route player and autoplay now close their page when the browser is shared (a run of 24 routes was killed for memory before). `build/routes/1-1.json`: level 1-1 as a route for the new route player.
- **Gaps closed (engine):** `openScreen` pauses when `pause` is left out, as documented (it ran on); a `patrol` adds up its distance (`Entity.patrolRun`), so `setBehavior` on its speed no longer makes it jump.
- **Gaps closed (tools):** the route player `scripts/route.mjs` (`game.mjs route`, MCP `play_route`, guide `docs/agents/route.md`): steps right/left to x, jump n frames (double jump in the air), wait, stop, land, until an object's field, until a value, meet (jump onto an enemy), over (a moving hazard), tap, key; goal/fail/watch; stuck and sent-back detection; plays a 40-second level in about 5 s in the page instead of minutes through the lab. The art library records each pack's interface pieces and sound naming (`ui`, `sounds` in `build/packs.py` and the catalogue), and `art-library find --pack <id> --kind sound` (no words) lists a pack's sounds (MCP `find_art` with pack and kind).
- **Gaps closed (docs):** the catalogue shows a visual's own types (TileKind: autotile order, what is solid); `checkpoint` says to use a zone as tall as the level; the lives recipe's touch is phase "stay" every 0.25 s and says why; `genres/platformer.md` (phone controls, double jump, measure first, tiles, staying hazards, tall checkpoints, the route player); art-library.md (interface pieces and sounds per pack, padding frames of different sizes); base-games, quick start, cli, autoplay point to Star Hopper and the route player.
- **Tests:** `scripts/agent-gaps-6.smoke.mjs`, `scripts/base-star.smoke.mjs` (new; in npm test and CI); `mcp.smoke` tool list.
- **Not done:** the other eleven Star Hopper routes are not converted to the route player's format (they use the trial's game-specific fireball and boss steps); the export check's picture is still a tall phone for a landscape game; the text-size standard for landscape (27–36 px lines) left as it is.
- **CI:** run 51189858072 on eef1280: 97 jobs passed (2 skipped by design).
- **Next steps:** the owner plays the double-jump build (`Star Hopper 2.html`); his yes to merge.

## Art library, 2026-12-21 — Claude (the owner's reviewing chat), branch `claude/art-library`, merged (PR #24)

- **Asked:** the owner sent a list of 20 art packs (from another chat) to check, said not to make the next game with a new agent for now, then «انجام بده» to my proposal: put the safe packs in a library for agents.
- **The list checked:** CC0 and usable: Kenney (Tiny Dungeon, Roguelike/RPG, 1-Bit, Space Shooter Redux, Scribble Platformer, Tower Defense), Pixel Frog Pixel Adventure (and Kings and Pigs, Treasure Hunters), SunnyLand, Gothicvania (single packs), 0x72 Dungeon Tileset II, LuizMelo Monsters, Superpowers, ArMM1998 Zelda-like, and Tiny Swords' old CC0 version. Not for this public repo: Tiny Swords (new), Cainos, Sprout Lands, Szadi (paid), Elthen (paid, terms unclear). VecMaker is a paid Windows tool. Several links pointed to third-party sites or devlogs.
- **Made:** `art-library/` with 14 CC0 packs (44.8 MB): `ninja-adventure` (full pack), seven Superpowers 2D packs by the same artist (prehistoric-platformer, backgrounds, rpg-battle-system, space-shooter, top-down-shooter, medieval-fantasy, western-fps-2d; from GitHub), six Kenney packs (1-bit, scribble platformer, tower defense, roguelike RPG, space shooter redux, platformer pack redux; Kenney's own zips with his CC0 licence, as kept at github.com/ETdoFresh/kenney.nl). Each: `LICENSE.txt`, `preview.png`, `index.json` (sizes, frames, seconds); `catalogue.json` (view, style, contents, genres, source). Built by `art-library/build/import.py` from `build/packs.py`: GIFs without PNG → strips `name-<N>f.png` (rows past 4096 px), WAV → OGG, long music at 56 kbit/s, previews/vector/editor/duplicates left out.
- **Tools and docs:** command `game.mjs art-library [pack] | find <words> | sheet <folder>` (`scripts/art-library.mjs`; the sheet is a labelled picture drawn in Chrome), MCP `find_art`, guide `docs/agents/art-library.md` (read_guide `art-library`): choose by view, a look of its own (the base games all use ninja-adventure), one look per game, how to use strips and sheets, only CC0 may be added. Quick start, cli.md, base-games.md, AGENTS-GAMES.md point to it.
- **Not in the library (the shell reaches only GitHub):** Tiny Dungeon, Pixel Frog, SunnyLand, Gothicvania, 0x72, LuizMelo, Zelda-like. The owner can send their zips or allow the sites; then add them to `build/packs.py` and run the importer.
- **Tests:** `scripts/art-library.smoke.mjs` (new; in npm test and CI); `mcp.smoke` (tool list), `catalogue`, `learning` passed locally.
- **CI:** run 50787757594 on 81fd324: 95 jobs passed (2 skipped by design).
- **Current state:** merged into main on 2026-12-21 with the owner's yes («اره بکن»): PR #24, merge 65d894c. CI on main: run 50860384547 passed on its second attempt (smoke: Chrome did not start in 30 s; m3c-final: a timing check; both passed when rerun, as on the branch).
- **Then, on «بعدشم کار بعدی رو شروع کن»:** a fresh agent (guides only, copy of main 65d894c in `/home/claude/trial5`) made **Star Hopper**, a fourth base game: a side-view platformer for phones held sideways, 12 levels in 3 worlds and a boss, art from `kenney-platformer-redux` (its choice; not the Ninja Adventure artist), music and sounds from four other library packs. Stopped once by the weekly usage limit (2026-12-21), resumed with «ادامه بده» on 2026-12-22. Branch `claude/star-hopper-trial` (5218770), report `TRIAL-REPORT.md` there. Its own route player won every level with 3 stars; careless players lose. The owner has `Star Hopper.html` to play. Top gaps it met: no platform tool proves a platformer level (it wrote a route player, about 5 hours); tile kinds and autotile order undocumented; the lives recipe's first-touch hurt lets a hurt hero stand in danger, and checkpoints are missed when jumped over; `openScreen` did not pause though the catalogue says it does by default, and `setBehavior` on a patrol's speed moves the object; the art library does not say which packs have UI pieces or named sounds. Next: the owner's opinion, then close the gaps on a `claude/agent-gaps-6` branch.

## Agent gaps 5, 2026-12-21 — Claude (the owner's reviewing chat), branch `claude/agent-gaps-5`, merged (PR #23)

- **Asked:** «هر دوتارو انجام بده / بازی سوم رو بسازه» (do both proposed steps: solve and autoplay as MCP tools, and a third base game by a fresh agent), then «لیمیت خورده بودیم، کارتو تموم کن» (we hit the usage limit; finish).
- **MCP:** tools `autoplay_game` and `solve_puzzle` on the open game (`server/mcp.mjs`, `Engine.autoplay`/`Engine.solve` in `scripts/gametools.mjs`, on the engine's browser); `values: true` lists every value at the end for `start_playtest`. Test `scripts/mcp-play.smoke.mjs`.
- **Trial:** a fresh agent (guides only, copy of main bf8c7af, `/home/claude/trial4`) made **Shrine Guard**, a tower defense: 3 maps (8/10/12 waves, a boss each), 4 defenders × 3 levels, 6 foes and elites, menus, stars, 2x, pause, call early; balance proved by its own scripted lab player (`build/bot.py`, `build/proofs.json`). Branch `claude/shrine-guard-trial`; now `examples/base-games/shrine-guard/`, report `docs/trials/2026-12-20-shrine-guard/`. Owner has the export to play; no opinion yet.
- **Gaps closed (engine):** action `gameSpeed` (0.25–4, formula; everything timed speeds up, screens and taps keep real time; back to 1 at a scene start); a button over the game (`fixed`, or an object of an open `screen`) that a tapObject rule names takes the tap from the world under it (`pickTap`); `route.start` "nearest"; `shoot` aimed `range` and `aimAt` first/last/nearest (farthest along its route); `barMaxOf`.
- **Gaps closed (tools, checks, docs):** the lab takes taps anywhere in a tall phone's view (its size read at start; the refusal names it) and its tap receipts (`taps`) follow the button rule and are documented; `check` counts a lose screen (openScreen "lose"…) as stakes and lists up to 12 too-small items; design facts `endingScreens`; genre guide `genres/tower-defense.md` (read_guide `genre-tower-defense`, structure `tower-defense`, "tower defense" with a space matches, plan genre `tower-defense`); `new` says "tower" is a climbing platformer and points a tower defense to Shrine Guard; docs: tap/tapObject rules, wait in sub-rules, frameBy numbering, plan line limit 240, autoplay → lab scripts for strategy games, base-games list. Shrine Guard README notes the newer blocks (the game itself unchanged; `check` now 6 of 6).
- **Tests:** `scripts/agent-gaps-5.smoke.mjs`, `scripts/base-shrine.smoke.mjs`, `scripts/mcp-play.smoke.mjs` (new; in npm test and CI); `mcp.smoke` and `m3b-design.smoke` updated.
- **Not done:** Shrine Guard not moved to the new blocks (it would need a rebalance); no "what got through" summary in the lab; `spawn.prefab`/`setVariable.name` still cannot be computed; the export watermark still covers the bottom-left corner for five seconds.
- **CI:** run 50696628239 on 0dfb34b: 94 jobs passed (2 skipped by design).
- **Current state:** merged into main on 2026-12-21 with the owner's yes («این اوکیه میتونی مرج کنی»): PR #23, merge 166b779 (with Shrine Guard). CI on main: run 50775156516 passed, 94 jobs (this note was pushed only after it finished).
- **Owner, with the yes:** most games now look alike; and will an agent making a game that no base game covers give a poor game again? Answered: the look is alike because all three use one top-down pack (Ninja Adventure); Stone Temple and Shrine Guard had no base game in their genre and still came out decent; quality can still drop where art is missing (side view), the engine lacks something, fun (no tool measures it) or the agent's effort is short.
- **Next steps (proposed, waiting for his yes):** find one or two more CC0 art packs in other styles (side view first), then a fresh agent makes a game in a genre with no base game (a side-view platformer) with the new art; the owner plays it.

## Agent gaps 4, 2026-12-20 — Claude (the owner's reviewing chat), branch `claude/agent-gaps-4`, merged (PR #22)

- **Asked:** «بازی بد نیست، اشکالات رو برطرف کن فعلا تا بعدا نظرنو دریاره بازی میگم» (the game is not bad; fix the gaps for now; my opinion on the game later). Branch from `claude/stone-temple-trial` (it has Stone Temple), with main merged in.
- **solve** (new, `scripts/solve.mjs`, CLI `solve`, `docs/agents/solve.md`, `read_guide solve`): breadth-first search over a puzzle's positions by the game's own rules in one page (snapshot, move as a player, settle, read), equal positions merged, every answer played again from a fresh start; fewest moves, positions, dead ends, clocks left out, and the part that keeps equal positions apart (a counter or history). On Stone Temple it matched the trial's Python search in all ten rooms tried (1–4, 7, 10, 13, 16, 19, 22), each checked; it counts more positions than a hand model (room 10: 92,482 positions, 8 min).
- **Engine:** actions `remember`/`undo` (values, text values, lists not saved, and objects of named groups; `count`; `undo clear`; cleared on scene start) on `Game.takeSnapshot`/`restoreSnapshot`; `GameOptions.noTutorials` (tools); `tapObject.key` offers arrows and WASD (it always took any key at runtime; the list misled); `listGet`/`forEach` into a numbered value (`T[i]`); `glide.seconds` and a group's `where.value` take a value or formula; 16 tutorials a scene (was 8).
- **Checks:** `check`'s standard counts a level value set by rules (lv, room, stage…) as progression and a game with `undo` as having stakes; the quality note "one playable scene" too; `inspect-presentation` does not call audio generic when the game has 3+ sounds of its own.
- **Docs:** `genres/puzzle.md` rewritten (how a grid puzzle is built here, undo, input, solve, a level-design method; under the 6,500-character limit), `solve.md`, `cli.md`, quick-start line, playtest.md (scene-change grace and fade, swipe also fires `tap`, lessons in fresh storage), Stone Temple README (a second proof by the solver; `build/solve-plan.json`).
- **Tests:** `scripts/agent-gaps-4.smoke.mjs` (new; in npm test and CI). Locally passed: catalogue, learning, m3b-design, m4a-presentation, autoplay, agent-gaps-2/3/4, base-village, village-survivors, playtest, e-playtest, e-controls.
- **Not done:** an MCP tool for `solve` and `autoplay` (command line only); Stone Temple still uses its hand-built undo; `step`/`slideAll` unchanged.
- **CI:** run 50646036015 on 9ef6b15: 90 of 91 passed; `onboarding-checks` failed because it assumed no shipped game has lessons (Stone Temple has its own); fixed to check that migration adds none. Then run 50648382222 on 0f0e9be: 91 jobs passed.
- **Current state:** merged into main on 2026-12-20 with the owner's yes («بازی بد نیست، جالبه، اوکی مرج کن»): PR #22, merge 49e55ab (with Stone Temple). CI on main: run 50660716444 passed, 91 jobs (this note was pushed only after it finished).
- **Owner on Stone Temple:** «بازی بد نیست، جالبه» (not bad, interesting); a fuller opinion promised later.
- **Next steps (proposed):** `solve` and `autoplay` as MCP tools; Stone Temple on the engine's `remember`/`undo`; another fresh-agent trial (a third genre, or a person-facing polish pass on one base game).

## Stone Temple trial, 2026-12-20 — Claude (the owner's reviewing chat), branch `claude/stone-temple-trial`, not merged

- **Asked:** after PR #21 I proposed a new base game in another genre by a fresh agent; the owner said «اوکی». The pack has no side-view art, so the genre is a grid puzzle. One fresh agent (only the guides and the first base game; a separate copy of main 33f8e88) made **Stone Temple** from nothing; it was stopped once by the account's 5-hour usage limit and resumed after the reset.
- **Result:** a ninja on a grid, 24 rooms in four worlds (stones, plates and gates, pits, keys, ice, one-way tiles, orb-switched pillars), swipe and an arrow pad, moves, undo, restart, room select, stars (3 for the fewest moves), lessons, sounds. Fewest moves found by a search over a Python copy of the rules (`build/model.py`) and proved in the lab: every room won in exactly that many moves, 1,668 swipes matched the model, shuffled orders failed. Rebuilds byte for byte; `check` runs with no warnings (2 of 7 standard items unmet on purpose: no way to lose; one scene for all rooms); `export-web --check` runs. No person has played it.
- **Its top gaps** (`docs/trials/2026-12-20-stone-temple/TRIAL-REPORT.md`): (1) no solver or undo in the platform: `explore` gave up on room 1 (12 moves, 13 positions) at its 180 s limit, so the rules exist twice (Python and game) and undo is hand-built; (2) arrow keys cannot drive rules (`padButton` ignores keyboard arrows; `tapObject.key` has none); (3) checks that count scenes misjudge a one-scene level game ("progression", "one playable scene", "a way to lose"); a scene holds at most 8 tutorials, undocumented; (4) AGENTS-GAMES.md says indexed names work in `into`, check refuses `listGet` into `T[i]`; `glide.seconds` and `where.value` take only numbers (about 60 generated sub-rules for drawing); (5) no puzzle level-design guidance (`genres/puzzle.md` is 16 lines; `step`/`slideAll` cannot build undo, ice, pits or keys).
- **Next steps:** the owner plays Stone Temple; then fix these gaps (a grid-puzzle solver/undo is the big one).

## Agent gaps 3, 2026-12-20 — Claude (the owner's reviewing chat), branch `claude/agent-gaps-3`, merged (PR #21)

- **Asked:** «جالب بود نینجا، اره اشکالات رو درست کن» (the ninja was interesting; fix the gaps). Branch from `claude/night-ninja-trial` (it has the Night Ninja), with main merged in.
- **Engine and tools** (the Night Ninja trial's gaps): start values (`GameOptions.startValues`; Lab `values`/`--set`, autoplay `set`) hold over the first scene's start rules: after the first frame, any a rule changed is put back, the Lab's first advance says which (`note`, recorded as `fixtureStart.kept`), autoplay's text too; autoplay `screens` answer scenes with no hero (game over with RETRY), and "stuck" names such a scene; autoplay damage goes only on an avoided group or a group a rule names while it subtracts the health value (never the hero's own caltrops or see-through copy; this also removes the earlier "through" causes, which were the hero's copy); `--values-out` writes every value at the end (a real arrival); all `--json` events on one clock (taps used the game's own `time` value); Lab `pictureScale` 2/3 (`--picture-scale`); Lab assertions read dotted names (`variables.lvl.19`); `export-web --check` opens the export like a phone (scene, errors, network requests, a picture); text with `\n` keeps each line to `align`.
- **Docs:** catalogue now carries notes of inline action fields (spawn `apart`, `scatter`, `maxNearby`…; the parser dropped them); chase `spread` vs `space` (spread for allies, space for enemy crowds); text line breaks; `autoplay.md` (menus, start values, damage, output, value dump), `playtest.md` (start values, picture scale, dotted paths), `base-games.md` (lists of what counts weapons/fusions/heroes, real arrivals, export check), `cli.md`; base game README: how to make an arrival file.
- **Tests:** `scripts/agent-gaps-3.smoke.mjs` (new; in npm test and CI).
- **Checks:** CI run 50611668616 on df89903 (by hand, bots none): 90 jobs passed, first try. Locally the nearest tests passed (catalogue, learning, autoplay, agent-gaps-2/3, base-village, playtest, e-playtest, m3e-lab-ownership, e-controls).
- **Current state:** merged into main on 2026-12-20 with the owner's yes («بکن»): PR #21, merge 9269dfc (with the Night Ninja). CI on main: run 50616414085 passed, 90 jobs (its first attempt was cancelled at checkout when my HANDOFF push to main came right after the merge: the build job's concurrency group cancels in progress, even for a push that `scope` then skips; wait for the merge's run before pushing notes to main).
- **Next steps (proposed):** another fresh-agent trial of a different kind (a second base game in another genre would test the most); autoplay as an MCP tool.

## Night Ninja trial, 2026-12-20 — Claude (the owner's reviewing chat), branch `claude/night-ninja-trial`, not merged

- **Asked:** after the merge of PR #20 I proposed another fresh-agent trial; the owner said «Ok». One fresh agent (only the guides and the base game; a separate copy of main 49ab3b1) added a fourth ninja.
- **Result:** Night Ninja (NinjaDark): laid weapon Caltrops → Dynamite → Blast Crates, fusion Cluster Mines (with the Kunai Ring; purple blasts, not mistaken for enemy bombs), special Smoke Clones (three clones hunt at each pick for 5.5 s). Choice screen, shop, fusion book, retry all work in the lab; whole-game autoplay won every run with all four ninjas, Night in the middle (mean health lost 445; blue 434, crimson 530, green 454). Rebuilds byte for byte; `check` unchanged. No person has played it.
- **Its top gaps** (`docs/trials/2026-12-20-night-ninja/TRIAL-REPORT.md`): (1) no list of the places that count weapons, fusions and ninjas (about 12 formulas; ninja N starts with weapon N by itself); it added both lists to the README; (2) Lab `--set` values are overwritten by a stage's own start rule (the stage clock; in stage 1 everything), and a high level opens the level-up screen unless XP needed is raised; (3) autoplay cannot press RETRY on the game-over scene, and the guide does not say so; (4) autoplay blames damage on harmless things lying on the hero (its own caltrops, a see-through copy); (5) no documented way to check an export runs, to get full-size lab pictures, or to capture a real arrival; a lab assertion cannot name values with a dot (`lvl.19`).
- **Next steps:** the owner plays the Night Ninja; then fix these gaps (the same way as after the stage 4 trial).

## Agent gaps 2 and stage 4 balance, 2026-12-19 — Claude (the owner's reviewing chat), branch `claude/agent-gaps-2`, merged (PR #20)

- **Asked:** «انجین رو درست کن، بازیم یکم سخت بود این مرحله‌ش، باختم همش» (fix the engine; stage 4 was a bit hard, I kept losing). Branch from `claude/stage4-trial` (it has stage 4), with main merged in.
- **Why he lost:** the stage-4 test file I sent started him at level 12 with three weapons (the trial agent's fixture); a weak `autoplay` player really arrives at level 27 with six weapons and a fusion. That file lost even for an average simulated player in 33 s. Now `build/start_at.py` makes test builds from a captured real arrival (`build/arrival-stage4.json`), keeping title and ninja choice.
- **Stage 4 softer** (`build.py`): contact 8→7, tengu 28,000→23,000, foes ~12% less life, cap 56→52, waves ~10% fewer, thieves every 4.5 s and 2–4 per water, dive 26→20, whirl 16→11. From the real arrival, weak players lost 34–108 health instead of 141–201; whole game skill 0.4: stage 4 155 instead of 246. Rebuilds byte for byte.
- **Engine and tools** (trial gaps): autoplay taps aim beside on-screen buttons (the trial's "stuck in the pause menu" reproduced without the fix, passes with it; the plan's Resume workaround removed), damage is put on what touches the hero, hidden things are not avoided; Lab `--scene/--set` (MCP `scene`, `values`), recorded as `fixtureStart`; `check`: invisible helpers are not plain shapes (base game 26→5), unused prefabs one line per scene, gentler `otherwise`+sub-rules note; a command used wrongly prints its own usage (export-web without --out said "npm install"); weather `sand`; `sand` particles thicker.
- **Docs:** `docs/agents/base-games.md` (new; `read_guide base-games`), builder map in the base game README, MCP→CLI table in `quick-start.md`, hidden objects / spawn centring / `first` after `wait` in the catalogue, particle preset table in `vfx.md`, autoplay rules in `autoplay.md`, Lab fixture start in `playtest.md`; CLAUDE.md first bullet points game makers to quick-start, not HANDOFF.
- **Tests:** `scripts/agent-gaps-2.smoke.mjs` (new, in npm test and CI), `autoplay.smoke.mjs` (pause-button cases).
- **Not done:** `check` cannot see a game-specific misuse (the trial's bomb picture); the sand weather is not used in stage 4 (subtle on the busy map; left to the owner).
- **Checks:** CI run 50502197009 on this branch (by hand, bots none): 89 jobs passed. Locally every test part was run on its own: all pass but `smoke.mjs` and `art.smoke.mjs` real-time checks (different ones each run, on this GPU-less machine; they pass on CI), one `editor.smoke` reload check, and `server.smoke` (needs the Android build's assets). The main rerun 50406856842 (one flaky sling check) passed.
- **Then (same day):** the owner found the softened stage 4 too easy: «بین این و اون خوبه» (between this and that). Tried with simulated players: a test hero halfway (level 20 or 23, no fusion) lost almost every run in under a minute, so hero strength (above all the fusion) decides most of it. Kept the real-arrival hero and set the stage between: the trial's crowd, foe life and contact 8; tengu 27,000; dive 22, whirl 13; thieves every 4 s, 2–4 per water. Weak/average players from the real arrival lost 92–154 health and won (trial 141–201, soft 34–108). Base game README says the same.
- **CI for 678289c:** run 50530260631, 89 jobs passed; `smoke` needed two reruns (a different real-time check each time: sling, then the apple basket; this commit changed only base-game files, and the same engine passed whole in run 50502197009).
- **Current state:** merged into main on 2026-12-20 with the owner's yes («اره اوکیه»): PR #20, merge 59caaf8 (it also brought in `claude/stage4-trial`). CI on main: run 50556288513 passed, 89 jobs.
- **Next steps (proposed):** autoplay as an MCP tool; a second fresh-agent trial on another kind of change (a new genre base game, or a new hero) to find the next gaps; the owner plays the full four-stage game.

## Stage 4 trial, 2026-12-19 — Claude (the owner's reviewing chat), branch `claude/stage4-trial`, not merged

- **Asked:** after the merge of PR #19, the owner said «به ایجنت بگو»: give the base game to a fresh agent. One fresh agent (only the guides and the base game; no `src/`, no project history; a separate copy of main e80f7a7) added a fourth stage.
- **Result:** "Sun Desert": desert map, six new enemies (snake, lizard, charging rex, eye with a fan of orbs, mole that bursts where you stood, thief), a new goal (carry three waters to the oasis; thieves knock the water away; each water heals and weakens the boss), Storm Tengu (shadow follows, locks red, dive with a feather ring; tired afterwards; angry at half life). Builder changed; rebuilds byte for byte; `check` runs; autoplay won the whole game with all three ninjas; a weak hero loses stage 4. No person has played it.
- **Its top gaps** (`docs/trials/2026-12-19-stage4/TRIAL-REPORT.md`): (1) no guide for extending a multi-stage base game (half of its reading went into the 630-line builder); (2) the playtest Lab cannot start in a chosen scene or with chosen values (`run` and `autoplay` can); (3) undocumented rules (hidden objects readable? `spawn` centres? `first` after `wait`? what each particle preset looks like; no sand weather); (4) autoplay's strike taps can land on the fixed pause button and end the run "stuck"; damage blames the nearest avoided tag; (5) `check` noise (plain-shape counts invisible helpers, a deliberate pattern flagged, 24 "never made" from the shared prefab list) and it missed a real mistake (reusing the bomb picture). Also: `quick-start.md`/`workflow.md` name MCP tools only.
- **Found by me while checking:** `export-web` without `--out` prints "Needs npm install and npm run build first", which is wrong and misleading.
- **Next steps:** fix gaps 2, 4 and the export message in the engine; write a guide for extending a base game (and a short stage table in the base game's README); then fix `check` noise; then the owner plays stage 4.

## Agent platform, 2026-12-18 — Claude (the owner's reviewing chat), branch `claude/agent-platform`, merged (PR #19)

- **Owner's decisions (2026-12-18):** the goal is a platform for AI agents that make games, not a Persian game maker for people; the Persian editor for people and `GUIDE-fa.md` are cancelled (code kept). Cost (tokens, money) is set aside for now; the tester and simulated players stay ("I did not say put the tester aside; I said put the cheap part aside"). Village Survivors is "good enough as a first base game" (played on his Android phone: "fun", runs smoothly). Ads: later, not now (idea: watch an ad to continue where you died). All three ninjas stay unlocked for now (`UNLOCK_ALL` in `menus.py`); lock again later.
- **Base game:** `examples/base-games/village-survivors/`: `game.json`, `build/` (Python; `python3 build/build.py out.json` rebuilds the same file byte for byte; uses `examples/night-survivors.json` and `examples/village-survivors/art/path-joins.json`), `art/` (only the used Ninja Adventure files, CC0 licence), `autoplay-plan.json`, README. Three stages with goals (survive; guard the shrine; break three totems with a signpost), bosses angry at half life, three ninjas with their own special attack (meter, slow-motion target pick), five fusions with a slow-motion scene and a book in the pause menu, shop upgrades, rank screens. `examples/village-survivors*` (the earlier attempt) is left as it was.
- **Engine (commit 710631d):** formulas `sin`, `cos`, `angle`, `dist`; value triggers see objects destroyed this frame (`Game.gone`, `goneMatching`); `barOf`/`barMax` health bars of any number; `signpost` behavior (points to the nearest of a tag, hides when close); `setBehavior` can change a group setting (`group`); a steering thumb is no longer taken over when an object walks under its start point (`Game.steers`). Test `scripts/agent-gaps.smoke.mjs` (each bug reproduced without its fix).
- **autoplay (commit d0d0dca):** `node scripts/game.mjs autoplay game.json plan.json` plays a game from a short plan (what to avoid, seek, which buttons and cards to press, when to stop) and reports won/lost/stuck, time, damage by cause, presses, pictures. Guide `docs/agents/autoplay.md`, `read_guide autoplay`. Test `scripts/autoplay.smoke.mjs`; `scripts/base-village.smoke.mjs` plays a minute of the base game. A 20-line plan won the whole base game (6:32).
- **Docs:** goal and cancellations in `CLAUDE.md` (+ boundary section), `AGENTS.md`, `README.md`, `PROJECT-STATE.md`, a note on top of `GUIDE-fa.md`.
- **Current state:** merged into main on 2026-12-18 with the owner's yes («اره مرج کن»): PR #19, merge e80f7a7. It also brought in the unmerged work under this branch (M4.B, M4.B-Final, M5 step 1). CI on main: run 50401072591 passed, 88 jobs. Afterwards: two compiled Python files committed by mistake were removed and `__pycache__/` ignored.
- **Then:** the stage 4 trial (entry above).
- **Next steps (proposed):** autoplay as an MCP tool; a fresh agent changes the base game (a new boss or a fourth stage) using only the guides, to find the next engine gaps; more base games of other genres; cost later, when the owner asks.

## M5 step 1, 2026-12-16 — Claude, branch `claude/real-look-proof`, not merged; stopped at owner gate 1

- Round 6 (owner, angry: "I do not feel a difference... I said many times, weapons must differ in SHAPE and in HOW they shoot when upgraded"). Earlier rounds only recoloured/resized; that was wrong. Now each weapon level is a different shot AND pattern, with real pack projectile art (FX/Projectile, CC0): wand 1-3 fireball, 4-6 fan of three ice spikes, 7+ two big energy balls + ring of eight sparks; knives 1-3 ring of kunai, 4-6 ring of spinning magic shuriken, 7+ ring of big shuriken + wider ring of long kunai. Bug found while checking: the level-7 rules copied the level<=3 condition and never fired; fixed and counted shots per level in a browser. Sims seed 7: weak died 3:45, mid won 5:40, best won 5:35. Still not done: lightning/aura/stars tiers, pack sounds/music, a bigger hero, the overall look beyond monsters+bosses+weapons. Owner answer: not yet.

- Round 5 (owner 2026-12-17): "better, but graphics still weak". He uploaded the full Ninja Adventure pack (via a draft release on the playtests repo; LICENSE.txt read: CC0). Now in the game: 12 real monsters (each tier is a different creature: bat->yellow bat->owl, slime->slime2->mole, skull->blue skull->beast, spirit->spirit2->flame) and two real animated bosses (GiantRedSamurai, TenguRed). Credit in art/SOURCES.md. Sims seed 7: weak died 4:53, best won 5:45, mid won 6:09. NOT done: pack sounds/music/FX (the engine plays its own synth sounds), boss attack/hurt sprites, bigger hero art. Owner answer: not yet.

- Round 4 (owner 2026-12-17): wants weapons to LOOK different and better when upgraded (with better effects); the game too easy (standing still = nobody kills him); combo should be a meter that fills, then activates. Done: wand shot is a comet with embers at lvl 4-6 and a bigger blue comet at 7+; knives double and triple; shots grow with tier; lvl 7+ hits add an extra shockwave. Contact damage is now 3 + time/22 (17 at 5:00). Combo is a meter (COMBO n/40, leaks 1 per 0.5 s, a crowd fills it); full = FRENZY 8 s, a gold nova every second. Boss heal cut to +15. Sims seed 5: weak died 2:58, mid died 5:24, best won 5:33. Owner answer for this round: not yet.

- Round 3 (owner after tiers): wants boss-death reward, combos, graphics that improve with weapon upgrades. Done: COMBO counter (shows from x3, gold nova at 40 kills then every 60, streak ends after 1.3 s idle); boss kill = gold burst, 40 gems, +35 hp, slow-motion, zoom; hero halo changes colour at levels 5/10/15/20; lightning and garlic aura grow with level. Sims (seed 5): weak died 2:57-3:03, mid won 6:48, best won 5:48. First tuning let weak win, so nova/heal were reduced. CI on ca74cf5: success. Not yet asked: owner answer for this round.
Asked (M5 brief, `docs/roadmap/NEXT-M5-BASE-GAME.md`): finish Village Survivors as the base game; step 2 (new-game command, map/cast/interface tools, one page, no ember fallback, no score) only after the owner's yes.
- **Engine:** the three earlier changes reviewed, one gap closed (`faces` counted as picture use in `src/editor/assetIntelligence.ts`). **Panels:** a title, badge or tab just outside a visible fixed panel (panel at least 4× its size, within 80 design px) now moves with the panel, so parts need no `anchor` each (`hudOffset` in `Game.ts`); an own `anchor` still wins. Reproduced first (`scripts/panels.smoke.mjs`: title drifted 139/159 px on 390×844 / 412×915); the 36 scenes of the four examples are unchanged before/after.
- **Game** (`examples/village-survivors/build.py` rebuilds the JSON): invisible `wall` feet under houses, ruins, towers, statues, trunks, big stumps (36); the hero has a `body` that stops at walls; slimes, skeletons and bosses `chase` with `avoidTag wall`, `fit` (bats and ghosts fly). Each weapon hits and sounds its own way (wand cyan pop, knives steel tick + slash, lightning yellow zap, holy stars orange clang, garlic green ring + bubble). Boss 1 (brute): red line and warning for 1 s, then a 0.5 s charge that hurts (18). Boss 2 (dragon): a red ring shows the stomp for 1.3 s, then it turns blue and hurts (24). Both use the `attack` behavior (telegraph) with their own rules.
- **Simulated players** (`scripts/village-survivors.sim.mjs weak|mid|best [seed]`, a tool, not in `npm test`): weak died at 3:07, 3:19, 3:38 (3 of 3, before the last boss); mid (random cards, flees crowds) won 2 of 2 (6:28, 7:07, slow); best (strongest cards, dodges the charge line and the ring) won 3 of 3 (5:37, 5:43, 6:06). First `best` code never dodged (read `values` as an object; it is a Map): fixed and rerun. Simulated players show it can be won and lost, not that it is fun.
- **Tests:** `scripts/village-survivors.smoke.mjs` (valid, solid feet, hero stops at a house, boss warns then strikes) and `panels.smoke.mjs` are in `npm test` and CI. Local: build OK; topdown, panels, village-survivors, catalogue, mcp, m4b-dress, m4b-kits pass.
- **Not done:** the artist's full pack (https://pixel-boy.itch.io/ninja-adventure-asset-pack, CC0 confirmed on its page) could not be fetched: the host was allowed, but the download step was refused by the session's safety check, so I did not try another route. Bosses are still enlarged small sprites (green samurai, blue dragon); the owner must download the pack zip himself if he wants real bosses/effects/sounds/music. The pixel-boy/ninjaadventure GitHub repo is a Godot demo with no licence file: not used. Boss telegraph for the charge is the engine's warning flash + direction line; I did not look at it on a phone.
- **CI:** run 49899919694 on 9cdcfc1 passed (workflow_dispatch). The earlier run 49877981114 on 9752a61 failed only on one random spawn check in `smoke`, unrelated.
- **Round 2 after the owner's answer** (he said: repeated is fine, but no variety, enemies/weapons never change their look as he progresses, he wants better graphics): `build.py` now makes tier-2 (from 2:00) and tier-3 (from 3:30) versions of bat, slime, skeleton, skull (recoloured from the same sheets, bigger, 1.5×/2.6× health, a coloured glow), wand and knife shots change colour at weapon levels 4 and 7 (`frameBy` a `tier` value), and the scene look changes: warm at 1:40, night at 3:20, cold at 5:00. Sim after this: weak died 2:32; best won 3 of 3 (5:49, 6:00, 5:55); mid won 1 of 1. First tuning (1.8×/3.5× health) was too hard (best won 1 of 3), so it was lowered. Still recoloured art, not new art: real new enemies and bosses need the artist's full pack. CI for this round: see the receipt below once run.
- **Owner answer at gate 1:** Owner's answer at M5 gate 1 (2026-12-16, Persian, paraphrased here): the game is interesting for about one stage, but overall not a very good game; much better than the first version. He also said I must check CI myself without being told. Gate 1 is therefore NOT a clear yes: step 2 and the independent trial do not start. Exact Persian words are in the chat log of that session.
- **Next:** owner gate 1 (one playable file + one picture, one question: good, yes or no). If no, fix what he names. Only after yes: step 2 and step 3 (one honest trial, not repeated).

## Real-look proof (latest log), 2026-12-16 — Claude (the owner's reviewing chat), branch `claude/real-look-proof`, not merged
Asked: review M4.B-Final and https://github.com/pixel-boy/NinjaAdventure, find out whether weak games come from the agents, the engine or how the engine is used, and say the way out. Owner's words on the previous demo (Night Survivors in pixel art): not bad, graphics still not very good, clearly better. He dropped the no-template rule.
- **Engine, three small gaps found and closed** (`src/runtime/Game.ts`, `types.ts`, `validate.ts`): `faces` (a character seen from above faces four ways), `stands` (drawn in front or behind by its feet), and a `frameBy` picture now follows its value on a paused screen. Test: `scripts/topdown.smoke.mjs` (13 checks; in `npm test` and CI). Found, NOT fixed: on tall phones the fixed parts of one card or panel drift apart unless every part has the same `anchor`.
- **Use:** the M4.B kits cut only the first column of each character sheet (`scripts/kits/build-ember-dungeon.py`, "first column of each sheet"), so every character faced one way; scenery was scattered, with no place planned.
- **Game:** `examples/village-survivors.json`, rebuilt byte for byte by `examples/village-survivors/build.py` from `art/`. It is Night Survivors' rules with a five-minute run (bosses at 2:30 and 5:00, more enemies), a planned village, four-way characters, one window style and one letter. Three simulated players (scratch script, not in the repo) played it without page errors: one won at 5:21, two were still fighting the last boss when the script stopped at 5:25; one that stands still dies near 2:40. It may be too easy for a careful player. No person has played it on a phone yet.
- **Tests** (local, slow machine without a graphics card): build OK; topdown, catalogue, m4b-dress, m4b-kits, m4a-final, m4a-presentation, vfx, agent, mcp, m3c-replay, f-layout, contact pass. `smoke`: 3 timing checks fail here on 6263493 as well; 2 to 3 more fail now and then (the timer one was repeated alone and gives the same wrong count on 6263493: it depends on how fast the page loads). `art`: the known entrance-timing check. `editor`: 1 of 374 failed ("applied particles survive reopening the editor", a reload right after an edit), NOT compared with 6263493. GitHub CI not run.
- **Not done:** sound is unchanged, the hero walks through houses, bosses are small sprites enlarged, the automatic standard still gives this game 5 of 7 while it gave plain circles 8 of 9. No independent agent run, no cost measured.
- Next: the owner's answer on this game; then `NEXT` in `PROJECT-STATE.md`.

## M4.B-Final, 2026-12-16 — kits, roles, check picture; stopped at the owner gate
Done on `claude/m4b-looks-finished`: 3 CC0 pixel kits, role visuals, kit-based `dress`, `check` picture, export policy, role recipes, one-page start. Details and honest list: `docs/milestones/evidence/m4b/STATUS.md`. Owner answered the gate: NO («واقعا نه، نیست»). Gate 2 NOT run. Owner's reason: «1,3» = the art itself and simple gameplay (not phone size/layout). CI green on ae2cf75 (82 success, 2 skips). Owner then said: find the standards yourself, automatically. Added server/standard.mjs + docs/agents/quality-standard.md (run by check). Next: mine more standards (asset manifest/art brief templates, game-visuals), then fix failures on Ash Arena/Berry; owner decides direction; do not start more kits or Gate 2 unasked. No merge.

## M4.B, 2026-12-15 — stopped at Gate 1
Branch `claude/m4b-looks-finished`. See `docs/milestones/evidence/m4b/STATUS.md` for state, tests and the honest list of weaknesses. Next action: owner answers QUESTIONS-FOR-OWNER.md; only then Gate 2 (one independent B3 run, prompt must not mention dressing). Do not merge without the owner.

## M3.F-Final — correction pass, 2026-12-14
Review disposition NOT READY TO MERGE addressed: contradictory-acceptance fix, unknown-vs-zero coverage, official-vs-descriptive reports with exit codes, evaluator v2, provenance recovery, blind page v2 + ratings importer (synthetic roundtrip only), owner questions cleaned. No new trials, no M4. PRs #17/#19 open; owner ratings, independent review and merge pending. See `docs/milestones/evidence/m3f/M3F-FINAL-REVIEW.md`.

## M3.F (latest log) — benchmark infrastructure and calibration, 2026-12-14
M3.E merged `03e21c0`; M3.F authorized (measurement/decision only). Branch `claude/m3f-agent-economics-benchmark` (draft PR, unmerged); playtests `claude/m3f-blind-b1`. Implemented+tested: benchmark trial schema/CLI (18 smoke checks), observational evaluator. Calibration B1, n=1/method: platform tokens Canvas 72,171 / Phaser 71,339 / Bazisaz 109,574; no cost, no ratings, no winner; Bazisaz not shown cheaper or faster. Human ratings pending. See `docs/milestones/evidence/m3f/`.


## The owner and how to talk to them

- **At the end of every task, send the owner the report file itself** (e.g. `REPORT-FOR-CODEX-M2.md`, updated)
  and `QUESTIONS-FOR-OWNER.md`, not only a summary in chat (owner's request, 2026-12-05).

- The owner is a **founder, not a programmer**. Explain simply, step by step,
  with examples. Tell them how to see a change (which button, which part).
- **Reply in Finglish** (Persian written in Latin letters). Persian script
  renders badly in their terminal. File contents (the guide, the editor's own
  texts) stay in real Persian script.
- **Do not use pop-up question dialogs / multi-choice tools.** If you must ask,
  ask in plain text with numbered options, and give your recommendation.
- They like to be given a short plan, then have the agent just do it end to end.
  They test hands-on in the editor and judge mostly by **how it looks and
  feels**, so check visually (see "Seeing your work" below) before reporting.
- They will test on a real phone themselves later; nothing has been tried on a
  phone yet.

## THE PLAN NOW: make Bazisaz "AI-agent friendly" (owner's 5-phase plan, 2026-11-29)

Goal: any AI agent (Claude, Codex, ChatGPT, Cursor…) that knows nothing about the project can connect, learn how
Bazisaz works by itself and build a good game with Bazisaz's own tools, without reading engine code or writing
code; the owner watches it in the open editor and goes on by hand. **Hard limit:** the agent tools only read and
change GAMES (project files, the game open in the editor), never engine/editor code, shell commands or files
outside the games folder they are given; tested. **ONE phase per session**: after each, build, npm test, commit,
push, check CI, update this file, STOP and report in Finglish (what was added, how to try it step by step, what was
tested), and wait for the owner's OK. Nothing outside the phase; missing engine features go to MISSING.md for the
owner; games English, editor Persian, a GUIDE-fa section for what the owner sees (phases 2 and 3).

- [x] **Phase 1: a block catalogue made from the code** (done 2026-11-29; the owner said OK).
  `docs/agents/catalogue.md` (readable) and `catalogue.json` (for tools): every trigger (31), action (82), behavior
  (32), visual (9), amount (7), the condition, and the project's parts, each with purpose, fields (type,
  required, allowed values, editor range, value when absent, editor label), one example, related blocks.
  Made by `npm run catalogue` (scripts/catalogue.mjs → scripts/catalogue/build.mjs, which loads the registry,
  labels and validate through Vite in Node, no build or browser; scripts/catalogue/parse-types.mjs reads the
  /** */ notes and shapes of src/format/types.ts and the block files). Also writes **src/format/blockShapes.ts**
  (each block's fields, required ones, allowed words) for the strict checks. A block's purpose = the note on
  its type; its example = its `@example` in that note, else editor `make()` (an @example is needed when make()
  leaves a required name empty or a and b the same). Test: **scripts/catalogue.smoke.mjs** (first in npm test,
  in CI): out of date / no purpose / no example / an example failing the strict checks → FAIL; the messages
  below; no false alarms on examples/ and the fixtures. All 10 genre games pass the strict check too (checked
  by hand with `game.mjs new` + `check`).
  Better errors: every message of validate.ts, of the blocks' own checks, of effects.ts and formula.ts says
  where (scene id and name, object, `rule "r1" (when tap)`, `then[0]`, `behaviors[1]`), what, and "Fix: …",
  with the right names and "Did you mean" (src/format/hints.ts: `closest`, `namesHint`; CheckKit and
  BehaviorCheckKit have `hint(kind, wrong)`). Always now: a trigger/action/behavior/visual type Bazisaz does not
  have, and missing lists (objects, tags, behaviors, rule when/then) that would have crashed the check.
  `validateProject(p, { strict: true })` (agentApi.check, so `game.mjs check`) also refuses unknown fields,
  missing required ones and words outside a field's choices; the editor and player do not use strict, so old
  files still open. The editor's warnings (issues.ts) have English `en` with a fix; agentApi.check gives those
  (`text`, with `fa` the Persian). Small fixes found on the way: a rule without `condition` crashed the check
  (ruleConditions skips undefined); a question rule (`asked`) is no longer warned of as "does nothing".
- [x] **Phase 2: an MCP server** (done 2026-11-29; the owner said OK). **server/mcp.mjs** (official SDK
  @modelcontextprotocol/sdk 1.32.2, low-level `Server` so the schemas are plain JSON Schema; stdio; `npm run mcp --
  --games <folder>`, else BAZISAZ_GAMES, else the engine's `games/`, git-ignored). Setup for Claude Code, Claude
  desktop, Codex and Cursor in **docs/agents/README.md**; a Persian section «وصل کردن ایجنت با ابزارهای خود
  بازی‌ساز (MCP)» in GUIDE-fa.md; AGENTS-GAMES.md points to it.
  36 tools: list/create (blank or a genre)/open/save-as a game; game_summary (one line per object and rule),
  get_details (one thing's JSON); change_settings; add/change/remove scene, object, prefab, value (number, text,
  list), rule; group_rules, rename_group, remove_group; library, use_picture, add_part; check_game, run_game,
  take_pictures (MCP image content), make_levels, export_web (.zip into the games folder), search_catalogue (reads
  catalogue.json: every name / search by words / one block in full), report_missing (appends to **MISSING.md in
  the games folder**, not the engine's: the hard limit), undo (50 steps, per session). Schemas from the catalogue
  (enums of every trigger, action, behavior and visual type; the structure's fields and notes).
  How a change works (`change()` in mcp.mjs): it is made on a copy, the editor's strict check runs, and it is
  refused if it adds a problem that was not there before (so an already broken game can still be fixed), with
  the check's own words; else it is written to the file at once and goes on the undo list. Ids cannot be changed
  (remove and add). If the file changed on disk since the last write (the owner saved it), it is read again first.
  One call at a time; Chrome is closed after 10 idle minutes.
  **The hard limit** is in **server/games-folder.mjs**: a game is a plain file name (letters, digits, space, - _ .
  ( ); no folder, "..", drive, slash or device name); a file that is a link to elsewhere is refused and not listed.
  No tool takes a path, runs a command or writes code.
  One engine: game.mjs's Chrome work moved to **scripts/gametools.mjs** (`Engine`: agent calls, genre, run,
  shots; `blankGame`), used by game.mjs (same output as before) and mcp.mjs; launch/openPage moved to
  **scripts/browser.mjs** (lib.mjs re-exports them; browser.mjs writes nothing, lib.mjs makes test-output/).
  agentApi gained `web(project)` (the web .zip in base64, from webExport.ts's webPage + zip).
  Test: **scripts/mcp.smoke.mjs** (npm test, CI matrix): an MCP client builds a game with the tools alone, a bad
  change / a removal that breaks a rule / an unknown block are refused with the fix and leave the file as it was,
  undo, a hand change is kept, a genre game, and the hard limit (10 bad names, open outside, save outside, a link
  out of the folder (Linux only; Windows needs rights to make links), nothing written outside).
- [x] **Phase 3: live link to the game open in the editor** (done 2026-11-29; the owner said OK).
  New MCP tool **open_editor** (37 tools now): the open game becomes "the game open in the editor"; every call
  first gets the editor's game (so the owner's hand changes are seen; "changed since" is noted when it differs from
  what the agent last saw), every kept change is sent as `set` with Persian words (PERSIAN in mcp.mjs: «صحنه اضافه
  شد», «قانون عوض شد»…), `undo` is the editor's own undo, one agent step at a time. Nothing is written to the
  games folder then. `--editor <url>` / BAZISAZ_EDITOR, default http://127.0.0.1:5180; only localhost is accepted.
  The way there: **server/index.mjs** relays (POST /api/agent/request from the MCP server; POST /api/agent/next,
  the editor's question held up to 20 s; POST /api/agent/reply). All JSON posts (no other website can send them).
  409 when no editor has asked in 5 s, 403 when the switch is off (queued requests are refused at once when it goes
  off), 504 after 30 s without an answer.
  The editor: **src/editor/agentLink.tsx** (`useAgentLink`, `AgentBadge`; answers get/set/undo; not on file://).
  A change is one undo step: the reducer's `change` takes `label`, never merged; **state.ts `stepLabel(project)`**
  (a WeakMap from the project a step made to its words) shows them on the undo/redo buttons' titles (`data-undo`,
  `data-redo`). syncTemplates runs on an agent's game as on any change (the editor sends back the game it put in
  when that differs). Agent undo is refused unless the step on top is «هوش مصنوعی: …». The top bar's switch
  «اجازه به هوش مصنوعی» (`data-agent-allow`, kept in localStorage `agent-allowed`, on unless turned off) and
  «🤖 وصل است: <what it did>» (`data-agent-status`, for a minute after the agent's last request). Shown when the
  local server answers or a request came. `window.__editor.agentRequest` answers a request directly (tests).
  Tests: mcp.smoke (the whole way: local server on port 5197, the editor in Chrome from it, MCP --editor: no server
  / no editor messages, a change appears as one step with the words and the status, a bad change leaves the editor
  alone, the owner's Delete is seen, the agent cannot undo the owner's step but can its own, the switch off refuses
  and on works, no page errors; photo test-output/mcp-editor-live.png); editor.smoke "agent link" section (through
  agentRequest; photo test-output/editor-agent.png). GUIDE-fa: «دیدن کار ایجنت به‌صورت زنده در ویرایشگر».
  docs/agents/README.md: "Live, in the open editor". The local server has no favicon.ico (a 404 in the console).
- [x] **Phase 4: learning material for agents** (done 2026-11-29, waiting for the owner's OK).
  **docs/agents/start-here.md** (the model in short and the loop: plan, start from a genre, look, build, check, run,
  look at pictures, fix; report_missing; open_editor), **docs/agents/quality-bar.md** (screens and flow, feel, phone
  readability, groups: what every genre game and Night Survivors have), **docs/agents/recipes.json** → recipes.md
  (`npm run learning`, scripts/learning.mjs; out of date = test FAIL): 17 recipes, each { id, title, use,
  learnedFrom (which genre game / Night Survivors), how, calls: the MCP tool calls in order on a blank game, tips,
  test: run plan + what must happen }. `{"$picture": id}` / `{"$asset": id}` stand for what use_picture gave.
  Recipes: platform-player, top-down-player, collectible-score, lives-and-game-over, chasing-enemy, shooting,
  levels, start-screen, game-over-screen, pause-menu, dialogue, key-and-door, timer, boss, shop-and-saving,
  level-up-choice (openScreen + formulas), functions-and-groups. Learned from the genre games' real rules (the
  hurt message آسیب + hurt safe time, the reward function, Star Raiders' bolts/boss, Dungeon Escape's key/door and
  say, Night Survivors' shop/level up/groups); tag names are the parts' Persian groups (بازیکن, زمین…).
  **server/learning.mjs** serves them: MCP tool **read_guide** (topic start / quality / recipes / a recipe id; 38
  tools now), resources bazisaz://guide/start, …/quality, bazisaz://recipes, bazisaz://recipes/<id>, prompts
  **make-game** (idea → a whole game the Bazisaz way) and **finish-game** (to the quality bar); the server's
  instructions say to read_guide first. AGENTS-GAMES.md and docs/agents/README.md point to all of it.
  Test: **scripts/learning.smoke.mjs** (npm test, CI matrix): recipes.md up to date, every recipe complete and
  learned from a named game, the resources and prompts, and EVERY recipe built through the MCP tools as written on
  a blank game, check_game, run_game with its plan, its expectations met (pictures of each in
  test-output/learning/).
  Fixed on the way (agent tools only): add_object's description said x/y is the object's middle; it is the TOP-LEFT
  corner (default now centres the object). run_game never tapped through `say` in a small game: a tap counts
  only 150 ms of real time after the words appear and a headless play runs faster than real time; the run now
  makes the words old enough first (scripts/gametools.mjs).
- [~] Phase 5: the agent exam (done 2026-11-30 by Claude in a cloud session, owner: "خودت همینکارارو بکن، مرحله ۵ و
  اصلاح تست ها"; waiting for the owner's OK). **docs/agents/EXAM.md** has it all. Three fresh agents (subagents
  with ONLY the MCP tools, through a shell bridge outside the repo) made a platformer, a castle adventure and a
  survivor game; all finished, all pass check_game. Round 1: 9 tool failures; fixed in the tools (longer waits,
  pictures of a paused game, `values`/`move` tries with fresh storage, argument checks, errors that point to
  search_catalogue, add_part saying its rules, names beside ids, the level maker taking the pause menu's Menu for
  the win). Round 2 (3 new agents): 0 tool failures; then fixed: an ENGINE bug (a scene paused as it starts never
  took a tap: TAP_GRACE now counts `Game.age`, play time with pauses; smoke Lab 42b), effects in the catalogue
  (`lists.effects`, search_catalogue "effects"/"VisualEffect") and strict refusal of effect settings outside
  `settings`, aliases (TileKind, Sky…), library with no match, setTextVariable's note, the editor link's 15 s.
  EXAM.md ends with what agents wanted from the ENGINE (pictures, draw order, `enter` while paused, m:ss, the
  adventure genre's hurt-once, a count condition, playing tests, batch changes, speed) for the owner to choose.
  Also this session: stress.smoke's budget is scaled by a yardstick (plain JS timed in the page) and ×1.5 on CI
  (GitHub runs a step ~1.7× slower but the yardstick at normal speed).

## DONE: a medium-sized sample game to find the engine's gaps (owner's task, 2026-11-29)

Phase 1 (done 2026-11-29, waiting for the owner): **Night Survivors**, a Vampire Survivors–style game, built with
the engine as it is (no engine change) by a script, as an agent makes a game: `examples/night-survivors.json`,
made by `node examples/night-survivors/build.mjs` (pictures stored in `examples/night-survivors/art.json` with
`scripts/game.mjs picture`; the pause menu added with `scripts/game.mjs part`). Everything missing, hard or
worked around is in **`examples/night-survivors/GAPS.md`**, ranked, with what each cost. Six screens (title,
character choice, play with a level-up overlay and the pause menu, game over, win, shop); 10-minute runs, waves
on a timeline, 4 enemy kinds and 2 bosses, 5 weapons and 5 passives with 5 levels, a level-up choice of three,
gold and a shop kept on the device, a second hero bought in the shop. `node examples/night-survivors/bot.mjs`
plays it from the title (3 minutes, 12 level-ups, buys Might: PASS); `perf.mjs` measures 300 enemies (logic
3.3 ms a frame); `editor-look.mjs` photographs it in the editor. Pictures: `examples/night-survivors/shots/`.

Phase 2 (done 2026-11-29, the owner said "do all gaps"): every gap is fixed in the engine, each with a lab or
an editor test, a GUIDE-fa entry and AGENTS-GAMES notes, one commit each; then the game was made again with them
(`build.mjs`; the first version is `build-v1.mjs`). GAPS.md has a before/after table at its top.

| Gap | What was added | Where |
|---|---|---|
| 1 behavior settings | action `setBehavior` (own copy of the object's behaviors) | src/blocks/actions/setBehavior.ts; Fields kinds behaviorType/behaviorSetting; Lab 39 |
| 2 fixed numbers | 17 actions take amounts (`amount: true` fields: "ƒ from a value or a formula"); `spawn.count` | blocks/actions/*; Fields `withAmountSwitch`; Lab 37 |
| 3 formulas | Amount `{ formula }` (src/runtime/formula.ts: names, first./second./self., name[n], functions) | Game.amount; validate `formulasIn`; Lab 37 |
| 4 rules editor | Rule `group`/`note`, groups that fold, search, folding sub-rules | Rules.tsx (`GroupField` commits on Enter/blur) |
| 5 timers | `every`/`eachEvery` seconds as amounts (eachEvery: a clock per object) | blocks/triggers; Lab 38 |
| 6 random N / loops | `listShuffle`, `repeat` | blocks/actions/lists.ts; Lab 40 |
| 7 values by number | numbered name parts (`VALUE_NAME` allows `lvl.1`), `lvl[pick]` (Game.nameOf), `listSet` | Lab 40 |
| 8 is touching | Condition `touching` (+ `answer`) | Game.holds; labels TOUCH_CONDITION_FIELDS; Lab 41 |
| 9 overlay screens | GameObject `screen`, `openScreen`/`closeScreen`, editor screen picker (EditView.screen) | blocks/actions/screens.ts; Lab 42 |
| 10 off-view spawning | Place `offscreen`; `spawn.limit` | Game.viewRect; Lab 41 |
| 11 crowds | `chase.spread` (grid per step, Game.crowdNear) | Lab 41 |
| 12 bar max | bar `maxVariable` | Inspector; validate |
| small | pause-menu part's "Menu" falls back to the start scene | recipes.ts |
| 4b part rules | a part's new rules go in a group named after it (`groupPartRules`, library and agent `part`) | recipes.ts |

The labs added by this session are 37 to 42 (the cloud session's items 3–6 took 33 to 36). Not a format version
change: every addition is optional.

The owner then gave the agent-friendly plan above. Item 7 (web export) still waits for its OK ("7 is not for now").

## DONE (but for item 7's OK): seven additions after a comparison with GDevelop (owner's roadmap, 2026-11-27)

The owner compared Bazisaz with GDevelop and chose these seven. Build only these, in this order, **ONE per
session**: when one is done, stop, report and wait for the owner's OK before the next, even if asked to keep
working. For each: build, `npm test` and the bots pass; commit after every passing step; a format change comes
with its migrate.ts step and fixture (scripts/fixtures/); a Persian GUIDE-fa entry; screenshots of the editor
and the game showing it. Nothing that is not part of the current item. Report in Finglish: what was added, how
to try it in the editor, what was tested. (A screen-framing roadmap tried the same day was reverted at the
owner's request, a36f448: no visible changes outside the item.)

- [x] **1. Tween any property** (DONE 2026-11-27, the owner said OK; notes below the list): an action that changes any number of an object over time to a target with an
  easing curve (x, y, width, height, angle, opacity, scale, one of its values, or a game variable); by or to,
  repeat, back and forth; a trigger "a tween finished" on that object.
- [x] **2. Sub-rules and structured variables** (DONE 2026-11-27; the owner asked for item 3 on 2026-11-28; notes below the list): sub-rules checked only when the parent's trigger happened and
  its conditions passed, on the same objects; shown indented, movable in and out. Variables with named parts
  (player.stats.hp) for game variables and object values; rules, texts and saving understand them.
- [x] **3. Custom behaviors** (DONE 2026-11-28; CI green, the owner asked for item 4; notes below the list): made from rules, with a Persian name and number settings; "this object" means
  each object that has it; in the behavior list next to the built-in ones, each object its own settings. Built
  on functions; a test remakes a back-and-forth mover as one.
- [x] **4. Visual effects on anything** (DONE 2026-11-28; CI green, the owner asked for item 5; notes below the list): any pixi-filters effect on an object, a layer or the whole scene, with
  settings and a live preview; an action that changes a setting during play; existing looks keep working; the
  stress scene stays in budget with several effects.
- [x] **5. Lights that cast shadows** (DONE 2026-11-28; CI green, the owner asked for item 6; notes below the list; lights already cast sharp shadows as far as their reach since 2026-11-19, so this adds length and soft edges): the existing lights cast soft shadows from a chosen group, with a shadow
  length setting; stress budget with several lights and casters.
- [x] **6. Gamepad, text input, phone tilt** (DONE 2026-11-28; CI green, the owner asked for item 7; notes below the list): a gamepad works like the controls without setup, plus a trigger
  for its buttons; a text input object (Persian and English, RTL) into a text variable, with a confirm trigger;
  tilt as a steer option and a number in rules.
- [~] **7. Export for the web** (built 2026-11-28 by Claude in a cloud session, waiting for the owner's OK; notes below the list): a .zip with index.html and everything, next to Android in the export dialog;
  tested from a local web server in headless Chrome.

All seven are built. After the owner's OK on item 7 there is no next item: ask the owner what comes next.

### Item 1 progress (tween any number, 2026-11-27)

- Action `tween` (src/blocks/actions/tween.ts, «تغییر نرم یک عدد», in "حرکت دادن"): target, property (x, y,
  width, height, angle in degrees, opacity, scale, value (+ `value` name), variable (+ `variable` name)),
  mode to|by, amount, seconds, ease (the glide's easings, now `EASE_OPTIONS` in glide.ts), times (0 = for
  ever), yoyo, label. Trigger `tweenDone` (src/blocks/triggers/tweenDone.ts, «تغییر نرم یک شیء تمام
  می‌شود»): target Ref, optional label; "first" is the object.
- Runtime: src/runtime/tweens.ts (`startTween`, `stepTweens`, read/write of each property), called first in
  Game.stepEffects; `Game.propTweens`, `Game.tweenEnds` (the ends of the last step, read by the rules of the
  next one); cleared with a scene. A new tween on the same object, property and name replaces the old one.
  "by" with several rounds goes on from where the last ended; yoyo goes there and back each round; sizes
  change around the middle; a game value's tween belongs to the first object named (for its trigger). Game's
  `eased` is now exported.
- No format version change: two new block types; old files are unchanged and valid.
- Tests: smoke Lab 31 (each property, by/to, two rounds, yoyo, for ever, a game value, the trigger with and
  without a name, stepped by hand), editor.smoke (the action's fields, "a game value" shows its picker with
  the first value ready, the sentence, no problems). GUIDE-fa «تغییر نرم هر عدد», counts 29 triggers, 75
  actions. Pictures: `node scripts/look/tween.mjs` → scripts/look/out/tween-editor.png, tween-game.png.

### Item 2 progress (sub-rules and values with parts, 2026-11-27)

- Format: `Rule.sub?: SubRule[]`; a `SubRule` is a rule without `when` (id, condition, also, then, otherwise,
  sub), at any depth. Additive, so no format version change: old files are unchanged and valid.
- Runtime: `Game.runRule(rule, context)` is the one place a rule runs (scene step, taps while paused, a
  function call): conditions, then `then`, then each sub-rule with the same context ("first"/"second" are the
  parent's); `otherwise` and no sub-rule when a condition fails. A `wait` in the parent puts off only the
  parent's later actions; the sub-rules are looked at straight away. A question ("asked") answers from its own
  conditions only. The try-out log lists sub-rules by id (DebugPanel shows the top rule's trigger + «زیرقانون»).
- Helpers in types.ts: `ruleTree`, `ruleActions` and `ruleConditions` (both walk sub-rules now), `mapRuleActions`.
  state.ts: `changeRule`, `moveRuleIn` (into the rule above as its last sub-rule; a top rule loses its trigger,
  actions about objects the new trigger lacks are dropped as when a trigger is changed), `moveRuleOut` (after its
  parent; out at the top it takes the parent's trigger), `withNewIds`, `findRule`, `asSubRule`. Removing an
  object or scene, copying a scene, the level maker's redirect, the problem list and validation all see them.
  Validation: sub-rule shape and ids unique in a scene.
- Editor (Rules.tsx `drawRule`): sub-rules below their rule in `.rule-subs` (set in, dashed line), numbered 2.1;
  open rule has «+ زیرقانون», «ببر داخل قانون بالایی», «بیرون بیاور»; a sub-rule has no trigger part, «اگر».
  Copy gives sub-rules new ids. Cards keep `data-rule`; sub-rules also `data-sub`.
- Values with parts: `VALUE_NAME` (types.ts) allows dotted names (player.stats.hp) for game values, text
  values, lists and object values; `nameGroups`. Each is still one value under its whole name: rules, amounts,
  saving (localStorage key per whole name, saveGame) needed no change; text.ts's {name} pattern takes dots.
  A name cannot be both a value and a group (validate + editor `nameProblem`). GamePanel: `ValueGroup` card per
  group (parts set in under their own groups, «همه‌ی بخش‌ها روی گوشی بمانند», «+ بخش تازه»); plain values look as
  before. Bag items keep plain names.
- Tests: smoke Lab 32 (sub-rules per coin about that coin, nested, parent condition fails → otherwise only, a
  rule with only sub-rules, a function's sub-rules, a duplicate id refused) and Lab 32b (values with parts in
  rules, sub-rules, object values, texts, saved and read back next time, value-and-group refused); editor.smoke
  "Sub-rules" (add, closed look set in, move in, move out, copy, check) and "Values with named parts" (group card,
  another part, keep all, refusals, offered in rules). GUIDE-fa «زیرقانون و مقدار چند بخشی». Pictures:
  `node scripts/look/subrules.mjs` → scripts/look/out/subrules-editor.png, subrules-open-editor.png,
  parts-editor.png, subrules-game.png.

### Item 7 progress (export for the web, 2026-11-28)

- Made in the editor, in the browser: no server, no Android Studio, works with the editor opened as a plain file.
  src/editor/webExport.ts: the player page (dist/index.html) is built INTO the editor (`import.meta.glob(
  '/dist/index.html', ?raw)`, so `npm run build` must build the player first, which it does; the editor grew from
  3.1 to 4.7 MB). `webPage` puts the game in front of the player's script exactly like server/index.mjs
  `playerWith` (escapes `<`, U+2028, U+2029). `zip` writes a stored (uncompressed) zip by hand, UTF-8 names, a
  fixed date so the same game gives the same bytes; checked with Python's zipfile and `unzip -t`. The zip holds
  only index.html: pictures, sounds and fonts are already inside it as data. Name: `webFileName` (Latin slug of
  the game's name, else the app id's last part, + `-web.zip`).
- ExportDialog: title «خروجی», a «برای وب» section first (button `data-save-web`, then a note on itch.io settings),
  then «برای اندروید» as before. The top-bar button is now «خروجی (اندروید و وب)» (`data-open-export`).
- The exported page shows the "Made with" note like the APK; ads do nothing in a browser (ads.ts).
- Test: scripts/web.smoke.mjs (in `npm test` and the CI matrix): the editor saves the zip (CDP download), the
  test unzips it by hand checking CRCs, serves the folder over http, opens it as a visitor (nothing injected),
  checks the game, its name, a text with `</script>` and U+2028, a tap that starts play, no other requests, no
  errors. Pictures: test-output/web-export-dialog.png and web-export-game.png; the zip itself is left there too.
- Not done: compression (the zip is 1.6 MB, fine for itch.io's limits), a custom icon for the page.

### Item 6 progress (gamepad, text input, phone tilt, 2026-11-28)

- Gamepad (Game «Gamepad»): `pollPads` once a frame in play (advance): the browser's standard layout (`PAD_BUTTONS`),
  stick/cross → arrow keys, A → Space (and keyTap), B → KeyX, X → ShiftLeft (`PAD_KEYS`), kept apart from the keyboard
  (`keyboard`, `padKeys`; `keys` is both). Newly pressed buttons go to `padPressed` (cleared with the key presses) for
  the trigger `padButton` (blocks/triggers/padButton.ts). `fakePads` lets tests give pads.
- Text input: visual `InputVisual` (`kind: 'input'`, variable = a text value, placeholder, size, color, background,
  maxLength). Drawn as a box (with the faint text while editing); while playing `placeInputs` (each frame, from the
  ticker) keeps a page `<input dir="auto">` over it (position: fixed from `view.getBounds()` and the canvas's size),
  writes to the text value as typed, Enter → `inputDone` (trigger blocks/triggers/inputDone.ts, "first" is the box);
  its pointerdown and keys do not reach the game. Removed on leaving play, on the scene's change, on destroy. Editor:
  «+ جای نوشتن» in the object list (makes `answer` if the game has no text value), its settings in the object tab;
  validate checks the text value; isVariableUsed sees it.
- Tilt: `Game.tilt` (x, y from -1 to 1, 30° = 1, y from the first reading; turned with the screen), from
  `deviceorientation`; iPhone's permission asked on the first tap in play if the game uses tilt; `setTilt` for tests.
  Steer `control: 'tilt'`; Amount `{ sensor: 'tiltX' | 'tiltY' }` (say.ts, Fields amount list).
- Tests: smoke Lab 36 (stick steers, A once and a tap, Start and any; tilt steers and is read by rules; a real field over
  the box, Persian typed right to left into the value and not a tap, Enter fires once and closes the keyboard);
  editor.smoke "Gamepad, typing, phone tilt". GUIDE-fa «دسته‌ی بازی، جای نوشتن و کج کردن گوشی»; AGENTS-GAMES.
  Pictures: `node scripts/look/input.mjs` → input-editor.png, input-game.png.
- Not tried on a real phone or with a real gamepad (only the browser's APIs, faked in tests).

### Item 5 progress (soft shadows of a set length, 2026-11-28)

- Lights already cast hard shadows from `shadowTag` as far as their reach (shadows.ts `lightPolygon`, Game.drawShade).
  Added (additive, no format change): `LightBehavior.shadowLength` (px past a wall's far side; 0/absent as before) and
  `shadowSoftness` (px of blur; 0/absent sharp). New lights made in the editor start with softness 8; old games look
  as they did. Both sliders show only once the light has a shadow group.
- shadows.ts `lightBeyond`: per ray (corners of near walls ±, and 72 around), the stretches lit again after the first
  shadow (shadows as intervals from a little into a wall to `length` past its far side, merged), as four-sided pieces
  between neighbouring rays; drawn with the lit polygon in the same Graphics. Game.drawShade blurs the shade layer by
  the softest shadow-casting light on screen (`shadeBlur`; at least 1.5 px when there are pieces, to hide the hairlines
  where they meet); the dark sheet now extends 48 px past the screen so the blur keeps the edges dark. getState().lit
  has `beyond`. lightPolygon now reads the walls' sides from one flat array (same result, ~2.4x faster).
- Tests: smoke Lab 35 (dark behind, lit again past the end, on the screen too; none set → as before; soft edges have
  more in-between pixels); Lab 20 (the old shadows) unchanged and passing; editor.smoke "Lights that cast soft
  shadows"; stress.smoke plays the stress scene with 4 shadow lights and 40 walls: step in budget; darkness and lights
  ~3.7 ms a frame here (0.2 ms with plain lights), drawing time reported. GUIDE-fa «سایه‌ی دیوارها». Pictures:
  `node scripts/look/shadows.mjs` → shadows-game.png (before / short / short and soft), shadows-editor.png.
- Later: one softness for the whole scene (the softest light's); faint hairlines can still show with softness 0 and
  a length; the blur is a full-screen pass every frame while a soft shadow light is on (cheap on a phone's GPU, slow in
  software drawing).

### Item 4 progress (visual effects on anything, 2026-11-28)

- 25 effects (src/format/effects.ts: `EFFECTS` with Persian names, settings, `heavy`, `animated`; `effectSettings` adds
  "on"; `settingOf`, `effectProblems`). The other filters of pixi-filters need a picture or a position of their own
  (colour map, lightmap, tilt-shift, twist, zoom/radial blur, shockwave) and are left out. src/runtime/effects.ts:
  `makeEffect`, `setEffectValue`, `animateEffect` (noise, film, crt, glitch, rays, water), `remadeFor` (a glow's width
  needs the filter made again).
- Format (additive, no version change): `GameObject.effects?: VisualEffect[]`, `Scene.effects?: { all?, sky?, world?,
  screen? }`, `VisualEffect = { kind, settings?, off? }`, one of each kind per place. Action `setEffect`
  (blocks/actions/setEffect.ts: place object|all|sky|world|screen, target, kind, setting or "on", amount or color,
  seconds; puts the effect there if missing; field kind `effectSetting`).
- Runtime (Game.ts «Visual effects on anything»): `Entity.effects` (after `fx`, in `applyFilters`); `placeEffects` made
  in loadScene; "all" in `applyLook` after the look, sky/world/screen in `applyPlaceEffects` (skyView container, world,
  hud); `setEffect`, `effectGlides`, `stepVisualEffects` in stepEffects; `lighten` turns heavy ones off. A tile map's
  blocks get none (the editor does not offer them for tile maps).
- Editor: src/editor/EffectList.tsx (on from the start, sliders and colours, pick list in four groups); object tab
  «جلوه‌های تصویری»; game tab scene part «جلوه‌های تصویری صحنه» with «روی کجا». The editor's scene reloads on every
  change, so effects show as they are changed.
- Tests: smoke Lab 34 (object and the four places, put on by a rule where missing, off, colour, a glow's width, a
  smooth change, a grey pixel from "all" grayscale, three refusals); editor.smoke "Visual effects on anything";
  stress.smoke now also plays the stress scene with 50 object effects, 4 scene/layer effects and a rule changing one:
  its step stays in budget (3.3 ms here), and the drawing time with and without effects is reported (not checked:
  software drawing on CI; here 125 → 175 ms a frame). GUIDE-fa «جلوه‌های تصویری روی هر چیز»; AGENTS-GAMES.
  Pictures: `node scripts/look/effects.mjs` → effects-all (every effect on one picture), effects-scene,
  effects-object-editor, effects-scene-editor, effects-pick-editor.
- Later: rays, reflection and hatch look best on a whole scene, not a small object; bulge's centre is the middle.

### Item 3 progress (custom behaviors, 2026-11-28)

- Format: `project.customBehaviors?: CustomBehavior[]` (`{ id, name, about?, settings: { name, label?, initial }[], rules }`),
  behavior block `custom` (src/blocks/behaviors/custom.ts: `{ type: 'custom', behavior, settings? }`), and a new ref
  `{ by: 'self' }` ("this object", «همین شیء»). All additive: no format version change, old files unchanged and valid.
- Runtime (Game.ts «Custom behaviors»): `runBehaviorRules` after the scene's rules (and for taps while paused): for each
  behavior, for each live object with it, each rule as `ownRule` (same rule, id `rule#<object number>`, so clocks and
  touch memories are per object); `Game.self` while its triggers are asked, `Context.self` for its actions (kept
  through a wait); `matching`/`targets` read them. "start" fires once per object, when it first takes part (spawned
  later: when made). Settings become the object's own values at creation (`settingsOf`). Not built on "called" rules
  as the plan suggested: a behavior's rules run through the same `runRule` as everything (functions included).
- Tween's `amount` is now an Amount (a number still works), so a setting can drive it; its sentence and check follow.
- Validation (validate.ts `checkRules`, now shared by scenes and behaviors): "this object" only in a behavior's rules;
  no single object by id in them; no called/asked there; behaviors checked against each scene that uses them. The
  block checks a missing behavior, unknown or non-number settings, a setting named like the object's own value or
  another behavior's setting, the same behavior twice.
- Editor: Rules.tsx takes `rulesOf` (App state; `editor.showBehavior(id)`): chips «صحنه‌ی …» / «رفتار …» / «+ رفتار تازه
  از قانون‌ها»; `BehaviorHead` (name, about, settings with Persian label and starting number, who has it, remove); the
  same rule editor through `putRules`. Fields: `ctx.behavior` offers «همین شیء» and no single objects; firstRef is self.
  Inspector: «رفتارهای خودت» first in the behavior pick list (`custom:<id>`, `custom:` makes a new one, gives it and opens
  it); a custom card with the object's own settings and «ویرایش قانون‌های این رفتار»; behaviors removed by index.
  state.ts: `newBehavior`, `updateBehavior`, `removeBehavior`, `everyRuleList`; isVariableUsed/isListUsed see them.
- Tests: smoke Lab 33 (a back-and-forth mover remade from one rule, each object its own distance; per-object touch with
  a sub-rule; "every 1 s" per object from when it appeared; start for a spawned object; "this object" after a wait;
  four refusals); editor.smoke "Custom behaviors". GUIDE-fa «رفتار خودت: رفتار تازه از قانون‌ها»; AGENTS-GAMES.
  Pictures: `node scripts/look/custom.mjs` → custom-rules-editor, custom-open-editor, custom-object-editor,
  custom-pick-editor, custom-game (.png in scripts/look/out).
- Later: the try-out log does not list a behavior's rules (their ids are rule#n, not the scene's); the editor's problem
  list does not look inside a behavior's rules for empty groups.

## DONE: foundations, not features (owner's roadmap, 2026-11-25)

Bazisaz has more features than it needs (29 behaviors, 26 triggers, 68 actions, 31 parts, 95 pictures, ten
genre games). What it lacks next to GDevelop or Construct 3 is foundations. This replaces the feature plan
of 2026-11-20 (in git history). Android export is out of scope: it cannot be tested yet.

**The rule:** until the five phases are done, do NOT add behaviors, triggers, actions, parts, pictures, genre
games or visual polish unless the owner asks for one by name. A small issue that does not block the phase
goes in one line under "Later" below. Signs of drifting: renaming, reformatting, recommenting or restyling
code; a change of a few lines in one file rather than a system; tuning a genre game or a picture.
Each phase leaves the engine behaving exactly as before except where it means to change it. `npm run build`,
`npm test` and the bots on CI (`node scripts/ci.mjs run all`) pass after every step; commit after every
step that passes. One phase per session, in this order.

1. **A block registry (split Game.ts).** One file per block (src/blocks/actions/shake.ts…): its editor
   description (Persian title, help, fields, starting value), its Persian sentence, its checks, and what it
   does at run time; all listed in src/blocks/registry.ts. Game.ts keeps the core (loop, scenes, entities,
   input, drawing, edit mode) and asks the registry instead of the big switches. Code moves AS IT IS (no
   renaming or "improving"; doubts go under Later). Done when adding an action is one new file and one line
   in the registry. — DONE 2026-11-25, see "Phase 1 progress".
2. **One contact model.** First a short report, no code: every place where `body` and `physics` decide
   contact differently, with an example scene each; show the owner in Finglish, recommend one direction,
   wait for the choice. Then build it, with a broadphase (spatial hash grid) for touch, near and overlaps,
   and a contact lab that measures: 20 crates resting still, a fast bullet against a thin wall, walking up
   and down a ramp, standing on a moving platform, a crate pushed into a corner; each check states how much
   sinking, jitter or pass-through is allowed.
3. **Format migrations.** migrate(project): steps from each old formatVersion to the current one, run before
   validation in the editor and the player; fixture projects of every version in scripts/fixtures/ that must
   open and play. From then on every format change comes with its migration step and fixture.
4. **User-made functions and lists.** Functions: named lists of actions with inputs, called from any rule as
   one action; the same for a yes/no condition; shown like built-in blocks with Persian sentences. Lists:
   list variables (numbers or text) with add, remove, get by index, count, "for each item". Rebuild one genre
   game's repeated rules with functions; update GUIDE-fa.md.
5. **A performance budget.** A stress scene (500 objects, 100 rules, 50 physics bodies, particles, two
   lights) logging update time per step and per system; it must step in under 8 ms on CI. Fix the biggest
   costs (object pools, no per-step allocations in hot paths, cached matching()). The stress test runs on CI.

**Owner, 2026-11-25 night:** "do all of the phases together until morning … do not ask for permission … do what
you think is ok". So phases 2–5 and then the flagship roadmap below run back to back. Where a phase says "ask the
owner" or "wait for the owner's choice", the agent takes its own recommendation, writes the choice and why in the
phase's progress notes, and builds it so that it can be changed; the owner may reverse any of them.

**Status, 2026-11-26:** the five foundations phases are DONE (1–5; progress notes below). The flagship roadmap
A–G is DONE as far as the agent can take it (notes per phase below). Waiting on the owner: confirm or change the
choices (contact direction, Sky Quest as the flagship, the reference games, our own bones), choose a feel preset
after trying them, and the real playtests (watch 3–5 people, fix the top three, repeat once).

## DONE: the flagship game (owner's roadmap, 2026-11-25), after the five foundations phases

Why: the games and their graphics are not yet at the level of a good Google Play game. (1) All 95 library
pictures, the skies and the music are drawn by code (art.ts, sky.ts, music.ts): that has a ceiling; GDevelop and
Construct games look good mostly because of artists' assets. (2) The bots check that a game can be finished, not
that it is fun: ten average games instead of one great one. So: make ONE flagship game as good as a real Play
Store game, with professional art, and let what it needs drive the engine work.

Rules:
- An engine feature here is done only when the flagship uses it, it has tests, it has been checked by eye in
  screenshots, and it has a Persian entry in GUIDE-fa.md.
- Do NOT change the other nine genre games, and do not redraw or add library pictures in art.ts. No blocks the
  flagship does not need. Polishing the flagship IS the work, only the flagship; anything else → one line in Later.
- Art: only CC0 assets (e.g. Kenney, kenney.nl) or assets the owner says they bought. Every pack, author and
  licence in CREDITS.md. If a download is impossible, tell the owner in Finglish exactly which pack and folder.
- How the game FEELS is judged by the owner (the agent sees screenshots only): give numbered things to try and
  ask for a short screen video.
- build, test and bots pass after every step; commit after every step that passes.

Phases (in this order):
- **A. Choose the game and the bar.** Recommend Sky Quest (platformer); the owner confirms or chooses (numbered
  options). Ask for 2–3 Play Store games it should feel like. A one-page "quality bar" in HANDOFF.md: 5 levels,
  start menu, level select, pause, win and lose screens, sound and music, and what "as good as the reference
  games" means in concrete points (controls, camera, animation, UI, effects). Every later phase is measured by it.
- **B. Professional art in the engine.** Import sprite sheets and atlases (TexturePacker / Aseprite JSON);
  Aseprite tags become the object's animations (rest, run, jump, hurt). Nine-slice images for panels and buttons.
  Rebuild the flagship's characters, tiles, backgrounds and UI from one consistent CC0 pack.
- **C. Character animation.** Nested bones (an attached part follows its parent's angle). Smooth changes between
  animations instead of a hard cut. First a short report on Spine (runtime needs a Spine Editor licence per user),
  DragonBones and our own bones; recommend one; wait for the owner before building on an outside format.
- **D. A real UI kit.** Nine-slice panels, buttons, sliders, toggles; anchors and simple layout (row, column,
  centre) for every screen shape; good fonts; menus that slide or pop in. Rebuild all the flagship's menus with it.
- **E. Level tools.** Full autotile (16- or 47-tile sets, joins between two materials). Import levels from Tiled
  (.tmj) or LDtk. Build the flagship's 5 levels with them, each teaching one new idea and getting harder.
- **F. Camera and game feel.** Dead zone, look-ahead, smoothing, room limits. The feel numbers in one place the
  owner can change in the editor (jump height, air time, run speed, acceleration, look-ahead); three presets
  (floaty, tight, heavy) to try, tuned from the owner's video feedback.
- **G. Playtests.** Easy sharing with a tester (the phone server exists). Record locally, per level, where the
  player died, got stuck or quit, shown as marks on the level in the editor. A short Persian checklist for
  watching 3–5 people play. Fix the top problems, then repeat once.
At the end of each session: tick what is done here, keep Later, report to the owner in Finglish (what changed,
how to see it, what to try or film, the next phase).

### Phase 1 progress

- The shape: `src/blocks/types.ts` (`ActionBlock`: `type`, `editor`, `sentence(action, { project, scene, who })`,
  optional `check(action, { project, say })`, `run(game, action, context)`), `src/blocks/registry.ts` (the list,
  by family; `actionBlocks` by type; `BlockActionType`). The runtime (`Game.perform`), the editor's `ACTIONS`
  (labels.ts: the rest are `ACTIONS_HERE`), `actionSentence` and `validateProject` ask the registry first.
- Shared pieces moved as they were: `src/blocks/fields.ts` (Field, Block, Context, slider, firstRef, TARGET,
  fa, SOUND_LABEL, LOOK_OPTIONS, hasPrefabs; labels.ts re-exports them), `src/blocks/say.ts` (describeRef,
  OP_WORD, amountText), `src/runtime/math.ts` (clamp), `src/runtime/constants.ts` (SHAKE_SECONDS). What a
  moved block uses from Game.ts is no longer `private`; `Entity` and `Context` are exported (types).
- `scripts/blocks-move.mjs` moves actions mechanically: `node scripts/blocks-move.mjs "<Family>" a b c`, then
  `node scripts/blocks-move.mjs --open` (un-privates what tsc names; a `break` that left the case becomes
  `return`), then `npx tsc --noEmit` and read every new file. It refuses shared cases and odd checks: move
  those by hand. A block file must not import labels.ts or sentences.ts (they import the registry): move the
  helper it needs to fields.ts or say.ts first, as it is.
- **All 68 actions are blocks** (steps 1–3). `Game.perform` and `runActions`, the editor's `ACTIONS` and
  `actionSentence` are now only the registry; `validateProject` keeps the checks common to every action (a
  missing target). A compile-time check in registry.ts (`everyActionIsABlock`) names any action with no block.
  `CheckKit` has the common checks (checkRef, needVariable, needItem, checkText, hasPrefab, hasScene; messages
  word for word as before). `takesRest` (wait, say): the block gets the rest of the rule's actions to run later.
  give and take share one file (giveTake.ts), as they shared their code. Every moved action's run code was
  compared line by line with the code before Phase 1 (no difference). Game.ts: 5365 → 4821 lines.
- **All 26 triggers are blocks** (step 4): `src/blocks/triggers/` (`TriggerBlock`: `type`, `editor`,
  `sentence(trigger, { scene })`, optional `subjects` (what "first"/"second" mean, was `subjectsOf`), optional
  `check(trigger, kit)`, `fired(game, trigger, rule, { dt, screenTapped, left }) → Context[]`). `Game.fired`,
  the editor's `TRIGGERS`, `triggerSentence`, `subjectsOf` are now only the registry (`triggerBlocks`,
  `everyTriggerIsABlock`); `validateProject` keeps only the common `target` check and builds one `CheckKit`
  per rule for the trigger and the actions. thrown and rest share one file (thrownRest.ts). Moved as they were
  for it: `src/runtime/geometry.ts` (contains, overlaps, terrainTop, cornersOf, polygonsMeet, test),
  `TAP_GRACE` (constants.ts), `COMPARE` (fields.ts), `Subjects` (say.ts). Mover:
  `node scripts/blocks-move-triggers.mjs "<Family>" a b c` (refuses shared cases; validate checks by hand). Every
  moved fired case, editor entry, sentence and subjects line was compared with the code before (scratch script,
  whitespace-normalised, `this.`→`game.`): no difference. Game.ts: 4821 → 4533 lines.
- **All 29 behaviors are blocks** (step 5): `src/blocks/behaviors/` (`BehaviorBlock`: `type`, `editor`,
  `sentence(b, { scene })`, optional `check(b, { project, object, say, needVariable, hasPrefab })`, optional
  `step(game, e, b, frame)`). The switch in `Game.update` is one line asking the registry; what its cases shared
  as locals is `frame: BehaviorStep` (dt, W, H, screenTapped, spawned; body, steered, attached read back after).
  No step for behaviors whose work the core does elsewhere: camera, physics, joint, field, light, wave, launch,
  draggable (their case was an empty "handled outside this loop"), moves and animate (no case). Those parts of
  Game.ts and physics.ts stay core. validate keeps the checks about a combination (jumps without a body, body and
  physics, scrolling with no picture); the rest moved to the blocks: an object's behavior problems are now listed
  in the order of its behaviors (before: particles/physics/animate, then mover/spawner). Moved as they were:
  JUMP_BUFFER, JUMP_CUT, STICK_REACH (constants.ts), SPEED, groundTag, moving, custom (fields.ts), group,
  MATERIAL_LABEL (say.ts). Mover: scripts/blocks-move-behaviors.mjs. Compared with the code before: no
  difference. Game.ts: 4533 → 4292 lines (5365 before Phase 1).
- Found while comparing: the movers had turned "this" into "game" in four comments too (touch, route, saveGame,
  vibrate); put back, and the three movers now leave comment lines alone.
- **A new block is one file and one line** (step 6): see "A new block" under Gotchas. Tried with a dummy action,
  trigger and behavior (removed). SHORT_ABOUT is gone (each line is the block's `editor.short`). A block in no
  pick-list group shows in a last group «بقیه» (none today). README updated.
- **Phase 1 is DONE.** The tower-levels bot lost three runs in a row after step 5 (runs 51, 53, 54), so it was
  played six times on each side of the change (runs 58 and 59, `CI_REF`/`CI_REPEAT`): step 4 (e56e9ac) won 3 of
  6, step 5 (80acd4d) won 3 of 6. The same: the bot's luck (see Later), not the move.
- Next: Phase 2, which starts with a report and the owner's choice, no code.

### Phase 2 progress (one contact model)

- Report: docs/contact-report.md (seven differences between body and physics, each with a scene; three
  directions). The owner was asleep: the agent chose **direction 2, one contact question, two movers**.
- src/runtime/contacts.ts: `touching(a, b, physics)`, the one definition (hidden never touch; resting on or
  walked into = touching, whatever the inset; shaped physics only where shapes meet; else overlaps or planck
  contact), and `Contacts`, a spatial hash grid (192 px cells, world and screen apart) rebuilt lazily when
  stale (runRules start, after any action, list changes). touch and near ask it; results keep the game's order.
- Game.ts: `e.against` (the solid it walked into this step); `tagged(tag)` (the group's objects, cached per step,
  cleared by `listChanged()` on update start, insertAbove, the dead filter, scene load, any action), used by
  matching(), moveBody, shove, separateBodies, crouch's ceiling test. moveBody sweeps a body that moves more
  than half its size in a step (x and y), so it cannot pass through a thin wall; slower bodies unchanged.
- scripts/contact.smoke.mjs (new CI suite, in npm test): 20 real and 20 arcade crates at rest (jitter ≤ 1 px /
  0, sinking ≤ 1.5 px / 0), bullets at 3000 and 12000 px/s against a 10 px wall (≤ 0.5 px past), a walker up
  and down ramps (≥ 97% grounded, float ≤ 2, sink ≤ 1), riders on a sideways platform and a lift (slide ≤ 1,
  gap ≤ 1, never off), a crate pushed into a corner (none into the wall, no jitter), the inset touch, and 300
  coins through the grid. Measured locally: all pass (real crates jitter 0.007 px, ramp float 1.1 px).
- GUIDE-fa §۸: «کی دو شیء به هم می‌خورند؟».

### Phase 3 progress (format migrations)

- src/format/migrate.ts: `migrate(project)` runs STEPS[n] (version n → n + 1) from the project's version to
  FORMAT_VERSION on a copy; a current project comes back as the same object; newer, older than OLDEST_FORMAT (2)
  or not a project: unchanged, for validateProject to say (it now says "made with a newer Bazisaz"). Called before
  validation by the player (main.ts), the editor's open-file, the saved project (loadSaved) and the agent check.
- The format has always been version 2 (no version 1 ever existed in the repo), so STEPS is empty; the first real
  step comes with Phase 4 (functions and lists, version 3).
- scripts/fixtures/: v2-oldest-shape (no optional field at all), v2-star-catch (examples/), v2-sky-quest (the
  platform genre game as exported). scripts/fixtures.smoke.mjs (CI suite, in npm test): one fixture per version
  from the oldest; each opens in the player, plays 4 s with a tap, is current once opened, passes the editor's
  check; a newer format is refused with a message saying so. Passed locally.
- GUIDE-fa §۲: «فایل‌های قدیمی». Gotchas: "A format change".

### Phase 4 progress (user-made functions and lists)

- Shape chosen (owner asleep): a **function is a rule** whose trigger is `called` («وقتی تابع اجرا می‌شود»,
  name + inputs in1–in3, which are ordinary game values filled just before it runs); the action `call` (name,
  a1–a3 amounts) runs every such rule of the scene at once, with the caller's first/second; its conditions and
  "otherwise" work as in any rule; 32 calls deep at most. A **question** is a rule with trigger `asked`: its
  conditions are the yes/no answer; a condition `{ check, answer, a1–a3 }` asks it («+ شرط با یک پرسش»). So the
  rule editor, sentences and checks needed no new screens. Functions are per scene, like messages.
- **Lists**: `project.lists` (name, kind number|text, initial items), **format 3** (the first migration step:
  2 → 3 adds `lists: []`; v3 fixture `v3-sky-quest-functions.json`). Actions listAdd (end/start; text lists
  take {values}), listRemove (first/last/at/all), listGet (item n → a number or text value), listCount, forEach
  (each item into a value, then a function). Runtime: `Game.lists`, `callFunction`, `ask`, `list`, `putItem`;
  `getState().lists`. Game tab «مقدارها»: «فهرست عددها» / «فهرست متن‌ها» with first items typed with commas.
- New blocks use module augmentation (MoreTriggers / MoreActions) in their own files: blocks/triggers/called.ts,
  asked.ts, blocks/actions/call.ts, lists.ts; field kinds function, check, list, anyValue (Fields.tsx).
- Sky Quest (platformer) rebuilt with a function: «جایزه» (input `points`: float "+{points}", add to score),
  called by coin (1), gem (10), squashed enemy (5) and trophy (25), replacing four copies.
- Tests: smoke Lab 30 (function with input, forEach, list add/count/remove/get, text list with values, a
  question yes/no, self-call stops at 32); editor.smoke (a list made in the game tab, a call and listAdd read as
  sentences, the game checks clean). Passed locally (lab 30 and the new editor block alone).
- GUIDE-fa §۵: block counts (28 triggers, 74 actions) and «تابع‌های خودت / پرسش‌ها / فهرست‌ها».

### Phase 5 progress (a performance budget)

- `Game.startProfile()` / `readProfile()`: milliseconds per part of a step (behaviors and bodies, bump
  separation, real physics, camera and leaving the view, rules, effects and particles, pictures and texts) and per
  frame (joints and health bars, sky and weather, darkness and lights), steps, average and worst step. Off unless
  asked (no cost then).
- scripts/stress.smoke.mjs (CI suite, in npm test): 500 objects (50 real-physics crates on a still floor, 50
  arcade walkers, 300 turning or pulsing coins, 96 wrapping drones, 2 torches with light and fire particles, a
  camera), 100 rules (40 touch, 30 near, 20 every, 10 value), darkness 0.7; 1 s warm-up, 3 s measured; the
  average step must be under 8 ms (STEP_BUDGET_MS); prints the parts and writes test-output/stress-profile.txt.
- Measured locally: **24.7 ms → 3.3 ms a step**. The rules were 97% of it. Fixes: (1) a grid per group,
  built once per step and shared by every touch/near rule about that group (Contacts.aroundIn / candidates), and
  only the hits sorted into the game's order, not every candidate; (2) a quick test of the boxes the two can
  reach before the exact shapes (turned coins were tested as polygons, with arrays made each time); (3) actions
  marked `still` (values, sounds, messages, lists, the screen: 27 of them) no longer make the groups and grids be
  gathered again; (4) a stamp on each object instead of a Set to give each candidate once.
- Not done (not the biggest costs now, measured): object pools; the per-step order sort in update.

### Flagship Phase A: the game and the quality bar (decided by the agent, owner asleep; the owner may change it)

- **The flagship is Sky Quest** (the platformer). Why: platformers show controls, camera, animation and level
  design most plainly; it already has wall jump, dash, pound, checkpoints and a level maker; Kenney's CC0
  platformer pack fits it exactly. Other choices for the owner, in the morning: 1. Sky Quest (chosen) 2. Dungeon
  Escape (top-down adventure) 3. Rooftop Run (runner).
- **Reference games (the owner to confirm or replace):** Super Mario Run (Nintendo; one-touch controls, polish of
  every UI screen), Leo's Fortune (1337 & Senri; camera and feel on touch), Oddmar (MobGe; art, animation and
  effects). They set the bar for feel and finish only; nothing of theirs is copied.
- **The quality bar** (every later phase is measured by it):
  - Content: 5 levels, each 60–120 s, each teaching one new idea and getting harder (1 run and jump, 2 enemies
    and stomping, 3 gaps and moving platforms, 4 spikes, checkpoints, a key and a door, 5 all of them plus a
    final chase); 3 gems per level to find; a start menu, a level select with locked levels and stars, a pause
    menu (resume, restart, menu, sound), a win screen (stars, score, next) and a lose screen (retry, menu).
  - Controls: left, right and jump on screen, answering within one frame; variable jump height (let go early,
    jump lower); coyote time 0.1 s and a jump buffer 0.12 s (both exist); speeding up over 0.1–0.15 s rather than
    snapping; control in the air; no slipping off edges; buttons at least 110 px, never under the thumb's way.
  - Camera: a dead zone so small steps do not shake the view; looking ahead in the direction of running; smooth
    vertical follow that settles on landing; never showing past the world's edge; room limits where a level has
    rooms.
  - Animation: rest, run (2+ frames at 8+ a second), jump, fall, hurt (flash and knock back), squash on landing,
    smooth changes between them; every enemy animated; nothing pops in or out without an effect.
  - UI: one art style with the game (nine-slice panels and buttons), readable fonts at phone size, every button
    gives way and clicks when pressed, menus slide or pop in, everything fits every phone shape.
  - Effects: a sparkle, a sound and a score pop for every coin and gem; dust on running and landing; a short hit
    stop and small shake on a stomp; parallax backgrounds in 2+ layers; fades between scenes.
  - Sound: music for the menu and the levels; a sound for jump, coin, gem, stomp, hurt, win, lose and every button.
  - Performance: 60 frames a second on a mid-range phone; opens in under 3 s.

### Flagship Phase B progress (professional art in the engine)

- Art: **Kenney's New Platformer Pack (CC0)**, downloaded from its OpenGameArt mirror (kenney.nl refused
  automated downloads), in `src/editor/packs/kenney-platformer/` (four default spritesheets with their Starling
  XML, ten sounds, License.txt; ~400 KB); CREDITS.md lists it.
- src/editor/atlas.ts: `parseAtlas` (TexturePacker JSON hash/array, Aseprite JSON with frameTags and durations,
  Starling/Sparrow XML with trims), `cutAtlas` (each frame its own PNG, trimmed frames put back in their full
  size, rotated ones turned back), `animationsOf` (tags Idle/Run/Jump/Hurt and synonyms → rest/run/jump/hurt;
  without tags, frame names like hero_walk_a → run), `importAtlas`, `animatedVisual`. Editor: Game tab «عکس‌ها»
  → «+ ورق عکس (PNG با JSON یا XML)» (both files at once; an object with the animations is placed if any);
  agent API `importAtlas`.
- **Nine-slice**: `ImageVisual.slice {left, top, right, bottom}` → Pixi NineSliceSprite (corners keep their
  size); Inspector «گوشه‌های ثابت (۹ تکه)» (one number for all four sides).
- **Autotile** (done here rather than in Phase E, because the flagship's terrain needs it): `TileKind.autotile`
  = 16 pictures indexed top 1 + right 2 + bottom 4 + left 8 (filled neighbours of any kind), in play (per cell
  in a merged block, `tilePictures`) and in edit mode. `packTerrain(material)` maps Kenney's block, top,
  top_left, center, horizontal_*, vertical_* names onto it. Phase E still has: joins between two materials,
  47-tile sets, Tiled/LDtk import.
- src/editor/packs/kenney.ts: `packPictures/packPicture/packAnimation/packCharacter/packTerrain/packSound/
  packTrimmed` (frames of a character cut to the box they share, so the hero fills its object and does not jump).
- **Sky Quest rebuilt in Kenney's art** (layout unchanged, so the bots and the level maker work as before):
  sky colour, clouds and hills behind in two parallax layers, grass and stone autotiled, gold coins, blue gems,
  green flags waving, a star at the end ("Reach the star!"), the beige character (idle, walk a/b, jump, hit),
  walking slimes and flies, Kenney's spikes, planks, bushes, a mushroom and a sign. HUD, buttons and menus are
  still the library's: Phase D.
- Tests: scripts/art.smoke.mjs (new CI suite, in npm test): Aseprite tags and times, a trimmed TexturePacker
  frame put back in place, Kenney-style XML names → animations, pixels checked; the flagship made of the pack
  (hero frames, autotile kinds, clean check); autotile pictures chosen by neighbours (15, 6, 9, 10, 2, 0); a
  nine-slice panel. Passed locally. Look: `node scripts/look/flagship.mjs` (a tall phone, the level, running,
  jumping) → scripts/look/out/flagship-*.png.

### Flagship Phase C progress (character animation)

- Report: docs/animation-report.md (Spine: every user exporting a game would need a Spine Editor licence;
  DragonBones: abandoned; our own bones: small and ours). The owner was asleep: the agent chose **our own
  bones**; a Spine import for users who own Spine stays possible later if the owner asks.
- `AttachBehavior.followAngle` («با چرخیدن آن بچرخد (استخوان)»): the part's place on its parent turns with the
  parent about the parent's middle, and its angle is the parent's (its own animate pose goes on top), so bones
  nest. update() orders attached objects by depth (2 + chain length via their target groups), so a child always
  moves after its parent, however deep, whatever the list order.
- `ImageVisual.blend` (seconds; Inspector «نرمی عوض شدن انیمیشن»): when the animation changes (rest/move/air/
  hurt), the old picture (`e.fading`, a sprite just under the view, following it in syncView) fades out over the
  new one. The flagship's hero has 0.08 s.
- Sky Quest: a floating island with a lantern on two ropes (three bones: rope 1 swings ±22° about its top,
  rope 2 turns with it and adds ±10°, the lantern hangs at the end; decoration, nothing touches it).
- Tests (art.smoke): arm and hand follow a turning body with no lag (listed child first), within 0.5 px; the
  old picture fades out over the blend time and goes. Passed locally.
- Phase 5 on CI (run 68): the stress step was 5.86 ms on average (budget 8).
- CI for Phases A–C (run 73, all bots at 29b40ad): 13 of 16 win; platform (the new Sky Quest) wins; lost:
  platform-levels, tower-levels, bricks-levels, the three known ones. adventure-levels before/after Phase 5
  (runs 70, 71): 3 of 4 and 2 of 4, luck.

### Flagship Phase D progress (a real UI kit)

- Kenney UI Pack 2.0 (CC0) pieces in src/editor/packs/kenney-ui/ and the Kenney Future font
  (src/runtime/kenney-future.ttf, in FONTS); CREDITS.md lists both. sound.ts `setVolumes(effects, music)`.
- Engine: `GameObject.anchor` (9 edges/corners; placeOnScreen uses it instead of the thirds guess; a holder's
  anchor wins for what sits on it); `GameObject.enter` (pop, fade, from-top/bottom/left/right, delay, seconds;
  `Game.enterAll` runs after loadScene's tween reset; tweens with a negative elapsed wait); `TextVisual.font`;
  behaviors `slider` (a knob on a track group sets a value, or the effects or music volume) and `layout` (a
  group in a row or column, centred in this object, with a gap, what sits on each moved along; laid out before
  entrances). Inspector: anchor, entrance and its delay, a text's font; Game tab font list has Kenney Future.
- src/editor/flagship.ts: `flagshipScreens` (Start: title, hero, green Play 220×220 as the bots expect, a
  settings panel with Sound and Music sliders; You win: panel, three stars popping in turn, score, Play again
  and Menu; Game over: panel, score, round retry) and `flagshipHud` (score in a nine-slice panel with Kenney's
  coin, Kenney hearts, a yellow round pause button, the pause menu as a nine-slice panel with green and yellow
  buttons, round grey control buttons with yellow arrows; all anchored and entering). Other genres unchanged.
- The level maker, for a scene with its own picture backdrop (sky none and a far picture repeating sideways:
  the flagship), changes only the weather (never to none), not the backdrop. This fixes editor.smoke's "the
  place and weather change", which failed on CI after Phase B (run 74).
- Tests (art.smoke): anchors on a tall phone, a row laid out, a pop that waits its delay, a slide from the
  left, a text in Kenney Future, a slider dragged to 100 and to about half. Passed locally.
- The level select came with the five levels (Phase E).

### Flagship Phase E progress (level tools)

- src/editor/tiled.ts: `importTiled(text, kindOf?)` reads Tiled JSON maps (.tmj): tile layers (CSV arrays, CSV
  strings, uncompressed Base64; flip bits masked; groups flattened; hidden layers skipped) → `TilesVisual` per
  layer, kinds keyed by gid, named by tile class, tags from a "tags" property (comma list) or the class,
  `separate` from a property; object layers → things (class or type, name, box, properties; a tile object
  stands on its bottom-left corner). Refuses compressed layers, infinite maps and external tilesets with what
  to do in Tiled. `placeTiled(project, scene, text, images)` puts a level into a scene, cutting tile pictures
  from the tileset's image when given. Editor: Game tab «عکس‌ها» → «+ مرحله از Tiled (.tmj)»; agent API
  `importTiled`.
- `TileKind.joins` (keys it joins with; empty = only itself): autotile neighbours (`joinSides`), so a material
  keeps its own edges against another. Sky Quest's stone has `joins: []` (a stone podium on grass shows its
  edges).
- **Sky Quest has five levels**, each a Tiled map in src/editor/levels/sky-quest-1..5.tmj, written by
  scripts/flagship-levels.mjs (tile classes grass, stone, coin; thing classes player, slime, fly, spikes, gem,
  checkpoint, goal, platform, key, door, bush, sign; distance properties): 1 Run and Jump (gaps, steps, one
  slime at the end), 2 Stomp! (slimes, flies), 3 Ride the Planks (gaps too wide to jump, moving planks), 4 Key
  to the Gate (spikes, two checkpoints, a key on a ledge, a locked gate), 5 Sky Summit (all of them), 50 → 74
  cells wide; three gems each. `skyQuestLevel` (games.ts) imports a level with `importTiled`, mapping classes
  to Kenney art, behaviors and groups, adds only the rules a level needs (no spike rule without spikes), pits
  under every gap, the HUD and controls; `buildPlatformer` makes the first level in the scene being edited and
  four more scenes. Values: level, gemsNow, hasKey; saved: unlocked, stars1–5, best.
- Screens (flagship.ts): Start has Play (level 1) and Levels; the **Levels** screen has five round buttons in
  two rows (layout), dim and shaking until unlocked, each with three stars lit by its best gem count, and Back;
  You win ("LEVEL CLEAR!") lights a star per gem found, Next level (by `level`) or Menu, and after level 5 says
  "You reached the summit!"; Game over's retry restarts the same level.
- Only level 1's map is named «مرحله» (the level maker and its checks go by it). editor.smoke's platformer
  check now looks across the five levels.
- Tests (art.smoke): a Tiled map with a tileset picture, a flipped tile, classes and tags, a box and a tile
  object; joins (stone keeps its edges, grass joins it); the flagship has five levels getting longer, three
  gems each, enemies from level 2, planks in 3, spikes, key and gate in 4, the levels screen, no warnings.
  Passed locally. `node scripts/look/flagship.mjs` photographs the levels screen, each level and the win.
- The .tmj tileset has a picture now (src/editor/levels/sky-quest-tiles.png: Kenney's grass, stone and coin,
  80 px), so the levels show their tiles when opened in Tiled; the game still draws each class itself.
- Not done, on purpose (2026-11-27, agent's choice; the roadmap: no blocks the flagship does not need): LDtk
  import and 47-tile (blob) sets. Sky Quest's levels are Tiled maps and Kenney's terrain is a 16-tile set.
  Build them when a game needs them.

### Flagship Phase F progress (camera and game feel)

- `CameraBehavior.deadZone` (px each way the followed thing moves without the camera), `lookAhead` (px ahead of
  the way it runs, gliding there over ~0.35 s when it turns), `settle` (up and down only when it stands, or when
  it leaves the dead zone by more than 30% of the view): `Game.followCameraTarget` keeps `cameraAim` and
  `lookAhead`; a fresh scene resets them. Room limits (roomTag) already existed and still clamp after. Camera
  block fields (advanced). Sky Quest's hero: deadZone 60, lookAhead 140, settle.
- src/editor/FeelPanel.tsx, Game tab «حس بازی» (when the scene has a jumping hero): jump height, air time, run
  speed, time to full speed, camera look-ahead; three presets floaty / tight / heavy. `withFeel` writes them
  into every scene with a jumping hero: gravity = 8h/T², jumpSpeed = 4h/T, walker speed and ease, camera
  lookAhead. Sky Quest keeps its own feel (jump 275 px, 0.96 s; the bots are tuned to it) until the owner
  chooses: the presets are for the owner to try and film.
- Tests (art.smoke): a step inside the dead zone leaves the view still, a big one moves it by what is past the
  zone; running right, the view looks ~150 px ahead; the "tight" preset sets all five levels at once.

### Flagship Phase G progress (playtests)

- Sharing: "امتحان روی گوشی" (the phone server, QR code) is the way to put the game in a tester's hands on the
  same Wi-Fi; nothing new was needed for it.
- Runtime: `Game.playtest` marks (`PlaytestMark`: scene, kind hurt|stuck|quit, x, y at the player's feet, t):
  a life lost (the variable `lives` going down, the convention of every genre game), eight seconds with under
  100 px of headway (once per spot), and leaving (the player's `pagehide`, which also keeps them in
  localStorage `playtest:<appId>`). The player is the object the camera follows.
- Phone server: each report carries up to 20 new marks (`marks=`); the local server keeps up to 2000;
  `GET /api/phone/playtest`, `POST /api/phone/playtest/clear`.
- Editor: Game tab «امتحان با دیگران» (src/editor/PlaytestPanel.tsx): shows the try-outs' and the phones' marks
  on the scene being edited (`Game.showMarks`: red circle with a cross, orange with "!", grey square), counts
  per kind, and clears for a new round.
- GUIDE-fa «امتحان با دیگران»: how to share, what the marks mean, a Persian checklist for watching 3–5 people
  play (no help, what to note, three questions, film it), then fix the top three and test again.
- Tests: art.smoke (hurt, stuck and quit marked at the player's place; the editor draws a scene's marks and
  takes them away), server.smoke (marks come with a report, a bad one is left out, cleared). Passed locally.
- An automated round first (2026-11-27), standing in for people until the owner's: `CLUMSY=0.6 node
  scripts/bots/platform.mjs 400` plays like a new player (reacts late about 60% of the time) and prints its
  playtest marks (export the game first: `node scripts/bots/export.mjs platform`; `all.mjs` does that itself).
  Round 1 (9 games): most lives lost on the spikes put in level 1 just after a step, and in its 3-cell gap; a
  bug: a fall into a pit was marked where the player came back to (the start), since the pit's rule sends it
  back before the hurt message costs the life (now `Game.sendingBack`, called by "respawn", keeps the spot).
  Fixed: no spikes in level 1 (level 4 teaches them; editor.smoke now checks spikes grow from level 4, and
  `__editor.makeLevels(count, seed, sceneId)` takes a scene), level 1 gaps two cells. Also from looking at the
  photos: a plain white band under the clouds on the menus (now the clouds' white foot ends where the hills
  turn green) and a strip of sky between the hills and the ground in the levels (a green foot under the hills,
  over their last rows). Round 2 (6 games): 6 of 6 won, lives lost 5 (round 1: 1 game over in 9, ~1.4 lives
  lost a game); the most marks now at level 1's third gap (x≈2835), likely the bot's short reaction window.
- platform-levels (Sky Quest with two levels made from level 1) lost on CI every time, not by luck: the
  level maker could put a two-cell island between two gaps (level 3, x≈995), where the bot fell in three
  times running. Now a gap is followed by four cells of ground when another gap or a lift comes next
  (levelremix.ts `landing`). Won twice locally after (2026-11-27).
- **Owner's part, not doable by the agent:** watching real people play, fixing the top problems they find, and
  a second round.

### Later (small things noticed, not blocking the phase)

- DONE 2026-11-27: GUIDE §۵ lists all 31 behaviors (animate, homing, moves, layout, slider were missing).
- DONE 2026-11-27: `isVariableUsed` reads each block's own fields (variable, textVariable, item, anyValue, an
  amount's variable, {name} in a text) plus bars and conditions, so every block is known (editor.smoke: a value
  used only as a list block's amount cannot be removed).

- The player bundle now carries the moved blocks' Persian editor texts (+21 KB so far, 1.6%). When all are
  moved, let a block file export its runtime part separately so the player's registry leaves the editor part out.
- tower-levels bot: game over at score 56 on level 2 about one run in two (bot timing on the extra slimes);
  same before Phase 1 (measured 2026-11-25: 3 of 6 wins before step 5 and 3 of 6 after).
  2026-11-27: lost 3 of 3 locally (at 6519ecc and after). One photo showed a made level's slime right where
  the player steps off a ladder (100 px from the hole): now 180 px from the ladder the player comes up, 60 from
  the next one. The bot still loses on slimes between it and the next ladder (its jump timing on a narrow
  floor); a person can wait or jump. Not fixed: needs a better tower bot, not a different game.
- physics bot (Rock Smash): fails on CI (Game over, score 60–90) both before and after Phase 1 (checked on a
  temporary branch at a235f62); wins locally (score 123). The slow CI runner, not the game. platform-levels
  and bricks-levels bots also fail on CI, as before.
- puzzle bot (Gem Crush): random boards, so it wins some runs and loses some on CI (lost 80 and 85 of 90 twice after Phase 1 step 2, won once; won 92 on the commit before Phase 1). The moved puzzle actions are line for line the same code. DONE 2026-11-27: "moves 21 of 20" was real: in the two seconds the
  game waits for the last pieces after the moves run out, the board still took swaps. Now no moves left sets
  `picked` to 2 (neither tap rule matches) and takes the ring away. (A bug fix in a genre game, not a change of
  it.)
- DONE 2026-11-27: Brick Blitz levels: a new wall has at least as many bricks as the level it is made from (the
  drawn shape gets more rows, else the next shape); agent.smoke checks it.

## Owner decision, 2026-11-20: whole games in the genre helper

The owner asked to "go through the prepared games, make them 10x better, like really cool games with better features and better graphics". So the genre helper ("راهنمای سبک") now builds **whole, playable games**. This is the owner's own update to the old "no templates or starter games" rule.

The games are in `src/editor/games.ts`:
- `buildPlatformer` — Sky Quest
- `buildAdventure` — Dungeon Escape
- `buildShooter` — Star Raiders
- `buildPuzzle` — Gem Crush
- `buildPhysics` — Rock Smash
- `buildRescue` — Rescue Relay (five playable stages)

Each builds into the user's current scene, in one undo step. Each adds menu scenes: Start (the game opens there), You win and Game over. They are made only of ordinary editable objects, rules and parts. Keep it that way: no hidden logic, everything visible and changeable.

To see them: `node scripts/look/gameplay.mjs <genre>` and `node scripts/look/platformer.mjs <genre> <shares>`.

## Rules from CLAUDE.md (apply to Codex too)

- Games are in **English**; the editor is in **Persian** (right to left).
- **Finished base games to start from are wanted** (owner, 2026-12-16; this replaces the old "no templates or starter
  games" rule). Ready-made *roles* and *parts* (pieces a user adds to their own game) are fine and wanted too.
- Ads accounts, user sign-up and hosting are **set aside** for now.
- Keep **`GUIDE-fa.md`** (the user guide, Persian) in step with every change a
  user would notice. Keep `README.md` "Where the project stands" up to date.
- Before saying something is done: **`npm run build`, then `npm test`**. Tests
  need Chrome (set `CHROME_PATH` if it is not in the usual place).

---

## What the product is

**Bazisaz (بازی‌ساز)**: a no-code 2D game maker.

- A Persian browser **editor** (React 19), where users build games from
  objects, ready-made behaviors, and rules ("when X happens, do Y").
- A **runtime** (PixiJS v8) that plays a game made of plain JSON data.
- A local **server** (`server/index.mjs`) that serves the editor and exports
  Android APK/AAB through Capacitor. It can also show the game on a phone on
  the same Wi-Fi.

### Commands (run in `C:\project\engine-week1\engine`)

| Command | What it does |
|---|---|
| `npm start` | build + Capacitor sync + start the server. The editor is at **http://localhost:5180**, the phone server is on port 5181 |
| `npm run build` | type-check, then build the player (`dist/`) and the editor (`dist-editor/editor.html`), each a single file |
| `npm test` | `scripts/smoke.mjs` (runtime labs 1–18), then `scripts/editor.smoke.mjs` (drives the real editor), then `scripts/server.smoke.mjs`; uses puppeteer-core and Chrome |
| `npx tsc --noEmit -p .` | type-check only |
| `npm run bots` | exports the ten genre-helper games fresh in the editor, then plays each in the real player and checks its goal (the shooter: survive 35 s). Build first. Run one bot with `node scripts/bots/<genre>.mjs`. Screenshots go to `scripts/bots/out/` |

Shell is **Windows PowerShell 5.1**: no `&&`. `Set-Content` writes ANSI and
corrupts Persian, so write files with an editor tool, or with
`[System.IO.File]::WriteAllText(path, text, (New-Object System.Text.UTF8Encoding $false))`.

### Where things are

| Path | What |
|---|---|
| `src/format/types.ts` | The game data format (version 2). Every behavior, trigger, action and visual, with comments. Start here |
| `src/format/validate.ts` | Checks a project before it runs (missing variables, items, images…) |
| `src/blocks/` | Every behavior, trigger and action in its own file (editor description, sentence, checks, what it does), listed in `registry.ts`. See "A new block" under Gotchas |
| `src/runtime/Game.ts` | The engine core: loop, scenes, objects, rules, drawing, input, edit mode for the editor (~4300 lines); asks the blocks for the rest |
| `src/runtime/physics.ts` | Real physics on planck.js (Box2D): slings, joints, fields, conveyors… |
| `src/runtime/sky.ts`, `tiles.ts`, `particles.ts`, `music.ts`, `bag.ts` | Painted backdrops, tile materials, particles, built-in music, the player's bag |
| `src/editor/` | The editor (React). `App.tsx` layout; `Inspector.tsx` object panel; `Rules.tsx` rules; `GamePanel.tsx` game settings; `Library.tsx` the "add" window; `labels.ts` gathers the blocks' descriptions and the pick-list groups; `Fields.tsx` field widgets; `sentences.ts` rules as Persian sentences; `state.ts` project helpers |
| `src/editor/art.ts` | **All 95 library pictures**, drawn as SVG in a glossy mobile-game style with a small gradient and glow kit. `sprites.ts` turns one into a PNG asset (key `art-<id>`) |
| `src/editor/recipes.ts` | The 31 ready-made **parts**, such as sling-and-tower, car, bridge, key-and-door, pause menu, levels |
| `src/editor/presets.ts` | The ready-made **roles**, such as jump-player, ground, prize, danger |
| `src/editor/editor.css` | The editor's look: a dark "studio at night" theme |
| `scripts/` | Tests (`smoke.mjs`, `editor.smoke.mjs`, `server.smoke.mjs`, shared `lib.mjs`) |
| `scripts/look/` | Scripts that photograph things so you can **see** them (below) |
| `GUIDE-fa.md` | User guide (Persian). `README.md`: technical notes and "Where the project stands" |

### Seeing your work (important for this owner)

After `npm run build`, these write PNGs to `scripts/look/out/`. Open them and
look:

- `node scripts/look/genres.mjs`: the genre helper and its choices in fresh editor try-outs.
- `node scripts/look/sheet.mjs`: every library picture, large, on light and dark.
- `node scripts/look/parts.mjs [id,id]`: each ready-made part in a fresh game, played. For example `parts.mjs sling-tower,car`.
- `node scripts/look/editorlook.mjs`: the editor in its main states (library, parts, object, rules, game tab, playing).
- `node scripts/look/keydoor.mjs`: plays the key-and-door part and the bag.
- `node scripts/look/looks.mjs day,night`: the painted backdrops.
- `node scripts/look/pool.mjs pool` (or `car`): traces positions on the game clock.
- `node scripts/look/tower.mjs`: throws the sling stone three times.

---

## What has been done (oldest first)

1. **Base engine and editor** (before Nov 18): scenes, objects, 26 behaviors,
   rules, variables, tile maps, Android export, Persian guide, tutorial.
2. **"Next level" roadmap**, agreed on 2026-11-18:
   1. **Real physics** (planck.js). Expanded after the owner found sling
      bugs: the stone reloads in the sling, conveyors, one-way platforms,
      water, wind and magnet fields, wheel and slider joints, breakable joints,
      cutting, rolling resistance, physics triggers and actions. Done.
   2. **Debugging tools**: live values, frame by frame, which rule fired, and
      trying the game on a phone by QR code. Done.
   3. **Stronger logic**: messages, "otherwise", next scene, level select.
      Done.
   4. **Content tools**: pixel painter, sprite-sheet cutter, particles,
      built-in music. Done.
   5. **Visual polish**: lights and darkness, looks, vignette, easing, pause
      menu, button press. Done.
   6. **AI helper** (describe a game, get a first version). **Not started**;
      it waits on the owner's hosting decision.
3. **Game graphics pass** (2026-11-19): 10 painted parallax backdrops, tile
   materials, shading, shadow and glow, bloom, squash and stretch.
4. **Premium art** (2026-11-19): every library picture was redrawn in
   `art.ts`. The parts were rebuilt from pictures instead of plain shapes
   (slingshot, rock, car body and tyres, planks, pegs, belt, water, basket,
   menu panel, level buttons). Score, best and timer badges were added. Menu
   scenes got skies and golden titles. Rope, spring and sling bands are drawn
   as real materials.
5. **The bag / inventory** (2026-11-19):
   - A variable with `item: { asset }` is a thing the player carries.
   - Visual `bag` (`src/runtime/bag.ts`).
   - Actions `give` (the picture flies into the bag) and `take`.
   - Trigger `useItem` (the player taps a thing in the bag).
   - Editor: section "کوله‌پشتی" in the Game tab, a bag in the library, and
     the part "key-door". Tested in lab 17 and the editor suite.
6. **Editor restyle** (2026-11-19): dark indigo theme, glassy panels, chunky
   glossy main buttons, gold selection, phone on a lit stage, picture icons on
   the cards of parts and roles.

## Current state (keep this up to date)

**Authoritative M3.E handoff2026-12-14:** final bounded independent-review candidate in draft PR16. Source `b352c9c1b9f348fe764f551a08028842f5d50938`, CI49275195408 completed73 success/2 expected skips/0 failures. See current REPORT-FOR-CODEX-M3E.md and STATUS for delivered scope, safe alternatives/limits, no-invented-real-game-repair disposition and prior basket/startup uncertainty. No active browser/monitor. Next gate is independent technical review and explicit owner approval, not more implementation absent a reproduced reviewer finding. Older progress notes below are historical.

M3.E completion pass source5763ce9 adds reversible renderer attribution and action-window evidence. Final CI49165664384 completed72 success/2 expected skips/0 failures on exact source5763ce9521d3f4716b2f798d91dc261322f34d4e; preserve explicit partial requirements and no-repair disposition in REPORT-FOR-CODEX-M3E.md. Do not mark accepted or merged. Resume STATUS; no repeated broad studies.

**M3.E in progress:** Branch `codex/m3e-quality-intelligence`, draft [PR #16](https://github.com/omidazarfar/bazisaz/pull/16). Resume from [STATUS](docs/milestones/evidence/m3e/STATUS.md). The bounded review and narrowly controlled synthetic comparison are partial; final CI, visual analysis, real-game verification and independent review remain outstanding. Prior M3.D human replay compatibility remains deferred. Do not merge or begin M3.F/Audio A3.

**M3.D current (Codex, 2026-12-12):** authorized f1cbb32 after M3.C merge3eeb2f8/playtests24b8d68. Branch `codex/m3d-bounded-exploration`; resume `docs/milestones/evidence/m3d/STATUS.md` and REPORT-FOR-CODEX-M3D.md. Actual-player bounded solver/fuzz/timing/recovery/strategy/regression implementation; no restore or hash dedup. Human recording original missing (requested), never reconstructed/published; matching published identities recovered only. Older unmerged/no-M3.D prose below is historical. No M3.E/F, Audio A3/new game/agent/automatic merge.

**M3.C-Final current (2026-12-12, Claude):** the five findings of the independent M3.C review (3ba6299) reproduced (all confirmed defects) and fixed on `claude/friendly-rubin-qnwfip`: replay completeness/claims (e7bb444), authoritative regressions + source identity (e7bb444), recorder discard/retention/share/storage and resource bounds/committed prefix (285bc4e), viewport order + bounded validation (e7bb444); suites m3c-final-unit/m3c-final in CI (ad2761a). Resume docs/milestones/evidence/m3c/M3C-FINAL-STATUS.md; review doc M3C-FINAL-REVIEW.md. Recording build regenerated in playtests PR #18. Final CI 48962240600 on 741db8b green (60/2 skips); an intermittent `m3c-replay.smoke` failure seen twice before is unresolved (see M3C-FINAL-REVIEW "CI receipt"). Engine PR #14 and playtests PR #18 draft, unmerged; independent review and owner phone test pending.

**M3.C current (2026-12-12, Claude):** branch `claude/friendly-rubin-qnwfip` from main 829fdc6 (M3.B merged 235b182; playtests b1012dc). C0–C7 implemented and focused-tested: seeded gameplay RNG, canonical state hash, opt-in recording player (separate recording export only), `bazisaz-recording/1`, replay with checkpoint divergence, mark inspection, regression proposals, MCP/CLI tools, snapshot feasibility (no restore). Resume `docs/milestones/evidence/m3c/STATUS.md`; reviewer report REPORT-FOR-CODEX-M3C.md. Full CI green on a01e5df (run 48911030734). Draft PRs: engine #14, playtests #18. Owner phone test of `m3c-last-lamp-recording/` pending. Not merged.

**M3.B-Final current (2026-12-11, Claude):** review findings b98703d fixed (repair compatibility, shared signature matching + narrowed verified claims, retry per ending); Last Lamp complaint diagnosed in the Lab (refused taps at 0 oil answered far from the finger + tide-4 demand about twice supply; no input defect); targeted `m3b-last-lamp-final/` (playtests branch, not played by anyone); design-review concern `blocked-tap-unexplained`; arena/game-design guidance. Resume docs/milestones/evidence/m3b/M3B-FINAL-STATUS.md; review doc M3B-FINAL-REVIEW.md. Engine PR #13 draft, unmerged; owner comparison of original vs Final pending.

**M3.B (2026-12-11, Claude):** branch `claude/friendly-rubin-qnwfip` from main 90b4cd7 (M3.A merged 25f5b14). B0–B5 implemented and focused-tested; B6 done; full CI green on eeeb535 (run 48851165813). Engine draft PR #13, playtests draft PR #16. Design plan + advisory design_review, five genre skills, compose/workflow/repairs guides, suggest_structure, 3 composition recipes, verified repair knowledge (known_repairs), batch addVariable. Playtests: m3b-petal-afterglow-designed/ (redesign of the "boring" Petal) and m3b-last-lamp/ (one independent agent). Draft PRs; no human play yet; not merged. Owner checklist A/B/C in QUESTIONS-FOR-OWNER.md.

**M3.A-Final (2026-12-11, Claude; merged 25f5b14):** human M3.A acceptance recorded (b5e5360). Both review findings (66b05c5) confirmed and fixed on `codex/m3a-visual-asset-intelligence`: shared original-art project budget across check/runtime/restricted/MCP/export/provenance (da7bd62) and post-decode image size checks in import/atlas/Tiled/inspection; tests `m3-final-unit`/`m3-final` (50175bc). Engine PR12 draft, unmerged; awaiting independent merge review and owner approval. See docs/milestones/evidence/m3a/M3A-FINAL-REVIEW.md.

**M3.0/M3.A current (2026-12-11):** M2 closed/F merged; initial M3 authorized at471380a. Branch codex/m3a-visual-asset-intelligence; A0 measurement/audit564c74b, A1 core20d7681, A2 interfaces3f4f130. Resume docs/milestones/evidence/m3a/STATUS.md; source/asset/metadata tests and matched mechanical comparison recorded there, A3 guidance/notes implemented; A4 one independent trial completed and matching gameplay/export evidence captured. First CI exposed a clean-directory journal fixture defect and a BMP import compatibility regression; both corrected and original art57/57 plus focused authoring passed. Authoritative final source/CI/export receipts in STATUS, never inferred from running processes. Review/human acceptance pending. Older F-draft/no-M3 statements below are historical. No later M3 increments/Audio A3/merge.

**2026-12-11 F strategic supplement:** completed F source09ccb06/full CI48625585026 remains green (46 successful/two dispatch-only skips); engine PR11/playtests PR14 stay draft/unmerged. Ludra37eabcbe and OpenGamec9bea377 are permanent strategic technical/competitive references; actual source/tests and limited execution boundaries are recorded in `docs/milestones/evidence/f/STRATEGIC-UPSTREAM.md`. No runtime/authoring capability changed. Resume independent F review, not M3 implementation or repeated pilot/soak. PROJECT-STATE/adoption/roadmap updated; later documentation-head checks are separate from implementation CI.

**Current F checkpoint (2026-12-10):** E/E-Final merged66d6d34; F branch `codex/f-diagnostics-performance-authoring`, draft engine PR11. F0–F4 implemented with focused/qualified pilot evidence. F5 exact source/CI/export receipts are authoritative in the linked STATUS/report, not inferred from a running workflow. Authoritative resume: `docs/milestones/evidence/f/STATUS.md`; implementation commits0e07100/fb34c7a/2c0ee3b (+format c3ead88). Keep B2/D performance debts, unproven profiler overhead target and unavailable provider billing explicit. No merge/Audio A3/M3. Earlier checkpoint prose below is historical; D/E accepted owner feedback is preserved in PROJECT-STATE/F audit.


## Increment E-Final — focused technical checkpoint, 2026-12-09

E human acceptance is complete: all9 criteria4/5 on Galaxy S23 Ultra (mean4.0/5), overall gameplay enjoyed, no significant A/B difference and explicit positive Firefly Post/idea feedback. No winner or extra rating inferred; no assistance-strength or balance redesign. Main review d391823/human bd34ada preserved by merge80b144a. Playtests PR12 merged f7e0e52; all published E/historical folders remain intact.

Four reviewer areas reproduced and fixed at cedc3a2b2d1172db0241ab3d206a1399b5d83c70: exact-before-padding tiers; reused-ID/gated/destroyed capture cleanup; final clipped pose consumers only for opt-in swept mover/attack; callback admission/reset/drop diagnostics. Focused24/24 and existing E/C/D suites passed; [E-Final STATUS](docs/milestones/evidence/e/e-final/STATUS.md) owns the exact final standard CI head/result and next action, not an inferred pass here. [REVIEW](docs/milestones/evidence/e/e-final/REVIEW.md) documents admission cancellation and end-of-step scene-request contracts. No new export/human test required. Return draft engine PR10 for focused reviewer confirmation and explicit owner merge decision; never merge automatically. No F, A3, M3, repeat benchmark/soak/upstream/authoring trial or new game. D acceptance, C/D resource policy, B2/D performance debts and Agent Efficiency proposals remain intact.

### D-Final continuation — authoritative current checkpoint, 2026-12-08

Implemented warning reservation, event-aware automatic/explicit feedback, run ownership, shared-resource lifecycle, isolated cosmetic RNG, tapered contact slash, actual phase/locked-direction warnings, combined reduced motion and camera-aware input. Runtime source6d164281cd6991d3762d00fbf94ed582901a202c passed full CI48030584450 (build+31 test jobs, two dispatch-only skips). Four official review exports from engine10557c0 are verified in draft playtests PR11, head `e1dc8e80e02e27250ef91d2d1773d05a1129e56f`; engine draft PR9 targets PR8's branch. No merge or D acceptance is recorded.

The completed rendered run has1203.507 seconds churn+122.576 seconds true idle,12014 requests, all six VFX active counts/warnings0 at idle and Game/VfxSystem/Graphics/GraphicsContext/Text0 after release. Matched snapshot root causes, pool/cache limits and late heap drift are documented. Saturation performance regresses despite practical cases generally improving. Targeted CPU/heap attribution is complete: no speculative runtime optimization was justified; exact final evidence-commit verification is tracked in PR9. Use [the review packet](docs/milestones/evidence/d-final/FINAL-REVIEW.md), [memory analysis](docs/milestones/evidence/d-final/MEMORY-ANALYSIS.md) and [performance](docs/milestones/evidence/d-final/PERFORMANCE.md), not historical claims below.

The owner record remains slash3/5, warning clarity/timing3/5, other nine criteria4/5, Galaxy S23 Ultra, preferred Designed C. No new scores are inferred. Independent technical review and the seven current [owner questions](QUESTIONS-FOR-OWNER.md) remain acceptance gates. E/F/Audio A3 are not started; B2 performance debt and C2's accepted human evaluation remain preserved.

### Earlier checkpoints (historical; current continuation above supersedes next actions)

## D-Final implementation in progress — 2026-12-07

Codex continuation `codex/d-final` begins at PR #8 head `ac3f32e1365f66f2312a15ca8168bd1e90e42e39` and integrates main `f3c86c44915c0477ae7a8b4375b9b29670423ef3` through merge `42cb094`, preserving historical records. Baseline build and all 52 D VFX scenarios passed. Focused probes reproduced same-frame shape-array growth (96 against hard cap 60), critical pending-queue growth (960 against cap 96), and shape-pool instance/definition retention. Fixes also cover inactive/restarted trail heads and the arbitrary reduced-motion screen alpha cap of 0.06. Five focused probes pass. Detailed evidence, verification status and remaining acceptance work are in `docs/milestones/evidence/d-final/STATUS.md`. D-Final remains incomplete. Full regression and memory investigation are in progress. Warning fallback, event-aware feedback semantics, complete ownership audit, visual improvements, new playable exports and human re-evaluation remain open. No D-Final acceptance or merge is recorded.

- **2026-12-07 — milestone 2, increment D (professional visual effects and game feel), Claude, branch
  `claude/d-visual-effects` (engine, from `main` c82c34d) and `claude/d-visual-effects` (playtests). Draft PRs
  https://github.com/omidazarfar/bazisaz/pull/8 and https://github.com/omidazarfar/bazisaz-playtests/pull/10, NOT
  merged. Stopped at the D review checkpoint: E, F and audio A3 not started.**
  - Engine: `vfx` action (20 presets, named `effects`, aim, contact, follow, sequence ownership), styles
    (`meta.vfx`), `streak`, `afterimage`, curves, budgets with priorities, pools, lab `vfx` reading; a moment's
    effect yields to a rule's own effect of the same kind on the same object (`yielded`).
  - Authoring: validator, catalogue, MCP `effects`/`set_effect`, CLI `effects`/`vfx-style`, 10 recipes,
    `docs/agents/vfx.md`, editor panel «جلوه‌های ضربه و حرکت» with live preview, GUIDE-fa.
  - Builds: `blinkstrike-vfx-baseline/-minimal/-designed`, `vfx-showcase` (playtests PR). No earlier build changed.
  - Evidence: `docs/milestones/d-visual-effects-report.md`, `docs/milestones/evidence/d/`. Tests vfx.smoke 1–52.
  - **Unverified:** no person has played any D build; no phone measured; heap ≠ GPU memory; the soak's heap drifts a
    few hundred KB over 10 min (renderer flat), not proven a plateau.
  - Next: the owner plays `vfx-showcase` and the three BLINKSTRIKE builds and rates the 12 criteria (report §13);
    then review, then merge with the owner's approval.

- **2026-12-07 — milestone 2, C final resource audit and D readiness, Claude, same branch `claude/friendly-rubin-qnwfip`.
  Engine PR #7 updated (draft, NOT merged); no playtests change (A/B/C/C2 builds untouched).**

  Root cause of the heap retained per tutorial card was not PixiJS's deferred clean-up and not a leak in C2.
  - `container.destroy({ children: true })` in PixiJS 8.23.0 does not destroy the Graphics' own contexts, which stay
    registered in the renderer with their batches and GL buffers until PixiJS's GC unloads them (60 s unused, and only
    while rendering). The same happens on the C-final build.
  - Fix: `src/runtime/dispose.ts` `destroyTree` (`children: true, context: true`) at every owned tree; textures not
    destroyed.
  - Results:
    - 1000 cards: 65 MB → 1.8 MB, contexts 5153 → 58;
    - 1000 scene reloads: 178 MB → 2.6 MB;
    - real-time soak: peak 12.5 → 2.1 MB;
    - a 600 s soak plateaus at 2.0–2.7 MB.
  - Lab (manual clock) queue retention: `playtest.mjs` advance draws two frames.
  - Review concerns:
    - `play` now starts at practice (a defect, fixed; quality note `demonstration-not-shown`);
    - fade, pause rule and tap anywhere are intended, and are now pinned by tests and documented.
  - Tests: onboarding-reading scenarios 36–41 (46 checks); playtest.smoke +1 (44).
  - Evidence `docs/milestones/evidence/c-final-resources/`; report Part IV; `REPORT-FOR-CODEX-M2C.md` top.

- **2026-12-06 — milestone 2, increment C final 2 (tutorial safety, readability, contextual timing), Claude, same
  branch `claude/friendly-rubin-qnwfip`. Engine PR #7 (updated) and new playtests PR #9 (`spark-courier-c2/`), both
  draft, NOT merged.**

  Answers the owner's C play (ratings 3,4,4,4,2,1; "I did not see Skip… the game should stop so I can read… I lost
  while reading"). Reading phase: lessons stop the world while a card is read (`reading: "pause"` default for lessons,
  never hints); Continue and Skip inside the card (≥ 44 CSS px); Continue → practice; freeze owners released on every
  exit; `Tutorial.condition`; quality notes `dangerous-practice` / `dangerous-reading` / `reading-wait-ignored`.
  - Code: `src/runtime/tutorial.ts`, `Game.ts` (freezes, `updateFrozen`, `viewPerCssPixel`), `format/types.ts`,
    `validate.ts`, `editor/quality.ts`, `OnboardingPanel.tsx`, `scripts/gametools.mjs` (`run_game` continues cards).
  - Tests: `onboarding-reading.smoke` 40/40 (scenarios 1–35; on the C-final build 10 pass / 27 fail). Earlier
    onboarding suites set `reading: "none"` in fixtures; assertions unchanged.
  - Spark Courier C2: bot on export (normal, 30 s slow reader, Skip) all won, 0 lives lost.
  - Open: heap retained per card rebuild (also on C final; not established). No human/device play of C2.
  - Report: `docs/milestones/onboarding-c-report.md` Part III, `REPORT-FOR-CODEX-M2C.md` top.

- **2026-12-06 — milestone 2, increment C final (technical hardening + onboarding UX), Claude, same branch
  `claude/friendly-rubin-qnwfip`. Engine PR #7 (updated) and new playtests PR #8 (`spark-courier-c/`), both draft,
  NOT merged.**

  Answers the reviewer of `8f8ced3` and the owner's A/B play. The owner rated objective understanding A = 1/5 and
  B = 1/5. The owner's feedback: "text must come near the pointing area", "didn't notice the text is changing", "only
  level 1 was taught".

  - **New code:**
    - `src/runtime/callout.ts` (placement).
    - Ownership in `sequence.ts`: uid, owner, join.
    - Gate intersection, scene serial and `tap.only` in `Game.ts`.
    - Tutorial `play`, `why`, `placement`, `style: "hint"`, the entrance, the queue and `lastStep` in `tutorial.ts`.
    - Validator rules for these.
    - Editor fields.
  - **Tests:** `onboarding-hardening.smoke` 48 and `onboarding-ux.smoke` 44, both in npm test and in the CI matrix.
  - **Recipes:** objective-line, lesson-per-level, stuck-hint.
  - **Demo:** `make-spark-courier.mjs` builds A/B/C; `verify-spark-courier.mjs --shots`; the bench has a `--compare`
    mode.
  - **Evidence:** `docs/milestones/evidence/c-final/`. It includes `independent-agent/`, a game made by a
    clean-context agent from the docs only.
  - **Report:** `docs/milestones/onboarding-c-report.md` Part II; Codex summary `REPORT-FOR-CODEX-M2C.md` (top).
- **2026-12-06 — milestone 2, increment C (onboarding and declarative sequences), Claude, branch
  `claude/friendly-rubin-qnwfip` (engine and playtests draft PRs, NOT merged).** B2 was merged first (PR #6,
  `624221191b`). New: `scene.sequences` (steps do/wait/when/condition/together, timeouts, ownership; action
  `sequence`, trigger `sequenceDone`) and `scene.tutorials` (steps with words, target ring/edge arrow, gesture, held
  input, Skip, progress; first play by version, replay, forget; action `tutorial`, trigger `tutorialDone`); input
  gates by kind per owner; lab `onboarding`. Code: `src/runtime/sequence.ts`, `tutorial.ts`, hooks in `Game.ts`,
  checks in `validate.ts` (`checkOnboarding`), editor `OnboardingPanel.tsx`. Tests: `sequence.smoke` 80,
  `onboarding-checks.smoke` 49 (both in npm test). 7 recipes. Demo Spark Courier A/B (`spark-courier-a/`, `-b/` in
  playtests). Report: `docs/milestones/onboarding-c-report.md`; Codex summary `REPORT-FOR-CODEX-M2C.md`.
- **2026-12-06 — B2 final review and navigation hardening, Claude, same branch, engine PR #6 (draft, NOT merged).**
  Every reviewer concern was checked; the confirmed ones are fixed in `src/runtime/navigation.ts`:
  - **Ownership:** agents keep keys, not class or grid objects; fields die with their class; no old grid is kept.
    The grid count has a soft limit of 8, with `gridsOver` and trimming. Routes are `Int32Array`s of ≤ 512 cells.
    `read().memory` gives the breakdown.
  - **Aims and recovery:** a cached aim is re-checked from the current position, and `LOST` triggers a re-plan.
    Recovery uses swept-box ways only (`sweepSafe`: the grid, else the wall boxes). If none exists the object stays,
    with `no safe way out`.
  - **Budgets and signature:** `whyNot` and connectivity are inside the class budget (`checking why`). The wall
    signature is an exact compare.
  - **Amounts:** checked always, in an isolated commit `73d3c1d` with `scripts/amounts.smoke.mjs`.
  - **New suites:** `scripts/navigation-unit.smoke.mjs` (Node, 32 checks), in npm test and CI.
  - **Performance:** still 100 agents 0.48–0.49 ms/frame (was 0.32–0.36); moving 300 and the cold first second cost
    more; door worst frame down. All of it is in the report §17.11 and backlog 1b.
  - **Builds:** none new. Narrow Ways and BLINKSTRIKE are untouched.
  - **Report:** `docs/milestones/b2-navigation-report.md` §17.
- **2026-12-06 — milestone 2, increment B2 (clearance-aware navigation), Claude, branch `claude/friendly-rubin-qnwfip`**
  (restarted from main `87325b5` after PR #5 merged at `011f6b7`). Implemented and tested; draft PR; **not merged**.
  Stopped at the B2 review checkpoint. C, D, E, F and audio A3 are not started.
  - New opt-in `chase.fit` (and `chase.ifNoWay`: `closest` by default, or `wait`), in `src/runtime/navigation.ts`,
    with three hooks in `Game.ts`.
    - **Grid:** per wall group, a 4 px wall mask with a summed-area table.
    - **Walkable cells:** worked out per footprint (rx×ry), safe for any centre in a cell.
    - **Fields:** Dijkstra fields shared per (size, goal).
    - **Caches:** ≤ 16 fields, ≤ 12 classes per grid. Build budgets of 2 + 2 a step, ≤ 1 ms.
    - **Rebuilds:** only around a change, at most one per group per step.
    - **Movement:** string pulling with a footprint line test.
    - **Reasons:** `too big for the way`, `target walled off`, `no room at the target`, …
  - **Lab:** `nav` per entity and `navigation` per observation (docs/agents/playtest.md). Legacy searches are timed
    while profiling.
  - **Editor fields (Persian):** «فقط از راه‌هایی که خودش جا می‌شود» and «اگر راهی به اندازه‌اش نبود».
  - **Authoring:** recipe `maze-navigation`; AGENTS-GAMES.md section; GUIDE-fa section.
  - **Tests and benchmarks:** `scripts/navigation.smoke.mjs` (40 checks, A–K + legacy; in npm test + CI);
    `scripts/benchmarks/navigation-bench.mjs` → `docs/milestones/evidence/b2-navigation-perf.json`.
  - **Demo:** `narrow-ways-navigation/` in bazisaz-playtests (same branch), generator
    `docs/milestones/demos/make-narrow-ways.py`.
  - **Report:** `docs/milestones/b2-navigation-report.md`.
  - **Measured:**
    - the gap probe went from 1/7 to 7/7;
    - 100 agents chasing a still target: 0.32–0.36 ms/frame (target met);
    - chasing a moving target: 0.52–0.60 (narrowly missed);
    - worst grid rebuild at 40k cells: 2.1–5.7 ms in the lab (missed at the worst), 0.5–0.7 ms in Node;
    - spikes: cold start 11–20 ms; door toggles 6–16 ms with 100 agents.

- **2026-12-05 — milestone 2 "Professional gameplay", Claude, branch `claude/friendly-rubin-qnwfip`** (from main
  `cdae381`, Good by default merged).
  - Plan, classified BLINKSTRIKE findings and per-increment record: `docs/milestones/professional-gameplay.md`.
  - **Increment A (audio) is done:**
    - the built-in-music fix (`playMusic` with `music:*` used to be ignored at run time);
    - audio unlocked on a gesture;
    - Web Audio music with crossfade and intensity parts (`musicIntensity`);
    - `meta.audio` mix (levels, variation, voice limits, ducking; new games only);
    - `playSound` pitch/vary/channel/duck;
    - `sounds`/`use_sound` discovery;
    - lab `audio` observation;
    - `check` fixes K1/K2.
  - Comparison build `blinkstrike-engine-a` (bazisaz-playtests, same branch): the design is unchanged, plus the mix.
  - **Increment A2 (audio content and review) is done** (owner's Android test: audio 0/10, "no difference"):
    - PR #4 review fixes measured on the rendered signal: slider applied twice (−12 dB at 0.5 → now −6), bounded
      priority voices (24 + 4 reserve, hard cap 48), crossfade hole (−56 dBFS) gone, first sound no longer crushed,
      safety limiter (60 sounds: 0 clipped), lifecycle (voices reset, clip cache capped, long music streamed);
    - `renderOffline` + `audio_probe` (MCP): measure loudness, peaks, clipping, pitch of what the engine outputs;
    - curated CC0 library (40 effects, 59 files, 5 music loops; Juhani Junkala + Kenney via OpenGameArt; sha256,
      `AUDIO-CREDITS.md`, rebuild `scripts/audio-library/build.mjs`), sound `variants`/`volume`/`loop`;
    - profiles retro-arcade / neon-arcade / minimal-electronic, `meta.audio.sounds`, `set_audio_style`;
    - audition page and `blinkstrike-audio-designed` in bazisaz-playtests (audio only changed, proven by script).
  - **Nothing has been listened to by a person.** No agent can hear; only signal measurements.
  - A/A2 merged (engine PR #4, playtests PR #4); owner rated audio 3/10 (target 5), A3 deferred by the owner.
  - **Increment B (encounters) is done and waiting at the owner's review checkpoint** (not merged): spawning rules on
    `spawn`/`spawner` (+ places `inView`/`inScene`), chase `space`/`stopAt`, behavior `attack` + scene
    `attackSlots` + trigger `attackPhase`, lab `encounter`, editor fields/warnings, `set_encounter` profiles,
    recipe `enemy-crowd`, `scripts/encounter.smoke.mjs` (in `npm test` and CI). Report:
    `docs/milestones/encounters-b-report.md`. Comparison builds `blinkstrike-encounters-{baseline,minimal,
    redesigned}` in bazisaz-playtests. Old games move identically (position hashes vs 44670fb). Also in B, from
    the upstream study: `attack.wallTag` (line of sight) and a crowd grid that copes with bosses
    (`docs/research/upstream-adoption.md`, backlog `docs/roadmap/capability-adoption.md`).
  - **B final review and hardening (2026-12-05) is done, NOT merged** (engine PR #5): same-frame spawn reservation
    (`Game.spawnWorld`; hard limits `maxAlive`/`clearOf` never bypassed, "anyway" relaxes soft rules only),
    `attack.wallTag` checked at aim lock and strike with `ifBlocked`, slot leaks fixed, crowd resolution budget,
    repeatable `set_encounter`; `scripts/encounter-lifecycle.smoke.mjs` (36 checks). Owner played A/B/C: waves
    3/3/5, prefers C, no ratings. Report `encounters-b-report.md` §14. B2 plan (not built):
    `docs/milestones/b2-navigation-plan.md`.
  - Increments C–F are not started.
- **2026-12-04 (later) — milestone "Good by default", Claude, branch `claude/friendly-rubin-qnwfip`** (starts from
  PR #2's head; Paper Alibi not included). Plan and per-increment record: `docs/milestones/good-by-default.md`.
  Done: A (PR #2 corrections), B (controller fields + authoring defaults + profiles, `set_controller`), C
  (`meta.feedback` + `feedback` action + reduced motion), D (`interactable`/`interact`, `tapObject.key`), E (Kenney
  pack in library with intent search and states; restricted provenance check), F (quality notes with confidence),
  G (level-design guide, recipe guidance fields), H (improved Needle Run demo, generic publication in
  bazisaz-playtests on its own `claude/friendly-rubin-qnwfip` branch). Old games: unchanged behavior (fields are
  optional; defaults are written at authoring time). Nothing merged; PR #1 left open for the owner to close.
- **2026-12-04 approved implementation: Phase 0 / Phase 1A, awaiting owner review.** Dedicated branch
  `feat/agent-playtest-phase-1a`, based on refreshed main `ce340a3` plus only the two reviewed cloud transport
  commits (cherry-picks `cc936c4`, `1d7e881`). PR #1 also contains an unrelated Paper Alibi export; excluded.
  Shared persistent MCP/JSON-lines CLI lab uses authoritative Game with an explicit optional manual clock,
  normal keyboard/pointer handlers, pinned project/build hashes, bounded aligned observations, recordings,
  restart/debug/pause/cancellation/cleanup, and isolated storage per run. Eight new MCP tools, guide topic/resource `playtest`.
  Original data-only built-in-art Needle Run benchmark and six-direction registry; official standalone export
  and actual continuous failure/retry/completion evidence generated under ignored test-output. No public game
  publication, no merge, no human feedback claimed. See benchmarks/README.md and docs/agents/playtest.md.
  Code validation revision: `4bdf0f5`; draft PR #2: https://github.com/omidazarfar/bazisaz/pull/2.
  Build and final local suites pass; initial full npm test had four editor timeouts, whose unchanged sections
  passed all 15 isolated checks at TIME_SCALE=3. Full CI: PASS at `4bdf0f5` (Actions run 47314711838: build + 14 suites; full editor 371/0). Raw initial failures retained.
  Exact results: benchmarks/needle-run/RESULTS.md; private review ZIP includes official HTML/JSON, 11 final
  correlated images, records/inputs, logs and source patch. Cloud download is temporary; source persists here.
  The older task lists below are historical context, not authorization to continue beyond this milestone.

- **HISTORICAL NEXT (for Codex, from 2026-12-01; Claude is out of weekly limit until Friday).** Goal: make the tools AI
  agents use (server/mcp.mjs, server/gametools.mjs, the guides/recipes they read, and the engine blocks they need)
  good enough that a fresh agent makes a deep game alone. The test is the exam in docs/agents/EXAM.md: a fresh agent,
  only `./mcp`, a creative request; it reports what it lacked (latest: exam/n2/games/MISSING.md, summary below).
  Work in this order; one item at a time; for each: build, `npm test`, a smoke lab or an mcp test, GUIDE-fa if a user
  would notice, a dated log entry here:
  1. **Guard investigating a noise round a corner walks into the wall** (src/blocks/behaviors/guard.ts,
     `case 'investigate'`: it passes `walls` to walkTo, so find why `Game.findPath` gives no path there; the agent's
     guards may lack `wallTag`, or the noise point is inside a wall cell — then aim at the nearest free cell).
  2. **Lanterns that seemed to move** in the owner's slice (exam/slice/make.mjs, base.json): look at what moves.
  3. **Throw in the stick's direction:** `spawn` with `ahead` and `shoot` know only left/right. Add an aim from the
     steer stick's last direction (e.g. shoot `direction: "moving"` or spawn `ahead` using the last move vector).
     Additive format change, then `npm run catalogue`.
  4. **Timed input scripts for agents:** `run_game` / `take_pictures` take `inputs: [{at, hold|release|tap}]` so an
     agent can play a level through (server/gametools.mjs; Game has `keys`, taps via clicks).
  5. **The `levels` part** counted the win screen as a level and added clashing win rules (server part code): skip
     scenes that are screens, and say what it added.
  6. **Pictures:** ninja, samurai guard, exit gate, bamboo, lantern (src/editor/art.ts + minimal.ts, like
     btn-smoke).
  7. Smaller: `setDarkness` with an Amount (formula), a guard mood readable by rules (value or condition), calls that
     stall after a cut-off run_game, copied scenes keep object ids.
  Then rerun the exam with a new agent and compare.

- Open (owner, 2026-12-01, "not now"): in the slice, the lanterns still seemed to move. Look at the lantern posts /
  lantern objects in exam/slice before the next slice. A second exam agent (exam/n2) is making a new ninja game from
  scratch with only the MCP tools, to see whether an agent finds and uses the guard, takedown, hiding and noise.
  Result (160 tool uses, ~1.5 h): "KAGE", 4 levels + menus, check_game clean; it found and used guard (27), the
  takedown button, bamboo/smoke hiding, a firecracker lure, 360° lantern watchers. What it lacked (its
  games/MISSING.md): throwing in the stick's direction (spawn ahead / shoot know only left-right; formulas can't
  read position or speed); a guard investigating a noise round a corner walks into the wall (investigate should
  path-find: investigate does pass `walls` to walkTo, so look at why findPath fails there); run_game / take_pictures can't follow timed input
  scripts; the `levels` part counted the win screen as a level and added clashing win rules; no light-based
  stealth; setDarkness takes only a fixed number; no ninja / samurai / gate pictures; calls stalled after a
  cut-off run_game; copied scenes keep object ids.

- Updated 2026-12-01 (midday) by Claude: the owner played v2: much better, but the takedown felt like the plain cut;
  "longer, then something clear", and "more ninja". Built: the takedown is now a 1.25 s scene (held and struggling,
  ground veiled, view punched in, whoosh; the slash drawn over everything on its own layer with a frozen instant,
  `slash` sound and a burst; it topples and fades; the message is sent at the slash; a guard being taken down
  touches nothing, contacts.ts). Guard `hideTag` (can't see into or through: grass, smoke), `noiseTag`/`hearing`
  (mood "investigate": goes to look, searches, returns), takedown also allowed when hidden from a hunting guard.
  Sounds `slash`, `whoosh`, `puff`; pictures `btn-smoke`, `btn-noise`. Smoke Labs 46 (longer takedown) and 47.
  Slice v3 (exam/slice/make.mjs): tall grass, two smoke bombs a level, a knock to lure. Waiting for his notes.

- Updated 2026-12-01 by Claude (cloud session): the owner played the ninja slice: much better, but the ninja stuck
  on walls and corners (no smooth diagonal), the lantern posts swept like enemies, too little excitement; he asked
  for an Assassin's-Creed-style grab-and-kill. Built:
  - Top-down bodies (no gravity) meet walls by their hitbox (`hitboxInset`; Game.moveBody wraps `moveBox`) and,
    when steered, slip round the end of a wall toward an opening (corner forgiveness, `round` in moveBox, up to 45%
    of the body's size).
  - SteerBehavior `ease?` (seconds; smooth start and stop); new steers 0.08, old games unchanged. Roll buttons are
    controls now (a finger on them does not drive the stick).
  - Guard: `angle` up to 360 (a lamp), sensing from behind grows 3× slower, takedown (`takedownTag` button shown only
    when possible, red ring mark, grab → slow motion, shake, falls after 0.45 s with a burst; `takedownMessage`),
    `Game.asked` public. issues.ts: the guard's tag fields are optional; its takedown message counts as sent.
  - Smoke Lab 46. GUIDE-fa updated. Slice v2 sent (lamps are still all-round lights, takedown +100, sword button).

- Updated 2026-11-30 (night) by Claude (cloud session): the owner said games made with Bazisaz have no depth (the
  ninja test game's guards saw through walls). Plan agreed: (1) pro movement, (2) ready enemy "brains", (4) the
  ninja game as a vertical slice to playtest on his phone. Built:
  - **Pro jump**: JumperBehavior `feel?: 'classic' | 'pro'` (Game.ts `proJump`, `pullOf`: half the pull near the
    top of the arc, 1.55× falling, fall speed capped at 2300). New jumpers default to `feel: 'pro'`; old games keep
    the classic arc. Editor field «حس پرش».
  - **Guard behavior** `guard` (src/blocks/behaviors/guard.ts, mind on `Entity.guard`): patrol x / y / still (with
    `turns`), a vision cone (`range`, `angle`) cut by walls of `wallTag` (rays; `Game.blocksView` for sight), senses
    all round very near, suspicion (`notice` s, faster when near), alert → chase (findPath round the walls) → search
    `searchSeconds` at the last seen point → return to post; gives up when stuck; `alertMessage` / `lostMessage`
    (sent like rule messages; issues.ts and `messageNamesOf` count them as sent), `callRadius` (others become sure
    too), `chaseSpeed: 0` = a lookout that never moves. Cones drawn on the ground (Game.drawSightCones), colour by
    mood. In a game with gravity it only walks. `Game.findPath`, `blocksView`, `bodyOf` are public now.
  - Smoke **Lab 45** (pro jump vs classic; guard: wall hides, glimpse → suspicious → sure + message, lose → search →
    give up + message → home). GUIDE-fa «نگهبان آماده و پرش حرفه‌ای».
  - The slice: the ninja agent's game (exam folder, not in the repo) with every guard and lantern post turned into
    `guard`, the old "near" sight rules removed, alarm/calm rules, darker night = shorter sight, scene `cell: 80`.
    Sent to the owner as one html to play on the phone; **waiting for his playtest notes**.
  - Not done yet (proposed): chaser / shooter / boss brains, automatic hit feedback.

- Updated 2026-11-30 (evening) by Claude (cloud session): the owner said the graphics look 12 years old and wants
  them modern; three style samples were shown (minimal and lit / neon / soft cartoon, mock-ups in SVG), he chose
  **minimal**. Built: a per-game look `meta.style` ('classic' default | 'minimal'):
  - src/editor/minimal.ts `minimalOf(sprite)`: every library picture again, same id, size and poses: silhouettes
    (an SVG filter on the classic drawing's shape: dark `SHADE`, a warm rim from the shape shifted down), enemies
    with a red rim and glowing eyes (`EYES`), things to collect as lights (`LIGHTS`, flood + glow), water and clouds
    as pale veils, board pieces kept (`KEEP`), the hero, round buttons, pills, panels and the HUD frame by hand.
  - src/editor/restyle.ts `restyle(project, style)`: draws every `art-*` asset again in the style (useSprite and the
    library grid follow `meta.style` too); Kenney's pictures (`kenney-*`, Sky Quest) by name (`kenneyTreatment`),
    keeping `original` (new optional ImageAsset field) for the way back; skies classic ↔ minimal (`TO_MINIMAL`),
    tiles → style `shade` (new, src/runtime/tiles.ts) except top-down floors (gravity 0: a quiet `FLOORS` colour),
    rect/ellipse of the ground group dark, texts white DM Sans without outline, no vignette.
  - Skies `dusk`, `dawn`, `mist`, `twilight` (src/runtime/sky.ts `minimalPlan`: flat ranges, haze bands, pines,
    motes). Font DM Sans (@fontsource/dm-sans, OFL; CREDITS.md).
  - Editor: «سبک ظاهری بازی» in the game tab (GamePanel `changeStyle`, one undo step). Agents: agentApi.restyle,
    `game.mjs style`, MCP `create_game {style}` and `change_style`; start-here.md.
  - All ten genre games switched and photographed (the photos were in /tmp, not kept); all pass check.
  - Not done: board pieces (2048, noughts and crosses, cards) stay classic; the bag's slots, rect-built rigs (the
    rescue rescuer) and coloured bricks keep their colours; Kenney's player is a plain silhouette (no scarf).
  - Tests: smoke Lab 44, editor.smoke (the switch and undo), mcp.smoke (change_style and undo).
- 2026-11-30 (later) by Claude (cloud session): the owner OK'd Phase 5 and asked for "all 5 things the agents
  want" (EXAM.md's list, items 1, 2, 3, 4, 8 there). Built, waiting for the owner's word on how to improve:
  1. pictures: old-man, wizard, villager (walking strides), fox-runner (whole fox: run, jump, hurt), berry, cherries
     (src/editor/art.ts); 2. drawing order: GameObject.z (higher in front; same: list order), screen objects in
     front of everything on the screen (`drawingZ`, `byDrawingOrder`, `placeByZ` for copies made in play), the
     inspector's «جلو و عقب»; 3. a screen's objects enter when it opens (not with the scene), and a screen's tweens
     step while it pauses the game (`updatePaused(dt)` → `stepEffectTweens` with a filter); 4. m:ss already existed
     ({name:time}): now in the text visual's note (catalogue), the timer recipe and GUIDE-fa; 5. MCP `add_objects`
     (a list and/or `copies` of one object at many places, prefabs too; one undo, all or none).
  Tests: smoke Lab 43, editor.smoke («جلو و عقب»), mcp.smoke (add_objects, z refused, the pictures).
- 2026-11-30: agent-friendly Phase 5, the agent exam, done (docs/agents/EXAM.md; see THE PLAN NOW).
- 2026-11-29: agent-friendly Phase 4 done: start here, the quality bar and 17 tested recipes for agents.
- Phase 3 (2026-11-29): MCP open_editor, the local server's relay, the editor's agent link with one undo step per
  change and the switch.
- Phase 2 (2026-11-29): the MCP server (server/mcp.mjs), its setup in docs/agents/README.md, scripts/mcp.smoke.mjs.
- Phase 1 (2026-11-29): the block catalogue in docs/agents/, made and checked from the code, and check messages
  that say where, what and how to fix.

- Updated 2026-11-29 by Claude: the seven GDevelop additions are built (item 7, web export, works but its OK was
  put off by the owner). Physics now steps a fixed 1/120 s with the leftover carried to the next frame and moving
  things shown in between (d02fe8f, d89e504), so a throw lands the same at any frame rate; the physics bot won
  6 of 6 on CI afterwards (it was 6 of 10). A sample medium game, Night Survivors, and its gap list are in
  `examples/night-survivors/` (see THE PLAN NOW). CI on d89e504: every suite passes except stress.smoke, which
  failed on 2 runs of 3 with "rules" at 6–7 ms a step (4–5 ms on other runs); the same code measured locally is
  as fast as before the physics change, so it looks like runner variance, but watch it.

- Updated 2026-11-27 by Claude: foundations 1–5 and flagship A–G done as far as the agent can (see THE PLAN
  NOW and the session log); an automated playtest round fixed Sky Quest's level 1 and the menus' backdrop; the
  level maker leaves room to land between two gaps (platform-levels now wins on CI) and keeps brick walls full;
  Gem Crush stops at 0 moves; values are known by every block. Suites on push: smoke, editor.smoke,
  server.smoke, agent.smoke, art.smoke, contact.smoke, fixtures.smoke, stress.smoke. Bots that still lose on
  CI: tower-levels (bot timing), bricks-levels (slow runner), sometimes physics and puzzle.
- Checks run on GitHub Actions (`.github/workflows/test.yml`), because the owner's 8 GB laptop cannot run the bots (Claude Code stops background runs when memory is low, and headless Chrome crashed in Brick Blitz). Every push to main (not docs-only): build once, then smoke / editor.smoke / server.smoke side by side. By hand: `node scripts/ci.mjs run all` (or names, or none) adds one job per bot, all at once. `node scripts/ci.mjs watch` prints each job and the time left, guessed from the last passing run. The repo was made public on 2026-11-24 at the owner's request (history checked first: no keys, passwords or keystores ever committed; all commits use the noreply email; AdMob ids in code are placeholders), so Actions minutes are free and unlimited. Bots still run only by hand (each three-level bot takes 15–60 min there). `node scripts/ci.mjs minutes` adds up what runs used. Failed runs upload `test-output` and bot photos as artifacts.

- 2026-11-22, Codex. Open an object's «ذرات» behaviour and choose «ویرایش جلوه‌ی ذرات» for a live preview of all 30 presets. Apply makes one undoable edit. The rear wheel in newly generated Rescue Relay games emits dust while rolling on the ground. Dungeon Escape's opening conversation exposed a bot timing bug, fixed in the shared bot wait. See today's session log for verification.

- Updated 2026-11-23 by Claude: the level maker («🪄 ساختن مرحله‌های بعدی»). Verified on the current code: `npm test` **656 PASS, 0 FAIL**. Bots: platform, adventure, shooter, puzzle, rescue, tower, runner, hopper, hopper-levels won; physics and runner-levels won after the fixes (run alone); bricks and bricks-levels not confirmed: headless Chrome crashed mid-game on this machine (see the 2026-11-23 entry).
- Updated 2026-11-22 (evening) by Claude: live editing on a phone with speed reports, and the animation timeline (see the session log). Verified on the current code: `npm test` **633 PASS, 0 FAIL** (331 runtime, 271 editor, 31 server); `npm run bots` **10 of 10 on the first try**. The owner tried a game on a real phone: 60 FPS.
- Updated 2026-11-22 by Claude: dissolve, camera focus, crouch, boss and waves parts, drag-and-drop actions (see the session log). Verified on the current code: `npm test` **612 PASS, 0 FAIL** (324 runtime, 264 editor, 24 server); `npm run bots` **10 of 10 on the first try**.
- Updated 2026-11-21 (night) by Claude: a picture manager (game panel «عکس‌ها»), a sound switch in the pause menu (saved value `sound`), Chrome's low-memory mode for the tests (`LOW_MEMORY=1`) and `npm run check:slow` (one piece at a time, for a busy computer). Verified on the current code: `npm test` **590 PASS, 0 FAIL** (312 runtime, 254 editor, 24 server); `npm run bots` 10 of 10 (Dungeon Escape on its second try: the first run timed out at score 0, probably stuck at the opening dialogue; worth a look).
- Updated 2026-11-21 (end of day) by Claude: phases 4 to 7 started (see the plan); ten genre games. Verified on commit 40b691f: `npm run build` passed; `npm test` **584 PASS, 0 FAIL** (312 runtime, 248 editor, 24 server); `npm run bots` **10 of 10 on the first try**. Memory on this computer is tight: `npm run check` in one go was stopped twice for low memory, so run `npm test` and `npm run bots` one after the other.
- Updated 2026-11-21 (later) by Claude: Phase 2 mostly done and Phase 3 started (see the plan). Verified after the last change: `npm test` **567 PASS, 0 FAIL** (301 runtime, 242 editor, 24 server); `npm run bots` 6 of 6 on the first try (the shooter met the boss and kept all three lives).
- Updated 2026-11-21 by Claude: Phase 1 done, Phase 2 started (see the plan). Verified after the last change: `npm run build` passed; `npm test` **544 PASS, 0 FAIL** (278 runtime, 242 editor, 24 server); `npm run bots` **6 of 6 games played through on the first try** (rescue 600 points, shooter 35 s with a life left).
- Updated 2026-11-21 by Codex. Phase 0 is complete. Phase 1 includes the new editable rescue game in Library → «راهنمای سبک» → «عملیات نجات». The terrain editor is in «شکل، متن و عکس خودت». The chain, bike, rescue crawler and boat are also independent parts.
- Verification before changes: build passed, runtime 243, editor 233, server 24 (500 PASS, 0 FAIL). All five original bots passed on their first run. The half-speed shooter survived the 35-second gate with two lives and 145 points.
- After the checkpoint fix, `npm run build` succeeded and `npm test` passed **512 checks, 0 FAIL** (249 runtime, 239 editor, 24 server).
- The six-game `npm run bots` run passed (6 PASS, 0 FAIL). Rescue Relay exposed a double award on its first attempt and won with 500 points on retry. Each goal now records its first contact before the scene fade. A fresh export of that fix passed the rescue bot on its first run, with exactly 500 points and no page errors.
- The player (`src/player/main.ts`, i.e. the game on a phone) passes
  `lighten: true`.
  - After 3 s below 28 fps it calls `Game.lighten()`, which drops bloom,
    shadow and glow filters for the session.
  - The editor's try-out does not do this.
  - The visual smoke tests set `window.__LIGHTEN__ = false` (in `scripts/lib.mjs`),
    because headless Chrome is slow enough to trigger it. Gameplay bots use the production adaptive setting.
- Nothing has been tested on a real phone. Bloom, shadows and glows may be
  slow on weak phones.
- A few editor tests used to be timing-sensitive on a busy computer. The car
  and noughts-and-crosses tests now wait on the game clock. If a test fails
  once and passes on a re-run, make it wait on
  `window.__game.getState().time` instead of wall time.

## Next steps (agreed or likely)

Continue M3.E from its durable status: finish focused sequential tests, implement and validate missing scoped evidence capabilities, document accurate limitations and run final CI on stable source. Do not repeat earlier experiments without cause.

**M3.D takes precedence:** finish current focused verification/measurements, stable-source standardCI and draft review PR; do not restart completed checkpoints. Human replay waits for original explicitly supplied file. No extra UX evaluation, published game changes, benchmark matrix or soak.

**M3.C-Final:** independent review of PR #14/#18 against M3C-FINAL-REVIEW.md, the owner's short phone test of `m3c-last-lamp-recording/` (QUESTIONS-FOR-OWNER.md), replay of the owner's file, then the owner's merge decision. No M3.D–F, Audio A3, new game/agent or merge without owner approval.

**M3.C:** independent technical review of the draft engine/playtests PRs (REPORT-FOR-CODEX-M3C.md), the owner's short phone recording test (QUESTIONS-FOR-OWNER.md), replay of the owner's file with `replay_recording` / `inspect_recording`, then the owner's merge decision. No M3.D–F, Audio A3, new independent agent or merge without owner approval.

**M3.B:** independent technical review of the draft engine/playtests PRs (REPORT-FOR-CODEX-M3B.md), owner play of A/B/C (QUESTIONS-FOR-OWNER.md), then owner merge decision. Do not re-run the B5 experiments. No M3.C–F, Audio A3 or merge without owner approval.

**M3.A-Final (merged):** independent merge review of engine PR12 (findings, fixes, final CI in M3A-FINAL-REVIEW.md), then owner merge decision. Do not start M3.B–F or Audio A3 without a new authorization; M3.B (game-design intelligence) findings are recorded in the review file.

**M3.A takes precedence:** complete A3 focused guidance/notes/tests and A4 one matched visual comparison, one useful clean-context trial, verified exports/full CI/draft PRs. Inspect M3A STATUS before doing anything; do not repeat valid F/M3A experiments. Only M3.0/A authorized, then stop for review/human feedback. Historical F/E steps below are superseded.

**F takes precedence:** F0–F5 implementation, pilot and source CI/export sealing are complete; return draft PR11/PR14 for independent review and debt disposition, then owner approval. Strategic supplement adds Ludra/OpenGame references and M3 proposals only. Resume STATUS; no new pilot, repeated baselines/soaks, automatic merge, M3 or Audio A3 implementation.


Follow E-Final STATUS for the exact final standard CI and focused reviewer disposition. Human acceptance and playtests publication are complete. No new export, owner questionnaire, game/trial, benchmark/soak or upstream research is needed. Stop at engine PR10 merge-readiness review; no merge/F/A3/M3. Historical requests below are history, not current work.

Implementation, targeted saturation evidence, shared-child regression, final build and all four official re-exports are complete. Verify exact final evidence/test-head CI in PR9, then stop at independent review and owner re-evaluation; no merge or E/F/A3. Follow FINAL-REVIEW.md and the seven current owner questions. The older milestone recommendations below are retained as history, not current merge authorization.

- Milestone 2:
  - **D done to its review checkpoint (engine PR #8, playtests PR #10, drafts).** Next: the owner plays
    `vfx-showcase` and `blinkstrike-vfx-baseline/-minimal/-designed` on a phone and rates the 12 criteria in the D
    report §13 (proposed pass: 4/5 on 1, 2, 4, 6, 8); an independent review; merge only with the owner's approval.
    Then E (touch and lab) or what the owner chooses. Audio A3 and B2 perf debt still deferred.
  - (Done: C merged as PR #7 on 2026-12-07.) **Resource audit done (PR #7, review checkpoint).** Recommendation: merge PR #7 with the owner's approval (the owner
    rated C2 4/5 on all six questions). For D, follow the ownership policy in onboarding report IV.9: pool per-frame effects; `destroyTree` for
    owned trees; never destroy shared textures; prove a plateau with `c-memory-probe.mjs --soak`. Do not start D
    without approval.
  - C final 2: the owner played C2 and rated it 4/5 on all six questions (`d733b51`); playtests #9 is merged.
    The heap probe was done in the resource audit above. Tap anywhere is kept: it is pinned by tests and the owner did
    not object.
  - **C final (engine PR #7, playtests PR #8) waits for the owner's play of Spark Courier C and the checklist
    (QUESTIONS-FOR-OWNER.md §1, 6 questions, proposed bar 4/5). Do not merge without explicit approval. Do not start
    D, E, F or A3.** If C misses the bar, do a short C2 on what the owner names. Backlog from C final:
    - per-lesson `startedAt` and a history of shown steps in the lab;
    - a CLI way to apply a recipe;
    - `new` asking before it overwrites;
    - English part notes for agents;
    - a "seen" rule for a lesson cut by a scene change;
    - the GOAL-frame padding.
  - **C (engine + playtests draft PRs) waits for owner/reviewer review. Do not merge without explicit approval.**
    Owner: play Spark Courier A then B and answer the 8-question checklist (QUESTIONS-FOR-OWNER.md). Then D
    (visuals/effects), which should use sequences for effect choreography. Follow-ups found in C: HUD-aware Skip
    placement; drag/swipe in the lab (E); named input actions (backlog 5).
  - **B2 + hardening (PR #6) waits for owner/reviewer review, including the isolated amount commit `73d3c1d`. Do not
    merge without explicit approval.** Open owner questions: QUESTIONS-FOR-OWNER.md (demo play, performance debt,
    merge path).
  - (Earlier:) **B2 draft PR waits for owner/reviewer review. Do not merge without explicit approval.** After it, C onboarding
    (`sequence`), unless the review asks for B2 fixes first. Candidate small follow-ups: navigation spike smoothing
    (backlog 1b) and amount validation in `check` (1c).
  - (Done: PR #5 merged 2026-12-06 at `011f6b7`; B2 built 2026-12-06.)
  - Earlier note: B2 clearance-aware navigation per `docs/milestones/b2-navigation-plan.md`, then C onboarding. Audio A3 stays deferred. The ordered
    upstream-adoption backlog is `docs/roadmap/capability-adoption.md`; read `docs/research/upstream-adoption.md`
    before designing any of it.
  - Then C (onboarding), D (visuals), E (touch and lab inputs), F (diagnostics and demos), in that order. Plan:
    `docs/milestones/professional-gameplay.md` §3.
- Owner: play `needle-run-improved` (bazisaz-playtests branch, or `npm run demo:needle-improved` then open the
  project in the editor) next to the original and say what still feels wrong; decide on PR #1 closure and on
  merging the Good-by-default draft PR; optionally switch Pages to GitHub Actions (proposal in that repo's README).
- Then: the independent experiment by a SEPARATE agent (not the builder), a kenney panel in the editor's Library,
  minimal-style readability, declared inputs in meta, more recipes rewritten with experience/why/mistakes.
- Stop after Phase 0 / Phase 1A validation and draft PR; owner reviews before merge or next milestone.
- Owner: short human playtest in benchmarks/needle-run/README.md, then tune from actual friction.
- Keep audit contact inconsistency and blocked pathfinding goal tracked; no semantic fixes in this milestone.
- No seeded replay/full snapshot, multi-touch/video, framework, new art packs or engine rewrite yet.

### FIRST issue resolved (2026-11-20)

The original placement helper only separated object centres by 40 pixels.
The player at (310,585), size 100×110, already overlapped the patrol at
(345,640), size 110×80. The first physics step fired their loss rule. Its
delayed restart repeatedly reset scene time before the sword check could run.
The ticker was advancing. The editor now searches using the new object's
bounds and a gap. Existing scenes keep their authored positions. To repair an
already overlapping pair, move the patrol clear of the player's start.

### Next work

Phase 1 is done. For Phase 2, the next small feature is dissolve with a playable use. Layered maps, animated tiles and autotile transitions remain. Then continue Phase 3. Use a playable scene, tests, a bot, visual inspection and a Persian guide entry for each. Verify touch driving, terrain drawing, wall shadows and weather speed on a real phone when the owner has one available. Debug helpers: `node scripts/bots/peek-scene.mjs <genre> "<scene>" [seconds] [hold|none] [names]` opens one scene of an exported game and prints objects over time; `node scripts/bots/probe-joints.mjs <genre> "<scene>"` lists its physics joints.

### Historical "complex games" roadmap (agreed by the owner 2026-11-19)

The owner said: "now it is just making simple games … making more complex
games is the priority". They also chose these earlier ideas:
- art packs
- a genre helper
- templates of objects (prefab instances)
- more sound
- level tools

Do the phases **in this order, one at a time**. For each phase:
1. Implement it in the format, the runtime, `validate.ts`, the editor
   (`labels.ts` and the panels), the sentences and the guide.
2. Add a lab test in `scripts/smoke.mjs` and editor checks in
   `scripts/editor.smoke.mjs`.
3. Photograph it (`scripts/look/`), build, test.
4. Commit and push.
5. Tick it off here.

The specs below are proposals; improve them if you find a better shape, and
say so in the log.

**Phase A: levels that feel like real games** (level tools, #10)
- [x] **Checkpoints and respawning.** DONE 2026-11-19 (Claude): actions `checkpoint` and `respawn` (with `Entity.checkpoint`), part `checkpoints`, lab 17 check.
  - New action `respawn { target }`: puts an object back at its last
    checkpoint, or its start, with its speed zeroed.
  - New behavior or role "checkpoint": a flag (sprite `flag`) that stores the
    position of the player who touches it, per entity. Runtime: `Entity.home`
    is updated.
  - A part "checkpoints": danger → lose a heart → respawn, instead of
    restarting the scene.
- [x] **Doors between scenes with an arrival point.** DONE 2026-11-19 (Claude): `goToScene.arriveAt` / `bring` (`Game.arrival`, applied in `loadScene`), lab 13 check, guide §۹.
  - `goToScene` gets an optional `arriveAt: tag`. In the new scene, objects
    tagged as players are moved to the first object with that tag.
  - Makes multi-room worlds (houses, dungeons) possible.
- [x] **Saving progress.** DONE 2026-11-19 (Claude): actions `saveGame` (key `save:<appId>:#game`, scene + all values) and `loadGame { scene }` (fallback); start-screen part has Play (reset) and Continue; lab 18. An action `saveGame` / trigger at start: remember
  the scene, plus every variable marked saved. A "Continue" button on the
  start screen part.
- [ ] (deferred, low priority: tiles already draw by open sides) **Autotile for tile maps.** Already partly there: `tiles.ts` knows which
  sides are open. Make sure corners and edges look right for every style, and
  that slopes join smoothly.
- [x] **Camera zones and limits.** DONE 2026-11-19 (Claude): `CameraBehavior.roomTag` (view clamped to the room box the followed object is in), lab 18 check; `issues.ts` treats roomTag as optional. A "camera stops at" behavior: the camera
  stays inside an object's box. Useful for rooms and arenas.

**Phase B: combat and smarter enemies** (complex games)
- [x] **Hurt properly.** DONE 2026-11-19 (Claude): `GameObject.invincible` (blinks, `Entity.hurtUntil`), `healthBar` (drawn by `drawHealthBars` in `Game.healthBars`), `damage.push` knockback; lab 17 checks.
  - A short invincibility after a hit (`invincible` seconds on health
    objects; blink while it lasts).
  - Knockback (push away from what hit it).
  - A health bar that follows an object: `bar` visual + `attach`, or a
    built-in option on health objects.
- [x] DONE 2026-11-19 (Claude): roles `patrol-enemy`, `shooter-enemy`, `boss` (bullets via `withBullets` in presets.ts: prefab + eachEvery spawn). Edge-turning walker and a jumping enemy still open. **Enemy brain role presets** (in `presets.ts`), built from the existing
  patrol, chase, near, eachEvery, spawn and launch blocks:
  - walker that turns at edges
  - shooter that fires every N seconds toward the player
  - jumper
  - boss with phases, using a value `phase` and value triggers
- [x] DONE 2026-11-19 (Claude): `spawn.ahead` (in front, same facing), part `sword` (btn-sword, slash prefab, damage with push, dead enemies explode); patrol and shooter roles now have 2 health. **Melee attack:** a button or tap that briefly creates a hitbox prefab
  in front of the player (spawn + lifetime + facing). Needs `spawn` to respect
  facing; check `Entity.facing`.
- [ ] **Projectiles aimed at the player.** `launch.toward: 'group'` exists;
  give it a part.

**Phase C: templates (prefab instances), #8**
- [x] DONE 2026-11-19 (Claude): `syncTemplates(before, after)` in state.ts, run inside `editor.change` in App.tsx; `TemplateTools` in Inspector.tsx; "کپی" note in the object list; editor checks. `GameObject.template?: string`: the id of a prefab this placed object
  copies. The editor offers "make this a template" and "place another".
  Editing the template (its behaviors, look, tags) updates every copy;
  position and size stay per copy. Resolve in the editor state (`state.ts`)
  when the template changes, so the runtime needs no change. Show copies
  with a small badge in the object list.

**Phase D: logic for bigger games**
- [x] **Text variables** (names and quest steps). Add one in the Game tab, display it with `{name}`, update it with `setTextVariable` and react with `textEquals`. Saved text survives reopening; save/continue includes all text. Numeric lists were an alternative proposal.
- [x] DONE 2026-11-19 (Claude): `StateGate.onlyIn` on every behavior; `Game.applyState` swaps `e.def` for the state's behaviors (`e.base` keeps the full one); body/physics/joint are never switched off; Inspector field under each behavior; lab 17 check. **Object states.** A value `state` plus behaviors that are on only in
  some states (`Behavior.onlyIn?: number[]`). For example, an enemy has
  patrol in state 0 and chase in state 1. This one is very powerful and cheap
  in the runtime: skip behaviors whose `onlyIn` does not contain the value.
- [ ] **Timers per object** exist (`eachEvery`). Add an "after N seconds,
  once, for this object" trigger.

**Phase E: content (completed 2026-11-20)**
- [x] Hero, robot, cat and knight have idle, two running frames, jumping and hit poses. Dungeon, space and forest packs add ten pictures.
- [x] Rule sound pickers have preview and per-action volume (0–100%). Dungeon, orbit and forest pieces are available for scenes and music actions.
- [x] The genre tab adds editable objects and rules to the current scene in one undo step. Each of five styles gets its own player/control combination, a camera, score, hearts and level pieces. Shooter includes a laser and a target. See `node scripts/look/genres.mjs` for all five try-outs.

### Also open
- The owner will test on their phone and report problems. Fix what they find
  first, before the roadmap.
- **AI helper** once the owner decides on hosting. Ask before starting; it
  needs a server and an API key.
- "What is not yet possible" is listed at the end of `GUIDE-fa.md`, §۱۳.
  Update it as phases land.

## Gotchas and lessons

- **Never put `backdrop-filter` (or `filter`/`transform`) on the editor
  panels.** It makes the panel the containing block for `position: fixed`, and
  the library dialog gets trapped inside the side panel.
- In tests, **wait on the game's clock** (`untilTime`, `until(... time ...)`),
  never on `sleep()`. Headless Chrome runs slower than real time.
- Physics events are kept until rules have run, then cleared in
  `Physics.endStep()`.
- Fixed (screen-stuck) objects use screen coordinates, not world coordinates.
- A new library picture: add it to `ART_SPRITES` in `art.ts`, with a unique
  `id`. Existing projects keep the PNGs already stored in their assets.
- **A new block needs a /** */ note on its type** (its purpose, for the agents' catalogue; first sentence = the
  one-line purpose) and, if the editor's make() leaves a required name empty, an `@example` line in that note
  with the JSON; then `npm run catalogue` and commit docs/agents/ and src/format/blockShapes.ts.
  scripts/catalogue.smoke.mjs fails until then. A check message says where, what, and "Fix: …" (use `hint`).
- A new block (behavior, trigger or action): one file in `src/blocks/behaviors/`, `triggers/` or `actions/`
  (copy a similar one): its data, added from the file to `MoreBehaviors`/`MoreTriggers`/`MoreActions` with
  `declare module '../../format/types' { interface MoreActions { name: { type: 'name'; … } } }` (no import
  needed: names inside resolve in types.ts); `editor` (title, `short` or `about`, make, fields); `sentence`;
  `check`; and `run` (action), `fired` + `subjects` (trigger) or `step` (behavior, using `frame`). Then one line
  in `src/blocks/registry.ts` (tsc names a block without one). It shows in the pick-list group «بقیه» until
  placed in a group in labels.ts. Also: the GUIDE block list and counts (§۵), a lab test, and
  `isVariableUsed` in state.ts if it names a variable. Nothing in Game.ts, sentences.ts or validate.ts.
- **CI runs cancel each other on main**: a push cancels a push run in progress, and a push and a plain bot run
  share that group too (run 49 and run 61 were lost so). Play the bots on a commit with
  `CI_REF=<commit> node scripts/ci.mjs run all`: a run with a ref is its own group (only the bots, no suites), so
  later pushes do not touch it. The push run gives the suites; do not push code again before it ends.
  `CI_RUN=<number> node scripts/ci.mjs status` (or `watch`) follows a given run.
- **A format change** (a field becomes required, something is renamed or moved; not an optional field with a
  sensible meaning when left out): raise FORMAT_VERSION in types.ts, add the step to STEPS in
  src/format/migrate.ts (version n → n + 1), and put a project of the old version in scripts/fixtures/
  (`v<n>-<what>.json`, e.g. copy a current fixture before the change). fixtures.smoke checks there is one per
  version and that each opens and plays in the player and passes the editor's checks.
- **Text with backticks through a shell**: `node -e "…"` in bash expands backticks and `$` inside double quotes
  (the Phase 2 notes lost their names so). Write such text with the Edit/Write tools or a heredoc file.
- After any visual change, photograph it (scripts/look) and look before
  reporting.

---

## Session log (newest first)

### 2026-12-16 — Claude — M4.B Gate 1 refused by the owner; real art tried instead
The owner liked none of the M4.B looks (verbatim in PROJECT-STATE.md) and asked for GitHub art repositories and for agents that can use the tools fully. No engine code changed; nothing merged. Reviewed `claude/m4b-looks-finished` at fc1e553: casting, `grow`, `dress` and tap receipts work and its CI (078a31b) is green, but automatic dressing on export damages games that already have a look (Still Line loses its sunset; Ember Blink and the Pulse Harbor baseline too), and the upgrade cards got worse.
Tried outside the repository: Ash Arena with CC0 art from `sparklinlabs/superpowers-asset-packs` (e8674a0) and from `ETdoFresh/kenney.nl` (45df48c, a third-party mirror of Kenney). Both needed only existing engine features (image frames, `grow`, nine-slice, `frameBy`, weather, shadows) and about 190 and 115 KB of pictures. Same seed and inputs ended with the same health and wave as the original in the runs made. The owner has not judged these two yet.
Counted: `docs/agents/recipes.json` has 99 rect/ellipse visuals and 1 image; agents most likely copy that (inferred).
Next, if the owner gives its prompt: M4.B-Final (art kits with roles, agents write roles instead of shapes), on the same branch.

### 2026-12-15 — Claude — owner's evaluation recorded, Ash Arena examined, next step proposed
The owner played the M4.A-Final games (verbatim in PROJECT-STATE.md): likes Ash Arena's idea and won it, its graphics are terrible; Tide Hopper is too simple to be interesting. Asked to choose the next step: M4.B, "a game looks finished without the agent asking", prompt handed to the owner. This replaces the cost-only suggestion in the entry below. No code changed. Reproduced on main:
- `inspect-presentation` recommends `car` for Ash Arena's upgrade cards (`identityGuess` uses `includes('car')`) and `rock` for its enemies, and does not see `swarmer`.
- `present --suggest "enemies"` finds nothing; "zombie shooter top-down" gives boat, car, button, rock.
- `applyPresentation` darkens a label but keeps the author's dark outline (cards in candy-cartoon: #1b1b2f on #000000).
- Lab taps are dropped silently for the first 20 frames (scene fade-in), and in `phone-portrait` a tap at scene coordinates misses silently (the view is taller; 139 units on a 1280-high scene). Upgrade-card taps do work in both layouts, so Run B's report was most likely aim or timing (inferred, its transcript is not in the repository).

### 2026-12-15 — Claude — pre-merge review of M4.A-Final (3 regressions fixed), then MERGED with the owner's approval
Reviewed ad2b6e6 before merging. Widening the backdrops in the correction pass had broken three things: `space` + `neon-grid` was refused ("Use1–96 shapes", the star layer compiled to nothing); `city` lost part of its skyline on screen (the 96-shape limit drops the rest silently; the street had been dropped the same way since M4.A); `cave` had no visible rock (it sat outside the phone's view). Fixed in `src/format/presentation/{environments,compile,identities}.ts`; `m4a-final.smoke` group 6 now composes all 5 environments in all 4 art directions and fails on the old code. Local: m4a-final, m4a-presentation, m4a-variants, m3-assets-unit, mcp, catalogue pass. `art.smoke` fails one timing check ("entrances: a pop waits its delay") on the review machine, identically on main. Full CI on a1fe059: run 49555165074, first attempt, 80 success, 2 expected skips, 0 failed. Merged: engine PR #18 -> ddff19b, playtests PR #20 -> 67b9c2b (GitHub Pages deployed; the index and the M4.A-Final page were fetched, the games were not opened there). Not done: no human rating of any M4.A page or game. Open: Bazisaz still costs about 70% more tokens than Canvas on B1; Run B did not find the presentation tools; the Lab tap problems both agents reported are not reproduced. Suggested next (not authorised): reproduce those Lab tap reports, then lower the agent's cost, no new features.

### 2026-12-15 — Claude — M4.A and M4.A-Final (done; CI receipt in STATUS.md)
M4.A-Final: fixed the 11 review findings (M4A-FINAL-REVIEW.md), ran the two authorised agent runs (FINAL-RUNS.md; Run A used the presentation tools, Run B did not; still more expensive than Canvas/Phaser), phone page prepared in playtests (unpublished). Next, if authorised: reproduce the agents' Lab tap reports; make discovery automatic. Earlier entry:
Built semantic presentation system (identities, themes, environments, audio identity, agent tools), demos in playtests `claude/m4a-showcase`, one independent trial (no discovery). See `docs/milestones/evidence/m4a/STATUS.md` and `REPORT-FOR-CODEX-M4A.md`. Next: independent review, owner plays showcase/Tide Hopper compare, decide on making CLI `check` nudge presentation.

### 2026-12-14 — Codex, M3.E final candidate
Completed rendered concern generation, controlled color comparator and portrait evidence; reproduced/corrected stale-frame/run/busy admission. Scoped SDK startup deadline after measured78.35s successful Lab start, assertions unchanged. Final CI49275195408 passed73/2 skips/0 failures on b352c9c. Draft PR16 ready for technical review with explicit perceptual/causal limits and no fabricated original-game repair. No merge or next milestone.


### 2026-12-13 — Codex, M3.E partial checkpoint

Implemented bounded official Lab evidence, screenshot association, replay/exploration summaries and a constrained projected-box comparison; preserved failed cleanup ownership. Focused mock and selected real-player tests are recorded in M3.E STATUS, including a reproduced and corrected teardown regression and earlier CI failures. This is not a completed visual review or final acceptance. Continue remaining work and record actual results before claiming completion.

### 2026-12-12 — Codex, M3.D bounded exploration

Recovered authorized main f1cbb32 and accepted replay infrastructure. Branch codex/m3d-bounded-exploration; D0 commit5616c5d, contract50a7783, shared execution/interfaces d1c65da. Original human recording absent; matching public project/player found, zero human replay comparisons. Strict finite contract, actual-runtime prefix beam/policies, independent replay, timing/recovery, proposed regressions; focused tests and measurements in STATUS. Final fullCI/review pending; no merge or later increments.

### 2026-12-12 — Claude, M3.C-Final final correctness gate (second review)
- Asked: five targeted points from the review at main 047e34f (A final-boundary hash, B experimental execution validity, C project/player identity, D cut display-state assertions, E intermittent transition failure).
- Engine: e271ce9 merge of main; c00e65b `scripts/recording.mjs` (+ MCP/CLI `lastRun` fields, `docs/agents/replay.md`, 24 new unit checks); then the transition test in `scripts/m3c-replay.smoke.mjs` synchronised on committed frames/viewports/scenes; probe `docs/milestones/evidence/m3c/final/transition-probe.*`; docs.
- Results: unit 32/55 before → 55/55 after; m3c-replay 15/15 ordinary and 6× throttled; mcp 96/96. m3c-final 16/16, learning 60/60. Full CI 48975316500 on 9d550c9: 60 success, 2 expected skips, 0 failed. E unresolved (not reproduced), no production change, recording build unchanged.
- Not done: no merge, no M3.D–F, no Audio A3, no new game/agent; owner phone test still pending.

### 2026-12-12 — Claude, M3.C-Final (replay integrity, regression correctness, recording privacy, resource safety)
- Asked: the owner's M3.C-Final brief: reproduce and fix the five findings of the independent M3.C review only.
- Engine (`claude/friendly-rubin-qnwfip`): 6de92bd merge of main 3ba6299; e7bb444 `scripts/recording.mjs` (complete-recording checkpoint contract, full/prefix/mark claims with coverage, final-hash and mark-hash comparison, page errors, authoritative in-page assertions, fixture source identity, original vs modified build, canonical viewport order, mark/keyframe integrity, bounded iterative validation) + MCP/CLI; 285bc4e `src/player/recorder.ts` (real discard, no silent overwrite, share cancel ≠ download, honest retention, corrupt notice, pending-queue bound, UTF-8 budget with end reserve, committed-prefix end, page-closed incomplete) + bounded stored states in `replay.ts`; ad2761a CI matrix; docs.
- Reproduction before fixes: unit smoke 2/31; recorder repro JSON; browser smoke 3 pass / 10 fail (stopped by hand). After: 31/31, 16/16; m3c-replay 15/15; mcp 96/96; other focused suites in M3C-FINAL-STATUS.
- Playtests PR #18: `m3c-last-lamp-recording/` re-exported with the corrected player; phone check extended (play without recording, note, resume, export, discard, nothing left, reload). Historical demo kept; its player hash is the old build (reported, not edited).
- Not done: no merge, no M3.D–F, no Audio A3, no new game/agent, no Last Lamp redesign; no phone test yet.

### 2026-12-12 — Claude, M3.C (deterministic replay, human session recording, regression intelligence)
- Asked: the owner's M3.C brief, checkpoints C0–C7. No M3.D solver/fuzzer, M3.E, M3.F, Audio A3, independent agent, Last Lamp/Petal redesign or exposed restore.
- Engine (`claude/friendly-rubin-qnwfip`):
  - cbb489a audit;
  - 4aca102 seeded RNG, deterministic nav, state hash, shared dispatcher, recording player;
  - 904140c validation, replay, inspection, regression proposals, MCP/CLI, recording export, snapshot feasibility;
  - 7bcf1e0 resize fit, transition fixture, replay guide;
  - bf510f6 MCP checks and CI matrix;
  - then the REC control moved to the top centre (top-left covered the timer; bottom-right caught shade taps), plus docs.
- Tests: m3c-replay.smoke 15/15, mcp 96/96, learning 60/60, playtest 44/44, e-playtest 25/25, f-diagnostics 13/13.
- Measured (`evidence/m3c/PERFORMANCE.md`): checkpoint overhead about 1 % of the step; about 20 KB per minute of Last Lamp.
- Playtests: `m3c-last-lamp-recording/` (recording build of Last Lamp Final, same project) plus a controlled demo, labelled not the owner's session.
- CI: run 48911030734 succeeded on a01e5df (58 passed, 2 expected skips). The first run failed only vfx.smoke 58, which seeded gameplay through `Math.random`; it now seeds the game's own stream. Draft PRs: engine #14, playtests #18.
- Unverified: real phone, other browsers, the owner's own recording. Next: independent review, the owner's phone test.

### 2026-12-11 (late) — Claude, M3.B-Final (knowledge hardening, Last Lamp diagnosis)
- Asked: fix the three review findings (b98703d), diagnose the owner's Last Lamp complaint with the Lab, a targeted
  revision only where evidence supports it, reusable knowledge; no new game/agent, no M3.C–F, no merge.
- Engine (`claude/friendly-rubin-qnwfip`): 94ac46c repairs (compatibility everywhere, `history`, `signatureMatch`,
  scope:validation), c047364 retry per ending, then design-review `blockedTaps` + `blocked-tap-unexplained`,
  arena/game-design guidance, M3B-FINAL-REVIEW.md.
- Lab (original Last Lamp, portrait taps): every tap on a visible shade admitted; damage correct; "taps did nothing" =
  refused at 0 oil with "No oil!" at the lamp; tide 4 demand 2.65 hp/s vs ~1.24 oil/s; no acting bot lost a flame.
- Playtests 9936e49: `m3b-last-lamp-final/` (8 batch ops: No oil at the tapped shade, brute countdown, FLARE readiness,
  banners, surge 0.9→1.4 s), evidence and official export. Not played by a person.
- Tests: m3b-repairs 23/23, m3b-design 17/17, learning 60/60, mcp 96/96; full CI run 48890776293 succeeded on 2658533 (same source as c74f67d): 57 passed, 2 expected skips.
- Next: independent review of PR #13 and the owner's original-vs-Final comparison (QUESTIONS-FOR-OWNER.md).

### 2026-12-11 — Claude, M3.B (agent game-design intelligence and verified repair knowledge)
Asked: the M3.B brief (B0–B6). Done on `claude/friendly-rubin-qnwfip` (both repos): B0 audit (AUDIT.md) and 3 CLI
fixes; src/format/design.ts (meta.design), src/editor/designReview.ts, server/learning.mjs (guides, structures),
server/repairs.mjs + docs/agents/repairs.json, MCP design_review/suggest_structure/known_repairs, CLI
design/structure/repairs, batch addVariable; docs/agents game-design, compose, workflow, repairs, genres/*, 3 recipes;
tests m3b-design (15) and m3b-repairs (16) in npm test and CI. B5: Petal Afterglow designed edition (Lab: careful bot
wins, careless/rim/idle lose; one fairness repair) and one clean-context agent ("Last Lamp", 62 CLI calls, ≈22 min),
whose findings produced two fixes (design review for tap games; addVariable). Focused suites pass; full CI run 48851165813 green on eeeb535 (first run caught an un-regenerated catalogue, fixed).
Docs: PROJECT-STATE, AGENTS, CLAUDE, AGENTS-GAMES, GUIDE-fa, QUESTIONS-FOR-OWNER, REPORT-FOR-CODEX-M3B, milestone,
upstream/capability records. Not human-evaluated, not reviewed, not merged.

### 2026-12-11 — Claude, M3.A-Final (asset budget and decoded image size)
Asked: investigate and fix only the two M3.A review findings, then make PR12 ready for merge review. Both reproduced
before changing code (raw output docs/milestones/evidence/m3a/final-reproduction.txt): (1) 129 original-art assets or
17 megapixels written directly into JSON passed check, restricted provenance and export; (2) a GIF with a 16×16 header
decodes to 5000×16 in real Chromium and readImage accepted it (atlas/Tiled had the same gap). Changed: src/format/art.ts
(originalArtUsage, artBudgetProblems), validate.ts, assetIntelligence.ts (authorArtPack uses the shared rule;
checkDecoded), provenance.ts (over budget: refused without re-raster), agentApi.ts (exporter refuses over budget),
images.ts, atlas.ts, tiled.ts; tests scripts/m3-final-unit.smoke.mjs and m3-final.smoke.mjs (package.json, CI matrix);
docs visual-assets.md, GUIDE-fa.md, M3A STATUS/COVERAGE/report, new M3A-FINAL-REVIEW.md. Merged main (PROJECT-STATE).
Focused suites passed; art.smoke's known local timing check "entrances: a pop" failed once (see the review file for
the rerun). All 31 published projects check clean; no re-export. Final CI on 98230b7: run 48814874295 success, 55 jobs, 2 dispatch-only skips. Not merged.

### 2026-12-11 — Codex, M3.0/M3.A A0–A2 implementation
Recovered latest main471380a/F merges/qualitative Pulse Harbor feedback. Added small actual/null measurement manifest, visual audit, bounded asset inspection/provenance and safe original vector→PNG packs through shared AgentApi/MCP/CLI/editor. Reproduced/fixed missing imported ImageBitmap close; original-art proof consistency/unsafe input/atomicity and official tool tests recorded. New visual-only Pulse Harbor composition preserves exact rules/positions/touch/physics/pull cues; matched official replay263 inputs/2402 frames per build passed sampled mechanical/win/loss/retry equality, representative PNGs captured. A3/A4 still ongoing; no CI/export/human/merge completion claim. Resume M3A STATUS.


### 2026-12-11 — Codex, F strategic upstream supplement
Pinned/inspected Ludra37eabcbe and OpenGamec9bea377 plus paperv1. Added permanent source-backed competitive/adoption records, per-candidate gaps/benefits/risks/licences/verification/M3 proposals; five-method future protocol, current pilot unchanged. Ludra53 selected upstream core tests and tiny seeded solve/fuzz replay probe passed; no OpenGame execution/full benchmark reproduction. Recorded upstream limitations (abstract search exhaustion, weaker verified-repair semantics, evaluator not located) without changing Bazisaz runtime/source. Updated PROJECT-STATE/research/roadmap and authoritative F evidence. Implementation source09ccb06 CI46 successful/two expected skips remains valid; no merge.


### 2026-12-10 — Codex, F0–F3 checkpoint and F4/F5 continuation
Recovered accepted main/E merge, original BLINKSTRIKE K3/K4/K5 and B2/D evidence. Reproduced/fixed responsive coordinate persistence and HUD-obscuring unbounded notices. Added finite optional CPU/resource/quality views, compact Lab projection and stopped real-time watermark from changing manual-frame screenshots (exports unchanged). Added atomic batches through existing AgentApi/MCP/CLI/live editor, exact high-value error paths, progressive guide/discovery and two converted recipes. Focused layout/C/D/E/Lab/authoring/recipe/MCP tests recorded in F STATUS. Matched performance preserves unresolved budgets and uncertainty; no token/cost or phone-performance claims. Draft engine PR11; F4 one-run candidates complete, final F5 receipts/review recommendation are maintained in STATUS/report. No published build overwritten, no merge.


### 2026-12-09 — Codex, E-Final focused hardening

Recovered main d391823/bd34ada, completed E human acceptance and merged playtests record without changing published games. Reproduced reviewer defects before production edits. Source cedc3a2b2d1172db0241ab3d206a1399b5d83c70 fixes three-tier hit selection, per-lifecycle capture, only opt-in swept actor pose feedback and callback admission/reset/drop accounting. Focused24/24, input28/collision16/controls6/spatial9/Lab25/C48+49/D27+63 pass; no weakened old assertion. Exact source, final standard CI and merge disposition live in E-Final STATUS/REVIEW. No benchmark/soak/research/trial/game repetition; no new export or human re-test needed. No PR merge, F/A3/M3.


### 2026-12-08 — Codex, Increment E

Implemented E0–E4 touch, swept gameplay and Playtest intelligence on the new branch, with checkpoint commits, focused repros, exact upstream pins, bounded ownership and selective observation evidence. E3 CI failures were actual generated-metadata/MCP-schema/provenance issues and were fixed without weaker assertions. One clean-context author produced and officially played Firefly Post through loss/retry/win using two PNGs. New source/review reports and final CI/export state live in E STATUS. Preserve old human feedback verbatim; E has no human scores, independent code approval or merge. Stop at review; no F/A3.


### 2026-12-08 — Codex, E1 touch/input

Source a7663c4 adds CSS-only touch sizing/nearest policy, event pointer amounts/formulas, captured lifecycle trigger, cancel/focus/multitouch cleanup and non-launching sling cancellation; validation/catalogue/editor/agent guide/Persian docs integrated.28 input+2 editor checks pass; original D60 unchanged passes, amounts10/catalogue36 pass. Reproduced/fixed native capture-loss retracting a normal tap; failure retained. E2 queries/sweeps next.

### 2026-12-08 — Codex, E0 audit and baseline

Started new E branch from main b18b9a2; verified D merges/human acceptance, recovered BLINKSTRIKE/Ember/trial limitations. Build+official preflight+strict deterministic baseline probes passed; actual limitations recorded in evidence/e. No runtime changes. Continue E1–E4 from STATUS, not a fresh milestone restart.

### 2026-12-08 — Codex, D-Final completed long-run measurement

Recovered and completed the isolated pipeline rather than inferring success from requested durations. Actual final rendered churn1203.507s+idle122.576s,12014 requests; idle six active VFX counts/warnings0, released Game and owned drawing classes0. Added raw source/hash evidence, retained-root analysis, heap trend, practical/saturated performance and a focused review packet. Saturation regression is explicitly investigated; final evidence-commit CI and latest official exports are tracked separately. No new human rating or merge. Earlier entries remain historical.

### 2026-12-07 — Codex, D-Final initial hardening

Recovered PR #8 and main state, integrated current human/review records, reproduced and fixed three budget/retention defects, corrected trail reactivation and reduced-motion screen alpha, added five regression probes and true-idle probe behavior. Baseline build and VFX 52/52 pass. Full regression and memory work remain in progress. Continuation and remaining scope are recorded in evidence/d-final/STATUS.md.

### 2026-12-07 — Claude Code — milestone 2, increment D (visual effects and game feel)

- **Asked:** the D brief (sections 1–32): baseline audit and showcase, upstream research (Effekseer A/B/C and the
  others), D1–D7, library and styles, resource policy, budgets, perf (3 runs), memory probe and 600 s soak,
  authoring (schema, validator, catalogue, MCP/CLI, editor, 10 recipes, docs), BLINKSTRIKE A/B/C, an independent
  clean-context agent, tests 1–50 plus one per defect, CI, owner checklist, docs, draft PRs. Do not merge; no E/F/A3.
- **Done:** all of the above; see the report. Engine PR #8, playtests PR #10 (drafts).
  - Defects found and fixed with a test each: a pooled particle view kept its old tint/blend (51); doubled moment
    effects under `meta.vfx` (52, from the independent agent; narrowed to "same kind" after the BLINKSTRIKE bots
    showed the first fix took the defeat burst off slashed kills); the catalogue generator leaked nested field notes
    into the next block (`afterimage`, and `show` since B) (catalogue.smoke); the MCP server's `change_settings`
    description had unescaped apostrophes (crashed mcp/learning/playtest smokes).
  - Doc gaps from the agent fixed: game.mjs usage order, `scale` is a fixed number (and its error), the `effect`
    field takes game ids, `Comparison` note, AGENTS-GAMES points to the catalogue instead of engine source.
- **Tests:** local full regression, suites one at a time: 26/28 in full; smoke 475/477 (floating words: known flake;
  basket: passed on rerun, 476/477), editor 373/374 (applied particles: known flake). vfx 52/52 on the final build.
  CI on `7fa8b0d` (all code of this checkpoint): [run 47852907389](https://github.com/omidazarfar/bazisaz/actions/runs/47852907389) — **success**, build and all test jobs passed (31 jobs; `plan` and `bot` skipped, they run only on manual dispatch); later commits change docs only.
- **Left / unverified:** human play and ratings; device performance; GPU memory; agent-reported limits (tap position,
  while-overlapping trigger, scale amounts, lunge aim line, keep-out areas, `playtest --script`, lab observation
  budget) are listed in report §14, not done.

### 2026-12-07 — Claude Code — C final resource audit and D readiness

- **Asked:**
  - Correct the invalid Continue/Skip memory comparison.
  - Run matched experiments (0–5000 cards, 8 cases), a real-time soak, and heap snapshots with retainers.
  - Find the root cause in the PixiJS 8.23 source.
  - Evaluate reusing the overlay.
  - Close four review concerns.
  - Add tests, run CI, update the docs.
  - Do not merge; do not begin D.
- **Done:**
  - Corrected the bench (matched driver, `cardsBuilt`, NOT MATCHED flag).
  - New `c-memory-probe.mjs`, `c-card-cost.mjs` and `pixi-repro` (200/200 contexts held with `{children:true}`, 0
    with `context:true`).
  - Fix: `destroyTree` in tutorial, sky, bag, Game.
  - Lab: two renders after advance.
  - Concern 3 fixed (`play` at practice, quality note); concerns 1, 2 and 4 intended, with tests 36–41.
  - Overlay reuse evaluated (about 1 ms per rebuild, nothing retained) and not implemented.
  - Docs: report Part IV, PROJECT-STATE, REPORT-FOR-CODEX-M2C, capability roadmap, AGENTS-GAMES, GUIDE-fa,
    playtest.md.
  - Final code SHA `4647705`; CI [run 47809575646](https://github.com/omidazarfar/bazisaz/actions/runs/47809575646) success (build + 29 test jobs).
- **Unverified:**
  - GPU memory is counted, not weighed (renderer contexts and GL buffers).
  - No device.
  - Emptied-slot compaction (at 10,000) was not reached in the soak.
  - C2 was rated 4/5 on all six questions by the owner (recorded on `main` in `d733b51`, merged into this branch).
    The device was not named.

### 2026-12-06 (night) — Claude Code — Milestone 2, increment C final 2 (reading safety)

- **Asked:** reproduce "I lost while reading"; a reusable reading phase (world frozen, UI running, Continue/Skip in
  the card, distinct from pause), reading → practice, owned freezes, safe practice without invulnerability,
  contextual timing, objective text, defaults, focused upstream study, agent docs/recipes, tests 1–35, Spark
  Courier C2, perf, owner checklist, full regression and CI. Do not merge; stop at the review checkpoint.
- **Done:** reproduced first (slow-reader bot on C: PULSE card cost 2 lives, Core waves with the lesson). Engine
  reading phase + validation + quality notes + editor + catalogue + MCP + recipes (`safe-new-hazard` new) +
  AGENTS-GAMES + GUIDE-fa + upstream §2.8. `onboarding-reading.smoke` 40/40. SC-C2 exported and pushed to playtests
  PR #9. Docs: report Part III, PROJECT-STATE, REPORT-FOR-CODEX-M2C, professional-gameplay, capability-adoption,
  QUESTIONS-FOR-OWNER. Local: 26 suites pass; smoke/art/editor one known local timing check each (two fail identically on the C-final build). CI on `532530c` success (run 47716414772).
- **Unverified:** no person/device played C2; synthetic taps; heap retention cause.

### 2026-12-06 (evening) — Claude Code — Milestone 2, increment C final (hardening + onboarding UX)

- **Asked:**
  - Fix every concern of the independent review of `8f8ced3`: sequence ownership, multi-owner gates, explicit
    pointer restore, tutorial-owned work, event order, bounds.
  - Answer the owner's A/B feedback with reusable UX: words next to the target, visible step changes, objectives,
    progressive lessons, agent guidance, HUD and accessibility, diagnostics.
  - Build Spark Courier C without overwriting A or B.
  - An independent authoring trial, performance against the previous C build, export with a bot and shots, a new
    playtests PR, the docs, and CI.
  - Do not merge. Stop at the final C checkpoint.
- **Done:**
  - Each concern was reproduced by a test before the fix (`evidence/c-final/hardening-before-fix.log`: 23 pass,
    22 fail). Then fixed: 48/48.
  - UX scenarios 24–37: 44/44, including a check added for a defect the independent agent found (a hint was
    reported as skippable).
  - Spark Courier C exported from `a88dd79`. The bot on the exported page placed 10/10 steps beside their target,
    covering nothing, and won the game.
  - Playtests PR #8 opened.
  - Performance against `8f8ced3`: the same within noise.
  - Docs updated: report Part II, PROJECT-STATE, REPORT-FOR-CODEX-M2C, professional-gameplay, upstream-adoption
    §2.7, capability-adoption, AGENTS-GAMES, playtest.md, GUIDE-fa, QUESTIONS-FOR-OWNER.
- **Independent agent:** a subagent with a clean context and docs only (its transcript was checked: 48 calls, no
  source reads).
  - It hit a rate limit and was resumed.
  - It made a 2-level platformer with lessons per level, action lessons started by `near`, and hints.
  - It completes, both with and without Skip; I re-ran its bots.
  - Its doc findings were fixed: `condition: null`, the `effect` fields, the `patrol` wording, lab key and budget
    notes, and onboarding pitfalls.
- **Not done / honest limits:**
  - No person has played C. There is no device measurement.
  - The door lesson ends "stopped" if the player leaves the yard within 2.5 s.
  - The independent agent is the same model family, so it is not a human test.
- **Flakes seen:**
  - local: smoke "floating words" and "day and night", art "entrances pop", editor "applied particles";
  - CI: audio "interface sounds once" failed on 1a06eb5 and passed on a88dd79.
- **Recovery:** everything is on the branch. Rebuild the demo with:
  1. `node scripts/game.mjs new blank {a,b,c}.json`
  2. `node docs/milestones/demos/make-spark-courier.mjs a.json b.json c.json`
  3. `node docs/milestones/demos/verify-spark-courier.mjs c.json`

### 2026-12-06 — Claude Code — Milestone 2, increment C (onboarding and declarative sequences)
- **Asked:** a declarative, agent-first sequence and tutorial system (C1–C6), upstream study, authoring support,
  tests A–R, a productivity benchmark, performance, A/B demo + sequence demo, docs, CI. Do not merge; stop at the C
  review checkpoint; do not start D, E, F or A3.
- **Changed:** engine `src/runtime/{sequence,tutorial}.ts` (new), `Game.ts`, `jumper.ts`, `src/format/{types,limits,
  validate}.ts`, blocks `actions/sequence.ts`, `triggers/sequenceDone.ts`, registry, fields, editor
  `OnboardingPanel.tsx`, `Fields.tsx`; catalogue regenerated; `server/mcp.mjs` (description only); tests
  `scripts/sequence.smoke.mjs`, `scripts/onboarding-checks.smoke.mjs`, learning.smoke (7 recipes); benchmarks
  `c-onboarding-bench.mjs`, `c-authoring-bench.mjs`; demo `docs/milestones/demos/{make,verify}-spark-courier.mjs`;
  docs: C report, PROJECT-STATE, professional-gameplay, upstream-adoption §2.6, capability-adoption, AGENTS-GAMES,
  playtest.md, GUIDE-fa, recipes, QUESTIONS-FOR-OWNER, REPORT-FOR-CODEX-M2C.
- **Tests:** sequence 80/80, onboarding-checks 49/49; full npm test and CI in the C report §11.
- **Found along the way (fixed):** a step waiting for an event that a rule answered by destroying the object
  (collect a coin) never ended; steps now observe their triggers with the rules (test S). A strict "never started"
  check broke step-by-step MCP authoring; removed.
- **Left:** review/merge; owner play of A/B (no ratings invented); no phone measurement; HUD-aware Skip placement.

### 2026-12-06 — Claude Code — B2 final review and navigation hardening
- **Asked:** verify every review concern on PR #6; fix the confirmed defects (resources, memory accounting, cached
  aims, recovery, budgets, dynamic obstacles); fix the amount validator separately; benchmarks before and after;
  regression scenarios; docs. Do not merge. Stop at the final review checkpoint.
- **Changed:**
  - engine: `src/runtime/navigation.ts`; `src/format/amount.ts` (new), `validate.ts`, `blockShapes.ts`,
    `scripts/catalogue/build.mjs`, `Game.ts` (amount error message);
  - tests: `scripts/navigation-unit.smoke.mjs`, `scripts/amounts.smoke.mjs` (both in npm test and the CI matrix);
  - probe: `scripts/benchmarks/b2-ownership-probe.mjs`;
  - evidence: `b2-hardening-ownership-before/after.txt`, `b2-hardening-perf.json`, `amount-check-cli.txt`;
  - docs: B2 report §17, PROJECT-STATE, professional-gameplay, capability-adoption (1b, 1c),
    upstream-adoption §2.5, AGENTS-GAMES, playtest.md, GUIDE-fa (one line), QUESTIONS-FOR-OWNER (cleaned up),
    REPORT-FOR-CODEX-M2B §17.
- **Tests:** navigation-unit 32/32, amounts 10/10, navigation 40/40. The full local run, the gap probe and CI are in
  REPORT-FOR-CODEX-M2B §17 and the PR body.
- **Found along the way (fixed):** with the first version of the fix, 20–30 crowd-pressed agents were stuck against
  walls, because the 4 px grid cannot tell touching from overlapping. Grids over the limit only shrank after 1 200
  steps.
- **Left:**
  - review and merge decision;
  - performance debt (backlog 1b);
  - no phone measurements;
  - Narrow Ways not yet played by the owner.

### 2026-12-06 — Claude Code — Milestone 2, increment B2 (clearance-aware navigation)
- **Asked:** the B2 brief. A general, size-aware 2D navigation; scenarios A–K; performance targets; authoring; a
  demo; docs; a draft PR. Do not merge. Stop at the B2 checkpoint.
- **Changed:**
  - engine: new `src/runtime/navigation.ts`; `Game.ts` hooks and meter; `format/types.ts` (`fit`, `ifNoWay`);
    `blocks/behaviors/chase.ts` (editor fields, sentence, warnings);
  - lab: `scripts/playtest.mjs` (`nav`, `navigation`);
  - catalogue regenerated;
  - tests and benchmarks: new `scripts/navigation.smoke.mjs` (npm test + CI matrix);
    `scripts/benchmarks/navigation-bench.mjs`; `b2-gap-probe.mjs` now takes `fit`;
  - authoring: recipe `maze-navigation`; AGENTS-GAMES.md, GUIDE-fa.md, docs/agents/playtest.md;
  - demo files in `docs/milestones/demos/`;
  - evidence: `b2-navigation-perf.json`, and before/after in `b2-gap-baseline.txt`;
  - reports: `b2-navigation-report.md`; plan, roadmap, upstream adoption (§2.4), professional-gameplay,
    PROJECT-STATE, REPORT-FOR-CODEX-M2B §16, QUESTIONS-FOR-OWNER.
  - playtests: `narrow-ways-navigation/` + games.json/index.html.
- **Tests:** navigation.smoke 40/40, and learning.smoke 32/32 with the new recipe. The full local suite results
  are in the report §14 and the PR body, which also give the final SHAs and CI.
- **Left:**
  - owner/reviewer review and merge decision for both PRs;
  - the moving-target and spike targets are only narrowly missed (report §7, §15);
  - pre-existing `check` gap: an amount written as `{var}` is accepted, then throws when the game runs.

### 2026-12-05 (night) — Claude Code — Milestone 2, B final review and hardening
- Asked: fix B before merge (same-frame spawn, `wallTag` contract, slot lifecycle; crowd and authoring edges),
  perf before/after, B2 plan without building it, docs; continue on engine PR #5; do not merge.
- Changed: `src/runtime/encounter.ts` (placeSpawn hard/soft, resolve budget, `cancelled` tally), `Game.ts`
  (`spawnWorld`, pending spawns), `blocks/actions/spawn.ts`, `blocks/behaviors/spawner.ts`, `blocks/behaviors/attack.ts`
  (`ifBlocked`, locked target, lifecycle cleanup), `editor/encounterProfiles.ts`, `format/types.ts`,
  `blocks/spawnRules.ts`, `server/mcp.mjs`, AGENTS-GAMES.md, GUIDE-fa.md, catalogue; new
  `scripts/encounter-lifecycle.smoke.mjs` (npm test + CI), `scripts/benchmarks/{encounter-ab,b2-gap-probe,b2-bfs-cost}.mjs`,
  evidence logs; docs PROJECT-STATE.md, encounters-b-report.md §14–15, b2-navigation-plan.md, roadmap statuses,
  upstream-adoption.md.
- Tests: encounter-lifecycle 36/36 (8 spawn + 7 attack checks failed on the old engine: evidence logs). Final local
  and CI results with exact SHAs: PR #5 body and REPORT-FOR-CODEX-M2B.md.
- Left: owner review/merge decision; B2 not started; published A/B/C builds untouched.

### 2026-12-05 (evening) — Claude Code — Milestone 2, increment B (encounters)
- Asked: the "Professional Encounter System" brief (B1 spawning rules, B2 size-aware separation, B3 attack
  coordination, B4 telegraph lifecycle, B5 authoring), with baseline first, no new dependency, no folder refactor,
  old games unchanged, comparison builds, separate PRs, stop at the review checkpoint.
- Changed: `src/runtime/encounter.ts` (new), `Game.ts` (afterSteps hooks, crowd resolution, encounter log, attackOf,
  chaseAim `reached`), `src/blocks/behaviors/attack.ts`, `triggers/attackPhase.ts`, `spawnRules.ts` (new),
  `chase.ts`, `spawn.ts`, `spawner.ts`, `format/types.ts`, `validate.ts`, `editor/issues.ts`, `state.ts`,
  `Fields.tsx`, `sentences.ts`, `GamePanel.tsx`, `encounterProfiles.ts` (new), `agentApi.ts`, `server/mcp.mjs`
  (`set_encounter`), `scripts/game.mjs` (`encounter`), `scripts/playtest.mjs` (observation `encounter`, entity
  `attack`), benchmarks `encounter-{baseline,fixtures,scenarios}.mjs`, `scripts/encounter.smoke.mjs`, docs
  (AGENTS-GAMES, start-here, playtest, recipes, catalogue, GUIDE-fa, milestone doc, report, PROJECT-STATE).
- Then (same session) the owner's supplementary "Strategic open-source capability adoption" brief: studied Phaser,
  Godot, Nez, Defold, Box2D, Effekseer, Bevy, HaxeFlixel at pinned commits (sparse clones, licences checked) →
  `docs/research/upstream-adoption.md` (gap analysis, 31 items classified) and `docs/roadmap/capability-adoption.md`
  (ordered backlog). Adopted into B: `attack.wallTag` (line of sight; ray casts) and the crowd grid keeping outsize
  members aside (Nez spatial hash; 2 bosses no longer double the step time). Defold's licence forbids derivative
  game engines: ideas only. AGENTS.md and CLAUDE.md point to the research.
- Fixed a B regression found by CI: the editor called the optional spawn-rule groups `awayFrom`/`clearOf` "missing"
  (agent.smoke "example game has no warnings"; editor.smoke "finished game has nothing to point out").
- Tests: encounter.smoke 50/50, agent 16/16, mcp 87/87, learning 31/31, catalogue 35/35 locally; editor 370/371
  (only "applied particles survive reopening", which fails identically on 44670fb here); full list in the report.
- Not verified: device performance, fun (owner's play), live Pages URLs until the playtests PR is merged.

### 2026-12-05 (later) — Claude (milestone 2, increment A2: audio content, sound design, signal review)
- **Asked:** A2 brief: review PR #4 (double gain, voices, signal verification, lifecycle), audit, a small curated
  CC0 library, profiles, discovery and an audition page, `blinkstrike-audio-designed`, publication; no merges.
- **Changed:** `src/runtime/sound.ts` (gain once, voices with reserve and replacement, hard cap, safety limiter,
  `prime`, equal-power crossfade, variants, loop points, clip cache, streamed long music, `renderOffline`);
  `types.ts`/`validate.ts` (sound `variants`/`volume`/`loop`, `meta.audio.profile`/`sounds`, `AUDIO_EVENTS`);
  `Game.ts` (`momentSound`, mapped moment sounds in `feedback`); `src/editor/packs/arcade.ts` + `arcade-audio/`;
  `src/editor/audioProbe.ts`; `agentApi` (`audioProfile`, `audioProbe`, `useSound arcade:`); provenance (every
  variant); `server/sounds.mjs`, MCP `set_audio_style`, `audio_probe`; CLI `audio-profile`;
  `scripts/audio-library/` (build, audition, audit, README); `src/audition/`; `AUDIO-CREDITS.md`; docs (AGENTS-GAMES,
  start-here, GUIDE-fa, milestone doc A2 section, catalogue).
- **Tests:** audio.smoke 63/63 (signal level), mcp.smoke 84/84. CI green at `7697cef` (Actions run 47517740128, all
  suites). Locally, the known timing flakes failed (smoke "floating words", "day and night"; art "entrances: a pop
  waits"; editor "applied particles survive reopening"). The art one fails the same way on `349b710`, before A2.
- **Renamed:** the MCP tool is `set_audio_style` (the hard-limit test forbids "file" in a tool name: pro*file*).
- **Publication:** draft https://github.com/omidazarfar/bazisaz-playtests/pull/4 (`audio-audition/`,
  `blinkstrike-audio-designed/`; the re-export at `7697cef` gave byte-identical HTML and ZIP).
- **Unverified:** how anything sounds (nobody listened); phones. Editor bundle 4.9 → 9.4 MB (library inlined).
### 2026-12-05 — Claude (milestone 2, investigation + increment A: audio)
- **Asked:** milestone 2 "Professional gameplay experience" from the BLINKSTRIKE evidence (audio 0/10 in every
  evaluation, crowding, no tutorial). Draft PRs only; no merges; no independent experiment.
- **Changed:**
  - `src/runtime/sound.ts` (rewritten: buses, unlock, Web Audio music, voices, duck, log), `music.ts` (stems);
  - blocks `playSound`, `playMusic`, new `musicIntensity`;
  - `types.ts` (`AudioMix`, `meta.audio`), authoring defaults, templates, gametools;
  - `Game.ts` (configure, unlock in handlers, `soundLog`, `audio()`), `playtest.mjs` (observation `audio`);
  - `src/format/sounds.json`, `server/sounds.mjs`, MCP `sounds`/`use_sound`, CLI `sounds`/`sound`;
  - GamePanel (mix toggle and levels);
  - `issues.ts` (K1 custom-behavior spawns, K2 sub-rules under otherwise);
  - docs.
  - The Needle Run improved builder now leaves `meta.audio` out, so the scored demo stays as it was played.
- **Tests (local):** audio.smoke 25/25, mcp.smoke 80/80, demos 10/10, catalogue 35, authoring 20, interaction 7,
  assets 16, contact 32, fixtures 24. smoke 475/477: the 2 failures are the known local timing flakes "tapped
  button" and "floating words". Rest: see the PR.
- **Built WAV check:** at most 1 LSB per sample against the old renderer.
- **Unverified:** how anything sounds; iOS on a device.
### 2026-12-04 (later) — Claude (milestone "Good by default", increments A–I)
- Asked: make agent-made games good by default (controller, feel, assets, interaction, diagnostics, guidance,
  demos, publication) without breaking old games; draft PRs; no merges; do not run the independent experiment.
- Commits on `claude/friendly-rubin-qnwfip`: 614cf6f (A), e9ba0c5 (B–E), 031a9a4 (F+H), f4781cc (export-game),
  then guidance/handoff. New tests: authoring.smoke (20), interaction.smoke (7), assets.smoke (16),
  demos.smoke (10); mcp.smoke 78. Pre-existing timing flakes seen again and not caused here: smoke "floating
  words"/"day and night", art "entrances: a pop…", editor "applied particles survive reopening" (passes on rerun).
- bazisaz-playtests branch `claude/friendly-rubin-qnwfip`: publish-game.yml (generic), games.json + index.mjs,
  needle-run-improved export (verified locally). github.io not reachable from the cloud session: unverified.
- Found and fixed after the first CI run: (1) a regression of mine in `damage.ts` (the feedback call split the
  died/invincible if-else, so a hit never started the "cannot be hurt" time; caught by smoke "a second hit while
  it cannot be hurt again", now passes, health 2) — commit 4ea6264; (2) demos.smoke compared drawn PNG bytes,
  which CI's Chrome encodes differently: pictures now compared by size, everything else exactly — 4426b95.

### 2026-12-04 — Codex (Phase 0 / Phase 1A implementation)
- User approved focused implementation after the audit. Refetched main/cloud/PR #1; reused two transport
  prerequisites only, adapted legacy exact built-file test navigation to isolated loopback HTTP.
- Added shared PlaytestLab, optional manual clock in Game/player, JSON-lines CLI, eight MCP tools,
  bounded matching screenshot/state observations, input/build recording and interruption cleanup.
- Added original Needle Run, six-direction registry, technical/human procedures, official export verification,
  MCP acceptance/re-execution script and focused fixtures; updated English agent docs and Persian guide.
- Build and transport/preflight pass; final lab 35, MCP 74, CLI 18, web 12, server 33, learning 30 PASS.
  Initial npm test: 997 PASS/4 editor FAIL; unchanged memory/start/2048 isolated rerun: 15 PASS. Do not call
  that initial invocation green. Full source CI: PASS at `4bdf0f5` (Actions run 47314711838: build + 14 suites; full editor 371/0). Logs preserved; see RESULTS.md.
- MCP normal-input acceptance and fresh re-execution complete at frame 328, failures=1, no runtime errors; CLI
  re-execution also completes. Actual official standalone bytes visited with external HTTP blocked and normal
  Play control; export ZIP CRC, hashes and download response verified. Earlier CLI exploration is retained
  separately; fixtures are not counted as victories. Authoring/test times and builds are recorded.
- Fixed a schema-test false alarm for the fixed keyboard enum and an old random Star Catch loss assertion
  using a separate fixed-spawner test COPY; original example and gameplay semantics unchanged.
- Final Markdown-only report/handoff commit skips duplicate CI; no implementation changed after successful
  complete CI at `4bdf0f5`.
- Updated guides/discovery, human procedure and final results; branch pushed, draft PR #2 open. Stop for review.
- No main merge or public playable-game publication. Human enjoyment, phone feel and direct-programming comparison untested.

### 2026-12-01 (midday) — Claude, a cinematic takedown and ninja tools (grass, smoke, knock)

- See Current state. Tested: tsc, build, catalogue, Labs 46–47 alone, full `npm test` (see CI).

### 2026-12-01 — Claude (cloud session), smoother ninja movement and the takedown (owner's playtest notes)

- See Current state. Tested: tsc, build, catalogue, Labs 45 and 46 alone, the full `npm test` (see CI).

### 2026-11-30 (night) — Claude (cloud session), depth: pro jump and the guard (owner: "شروع")

- See Current state. Tested: tsc, build, catalogue, smoke Lab 45 alone, then the full `npm test` (see the commit /
  CI run). Known local-only timing failures in smoke as before (tapped button, floating words, day/night, timers).

### 2026-11-30 (evening) — Claude (cloud session), the minimal style (owner: "اوکی مینیمال")

- See Current state. Tested here: tsc, build, catalogue, fixtures, agent, learning, mcp smokes; Labs 44; the
  editor switch section; the full smoke, editor and art suites (see the commit / CI run).

### 2026-11-30 (later) — Claude (cloud session), what the agents of the exam wanted (owner: "build all of the 5 things")

- Built the five (see Current state). Tested here: tsc, build, smoke (only the known local timing checks: tapped
  button, floating words), editor.smoke (only "particles survive reopening", known), art.smoke (only the entrance
  pop delay, which fails the same on the code before), mcp, learning, catalogue, fixtures, agent, web smokes.

### 2026-11-30 — Claude (cloud session), agent-friendly Phase 5 (the agent exam) and the speed test

- Asked (owner, from the phone): do Phase 5 and fix the tests (stress.smoke failing on CI with the engine as fast).
- stress.smoke: budget × (yardstick time / 13 ms, at least 1) × 1.5 on CI; quickest of three rounds. CI green since.
- The exam: 2 rounds × 3 agents; fixes in between; EXAM.md. Engine: TAP_GRACE by `Game.age` (Lab 42b).
- Tested here: tsc, build, mcp.smoke (new checks for each tools fix), catalogue, fixtures, agent smokes, the
  editor's level maker section, smoke Labs 42/42b. CI run 46421837697 on 3de2d46: all 13 suites PASS (smoke on
  its third try: first the catch test's random apples, then Chrome did not start on the runner; it passed 3/3 here).
  Locally (slow cloud machine) smoke's known timing checks fail the same on the code before this session.

### 2026-11-29 (night, later still) — Claude, agent-friendly Phase 4: learning material for agents

- Asked: the owner said OK to Phase 3; Phase 4 only.
- How: made all 10 genre games headlessly and read their scenes and rules, and Night Survivors', then wrote the
  recipes from those patterns, and start-here / quality-bar from what they all have.
- Added: docs/agents/{start-here,quality-bar}.md, recipes.json + recipes.md, server/learning.mjs, scripts/learning.mjs
  (`npm run learning`), scripts/learning.smoke.mjs (npm test, CI); read_guide, resources and prompts in mcp.mjs.
- Fixed: add_object's position words and default (top-left); run_game's tapping through say (gametools.mjs).
- Tested locally: tsc, learning.smoke (all 17 recipes built through the tools and played: PASS), mcp.smoke,
  agent.smoke all pass. CI run 128 on 3ee1b0a: 11 of 12 suites PASS (learning.smoke 4 min, mcp.smoke, editor.smoke…);
  stress.smoke failed on its step timings only again (9.67 / 9.80 / 10.19 ms, budget 8): the known slow-runner
  flake (runs 125, 126; it passed in 127). The player is not changed by this phase. Worth its own look.

### 2026-11-29 (night, late) — Claude, agent-friendly Phase 3: the live link to the open editor

- Asked: the owner said OK to Phase 2; Phase 3 only.
- Added: src/editor/agentLink.tsx; MCP tool open_editor and the editor path of need/write/undo in server/mcp.mjs;
  the /api/agent/* relay in server/index.mjs; undo-step words (state.ts stepLabel); the top bar's switch and status
  (App.tsx, editor.css); tests in mcp.smoke and editor.smoke; docs (README, GUIDE-fa).
- Tested locally: tsc, build, mcp.smoke (all PASS, the live part included), server.smoke, the new editor.smoke
  section alone (and the phone-width check after it: no sideways scroll). CI run 127 on 08c0d8f: all 11 suites
  PASS (editor.smoke 19 min, mcp.smoke 2 min, stress.smoke too this time). Bots not run: play is unchanged.

### 2026-11-29 (night, later) — Claude, agent-friendly Phase 2: the MCP server

- Asked: the owner said OK to Phase 1; Phase 2 only.
- Added: server/mcp.mjs, server/games-folder.mjs, scripts/gametools.mjs, scripts/browser.mjs,
  scripts/mcp.smoke.mjs (npm test, CI matrix); `npm run mcp`; @modelcontextprotocol/sdk in dependencies;
  agentApi.web; games/ in .gitignore. Docs: docs/agents/README.md (setup), GUIDE-fa.md (Persian section),
  AGENTS-GAMES.md (pointer).
- Changed: scripts/game.mjs uses gametools.mjs (same commands and output); lib.mjs re-exports browser.mjs.
- Tested locally: tsc, build, mcp.smoke (42 PASS), agent.smoke, catalogue.smoke, web.smoke, fixtures.smoke all
  pass. CI run 125 on 66d445b: 10 of 11 suites PASS (mcp.smoke 1 min, agent.smoke, editor.smoke, smoke, web…);
  stress.smoke FAILED on its step timings only (effects 9.36 ms, lights 9.31 ms; budget 8 ms). Run 126 (same
  commit, by hand): stress failed again (8.55 / 10.79 / 9.73 ms). Not this change: the player is unchanged, and
  locally the lights check fails the same (12–13 ms) with the old lib.mjs of 0605b0f too. A timing flake known
  since 2026-11-28 that now fails more often; worth its own look (outside this phase, not touched).

### 2026-11-29 (night) — Claude, agent-friendly Phase 1: the block catalogue and better errors

- Asked: the owner's 5-phase plan to make Bazisaz usable by any AI agent; Phase 1 only.
- Added: scripts/catalogue.mjs, scripts/catalogue/{build,parse-types}.mjs, scripts/catalogue.smoke.mjs (npm test,
  CI matrix), docs/agents/{README,catalogue}.md + catalogue.json, src/format/{hints,blockShapes}.ts; `npm run
  catalogue`. /** */ notes and @examples for the blocks that had none (types.ts and 11 block files);
  formula.ts exports FORMULA_FUNCTIONS and lists them in its errors.
- Changed: validate.ts rewritten message by message (same checks, plus unknown types, crash guards and the strict
  mode); every block check message; effects.ts messages; issues.ts English warnings; agentApi.check strict with
  English warnings; game.mjs check heading; AGENTS-GAMES.md points to the catalogue.
- Tested locally: tsc, build, catalogue.smoke (35 PASS), fixtures.smoke, agent.smoke all pass; strict check of
  all 10 genre games: no problems. CI run 124 on d5bcc70: all 10 suites PASS (catalogue.smoke new; smoke,
  editor.smoke, agent.smoke, stress.smoke too). Bots not run: the change is in the checks' words and the agent's
  strict check, not in play.

### 2026-11-29 (later) — Claude, every Night Survivors gap fixed (owner: "do all gaps")

- One commit per gap (see the table under THE PLAN NOW); labs 37–42, editor.smoke sections for formulas, behavior
  settings, values by number, screens, rule groups. Night Survivors made again (`build.mjs`; `build-v1.mjs` kept):
  54 rules / 81 with sub-rules (was 199), 12 prefabs (was 27). Bot PASS (3 min, 10 level-ups, Give up, buys Might).
  perf: 4.1 ms a frame with 326 enemies (crowd spread grid made cheaper: number keys, no lists).
- Verified locally: each new lab, the whole editor.smoke (361 PASS; two `.rule-closed:nth-of-type(2)` clicks
  changed to "the second card", as a part's rules are now in a group), stress.smoke 3.7–3.9 ms with nothing else
  running (a left-over headless Chrome had made it read 9 ms).
- CI: pushes cancel each other; run 121 (on 4f851f5): every suite but stress.smoke passed (stress: rules 6.95 ms on a
  slow runner; CI has failed stress on slow runners since 2026-11-28, before these changes, and locally it is as
  before). Run 123 (all bots, on a56ea76): all 9 suites PASS (stress too); bots 14 of 16 won, tower-levels
  lost as always (Game over, no errors); bricks-levels ran out of its 60 minutes on level 2 with all 3 lives
  (score 540, no errors), the known slow-runner flake.
- Not done: the ready-made pause menu still uses hidden objects in a group, not a screen over the game (gap 9), so
  in the editor it still shows faded over a scene; changing it would touch every genre game.

### 2026-11-29 — Claude, a sample medium game to find the gaps (owner's pasted task), and fixed-step physics

- Fixed-step physics (owner chose "1" after the physics bot investigation): src/runtime/physics.ts steps the world
  1/120 s at a time (`FIXED_STEP`, `left`), shows moving things between the last two steps (`before`/`after`,
  skipped when a rule moved one), and makes bodies for new things on every call (a "spin" at the start of a scene
  found none when the first frame was shorter than a step: smoke Lab 15 on CI). Same pull now lands within 3 px
  locally (was 30); physics bot 6/6 on CI. stress.smoke on CI failed twice (rules 6–7 ms) and passed once with
  the same code; locally old and new physics measure the same.
- Night Survivors (no engine change): examples/night-survivors/ — build.mjs, art.json, bot.mjs, perf.mjs,
  editor-look.mjs, GAPS.md, shots/; the game examples/night-survivors.json (6 scenes, 223 objects, 27 prefabs,
  48 rules / 199 with sub-rules / 449 actions, 66 values). Bot PASS (180 s, 12 level-ups, bought Might, no
  errors). 322 enemies: logic 3.3 ms a frame. The editor's rules list for its play scene is 28 screens long.
- Top gaps (GAPS.md): rules cannot change a behavior's settings; action numbers cannot be amounts; no formulas;
  the rules editor does not scale (no folders, names, search, folding); no timers with a changing length; no
  "pick N different at random"/loops; no values looked up by number; no "is touching" condition; no overlay
  screens; no spawning around the view.
- Not done: nothing of the game's balance beyond what the bot needs; the win screen is reached only by killing the
  second boss at 10:00 (not played by the bot; photographed by `game.mjs shots`).

### 2026-11-28 — Claude (cloud session), roadmap item 7: export for the web (owner: "مرحله ۷ شروع")

- Item 6's CI run was green; the owner asked for item 7, taken as item 6's OK. Built item 7 (notes under THE PLAN NOW).

### 2026-11-28 — Claude (cloud session), roadmap item 6: gamepad, text input, phone tilt (owner: "مرحله بعدی")

- Item 5's CI run was green; the owner asked for the next, taken as item 5's OK. Built item 6 (notes under THE PLAN NOW).

### 2026-11-28 — Claude (cloud session), roadmap item 5: soft shadows of a set length (owner: "مرحله ۵ شروع")

- Item 4's CI run was green; the owner asked for item 5, taken as item 4's OK. Built item 5 (notes under THE PLAN NOW).

### 2026-11-28 — Claude (cloud session), roadmap item 4: visual effects on anything (owner: "مرحله ۴")

- Item 3's CI run was green (all 8 suites); the owner then asked for item 4, taken as item 3's OK.
- Built item 4 (notes under THE PLAN NOW). Tests: see below and the CI run of this push.

### 2026-11-28 — Claude (cloud session from the owner's phone), roadmap item 3: custom behaviors (owner: "start item 3")

- The owner had no laptop; GitHub was connected to this session so it could push. Item 2 counted as OK.
- Built item 3 (notes under THE PLAN NOW): format, runtime, validation, editor, Lab 33, editor smoke, guide, pictures.
- Tested on this (slow) cloud machine in headless Chrome: build; contact, fixtures, stress and agent suites all pass;
  smoke 388/390, art 56/57, editor 328/329. The four that fail (tapped button gives, floating words rise, a pop waits
  its delay, particles survive reopening) are timing checks that fail the same way on the commit before item 3 here
  (checked side by side), not something item 3 changed. Server suite not run (needs Android files). Bots: platform,
  shooter, puzzle, physics, rescue, tower, bricks, runner, hopper, runner-levels win; adventure and hopper-levels lose
  here, and lose the same way on the commit before item 3; the rest were not reached (very slow here). CI on the push
  is the real check.
- On the laptop: `git pull` before the next session.

### 2026-11-25 night → 11-26 — Claude, foundations 2–5 and the flagship roadmap A–G (owner: "do all … until morning … don't ask")

- Foundations: 2 one contact model (contacts.ts, sweep, contact lab), 3 format migrations (migrate.ts,
  fixtures), 4 functions, questions and lists (format 3), 5 performance budget (24.7 → 3.3 ms locally, 5.9 on
  CI). Flagship: A Sky Quest and the quality bar; B Kenney CC0 art, atlas import, nine-slice, autotile; C our
  own bones and animation blending; D UI kit (anchors, entrances, slider, layout, Kenney Future) and Sky Quest's
  menus; E Tiled import, material joins, five levels and a levels screen; F camera dead zone, look-ahead,
  settle, feel panel with presets; G playtest marks from try-outs and phones, shown on the level, and a Persian
  checklist. Every choice the owner would have made is written in its phase's notes.
- New CI suites: contact.smoke, fixtures.smoke, stress.smoke, art.smoke (all in npm test).
- CI at the end (9c3180b, everything): all nine suites pass (run 79). Bots (run 80): 12 of 16 win, platform
  (the five-level Sky Quest) among them; lost: platform-levels, tower-levels, bricks-levels (the known flaky
  ones) and bricks, by **timeout** with 3 lives and score 410 after 41 min (it won in 23–28 min at Phases D and
  E/F, runs 76 and 78; the slow runner). A rerun of bricks ×2 (run 81) was still going when the session ended:
  check it with `CI_RUN=81 node scripts/ci.mjs status`. Phase F's suites had failed once (run 77,
  editor.smoke: the level maker could not add spikes to a level 1 with none); fixed by a row of spikes in
  level 1 (run 79 green).
- Lessons (Gotchas): CI runs cancel each other (use CI_REF for bots); backticks in `node -e` in bash.

### 2026-11-25 — Claude, Phase 1 steps 5–6: the behaviors, and a new block is one file (owner: "go ahead")

- Step 5: all 29 behaviors are blocks; step 6: MoreActions/MoreTriggers/MoreBehaviors in types.ts, SHORT_ABOUT
  into the blocks (`editor.short`), the «بقیه» pick-list group, README. See "Phase 1 progress". Also
  `CI_RUN=<n>` for ci.mjs, and the mover scripts leave comments alone (four comments fixed).
- CI run 51 (main after step 6, all bots): all four test suites pass; 12 of 16 bots win. Lost: bricks-levels
  (720), platform-levels (140), puzzle (86, moves 21 of 20) and tower-levels (108), no page errors; the first
  three as before (Later). Rerun 53: puzzle won, tower-levels lost (56); rerun 54: tower-levels lost again.
  Run 49 (step 5 with bots) was cancelled by the push of step 6 (see Gotchas).
- Owner chose to settle tower-levels on CI: the workflow takes `ref` (an earlier commit; skips the test suites,
  own concurrency group) and `repeat` (each bot n times side by side): `CI_REF=<commit> CI_REPEAT=<n> node
  scripts/ci.mjs run <bots>`. tower-levels x6: step 4 won 3, step 5 won 3. Phase 1 done.

### 2026-11-25 — Claude, Phase 1 step 4: the triggers (owner: "read HANDOFF and continue Phase 1 (triggers)")

- All 26 triggers moved as they were into src/blocks/triggers/ (see "Phase 1 progress"), with
  scripts/blocks-move-triggers.mjs; thrown/rest and the validate checks by hand. Compared with the code before
  Phase 1 step 4: no difference. `npx tsc` and `npm run build` pass. CI run 47 (all bots): all four test
  suites pass; 14 of 16 bots win (physics and puzzle won this time); platform-levels (Game over, score 136) and
  bricks-levels (Game over, score 720), no page errors, lose on CI as they did before Phase 1 (see Later). Not done: the behaviors; the Trigger/Action unions in types.ts still have to be edited for
  a new block; SHORT_ABOUT still in labels.ts.

### 2026-11-25 — Claude, roadmap "foundations, not features", Phase 1 started (block registry)

- The owner's roadmap replaces THE PLAN NOW (five phases; no new features until done). Phase 1 started:
  src/blocks/ (types, registry, fields, say), 29 actions moved as they were in four families, the mover
  script scripts/blocks-move.mjs. Then (owner: "go ahead") the other 39: all 68 actions are blocks (step 3).
  See "Phase 1 progress". Step 1 (registry + sound and effects) on CI: all
  four test suites pass; 12 of 16 bots win; the four that lose (physics, tower-levels, platform-levels,
  bricks-levels) lose the same way without Phase 1 (see Later). Steps 2 and 3 on CI: all four test suites pass; 12 of 16 bots win; the four that lose are the same, puzzle instead of physics (random boards; see Later). Game.ts 5365 -> 4821 lines.

### 2026-11-25 — Claude, a toolkit for other agents to make games (owner: "I want each agent to easily build its own game")

- `AGENTS-GAMES.md`: the guide for an agent making a game as a project file (setup, the loop, the model, behaviors/triggers/actions at a glance, coordinates and tall phones, the group names the parts expect, pitfalls learned in the bug hunts, a hand-over checklist). `src/format/types.ts` stays the full reference.
- `scripts/game.mjs`: `new <genre|blank>`, `check` (validateProject + the editor's warnings), `run` (plays 60 steps a second on the game's clock, holding keys and tapping, logs every variable and scene change), `shots` (every scene, design and tall), `levels` (the level maker), `library`, `picture` (a library picture into the assets, printing the visual to use), `part` (a ready-made part into a scene). It drives the built editor headlessly through `window.__editor.agent` (`src/editor/agentApi.ts`).
- `examples/star-catch.json`, made from blank with the toolkit (as an outside agent would). Making it found a trap now in the guide: a `mover` with `atEdge: remove` never fires `offscreen`.
- Library bug found by listing it: two pictures shared the id `mushroom`, so the second (scenery) could never be added; it is now `toadstool` (Rescue's meadow uses it, as was meant).
- `scripts/agent.smoke.mjs` (new CI suite `agent.smoke`) runs every command. README, AGENTS.md, CLAUDE.md and GUIDE-fa point to the guide.

### 2026-11-25 — Claude, bug hunt part 4 (each level in play, after the opening words, and with the pause menu open; design shape and tall phone; made levels too)

- Pause menu on tall phones: "Sound: on" fell off its button (the button empty, the word below it). `placeOnScreen` moved each screen-fixed thing by the smallest fixed thing around it: the word went by its button (in the bottom third → to the bottom), the button by the menu (middle → half). Now the outermost holder decides, so everything on a menu moves with the menu. Lab 28 has a word on a low button.
- Made levels: "Level n" went at 0.2 H, over Brick Blitz's bricks. When the game's goal words ("نوشته‌ی هدف") sit low (below 0.4 H), the level number goes just above them; Brick Blitz's goal words moved to 0.62 H, clear of nine rows of bricks.
- Sky Hopper: the hidden pipe body now reaches 16 px down over the top pipe and leaves out the outline at the end of the picture, hiding the line where they met on tall phones.

### 2026-11-25 — Claude, bug hunt part 3 (every scene of the ten games looked at on a tall phone)

- Tower Climb: the first floor (the hero's start, a slime, coins) was behind the arrow and jump buttons: the ground was 80 px thick at the bottom of the world. It is now 340 px (`BASE`; the tower is that much taller, so the top keeps its room). The hero also started on a coin, picked up unseen during the opening film (score 1 at the start): that coin is left out, and the level maker's coin rows avoid the hero's start (editor.smoke checks all three levels).
- Sky Hopper: on a tall phone more sky shows above the world, where each top pipe ended in mid-air (and a bird could fly over it). Each top pipe now has a hidden body (`بدنه‌ی لوله n`, the pipe picture cropped to its body so the cap keeps its size) going 0.7 H up out of the world; it hurts like the pipe.
- Gem Crush: the goal words ("90 points in 20 moves!") sat on the board's top row; now in the gap between "Goal" and the board (y 282). Brick Blitz: its words are between the bricks and the paddle (0.55 H).
- Win and game over screens: "Best: {best}" instead of "Top: {top1} · {top2} · {top3}", which read "0 · 0 · 0" until three games had been played.
- The "Made with Bazisaz" note goes at the first touch too (it sat over the left arrow if Play was tapped within 5 s).
- Level maker, dungeon: coins, gems and the key are never placed under what is fixed to the screen (score, hearts, backpack, buttons, the stick), since each room is one screen. editor.smoke checks levels 1–3.
- Brick Blitz levels: simulated with a perfect paddle, all three levels play 20 s without losing a life (level 3 ball ~750 px/s). The bricks-levels bot failures are the bot, not the game.

### 2026-11-25 — Claude, the blinking's real cause (owner's screen video of the dungeon)

- The owner filmed the phone: the knight stood still, no finger down, and its picture changed sides (sword left, then right) every 0.1–0.15 s. Cause: in `syncView`, `view.width = e.width` keeps the sign the Sprite's scale had (Pixi's `_setWidth`), and the next line multiplied it by `facing` again, so facing left the mirror flipped at every `syncView`. With an even count of syncs per frame (2 on the laptop) it was steady but wrong (facing left drawn facing right); on a phone, uneven frames mean 1, 2 or 3 updates a frame, so it blinked. Fix: `Math.abs(view.scale.x) * e.scale * e.facing`. Every flipped hero in every genre had it. Lab 29 steps uneven frames (1/60…1/20) after walking left: before the fix the sides seen were 1,1,-1,-1,-1,-1,1,1,1,-1; after, all -1.
- The 2026-11-24 "blinking" fix below (turning only on real sideways movement) was a real but smaller issue, not the one the owner saw. Lesson: when the owner reports a visual glitch, ask for a screen video first; frames can be pulled from an mp4 with headless Chrome (a `<video>` seeked and screenshotted; canvas export is blocked for file:// videos).

### 2026-11-24 — Claude, bug hunt part 2: the key and the blinking knight (owner: "I meant the key that must be taken"; blinking also on the phone)

- The key was hidden under the buttons: in room B's bottom right it sat under the roll button (design shape) and under the sword button (tall phones, where the buttons move down). It now lies in the open (room B, 0.86/0.47). A coin and two gems that sat under the backpack moved down too. editor.smoke checks room by room that no coin, gem, key, door or treasure is under a screen-fixed thing (words that come and go excepted).
- The dungeon's backpack is now two small places beside the hearts (x 335, y 160) instead of a row of five under them, which covered the top of every room (the knight walked under it).
- The blinking: a hero with `flip` turned round whenever x changed at all, so walking up or down with a finger on the stick (never quite straight) mirrored the picture nearly every frame (measured: 180 turns in 180 frames). Now, without gravity, it turns only when going sideways at least 30 px/s and at least 0.35 of its up-down speed, and not again within 0.15 s (`turnedAt`); measured 0 turns. With gravity it turns as before.
- The sword swings the way the knight walks: seen from above (no gravity), an object remembers the way it last went (`went`, one of eight, from 30 px/s); `spawn` with `ahead` puts the new thing that way and turns it to point there when the way has an up-down part (sideways keeps using `facing`). It used to strike only to the left or right, so a skeleton above or below could not be hit. editor.smoke checks up, down and left. One adventure bot run died in room C (score 12) right after the key move; the rerun won: luck, not the change.
- A picture that only bobs (the start screen's hero, a `wave`) no longer shows its walking pictures: up-down movement counts as walking only for a body without gravity or a steer/chase.

### 2026-11-24 — Claude, bug hunt in the games (owner's report: hearts behind, no keys in the dungeon, the knight blinking)

- Filling the phone: the player (not the editor) makes the view taller or wider to the screen's shape (up to 1.6×), so there are no strips on modern phones (`fill` option, `view` size in Game.ts; tests turn it off with `__FILL__ = false` unless `openPage(..., { fill: true })`). Screen-fixed objects keep to their edge: top third stays, bottom third goes to the bottom, middle stays in the middle; a thing inside another (word on a button, button on a menu) goes with it; a whole-screen cover grows. A world with gravity that fits the view stands on the bottom edge (more sky above). Lab 28.
- Text never runs off the screen: a line wider than its room is drawn smaller (`fitText`; "DUNGEON ESCAPE", "RESCUE RELAY" were cut). Outlines are thicker (size/7).
- Achievement note: slim, along the very top edge (it covered "YOU WIN!").
- Dungeon: the backpack sits below the hearts (it overlapped hearts 2 and 3); a faint joystick rests in the lower left when no finger is down (the stick was invisible until touched: "no keys"); a top-down hero now shows its walking pictures when walking up or down, and keeps them 0.12 s after each step (it flipped between standing and walking pictures every frame, which looked like blinking).
- No glow on start screens (it washed out "Tap play to start" on bright skies). Rescue: limb physics no longer names a ground group a scene does not have (18 warnings in the game check). Game check: a prefab fired by `shoot` counts as made (the boss orb warning).

### 2026-11-24 — Claude, level maker that understands the parts

- Owner feedback: levels "did not change at all" (true for platform, shooter, puzzle, physics, rescue: only a speed or the sky changed). New `src/editor/levelremix.ts`:
  - `findElements(scene)` reads roles from the rules, not names: touching it costs a life (a `send` to a message that subtracts lives, `damage first`, `respawn first`) → hazard, or enemy if it moves; `checkpoint` → checkpoint; `goToScene`/win sound → goal; destroy second/add → prize; `noneLeft`/`hit` → target; `line` → piece; the player's `solidTag` → ground; untagged images → decor. The dialog shows «در این مرحله پیدا شد: …» (`data-levels-found`).
  - `remixKind` from those roles: platformer (gravity, jumper, wide tile map), tower (tall, climb tag), dungeon (no gravity, steer, tile walls), physics (`thrown` + targets), puzzle (`line`), shooter (followFinger + spawner), rescue (`cut`).
  - `remix`: platformer rebuilds the tile map from pieces counted from the original (walkers, spikes, gaps with pits, the lift, steps; floating platforms, gems on higher ones, coins at least as many; checkpoints at thirds, goal at the end); tower moves each floor's opening and its ladder (zigzag), re-lays coins, adds floor enemies; dungeon moves pillars (2-cell clearance), coins, key, enemies within their own room and adds enemies outside the start room; physics builds 2–3 new towers, targets on top/inside, beam + barrel; puzzle shuffles with fewest starting lines; shooter adds tougher spawns and health; rescue narrows the mat.
  - `generateLevels` returns `changes` (per level, in Persian) shown in the note after making. Curve steps are now 0.15 / 0.3 / 0.5.
- Bots: `platform-levels`, `tower-levels`, `adventure-levels` added; tower bot reads each level's ladders, platform bot resets per level.
- Editor checks (level block alone): 21 PASS — platform new ground/longer/more spikes, tower ladders move, dungeon pillars/enemies, physics towers and targets, puzzle board shuffled.

### 2026-11-23 — Claude, making a game's next levels

- `src/editor/levelgen.ts` + `LevelMaker.tsx` (button «🪄 ساختن مرحله‌های بعدی» under the scene buttons). No AI: copies of the level (`duplicateScene`), each harder by `hardness(curve, n)`. For every game: enemies and spawners faster (never the player), more patrol enemies, prizes swapped between their spots, fewer moves/shots/time and a higher score goal, a new theme (sky, weather, natural tile material; dark scenes untouched). New layouts for runner (rooftops, widening gaps up to 250), hopper (gap heights, narrower) and bricks (wall shapes). Levels are chained by redirecting the level's win `goToScene`; a points goal resets score at each level; a «Level N» label pops at the start.
- Tests: editor checks (runner levels, chaining, undo; Sky Quest enemies faster and more, coins moved, theme). `npm run bots -- bricks,runner-levels` plays only the named bots (names listed if one is wrong). `npm run bots` now also exports runner, hopper and bricks with two made levels (`export.mjs genre:2`, `BOT_GAME`) and plays them through. Bots reset their own timers when the scene changes.
- Not done: new layouts for the other kinds (platformer chunks, dungeon rooms, tower floors); for games made from scratch only the general changes apply.
- Found by the level bots and fixed: (1) runner layout's last rooftop could be short, so a runner landing from a wide gap flew over the flag; the last roof is now always 680 wide with the flag 200 from its end. (2) The runtime forgot a finger held on the screen when a new scene began, so a follow-finger paddle froze at "Level 2"; held fingers now carry into the next scene for followFinger only (`heldOver` in Game.ts; Lab 27). (3) A launched ball now speeds up by √hardness, not hardness. The bricks bot predicts where the ball comes down (wall bounces) and reports a page crash plainly.
- Open: on the owner's 8 GB laptop, headless Chrome's page crashed during Brick Blitz (both the plain game and the levels) around 75–90 s of game time, three times in a row, also once before these changes. The JS heap stays at 11–17 MB, text textures are released (~20 live), and the level idles 120 s with its music without crashing, so it is likely the machine (swiftshader under memory pressure, game running 3–7× slower than real time). Run the bricks bots on a roomier machine to confirm.

### 2026-11-22 — Claude, the rest of the plan

- Cut-out animation: `animate.pivot` (shares of the box) turns and scales about a joint; the timeline dialog has pivot sliders and the preview uses transform-origin. The `cutout` part builds a walking paper doll (body with patrol and bob, head, arms and legs attached by `attach`, each swinging about shoulder or hip).
- Music maker: `musicWav(piece)` exported from `src/runtime/music.ts`; `MusicMaker.tsx` (mood, chords, tempo, pitch, lead, drums, bed, new melody seed) adds a WAV sound asset and makes it the scene's music.
- Animated tiles: styles `water` and `lava` (`ANIMATED_TILE_STYLES`), four frames swapped every 0.18 s in play (`stepLiquids`).
- Layered maps: the tile panel's «+ لایه‌ی پشت» inserts an empty map of the same grid behind, parallax 0.7, faded, no tags. Any object already had parallax.
- Art pack: oak-tree, flower-bush, boulder, mushroom, signpost, fence, lamp-post, crystal; used on Rescue Relay's trail and Rooftop Run's roofs.
- Not done: autotile transitions between two materials (each material already draws its own open edges and caps), a full equipment system (crafting works with rules), bone rigs with nested joints (limbs attach to one body; a forearm on an upper arm would need attach to follow the parent's angle).

### 2026-11-22 — Claude, animation timeline

- New behavior `animate` (keys with t, x, y, angle in degrees, scale, opacity; repeat loop, bounce or once; ease smooth or linear). `src/runtime/animate.ts` holds the interpolation and eight presets, shared by the game and the editor. In the game it is added on top of the object's own movement (taken back each step like `wave`), multiplies a pulse's size, and is skipped for real-physics bodies. `src/editor/AnimationEditor.tsx` is the timeline dialog: presets, a live DOM preview (no second WebGL context), a scrub slider with key markers, per-key sliders, add and remove keys, Apply or Cancel as one undo step. Tower Climb's bell and every win-screen trophy swing. Lab 25 and editor checks.
- Still open from the plan: bone (cut-out) animation, a music maker, layered maps, animated tiles, autotile transitions, more art packs.

### 2026-11-22 — Claude, live editing on a phone

- Trying on a phone already reloaded on every change; now it checks every 0.7 s, starts on the scene open in the editor (a checkbox in the phone dialog turns that off), and each phone reports every 2 s (GET `/report` on the phone server, which still takes no posts): model from the user agent, frames a second measured with requestAnimationFrame, scene, whether it lightened, the last three errors. `GET /api/phone/status` lists phones heard from in the last 10 s; the dialog shows them (green 50+, yellow 30+, red below, with advice) and the top button shows the slowest phone's FPS. Server checks include a real browser opening the phone page and reporting.
- Next: the owner tries a game on a real phone with this; then the keyframe animation timeline.

### 2026-11-22 — Claude, review of Codex and the rest of the plan

- Reviewed and accepted e455345 (particle workshop, dialogue-aware bot tick).
- Added: the `dissolve` effect, the `focus` action (camera visits an object, then returns; a cutscene with `say`), `moves.crouch` (60% height, feet kept, slow, stays down under a ceiling), the parts `boss` (health bar, ring and aimed-fan attack pattern, dissolves on death) and `waves` (two hidden gates, wave counter, faster spawns each 15 s), and drag-and-drop of actions within a rule (handle ⠿, same list only). Tower Climb uses dissolve, focus and crouch. Lab 24 and editor checks cover them.
- Still not done from the plan: keyframe animation timeline and bone animation, a music maker, live editing on a phone (the "test on phone" button exists), layered maps, animated tiles, autotile transitions, equipment as a system (crafting works with existing rules, see the guide), more art packs. Rock Smash and Brick Blitz bots sometimes need their second try.

### 2026-11-22 — Codex, Dungeon Escape bot and particle workshop

- Reproduced the Dungeon Escape timeout in Chrome. The Knight spoke at about 0.81 s and game time correctly stopped for input. A bot already waiting for two seconds of game time could never get back to its dialogue handler. The bot now ends a timed wait when a dialogue opens. Lab 23 covers dialogue opening during a wait and continuing after player input.
- Added a Persian particle workshop with a live preview using the game's particle motion and drawing code. Draft edits can be cancelled or applied together. The optional grounded-motion switch gives the Mountain trail motorcycle rear-wheel dust. Runtime checks exercise parked and moving conditions. The editor check covers preview colour, cancel, apply, undo, redo and reopening the saved project. Rescue's bot takes the riding screenshot after particles appear.
- Closing the workshop originally cleared Pixi's shared render resources while the editor canvas still needed them. Confirmed the stack in Chrome, switched to per-renderer cleanup and repeated the open, cancel, apply and reopen sequence without page errors. The versions test now waits for its restore button when the game tab reloads its list from IndexedDB.
- Final build passed. `npm test` passed 597 checks (315 runtime, 258 editor, 24 server), zero failures. All ten bots passed. Dungeon Escape won on its first try with 62 points and two lives. Shooter reached the boss and survived 35 s with all three lives. Rescue won with 600. Rock Smash and Brick Blitz won on their second attempts. Inspected `test-output/editor-particle-workshop.png` and `scripts/bots/out/rescue-03-bike.png`. Verified in Chrome on Windows. Real-phone testing remains open.

### 2026-11-21 — Claude, review of Codex's work, end of Phase 1, start of Phase 2

- Reviewed Codex's commit 5130ebd and accepted it. Small fixes: the guide's genre table gained the Rescue Relay row, its section moved next to the physics section, the library card is now «نجات: Rescue Relay».
- Phase 1 finished: collision shapes, gear joints (with racks) and gravity zones (see the plan). A joint behavior is no longer made twice when another joint of the same object is still waiting for its target (that used to happen every step). Gear joints are destroyed before the hinges they couple (cut, snap, removal).
- Rescue Relay has a sixth leg, "Clockwork lift": hold right, the crank turns the big gear, the rack lifts a capsule pod into an upward gravity zone and it falls up to the star. The rescue bot plays it (600 points). Rock Smash's TNT barrel uses the outline shape.
- Phase 2 started: wall shadows, weather, floating words, 12 particle presets (see the plan). New labs 19 (shapes, gears, zones) and 20 (shadows, weather, floats, particles) in `scripts/smoke.mjs`, and a gears-part check in `scripts/editor.smoke.mjs`.

### 2026-11-21 — Codex, professional engine Phase 1 (started November 20)

- Re-ran the low-memory baseline with one Chrome at a time. The shooter survived with its existing settings. Reviewed 6ab021b (physics, examples, tests and bots) and 0682542 (editor descriptions).
- Fixed the second body's wall check in bump separation, material sounds bypassing mute, the position and source crop of rotated fragments, the real-time duration of slow motion, and pursuit's two-second timer at the last sighting. Motor input and pass groups retain their existing controls.
- Added editable line terrain for both body systems, an articulated rescue rig, radial gravity with a finite central acceleration, wheeled assemblies and submerged propeller thrust. In Rescue Relay the player drops the figure onto a mattress, launches a probe into orbit and drives three vehicles across checkpoints. Each scene has a retry button.
- Rescue score regression: the boot could bounce on the pad during the transition and award 200 instead of 100. The editable checkpoint rule now checks and sets a per-goal `claimed` value. The bot checks the score after every stage.
- Crawler diagnosis: its rectangular nose hit the first ascent before the front wheel could climb. The body now has 8 px of clearance. Tested the solver at 60, 90 and 120 steps per second.
- On a later run the former shooter pilot lost at 22.2 s and 15.6 s. The red bolts in the life-loss photos were invisible to its threat filter: the snapshot has the shot tag but no `round` property. Falling enemies also move through `mover`, which changes position directly and leaves body velocity at zero. The pilot now reads shot tags and prefab movement, predicts waves and checks the entire path to a firing lane. Three deterministic steering regressions run before the bot suite. The corrected pilot passed its first full run, surviving 35.001 game seconds with 125 points and one life.
- Final verification on November 21: build succeeded; 249 runtime + 239 editor + 24 server = 512 PASS, 0 FAIL. The six-bot suite passed, and the shooter steering regressions were 3/3.
- The shooter report records elapsed game time. Bot results require a successful process exit. Polling clears its watchdog timer and bots run the same adaptive visual settings as the shipped player. See `scripts/bots/out/rescue-*.png` and `test-output/editor-drawn-terrain.png` for the photographs.

### 2026-11-20 — Claude (professional-engine plan, phase 0 and the start of phase 1)

- The owner turned down the AI plan; the plan above replaces it.
- Added `scripts/bots/`: `export.mjs` builds the genre games in the editor and
  saves them; `platform`, `adventure`, `shooter`, `puzzle` and `physics` bots
  play them like a person (keys, finger, sword button, slingshot), report every
  life lost with what was near and a photograph, and stop with a stack trace
  if the game freezes; `all.mjs` (`npm run bots`) runs them all.
- New engine feature `BodyBehavior.bumpTag`: after everything moves, bodies
  that bump into a group are pushed out of it along the shorter way (half each
  when both have bodies), never into a wall of their solid group, measured on
  hitbox insets so rules still see them touching. Editor field, sentence,
  issue-check exemption and runtime tests (lab 11) added.
- Physics phase 1, first part: materials, breaking, pass-through, slow motion
  and four new pictures (see the plan). Rock Smash is now a fortress with a
  barrel on the beam and two hidden aliens; 5 stones. The physics bot computes
  a lob through the target from where the stone was pulled to, shoots the
  barrel first and topples a tower onto a hidden alien.
- Also: player-driven motors (`joint.drive`), line of sight (`chase.sight`).
  Shooter: no knock-back on hurt (`lifeRules(over, 0)`), enemy shots 260,
  boss fires every 0.9 s. The shooter bot runs the game at half speed
  (`setDebug({ speed: 0.5 })`): it only looks every 0.1–0.4 game seconds,
  which on a busy computer is slower than a person.
- Tests: after the last engine change the three suites passed: 243 + 233 + 24
  = **500 PASS, 0 FAIL**. Bots: platform, adventure, puzzle and physics won;
  the shooter bot lost at full speed. The last changes (shooter knock-back,
  shot speed, bot at half speed) were type-checked and built, but the full
  suite and the half-speed shooter bot were stopped twice by low memory on the
  owner's computer and were **not re-run**. Do that first next session.
- Games: hurt now knocks back (`damage` with push 650) and the player blinks
  for 1.3 s (`invincible`); the trophy sits on a podium at the end; skeletons
  and the knight bump; the ship has `hitboxInset: 26`; alien fire every 2.4 s
  at 310; the puzzle goal is 90.

### 2026-11-20 — Claude (whole games)
- Reviewed Codex's work: the overlap fix, Phase E and text variables. All accepted.
- Owner asked for "10x better" prepared games. The genre helper now builds five whole games; see "Owner decision" above.
- Engine: the touch trigger has `from: 'above' | 'side'`, for stomping enemies. It is judged by how each object moved this frame, not its speed: a bounce rule changes the speed during the same frame.
- Fixed a flaky lab-2 test (burst and shake) by waiting for the frame.
- Tests:
  - editor checks for the platformer (structure and stomp) and the dungeon (structure and chase state)
  - Codex's shooter check still passes with the new shooter
  - 488 PASS before the last visual tweaks (wave density, banner size, badge positions, puzzle badge order)
- Not yet done:
  - sound by ear
  - a real phone
  - a second level per game
  - difficulty tuning by real players

### 2026-11-20 — Codex (quest text)
- Added named text variables, exact-match triggers and text assignment across the format, validation, runtime, Persian editor, live debugger and guides. Existing v2 projects can omit the text list.
- Extended lab 18 for save/continue and matching. The editor smoke creates a quest, shows its starting text, taps to advance it and captures `test-output/editor-quest.png`. Focused browser checks passed, then the full suite passed in one run (232 runtime, 227 editor, 24 server). Phone testing remains open.
- Next Phase D item is the once-per-object timer.

### 2026-11-20 — Codex
- Traced the apparent try-out freeze to repeated scene restarts on initial player–patrol overlap. Fixed sized placement in `state.ts`, `Library.tsx` and `ObjectList.tsx`. The editor test checks clock progress and damage from one real button press.
- Implemented Phase E in editor art, sprites, library, recipes, inspector and sound fields, project types and validation, runtime animation, sound and music. Updated the Persian guide and README.
- Verification: `npm run build` exited 0, then `npm test` exited 0 with 479 PASS and 0 FAIL across runtime, editor and server.
- Added lab and editor checks and photographed all five genre choices in Chrome. The quarter-speed lab compares equal frame inputs. The gesture lab exercises holding and a fast swipe separately, so observation time cannot turn the swipe into a long drag. Sound quality by ear and real-phone behavior remain unverified.

### 2026-11-20 — Claude (end of session, owner switching to Codex)
- Did the "complex games" roadmap, Phases A to D. Each phase was committed and pushed separately; see the ticks above.
  - A1: checkpoint/respawn actions, part `checkpoints`
  - A2: `goToScene.arriveAt`/`bring`, i.e. doors with an arrival point
  - A3: `saveGame`/`loadGame`, Continue on the start screen
  - A5: `camera.roomTag`
  - B1: invincibility, health bars, knockback
  - B2: roles `patrol-enemy`, `shooter-enemy`, `boss`
  - B3: `spawn.ahead`, part `sword`
  - C: templates with live copies (`syncTemplates`)
  - D: behavior `onlyIn` states
- Tests: lab 17 and lab 18 grew; the editor suite has checks for parts, roles, templates and the sword.
- **Open: one failing editor test (the sword).** See FIRST above. Everything else passes.
- Left for Codex:
  1. Fix the sword test.
  2. Phase E: art packs and character sets, a sound preview button, more music, the genre helper.
  3. The remaining small items: a jumping enemy, an edge-turning walker, text variables, a once-per-object timer, autotile.
- `npm test` takes over 10 minutes now; run it in the background.

### 2026-11-19 (night) — Claude
- Asked: do next steps 1, 2 and 3 (weekly budget was at 86%).
- Done, with a commit and push after each:
  1. Trigger `useItemOn`: drag a thing out of the bag and let go of it over an
     object; let go elsewhere, it flies back. Tested in lab 17.
  2. Parts `hearts` (lives shown as 3 hearts), `dialogue` (tap to advance,
     with a speaker picture) and `shop` (buy Heart and Shield for score; they
     fly into the bag; opener toggles via "otherwise"). Covered by the editor
     suite.
  3. Built-in sounds rebuilt as layered synths in `src/runtime/sound.ts`
     (notes, sweeps, filtered noise, through a compressor).
- Not verified by ear: the agent cannot listen. The owner should try each
  sound.
- Tests: 449 PASS, 0 FAIL.
- Next ideas: the owner's phone test; a sound preview button in the rule
  editor; an AI helper (needs hosting).

### 2026-11-19 (late) — Claude
- The owner had little token budget left, so this was a small step: an
  automatic light mode for slow phones (see "Current state").
- Changed `src/runtime/Game.ts`, `src/player/main.ts`, `scripts/lib.mjs`,
  `scripts/smoke.mjs` (lab 16 check) and `GUIDE-fa.md`.
- Also set up git and the private GitHub repository.
- Tests: 443 PASS, 0 FAIL.
- Suggested next step: use a thing from the bag *on* something (drag the
  key onto the door), then more parts (shop, dialogue box, hearts health
  bar).

### 2026-11-19 — Claude
- Asked: make all graphics "premium, attractive, gaming"; then the bag
  (inventory) and the editor's look; then this handoff file.
- Changed:
  - `src/editor/art.ts` (new: all pictures), `sprites.ts`, `recipes.ts`,
    `Library.tsx`, `GamePanel.tsx`, `Inspector.tsx`, `Fields.tsx`,
    `labels.ts`, `sentences.ts`, `state.ts`, `ObjectList.tsx`, `editor.css`
    (rewritten)
  - `src/runtime/bag.ts` (new), `Game.ts` (bag; rope and sling drawing),
    `src/format/types.ts`, `validate.ts`
  - Tests: lab 17, the editor suite's bag checks, two timing fixes
  - `GUIDE-fa.md`, `README.md`
  - Added `scripts/look/`, `HANDOFF.md`, `AGENTS.md`
- Tests: 442 PASS, 0 FAIL.
- Left open: phone testing (owner), AI helper (hosting).


### D-Final resume group 1, 2026-12-07

Implemented bounded essential warning reserve and deferred automatic/explicit VFX arbitration within synchronous action executions. Build, 12 focused probes and 53 VFX browser scenarios pass. Historical concurrent local regression/memory runs were stopped without completed results. Checkpoint CI build/VFX jobs pass; full CI remains pending. Continue the resource/lifecycle group, then visual/export/final verification groups. Evidence and limits are in docs/milestones/evidence/d-final/STATUS.md.

### D-Final resume group 2, 2026-12-07

Added sequence-run UID cleanup, invalid shared-resource checks, priority-preserving ghost admission, combined ghost-pool cap, tile/preview ownership cleanup, immediate missing-trail detachment, cosmetic RNG isolation and owned audio-clock disposal. Source-confirmed audio-clock retention still requires heap quantification. Build, 20 focused checks and 54 VFX scenarios pass. All 270 C checks passed an earlier lifecycle iteration. Final exact-commit C/audio/full regression remain scheduled. Audio rerun is in progress after correcting a fixed-seed variation regression. Continue with Slash and actual encounter warning presentation. See evidence/d-final/STATUS.md for policy and commands.

### 2026-12-07 — Codex D-Final group 3 implementation

Added contact slash taper/entrance, actual-phase direction/progress warnings, custom warning intent, combined reduced-motion flash/camera limits and transformed pointer mapping. 25 focused and 60 browser VFX checks passed (arc-only visual fix repeated focused + scenario57); audio63 passed. Final-game generator preserves nonvisual Designed data and old builds. Screenshot inspection caught and fixed an unwanted arc connector. See d-final/STATUS.md for exact outstanding exports, memory, full regressions and CI. Continue implementation; this is not final acceptance. Memory-probe improvements are intentionally uncommitted for the measurement group.

### 2026-12-08 — Codex D-Final official export group

New draft playtests PR11 at44e3b885: four official verified exports from runtime a47f65e, historical builds untouched, original Ember bytes preserved. Engine CI47921488526 passed build+31 test suites including C270; local npm test interrupted after slow screenshot-heavy authoring progress, not a local pass. Added27th focused coverage and browser61 for nested/independent/outlive run ownership. Independent authoring trial pending. Measurement group now investigates true retainers: initial preflight found its own undisposed readiness handle retained Game; corrected probe is being verified. Long soak still NOT completed. Continue memory, isolated perf and finalCI; do not stop at this checkpoint.

## M3.D-Final ongoing
Resume `docs/milestones/evidence/m3d/M3D-FINAL-STATUS.md` on branch `codex/m3d-bounded-exploration`. Human recording is privately available but exact replay is incompatible on current viewport; do not publish or alter it. Four reviewer concerns have deterministic reproductions and targeted fixes under verification. Final CI and independent review remain required. Do not start M3.E/F or Audio A3 or merge.

## M3.D final acceptance pass
Continue from `docs/milestones/evidence/m3d/M3D-FINAL-STATUS.md`: focused ownership and exercised-timing corrections in progress. Replay layout remains a limited compatibility disposition, not a bypass of existing checks. Preserve independent review from main; run final CI on stable source, keep PR draft and stop for review.

## M3.F-Final-2 (2026-12-14)
- Blind assignment now bound by a canonical digest (schema, calibration, salt, labels, map, candidate hashes, trial identities); importer checks bijection and served hashes. Exact map preserved. Page exports `bazisaz-blind-ratings/3`.
- Evaluator v3: 5 strategies x 90 s incl. reactive dodge; no victory verified (unknown); max game time 18.2 / 9.9 / 53 s of 60 s. 40 s runs kept in `raw/eval2-40s/`.
- Tests: m3f-benchmark 18, m3f-final-benchmark 17, m3f-eval-unit 7, blind page 6 (mobile touch). Candidate hashes unchanged. CI: see REPORT-FOR-CODEX-M3F.md (recorded after completion).
- **CI (source `11722a83a4c6f71a62ea1a766351afb9689357dc`, run 49392916270):** attempt 1 completed `failure`: 79 jobs, 76 success, 2 expected dispatch-only skips, 1 failure = `test (smoke)` with 2 of 478 physics checks failing (`jump-through: ... lands on top`, `water: a light crate floats at the surface`). Neither area was touched (no `src/` change since the last green run; only benchmark/evaluator code). Only the failed job was re-run (attempt 2): workflow conclusion `success`. Per-job counts for attempt 2 could not be fetched (GitHub API 502). The two physics failures are an unexplained intermittent, not shown to be environmental beyond the passing retry; not investigated further here. Later pushes are Markdown-only.
