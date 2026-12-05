# Capability adoption roadmap

How the findings in [`docs/research/upstream-adoption.md`](../research/upstream-adoption.md) fit the milestone-2 plan
([`docs/milestones/professional-gameplay.md`](../milestones/professional-gameplay.md) §3). Nothing here is approved
for building beyond increment B; each item goes through its own increment, draft PR and owner review.

Every item needs: a defined problem, a baseline measurement, a bounded design, tests, before/after numbers,
backward compatibility (position hashes of old games), agent-facing integration (schema, catalogue, editor, docs,
lab), documented limits and a review checkpoint. Do not resume audio A3 (owner pause).

## Done in increment B (awaiting owner review)

| Item | Reference | Evidence |
|---|---|---|
| Attack line of sight `attack.wallTag` | Godot RayCast2D, Box2D ray cast, Nez Linecast | encounter.smoke: 3 checks |
| Crowd grid keeps outsize members aside | Nez SpatialHash | boss scenario: 2× step time → ≈ no change; encounter.smoke 1 check |

## Ordered backlog

Priority: P0 blocks a planned milestone or fixes a defect; P1 clear value with evidence; P2 only after measurement.

| Order | Capability | Class | Milestone | Depends on | Acceptance |
|---|---|---|---|---|---|
| 1 | Clearance-aware path finding for big enemies (gaps per half-size) | Later, P1 | B-follow-up ("B2") or E | — | 210 px enemy finds a 260 px gap; refuses 140 px with a lab reason; old hashes unchanged; ≤ 10 % more path time |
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
