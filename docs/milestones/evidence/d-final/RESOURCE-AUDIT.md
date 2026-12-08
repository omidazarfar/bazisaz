# D-Final shared-resource and lifecycle audit

Runtime source: group 2 99dc55ad4074a6e7c3d3cf609057638715b1e228 plus group 3 a47f65e3b85a88f41cb76c87317c0faf5e180f98. This is an ownership audit, not a claim that all heap growth is resolved.

| Path inspected | Ownership and result |
|---|---|
| `Game` scene load, entity removal, redraw, refresh and destroy | Scene owns source visuals. `vfx.forget` precedes full redraw/destruction. Redraw releases shared graphics ghosts while preserving a still-live independent warning. Scene clear removes effects, warning reservations, trails, ghosts, pending and deferred moments. |
| Image/frame replacement | Sprite ghosts capture their frame texture; later source frame changes do not mutate that captured reference. Texture and TextureSource validity are checked at admission and drawing. Invalid resources release the ghost. No ghost destroys a shared resource. |
| GraphicsContext replacement and bar redraw | Graphics ghosts intentionally share in-place source drawing; a changing bar can therefore change its ghost. Full source redraw forgets ghosts before destroying the old context. Invalid/destroyed contexts are rejected. Tile-editor redraw follows the same order. |
| VFX piece pool | Sprite views reset colour, rotation, alpha, blend, scale and texture on reuse. Piece capacity follows the active budget; views are reused, not per-effect textures. |
| Shape pool | Release clears instance/part references. Contexts belong to pooled Graphics and are destroyed when that owned pool is destroyed. No shared entity drawing is destroyed here. |
| Ghost pools | Sprite and Graphics pools share one total cap64. Release substitutes EMPTY texture/context and clears owner/instance/source references. Priority is respected for per-owner/global eviction. Destroyed views are not reused. |
| Trail pool | Fixed48 samples per trail, bounded trail count. Missing feed or hidden/removed owner detaches immediately; stored samples fade. Reactivation discards old samples and starts a fresh chain. Teleport breaks the path. |
| Warning reserve | Shared32 active/pool capacity, independent of decorative shape/instance budgets. Source/target/owner references clear on release. Encounter refreshes coalesce by owner. Missing refresh cancels the marker. Extra requests count as unrepresented. |
| Pending and event queues | Pending96, event moments96, explicit records96. Sequence run UID cancels its pending/automatic moments without cancelling another run with the same stable owner label. Completed immediate host effects finish their existing bounded lifecycle. |
| Editor `VfxPanel` | Preview owns its generated drawings and destroys contexts explicitly. Entity afterimage rules do not apply to this owned preview tree. |
| Audio clock | A module-level read callback formerly held a Game after teardown. Clock installation now returns identity-aware cleanup; cleanup resets the captured callback even if an offline/newer clock owns the active slot. Game releases it on scene replacement and destroy. Dedicated focused probe reproduced before and passes after. Heap effect is measured separately. |

Tests: `scripts/vfx-final.smoke.mjs` includes destroyed context/texture, priority, combined pool, run cancellation, missing feed and clock cleanup probes. Group2-before.txt records eight failures against bd17dfc. Browser VFX includes redraw/scene/teardown scenarios. The C reading suite checks owned text/graphics cleanup. A true-idle sample requires six VFX active counts and warnings to be zero. Deliberately retaining a destroyed Game is distinguished from dropping that reference in the probe.

No new runtime dependency or upstream code was copied. The exact upstream pool-reset and trail references are recorded in the research document. Remaining real-device and GPU-byte memory measurements are outside this container's evidence.

## Retained-object follow-up

The heap probe initially retained its own readiness JSHandle (DevTools console root). Explicit boolean readiness plus disposal removes this instrumentation retainer. With that corrected, the released Game was still held by a Window event listener's captured `game` in player/main.ts. The pagehide hook now looks up window.__game when dispatched; editor Preview cleanup deletes its matching global reference. In the same120-request preflight, held destroyed Game has Game1/VfxSystem1/Graphics54/GraphicsContext2/Text2; after dropping the held reference the corrected player has all five counts0. Before the pagehide correction, Game1 and those resources remained through the event-listener root. These preflights are not performance measurements and ran while other tests were active. Extracted constructor counts and shortest strong-root paths are preserved in retainer-before-pagehook.json and retainer-after-pagehook.json. Matched final-source workloads and the long rendered soak are separate evidence still to collect.
