# Night Survivors: what Bazisaz lacked for a medium-sized game, and what was fixed

A Vampire Survivors–style game (10-minute runs, auto-firing weapons, waves of up to 300 enemies, level-ups with a
choice of three upgrades, gold and a shop kept between runs, two heroes), built on 2026-11-29 with the engine as
it was (commit d89e504), the way an agent makes a game: one project file written by a script
(`examples/night-survivors/build.mjs`), library pictures stored with `scripts/game.mjs picture`, the pause menu
added with `scripts/game.mjs part`. No engine change was made. The game is `examples/night-survivors.json`.

Each gap: **wanted** / **did instead** / **cost** / **matters for medium games**.

## After the fixes (2026-11-29, the same day)

The owner asked for every gap to be fixed. Each was built into the engine with its tests, then the game was made
again with what the engine has now: `build.mjs` is the new game, `build-v1.mjs` the first one (kept to compare).

| | first version | now |
|---|---|---|
| Rules (with sub-rules) | 48 (199) | 54 (81), counting the pause menu's "Menu" and "Give up" |
| Actions in rules | 449 | 232 |
| Prefabs | 27 | 12 |
| Values | 66 | 44 |
| Objects placed | 223 | 215 |
| Play scene's rules list in the editor | 28 screens, one flat list | 13 screens with every group open, 1 folded; notes and a search |
| `build.mjs` | 458 lines | 405 lines |

| Gap | Fixed by | In the new game |
|---|---|---|
| 1. Behavior settings | action `setBehavior` («تغییر تنظیم یک رفتار») | Swift Boots set the hero's speed; Magnet sets the gems' range; the aura's place follows its size: 2 hero prefabs instead of 12, 1 gem instead of 6, 1 aura instead of 5 |
| 2. Fixed numbers in actions | 17 actions take amounts (value or formula), `spawn.count` | shots by level, lightning strikes, damage: no sub-rule per level |
| 3. No formulas | amounts `{ formula }` | Might, Haste, damage, cooldowns, prices: one action each |
| 4. Rules editor | rule groups that fold, notes, a search, sub-rules that fold | the play scene's rules in Run, Weapons, Enemies, Level up |
| 5. Timers | `every`/`eachEvery` take an amount | each weapon has its own "every cooldown" rule; no tenth-of-a-second timers |
| 6. Pick N different, loops | `listShuffle`, `repeat` | the choice of three: a pool of open upgrades, shuffled, the first three; no rerolls |
| 7. Values by number | names with numbered parts, `lvl[pick]`; `listSet` | `add lvl[pick] 1` instead of 10 sub-rules |
| 8. Is touching | condition `touching` | "every 0.5 s, if the hero touches an enemy" |
| 9. Overlay screens | `screen` on objects, `openScreen`/`closeScreen`, a screen picker in the editor | the level-up choice is the screen `levelup`; the editor shows the game without it |
| 10. Spawning off the view | `spawn` at `offscreen` | no gates around the hero |
| 11. Crowds | `chase.spread` | enemies spread round the hero |
| 12. Bar maximum | bar `maxVariable` | health and XP bars without percentage values |
| 4b. A part's rules | a ready-made part's rules go in a group named after it | the pause menu's rules in «منوی مکث کامل» |
| 13. Smaller ones | `random(a, b)` in formulas; `spawn.limit`; the pause menu's "Menu" goes to the first scene | at most 150 gems lie about; the pause menu goes back to the title |

