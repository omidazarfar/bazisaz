# M3.C C0 — Determinism and recording audit

Baseline: main `829fdc6` (M3.B merged at `235b182`). Read-only audit of the runtime, Lab and player
before any M3.C change. Line numbers refer to that baseline.

Classes: **D** already deterministic · **DC** deterministic under stated conditions · **NC**
nondeterministic, cosmetic · **NG** nondeterministic, gameplay-relevant · **ENV** environment-dependent ·
**U** unknown pending verification.

## Simulation loop and time

| Area | Evidence | Class | Note |
|---|---|---|---|
| Frame advance | `Game.advance()` (~1019): elapsed capped at 1/30 s, split into equal sub-steps ≤ MAX_STEP | DC | Deterministic only if the sequence of `elapsed` values repeats. The ticker feeds wall-clock deltas (ENV); `manualClock` + `stepManualFrame(s)` feeds exact values. |
| Input clock | `inputNow()` (1006): `manualSeconds*1000` under manualClock, else `performance.now()` | DC | Tap/hold/double-tap thresholds use this; exact only under manualClock. |
| Manual stepping (Lab) | `scripts/playtest.mjs` delivers frame-N inputs, then `stepManualFrame(1/60)` | D | The basis for replay. |
| Profiling timers | `performance.now()` at 1067, 1077, 1137, 2988, 5408 | D | Measurement only; does not feed gameplay. |
| Hitstop / slow-mo | `hitstopFor` (~4502): sets `slowScale/slowLeft` | DC | Gameplay time scale; **disabled or shortened by reduced motion** (4495–4539) → depends on `prefers-reduced-motion` (ENV). Must be recorded. |
| Adaptive graphics | `options.lighten`: `slowFor>3` → `lighten()` (1032, 2171) | NC/ENV | Turns off effects; fps-dependent. Recording/replay must pin `lighten:false`. |

## Randomness

Gameplay `Math.random` calls (all **NG** — no seed, cannot be replayed):

- `Game.ts:4986` random Amount; `Game.ts:5091` `ref.pick:"random"`; `Game.ts:3809–3817` break-piece
  physics bodies (lifetime/velocity, they collide).
- `formula.ts:49,52` `random()` / `pick()` formula functions.
- `blocks/actions`: `shuffle.ts:20`, `moveRandom.ts:18`, `spawn.ts:54,94,128` (+ `pointIn` default
  argument `encounter.ts:520`, called from `spawn.ts:119`), `lists.ts:224`, `settle.ts:40`, `slideAll.ts:81`.
- `blocks/behaviors/spawner.ts:42,43,50,60,61` interval, prefab choice and spread.

Cosmetic randomness (**NC**, stays separate and unseeded/independent): particles (`particles.ts`,
`particleView.ts`), weather, filter seeds (`Game.ts:4889–4890`, `effects.ts`), puffs (`Game.ts:3847–3852,
4349–4414`), audio variation (`sound.ts:6`, crypto-seeded). VFX uses `seededRandom(0x9e3779b9)`
(`vfx.ts:299`) — a **constant** seed, but shared across the page's lifetime, and **screen shake**
(`Game.ts:4475`) shifts the world↔screen mapping, so it can change which object a tap lands on. Class:
DC (deterministic when VFX history repeats exactly, which needs the same reduced-motion and lighten
settings).

## Input

| Area | Evidence | Class |
|---|---|---|
| Pointer listeners | `listen()` (~6040–6200): `pointerdown`/`wheel` on mount; `pointermove/up/cancel`, `blur`, `keydown/up`, `deviceorientation` on window; `lostpointercapture` on mount | ENV: native events arrive asynchronously between frames |
| Synthetic dispatch | Lab `PlaytestLab.advance`: v2 inputs → synthetic `PointerEvent`s through `canvas.getBoundingClientRect()` and `g.view` | D (frame-scheduled) |
| Pointer ids | Native ids are arbitrary (Chrome Android increments them) | ENV → normalise to a small range |
| Gesture expansion, tutorial gates, capture | E contracts (`docs/agents/input.md`), filtered per step (5845) | D given identical event stream and times |
| Blur / visibility | `blur` and `visibilitychange` → `cancelInputs`; hidden also stops the ticker | ENV → must be recorded as an event at a frame boundary |
| Gamepads | `pollPads` reads `navigator.getGamepads()` unless `fakePads` (2280) | ENV → unsupported in recordings (pinned to none) |
| Tilt | `deviceorientation` → `tilt` (909), read by `sensor` amounts (4962) | ENV → unsupported in recordings |
| Text fields | DOM text input | ENV → unsupported in recordings |
| Touch prompt text | `matchMedia('(pointer: coarse)')` (4018) | NC (wording only) |

