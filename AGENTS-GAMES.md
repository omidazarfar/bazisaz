# Making a game for Bazisaz — a guide for AI agents

> **Start with `docs/agents/quick-start.md` (one page).** Changing a finished base game (`examples/base-games/`)? Read `docs/agents/base-games.md` and the game's README instead. This file is the long reference (about 60 KB: do not read it whole): read a section only when the one page points here. Looks come from art kits and `{"visual":{"role":"enemy.fast"}}`; never draw characters from rectangles.

You are asked to make a mobile game. Bazisaz plays games written as **one JSON file**: no code, just
data — scenes, objects with ready-made behaviors, and rules of the form "when this happens, do that".
You write (or start from) that file, check it, play it headlessly, look at pictures of it, and hand it
to the owner, who opens it in the Bazisaz editor, tries it on a phone and exports an Android app or a web .zip (for itch.io).

Everything here is driven by one tool, `scripts/game.mjs`. **Every block a game is made of** (each trigger,
condition, action, behavior, visual and amount, with its fields, their types, allowed values, ranges and
defaults, one example and related blocks) is in **`docs/agents/catalogue.md`**, and in `docs/agents/catalogue.json`
for tools. It is made from the engine code (`npm run catalogue`), so it is never out of date: read it instead of
the engine code when this guide does not say enough.

**If your program speaks MCP** (Claude Code, Claude desktop, Codex, Cursor…), use Bazisaz's MCP server instead of
the command line: the same tools, plus a change-by-change check, undo and a catalogue search, on the games in one
folder. Setup and the tools: **`docs/agents/README.md`**. The model and advice below hold for both.

Touch targets, tap-position movement and hold/release gestures: **`docs/agents/input.md`** (MCP `read_guide "input"`).

**Learn from these first** (made from the genre games and Night Survivors, and tested): **`docs/agents/start-here.md`**
(the loop: plan, build, check, run, look at pictures, fix), **`docs/agents/recipes.md`** (17 small working pieces:
player movement, enemies, score, lives and game over, levels, start and game-over screens, pause, dialogue, key and
door, timer, boss, shop and saving, a level-up screen with formulas, functions and rule groups; each as the tool calls
in order) and **`docs/agents/quality-bar.md`** (what makes a game feel finished). Through MCP: `read_guide`, the
resources `bazisaz://guide/…` and `bazisaz://recipes/…`, and the prompts `make-game` and `finish-game`.

## 1. Setup (once)

```sh
cd engine            # this repository's engine folder
npm install
npm run build        # builds dist/ (the player) and dist-editor/ (the editor); the tool uses both
```

Run `npm run build` again after pulling new engine code. The tool drives headless Chrome (Puppeteer).

**Before authoring a game**, verify that the editor and player can actually open and run:
```sh
node scripts/game.mjs preflight
```
This checks both built pages, validates a blank project in memory, and advances the player's first frame.
It reports the exact URL and error for each page if it cannot start. A successful browser launch alone
is not sufficient. Chrome or Chromium must be installed; set `CHROME_PATH` to its executable if needed.

The CLI and MCP tools now serve the two self-contained builds on private, ephemeral loopback HTTP
origins (`127.0.0.1`), starting and closing the listeners with the headless engine. No editor server,
public network port, or browser-policy change is needed. The headless editor runs in standalone mode
and does not poll the live editor's API. HTTP failures include the request method, URL, and status. To retain the legacy local-file transport
in a compatible local environment, set `BAZISAZ_BROWSER_TRANSPORT=file` before starting the CLI or MCP.
If the managed environment blocks loopback HTTP too, report the preflight failure; do not bypass its policy.
`npm run test:cloud-agent` runs the transport tests and the blank-project tool smoke test.

## 2. The loop

**First, the look.** A game is "classic" (drawn, bright, glossy, outlined) or "minimal" (modern and calm: dark
silhouettes lit at the rim on layered dusk skies, glowing things to collect, see-through buttons). If the user has
not said which, ASK them before you start; do not choose for them. For minimal, run
`node scripts/game.mjs style my-game.json minimal` right after `new` (and pick the minimal skies dusk, dawn, mist,
twilight and the tile style shade for anything you add).

```sh
node scripts/game.mjs new platform my-game.json      # a finished game of a genre to change, or: new blank my-game.json
node scripts/game.mjs style my-game.json minimal     # only if the user chose the minimal look
node scripts/game.mjs library                        # pictures (characters, enemies, items, ground, buttons) and ready-made parts
node scripts/game.mjs picture my-game.json knight    # store a library picture; prints the "visual" to give an object
node scripts/game.mjs part my-game.json "Level 1" score        # add a ready-made part to a scene (score, pause-menu, controls...)
# ... edit my-game.json: objects, behaviors, rules, scenes ...
node scripts/game.mjs check my-game.json             # must say "It runs"; read the warnings too
node scripts/game.mjs run my-game.json --seconds 20 --hold ArrowRight --tap-every 0.6
node scripts/game.mjs shots my-game.json --out shots # a picture of every scene; LOOK at every one
node scripts/game.mjs levels my-game.json "Level 1" 2    # two more, harder levels after a scene, chained
```

**Make it look and sound like its own game (M4.A/M4.B), a normal step, not polish.** A rectangle for the player and the
default click/jump/hit/coin sounds read as a prototype. After the gameplay objects exist (size, hitbox, tags set), ONE call
dresses the whole game (player, each enemy kind, shots, pickups, buttons, cards, ground, scenery, sound; rules and hitboxes never change):
```sh
node scripts/game.mjs dress my-game.json        # M4.B; --dry-run first if unsure; MCP: dress_game
```
(`export-web` also dresses a COPY of a game whose objects are all plain shapes; `--plain` turns that off.) For control over each piece, four calls give recognisable pictures, a coherent look, an environment and a sound set, without changing gameplay:
```sh
node scripts/game.mjs present --suggest "player boat on a river, rocks, coins"   # identities + a ready request
node scripts/game.mjs present my-game.json req.json     # {"theme":"candy-cartoon","palette":"lagoon","audio":"river-adventure","objects":[{"scene":"Play","id":"player","identity":"boat"}, ...]}
node scripts/game.mjs environment my-game.json env.json # {"scene":"Play","kind":"river","theme":"candy-cartoon","keepClear":[{"x":90,"y":0,"width":540,"height":1280}],"hide":["old-bank"]}
node scripts/game.mjs inspect-presentation my-game.json  # plain stand-ins, flat scenes, default sounds: evidence + cheapest fix
```
`--dry-run` shows the summary without writing. MCP: `suggest_visuals`, `apply_presentation`, `compose_environment`,
`inspect_presentation`; guide [docs/agents/presentation.md](docs/agents/presentation.md) (`read_guide presentation`).

Genres for `new`: `platform` (Sky Quest), `adventure` (Dungeon Escape, top-down rooms, key and door),
`shooter` (Star Raiders), `puzzle` (Gem Crush, match three), `physics` (Rock Smash, slingshot),
`rescue` (Rescue Relay, physics puzzles), `tower` (Tower Climb, ladders), `bricks` (Brick Blitz),
`runner` (Rooftop Run), `hopper` (Sky Hopper, tap to flap). Each comes with a start screen, a win and a
game-over screen, music, a pause menu and on-screen controls, already tuned and tested by bots.
**Starting from the nearest genre and changing it is much faster than starting blank.**

A small game written from blank with this tool is in `examples/star-catch.json` (catch the stars, dodge
the bombs, five lives, win at 20). Read it before writing your own.

## 3. The model

