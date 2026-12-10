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
   **B2 — Clearance-aware navigation** (owner decision 2026-12-05, after B merged): `chase.fit`, size-aware routes
   through walls, shared fields, explained failures. Implemented 2026-12-06 (draft PR).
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

### D — professional visual effects and game feel (2026-12-07)

Branch `claude/d-visual-effects`, engine PR #8 and playtests PR #10, drafts, not merged. Answers finding **D1** (no
streak, segment, afterimage or slash; BLINKSTRIKE 08 §1, 09). D2 (an abstract asset family) is not addressed.

- **Baseline (D0):** before D, bursts of squares, flashes, shakes and a dotted `trail`; no ribbon, slash, directional
  impact, curves, styles or budgets. Showcase pictures before/after in `evidence/d/`.
- **Engine (reusable):** `vfx` action (20 presets or named `effects`; `toward`/`from`/`angle`; contact, top, bottom;
  `follow`; owned by its sequence unless `outlive`), six styles (`meta.vfx`, looks only), `streak` ribbons and
  `afterimage` copies, curves over life (also opt-in on `particles`), budgets with critical priority, light devices,
  flashing limit, reduced motion, pools with shared contexts never destroyed; engine moments play presets under a
  style and yield to a rule's own effect of the same kind.
- **Authoring:** validator, catalogue, MCP, CLI, 10 recipes, `docs/agents/vfx.md`, editor panel with live preview.
- **Tests:** vfx.smoke 1–52 (two defect tests); the 270 C onboarding checks unchanged and passing.
- **Demos:** BLINKSTRIKE baseline/minimal/designed (only effects differ) and `vfx-showcase`; bots: no drops.
- **Independent agent:** made Ember Blink from docs only; its doubling and doc findings fixed.
- Not yet played by a person; not measured on a phone. Report: [`d-visual-effects-report.md`](d-visual-effects-report.md).

### C final 2 — tutorial safety, readability and contextual timing (2026-12-06)

Same branch and engine PR #7, not merged; new playtests PR #9 (`spark-courier-c2/`), draft. Started from the owner's
play of Spark Courier C: objective understanding 3/5, instruction proximity 4/5, noticeability of step changes 4/5,
second stage 4/5, timely new mechanics 2/5, Skip/control 1/5 (descriptive mean 3.0/5). The owner's words (Persian):
"I did not see a Skip button to press. The game does not stop during the tutorial, but it should stop so I can read
the text. I lost during the tutorial because I was reading the text. However, it was better and generally okay."

- **Reproduced first:** a slow-reader bot on C lost 2 lives on the PULSE card (29.8 s of game time passed while it
  read; the step held the player still while two drones came) and the last life on the next; at the Hive Core the
  drones came at the moment the lesson did (3 → 0 lives while reading).
- **Engine (reusable):** a reading phase for lessons (default; hints never): the world is frozen (game time, physics,
  rules, sequences, timers, effects), the tutorial's own clock runs; Continue and Skip in the card, finger-sized in
  CSS px; reading → practice; the freeze is owned and released on every exit; tutorial `condition` drops a stale
  queued lesson; validation and quality notes (`dangerous-practice`, `dangerous-reading`, `reading-wait-ignored`);
  diagnostics (`phase`, `frozen`, `readingFor`, `continueButton`); `run_game` passes lesson cards with Continue.
- **Tests:** onboarding-reading.smoke, scenarios 1–35 (40 checks), all pass; on the C-final build 27 of 37 fail. The
  221 earlier onboarding checks are unchanged (they set `reading: "none"` to keep testing the earlier behaviour).
- **Demo:** Spark Courier C2 (A, B and C kept as published). On the exported page, a slow reader (30 s on each of 10
  cards) and a player who skips both win with no life lost; game time does not move while a card is read. Not yet
  played by a person.
- Report: [`onboarding-c-report.md`](onboarding-c-report.md) Part III.

### C final — technical hardening and onboarding UX (2026-12-06)