## Layout and coordinates

`fitToMount` via `ResizeObserver(mount)` (ENV, asynchronous). Responsive design size and `g.view`
depend on the CSS viewport; DPR affects only render resolution (NC). A recorded tap in view coordinates
is meaningful only for the recorded view size → the recording must carry CSS + view size and every
change, and replay must reproduce it or report the limitation.

## Physics, ordering and lifetime

| Area | Class | Note |
|---|---|---|
| Planck stepping | DC | Fixed step from `advance`; same JS engine + same body creation order → same results. Not verified cross-engine. |
| Contact / overlap ordering | DC | Insertion-ordered Maps/arrays; ordering follows entity creation order. |
| Entity uids | D | `uidCounter` (952, 2161) increments per Game lifetime; same history → same uids. |
| Rule order, timers, sequences, delayed actions | D | Driven by simulation time and declaration order. |
| Navigation build budget | **NG/ENV** | `navigation.ts:759,798,884`: field builds deferred when `performance.now()` spent ≥ `BUILD_BUDGET_MS` → paths depend on machine speed. Needs a count-only deterministic mode. |
| Scene change / restart | D | Synchronous within a step. |
| Saved values | ENV | `localStorage` `save:<appId>:*` (savedKey ~6773), tutorials `#tutorial.*`, achievements, top scores → initial storage must be recorded or reset by policy. |
| Asset initialization | DC | `Game.create` awaits assets before first step; first gameplay frame is after load. |
| Audio | NC | Not part of gameplay state. |
| VFX / particles | NC except shake (above) | |

## Existing recording/observation

- Lab contract `bazisaz-playtest/2`: start manifest has `projectRevision` (sha256 of the snapshot) and
  build identity; says "deterministic replay is NOT claimed" (native randomness).
- Data-only Lab scripts (version 1: advance/observe/assert/restart/close) — usable as regression fixtures.
- `PlaytestMark` (Game.ts 469, 2684): automatic positional heatmap of hurt/stuck/quit, stored at pagehide.
  Not frame-based, not human marks; unrelated to replay.

## Smallest useful determinism contract (decision)

Gameplay determinism (not pixels, not audio) is claimed only when **all** hold:

1. same project content hash and same engine/player build;
2. same gameplay seed (new seeded gameplay RNG; cosmetic RNG stays separate);
3. fixed 1/60 s manual stepping, inputs applied only at frame boundaries, in recorded order;
4. same initial storage (recorded snapshot or explicit reset policy);
5. same view size and the same recorded resize events; same reduced-motion flag; `lighten` off;
6. deterministic navigation mode (count budgets, no wall-clock deferral);
7. no gamepad, tilt or text-field input (recordings that need them are marked unsupported);
8. the same browser engine family (Chromium evidence only; others unverified).

## Upstream evidence (Ludra 37eabcbe, MIT)

- `packages/core/src/recording.ts`: `Take` = one scene run with `version` (game hash), `carry`, input
  script in whole frames, `checks` fingerprints every `CHECK_EVERY = 300` frames, `marks` with `frame` and
  `kind` (hard/boring/confusing/great/note); `fingerprint()` = FNV-1a over `JSON.stringify(world.snapshot())`.
- `packages/cli/src/commands/replay.ts`: statuses `same | changed | diverged | gone`; reports
  `leftBetween = [lastMatching, firstMismatch]` — an interval, not an exact step. `changed` when the
  game hash differs (expected), `diverged` when the same version plays differently.
- `packages/cli/src/recordings.ts`: `gameHash`, validated takes, recordings stored under the project.
- `packages/cli/src/commands/feedback.ts`: groups marks and deaths by scene and place.
- `packages/core/src/world.ts:509–610`: `snapshot()` (JSON copy) and `save()/restore()` that require the
  physics backend to implement `save/restore`.
- Adopted: frame-indexed inputs, periodic fingerprints, interval-not-step divergence wording, the
  changed-vs-diverged distinction, short mark kinds. Not adopted: scripted worlds, its solver/fuzzer.