```
project
├─ meta        name, orientation, design size (720×1280 portrait is the norm), background, font
├─ app, ads    Android package id and versions; AdMob (leave ads off unless asked)
├─ assets      pictures and sounds by id (library pictures are stored here by `picture`)
├─ variables   numbers the game keeps: score, lives… ({name} in any text shows it; saved: kept on the phone);
│              a name may have parts joined by dots, player.stats.hp, for values that belong together
├─ scenes[]    levels and screens; startScene is the first one
│  ├─ objects[]   what is in the scene
│  ├─ prefabs[]   templates that spawners and the spawn action copy during play
│  └─ rules[]     when <trigger> [if <condition>] then <actions> [otherwise <actions>] [sub <rules without a trigger>]
```

**In the file every rule has `"condition"`**: `null` when there is none (`[if …]` above is optional in meaning, not in
the JSON). An `effect` action is `{ "type": "effect", "target": …, "kind": "fadeOut", "seconds": 0.6 }`. The MCP tools and
recipes fill these in; editing JSON by hand, `check` names what is missing. (Both found by an independent authoring
agent, C final.)

**Groups and notes:** a rule may have `group` (a folder name, e.g. "Weapons") and `note` (what it is for): the editor
shows rules under their groups, which fold, and finds them by a search. Give a game of more than ~15 rules groups.

**Sub-rules:** a rule may have `sub`, a list of rules without `when` (each `{ id, condition, also?, then,
otherwise?, sub? }`). They are looked at only when the rule's trigger happened and its conditions held, right
after its actions, about the same "first" and "second". Use them instead of several rules with the same trigger
that differ in one condition. Every id, sub-rules' too, is unique in the scene.

**Custom behaviors:** `project.customBehaviors` is a list of `{ id, name, about?, settings: [{ name, label?,
initial }], rules: [...] }`. An object gets one with the behavior `{ type: 'custom', behavior: <id>, settings?:
{ name: number } }`. Its rules run for each object that has it, on its own: `{ by: 'self' }` ("this object") is
that object, anywhere a ref or target goes; each setting is that object's own value of the same name (the
object's number, or `initial`). Name groups or `self` in them, never one object by `id`; no `called`/`asked`
rules there. "Scene starts" is, for each object, when it first takes part (made later: when made); "every N
seconds" counts per object. Use one for an ability many objects share with different numbers.

**Visual effects:** an object's `effects` and a scene's `effects` (`{ all?, sky?, world?, screen? }`) are lists of
`{ kind, settings?, off? }`, one of each kind; the kinds and their settings are in `docs/agents/catalogue.md`, "Names the engine knows" (source: `src/format/effects.ts`) (blur,
outline, pixelate, hue, film, glitch, rays, …). The action `setEffect` (`place`: object with `target`, or all, sky,
world, screen; `kind`; `setting` or "on"; `amount`, or `color`; `seconds`) changes one during play.

**Input:** a gamepad works like the keyboard with no setup (stick/cross = arrows, A = Space, B/X = dash); trigger
`padButton` (`button`: any, a, b, x, y, lb, rb, lt, rt, back, start, up, down, left, right). A text-input box is the
visual `{ kind: 'input', variable: <text value>, placeholder, size, color, background, maxLength? }`; trigger
`inputDone` (`target`) fires on Enter. Phone tilt: steer `control: 'tilt'`, and the amount `{ sensor: 'tiltX' | 'tiltY' }`
(-1 to 1).

**An object** has an `id` (unique in the whole project), a `name` (only the editor shows it), `x`, `y`,
`width`, `height`, a `visual`, `tags` (the groups it belongs to — rules and behaviors refer to groups
by name), `visible`, and `behaviors`. Optional: `fixed` (stays on the screen like a score or a button),
`health`, `invincible`, `round`, `rotation`, `opacity`, `glow`, `shadow`, `values` (its own numbers),
`parallax`, `hitboxInset`.

**Visuals**: `rect`, `ellipse` (a colour, optional `shade`, `outline`, `radius`), `image` (an asset id;
characters seen from above can face four ways with `faces` (`{"down":[…],"up":[…],"left":[…],"right":[…]}`, first picture = standing; whole sheets of this kind come in four columns, so never cut only the first), and whatever stands on the ground (people, enemies, trees, houses) gets `"stands": true` so the lower one on the screen is drawn in front;
  characters also get `frames`/`moveFrames`/`airFrames`/`hurtFrames`, `fps` and `flip` — use exactly what
`picture` prints), `text` (`text` with `{variable}`s, `color`, `size`, `weight`, `align`, `outline`,
`shadow`), `tiles` (a grid map), `terrain`, `bar`, `bag` (the carried things).

