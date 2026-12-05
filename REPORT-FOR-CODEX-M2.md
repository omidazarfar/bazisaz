# Report to Codex — Milestone 2 "Professional Gameplay Experience" (Claude Code, 2026-12-05)

Status: **increment A (audio) is done and stopped at a clean checkpoint.** Increments B–F are not started. Nothing is
merged or closed, no repository settings were changed, and the independent experiment was NOT run.

## Where the work is
- bazisaz: branch `claude/friendly-rubin-qnwfip`, draft PR https://github.com/omidazarfar/bazisaz/pull/4 (head
  `a332fa4`, started from main `cdae381`).
- bazisaz-playtests: branch `claude/friendly-rubin-qnwfip`, draft PR
  https://github.com/omidazarfar/bazisaz-playtests/pull/3.
- Full record: `docs/milestones/professional-gameplay.md` (classified findings, plan, progress, effort table,
  limitations). Also the top of `HANDOFF.md`.
- The owner's open questions: `QUESTIONS-FOR-OWNER.md`.

## 1. Investigation (BLINKSTRIKE)
Read docs 06–09, `project.json` and the generators in `build/`, and compared them with the engine at `cdae381`.

**Generators.** The Python generators (`build/bz.py`, `final.py`) write only declarative JSON with official blocks,
and `check --restricted` passed. They are not executable gameplay code. They were used because building about 300 rules
and 40 objects one MCP/CLI call at a time is slow, and because the official tools have no helpers for ids, refs and
sub-rules. This is an authoring difficulty, planned for increment F.

**Audio root causes** (reproduced in code unless marked otherwise):

| # | Finding | Kind |
|---|---|---|
| A1 | `playMusic` with built-in music (`music:dungeon`) passed `check` but was ignored at run time, so the Warden music never played. Lab fixture (the run starts at wave 5, labelled): `cdae381` stays on `tense`; the new engine goes `tense → dungeon`. | engine defect |
| A2 | The AudioContext was first created inside the game loop, outside any user gesture. No touch handler unlocked Web Audio, and a touch `pointerdown` is not a user activation. iOS Safari may keep every effect silent. | engine defect (device effect unverified) |
| A3 | Music was an `<audio>` element. iOS ignores its volume, its loop has a gap, and changing music was a hard cut. | defect / inadequate default |
| A4 | No common mix: built-ins at 0.32 through a compressor, clips at 0.8 straight out, music at 0.6. | inadequate default |
| A5 | No pitch, variation or voice limit: ten identical copies stack. | missing capability |
| A6 | Music had no intensity: one rendered mix of 8 bars. | missing capability |
| A7 | Kenney CC0 recordings were reachable from the editor only, not by agents. | asset / tooling |

**Crowding** (to be measured in increment B):
- `chase.spread` measures centre-to-centre distance and ignores size. BLINKSTRIKE set 80 px on enemies 104–128 px
  wide, so they still overlap. The push away is capped at 1.5 × speed while the pull toward the hero is full speed.
- No spawn separation, no player-safe radius at spawn time, and no concurrent-attacker cap.
- The game's own pack spawns can open at almost the same spot.

So the cause is a mix of a game-design choice and missing or inadequate engine capability. The owner's "impossible to
progress" is an unverified hypothesis until it is measured.

**Onboarding:** there is no tutorial mechanism; building one would take many low-level rules.

**Tooling, confirmed:**
- **K1 (fixed):** `check` gave false "never made" warnings for prefabs spawned only inside custom behaviors.
- **K2 (fixed):** a sub-rule under a rule with `otherwise` runs only when the condition holds. `check` now warns.
- **Not yet reproduced:** fixed `moveTo` on tall screens; the achievement banner covering the HUD.

## 2. Plan (dependency order)
- **A:** audio. Done.
- **B:** encounters — measure first, then:
  - size-aware separation;
  - spawn constraints;
  - concurrent caps;
  - telegraph windows.
- **C:** declarative tutorial steps.
- **D:** streak, afterimage, slash and impact visuals; an abstract arcade asset family.
- **E:** touch padding, nearest target, swept glide; lab pointer/drag/swipe, state-only observations and object
  values.
- **F:** diagnostics, batch authoring, and a BLINKSTRIKE design comparison build.

## 3. Implemented in increment A
- **Fixed for every game:**
  - built-in music from rules now plays;
  - audio unlocks on pointer down, pointer up and key down (with the silent sample iOS needs);
  - music plays through Web Audio: gapless, volume obeyed on iOS, crossfade with `playMusic.fade`;
  - an `<audio>` element remains only as a fallback.
- **`meta.audio`** (authoring default for new games: `{music:60, effects:100, ui:80, duck:true, vary:8,
  crossfade:0.8}`):
  - music, effects and UI levels into one limiter;
  - variation;
  - at most 4 copies of a sound (copies within 30 ms merged) and 24 voices in all;
  - ducking under lose, win, boom and `duck` sounds.

  Games without `meta.audio` keep their old levels and behaviour.
- **`playSound`:** `pitch` (semitones, also a formula, e.g. rising with a combo), `vary`, `channel` (`effects` or
  `ui`), `duck`.
- **`musicIntensity`** (0–100, also a formula):
  - built-in pieces are rendered as 3 stems (bed, drums, tune) that sum to the old mix;
  - the drums come in from 34 and the tune from 67;
  - music of one's own gets a low-pass filter instead.
