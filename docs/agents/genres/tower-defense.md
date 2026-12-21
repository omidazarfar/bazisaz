# Genre skill: tower defense

**Loops that work.** Read the next wave → spend coins on where and what to build → watch it hold or leak → upgrade,
sell, rebuild. Each map asks for a different mix; each new foe kind asks for a different answer.
**Design opportunities.** Defenders with distinct roles (long range, heavy single hits, area damage, slowing, hits
flyers or not); foes that break one answer (fast, armoured, swarms, flyers, healers); scarce pads where two roads
meet; calling a wave early for a coin bonus (risk for reward); stars by lives left; a boss per map.
**Common failures.** One defender kind wins everything; waves too long to watch at 1x; a panel that hides the road;
ranges and upgrade gains the player cannot read before paying; taps that fall through a panel onto the map.

## How a tower defense is built here (Shrine Guard, the third base game)

Start from `examples/base-games/shrine-guard/` (read_guide `base-games`): three maps, four defenders with three
levels, six foes and three bosses, menus, stars and its own scripted player. It was made before some of the blocks
below existed; for a new game prefer the blocks.

- **Roads.** Hidden markers of one group per road, named in the order they are walked (`A01`, `A02`…). A foe has `route` on that
  group, `end` "stop", and dies or costs lives when it touches the shrine at the end. Flyers get their own straight
  road. A foe made in the middle of the road (a boss's children) uses `route` `start` "nearest": it walks on from
  there instead of going back to the first marker.
- **A defender is one object.** Every so often (`eachEvery` on the defenders' group, seconds a formula of its level)
  it fires `shoot` `pattern` "aimed" with `range` (pixels, centre to centre: nothing is fired when no foe is that
  near) and `aimAt` "first" (the foe farthest along its road, the usual choice of the genre; "nearest" and "last"
  also work). A homing shot or an instant hit both work; area damage is a short-lived blast object that hurts every
  foe it touches once. Ground-only defenders aim at a tag only walkers have.
- **Foe life** is an own value `hp` with a bar (`barOf` "hp"). Waves that grow stronger raise `hp` when the foe is
  made; keep the full point in another own value (`barMaxOf` "mhp") and set both, so the bar starts full.
- **Pads and building.** Build spots are objects with a `tapObject` rule; the pad keeps its kind, level and the
  coins spent in its own values. The build and upgrade panels are screens (objects with `screen`, shown by
  openScreen) or `fixed` objects: such a button that a tapObject rule names takes the tap, so a card over a pad does
  not also tap the pad. A `tap` rule (tap anywhere)
  does not fire on anything a tapObject rule names: use it to close a panel on open ground.
- **Waves as data.** Lists per map: when each foe comes (seconds into the wave), which kind, where each wave starts
  and ends in the list, and what the preview shows. One timed rule runs the wave clock and spawns from the lists;
  `levels` and `escalating-threat` have the patterns. Show the next wave before it comes, and let the player call
  it early for coins.
- **2x speed** is one action: `gameSpeed` `speed` 2 (back to 1 with 1, and when a scene starts). Everything timed
  speeds up: routes, `eachEvery`, `wait`, shots, animations. Pause is a screen (`pause-menu`).
- **Ending.** A lose screen over the map (openScreen "lose", pause true) with RETRY and MAPS counts as the way to
  lose for `check`; a win screen with stars, NEXT and the next map unlocked (a saved value per map).

## Proving balance: a scripted player in the lab

`autoplay` steers a hero; it cannot play a build order. For a tower defense, script the lab (read_guide
`playtest`): tap a pad, tap a card, advance until coins allow the next step, read the values after each wave.
Shrine Guard's `build/bot.py` and `build/lab.py` do exactly that over `game.mjs playtest` and keep the results in
`build/proofs.json`. The lab's `taps` list says which object each tap reached, so a mis-aimed tap shows at once.

Prove, per map: a sensible mixed build wins (lives kept), a one-kind build loses or keeps few lives, a careless
build loses early, and calling every wave at once costs lives. Count the leaks per foe kind in values (`lk.1`…):
they say which answer was missing. A change of foe life by a third can move a map from easy to lost: change one
number at a time and run the suite again.

## Recipes

Start: `levels`, `objective-line`, `pause-menu`. Add: `boss`, `boss-intro`, `escalating-threat`, `shop-and-saving`
(coins kept between maps, if wanted), `lesson-per-level` (a line the first time a new foe comes).