**Behaviors** (each is `{ "type": "...", ...fields }`; fields in `docs/agents/catalogue.md`, each behavior's section):

| type | what it does |
|---|---|
| `body` | weight and gravity; stops at objects of `solidTag` (the ground group) |
| `jumper` | jumps (needs a body): on a tap, on a button group, or only by rules |
| `walker` | walks left/right: halves of the screen, two button groups, or always right |
| `moves` | a platform hero's extras: wall jump, dash, ground pound, climbing a ladder group, crouch |
| `steer` | moves in any direction, seen from above: a finger dragged anywhere (stick), buttons or swipes |
| `followFinger` | moves toward the finger (both axes, x only — a paddle — or y only) |
| `mover` | steady speed (bullets, falling things); `atEdge`: nothing, remove, wrap |
| `patrol` | back and forth from its place to `distance` further right (or down) and back |
| `chase` | toward the nearest of a group (optionally only in sight, around walls) |
| `route` | from one marker object to the next |
| `homing` | turns toward the nearest of a group as it flies |
| `launch` | starts moving the moment it appears (a served ball, a shot) |
| `physics` | real physics (planck.js, a Box2D port): moving or still bodies, bounce, friction, weight, materials |
| `joint` | joins it to another physics object: hinge, rope, spring, slider, wheel, gear |
| `field` | an area that pushes: wind, water, magnet, planet, gravity |
| `spawner` | makes copies of prefabs at random times (or every N pixels the camera travels) |
| `camera` | the camera follows this object (free, only up, only right; can keep to rooms) |
| `draggable`, `lifetime`, `attach` | dragged by a finger; disappears after a while; sticks to another object |
| `rotate`, `pulse`, `wave`, `blink`, `animate`, `trail`, `scrollImage` | looks and motion |
| `particles`, `light` | fire, rain, sparkles…; light in a dark scene (`scene.darkness`) |

**Triggers** (`when`): start, tap, tapObject, touch (a with b; `from: above` for stomping), every, after,
eachEvery, offscreen, variable, value, textEquals, swipe, holding, noneLeft (a group is gone), dead
(health reached 0), land, near (and `leave`), line (match three), hit, message (from the `send` action),
thrown, snap, rest, useItem, useItemOn, reward (a rewarded ad was watched).

**Actions** (`then`): setVariable (set/add/subtract/max/multiply/divide), destroy, spawn, show, hide,
moveTo, moveBy, push, kick, jump, damage, goToScene, nextScene, restartScene, resetVariables, wait,
playSound, playMusic, burst, floatText, shake, flash, effect (pop, fadeOut…), say (a character speaks;
the game pauses while it is read), send (a message to a message rule), give/take (carried things),
checkpoint/respawn, achieve, recordScore, saveGame/loadGame, slowMotion, zoom, focus, setText,
setImage, setColor, setOpacity, setValue, setGravity, setLook, setDarkness, vibrate, showAd, and more
(each action's fields: `docs/agents/catalogue.md`).

**Targets**: in actions `"first"` and `"second"` are the objects the trigger was about (the two that
touched; the one tapped). Otherwise `{ "by": "id", "id": "..." }` or `{ "by": "tag", "tag": "..." }`.
**Amounts** are a number, `{ "variable": "score" }`, `{ "random": [1, 6] }`, `{ "count": "group" }`, `{ "value": "hp",
"of": "first" }`, or a formula `{ "formula": "(6 + 3 * up.wand) * might" }` (values by name, `first.hp`/`second.x`,
`+ - * / %`, comparisons giving 1 or 0, `min max abs round floor ceil sqrt clamp random(a,b) pick(a,b,…)`; see
`docs/agents/catalogue.md`, "Amounts and formulas"). These action numbers take amounts too: `damage.amount`, `shoot.count/speed/direction/spread`,
`spawn.count`, `resize.width/height`, `moveTo.x/y`, `moveBy.dx/dy`, `kick`/`push` `vx/vy`, `turn.degrees`,
`setOpacity.opacity`, `wait.seconds`, `spin.speed`, `glide.x/y`, `burst.count`, `setGravity.amount`, `tween.amount/seconds`.
Values by number: a part of a name may be a number (`lvl.1`, `lvl.2`), and a name `lvl[pick]` (in `setVariable.name`, a
condition's `name`, `{ variable }`, list actions' `into`, and formulas) is `lvl.3` when pick is 3. Lists: `listSet` (`list`,
`at`, `value` or `text`), `listShuffle` (`list`); loops: `repeat` (`times`, `into`, `name` of a function).
Screens over the game: an object's `screen` (e.g. `"levelup"`) keeps it hidden until `openScreen` (`screen`, `pause`)
shows every object of that screen (pausing the game if asked; taps still act); `closeScreen` (`screen`) hides them and
lets the game go on. Use it for level-up choices, shops and inventories during play.
`setBehavior` (`target`, `behavior`: a behavior type, `setting`: one of its number or yes/no fields, `op`: set/add/multiply,
`amount`) changes a behavior's setting on those objects only (their own copy), e.g. a hero's `steer.speed` after an upgrade.
The triggers `every` and `eachEvery` take an amount for `seconds` too (worked out again each step; in `eachEvery`,
`first.<value>` is each object's own, with a clock of its own): a cooldown that upgrades shorten.
**Conditions**: `{ "name": "lives", "op": ">", "value": 0 }` (a variable, or an object's value with `of`). "Is touching now":
`{ "of": {"by":"tag","tag":"player"}, "touching": "enemy", "name": "", "op": "==", "value": 1 }` (`answer: false` for "not").
`spawn.at` may be `"offscreen"` (a random spot just outside the camera's view, all around) and `spawn.limit` caps the copies
(the oldest go). `chase.spread` keeps a crowd of chasers apart. A bar's `maxVariable` makes it full at a value.

### Movement feel (authoring defaults)

A walker, jumper, steer or camera added through MCP, the editor or a part gets professional values written in
(`src/format/authoring.json`): about 4 frames to full speed, 3 to stop, 80% air control, coyote 0.1 s, jump
buffer 0.12 s, a short tap gives roughly a third of a held jump. Editing JSON by hand does not add them: write
them yourself or run `node scripts/game.mjs controller <file> <scene> <object id> <profile>` (`controller --list`
explains the profiles). A field left out keeps the old runtime behavior, so old games are unchanged.

### Feedback (game feel)

`meta.feedback` (`minimal`, `subtle`, `responsive`, `arcade`, `heavy`; new games get `responsive`) answers the engine's
own moments: jump, landing, dash, damage, death. For the moments only rules know, use one action:
`{ "type": "feedback", "event": "collect", "target": "second" }` (events: jump, land, dash, attack, hit, damage,
collect, interact, destroy, death, victory; optional `strength`, `color`). It plays the sound, particles, shake,
flash, camera punch, hit-stop and vibration together, in proportion; the same moment on the same object is answered
once. Leave `meta.feedback` out to compose effects yourself (old games have none and stay as they were).
`meta.reducedMotion: true` keeps sound and particles but drops shake, punch, flash and hit-stop.

### Visual effects: hits, slashes, trails, impacts (milestone 2, D)

Full guide: `docs/agents/vfx.md` (MCP `read_guide "vfx"`); tested pieces: the `vfx-*` recipes.
- `{ "type": "vfx", "effect": "slash", "at": "first", "toward": "second" }` plays one of 20 presets (hit, hitHeavy,
  hitCritical, defeat, damage, block, dash, blink, impact, ability, powerUp, reward, combo, warning, bigImpact, dust,
  slash, slashHeavy, shockwave, spark) or one of the game's own `effects` by id. Give a direction (`toward`, `from`,
  `angle`) so sparks and slashes go the way the blow went. `effects` (MCP) / `game.mjs effects` lists them.
- `streak` (a ribbon of light behind a moving object) and `afterimage` (fading copies) behaviors, with `when`
  `moving`, `fast` or `dashing`: put them on the hero, not on every spawned enemy.
- `meta.vfx` picks a style for the whole game (clean, neon, retro, minimal, fantasy, pixel) and makes the engine's
  own moments play the matching preset. Without it old games look as before. A rule's own `vfx` of the same kind
  (that preset, or an effect made from it) on the same object in one synchronous action execution replaces the deferred moment's effect after admission (no
  doubles); the lab counts it as `yielded`. Other kinds layer.
- Name effects once in `effects` (`set_effect`): a preset recoloured or resized, or your own parts with curves.
- Effects are visual only: never a hit area, never seen by rules. Heavy presets (hit-stop, shake) for heavy moments
  only. `damage` and `warning` have critical priority. Warning-derived effects reserve one essential indicator, up to 32 simultaneous indicators; exhaustion is reported in `vfx.warnings`. dust and sparkle are cosmetic (dropped
  first). Started by a sequence, an effect goes when the sequence is stopped, unless `outlive`.

### Sound and music

Audio is half of how a game feels. Find sounds by intent with `sounds` (MCP) or
`node scripts/game.mjs sounds --search "kill"`: built-in effects by family (impact, weapon, movement, reward, ui,
material, outcome), built-in music by mood, Kenney's CC0 recordings, and the **curated library** (`arcade:…`):
CC0 recorded effects with variants and looping music, by role (dash, slash, hit, destroy, heavy, shot, explosion,
damage, collect, powerup, milestone, wave, boss, victory, defeat, select, confirm, cancel, transition, achievement;
music for menu, calm, energetic, intense, boss). `use_sound` / `game.mjs sound` stores one.

- **Start with a profile.** `set_audio_style` (CLI: `game.mjs audio-profile <file> <profile>`) puts a coherent set
  on the game in one step: `retro-arcade` (8-bit), `neon-arcade` (electronic, sci-fi) or `minimal-electronic` (the
  engine's own sounds, no files). It sets the mix, a sound for each moment in `meta.audio.sounds` (dash, attack, hit,
  damage, collect, interact, destroy, death, victory, button, achievement: the engine's moments and the `feedback`
  action play them), and stores the rest of the set for your rules (it prints the keys: wave, boss, shot...).
  `overrides` changes any of them. Music is suggested per situation; store a piece with `use_sound arcade:music-boss`.
  Then use the sounds meaningfully: a kill rising with the combo, one sound per action (not two layered), a cue for a
  wave cleared and a boss arriving (with `"duck": true`), the boss music crossfaded in, the intensity growing with the
  waves.

- **The mix.** `meta.audio` (new games get `{ "music": 60, "effects": 100, "ui": 80, "duck": true, "vary": 8,
  "crossfade": 0.8 }`) gives the music, effects and interface sounds separate levels. Repeats of a sound vary a little
  in pitch and loudness, ten copies in one moment play as one, and the music ducks under deaths, wins and explosions.
  Old games have no `meta.audio` and keep their sound.
- **`playSound`**: `pitch` (semitones, −24 to 24, a formula too: `{"formula": "min(12, combo)"}` makes a kill rise
  with the combo), `vary` (0–100), `channel` (`"ui"` for buttons and menus), `duck` (the music dips under it).
- **Music**: a scene's `music` or `playMusic` (built-in `music:*` or a sound asset; `fade` seconds of crossfade;
  `""` stops it). `{ "type": "musicIntensity", "level": 40 }` calms the music without restarting it. A built-in piece
  keeps its bass and chords, brings its drums in from 34 and its tune from 67. A formula works too: `{"formula":
  "min(100, 30 + wave * 15)"}`. Calm on the title, grow with the waves, full at the boss.
- Audio starts on the player's first touch or key (phones require it). The engine handles that, so do not add a "tap to
  enable sound" step.
- The lab's observation has `audio`: the music, its parts, the intensity, and the last sounds with what became of each
  (`played`, or `merged`/`limited` when a pile-up was prevented).
- `audio_probe` renders sounds and music through the real engine without speakers and measures the signal: loudness
  over time, peaks, clipping, the strongest frequency. Use it to check that a sound is there, balanced and not
  clipping. Neither tool can tell you how a sound *sounds*: say that a person must listen (the audition page plays
  every library sound and profile: `node scripts/audio-library/audition.mjs <folder>`).

### Enemies in numbers: spacing, spawning, attack turns (encounters)

A crowd of enemies must not pile up on one another, appear on top of the player, or all hit at once. Since
milestone 2 (B) the engine does this for you; it is all opt-in, and games without it play exactly as before.

- **Start with a profile.** `set_encounter` (CLI: `game.mjs encounter <file> fair --enemy foe --player hero`) puts
  `gentle`, `fair` (the default for action games) or `intense` on a group of enemies in one step: spacing on every
  chase of the player, spawning rules on every spawner and spawn action that makes them, the scene's `attackSlots`
  and warnings at least as long as the profile's (if they have `attack`). It adds no behavior or rule. It sets only
  the profile's own keys (your other settings, e.g. a spawner's `maxAlive`, stay), lists each value it replaces with
  the old one ("apart 40 → 24"), keeps your scene's own slot kinds (e.g. "boss"), leaves chases and attacks aimed at
  other groups alone, and applied again says "nothing to change". Tune after it by hand.
- **Spacing: chase `space`** (px, edge to edge, e.g. 16). Size-aware and smooth: big and small enemies keep that
  much room and never end a step on top of each other (they do not push into walls of their body's `solidTag`).
  The old `spread` is centre to centre and smaller than most enemies: they still overlap; use `space`. `stopAt` (px)
  keeps a shooter at a distance. A crowd that cannot overlap queues at a narrow gap: leave gaps of at least twice
  the biggest enemy, and give chasers in a level with walls `avoidTag` + `"fit": true` (next section).
- **Spawning rules** on `spawn` and `spawner`: `awayFrom` + `minDistance` (not near the player), `apart` (from its
  own kind), `maxNearby` within `nearbyRadius`, `clearOf` (not on walls), `maxAlive` (+ `countTags`), `tries`
  (1–50, default 12), `ifNoRoom` (`"skip"`, default, or `"anyway"`: the best place tried), `scatter`. New places for
  `spawn`: `"inView"` and `"inScene"` (with `margin`). A spawn that finds no place is not made, at a bounded cost,
  and the lab says why (`encounter.spawns.refused`: full, near, apart, crowded, blocked, noArea).
- **Readable attacks: behavior `attack`** (with a `chase` to move): within `reach` it asks for an attack slot of its
  target (the scene's `attackSlots`, e.g. `{"melee": 2, "ranged": 1, "total": 3}`; fair turns: `priority`, then who
  waited longest), then `prepare` → `telegraph` (it flashes `warnColor`; its aim is fixed now, so the player can
  dodge) → `active` (value `attacking` is 1; `lunge` dashes at the aim) → `recover` (an opening) → `cooldown`.
  Without a slot it waits `waitAt` px off. Keep `telegraph` ≥ 0.25 s (a person needs that to react; 0.5–0.8 is
  readable). The attack hurts nothing by itself: your rule decides, e.g. contact hurts only if
  `{"name": "attacking", "op": "==", "value": 1, "of": "second"}`. Trigger `attackPhase` (target, phase) fires on
  each phase: shoot on `"active"`, play a warning sound on `"telegraph"`. Shooters in a level with walls: give the
  attack `"wallTag": "wall"`: it takes a turn and fixes its aim only with a clear line (centre to centre) to the
  target, and at the moment of striking checks the line to that fixed aim again; blocked, the strike is cancelled
  (`"ifBlocked": "cancel"`, default) or made anyway (`"strike"`). The aim never follows the player during the warning
  (so dodging works). It does not stop what the attack fires: give shots a rule that destroys them on touching walls.
- **Guarantees.** Hard: `maxAlive` (counts this frame's spawns from every spawner and spawn action) and `clearOf`
  (never inside those objects, even with `ifNoRoom: "anyway"`). Soft, relaxed by "anyway": `minDistance`, `apart`,
  `maxNearby`. An attack is cancelled and its turn freed if its target is destroyed or hidden; an attacker that is
  destroyed, hidden or has its attack switched off (state `onlyIn`) frees its turn and starts afresh. A destroyed object
  frees its `maxAlive` place at once; rules run after behaviors, so a spawner sees it the next frame. Phases never end
  early: each lasts at least its time (a 0 s phase takes one frame). The lab's `encounter.attacks.cancelled` counts
  cancelled attacks.
- **Measure it.** The lab's observation has `encounter` (since the last observation): crowd by group, pairs
  overlapping, the worst overlap, enemies pressing on the player, spawns made and refused (why), attack phases, slots
  in use, the most attacking at once, waits, the shortest warning, movement and step time; and each entity its
  `attack` (phase, slot held, turns had). Overlap 0, a few pressing, and warnings ≥ your telegraph are the aim.

### Enemies and NPCs in levels with walls: size-aware navigation (`chase.fit`)

Since milestone 2 (B2). Opt-in per chaser; games without it keep the old path finding exactly.

- **Turn it on:** `{"type": "chase", "targetTag": "player", "speed": 140, "avoidTag": "wall", "fit": true}` plus a
  `body` with `"solidTag": "wall"`. The enemy then takes only ways its own width and height fit through: a 210 px boss
  passes a 260 px gap and is refused a 140 px one; small enemies use narrow passages that big ones go round. It
  never steers its box into a wall, and straightens its way where that is safe (no zig-zag over grid cells).
  Rectangles count per axis: a 60×240 enemy fits a 100 px gap going along its length, not across. Recipe:
  `maze-navigation`.
- **How wide a gap must be:** about the enemy's size + 16 px + a few px (`nav.needs` in the lab gives the exact
  width and height). In worlds larger than about 3 200 × 3 200 the grid coarsens (the lab's
  `navigation.cellPx`), so the margin grows: ways are then refused, never made unsafe.
- **No way:** `ifNoWay` `"closest"` (default): it waits at the reachable place nearest its target; `"wait"`: it stays
  where it is. It never presses against a wall. The lab's entity `nav.reason` says why: `too big for the way` (a
  smaller one would get there), `target walled off` (nothing could), `no room at the target` (the target stands where
  this size cannot), `target outside the world`, `no room here`, `no safe way out` (pushed into a spot too tight for
  its size, and every way out crosses a wall: it stays rather than cut through), `checking why` (the exact reason
  follows within a few steps), or `field pending` (a step's work budget was used; it goes on next step).
- **Pushed around:** after a crowd push, a knockback or a teleport it re-checks its way from where it now is; it
  never takes a straight line its box would not fit through. Spawned partly inside a wall or outside the world, it
  steps back out by the nearest way that crosses no other wall.
- **Doors and moving walls:** any change to a wall of the group (made, destroyed, shown, hidden, moved, resized, by
  rules or behaviours) is seen by the next step; routes through a door that shut are dropped, and a door that opens is
  used. Walls that move every frame are rebuilt every frame (bounded, but cost: prefer doors that switch). Moving
  walls are not predicted: between changes the body's `solidTag` keeps the enemy out of them.
- **With crowds and attacks:** works with `space`, `stopAt`, spawning rules and `attack` (no planning while an attack
  holds it still). Big crowds queue at a passage one at a time; they do not overlap.
- **Measure it.** Each entity: `nav` (status `moving`/`arrived`/`closest`/`waiting`/`unstuck`, `reason`, `needs`,
  `waypoint`, `replans`). The observation: `navigation` (time per frame mean/median/p95/worst, grid rebuilds, size
  classes and fields built and the worst of each, fields kept, memory, objects by status). Headless numbers are
  relative; they are not a phone.

### Tutorials and timed sequences: `tutorials`, `sequences` (milestone 2, C)

Do not build a tutorial or a cut-scene out of many rules, `wait` actions, messages and flags: the scene has two lists
for them, set with `change_scene` (`{"changes": {"tutorials": [...], "sequences": [...]}}`; the whole list is
replaced, so send every item). Recipes: `first-run-movement`, `tap-to-attack`, `collect-and-unlock`,
`contextual-ability`, `gameplay-sequence`, `boss-intro`, `skip-and-replay`, `objective-line`, `lesson-per-level`,
`stuck-hint` (`read_guide`/`docs/agents/recipes.md`). Read "Onboarding that players understand" below first.

- **Tutorial**: `{"id", "steps": [...], "start"?, "version"?, "skip"?, "style"?, "block"?, "reading"?, "condition"?,
  "finish"?}`. Each step: `{"id", "text", "why"?, "target"?, "placement"?, "gesture"?, "when"?, "condition"?, "wait"?,
  "block"?, "do"?, "play"?, "done"?, "timeout"?, "ifTimeout"?, "ifGone"?, "reading"?}`. A lesson's cards are read
  with the game standing still (see "Reading safely" below). `text` is the action now ("Tap the drone"); `why` (≤ 100
  letters, smaller, under it) the reason ("Drones steal your sparks"). `style` `hint`: no Skip, never takes a tap,
  may not `block`; its steps end by `when`/`condition`/`wait`. A step is done by `when` (any trigger: `tapObject`, `touch`, `message`, `swipe`…; with
  `condition`, it must also hold), by `condition` alone (done the moment it holds), by `wait` seconds (a step to read
  only), or, with none of them, by a tap anywhere ("Tap to continue"; the tutorial takes that tap). It never goes on
  by time unless you give `wait` or `timeout`.
- **Guidance** is drawn by the engine over the game. With a `target`, the words go **next to it** (`placement`
  `auto`: above, below, left or right, whichever is nearest and covers neither the target, the on-screen buttons, the
  HUD — objects `fixed: true` — nor Skip; a pointer joins them; the side is kept while the target moves unless another
  is clearly better; off screen, the words go with the edge arrow). `above`/`below`/`left`/`right` force a side;
  `panel` keeps the first layout (a wide panel away from the target). Without a target, or when it is gone or hidden,
  the panel (the lab says why). A new step's card fades and grows in with a bright border (fade only with reduced
  motion); the ✓ for a step done shows where the words were. Also: progress dots, a pulsing ring round `target` (a Ref: one id or a group; it follows the camera; off screen
  an arrow at the edge points to it), a `gesture` hint (`tap`, `hold`, `drag`, `swipeLeft/Right/Up/Down`, `arrow`), a
  Skip button (top right) and a tick when a step is done. It hides while the game is paused; reduced motion calms it.
- **When it starts**: `start` `firstPlay` (default: when the scene starts, until this player finished or skipped this
  `version`; raise `version` after changing it), `always` (every time), or `action` (only by
  `{"type":"tutorial","name":…,"op":"start"|"replay"|"skip"|"forget"}`). The device remembers it by `id` (unique in
  the game) in the game's saved storage; with no storage it is remembered while the page lives. A game without
  `tutorials` starts none.
- **Skip never leaves the game stuck**: `finish` runs when it is completed *and* when it is skipped. Put there whatever
  the steps would have given (show the door, set `ready`). `tutorialDone` (`how`: `any`, `completed`, `skipped`) lets
  rules start the game after it.
- **Input held back** (`block`, on the tutorial and/or a step): kinds `move` (arrows/WASD, the stick, a free finger,
  tilt, walking/steering buttons), `jump`, `tap` (screen taps and object taps, Space as a tap), `swipe`, `drag`,
  `keys` (other keys), `pad` (gamepad buttons). A tap on the step's `target` always gets through. Held keys and
  fingers are not changed, only hidden from the game for that step: when the gate opens they count again, so nothing
  sticks; the gates go with the tutorial on every way out. Pause screens and dialogue are never blocked. This is a
  small, fixed set of kinds, not named input actions (planned: increment E).
- **Sequence**: `{"id", "steps": [...], "again"?: "ignore"|"restart", "autoStart"?, "block"?, "ifStopped"?}`.
  `ifStopped`: actions when it is stopped or gives up before its end (not on finishing, not when the scene ends):
  hide what a demonstration showed. A step is ONE of
  `{"do": [actions]}` (at once; the action `wait` is refused there, make it a step), `{"wait": seconds}` (game time,
  pauses with the game; waits in a row add up exactly at any frame rate), `{"when": trigger, "condition"?}`,
  `{"condition": …}`, `{"together": ["seqA", "seqB"]}` (starts them, ends when all ended); `when`/`condition`/
  `together` may have `timeout` and `ifTimeout` (`next` or `stop`). Start with `{"type":"sequence","name":…,"op":
  "start"|"restart"|"stop"}` or `autoStart`; `sequenceDone` (`finished`, `stopped`, `timedOut`, `any`) follows it.
  Its `do` acts on the objects of the rule that started it (`first`, `second`), and on those of the event a `when`
  step waited for.
- **Ownership** (who stops what): a `together` step owns only the runs it starts. A sequence already running (on its
  own, or owned by another group) is waited for, never taken: stopping the group leaves it running, and the lab's
  `notes` say who owns it. `again: "restart"` on a running child makes a new run that keeps its owner (the group waits
  for the new run). A tutorial step's `play: "<sequence>"` is a demonstration owned by the step: stopped (with its
  `ifStopped`) when the step ends in any way — done, Skip, timeout, target gone, replay, scene change. What `do`,
  `done` and `finish` start is the game's and keeps running. A sequence named in `play` must not `autoStart`.