Same branch and engine PR #7, not merged. Started from the independent review of `8f8ced3` and the owner's play of
Spark Courier A and B. Objective understanding was rated A = 1/5 and B = 1/5. The other criteria were not rated, and
there is no preferred version. The owner's words: "the text must come near the pointing area, I didn't notice that
the text is changing … for new things it must say something".

- **Hardening:**
  - Sequence ownership: run uids, owner, join without adoption, uid-checked stop, `ifStopped`.
  - Gates intersect across owners; a permitted tap reaches only its target; the essential pause button passes.
  - Gates are restored by an explicit scene serial.
  - Tutorial steps can `play` a sequence they own.
  - Events are judged at the moment they happen; `met` is checked before `ifGone`.
  - Ends are bounded per moment.
  - Test files: onboarding-hardening.smoke 48, before the fix 23 pass / 22 fail.
- **UX:**
  - Words sit next to the target: four scored sides, with the HUD, controls and Skip reserved, and hysteresis.
  - A pointer joins the card to its target; there is an edge mode and a panel fallback.
  - Each step enters visibly; reduced motion is respected.
  - A `why` line on each step; `style: "hint"`.
  - Lessons are queued, with diagnostics.
  - Recipes `objective-line`, `lesson-per-level`, `stuck-hint`.
  - 14 onboarding principles for agents.
  - Test file: onboarding-ux.smoke 43.
- **Demo:** Spark Courier C (A and B kept as they were). Bot check on the exported page: all 10 steps beside their
  target, covering nothing. Not yet played by a person.
- Report: [`onboarding-c-report.md`](onboarding-c-report.md) Part II.

### C — onboarding and declarative sequences (2026-12-06)

