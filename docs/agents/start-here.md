# Start here: making a game with Bazisaz

Bazisaz makes mobile games from **data, not code**. A game is scenes; a scene has **objects** (each with a look,
groups and ready-made **behaviors**) and **rules**: *when* something happens, *if* a condition holds, *then* do
actions. You build it with the bazisaz tools, one checked change at a time; the owner opens it in the Bazisaz
editor (Persian) and exports it to Android or the web. The games themselves are in English.

## The loop

1. **Plan** in a few lines: the genre, what the player does, how to win and lose, the scenes (start, levels, win,
   game over), the values (score, lives…). Read the recipes for each piece (`read_guide` with topic `recipes`).
   **And the look:** "classic" or "minimal" (see "The look of a game" below). `create_game` needs it. If the user
   has not said which, ASK them before making the game, in a line each: classic is drawn, bright and glossy, with
   outlines; minimal is modern and calm, dark silhouettes lit at the rim on layered dusk skies, with glowing
   things to collect. Do not choose for them.
2. **Start from the nearest genre**: `create_game` with `from` platform, adventure, shooter, puzzle, physics,
   rescue, tower, bricks, runner or hopper gives a finished, tested game with menus, levels, music and controls.
   Changing it is far faster and better than starting `blank`. Start blank only for something no genre is close to.
3. **Look** at it: `game_summary`, then `take_pictures`. Know what is there before changing it.
4. **Build** with `add_object` (or `add_objects`: many at once, or one object copied to many places), `add_rule`, `add_value`, `add_scene`, `add_part`, `use_picture`… Each change is
   checked; a change that would break the game is refused with where, what and how to fix it. Read the message
   and fix that, do not guess. `search_catalogue` gives any block's fields and an example.
5. **Check** (`check_game`): it must run, and read the editor's warnings (a rule that can never fire, a scene
   nothing goes to).
6. **Run** (`run_game`) with the inputs a player would give (`hold` keys, `tapEvery`, `tapAt`): did the score
   change, did lives go down, did it reach the next scene? The log says what happened, second by second.
7. **Look at pictures** (`take_pictures`) of every scene you changed and LOOK: is everything on screen, readable,
   not covered by the score or the buttons, not overlapping, the right size?
8. **Fix** and go back to 5, until it meets the quality bar (`read_guide` topic `quality`).

## The model in short

- **Coordinates**: design pixels, 720×1280 portrait by default; `x`, `y` is an object's TOP-LEFT corner (for text:
  the top of the letters, and the start, middle or end by `align`); y grows down. `fixed: true` objects are on the
  screen (HUD, buttons, menus) and do not move with the camera.
- **Groups (tags)** connect things: rules and behaviors name groups (`{ "by": "tag", "tag": "سکه" }`), so one rule
  works for every coin. Use the groups the parts expect: `بازیکن` player, `زمین` ground and walls, `دشمن` enemy,
  `خطر` hurts, `سکه` coin, `الماس` gem, `پایان` goal. Names the player reads are English.
- **Prefabs** are templates copied during play by `spawn`, `shoot` and spawner behaviors (bullets, enemies, coins).
- **Values** are numbers (or texts, or lists) shared by every scene; `{score}` in any text shows one;
  `saved: true` keeps it on the phone (best score, gold, unlocked levels).
- In a rule about two things (touch, near), **"first"** is the first one named and **"second"** the other: the
  coin that was touched is "second".
- **Parts** (`add_part`) are tested pieces: score, hearts, timer, pause-menu, controls, startscreen, gameover,
  levels, key-door, dialogue, shop, boss, waves… Prefer them to building the same by hand.
- **Movement feel is good by default.** A walker, jumper, steer or camera you add gets professional values written
  into it (quick but not instant starts, air control, coyote time, jump buffer, short tap = short jump). Leave them
  unless the game needs another feel; then `set_controller` (precise, action, adventure, heavy, topdown) or change
  one value with `change_object`. Old games without these fields move exactly as before.
