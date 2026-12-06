# Capability adoption roadmap

How the findings in [`docs/research/upstream-adoption.md`](../research/upstream-adoption.md) fit the milestone-2 plan
([`docs/milestones/professional-gameplay.md`](../milestones/professional-gameplay.md) §3). Nothing here is approved
for building beyond increment B; each item goes through its own increment, draft PR and owner review.

Every item needs: a defined problem, a baseline measurement, a bounded design, tests, before/after numbers,
backward compatibility (position hashes of old games), agent-facing integration (schema, catalogue, editor, docs,
lab), documented limits and a review checkpoint. Do not resume audio A3 (owner pause).

## Status of adopted items

Status words (owner instruction 2026-12-05): **proposed** (in this backlog), **implemented** (on a branch, tested),
**merged** (on main), **human-validated** (the owner played it and judged it). Nothing is human-validated by an agent.

| Item | Reference | Status | Evidence |
|---|---|---|---|
| Attack line of sight `attack.wallTag` (+ `ifBlocked`, checked at slot, prepare, aim lock and strike) | Godot RayCast2D, Box2D ray cast, Nez Linecast | merged (PR #5, 011f6b7) | encounter.smoke 3 checks; encounter-lifecycle.smoke 5 checks |
| Crowd grid keeps outsize members aside | Nez SpatialHash | merged (PR #5, 011f6b7) | boss scenario 2× step time → ≈ no change; encounter.smoke 1 check |
| Same-frame spawn reservation (pending spawns count for caps and spacing) | Phaser `Group.maxSize` / Defold factory limits (ideas) | merged (PR #5, 011f6b7) | encounter-lifecycle.smoke 10 checks; 8 failed before the fix |
| Tag index for wall/group queries (`Game.tagged`) | Bevy queries, Phaser groups | merged (PR #5, 011f6b7) | perf table in the B report |
| Per-system step timings | Bevy diagnostics | partly exists (`Game.profile`/`lap`, lab `debug.profile`); navigation has its own meter (B2: lab `navigation`, legacy searches timed while profiling) | backlog 6 |
| Clearance-aware navigation `chase.fit` (+ `ifNoWay`, lab `nav`/`navigation`) | Godot agent-radius erosion, Recast/Detour corridor + string pulling, Nez Dijkstra grid, Box2D overlap, Bevy diagnostics | implemented (B2 draft PR, branch `claude/friendly-rubin-qnwfip`), not merged | navigation.smoke 40 checks; gap probe 1/7 → 7/7; `evidence/b2-navigation-perf.json`; report `docs/milestones/b2-navigation-report.md` |

The owner played BLINKSTRIKE A/B/C (waves 3/3/5, prefers C, no ratings): that is a judgement of the builds, not a
validation of any single item above.

## Ordered backlog

Priority: P0 blocks a planned milestone or fixes a defect; P1 clear value with evidence; P2 only after measurement.

| Order | Capability | Class | Milestone | Depends on | Acceptance |
|---|---|---|---|---|---|
| 1 | Clearance-aware path finding for big enemies — **implemented in B2** (draft PR, awaiting review); see the status table and [`b2-navigation-report.md`](../milestones/b2-navigation-report.md) | Implemented | B2 | — | met: 7/7 offsets, refusal with a reason, hashes unchanged, still-target 100 agents 0.32–0.36 ms/frame; missed narrowly: moving target 0.52–0.60 ms/frame, lab worst grid rebuild 2.1–5.7 ms at 40k cells |
| 1b | Navigation spike smoothing: spread re-plans after a wall change over a few steps; warm size classes at scene start | Later, P1 | with the next increment that adds many doors | B2 | door-toggle worst frame < 4 ms for 100 agents; cold first-second worst < 8 ms |
| 1c | `check` validates amount shapes (`{ "var": … }` accepted today, then throws at run time) | Later, P1 (defect, pre-existing) | any small fix | — | a wrong amount shape is an error in `check`, with the right form |
| 2 | Declarative `sequence` (timeline of actions with delays) | Later, P1 | C (tutorial steps) and D (boss patterns) | — | a 5-step pattern in one block; exact timings in the lab; editor shows it as one sentence |
| 3 | VFX primitives with curves over life: slash arc, afterimage, impact ring, energy streak | Later, P0 for D | D | — | each with `@example` + intent search; ≤ 0.3 ms / 100 live particles headless; owner rating in a comparison build |
| 4 | Swept box cast (`castBox`) for lunges, dashes, fast bullets, swept glide | Later, P1 | E | — | a lunge never ends in a wall; a 2 000 px/s bullet never tunnels a 20 px wall |
| 5 | Named input actions (InputMap) | Later, P2 | E | — | one action bound to key + pad + touch zone; lab can press an action |
| 6 | Per-system step timings in the lab (behaviours, contacts, physics, crowd, render) | Later, P1 | F | — | numbers per system in the observation; overhead < 2 % |
| 7 | Scene-wide object ceiling with reason "limit" | Later, P1 (safety) | F or perf | 6 | runaway spawn stops at the ceiling; no demo reaches it |
| 8 | Pooling for short-lived prefabs (bullets, pickups, particles-as-objects) | Prototype, P2 | perf | 6 + a spawn-churn benchmark | ≥ 20 % fewer long frames; no stale values/slots/contacts/tweens (dedicated tests) |
| 9 | Utility-style choice among an enemy's attacks (weights by distance, crowd, health) | Later, P2 | AI increment after D | B `attack` | a boss with 3 attacks authored in one block; lab shows which was chosen and why |
| 10 | `max_neighbors`-style cap in crowd steering | Prototype, P2 | perf | 6 | only if a profile shows steering dominating at 300+ |
| 11 | Prefab groups / sub-scene instancing for large projects | Later, P2 | after F | — | keeps the single-file package and restricted MCP model; no folder migration |
| 12 | Terrain autotiling | Later, P2 | after F | — | — |

Rejected (see research §1): ECS rewrite; general behavior trees / GOAP; RVO2/ORCA now; Effekseer runtime in the page
now; replacing Planck; a Phaser runtime; any Defold code (licence §4a).
