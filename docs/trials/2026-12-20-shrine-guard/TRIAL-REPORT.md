> Trial of 2026-12-20, after the owner's «هر دوتارو انجام بده / بازی سوم رو بسازه»: one fresh agent, only the guides and the two base games, no engine source or project history, in a separate copy of main (bf8c7af), made a third base game from nothing in a third genre (tower defense). Its work is on the branch `claude/shrine-guard-trial`. The game is now `examples/base-games/shrine-guard/`; the pictures it names under `examples/base-games/shrine-guard/pictures/` are in `trial-evidence/` here. The gaps it met were closed on `claude/agent-gaps-5` (`scripts/agent-gaps-5.smoke.mjs`; HANDOFF.md).

# Trial report: a third base game, Shrine Guard (tower defense)

Made 2026-12-20 by one agent from the guides alone (`docs/agents/…`, the two base games' READMEs and builders); no
engine source, no project history. Everything was checked with `node scripts/game.mjs` and the official lab.

## What I made

`examples/base-games/shrine-guard/`: a portrait tower defense in the Ninja Adventure style. Monsters walk roads to a
mountain shrine; the player taps a stone pad to build a defender (pick a card, tap it again to build), taps a defender
to upgrade or sell it, starts the first wave, can call each next wave early for coins, play at 2x or pause. A monster
that reaches the shrine costs lives (bosses 10 or 15). Three maps unlocked in turn, stars by the lives kept (3 for 18+,
2 for 10+), a map select with stars and locks, a title. A news line explains each new foe the first time it comes; the
bottom bar shows the next wave (kinds and numbers).

| Map | Roads | Pads | Waves | Coins | Boss |
|---|---|---|---|---|---|
| 1 Bamboo Meadow (easy, meadow) | one long road (44 cells) | 11 | 8 | 220 | King Slime: splits into 6 slimes where it falls |
| 2 Frost Pass (medium, snow) | two roads meeting at a long shared road; bats fly straight down | 11 | 10 | 240 | Blue Shogun: armour, dashes |
| 3 Ember Ruins (hard, burnt) | two separate long roads meeting at the shrine; bats | 13 | 12 | 340 | Demon Cyclops: armour, calls bats |

| Defender | Role | Cost (build/up/up) | Damage | Range | Levels look |
|---|---|---|---|---|---|
| Archer | long range, fast, hits flyers; armour hurts it | 70/80/140 | 9/15/26 | 175/195/220 | on a pad with a banner → stone watchtower → red archer on a decorated tower, glow |
| Ninja | heavy single hits, ground only | 90/110/170 | 26/44/76 | 125/135/150 | pad → sand fort → dark ninja on a red pagoda |
| Monk | pulse that slows every ground foe near him (to 55/45/35 %) | 80/90/150 | 3/6/10 | 120/135/150 | pad → leaf shrine → old master on a white temple |
| Mage | magic blast on a crowd, ignores armour, hits flyers | 110/130/200 | 16/28/46 (blast 62/74/88) | 155/165/180 | pad → grey dome → black mage on a crystal |

| Foe | Asks for | First on |
|---|---|---|
| Slime | anything | map 1 |
| Racoon (fast) | archers, monks | map 1 wave 3 |
| Spider (swarms of 14–30) | mages | map 1 wave 5 |
| Shellback (armour 8) | ninjas, mages (arrows do a quarter) | map 2 wave 3 |
| Bat (flies straight over everything) | archers, mages (ninjas and monks cannot) | map 2 wave 4 |
| Spirit (heals foes near it) | focus fire | map 3 wave 2 |
| Elites (red outline, 1.6x life) | more of everything | map 1 wave 6 |
| 3 bosses | see above | last wave of each map |

All tables with every number, the waves, the rules and the map of the builder are in
`examples/base-games/shrine-guard/README.md`. Files: `game.json`, `build/*.py` (builder, data, maps, pictures, play
scene, menus, lab driver, scripted player, test suites), `build/proofs.json` (lab results), `art/` (77 pack files with
`LICENSE.txt`), `README.md`.

## Where I got stuck or lost time

In rough order of cost. "Attempts" counts builds/lab runs spent on the point.

1. **No tower-defense starting point, and a misleading one.** `game.mjs structure --genre "tower defense"` answers
   "No genre skill"; `game.mjs new tower` makes a *tower-climbing platformer* (README.md lists "tower" among the genre
   games, which I first read as tower defense). Nothing in `catalogue.md`/`recipes.md` says how to make towers that
   fire at foes within a range. I designed it from the catalogue: an invisible round "range circle" prefab per
   defender (`round: true`, opacity 0), `eachEvery` on its group with the condition `{"of":"first","touching":"foe"}`,
   then `shoot` `pattern:"aimed"` (nearest foe) with a `homing` shot. Works well, but it targets the *nearest* foe;
   the genre's usual "first along the road" is not possible, and each defender is two objects. (About an hour of
   reading and one prototype.)