- **Several owners holding input back** (a cut-scene and a tutorial): input gets through only where every owner
  allows it; one owner's exception (the step's target) never opens another owner's block, and releasing one owner
  keeps the others. A tap let through for the target reaches that object only (not one underneath, not a "tap"
  rule). The game's pause button (a `tapObject` rule with the action `pause`) is never held back. Lab:
  `inputConflicts`, `inputDecisions`.
- **Timing rules**: an event counts only from the moment after its step began (the tap that ended one step never ends
  the next); triggers and conditions are asked as rules ask them; sequences move after the rules, in the order the
  scene lists them; a run takes at most 64 immediate steps a moment; one run per sequence (32 per scene), `together`
  at most 8 wide and 4 deep. Everything a sequence or tutorial owns (timers, what its triggers remember, held input,
  drawing) is let go when it ends or the scene ends; restarting a scene starts an unfinished tutorial from step 1.
- **Checks** refuse, with the fix: a step of two kinds or none, wrong amounts, unknown blocks or objects, a step that
  blocks the input it waits for, a group in a circle or too deep, a sequence that takes no time and restarts itself, a
  duplicate tutorial id, a text over 160 letters.
- **Order in one moment**: Skip and "tap to continue" → gates → the waiting steps observe their triggers (with the
  scene's rules, before any rule acts) → rules → sequences → tutorial (an observed event first: the player's tap
  counts even if a rule destroyed the target; then `ifGone`; then timeout). A `condition` on a `when` counts if it held
  at the event or after that moment's rules. `lastStep.how` says how the step before ended: `done`, `gone`,
  `timeout`, `skip`, `stopped` (`done` actions run only for `done`, once).
