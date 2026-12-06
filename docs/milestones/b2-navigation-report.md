# B2 — Clearance-aware navigation: report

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
