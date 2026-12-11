# Touch targets and pointer positions

Use existing tap/keyboard/gamepad/controller blocks. These additions are opt-in. Coordinates and gestures are data, never JavaScript. MCP `read_guide "input"`; every field is in the catalogue.

## Forgiving targets

On an object, `"touch": {}` gives a minimum44 CSS-pixel target. Optional `padding`0–64 CSS pixels per side, `minSize`0–128, `priority`−100–100, `enabled:false`. CSS pixels mean actual browser screen layout pixels, independent of DPR. Render size, physical collision, damage region and navigation footprint stay unchanged. Old objects retain their exact hit boxes. Input boxes are axis-aligned, as existing object tapping is.

```json
{"type":"tapObject","target":{"by":"tag","tag":"enemy"},"assist":32}
```

This selects at most one eligible enemy within32 CSS pixels of the visible box. Selection has three tiers: genuine geometric hits first in existing reverse visual/entity order (priority cannot override these); then eligible padded hits; then bounded nearest assistance only on a miss. Padded and assisted tiers sort by explicit touch priority, shortest CSS-pixel distance to the geometric box, then reverse visual/entity order. Padding cannot steal another eligible object’s geometric hit. Exact overlapping-rule behavior stays compatible. Hidden, destroyed, touch-disabled and gate-blocked targets cannot be assisted. A HUD button under the finger consumes world padding/assistance. Use a tag reference's `where` for gameplay eligibility; random references are incompatible with assistance. Maximum assist128; absent/0 means no nearest assistance (object padding still applies). Assistance does not perform an action by itself: write the action in `then`, where the selected object is `first`.

## Move toward the tap without spawning an invisible marker

A background tap rule can use:

```json
{"type":"glide","target":{"by":"id","id":"hero"},"x":{"formula":"tap.x - 20"},"y":{"formula":"tap.y - 20"},"seconds":0.12}
```

A background tap has no `first`; use the hero's known half-size (or a declared value) when centering it. For example, a40×40 hero uses `tap.x - 20` and `tap.y - 20`. Coordinates are top-left positions for glide, not the hero's center. Normal glide keeps its existing non-swept contract; a visual slash does not create damage.

Pointer amounts: `{"pointer":"x"}`. Formulas: `pointer.x`, `pointer.y`, `tap.x`, `tap.y`. Fields:

| Fields | Meaning |
|---|---|
| x/y | Event point in design-world units, using the current camera including shake/punch |
| screenX/screenY | Event point in design-screen units, not CSS/page pixels |
| pressX/pressY | World point captured at initial press |
| pressScreenX/pressScreenY | Initial press in design-screen units |
| dx/dy | World displacement from that press; camera movement can contribute |
| screenDx/screenDy | Design-screen finger displacement, independent of camera movement |
| duration | Unscaled input-clock seconds since press (includes ordinary pause); not game-time charge accumulation |
| id | Pointer identifier |

A rule's input snapshot survives a wait without being overwritten by another finger. Outside an input context, these read the latest snapshot; initially and after scene/restart they are0. Tap fields outside an input context read the last tap. Such fallback is0 while tap-gated or reading-frozen. A pre-existing game variable named `tap.x`/`pointer.x` keeps precedence in formulas; explicit pointer amounts are unambiguous.

## Charge, release and cancel

```json
{"type":"pointer","phase":"up","target":{"by":"id","id":"chargeButton"}}
```

Phases: down, move, up, cancel. Optional target captures one eligible instance on down and keeps it through movement outside the canvas; release cannot switch to another instance. It must still be alive, visible, touch-enabled and eligible. The target becomes `first`. Without a target, fingers beginning on controls are excluded. Use `pointer.duration` for physical hold length or a gameplay timer for charge that should pause with the game. Existing `holding` repeats while a finger is down; existing `swipe` reports completed directional swipes. `draggable` moves an object using the same lifecycle.

Cancel is separate from up. It never completes a swipe, releases an ability or launches a sling. It cannot undo a tap action already executed on down in an earlier simulation step. Focus loss, native pointer cancellation and lost capture clear held input; normal post-up capture loss does not retract the completed tap. One finger owns a draggable/physical grab. Another finger can hold a control or tap independently.

C tutorial gates retain owner intersection. Reading freeze consumes gameplay events without replay; ordinary pause keeps legacy tap buttons active and does not execute pointer gameplay rules. Scene/restart/destroy clear event ownership. At most10 concurrent pointers,128 queued lifecycle events and512 active rule/instance capture tables; overflow is counted, never an unlimited input history. The Lab's gesture scheduling/observation extensions are documented separately as they land. Synthetic browser tests do not establish physical-device latency or comfort.

A target captured by a new scene `pointer` rule owns that finger until release/cancel: its drag does not also drive the virtual stick or become a generic swipe. Legacy tapObject/swipe behavior remains compatible. This ownership also prevents generic background taps from consuming that control press.

Capture belongs to one down→up/cancel lifecycle, not permanently to its pointer ID. Up/cancel releases that owner even when gated; a later down using the same ID starts fresh, including a miss in the same simulation batch. Ordinary captured drags can still release outside the original target. Focus/scene/restart/destroy cleanup and tutorial gate intersections remain in force.

### Moving fixed HUD objects (F)

`moveTo` and `glide` keep their compatible default `space:"runtime"`: world objects use world units; fixed objects use the current logical HUD/view units. These are not CSS pixels. Pointer world/screen formulas remain in their documented runtime spaces; do not add a responsive offset to them again.

For a fixed button moving to a declared design slot, opt into `space:"design"`:

```json
{"type":"moveTo","target":{"by":"id","id":"button"},"x":600,"y":1100,"space":"design"}
```

This applies the same explicit anchor/containing fixed panel/third-shift rule as initial layout. World objects are unchanged. Repeating the action does not accumulate offsets. A design-space glide resolves its destination against the current viewport; a completed unblocked glide keeps that design anchor on later resize. Swept blocking retains the clipped runtime position. Runtime moves persist across resize rather than restoring the original declaration. Scene restart reconstructs declared placement. Property tweens of x/y are runtime operations; the untouched axis retains its anchor. A move of a panel does not move unrelated children: containment chooses responsive offsets, not transform parenting.

Achievement notifications use a finite FIFO of eight pending notices plus one active notice. New notices beyond capacity are dropped, while achievements remain saved. Display labels are capped at160 code points/two lines; notices expire after10 runtime-age seconds (including pause/reading frames; the visible display timer only advances while shown and unpaused) and display for2.6 visible seconds. Placement tries stable top/bottom/centre/side slots while avoiding existing C control/HUD regions, tutorial cards/buttons and active essential VFX warning extents. If none fits, the notice waits or hides until expiry. Reading freeze and ordinary pause hide the notice; reduced motion uses a stationary opaque notice. This is conservative best-effort placement, not a general UI layout engine. `readNotifications()` reports queue, overflow, expiry and placement without exposing Pixi objects.
