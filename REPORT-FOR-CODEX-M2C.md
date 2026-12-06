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
