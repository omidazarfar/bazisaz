# Visual effects: hits, slashes, trails, impacts (milestone 2, D)

How to make a Bazisaz game *feel* good to look at, with data only: no code, no images to draw. Read this before you
add effects (MCP: `read_guide "vfx"`); the tested pieces are the `vfx-*` recipes (`read_guide "vfx-dash-trail"` and so on).

## The three tools

1. **The `vfx` action** plays a one-shot effect: a library preset or one of the game's own effects.
   `{"type": "vfx", "effect": "slash", "at": "first", "toward": "second"}`.
   - `at`: the object (its centre; `place`: `contact` = the point of its edge nearest `toward`/`from`, `top`,
     `bottom`). No `at`: the point `x`, `y` of the world.
   - Direction (sparks, slashes): `toward`, else `from` (away from it: an impact facing away from the attacker),
     else `angle` (degrees, 0 right, 90 down), else the way `at` moves, else the way it faces.
   - `color` recolours ("main"), `scale` sizes (a fixed number from 0.2 to 4, not a formula; the editor's slider goes 0.25–3), `style` picks a variant, `follow` keeps rings, slashes and
     glows on a moving object.
   - Started by a sequence step it belongs to that sequence and goes when the sequence stops or restarts, unless
     `outlive: true`.
2. **The `streak` behavior**: a continuous ribbon of light behind a moving object, narrowing and fading.
   `{"type": "streak", "color": "#7fe7ff", "endColor": "#2a6cff", "width": 18, "seconds": 0.25, "when": "moving"}`.
   `when`: `always`, `moving`, `fast` (above `speed`), `dashing` (while a dash behavior dashes).
3. **The `afterimage` behavior**: fading copies of the object behind it.
   `{"type": "afterimage", "every": 0.04, "fade": 0.25, "count": 6, "color": "#7fe7ff", "alpha": 0.5, "when": "dashing"}`.

All three are **visual only**: nothing touches them, no rule sees them, they change no value. A slash is never the
attack's hit area; keep its size near the real reach so it never promises more than the attack does.

## The library (20 presets)

`effects` (MCP) or `node scripts/game.mjs effects [name] [--style neon]` lists each with its use, look, length,
cost, intensity, priority and limits. In short:

| Preset | For | Cost | Priority |
|---|---|---|---|
| `hit` | a light hit (every swing, every bullet on an enemy) | low | normal |
| `hitHeavy` | a heavy blow, the last hit of a combo (0.06 s hit-stop, light shake) | medium | normal |
| `hitCritical` | a rare critical (rings, stars, soft screen tint, "CRIT!") | high | normal |
| `defeat` | an enemy destroyed (give its colour) | medium | normal |
| `damage` | the player hurt (red flash, tint, shake) | medium | **critical** |
| `block` | a blow blocked or parried | low | normal |
| `dash` | a dash beginning (pair with `streak`/`afterimage`) | low | cosmetic |
| `blink` | a teleport: a beam from `at` to `toward` | low | normal |
| `impact` | a projectile hitting (give `from` the projectile) | low | normal |
| `ability` | an ability switched on (slow: it reads as charging) | medium | normal |
| `powerUp` | a power-up taken | medium | normal |
| `reward` | a coin or gem collected | low | cosmetic |
| `combo` | a combo step (for milestones that grow, one rule per milestone, each with a bigger fixed `scale`) | low | cosmetic |
| `warning` | a big attack about to land | low | **critical** |
| `bigImpact` | a slam, a landing boss, a bomb (rare) | high | normal |
| `dust` | a landing, a skid | low | cosmetic |
| `slash` | a sword or claw swing | low | normal |
| `slashHeavy` | a heavy or finishing swing | medium | normal |
| `shockwave` | a wave going out (no picture bending: cheap) | low | normal |
| `spark` | the smallest feedback | low | cosmetic |

**Styles** (`meta.vfx` for the whole game, or `style` on one action): `clean` (default), `neon` (more light),
`retro` and `pixel` (square pieces, polygon rings, plain blending), `minimal` (half the pieces, no glow, no text,
no screen tint), `fantasy` (stars, softer colours). A style changes looks only, never timing or meaning.

`meta.vfx` also makes the engine's own moments (hit, damage, defeat, dash, collect, attack, land, victory) play the
matching preset in that style. Without `meta.vfx`, no automatic D effects are added. D-Final still applies shared full-screen flash limits and reduced-motion safeguards to legacy actions.

## Your own effects: `effects`

The game's `effects` list names effects once; any `vfx` action uses them by id.

```json
"effects": [
  { "id": "playerHit", "preset": "hitHeavy", "color": "#ffd54a", "scale": 1.2, "about": "the hero's sword landing" },
  { "id": "bossSlam", "preset": "bigImpact", "style": "neon", "priority": "critical" },
  { "id": "gemGet", "preset": "reward", "parts": [{ "kind": "sound", "sound": "pickup" }] },
  { "id": "bolt", "color": "#7fe7ff", "parts": [
    { "kind": "glow", "seconds": 0.2, "radius": { "from": 30, "to": 70, "ease": "out" }, "color": "main", "alpha": { "from": 0.8, "to": 0 }, "blend": "add" },
    { "kind": "sparks", "count": [10, 14], "life": [0.2, 0.35], "speed": [300, 520], "spread": 40, "size": { "from": 5, "to": 0 }, "speedCurve": { "from": 1, "to": 0.2 }, "color": { "from": "light", "to": "main" }, "shape": "spark", "blend": "add" }
  ] }
]
```

MCP: `set_effect` adds, replaces or removes one (`{"effect": {...}}` or `{"remove": "<id>"}`);
`effects {"name": "hitHeavy"}` prints a preset's parts to copy and change. An id may not be a preset's name.

**Parts** (at most 12; timed parts last at most 3 s and may wait up to 2 s; delayed particle emission plus particle life can span 8 s):
`ring` (radius, width, `fill`, `sides` 3–12 for a polygon), `slash` (radius, `arc` degrees, width, `edge`, `sweep`,
`turn`, `flip`, optional `sweepSeconds` for a fast entrance and `taper` for pointed ends), `sparks` (count, `seconds` + `rate` to spread them, life, speed, spread, size, `speedCurve`,
alpha, colour, `spin`, `gravity`, shape dot/spark/square/star/ring, `offset`), `glow`, `beam` (to `toward`),
`ghost` (one afterimage), `shake`, `hitstop`, `flash` (the object), `screen` (tint: at most 0.5 alpha, at most
about three a second), `punch` (zoom), `sound`, `text`.

**Curves**: a number, a `[low, high]` random pick, or `{"from": .., "to": .., "mid": .., "ease": ..}` with eases
`linear`, `in`, `out`, `inOut`, `back`; each point may itself be a range. Colours: `"#rrggbb"`, `"main"` (the
effect's colour), `"light"`, `"dark"`, or `{"from": .., "to": ..}`. The `particles` behavior takes the same curves
in its `curves` field (size, alpha, speed, spin, color).

## Game feel: what to use where

- **Every action answered once, in proportion.** A light hit: `hit`. The last hit of a combo: `hitHeavy`. A rare
  crit: `hitCritical`. A kill: `defeat` in the enemy's colour. The player hurt: `damage`. Do not stack three presets
  on one moment.
- **No doubles under `meta.vfx`.** With a style set, the engine's own moments (a dash, a hit, a `destroy` feedback,
  damage) already play the library's effect (dash, hit, defeat, damage…). If a rule plays its own `vfx` of the same
  kind (that preset, or a game effect made from it) on the same object in one synchronous action execution, the deferred moment's effect gives way
  to it after successful admission (either order), so the explicit effect is the one seen; the lab counts it as `yielded`. Another kind (a slash
  on a kill) or another object: both play, layered.
- **Direction sells it.** Give `toward` (the target) or `from` (the attacker) so sparks fly the way the blow went.
- **Hit-stop and shake are spices.** Keep them for heavy moments; on every hit they tire the player and slow the
  game clock (hit-stop freezes the world for its length).
- **Speed you can see.** A dash or blink: `streak` (and/or `afterimage`) with `when: "dashing"` or `"moving"`, plus
  `dash` at the start, or `blink` with `toward` for a teleport.
- **Telegraphs stay readable.** `warning` uses a separate reserve of 32 essential indicators. Do not cover a telegraph with cosmetic
  effects at the same place and time.
- **Fewer, clearer.** A ribbon on every spawned enemy, or a constant shake, turns into noise; the quality notes say so.
- **Reduced motion** (`meta.reducedMotion`): shake, punch and hit-stop are left out, screen tints are softened. Do
  not put meaning only in those.

## Budgets and priorities

Nominal budgets are 480 particles (240 in light mode), 48 shapes, 64 afterimages, 24 ribbons, 64 effects and 96 pending parts. Critical overflow permits at most 600 particles (300 in light mode), 60 shapes and 80 effect instances. Every budget is finite.

Effects using `warning`, including named effects derived from that preset, and custom effects with `warning: true`, reserve one essential ring or beam independently of decorative admission. The reserve holds 32 indicators in both quality modes. The first authored ring or beam supplies its geometry, curves, delay and duration. If neither exists, a source outline identifies the threatening object. Author actual attack-area geometry when that information matters. Other parts remain subject to ordinary budgets. `vfx.warnings` reports active, capacity, admitted, degraded and unrepresented essential indicators. Once all 32 slots are occupied, additional essential indicators can be unrepresented. Use sequence ownership to cancel interrupted warnings. Cosmetic budget decisions never change attack timing or damage.

Automatic VFX are deferred until the end of one synchronous action execution. An admitted explicit effect of the same preset kind on the same entity replaces those automatic VFX before their immediate or delayed parts execute. Nested actions share the execution. A wait or a separate rule/action execution starts another event, even at the same timestamp. Different kinds and targets layer. Custom-parts effects without a base preset layer independently. Legacy feedback profiles retain their existing contract. Their immediate feedback is not undone by a later D override; avoid manually duplicating those host effects. Combined reduced-motion channels share the flash budget. `observe_playtest` → `vfx` shows what is alive, by name and owner,
the pools, and `dropped` (what the budget refused).

## Checking

- `check_game` reports real errors (an unknown effect, a part out of range, a style that does not exist). Sound
  names inside parts are not checked, so you can add the sound later.
- `quality` gives notes, not errors: `vfx-cluttered` (too many effects at once), `vfx-expensive` (a costly effect
  played often), `vfx-constant-shake`, `vfx-outlives-target`, `vfx-hides-telegraph`, `vfx-ribbon-on-every-spawn`.
- Look at pictures (`screenshot_game`) mid-effect; a still frame shows whether a hit reads.

## Bounded presentation and reduced motion

Reduced-motion screen tints are capped at 0.06 alpha. A disabled streak fades from stored samples. Reactivation starts a fresh ribbon and discards the previous sample chain. Delayed parts have a hard global cap of 96. Higher-priority parts may replace lower-priority pending parts. Diagnostics `dropped.pending` and `dropped.pendingReplaced` report refusals and replacements. Warning reservation is independent of the decorative limits; exhaustion is exposed, not described as an unlimited guarantee.

## Resource and sequence lifecycle

Sequence effects retain the owner label `sequence:<id>` and also carry the sequence run UID internally. Stopping a run releases its visuals and deferred moments. A later run of the same sequence has a distinct UID. `outlive: true` allows an effect to finish after the sequence ends. Immediate host feedback such as sound, flash, hit-stop, camera shake, camera punch, screen tint and floating text follows its existing bounded lifecycle after execution. Delayed host feedback is cancelled with its effect owner.

Picture afterimages retain their captured texture frame. Graphics afterimages share the source drawing, including in-place changes such as a bar value. A full source redraw releases those shared-drawing ghosts first. An expired or invalid-resource ghost releases its source references without destroying shared textures or contexts. The combined sprite/graphics ghost pool is capped at 64. Effect previews explicitly destroy their owned GraphicsContexts.

VFX sampling, D particle curves, camera jitter and audio variation use independent cosmetic random streams. Cosmetic sampling and budget degradation therefore do not consume the gameplay `Math.random` stream. Existing deterministic traces that depended on cosmetic consumption of global randomness can change. Tile and sky generation retain their existing seeded algorithm and seeds.

## Contact and actual attack phases (D-Final)

Use `place: "contact"` with `from` for a strike on another object. Overlapping centres use the attacker's movement direction. The normal and heavy slash presets now enter quickly, taper to a point and fade after contact; custom slash parts without `sweepSeconds` / `taper` keep their previous sweep and width profile. These pictures never expand collision reach.

The `attack` behavior accepts `indicator: "auto" | "direction" | "none"`. Auto enables a reserved direction/progress indicator when `meta.vfx` is set. Direction enables it explicitly; none leaves the authored warning alone. The line uses the behavior's actual locked aim and lunge distance; its ring advances over the actual telegraph. It disappears when the phase ends, target hides, or attack cancels. It is not a swept collision volume or a promise that every point on the line causes damage. Moving targets do not steer it.

For timer-driven shooting, warn for the actual wait before the shot. Use a custom `warning: true` profile with its own parts instead of deriving from `warning` when changing the duration: preset parts are appended, not replaced. A source ring is honest when targeting is selected only at firing time. Do not draw a falsely locked aim. `warning: false` explicitly opts out of essential reservation.

Reduced motion suppresses legacy and D camera shake/punch and VFX hit-stop. D screen tints and viewport-covering legacy flashes share a minimum 0.34 s admission window, extended through a longer flash's duration. Alpha is capped at 0.06 for these full-screen cues. Local object flashes coalesce within 0.34 s and tint alpha is at most 0.25; encounter warning tint is applied once per phase. These tested constraints are not a broad photosensitivity certification. Authored gameplay `slowMotion` still changes game timing.

Camera punch and shake act on the scenery container. World/HUD pointer projection and lab screen boxes use its real transform, while tutorial/dialogue/stick viewport overlays remain stable. Camera feedback never changes collision positions.

## The `particles` behavior: where each stream comes from

A stream is drawn inside its object: the object's size is the area particles start in. A whole-screen effect is the
scene's `weather` (`rain`, `storm`, `snow`, `leaves`, `embers`, `fog`, `sand`), not a screen-sized particles object.
`size` 2–60 is the grain size, `rate` per second, `speed` multiplies the preset's own speed.

| Presets | Start in the object | Then | Good for |
|---|---|---|---|
| `fire`, `embers`, `rainbow`, `poison`, `bubbles` | lower middle | rise, fade within 1–3 s | a torch, a cauldron, a sick enemy |
| `smoke`, `steam`, `hearts` | middle | rise slowly, grow | a chimney, a kettle, a happy friend |
| `dust` | bottom edge | low puffs, fade in about 1 s | feet on a dirt road (with `onGroundMove`) |
| `rain`, `snow`, `leaves`, `petals`, `ash`, `waterfall` | top edge, across the width | fall through the object's height and beyond | weather over one place (a wide object) |
| `drip` | bottom edge | fall | a leaking pipe, a wet cave roof |
| `sparkle`, `fireflies`, `frost`, `magic`, `glitter` | anywhere inside | stay near, twinkle | treasure, a magic spot, ice |
| `confetti`, `stars`, `coins`, `sparks`, `splash` | middle (bottom for `splash`) | thrown up, fall back in arcs | a win, a coin burst, welding, water |
| `electric`, `portal` | middle | crackle out / swirl in, short | a charged trap, a door between worlds |
| `feathers` | middle | burst up, drift down | a bird hit |
| `sand` | left edge, anywhere down it | blown right about 300–700 px in 1–2 s | a sand jet past a doorway; for a sandstorm use weather `sand` |

The default colours are pale: on ground of the same colour (sand on sand, snow on snow) give a darker or lighter
`color`, and look at a picture before you keep it.
