# Collision and swept gameplay (Increment E)

Rendering never damages anything. Existing `place`/teleport and unswept `glide` retain their old contracts. For a fast non-Planck actor, opt in:

```json
{"type":"glide","target":{"by":"id","id":"hero"},"x":{"pointer":"x"},"y":{"pointer":"y"},"seconds":0.12,"sweep":{"blockTag":"wall","hitTag":"enemy","pierce":true,"onHit":"strike"}}
```

A scene rule with `when: {"type":"called","name":"strike"}` receives the moving actor as `first`, the detected target as `second`. Use an explicit `damage` action on `second`. `{"hit":"x"}`, `{"hit":"fraction"}` or formula `hit.normalX` reads its immutable contact snapshot. Fields: x/y (contact world units), normalX/Y, distance (world units), fraction (0–1 along **that simulation substep**), initialOverlap (0/1), instance (numeric runtime identity). Values outside a callback are zero. Old declared dotted game variables retain formula precedence.

`sweep` is also available on `mover` (once per projectile lifetime) and `attack` (once per active attack turn). It does not alter slots, locked aim, warning ownership or recovery. A blocking sweep clips the attack warning to the same conservative stopping geometry. `wallTag` still governs line-of-sight eligibility; it is separate from movement blocking.

For a beam/sword query without movement:

```json
{"type":"cast","target":{"by":"id","id":"hero"},"x":420,"y":300,"shape":"point","sweep":{"hitTag":"enemy","pierce":true,"onHit":"strike"}}
```

`cast.x/y` is the world endpoint **center**, shape `point` is a line from the actor center; default `box` sweeps the actor's collision bounds. `glide.x/y` retains its existing **top-left destination**. To center a hero on a tap, subtract half its dimensions. Queries create no effects or damage by themselves. Physical bodies can be query targets; a cast can originate from one.

## Policies and limits

- `blockTag`: stop at first wall. `hitTag`: eligible targets. `pierce:false` (default) stops at the first target; true reports crossed targets until a blocking wall. A wall wins an equal-fraction tie, so targets at/behind it are excluded.
- `once:true` (default): at most one admitted onHit callback per target per motion/attack/projectile, bounded to64 numeric identities. Queue-full or missing-function rejection does not consume that reservation. An admitted callback later cancelled because a participant is hidden/removed or the scene resets remains consumed until that motion ends; it does not promise successful damage. Without onHit, the reservation records geometry only. Independent rapid casts/glides/attack turns get separate ownership. Explicit `once:false` permits repeated substep hits; use overlap intervals for periodic damage.
- `onHit` and `onBlock` name scene called rules. `onBlock` means any stopping hit, including a non-piercing target. It is a separate stop event: if both callbacks apply, do not put duplicate damage in onBlock unless two actions are intended. A misspelt function is reported in swept diagnostics. There is no implicit damage.
- `skin`:0–8 world units, default0.25 separation. `initial:"hit"` (default) reports fraction0, normal0 if strictly inside; `"ignore"` allows escape from the initially overlapping collider. Boundary movement away/parallel does not block.
- `mask`:0–65535 matches object `queryLayer` bits (default1). `ignoreTags`: up to16 groups. Query filters are independent of Planck physical filtering. `querySensor:true` objects are included for hit targets, excluded for blockers by default; `includeSensors` overrides. Hidden/destroyed/downed targets are excluded. World and fixed/HUD spaces are separate.
- `maxHits`:1–64, default64; bounded/truncated diagnostics are explicit. Cast length≤8192 world units; split longer paths. Pending callbacks≤128, recent diagnostics≤32. Missing callbacks/invalid queries increment diagnostic counters.
- Callbacks drain after movement and before ordinary rules. A cast/glide initiated later in the substep dispatches on the next substep. If its actor or target disappears/becomes hidden first, its callback is discarded. Actual scene reset, restart and teardown clear ownership and pending calls, including a batch already being dispatched. Declarative goToScene/restartScene requests retain existing end-of-step transition timing: the current old-scene batch may finish before the reset commits. Callback-generated casts are queued for the next dispatch, never recursively drained.

**Geometry limitation:** independent analytic swept AABB, conservative for rotated/round/terrain shapes; no exact polygon, rotation sweep or moving-target relative time-of-impact. Target bounds use their pose at query time; a fast target crossing between poses may be missed. Do not promise continuous collision between two moving bodies from this API. Existing body collision behavior remains intact.

For native Planck bodies use `physics.bullet:true` and physical velocity (`push`), not `mover` or swept glide. Planck1.5.1 retains its120Hz integration/physical shapes. Swept movement with a physics actor is rejected; explicit cast queries remain available. No Planck replacement or modern Box2D world shape-cast API is assumed.

## Overlap lifecycle

Existing `touch` keeps its default first-contact behavior. Opt into `phase:"enter"`, `"stay"` or `"exit"`. Stay fires immediately on contact, then each simulation substep or at `every` seconds (0<every≤60). Re-entering starts a new interval. Exit fires when separated, hidden or removed; an absent participant is not an actionable entity. Numeric `overlap.firstInstance`/`overlap.secondInstance` remain available in formulas. Pair memory is per rule/custom owner and capped at1024; weak ownership and numeric records avoid retaining destroyed entities. Scene changes clear it. Sequence/tutorial waits use these same triggers.

Internal point/radius/AABB/segment/ray/sweep primitives reuse the Contacts grid. They are engine infrastructure, not an unrestricted JavaScript authoring interface. Declarative nearest tap and explicit cast cover E recipes; no general query DSL was added.


## Assisted directional strike

In a `tapObject` rule selecting tag enemy with assist32, cast from the hero to `x:{"formula":"first.x+first.width/2"}, y:{"formula":"first.y+first.height/2"}`. The selected enemy is `first` in that tap context; the later cast callback receives hero as `first` and actual contacted target as `second`. Add blockTag wall and hitTag enemy to keep the attack bounded by the requested segment/wall. A target selection is not a hit confirmation. For nearby interactions use the same selected first without a cast. For a targeted projectile, a short swept glide to those formulas is sufficient; no auto-combat abstraction is needed.

## Admission, diagnostics and final pose

Geometry is independent of callback capacity: a blocker still stops movement if its onBlock notification cannot enter the128-call queue. There is no automatic replay of a rejected past path; an unconsumed reservation permits a later eligible geometric query to retry. Recent records distinguish geometric `hit` (callback admitted/rejected/none), `deduplicated`, `callback-rejected`, `callback-executed` and `callback-dropped`; counters distinguish attempts, admittedCallbacks, callbacks/hitCallbacks/blockCallbacks, rejectedCallbacks and skippedCallbacks. Result truncation and the64-identity budget remain explicit. Drops never activate hidden or removed participants.

Only opted-in swept mover/attack actors defer streak/afterimage sampling, animation selection, movement direction and lastX/lastY until after wall clipping. Their contact snapshots still describe the geometric contact (before skin), while the actor stops with skin separation. Unswept actors retain legacy timing. Glide runs in the existing later effects phase: its consumers can observe that already-clipped pose on the next step; this bounded timing difference does not sample a position beyond the wall.
