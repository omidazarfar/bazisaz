# B2 — Clearance-aware navigation: plan

Status: **implemented on 2026-12-06** (draft PR, not merged). This file is kept as the plan that was reviewed. What
was built, how it differs from this plan, and the measurements are in [`b2-navigation-report.md`](b2-navigation-report.md).
Proposed 2026-12-05 as the next increment after B merged, before C (owner decision 2026-12-05). Evidence:
[`evidence/b2-gap-baseline.txt`](evidence/b2-gap-baseline.txt), produced by
`scripts/benchmarks/b2-gap-probe.mjs` and `scripts/benchmarks/b2-bfs-cost.mjs` on engine e9e0c24.

**Deviations from this plan in the build** (each one explained in the report):

- Clearance is a per-axis box test over a 4 px wall mask with a summed-area table, not a chamfer distance transform.
  It is exact for rectangles, and the fine mask fixed a 120 px gap that a 16 px mask lost.
- Fields use Dijkstra with diagonals and no corner cutting, not breadth-first search.
- Caches are bounded: 16 fields, and 12 size classes per grid (the 4 sizes the plan assumed was too few for scenario
  I). There are per-step build budgets (2 fields + 2 classes, ≤ 1 ms after the first of each).
- Rebuilds work only on the changed part: the grid mask and the classes are re-done only around a wall change.
- The lab gives reasons through `nav.reason`, not the `route` field. A target with no way gets `ifNoWay` "closest"
  (wait at the nearest reachable place), not a straight chase, as the reviewer recommended.
- The name settled as `chase.fit`.

## 1. Current architecture (what exists)

- `chase.avoidTag` turns on path finding (`Game.chaseAim` → `Game.findPath`). Without it a chaser goes straight.
- Grid: cell = `max(scene.cell, chaser's larger side)`, aligned to the world origin. A cell touched by any wall of the
  group (1 px tolerance) is closed. Cached per `(wallTag, cell)` in `blockedCells`, cleared when the object list
  changes (`listChanged`), so a wall made or destroyed rebuilds it on the next query.
- Search: breadth-first, 4 neighbours, shortest in cells. Refused above 60 000 cells (returns no path → straight chase).
- Each chaser re-plans every 0.3 s on its own (no sharing). Waypoints are dropped within `max(2, speed·dt, reached)`.
- `sight` chases go to the last seen point. Path time is inside the profile lap "behaviors and bodies"; it has no lap
  of its own.

## 2. The defect, measured (baseline)

A 210 px chaser, wall with one gap, the gap moved across 7 offsets 30 px apart (`b2-gap-baseline.txt`):

| Gap | Chaser | Went through | Reading |
|---|---|---|---|
| 260 px | 210 px | 1 / 7 | depends on where the gap is, not its width; 2 runs stuck inside the gap |
| 140 px | 210 px | 0 / 7 | correct, but silent: nothing in the lab says why |
| 400 px | 210 px | 6 / 7 | even a gap almost 2× the chaser fails at one offset (stuck in the gap) |
| 120 px | 72 px | 5 / 7 | small chasers are hit too, less often |

Cause: a cell the chaser's size, aligned to the origin, only fits a gap that happens to contain a whole column of
cells; the path goes through cell middles, which may not be the gap's middle.

## 3. Design (proposed)

**Opt-in, legacy untouched.** A new field, e.g. `chase.fit: true` (name to settle in review), uses the new search;
without it `findPath` is byte-for-byte today's code, so old games keep their position hashes.

1. **Clearance grid per wall group.** A fine grid (cell `c` = `scene.cell` or 20 px; coarsened automatically so the
   grid stays ≤ 40 000 cells) holding, per cell, the distance to the nearest wall (a two-pass chamfer distance
   transform over the blocked mask, O(cells)). Built once per `wallTag`, shared by every chaser and every size;
   invalidated like today (`listChanged`). This is the grid form of Recast's "erode the walkable area by the agent
   radius" and Godot's navmesh baked per agent radius, but one grid serves every radius.
2. **Size test per query.** A cell is open for a chaser when its clearance ≥ the chaser's half-size (larger side / 2,
   plus a 2 px margin). A 210 px chaser needs clearance ≥ 107 → fits a 260 px gap (130 each side), refuses 140 px.
   Independent of where the gap is.
3. **Shared queries (flow field).** All fit-chasers with the same target and the same size class (half-size rounded up
   to the cell) share one breadth-first/Dijkstra field from the target's cell outward, recomputed only when the
   target changes cell or the grid is invalidated, at most every 0.3 s. A chaser reads its next cell from the field
   (O(1)). 100 chasers of 4 sizes = 4 searches per re-plan, not 100.
