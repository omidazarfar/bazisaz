> Trial of 2026-12-19, asked by the owner («به ایجنت بگو»): one fresh agent, only the guides and the base game, no engine source or project history, in a separate copy of main (e80f7a7). Its game changes are in `examples/base-games/village-survivors/` on this branch; its evidence is in `out/` here. Left out for size: the 8 MB web export and the per-run autoplay pictures.

# Trial report: a fourth stage for Village Survivors

Agent: Claude (game-making trial), 2026-12-18/19. I worked only in `/home/claude/trial`. I did not change the
engine (`src/`) or the shared scripts.

## 1. What I made

**Stage 4, "SUN DESERT"** (scene `play4`), after stage 3. Winning it ends the game.

- **Place.** An 80x80-tile desert built from the pack's `TilesetDesert.png`: domed houses, a tall dome tower, a gate
  wall, a fort tower, palms, lion statues and fountains, market stalls, wells, pots, and bones and dry bushes on the
  ground. It uses the sand floor of `TilesetFloor.png`, which no other stage uses. The middle of the map is kept free
  for a dry oasis that I drew in the pack's colours and at its pixel size. Overview:
  `out/pictures/stage4-map-overview.png`. It has no weather; see gap G9.
- **Goal: bring water to the dry oasis.** Three waters appear one at a time at the ends of three roads, 1,500–1,800
  px from the oasis. The goal sign beside the hero (the same compass as stages 2–3) points to the water, then to the
  oasis.
  - Taking a water: you run 15% slower, a bucket shows over your head, and a blue ring appears around the oasis. Gold
    racoons (thieves) come for you.
  - A thief that touches you knocks the water away, about 230 px from you, and runs off.
  - Bringing a water: the oasis fills a third, you heal 25, the special meter jumps, you get +20 gold, and the tengu
    will have 12% less life.
  - With 3 waters the oasis is full, its ring heals you for the rest of the stage, and the boss comes 6 s later. With
    no water at all, the boss starts angry, the same rule as stage 3 with no totem broken.
  - The other goals were survive (1), guard (2) and break (3). This one is fetch-and-carry, with a risk choice: carry
    now, or kill the thieves first.
- **New enemies (6 kinds).**
  - Snake (fast, a swarm).
  - Blue lizard.
  - Grey rex: charges after a warning, like the other "big" foes.
  - Red eye: throws a fan of three purple orbs.
  - Mole (new behaviour): every few seconds it digs in and turns see-through. It puts a cracked-sand mark where you
    stand, slides there under the sand, and bursts out a second later with rock spikes.
  - Gold racoon thief (new behaviour, see the goal above).
  - The stampede in this stage is hyenas.
- **New boss: STORM TENGU** (`TenguRed` sheets; walking, take-off and landing frames lined up into one box). Its
  attack is the dive:
  1. It stops (the usual orange warning circle) and flaps.
  2. A shadow appears under you and follows you at 72% of your speed. At the same time the tengu flies up off the
     screen and takes no damage.
  3. The shadow stops and turns red with a crosshair. About 1 s later (0.85 s when angry) the tengu falls on it.
  4. The fall hurts whoever is in the shadow (8x3.2), throws up rock spikes and dust, and sends a ring of 8 feathers.
  5. Then it is tired: "HIT IT NOW!", it takes 2.4x damage.

  **Angry at half life** (the shared rule): it is faster, the shadow keeps up better (92%), the ring has 12 feathers,
  a second ring turned half a gap follows 0.3 s later, and 4 sand whirlwinds go outward. The first time it dives, a
  banner says "THE TENGU DIVES / RUN FROM ITS SHADOW".
- **Glue.**
  - Stage 3's result screen now leads to stage 4. The game-over "RETRY STAGE 4" goes back to `play4`.
  - The result screen shows "WATER BROUGHT n/3" and adds 5 rank points per water.
  - Stage 4 has its own music (`13 - Mystical`) and boss music (`34  - Fight`), allows 56 foes at once (48 elsewhere),
    and its HUD line reads "WATER FOR THE OASIS n/3".
  - I added a design plan in `meta.design` (read by `game.mjs design`, never by the game).

**Builder or JSON? I changed the builder**, `build/build.py` with `lib.py`, `maps.py` and `menus.py`, then ran
`python3 build/build.py`.
- `game.json` is a 6.5 MB single line, mostly base64 pictures and sounds that the builder makes from the pack.
- Every map, enemy picture and rule family comes from tables and functions in the builder.
- Editing the JSON by hand would have meant recreating that machinery, and the next rebuild would wipe it out.
- I first checked that the builder reproduces the committed `game.json` byte for byte. After my changes the rebuild
  is still reproducible, and every file in `art/` is used.

