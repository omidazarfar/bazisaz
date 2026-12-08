# Ember Blink: a log of building it with Bazisaz (outside agent, independent run D)

Game: **Ember Blink**. It is a portrait one-thumb arena slasher. You tap anywhere and the hero (a cyan ember) blinks there. Every enemy it overlaps during the blink is cut once. Orange wisps lunge after a 0.6 s red warning. Pink brutes (3 HP, health bar) charge after a 0.9 s warning. From 4 kills on, a red "omen" disc lands where the hero stands, warns for 1.1 s with closing rings, then bursts. The burst also burns enemies, so you can lure them into it. Blinking makes the hero invulnerable for 0.24 s. You have 3 lives (bar), and each hit gives about 1.1 s of safety. The game has a title, the arena (with a one-step lesson), and a game-over screen (score, kills, best, Try again, Menu).

Files: `game.json` (final), `build.mjs` (writes game.json from `blank.json`), `blank.json` (from `game.mjs new blank`), `shots/` (every picture I looked at), `lab/` (my fifo driver `start.sh`/`send.sh`, bots `bot.py`/`until.py`/`obs.py`, and the lab's own records `run1`…`run4` with recording.json and PNGs).

Time: about 1 h 30 min.

## Numbered log of commands and what they printed

1. `cat AGENTS-GAMES.md`, then `docs/agents/vfx.md`, `playtest.md`, `start-here.md`, `quality-bar.md`, the recipes (lives, chase, start/game-over screens, enemy-crowd, all `vfx-*`), and catalogue sections (project, object, triggers, vfx, setEffect, damage, spawn, attack, steer, chase, streak, afterimage, formulas, names). I read docs only. I opened nothing under src/server/scripts.
2. `node scripts/game.mjs` (usage). It printed the command list. In that list, the line "puts an audio profile on the game (mix + moment sounds)" sits under `vfx-style`. It belongs to `audio-profile` (see doc issues).
3. `CHROME_PATH=/opt/pw-browsers/chromium node scripts/game.mjs preflight` printed `Browser transport: http`, `PASS editor: …`, `PASS player: …`, `The editor and player are ready.`
4. `node scripts/game.mjs new blank …/blank.json` printed `Wrote an empty game to …/blank.json.` (the new game has meta.feedback "responsive" and meta.audio).
5. `node scripts/game.mjs effects` and `effects warning` listed the 20 presets, and the warning preset's parts as JSON.
6. I wrote `build.mjs` and ran `node build.mjs`, which printed `wrote game.json`.
7. **check #1**: `node scripts/game.mjs check game.json` printed:
   `It cannot run:`
   `  - scene "arena" ("Arena"): rule "r-11" (when variable) scale [object Object] must be a number from 0.2 to 4.`
   Cause: I gave the `vfx` action a formula for `scale` (vfx.md says "grow `scale` with the combo"). The fix was two fixed rules, one for x2 and one for x3.
8. **check #2**: `It runs, and the editor has no warnings.` plus one quality note: `[low] There is one playable scene: the game may end before it has built up any challenge…` I kept a single arena on purpose (the brief asks for one).
9. `check --restricted` gave the same "It runs" (I used only shapes and built-in sounds/music).
10. `game.mjs shots game.json --out shots` produced 6 PNGs (title, arena and game over, each in design and tall sizes). I looked at all of them. The title and game over were fine. The arena picture only shows the tutorial card, which covered the "Kills" HUD line (lab: `placement.mode "panel"`, `covers ["HUD"]`).
11. **Lab session 1** (`game.mjs playtest game.json --out lab/run1`, fed through a fifo). Start response `{"ok":true,"operation":"start",…}`. I tapped Play at frame 24 and Continue at frame 91, then blinked by tapping (200,1000). Findings from the observations:
    - The blink works: the hero is centred on the tap. The mark's `self.x` is the tap point minus half its size. The vfx list showed `blink`, the streak `trailList` and the afterimages. Picture: `shots/lab1-blink-kill.png`.
    - **Doubled effects.** `vfx.recent` showed `defeat (destroy)` next to my own `defeat`, and later `damage (damage)` next to my own `damage`. `vfx.dropped.screen` went to 1 and then 3, because the second red tint was refused. With meta.vfx set, the engine's own moments play presets as well as my rule's vfx.
    - **Kills almost never happened against nearby enemies.** `touch` fires only when an overlap *starts*. An enemy that had lunged onto the hero was already overlapping, so blinking onto it cut nothing. The bot got 3 kills in 18 s and died.
    - The wisp telegraph ring (warning at scale 0.55) was faint (`shots/lab1-wisp-telegraph.png`). The hurt moment (damage preset plus a `split` world effect) read strongly (`shots/lab1-hurt.png`).
    - Game over, then Try again, went back to the arena. Values were reset and the lesson was not shown again. `best` was 30.
12. **Fixes (check #3: "It runs")**:
    - I removed `meta.feedback`.
    - I replaced the hero/enemy `touch` hit rule with a custom behavior `cuttable` on the enemies. It runs every 0.05 s while `dashing`, the enemy is touching `hero` (the condition `touching` with `of: self`) and its own value `cut` is 0. The rule then does `setValue cut 1`, `damage self`, slash, hit and a sound, waits 0.3 s, and sets `cut 0`.
    - On hurt, a `damage` with amount 0 and `push` 700 knocks the enemy back.
    - The lesson now has `target: hero`.
    - The warning scale is 0.8 and the float text size is 50.
13. **Lab session 2** (run2):
    - The lesson now shows as a `callout` below the hero with `covers []` (`shots/lab2-tutorial-callout.png`).
    - Kills work: 13 kills in about 20 s of bot play.
    - **Still doubled:** `defeat (destroy)` and `damage (damage)` still appeared with meta.feedback removed. `meta.vfx` alone triggers them.
    - The omen reads clearly (`shots/lab2-omen-warning.png`). The omen landing on the hero stacked burst, shockwave, defeat, a doubled damage tint and the split all at once (`shots/lab2-omen-hit-cluttered.png`).
    - I wrongly thought an omen had spawned in the wrong place (-4,150). It had spawned on the hero 60 frames earlier, and the hero had then left. `spawn at: <object>` centres the copy on the object, which I confirmed by numbers. The docs don't say this.
    - I hit the limit `{"ok":false,"error":"Observation budget exhausted; save the recording and close."}` after 128 observations, because my polling loop observed every 4 to 6 frames.
14. **Fixes (check #4: "It runs")**:
    - I removed `meta.vfx`. `build.mjs` now writes `style: "neon"` into every `vfx` action and effect profile.
    - Wisps come faster (`max(0.7, 1.5 - kills*0.03)` s, maxAlive 6) and omens every 4 s.
    - The split effect is now 6, down from 10.
15. **Lab session 3** (run3):
    - No more `(destroy)` or `(damage)` entries in `vfx.recent`. Kill particles dropped from about 70 to about 30 per kill, and `dropped` stayed all 0.
    - The x2 chain (`combo`) played.
    - When the bot stood idle, it lost 3 lives in about 2 s once 6 enemies had gathered (`shots/lab3-death-idle.png`), and the game went to Over.
    - The brute telegraph ring showed, but **the brute was drawn over the hero** (`shots/lab3-brute-telegraph-hero-hidden.png`).
    - A kill near the top put "+10" over the score (`shots/lab3-kill-single-effect.png`).
16. **Fixes (check #5 and #6: "It runs")**:
    - The hero now has `z: 5`.
    - The tap rule only blinks while `lives > 0`. `run` had shown a kill 0.4 s after the hero died and was hidden.
    - An invisible `wall` band covers the top 200 px. Enemy bodies are now `solidTag: "wall"` and spawns are `clearOf: "wall"`, so enemies stay out of the HUD.
17. `game.mjs run game.json --scene arena --seconds 15|25 --tap-every 0.6|0.7` (taps at a fixed point). The log showed lives 3→2→1→0, `goes to "Game over"` and `best: 0 -> 20`, with no errors.
18. `game.mjs shots game.json --out shots --seconds 2` (final). I looked at the arena on the tall phone: the arena is centred and the lesson callout sits next to the hero.
19. **Lab session 4** (run4, verification, 45 observations, a bot tapping the nearest enemy 2 turns out of 3). Final numbers: 21 kills, 2 lives left, the lowest enemy top at y = 205 (the HUD band held), wisps and brutes both seen, `mostAtOnce` 2 (equal to attackSlots total), max crowd 4, `shortestWarning` 0.6 s, and `vfx.dropped` all 0. Picture `shots/lab4-chain-texts-overlap.png`: in a chain, "+20", "+10" and "x2 CHAIN" overlap. I left this as is.

**Iterations:** 6 runs of `check`. One said "It cannot run" (vfx scale); the other 5 said "It runs" with no editor warnings. There were 4 persistent lab sessions and 3 rounds of fixes driven by what the lab observed. Errors met: that one `check` error, and one lab error (observation budget).

## Where the documentation was unclear, wrong or missing

1. AGENTS-GAMES.md points to engine source I was not allowed to read:
   - "the kinds and their settings are in `src/format/effects.ts`"
   - "fields in `src/format/types.ts`, interface `XBehavior`"
   - "see `Action` in `src/format/types.ts`"
   - "`lifeRules` in `src/editor/games.ts`"
   - "`src/runtime/formula.ts`"

   The catalogue's "Names the engine knows" did cover the effect kinds and settings, so I could work around this. The guide should point there instead.
2. `game.mjs` usage: the description "puts an audio profile on the game (mix + moment sounds)" is printed under `vfx-style` instead of under `audio-profile`.
3. In catalogue.md, `### Comparison` is described as "One object by id, or every object of a group." That text is copied from Ref and is wrong.
4. In catalogue.md, the `### afterimage` description starts with streak's field texts: "The colour it fades to at its tail; absent: `color`. Width at the object, px (up to 200). How long a point of it lasts…"
5. On the `vfx` action, the catalogue lists only the 20 presets for `effect` ("One of: …"). It does not mention that the game's own effect ids are allowed, although the summary sentence does.
6. The `vfx` `scale` range disagrees across sources: vfx.md and the check error say 0.2–4, while the catalogue's editor range says 0.25–3. vfx.md's advice to "grow `scale` with the combo" suggests an amount, but scale is a plain number. The check error prints `scale [object Object]` instead of naming the formula.
7. **meta.vfx doubles effects, and the docs don't warn about it.** vfx.md says meta.vfx "makes the engine's own moments … play the matching preset". It does not say that a `destroy` action and losing lives (or whatever fired "damage" on a hero with no `health`) count as moments. So a rule that plays its own `defeat` or `damage` and then destroys gets two. The recipes do exactly that (vfx-enemy-death: "Play vfx defeat … BEFORE destroying it"), and vfx-reusable-profiles combines it with meta.vfx. I could not find out from the docs what triggered "damage (damage)" on my hero, which had no `health`. The lab's `name (moment)` labels made the doubling visible, which is good. The docs should say: "if you play your own vfx for destroy/damage, leave meta.vfx out and give `style` per action".
8. `meta.feedback` "responsive" is put on every `new blank` game. It also answers `destroy` with shake and hit-stop (seen in lab `feedback.recent`). The vfx guide doesn't mention how the two interact.
9. `spawn` "at the position of another object" does not say whether the copy is centred on it or placed at its top-left. It is centred (I measured it).
10. AGENTS-GAMES.md tells agents to ASK the user "classic" or "minimal" before starting. As an outside agent with no user to ask, I used the default (classic) and did not run `style`. Nothing in the docs covers that case.
11. playtest.md describes the CLI as "one JSON object per stdin line; keep stdin open". It gives no recipe for agents whose shell runs one command at a time. I had to build a fifo, a background process and a "send one line, wait for one new output line" script. A `--script file.jsonl` mode, or a small documented helper, would save every agent this work.
12. The docs don't flag a pitfall that matters for dash or blink attacks: `touch` fires once when an overlap starts. The catalogue says "starts touching", so this is not wrong, but a recipe for "dash through enemies" (cut while overlapping, once per dash) would help. Mine needed a custom behavior, a 0.05 s timer, a `touching` condition and a per-object guard value.

## Engine limitations I hit (wanted / tried / did instead)

1. **Moving to the tapped point.**
   - Wanted: a `tap` rule that glides the hero to the tap.
   - Problem: I found no tap x/y in formulas or in moveTo/glide.
   - Instead: `spawn` an invisible `mark` prefab `at: "tap"`. Its custom behavior's `start` rule glides the hero (by group) to `clamp(self.x-35, …)`.
   - Cost: one prefab, one custom behavior, and a `wait` plus `destroy`.
2. **Cut on overlap, once per blink.**
   - Wanted: "while blinking, damage each enemy you overlap, once".
   - Problem: `touch` only fires on the start of an overlap.
   - Instead: the custom behavior `cuttable` (every 0.05 s, conditions `dashing` + `touching hero` + own `cut == 0`), with `invincible` 0.3 as a backstop.
3. **The vfx scale cannot be an amount.** Instead I used fixed rules for combo == 2 and combo == 3.
4. **No aim line for a lunge.**
   - Wanted: a telegraph that shows the direction of a lunge (an arrow or line from the enemy to its fixed aim).
   - Available: the attack's warnColor flash plus my `warning` preset ring (`follow: true`), which shows *who* will strike but not *where*.
5. **No "keep out" area or spawn rectangle.**
   - Wanted: to keep enemies out of the top HUD band.
   - Instead: an invisible solid `wall` object plus `solidTag`/`clearOf`.
6. **Hiding the hero does not stop rules that depend on taps.** After death, taps still blinked and killed, so I added a `lives > 0` condition.
7. **The lab observation budget (128).** I could not observe at every interesting frame across a long run and had to plan observation points and close sessions early.

## Honest summary

**What worked well:**
- The `vfx` presets plus `streak`/`afterimage`: the blink, slash, defeat, damage and warning presets look distinct and directional with almost no tuning.
- `attack` with `attackSlots` gave readable, turn-based enemy strikes (the lab confirmed `mostAtOnce` 2 and `shortestWarning` 0.6 s).
- The `check` messages are precise, and the reading-pause lesson with a `target` placed itself well.
- The lab's `vfx.recent` (with moment labels), `dropped`, `encounter` and `onboarding.placement` showed real problems I would not have seen in still pictures: the doubled effects, the dropped screen tint and the HUD covered by the card.

**What was hard:**
- The meta.vfx/feedback doubling (undocumented).
- Dash-through hits (no built-in "while overlapping" trigger).
- Driving the persistent lab from a one-command-at-a-time shell.
- Catching a short visual moment within the observation budget.

**What I would ask the engine makers for:**
- A clear rule in the docs, or a `check` quality note, when a rule's own vfx duplicates an engine moment under meta.vfx.
- A tap position (`tap.x`/`tap.y`) in formulas, or `glide`/`moveTo` `to: "tap"`.
- A trigger or condition "while overlapping, once per N s per pair".
- Amounts for `vfx.scale`.
- A telegraph line or arrow preset for a lunge's fixed aim.
- Spawn areas or exclusion rectangles.
- A non-interactive `playtest --script ops.jsonl`.
- Observations that do not count against the budget when no picture is taken.

I have not judged whether the game is fun. The bots only show that kills, damage, the chain, the omen, the game over and the retry work. How the effects feel on a phone, and how the sounds sound, needs a person to play it.
