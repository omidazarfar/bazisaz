# Milestone 2, increment D — Professional visual effects and game feel: report

Branch `claude/d-visual-effects` (engine; made from `main` at `c82c34d`) and `claude/d-visual-effects` (playtests;
from `main` at `1a46f28`). Draft pull requests; **nothing merged**. This is the D review checkpoint: E, F and audio A3
were not started.

Historical ratings, unchanged: Needle Run 3/100; improved Needle Run 13.5/100; BLINKSTRIKE 48/100; audio-designed
BLINKSTRIKE audio 3.2/10; C2 onboarding 4/5. **No person has looked at any D build yet: nothing below is a human
rating.**

## 1. What D adds, in one paragraph

A game can now show its moments the way professional action games do, written as data an agent (or the editor)
can author and the validator can check: a **`vfx` action** that plays one of **20 curated presets** (hit, hitHeavy,
hitCritical, defeat, damage, block, dash, blink, impact, ability, powerUp, reward, combo, warning, bigImpact, dust,
slash, slashHeavy, shockwave, spark) or one of the game's own **named effects** (`effects`), aimed with
`toward`/`from`/`angle` and placed at an object's centre, contact point, top or bottom; **six styles**
(`meta.vfx`: clean, neon, retro, minimal, fantasy, pixel) that change looks and never timing; a **`streak`**
behavior (a continuous ribbon of light behind a moving object) and an **`afterimage`** behavior (fading copies);
**curves over life** (start / middle / end, five eases, random ranges) on every effect part and, opt-in, on the old
`particles` behavior; **budgets with priorities** (critical effects are never dropped); **ownership** (an effect
started by a sequence goes with it); pooled, bounded resources; lab diagnostics; MCP tools, CLI, catalogue, recipes,
an agent guide and a Persian editor panel with a live preview. Old games look exactly as before.

## 2. D0 — the baseline (what Bazisaz had before D)

Audited on `main` at `c82c34d`, in a separate worktree and build. Capabilities for "game feel" before D:
`burst` (square pieces thrown out), `flash`, `shake`, `zoomPunch`, `shockwave` (a picture-bending ring), `floatText`,
`slowMotion`, `feedback` (one moment answered with sound, particles, shake, flash, punch, hit-stop and vibration
under `meta.feedback`), and the behaviors `particles` (fixed presets: fire, smoke, rain…) and `trail` (dots).

What was missing, as BLINKSTRIKE's own evaluation said (`blinkstrike/docs/08-ENGINE-EVALUATION.md` §1: "No
line/segment visual or afterimage effect; `trail` (dots) and `glide` were used … the blink reads as a fast move with
a dotted tail rather than a slash of light"; `09-FINAL-EVALUATION.md`: "the lack of a true streak or slash visual"):

| Wanted | Before D | Gap |
|---|---|---|
| A ribbon behind a fast move | `trail`: separate dots | no continuous band, no narrowing, frame-rate dependent spacing |
| Afterimages | none | — |
| A sword slash | none (bursts and flashes stood in) | no arc, no direction |
| Directional impact | `burst` throws all round | no direction, no contact point |
| Layered hit (flash + ring + sparks + stop) | `feedback` composes fixed amounts | no rings, no glows, no per-moment design, no curves |
| Size / alpha / colour over a piece's life | fixed per preset | no curves, no random ranges |
| Telegraph ring | `flash` on the object | nothing on the ground or around it |
| A consistent look across a game | per action colours | no styles, no named effects |
| Budgets / priorities | none for bursts | a crowd of effects could grow without bound |

**Baseline showcase.** `scripts/vfx/showcase.mjs --baseline` builds the same showcase layout as the D one, but each
button plays the nearest composition of the pre-D effects (listed in the script). It runs and checks clean on the
pre-D build. Pictures mid-effect (`scripts/vfx/capture.mjs`, 0.1 s after the tap):
`docs/milestones/evidence/d/d0-baseline-sheet.png` (hit, hitHeavy, defeat, slash / bigImpact, warning, blink,
shockwave) against `d-clean-sheet.png` and `d-neon-sheet.png` (the same eight with D). What the pictures show: before
D the hit is a few white squares on a flashed box, "defeat" without the object dying shows almost nothing, the
"slash" is squares, the "warning" is the box turning red; with D there are rings, glows, a swept crescent, a beam
along the blink and a red warning ring around the target. Pictures show shapes, not feel: a person must judge.