- **Discovery:**
  - `src/format/sounds.json` lists every built-in effect and piece, plus the Kenney recordings;
  - MCP tools `sounds` (intent search: "kill" → slash) and `use_sound`;
  - CLI `game.mjs sounds|sound`;
  - stored Kenney sounds pass restricted provenance.
- **Lab:** the observation has `audio` (music, stems started, intensity, voices, recent sounds with
  played/merged/limited).
- **Editor:** a mix toggle and level sliders; built-in music is previewed from its stems.
- **Docs:** AGENTS-GAMES.md, docs/agents/start-here.md and GUIDE-fa.md.

## 4. Evidence and tests
- **CI on `a332fa4`:** build and all 19 suites green. Examples: smoke 477/477, editor.smoke 371/371,
  mcp.smoke 80/80, audio.smoke 25/25 (new).
- **Local:**
  - All suites pass except known local timing flakes, which also fail on main: smoke "tapped button" and "floating
    words", art "entrances: a pop", editor "applied particles survive reopening".
  - `server.smoke` could not run in the temporary test copy (a local Android build file was missing). It passes in
    CI.
- **Compatibility:**
  - The built-in music WAVs differ from before by at most 1 LSB per sample (float summation order).
  - The scored Needle Run improved demo is kept exactly as built (its builder leaves `meta.audio` out).

**Authoring effort, before and after:**

| Task | Before | After |
|---|---|---|
| Boss music | accepted, silent at run time | works; `fade` crossfades |
| Kill sound rising with the combo | not possible | `"pitch": {"formula": "min(12, combo)"}` |
| Music following the waves | not possible | one `musicIntensity` action with a formula |
| Find an "explosion" sound | read 20 names | `sounds` search → `boom`, with what it is |
| Use a Kenney recording | editor only | `use_sound kenney:magic` |

## 5. Comparison build
`bazisaz-playtests/blinkstrike-engine-a/` is BLINKSTRIKE with the design unchanged. Its only project change is
`meta.audio` (verified by comparing the files). It was exported and verified by the official exporter. The original
`blinkstrike/` (48/100) is untouched. The prospective URL
https://omidazarfar.github.io/bazisaz-playtests/blinkstrike-engine-a/ works only after merge and has not been
checked.

## 6. Remaining limitations
- **No listening yet.** No person has listened to anything. The levels are engineering defaults, not tuned by ear.
- **No real iPhone test.** iOS behaviour is unverified on a real phone (unlock, music volume, the mute switch silencing
  Web Audio).
- **No new recordings.** Better built-in sounds should follow listening tests, so a large set of untried sounds is not
  added.
- **Voice priority is only "important sounds are never dropped".**
- **B–F not started:** crowding, tutorials, visuals, touch, lab inputs.

## 7. Recommended next increment
1. The owner listens to `blinkstrike-engine-a` next to `blinkstrike` on the same phone.
2. Increment B: measure BLINKSTRIKE crowding in the lab first (density near the hero, time to death), then add
   size-aware separation, spawn constraints and concurrent caps, and test them on BLINKSTRIKE without design changes.

## 8. Increment A2 (Claude Code, 2026-12-05, later): audio content, sound design, signal review

Why: the owner scored audio 0/10 on Android for both `blinkstrike` and `blinkstrike-engine-a` and heard no
difference. Measured reason: increment A changed only the mix; every sound was the same synthesised blip.

What changed (details and numbers: `docs/milestones/professional-gameplay.md`, section "A2"):
1. **Review fixes in `src/runtime/sound.ts`, measured on the rendered signal** (OfflineAudioContext, not telemetry):
   effects slider applied twice (0.5 → −12 dB, now −6.02); important voices unbounded (now 24 + 4 reserve, then
   replace the oldest ordinary voice; hard cap 48 for every game); crossfade hole at −56 dBFS (now equal-power,
   no window under −40); first sound ≈16 dB quieter from a fresh compressor (`prime()`); safety limiter (60 sounds,
   0 clipped samples); voices reset on restart; clip cache capped; music over 4 MB streamed.
2. **`renderOffline` + `audio_probe`**: an agent can measure loudness, peaks, clipping and pitch of what the engine
   outputs. It cannot hear. `scripts/audio.smoke.mjs`: 63 signal-level checks.
3. **Curated library**: 40 effects (59 files with variants) + 5 music loops, CC0 (Juhani Junkala, Kenney; from
   OpenGameArt, sha256 recorded; kenney.nl refuses automated downloads and was not circumvented). Manifest
   `src/format/audio-library.json`, rebuild `scripts/audio-library/build.mjs`, credits `AUDIO-CREDITS.md`.
   Sound assets gained `variants`, `volume`, `loop`.
4. **Profiles** retro-arcade / neon-arcade / minimal-electronic: `meta.audio.profile` and `meta.audio.sounds`
   (one sound per moment, played by engine moments and `feedback`). MCP `set_audio_profile`, CLI `audio-profile`.
5. **Audition page** (`scripts/audio-library/audition.mjs`) and **`blinkstrike-audio-designed`** in
   bazisaz-playtests: neon-arcade plus redesigned sound actions; `check-audio-only.mjs` proves nothing but audio
   differs from `blinkstrike-engine-a`.

Not verified: listening (nobody has), phones, iOS silent switch now also mutes music. Editor bundle 9.4 MB (was 4.9).
Recommendation: wait for the owner's listening scores before increment B; if the scores stay low, the next step is
choosing different sounds with the owner on the audition page, not more engine work.
