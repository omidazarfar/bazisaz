# Milestone 2, increment D — Professional visual effects and game feel: report

Branch `claude/d-visual-effects` (engine; made from `main` at `c82c34d`) and `claude/d-visual-effects` (playtests;
from `main` at `1a46f28`). Draft pull requests; **nothing merged**. This is the D review checkpoint: E, F and audio A3
were not started.

Historical ratings, unchanged: Needle Run 3/100; improved Needle Run 13.5/100; BLINKSTRIKE 48/100; audio-designed
BLINKSTRIKE audio 3.2/10; C2 onboarding 4/5. At the initial D checkpoint no person had evaluated it. Later owner evaluation: slash3/5, warning clarity/timing3/5, nine other criteria4/5, preferred C Designed on Galaxy S23 Ultra. See D-Final supplement and PROJECT-STATE; automated results are not human ratings.

## 1. What D adds, in one paragraph

A game can now show its moments the way professional action games do, written as data an agent (or the editor)
can author and the validator can check: a **`vfx` action** that plays one of **20 curated presets** (hit, hitHeavy,
hitCritical, defeat, damage, block, dash, blink, impact, ability, powerUp, reward, combo, warning, bigImpact, dust,
slash, slashHeavy, shockwave, spark) or one of the game's own **named effects** (`effects`), aimed with
`toward`/`from`/`angle` and placed at an object's centre, contact point, top or bottom; **six styles**
(`meta.vfx`: clean, neon, retro, minimal, fantasy, pixel) that change looks and never timing; a **`streak`**
behavior (a continuous ribbon of light behind a moving object) and an **`afterimage`** behavior (fading copies);
**curves over life** (start / middle / end, five eases, random ranges) on every effect part and, opt-in, on the old
`particles` behavior; **budgets with priorities** (critical presentation has finite overflow; D-Final reserves essential warnings separately); **ownership** (an effect
started by a sequence goes with it); pooled, bounded resources; lab diagnostics; MCP tools, CLI, catalogue, recipes,
an agent guide and a Persian editor panel with a live preview. Old games receive no automatic D effects without a style; D-Final applies shared flash and reduced-motion limits to legacy actions.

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
game effect marked critical) can use up to 25 % finite overflow (test 47: 10 critical warnings all start).
Every drop is counted in the lab (`vfx.dropped`).

**The engine's moments under `meta.vfx`.** With a style set, the engine's own moments (hit, damage, destroy/death,
dash, collect, attack, land, victory) also play the matching preset in that style (with `meta.feedback` the preset's
own shake/hit-stop/punch/flash are left to the feedback profile, so nothing is doubled). Without `meta.vfx` nothing
changes (test 49). A rule's own `vfx` **of the same kind** (that preset, or a game effect
made from it) now replaces automatic effects only within the same synchronous action execution and only after actual admission. Nested actions share that execution; waits and separate rule executions are distinct events even at the same timestamp. Different kinds/targets layer. The initial D implementation used a0.1 s approximation; D-Final supersedes it and adds rejected-replacement/immediate/delayed-order tests. The original independent-agent slash/defeat correction remains covered. Executed legacy profile feedback retains its own contract and is not retroactively undone by a D override.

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


## 8. The showcase

`vfx-showcase/` in the playtests repository (made by `scripts/vfx/showcase.mjs`, exported with `export-game.mjs`):
six scenes, one per style (clean, neon, retro, minimal, fantasy, pixel). Each has 20 buttons, one per preset, that
play on a dummy, aimed from a hero that patrols with a ribbon and afterimages; "Next style" moves on. The before-D
version (`--baseline`) is the same layout made of the effects Bazisaz had; it is not published (its pictures are in
`evidence/d/d0-baseline-sheet.png`). The exported page loads from its own bytes with no outside request
(`verification.json`).

## 9. BLINKSTRIKE A/B/C

Made from the published `blinkstrike-encounters-redesigned` project (the build preferred in B) by
`blinkstrike-vfx/design-vfx.mjs` in the playtests repository; `compare-vfx.mjs` checks every field and fails on
anything that is not a visual effect (audio, assets, sizes, timings, logic).