## 3. Upstream research (summary; detail in `docs/research/upstream-adoption.md` §2.9)

Same revisions as the earlier study (Effekseer `b570008`, Nez `f7018c6`, Phaser `b7a2fd6`, Godot `5ba7e0a`,
HaxeFlixel `8438eb1`, Bevy `f346067`), re-read sparse for D. **Nothing was copied**; the D code is independent
TypeScript, the files are design references; Defold was used for ideas only (its licence §4a).

- **Effekseer** (main source): start/middle/end curves with eases and random ranges
  (`Parameter/Effekseer.Easing.h`), ribbons and tracks (`EffectNodeRibbon`, `EffectNodeTrack`), rings
  (`EffectNodeRing`), level-of-detail hiding (`Parameter/Effekseer.LOD.h`).
  - **A, offline assets**: assessed, not built. Our own tool output would be ours (MIT tool), but a rendered sheet
    cannot aim, recolour or follow a style, costs texture memory, and agents cannot author it. The repository's
    sample effects carry **no licence of their own at this revision: none is used**.
  - **B, native primitives**: **adopted** (this increment).
  - **C, Effekseer runtime in the page**: **rejected** (a second WebGL renderer and WASM next to Pixi; binary `.efk`
    files agents cannot write or validate; resources outside Bazisaz's ownership rules).
- **Nez** `SpriteTrail` (pooled afterimages with a minimum spacing, fade delay and colour lerp) → `afterimage`.
- **Phaser** `EmitterOp` and `ParticleEmitter.maxAliveParticles`, **Godot** `CPUParticles2D` curves and `Line2D`
  width curve, **HaxeFlixel** `FlxEmitter` ranges → the curves on sparks and particles, the ribbon's narrowing,
  the caps.
- **Bevy** `bevy_color` lighter/darker/mix → the colour names `main`, `light`, `dark`.
- **Box2D**: not needed (contact points come from boxes).

The adoption matrix rows 28–30 are updated (28, 29: adopted in D; 30: rejected, re-examined).

## 4. The engine (D1–D7)

Code: `src/format/vfx.ts` (types, presets, styles, checks; plain data, no Pixi), `src/runtime/vfx.ts`
(`VfxSystem`: drawing, pools, budgets, lab reading), `src/blocks/actions/vfx.ts`, `src/blocks/behaviors/streak.ts`,
hooks in `src/runtime/Game.ts`, `particleView.ts`, `sequence.ts`.

**D1 Curves.** `VfxCurve` = a number, a `[lo, hi]` random pick, or `{from, mid?, to, ease}` whose points may be
ranges; eases linear, in, out, inOut, back. A curve is resolved once at a piece's birth into 4 floats (start, middle
or NaN, end, ease), so reading it each frame allocates nothing. Colour curves blend packed RGB; `main`/`light`/`dark`
follow the effect's colour. The old `particles` behavior takes the same curves in an optional `curves` field (size,
alpha, speed, spin, colour); without it, it is byte-for-byte the old behavior (test 5).

**D2 Ribbons (`streak`).** A fixed ring of 48 samples (x, y, time) per object, sampled by distance (`minDistance`,
default 6 px) and aged by time, so a ribbon looks the same at 30 and 120 frames a second (test 9). It narrows from
`width` to 0 and fades from `color` to `endColor` along its length, drawn as quads behind the owner. A jump further
than 260 px in one step (a teleport) breaks the ribbon instead of drawing a line across the screen (test 11). `when`:
always, moving, fast (above `speed`), dashing. When the object is destroyed or hidden the ribbon fades out and is let
go (tests 12, 17).

