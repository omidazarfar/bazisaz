> Trial of 2026-12-20, after the owner's «Ok» to the next trial: one fresh agent, only the guides and the base game, no engine source or project history, in a separate copy of main (49ab3b1), added a fourth ninja. Its game changes are in `examples/base-games/village-survivors/` on this branch; its pictures are in `trial-pictures/` here. Left out for size: the 8 MB web export.

# Trial report: a fourth ninja for Village Survivors (2026-12-20)

Agent: Claude (a game-making agent, guides only; I did not read `src/`, `docs/milestones/`, `docs/trials/`,
`HANDOFF.md` or `PROJECT-STATE.md`). Work in `/home/claude/trial2` only.

## What I made

**The Night Ninja** (the pack's `Actor/CharacterAnimated/NinjaDark`), the fourth card on the ninja-choice screen,
also in the shop (450 g; owned at once while `UNLOCK_ALL` is on, as the others are).

- **His weapon: Caltrops → Dynamite → Blast Crates** (card 19, `lvl.19`; only he starts with it, so only he is
  offered it). A new kind of weapon for the game: it is *laid*, not fired. Level 1-2: caltrops (the pack's
  `Items/Projectile/Caltrop.png` with a purple rim) dropped where he stands; they lie 5.5 s and cut what stands on
  them. Level 3-4: also a stick of dynamite (`Dynamite.png`) that blows 1 s later (a second stick at level 4).
  Level 5: dynamite crates (`CrateDynamite.png`) that blow when a foe comes within 120 px (at the latest after 2.6 s)
  in a big blast. The crowd that follows him walks into them. His blasts are the pack's explosion recoloured purple,
  so they never look like the bombers' orange blasts that hurt the hero.
- **His fusion: Cluster Mines** (card 20, `lvl.20`) = his weapon at level 3+ with the **Kunai Ring** at level 3+:
  every 1.15 s a spinning crate ringed with kunai; when a foe comes near (or after 2.6 s) it bursts: a purple blast,
  the pack's kunai-burst animation (`FX/Projectile/Kunai/SpriteSheet.png`) and a ring of 12 purple-rimmed kunai.
  It has its gold card on level-up, the slow-motion fusion scene, a badge that stays (`fb6`), a hint under the kunai
  card ("+ DYNAMITE = FUSION") and a sixth row in the fusion book ("CALTROPS + KUNAI RING (NIGHT NINJA)").
- **His special: Smoke Clones.** Same meter, same button (his own picture), same slow-motion pick ("WHO DO THE CLONES
  HUNT?" / "CHOOSE 3 HUNTS"). His purple shade dashes to each pick; three clones of him step out of purple smoke in a
  triangle and *hunt on their own* for 5.5 s (they chase the nearest foes and cut what they touch three times a
  second; if the pick was the boss they all go for the boss). Not a blow, a line or a storm: helpers that stay.
  On a boss one pick takes about 10% of its life over the clones' life (measured in the lab: 27,000 → 24,265).

### Files changed

- `examples/base-games/village-survivors/build/build.py`: variables (`lvl.19`, `lvl.20`, `tb.1-3`, `fpa`..`fpn`,
  `hm`, `hk`, `owned4`), card lists (`MINE`, `MD`, `MFUSE`, `names`/`descs`/`tags`/`fuseHint`), the hero prefab and
  shade, card pictures `up-28`..`up-31`, badge 6, the six-row book, the special-button frame, aim words, `lock`
  (records `tb`), the clone strike (`twins`, `twin-cuts`, `twin-sound`, `st-4`, `strike2-4`, `strike3-4`), `born4`,
  the mine weapons (`mine-1`..`mine-3`, `dyn-blows`, `crate-blows`, `crate-near`, `hit-caltrop`, `hit-mboom*`,
  `fus-mines`, `cmine-blows`, `cmine-near`, `hit-w-clus`), `offer` (`fus`, `card1`, picture formula, `consider19`),
  `hint`, `apply` (`evo`, `ap-f`, new `ap-m`), `fused` (now reads `fpa`..`fpn`), `recompute` (6 badges),
  `boss-falls` (clones go), the new prefabs `NIGHTP`, four sounds.
- `examples/base-games/village-survivors/build/menus.py`: four choose cards (214 high instead of three of 270),
  `pick-4`, `all-open` opens him, three ninja cards in the shop (names on two lines), `buy-night`, the OWNED sub-rule.
- `examples/base-games/village-survivors/game.json`: rebuilt (`python3 build/build.py`; the build is reproducible:
  same md5 twice).
- `examples/base-games/village-survivors/art/`: 13 pack files added, in the pack's layout: `Actor/CharacterAnimated/NinjaDark/Separate/{Walk,Roll,Attack}.png`,
  `Items/Projectile/{Caltrop,Dynamite,CrateDynamite}.png`, `FX/Projectile/Kunai/SpriteSheet.png`,
  `FX/Attack/CutDouble/SpriteSheet.png`, `Audio/Sounds/Elemental/Explosion5.wav`, `Audio/Sounds/Magic & Skill/Magic4.wav`,
  `Audio/Sounds/Whoosh & Slash/Slash4.wav`, `Audio/Sounds/Hit & Impact/Hit7.wav` (three I copied and did not use
  were removed again; every file left is opened by the builder).
- `examples/base-games/village-survivors/build/arrival-stage4-night.json`: a real arrival of the Night Ninja in stage 4.
- `examples/base-games/village-survivors/README.md`: what he is, two new rows in the builder map ("places that count
  the ninjas", "cards and fusions"), his autoplay results.
- `out/village-survivors-web.zip` (the export), `trial-pictures/` (the pictures below), this report.

## Where I got stuck or lost time

1. **The card numbering is spread over a dozen formulas, and nothing lists them.** (Most of the reading time; one
   build.) A new weapon is not one table entry: weapons are cards 1-5, boosts 6-10, fusions 11-15, gifts 16-18, and
   that numbering is baked into `names`/`descs`/`tags` (card c, level l at `(c-1)*5+l`), the `pic` formula in `offer`
   (`(card > 5) * (card + 9)`), `UPF` and the card icons' frame lists (`range(1,28)`), `fus` (pairs `i, i%5+1`),
   `card1 = 10 + fus` (fusion 6 would have become the rice bowl, card 16), `consider` (a repeat over 10), `hint`
   (`hc % 5 + 1`, `(hc + 3) % 5 + 1`, `hc + 15`), `apply` (`ap-f` 11-15, `evo` only for `pick <= 5`), `fused`
   (pictures derived from `fa`), `recompute` (badges `lvl.{10+k}`), the book (5 rows). And `born{c}` gives ninja c
   *weapon* c (`lvl.{c}`): a naive fourth ninja starts with the Star Guard. The README's builder map lists the
   places that count the *stages*, not those that count weapons or ninjas. I read all of `build.py` (one-line rules
   of up to 1,400 characters) to find them; I added both lists to the README.
2. **Lab start values that the scene's own start rule overwrites are lost silently.** To look at the clones on the
   tengu I started the lab with `--scene play4 --set st=106` (the boss comes at 110 s): the stage's start rule sets
   `st` to 0 at frame zero, so no boss came in 20 s of play. Stage 1 is worse: its start rule is `resetVariables`, so
   every `--set` value is gone (only `char`, a saved value, survives). Nothing warns. `base-games.md` shows
   `--set level=20,char=2`, which works only because `level` is not reset. Workaround: a throwaway copy of
   `game.json` with the boss time set to 5 s for the lab. 2 attempts.
3. **A lab start with a high `level` opens the level-up screen at once and pauses the game.** `xp`/`xpNeed` start
   small, so the first "level" tick opens the card screen; my first stage-3 look and my first retry test played
   10-200 s of a paused game. Fix: also `--set xpNeed=100000`. Neither the README nor `playtest.md` mentions it.
   2 runs lost.
4. **`autoplay` cannot press RETRY on the game-over scene.** I wanted the ready-made player to die and retry.
   `buttons: [{"id":"over-retry-box"}]` and `screens: [{"ids":["over-retry-box"]}]` both did nothing; the run sat on
   "Game over" until `seconds` ran out (no `stuck`, because that scene is not paused). `autoplay.md` does not say
   buttons work only in play scenes or only while paused. Workaround: a Python driver for the JSON-lines lab (die,
   wait, tap RETRY at its design position, observe). 3 attempts. Result: retry works (below).
5. **`autoplay`'s "what took the health" blames harmless things lying on the hero.** My caltrops are dropped at the
   hero's feet, and the hero's own see-through copy (`through-c4`) is always on him; with nothing from `avoid`
   touching, the loss is put on "a made thing" touching the hero, so reports say `caltrop 48, through 16` when
   enemies or the bombers' blasts did it (with an empty `avoid` list, all 64 was blamed on them). For balancing a
   weapon that is laid under the hero this is misleading. It would help to skip objects attached to the hero and
   objects no rule ever uses to take health.
6. **No documented way to see the exported game run.** `export-web` prints `written` and nothing more. A headless
   Chrome `--screenshot` of the unzipped page came out blank twice (my method, probably: it needs time and a GPU
   flag). I then used `puppeteer-core` from the repo's `node_modules` (no engine source) to open it at 390×844, tap
   PLAY and the fourth card: title, choose screen and stage 1 with the Night Ninja show. 3 attempts.
7. **Lab pictures are small.** In the default layout a screenshot of the 720×1280 game is 360×640; with
   `--layout phone-portrait` 390×843. Too small to judge 16 px pixel art or a caltrop against a gem; no option for
   full size is documented. I cropped and enlarged in PIL (`trial-pictures/07`, `13`).
8. **A lab `assert` cannot name a value with a dot.** `{"path":"variables.lvl.19"}` reads `lvl` → `19` and fails
   with `actual: null`, though `observe` printed `lvl.19: 1`. This game names all its weapon levels `lvl.N`.
   1 attempt; I read the observation instead.
9. **How to capture a "real arrival" is not written down.** The README says the stage-4 test file holds "values
   captured from an autoplay run" but not how. I made a plan that watches every non-saved value (160) every 5 s and
   ends at `{"variable":"stage","op":"==","value":4}`, and turned the last sample into the arrival file. That sample
   is up to 5 s before the arrival (on the stage-3 result screen); the stage-4 start rule resets the stage values,
   so it does not matter here, but an `autoplay` option to dump every value at the end would be exact and simpler.
10. **`autoplay --json` is not described.** Its tap/press events carry `t` on a different clock from the watch
    samples (taps seem to use the game's own `time` value: a stage-4 test starting from an arrival with `time` 260
    shows taps at `t` 275+ while samples say 0:30). I misread stage times until I noticed.
11. **Clones stacked into one.** Three clones chasing the nearest foe ended on the very same point (the lab showed
    three `twinb` at identical x, y), so they read as one. `chase.spread` fixed it, though `catalogue.md` calls it
    "the old way" and points to `space`, which here would be wrong: `space` keeps room from *every* chaser with
    `space`, the enemies included, so allies with `space` would never touch the foes they hunt. The doc's wording
    let me see that before trying it.
12. **Smaller ones:** `spawn` has `scatter`, `apart`, `maxNearby` with no description in `catalogue.md` (I placed the
    clones with explicit offsets instead); text has no documented line break, so each shop name is two text objects;
    the `vfx` guide's `tint` idea did not fit pack sprites (the builder's own `tint()` only recolours bluish pixels:
    my first summon ring stayed white; I wrote a light-to-dark ramp recolour, `nightcol`).

## Guides: what helped, what was missing or misleading

- Helped: `base-games.md` (change the builder, not the JSON; the shared-tag trap: boss 2 already uses the tag
  `clone`, so I named mine `twin`; "spawned things are centred"), the game's README ("Hidden is not gone", the stage
  map, test builds, the crimson arrival), `autoplay.md` (short and accurate for what it covers), `playtest.md` (the
  `--scene/--set` fixture start, scripts, JSON lines; long but complete), `catalogue.md` for `near`, `chase`, `spawn`,
  `eachEvery`, `z`/`stands`, `vfx.md` for keeping effect size honest.
- Missing: places that count weapons/fusions/ninjas in the base game; how start values interact with start rules
  (and the level-up pause); how to capture an arrival; how to check an export runs; `autoplay` on menu scenes;
  `--json` output; undocumented spawn fields; text line breaks; full-size lab pictures.
- Misleading: `autoplay`'s damage attribution (gap 5); `base-games.md`'s `--set level=20` example suggests any value
  can be set at a stage start.
- Not needed: `game-design.md`, `recipes.md`, the genre guides (the base game already had its design).

## Results

### `check`

`node scripts/game.mjs check examples/base-games/village-survivors/game.json`: "It runs", and the whole output is
**identical to the base game's before my change** (`diff` empty): the same three "prefabs are never made" warnings,
`r-69`, five plain dots, "Standard 5 of 7". No new problem. Picture: `trial-pictures/01-check-every-scene.png`.

### `autoplay`, the whole game from the title (plan `autoplay-plan.json` with more `watch` values, 900 s)

| Ninja | skill 0.8, seed 7 | skill 0.4, seed 3 | skill 0.6, seed 11 | mean |
|---|---|---|---|---|
| Blue | won 6:34, lost 206 | won 7:47, lost 807 | won 6:40, lost 288 | 7:00, 434 |
| Crimson | won 8:37, lost 553 | won 7:26, lost 686 | won 7:04, lost 350 | 7:42, 530 |
| Green | won 8:25, lost 399 | won 7:05, lost 561 | won 7:15, lost 403 | 7:35, 454 |
| **Night (final build)** | won 7:58, lost 525 | won 7:38, lost 500 | won 7:00, lost 309 | **7:32, 445** |

("lost" = health lost over the run, heals included.) The Night Ninja sits in the middle of the other three. The blue,
crimson and green runs were made on my first build; their rules did not change after it, and the crimson 0.8 run
repeated on the final build gave the identical result (won 8:37, lost 553). Before my two balance changes the Night
Ninja's runs were 7:27/486, 6:44/367, 7:24/395, then 8:30/539, 7:23/657, 6:52/226.

### Stage 4 from a real arrival (`build/start_at.py` test builds, `--scene play4`)

| Arrival | Ninja | weak (0.4) | average (0.6) | skilled (0.8) |
|---|---|---|---|---|
| `arrival-stage4.json` (crimson, level 27) | Crimson | won 1:29 lost 140; won 1:38 lost 130 | won 1:12 lost 36 | won 1:36 lost 36 |
| `arrival-stage4-night.json` (Night, level 26, Cluster Mines, final build) | Night | won 1:29 lost 226; won 1:28 lost 86 | won 1:38 lost 204 | won 1:29 lost 126 |
| a first Night arrival (seed 3: level 28, Thunder Core, mines only level 2) | Night | won 1:35 lost 36 | won 1:45 lost 62 | - |

The night arrival is a weaker hero (level 26, might 1.1, three weapons at level 2). Before the balance changes it
lost once (weak, 1:28) and once to the tengu's whirlwinds (skilled, 229 of 349 from `whirl` in about 20 s, probably
cornered). That is why I made the Cluster Mines and crates stronger (blast 80+5·level, 12 kunai, every 1.15 s; crate
50+14·lvl) and turned crates and cluster mines into proximity mines (the boss that follows him now sets them off).
Controlled tests on an intermediate build, the crimson arrival, weak player: with his special instead of Fire Cut,
lost 82 and 134 (Fire Cut: 140, 130); with Cluster Mines instead of Blizzard, lost 51 and 116.