4. **Path smoothing.** Waypoints are reduced by a clearance-aware line test (string pulling over the grid), so a big
   chaser aims at the gap's middle instead of cell corners; the existing `reached` rule is kept.
5. **Large enemies.** Same test; a boss larger than every gap gets "no route for this size" and falls back to the
   current behaviour (straight chase / press against the wall), as today.
6. **Dynamic obstacles.** Walls made, destroyed, shown or hidden invalidate the clearance grid (as today). Moving
   walls (bodies with velocity) are not in the grid; they are handled by contact, as today. Doors that open and
   close every few frames are the cost risk: rebuild is bounded to once per frame per group.
7. **Failure reasons in the lab.** `observe` reports per fit-chaser: `route: "ok" | "no route for this size" |
   "target unreachable" | "world too big" | "target out of the grid"`, plus the clearance needed and the widest gap
   on the best partial route when it can be found cheaply.
8. **Crowds.** Unchanged: `space`/crowd resolution keep members apart along the route; `max_neighbors` (backlog 10)
   stays a separate item.

Not in B2: navmeshes, polygon walls, diagonal moves through corners, RVO/ORCA, jumping/platform graphs.

## 4. Upstream patterns (ideas only, no code copied)

| Source | Pattern | Use in B2 | Licence |
|---|---|---|---|
| Godot `NavigationPolygon.agent_radius`, `NavigationAgent2D` (`path_desired_distance`, `target_desired_distance`) | navmesh baked per radius; waypoint arrival radii | clearance per radius; arrival already matched in B | MIT |
| Recast/Detour (not cloned) | erode walkable area by agent radius; path corridor + string pulling | clearance test; smoothing | zlib (ideas only) |
| Nez `AI/Pathfinding/{BreadthFirst,Dijkstra,AStar}` | grid graphs with weighted neighbours | search stays BFS/Dijkstra; no A* needed for a shared field | MIT |
| Bevy / flow-field practice | one field per goal, many agents | shared queries | MIT/Apache-2.0 |
| Defold | none used | — | ideas only (§4a) |

## 5. Acceptance scenarios (as briefed) and whether they fit the runtime

| Scenario | Fits? | Note |
|---|---|---|
| 210 px enemy passes a 260 px gap | **Yes**, and today fails 6/7 offsets: a real regression test. Test at ≥ 7 offsets, not one. |
| 210 px enemy refuses a 140 px gap | **Yes**. Already refuses; B2 adds the reason. Assert the reason, not only the position. |
| Lab gives the failure reason | **Yes**, needs the new `route` field in `observe` (within the 32-entity observation limit). |
| Legacy games unchanged | **Yes** if opt-in: the BEFORE_B position-hash fixtures + BLINKSTRIKE A/B/C hashes must be identical. |
| "≤ 10 % more path time" | **No, as written.** Path time is not measured separately today, and a fine grid costs more per search (open 2000×1400: 0.015 ms at 210 px cells vs 0.26 ms at 20 px; 4000×4000 at 20 px: 1.8 ms). Replace with: (a) a `path` lap in the profile first; (b) legacy chasers +0 % (same code); (c) fit-chasers: ≤ 0.5 ms/frame mean for 100 chasers in 4 sizes chasing one target in a 2000×1400 maze, headless, relative to the same machine's arena100; (d) grid rebuild ≤ 2 ms for 40 000 cells, at most once per frame per group. |

Additional scenarios to add: a gap that is closed mid-chase (re-route or "no route" within 0.3 s); a door toggling
every 0.5 s (no frame over budget); two bosses through one gap (crowd + route); the target standing against a wall
(goal cell may hold a wall edge, as today); world at the 40 000-cell coarsening edge.

## 6. Steps, tests, review

1. Add the `path` profile lap and the b2 probes to CI as relative benchmarks (baseline).
2. Clearance grid + size test behind the opt-in; unit checks on the distance transform.
3. Shared field per (wallTag, target, size class); smoothing.
4. Lab `route` reasons; schema, catalogue, editor field (Persian), AGENTS-GAMES.md, GUIDE-fa.md, MCP description.
5. Tests: the five briefed scenarios + the additional ones; position-hash fixtures unchanged; before/after numbers.
6. Draft PR, owner review. No game redesign; no comparison build unless a game adopts the opt-in.
