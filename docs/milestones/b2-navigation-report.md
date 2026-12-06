# B2 — Clearance-aware navigation: report

> **Update 2026-12-06: final review and hardening** — see §17. Sections 1–16 are the original B2 record.

Milestone 2, increment B2. Date 2026-12-06. Branch `claude/friendly-rubin-qnwfip` from main `87325b5`, which
includes the B merge `011f6b7`. **Status: implemented and tested; draft PR; not merged.** This is the B2 review
checkpoint. C, D, E, F and audio A3 have not been started.

Plan this follows: [`b2-navigation-plan.md`](b2-navigation-plan.md). Evidence is in [`evidence/`](evidence/):
`b2-gap-baseline.txt` (before and after), `b2-navigation-perf.json` (full benchmark). Tests are in
`scripts/navigation.smoke.mjs`, which has 40 checks and runs in `npm test` and CI.

## 1. Baseline (reproduced before any change)

Engine `87325b5`, `scripts/benchmarks/b2-gap-probe.mjs`. A chaser with `avoidTag` stands behind a wall with one gap,
and the gap is moved across 7 offsets. The results are identical to the plan's baseline on `e9e0c24`:

| Gap | Chaser | Went through |
|---|---|---|
| 260 px | 210 px | 1/7 |
| 140 px | 210 px | 0/7, silently |
| 400 px | 210 px | 6/7 |
| 120 px | 72 px | 5/7 |

Inspected: `chase.avoidTag`, `Game.chaseAim`, `Game.findPath`, `blockedCells`, the 0.3 s re-plan, waypoint arrival,
`space`/crowd, `attack` holds, and the lab.

**Cause.** The legacy grid cell is the chaser's size, aligned to the world origin. Any cell a wall touches is
closed. So a gap is found only when it happens to contain a whole column of cells. The path then runs through cell
middles, which may not be the gap's middle.

**Extra findings:**

- `blockedCells` is cleared at the start of every step. The legacy grid is therefore rebuilt on the first query of
  each step, not only when walls change.
- Each chaser runs its own breadth-first search every 0.3 s, with no sharing.

**Profiling first.** Before the algorithm changed, a navigation meter was added. Legacy searches are timed when the
lab profiles (`legacyQueries`), and this costs nothing outside the lab.

Legacy, 100 chasers, 2000×1400 maze: mean 0.55 ms/frame, but p95 7–8.5 ms and worst 20–34 ms. The spikes come from a
whole-grid rebuild plus several breadth-first searches landing in one frame.

## 2. Architecture

The new path is opt-in, enabled by `chase.fit: true`. Without `fit`, `Game.findPath` and its callers run exactly the
old code. The new code is `src/runtime/navigation.ts`, about 900 lines with no dependency, and three small hooks in
`Game.ts`.

```
walls of group T (alive, visible, not fixed)
  └─ NavGrid (one per group): fine wall mask, 4 px, plus a summed-area table → "is this box free?" in O(1)
       └─ NavClass (one per footprint rx×ry, rounded up to 4 px): walkable cells of the nav grid (16 px or more)
            └─ NavField (one per class × goal): Dijkstra distances from the goal, shared by every agent of that size
                 └─ agent: its own copy of the route; aims at the farthest route cell in a safe straight line
```

### B2.1 Shared clearance representation

- **NavGrid.** The walls are marked on a fine mask of 4 px cells, or coarser when the world is large: at most 250,000
  fine cells. A summed-area table then answers "does this box touch a wall?" in four lookups.
- **Nav grid cell.** The cell is `max(16, ⌈√(W·H/40 000)⌉)` px, so a grid never has more than 40,000 cells.
- **Walkable cells.** A cell is walkable for a footprint (rx, ry) when the agent's whole box is free of walls *for
  any centre inside the cell*. The box tested is `[c·cell − rx, (c+1)·cell + rx]` × the same for y. Anything
  outside the world counts as blocked.
  - This is conservative, so a route through walkable cells is safe to walk straight.
  - It needs no assumption that the centre stays on cell middles.
  - Rectangles are handled per axis: a 60×240 enemy and a 240×60 enemy get different classes.
- **The plan proposed a distance transform; the build uses this per-axis box test instead.** A distance transform
  gives one radius, so it treats every agent as a circle or square. The box test is exact for rectangles, costs the
  same, and with the summed-area table each test is O(1).
- **Size rounding.** Footprints are rounded *up* to 4 px. Rounding up can close a way but never opens an unsafe one.
- **No unsafe coarsening.** On a coarse grid (a large world), a gap can be refused that a finer grid would allow.
  It is never crossed unsafely. Scenario J tests this.

### B2.2 Shared fields, bounded caches

- **Fields.** A field is a Dijkstra search from the goal over one class. It uses a Dial bucket queue, with cost 5
  for a straight step and 7 for a diagonal. A diagonal is allowed only when both straight neighbours are free, so
  there is no corner cutting.
- **Sharing.** Every agent of that footprint chasing that goal reads the same field. 100 agents in 4 sizes chasing
  one hero use 4 fields, not 100 searches.
- **Goal keys.** The key is the target's id while the target is seen, otherwise the point. A field is rebuilt for a
  moving target at most every 0.25 s.
- **Unwalkable goal.** If the goal's cell is not walkable for the size (a target against a wall), the walkable cells
  within reach of it become the seeds.
- **Caches:**
  - fields: at most 16 (`MAX_FIELDS`), least recently used dropped;
  - size classes: at most 12 per grid (`MAX_CLASSES`); when full, a larger class that already exists is used, which
    is safe because it is more conservative;
  - grids: one per wall group.
- **Build budget per step:**
  - at most 2 field builds and 2 class builds;
  - within 1 ms of build time, and the first build of each kind is always allowed;
  - a refresh (target moved) may only use half of the budget, so an agent with no route at all gets one first;
  - an agent whose build is deferred keeps its old route when it has one; otherwise it waits one step (`field pending`).

### B2.3 Safe smoothing (string pulling)

- **Own route copy.** Each agent copies its route from the field, so it does not depend on the field staying cached.
- **Progress.** Progress is the nearest route cell within its own half-size that it can see in a straight safe
  line. A crowd that pushes it off the exact cells does not strand it.
- **Aim.** The agent aims at the farthest of the next 12 route cells (`LOOKAHEAD`) that its *whole footprint* can
  reach in a straight line. The check is `clearLine`: a supercover walk over walkable cells, corners included. It
  never casts a ray from the centre alone.
  - The last cell is tried first, then a binary search.
  - At the end of the route, the agent aims at the goal itself when it is clear; otherwise at the nearest point toward
    it that is clear.
- **Agent outside a walkable cell.** If a crowd pressed the agent somewhere clear but outside a walkable cell, it
  first steps to the nearest walkable cell (status `moving`). Only when its box actually overlaps a wall does it
  report `unstuck`.
- **Aim cache.** An aim is reused for up to 3 steps (`AIM_EVERY`) while the route and grid are unchanged. A moving
  target invalidates it only when the aim is the target itself or the route's last stretch.

### B2.4 Explicit unreachable behaviour

- **Agents that will not arrive.** `ifNoWay: "closest"` (the default) walks to the reachable cell nearest the
  target, computed once per field and connected component, and waits there. `"wait"` stays put. Either way the agent
  sets off again by itself when the walls change.
