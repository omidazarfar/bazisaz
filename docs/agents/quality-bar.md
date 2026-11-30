# The quality bar: what makes a Bazisaz game feel finished

What all 10 genre games and Night Survivors (a sample survivor game, not a genre) have. Check each before handing a game over; `take_pictures` and
`run_game` show most of them.

## Screens and flow

- **A start screen** with the game's name, a big Play button and music; buttons arrive with `enter` (pop,
  from-top). Play does `resetVariables` then goes to the first level.
- **A game-over screen** with the score, the best score (a saved value, `setVariable best max score`) and Try
  again; **a win screen** with a sound and a way on (next level, menu). Nothing ends in a dead end.
- **A pause menu** on every level (`add_part pause-menu`): resume, restart, sound on/off kept on the phone, menu.
- **Levels get harder** (`make_levels`, or by hand: more and faster enemies, wider gaps) and each says its name or
  goal in a short banner at the start (a fixed text with `effect pop`, faded out after ~2.4 s).
- More than one level: a level select that unlocks as levels are won (`add_part levels`).

## Feel ("juice")

- **Every event answers**: picking up → `burst` + `floatText` "+N" + `playSound` coin; getting hurt → `flash` red +
  `shake` + sound hit (+ `vibrate`); an enemy defeated → burst + sound boom; winning → big burst + sound win + a
  short `wait` before leaving so it is seen.
- **Getting hurt is fair**: one hurt message, a ~1.3 s safe time, then lives go down; lives <= 0 in its own rule.
- **Things move a little**: prizes `pulse` or `rotate`, glows on what matters (`glow`), particles on fire, magic,
  engines. Characters use the library's animated pictures (`use_picture`; `flip: true` turns them to face left).
- **Music on every scene** (`music:happy`, `music:adventure`, `music:tense` for a boss…) and a **sky** or a
  background picture, never a plain empty colour on a level.

## Readable and playable on a phone

- **Touch controls** on every level that needs them (`add_part controls`, a stick for top-down, followFinger for
  shooters): a phone has no keys.
- **The HUD** (score, hearts, timer, pause) is `fixed` at the top; keep what the player must see or reach out of
  the top ~200 px and the bottom ~300 px (buttons, joystick).
- **Text** big enough: 34 px or more for anything the player reads, an `outline` on text over pictures, short
  titles. Texts show values with `{name}`.
- **Nothing starts overlapping**: the player not on a coin or an enemy; enemies not where the player appears.
- A world bigger than the screen has a **camera** on the player (smooth 0.2–0.3, lookAhead for runners).

## For the owner, in the editor

- **Groups and notes** on the rules of any game past ~15 rules (`group`, `note`, `group_rules`): Run, Weapons,
  Enemies, Level up…
- **Clear names** for objects (the owner sees them in the list) and values (`score`, `lives`, `best`).
- `check_game` has **no warnings** left, or only ones you understood and chose.
