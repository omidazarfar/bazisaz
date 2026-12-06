# Report — Milestone 2, increment B "Professional encounter system" and B2 "Clearance-aware navigation" (Claude Code)

## 17. B2 final review and navigation hardening (2026-12-06) — read this first

Engine PR [omidazarfar/bazisaz#6](https://github.com/omidazarfar/bazisaz/pull/6), still a draft, **not merged**. This is
the final review checkpoint. C, D, E, F and audio A3 were not started. Full detail is in
[`docs/milestones/b2-navigation-report.md`](docs/milestones/b2-navigation-report.md) §17.

### Kholase baraye owner (Finglish)

- Reviewer 12 ta negarani dasht. Hame ro ba test va khoondan-e code check kardam: 11 ta vaghean eshkal boodan va
  dorost shodan; 1 ta (budje "dar har step" na "dar har frame") faghat eshtebah-e neveshtan bood, ke dorost shod.
- **Hafeze:** ghablan doshman-ha chiz-hayi ro negah midashtan ke cache dooresh rikhte bood (masalan ye naghshe-ye
  ghadimi). Alan hame-chiz mal-e yek ja-st, mahdood-e, va lab migooyad har bakhsh chand KB-e. Dar test-e 12 000
  step-i hafeze sabet mimoone.
- **Imani:** age jam'iyat ya zarbe doshman ro hol bede, ghabl az estefade az masir-e ghadimi dobare check mikone.
  Ghablan dar ye gooshe 400 bar masir-e "too divar" midad; alan 0.
- **Gir kardan:** age doshman too ye ja-ye tang gir kone, faghat az rah-i biroon miyad ke vaghean ja mishe. Age
  hich rahi nabashe, sar-e jash mimoone va lab migooyad «no safe way out». Dige az divar-e nazok rad nemishe.
- **Check-e meghdar-ha:** `{"var":"score"}` dige ghabool nemishe va migooyad dorostesh `{"variable":"score"}`-e. In
  ye commit-e joda-ye.
- **Hazine:** imani kami sor'at gereft. Masalan 100 doshman 0.48 ms (ghablan 0.34; hadaf 0.5). Ba 300 doshman-e
  motaharek, hodood-e 2 ms. Dar-ha behtar shodan. Hame neveshte shode; roo gooshi andaze gerefte nashode.
- **Build:** demo-ye Narrow Ways va BLINKSTRIKE dast nakhordan.

### The 15 deliverables

| # | Deliverable | Result (report §17) |
|---|---|---|
| 1 | Verification of every concern | 12 checked: 11 confirmed defects, 1 wording issue. Table in §17.1 |
| 2 | Defects and fixes | §17.2. Commits `ba9410c`, `46d695e`, `1155e29` |
| 3 | Resource policy | §17.3: owner, bound and removal for each resource. The grid limit is soft (8, excess reported) |
| 4 | Memory measurements | §17.4: probe before and after; 12 000-step run, reported 2.25–2.49 MB and heap 5.4–6.8 MB, both flat; lab +39 KB (routes now counted) |
| 5 | Cached-aim evidence | §17.5: 1, 400 and 17 unsafe aims before → 0 of about 70 000 |
| 6 | Recovery evidence | §17.6: thin wall, corner, crowd, spawned in a wall or outside the world, wall moved onto it, teleport, boxed in |
| 7 | Budget findings | §17.7: `whyNot` was outside the budget (confirmed); budgets are per step and soft in ms; the lab runs 2 steps per frame |
| 8 | Validator fix | §17.8: isolated commit `73d3c1d`, `amounts.smoke` 10/10; not reviewed yet; no separate PR (the branch is restricted), can be cherry-picked |
| 9 | Regression results | §17.10: all 14 mandatory scenarios covered; navigation-unit 32/32, amounts 10/10, navigation 40/40; gap 260/210 still 7/7 |
| 10 | Performance before and after | §17.11 table (`b2-hardening-perf.json` against the untouched `b2-navigation-perf.json`) |
| 11 | Final SHA | In the PR body (a file cannot hold its own id) |
| 12 | CI | In the PR body |
| 13 | Updated PR #6 | Body rewritten for the hardening; still a draft |
| 14 | Remaining debt | §17.13; backlog 1b |
| 15 | Recommendation | Below |

### Local test run (after `npm run build`, headless Chromium)

**Passing suites:**

| Suite | Result |
|---|---|
| catalogue | 35/35 |
| amounts | 10/10 |
| authoring | 20/20 |
| interaction | 7/7 |
| assets | 16/16 |
| demos | 10/10 |
| audio | 63/63 |
| encounter | 50/50 |
| encounter-lifecycle | 36/36 |
| navigation-unit | 32/32 |
| navigation | 40/40 |
| contact | 32/32 |
| fixtures | 24/24 |
| stress | 5/5 |
| web | 12/12 |
| server | 33/33 |
| mcp | 87/87 |
| learning | 32/32 |
| playtest | 43/43 |
| agent | 16/16 |
| cloud-agent | passed |

**Not fully green: timing flakes.**

- **smoke 475/477:**
  - the first run failed "floating words" and "amounts in actions: wait for a value's seconds" (the wait fired 2
    frames early after a restart);
  - the re-run failed "floating words" and "day and night"; "amounts in actions" passed;
  - all three are frame-timing checks; "floating words" and "day and night" were already known to fail on old main.
- **art 56/57:** "entrances pop", a known timing flake.
- **editor 370/371:** "applied particles survive reopening", which also fails on the base.

None of these touches navigation. The amounts check that failed once checks a timer: an amount that is an object
(`{"variable": …}`) passes the new runtime guard, which only adds a branch for non-object amounts. CI decides.

**Gap probe:** 260 px gap with a 210 px chaser, 7/7; 140 px, 0/7 with `too big for the way`; 400 px with 210 px,
7/7; 120 px with 72 px, 7/7. Identical to B2.

### Recommendation

- **Merge.** PR #6 can be merged after review, if the owner accepts the documented performance debt. The correctness
  and resource problems the review found are fixed and tested, and there are no device claims.
- **Amount commit.** Review `73d3c1d` on its own; it is independent of the navigation commits.
- **Then C** (onboarding / `sequence`), as decided.
- **Backlog 1b.** Take it up only when a game needs many doors or more than 100 chasers; measure first.


## 16. B2 — Clearance-aware navigation (2026-12-06) — read this first

B merged (PR #5, `011f6b7`). B2 is on branch `claude/friendly-rubin-qnwfip`, as draft PRs, **not merged**. Stopped at
the B2 review checkpoint. C, D, E, F and audio A3 are not started. Full detail is in
[`docs/milestones/b2-navigation-report.md`](docs/milestones/b2-navigation-report.md); its sections match the 16
deliverables.

### Kholase baraye owner (Finglish)

- **Moshkel:** doshman-e bozorg (masalan 210 px) az shekaf-e 260 px faghat dar 1 az 7 jaygah rad mishod. Dalilesh in
  bood ke shabake-ye rah-yabi be andaze-ye khod-e doshman bood va az gooshe-ye donya shoroo mishod.
- **Hal:** tik-e jadid «فقط از راه‌هایی که خودش جا می‌شود» (`chase.fit`). Har doshman faghat az rah-hayi miravad ke
  vaghean toosh ja mishe, ba pahna va bolandi-ye khodash. Masalan doshman-e deraz-o-barik az shekafi rad mishe ke
  doshman-e pahn-o-kootah rad nemishe.
- **Natije:** 260 px: 7/7 jaygah; 140 px: rad nemishe va lab migooyad chera ("too big for the way"); 120 px baraye
  doshman-e 72 px: 7/7.
- **Dar:** age dari baste beshe, doshman ta nazdik-tarin ja miyad va sabr mikone; vaghti baz beshe, khodash rah
  miofte.
- **Bazi-haye ghadimi:** hich taghiri nemikonan, ta vaghti tik ro nazanid.
- **Demo:** bazi-ye kuchik-e "Narrow Ways" too repo-ye playtests. Ghermez-ha (kuchik) az shekaf-e barik rad mishan,
  banafsh-ha (bozorg) dor mizanan, va dar-e talayi har 3 sanie baz o baste mishe.

### The 16 deliverables

| # | Deliverable | Where / result |
|---|---|---|
| 1 | Baseline | Reproduced on `87325b5`, identical to the plan's baseline (1/7, 0/7 silent, 6/7, 5/7). Legacy 100 chasers: p95 6–8.5 ms, worst 20–34 ms (rebuild + BFS bursts). Report §1 |
| 2 | Architecture | NavGrid (4 px wall mask + summed-area table) → NavClass per footprint (safe for any centre in a cell) → shared Dijkstra NavField → agent string pulling with a footprint line test. Report §2 |
| 3 | Upstream patterns | Adopted (ideas, no code): Godot/Recast erosion by agent size, per-size bake, Nez Dijkstra grid, Detour corridor/string pulling (grid form), Godot arrival tolerances, Box2D overlap, Bevy diagnostics. Rejected: per-agent A*, navmesh, RVO/ORCA, distance transform. Report §3; upstream-adoption.md §2.4 |
| 4 | API and examples | `chase.fit`, `chase.ifNoWay`; editor fields in Persian; lab `nav` (status, reason, needs, waypoint) and `navigation` (cost, caches, memory). Report §4 |
| 5 | Scenario results | navigation.smoke 40/40, scenarios A–K plus legacy. Report §5 |
| 6 | Compatibility | Opt-in; `findPath` unchanged; position-hash fixtures unchanged (encounter.smoke, fixtures.smoke); no format or version change |
| 7 | Performance | Report §7 and `evidence/b2-navigation-perf.json`. 100 agents, still target: 0.32–0.36 ms/frame (≤ 0.5 met). Moving target: 0.52–0.60 (narrowly missed). Worst rebuild at 40k cells: 2.1–5.7 ms in the lab (≤ 2 missed at the worst; 0.5–0.7 ms in Node). ≤ 1 rebuild per step per group (met). Spikes: cold 11–20 ms, door toggles 6–16 ms |
| 8 | Cache limits | 16 fields, 12 classes per grid, 1 grid per group, ≤ 40k cells, ≤ 250k fine cells, 2 + 2 builds per step within 1 ms; memory 0.9–2 MB. Report §8 |
| 9 | Authoring docs | AGENTS-GAMES.md, recipe `maze-navigation` (learning.smoke 32/32), docs/agents/playtest.md, GUIDE-fa.md, catalogue |
| 10 | Demo | `bazisaz-playtests/narrow-ways-navigation/`: export verified; lab check 0 px penetration, 0 brutes in narrow gaps |
| 11 | SHAs | Below |
| 12 | Engine draft PR | Below |
| 13 | Playtests draft PR | Below |
| 14 | CI | Below |
| 15 | Limitations | Report §15 |
| 16 | Recommendations for C | Report §16 |

### SHAs, PRs, CI, local tests

**Branches:** both repositories use `claude/friendly-rubin-qnwfip`, restarted from main after the PR #5 merge.

**PRs (both draft, not merged):**

- Engine [omidazarfar/bazisaz#6](https://github.com/omidazarfar/bazisaz/pull/6).
- Playtests [omidazarfar/bazisaz-playtests#6](https://github.com/omidazarfar/bazisaz-playtests/pull/6).

**Engine commits:**

| SHA | What |
|---|---|
| `1d45953` | runtime, schema, editor, lab, smoke |
| `86b6788` | performance, bench, recipe, guides, smoke in CI |
| `b370d6e` | change-only grid rebuild, faster connected parts |
| `bf81ad2` | aim cache with a moving target; perf and gap evidence |
| `5baef36`, `9b9e5c0` | the demo; `9b9e5c0` is the engine the demo was exported from |
| `37f228a` | the docs |

The last commit is a report-only update that records these results; its SHA and CI are in the PR comment.

**Playtests commit:** `dfc96b0`, which adds `narrow-ways-navigation/`.

**CI on `37f228a` (the code under review):** success, all 22 suites, including the new `navigation.smoke`.
https://github.com/omidazarfar/bazisaz/actions/runs/47641552612

**Local, the same code** (headless Chromium in a 4 vCPU container; every suite of `npm test`, plus `agent.smoke`
and `test:cloud-agent`):

- **Passed:**

  | Suite | Result |
  |---|---|
  | catalogue | 35 |
  | authoring | 20 |
  | interaction | 7 |
  | assets | 16 |
  | demos | 10 |
  | audio | 63 |
  | encounter | 50 (position hashes unchanged) |
  | encounter-lifecycle | 36 |
  | navigation | 40 |
  | contact | 32 |
  | fixtures | 24 (hashes unchanged) |
  | stress | 5 |
  | web | 12 |
  | server | 33 |
  | mcp | 87 |
  | learning | 32 (new recipe included) |
  | playtest | 43 |
  | agent | 16 |
  | cloud-agent | passed |

- **Failed locally, classified as flaky** (all are known timing checks; none uses navigation; all passed in CI on
  the same commit):

  | Suite | Result | Checks that failed |
  |---|---|---|
  | smoke | 475/477 | "floating words: they rise" (known), and "timers: each object, every" |
  | art | 56/57 | "entrances: a pop waits its delay" (known) |
  | editor | 370/371 | "applied particles survive reopening" (known; also fails on main here) |

  `smoke` was re-run alone. "Timers" then passed, and instead the known "a tapped button gives a little" timing
  check failed, while "floating words" failed again. Both are timing-sensitive on a loaded container.

- **Skipped:** none.

So this is **not** a fully green local run. It is green in CI, with these local timing flakes.


## Final review and hardening of B (2026-12-05, night)

Owner evaluation (recorded as given): A wave 3, B wave 3, C wave 5; prefers C; no ratings given (none inferred);
not causal proof. Decisions: fix B → merge after review → B2 navigation → C. Audio A3 deferred.

1. **Spawn:** root cause = spawner spawns join the scene only at the end of the behaviour step, so other spawns in
   the same frame did not see them. Fix = reservation (`Game.spawnWorld`: live group + pending spawns). Hard limits
   `maxAlive` (+`countTags`) and `clearOf` are never bypassed; `ifNoRoom: "anyway"` relaxes only soft rules
   (awayFrom, apart, maxNearby). Destroy frees at once. 8 checks failed before, pass after.
2. **wallTag:** one locked target; aim fixed at warning start (does not track); line checked at slot request,
   prepare, aim lock and strike; `ifBlocked` cancel (default, counted) / strike. Does not stop projectiles/lunges.
3. **Slots:** fixed: hidden attacker kept its slot; `onlyIn` switch-off leaked a slot forever; hidden target still
   struck; destroyed target redirected. Tested unchanged-correct: unreachable, multi-target, kinds+total, priority,
   zero phases, 15 fps, scene restart/transition.
4. **Crowd:** resolution budget max(8 px, 20 % size)/step (pile burst 7 480 → ~1 450 px/s); knockback, fast, bosses OK.
5. **Authoring:** `set_encounter`/CLI: only real changes with old → new, keep scene slot kinds, repeatable.
6. **Tests:** new `encounter-lifecycle.smoke` 36/36. Local (577b6d1): all suites pass except the three known timing
   flakes that also fail on the old engine 44670fb in this container (editor "applied particles survive reopening",
   smoke "day and night" + "floating words", art "entrances pop"). CI: see the PR #5 body.
7. **Perf:** relative, ±15 % noise, no material regression (B report §14.6). No device claims.
8. **Compatibility:** opt-in; BEFORE_B position hashes identical; A/B/C builds untouched (no material change → no new build).
9. **B2 plan:** `docs/milestones/b2-navigation-plan.md` — today a 210 px enemy passes a 260 px gap at 1/7 offsets;
   scenarios fit; "≤ 10 % path time" replaced by explicit budgets.

Not merged. Stopped at the review checkpoint.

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
  6. **Az tahghigh-e 8 engine-e bozorg (Godot, Nez, ...):** doshman-e tirandaz dige az posht-e divar shelik nemikone
     (`wallTag`), va ye boss vasat-e jam'iat dige bazi ro 2 barabar kond nemikone.
- **Tahghigh-e upstream:** 8 proje ro (code-e vaghe'i, na faghat README) khoondam: `docs/research/upstream-adoption.md`
  (31 mored, har kodoom ba tasmim) va `docs/roadmap/capability-adoption.md` (list-e kar-haye ba'di be tartib).
  Nokte-ye license: az Defold faghat ide migirim, na code (license-esh ejaze nemide).
- **Se nesakhe-ye BLINKSTRIKE baraye moghayese** (seda va tasvir yeksan): A baseline, B minimal, C redesigned.
  Link-ha paeen. Lotfan har se ro bazi konid va jadval-e `QUESTIONS-FOR-OWNER.md` ro por konid.
- **Chi hanooz ma'loom nist:** lezzat (faghat shoma mitoonid begid), sor'at roo gooshi, va rah-yabi-ye doshman-haye
  bozorg az shekaf-haye barik (pishnahad baraye ba'd).
- Hich chiz merge nashode.

## Where the work is

| | Repository | Branch | Commit | PR |
|---|---|---|---|---|
| Engine | omidazarfar/bazisaz | `claude/friendly-rubin-qnwfip` | `f2df7da` (CI all green; later commits are this report only) | [bazisaz#5](https://github.com/omidazarfar/bazisaz/pull/5) (draft) |
| Builds | omidazarfar/bazisaz-playtests | `claude/friendly-rubin-qnwfip` | `b200952` | [bazisaz-playtests#5](https://github.com/omidazarfar/bazisaz-playtests/pull/5) (draft) |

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

Local (this container, headless Chromium), final code:
- Pass: encounter 50/50, agent 16/16, mcp 87/87, learning 31/31, catalogue 35/35, playtest 43/43, contact 32/32,
  fixtures 24/24, stress 5/5, web 12/12, server 33/33, authoring 20/20, interaction 7/7, assets 16/16, demos 10/10,
  audio 63/63.
- editor 370/371: "applied particles survive reopening the editor" fails the same way on the old engine 44670fb here.
- smoke "day and night" (also fails on 44670fb here), "floating words"; art "entrances pop": timing in this container.
- CI found one real B regression (editor called the optional `awayFrom`/`clearOf` groups "missing"); fixed in
  `c523458`. CI on `f2df7da` ([PR #5](https://github.com/omidazarfar/bazisaz/pull/5)): build + all 21 test jobs
  **success** (editor, smoke, art included). On `adde2a1` smoke's "parts" save test failed once (a save/reload race
  in the test, no encounter code involved) and passed on the next commit.

## Upstream adoption (the 10 points asked)

1. **Investigated:** Phaser `b7a2fd6`, Godot `5ba7e0a`, Nez `f7018c6`, Defold `712ea9b`, Box2D `4f5245d`, Effekseer
   `b570008`, Bevy `f346067`, HaxeFlixel `8438eb1` (sparse clones of the relevant subsystems; files cited per item).
2. **Adopted into B:** line-of-sight gate `attack.wallTag` (Godot RayCast2D, Box2D ray cast, Nez Linecast); crowd
   grid keeping outsize members aside (Nez SpatialHash); `blocksView` on the tag index (Bevy-style query).
3. **Changed the design:** the boss measurement (2× step time) came from asking "how does Nez size its cells";
   Nez's full multi-cell scheme was measured slower for ordinary crowds, so a bounded variant was kept. The ranged
   gap (firing through walls) came from comparing with ray-cast gating in all three engines.
4. **Already sufficient:** waypoint arrival radius (= Godot `path_desired_distance`), attack priority, group caps
   (`maxAlive` = Phaser `maxSize` / Defold `max_count`), tag roles vs collision masks, messages vs signals, camera,
   tiles, animation, fixed step, tag index.
5. **Rejected:** ECS rewrite; general behavior trees / GOAP; RVO2/ORCA now; Effekseer runtime now; replacing Planck;
   a Phaser runtime; any Defold code (licence).
6. **Scheduled:** clearance path finding; `sequence` timeline (C/D); native VFX primitives with curves (D);
   swept box cast and named input actions (E); per-system timings and an object ceiling (F); pooling for short-lived
   prefabs and neighbour caps (prototype after a benchmark); utility-style attack choice (AI increment).
7. **Evidence:** encounter.smoke 50 checks (4 new); `encounter-scenarios.mjs --only boss`; data in
   `docs/milestones/evidence/encounter-scenarios.json`.
8. **Measurements:** 100 chasers + 2 bosses 1.48 → 0.9 ms/step, 200 + 2 bosses 3.7 → 2.0 ms/step; ordinary crowds
   unchanged within noise. Authoring: a wall-aware shooter is one field (`"wallTag": "wall"`) instead of a rule set
   checking line of sight (not possible before without a custom behaviour).
9. **Licences / provenance:** nothing copied; licences recorded per project at the examined commit. Defold License
   §4a forbids derivative game-engine products (ideas only). Godot's `thirdparty/rvo2` is Apache-2.0. Effekseer
   sample assets have no licence file at this revision: not to be used.
10. **Docs:** `docs/research/upstream-adoption.md`, `docs/roadmap/capability-adoption.md`; AGENTS.md, CLAUDE.md,
    HANDOFF.md, PROJECT-STATE.md, the B report (§12–13) and the milestone doc point to them.

## Unresolved / recommendations

1. Path finding for large enemies through narrow gaps (grid cell = object size): clearance grid or flow field, as a
   separate increment.
2. Crowds that cannot overlap queue at chokepoints (slower than overlapping crowds): by design; level design guidance
   added (gaps ≥ 2× the largest enemy).
3. Momentary overlaps in BLINKSTRIKE B/C (portal spawn "anyway", strike push), resolved within a step or two.
4. Same-frame spawner spawns do not see each other.
5. Device performance and fun not measured. Audio quality debt (3/10) unchanged by request.
6. After the owner's evaluation: consider `space` as the default for new chasing enemies (not old games).