- **Reasons.** Each reason is decided from connected components. They are listed in §4.
- **Legacy fallback.** Chasers without `fit` keep the old behaviour, including straight chasing when the search
  fails.

### Dynamic obstacles (§6 of the brief)

- **What navigation tracks.** Walls of the `avoidTag` group: made, destroyed, shown, hidden, moved, resized, and
  anything a rule changes, doors included.
  - Once per step and per group, a signature over the walls is compared: key, x, y, width and height of each alive,
    visible, non-`fixed` wall, at ¼ px.
  - If it differs, the grid is rebuilt, but only around the change. The mask and sums are copied, then only the
    changed box is marked again and only the rows below it are summed again.
  - Size classes are worked out again only inside the changed box, grown by the footprint.
  - Every field of that group is dropped, so no stale field survives.
  - At most one rebuild per group per step.
- **What collision alone handles.** Anything not in the `avoidTag` group: other enemies (handled by `space`/crowd),
  the player, and moving bodies in other groups.
- **A wall of the group that moves every step rebuilds the grid every step.** This is about 1 ms at 11k cells,
  bounded at once per step. Moving platforms should not be in the avoid group; see §15.

### Encounter integration (§7)

- **Crowds and attacks.** `space` and crowd resolution, spawn rules and attack slots are unchanged and apply on top.
- **No replanning while still.** While an attack holds the attacker still or it is lunging, `chaseAim` returns
  without planning.
- **Telegraph and waitAt.** Telegraph, `waitAt` and `stopAt` work as before. Navigation only chooses the aim point.
- **Bosses.** Several bosses can share one passage; scenario H checks slots, overlap and walls.
- **RVO/ORCA.** Not used.

## 3. Upstream patterns: adopted and rejected

Revisions are the ones pinned in [`docs/research/upstream-adoption.md`](../research/upstream-adoption.md) §0. No code
was copied. Recast/Detour were not cloned; they are cited from their published algorithms. Files named below were read in the sparse clones unless marked. Every adopted item below is an idea, written independently in TypeScript against Bazisaz's data.