- **Baseline** (A): the published project, byte for byte (`cmp`), exported with the D engine.
- **Minimal** (B): one change, `meta.vfx: "neon"`.
- **Designed** (C): 24 changes, all visual effects, placed where BLINKSTRIKE's own evaluation asked
  (`blinkstrike-vfx/README.md` lists them; `diff-designed.txt` has every one): a ribbon and afterimages on the hero
  instead of the dotted trail (`when: "fast"`, so only a blink draws them), a beam along each blink, a slash on every
  strike, red breaks for monsters that hurt you, a contact impact where an orb hits, a warning ring on every
  telegraph (melee wind-up, spiker arming, gunner aim, the Warden), big impacts for bombs and the Warden, combo
  milestones that grow (1.4, 1.8, 2.3).

**Bot play** (`scripts/benchmarks/vfx-bot.mjs`, official playtest lab; taps the monster nearest the hero every 30
frames; seeds 1, 2 from wave 1, seed 3 from wave 7 as a labelled fixture; `evidence/d/bots/`):

| Build | Seed | Seconds | Score | Wave | Effects started | Most pieces | Most shapes | Most afterimages / ribbons | Dropped | Left at end | Step ms (mean) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| baseline | 1 | 58 | 1970 | 5 | 0 | 0 | 0 | 0 / 0 | 0 | 0 | 0.155 |
| baseline | 2 | 59.5 | 2660 | 5 | 0 | 0 | 0 | 0 / 0 | 0 | 0 | 0.145 |
| baseline | 3, from wave 7 | 13.5 | 0 | 7 | 0 | 0 | 0 | 0 / 0 | 0 | 0 | 0.357 |
| minimal | 1 | 59.5 | 2300 | 5 | 129 | 101 | 3 | 0 / 0 | 0 | 2 | 0.168 |
| minimal | 2 | 58.5 | 2310 | 5 | 125 | 92 | 3 | 0 / 0 | 0 | 0 | 0.181 |
| minimal | 3, from wave 7 | 13.5 | 65 | 7 | 24 | 99 | 2 | 0 / 0 | 0 | 0 | 0.336 |
| designed | 1 | 59.5 | 2450 | 5 | 260 | 143 | 9 | 3 / 1 | 0 | 1 | 0.176 |
| designed | 2 | 59.5 | 2380 | 5 | 260 | 126 | 4 | 2 / 1 | 0 | 0 | 0.169 |
| designed | 3, from wave 7 | 16.5 | 85 | 7 | 95 | 89 | 10 | 0 / 1 | 0 | 1 | 0.369 |

The baseline plays no new effect (old games look as before). The designed build starts about 260 effects a minute
and never comes near a budget (most pieces 143 of 480); nothing was dropped and what is alive at the end is what was
just started. The step time difference (about 0.15 → 0.17 ms a frame) is within the noise of these runs. Scores and
waves differ by seed and are not a measure of the effects. **The bots say the effects play and are let go; they say
nothing about how they look or feel.**

What the bots found: with the first version of the moment fix (§4), the designed build's kills lost the defeat burst
(only 2 of about 60 kills showed it next to the slash). The rule was narrowed to the same kind; on the final build
`defeat (destroy)` plays with every slashed kill (58–60 in 60 s).

## 10. The independent agent (clean context)

A separate agent was given only the docs and `scripts/game.mjs` (no engine source) and asked to make an original
action game with the D effects. It made **Ember Blink**, a portrait one-thumb arena slasher: tap and the hero blinks
there, cutting every enemy it passes through; wisps lunge after a 0.6 s warning, brutes charge after 0.9 s, a red
"omen" lands where you stand and bursts. Title, arena with a one-step lesson, game over with best score. About 1 h
30 min; 6 `check` runs (1 error: a formula given to `scale`), 4 lab sessions, 3 rounds of fixes driven by what the lab
showed. Files: `docs/milestones/evidence/d/independent-agent/` (`game.json`, `build.mjs`, `log.md`, 3 pictures).