**Stages 1–3 are unchanged in play.** Their rules differ only where they must or where the difference is inert:
- `go-on` in stage 3 now goes to `play4`.
- The speed formula has a `carry` factor, which is always 0 there.
- `start` resets the stage-4 values.
- The boss life formula adds `wcount`, which is 0 there.
- The result formulas have stage-4 terms.
- `r-69` has a stage-4 branch.

Maps, objects and prefabs of stages 1–3 are identical; I checked this with a diff of the built JSON.

### Files changed (all under `examples/base-games/village-survivors/`)

| File | Change |
|---|---|
| `build/build.py` | stage table entry 4 (place, foes, waves, boss, music), thief, hyena stampede, tengu frames and pose, oasis/water/shadow/mark/whirlwind/feather pictures (`oasispics`, `jarpic`, `shadowpic`, `markpic`, `whirlpics`, `featherpic`), `stage4_rules` (dive and whirlwind hurts, moles), the water goal in `goal_rules`, the dive in the boss pattern table, stage-4 branches in boss-comes / spit / bombs / result / win, stage-4-only prefab pruning, `meta.design` |
| `build/lib.py` | desert stamps and floor decorations (additions only), `make_map(..., keep=())` to keep the oasis area free |
| `build/maps.py` | `S4`, the desert map (and the preview script draws 4 maps) |
| `build/menus.py` | "retry" in Game over goes to `play4` when `stage` is 4 |
| `game.json` | rebuilt |
| `autoplay-plan.json` | avoid `tshadow`, `whirl`, `mmark`; goal `jar` (radius 10), `ozone` (radius 90); taps the pause menu's Resume (`obj-t1qpzp`) if the game is paused; watches `wcount`, `carry`; 900 s |
| `README.md` | stage 4 described; "played only by autoplay and the lab" |
| `art/…` | 26 files copied from the CC0 pack, keeping its layout: `Backgrounds/Tilesets/TilesetDesert.png`; `Actor/Monster/{Snake3,Reptile,Grey Trex,Eye2,Mole2,GoldRacoon}`; `Actor/Boss/TenguRed/{Walk,Attack,Trans,Faceset}.png`; `Actor/Animal/Hyena/SpriteSheet.png`; `Items/Object/Water.png`; `Items/Resource/feather.png`; `FX/Smoke/SmokeCircular`, `FX/Elemental/Water`, `FX/Magic/Spirit`; 2 musics and 7 sounds |
| `build/__pycache__/*.pyc` | regenerated by running the builder (they are tracked in git) |

Outside the game: `TRIAL-REPORT.md` (this file) and `out/` (export, check output, autoplay output, pictures).

## 2. Where I got stuck or lost time (in order)

1. **Which document to start from.**
   - The first `cat AGENTS-GAMES.md` printed 62 KB, and my tool cut it off.
   - `quick-start.md` is one page, but it is written for MCP: `create_game`, `read_guide`, `design_review`,
     `start_playtest`, `take_pictures`. I only had the CLI.
   - The CLI names appear in brackets in some places and not in others (for example `design_review` →
     `game.mjs design`, `take_pictures` → `shots`). I worked the mapping out from `node scripts/game.mjs` (no
     arguments).
   - `workflow.md` is the same: a table of MCP tools.
   - Cost: small, but it is the first impression.
   - The repo's `CLAUDE.md` says "start by reading HANDOFF.md". The task said not to, and I followed the task.
2. **Understanding the base game's builder. This was the biggest cost**, roughly half of all my reading.
   - `build.py` is about 630 very dense lines that rewrite `examples/night-survivors.json`. `menus.py` is `exec`'d at
     the end and patches other scenes. The README says only "what makes `game.json`".
   - I had to reverse-engineer all of this:
     - the stage table `STG` and the scaling loop that changes every foe's numbers after the table;
     - `rules(n)`, `goal_rules`, `skill_rules`, and the `E` prefab list that every stage gets;
     - the boss clock (`bt` ticks every 0.1 s, `bc = bt % c4`, the phases `c1..c4`, sub-rules `at(k)` that fire on
       one tick, and the `pose` formula string that picks the picture);
     - the unused-asset pruning.
   - Then I had to find every place outside the stage that knows how many stages there are:
     - the Game over retry rule `r-69` in `menus.py`;
     - `nxt` (win after the last stage);
     - the "STAGE CLEAR!/YOU SAVED US!" text;
     - the `goalWords` list and the `gi` index formula for the result line;
     - the boss face list;
     - the stampede animal table.
   - No guide covers "extend a finished base game" or "add a level to a multi-stage game".