### Other checks

- Retry after death (lab, JSON-lines driver): died in stage 4, "RETRY STAGE 4", back in `play4` with `char` 4,
  full health, `lvl.19` kept, `pl-c4` and its see-through copy present (`trial-pictures/12`).
- Choose screen tap on the fourth card (lab script): `char` 4, `lvl.19` 1 in stage 1. Shop (lab assert): 500 g,
  tap the Night card → `owned4` 1, 50 g left; OWNED shown.
- Fusion (lab): with `lvl.19` 5 and `lvl.2` 3 the first card is the gold CLUSTER MINES (`card1` 20, `fus` 6);
  taking it sets `lvl.19`/`lvl.2` to 6, `lvl.20` 1, `evoName` CLUSTER MINES, plays the fusion scene, shows badge 6.
- Proximity: the lab's recent rules show `cmine-near` firing.
- Export: `node scripts/game.mjs export-web examples/base-games/village-survivors/game.json --out out/village-survivors-web.zip`
  → written (8.6 MB, one `index.html`). Opened in headless Chrome at 390×844 (puppeteer): title → choose (four cards) →
  stage 1 with the Night Ninja (`trial-pictures/02`). The only failed loads were `favicon.ico` (404), no page errors.

### Pictures (`/home/claude/trial2/trial-pictures/`)

