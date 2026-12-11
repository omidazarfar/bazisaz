# M3.B-Final review: verified knowledge hardening, Last Lamp diagnosis, feedback learning

Branch `claude/friendly-rubin-qnwfip` (engine PR #13). Reviewed head before this work: 7cef439; last full CI before
it: eeeb535 (run 48851165813). Review findings: main b98703d. Human ratings: main 445a1c5 (preserved unchanged in
`PROJECT-STATE.md`). Final CI: run 48890776293 succeeded on 2658533 (see the end of this file).

| State | What |
|---|---|
| Implemented | F1–F3 corrections; `blocked-tap-unexplained` design fact/concern; Last Lamp Final (official batch) |
| Tested | m3b-repairs 23/23, m3b-design 17/17, learning 60/60 and mcp 96/96 locally; full CI 57/57 jobs passed; Lab runs below |
| Independently reviewed | Not yet (this checkpoint is for that review) |
| Human validated | M3.B ratings A/B/C only (partial acceptance). Last Lamp Final: **not played by anyone** |
| Merged | Nothing in this checkpoint |

## Human evidence (preserved, not reinterpreted)

Ratings (12 criteria, in order: enjoyment, desire to continue, decisions, depth, variety, fairness, progression,
objective clarity, controls, graphics, readability/feedback, smoothness): A Petal original
[1,1,1,2,1,1,1,3,2,2,2,5] = 22/60; B Petal designed [2,2,3,3,3,3,3,3,4,3,3,5] = 37/60; C Last Lamp
[3,3,4,3,3,3,3,3,3,3,3,5] = 39/60; C preferred. Raw feedback: «بازی اول که اصلا خیلی ساده و الکی، بازی دوم هم خیلی
جالب نبود، حتی بازی سوم هم خیلی جالب نبود، ولی باز بهتر از بقیه بود، اما یه جایی خیلی سخت شد و بعدش هرجی میزدم روی
شبح ها از بین نمیرفتن و کار نمیکردن، باید چتدبار میزدم». Relative improvement for these games only; smoothness 5/5 is
not measured FPS; M3.B human acceptance is partial.

## F1 — Repair version compatibility and retrieval

1. **Reproduction** (`final-repro-repairs.json`, at 7cef439, a book variant with one record at formatVersion 4):
   explicit id lookup fell back to `book.records.find()` and returned the incompatible active record;
   `includeInactive` returned it too; `repairHints()` was called by check_game without the project version.
2. **Root cause.** The compatibility filter applied to the active list only; the id path and `includeInactive`
   path bypassed it; check_game passed no version.
3. **Correction** (94ac46c, `server/repairs.mjs`, `server/mcp.mjs`, `scripts/game.mjs`). `compatibility(record,
   formatVersion)` → compatible / incompatible / unknown. One filter for message, code, symptom, block, id and
   expansion. `includeInactive` adds deprecated/proposed records but never another format version. `history:true`
   (MCP `known_repairs`, CLI `--history`) is the only way to see an incompatible record, labelled
   `applicable:false`. Every result carries `compatibility` and `applicable`; an unknown version adds
   `compatibilityNote`. check_game passes `project.formatVersion` to `repairHints`; CLI file mode uses the file's
   version (or `--format-version`). Hints without any version stay `unknown`, not `compatible`.
4. **Assertions** (`scripts/m3b-repairs.smoke.mjs`): compatible id; incompatible id (empty unless `history`, then
   labelled); deprecated; includeInactive without compatibility bypass; message-based incompatible; version-aware
   hints; CLI/MCP same result; the six verified records unchanged in id and status.
5. **Results.** m3b-repairs 23/23 locally; CI below.
6. **Limits.** Compatibility is the integer format version only, not an engine semver resolver (deliberately).
7. **Compatibility.** Result objects gained fields; no field removed. Callers that ignored `applicable` still get
   only applicable records from the default query.

## F2 — Signature matching and verification

1. **Reproduction.** `batch-op-key` (pattern "Unknown operation type") matched both `{"type":"addObject"}` (the key
   mistake) and `{"op":"addThing"}` (an unsupported operation). A record with codes/blocks and no pattern built
   `new RegExp(undefined)`, which matches any text: `repairVerified()` verified an unrelated failure.
2. **Root cause.** Retrieval and verification used different matching; a missing pattern became a universal match.
3. **Correction** (94ac46c). One `signatureMatch(signature, problem)` for retrieval and verification: with a pattern
   the regex must match (and a listed code must agree when the problem has one); without a pattern only a
   structured problem whose code **and** block are both listed matches, never plain text; neither → never.
   `batch-op-key` now matches only the batch diagnostic `The kind goes in "op", not "type" (found type "…")`; its
   repair names the found type. `repairVerified()` returns `{reproduced, specificPasses, clean, compatibility,
   verified}`; verified needs a reproduced before-state matching the signature, the specific failure gone, no
   problem left and a non-incompatible record. Existing claims narrowed: all six verified records now state
   `verification.scope: "validation"` and their `expected` text claims only validation (not "drawn", "fires",
   "feedback plays"). A verified record must state scope `validation` or `behaviour`.
4. **Assertions:** type-vs-op; unsupported explicit op (no batch-op-key); unrelated batch error; missing pattern;
   code+block-only; right code wrong block; right block wrong code; partial repair; complete repair; empty before;
   incompatible record; scope required and present on all six.
5. **Results.** 23/23.
6. **Limits.** No behaviour-scope repair record exists yet (see Last Lamp below for why none was promoted).
7. **Compatibility.** A user-authored record without pattern that relied on "match anything" no longer matches;
   that was the defect.

## F3 — Retry and ending-scene review

1. **Reproduction** (`final-repro-retry.json/.mjs`, 7cef439): both endings return to play → retry true (correct);
   one ending `restartScene` only → retry true (wrong); both endings `restartScene` → retry true (wrong).
2. **Root cause.** Any `restartScene` in an ending counted as a retry; restarting an ending restarts that screen.
3. **Correction** (c047364, `src/editor/designReview.ts`). `facts.endingRetry` per ending: `declared-return`
   (goToScene to a playable scene), `restarts-ending-only`, `unproven` (goes elsewhere), `missing`.
   `retryFromEveryEnding` only when all are declared returns; `retryVerified:false` always, since a declaration is
   not a reachable, usable button; the runtime list keeps the Lab retry check. The `no-retry` concern lists each gap.
4. **Assertions** (`scripts/m3b-design.smoke.mjs`): both return; mixed (one restarts itself); both restart
   themselves; one missing; runtime still asks for a Lab retry.
5. **Results.** m3b-design 17/17 (includes the new blocked-tap test).
6. **Limits.** No reachability solver (by scope).
7. **Compatibility.** New fact fields; existing fields keep their meaning except that self-restart is no longer a retry.

## Last Lamp — diagnosis of "taps on ghosts did nothing; it got very hard"

Project: the published `m3b-last-lamp/project.json` (playtests 1f83870), unchanged. Lab: official MCP
`start_playtest {layout:"phone-portrait"}` (720×1558), realistic taps in view coordinates, selected state only
(`observe_playtest mode:"state"`: shade health, lamp oil, wave/lives/time, rule counters of the beam and flare rules,
input exact/padded/assisted counters, feedback events), screenshots only for visibility. No state injection. Scripts
and all run files: playtests `m3b-last-lamp-final/evidence/`. The owner's own session was not recorded, so this is
not a reproduction of that session.

**Case A — valid attack.** Oil 6→5, beam matched 1 / condition passed 1, input exact 1, crawler (1 hp) destroyed,
feedback `hit` + `destroy`. Correct.
**Case B — brute (3 hp).** Three taps 13 frames apart: health 3→2→1→destroyed, oil −1 each, `hit` each, `destroy` on
the third. Correct; the only cue for "needs more" was the hit flash and a small health bar (screenshot
`shots/original-brute-hit1.png`).
**Case C — no oil.** At oil 0 a tap on a crawler: beam matched 1, condition failed 1, otherwise 1, health unchanged,
oil unchanged, no feedback event at the target; the only answer, floatText "No oil!", appeared at the lamp, about
800 view px above the finger (`shots/original-no-oil.png`). After regeneration (+1 per 1.1 s) the next tap kills.
**Case D — rapid taps.** Two taps 2 frames apart on one crawler: one beam, oil −1, second tap finds no target (no
oil wasted). Double taps under pressure (spam policy) resolve as two beams on two shades.
**Case F — input.** Miss 60 px outside: no match, no oil spent. 10 px outside (padding 14): admitted `padded`.
28 px outside (assist 32): admitted `assisted`. Every tap on a visible shade in every run was admitted.
**Case E — late waves** (policies over a whole run; `runs/*.json`; w4 = tide 4):

| Policy (original) | End | Beam taps w4 | Refused for no oil w4 | Oil 0 samples w4 | Max shades on screen w4 |
|---|---|---|---|---|---|
| frequent (taps every 0.3 s, no flare) | win | 55 | 33 | 34/57 | 16 |
| mixed (flare at ≥5 shades) | win | 43 | 21 | 24/47 | 18 |
| selective | win | 30 | 8 | 10/43 | 20 |
| imperfect ×2 (late, ±22 px, misses casks) | win | 26–27 | 4–5 | 7/29 | 19 |
| slow (0.8 s reaction, ±26 px, no flare) | win | 19 | 0 | 0/21 | 19 |
| spam ×2 (double taps, flare at 6) | win | 1–3 | 0 | 1–4/33 | 11 |
| idle | lost | 0 | — | — | — |

No bot that acted lost a flame. **Economy** (derived from declarations, scatter ignored): supply ≈ 0.91 oil/s regen +
0.33 oil/s from casks if all are taken ≈ 1.24 oil/s; demand in hit points arriving per second 0.56 (tide 1), 0.94
(2), 1.54 (3), 2.65 (4). Travel to the lamp ≈ 870 px: crawler ≈ 10 s, wisp ≈ 5 s, brute ≈ 18 s, so most tide-4
spawns cannot reach the lamp before dawn at 60 s; the late pressure is mostly screen density and an empty meter, not
lost flames. A flare (5 oil, 3 damage to every shade) is worth more than single beams from about 5 shades, and
the spam policy, which flares, ran out of oil least.

**Classification.** Combination: (1) resource exhaustion by design, made much more frequent in tide 4 where demand is
about twice supply; (2) **insufficient feedback** (confirmed): a refused tap answers far from the finger, and a brute's
remaining hits are not stated; (3) intended multi-hit mechanic (brutes, 3 taps). **Not** an input defect, **not**
incorrect damage. "Very hard" is supported as density (up to 20 shades) and refused taps; it was not reproduced as
lost lives by any policy, so it is not an established unfair-loss problem.

## Last Lamp Final — targeted changes (`m3b-last-lamp-final/`)

Made from the published project with one official CLI batch (`game.mjs batch`, 8 operations,
`evidence/final-ops.json`); no engine or renderer change; the player bundle hash is unchanged
(7092e584…, same as the M3.B exports).

| Declaration | Before | After | Why |
|---|---|---|---|
| beam `rule-tc7ccz` otherwise | floatText "No oil!" at the lamp | floatText "No oil!" at `first` (the tapped shade) + pop on the oil drops | refused taps answer where the finger is, and point to the cause |
| beam then | −1 oil, damage 1, feedback hit | + `setValue first hits −1` | lets a brute count down |
| prefab `brute` values | bite 2, pts 5 | + `hits: 3` | own counter for the countdown |
| new rules `brute-2-more`, `brute-1-more` | — | `value` trigger hits==2 / ==1 → floatText "2 more" / "1 more!" at the brute | durability readable at the target |
| `oil-pips` sub | six drops | + FLARE group opacity 1 at ≥5 oil, 0.4 below | ability availability |
| `tide-3` banner | "BRUTES FROM THE DEEP: 3 beams, they bite twice" | "BRUTES: 3 beams each. Watch \"2 more\"" | ties the banner to the countdown |
| `tide-4` banner | "THE TIDE SURGES! Hold on until dawn" | "THE TIDE SURGES! Tap FLARE when they swarm" | teaches the crowd answer at the moment it matters |
| `tide-surge` | crawler every 0.9 s | every 1.4 s | tide-4 demand 2.65 → 2.25 hp/s against ~1.24 oil/s supply; separates surge from saturation |

Resource limits, costs, regeneration, casks, health, bites, waves, timing and visuals are otherwise unchanged; the
game is not made trivial (idle still loses; tide 4 still exceeds supply).

**Verification (Final, same scripts):** A valid attack; B brute 3→2→1→destroyed with "2 more" at the brute
(`shots/final-brute-hit1.png`); C at 0 oil the beam is refused (health and oil unchanged) and "No oil!" appears at
the tapped shade with the FLARE button dimmed (`shots/final-no-oil.png`), then a tap after regeneration kills; D/F
as before (miss / padded / assisted / double tap). Runs:

| Policy (final) | End | Refused for no oil w4 | Oil 0 samples w4 | Max shades w4 | Retry |
|---|---|---|---|---|---|
| frequent | win | 31 / 53 taps | 34/57 | 11 (was 16) | — |
| selective | win | 12 / 33 | 14/43 | 17 (was 20) | dawn → level-1, values reset |
| imperfect s2 | win | 3 / 26 | 5/29 | 13 (was 19) | — |
| slow s3 | win | 1 / 20 | 1/21 | 16 (was 19) | dawn → level-1 |
| spam s1 (flares) | win | 0 / 1 | 1/33 | 7 (was 11) | — |
| idle | lost | — | — | — | lamp-out → level-1, values reset |

A frequent tapper still empties the meter in tide 4 (by design: 3+ taps/s against 0.9 oil/s); what changed is that
each refused tap now says so at the finger. Victory, defeat and retry from both endings were reached with ordinary
taps. Export: official `scripts/benchmarks/export-game.mjs` at engine c047364 (`verification.json`: loads from its
own bytes, clock runs, no page errors, no outside request), portrait screenshots above.

## Reusable knowledge from the incident

- **Design review** (`src/editor/designReview.ts`): fact `blockedTaps` (every conditional tapObject rule: answers
  `at-input`, `elsewhere`, `sound-only` or `silent`) and concern `blocked-tap-unexplained` (medium confidence; not
  explained away by `plan.minimal`). On the published Last Lamp it reports `rule-tc7ccz (otherwise answers away from
  the tapped object)`; on Final, none. Tested with a synthetic fixture (5 cases). Declarations only: whether the
  answer is seen is a screenshot and a human question.
- **Guides:** `genres/arena.md` § blocked actions and resource attacks (answer at the tapped object, multi-hit
  countdown pattern, ability readiness, demand-vs-supply budget, introduce before saturating, test imperfect
  players); `game-design.md` § meaningful decisions (a refused action that does not say why; a winning bot does not
  show a person understands).
- Principles checked against evidence: 1 (blocked actions say why — confirmed), 2 (multi-hit durability — partly:
  mechanic correct, cue weak), 3 (resource availability/recovery — confirmed: FLARE readiness was not shown),
  4 (difficulty vs resources — confirmed by the economy), 5 (introduce before overwhelming — tide 4 saturated the
  screen), 6 (a winning bot does not prove discoverability — the mixed policy never found a moment to flare),
  7 (imperfect players — added slow/imperfect/frequent policies), 8 (a meter is not enough — confirmed).
- **No repair record promoted.** The candidates (far feedback, multi-hit readability, pressure imbalance) are
  feedback/design judgements whose success depends on perception and on a person, not a deterministic diagnostic;
  under the verification policy they stay advisory (design concern + guide). The Petal unannounced-threat incident
  was not re-opened.

## Future requirements recorded (not implemented)

- **M3.C replay:** record a human session's inputs and selected state (oil, target, health) around a reported moment;
  attach owner feedback to frames; turn a confirmed moment into a regression fixture.
- **M3.D solver/fuzzing:** explore resource exhaustion under rapid input, compare strategies (beam/flare/cask timing),
  search encounter pressure for unfair situations and apparent input failures.
- **M3.E automated quality review:** detect missing action feedback at the input point, multi-hit readability and
  meter legibility under pressure in screenshots.

## CI

Standard CI run https://github.com/omidazarfar/bazisaz/actions/runs/48890776293 on 2658533 succeeded: 57 jobs passed, 2 dispatch-only
skips (`plan`, `bot`), 0 failed. 2658533 has the same source as c74f67d; only `M3B-FINAL-STATUS.md` differs. The earlier run
48890597385 on c74f67d was cancelled when 2658533 was pushed (42 passed, 15 cancelled, 0 failed), so it is not counted.
No fixture corrections were needed. Later commits change only Markdown files, which keeps the source the same.