**D3 Afterimages (`afterimage`).** Copies left every `every` seconds while `when` holds, each fading over `fade`, at
most `count` at once (≤ 12). A picture's copy shares the picture's texture (its current frame); a drawn shape's copy
shares the shape's GraphicsContext; anything else uses one system-owned box context. **No copy owns a texture or a
context**, so none is ever destroyed with one: copies are destroyed plainly and detached before a tree is destroyed
(PixiJS 8.23's `Graphics.destroy(true)` would destroy a shared context: read in the source, §6). Copies are not
objects of the game: no rule sees them, nothing touches them (tests 22, 25).

**D4 Slash and arc.** The `slash` part draws a crescent (an inner and an outer arc meeting at both ends), with a
bright core toward the head and an optional edge line, swept from one end to the other over the first 40 % of its
life, turned to the effect's direction (`arc` degrees, `turn`, `flip`). Direction rules (D5 too): `toward` → `from` →
`angle` → the way the object moves (above 20 px/s) → the way it faces (tests 27–31). Visual only: it is never a hit
area (documented on the action, the preset and in the guide).

**D5 Impacts.** Presets compose parts (`ring`, `glow`, `sparks`, `beam`, `ghost`, `flash`, `shake`, `hitstop`,
`screen`, `punch`, `sound`, `text`) with delays. `place: "contact"` puts an impact on the target's edge nearest the
other object (test 33); `follow` keeps rings, slashes and glows on a moving object (test 34). Screen tints are at most
0.5 alpha and at most about three a second (test 37: 20 critical hits in a second start at most 3 tints); reduced
motion drops shake, hit-stop and punch and softens tints to ≤ 0.06 (test 36).

**D6 Named effects (`effects`) — why a new list.** A game names an effect once (`{"id": "enemyHit", "preset":
"hitHeavy", "color": "#ffd54a", "scale": 1.2}` or its own `parts`) and every `vfx` action uses it by id. Justified
because: a game's look stays consistent (one place to change), agents write short actions, the validator can say
"unknown effect … did you mean enemyHit", and the editor can list them. Alternatives rejected: effects as prefabs
(they would be objects, touchable and seen by rules, with a lifecycle the effect does not need); per-action full part
lists only (long, repeated JSON that drifts). Fields are only `id, preset, style, parts, color, scale, priority,
about` (no other configuration). An id may not hide a preset name.

**D7 Ownership.** An effect started by a sequence step belongs to `sequence:<id>` and goes the moment the sequence
is stopped, restarted or times out (tests 41, 42, 44), unless the action says `outlive` (test 43). A scene change
clears every effect (test 13); destroying the game destroys the pools and the textures the system made (test 45).

**Budgets and priorities.** At once at most 480 pieces (240 on a light device, where every effect also lets out half
its pieces: test 48), 48 shapes, 64 afterimages, 24 ribbons, 64 effects, 96 waiting parts. A full budget drops
cosmetic effects first; a normal effect takes room from cosmetic ones; a **critical** effect (damage, warning, or a
game effect marked critical) is never dropped and may go up to 25 % over (test 47: 10 critical warnings all start).
Every drop is counted in the lab (`vfx.dropped`).

**The engine's moments under `meta.vfx`.** With a style set, the engine's own moments (hit, damage, destroy/death,
dash, collect, attack, land, victory) also play the matching preset in that style (with `meta.feedback` the preset's
own shake/hit-stop/punch/flash are left to the feedback profile, so nothing is doubled). Without `meta.vfx` nothing
changes (test 49). A rule's own `vfx` **of the same kind** (that preset, or a game effect
made from it) on the same object within 0.1 s takes the moment's place in either order (the moment's effect is not
started, or is let go if it started first), so a game that adds its own kill effect does not get two defeats at
once; another kind (a slash on the kill) or another object layers (test 52, defect found by the independent agent,
§10). The first version of the fix yielded to any effect on the object; the BLINKSTRIKE bots showed it took the
defeat burst off every slashed kill, so it was narrowed to the same kind. The lab counts these as `vfx.yielded`.

## 5. The library

20 presets, each documented in `VFX_PRESET_INFO` with **use, look, seconds, cost, intensity, priority and limits**
(served by the MCP `effects` tool and `game.mjs effects`; table in `docs/agents/vfx.md`). Styles change looks only:
neon adds light (an extra glow, additive blending, 25 % more sparks); retro and pixel use square pieces, polygon rings
and plain blending (pixel rounds sizes to 3 px steps); minimal halves the pieces and drops glows, text and screen
tints; fantasy turns sparks into stars and softens colours.

