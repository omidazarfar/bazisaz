# Report — Milestone 2, increment B "Professional encounter system" (Claude Code, 2026-12-05)

## Kholase baraye owner (Finglish)

- **Moshkel:** too moj-haye ba'di-ye BLINKSTRIKE doshman-ha **roo ham mioftadan** (too nesf-e lahze-ha), kenar-e
  bazikon sakhte mishodan, va hame ba ham bedoon-e hoshdar mizadan.
- **Chi sakhtam (hame ekhtiari; bazi-haye ghadimi daghighan mesl-e ghabl):**
  1. **Fasele beyn-e doshman-ha** (`space`): bozorg ya koochik, lab-e be lab fasele migiran, bedoon-e larzesh.
     Mesal: arena ba 100 doshman: 500 jofte roo ham → **0**.
  2. **Ja-ye sakhtan-e doshman**: na nazdik-e bazikon, na roo ham, na roo divar, hadde aksar chand ta.
  3. **Nobat-e hamle**: masalan faghat 2 ta ba ham hamle mikonan; baghie kami door montazer mimoonan; nobat monsefane.
  4. **Hoshdar ghabl az hamle**: cheshmak (masalan 0.6 sanie), ba'd zarbe, ba'd lahze-ye bi-defa'.
  5. Yek dastoor baraye agent-ha: `set_encounter` (gentle / fair / intense).
- **Se nesakhe-ye BLINKSTRIKE baraye moghayese** (seda va tasvir yeksan): A baseline, B minimal, C redesigned.
  Link-ha paeen. Lotfan har se ro bazi konid va jadval-e `QUESTIONS-FOR-OWNER.md` ro por konid.
- **Chi hanooz ma'loom nist:** lezzat (faghat shoma mitoonid begid), sor'at roo gooshi, va rah-yabi-ye doshman-haye
  bozorg az shekaf-haye barik (pishnahad baraye ba'd).
- Hich chiz merge nashode.

## Where the work is

| | Repository | Branch | Commit | PR |
|---|---|---|---|---|
| Engine | omidazarfar/bazisaz | `claude/friendly-rubin-qnwfip` | ENGINE_SHA | ENGINE_PR |
| Builds | omidazarfar/bazisaz-playtests | `claude/friendly-rubin-qnwfip` | PLAY_SHA | PLAY_PR |

Base: engine main `44670fb`, playtests main `ea4eef5`. Builds exported from engine `08d4425` (the engine changes
after it are docs, tests and reports only).

Play (live only after the playtests PR is merged; not checked from the cloud session):
- https://omidazarfar.github.io/bazisaz-playtests/blinkstrike-encounters-baseline/
- https://omidazarfar.github.io/bazisaz-playtests/blinkstrike-encounters-minimal/
- https://omidazarfar.github.io/bazisaz-playtests/blinkstrike-encounters-redesigned/

Detailed report: `docs/milestones/encounters-b-report.md` (baseline, audit with classes, Recast/Detour study,
design, compatibility proof, scenarios, performance, path finding, BLINKSTRIKE comparison, authoring effort, open
issues). Scenario data: `docs/milestones/evidence/encounter-scenarios.json`. State: `PROJECT-STATE.md`.

## Summary of evidence

- **Baseline** (44670fb): from wave 4, enemies overlap in 22–64 % of steps, nearly fully (worst 0.9), up to 3–4
  pressing the hero. Early deaths are single-contact precision, not crowding.
- **Compatibility**: 5 deterministic old-style fixtures hash identically (every object position every 10 frames for
  600 frames) on 44670fb and on the new engine; the BLINKSTRIKE baseline build's project is byte-identical.
- **Spacing**: arena 25 / 100 chasers: 70 / 500 overlapping pairs → 0 / 0; no jitter (settled crowd 6–7 px/s).
- **Attacks**: melee 10 with 2 slots: never more than 2, 22 attacks in 30 s, all warnings 0.6 s, turns 2–3 each.
- **Spawning**: never more than maxAlive, never within minDistance, none on walls, apart; impossible rule → nothing
  made, reason "near", no stall.
- **Performance** (headless, relative): `space` ≈ 2× old spread; 300 chasers 2.46 ms/step (old 1.38).
- **BLINKSTRIKE**: late-wave overlap 0.58–0.88 pairs/step (A) → 0–0.01 (B, C). Pressure on the hero is not lower in
  B (a crowd that cannot stack surrounds the hero). C caps simultaneous melee attackers. Survival differences are
  within single-run noise; the bot does not dodge, so fairness needs a person.

## Tests

TESTS

## Unresolved / recommendations

1. Path finding for large enemies through narrow gaps (grid cell = object size): clearance grid or flow field, as a
   separate increment.
2. Crowds that cannot overlap queue at chokepoints (slower than overlapping crowds): by design; level design guidance
   added (gaps ≥ 2× the largest enemy).
3. Momentary overlaps in BLINKSTRIKE B/C (portal spawn "anyway", strike push), resolved within a step or two.
4. Same-frame spawner spawns do not see each other.
5. Device performance and fun not measured. Audio quality debt (3/10) unchanged by request.
6. After the owner's evaluation: consider `space` as the default for new chasing enemies (not old games).
