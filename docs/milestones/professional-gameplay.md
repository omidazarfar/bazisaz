# Milestone 2: Professional Gameplay Experience — investigation, plan and progress

Started 2026-12-04 from `main` at `cdae381` (Good by Default merged). Branch `claude/friendly-rubin-qnwfip`.
Nothing is merged without the owner. The final independent game-making experiment is NOT run here.

## 1. Evidence

Three games have been scored by the owner on a real phone. Each was made by a different designer, so a change in
score is not evidence about the engine alone.

| | Needle Run | Needle Run improved | BLINKSTRIKE |
|---|---|---|---|
| Weighted total / 100 | 3 | 13.5 | 48 |
| Audio and feedback / 10 | 0 | 0 | 0 |

Owner on BLINKSTRIKE: "the audio was not good at all", "sometimes enemies were so close together that it was
practically impossible to progress", "no effective tutorial, it took me a while to understand the game".

Sources read: `bazisaz-playtests/blinkstrike/docs/06`–`09`, `project.json`, the generators in `build/`, and the
engine at `cdae381`.

## 2. Findings, classified

Key: **ED** engine defect · **MC** missing capability · **ID** inadequate default · **AL** asset limitation ·
**AD** authoring difficulty · **TL** tooling limitation · **GD** game-design mistake · **UH** unverified hypothesis.
"Reproduced" means confirmed here, in code or by a run. "Reported" means taken from the game maker's report and not
yet reproduced.

### Audio (P0)

| # | Finding | Kind | Evidence |
|---|---|---|---|
| A1 | `playMusic` with built-in music (`music:dungeon`) does nothing at run time. `check` accepts it, but `run` returns early unless the id is a sound *asset*. BLINKSTRIKE's Warden music never played, and neither did the switch back to `music:tense`. | **ED** | Reproduced in code: `src/blocks/actions/playMusic.ts`, `run`. |
| A2 | The audio context is created inside the first `playSound`, which runs in the game loop, not inside a touch handler. No touch handler unlocks Web Audio; only the music element is retried, and that happens on `pointerdown`. A touch `pointerdown` does not count as a user activation (only `pointerup`/`touchend` do), so iOS Safari may keep every sound effect silent. | **ED**, effect on device **UH** | Reproduced in code: `sound.ts` `playSound`, `Game.listen`. No iOS device here. |
| A3 | Music is an `HTMLAudioElement` looping a WAV. iOS ignores `volume` on media elements, so the 0.6 music level and the game's music slider do nothing there. A media element's loop also has an audible gap on many browsers. Changing music is a hard cut, with no crossfade. | **ED/ID** | Reproduced in code: `setMusic`. The gap and iOS behaviour are platform facts, not heard here. |
| A4 | There is no common mix. Built-in effects play at 0.32 through a compressor. Added clips play at 0.8 straight to the speakers. Music plays at 0.6 × full-scale WAV. Nothing ducks the music under an important sound. | **ID** | Reproduced in code. Relative loudness has not been listened to. |
| A5 | Every repeat of a sound is identical, with no pitch, rate or variation, and there is no voice limit. Ten kills in a frame start ten identical copies at once (a "machine-gun" effect). BLINKSTRIKE wanted the kill pitch to rise with the combo. | **MC** | Reproduced in code. Reported as limitation 4. |
| A6 | Music cannot change intensity. A built-in piece is one rendered mix of eight bars (about 13–25 s) that repeats with no variation. | **MC** | Reproduced in code: `music.ts`. |
| A7 | The built-in effects are simple synthesised chip-style tones. The CC0 Kenney sounds that are in the repository can be reached only through the editor, not by agents. | **AL/TL** | Reproduced. Subjective quality cannot be judged without human listening. |
| A8 | In BLINKSTRIKE, most of the moment-to-moment sound came from the `arcade` feedback profile: `hit`, `pop` and `slash` on every kill. Its two music tracks were `calm` and `tense`. | context | `project.json`. |

### Encounters (P0)

| # | Finding | Kind | Evidence |
|---|---|---|---|
| B1 | Spawn placement: the game's own `anchor_far` formula keeps portals ≥ 256 px away horizontally, but it has no minimum separation between portals. A pack (`repeat` of up to 1 + wave/3 enemies) can open on almost the same spot, and nothing checks local density. | **GD** + **MC** (no spawn-constraint capability) | `build/final.py` lines 237–260. |
| B2 | `chase.spread` measures centre-to-centre distance and ignores size. BLINKSTRIKE used 80 px for enemies 104–128 px wide, so enemies at "spread" distance still overlap. The push is limited to 1.5 × speed while the pull toward the hero is at full speed, so a crowd settles in an overlapping ring around the hero. | **ID** + **AD** | `chase.ts` lines 41–69. Not yet measured in the lab. |
| B3 | No cap on how many enemies attack at once, no threat budget and no player-safe radius at spawn time. The wave director had to compute caps with variables. | **MC** | `final.py` cap/director rules. |
| B4 | "Practically impossible to progress": owner's observation. The game maker's human-paced bot died in wave 3, barely better than random tapping. Likely cause: crowding near the hero (B2) together with only 3 charges. | **UH** | Report 06, cycle 9 and final table. To be measured with the density diagnostics (E). |

