# Milestone 2, increment B — Professional encounter system: report

Date: 2026-12-05. Branch `claude/friendly-rubin-qnwfip` (engine and playtests). Status: **ready for the owner's
review checkpoint; nothing merged.** Exact commits, PRs and URLs: section 12.

The question: when many enemies are on screen, do they pile up, appear on the player, all strike at once, or hit
without a warning? And can an agent author fair, readable encounters without writing logic? Everything below was
measured in the official persistent playtest lab with official blocks only. Bot numbers describe crowds; they do not
measure fun. Headless step times compare settings; they are not a phone's frame time.

## 1. Baseline (before any change)

Engine `44670fb` (main after Audio A2), BLINKSTRIKE as published (`bazisaz-playtests/blinkstrike/project.json`),
measured by `scripts/benchmarks/encounter-baseline.mjs` (lab bot taps the enemy nearest the hero; `--start-wave` is a
labelled FIXTURE that only rewrites the starting wave). The lab's new `encounter` reading was added first, with no
behavior change, so the baseline is the old engine's behavior.

| Run | Lasted | Reached | Crowd max | Steps with overlap | Worst overlap | Pressing max |
|---|---|---|---|---|---|---|
| aimed bot (0.5 s, ±18 px), seed 1 | 60 s | wave 5 | 3 | 3% | 0.44 | 2 |
| aimed bot, seed 2 | 61 s | wave 5 | 6 | 3% | 0.38 | 2 |
| slow bot (1 s, ±30 px), seeds 1/2 | 29.5 / 39.5 s | wave 2 / 3 | 3 / 6 | 0 / 18% | 0.12 / 0.60 | 1 / 2 |
| passive (never taps) | 12 s | wave 1 | 3 | 33% | 0.42 | 1 |
| slow bot, FIXTURE wave 4 | 25.5 s | wave 5 | 7 | 28% | 0.69 | 2 |
| slow bot, FIXTURE wave 7 | 14.5 s | wave 7 | 11 | 44% | 0.88 | 3 |
| aimed bot, FIXTURE wave 7 | 18 s | wave 8 | 10 | 33% (up to 9 pairs) | 0.94 | 3 |

"Overlap" = two enemies whose boxes overlap by more than a quarter of the smaller box. Mean step 0.15–0.35 ms.

Reading: early waves are rarely crowded and the bot dies from single contacts (precision), not crowds. From wave 4 the
crowd grows to 7–12 and enemies sit on each other in a third to half of all steps, nearly fully (0.9 of the smaller
box), with up to 3 pressing on the hero at once. This matches the owner's "sometimes".

## 2. Audit, classified