3. **The boss leaving the ground: hide or move it?**
   - I wanted the tengu untouchable while in the air. `catalogue.md` says hidden objects "touch nothing", but not
     whether `{ "value": "hp", "of": <tag> }`, `eachEvery` and `setValue` on a tag still see a hidden object.
   - The boss bar and the "angry at half life" check read the boss's hp that way every 0.1 s. A 0 from a hidden boss
     would have made it angry at once.
   - I avoided `hide`. The boss glides 1,500 px up with `take` 0, then `moveTo` above the shadow and `glide` down.
   - It works, and it looks better, but it was a design detour forced by an undocumented rule.
4. **Shared rules I broke, and one I nearly broke.** `check` caught these in 3 rounds:
   - Stage-4 sub-rules in the shared boss-comes rule referred to groups (`jar`, `carried`, `ozone`) that do not exist
     in stages 1–3.
   - The shared `bomb-throw` rule referred to `bomber`, and stage 4 has none.
   - After I pruned stage 4's unused prefabs, `fire-hits-hero` and the stage-3 totem sub-rules referred to removed
     groups.

   All fixed in the builder so that each stage gets only its own pieces. **Not caught by any tool:**
   - My first dive used the `eboom` explosion picture. The shared bomb rules treat `eboom` as a bomb burst: it would
     have hurt the hero again and taken 60·n² = 960 life from every foe touching it, **including the tengu itself**.
   - I found it by re-reading the rules. I now use untagged effects (`puff`, `dustring`, a tag-less copy of `quake`).
