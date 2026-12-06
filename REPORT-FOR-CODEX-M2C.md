# Report — Milestone 2, increment C final 2 "Tutorial safety, readability and contextual timing" (Claude Code, 2026-12-06)

Engine PR [omidazarfar/bazisaz#7](https://github.com/omidazarfar/bazisaz/pull/7) (same branch, updated) and a **new**
playtests PR [omidazarfar/bazisaz-playtests#9](https://github.com/omidazarfar/bazisaz-playtests/pull/9)
(`spark-courier-c2/`). Both drafts, **not merged**. Review checkpoint; D, E, F and audio A3 not started. Detail:
[`docs/milestones/onboarding-c-report.md`](docs/milestones/onboarding-c-report.md) **Part III**.

## Kholase baraye owner (Finglish)

- **Nazar-e shoma rooye C (hamoon-tor ke goftid):** fahm-e hadaf 3/5, nazdiki-e matn 4/5, taghir-e ghadam 4/5,
  marhale-ye dovvom 4/5, dars-e be-moghe 2/5, Skip/kontrol 1/5. "Skip nadidam… bazi bayad vaiste ta matn ro
  bekhoonam… moghe-ye khoondan bakhtam… vali behtar bood." Dastgah va ghadam-i ke bakhtid gofte nashode.
- **Aval moshkel ro sakhtim (bedoon-e dast zadan be kod):** ye bot ke rooye har kart 30 sanie mimoone. Rooye C:
  moghe-ye khoondan-e kart-e PULSE, 2 jun raft; dar Hive Core dars va doshman-ha ba ham shoroo mishodan (3 → 0 jun).
  Skip koochik va door az kart bood.
- **Chi avaz shod (motor, baraye hame-ye bazi-ha):**
  1. **Vaghti kart-e dars rooye safhe-st, bazi mi-iste.** Mesal: ye doshman dar hal-e oomadan-e; ta vaghti matn ro
     mikhoonid, sar-e jash mimoone. Faghat khod-e kart (felesh, halghe) tekoon mikhore.
  2. **Continue** (zard) va **Skip** dakhel-e khod-e kart, ba andaze-ye angosht (hadaghal 44 pixel).
  3. Bad az Continue: "Your turn!" — hala bazi rah mioftad va nobat-e shomast.
  4. Dars-i ke vaghtesh gozashte, dige neshoon dade nemishe (`condition`).
  5. Barname check mikone: age ye dars bazikon ro negah dare va doshman befreste, hoshdar mide.
- **Spark Courier C2:** A, B va C dast nakhordan. C2: GOAL 1/3, 2/3, 3/3; ta amoozesh tamoom nashode, barkhord ba
  doshman jun kam nemikone ("Training: no life lost"); dar Core aval dars, bad doshman-ha.
- **Test-ha:** 40/40 test-e jadid (rooye nesakhe-ye ghabli 27 ta fail mishan — yani test-ha vaghean moshkel ro
  migiran). Bot rooye bazi-e export shode: 3 masir (adi, khoondan-e aheste 30 sanie, Skip) — har 3 bord, **0 jun az
  dast raft**, zaman-e bazi moghe-ye khoondan 0.00 sanie.
- **Hanooz tayid nashode:** hich adam-i C2 ro bazi nakarde; rooye goshi-e vaghei test nashode.
- **Kar-e shoma:** C2 ro yek bar aheste bazi konid va 6 soal-e `QUESTIONS-FOR-OWNER.md` ro javab bedid.

## What changed (for the reviewer)

- Reading phase: `reading: "pause" | "none"` (tutorial and step; default pause for lessons; hints never). Frozen frames
  run `updateFrozen`: no world, no game time, the card's UI clock runs, taps/keys go to the card except the pause button.
- Continue (0.3 s guard; tap anywhere / Enter / Space after 0.6 s) and Skip (0.25 s) in the card, ≥ 44 CSS px via
  `viewPerCssPixel()`; practice keeps the layout with "Your turn!"; the waiter and timeout start at practice.
- Freeze ownership `tutorial:<id>`; released in end/next/continue/replay; `loadScene` clears; stale owners dropped;
  exceptions clear and stop the lesson.
- `Tutorial.condition` checked at its turn; validation; quality notes `dangerous-practice`, `dangerous-reading`,
  `reading-wait-ignored`; readout fields; editor select; catalogue; `run_game`; recipes; AGENTS-GAMES; GUIDE-fa.
- Upstream (focused, nothing copied): Godot, Phaser, Bevy, HaxeFlixel; Defold ideas only (upstream-adoption §2.8).
- Compatibility: A/B/C projects carry `reading: "none"`; earlier suites set it in fixtures, assertions unchanged.
- Performance (headless, not a device): reading frame 0.045 ms vs 0.233 ms; others within noise. Open: heap retained
  per card rebuild, also on the C-final build; cause not established.
- Regression and CI: see report Part III and the PR #7 body.

---

# Report — Milestone 2, increment C final "Technical hardening and onboarding UX" (Claude Code, 2026-12-06)

Engine PR [omidazarfar/bazisaz#7](https://github.com/omidazarfar/bazisaz/pull/7) (same branch, updated) and a **new**
playtests PR [omidazarfar/bazisaz-playtests#8](https://github.com/omidazarfar/bazisaz-playtests/pull/8). Both are drafts
and **not merged**. This is the final C review checkpoint; D, E, F and audio A3 were not started. Detail:
[`docs/milestones/onboarding-c-report.md`](docs/milestones/onboarding-c-report.md) **Part II** (sections A–H below).

## Kholase baraye owner (Finglish)

- **Nazar-e shoma:** "matn bayad nazdik-e jaei bashe ke neshoon mide", "nafahmidam matn avaz mishe", "faghat
  marhale-ye 1 amoozesh dasht". Emtiaz-e shoma: fahmidan-e hadaf A = 1/5, B = 1/5. Baghi-e soal-ha javab nadashtan.
  In-ha hanooz hamoon-e; chizi az khodemoon ezafe nakardim.
- **Chi avaz shod (motor):**
  1. **Matn kenar-e hadaf:** hala jomle-ye amoozesh mire **kenar-e haman chiz-i ke neshoon mide**, ba ye
     felesh-e koochik. Az dokme-ha, HUD (mesl-e "Sparks 3/6") va Skip door mimoone. Mesal: "Tap the Core" doghighan
     zir-e Core miyad.
  2. **Taghir-e ghadam dide mishe:** har ghadam-e jadid ba fade va bozorg shodan miyad, noghte-haye pishraft
     neshoon midan kodoom ghadam-i, va vaghti ghadam tamoom mishe ye ✓ miyad.
  3. **"Chera":** zir-e har jomle ye khat-e koochik-e "chera" (mesal: "Drones take a life if they touch you").
  4. **Hint:** ye no'-e sabok ke age bazikon gir kard komak mikone, vali chizi ro ghofl nemikone.
- **Spark Courier C (bazi-e jadid baraye test):** A va B dast nakhordan. C haman bazi-e, vali:
  - Ye khat-e **GOAL** bala-ye safhe ke har marhale avaz mishe.
  - Vaghti dar baz mishe ye dars-e koochik miyad.
  - Vaghti be Hive Core miresi ye dars-e dige miyad.
  - Age harekat nakoni ye hint miyad.
  - Bot az aval ta akhar bazi kard: har 10 ghadam kenar-e hadaf boodan va **hich chiz ro napooshoondan**.
- **Amniyat-e fanni:**
  - Moshkel-hayi ke reviewer goft hame **ghabl az dorost kardan ba test sabt shodan** (23 ghabool / 22 rad).
  - Bad az dorost kardan: 48/48.
  - Test-haye UX: 44/44.
- **Agent-e mostaghel:**
  - Ye agent-e joda ke faghat doc-ha ro dasht ye bazi-e platformer-e 2 marhale'i ba amoozesh sakht. Kar kard; man
    dobare test kardam.
  - 1 bug-e koochik dar gozaresh-e lab peyda kard ke dorost shod.
  - Chand ta eshkal dar doc-ha peyda kard ke dorost shodan.
  - **Vali in agent adam nist** va ham-khanevade-ye haman model-e.
- **Shoma bayad chi kar konid:** Spark Courier C ro bazi konid va 6 soal-e QUESTIONS-FOR-OWNER.md §1 ro javab bedid
  (1 ta 5). Hadaf-e pishnahadi 4/5-e, hanooz be dast nayoomade.

## The 23 deliverables (C final)

| # | Deliverable | Where / result |
|---|---|---|
| 1 | Verification of every reviewer concern | Part II A1: each one reproduced by a test first. Before the fix: 23 pass, 22 fail (`evidence/c-final/hardening-before-fix.log`). |
| 2 | Confirmed defects and corrections | Part II intro table and A1–A6. After the fix: onboarding-hardening 48/48. |
| 3 | Sequence ownership policy | A2: uid, parent, owner; join without adoption; uid-checked stop; `ifStopped`. |
| 4 | Input gating and pointer restoration | A3: allowed is the intersection over the owners that block; a permitted tap reaches only its target; essential pause passes; scene serial. |
| 5 | Tutorial-owned work lifecycle | A4: step `play` owned by `tutorial:<id>`, released on next, end, skip or stop. |
| 6 | Event and missing-target semantics | A5: a condition is judged when its event happened; `met` comes before `ifGone`; `lastStep.how`. |
| 7 | Contextual placement architecture | B1: `src/runtime/callout.ts`, with four scored sides, reserved HUD, controls and Skip, hysteresis, edge mode and panel fallback. |
| 8 | Step-transition feedback | B2: fade, grow, accent, dots and ✓; reduced motion respected. |
| 9 | Objective communication | B3: `why` field; recipe `objective-line` (no new objective field, which the audit showed was not needed). |
| 10 | Progressive onboarding + recipes | B4: `lesson-per-level`, `stuck-hint`, `style: "hint"`, lesson queue with reasons. |
| 11 | Agent-authoring guidance | B5: AGENTS-GAMES.md, with 14 principles, genre patterns, a checklist and pitfalls. |
| 12 | Independent authoring | E: one clean-context agent, docs only (checked from its transcript). The 2-level game completes; lessons start on time. Not a human; same model family. |
| 13 | Upstream patterns | B1 and `docs/research/upstream-adoption.md` §2.7. Nothing copied; Defold ideas only. |
| 14 | Regression tests | F: sequence 80, onboarding-checks 49, hardening 48, UX 44, learning 42 (3 new recipes), full suite. |
| 15 | Performance and resources | C: previous C build vs this one; same frame time within noise; card built once per step; ends bounded. Headless only. |
| 16 | Verified Spark Courier C | D: exported from `a88dd79`; bot on the exported page from title to finale. |
| 17 | Screenshots | `docs/milestones/evidence/c-final/spark-courier-c/shots/` (10), `ux-shots/`, `independent-agent/shots/` |
| 18 | Engine PR #7 updated | [omidazarfar/bazisaz#7](https://github.com/omidazarfar/bazisaz/pull/7) |
| 19 | New playtests draft PR | [omidazarfar/bazisaz-playtests#8](https://github.com/omidazarfar/bazisaz-playtests/pull/8) |
| 20 | Commit SHAs, full CI | F |
| 21 | Remaining limitations | G |
| 22 | Owner checklist | QUESTIONS-FOR-OWNER.md §1: 6 questions (1–5) and free text |
| 23 | Recommendation for D | H: the owner plays C first; D only if C reaches the bar |

---

# Report — Milestone 2, increment C "Onboarding and declarative sequences" (Claude Code)

Engine PR [omidazarfar/bazisaz#7](https://github.com/omidazarfar/bazisaz/pull/7) and playtests PR
[omidazarfar/bazisaz-playtests#7](https://github.com/omidazarfar/bazisaz-playtests/pull/7), both drafts,
**not merged**. This is the C review checkpoint. D, E, F and audio A3 were not started. Full detail:
[`docs/milestones/onboarding-c-report.md`](docs/milestones/onboarding-c-report.md) (§ numbers below).

## Kholase baraye owner (Finglish)

- **Chi sakhte shod:** hala har bazi mitoone ye **amoozesh-e ghadam-be-ghadam** dashte bashe. Har ghadam ye jomle
  dare, ye halghe dor-e chiz-i ke bayad bebini, ye dast ke neshoon mide chi kar koni, va **faghat vaghti jelo
  mire ke oon kar ro vaghean anjam bedi**. Mesal: "Tap the drone" ta vaghti drone ro tap nakoni tamoom nemishe.
  Dar oon lahze harekat ghofl mishe ta eshtebahi kar-e dige nakoni.
- Dokme-ye **Skip** hamishe hast. Amoozesh **faghat bar-e avval** neshoon dade mishe. Age amoozesh ro avaz kardi,
  "version" ro bala bebar ta hame dobare bebinan.
- **Sequence** (donbale): ye list-e kar-ha ba zaman-bandi. Masalan baz shodan-e dar: larzesh, 0.6 sanie sabr,
  dar mire bala, "DOOR OPEN". Ya vorood-e boss: harekat ghofl, boss miyad, esm-esh neshoon dade mishe, bazi
  shoroo mishe. Ghablan agent-ha bayad in-ha ro ba chand rule va moteghayyer mi-sakhtan.
- **Andaze-giri:** haman amoozesh-e 3-marhale'i ba rule-haye ghadimi 6 rule, 35 kar va 3 698 bayt bood (va
  draft-e avval kharab bood). Ba system-e jadid 1 rule, 2 kar, 808 bayt, va az bar-e avval dorost kar kard.
- **Ye bug-e vaghe'i peyda va dorost shod:** age ye rule-e bazi sekke ro hamoon lahze pak mikard, marhale-ye
  amoozesh ke montazer-e "lams-e sekke" bood hich vaght tamoom nemishod.
- **Demo:** Spark Courier, do nesakhe: A (faghat ye khat rahnama) va B (amoozesh-e kamel). Baghi-e bazi yeksan-e.
  Hanooz kesi bazi nakarde; montazer-e nazar-e shoma hastim (8 soal dar QUESTIONS-FOR-OWNER.md).

## The 20 deliverables

| # | Deliverable | Where / result |
|---|---|---|
| 1 | Baseline investigation | §1: `wait`, messages, input, UI, saving, lab, BLINKSTRIKE (no tutorial) |
| 2 | Sequence architecture | §2 C1; `src/runtime/sequence.ts` |
| 3 | Tutorial architecture | §2 C2, C3; `src/runtime/tutorial.ts` |
| 4 | Schema and examples | §3; catalogue; 7 recipes |
| 5 | Input-gating ownership and restoration | §2 C4: per-owner gates, released on every exit, restored in `finally` |
| 6 | Persistence and replay | §2 C5: version under `#tutorial.<id>`, memory fallback, replay, forget |
| 7 | Agent diagnostics | §2 C6: lab `onboarding` |
| 8 | Authoring productivity | §7: 6 rules / 35 actions / 3 698 B / 2 drafts → 1 / 2 / 808 B / 1 |
| 9 | Upstream adopted and rejected | §4; `docs/research/upstream-adoption.md` §2.6 (no code copied; Defold ideas only) |
| 10 | Acceptance scenarios | §5: sequence.smoke 80/80 (A–M, O, P, R, S), onboarding-checks 49/49 (N, Q) |
| 11 | Lifecycle and performance | §8 (headless; no device claims) |
| 12 | Backward compatibility | §9: optional fields, no runner work without them, Q |
| 13 | Playable demo | §10: Spark Courier A/B; bot check of the exported pages |
| 14 | Engine draft PR | [omidazarfar/bazisaz#7](https://github.com/omidazarfar/bazisaz/pull/7) |
| 15 | Playtests draft PR | [omidazarfar/bazisaz-playtests#7](https://github.com/omidazarfar/bazisaz-playtests/pull/7) |
| 16 | Commit SHAs | §11 |
| 17 | CI | §11 |
| 18 | Limitations | §12 |
| 19 | Human evaluation checklist | QUESTIONS-FOR-OWNER.md §1 (8 questions plus A vs B) |
| 20 | Recommendations for D | §13 |