| Pattern | Upstream source (repo @ revision, files) | Licence | Taken? | Where in Bazisaz | Why |
|---|---|---|---|---|---|
| Erode walkable space by the agent radius | Recast `rcErodeWalkableArea` (not cloned; published algorithm); Godot `agent_radius` erosion in `modules/navigation_2d/2d/nav_mesh_generator_2d.cpp` (`godotengine/godot@5ba7e0a`) | zlib / MIT | **Adopted, as an idea**, in a per-axis box form | `NavClass` constructor | Big agents only see gaps they fit; one wall grid serves every size |
| Bake once per agent size, share between agents | Godot navigation maps per radius; Detour shared navmesh queries | MIT / zlib | **Adopted** | `NavGrid.classFor`, `MAX_CLASSES` | 100 agents in 4 sizes means 4 classes |
| Flow field / shared Dijkstra per goal | Nez `Nez.Portable/AI/Pathfinding/Dijkstra/{WeightedGridGraph,WeightedPathfinder}.cs` (`prime31/Nez@f7018c6`); flow-field practice | MIT | **Adopted** | `NavField` | One search per (size, goal), O(1) next step per agent |
| Path corridor plus string pulling (funnel) | Detour `dtNavMeshQuery::findStraightPath`, `dtPathCorridor` (not cloned) | zlib | **Adopted in grid form**: farthest safe cell by a footprint line test, not a funnel over polygons | `NavSystem.follow`, `NavClass.clearLine` | No zigzag; the path is one the body can actually follow |
| Arrival tolerances | Godot `NavigationAgent2D.path_desired_distance` / `target_desired_distance` (`scene/2d/navigation/navigation_agent_2d.h`) | MIT | **Adopted** (progress within its half-size, `reached`) | `NavSystem.route` | A crowd keeps agents off exact cells |
| Box overlap query | Box2D `b2World_OverlapAABB` (`erincatto/box2d@4f5245d`, `src/physics_world.c`) | MIT | **Adopted as an idea**: summed-area table over a fine mask | `NavGrid.boxBlocked` | O(1) conservative box test, no physics query per cell |
| Bounded caches, budgets, diagnostics | Bevy diagnostics (`bevyengine/bevy@f346067`, crate `bevy_diagnostic`, not in the sparse clone: published API); Defold resource limits (ideas only, licence §4a) | MIT/Apache-2.0 / Defold | **Adopted** | `MAX_FIELDS`, `MAX_CLASSES`, per-step budgets, `NavMeter`, lab `navigation` | Memory and spikes stay bounded and visible to agents |
| A* per agent | Nez `AI/Pathfinding/AStar/AStarPathfinder.cs`; Godot `AStarGrid2D` (published API) | MIT | **Rejected** | — | Shared fields serve many agents for one search; one-off queries are not needed yet |
| Navmesh (polygons) | Recast/Detour; Godot `NavigationServer2D` | zlib / MIT | **Rejected for now** | — | Needs polygon walls and a mesh builder; Bazisaz walls are boxes; the grid is simpler for agents to reason about and bounded |
| RVO/ORCA avoidance | Godot `thirdparty/rvo2` | Apache-2.0 | **Rejected** (brief) | — | `space` + crowd resolution show no lasting overlap in H and the demo |
| Distance transform clearance grid (the plan's own proposal) | Recast distance field | zlib | **Replaced** by the box test | — | Exact for rectangles at the same O(1) cost |
| Spatial hash for walls | Nez `SpatialHash` | MIT | **Not needed** | — | The summed-area table answers box queries in O(1) for any box |

## 4. API and examples

Schema: `ChaseBehavior.fit?: boolean`, `ChaseBehavior.ifNoWay?: 'closest' | 'wait'`. The catalogue is generated
from the types (`npm run catalogue`).

```json
{ "type": "chase", "targetTag": "player", "speed": 120, "avoidTag": "wall", "fit": true }
{ "type": "chase", "targetTag": "player", "speed": 90, "avoidTag": "wall", "fit": true, "ifNoWay": "wait", "space": 12 }
```

- **Editor (Persian).** `fit` is an advanced field, «فقط از راه‌هایی که خودش جا می‌شود», shown only when
  `avoidTag` is set and the chase is not `away`. `ifNoWay` is «اگر راهی به اندازه‌اش نبود». The behaviour's sentence
  gains «(فقط از راه‌هایی که خودش جا می‌شود)».
- **Warnings.** `check` warns when `fit` is set without `avoidTag`, and when `ifNoWay` has an unknown value.
- **MCP and CLI.** No new tool. The fields are found through the catalogue (search, `get_block`) and the new recipe
  `maze-navigation` (resource `bazisaz://recipes/maze-navigation`; built and checked through MCP by
  `learning.smoke`).
- **Lab, per entity:** `nav: { status, reason?, needs: {width, height}, cell, waypoint, replans }`.
- **Lab, per observation:** `navigation: { ms: {mean, median, p95, worst, frames}, rebuilds, rebuildWorstMs,
  classBuilds, classWorstMs, fieldBuilds, fieldWorstMs, deferred, fields, grids, classes, memoryKB, agents, cellPx,
  legacyQueries }`.
- **Reasons (§9 of the brief):**

  | Reason | Meaning |
  |---|---|
  | `too big for the way` | A point would get there, so every way is too narrow for this size (clearance) |
  | `target walled off` | Nothing gets there (unreachable) |
  | `no room at the target` | The target stands where this size never fits |
  | `target outside the world` | Outside the region |
  | `no room here` | The agent stands where it does not fit and no walkable cell is near |
  | `field pending` | The build budget is spent; it waits a step (budget / rebuilding) |

  A door that is shut is a temporary obstruction. It shows as `too big for the way` or `target walled off` while it
  lasts, and the agent resumes by itself (scenario F). Navigation never serves a stale field: fields are dropped when
  the grid changes.

## 5. Scenario results (navigation.smoke, 40/40)

| | Scenario | Result |
|---|---|---|
| A | 210 px through a 260 px gap, 7 offsets | 7/7 through (box fully past the wall); never pushed into the wall |
| B | 210 px and a 140 px gap | 0/7 through; reason `too big for the way`; no penetration |
| C | 72 px through a 120 px gap | 7/7 |
| D | Mixed sizes | The small one goes straight through the narrow gap; the big one goes round by the wide gap; both arrive |
| E | Rectangles 60×240 and 240×60, horizontal and vertical walls, 100 px gaps | Each passes the orientation it fits and refuses the other with a reason |
| F | Door shut mid-chase, then reopened; a door moved into the gap | Re-routes; never through a shut door; exactly 2 rebuilds; waits with a reason; through within 1 s of reopening; a moved door is seen |
| G | Target in a corner; target in a 100 px alcove | Within 20 px of a corner target; a 150 px enemy waits near the alcove with a reason |
| H | Three 180 px bosses, `space` 16, 1 attack slot, 420 px passage | All through; never more than 1 attacking; attacks happen; no lasting overlap; no penetration |
| I | 20 sizes × 6 targets | Fields ≤ 16, classes ≤ 12, memory < 4 MB; everyone still gets through |
| J | 12000×3000 world | Coarser cell reported; 420 px gap found by 210 px; 240 px gap may be refused, never crossed unsafely |
| K | Lifecycle | Restart; scene change; target destroyed; spawned enemies; wall spawned into the gap; switched off and on (`onlyIn`): no errors, no penetration, resumes |
| L | Legacy | No fields made; legacy searches measured |

**Gap probe after B2** (`evidence/b2-gap-baseline.txt`):

| Gap | Chaser | Legacy | With `fit` |
|---|---|---|---|
| 260 px | 210 px | 1/7 | **7/7** |
| 140 px | 210 px | 0/7, silent | 0/7, with the reason `too big for the way` at every offset |
| 400 px | 210 px | 6/7 | **7/7** |
| 120 px | 72 px | 5/7 | **7/7** |

On K, a chase switched off by `onlyIn` keeps its body's last velocity until something stops it. This is generic engine
behaviour, the same for legacy chasers and not part of navigation, so the check asks for resumption, no errors and no
penetration.

## 6. Compatibility

- **Nothing turns on by itself.** Old games have no `fit`, so they never reach the new code. `Game.findPath` is
  unchanged.
- **Position hashes.** `encounter.smoke`'s BEFORE_B position-hash fixtures and `fixtures.smoke` pass unchanged; see
  §14 for the run.
- **Formats and interfaces.** No change to the JSON format version, and no migration. Editor, MCP/CLI, export and
  restricted authoring are unchanged apart from the new optional fields. Restricted agents author data only, with no
  executable logic.
- **Builds.** Historical builds in `bazisaz-playtests` are untouched; the demo is a new folder.
- **Legacy cost.** The only change on the legacy path is a `performance.now()` pair around `findPath`, and only
  while the lab profiles.

## 7. Performance

**Environment:**

- headless Chromium (Playwright) in a cloud container;
- 4 vCPU, Intel Xeon @ 2.30 GHz, Linux 6.18, Node 22.23;
- `performance.now()` resolution in that page is 0.1 ms, so medians and p95 are quantised to 0.1 ms; means are sums
  and unbiased;
- 2 repeats each, shown as "run 1 / run 2";
- a "frame" is one 60 fps frame of the lab, about 2 engine steps.

**These are relative numbers on one machine and say nothing about phones.**

Maze: 2000×1400, three walls with gaps of 60–320 px, 6 pillars, chasers of 24/40/64/96 px with `space: 8`. "Warm"
is 600 frames after the first 60; "cold" is the first 60 frames, which include building the grid, classes and first
fields. Navigation ms is per frame; the step mean is the whole engine step.

| Scenario | Warm mean | Median | p95 | Worst | Cold mean | Cold worst | Step mean (warm) | Rebuilds (worst ms) | Fields | Memory KB |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 agent | 0.011 / 0.015 | 0 / 0 | 0.1 / 0.1 | 1.2 / 0.2 | 0.23 / 0.15 | 11.3 / 7.7 | 0.04 / 0.07 | 0 | 1 | 912 |
| 25 | 0.126 / 0.092 | 0.1 | 0.4 / 0.3 | 1.4 / 0.8 | 0.62 / 0.57 | 17.9 / 15.5 | 0.32 / 0.26 | 0 | 4 | 1073 |
| 50 | 0.149 / 0.160 | 0.1 | 0.4 | 3.3 / 1.1 | 0.67 / 0.66 | 13.2 / 18.4 | 0.43 / 0.48 | 0 | 6 | 1255 |
| **100** | **0.322 / 0.363** | 0.3 | 0.7 | 1.8 / 1.1 | 0.68 / 0.89 | 13.0 / 12.9 | 0.95 / 1.07 | 0 | 6 | 1255 |
| 200 | 0.726 / 0.732 | 0.7 | 1.3 | 2.0 | 1.58 / 1.44 | 13.4 / 19.6 | 2.69 / 2.69 | 0 | 6 | 1255 |
| 300 | 1.069 / 1.279 | 1.0 / 1.3 | 1.8 / 2.0 | 7.1 / 2.7 | 1.56 / 1.74 | 19.5 / 18.9 | 4.58 / 5.09 | 0 | 7 | 1298 |
| 25, moving target | 0.200 / 0.169 | 0.1 | 0.9 / 0.8 | 3.3 / 1.4 | 0.60 / 0.48 | 14.2 / 10.4 | 0.31 / 0.26 | 0 | 4 | 1073 |
| **100, moving target** | **0.523 / 0.596** | 0.4 / 0.5 | 1.3 / 1.5 | 3.5 / 5.2 | 1.06 / 1.14 | 11.3 / 17.2 | 1.23 / 1.28 | 0 | 16 | 1685 |
| 300, moving target | 1.334 / 1.192 | 1.2 / 1.1 | 2.5 / 2.1 | 5.4 / 3.3 | 1.89 / 1.94 | 14.3 / 16.0 | 4.69 / 4.18 | 0 | 16 | 1685 |
| 100, door every 1 s | 0.440 / 0.492 | 0.3 | 1.5 / 1.6 | **6.0 / 16.4** | 0.81 / 0.89 | 16.1 / 17.0 | 1.02 / 1.13 | 20 (2.3 / 1.2) | 6 | 1255 |
| 100, no `space` | 0.244 / 0.257 | 0.2 | 0.6 / 0.5 | 1.4 / 1.0 | 0.70 / 0.79 | 11.5 / 12.4 | 0.59 / 0.68 | 0 | 6 | 1255 |
| **Legacy 100** | 0.549 / 0.563 | 0 | **8.5 / 7.1** | **19.6 / 33.5** | 1.16 / 1.22 | 32.3 / 35.9 | 1.40 / 1.31 | — | 0 | 0 |
| Legacy 100, moving | 0.574 / 0.467 | 0 | 6.9 / 6.0 | 31.6 / 20.3 | 1.33 / 1.26 | 30.1 / 33.4 | 1.26 / 1.06 | — | 0 | 0 |
| Big world 4000×4000 (40,000 cells, 60 walls), door every 0.5 s, 40 agents | 0.619 / 0.662 | 0.1 | 3.8 / 4.2 | 9.7 / 6.1 | 0.83 / 1.17 | 15.1 / 21.8 | 0.64 / 0.68 | 40 (5.7 / 2.1) | 4 | 2006 |

Build costs:

- **Node microbenchmark**, 40,000 cells: grid 0.7 ms fresh, about 0.5 ms after a door change; class 0.8 ms; field
  1.1 ms. At 11,000 cells: grid 0.9 ms, class 0.17 ms, field 0.3 ms.
- **In the lab, warm:** the worst grid rebuild was 1.2–2.3 ms in the maze and 2.1–5.7 ms in the big world. The first
  grid of a game, cold, took 2.7–4.1 ms.

**Against the targets** (not weakened; reported as measured):

| Target | Result |
|---|---|
| ≤ 0.5 ms/frame mean, 100 agents in 4 sizes, 2000×1400 maze | **Met** for a still target: 0.32–0.36. **Narrowly missed** for a moving target: 0.52–0.60. |
| Grid rebuild ≤ 2 ms at about 40,000 cells | **Met in Node** (0.5–0.7 ms) and in the lab median. **Missed at the worst** in the lab: 2.1–5.7 ms warm, up to 4.1 ms cold. |
| At most 1 rebuild per frame per group | **Met** by construction (once per step per group) and counted: 20 rebuilds in 20 door changes. |

Notes on the targets:

- **Moving target.** Every 0.25 s the 4 fields refresh, and the agents near the end of their routes re-aim at the
  moving target. The aim cache now survives a moving target except on the last stretch.
- **Rebuild worst case.** The headless timer and occasional garbage collection add spikes. The change-only rebuild
  cut the Node cost by about a third.

**Spikes, not hidden.** Fit navigation removes legacy's p95 of 6–8.5 ms. Its own worst frames are:

- the cold start, 11–20 ms in the first second, when the grid, about 4 classes and the first fields are built;
- door toggles: 6–16 ms in a 100-agent maze, where every agent of the group re-plans, and builds and components land
  together;
- the big world, 6–10 ms.

Cold starts and door toggles are the main remaining cost; see §15.

## 8. Cache limits

| Limit | Value | When full |
|---|---|---|
| Fields | 16 | Least recently used dropped; agents keep their own route copies |
| Size classes per grid | 12 | The smallest bigger class already built is used (conservative); otherwise least recently used dropped |
| Grids | 1 per wall group | Replaced on a wall change |
| Nav cells | ≤ 40,000 (cell ≥ 16 px) | Cell grows with the world |
| Fine cells | ≤ 250,000 (4 px or more) | Fine cell grows with the world |
| Builds per step | 2 fields + 2 classes, ≤ 1 ms after the first of each | The rest wait a step (`deferred`, `field pending`) |
| Memory | about 0.9–1.7 MB (maze), 2.0 MB (4000×4000) | Measured by `memoryKB`; < 4 MB with 20 sizes × 6 targets (I) |

## 9. Authoring documentation

- `AGENTS-GAMES.md`: a new section on size-aware navigation (`chase.fit`), covering how to enable it, gap widths, the
  reasons, doors, moving walls, crowds and attacks, and measurement.
- `docs/agents/recipes.json` and `recipes.md`: the recipe `maze-navigation`, checked by `learning.smoke` through MCP.
  It gives tips in `chasing-enemy` and `enemy-crowd`.
- `docs/agents/playtest.md`: the lab fields `nav` and `navigation`.
- `GUIDE-fa.md`: a Persian section «دشمن‌هایی که به اندازه‌ی خودشان راه پیدا می‌کنند».
- The catalogue (`catalogue.md`/`json`, `blockShapes.ts`), regenerated.

## 10. Demo

`narrow-ways-navigation/` in `bazisaz-playtests`, on branch `claude/friendly-rubin-qnwfip`. It was made with the
official tools (`game.mjs new blank`, the JSON written by `docs/milestones/demos/make-narrow-ways.py`, then `check`,
`run` and `shots`) and exported by `export-game.mjs` from engine `9b9e5c0`.

- **Export checks:** loads from its own bytes; title; clock; Enter starts the arena; no page errors; no outside
  requests.
- **Lab check** (`verify-narrow-ways.mjs`, 30 s, 677 enemy samples):
  - deepest overlap with a wall: 0 px;
  - brutes seen inside a narrow gap: 0;
  - `too big for the way` while the door is shut;
  - no errors.
- **Comparison.** The same game without `fit` (lab only) also shows 0 penetration and no brute in a narrow gap. The
  layout is there to make `fit` visible, not to show a legacy failure, which the gap probe shows. No legacy-versus-new
  comparison build was published.
- **Not tried on a phone.** BLINKSTRIKE builds are untouched.

## 11–14. Commits, PRs, CI

- **Engine draft PR:** [omidazarfar/bazisaz#6](https://github.com/omidazarfar/bazisaz/pull/6).
- **Playtests draft PR:** [omidazarfar/bazisaz-playtests#6](https://github.com/omidazarfar/bazisaz-playtests/pull/6)
  (`dfc96b0`).
- **Code under review:** `37f228a`. CI succeeded on all 22 suites:
  https://github.com/omidazarfar/bazisaz/actions/runs/47641552612
- **Local run:** all suites pass except the known timing flakes (smoke 2, art 1, editor 1), listed with
  classifications in `REPORT-FOR-CODEX-M2B.md` §16.
- **Later commits:** report-only; their SHA and CI are in the PR comment, because a file cannot hold its own commit
  id.

## 15. Limitations

- **Moving target.** 100 agents chasing a moving target cost 0.52–0.60 ms/frame, just over the 0.5 ms target.
- **Spikes.** The cold start is 11–20 ms in the first second, and doors that toggle often cost 6–16 ms in the frame
  they change, with 100 agents.
  - Candidate fixes: spreading agent re-plans over a few steps, and building classes and fields ahead of time when a
    scene starts.
- **Walls that move every step.** A wall of the avoid group that moves every step rebuilds the grid every step (about
  1 ms at 11k cells). Keep moving platforms out of the avoid group, or accept the cost.
- **Coarse grids.** Grids are coarser in large worlds (cell 20 px at 4000×4000, more above 3200×3200 in total area).
  A gap narrower than about the footprint plus one or two cells may be refused there.
- **Box walls only.** Walls are boxes, and rotation is ignored, as in legacy. There are no polygons or navmesh.
- **Targets.** One target per field. Many distinct point goals, such as `sight` chases each with their own last-seen
  point, use more fields, still bounded at 16.
- **Not covered.** No jumping or platform graphs. No local avoidance beyond `space` (no RVO, by design).
- **Unmeasured.** Phone performance and fun.
- **Pre-existing, found while building the demo.** `game.mjs check` accepts an amount written as `{ "var": "score" }`
  (the right form is `{ "variable": "score" }`), and the game then throws "e.random is not iterable" when it runs.
  Not fixed here: it is outside B2's scope. Recommended as a small validation fix.

## 16. Recommendations for C

- Build C (onboarding, declarative sequences) on top of B2 unchanged. Tutorials that show a chaser should use `fit`
  in walled rooms. The `maze-navigation` recipe is a ready piece.
- If C or later work adds rooms with many doors, first add the two spike fixes from §15: spread re-plans over a few
  steps, and warm classes at scene start.
- Keep `navigation.smoke` and `navigation-bench.mjs` as regression gates. Compare C's numbers with
  `evidence/b2-navigation-perf.json` on the same machine.
- Fix the amount-validation gap from §15 in a small separate change.

## 17. B2 final review and navigation hardening (2026-12-06)

The independent review of `a95030e` (PROJECT-STATE, "B2 independent review checkpoint") raised resource, cached-aim,
recovery, budget and validation concerns. Each was checked against the source and with a test before any change.
Sections 1–16 above are the original B2 record and are left as they were; where a number changed, the new one is here.
Still on PR [omidazarfar/bazisaz#6](https://github.com/omidazarfar/bazisaz/pull/6), not merged. The published Narrow
Ways build and every BLINKSTRIKE build are untouched (§17.12). C, D, E, F and audio A3 were not started.

Commits (on `claude/friendly-rubin-qnwfip`, after the main merge `4485055`):

| Commit | What |
|---|---|
| `ba9410c` | Navigation: owned and bounded resources, memory breakdown, safe cached aims, recovery, budgets, exact wall signature; `scripts/navigation-unit.smoke.mjs` |
| `73d3c1d` | **Amount validation, isolated** (§17.8): own files and own test suite, no navigation change |
| `46d695e` | Navigation: grids over the soft limit go back down once unused (found by the ownership probe) |
| `1155e29` | Navigation: an object pressed flat against a wall is not stuck; cheaper safety checks (found by the benchmark) |

Later commits are documentation; the final SHA and CI run are in the PR body (a file cannot hold its own commit id).

New evidence in [`evidence/`](evidence/): `b2-hardening-ownership-before.txt` (old code) and
`b2-hardening-ownership-after.txt`, produced by `scripts/benchmarks/b2-ownership-probe.mjs`, which walks every object
reachable from the navigation system rather than trusting its maps; `b2-hardening-perf.json` (the full benchmark
after; `b2-navigation-perf.json` is the untouched "before"); `amount-check-cli.txt`.

### 17.1 Every reviewer concern, verified

| # | Concern | Verified how | Verdict |
|---|---|---|---|
| 1 | An agent keeps its NavClass after LRU eviction | Probe on `a95030e`: the agent's class was not in the grid cache and its 11 000 bytes were not counted | **Confirmed**, fixed |
| 2 | A field keeps an evicted class | Probe: 3 of 15 fields held a class no longer in its grid's cache | **Confirmed**, fixed |
| 3 | Agents and new grids keep old grids | Probe: the new grid referenced the previous grid (`prev`), and an idle agent's class kept the old grid alive | **Confirmed**, fixed |
| 4 | Routes not in `memoryKB` | Probe: 94 route cells per agent, uncounted (`memoryKB` 912 = grids + fields only) | **Confirmed**, fixed |
| 5 | No global limit on wall groups | Probe: 21 grids kept after 21 groups were used once | **Confirmed**, fixed (soft limit, §17.3) |
| 6 | Actual memory can exceed the advertised limits | Follows from 1–5: the limits bounded map sizes, not what was reachable | **Confirmed**, fixed: the reading now sums what is reachable (§17.4) |
| 7 | A cached aim is reused after displacement without checking the new start | Unit test on `a95030e`: 1 unsafe aim of 10 788 when pushed in an L-corridor; 400 in a corner; 17 in a mixed crowd | **Confirmed**, fixed (§17.5) |
| 8 | `nearestWalkable` recovery segment not footprint-checked | Unit tests: a clear agent next to a thin wall aimed at the walkable cell on the other side; a boxed-in agent aimed through its box as `unstuck` | **Confirmed**, fixed (§17.6) |
| 9 | `whyNot` builds a point class outside the budget | Source: `whyNot` called `grid.classFor(0, 0)` and `components()` with no budget check; the point class also took a slot in the 12-class LRU | **Confirmed**, fixed (§17.7) |
| 10 | Step budgets are not frame budgets | Source and lab: the lab runs about 2 navigation steps per frame (200 aims per frame for 100 agents) | **Confirmed as a wording issue**: now stated per step everywhere (§17.7) |
| 11 | Wall signature robustness (P1 §8) | Source: a 32-bit FNV hash; a collision would keep a stale grid, so a route through a door that shut | **Confirmed as a theoretical risk** (no collision observed); replaced by an exact compare (§17.9) |
| 12 | `check` accepts `{"var":"score"}`, which throws at run time | Reproduced with `game.mjs check` and at run time | **Confirmed**, fixed separately (§17.8) |

Not defects, with evidence:

- **Agents kept in a WeakMap (old code)** did not leak by themselves, but their reachable classes did (concern 1).
  They are now a strong map, swept every 60 steps, so the reading can count them. An agent not seen for
  `AGENT_IDLE_STEPS` (600) is forgotten. Its next aim starts afresh, which is safe.
- **Fields after a wall change** were already dropped with their grid (B2 §2). The ownership probe confirms that no
  field outlives its class.

### 17.2 Confirmed defects and fixes (navigation)

- **Ownership:** the NavSystem owns everything (header comment of `navigation.ts`).
  - Agents keep only their class key, the grid version, their size and their own route. The route is an `Int32Array`
    of at most `MAX_ROUTE` (512) cells; a longer route is cut and marked `truncated`, and is refreshed from the field
    before it runs out.
  - A field belongs to one class. It is dropped when its class is evicted (`onEvict`), or when its grid is rebuilt or
    dropped.
  - A rebuilt grid keeps only the walkable arrays of the old classes (`history`, used to rebuild near the change), for
    at most `HISTORY_STEPS` (120) steps, or until each class is rebuilt. It never keeps the old grid object.
- **Grids:**
  - Soft limit `MAX_GRIDS` (8). A grid used in the last `GRID_BUSY_STEPS` (30) steps is never dropped to make room:
    dropping it would rebuild it the next step, which was measured, 2 of 30 agents arriving.
  - The excess is reported as `gridsOver`, and trimmed back to 8 each step once the groups are unused.
  - A grid unused for `GRID_IDLE_STEPS` (1 200) is dropped.
- **Cached aim:** §17.5. **Recovery:** §17.6. **Budgets:** §17.7. **Signature:** §17.9.

### 17.3 Resource policy

| Resource | Owner | Bound | Removed when | Counted in |
|---|---|---|---|---|
| Grid (4 px mask + summed-area table, nav cells) | NavSystem, one per wall group | `MAX_GRIDS` 8, soft: groups in use at once are kept and reported (`gridsOver`) | LRU among unused (> 30 steps) when over 8; unused > 1 200 steps; scene end (new Game) | `gridsKB` |
| Size class (walkable cells) | its grid | `MAX_CLASSES` 12 per grid | LRU eviction (with its fields); grid rebuilt or dropped | `classesKB` |
| Connectivity (components) | its class; the point connectivity for `whyNot` belongs to the grid | one per class + one per grid | with its class or grid | `componentsKB` |
| Field (Dijkstra distances) | NavSystem | `MAX_FIELDS` 16 | LRU; its class evicted; its grid rebuilt or dropped | `fieldsKB` |
| Route | the agent's record | `MAX_ROUTE` 512 cells per agent | agent forgotten | `routesKB` |
| Agent record | NavSystem | one per navigating object | not seen for 600 steps (swept every 60) | `routesKB` (record estimate included) |
| History (old walkable arrays) | the new grid | one per class of the replaced grid | after 120 steps or when the class is rebuilt | `historyKB` |

No historical grids are kept. Nothing grows across scenes: each scene's Game has its own NavSystem, and the long run
below restarts it. Active routes are never invalidated unsafely. A route keeps its own cells, so evicting its field
or class only means the next re-plan builds them again. A route made on an older grid version is dropped (the plan
key holds the grid version). The cache limits can bind while agents are active; the test for that is "cache eviction
while active" (60 agents in 20 sizes chasing 24 goals; all arrive, none unsafe).

**What is not a hard limit.** The grid count is soft by design, with the excess reported. Memory has no hard cap: it is
bounded by the counts above times the world's size, and the reading says what it is.

### 17.4 Memory measurements

`read().memory` (and the lab `navigation.memory`) gives `gridsKB`, `classesKB`, `componentsKB`, `fieldsKB`, `routesKB`
and `historyKB`. Their sum is `totalKB`, and `memoryKB` equals `totalKB`. Nothing is counted twice:

- a class's walkable array is in `classesKB`, and its connectivity in `componentsKB`;
- history arrays are counted once, in `historyKB`;
- typed arrays are counted exactly (`byteLength`);
- each object's own overhead (maps, records) is an **estimate**, `OBJECT_BYTES` = 96 bytes;
- walls are counted at 48 bytes each (estimate).

| Measure | Result |
|---|---|
| Ownership probe after (`b2-hardening-ownership-after.txt`) | 12 classes reachable, all in a cache; 0 fields on an evicted class; 1 grid reachable after a wall change, the old grid and classes unreachable; routes 9 KB counted, total equals the sum of the parts; 21 groups → 21 grids while in use, 8 once unused, 0 after 1 200 idle steps, 0 agents kept |
| Long run, Node (`navigation-unit` `long`): 12 000 steps; walls changing; targets changing identity; sizes changing; groups changing; 2 006 agents made and destroyed; 4 restarts | reported total 2.25–2.49 MB with no trend; JS heap after forced GC cycles 5.4–6.8 MB in each 4 800-step period with no growth across periods; fields ≤ 10, grids ≤ 2 |
| Lab, 100 agents (benchmark) | 1 255 → 1 294 KB (+39 KB: routes and agent records now counted); moving 100: 1 685 → 1 713 KB; big world 2 006 → 2 036 KB |

### 17.5 Cached-aim evidence

A cached aim, kept for up to 3 steps, is reused only if the straight move from where the object is **now** is safe:
the size class's line test, or, where that cannot answer (the object was pressed into a cell too tight for its
class), its own box swept along the line (`sweepSafe`). If no route cell ahead is in a safe straight line
(`follow` → `LOST`), it re-plans at once. The first cell of a new route is always a safe neighbour. Caching was kept:
most aims still come from the cache.

| Test (`navigation-unit.smoke`) | Before (`a95030e`) | After |
|---|---|---|
| L-corridor, pushes of 10–40 px toward the inner corner every 7 steps (crowd / knockback), 12 agents in 3 sizes | 1 unsafe aim of 10 788 | 0 of 10 788; 12/12 round the corner; worst penetration 0 px |
| Corner wedge | 400 unsafe aims | 0; it gets out and arrives |
| Mixed crowd of 40 in 4 sizes, pushed every 5 steps, through a gap | 17 unsafe | 0 of about 59 500; 40/40 through; worst 1 px (the grid's edge tolerance) |
| Tiny moves, resize, empty group | — | 0 unsafe; it arrives |

"Unsafe" means that a box of the object's size, swept in a straight line from where it stands to the aim it was
given, would touch a wall. It is checked against the exact wall boxes, independently of the engine.

### 17.6 Recovery evidence

An object in a cell its size cannot fit is handled in one of two ways.

**Clear of every wall** (exact wall boxes, 1 px inset):

- It searches breadth-first over points around it (at most `ESCAPE_NODES`, 1 500) where every step is a swept box
  clear of the walls. It heads for the farthest point of that way that a straight move reaches.
- If that search finds nothing, it tries the nearest cells its size fits (at most `RECOVERY_TRIES`, 32) by a straight
  swept move.
- If none works, it **stays**, with the reason `no safe way out`. The search is not repeated for
  `RECOVERY_RETRY_STEPS` (15) unless the object moved or the walls changed.
- It then continues its route with a swept straight move onto it (at most `PAST_TRIES` 4 cells tried).

**Overlapping a wall or the world's edge** (spawned there, a wall moved onto it):

- It heads for the nearest cell its size fits whose way crosses no other wall (`unstuck`). The body's own collision
  pushes it out of the wall it is in. Nothing teleports.
- If every way crosses another wall, it heads toward the nearest cell all the same, with the reason `no safe way out`.

The 4 px grid cannot tell "touching" from "overlapping": an object pressed flat against a wall looked blocked. So where
the grid says no, `sweepSafe` asks the wall boxes themselves (for up to `EXACT_WALLS`, 400, walls in a group).

| Case (§6 of the brief) | Test | Result |
|---|---|---|
| Physically clear, conservatively blocked cell | `thin`, `cached`, lab crowds | steps out with swept moves; 0 unsafe |
| Nearest walkable cell behind a thin wall | `thin` | never aims across; stays on its side (x 368 < 396); reaches its goal on its side |
| Corner trap | `corner` | 0 unsafe; gets out; arrives |
| Crowd push | `crowd`, lab still/moving/door 100 | 0 unsafe; in the lab, `waiting` 0 (an intermediate version had 20–30 stuck against walls, fixed in `1155e29`) |
| Spawned partly in a wall / outside the world | `overlap`, `caches` (one spawned across the top edge) | gets out and arrives |
| A wall moved onto it | `overlap` | gets out and arrives |
| Teleport | `overlap` | arrives; no aim into a wall while clear |
| No safe neighbouring position | `boxed` | stays put (moved 0 px, no oscillation); reason `no safe way out` |
| Legacy behaviour | `navigation.smoke` legacy check; fixture hashes | unchanged (no `fit` → none of this code runs) |

### 17.7 Budget findings

| Budget | Kind | What it means |
|---|---|---|
| `FIELD_BUILDS_PER_STEP` 2 | per step, hard count | an urgent agent (no usable route) may use both; a refresh leaves one |
| `CLASS_BUILDS_PER_STEP` 2 | per step, hard count | now covers size classes **and** connectivity passes (for `closest` and for `whyNot`) |
| `BUILD_BUDGET_MS` 1 | per step, **soft** | checked before a build, not during it. The first build of each kind in a step is always allowed, so one build may take longer (field up to 2.9 ms, class up to 2.1 ms worst, in the lab's first second) |
| Grid rebuild | not budgeted | at most once per wall group per step; 2.6–7.7 ms worst in the lab's first second at the bench sizes |
| Diagnostics (`whyNot`) | inside the class budget | when the budget is spent the reason is `checking why`, refined in a later step; no point class enters the LRU any more |

**Per step is not per frame.** The lab runs about 2 navigation steps per frame, so a frame may hold up to 4 field
builds and 4 class or connectivity passes. Nothing here guarantees a frame time.

The contention test (40 sizes behind a full wall, 120 steps) found at most 2 class and connectivity passes in one
step, and at most 2 field builds. By the end, every agent had the exact reason `target walled off`.

### 17.8 Amount validator fix (separately reviewable)

- **Root cause.** The strict checks compared a block's field names with the catalogue but never looked at the value
  of a field typed `Amount`. `Game.amount` then fell through to the `random` branch, and `{"var":"score"}` threw
  `e.random is not iterable`.
- **Fix, isolated in commit `73d3c1d`.** It touches only these files and has its own suite: `src/format/amount.ts`
  (new), `validate.ts`, `blockShapes.ts` (regenerated), `scripts/catalogue/build.mjs`, `Game.ts` (2 lines),
  `scripts/amounts.smoke.mjs`, `package.json` and the CI matrix.
  - The catalogue marks each field typed `Amount` (`amounts` in `blockShapes`).
  - `validateProject` checks those fields always, in normal and strict mode. The same check therefore serves the
    player, the editor (opening a file), `game.mjs check` and MCP.
  - The runtime names a wrong amount made during play, instead of throwing a TypeError.
  - The data is never rewritten.
- **Messages.** For example:
  `rule "r-amount", then[0]: action setVariable has "amount" that is {"var":"score"}: "var" is not a kind of amount. Fix: write {"variable":"score"} …`
- **Tests, 10 checks:**
  - every valid kind passes;
  - `{var}` is refused by the normal and the strict checks, with the place and the fix, and the data is unchanged;
  - 23 malformed forms are each refused with their own fix: text, a bare pair, `range`, `expr`, two kinds at once, a
    nested amount, a missing `of`, a bad sensor, and more;
  - nested places are checked: a trigger, a condition, `also`, `call` arguments, `otherwise`, a sub-rule, a list action;
  - the 7 shipped games pass, and so do 18 with the playtests repository's games.
- **CLI evidence:** `amount-check-cli.txt`.
- **Review status:** not reviewed yet.
  - It is an isolated commit on PR #6, not a separate PR: this session may push only to `claude/friendly-rubin-qnwfip`.
  - It can be cherry-picked on its own (it has no dependency on the navigation commits).
- **Not done:** no validator rewrite.

### 17.9 Dynamic obstacles (P1 §8)

The wall signature is now an exact comparison of (key, x, y, width, height), each rounded to ¼ px, in a
`Float64Array`. There are no hash collisions any more.

| Case | Guarantee | Test |
|---|---|---|
| Small repeated moves | A move under ⅛ px is not a change (below the grid's 1 px edge tolerance); moves add up in the real position and count once they cross a ¼ px step | `dynamic` (±0.2 px every 3 steps): 0 unsafe |
| Hash collision | None: exact compare | — |
| A door that opens and shuts within one step | Navigation sees the walls once a step, at the first aim; a change undone before then is never seen, which is safe because the state it sees is real | `dynamic`: never through (crossed 0) |
| Changes within one frame | A change after the step's first aim is seen the next step (at most 1 step late); the body's `solidTag` collision keeps objects out meanwhile | lab K (wall spawned into the gap) |
| Resizing | Part of the signature | `dynamic` (door resized) |
| Empty group | A grid with no walls | `dynamic` (group emptied) |
| Several groups | One grid per group; soft limit 8, §17.3 | `groups` |

Rebuilds stay at most one per group per step. Nothing heavier (prediction, incremental patching) was added; that is in
backlog 1b.

### 17.10 Regression results

**Mandatory scenarios (§12 of the brief).** `navigation-unit.smoke` has 32 checks; it runs in Node, in `npm test` and
in CI. `amounts.smoke` has 10 checks. `navigation.smoke` has 40 lab checks.

| # | Scenario | Where | Result |
|---|---|---|---|
| 1 | More than 12 size classes | unit `caches` (20 sizes); lab I | classes ≤ 12; all arrive |
| 2 | More than 16 fields | unit `caches` (24 goals); lab I | fields ≤ 16 |
| 3 | Many obstacle groups | unit `groups` (10); probe (21) | 30/30 arrive; one grid per group in use, back to 8 once unused, 0 when idle |
| 4 | Repeated wall changes | unit `long`, `dynamic`; lab door scenarios | bounded; 0 unsafe |
| 5 | Agent creation and destruction | unit `long` (2 006 made); lab K | records forgotten; heap flat |
| 6 | Repeated scene restarts | unit `long` (4 restarts); lab K | no growth |
| 7 | Scene transitions | lab K (scene change) | new scene navigates with its own grid |
| 8 | Cache eviction while agents are active | unit `caches` | 60/60 arrive, 0 unsafe, worst 1 px |
| 9 | Crowd displacement with a cached aim | unit `cached`, `crowd` | 0 unsafe |
| 10 | Knockback near a wall or corner | unit `cached`, `corner` | 0 unsafe, all arrive |
| 11 | Recovery near a thin wall | unit `thin` | never across; arrives on its side |
| 12 | No safe neighbouring position | unit `boxed` | stays, `no safe way out`, no oscillation |
| 13 | Diagnostics under budget contention | unit `budget` | ≤ 2 passes per step; exact reasons in the end |
| 14 | Malformed amounts | `amounts.smoke` | 10/10 |

**Original acceptance.**

- `navigation.smoke`: 40/40 on the hardened code. The gap probe still passes the 210 px chaser through the 260 px
  gap at 7/7 offsets (results in §17.13).
- Legacy fixtures: the five deterministic fixtures hash as before; `fixtures.smoke` and `encounter.smoke` pass.

### 17.11 Performance before and after

Headless Chromium, 4 vCPU Xeon, the same machine and the same benchmark (`navigation-bench.mjs --repeat 2`).

- Before: `evidence/b2-navigation-perf.json`. After: `evidence/b2-hardening-perf.json`.
- Ranges are the two repeats. The run-to-run noise on this machine is about ±20 %: legacy, which is unchanged, moved
  0.55 → 0.49–0.52.
- No phone was measured.

| Scenario (warm 10 s) | mean ms/frame before → after | median | p95 | worst | memory KB | fields |
|---|---|---|---|---|---|---|
| still1 | 0.011–0.015 → 0.02–0.021 | 0 → 0 | 0.1 → 0.1 | 0.2–1.2 → 0.7–2.1 | 912 → 913 | 1 → 1 |
| still25 | 0.092–0.126 → 0.102 | 0.1 → 0.1 | 0.3–0.4 → 0.3 | 0.8–1.4 → 1–2.6 | 1073 → 1086 | 4 → 4 |
| still50 | 0.149–0.16 → 0.192–0.283 | 0.1 → 0.2 | 0.4 → 0.5–0.7 | 1.1–3.3 → 1.9–2.8 | 1255 → 1269 | 6 → 6 |
| still100 | 0.322–0.363 → 0.481–0.494 | 0.3 → 0.5 | 0.7 → 0.9 | 1.1–1.8 → 1.4–1.6 | 1255 → 1294 | 6 → 6 |
| still200 | 0.726–0.732 → 0.862–0.953 | 0.7 → 0.8–0.9 | 1.3 → 1.4–1.7 | 2 → 4 | 1255 → 1429 | 6 → 8 |
| still300 | 1.069–1.279 → 1.382–1.519 | 1–1.3 → 1.3–1.4 | 1.8–2 → 2.3–2.5 | 2.7–7.1 → 3.6–4.3 | 1298 → 1438 | 7 → 7 |
| moving25 | 0.169–0.2 → 0.228–0.242 | 0.1 → 0.1 | 0.8–0.9 → 0.9–1 | 1.4–3.3 → 2.1–2.5 | 1073 → 1081 | 4 → 4 |
| moving100 | 0.523–0.596 → 0.551–0.611 | 0.4–0.5 → 0.5 | 1.3–1.5 → 1.3–1.6 | 3.5–5.2 → 2.5–4 | 1685 → 1712–1713 | 16 → 16 |
| moving300 | 1.192–1.334 → 1.884–2.202 | 1.1–1.2 → 1.7–1.9 | 2.1–2.5 → 3.5–3.9 | 3.3–5.4 → 7.8–54.7 | 1685 → 1814–1820 | 16 → 16 |
| door100 | 0.44–0.492 → 0.536–0.598 | 0.3 → 0.4 | 1.5–1.6 → 1.6–1.8 | 6–16.4 → 7–7.5 | 1255 → 1291 | 6 → 6 |
| still100NoSpace | 0.244–0.257 → 0.217–0.234 | 0.2 → 0.2 | 0.5–0.6 → 0.5 | 1–1.4 → 1.4–1.5 | 1255 → 1295 | 6 → 6 |
| legacy100 | 0.549–0.563 → 0.488–0.521 | 0 → 0 | 7.1–8.5 → 6.3–7.3 | 19.6–33.5 → 23.8–24.5 | 0 → 0 | 0 → 0 |
| legacyMoving100 | 0.467–0.574 → 0.451–0.586 | 0 → 0 | 6–6.9 → 6.6–7.3 | 20.3–31.6 → 13.1–21 | 0 → 0 | 0 → 0 |
| bigWorld | 0.619–0.662 → 0.742–0.803 | 0.1 → 0.2 | 3.8–4.2 → 4.2–4.9 | 6.1–9.7 → 7.1–8 | 2006 → 2036 | 4 → 4 |

| Scenario (cold first second) | mean before → after | p95 | worst |
|---|---|---|---|
| still1 | 0.151–0.232 → 0.193–0.198 | 0.1–0.2 → 0.2–0.5 | 7.7–11.3 → 8–8.1 |
| still25 | 0.566–0.615 → 0.573–0.675 | 0.9–1.2 → 1–1.2 | 15.5–17.9 → 15.2–15.9 |
| still50 | 0.661–0.666 → 0.705–0.939 | 0.9–1.4 → 2.9–5.9 | 13.2–18.4 → 11.4–18.7 |
| still100 | 0.678–0.885 → 1.012–1.114 | 1.4–1.7 → 5.1–5.2 | 12.9–13 → 12.1–13.3 |
| still200 | 1.436–1.583 → 1.434–1.856 | 3.4–4.4 → 5.8 | 13.4–19.6 → 14.2–15 |
| still300 | 1.556–1.742 → 2.005–2.758 | 3.4–6.7 → 6.9–11.5 | 18.9–19.5 → 15.3–27.9 |
| moving25 | 0.475–0.595 → 0.607–0.856 | 1.8–2.9 → 2.8 | 10.4–14.2 → 12.6–17.6 |
| moving100 | 1.063–1.141 → 1.432–1.853 | 2.6–3.2 → 5.5–9.2 | 11.3–17.2 → 15.9–24.6 |
| moving300 | 1.888–1.937 → 3.036–3.393 | 3.8–5.4 → 7.1–8.1 | 14.3–16 → 24.5–25.2 |
| door100 | 0.814–0.885 → 0.888–1.046 | 1.2–2.3 → 3.8 | 16.1–17 → 11.9–17.1 |
| still100NoSpace | 0.698–0.792 → 0.925–1.046 | 1.3–3.7 → 5.1–8.1 | 11.5–12.4 → 16.3–19.8 |
| legacy100 | 1.158–1.222 → 1.1–1.137 | 11.1–11.8 → 9.3–11.6 | 32.3–35.9 → 25.9–32.5 |
| legacyMoving100 | 1.256–1.325 → 0.976–1.142 | 13.9–14.1 → 10.2–10.8 | 30.1–33.4 → 26.6–31 |
| bigWorld | 0.832–1.166 → 1.232–1.31 | 5.4–6.9 → 6.8–7.2 | 15.1–21.8 → 22.2–25.7 |

**Reading the table.**

- **Still targets: met, with less margin.** 100 agents cost 0.48–0.49 ms/frame, up from 0.32–0.36, against the
  0.5 ms target.
- **The cost of the fixes.**
  - About 88 000 safety re-checks of cached aims in 10 s.
  - Box sweeps for crowd-pressed agents.
  - Routes now counted in memory.
- **Before the fix in `1155e29`**, an intermediate version cost 1.4 ms with 20–30 agents stuck against walls. The
  fix (exact wall check where the grid is unsure, no repeated failed search, a reusable box-swept cache) brought it
  back down.
- **Moving target, 100 agents: unchanged.** 0.55–0.61 ms/frame (before 0.52–0.60). Still narrowly missed.
- **300 agents: mean cost up.** Still 300: 1.1–1.3 → 1.4–1.5 ms. Moving 300: 1.2–1.3 → 1.9–2.2 ms, confirmed by 3
  more runs (2.0–2.2; worst 5.8–10.6 ms).
  - One run had a single 54.7 ms frame. Three re-runs did not reproduce it (worst 5.8–10.6). It is reported here, not
    hidden.
- **Door toggles, 100 agents: worst frame down.** 6–16.4 → 7–7.5 ms. The mean is up from 0.44–0.49 to 0.54–0.60.
- **Cold first second: p95 up.** For example, still 100: 1.4–1.7 → 5.1–5.2 ms. The worst frame is about the same
  (12–13 ms). The cost is escape searches and safety sweeps while many agents start packed together.
- **Legacy: unchanged** within the noise. Its p95 is 6.3–7.3 ms and its worst 13–25 ms; fit navigation still avoids
  these.

**Retained resources** are as listed in §17.4: the same field counts, and +1 to +10 % memory, because routes and
agent records are now counted.

The misses that remain are documented. Backlog 1b now lists staggered replanning, warm-up, incremental rebuilds, fewer
allocations, shared connectivity and moving-target optimisation, with acceptance numbers. No safety check was removed
to win back time.

### 17.12 Builds

- No new build. The fixes change no visible behaviour of the Narrow Ways demo (it never showed penetration or stuck
  brutes, §10), so `narrow-ways-navigation/` and every BLINKSTRIKE build are untouched.
- The demo was exported from `9b9e5c0`; a later re-export would include the hardening.

### 17.13 Local test run and remaining debt

The local suite results, the gap probe, the CI run and the final SHA are in the PR body and in
`REPORT-FOR-CODEX-M2B.md` §17.

Remaining debt:

- **Performance (§17.11):** the moving target, 300-agent crowds, the cold first second and the lab's worst grid
  rebuild (≤ 2 ms target). Backlog 1b.
- **Memory:** object overhead is estimated, and there is no hard memory cap (§17.3).
- **Grid limit:** soft by design; a game that navigates against more than 8 wall groups at once keeps one grid per
  group.
- **Unmeasured:** no phone measurements. Narrow Ways has not been played by the owner.