2. **No game speed (2x).** `slowMotion` only goes 0–1; there is no time scale. I threaded a value `spd` through
   everything: every foe's `route` speed (`setBehavior … multiply` on the whole group when toggled, and on each foe at
   birth), every `eachEvery` interval (`rate / spd`), shot speeds, the wave clock, the countdown, slow timers, the
   boss's dash `wait`. Animations and lifetimes do not speed up. It works (lab: a slime walks 23 px then 46 px in 30
   frames) but it touched about 30 places and every new timed thing must remember it. A `timeScale` would remove all
   of that.
3. **`route` always starts at its first marker.** A foe made in the middle of the road (the King Slime's children)
   walked diagonally back to the road's start (found with a 1-run lab probe; the catalogue says only "travels from one
   marker to the next"). Workaround: copies of the markers for every segment (`r1As{j}`: markers j…end), a touch rule
   that stores in the boss the last marker it passed (`seg`), and one child prefab per segment. A "start at the
   nearest/next marker" option, or a `route` progress value, would fix it.
4. **Taps go through everything.** `tapObject` fires for *every* object under the finger: a fixed button drawn over a
   map pad fires both rules (lab probe, 1 run). With a build panel over the map, a tap on a card also selected the pad
   under it. Workaround: the pad rule first computes `ok = (pan == 0) + (pbot < first.y) + (ptop > first.y + 96)`
   (is the pad outside the open panel?), and every button is exactly one tappable object (texts and icons on it carry
   no button tag: if they take taps too, one tap would buy twice; I did not test whether text objects take taps). The opposite also surprised me: the `tap` trigger ("anywhere but on an
   on-screen button") is silent on *any* object some `tapObject` rule names, world pads included, and fires on a
   panel's own background; I gave the panel background a do-nothing `tapObject` rule so a tap on it does not close it.
   Neither behaviour is in `input.md`/`catalogue.md`.
5. **Health bars and scaled life.** `barMax` is a fixed number and the bar's full point is the prefab's starting
   value, so multiplying a spawned foe's `hp` (per wave or per map) leaves the bar full until it falls below the old
   value (lab picture, 1 run). Workaround: life baked into prefabs per map (`hpx`), elites as separate prefabs. A
   `barMaxOf` (another own value, e.g. `mhp`) would let rules scale foes.
6. **The lab's tall-phone layout.** `playtest.md` says "Taps are in view pixels"; with `--layout phone-portrait` the
   view is 720 x 1558 design units, the world is shifted (camera y −139, found from `observe`), and a tap below
   y 1280 is refused ("inside the design viewport") although the bottom-anchored bar (START/CALL) sits at y ≈ 1436
   there. I pressed START with its keyboard key (Space) instead. 4 attempts.
7. **`autoplay` does not fit the genre.** It steers a hero (avoid/seek/goal); its `buttons`/`then` cannot express a
   build order ("build an archer on pad 3 when coins ≥ 70, then upgrade it"). I wrote `build/bot.py`, a scripted
   player over the JSON-lines lab (`build/lab.py`) that taps the real pads, cards and buttons. `playtest.md` was enough
   for that; one gap: the lab gives no "tapped object" feedback, so a mis-aimed tap is only visible in later state.
8. **Balance took the most lab time**: 8 suite rounds of 3–9 plans (3–9 min each, two runs at a time; one map at 2x
   is 60–170 lab seconds and took 1–3.5 minutes of wall time here). Sizes of the swings: one change of foe life (+35 %) moved map 3 from "won with 9" to "lost
   at wave 6". The per-kind leak counters (`lk.N`, printed per wave by the bot) were what made it tractable; I would
   have liked a built-in "what got through" summary like autoplay's "health lost by cause".
9. **`frameBy` counts the `asset` as picture 0.** I passed every picture in `frames` and the asset again, so three
   displays were one off (the preview showed a slime for racoons; the win screen one star short). The catalogue is
   right ("0 the first") but an example with `asset` + `frames` would help. Found by looking at a lab picture, 2 builds.
10. **Small things the guides do not say** (each one build or one lab run):
    - `meta.design.minimal` longer than 240 characters made the *lab refuse to start* ("Expected one line of text,
      1–240 characters"); `game-design.md` names the field but not the limit.
    - `check`'s text-size standard (≥ 23) lists only four offenders at a time; I had to scan my JSON for the rest.
    - `check`'s "stakes" and `design`'s "endingScenes" look for a Game over *scene*; a lose screen over the map
      (`openScreen`, with RETRY) is not recognised, so that note stays.
    - `spawn.prefab` and `setVariable.name` cannot be computed: wave data needs one sub-rule per prefab code, and
      per-pad state lives in the pad's own values (`where n == sel`) because `K.{sel}` cannot be written (it can be
      read: `C[pk * 10 + 1]` works, as the catalogue's `lvl[pick]` hints).
    - Lists are game-wide, so each map has its own list names (`ST1`, `ST2`…).
    - Whether a `wait` inside one sub-rule delays the sub-rules after it is not said; I ordered them so it does not
      matter.
    - A fixture start (`--set wave=7`) left my game waiting: it needs the countdown values too (`cdon=1, cd=3`). Not
      a platform bug; `playtest.md` warns about values that belong together.
    - Lab runs repeat exactly for the same inputs when the game uses no randomness (identical kills and seconds);
      with `spawn … scatter` (random) map 3's good build kept 12 or 13 lives in two runs.
    - Exports show "Made with Bazisaz" over the bottom-left corner for five seconds (the next-wave preview there).

## Engine behaviour I had to learn by probing

Small lab probes kept in `scratch/proto/` (`proto.py` builds a one-scene test game; `t2.py`…`t6.py`, `f.py` play it):
`route` with `setBehavior … multiply` keeps a walker's progress (yes); a walker made mid-road goes back to the first
marker (yes, see 3 above); a health bar's full point after `hp` is raised (the prefab's value); a fixed button over a
world object (both `tapObject` rules fire; `tap` does not); an area object made over a crowd (one `touch` per foe);
`C[expr]` indexing, a Ref `where` with a formula, and `{value, of: Ref-with-where}` (all work). Each probe cost one
build and one lab run (seconds each). `scratch/phonetap.py` found the phone-layout tap limits, `scratch/dash.py`
measured the Shogun's dash.

The rough cost of the whole trial: about 35 builds of the game, about 60 lab runs (most of them full maps played by
`bot.py`), 8 balance rounds.

## Guides: what helped, what was missing or misleading

- **Helped most:** `catalogue.md` (complete, one example each; the formula and Ref `where` sections were exactly
  right), `playtest.md` (the JSON-lines lab is a good base for a scripted player), the Stone Temple README/builder
  (layout of a base game, pixel art as data URLs, `features.py` pattern), `base-games.md` (the "places that count"
  idea, which I wrote for this game too), `check`'s picture and quality notes (they caught frame-size mismatches and
  text sizes), `design` (its blocked-tap concern made me check every refusal says why).
- **Missing:** a tower-defense (or "placement and waves") genre guide or recipe; anything on tap pass-through and
  what counts as a button for `tap`; `route` starting rule; how a lab tall-phone layout maps taps; limits of
  `meta.design` fields.
- **Misleading:** "tower" in the genre list (README.md, `new`) for a climbing platformer; "Taps are in view pixels"
  in `playtest.md` for phone layouts; `autoplay.md`'s "use autoplay for action games" is right, but nothing points a
  strategy-game maker to the lab-script route.

## Checks and proofs

- `node scripts/game.mjs check examples/base-games/shrine-guard/game.json`: **"It runs, and the editor has no
  warnings."** Standard 5 of 6: the one left is "stakes" (wants a Game over scene; losing here is a screen, see above).
- `python3 build/features.py`: **36 of 36** lab checks from the title on fresh storage (results in
  `test-results/shrine-guard-features/features.json`): title → map select, a locked map refuses, pick-then-build,
  the pad remembers kind/level/spent, upgrade (cost, level-2 prefab), sell (60 %), panel moves to the top for a low
  pad, a refused upgrade, open ground closes the panel, 2x (a slime walks twice as far per frame) and back, pause
  (the wave clock stands still), resume, START, the countdown, CALL (wave sent, bonus paid), RESTART, map 1 won by the
  scripted build (3 stars, saved, map 2 opened, three stars shown), the map select after it, map 2 opens, map 2 lost
  with nothing built (lose screen), RETRY.
- **Balance, by scripted builds in the lab** (`python3 build/suite.py`, `build/proofs.json`; 2x speed; every build
  done with ordinary taps through the game's own panel):

  | Map | Build | Result | What got through (lives) |
  |---|---|---|---|
  | 1 | good: 2 archers, ninja, mage, monk, upgrades | **won, 20 lives** (3 stars); same at 1x (251 s lab) | nothing |
  | 1 | archers only (8, never upgraded) | won, 10 lives (2 stars) | the King Slime 10 |
  | 1 | poor: 2 archers on far pads | **lost in wave 5** | slimes 10, racoons 10 |
  | 1 | good, but every wave called at once | won, 12 lives, 88 s instead of 125 s | slimes 5, racoons 3 |
  | 2 | good: archers, ninja, mage, monk, archers, second mage, upgrades | **won, 19 lives** (3 stars) | a bat |
  | 2 | archers and ninjas only (no area damage) | **lost in wave 8** | bats 18, racoons 2 |
  | 2 | ninjas only | **lost in wave 8** | bats 20 |
  | 3 | good: archers on pads both roads reach, ninjas, a monk | **won, 13 lives** (2 stars; 12 in another run) | bats 3, slimes 2, spirits 2 |
  | 3 | the same with three mages | won, 7 lives (1 star) | bats 8, slimes 3, spirits 2 |
  | 3 | archers only | **lost in wave 7** | slimes 8, shellbacks 4, spirits 4, bats 3, racoons 2 |
  | 3 | good, but every wave called at once | **lost in wave 6** | spiders 7, bats 5, slimes 4, racoons 3 |

  So: a sensible build wins every map (20 / 19 / 13 lives), a one-kind or careless build loses each map (waves 5, 8,
  7), and the mix matters (map 2 without area damage or anti-air falls to bats; map 1 without ninjas or mages lets the
  boss through). Map 2 is probably on the easy side for "medium" with a good mix (19 lives).

- Bosses (`python3 build/bosses.py`, a fixture start at the last wave, so not a playthrough): the King Slime split where it fell and its children walked on (route `m1-kid4`, not back to the start); the Blue Shogun dashed (125 px/s at 2x, walks 48); the Demon Cyclops called 3 bats beside it. At 1x with no defenders the dash measured 24 → 62 px/s for 1.3 s every 8 s.
- Export: `node scripts/game.mjs export-web examples/base-games/shrine-guard/game.json --out out/shrine-guard.zip --check`:
  runs (scene Title), no page errors, 0 network requests; picture `out/shrine-guard-check.png`.

## Pictures (looked at)

All copied into `examples/base-games/shrine-guard/pictures/`:
- Mid-wave, design layout: `map1-wave7.png`, `map2-wave9.png`, `map3-wave11.png` (taken a build before the bosses
  were drawn bigger; nothing else in them changed).
- Tall phone (390 x 844, the lab's phone-portrait layout): `phone-map1.png`, `phone-map2.png`, `phone-map3.png`.
- Bosses: `pictures/boss-king-slime.png`, `pictures/boss-blue-shogun.png` (lab, no defenders).
- Every scene on a tall phone (`check`): `pictures/check-all-scenes.png`; the export: `pictures/export-title.png`.

My judgement: readable on a phone (foes 54 px, bars, pads 96 px, text ≥ 23 px), the three maps look distinct, the
art is of the same family as the other base games. Weak points: level 1 defenders are small; the pixel font on the
cards is dense; the green health bars are wide when foes bunch up.

## What I could not verify

- Fun, fairness and difficulty for a person (only scripted builds played it). The scripted "good" builds are mine;
  a person may find map 2 easier or harder than "medium".
- Sound and music: chosen by file name from the pack; nobody listened.
- A real phone: touch feel, frame rate on a weak device (the lab here has no GPU), the five-second watermark.
- That stars and unlocked maps survive closing the app (`saved: true`; the lab's storage is fresh per session).
- Calling waves early is shown to cost lives (see above), but whether the bonus is worth it for a person is untested.