B2 merged (PR #6) with owner approval. C built on branch `claude/friendly-rubin-qnwfip`, as a draft PR, not merged.
Report: [`onboarding-c-report.md`](onboarding-c-report.md). Finding C1 (no tutorial mechanism) is addressed.

- **Sequences** (`scene.sequences`): steps `do`, `wait`, `when`, `condition`, `together`, with timeouts; one run per
  sequence; anchored waits; a run owns its children, its trigger memory and its held input; `sequenceDone`.
- **Tutorials** (`scene.tutorials`): steps with words, target, gesture, held input and what ends them; drawn by the
  engine (panel, ring or edge arrow, gesture, progress, Skip, tick); first play, versioned, skip, replay, forget;
  `tutorialDone`.
- **Input gates** by kind, per owner, released on every exit; the taught target's tap gets through.
- **Lab**: `onboarding` in every observation. **Authoring**: 7 recipes, docs, editor section, catalogue, checks.
- **Tests**: sequence.smoke 80, onboarding-checks 49. **Authoring benchmark**: the same 3-step tutorial is 6 rules,
  35 actions, 3 helper objects, 3 698 bytes and 2 drafts with rules; 1 rule, 2 actions, 808 bytes, 1 draft with a
  tutorial. It also found a real defect (a step missing an event a rule answered first), fixed (test S).
- **Demo**: Spark Courier A (one-line hint) and B (tutorial), same game otherwise, with two sequences (door, boss
  entrance). Not yet played by a person; no device measurement.

### B2 — final review and navigation hardening (2026-12-06)

Still PR #6, not merged. The review of `a95030e` was checked item by item; 11 of 12 concerns were confirmed and
fixed, and the 12th (per-step budgets described as per-frame) was a wording issue, now corrected. Details are in
[`b2-navigation-report.md`](b2-navigation-report.md) §17.

- **Ownership:** agents keep keys, not class or grid objects. Fields die with their class, and no old grid is kept.
  The grid count has a soft limit of 8, with the excess reported. Routes are capped at 512 cells. `read().memory`
  breaks memory down by part, with nothing counted twice.
- **Cached aims:** re-checked from the current position (0 unsafe of about 70 000, against 1, 17 and 400 before).
- **Recovery:** out of tight spots by swept-box ways only. It stays with `no safe way out` rather than cross a wall.
- **Budgets:** `whyNot` and connectivity are inside the class budget. Budgets are stated per step, not per frame.
- **Wall signature:** an exact compare.
- **Amounts:** checked in every check, in an isolated commit with its own tests.
- **Tests:** `navigation-unit.smoke` (32) and `amounts.smoke` (10) are new; `navigation.smoke` still passes 40/40.
- **Performance:**
  - still 100 agents: 0.48–0.49 ms/frame (was 0.32–0.36; target 0.5);
  - moving 100: unchanged at 0.55–0.61;
  - 300 agents and the cold first second cost more;
  - door worst frame down from 16 to 7.5 ms.
- **Debt:** listed in backlog 1b. No new build was made.

### B2 — clearance-aware navigation (2026-12-06)

B merged (PR #5, 011f6b7) with owner approval. B2 built on branch `claude/friendly-rubin-qnwfip`, as a draft PR, not
merged. New: opt-in `chase.fit` and `chase.ifNoWay`. Walls of the avoid group give a shared 4 px wall mask with
O(1) box tests. Each footprint gets its walkable cells, safe for any centre in a cell, rectangles per axis. Dijkstra
fields are shared per size and goal, with bounded caches and per-step build budgets. Agents follow by string pulling
with a footprint line test. Failures are explained (`too big for the way`, `target walled off`, …). The lab shows
`nav` per entity and `navigation` per observation.

Results:

- **Gap probe:** 260 px gap with a 210 px enemy went from 1/7 to 7/7; 140 px is refused with a reason; 120 px with
  a 72 px enemy went from 5/7 to 7/7.
- **Tests:** `navigation.smoke` (40 checks, scenarios A–K plus legacy) is in `npm test` and CI.
- **Performance, headless:** 100 agents, still target 0.32–0.36 ms/frame (target ≤ 0.5 met); moving target
  0.52–0.60 (narrowly missed); worst rebuild at 40k cells 2.1–5.7 ms in the lab (target ≤ 2 ms missed at the worst,
  met in Node). Legacy p95 of 6–8.5 ms is gone for `fit` chasers.
- **Demo:** "Narrow Ways" (playtests branch).

Report: [`b2-navigation-report.md`](b2-navigation-report.md). Stop at the B2 review checkpoint. C, D, E, F and
audio A3 are not started.

### B — final review and hardening (2026-12-05)

Owner played A/B/C (waves 3/3/5, prefers C, no ratings; not causal proof) and decided: fix B, merge after review,
then B2 clearance-aware navigation, then C; audio A3 deferred. Fixed on PR #5: same-frame spawn reservation with
hard (`maxAlive`, `clearOf`) vs soft limits; the `wallTag` contract (aim lock and strike checks, `ifBlocked`); slot
leaks for hidden/switched-off attackers and hidden/destroyed targets; crowd resolution budget; repeatable
`set_encounter`. New `scripts/encounter-lifecycle.smoke.mjs` (36 checks). Report: `encounters-b-report.md` §14;
B2 plan: [`b2-navigation-plan.md`](b2-navigation-plan.md). Not merged.

### B — encounters: spawning, spacing, attack turns, telegraphs (2026-12-05)

Full report: [`encounters-b-report.md`](encounters-b-report.md) (baseline, audit, Recast/Detour study, design,
compatibility proof, scenarios, performance, path-finding evaluation, BLINKSTRIKE builds, authoring effort, open
issues).

- Baseline (engine 44670fb, lab bot): from wave 4 enemies overlap in a third to half of the steps, nearly fully
  (worst 0.9 of the smaller box), up to 3–4 pressing the hero. Findings B1–B3 above confirmed; B4 (impossible
  progress) is mostly single-contact precision in early waves, crowding in later ones.
- Built (opt-in): spawning rules on `spawn`/`spawner` and places `inView`/`inScene`; chase `space` and `stopAt`;
  behavior `attack` with scene `attackSlots` and the phases prepare → telegraph → active → recover → cooldown;
  trigger `attackPhase`; lab `encounter` measurements; editor fields and warnings; encounter profiles (MCP
  `set_encounter`, CLI `encounter`); recipe `enemy-crowd`.
- Evidence: old games' positions hash identically to 44670fb (5 fixtures); arena of 100: 500 overlapping pairs → 0;
  melee: at most the slots attack, every warning full length, fair turns; 300 chasers 2.5 ms per step headless.
- Limits: big enemies cannot path-find through gaps narrower than two of their cells (pre-existing); crowds that
  cannot overlap queue at chokepoints; device performance and fun unmeasured.
- BLINKSTRIKE: baseline / minimal / redesigned builds in the playtests repository; overlap in late waves 0.58–0.88
  pairs per step → 0–0.01. Awaiting the owner's play.
- Upstream study (owner's supplementary brief): `docs/research/upstream-adoption.md`, backlog
  `docs/roadmap/capability-adoption.md`. Adopted into B: `attack.wallTag` (line of sight) and a crowd grid that
  copes with bosses. Later increments here (C–F) take their items from that backlog where they fit (C: `sequence`;
  D: native VFX primitives with curves; E: swept box cast, named input actions; F: per-system timings, object
  ceiling).

### A2 — audio content, sound design and signal review (2026-12-05)

Why: the owner's Android listening test scored audio 0/10 on both BLINKSTRIKE builds ("no difference"). Measured
explanation (§4 below): increment A changed the *mix* only (±0.12 semitone variation, ducking, merging); every sound
was still the same short synthesised blip, so the two builds really sounded almost the same.

**§3 Review of increment A (PR #4), with fixes.** All numbers are measured on the real runtime rendered offline
(`renderOffline` → `audioProbe`), not from telemetry (`audioState` only says what the engine *decided*).

| Finding | Measured before | Fix | Measured after |
|---|---|---|---|
| Effects slider applied twice (on the sound and on the bus) | slider 0.5 → −12 dB, 0.25 → −24 dB | applied once, on the bus | −6.02 dB, −12.04 dB; legacy games: slider 0.5 = volume 50 exactly |
| Important sounds never dropped → unbounded | 60 important sounds → 60 voices | 24 voices, 4 reserved for important ones; past that an important sound replaces the oldest ordinary one (20 ms fade); a hard cap of 48 for every game | 25th ordinary → limited; important: 4 reserve, then replace; legacy cap 48 |
| Crossfade with exponential ramps from 0.0001 | a hole at −56 dBFS mid-fade | equal-power sin/cos curves, fade-in starts when the decoded parts start | no 100 ms window below −40 dBFS in a 1 s fade |
| First sound after the graph was built | ≈16 dB quieter (Chrome's compressor starts clamped) | `prime()` builds the graph on configure/unlock | first sound at full level |
| Pile-up of 60 sounds with a mix | — | safety limiter (−3 dB, ratio 20) after the glue compressor, trim 0.89 | peak −1.79 dBFS, 0 clipped samples |
| Voices kept across a restart in the lab | 2 stale voices | `setAudioClock` resets voices | 0 |
| Decoded-clip cache unbounded | — | capped at 96; long music (> 4 MB) streamed through a media element | — |
| Kenney sounds with forged variants passed provenance | passed | every file (src + variants) compared byte for byte | caught |

Old games without a mix: measured, not changed — the same 60-sound pile-up peaks at +1.17 dBFS with 19 clipped
samples (as before increment A).

HTML → Web Audio risks (documented, not all fixable here): on iOS the silent switch now mutes the music too (it
always muted effects); decoded music costs memory (the 123 s boss piece ≈ 24 MB decoded); iOS "interrupted" state is
resumed on the next touch; not run on a phone yet.

**§4 Audit of the existing audio (measured, offline render, mix on, variation 0).**
- 20 built-in effects: all synthesised, 0.02–0.76 s long, active RMS −35 dB (whoosh) to −20 dB (boom), peaks −18
  to −5 dBFS, single dominant tone (e.g. coin 988 Hz, slash 3.1 kHz, boom 103 Hz), none clips. Full table:
  `scripts/audio-library/README.md`.
- 8 built-in pieces: RMS −20 to −19 dBFS, peaks −10 to −8 dBFS, brightness −50 (dungeon) to −39 dB (happy).
- BLINKSTRIKE: 40 audio actions; the most frequent action (blink) layers three sounds (dash feedback + whoosh 55 +
  knock 40); kills one slash at 45 with no pitch change; 10 buttons `click`; gunners tick + laser at once; title calm,
  arena tense, game over mystery, boss dungeon. `blinkstrike-engine-a` differed only in `meta.audio`.

**§5 Curated library** (`src/editor/packs/arcade-audio/`, 3.3 MB): 40 effects (59 files with variants) and 5 music
loops, all CC0 from OpenGameArt: Juhani Junkala (512 SFX, 12 Music Loops, Boss Battle) and Kenney (Sci-Fi Sounds,
63 Digital SFX, Interface Sounds, 85 Jingles). Every archive and file has its page, author, licence and sha256 in
`src/format/audio-library.json`; `AUDIO-CREDITS.md` is generated. Built reproducibly by
`scripts/audio-library/build.mjs` (effects: RMS −15 dBFS, leading silence trimmed, 10 ms fade-out, 96 kbps mono;
music: −16 LUFS, measured loop points, 80 kbps). Two families (retro, neon) plus shared cues. Music: menu 21 s,
calm 69 s, energetic 55 s, intense 20 s, boss 123 s. Nothing replaces an existing sound; kenney.nl itself refuses
automated downloads (403), so the OpenGameArt mirrors of the same CC0 packs were used.

**§6 Profiles** (`src/format/audio-profiles.json`): retro-arcade, neon-arcade, minimal-electronic (engine sounds, no
files). A profile sets `meta.audio` (mix + `profile` + `sounds`: one sound per moment, played by the engine's moments
and the `feedback` action) and stores the role sounds; overrides per moment or role. `set_audio_style` (MCP),
`game.mjs audio-profile` (CLI).

**§7 Discovery and audition.** `sounds` lists the library (`arcade:` ids with role, family, length, variants,
author, licence); `use_sound arcade:…` stores one with its variants, volume and loop. `audio_probe` measures a
rendered scenario. The audition page (`scripts/audio-library/audition.mjs`) plays every sound and variant, music
with intensity and crossfades, strike ×8, strike ×20 fast, combo 0→12, a ten-second fight per profile (and with the
old engine sounds), volume sliders and ducking.

**§8 `blinkstrike-audio-designed`.** The neon-arcade profile plus 30 rules' audio redesigned (listed in its README);
`check-audio-only.mjs` proves the project is identical to `blinkstrike-engine-a` once audio is removed.

**Tests.** `audio.smoke` 63 checks (signal-level: gain, legacy equivalence, non-silence, pitch, clipping, voices,
loop seam, crossfade, stop fade, intensity, ducking and recovery, library licences and hashes, provenance, profiles);
`mcp.smoke` +4 (library search, `use_sound arcade:`, `set_audio_style`, `audio_probe`).

Not done or not verified:
- **No listening.** Nothing here was heard by anyone; no agent can hear. The choice of sounds is from their names,
  their authors' descriptions and measurements. The ≥5/10 target is the owner's to judge.
- Not run on a phone. The editor grows from 4.9 to 9.4 MB (the library is inlined); the player is unchanged.

### A — audio foundations (2026-12-05)

Done:
- **A1 fixed.** `playMusic` plays built-in music.
  - BLINKSTRIKE lab fixture (the run starts at wave 5; labelled, used only to reach the boss): engine `cdae381` gives
    `tense` throughout; this branch gives `tense → dungeon`.
- **A2.** `unlockAudio()` runs in pointer down, pointer up and key down, with the silent sample iOS needs.
- **A3.** Music plays through Web Audio for every game: gapless loops, its volume obeyed on iOS, and crossfades
  (`playMusic.fade`; 0.8 s under a mix, a cut without one, as before).
  - Built-in pieces play as three parts (bed, drums, tune) through the same soft-limit curve as their WAV. The parts
    of `music.ts` add up to the old mix, sample for sample. Measured: the WAV differs by at most 1 LSB of 32767,
    from float summation order.
  - An `<audio>` element is kept only as a fallback.
- **A4/A5.** `meta.audio`, the mix, written for new games by the authoring defaults:
  - music, effects and UI levels into one limiter;
  - variation (default 8);
  - at most 4 copies of a sound, and copies within 30 ms merged;
  - 24 voices in all;
  - ducking under `lose`, `win`, `boom` and any sound played with `duck`.

  `playSound` gained `pitch` (semitones, a formula too), `vary`, `channel` and `duck`. Games without `meta.audio`
  keep their levels; they get pitch and variation only if a rule asks.
- **A6.** `musicIntensity` (0–100, a formula too, over `seconds`):
  - built-in pieces: drums come in from 34, the tune from 67;
  - music of one's own: a low-pass filter from 600 Hz to 20 kHz.
- **A7.** `sounds` and `use_sound` (MCP), and `game.mjs sounds|sound` (CLI): every built-in effect and piece, and the
  Kenney CC0 recordings, found by intent (`src/format/sounds.json`). Stored recordings pass restricted provenance.
- **Lab.** The observation has `audio`: music, parts started, intensity, voices, and the last sounds with
  played/merged/limited.
- **Editor.** The game panel turns the mix on and sets its levels; music previews from its parts.
- **Docs.** AGENTS-GAMES, start-here and GUIDE-fa.
- **Tests.** New `audio.smoke` (25 checks); `mcp.smoke` +2 (sounds, use_sound).
- **Tooling (K1, K2).** `check` scans custom behaviors for spawns and warns about sub-rules under `otherwise`.
- **Comparison build.** `bazisaz-playtests/blinkstrike-engine-a/` is the same project with `meta.audio` added
  (verified: the only difference), exported and verified by the official exporter. The original is untouched.

Not done or not verified:
- **No listening.** Nobody has listened to any of this. The levels (music 60 → 0.33 of full scale, clips 0.4,
  limiter −14 dB) are engineering choices, not tuned by ear.
- **Not run on a phone.** iOS behaviour (unlock, music volume, the mute switch silencing Web Audio) is not verified on
  a device.
- **No new recordings.** The sound collection is not larger: only the existing Kenney recordings were exposed. Better
  built-in sounds need listening tests first, so that a large number of untried sounds is not added.
- **Voice priorities beyond "important sounds are never dropped".**

Authoring effort, before and after:

| Task | Before (`cdae381`) | After |
|---|---|---|
| Boss music | `playMusic music:dungeon`: accepted, silent at run time | works; `fade` crossfades |
| Kill sound rising with the combo | not possible | `"pitch": {"formula": "min(12, combo)"}` on the same `playSound` |
| Music following the waves | not possible (one rendered mix; switching restarts it) | one `musicIntensity` action with a formula |
| Find a sound for "explosion" | read the 20 names in the catalogue | `sounds` with search `explosion` → `boom`, with what it is |
| Use a Kenney recording | editor only | `use_sound kenney:magic` (provenance: pack) |

## D-Final implementation in progress — 2026-12-07

Codex continuation `codex/d-final` begins at PR #8 head `ac3f32e1365f66f2312a15ca8168bd1e90e42e39` and integrates main `f3c86c44915c0477ae7a8b4375b9b29670423ef3` through merge `42cb094`, preserving historical records. Baseline build and all 52 D VFX scenarios passed. Focused probes reproduced same-frame shape-array growth (96 against hard cap 60), critical pending-queue growth (960 against cap 96), and shape-pool instance/definition retention. Fixes also cover inactive/restarted trail heads and the arbitrary reduced-motion screen alpha cap of 0.06. Five focused probes pass. Detailed evidence, verification status and remaining acceptance work are in `docs/milestones/evidence/d-final/STATUS.md`. D-Final remains incomplete. Full regression and memory investigation are in progress. Warning fallback, event-aware feedback semantics, complete ownership audit, visual improvements, new playable exports and human re-evaluation remain open. No D-Final acceptance or merge is recorded.

## D-Final continuation — implemented, measurement/review gate open (2026-12-08)

Groups1–4 now implement finite essential warnings, execution-aware override semantics, sequence run ownership, resource cleanup, contact slash taper/entrance, actual-phase direction/progress warnings, combined motion limits and transformed pointer mapping. Official exports are in draft playtests PR11; original Ember and historical comparisons are preserved. An independent clean-context authoring trial completed with actual locked-aim/dodge/contact evidence; its validation/tooling friction is recorded. Runtime a47f65e passed full CI (build+31 test suites); later teardown-retainer correction is being measured and final CI will be checked. A probe-owned handle and player pagehide capture were distinguished by heap root paths; after the correction, released Game/VFX and retained visual classes reach zero in the teardown preflight. This does not substitute for the ongoing matched workloads and long rendered soak. Current evidence and limitations are in d-final/STATUS.md, RESOURCE-AUDIT.md and COVERAGE.md. Owner scores remain slash3/warnings3/other9 criteria4, preferred Designed C. No merge or D closure; E/F/Audio A3 remain deferred.

## D-Final completed measurements — 2026-12-08

The current consolidated review packet is [FINAL-REVIEW.md](evidence/d-final/FINAL-REVIEW.md). All14 focused memory cases,7×3 production performance runs, rendered1203.507s churn+122.576s idle and a shorter baseline reference completed. Final12014 requests; true-idle six active counts/warnings0; released Game/VfxSystem/Graphics/GraphicsContext/Text0. Heap warm-up/cache details and saturated performance regression are explicit, not treated as phone measurements. Runtime6d16428 full CI48030584450 passed build+31 test jobs. Final artifact/test evidence verification is tracked in the review packet. Owner scores remain unchanged; independent review and re-evaluation are still required. No merge/E/F/A3.

## E0/E1 — touch/input checkpoints (2026-12-08)

D is closed on main b18b9a2 with seven actual4/5 ratings, both distinct games enjoyed, no comparative winner. E0 a131cbd reproduces real limits with strict small fixtures. E1 a7663c4 implements CSS-only hit areas, bounded nearest assistance, pointer snapshots/formulas/lifecycle, capture/focus cancellation and independent fingers;28 input+2 editor checks pass alongside original D60, amounts and catalogue. Research revisits pinned sources/tests; no dependency or copied code. Current scope/evidence/commands and next E2–E4 work: evidence/e/STATUS.md. No E human validation, merge, F or Audio A3.

## Increment E — implementation/review checkpoint (2026-12-08)

Professional touch, bounded target assistance, declarative pointer snapshots, conservative swept gameplay, explicit hits/overlap lifecycle and persistent Lab gestures/selective observations/diagnostics/scripted tests are implemented on draft PR10. See [E report](e-touch-collision-playtest-report.md) and [durable status](evidence/e/STATUS.md) for exact commits/tests/current CI, limitations and verified artifacts. One independent source-free game-making trial succeeded; no E human ratings or independent implementation approval is implied. D/DFinal acceptance remains seven4/5 ratings on Galaxy S23 Ultra; both accepted games were enjoyed, no comparative winner. Resource evidence is short and targeted; B2/D performance debts, F and Audio A3 remain deferred. Stop at E review; no merge.

## Increment F consolidation — current checkpoint

F0–F3 source/evidence: [STATUS](evidence/f/STATUS.md), [baseline audit](evidence/f/AUDIT.md), [performance](evidence/f/PERFORMANCE.md). K3/K4 reproduced before correction; K5 general atomic transactions extend existing incremental/bulk tools. B2/D performance debts are measured and retained rather than resolved by weaker clearance/warnings. Profiling is optional/bounded, and<2% disabled overhead is not established by noisy measurements. Selective Lab views, structured repairs, compact discovery and two existing recipes are implemented/tested.

F4 is the single exploratory three-method pilot, not the complete Agent Efficiency platform; final verification/CI and independent review remain F5 gates. Reuse accepted BLINKSTRIKE Designed Final/Ember Blink/E artifacts for the Milestone2 demonstration instead of a redundant showcase. Owner's D seven4/5 and E nine4/5 on Galaxy S23 Ultra remain accepted, without a comparative winner or invented F ratings. Audio A3 remains deferred. No automatic merge or declaration of M2 closure/M3 implementation.