Not changed: a picture chosen by a value was already possible (an image's `frames` with `frameBy`), so it was not
a gap; the tap ignored in a scene's first 0.3 s only matters to test bots in a slow browser.

What playing the new game showed: with enemies spreading round the hero and coming from just off the view, the
game is harder than the first version, whose enemies queued behind the hero. The bot that walked a square died
in under two minutes; it now steers away from the enemies close by and toward gems, as a player would. A strong hero also no longer died standing still, so the pause menu got a "Give up" button that ends the run and keeps the gold. `bot.mjs` on the new game: PASS (3 minutes, 10 level-ups, 302 kills, Give up, Might bought for 30 gold, no errors).

300 enemies (`perf.mjs`, new game): the logic takes **4.1 ms a frame** with 326 enemies chasing (3.3 ms in the first
version). The extra is the crowd keeping apart (gap 11): 6.4 ms at first, 4.1 ms once its grid used number keys and
no lists. Drawing: 106 ms a frame in headless Chrome's software graphics, as before; it must be measured on a phone.
The editor's rules list for the play scene, every group open: 10,590 px, 13 screens (28 before); with the groups
folded, one screen.

## The size of the game

| | |
|---|---|
| Scenes | 6: Title, Choose, Play, Game over, You win, Shop |
| Objects | 223 placed (142 in Play: 90 scenery, 25 UI that is only shown sometimes), 27 prefabs |
| Rules | 48 rules holding 151 sub-rules: 199 in all, 449 actions (Play: 27 rules, 176 with sub-rules, 380 actions) |
| Values | 66 numbers (7 kept on the device), 6 texts, 3 lists; 32 pictures from the library |
| Written by | `build.mjs`, 457 lines, in one session together with the bot, the measurements and this list |
| A bot | `bot.mjs` plays from the title: 3 minutes of play, 12 level-ups, then buys Might in the shop (PASS) |
| 300 enemies | `perf.mjs`: with 322 enemies chasing, the game's logic takes **3.3 ms a frame** (two steps of 1.7 ms; chasing is 1.4 ms of each), well inside 16 ms. Drawing in headless Chrome's software graphics took 101 ms a frame, against 353 ms for the engine's own 500-object stress scene on the same computer, so the drawing has to be measured on a phone. With every weapon at level 3 the crowd is gone in three seconds (logic 0.8 ms a frame; one step of 47 ms when many die at once). |

Pictures of every screen are in `shots/` (`bot-*.png` from the bot, the rest from `scripts/game.mjs shots`,
`editor-*.png` from `editor-look.mjs`).

## Gaps, most important first

### 1. Rules cannot change a behavior's settings (speed, range, size, turn speed)
- **Wanted:** "Swift Boots" makes the hero faster; "Magnet" makes gems fly in from further; "Garlic Aura" grows.
- **Did instead:** a copy of the hero for every character and speed level (12 hero prefabs), swapped in by
  spawning the faster one where the old one is and destroying the old one (10 sub-rules, one per character ×
  speed); a gem prefab for each magnet level (6) and a sub-rule choosing which to drop; five aura objects of
  growing size, one shown per level.
- **Cost:** 23 extra prefabs/objects, 16 sub-rules, an hour. Swapping the hero would also drop anything else
  that lived on it (a hurt flash, its values) and breaks every rule that names the hero by id.
- **Matters:** high. Any game with upgrades, power-ups or difficulty that changes over time needs it.

### 2. An action's numbers are fixed: they cannot be amounts (a value, a formula)
- **Wanted:** "shoot `count` = 1 + level/2 bolts", "damage = the weapon's damage value", "spawn N enemies".
- **Did instead:** one sub-rule per weapon level for `shoot` (5 per weapon, 15 in all) and one spawn action
  per enemy (up to 3 spawn actions in one sub-rule); damage done with `setValue … subtract {variable}` on an
  object value `hp` instead of the engine's own `health`/`damage` (whose amount is a fixed number), which also
  loses the built-in hurt flash, knock-back, invincibility and health bars.
- **Cost:** about 25 sub-rules; a whole own health system.
- **Matters:** high. Every game whose numbers grow (levels, upgrades, difficulty) runs into it.

### 3. No formulas: every worked-out value takes several actions
- **Wanted:** `dmg.wand = (6 + 3 × level) × might`, `cooldown = (1.0 − 0.1 × level) × haste`, `xpPct = xp × 100 / xpNeed`.
- **Did instead:** each as a chain of setVariable set / multiply / add (`formula()` in build.mjs): the
  "recompute" function is 40 actions for 10 values; the bars need 3 actions each, every tenth of a second.
- **Cost:** ~60 actions; hard to read in the editor (a formula is spread over four lines of sentences).
- **Matters:** high for anything with stats; medium otherwise.

### 4. The rules editor does not scale to a game of this size
- **Wanted:** to find and change "the rule that fires the knife ring".
- **Did instead:** the play scene has 27 rules holding 149 sub-rules (176 in all, 380 actions) in one list; there are no folders or
  groups of rules, no names or comments on rules, no search, and no way to fold a rule's sub-rules away.
- **Cost:** in the editor the list is **23,745 pixels long, 28 screens** of scrolling (`editor-look.mjs`, see
  shots/editor-rules.png); the first rule alone, which starts a run, is 30 lines of sentences. Building the game
  by hand in the editor rather than by script would have taken days, and finding one thing in it means scrolling.
- **Matters:** high: it is what stops a non-programmer from making a medium game at all.

### 5. Timers with a changing length
- **Wanted:** each weapon fires every `cooldown` seconds, and Haste shortens it.
- **Did instead:** `every` takes a fixed number of seconds, so one rule every 0.1 s adds 0.1 to a timer value per
  weapon and fires when it passes the cooldown value (a sub-rule per weapon, with the level sub-rules under it).
- **Cost:** 3 timers, 3 cooldowns, 6 values, a rule that runs ten times a second for ever; cooldowns can only be
  multiples of 0.1 s, and the sum drifts (0.30000000000000004).
- **Matters:** medium-high: any ability with a cooldown.

### 6. No "pick N different things at random", no loops
- **Wanted:** three different upgrades at random, none at level 5.
- **Did instead:** three random numbers, then a message the rule sends to itself (arriving a step later) to roll
  again any that repeat or are maxed, until none do (7 sub-rules, a counter so it gives up after 80 tries); the
  levels are copied into a list each time so they can be looked up by number (`listGet`), because there is no
  "set item N of a list" either.
- **Cost:** 2 rules, 7 sub-rules, 13 values, 10 list actions per level-up; the choice appears a few frames late.
- **Matters:** medium: card choices, loot, shuffled decks, random levels.

### 7. Variables cannot be looked up by number (no arrays of values, no indirect names)
- **Wanted:** "add 1 to the level of upgrade number `pick`".
- **Did instead:** one sub-rule per upgrade (10), plus the copy into a list above. Names with parts
  (`up.wand`, `dmg.wand`) keep the 30 values tidy, but a rule still cannot say `up.{pick}`.
- **Cost:** 10 sub-rules; adding an upgrade means editing 6 places.
- **Matters:** medium-high: inventories, upgrade trees, any table of data.

### 8. No condition for "is touching" / "is overlapping"
- **Wanted:** "while an enemy touches the hero, lose health every half second" (`touch` fires once, when they
  meet, and enemies stay pressed against the hero).
- **Did instead:** every 0.5 s set the hero's value `hit` to 0, then to 1 on `{player, spot: on enemy}`, then a
  sub-rule on that value.
- **Cost:** 1 rule, 2 actions, 1 sub-rule, a value; easy once found, hard to find.
- **Matters:** medium: damage zones, healing areas, standing on a button.

### 9. No overlay screens (a menu over a running scene)
- **Wanted:** the level-up choice as its own screen over the frozen game.
- **Did instead:** 15 hidden fixed objects in the play scene, in a group shown and hidden together, `pause`
  and `resume` (taps still work while paused). The ready-made pause menu does the same with 10 more objects.
- **Cost:** 25 objects in the play scene that are only UI; they clutter the editor's object list and canvas.
- **Matters:** medium: shops, inventories, dialogs during play.

### 9b. The editor's canvas shows every hidden screen at once
- **Wanted:** to see the play scene as it looks.
- **Did instead:** nothing: the level-up cards and the pause menu, hidden until needed, are all drawn faded on top
  of each other over the HUD (shots/editor-scene.png). The hero is made at the start of a run (its look depends on
  the character chosen), so the editor shows no hero at all.
- **Cost:** the scene cannot be judged in the editor; it has to be played.
- **Matters:** medium, together with 9.

### 10. Spawning "just off the screen, around the player"
- **Wanted:** enemies to appear at a random point outside the view, all around.
- **Did instead:** eight invisible "gate" objects stuck to the hero at 780 px in a ring; `spawn` at
  `{ tag: spawnpt, pick: random }`.
- **Cost:** 8 objects, cheap once thought of.
- **Matters:** medium: survivors, shooters, endless games.

### 11. A crowd of chasers piles into one blob
- **Wanted:** 300 enemies spreading around the hero.
- **Did instead:** nothing: `chase` has no separation, and `body` with `bumpTag` for 300 objects would cost too
  much; enemies that come through the same gate pile up on each other.
- **Cost:** it looks thin: 300 enemies read as a few dozen.
- **Matters:** medium for action games with many enemies.

### 12. A bar's maximum is a fixed number
- **Wanted:** a health bar that is full at `maxHp`, a boss bar full at the boss's health.
- **Did instead:** percentage values worked out every 0.1 s (3 actions each, gap 3).
- **Cost:** 3 values, 9 actions.
- **Matters:** low-medium.

### 13. Smaller ones
- Gems that are never picked up stay for ever: no limit on how many of a prefab there are, no "oldest goes first",
  so a long run piles up hundreds of objects (shots/bot-3-play.png) (low-medium).
- `random` takes fixed limits; it cannot be "between 1 and the number of items in a list" (low).
- The ready-made pause menu has no "quit to title" unless the start screen was made by the startscreen part (low).
- A text cannot show a picture chosen by a value, so upgrade cards are words only (low).
- A tap in the first 0.3 s of a scene is ignored; in a slow headless browser that is a whole second of real
  time, so a test bot must wait for the game clock (testing only, low).
