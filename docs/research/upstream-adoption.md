# Upstream adoption: eight engine references and two agent-first strategic references

Started 2026-12-05 during milestone 2, increment B. **Consult this file before designing any system it covers.**
It is a research record: where an item says "adopted", the code, tests and measurements are named; everything else
is a decision or a candidate, not a capability.

Plan and order: [`docs/roadmap/capability-adoption.md`](../roadmap/capability-adoption.md).

## 0. Method, revisions examined and licences

Each repository was cloned shallow and sparse (only the subsystems read), at these commits:

| Project | Revision examined | Licence (at that revision) | What may be done with it |
|---|---|---|---|
| Phaser | [`b7a2fd6`](https://github.com/phaserjs/phaser/tree/b7a2fd61891e8ee284ef0dea3692a18b68ebe7e7) (2026-12-04) | MIT (`LICENSE.md`) | Code may be adapted with the copyright notice kept. |
| Godot | [`5ba7e0a`](https://github.com/godotengine/godot/tree/5ba7e0ac415f3c73859c42241a0c4c174f7d29a1) (2026-12-03) | MIT (`LICENSE.txt`, `COPYRIGHT.txt`); bundled `thirdparty/rvo2` is **Apache-2.0** | MIT code with notice. RVO2 code only with Apache-2.0 notice + NOTICE handling. |
| Nez | [`f7018c6`](https://github.com/prime31/Nez/tree/f7018c6c1c185bc623d0bce7a0e3cd79fd5211ad) (2026-10-25) | MIT (`LICENSE`); UI code separately (`UI_LICENSE`) | Code may be adapted with notice; the UI part is not needed. |
| Defold | [`712ea9b`](https://github.com/defold/defold/tree/712ea9bacb6605aa162b19168f8f6c249f80a28e) (2026-12-05, 1.14.3) | **Defold License 1.0**: Apache-2.0-like, but §4a forbids selling or commercialising the Work or derivatives "as a Game Engine Product" | **No code, no derivative works.** Ideas and published behaviour only, implemented independently. |
| Box2D | [`4f5245d`](https://github.com/erincatto/box2d/tree/4f5245d96d23c235d2a185cbeee1b0d3f4182322) (2026-12-03, v3 API) | MIT | Code may be adapted with notice. Bazisaz uses Planck (a JS port of Box2D v2.3, MIT) as a dependency. |
| Effekseer | [`b570008`](https://github.com/effekseer/Effekseer/tree/b5700082b49bc5f919610880dafddc90211a9a4e) (2026-10-30) | MIT (runtime `LICENSE`, tool `LICENSE_TOOL`); DirectX/Vulkan runtimes have their own files; third-party libraries in the tool have their own (nlohmann MIT, tinygltf MIT, ufbx) | Tool output is ours; **sample/effect assets need per-asset licence checks** (none found at the root of `ResourceData/`). |
| Bevy | [`f346067`](https://github.com/bevyengine/bevy/tree/f3460677832bae83212e5c674f25d1993695838a) (2026-12-05) | MIT or Apache-2.0 (dual) | Ideas; Rust code is not portable as-is. |
| HaxeFlixel | [`8438eb1`](https://github.com/HaxeFlixel/flixel/tree/8438eb10d12cee4bd631f7416b6afa94e1278776) (2026-11-23) | MIT (`LICENSE.md`) | Code may be adapted with notice. |

**Provenance rule for Bazisaz.** Nothing has been copied from any of these repositories. The two changes made in
increment B (§2) are independent TypeScript written against Bazisaz's own data, following general, widely published
ideas (ray/segment tests, spatial hashing); the upstream files are cited as the design reference, not as a source.
If code is ever adapted (not just the idea), the file gets a header naming the upstream file, URL, commit and licence,
and `THIRD-PARTY-NOTICES.md` gets the notice. Defold code is never adapted (licence §4a). Godot's RVO2 is
Apache-2.0: adapting it requires the Apache notice and marking changed files.

Classes used below: **Sufficient** (Bazisaz already has it well enough), **Adopted now** (in increment B, with
tests), **Prototype** (measure first), **Later** (scheduled), **Rejected** (with the reason).

## 1. Summary

| # | Capability | Upstream (main reference) | Bazisaz today | Class | Where |
|---|---|---|---|---|---|
| 1 | Line-of-sight gate for attacks | Godot `RayCast2D`, Box2D `b2World_CastRayClosest`, Nez `SpatialHash.Linecast` | `Game.blocksView` existed, used only by `guard`; `attack` fired through walls | **Adopted now** | B |
| 2 | Spatial hash that copes with mixed sizes | Nez `SpatialHash` (registers a collider in every cell it covers) | `CrowdGrid` cell = largest member's reach | **Adopted now** (bounded variant) | B |
| 3 | Arrival radius for path waypoints | Godot `NavigationAgent2D.path_desired_distance` (20) / `target_desired_distance` (10) | `chaseAim(..., reached)` added in B before this study | **Sufficient** (design confirmed) | B |
| 4 | Avoidance priority | Godot `avoidance_priority`; Detour | `attack.priority` (slot order); `space` is symmetric | **Sufficient** for B | — |
| 5 | Bounded neighbours per agent | RVO2 `maxNeighbors` (Godot `max_neighbors` default 10) | all neighbours in 3×3 cells | **Prototype** (only if a profile shows dense crowds cost too much) | perf increment |
| 6 | Velocity-obstacle avoidance (ORCA) | Godot `thirdparty/rvo2` | separation steering + post-move resolution | **Rejected for now**: B's measurements show 0 overlaps and no jitter; ORCA adds Apache code and per-agent cost for no measured gain | — |
| 7 | Clearance-aware path finding for big enemies | Godot navmesh baked per agent radius; Detour | `chase.fit` (B2): per-size walkable cells over a 4 px wall mask, shared Dijkstra fields, footprint string pulling, explained failures | **Adopted in B2** (see §2.4) | B2 |
| 8 | Group object cap and "full" | Phaser `Group.maxSize`/`isFull`; Defold `factory.max_count`, `collection.max_instances` | B1 `maxAlive` per spawn/spawner; no global cap | **Sufficient** per spawner; global safety cap **Later** | perf/safety |
| 9 | Object pooling / recycling | Phaser `Group.get`/`killAndHide`; Flixel `FlxGroup.recycle`; Nez `Pool<T>` | every spawn builds a new entity and Pixi view | **Prototype** (needs a spawn-churn benchmark; stale-state risks listed) | perf increment |
| 10 | Tag index ("query by component") | Bevy queries/archetypes | `Game.tagged(tag)` cached per change | **Sufficient**; `blocksView` moved onto it in B | B |
| 11 | Change detection / dirty flags | Bevy `change_detection` | partial (`listChanged`, contact staleness) | **Later**, only with a profile | perf |
| 12 | Full ECS | Bevy | object + behavior list | **Rejected**: schema change, no measured need | — |
| 13 | Collision layers/masks | Godot `CollisionObject2D` layers; Box2D `b2Filter` category/mask/group | tags per role (`solidTag`, `avoidTag`, `wallTag`, …) | **Sufficient** (declarative, readable by agents) | — |
| 14 | Shape cast / swept test | Box2D `b2World_CastShape`, `b2World_CastMover`; Godot `ShapeCast2D` | none general | **Later**: dash/lunge stop at walls, swept glide (milestone E) | D/E |
| 15 | Continuous collision for fast bodies | Box2D `isBullet` | Planck `bullet` used for slings only | **Later** with 14 | E |
| 16 | Area overlap query | Box2D `b2World_OverlapAABB`; Nez `OverlapRectangle`; Phaser `overlapRect` | `near` trigger, `nearest`, spawn rules' `maxNearby` | **Sufficient** for B | — |
| 17 | Finite state machines | Godot `AnimationNodeStateMachine`; Nez `FSM/StateMachine` | values + rules; `guard` and `attack` are built-in FSMs | **Sufficient** now; a declarative `states` block **Later** if authoring data shows rule bloat | AI increment |
| 18 | Behavior trees / utility AI / GOAP | Nez `AI/BehaviorTree`, `AI/UtilityAI`, `AI/GOAP` | none | **Later** at most utility-style choice among attacks; **Rejected**: general BT/GOAP framework (no demonstrated need; hard for agents to author) | AI increment |
| 19 | Timelines | Phaser `time/Timeline.js` | `tween` action, `wait`, `after` | **Later** (boss patterns, tutorials in C) | C/D |
| 20 | Signals / messages | Godot signals; Defold message passing; Bevy events | `send` action + `message` trigger; `attackPhase` | **Sufficient** | — |
| 21 | Scene composition / reusable sub-scenes | Godot scene instancing; Defold collection factories | prefabs, library parts | **Later**: evaluate "prefab groups" for big projects; no folder migration | later |
| 22 | Input mapping | Godot `InputMap` | `padButton`, keys, pointers per trigger | **Later** (touch/lab milestone E) | E |
| 23 | Animation state | Phaser `AnimationState`; Godot `AnimationTree`; Flixel `FlxAnimationController` | `animate` behavior, frame sets by value | **Sufficient** for now | — |
| 24 | Camera behaviours | Phaser cameras; Flixel `FlxCamera` deadzones; Nez camera | `camera` behavior, `shake`, `zoom`, `zoomPunch`, `focus` | **Sufficient** | — |
| 25 | Tilemaps | Phaser tilemaps; Godot terrain; Flixel `FlxTilemap` | `tiles.ts` | **Sufficient** for now; terrain autotiling **Later** | later |
| 26 | Arcade physics broadphase | Phaser `World` with RTree | Planck + own contact grid | **Sufficient** | — |
| 27 | Fixed step | Phaser `fixedStep`; Box2D sub-stepping | `MAX_STEP = 1/120`, manual 1/60 stepping in the lab | **Sufficient** | — |
| 28 | Particle emitters | Flixel `FlxEmitter` (rotating recycle); Effekseer; Phaser `EmitterOp`; Godot `CPUParticles2D` curves | D: pooled sprites, size/alpha/speed/spin/colour curves over life (`particles.curves`, vfx `sparks`) | **Adopted in D** (§2.9) | D |
| 29 | Trails, slashes, afterimages, rings | Effekseer `EffectNodeRibbon`, `EffectNodeTrack`, `EffectNodeRing`; Nez `SpriteTrail`; Godot `Line2D` width curve | D: `streak` (ribbon), `afterimage`, vfx `slash`, `ring`, `beam`, `ghost` | **Adopted in D** (path B, §2.9) | D |
| 30 | Effekseer runtime in the page | Effekseer WebGL runtime | — | **Rejected** (re-examined in D, §2.9): second renderer next to Pixi, WASM size, agents cannot author `.efk` | D review |
| 31 | Profiling | Defold profiler; Bevy diagnostics | lab `encounter.stepMs` | **Later**: per-system timings in the lab | F |

## 2. Adopted in increment B (implemented and tested)

### 2.1 Attack line of sight (`attack.wallTag`)

- **Problem.** A ranged enemy with `attack` warned and fired through walls. `guard` already respected walls through
  `Game.blocksView`, but `attack` did not use it.
- **Upstream.** Godot `scene/2d/physics/ray_cast_2d.h` (a node that reports the first hit on a segment), Box2D
  `include/box2d/box2d.h` `b2World_CastRayClosest`, Nez `Nez.Portable/Physics/SpatialHash.cs` `Linecast` (DDA through
  the hash). All three engines gate "can I shoot that" on a ray query.
- **Design.** No new query: `attack` gets an optional `wallTag`. It asks for a slot, and starts its warning, only when
  no object of that group lies on the segment between the two centres. Checked only when within range (cheap).
  `blocksView` now looks only at the group's members (`Game.tagged`) instead of every object.
- **Agent use.** Catalogue field `wallTag` with an example in the block's docs; editor field "از پشت این گروه حمله
  نکند" (advanced); sentence; AGENTS-GAMES "Enemies in numbers"; GUIDE-fa.
- **Tests.** `scripts/encounter.smoke.mjs`: behind a wall with `wallTag` → no attack started in 5 s; same without
  `wallTag` → attacks (old behaviour kept); wall destroyed after 2 s → attacks.
- **Compatibility.** Opt-in. The five position-hash fixtures still match 44670fb.
- **Limits.** The line is between centres; a wide enemy peeking around a corner is still blocked. Bullets themselves
  still need their own wall rules.
- **Hardening (2026-12-05, final review).** The first version only gated the start (the reviewer's finding). Now the
  line is checked when asking for a slot, at prepare, at aim lock (attacker centre → target centre) and at the strike
  (attacker centre → the locked aim point); `ifBlocked: "cancel"` (default) frees the slot and counts `cancelled`,
  `"strike"` strikes anyway. The aim does not follow the target during the warning. As in Godot/Box2D a ray query is
  a query at a moment, not a guarantee about what the strike's own projectile later hits.

### 2.2 Crowd grid that copes with a boss among a swarm

- **Problem (measured).** `CrowdGrid` sized every cell to the largest member's reach. Two 360 × 300 bosses in an
  arena of chasers doubled the step time: 100 chasers 0.74 → 1.48 ms, 200 chasers 1.82 → 3.68 ms (mean of two runs
  each, headless Chromium, relative).
- **Upstream.** Nez `SpatialHash.Register` enters a collider in every cell its bounds cover, so cell size is
  independent of the largest object. Phaser uses an R-tree (`src/structs/RTree.js`) for the same reason.
- **Design (bounded).** Tried first: Nez's multi-cell registration with a median cell. It fixed the boss case but made
  the common case slower (100: 0.74 → ~0.95 ms) because every member then sits in ~4 cells. Kept instead: members
  whose reach is over 2.5× the median (in crowds of 8 or more) are kept in a short side list that everyone checks;
  the rest use the original grid, so ordinary crowds behave and cost as before.
- **Measured after.** 100 + 2 bosses: 0.87–0.93 ms; 200 + 2 bosses: 1.88–2.20 ms; no-boss cases within run-to-run
  noise of before. Data: `docs/milestones/evidence/encounter-scenarios.json` (scenario `boss`), script
  `scripts/benchmarks/encounter-scenarios.mjs --only boss`.
- **Tests.** `encounter.smoke`: "a boss among the swarm: nothing ends up on top of it, or of each other" (60 chasers
  + 2 bosses, 0 overlapping pairs).
- **Correctness argument.** An ordinary member's neighbours are found exactly as before; an outsize member searches
  the cells its whole box covers plus one ring, which contains every ordinary member's centre within reach; every
  member checks the outsize list.

### 2.3 Confirmed by the study (built before it)

- Godot `NavigationAgent2D` advances to the next path point within `path_desired_distance` (20 px) and stops within
  `target_desired_distance`; Bazisaz's `chaseAim(…, reached)` added in B for steered chasers is the same idea (it
  fixed chasers stalling on a shared waypoint).
- Godot's `avoidance_priority` and Detour's agent priority match B3's `priority`.
- Phaser `Group.maxSize`/`isFull` and Defold `factory.max_count` ("buffer is full" warning) match B1's `maxAlive` with
  a "full" refusal reported to the lab.
- **Correction from the final review (2026-12-05).** Phaser's `Group.create` and Defold's factory count an object
  the moment it is made. B's spawner did not: its spawns joined the scene only at the end of the behaviour step, so
  two spawns in one frame could exceed `maxAlive` or overlap. Now pending spawns are reserved (`Game.spawnWorld`),
  matching the upstream semantics (ideas only; nothing copied).
- Per-system timings (backlog 6) partly exist already: `Game.profile` + `lap()` report per-system milliseconds to
  the lab (`debug.profile`). Missing: a separate lap for path finding, which B2 needs first.

### 2.4 Adopted in increment B2: clearance-aware navigation (`chase.fit`)

Full record: [`docs/milestones/b2-navigation-report.md`](../milestones/b2-navigation-report.md) §3. Nothing was copied;
the ideas below were written independently in `src/runtime/navigation.ts`. Recast/Detour were not cloned; they are
cited from their published algorithms (zlib).

| Pattern | Upstream (revision, file) | Licence | Problem | Method in Bazisaz | Tests | Performance | Agent benefit | Limits |
|---|---|---|---|---|---|---|---|---|
| Erode walkable space by agent size | Godot `5ba7e0a` `modules/navigation_2d/2d/nav_mesh_generator_2d.cpp` (`agent_radius`); Recast `rcErodeWalkableArea` | MIT / zlib | Big enemies missed gaps depending on where they were (a 260 px gap: 1/7 offsets) | A cell is walkable for (rx, ry) when the box around **any** centre in it is clear: a summed-area table over a 4 px mask; per axis, so rectangles are exact | navigation.smoke A, B, C, E, J | class 0.17 ms at 11k cells, 0.8 ms at 40k (Node) | the same JSON works for any enemy size; "too big for the way" is a reason, not a mystery | box walls only; coarser in huge worlds |
| One bake per size, shared | Godot navigation maps per radius; Detour shared queries | MIT / zlib | 100 enemies did 100 searches | Size classes cached per grid (≤ 12; a bigger existing class is used when full) | I | 4 classes for 4 sizes | — | 12 classes per grid |
| Shared Dijkstra / flow field per goal | Nez `f7018c6` `Nez.Portable/AI/Pathfinding/Dijkstra/WeightedGridGraph.cs`, `WeightedPathfinder.cs` | MIT | Legacy spikes: rebuild + many BFS in one frame (p95 6–8.5 ms) | One Dial-queue Dijkstra per (size, goal), ≤ 16 fields LRU, ≤ 2 builds a step within 1 ms | D, H, I, perf | 100 agents 0.32–0.36 ms/frame (still), p95 0.7 | stable, cheap crowds | moving target: 0.52–0.60 ms/frame |
| Corridor + string pulling | Detour `dtNavMeshQuery::findStraightPath` | zlib | Grid paths zigzag through cell middles | Farthest of the next 12 route cells reached by a footprint supercover line (`clearLine`); no centre-only ray | A–G (penetration ≤ 2 px checked in every scenario) | aim cached 3 steps | straight, natural movement | grid-shaped, not a polygon funnel |
| Arrival tolerances | Godot `5ba7e0a` `scene/2d/navigation/navigation_agent_2d.h` | MIT | Crowds kept agents off exact cells (stranded) | Progress = nearest route cell within its half size in a clear line | I, H | — | no permanent queues | — |
| Overlap query | Box2D `4f5245d` `src/physics_world.c` (`b2World_OverlapAABB`) | MIT | Box-vs-walls per cell | O(1) summed-area box test, conservative | all | grid 0.5–0.9 ms | — | walls marked on 4 px cells: a gap can lose up to about 8 px |
| Bounded caches + diagnostics | Bevy `f346067` diagnostics; Defold resource limits (ideas only, §4a) | MIT/Apache-2.0; Defold | Unbounded memory, invisible cost | `MAX_FIELDS`, `MAX_CLASSES`, budgets, `NavMeter`; lab `nav` and `navigation` | I; lab fields | memory 0.9–2 MB | agents see why and how much | — |

Rejected in B2: per-agent A* (shared fields suffice), polygon navmesh (box walls; complexity), RVO/ORCA (brief; `space`
suffices), the plan's distance transform (replaced by the exact per-axis box test).

### 2.5 B2 hardening (final review, 2026-12-06): patterns newly adopted

Uses the existing study; the eight-project investigation was not repeated. The upstream files were not re-inspected
in this pass: the patterns below are cited from the projects' public APIs at the revisions pinned in §0, and nothing
was copied. Recast/Detour stay a supplementary reference (zlib), not one of the eight.

| Pattern | Upstream (API) | Licence | Problem in B2 | Method in Bazisaz | Tests |
|---|---|---|---|---|---|
| A corridor is re-validated from where the agent now is | Detour `dtPathCorridor` (`isValid`, `fixPathStart`, `movePosition`) | zlib (supplementary) | A cached aim was reused after a crowd push or knockback without checking the new start (1 unsafe aim of 10 788; 400 in a corner) | The cached aim is reused only if the straight line from the current position is still safe (size-class line test, else the box sweep); no visible route cell → `LOST` → urgent replan | navigation-unit `cached`, `corner`, `crowd` |
| Swept box test | Box2D `4f5245d` shape cast (`b2ShapeCast`); idea also in backlog 4 | MIT | Recovery moved to the nearest walkable cell in a straight line that could cross a thin wall | `sweepClear` (4 px grid, conservative), confirmed against the wall boxes where the grid is unsure (`sweepSafe`, ≤ 400 walls); breadth-first way out over points whose steps are swept | `thin`, `corner`, `boxed` |
| Nearest navigable point, but never through a wall | Godot `5ba7e0a` `NavigationServer2D.map_get_closest_point` | MIT | Godot projects to the closest point; that point can be behind a thin wall | Closest reachable, not closest: way-out search, then nearest cell with a swept straight move; none → stays, "no safe way out" | `thin`, `boxed`, `overlap` |
| The system owns resources; users hold ids | Bevy `f346067` `Assets<T>` with handles; resources owned by the world | MIT / Apache-2.0 | Agents and fields held NavClass/NavGrid objects after eviction (11 KB per agent class, old grids kept alive) | Agents keep class key and grid version only; fields die with their class; one grid object per group; `read().memory` sums what is reachable | ownership probe before/after; navigation-unit `long` (heap after GC) |
| Bounded counts, reported | Defold resource and factory limits (ideas only, licence §4a) | Defold License | Grids grew one per wall group, without limit | Soft limit `MAX_GRIDS` 8: grids in use kept (reported `gridsOver`), back to 8 once unused, idle grids dropped | navigation-unit `groups` |

### 2.6 Increment C (2026-12-06): sequences, tutorials, input gates

The pinned clones (§0) were read again for timing, ownership and input; files below were the design reference.
**Nothing was copied.** Full table and tests: [`docs/milestones/onboarding-c-report.md`](../milestones/onboarding-c-report.md) §4.

| Pattern | Upstream (revision, file) | Licence | Problem in C | Method in Bazisaz | Tests |
|---|---|---|---|---|---|
| Every due event runs in the same update | Phaser `b7a2fd6` `src/time/Timeline.js` | MIT | Immediate steps one per frame would make a 5-action moment take 5 frames | Immediate steps (`do`, satisfied waits) run in one moment, capped at 64 per run per moment | sequence.smoke A, P |
| Leftover time carried; infinite-loop guard; tween bound to its node; pause modes | Godot `5ba7e0a` `scene/animation/tween.cpp` | MIT | Waits drifting with frame time; a sequence restarting itself forever in one moment | Waits anchored to the step's start; the validator refuses a zero-time self-restart and the runtime caps a moment; runs die with the scene; nothing moves while paused | A, O, K, N |
| Subtract the period, do not reset to zero | HaxeFlixel `8438eb1` `flixel/util/FlxTimer.hx` | MIT | Drift | Same as anchoring | A, O |
| State-scoped clean-up | Bevy `f346067` `crates/bevy_state/src/state_scoped.rs` | MIT / Apache-2.0 | Runs, gates and trigger memory outliving a scene | Cleared on scene reset; each owner releases its gate and trigger memory on every exit | F, H, P |
| Messages readable for exactly one update after sending | Bevy `f346067` `crates/bevy_ecs` messages | MIT / Apache-2.0 | `sequenceDone` seen twice or not at all | Ends kept for the next step only (`endedNow` → `endedLast`) | A, D |
| Pausable virtual clock | Bevy `f346067` `crates/bevy_time/src/virt.rs` | MIT / Apache-2.0 | — | Confirmed: game time stops on pause; the overlay animates on the unscaled clock | K |
| Input focus stack; a consumed action does not reach those below | Defold `712ea9b` `engine/gameobject/src/gameobject/gameobject.cpp` (`DispatchInput`) | Defold License (§4a) | Tutorials need to hold input back and let only the taught target through | **Idea only**: per-owner gates consume input kinds; independent code, no structure taken | H, L |

Rejected for C: full-screen dimming with a cut-out (hides the game being taught; per-frame mask for moving targets).
Later: named input actions (backlog 5). Effekseer was not relevant to C (increment D).

### 2.7 C final (2026-12-06): ownership, gates, contextual placement

The same pinned clones (§0) were read again, and **nothing was copied**. Report:
[`onboarding-c-report.md`](../milestones/onboarding-c-report.md) Part II (A2–A5, B1).

| Pattern | Upstream (revision, file) | Licence | Problem in C final | Method in Bazisaz | Tests |
|---|---|---|---|---|---|
| Tooltip beside the point; flipped when it would leave the visible rect; then clamped | Godot `5ba7e0a` `scene/main/viewport.cpp` (`Viewport::_gui_show_tooltip_at`) | MIT | The words were in a panel far from what they pointed at (owner) | `src/runtime/callout.ts`: four scored sides with reserved boxes (controls, HUD, Skip) and hysteresis; the result is clamped into the safe area | onboarding-ux 24–37 |
| UI at scroll factor 0 / camera ignore | Phaser `b7a2fd6` `src/gameobjects/components/ScrollFactor.js` | MIT | The words covered HUD lines that stay on the screen | Bazisaz's `fixed` objects are treated as the HUD and reserved | onboarding-ux 28 |
| Screen-anchored HUD cameras; eased tweens | HaxeFlixel `8438eb1` (`FlxCamera`, `FlxTween`) | MIT | Step changes went unnoticed (owner) | The card fades in, grows with an overshoot and flashes an accent; reduced motion is respected | onboarding-ux 30, 36 |
| State-scoped clean-up; entity ownership (parent/children despawn together) | Bevy `f346067` (`state_scoped.rs`, hierarchy) | MIT / Apache-2.0 | Groups adopted running sequences; stop by id after a restart | Runs carry a uid, a parent and an owner; join without adoption; a stop checks the uid; tutorial-owned `play` | onboarding-hardening 1–12 |
| Messages read for one update, bounded | Bevy `f346067` messages | MIT / Apache-2.0 | 200 ends in one moment gave 200 entries | Ends coalesced per (id, how) with a count, capped at 32 per moment | onboarding-hardening 19–21 |
| Input focus stack | Defold `712ea9b` (`DispatchInput`) | Defold License (§4a) | One owner's exception opened another owner's block | **Idea only**: allowed = the intersection over the owners that block that kind; independent code | onboarding-hardening 13–18 |

Recast/Detour stays a supplementary reference (B2); Box2D, Nez and Effekseer were not relevant to C final (Effekseer: D).
Rejected: full-screen dimming with a cut-out; a scripting runtime for tutorials.

### 2.8 C final 2 (2026-12-06): the reading phase (world frozen, tutorial clock running)

Prompted by the owner's feedback on Spark Courier C ("the game does not stop during the tutorial… I lost during the
tutorial because I was reading the text"; "I did not see a Skip button"). The same pinned revisions (§0) were read
again, with the files below newly checked out (sparse); Bevy and HaxeFlixel were fetched again at their pins for this.
**Nothing was copied**: Bazisaz's code is independent TypeScript. Report:
[`onboarding-c-report.md`](../milestones/onboarding-c-report.md) Part III.

| Pattern | Upstream (revision, file) | Licence | Problem in C | Method in Bazisaz | Tests |
|---|---|---|---|---|---|
| Pause is a property of the tree; each node has a process mode (pausable, when paused, always, disabled), inherited from its owner | Godot `5ba7e0a` `scene/main/node.cpp` (`Node::_can_process`), `scene/main/scene_tree.cpp` (`set_pause`) | MIT | Nothing stopped while a card was read; the ordinary pause hides the card | Two modes only, fixed by role, no per-object flag: while a lesson card is read the **world** (entities, rules, sequences, timers, effects) does not process; the **tutorial overlay** and the game's pause button do (Godot's "when paused"/"always" idea, as a role) | onboarding-reading 1–7, 13 |
| Scene timers and tweens skip paused frames unless "process always"; `ignore_time_scale` uses the unscaled step | Godot `5ba7e0a` `scene/main/scene_tree.cpp` (`process_timers`, `process_tweens`), `scene/main/timer.cpp` | MIT | `every`, `after`, waits and sequences ran out while the player read | Game time does not advance in a frozen frame, so every timer based on it (rules, sequence `wait`, the `wait` action, slow motion) holds; the card's entrance runs on the real elapsed time (the UI clock) | 4, 5, 7 |
| A layer drawn above the world, independent of its camera | Godot `5ba7e0a` `scene/main/canvas_layer.cpp` | MIT | — | Confirmed: the tutorial overlay is a screen layer; Continue and Skip are drawn in the card, hit-tested in view pixels | 26–29 |
| Scene `pause` (no update, still drawn) vs `sleep` (no update, not drawn); overlay scenes run on top | Phaser `b7a2fd6` `src/scene/Systems.js` | MIT | The game's pause hides the card (that is right for the pause menu, wrong for reading) | Reading is Phaser's "pause" (world drawn, not updated) with the overlay running, distinct from the pause menu (overlay hidden) | 1, 13 |
| A paused clock does not update its events; elapsed is accumulated from delta, so resuming does not jump | Phaser `b7a2fd6` `src/time/Clock.js` (`update`) | MIT | A naive freeze that skipped updates but kept a wall clock would fire all due timers at once on resume | No catch-up by construction: game time only grows by the deltas of unfrozen frames | 4 (no burst), 10 (timeout counts from practice) |
| Virtual time can be paused, and its delta is capped (`max_delta`) so a long stall does not become a huge step | Bevy `f346067` `crates/bevy_time/src/virt.rs`, `real.rs` | MIT / Apache-2.0 | Same risk of catch-up after a long read | Confirmed: the frozen seconds are counted separately (`frozenSeconds`) and never given back to the world | 4, 30 |
| State-scoped entities and resources removed on state exit | Bevy `f346067` `crates/bevy_state/src/state_scoped.rs` | MIT / Apache-2.0 | A freeze outliving its lesson would leave the game stuck | Each freeze has an owner (`tutorial:<id>`) and is released on every exit (Continue, Skip, completion, timeout, replay, scene change/restart, error); a freeze whose owner is gone is dropped with a note | 14–21 |
| A substate opened over a state; `persistentUpdate`/`persistentDraw` say whether the state below keeps updating/drawing | HaxeFlixel `8438eb1` `flixel/FlxState.hx`, `flixel/FlxSubState.hx` | MIT | — | The same split, as data: `reading: "pause"` = the world keeps drawing but not updating; `"none"` = it keeps updating (the old behaviour) | 31, 32 |
| Input focus stack: the top owner consumes input | Defold `712ea9b` (`DispatchInput`), **idea only** (§4a) | Defold License | Taps during reading leaked to the game; the Continue tap could complete the next step | Independent code: while reading, the card consumes every tap and key press except the game's pause button; held keys stay held but nothing is "pressed" for the world | 8, 9, 11, 12 |

Rejected: a per-object process mode (more fields for authors; the two roles cover the need); dimming the game while
reading (the owner needs to see what the card talks about); an adaptive tutorial that guesses reading speed (the player
decides with Continue). Recast/Detour stays a supplementary reference (B2); Box2D, Nez and Effekseer were not relevant
(Effekseer: D). No dependency was added.

### 2.9 Increment D (2026-12-07): visual effects and game feel

Re-read for D (same revisions as §0; Effekseer, Nez, Phaser, Godot, HaxeFlixel and Bevy checked out sparse again at
those commits). **Nothing was copied**: `src/format/vfx.ts` and `src/runtime/vfx.ts` are independent TypeScript
written against Bazisaz's data; the files below are the design references.

| Idea | Upstream reference | What Bazisaz took (and what it did not) |
|---|---|---|
| Start / middle / end values with an ease and random ranges, picked once at birth | Effekseer `Parameter/Effekseer.Easing.h` (`InstanceEasing{start, middle, end}`, `Easing3Type`: StartEndSpeed, Linear, In/Out/InOut × Quad…Quint, Back, Bounce) | `VfxCurve` `{from, mid?, to, ease}` with points that may be `[lo, hi]`; five eases only (linear, in, out, inOut, back): agents choose well among few; Bounce and the cubic StartEndSpeed form left out. Resolved into 4 floats per curve, so a piece costs no allocation. |
| Curves on emitter properties | Phaser `particles/EmitterOp.js` (start/end/ease/steps, random), Godot `scene/2d/cpu_particles_2d.h` (`curve_parameters[PARAM_MAX]`, scale curves), HaxeFlixel `FlxEmitter.hx` (`FlxRangeBounds` start/end ranges) | The same five curves (size, alpha, speed, spin, colour) on both vfx `sparks` and the old `particles` behavior (`curves`), opt-in. |
| Ribbons and tracks (a continuous band behind a moving point) | Effekseer `Effekseer.EffectNodeRibbon.h`, `Effekseer.EffectNodeTrack.h` (`TrailTimeType`, `SplineDivision`, colour/width along the band) ; Godot `scene/2d/line_2d.h` (width `Curve`, `Gradient`) | `streak`: a fixed ring of samples (x, y, time), width narrowing to the tail, colour to `endColor`, samples by time not frames (the same at any frame rate), a break on teleports. No spline subdivision (quads are enough at phone sizes). |
| Afterimages from a pool with a minimum spacing | Nez `ECS/Components/Renderables/Sprites/SpriteTrail.cs` (`Stack` of instances, `MinDistanceBetweenInstances`, fade delay/duration, colour lerp) | `afterimage`: pooled ghosts sharing the object's texture or graphics context (never a copy), `every`/`fade`/`count`, colour tint. |
| Rings | Effekseer `Effekseer.EffectNodeRing.h` (inner/outer radius over life, vertex count) | vfx `ring`: radius and width curves, `sides` 3–12 for polygon (retro/pixel) looks, `fill` for a disc. |
| Caps per emitter | Phaser `ParticleEmitter.maxAliveParticles`, `maxParticles`; Effekseer `Parameter/Effekseer.LOD.h` (hide what does not match the level of detail) | Global budgets per kind with priorities (finite critical overflow, cosmetic first; D-Final adds32 reserved essential indicators with truthful exhaustion), halved on a light device, plus static limits on every number (`VFX_LIMITS`). |
| Colour operations | Bevy `crates/bevy_color/src/color_ops.rs` (`lighter`, `darker`, mixing) | `"main"`, `"light"`, `"dark"` colour names that follow the effect's colour, so a preset recolours in one field. |
| Particle effects as data (Defold `.particlefx`) | Defold, ideas only (licence §4a) | Effects as JSON (`effects`, presets); no Defold code read for this. |
| Box2D | — | Not needed: contact points come from boxes (`place: "contact"`), no ray casts. |

**Effekseer paths (the D brief asked for A, B and C).**

- **A. Offline asset workflow** — make an effect in the Effekseer tool, render it to a sprite sheet, use the sheet as
  a picture (`animate`). Assessed: workable for a hand-made look (smoke, magic circles) and licence-clean for our own
  output (tool `LICENSE_TOOL` is MIT; output is ours). But: the sheet is a fixed picture (cannot face a direction,
  follow a colour, or change with a style), it costs texture memory per effect, agents cannot author it, and the
  repository's `ResourceData/` sample effects carry **no licence of their own at this revision**, so **no sample is
  used**. Kept as a documented option for a person with the tool (docs/agents/vfx.md does not ask agents to use it);
  not built.
- **B. Native primitives** — **adopted** (D1–D7): curves, ribbons, afterimages, slashes, rings, glows, beams,
  impacts, named profiles, ownership, budgets. Agents author them as JSON with checks and a catalogue.
- **C. Effekseer runtime** — **rejected** again: a second WebGL renderer and WASM next to Pixi, binary `.efk` files
  that agents cannot write or validate, and a resource lifecycle outside Bazisaz's ownership rules.

## 3. Per-project findings (detail)

Format per item: problem · upstream files · Bazisaz equivalent · gap evidence · adoption · benefit (game / agent) ·
complexity · performance · compatibility · licence · placement · acceptance tests.

### 3.1 Phaser (TypeScript/JS, closest ecosystem)

- **Groups and pooling** · `src/gameobjects/group/Group.js` (`maxSize`, `isFull`, `createCallback`, `get`,
  `getFirstDead`, `killAndHide`) · Bazisaz: spawn builds a fresh entity; `maxAlive` caps · gap: allocation per spawn is
  unmeasured; no evidence yet · **Prototype**: a spawn-churn benchmark (e.g. 30 bullets/s for 60 s) measuring step time
  and GC pauses, before any pool · benefit: smoother bullet-heavy games / none for agents (internal) · complexity:
  medium-high (reset of timers, behaviours, attack slots, contacts, filters, values) · licence: idea only ·
  placement: performance increment · acceptance: no stale state (test that a reused object has fresh values, no slot,
  no contacts, no running tweens), ≥ 20 % fewer long frames in the churn benchmark, position hashes unchanged.
- **Arcade physics broadphase** · `src/physics/arcade/World.js` (`useTree`, RTree, `OVERLAP_BIAS`, `fixedStep`) ·
  Bazisaz: Planck for physics bodies, own contact grid for kinematic objects · **Sufficient**.
- **Timeline** · `src/time/Timeline.js` · Bazisaz: `tween`, `wait`, `after`, rules · gap: sequencing a boss pattern or
  a tutorial needs chains of rules · **Later** (C onboarding, D visuals): a declarative `sequence` of timed actions ·
  acceptance: a 5-step pattern in one block, deterministic timing in the lab.
- **Animation state** · `src/animations/AnimationState.js` · Bazisaz: `animate`, frame sets by value (`frameBy`) ·
  **Sufficient**.
- **Cameras, tilemaps, input, loader** · `src/cameras/2d`, `src/tilemaps/components` · Bazisaz has camera, zoom,
  shake, focus, tiles, pointer/keys · **Sufficient**; no Phaser runtime (would duplicate Pixi + our runtime).

### 3.2 Godot

- **Navigation agent** · `scene/2d/navigation/navigation_agent_2d.h`, `modules/navigation_2d/nav_agent_2d.cpp`,
  `tests/scene/test_navigation_agent_2d.cpp` · fields `path_desired_distance`, `target_desired_distance`,
  `avoidance_priority`, `neighbor_distance`, `max_neighbors`, `time_horizon_agents/obstacles`, `avoidance_layers` ·
  Bazisaz: chase with `avoidTag` path finding, `space`, `stopAt`, `reached` · see §2.3 · `max_neighbors`:
  **Prototype** · `avoidance_layers`: **Sufficient** (tags).
- **RVO2 avoidance** · `thirdparty/rvo2/rvo2_2d/*` (Apache-2.0) · **Rejected for now** (see §1 #6). Revisit only if a
  game needs fast crossing crowds (e.g. two armies) and the lab shows collisions or jams.
- **Navmesh per agent radius** · Godot bakes navigation per agent radius, so big agents only see gaps they fit ·
  Bazisaz gap documented in the B report (§8) · **Adopted in B2** (§2.4): per-size walkable cells, shared fields;
  acceptance met: a 210 px enemy finds a 260 px gap at 7/7 offsets; a 140 px gap is refused with a lab reason; old
  games' hashes unchanged.
- **RayCast2D / ShapeCast2D** · `scene/2d/physics/ray_cast_2d.h`, `shape_cast_2d.h` · ray: adopted (§2.1) · shape cast:
  **Later** (lunge/dash stops at walls) · acceptance: a lunge never ends inside a wall.
- **Collision layers/masks** · `scene/2d/physics/collision_object_2d.h` · **Sufficient**: tag roles are clearer to an
  agent than bit masks.
- **AnimationNodeStateMachine** · `scene/animation/animation_node_state_machine.h` · see §1 #17.
- **InputMap** · `core/input/input_map.h` · **Later** (E): named actions ("jump", "fire") bound to keys, pad and touch.
- **Signals, Node lifecycle, scene instancing** · `core/object/object.h`, `scene/main/node.h` · messages and
  `attackPhase` cover events; sub-scene instancing: **Later** evaluation, keeping the single-file game package and
  the restricted MCP model.

### 3.3 Nez

- **SpatialHash** · `Nez.Portable/Physics/SpatialHash.cs` (`Register`, `AabbBroadphase`, `Linecast`,
  `OverlapRectangle`) · adopted as §2.2 (bounded) and §2.1 (ray gate).
- **Pool<T>** · `Nez.Portable/Utils/Collections/Pool.cs` (`WarmCache`, `Obtain`, `Free`, `IPoolable.Reset`) · same as
  Phaser pooling: **Prototype**. Lesson kept: every pooled type needs an explicit `Reset`.
- **AI** · `Nez.Portable/AI/FSM/StateMachine.cs`, `AI/BehaviorTree/*` (Selector, Sequence, Parallel, decorators,
  abort types), `AI/UtilityAI/*` (Reasoners, Considerations, Actions), `AI/GOAP/*` (ActionPlanner, A*) · Bazisaz:
  rules + built-in FSM behaviours (`guard`, `attack`, `patrol`, `chase`) · the question "how do agents make smart
  enemies without hundreds of rules" is answered first by **more built-in, declarative enemy behaviours** (B's
  `attack` replaced what would have been ~10 rules), then by a **utility-style choice among a few attacks** (e.g.
  "use the lunge when near, the shot when far, the ring when surrounded"), declared as data with weights · placement:
  AI increment after D; **Rejected**: general behavior trees/GOAP (an agent would have to author a program as JSON;
  hard to validate, hard to playtest).
- **A* grid** · `AI/Pathfinding/AStar/AStarPathfinder.cs`, `AstarGridGraph.cs` · Bazisaz has grid path finding ·
  **Sufficient**; B2 adopted the Dijkstra variant (`Dijkstra/WeightedGridGraph.cs`) as shared fields, per-agent A*
  rejected (§2.4).

### 3.4 Defold (ideas only: licence §4a)

- **Instance limits** · `engine/gameobject/src/gameobject/gameobject.h` (`NewCollection(..., max_instances)`),
  `engine/gamesys/src/gamesys/components/comp_factory.cpp` (`factory.max_count`, warning "Gameobject buffer is full",
  `RESULT_OUT_OF_RESOURCES`) · Bazisaz: per-spawner `maxAlive`; no global ceiling, so a mistaken rule (spawn every
  frame) grows without bound · **Later** (safety): a scene-wide ceiling (e.g. 2 000 objects) that refuses spawns with
  reason "limit" in the lab and an editor warning; acceptance: a runaway spawn rule stops at the ceiling, no crash,
  reason reported; no existing game reaches it (check all demos).
- **Deferred deletion, update order, message passing** · `gameobject.h` (`PostUpdate`) · Bazisaz already removes
  objects at a known point (`entities.filter(alive)`) and delays death triggers by a frame · **Sufficient**.
- **Mobile discipline** · allocation-free hot paths; bounded queues · used as a review checklist for B (grid reused
  within a step; tries bounded at 50; slots in fixed maps).

### 3.5 Box2D (vs Planck)

- Planck (dependency, MIT) follows Box2D v2.3: has `rayCast`, `queryAABB`, `bullet`, filter category/mask/group,
  sensors, fixed step. Box2D v3 (`include/box2d/box2d.h`) adds `b2World_CastShape`, `b2World_CastMover` (a capsule
  mover for character controllers), `b2World_OverlapShape`, sensor events, sub-stepping solver.
- Bazisaz's non-physics objects (most enemies, kinematic movers) do not live in Planck, so ray and shape queries are
  better as engine-level geometry over tagged boxes (as `blocksView`) than as Planck calls · **Adopted** ray gate
  (§2.1); **Later** swept box (`castBox(from, delta, tag)`) for lunges, dashes, fast bullets and swept glide (E).
- **Not replacing Planck**: no measured defect in B. A Box2D-v3 WASM build would add size for features we can do in a
  few hundred lines of TypeScript over boxes.

### 3.6 Effekseer (increment D)

- Runtime (`Dev/Cpp/Effekseer/Effekseer/Effekseer.Manager.h`, `Effekseer.EffectNodeRibbon.h`,
  `Effekseer.EffectNodeTrack.h`) shows the vocabulary of professional effects: emitters with curves over life, ribbons
  and tracks (trails, slashes), rings, sprite sequences, timing per node.
- Paths: **A. Offline** — author effects in the Effekseer tool and export sprite sheets; licence: our own output is
  ours, but bundled sample effects need per-asset checks (no licence file found under `ResourceData/` at this
  revision, so **do not use samples**). **B. Native primitives** — slash arc, afterimage, impact ring, energy streak,
  colour/scale curves over life, as Bazisaz effect blocks with intent search (fits the agent model best). **C. Runtime
  integration** — Effekseer for WebGL is a second renderer with WASM; agents cannot author its binary effect files.
- **Decision**: D starts with B (native primitives with curves), uses A only for hand-made textures if needed;
  C **Rejected for now**. **Done in D (2026-12-07)**: B adopted; A assessed, not built (no sample assets); C rejected; see §2.9. Acceptance (D): each primitive has an `@example`, intent-search entry, ≤ 0.3 ms per 100 live
  particles headless, and an owner rating in a comparison build.

### 3.7 Bevy

- `crates/bevy_ecs/src/archetype.rs`, `query/mod.rs`, `change_detection/mod.rs`, `schedule/mod.rs`,
  `message/mod.rs` · the lesson for Bazisaz is targeted: index by what systems ask for (done: `tagged`), skip work for
  what did not change, and measure per system.
- **Rejected**: an ECS rewrite (would change the public schema and every block). **Later**: per-system step timings in
  the lab (which behaviours cost what), then change-detection only where a profile shows waste.

### 3.8 HaxeFlixel

- `flixel/group/FlxGroup.hx` `recycle()` (rotating recycling when `maxSize > 0`, as `FlxEmitter` uses; grow-style
  when 0) and `revive()`; `flixel/util/FlxPool.hx`; `flixel/effects/particles/FlxEmitter.hx`; `flixel/path/FlxPath.hx`;
  `flixel/system/FlxQuadTree.hx`; `flixel/FlxCamera.hx` (deadzones, follow styles); `flixel/tile/FlxTilemap.hx`.
- Lessons: rotating recycling is right for short-lived things (particles, bullets) and wrong for enemies (state).
  **Prototype** pooling for prefabs that have only `lifetime`/movement behaviours (bullets), not for objects with
  `attack`, `guard`, values or timers. Camera deadzone styles: **Sufficient** (our camera has smoothing and lock).

## 4. Agent-first translation (rules for anything adopted later)

Every adopted capability ships with: a JSON field or block with `@example`; `block.check` validation for impossible
values; editor field in Persian; catalogue entry (`npm run catalogue`); a recipe or a section in AGENTS-GAMES;
lab observability (a number the agent can read); an editor warning for the likely mistake; a smoke test; GUIDE-fa.
Increment B's `attack.wallTag` and spawn rules follow this; the crowd grid is internal and needs only tests and data.

## D-Final targeted follow-up (implemented, unmerged)

Re-read exact upstream source through the GitHub connector, preserving the eight revisions/licence decisions above and the Recast reference. No upstream code or asset was copied.

- Nez f7018c6c1c185bc623d0bce7a0e3cd79fd5211ad, `Nez.Portable/Utils/Collections/Pool.cs`, MIT: `IPoolable.Reset` explicitly calls for nulling object references. Adopted independently in VFX shape/ghost release and combined pool checks. The upstream cache itself is not a suitable finite admission policy; Bazisaz uses its own explicit limits.
- Same Nez revision, `ECS/Components/Renderables/Sprites/SpriteTrail.cs`, MIT: time-based fade, spacing and optional fade-before-disable. Rechecked against Bazisaz's orphan/fade/reactivation policy. Bazisaz deliberately starts one fresh chain at reactivation; no second ribbon system or external trail implementation was added.
- Godot 5ba7e0ac415f3c73859c42241a0c4c174f7d29a1, `scene/2d/line_2d.h`, MIT: separate width Curve, Gradient and cap controls. D-Final's small analytic slash taper and independent entrance time apply that separation within existing Pixi primitives, without adopting Godot rendering code or a general curve editor.
- Effekseer b5700082b49bc5f919610880dafddc90211a9a4e remains the native declarative-part reference (§2.9). Runtime integration remains rejected; offline authoring remains assessed/unbuilt. Final implementation uses native bounded Graphics/sprites only.

Lifecycle and resource paths: `docs/milestones/evidence/d-final/RESOURCE-AUDIT.md`. Warning reservation and event arbitration follow Bazisaz's actual action execution and attack state rather than importing a generic event framework. Defold remains ideas only; no code was consulted for reuse. E/F/Audio A3 remain deferred.

## Increment E targeted source and test follow-up (2026-12-08)

Revisited the exact eight revisions in §0 through GitHub source reads, not a second broad repository survey. No source was copied or dependency added. These are inspection findings; upstream test suites were not compiled/run here. Bazisaz acceptance evidence is separate.

| Reference (same pinned revision as §0) | Actual source / relevant tests inspected | E decision and expected author benefit |
|---|---|---|
| Phaser b7a2fd61891e8ee284ef0dea3692a18b68ebe7e7 | `src/input/InputPlugin.js` (topOnly, sortGameObjects, hitAreaCallback, drag down/move/up); `src/input/Pointer.js` (downTime, camera-specific worldX/Y, updateWorldPoint); `src/physics/arcade/components/OverlapRect.js` | Independent input boxes and explicit ordering; positions must belong to the relevant camera/event. E1 keeps legacy exact selection and adds opt-in CSS sizing/nearest policy. Native dispatch tests cover camera shake/punch, cancel and concurrent fingers. |
| Godot5ba7e0ac415f3c73859c42241a0c4c174f7d29a1 | `core/input/input_event.h`; `tests/core/input/test_input_event.cpp` (InputMap interaction, transformed events); `servers/physics_2d/direct_states/physics_direct_space_state_2d.h` (bounded intersect_shape and safe/unsafe cast_motion); `servers/physics_2d/physics_server_2d.h` collision masks | Preserve pointer identity/cancel distinct from release, separate world/screen transforms. E2 will use an explicit filtered query result/initial-overlap contract, not claim Godot's arbitrary shapes. Named InputMap is unnecessary for current recipes and deferred; existing key/pad/controllers are reused. |
| Box2D4f5245d96d23c235d2a185cbeee1b0d3f4182322 | `include/box2d/collision.h`; `test/test_distance.c` ShapeCastTest (fraction.5), short-edge regressions and TimeOfImpactTest | Hit fraction/normal and initial overlap are semantic data, distinct from damage. E2 will use independently implemented conservative AABB casts over existing grids. Modern b2World cast APIs are not assumed in Planck. |
| Nezf7018c6c1c185bc623d0bce7a0e3cd79fd5211ad | `Nez.Portable/Physics/SpatialHash.cs` AabbBroadphase/Linecast/OverlapRectangle filtering and bounded result arrays; `ECS/Components/Physics/Mover.cs` CalculateMovement/ApplyMovement and trigger update contract | Reuse Bazisaz Contacts grid/tag indexes; separate query, movement and explicit hit callback. Avoid ordinary full-scene scans. E2 results must order by fraction then stable instance identity. |
| HaxeFlixel8438eb10d12cee4bd631f7416b6afa94e1278776 | `flixel/input/touch/FlxTouchManager.hx` active-ID cache and release lifecycle; `flixel/FlxObject.hx` group overlap, separateX/Y, collision permissions | Reuse runtime active pointer map and existing arcade contacts; bound event queue and clean capture state. Do not equate group overlap with swept collision. |
| Bevyf3460677832bae83212e5c674f25d1993695838a | `crates/bevy_input/src/touch.rs`, embedded touch_canceled/clear_touches/multi-event tests; `crates/bevy_ecs/src/query/filter.rs` Changed tick filtering | Cancellation is not successful release; clear per-step transitions and retain only active ownership. E3 selective observations will reduce payload without an ECS or unconditional full-state diff framework. |
| Defold712ea9bacb6605aa162b19168f8f6c249f80a28e | `engine/input/src/input.cpp` action IDs, touch binding/update; `engine/input/src/test/test_input.cpp` keyboard/mouse/touch transition assertions; `engine/gameobject/src/gameobject/comp_script.cpp` CompScriptOnInput | Ideas only under Defold License §4a. Preserve existing C focus/gate ownership rather than copying dispatch/focus code. E1 adds independently implemented browser lifecycle cleanup. No Defold source/snippets/assets are incorporated. |
| Effekseerb5700082b49bc5f919610880dafddc90211a9a4e | Existing D adoption record retained; no additional integration justified | VFX remains visual-only and does not manufacture damaging collision geometry. Native parts/ownership remain; no new renderer/runtime/assets. |

Installed Planck **1.5.1** was inspected in `node_modules/planck/dist/planck.d.ts` and Bazisaz physics integration. It exposes world queryAABB/rayCast and low-level ShapeCast/TimeOfImpact; ShapeCast moves B against fixed A and explicitly returns false on initial overlap. This differs from the inspected modern Box2D output's zero-fraction/normal initial-overlap contract. Existing Bazisaz fixed120Hz integration and sling bullet flags remain. There is no Planck replacement or v3 API emulation. E2 must explicitly test initial overlap and state any moving-target approximation.

E1 evidence: `scripts/e-input.smoke.mjs`, `scripts/e-editor.smoke.mjs`, original D scenario60; `evidence/e/STATUS.md`. Query/observation decisions above remain planned until their E2/E3 checkpoints. Recast remains supplementary navigation background; B2 tuning and general diagnostics stay deferred to F.

### E implemented disposition and agent benefit

The eight exact revisions/licences/source tests above remain the references; upstream suites were inspected, not compiled or claimed passing. E2 independently implemented the slab/AABB query over Contacts with stable bounded results, opt-in sweeps and explicit hit callbacks; Planck1.5.1 remains installed with native bullet support. E3 implemented normalized pointer lifecycle and finite selective state without PNGs, not an ECS/InputMap rewrite. E4 adds captured-control ownership and releases custom actor rule-cache roots exposed by enhanced overlap churn. Evidence: E spatial/collision/control/Lab suites and `docs/milestones/evidence/e/E2.md`, `E3.md`, `E4-INTEGRATION.md`. Expected agent benefit is fewer marker/timer workarounds, direct values and cheap diagnostic repair; observed Lab payload/time figures and one clean-context trial support that narrow claim, not a monetary/token saving or fun guarantee. No external runtime dependency/source copied. Defold ideas only (§4a); Effekseer record preserved without new integration; Recast remains supplementary.

## F targeted investigation (2026-12-09; implementation/evidence pending)

Source inspection uses the existing pinned revisions, not a new broad repository survey. Exact URLs, byte hashes and revisions: [F source manifest](../milestones/evidence/f/UPSTREAM-SOURCES.json). These are independently implemented ideas; no upstream code or new dependency is imported. Inspection is not execution of upstream tests.

| Source at recorded revision | Relevant observed contract | F decision / expected author benefit | Licence / validation |
|---|---|---|---|
| Bevy `crates/bevy_diagnostic/src/diagnostic.rs` | `Diagnostic` bounded `VecDeque`, enable flag, finite-value sum; deferred buffer clears when store is absent; `test_clear_history` checks repeated reset/average | Extend existing opt-in profiler with bounded distributions and explicit reset/stop; compact hot-system diagnosis | MIT/Apache-2.0; source and its test inspected, not compiled |
| Defold `engine/profiler/src/profiler.cpp` | Frame counters, per-scope time/self-time/call count; explicit out-of-samples warning | Ideas only: finite collection and clear overflow diagnostics; no engine code reuse | Defold licence §4a restriction; no copied code |
| Phaser `src/core/TimeStep.js` | Finite delta history, separate smoothed delta and actual FPS counters | Distinguish manual subdivisions, CPU submission and wall scheduling; never label CPU timing GPU FPS | MIT; source inspected |
| Godot `main/performance.cpp` | Separate process/physics/navigation time, objects/cached resources/orphans, rendering calls and allocator-backed memory | Report active/cached/pooled resources separately; counts are not memory bytes | MIT; source inspected |
| Nez `Nez.Portable/Utils/Collections/Pool.cs` | Obtain/release/reset contract, null owner references on reset; generic queue is not an admission cap | Preserve D ownership and finite pools; do not copy this uncapped pool or its apparent `TrimCache` comparison issue | MIT; source inspected |
| HaxeFlixel `flixel/util/FlxPool.hx` | Accessible count distinct from backing array, duplicate-return guard, optional creation tracking | Distinguish pooled/active counters; no unnecessary replacement pool framework | MIT; source inspected |
| Box2D `include/box2d/types.h` | `b2Profile` phases separate from `b2Counters` simulation size/tree/contact counts | Same separation for queries/navigation; modern counters are not assumed present in Planck | MIT; source inspected; Planck preserved |
| Effekseer renderer `EffekseerRenderer.Renderer.h` | Explicit draw-call/vertex counters and resets | Matched requested/admitted effects plus CPU submission/call counts; do not infer GPU memory | MIT; source inspected; no new integration |

Recast remains supplementary. Performance decisions must cite actual F measurements and focused Bazisaz regressions when completed; this table alone does not establish an optimization or licence to weaken correctness.

F implementation disposition (F1/F2/F3 source checkpoints0e07100/fb34c7a/2c0ee3b): existing profiler extended with32×256 bounded distributions/stop, separate resource estimates/counts and compact official Lab projection. Independent implementation only; no new runtime dependency or upstream code copy. Focused F profile/resource/Lab tests pass; source integration/final CI is tracked in F STATUS. Matched raw baseline, targeted inclusive navigation attribution and paired profiler/projection measurements are in evidence/f/PERFORMANCE.md. Navigation budget remains unmet, D saturation debt retained, disabled-overhead<2% is unproven under variance. These sources informed bounded diagnostics/ownership, not an ECS rewrite, Planck replacement or unjustified pooling optimization. Pilot Phaser3.90.0 is a separate comparison-method dependency and does not change the engine adoption pin.

## Permanent strategic additions — Ludra and OpenGame (F supplement, 2026-12-11)

The original eight engines remain permanent references with their existing licence restrictions; Recast remains supplementary. Two agent-first projects now also belong to the permanent technical-adoption **and competitive-evaluation** program. They are not new runtime dependencies.

| Project | Exact reviewed revision / licence | Source-backed capability / competitive role | Bazisaz disposition |
|---|---|---|---|
| [Ludra](https://github.com/ersingvn/ludra) | [37eabcbe6c08af12ff4b5e0b4fd408caa7adb8fd](https://github.com/ersingvn/ludra/tree/37eabcbe6c08af12ff4b5e0b4fd408caa7adb8fd), MIT | core/src solve/fuzz/assertions/world/recording; CLI review/feedback/replay/inspect, readability and corresponding tests; agent skill/DESIGN. Direct agent-first engine competitor as well as technical reference. | F existing structured review/context/batch contracts mapped; full solver, seeded fuzzing, timing-window analysis, human replay→regression and snapshot/restore are high-priority M3 proposals only. No script/template/runtime adoption. |
| [OpenGame](https://github.com/leigest519/OpenGame) | [c9bea37786af524bf3bbe802f2b67d23816fa5c0](https://github.com/leigest519/OpenGame/tree/c9bea37786af524bf3bbe802f2b67d23816fa5c0), Apache-2.0; [paper2604.18394v1](https://arxiv.org/html/2604.18394v1) | agent-test template-skill/debug-skill actual pipeline; physics classifier, progressive custom prompt, skill loading/tests, provider asset synthesis; paper benchmark methodology separately classified. Workflow/agent-framework competitor. | Retain F progressive discovery and validated official transaction repairs; learned protocol/template evolution and synthesis are M3 candidates. No arbitrary shell/source edits, asset/provider or benchmark-score adoption. |

Full per-candidate **source files, current equivalent, actual gap, integration proposal, expected benefit, licensing/provenance, correctness/performance risks, verification and milestone**: [strategic review matrix](../milestones/evidence/f/STRATEGIC-UPSTREAM.md). Exact inspected-file hashes, executed-test boundary and paper hash: [source manifest](../milestones/evidence/f/strategic-upstream-sources.json). Selected Ludra53 tests and one tiny seeded work-bounded probe passed; CLI/browser/search-completeness tests only inspected. OpenGame module sources/general skill tests inspected, no execution claim; dedicated template/debug module test suites and full published150-task evaluator were not located in inspected paths.

Immediate F disposition is documentary consolidation, no source changes or checkpoint restart. Existing F stable diagnostic codes, official atomic batch dry-run/rollback, bounded selective observations and quick-start→focused guide→catalogue→recipe already cover directly useful patterns. A repair must reproduce/fix its target and pass relevant checks; upstream fewer-errors-is-verified semantics is insufficient. Search exhaustion is not proof of impossibility. Paper BH/VU/IA scores are neither enjoyment nor monetary savings.

Future full economic protocol includes **direct coding, Phaser, Bazisaz, Ludra and OpenGame**, equal briefs/model settings/assets/budgets where supported, explicit setup/tool differences and independent repetitions with quality/success alongside actual costs. F's completed three-method exploratory pilot is unchanged and remains a qualified partial result. MIT/Apache root licences do not clear assets, models, provider output or trademarks; no code/assets copied. No M3 implementation, second runtime, 3D, new dependencies or automatic merge.

## M3.0 / M3.A adoption — bounded asset and visual intelligence (2026-12-11)

Authorized471380a only for measurement foundations and visual/asset intelligence. Exact sources: Ludra37eabcbe6c08af12ff4b5e0b4fd408caa7adb8fd (MIT), OpenGamec9bea37786af524bf3bbe802f2b67d23816fa5c0 (Apache-2.0), paper2604.18394v1. [Inspected-file hashes](../milestones/evidence/m3a/upstream-sources.json); F strategic study/test boundary preserved, no broad survey/provider calls. Original eight engine references and supplementary Recast remain permanent.

| Source / actual implementation and tests | Existing Bazisaz / demonstrated gap | M3.A independent decision / expected benefit | Risks and verification |
|---|---|---|---|
| Ludra CLI inspect.ts and inspect.test.ts: bounded-purpose image/audio/model headers; SVG dimensions; model hints | Stock discovery gives dimensions/animation but no selective arbitrary approved embedded-ID metadata | assetIntelligence.ts: approved IDs, header limits before decode, dimensions/bytes/decoded verification, sampled palette/transparency, declared uses/animation, SHA/provenance; no model/3D/SVG parsing. Avoid binary context dumps. | Media signatures do not prove full audio validity; image decode verified for metadata/palette. Bounds, malformed/oversize/type/path/URL/SVG rejection, original-proof tamper tests, stock identity and bitmap closures. Metadata/bytes are not licence clearance or measured token/cost gains. |
| Ludra direction.ts/variety.ts/review.ts/readability.ts, direction/variety/readability tests and DESIGN.md: game.md palette/identity, repeated tiles/hue similarity, frame/without/again visibility probes | Existing image/shape/animation/background/tile/UI/feedback sufficient; F pilot used0 assets and mostly plain shapes. No original-art official agent workflow, compact direction or focused declaration notes. | Strict vector-v1 geometry rasterized offline to PNG, editable coherent packs, optional advisory meta.artDirection, original-lantern recipe, existing frameBy/animation, low-contrast static chart texture. quality.visual-* notes and explicit representative Lab frames. No automatic palette enforcement, beauty score, full hidden-entity pixel analysis or contact-sheet subsystem. | Safe JSON fields/nodes/points/pixels/pack/project limits; no scripts/events/URLs/raw SVG. Exact game/pull declarations + matched input/state equality, palette exceptions valid, bounded notes, responsive/export checks and human comparison pending actual feedback. |
| OpenGame generate-assets.ts/types, assetModelRouter.ts, backgroundRemoval.ts and asset_protocol.md: style_anchor,2 concurrent tasks, provider-backed image/background/animation/tiles, frame extraction/background removal | Local asset library/atlas imports and declarative visuals exist; no paid generative pipeline. Reusable original cohesive art can be achieved locally. | Adopt workflow idea (decide style→consistent assets→inspect→compose→verify), independently implement finite original vector packs; reject provider/dependency/asset-demo adoption now. No copied source/assets; no model/asset generation services invoked. | Root Apache not asset/model/provider rights. Original-author declarations plus hashes, unknown imports remain unknown; inspect sourceInfo/attribution, preflight import media and close owned resources. OpenGame module/provider tests not independently executed and paper benchmark not reproduced. |
| OpenGame custom.md progressive API/targeted-file/manual sequence; existing eight engine ownership/layout/pooling concepts | F compact guides, structured errors and batches already accepted | Extend targeted read_guide/catalogue/recipe paths and shared AgentApi/MCP/CLI/editor; one small measurement manifest with actual/null metrics and separately qualified elapsed/setup/authoring/testing. No new authoring framework/runtime. | Official tool/rollback/undo/CLI/recipe tests; actual response bytes and one clean-context trial, no inferred tokens/$/winner. Existing resource ownership/reserved regions/Planck/Pixi preserved; no performance-debt rewrite. |

Status is implemented/focused-tested on M3.A branch, not merged or human-validated; exact commits/full CI/export/trial receipts: [M3A STATUS](../milestones/evidence/m3a/STATUS.md). MIT/Apache source inspiration only; no code/assets adapted, so no new dependency notices claimed. Every future copied asset/code needs its own provenance/licence/attribution review. New original consistency proof does not establish legal ownership; legacy trimmed stock name checks remain explicitly weaker. Canvas PNG serialization can vary by browser, a documented authoring proof limitation. No M3.B–F, solver/fuzz/restore, paid calls, model training, 3D or renderer replacement. Future full benchmark retains Canvas/Phaser/Ludra/OpenGame/Bazisaz; small F pilot unchanged.

## M3.B — Ludra and OpenGame design/repair knowledge (2026-12-11)

Pinned clones inspected at the same revisions: Ludra 37eabcbe6c08af12ff4b5e0b4fd408caa7adb8fd (MIT), OpenGame
c9bea37786af524bf3bbe802f2b67d23816fa5c0 (Apache-2.0). No code or text was copied; ideas were re-expressed for
Bazisaz's declarative format. Hashes are sha256 of the inspected files.

| Source file | What it teaches | Bazisaz decision (M3.B) | Verification |
|---|---|---|---|
| Ludra plugins/ludra/skills/make-2d-platformer-games/DESIGN.md (be8e6578…) and SKILL.md (b6d42863…) | teach → test → twist, fairness (reaction windows, completable without deaths), visual hierarchy, a pre-handoff checklist, human marks separate from automated checks | docs/agents/game-design.md (introduce → practise → vary → combine → master), five compact genre skills (docs/agents/genres/), advisory `design_review` that separates facts/intent/heuristics/human questions | m3b-design.smoke (13 checks); B5 redesign |
| Ludra template game.md files | a short per-game design document | optional bounded `meta.design` plan, saved with `design_review {plan, save}`; never executed | m3b-design.smoke |
| OpenGame template-skill README (63b3aa32…): collector → classifier (physics regime) → extractor → abstractor → merger, meta template M0 | starting structure chosen by physics/input/objective | `suggest_structure` over docs/agents/structures.json (5 structures, deterministic, ≤2 matches, copies nothing); no LLM classifier, no extracted templates | m3b-design.smoke |
| OpenGame debug-skill seed-protocol/protocol.json (088da922…), docs/debug_protocol.md (ba5a2ff3…) | repair records with signature {stage, errorCode, messagePattern}, root cause, fix | docs/agents/repairs.json + server/repairs.mjs: bounded records, statuses proposed/experimental/verified/deprecated/incompatible, retrieval by message/code/path/block/symptom | m3b-repairs.smoke (16 checks) |
| OpenGame debug-loop.ts (87840396…) lines 266–267: verified when `errors.length` decreased | — | **Rejected.** Verified only if the failure reproduced, its signature no longer matches and the project has no problem left; a test shows a 2→1 partial repair is not verified | m3b-repairs.smoke |
| OpenGame evolution of protocols from agent sessions | self-extending knowledge | bounded proposals only (`known_repairs {propose}` → REPAIR-PROPOSALS.repairs, ≤32, always "proposed"); promotion is a reviewed pull request with a fixture; no self-modification | m3b-repairs.smoke |

Not adopted: arbitrary scripts or generated code, LLM-in-the-loop classification, provider-backed assets, automatic
application of repairs, unreviewed persistent instructions.

## M3.C targeted references (2026-12-12)

| Source | Files | Decision |
|---|---|---|
| Ludra 37eabcbe (MIT) | `packages/core/src/recording.ts`, `packages/cli/src/commands/replay.ts`, `packages/cli/src/recordings.ts`, `packages/cli/src/commands/feedback.ts`, `packages/core/src/world.ts` | **Adopted as ideas, re-implemented:** frame-indexed inputs, periodic state hashes, the divergence interval, "changed project ≠ divergence", short mark kinds. **Not adopted:** scripts, solver/fuzzer, restore. |
| OpenGame c9bea377 (Apache-2.0) | debug-skill repair protocol (F/M3.B records) | **Rejected:** "fewer errors = fixed". A regression proposal passes only on its own assertions and stays `proposed` until a person promotes it. |
| Box2D 4f5245d9 (MIT) | `src/contact.c` (determinism notes), `src/recording.h`, `src/replay.c`, `src/physics_world.c` | Same-build and creation-order contract; full-precision hashing is noted against our 1e-3 rounding. Planck is not replaced. |
| Phaser b7a2fd61, Godot 5ba7e0ac (MIT) | `src/physics/arcade/World.js` (`fixedStep`), `core/core_bind.cpp` (`physics_ticks_per_second`) | Fixed gameplay step separate from rendering. This was already our design. |

Details: `docs/milestones/evidence/m3c/UPSTREAM.md`. Nothing copied.

## M3.D scoped adoption (2026-12-12)

Authorization f1cbb32: independent bounded actual-player prefix exploration and replayed witnesses; see `docs/milestones/evidence/m3d/UPSTREAM.md` for exact Ludra37eabcbe/OpenGamec9bea377 source hashes, tests inspected, licences, conceptual influence and rejected state-merging/restore/universal-softlock claims. No copied source/assets/services/dependencies. M3.E/F and full restore remain proposed only. Prior eight engine records/Recast/debts retained.

### M3.E focused review checkpoint (in progress)

- Ludra MIT `37eabcbe6c08af12ff4b5e0b4fd408caa7adb8fd`: inspected `packages/cli/src/commands/review.ts`, `readability.ts`, `packages/cli/test/review-fair.test.ts`. Conceptually adapt bounded evidence and explicit unobserved frames. Its with/without/again rendered-pixel technique and eye-calibrated thresholds are deferred pending Bazisaz-specific equivalence and validation; no code or assets copied, no claim of human perception. Current Bazisaz implementation exposes only frame-associated Lab PNG and heuristic projected-box candidates; see `docs/milestones/evidence/m3e/AUDIT.md`.
- OpenGame Apache-2.0 `c9bea37786af524bf3bbe802f2b67d23816fa5c0`: inspected `agent-test/debug-skill/src/debug-loop.ts`, `validator.ts`, `runner.ts`, and `integration-tests/terminal-bench/terminal-bench.test.ts`. Conceptually adapt bounded diagnosis→repair→retest with explicit evidence; do not adopt arbitrary project command execution or automated unreviewed knowledge promotion. No copied code/assets, external inference or model use. Targeted upstream tests were inspected, not executed; their scores do not establish human enjoyment or cost savings. Asset licenses remain separate from code licenses.