### Onboarding (P0)

| # | Finding | Kind | Evidence |
|---|---|---|---|
| C1 | No tutorial mechanism. A one-line how-to and wave banners were all the game had. Building a step-by-step tutorial with rules is possible but needs many low-level rules: highlight, wait for action, block other input, advance. | **MC** + **GD** | `project.json`, owner feedback. |

### Visuals, touch, lab and tooling (P1)

| # | Finding | Kind | Evidence |
|---|---|---|---|
| D1 | No streak, segment, afterimage or slash visual. A `trail` of dots was used. | **MC** | Report 08, item 1. |
| D2 | No abstract or energy asset family. Dark minimal silhouettes vanish on dark skies. | **AL** | Report 08, item 14. |
| T1 | Tap targets equal the drawn size. There is no larger touch area, no "nearest within N px" and no aim assist. | **MC** | Report 08, item 3. |
| T2 | Fast `glide` can pass through thin objects (tunnelling). There is no swept collision and no segment query. | **MC** | Report 08, item 2. |
| L1 | Lab: taps and keys only, with no hold, drag, swipe or multitouch. There are 128 observations per session, each with a PNG. Object values are not observed. `ran:false` sub-rules are listed among recent rules. | **TL** | `LAB_LIMITS` in `scripts/playtest.mjs`. Report 08, items 5–7. |
| K1 | "Prefab is never made" for prefabs spawned in custom behaviors. | **TL** (defect) | Reproduced: `issues.ts` scanned scene rules only. **Fixed** in this milestone. |
| K2 | A sub-rule under a rule with `otherwise` never runs when the condition fails. This is documented, but easy to get wrong. | **AD** | Reproduced: `Game.runRule`. `check` now warns. **Fixed.** |
| K3 | Fixed-object `moveTo` ignores the tall-screen third-shift. | **ED** (reported) | Not yet reproduced. |
| K4 | The achievement banner covers the top HUD. | **ID** (reported) | Not yet reproduced. |
| K5 | Python generators: they write only declarative JSON with official blocks (`build/bz.py`, `final.py`). This is not executable gameplay code, and `check --restricted` passed. They were used because building around 300 rules and 40 objects by single MCP/CLI calls is slow, and because a builder's helpers (ids, refs, sub-rules) do not exist in the official tools. | **AD** | `build/*.py`, report 07. |

## 3. Plan (in dependency order; each increment its own commits, tests and draft PR)

1. **A — Audio foundations** (this session):
   - one mixer with music, effects and UI channels;
   - unlock on a gesture;
   - gapless Web Audio music with crossfades;
   - fix A1;
   - pitch and variation per sound;
   - voice limits and priorities;
   - ducking;
   - music intensity layers for the built-in pieces;
   - agent-facing sound discovery with intent search, including the Kenney sounds.

   Old games keep their mix unless they opt into `meta.audio`. Fixes A1–A3 apply to every game, because they are
   defects.
2. **B — Encounters**:
   - spawn constraints (minimum separation, distance from the player, density check);
   - a concurrent cap per group;
   - a size-aware `chase.spread`;
   - attack slots;
   - telegraph windows.

   Starts with lab measurements of BLINKSTRIKE crowding.
3. **C — Onboarding**: a declarative `tutorial` with steps of the form "highlight X, show a gesture, wait for
   action Y, limit input". It can be skipped, replayed and saved.
4. **D — Visuals**: streak, afterimage, slash, impact ring, glow pulse; an abstract arcade family in the minimal
   style.
5. **E — Touch and lab**:
   - touch padding, nearest-target selection, aim assist and swept glide;
   - lab: pointer down, move and up, hold, drag and swipe; state-only observations; object values;
     evaluated versus executed rules; diagnostics for density, idle time, damage and feedback.
6. **F — Diagnostics and demonstrations**:
   - K3 and K4;
   - authoring batch helpers;
   - a BLINKSTRIKE comparison build published beside the original, with engine changes kept separate from design
     changes.

## 4. Progress log

(newest first)