`01-check-every-scene.png` (check's tall-phone montage), `02-export-title-choose-stage1-phone.png`,
`03-shop-pause-fusion-book.png`, `04-fusion-card-and-fusion-scene.png`, `05-stage4-dynamite-aim-clones-hint.png`,
`06-stage3-crates-and-clones.png`, `07-zoom-caltrops-gems-clones.png`, `08-stage3-clones-spread-hunting.png`,
`09-stage2-cluster-mines-burst.png`, `10-stage2-cluster-mines-proximity.png`, `11-stage4-clones-on-tengu.png`,
`12-retry-stage4-night-ninja.png`, `13-zoom-first-caltrop.png`. (03-09 and 11 were taken before the last balance
build; the looks did not change after, only damage and when crates/mines blow.)

My own judgement from the pictures: the purple blasts read at once and are clearly "his", on sand, snow and burnt
ground. The clones read as three dark ninjas with a purple rim and trail when they spread; on the burnt ground they
are the hardest to see. The caltrops are small (46 px) grey spikes with a purple rim: told apart from the blue gems
by shape, but close to the Star Guard's grey shurikens. The clone special is less of a single bang than the blue
slash or the crimson fire line; its strength is that it lasts.

## What I could not verify

- No person played it; no phone; no iPhone. Everything is `autoplay`, the lab and stills.
- The four new sounds were picked by file name (Explosion5, Magic4, Slash4, Hit7) and never heard; how often the
  caltrop drop sound plays (about once a second, quiet) may annoy.
- Motion: whether the clones and caltrops read in motion at 60 fps on a small screen (I only saw stills).
- The locked case (`UNLOCK_ALL = False`): the "BUY IT IN THE SHOP" branch of `pick-4` was not run (buying was).
- A manual three-target pick was not looked at in a picture (autoplay does tap up to three targets).
- The `autoplay` balance is three seeds per ninja; runs vary a lot with the random cards (one Night run lost 657, one
  309). Whether he feels as fair as the others is for the owner to say.
- `npm run build`/`npm test` not run: the engine and shared scripts were not touched.