3a. **Where does `spawn` put a prefab?**
   - The catalogue says only "at the position of another object". I learned from the lab that it is centred (the
     jar's x was 2206 for a spot at 2250, jar width 88).
   - Also not documented: whether `first` still means the same object after a `wait` in an `eachEvery` rule. I
     avoided relying on it by giving each mole its own tick counter (`mt`).
5. **The playtest lab cannot start in stage 4.**
   - `run` and `autoplay` accept `--scene` and `--set`. The lab, by design, "accepts no such overrides", and reaching
     stage 4 by real play takes about 5 minutes of game.
   - To look at the water, the thieves, the dive and the moles closely, I made **test-only fixture copies** (script in
     `out/tools/fixture.py`, not part of the game): start scene `play4`, a mid-game hero through variables' initial values, the
     boss at 5 s, waves only of moles, a water next to the hero.
   - About 10 lab sessions of 20–60 s each.
6. **A fixture fooled me** (1 extra run).
   - I put the test water on a clay pot's invisible wall. My own "water stuck in a house comes back to your feet"
     rule moved it to the hero, so it was picked up at once.
   - Walls are opacity-0 rectangles, and lab screenshots show no hitboxes, so I found it by reasoning.
7. **Weather and atmosphere** (about 6 attempts).
   - The engine's weathers are rain, storm, snow, leaves, embers and fog; there is no sand or dust.
   - `fog` plus `look:"warm"` made the stage washed out and harder to read (compared side by side in the lab). I
     reverted to no weather.
   - I then tried the `particles` behaviour with preset `sand` on a screen-sized object attached to the hero. Three
     settings, from pale to dark, rate 18 to 70, size 7 to 14, showed nothing visible.
   - A small 200x200 emitter showed tiny dark streaks near the hero.
   - The catalogue lists the presets but says nothing about where, how big or how dense each one draws. I gave up
     and removed it; the stage has no weather.
8. **Autoplay plan for a carry-goal.**
   - `autoplay.md` does not say whether `goal`/`avoid` see hidden or see-through objects, or whether `radius` is
     measured centre to centre.
   - I relied on hiding: the oasis ring is shown only while you carry water, so "go to the nearest goal" switches
     between the water and the oasis by itself.
   - Radius 10 for the water and 90 for the ring worked first time (3 waters delivered in every run).
9. **Autoplay "stuck" in stage 2** (1 run lost, about 4 min; this predates my stage).
   - With `--skill 0.5 --seed 11`, the special attack's target taps landed on the fixed pause button above an enemy.
     The pause menu opened, and the run ended "stuck … paused screen".
   - `autoplay.md` does not warn that `buttons[].then` taps can hit HUD buttons covering a target.
   - Fixed in the plan by adding the pause menu's Resume (`obj-t1qpzp`) to `screens`. A human player could pause the
     same way.
10. **Balance against a very strong hero** (2 tuning rounds).
    - At skill 0.8 the blue ninja reaches stage 4 at level ~29 with fusions. In my first version it finished stage 4
      in ~40 s of game time and lost 22 health.
    - I raised the boss to 28,000 life, foe life by about 40%, contact damage from 7 to 8 and the cap to 56. I also
      moved the waters to the road ends, added a 3rd thief per pickup and more thieves while carrying, made the
      shadow keep pace with the hero, and added the angry second feather ring.
    - Now stage 4 is the stage that cost the most health in 2 of 4 full runs. The skill-0.8 blue run still loses only
      5 health there.
    - Autoplay cannot say whether that is fun or fair for a person.
11. **`check` noise to read through** (no attempts, but time).
    - 24 "Prefab … is never made" warnings come from the base game's shared prefab list. I pruned stage 4's own list
      in the builder; stages 1–3 are left as they were.
    - "Still a plain shape: 26" counts invisible helper rectangles (opacity 0: anchors, hit areas) and suggests
      `dress`, which would be wrong for them. Stage 4 adds 7 of the same kind the base game has.
    - The `r-69` warning ("has otherwise and sub-rules") flags a deliberate pattern (sub-rules that belong to the
      condition) as if it were a mistake.
12. **Lab pictures are small.**
    - The `design` layout saves 360x640 PNGs, half the game's 720x1280; `phone-portrait` saves 390x843.
    - I enlarged and cropped them to judge pixel art.
    - The autoplay pictures (390x844) are fine for a whole-screen look but not for details.

## 3. The guides

- **Helped:**
  - `autoplay.md`: short, and the plan format is right. The full game was evaluated with 3 lines of changes to the
    existing plan.
  - `playtest.md`: the JSON-lines CLI was easy to script, and observations with screenshots and selected
    variables were exactly what I needed.
  - `catalogue.md`, found by `grep`: the field tables for `image`, `particles`, `spawn`, `show`/`hide`, the scene
    fields (`look`, `weather`) and the object fields (`glow`, `hitboxInset`).
  - `game-design.md`: the plan format, validated with `game.mjs design --plan`.
  - The base game's README was right as far as it went.
- **Missing:**
  - How to extend a finished base game, and this builder in particular (see 2).
  - Semantics of hidden objects for value reads and timers (3).
  - Where `spawn` puts things (3a).
  - Whether `first` survives a `wait` (3a).
  - What each particle preset looks like (7).
  - How autoplay treats hidden objects and measures `radius` (8).
  - That autoplay taps can hit HUD buttons (9).
- **Misleading or awkward:**
  - `quick-start.md` and `workflow.md` speak MCP to a CLI-only agent.
  - `check`'s plain-shape and `r-69` warnings (11).
  - `CLAUDE.md` tells every agent to read `HANDOFF.md` first, even for game making.
- **Not needed:** `presentation.md` / `dress` / `present`. The base game has its own pixel-art look, and its kit-based
  "roles" would have replaced it.

## 4. Results

### check (`out/check.txt`)

`node scripts/game.mjs check examples/base-games/village-survivors/game.json` says **"It runs."**
- The warnings are the same as before my change, plus none from stage 4: the 24 "never made" lines are identical and
  belong to stages 1–3, and `r-69` was already there.
- Plain shapes: 26 (19 before). Standard: 5 of 7 (as before).
- `game.mjs design` with the stored plan: no problems in the plan. The remaining concerns, `no-retry` from the
  title/win and `blocked-tap-unexplained` for the special-attack taps, belong to the base game.

### autoplay (outputs in `out/autoplay/*.txt`, pictures in the folders of the same names)

| Run | Result | Health lost in stage 4 (autoplay's attribution) |
|---|---|---|
| Stage 4 directly, hero level 20, skill 0.8 (`plan-stage4.json`) | **won** at 2:08 | enemy 70, ehit 54, tshadow 44, mmark 42 |
| Stage 4 directly, weak hero level 10, skill 0.4, seed 21 (`plan-stage4-weak.json`) | **lost** at 0:39 | enemy 146 |
| Whole game, Blue, skill 0.8, seed 7 | **won** at 6:44 | tshadow 5 (stages 1–3: 34 / 79 / 45) |
| Whole game, Blue, skill 0.5, seed 11 | **won** at 6:59 | enemy 109, ehit 54, mmark 18, other 18 (stages 1–3: 58 / 114 / 36) |
| Whole game, Crimson, skill 0.8, seed 3 | **won** at 7:23 | enemy 80, ehit 54, tshadow 20 (stages 1–3: 152 / 18 / 77) |
| Whole game, Green, skill 0.6, seed 5 | **won** at 7:27 | enemy 53, mmark 18, ehit 18 (stages 1–3: 138 / 193 / 101) |
| (before the fix in 9) Whole game, Blue, skill 0.5, seed 11 | **stuck** at 3:27 in stage 2 | (pause menu opened by a target tap) |

How to read the attribution:
- "tshadow" is the dive's blast, because the blast is not in the avoid list and the shadow is the nearest avoided
  group.
- "mmark" is mostly the moles' eruptions.

A trace with `bossHp`, `rage` and `bc` every second (`out/autoplay/s4-rage-trace.txt`; same seed, so the same run
as the first row) showed:
- the boss arrives at `st` 110;
- each water takes 12% off its life (28,000 → 17,920);
- the tired phase takes large chunks;
- it gets angry only below half life.

All three ninjas, weapons, fusions, the level-up cards, the result screens and the stage 3 → 4 → win chain ran in
these runs.

Retry was tested in the lab, in a fixture where the hero dies: Game over → tap "RETRY STAGE 4" → `play4` starts again
with stage-4 values reset. The shop and title flows are untouched.

### export (`out/village-survivors-web.zip`)

- `export-web` wrote one self-contained `index.html` (8.3 MB) in 5 s. It contains `play4`.
- I opened it in headless Chrome (file URL, phone size): title, then PLAY, then the hero choice, with no page errors.
  Pictures: `out/pictures/export-title.png`, `out/pictures/export-after-play-tap.png`.

### Pictures of stage 4 (`out/pictures/`)

The `stage4-lab-*` pictures come from test fixtures, phone-portrait or design layout:
- `stage4-lab-start.png`, `stage4-lab-carrying-water.png`, `stage4-lab-thief-knocks-water.png`;
- `stage4-lab-shadow-follows.png`, `stage4-lab-shadow-locked.png`, `stage4-lab-tengu-dives.png`,
  `stage4-lab-tengu-lands.png`, `stage4-lab-tired-hit-it-now.png`;
- `stage4-lab-mole-mark.png`, `stage4-lab-moles-burst.png`.

The others:
- `stage4-map-overview.png`: the whole map, with the oasis and the 3 water spots circled.
- `game-check.png`: every scene, from `check`.
- `out/autoplay/*/NNNN.png`: real runs, every 15–30 s.

**What I see in them.** On a phone, stage 4 reads as clearly as stages 1–3 and looks like the same game: same pack,
same HUD, its own place.
- The orange sand is the strongest ground colour of the four stages, but the light paths, the dark-outlined
  buildings and palms, and the grey, blue and green foes stand out on it. I chose foe colours with that in mind; the
  gold racoon thieves have a pale glow because gold on sand was weak.
- The tengu's red locked ring with its crosshair is the most readable warning in the stage.
- The shadow while it follows is a darker ellipse with a thin orange ring. It is easy to mistake for a dry basin in a
  busy fight, so I made the ring orange instead of cream. A person should judge whether that is enough.
- The goal line "WATER FOR THE OASIS 0/3" is as small as the other stages' goal lines, and on a phone it sits right
  under the boss bar, as in stage 3.
- The stage-4 start banner covers the oasis for 2 s, as other banners do.
- The oasis's three fill levels and the bucket over the hero's head are visible. The water splash effect is a large
  cyan blob that looks plain next to the pixel art.

## 5. Not verified

- No person has played stage 4, on a phone or anywhere. Fun, fairness and whether the shadow warning is readable in a
  crowd are judgments only people can make.
- Sound: the music and the 7 new sounds were chosen by file name. I did not listen to them, and no audio probe was
  run.
- Performance with up to 56 foes plus effects on a weak phone was not measured; the lab ran on 2 CPU cores with no
  GPU.
- The thief knock-away was seen once in the lab and is counted in autoplay runs.
- The "water fell into a house comes back to your feet" rule fired only in the fixture (by accident). A knock-away
  into a wall in real play was not reproduced.
- The full-oasis heal ring: the rule exists and the oasis filled in every run, but the healing itself was not
  measured.
- The angry pattern (second feather ring, whirlwinds) was seen in the lab when the boss started angry. In autoplay,
  "angry at half life" was confirmed by the trace.
- `clamp(x, lo, hi)` in the knock-away formula: the argument order is assumed. The jar landed in bounds, but no edge
  case was tested.
- Only Chromium, desktop headless. No iPhone, no Android device.