## 6. Resource policy (applied from the C memory audit)

- **Pooling.** Effect pieces are pooled Sprites over four textures made once per game (dot, star, ring, white);
  shapes (rings, slashes, beams, glows) are pooled Graphics redrawn with `clear()`; afterimages and ribbons are pooled;
  the old `particles`/`burst`/`puff`/`dust` now use a pool of Graphics (`resetParticleView` resets tint, blend and
  turn before reuse: defect 51, found by its test); `floatText` reuses Texts and caches up to 32 TextStyles.
- **No per-frame textures.** Nothing makes a texture or a context per frame or per effect.
- **Shared contexts are never destroyed.** Afterimages share the object's context or the system's box context and
  are destroyed plainly; a pooled afterimage points at an empty system context while unused. Verified in the PixiJS
  8.23 source: `Graphics.destroy(true | {context: true})` destroys `_context` even when shared, plain `destroy()` only
  the Graphics' own (`new Graphics(ctx)` owns none). Before a scene's tree is destroyed (`destroyTree`), the system
  detaches and pools what it lent.
- **Bounded lab.** `vfx.read()` returns counts and at most 8 recent effects and 8 ribbons.

## 7. Authoring

- **JSON + schema + validator.** `vfx`, `streak`, `afterimage`, `effects`, `meta.vfx`, `particles.curves`, with
  bounds on every number (`VFX_LIMITS`: 12 parts, 3 s, 2 s delay, 120 sparks a part / 240 an effect, radius 2000,
  width 400, size 200, speed 5000, shake 40, hit-stop 0.4 s, punch 0.3, screen alpha 0.5, ribbon 2 s / 200 px, 12
  afterimages), finite numbers, known kinds, eases, blends, colours. **Errors** (it cannot run) are kept apart from
  **quality notes** (it may feel wrong): `vfx-cluttered`, `vfx-expensive`, `vfx-constant-shake`,
  `vfx-outlives-target`, `vfx-hides-telegraph`, `vfx-ribbon-on-every-spawn`.
- **Staged authoring (no premature-reference validation).** An effect may be added before the rules that play it; a
  `sound` part may name a sound not stored yet. Only a `vfx` action naming an effect that does not exist is an error,
  as a sequence name is.
- **Catalogue** (`npm run catalogue`): the action and both behaviors with `@example`s.
- **MCP**: `effects` (the library, one preset in full in a style, the game's own), `set_effect` (add, replace,
  remove; refused if it would add a problem), `read_guide "vfx"` and the resource `bazisaz://guide/vfx`;
  `observe_playtest` → `vfx`.
- **CLI**: `game.mjs effects [name] [--style s] [--game file]`, `game.mjs vfx-style <file> <style|none>`.
- **Editor** (Persian): the action «جلوه‌ی ضربه و حرکت», the behaviors «نوار نور پشت سر» and «سایه‌های پشت سر»,
  and in the Game tab the section «جلوه‌های ضربه و حرکت»: a style choice and a live preview of every preset and the
  game's own effects, drawn by the same `VfxSystem` on its own small canvas (canvas renderer, no second WebGL
  context). GUIDE-fa has a section; the name keeps it apart from the older picture filters («جلوه‌های تصویری»).
- **Recipes** (10, tested by learning.smoke through the MCP tools): vfx-dash-trail, vfx-blink-afterimage,
  vfx-directional-slash, vfx-layered-hit, vfx-projectile-impact, vfx-enemy-death, vfx-boss-warning, vfx-shockwave,
  vfx-reusable-profiles, vfx-resource-safe. Appended to `recipes.json` by `scripts/vfx/recipes.py` without changing
  the bytes of the 30 existing recipes.
- **Docs**: `docs/agents/vfx.md` (the agent guide, with game-feel guidance), AGENTS-GAMES, GUIDE-fa.

<!-- MEASURED SECTIONS FOLLOW -->