| # | Area | Finding | Class |
|---|---|---|---|
| 1 | Separation | `chase.spread` is centre to centre (BLINKSTRIKE: 80 px for enemies 84–210 px) and its push is capped, so a settled crowd overlaps. Arena, 100 chasers: 500 overlapping pairs. | engine defect (poor default) |
| 2 | Separation | No size-aware spacing; no overlap resolution for non-physical crowds. | missing capability |
| 3 | Spawning | `spawn`/`spawner` place blindly: no distance from the player, no separation, no density check, no cap except `limit` (which deletes the oldest). BLINKSTRIKE computed its own 256 px sideways rule with formulas. | missing capability |
| 4 | Spawning | No failure mode: a rule that cannot be met could not even be expressed; designers had no way to see refusals. | missing capability + observability |
| 5 | Attacks | Contact is the attack: every enemy touching the hero hurts at once, without warning. No slots, budgets or turns. | missing capability + design |
| 6 | Telegraph | No lifecycle (prepare / warn / strike / recover / cooldown); every game built its own with values and waits (BLINKSTRIKE's spiker and Warden). | missing capability |
| 7 | Observability | The lab showed positions only: no overlap, pressure, spawn or attack measurements. | tooling |
| 8 | Path finding | `avoidTag` grid uses cells the size of the object, aligned to the world: a 104 px enemy cannot see a 140 px gap at all. | pre-existing limit (not changed) |
| 9 | Performance | `forCrowdNear` already used a grid; no quadratic loops found. | — |
| 10 | Authoring | Fair crowds needed formulas, variables and custom rules (BLINKSTRIKE's director). | docs + tooling |

## 3. Research: Recast/Detour Crowd

Detour Crowd (recastnavigation) agents have a radius, a separation weight and a "collision query range"; neighbours
come from a proximity grid; velocities are planned (optionally with obstacle avoidance), integrated, and then
remaining overlaps are resolved iteratively by pushing pairs apart along their separation (several iterations), and
paths are corridors over a navigation mesh. What we took, without the dependency: a per-agent personal space measured
from the agent's size; a proximity grid (spatial hash) for neighbours; smoothed desired velocity; and iterative
post-move overlap resolution that respects walls. What we did not take: the navmesh, corridor optimisation and
velocity-obstacle sampling — 2D mobile arenas did not need them (section 7). No dependency was added.

## 4. What was built (all opt-in)

**B1 — spawning rules** on the `spawn` action and the `spawner` behavior: `maxAlive` (+`countTags`), `awayFrom` +
`minDistance` (edge to edge), `apart` (from its own kind), `maxNearby` within `nearbyRadius`, `clearOf` (not on
walls), `tries` (1–50, default 12), `ifNoRoom` (`skip` default, or `anyway`: the best place tried), `scatter`; new
places `inView` and `inScene` (+`margin`). Each attempt is bounded (tries × objects); an impossible rule is skipped
at a bounded cost and the lab counts the refusal with its reason (full, near, apart, crowded, blocked, noArea).

**B2 — size-aware spacing**: chase `space` (px, edge to edge). Steering: arrival toward the aim; a push from each
neighbour inside its room, proportional to how far inside, along the centre line (a deterministic angle when exactly
on top); clamped to the chaser's speed; smoothed (rate 10/s) so it does not shake. After every object has moved, two
rounds resolve remaining overlaps along the shorter axis, half each, never into a wall of the body's `solidTag`.
Neighbours through a spatial hash rebuilt once a step. `stopAt` (px) keeps a shooter at a distance. Path points of
`avoidTag` count as reached within half the chaser's size (a crowd member cannot always reach a point another member
stands on; without this, two chasers met at a corner point and stalled — found by the obstacles scenario).

**B3 — attack coordination**: behavior `attack` (`targetTag`, `reach`, `slot`, `priority`) and scene `attackSlots`
(`{"melee": 2, "ranged": 1, "total": 3}`, whole numbers 1–50). Slots are per target and per kind; `total` caps all
kinds. Requests are granted once a step, after every behavior ran: higher priority first, then who has waited
longest. Without a slot an enemy waits `waitAt` px off (and while resting). A slot is freed when its holder dies,
is hidden, finishes, or cannot reach the target in 3 s; a scene start clears everything.

**B4 — telegraph lifecycle**: `prepare` → `telegraph` (flashes `warnColor`; the aim is fixed here so the player can
dodge) → `active` (value `attacking` = 1; optional `lunge` at the fixed aim) → `recover` (an opening) → `cooldown`.
Every phase fires the trigger `attackPhase`, so rules add shots, sounds or pictures; the behavior hurts nothing by
itself (the game's rule decides, e.g. only while `attacking` is 1). Not forced on any enemy.

**B5 — authoring**: schema and validation (fatal only for meaningless numbers); editor fields (Persian), scene
"attack turns" fields, sentences and places; editor warnings (spread smaller than the object, telegraph < 0.25 s,
waitAt < reach, slot kind not in attackSlots, minDistance without awayFrom, maxAlive 0, minDistance larger than the
scene); catalogue entries with examples; MCP `set_encounter` and CLI `game.mjs encounter` with profiles gentle / fair
/ intense; a tested recipe (`enemy-crowd`); AGENTS-GAMES, start-here, playtest guide, GUIDE-fa.

**Diagnostics**: the lab observation `encounter` (crowd by group, overlap now/max/mean, worst overlap, pressure,
spawns made/refused by reason/tries, attack phases, slots used/limit, most striking at once, waits, shortest warning,
movement, step time) and each entity's `attack` (phase, slot, turns). Bounded; no engine access was opened.

## 5. Compatibility

Every field is optional; without them the old code runs unchanged (`spread` included). Evidence: five deterministic
fixture games (crowds with `spread`, without, path finding round walls, spawns with `limit` and `count`, contact
melee) hash every object's position every 10 frames for 600 frames identically in `44670fb` and in the new engine
(`encounter.smoke`, first five checks). Single-file JSON and exports are unchanged; old builds were not touched.
Bug fix vs behavior change: no existing behavior was changed; the `spread` defect is warned about and documented,
not altered, because old games depend on it.

## 6. Scenario results (`scripts/benchmarks/encounter-scenarios.mjs`, evidence/encounter-scenarios.json)

| Scenario | Old way | New |
|---|---|---|
| Arena 25, settled | 70 overlapping pairs, worst 1.0 | 0 pairs, worst 0.02; residual motion 7 px/s |
| Arena 100, settled | 500 pairs | 0 pairs, worst 0.05; 6 px/s |
| No spacing at all, 100 | 4950 pairs (all on one spot) | — |
| Melee 10 (contact = attack) | pressing up to 10 at once, warning none | attack slots 2: most striking at once 2, 22 attacks in 30 s, every warning 0.6 s, turns 2–3 each (fair), longest wait 11 s |
| Ranged 6 | — | one shooting at a time, 20 shots, all keep ~296 px off, every warning 0.5 s |
| Obstacles, 140 px gap | 10/12 through (overlapping) | 8/12 at 30 s; big enemies (104 px) never see the gap (path finding, pre-existing) |
| Obstacles, 200 px gap | 12/12 by 15 s, 20 pairs overlapping | 12/12 by 30 s, 0 overlapping (they queue) |

Spacing behaves under mixed sizes (48–128 px) and speeds (70–142 px/s) without jitter (direction flips 3–10 per 30
members over 4 s; mean speed of a settled crowd under 8 px/s).

## 7. Performance (headless Chromium in a cloud container; relative only)

| Chasers | old `spread` mean / worst ms | `space` mean / worst ms |
|---|---|---|
| 25 | 0.07 / 0.8 | 0.12 / 2.3 |
| 50 | 0.13 / 3.9 | 0.28 / 4.5 |
| 100 | 0.28 / 1.2 | 0.60 / 3.0 |
| 200 | 0.77 / 3.0 | 1.49 / 5.3 |
| 300 | 1.38 / 6.0 | 2.46 / 6.8 |

`space` costs about twice the old spread (it also resolves overlaps), growing roughly linearly (spatial hash, no
quadratic loop, no extra physics bodies). 300 chasers fit well inside a 16.7 ms frame here; a phone may be several
times slower: not measured on a device.

## 8. Path finding evaluation

Local steering is enough for open arenas, rings, and walls with gaps at least twice the largest enemy (scenarios
above). It is not enough when big enemies must find narrow gaps: the existing grid search (cell = object size, from
the world corner) cannot represent them, and a crowd that cannot overlap queues at a choke point (slower than an
overlapping crowd, by design). A lightweight fix — a finer grid with clearance (each cell knows how much free room it
has) or a flow field toward the player shared by the whole crowd — is a separate milestone; recommendation in
section 11. No navmesh dependency is needed for 2D mobile games.

## 9. BLINKSTRIKE comparison builds

Three builds from the published audio-designed game (`bazisaz-playtests/blinkstrike-encounters/README.md`), audio and
visuals proven identical by `compare-projects.mjs`:

- **A baseline**: the same project byte for byte, on the new engine.
- **B minimal**: one `set_encounter fair` call (30 field changes): `space` 16 on every chasing enemy, portal spawns
  apart 24 / scatter 60 / anyway. Contact still hurts at once.
- **C redesigned**: B + `attack` on drifters (0.6 s warning, lunge 420) and brutes (0.8 s, lunge 320),
  `attackSlots` melee 2, and the contact rule hurts only while a drifter or brute strikes (35 field changes).

Same lab bot and seeds for each (game randomness unseeded; the bot does not dodge):

| Run | Build | Lasted | Wave | Score | Crowd max | Overlapping pairs (mean/step) | Worst overlap | Pressing (mean / max) | Attacks (started, most at once, shortest warning) |
|---|---|---|---|---|---|---|---|---|---|
| aimed-s1 | A baseline | 59.5 s | 5 | 1990 | 4 | 0.01 | 0.55 | 0.04 / 2 | — |
| aimed-s1 | B minimal | 61 s | 5 | 2590 | 4 | 0 | 0.4 | 0.03 / 2 | — |
| aimed-s1 | C redesigned | 48 s | 4 | 1365 | 4 | 0 | 0 | 0.03 / 1 | 33, 1, None s |
| aimed-s2 | A baseline | 61 s | 5 | 2725 | 5 | 0.01 | 0.74 | 0.03 / 3 | — |
| aimed-s2 | B minimal | 53 s | 4 | 1770 | 5 | 0 | 0.03 | 0.05 / 1 | — |
| aimed-s2 | C redesigned | 59 s | 5 | 2220 | 6 | 0 | 0.48 | 0.05 / 2 | 36, 1, 0.6 s |
| slow-s1 | A baseline | 37.5 s | 3 | 580 | 4 | 0 | 0 | 0.04 / 1 | — |
| slow-s1 | B minimal | 36.5 s | 3 | 650 | 2 | 0 | 0 | 0.05 / 1 | — |
| slow-s1 | C redesigned | 40.5 s | 3 | 665 | 6 | 0 | 0.02 | 0.07 / 1 | 22, 1, 0.6 s |
| passive | A baseline | 13 s | 1 | 0 | 4 | 0 | 0.2 | 0.14 / 2 | — |
| passive | B minimal | 12.5 s | 1 | 0 | 4 | 0 | 0 | 0.16 / 2 | — |
| passive | C redesigned | 14.5 s | 1 | 0 | 4 | 0 | 0.64 | 0.03 / 1 | 7, 1, 0.6 s |
| slow-w4 | A baseline | 15.5 s | 4 | 410 | 7 | 0.12 | 0.76 | 0.09 / 2 | — |
| slow-w4 | B minimal | 24.5 s | 5 | 485 | 8 | 0 | 0.69 | 0.1 / 2 | — |
| slow-w4 | C redesigned | 15.5 s | 4 | 285 | 8 | 0 | 0.46 | 0.14 / 2 | 4, 1, 0.6 s |
| slow-w7 | A baseline | 12.5 s | 7 | 540 | 12 | 0.58 | 0.79 | 0.14 / 3 | — |
| slow-w7 | B minimal | 13.5 s | 7 | 300 | 11 | 0.01 | 1 | 0.44 / 3 | — |
| slow-w7 | C redesigned | 15.5 s | 7 | 390 | 11 | 0.01 | 0.74 | 0.49 / 3 | 10, 2, 0.6 s |
| aimed-w7 | A baseline | 11.5 s | 7 | 60 | 12 | 0.88 | 0.64 | 0.66 / 4 | — |
| aimed-w7 | B minimal | 12.5 s | 7 | 45 | 11 | 0 | 0.93 | 1.16 / 4 | — |
| aimed-w7 | C redesigned | 11.5 s | 7 | 325 | 11 | 0.01 | 0.78 | 0.2 / 3 | 8, 0, None s |

Reading: overlap in late waves falls from 0.58–0.88 pairs per step (A) to 0–0.01 (B, C); momentary overlaps remain
(a portal enemy made "anyway" on a crowded spot, or a strike's push). Pressure on the hero does not fall in B: a crowd
that cannot stack surrounds the hero (wave 7: 0.44–1.16 pressing on average vs 0.14–0.66), so spacing makes the crowd
readable, not easier. C caps simultaneous melee attacks and every finished warning lasted its full 0.6 s. Survival
differences are within single-run noise; fairness and fun need the owner's play.

## 10. Authoring effort, before and after

| Task | Before | After |
|---|---|---|
| Keep a crowd of mixed sizes apart | not possible without overlap (`spread` centre to centre) | 1 field (`space`) per enemy, or 1 call (`set_encounter`) for all |
| Spawn away from the player, apart, capped | formulas on an anchor object + variables + a count rule (BLINKSTRIKE: 3 rules, 2 values, a 90-character formula) | fields on the spawn; or 1 call |
| At most N attack at once, fairly | a director with variables (not fair, not per target) | 1 scene field + behavior |
| Warn before striking | per-enemy custom behavior with values and waits (spiker: 4 rules) | behavior fields; `attackPhase` for extras |
| BLINKSTRIKE minimal build | — | 1 call: 30 field changes |
| BLINKSTRIKE redesigned build | — | the call + 2 behaviors + 1 scene field + 1 rule (35 field changes) |

## 11. Unresolved issues and recommendations

1. Path finding for big enemies through narrow gaps (section 8): a clearance grid or flow field, as its own increment.
2. Audio remains 3/10 against a target of 5 (deferred by the owner; not touched here).
3. Fun is unmeasured: the comparison builds need the owner's play on a phone (checklist in QUESTIONS-FOR-OWNER.md).
4. ~~Spawns from a spawner in the same frame do not see each other~~ — fixed in the final review (§14.1).
5. `attack` moves only with a `chase`; it does not path-find by itself.
6. Device performance not measured (headless only).
7. Recommendation: make `space` the default of new chasing enemies in the editor and recipes (not of old games),
   after the owner's evaluation.

## 12. Upstream study and what it changed in B

The owner's supplementary brief asked to study Phaser, Godot, Nez, Defold, Box2D, Effekseer, Bevy and HaxeFlixel and
to bring B-relevant findings into B. Full record, pinned commits and licences: `docs/research/upstream-adoption.md`;
backlog: `docs/roadmap/capability-adoption.md`.

- **Changed B (implemented, tested):**
  - `attack.wallTag`: an attacker asks for a slot and warns only with a clear line to the target (ray-cast gate as in
    Godot RayCast2D, Box2D `b2World_CastRayClosest`, Nez `Linecast`). Before: shooters fired through walls.
    encounter.smoke: 3 checks.
  - Crowd grid: members far larger than the rest are kept aside (Nez SpatialHash idea). Before: two 360 px bosses
    doubled the step (100 chasers 0.74 → 1.48 ms; 200: 1.82 → 3.68 ms). After: 0.87–0.93 and 1.88–2.20 ms. Ordinary
    crowds use the same grid as before. Nez's full multi-cell registration was tried and measured slower for ordinary
    crowds, so it was not kept. encounter.smoke: 1 check; benchmark `--only boss`.
- **Confirmed B's design (no change):** Godot NavigationAgent2D `path_desired_distance` = B's `reached` radius;
  `avoidance_priority` = `attack.priority`; Phaser `Group.maxSize` / Defold `factory.max_count` = `maxAlive` with a
  "full" refusal.
- **Not taken into B (scheduled or rejected, with reasons in the research file):** clearance path finding (backlog
  #1), RVO2/ORCA avoidance (no measured need; Apache code), pooling (needs a churn benchmark first), behavior
  trees/GOAP (hard for agents to author), ECS rewrite, Effekseer runtime (D decides; native primitives first).
- **Licences:** nothing copied. Defold's licence forbids derivative game-engine products: ideas only.

## 13. Test results (final)

Local, this container (headless Chromium):
- encounter.smoke 50/50; agent 16/16; mcp 87/87; learning 31/31; catalogue 35/35; playtest 43/43; contact 32/32;
  fixtures 24/24; stress 5/5; web 12/12; server 33/33; authoring 20/20; interaction 7/7; assets 16/16; demos 10/10;
  audio 63/63.
- editor 370/371: "applied particles survive reopening the editor" fails, and fails identically on the old engine
  44670fb in this container (timing flake, not B).
- smoke: "day and night" (also fails on 44670fb here) and "floating words" (timing); art 56/57 "entrances pop"
  (timing). CI on `f2df7da`: build and all 21 test jobs pass (editor, smoke and art included).
- A real B regression was caught by CI (agent.smoke): the editor flagged the optional spawn-rule groups
  `awayFrom`/`clearOf` as missing. Fixed (`src/editor/issues.ts`), agent.smoke 16/16 and editor's "nothing to point
  out" check pass.

## 14. Final review and hardening (2026-12-05)

Owner evaluation (recorded, unchanged): A baseline wave 3, B minimal wave 3, C redesigned wave 5; the owner prefers
C; no numerical ratings were given (none are inferred); not causal proof. Owner decisions: fix B, merge after review;
then B2 clearance-aware navigation; then C. Audio A3 deferred. The published A/B/C builds are untouched.

New test file `scripts/encounter-lifecycle.smoke.mjs` (36 checks, in `npm test` and CI). "Failed before" logs, run on
the pre-hardening engine 960d010: `evidence/b-hardening-spawn-before-fix.log` (8 failures),
`evidence/b-hardening-attack-before-fix.log` (7 regression failures + 1 tally field missing).

### 14.1 Same-frame spawning (P0)

- **Root cause.** A spawner's spawns are collected in the step's `spawned` list and join the scene after every
  behaviour has run (`insertAbove`). `maxAlive`, `apart`, `maxNearby` and `clearOf` looked only at the scene, so a
  second spawner — or two prefabs of one spawner — in the same frame neither counted nor avoided them. The `spawn`
  action inserted immediately, so rules were less exposed (BLINKSTRIKE uses only the action: unchanged).
- **Fix: reservation.** `Game.spawnWorld()` answers "who is there" as the live members of a group (tag index,
  alive and visible) plus this step's pending spawns. Both the action and the spawner use it. A place is reserved the
  moment a spawn is decided; a refused spawn reserves nothing.
- **Hard vs soft.** Hard limits, never bypassed: `maxAlive` (counting `countTags` groups, else the prefab's own
  groups/id) and `clearOf` (never overlapped). Soft rules: `awayFrom`/`minDistance`, `apart`, `maxNearby`.
  `ifNoRoom: "anyway"` relaxes only soft rules: among the tries that keep the hard limits it picks the first with the
  fewest soft failures; if every try is inside `clearOf`, nothing spawns ("blocked").
- **Destroy and spawn in one frame.** A destroyed object is gone from the index at once: a spawn later in the same
  frame may use its place and its `maxAlive` slot. Hidden objects do not count.
- **Checks (10):** same-frame cap; `apart` across mixed sizes; `maxNearby`; per-group `countTags`; "anyway" keeps
  `maxAlive`; "anyway" never inside `clearOf`; failed spawn reserves nothing; destroy then refill; scene restart;
  plain spawners unchanged.

### 14.2 `wallTag` contract (P0)

- One target is locked from `engage` to `recover`; the aim point is fixed when the warning starts and does **not**
  follow the target.
- The line is checked: before asking for a slot, at `prepare`, at aim lock (attacker centre → target centre) and at
  the strike (attacker centre → the locked aim point). Walls made, destroyed, shown or hidden mid-attack are seen at
  the next of these checks; a moving attacker is checked from where it is.
- Blocked at aim lock: slot freed, back to approach. Blocked at the strike: `ifBlocked: "cancel"` (default) frees
  the slot, counts `cancelled`, goes to cooldown; `"strike"` strikes anyway.
- Target destroyed or hidden during a locked phase: the attack is cancelled (`cancelled`), never redirected.
- **Not claimed:** `wallTag` does not stop a projectile or a lunge once the strike happens; bullets need their own
  wall rules. The test is a centre line, not the attacker's full box.
- Checks: wall during telegraph cancels; `ifBlocked: "strike"` strikes; without `wallTag` walls are ignored; wall
  during prepare; aim fixed while the target moves.

### 14.3 Attack lifecycle and slots (P0)

| Case | Before | After |
|---|---|---|
| Attacker hidden while holding a slot | kept the slot; 2 attacked with 1 slot; resumed mid-warning | step skipped; slot freed; resets to approach |
| Attack behaviour switched off (state `onlyIn`) | slot leaked forever (`attacking` stuck at 1) | reset and freed at end of step |
| Attacker destroyed | freed (WeakMap) | freed, counted `cancelled` if mid-attack |
| Target hidden | still struck | cancelled |
| Target destroyed mid-warning | redirected to another target | cancelled |
| Unreachable target, multiple targets, kinds + total, priority/starvation, zero-length phases, 15 fps, scene restart/transition/game restart | already correct | tested (no change) |

### 14.4 Crowd separation (P1)

| Case | Result |
|---|---|
| Pile of 20 on one spot | burst at 7 480 px/s → resolution now moves a member at most max(8 px, 20 % of its size) a step: ~1 450 px/s, open by frame 18 |
| Knockback every 1.5 s | 0 overlap |
| Fast chasers (600 px/s) | 0 overlap |
| Half the crowd without `space` | overlap by design (not crowd members) |
| Four bosses | overlap only during the first 30 frames (initial placement), then 0 |
| Narrow passage | existing obstacles check; queues at chokepoints (B2) |
| Spawn fallback ("anyway") | soft overlap only, resolved within frames; never in `clearOf` |

BLINKSTRIKE C bot (wave 7, seed 3), hardened vs as reviewed: overlapping mean 0.01 vs 0.01, share of steps with any
overlap 0.28–0.39 vs 0.29–0.45. Not a material experience change → no new build.

### 14.5 Authoring (P1)

`set_encounter` (MCP) and `game.mjs encounter` (CLI): write only real changes and report each as `old → new`;
merge, not replace, the scene's `attackSlots` (its own kinds such as "boss" stay); touch chase/attack only when they
target the player's group; custom behaviours are edited once ("shared by every scene"); a second identical call
changes nothing and says so; unknown profiles are refused. 6 checks.

### 14.6 Performance (headless Chromium, same container, relative; `scripts/benchmarks/encounter-ab.mjs`)

| Scenario | 960d010 (ms/step) | hardened (ms/step) |
|---|---|---|
| 100 chasers | 0.78 | 0.87 |
| 300 chasers | 2.77 | 2.95 |
| 100 + 4 bosses | 0.81 | 0.82–0.99 |
| 8 spawners | 0.67 | 0.65 |
| Spawn churn | 0.58 | 0.61 |
| 60 attackers, 2 slots | 0.37–0.45 | 0.46 |

Alternating-order reruns vary ±15 %; no material regression. Data: `evidence/b-hardening-perf.json`. No device claims.

### 14.7 Compatibility

All new behaviour applies only to games using B's opt-in fields. The five BEFORE_B position-hash fixtures are
identical; BLINKSTRIKE A/B/C pass `game.mjs check` with no problems.

### 14.8 Limits left

Centre-line sight; bullets are not wall-aware by `wallTag`; big enemies and narrow gaps (B2); crowds queue at
chokepoints; device performance and fun unmeasured.

## 15. Next: B2 clearance-aware navigation

Plan: [`b2-navigation-plan.md`](b2-navigation-plan.md) (proposed, not built). Baseline: a 210 px chaser passes a 260 px
gap at 1 of 7 offsets today. The briefed scenarios fit the runtime; "≤ 10 % more path time" does not (path time has
no lap of its own; a fine grid costs 17× more per search) and is replaced by explicit budgets.