- **Measure it**: the lab's observation `onboarding`: `tutorial` (`id`, `step`, `stepId`, `text`, `why`, `style`,
  `startedBy`, `placement` {`mode` callout/edge/panel/fallback, `side`, `box`, `target`, `distance`, `covers`,
  `fallback`, `candidates`}, `entrance`, `lastStep`, `playing`, `waitingFor`
  `input`/`event`/`condition`/`timer`/`tap to continue`, `completion`, `waited`, `timeoutIn`, `target` `shown`/
  `offscreen`/`hidden`/`gone`/`none`, `blocks`, `skippable`, `skipButton` box, `overlayVisible`, `note`),
  `tutorials` (each id, version, the version seen on this device), `sequences` (each run: `step`, `waitingFor`,
  `waited`, `timeoutIn`, `wakeIn`, `parent`, `children`), `inputBlocked` (owner and kinds), `ended`, `notes` (a start
  refused, too deep), `storage`, `counts`. To press Skip, tap the middle of `skipButton`.

### Reading safely: the reading phase (C final 2: the owner's feedback on C)

The owner played Spark Courier C: "I did not see a Skip button to press. The game does not stop during the tutorial,
but it should stop so I can read the text. I lost during the tutorial because I was reading the text." The rule: **a
player is never punished for taking the time to read an instruction.**