- **Doors, levers, chests and signs are used where they stand**: `interactable` behavior + `interact` trigger (a
  prompt shows when the player is near; E/Enter or a tap uses it). Never put a separate "Activate" button for them.
  Give on-screen buttons a keyboard `key` in `tapObject` (P for pause).
- **Pictures by intent**: `library` with `search: "gate"` (or "danger", "pressure plate", "checkpoint") finds Kenney's
  CC0 pack, with each picture's other states (closed/open, up/pressed). Only library and pack pictures are allowed
  (restricted mode): never draw SVG or embed outside images; `check_game` refuses them.
- **Moments answer the player.** A new game has `meta.feedback: "responsive"`: jumps, landings, dashes, damage and
  death get sound, particles, a little shake or hit-stop automatically. In rules, answer the other moments with ONE
  `feedback` action (`event`: collect, interact, hit, destroy, attack, victory…) instead of stacking shake + burst +
  sound + vibrate by hand. Change the strength game-wide with `change_settings` (minimal, subtle, responsive, arcade,
  heavy); `reducedMotion: true` removes shake and flashes.
- **Sound is chosen, not left to chance.** `sounds` finds effects and music by intent ("kill", "explosion", "boss
  music"). New games have `meta.audio`: a real mix (music under the effects, varied repeats, no pile-ups, ducking).
  Give the key moments their own sound, a rising `pitch` for combos, `channel: "ui"` for buttons, and let the music
  follow the action with `musicIntensity` (calm on the title, rising with the waves, full at a boss). For recorded
  sound, start with `set_audio_style` (retro-arcade, neon-arcade, minimal-electronic): a coherent CC0 set with a
  sound for each moment; `sounds` lists the curated library as `arcade:…`. `audio_probe` measures the rendered signal
  (loudness, peaks, clipping, pitch). Nobody can judge how it sounds from the lab or the probe: say so, and ask a
  person to listen.
- **Enemies in numbers are fair.** Many enemies must not pile up, appear on the player or all strike at once: put
  `set_encounter` (gentle, fair, intense) on the enemies' group, or set chase `space`, the spawning rules of `spawn`
  and `spawner`, and the `attack` behavior with the scene's `attackSlots` yourself (AGENTS-GAMES.md, "Enemies in
  numbers"). Give every attack a `telegraph` of 0.5 s or more and let your rule hurt only while it strikes
  (`attacking` 1). Read the lab's `encounter`: overlap, pressure, spawn refusals, attacks at once, warnings.

## When something is missing

If the game needs something Bazisaz cannot do, do not fake it or give up: call `report_missing` (what you wanted,
what you did instead) and build the closest thing that works.

## Working with the owner

With `open_editor` you work on the game open in the owner's editor, live: they see each change as one undo step and
may change things between your calls. Each call starts from what is in the editor then; never assume your last
state. If the owner switches you off, stop and say so.

## The look of a game

A game is "classic" (drawn, glossy, outlined) or "minimal" (dark silhouettes lit at the rim on layered dusk, dawn,
mist or twilight skies, things to collect as small lights, see-through buttons, white DM Sans letters). The user chooses it: use the look they named, or ask them
before `create_game` (its `style` is required); change a whole game at once with `change_style`: every library picture it uses is
drawn again under the same name, so nothing else changes. In a minimal game, pick one of the minimal skies for a new
scene, and the tile style `shade` for ground.


Before building levels, read_guide topic `level-design` (show the goal first, one new idea at a time, use things
where they stand, every action answers, fair measured jumps). For timing and decisions, read_guide topic `playtest`: start_playtest → observe_playtest → advance_playtest →
observe again in the SAME session. Use normal start/retry/win controls, record failure and adjust. Close/cancel
when done. The contract, CLI equivalent, timing and limits are in [playtest.md](playtest.md).

For mobile action controls, read guide topic `input`; for fast movement/explicit hits, `collision`; for scheduled gestures and selective state without PNGs, `playtest`. The compact E recipes are `e-mobile-selection`, `e-swept-projectile`, `e-gesture-overlap`. Prefer selected `fields`/`variables` in state observations while iterating; request screenshots at visual decisions.