**What it found, and what was done** (its own list is in `log.md`):

| Its finding | Done in D |
|---|---|
| Under `meta.vfx`, a rule's own `defeat`/`damage` plus the engine's moment = two effects at once (seen in `vfx.recent` as `defeat` and `defeat (destroy)`), and a second red tint dropped | **Engine fix**: a rule's own `vfx` of the same kind on the same object within 0.1 s replaces the moment's effect in either order (`vfx.yielded`); other kinds layer; test 52; documented in vfx.md, AGENTS-GAMES, GUIDE-fa, the profiles recipe |
| The catalogue's `afterimage` text began with `streak`'s field notes | **Generator fix** (notes inside a nested `{ }` no longer leak to the next block); it also fixed `show`, which carried `spawn`'s field notes since B; catalogue test added |
| `game.mjs` usage: the audio-profile line under `vfx-style` | Fixed |
| `scale` "grow with the combo" suggested a formula; the error printed `scale [object Object]` | vfx.md now says one rule per milestone; the action's docs say "a fixed number, not a formula"; the error says so and how to fix it |
| The `effect` field listed only presets | The field note now says "a preset or one of the game's own `effects`" |
| `Comparison` described as "one object by id…" | Fixed (a misplaced note since before D) |
| AGENTS-GAMES pointed to engine source files | Now points to the catalogue and recipes |