- **A lesson stands still while it is read** (`"reading": "pause"`, the default for every lesson; a step's
  `reading` wins over its tutorial's). Each card then has two finger-sized buttons **in the card**: **Continue**
  (yellow) and **Skip** (outlined; absent with `"skip": false`). Enter or Space, or a tap anywhere once the card has
  been up 0.6 s, also continues; a tap in the card's first moments never does (a double tap does not pass a card
  unread).
- **Reading, then practice.** A step with nothing to do (no `when`, no `condition`) is done by Continue. A step with
  something to do starts its **practice** after Continue: the game runs, the card stays where it was without Continue
  (Skip stays), and the step ends as before (`when`/`condition`); its `timeout` counts from the practice. The tap
  that pressed Continue never reaches the game, the target, a rule or the next step.
- **What "stands still" means** (the world clock is stopped; the tutorial's own clock runs):

  | Clock or system | While a card is read | After Continue |
  |---|---|---|
  | Game time (`every`, `after`, sequence `wait`, the `wait` action, slow motion, sky, weather) | stopped | goes on from where it was: no catch-up, no burst of spawns, no expired timers |
  | Movement, physics, chasers, projectiles, spawns, damage, rules, sequences | not run | run |
  | The card (entrance, ring, pointer, dots), Continue and Skip | animated, answer at once | the card stays for the practice |
  | Input | taken by the card (held keys stay held, nothing is pressed for the game) | the step's `block` applies |
  | The game's pause button (`tapObject` + `pause`) | works (the card hides while paused) | works |

- **Edges of "stands still"** (C final resource audit; each has a test, scenarios 36–39 of `onboarding-reading.smoke`):
  a step's demonstration (`play`) needs the world running, so it starts with the **practice** (after Continue), or
  at once with `"reading": "none"`; a step that is only read with the game still never plays it (quality note
  `demonstration-not-shown`: give the step something to do, or `"reading": "none"`). A scene fade goes on over a
  card (the curtain must clear); no lesson starts while the game is leaving a scene. The pause button's rule runs
  whole, as in play (keep world-changing actions out of it). A tap anywhere after 0.6 s ends the reading but never
  reaches the world (no tap rule, no tapped object, not the step).
- **One owner**: the freeze belongs to the lesson (`tutorial:<id>`) and is let go on every way out: Continue, Skip,
  completion, timeout, replay, a scene change or restart, and an error (the lesson then stops; the game is never left
  frozen). Two lessons never freeze together: the next one reads after the first.
- **Hints never stop the game** (`"reading": "pause"` on a hint is refused). `"reading": "none"` keeps the earlier
  behaviour (the game runs; "Tap to continue"; Skip top right): only for a card shown while nothing can hurt the
  player. A game without `tutorials` never freezes.
- **A lesson whose moment has passed is not shown**: give it `condition` (on the tutorial); it is checked when its
  turn comes (a door lesson queued behind another, when the door is already open, is dropped; the lab says why).
- **Safe practice, not invulnerability.** Reading is frozen, but practice runs: design it so the first try is safe.
  Bring hazards in *after* the lesson (its `finish` sets the variable a spawning rule waits for), do not hold the
  player still (`block: ["move"]`) while something chases them, and if a hazard must be practised, make it cost
  nothing until the lesson ends (a rule with `condition` on a `taught` variable). Never make the player invulnerable
  for the whole game. A cut-scene that holds the player still (`block: ["move"]`) clears or pauses the hazards first.
- **Checks and notes**: a wrong `reading`, a hint that pauses and a `condition` on a missing variable are refused.
  Quality notes: `dangerous-practice` (a step that blocks `move` while its `do` brings a chaser), `dangerous-reading`
  (`reading: "none"` with a chaser coming), `reading-wait-ignored` (a `wait` on a step that is read with Continue),
  `demonstration-not-shown` (a `play` on a step that is only read with the game still).
- **Measure it** (`onboarding`): `tutorial.phase` `reading`/`practice`, `reading` (the step's mode), `waitingFor`
  `continue`, `readingFor` (seconds on this card), `continueButton` and `skipButton` (boxes, to tap their middle),
  `buttonsInCard`; `frozen` {`owners` [{`owner`, `reason`, `for`}], `worldClock`: `stopped`} or null; `frozenSeconds`.
  A playtest bot passes a card by tapping the middle of `continueButton`; a slow-reader check waits seconds on each
  card and expects no change in game time or lives.
- **Compatibility**: before C final 2 a lesson kept the game running. Tutorials were not on `main` before C and old
  games have none (migration adds none), and a published page carries its own player, so no published game changes.
  A project written for the earlier behaviour gets it back with `"reading": "none"`.

### Onboarding that players understand (C final: the owner's feedback)

The owner played Spark Courier B: "the text must come near the pointing area, I didn't notice that the text is
changing… it was just the guide for level 1, I didn't know what to do in the next level, for new things it must say
something." A tutorial that runs is not enough. The 15 principles:

1. **Goal, action, reason are three things.** The goal stays on screen (an objective line, `objective-line`); the
   step's `text` is the action now; `why` says what it is for.
2. **Words next to what they talk about.** Give every step that is about an object a `target`; leave `placement`
   `auto`.
3. **One action per step**, a short sentence that starts with the verb ("Tap the drone").
4. **Done by doing.** End steps with the trigger the game itself uses (`when`), not by time.
5. **Show progress.** Counts in the objective line ("Sparks 3/6"), updated by the rule that counts.
6. **Completion is felt** and differs from a new instruction: `done` feedback (sound, burst, floatText), a changed
   objective line.
7. **Teach each new thing when it first appears** (`start: "action"` + the rule that makes it appear), not all in
   level 1 (`lesson-per-level`).
8. **Every level that adds something has its own short lesson** in its scene (`firstPlay`).
9. **Block only what the step teaches, only for that step.** No whole-level movement lock.
10. **Skip never breaks the game**: `finish` gives what the steps would have; demonstrations go in `play`.
11. **Hints are optional and separate** (`style: "hint"`, `stuck-hint`): never required to progress.
12. **Short lessons**: one or two steps each; several eligible lessons show in turn.
13. **Keep the screen readable**: HUD as `fixed` objects (the words avoid them), on-screen buttons as controls, nothing
    important under the Skip button (top right).
14. **Never punish reading** (C final 2): lessons stand still while read (the default); hazards come after the
    lesson that explains them; practice costs nothing the first time.
15. **Measure it**: play it in the lab — `placement.covers` empty, `distance` small, each lesson's `startedBy`, no
    `notes` — and with a fresh device (`freshStorage`) as a new player would.

Pitfalls found by an independent authoring agent (C final): a step ending on a `condition` that is **already true**
when it starts passes at once, unseen (the player walked during the step before): end it with `when` (the walk, the
jump) or put the read-only step last. Name controls as the player sees them: the `controls` part's jump button is
an up arrow, so write "Tap ↑ to jump", not "Tap JUMP". A lesson asked for while another shows waits in
`onboarding.tutorialQueue`; keep lessons short so the next one is not late.

Genre patterns (all with the same blocks):

- **Action**: objective line "Defeat the drones 0/5"; step 1 move to a marked place (`touch`), step 2 `tapObject` on
  the first enemy (`block: ["tap"]` lets only it through); a lesson per new enemy type, started on its first `spawn`.
- **Puzzle**: objective "Match 3 gems"; a step with `target` on one gem, `gesture: "drag"`, `when` the match
  message; a `stuck-hint` after 8 s without a move pointing at a valid move.
- **Platformer**: objective "Reach the flag"; steps: walk (`touch` a marker), jump (`land` on the ledge, `target` the
  ledge); on level 2 a lesson for the double jump when the boots are picked up.
- **Collection**: objective "Coins 0/10"; a step pointing at the nearest coin; when the shop opens, a lesson
  pointing at the shop button (a fixed HUD target).

Checklist before handing a game over: ☐ an objective line with progress; ☐ every object-related step has a `target`;
☐ the lab shows `placement.mode` `callout` with empty `covers`; ☐ each level that adds something has a lesson; ☐
each new enemy/ability/hazard has a lesson started when it appears; ☐ Skip at every step leaves the game playable
(`finish`); ☐ no step blocks input it does not teach; ☐ hints are `style: "hint"`; ☐ completion feedback on goals;
☐ no lesson has `reading: "none"` while something can hurt the player; ☐ no
`dangerous-practice` note; ☐ a slow reader (seconds on each card) loses nothing; ☐ played start to finish on a fresh
device in the lab.

### Doors, levers, chests, signs: `interactable` + `interact`

Do not make the player tap a far-away "Activate" button to open a door. Give the door
`{ "type": "interactable", "prompt": "Open", "distance": 140, "by": "player" }` and a rule
`{ "when": { "type": "interact", "target": { "by": "id", "id": "door" } }, "then": [ ...open it... ] }`.
Near it, a prompt shows above it ("E  Open"; "Tap  Open" on a phone); E/Enter, a tap on the prompt or on the door uses
it; only the nearest in reach shows. `once: true` for a lever used one time; `key` for another key. The state change
(open picture, hidden, solid or not) is the rule's: e.g. `setImage` to the open door and `hide` its blocking part.
On-screen buttons get keyboard keys with `tapObject`'s `key` ("KeyP", "Escape"), so desktop players need no mouse.

### Pictures: Kenney's pack, found by what you want; restricted authoring

`library` (MCP, with `search`) or `node scripts/game.mjs library pictures --search "a gate"` lists Kenney's CC0
platformer pack by intent: "gate", "danger", "pressure plate", "checkpoint", "bounce", "enemy". Each picture says its
family and its other states (`kenney:door_closed` → `open=kenney:door_open`; switches up/pressed; levers
left/middle/right; key ↔ lock of a colour). Store each state you need with `use_picture`, and swap with `setImage` in
the rule that changes it. Doors are two tiles: put `…_top` above the door. One pack keeps a game visually coherent:
prefer it to mixing styles.

Restricted mode (the default for agents): every picture and sound must come from the library or the pack.
`check_game` (MCP) and `game.mjs check --restricted` name any other asset (an SVG you drew, a picture from the web,
an edited library picture) and refuse. Draw anything missing with shape visuals (rect, ellipse, text) and
`report_missing`. A person using the editor can still import their own pictures; only the agent workflow is limited.

## 4. Coordinates and the screen

- Units are design pixels; the origin is the top left; **y grows downward**.
- Shapes and pictures: `x`, `y` is the **top-left corner**. Text: `width`/`height` are 0; `y` is the
  **top** of the letters and `x` is their start, middle or end by `align`.
- A scene's `width`/`height` is its world; bigger than the screen, it needs a `camera` behavior.
- `fixed` objects use **screen** coordinates (0…720, 0…1280) and do not move with the camera.
- **Tall phones.** On a phone taller than 9:16 the player shows more: a world with gravity stands on the
  bottom edge with more sky above (so anything that should reach the top of the screen, like a pipe,
  must go on above y = 0); a world without gravity is centred. Fixed things keep to their edge by
  thirds of the design: top third stays at the top, bottom third goes to the bottom, middle stays in the
  middle. A fixed thing inside another fixed thing (a word on a button on a menu) moves with the
  **outermost** one. A fixed thing at least 90% of the screen (a dark curtain) is stretched.
- Keep what the player must see or reach (the player at the start, coins, keys, the goal) **out of the
  screen areas the HUD covers**: the top ~200 px (score, hearts) and the bottom ~300 px (buttons, the
  joystick in the lower left). The genre games keep their ground thick for this reason.

## 5. Groups the ready-made parts expect

The parts (`library parts`) and genre games find each other by these group (tag) names — use them for
the same roles, and your objects work with the parts:

| group | role |
|---|---|
| `بازیکن` | the player |
| `زمین` | ground and walls (what bodies stand on) |
| `جایزه` | a prize to collect |
| `خطر` | hurts the player |
| `دشمن` | an enemy |
| `سکه`, `الماس` | coin, gem |
| `پایان` | the goal (reaching it wins) |
| `جعبه` | a crate (physics games) |

Variable names are ASCII identifiers (`score`, `lives`, `best`, `hurt`). Texts the player reads may be
English or Persian. Parts print a note in Persian; it is for the owner and safe to ignore.

Useful parts: `score`, `best`, `hearts`, `timer`, `pause-menu`, `controls` (left/right/jump buttons),
`startscreen`, `gameover`, `falling`, `obstacles`, `sword`, `key-door`, `checkpoints`, `dialogue`,
`shop`, `levels`, and whole mini-games (`match3`, `g2048`, `memory`, `tictactoe`).

## 6. Things that went wrong before (avoid them)

- **`mover` with `atEdge: "remove"` never fires `offscreen`**: the object is gone before it is seen to
  leave. To count a miss, use `atEdge: "nothing"` and destroy it in the `offscreen` rule (see the example).
- Every `id` must be unique across the whole project (objects, prefabs, rules, scenes).
- Spawners and `spawn` refer to **prefab** ids; `goToScene` refers to **scene** ids. `check` finds dangling ones.
- Put the player's start and every prize where nothing covers them; don't start the player on a coin
  (it is picked up before the player does anything).
- Lives: subtract in one rule, and lose in a separate `variable lives <= 0` rule that goes to the
  game-over scene. A hurt rule usually needs a short safety time (the `lives-and-game-over` recipe in `docs/agents/recipes.md`,
  or the `hearts` part) or one touch takes every life.
- `say` pauses the game until tapped through; `run` and `shots` tap through it for you.
- End screens: a tap rule with `resetVariables` then `goToScene` back to the level.
- Characters: give exactly the visual `picture` prints; `flip: true` mirrors them when walking left.
- Long words: text that is too wide for the screen is drawn smaller automatically, but keep titles short.

## 7. Before you hand it over

1. `check` says **It runs**. Read every warning; fix the ones that are true. Every problem and warning says where it
   is (scene, object, rule, `then[0]`), what is wrong and how to fix it, with the right names when a name is wrong
   ("Did you mean \"score\"?"). `check` is strict: a field a block does not have (a typo), a missing field it needs and
   a word that is not one of a field's choices are problems too.
2. `run` it, scripted roughly the way a player would play (hold arrows, tap). The log shows every
   variable change and scene change: the score goes up, lives go down when they should, you reach the
   win scene and the game-over scene. Errors in the page fail the run.
3. `shots`, and **look at every picture**, design shape and tall phone: nothing important under the
   score, hearts or buttons; no text cut off; nothing floating where it should reach an edge.
4. Optionally `levels` for more levels; `run` and `shots` the new ones too.
5. Tell the owner the file's path and what the game is.

The owner then, in the editor (`npm start`, http://localhost:5180): **باز کردن فایل** (open file) → the
file; **امتحان کن** (try it); **امتحان روی گوشی** (play it on a phone on the same Wi-Fi); **خروجی
اندروید** (the Android app).

## Play the same session across decisions

Use `node scripts/game.mjs playtest <game.json> --out <evidence-folder>` for a persistent JSON-lines process.
With MCP, use `start_playtest`, `observe_playtest`, `advance_playtest`, then observe/decide again with the same id.
Read [the playtest contract](docs/agents/playtest.md) (`read_guide` topic `playtest`) before using it.
A person can record their own play with a recording export (`export_web` with `recording: true`; a test build only).
Their file goes in the games folder as `<name>.recording.json`. Then use `inspect_recording` and `replay_recording` to see
exactly what happened at their mark, and `propose_regression` for a fix to check. Read `read_guide` topic `replay` first.
Use genuine inputs from the normal start through failure/retry/completion; isolated `run` overrides do not prove this.
Close/cancel when finished. Do not claim deterministic replay or human enjoyment from technical completion.

D-Final: use contact placement for strikes, and the attack behavior indicator for locked direction/progress. For timer-driven source warnings, custom `warning:true` parts must match the actual wait; preset parts append. See `docs/agents/vfx.md`. Do not change damage, attack timings or targeting to improve presentation.

Fast movement, explicit hit callbacks and overlap lifecycle: [collision guide](docs/agents/collision.md) (`read_guide` / CLI guide topic `collision`).

For frequent inspection use `observe_playtest mode:"state"` with selected object `fields`/game `variables`; no PNG cost. `game.mjs playtest --script <data.json> --out <dir>` runs a bounded non-TTY sequence through the same Lab. Gesture and observation contracts: [playtest guide](docs/agents/playtest.md).

## F compact authoring entry points

Start with `docs/agents/quick-start.md` (`read_guide` start). The complete earlier guide remains topic reference; targeted batch/diagnostics/input/collision/playtest/vfx guides and exact catalogue blocks avoid full-history context. `batch_edit` / CLI batch apply1–64 atomic operations with dry run, structured index/path errors and rollback; live editor writes remain one undo. `check_game` structured/codes/limit groups heuristic notes separately from deterministic validation. New batch object defaults and null-removal semantics are explicit in docs/agents/batch.md. Never embed arbitrary runtime JavaScript to work around an authoring gap. Normal verified exporter and flat game sandbox remain. Select state fields/diagnostics before screenshots; exact usage/cost is unavailable unless the platform supplies it.

## M3.A: distinctive visual identity without gameplay code

Start with `docs/agents/quick-start.md`; retrieve `read_guide {topic:"visual-assets"}` only for original art/packs/inspection. Safe declarative vectors are rasterized offline to embedded PNG through `author_art_pack` (CLI art); `inspect_assets` (CLI assets) returns selected bounded metadata instead of binaries. Compose returned images with existing batch/image/frameBy/animation/layer/UI capabilities; keep colliders/touch areas unchanged when restyling. Restricted checks accept consistent original proofs, not arbitrary supplied images. New imports retain sourceInfo with unknown rights until actually documented; compatibility and legal ownership are distinct.

Use the small original-lantern recipe for an editable composition, not a whole-game starter. Choose art direction/palette/typography/shape/UI principles before drawing, allow intentional exceptions, inspect meaningful frames and preserve cue readability. Measurement topic/manifest records actual/null metrics; it does not estimate tokens/dollars from bytes or rank enjoyment. M3.B–F and paid asset generation are not authorized here.

## Designing a game that is worth playing (M3.B)

A game can pass every check and still be boring. Before building, write a short plan (`meta.design`; `read_guide`
`game-design`, then one genre skill such as `genre-one-touch`), use `suggest_structure` / CLI `structure` for a starting
shape and `compose` for mechanic combinations, and run `design_review` / CLI `design` before and after: its concerns are
questions, not a score. Verify in the Lab that different choices lead to different outcomes (an idle, a careless and a
careful input script). When a check fails, `known_repairs` / CLI `repairs` returns verified repairs for known mistakes.
Tool choice and context layers: `read_guide` `workflow`.


Art library: `art-library/`, 14 CC0 packs of real pictures and sounds (`node scripts/game.mjs art-library`, MCP `find_art`, read_guide `art-library`); copy the files a game uses into its own `art/` folder, and give a new game a pack the base games do not use.

Ready-made player: `node scripts/game.mjs autoplay game.json plan.json` or the MCP tool `autoplay_game` (read_guide `autoplay`, docs/agents/autoplay.md) plays an action game from a few-line plan and reports won/lost, when, and what took the health. Use it instead of writing a bot for each game. Puzzle solver: `game.mjs solve` or the MCP tool `solve_puzzle` (read_guide `solve`): a room's fewest moves by the game's own rules, checked by playing them again.

Algorithmic exploration (M3.D): read_guide `exploration`, then `explore_game` / `inspect_exploration` (CLI `game.mjs explore`). Explicit objectives/action space/seed/budget; only independently replayed witnesses count, exhaustion is not unwinnability, a failed policy is not automatically a bug.
