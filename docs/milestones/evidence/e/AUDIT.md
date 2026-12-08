# E0 baseline audit

Baseline engine main `b18b9a2d513c11219391b21cb5775b846f6608cc`; playtests main `160baa0`. E branches: `codex/e-touch-collision-playtest` and `codex/e-playtests`. Engine D merge commits7e6b3f9/486f82c and D human acceptance are verified. No runtime difference from reviewed D-Final e5f43e5; reuse its valid full-CI and resource evidence rather than repeating D workloads.

## Recovered authoring evidence

Original BLINKSTRIKE `08-ENGINE-EVALUATION.md` and `09-FINAL-EVALUATION.md` identify tap assistance, line/swept queries, untestable mobile gestures, invisible per-object values, misleading ran:false history and the128-image observation budget. Their original statements about missing VFX are historical: D resolved those. Ember Blink's `evidence/d/independent-agent/log.md` used an invisible spawned marker to access tap position and a timer+per-object cut flag for dash hits. D-Final `independent-trial/report.md` found accepted malformed string touch references, TTY friction and slow tool initialization. These are E's concrete authoring cases, not a reason to reopen accepted visuals/audio.

## Current capabilities and decisions

| Area | Baseline implementation | E disposition |
|---|---|---|
| Exact object taps | tapObject reverses matching entity order and tests boxOf in the object's transformed space. Several rules may react; exact overlapping behavior must remain compatible. | Preserve default; opt-in padding/nearest policy. |
| Hit areas | Physical collision uses hitboxInset/contact geometry. No independent finger-sized area. | New touch-only CSS-pixel padding/minimum size; no collider/navigation changes. |
| Pointer coordinates | toScreen maps CSS canvas rectangle→design view; inSpaceOf uses world/HUD.toLocal, preserving D shake/punch projection. lastTap exists, spawn at tap exists; Amount/formula/glide cannot read it. | Expose bounded pointer snapshot/amount/formula fields using these existing transforms. |
| Pointer lifecycle | Map keyed by pointerId, global move/up handlers, drag ownership and physics grabs exist. pointercancel uses onUp; no blur cancellation or lost-capture handler; no explicit active-pointer cap. | Fix cancellation/focus/ownership, bound active IDs and frame event queue. |
| Hold/drag/swipe | Runtime has held(tag), draggable, stick, followFinger, swipe and physics grab/sling. Swipes are direction strings; hold/release gameplay authoring is difficult. | Extend existing runtime lifecycle rather than replacing controllers. |
| Keyboard/gamepad | Keyboard/pad state is combined; controller profiles and button mappings already exist. | Reuse. Named input mapping is P2 and deferred unless a concrete E recipe cannot use the existing triggers. |
| Gates/pause | C gates intersect owner exceptions; applyGates masks inputs while preserving raw state; reading freeze has its own clock and input policy. Scene load clears pointers while heldOver prevents stale touches. | Preserve and test down-time grabs, cancellation, pause/read/scene transitions. |
| Movement | Ordinary non-physics behaviors, glide tween, explicit moveTo/teleport, attack lunge and Planck bodies have different contracts. Runtime subdivides to at most1/120s, caps ordinary wall-time advance. | Never turn all teleports into continuous paths; new sweep is opt-in. |
| Physics | Installed Planck1.5.1,120Hz fixed step, own body sync. Slings set bullet; fast externally driven still bodies may teleport above3000px/s. | Retain Planck and its body contacts. E's common query contract must state conservative AABB vs exact Planck shape semantics. |
| Spatial infrastructure | Contacts caches192-unit grids per space/group, tagged indexes, around/aroundIn; geometry and attack wallTag provide center line checks; B2 has private footprint-safe navigation sweeps. | Reuse Contacts candidates for public bounded queries, not full-scene scans or a new navigation system. |
| Overlap | touch records current UID pairs per rule and emits enter only; touching condition can poll. Destroyed/hidden pairs disappear at next evaluation. | Extend touch with opt-in stay/exit/interval; explicit sweep hit region independent of VFX. |
| Hit dedup | touch enter and per-object values are the author's only general controls. No dash/projectile-owned hit set. | Bounded run/attack-scoped dedup, cleared on end/remove/restart. Distinct rapid attacks remain separate. |
| Lab scheduling | Persistent manual clock, scheduled frame/key/tap events, restart/close, normalized recording v1; waiting doesn't advance simulation. | Preserve clock and old recordings; extend consistent pointer lifecycle/envelope. |
| Lab observation | Every observe renders/captures PNG. Cap128; limits32 entities/variables,4096 inputs,36000 total frames. Health/position/velocity and specific attack/nav states exist; custom values absent. | Separate bounded state/image budgets and selected fields; preserve frame/image association. |
| Rule diagnostics | runRule logs condition boolean as ran before actions; subrules and otherwise share legacy boolean. Trigger misses aren't distinct. | Structured evaluated/matched/condition/actions/otherwise/blocked status with bounded history and counters. |
| Gameplay diagnostics | Existing playtest marks hurt/stuck/quit, feedback/VFX/onboarding/encounter logs. Density/idle/hit attempts/input-rejection summaries incomplete. | Small E-specific summaries; general performance dashboard stays F. |
| Tooling/validation | Same official engine API backs CLI/MCP; generic checkRef returns early for primitive strings. | Fix relevant ref shapes with field paths; script mode reuses persistent lab, no TTY. |

## Reproduced, not inferred

`baseline.json` and `scripts/e/baseline.mjs` characterize the pre-E engine. Every actual game fixture first passed strict validation. Official CLI preflight opens editor/player before browser experiments.

- A12px object gliding from x20→600 in.01s crosses a20px wall at x150 with **zero touch events**, at15/30/60/120 manual-frame rates. This is a missing swept query/explicit movement capability, not a promise that old glide was physically wall-blocking.
- Pointer down→move→cancel emits **right swipe**. Expected cancellation: no successful gesture.
- Pointer down→window blur leaves **one held pointer**. Expected: no stale held input after focus loss.
- lastTap(250,300) still yields tap.x/tap.y formula0: pointer fields do not exist yet.
- A malformed string touch.a is accepted by strict validation with no errors.
- Official lab normalizeInputs rejects pointerDown. Existing exact keys/taps remain supported.

No new device latency/FPS or physical touch claim. The2000px/s projectile, lunge, multi-enemy, diagonal, initial-overlap, moving-target, tie-order, occlusion, piercing and repeated-attack experiments belong to E2 acceptance and are not claimed complete here. Fixed substeps can already prevent some particular discrete tunnelling cases; the new contract must not claim every old projectile failed.

Commands (sequential):

```sh
npm run build
node scripts/game.mjs preflight
node scripts/e/baseline.mjs docs/milestones/evidence/e/baseline.json
```

The baseline script intentionally asserts old limitations and is not included in the future acceptance suite. Preserve its evidence rather than rerunning it against changed semantics.