**Not done (reported to the owner, outside D's scope):** a tap position for formulas or `glide`; a "while
overlapping, once per pair" trigger (it built one from a custom behavior); amounts for `vfx.scale`; a telegraph line
showing a lunge's aim; spawn keep-out areas; a non-interactive `playtest --script`; the 128-observation lab budget;
docs on `spawn` centring and on an agent with no user to ask "classic or minimal". In its own game, chain texts
("+20", "+10", "x2 CHAIN") overlap; it left that.

It did not judge whether the game is fun, and neither does this report.

## 11. Tests

**New suite `scripts/vfx.smoke.mjs`, tests 1–52, all pass** (in `npm test` and CI). By area: curves 1–5; pooling
6; ribbons 7–17 (still, moving, bounded samples, frame-rate stable at 30/120 fps, turning, teleport break, orphan
fade, scene change, pause, reading freeze, slow motion, hidden); afterimages 18–26 (shared frame textures, turn and
facing, fade, count, behind the object and not a game object, shared shape context with the renderer's context count
unchanged, destroyed source, box fallback, touch nothing); direction 27–31; visual only 32; contact and follow 33–34;
composition 35; reduced motion 36; flashing limit 37; named effects and the validator 38–40; sequence ownership,
restart, `outlive`, timeout 41–44; scene restart and game destroy 45; destroyed follow target 46; budgets and
critical priority 47; light devices 48; compatibility without `meta.vfx` 49; bounded lab reading over 20 s 50.
**Defect tests:** 51 (a pooled particle view kept the previous tint/blend/turn: found by its test, fixed) and 52 (the
doubled moment effect found by the independent agent, extended to the same-kind rule).

Elsewhere: `catalogue.smoke` +1 (a block's purpose is its own note: the generator defect, §10);
`mcp.smoke` +12 checks (the `effects` and `set_effect` tools, a preset id refused, out-of-bounds refused, a rule
playing an effect, remove refused while used, `read_guide "vfx"`); `editor.smoke` +3 (the style choice writes
`meta.vfx`; the preview draws the chosen preset on its own canvas; "no style" removes it); `learning.smoke` runs the
10 new recipes through the MCP tools.

**The 270 C onboarding checks are kept and pass** (onboarding-checks 49, sequence 80, onboarding-hardening 48,
onboarding-ux 44, onboarding-reading 49), as do the resource regression tests of the C audit.

**Full local regression** (all 28 suites of `npm test`, one after another, `CHROME_PATH=/opt/pw-browsers/chromium`):
26 suites pass in full. `smoke`: 475/477 (fails: "floating words: they rise", a known local flake, and "the basket
follows the finger and catches apples", a real-time bot with random apples; the rerun passed it: 476/477 with only
"floating words" failing). `editor`: 373/374 ("applied particles survive reopening the editor", a known local flake).
`art` passed 57/57 this time. These known flakes pass on CI. CI on `7fa8b0d` (all code of this checkpoint): [run 47852907389](https://github.com/omidazarfar/bazisaz/actions/runs/47852907389) — **success**, build and all test jobs passed (31 jobs; `plan` and `bot` skipped, they run only on manual dispatch); later commits change docs only.

## 12. Performance and memory

**Headless Chromium in this container (software GL): not a phone, not a GPU.** `scripts/benchmarks/vfx-perf.mjs`,
3 runs a case, 10 s each at 60 frames a second on the manual clock, step (game logic with effects) and draw timed
apart; medians of the runs' p50/p95, and the spread of p95 across the 3 runs. `evidence/d/vfx-perf.json`.

| Case | Step p50 / p95 ms | Step p95 spread | Step max | Draw p50 / p95 ms | Effects started | Pieces / shapes / afterimages / ribbons at end | Dropped |
|---|---|---|---|---|---|---|---|
| none | 0.1 / 0.3 | 0.2–0.4 | 4.3 | 0 / 0.2 | 0 | 0 / 0 / 0 / 0 | 0 |
| old-burst | 0.1 / 0.3 | 0.2–0.3 | 4.9 | 0.1 / 0.2 | 0 | 0 / 0 / 0 / 0 | 0 |
| hits-10 | 0.1 / 0.4 | 0.3–0.5 | 5.3 | 0.1 / 0.2 | 120 | 15 / 2 / 0 / 0 | 0 |
| mixed-20 | 0.3 / 0.6 | 0.5–0.8 | 7.3 | 0.4 / 1.1 | 240 | 94 / 8 / 0 / 0 | 12 |
| saturate | 0.3 / 1.3 | 1.3–1.4 | 5.8 | 2.9 / 16.7 | 422 | 473 / 33 / 0 / 0 | 13092 |
| ribbons-24 | 0.2 / 0.6 | 0.5–0.7 | 4.5 | 0.2 / 0.5 | 0 | 0 / 0 / 56 / 24 | 576 |
| light-mixed-20 | 0.2 / 0.6 | 0.6–0.8 | 10.6 | 0.4 / 1.1 | 240 | 48 / 8 / 0 / 0 | 12 |

- An effect every 0.1 s or 0.05 s (hits-10, mixed-20) costs a few tenths of a millisecond a frame more than none.
- **saturate** (bigImpact + hitCritical every frame, far beyond any game) holds the budget (473 of 480 pieces, 64
  effects) and drops the rest: the step stays at 1.3 ms p95; the draw p95 is 16.7 ms here (software drawing of ~500
  additive sprites). On a phone's GPU this is unmeasured.
- **ribbons-24**: 24 ribbons and 72 wanted afterimages; the afterimage budget (64) holds and refuses the rest.
- **light**: half the pieces, same cost (the step is dominated by logic, not pieces).
- The 12 screen tints "dropped" in mixed-20 are the flashing limit (at most about three a second) working.
- The perf runs were made on the build before the same-kind change to moments; no perf case uses `meta.vfx`, so no
  case runs that code.

**Memory** (`scripts/benchmarks/c-memory-probe.mjs`, extended for D; JS heap after forced GC, which is **not GPU
memory**, plus the renderer's own counts; `evidence/d/vfx-memory.json`, `vfx-soak.json`):

| Case | Heap after 100 / 500 / 1000 / 5000 effects | Renderer contexts | GL buffers / textures | Note |
|---|---|---|---|---|
| vfx-churn (manual clock, rendered) | +0.25 / 0.50 / 0.63 / 0.82 MB | 73 → 73 | 24 / 8 → 24 / 8 | growth slows to ~46 bytes an effect |
| vfx-teardown | +0.18 / 0.44 / 0.56 / 0.75 MB | 73 → 73 | flat | **after destroying the game: −1.0 MB** (all of it given back) |
| vfx-scene-reload (a reload every 3 effects, ~1700 reloads) | +0.33 / 0.90 / 1.42 / 3.0 MB | 58 live | flat | PixiJS emptied hash slots (74 844): the scene-reload cost C already measured (~1.8 KB a reload), not the effects |

**600 s real-time soak** (an effect every 100 ms, 6039 effects, rendered every frame, then 60 s idle): frame time p95
16.7–16.8 ms throughout; renderer contexts 63 the whole run (56 after idle), GL buffers 12–14, textures 9; heap
between 1.9 and 2.9 MB (first 100 s 1.9–2.5 MB, last 100 s 2.4–2.9 MB, 2.5 MB after the idle minute); 0.8 MB above
the empty page after teardown (C's accepted 600 s soak: 0.73 MB by the same measure). The renderer side is flat; the
heap shows a small upward drift of a few hundred KB over 10 minutes that this run does not prove to be a plateau.

**Pools** stay small: at the end of 5100 effects 61–80 particle views, 3 shapes, 0 afterimages kept for reuse.

## 13. Owner checklist (12 criteria, to rate after playing; nothing is pre-filled)

Play `vfx-showcase` and the three `blinkstrike-vfx-*` builds on your phone (say which phone). Rate 1–5:

1. A strike looks like a **cut** (a slash), not a few squares.
2. A blink reads as **light from where you were to the monster** (ribbon, beam, afterimages).
3. You can tell **which direction** a hit came from.
4. A monster's **defeat** is clear and satisfying.
5. **Getting hurt** is unmistakable.
6. **Warnings** (rings before attacks) are easy to see and to read in time.
7. Big moments (bombs, the Warden) feel **bigger** than small ones.
8. The screen stays **readable**: effects never hide monsters or warnings.
9. **Not too much**: no flashing that tires, no constant shake.
10. **Smooth** on your phone (no stutter when much happens).
11. Designed (C) is better than minimal (B), and B better than baseline (A). Which do you prefer?
12. The **showcase styles** (clean, neon, retro, minimal, fantasy, pixel) look different enough to choose from.

Plus your own words. A target to pass D, if you agree: **4/5 on 1, 2, 4, 6 and 8**.

## 14. Limits and what is not verified

- **No person has seen or played any D build.** Everything about look and feel is unrated.
- **No real device measured.** Times are headless Chromium with software GL in a container; heap is JS heap, not GPU
  memory; GPU cost of additive blending on a phone is unknown.
- The soak's heap shows a small drift not proven to plateau; renderer resources are flat.
- Effekseer: approach A (its runtime in the page) assessed and not built; no Effekseer sample asset was used (their
  redistribution rights were not established). Its ideas (curves, layered parts, ribbons) were adopted natively.
- Pictures (`evidence/d/*.png`) show shapes at one instant; motion, timing and feel are not in them.
- Not done, reported by the independent agent: tap position in formulas, a "while overlapping" trigger, amounts for
  `vfx.scale`, an aim line for a lunge, spawn keep-out areas, a non-interactive `playtest --script`, a larger lab
  observation budget. B2 performance debt and audio A3 are unchanged; E and F were not started.

## D-Final implementation in progress — 2026-12-07

Codex continuation `codex/d-final` begins at PR #8 head `ac3f32e1365f66f2312a15ca8168bd1e90e42e39` and integrates main `f3c86c44915c0477ae7a8b4375b9b29670423ef3` through merge `42cb094`, preserving historical records. Baseline build and all 52 D VFX scenarios passed. Focused probes reproduced same-frame shape-array growth (96 against hard cap 60), critical pending-queue growth (960 against cap 96), and shape-pool instance/definition retention. Fixes also cover inactive/restarted trail heads and the arbitrary reduced-motion screen alpha cap of 0.06. Five focused probes pass. Detailed evidence, verification status and remaining acceptance work are in `docs/milestones/evidence/d-final/STATUS.md`. D-Final remains incomplete. Full regression and memory investigation are in progress. Warning fallback, event-aware feedback semantics, complete ownership audit, visual improvements, new playable exports and human re-evaluation remain open. No D-Final acceptance or merge is recorded.
