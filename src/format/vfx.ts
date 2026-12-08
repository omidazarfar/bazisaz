/**
 * Visual effects (milestone 2, increment D): one-shot effects made of layered parts (rings, slashes, sparks, glows,
 * beams, ghosts, plus the existing shake, hit-stop, flash, sound and text), the curves their parts change by over a
 * lifetime, the curated preset library and its style variants, and the checks an effect must pass.
 *
 * Plain data, no code: an effect is JSON an agent writes, the editor edits and the validator checks. Nothing here
 * touches Pixi; src/runtime/vfx.ts draws it. Everything is bounded (counts, seconds, sizes), so no effect, however
 * written, can grow without end.
 *
 * Curves follow Effekseer's start / middle / end model with easing and random ranges (Parameter/Effekseer.Easing.h,
 * `InstanceEasing`), read at revision b570008; see docs/research/upstream-adoption.md §D. Written from that design,
 * not copied.
 */

/** How a curve moves between its points: evenly, slow then fast ("in"), fast then slow ("out"), both, or past and back. */
export const VFX_EASES = ['linear', 'in', 'out', 'inOut', 'back'] as const;
export type VfxEase = (typeof VFX_EASES)[number];

/** A number, or a random pick between two numbers, made once when a particle (or a part) is born. */
export type VfxRange = number | [number, number];

/**
 * How a number changes over a lifetime: a constant, or from a start to an end (through a middle if given), eased.
 * Each point may be a random range, picked once at birth: `{"from": [8, 12], "to": 0, "ease": "out"}`.
 */
export type VfxCurve = VfxRange | { from: VfxRange; to: VfxRange; mid?: VfxRange; ease?: VfxEase };

/**
 * A colour over a lifetime: one colour, or from one to another (through a middle). A colour is "#rrggbb", or
 * "main" (the effect's colour: the action's `color`, else the effect's own), "light" (main, lighter) or "dark".
 */
export type VfxColorCurve = string | { from: string; to: string; mid?: string; ease?: VfxEase };

export const VFX_BLENDS = ['normal', 'add', 'screen', 'multiply'] as const;
export type VfxBlend = (typeof VFX_BLENDS)[number];

export const VFX_SPARK_SHAPES = ['dot', 'spark', 'square', 'star', 'ring'] as const;
export type VfxSparkShape = (typeof VFX_SPARK_SHAPES)[number];

/** Every part may wait `delay` seconds after the effect starts (a ring after the flash). */
interface PartBase {
  delay?: number;
}

/** A circle that grows (or shrinks) and fades: a shockwave, a ring of light, a warning circle. `fill`: a disc. */
export interface VfxRingPart extends PartBase {
  kind: 'ring';
  seconds: number;
  radius: VfxCurve;
  width: VfxCurve;
  color: VfxColorCurve;
  alpha?: VfxCurve;
  blend?: VfxBlend;
  fill?: boolean;
  /** 0: round; 3 to 12: a polygon (a pixel or retro look). */
  sides?: number;
}

/**
 * A curved band of light swept around the origin: a sword's slash. It is turned to the effect's direction (`arc`
 * degrees centred on it, `turn` degrees more), sweeps from one end to the other over the first part of its life
 * (`sweep`, default on), and fades from its head to its tail. Visual only: it hurts nothing and is no hit area.
 */
export interface VfxSlashPart extends PartBase {
  kind: 'slash';
  seconds: number;
  radius: VfxCurve;
  /** Degrees of the arc, 10 to 360. */
  arc: number;
  width: VfxCurve;
  color: VfxColorCurve;
  /** A thin bright line along its outer edge; "" for none. */
  edge?: string;
  alpha?: VfxCurve;
  blend?: VfxBlend;
  sweep?: boolean;
  /** Seconds for the sweep to finish. Absent: 40% of the part lifetime. */
  sweepSeconds?: number;
  /** Fraction of the leading end tapered to a point, 0 to 0.5. Absent: the original rounded profile. */
  taper?: number;
  /** Degrees added to the direction (a second slash crossing the first). */
  turn?: number;
  /** Sweeps the other way round (a backhand). */
  flip?: boolean;
}

/**
 * Small pieces flying out: sparks, dust, shards, stars. `count` at once, or spread over `seconds` (shaped by `rate`).
 * They leave in the effect's direction, `spread` degrees either side (180: all round). Size, alpha, colour, speed
 * and spin change over each piece's life by their curves.
 */
export interface VfxSparksPart extends PartBase {
  kind: 'sparks';
  count: VfxRange;
  /** Seconds over which they are let out; 0 or absent: all at once. */
  seconds?: number;
  /** With `seconds`: how many leave at each moment (a curve over the emission, e.g. from 1 to 0: most at first). */
  rate?: VfxCurve;
  life: VfxRange;
  speed: VfxRange;
  /** Degrees either side of the direction; 180: every way. */
  spread: number;
  size: VfxCurve;
  /** A multiplier of the starting speed over the life (from 1 to 0: they slow down). */
  speedCurve?: VfxCurve;
  alpha?: VfxCurve;
  color: VfxColorCurve;
  /** Degrees per second over the life. */
  spin?: VfxCurve;
  /** Pixels per second squared, down (negative: up). */
  gravity?: number;
  shape: VfxSparkShape;
  blend?: VfxBlend;
  /** Started this far from the origin, px (a ring of sparks rather than a point). */
  offset?: number;
}

/** A soft round light at the origin that grows and fades: the bright centre of a hit, a charge. */
export interface VfxGlowPart extends PartBase {
  kind: 'glow';
  seconds: number;
  radius: VfxCurve;
  color: VfxColorCurve;
  alpha?: VfxCurve;
  blend?: VfxBlend;
}

/** A line of light from the origin to the `toward` object, narrowing as it fades: a blink's path, a laser. */
export interface VfxBeamPart extends PartBase {
  kind: 'beam';
  seconds: number;
  width: VfxCurve;
  color: VfxColorCurve;
  alpha?: VfxCurve;
  blend?: VfxBlend;
}

/** One afterimage of the object, left where it is now, fading: the start of a blink. Needs an object. */
export interface VfxGhostPart extends PartBase {
  kind: 'ghost';
  seconds: number;
  color?: string;
  alpha?: number;
}

/** The screen shakes (the game's own shake: dies away). Left out under reduced motion. */
export interface VfxShakePart extends PartBase {
  kind: 'shake';
  strength: number;
  axis?: 'both' | 'side' | 'up';
}

/** Time stops for a moment (hit-stop). Left out under reduced motion. */
export interface VfxHitstopPart extends PartBase {
  kind: 'hitstop';
  seconds: number;
}

/** The object flashes a colour (the `flash` action's look). */
export interface VfxFlashPart extends PartBase {
  kind: 'flash';
  color: string;
  seconds: number;
}

/**
 * The whole screen is tinted a moment and clears: a critical hit, a boss's arrival. At most 0.5 alpha, and never
 * more than about three a second (no rapid full-screen flashing); much softer under reduced motion.
 */
export interface VfxScreenPart extends PartBase {
  kind: 'screen';
  color: string;
  alpha: number;
  seconds: number;
}

/** The view jumps closer and back (zoom punch). Left out under reduced motion. */
export interface VfxPunchPart extends PartBase {
  kind: 'punch';
  amount: number;
}

/** A sound from the game's sounds (the existing sound system; no new audio). */
export interface VfxSoundPart extends PartBase {
  kind: 'sound';
  sound: string;
  volume?: number;
}

/** Words popping up over the object ("CRIT!", "+10"), as floatText. Needs an object. */
export interface VfxTextPart extends PartBase {
  kind: 'text';
  text: string;
  color: string;
  size: number;
}

export type VfxPart =
  | VfxRingPart
  | VfxSlashPart
  | VfxSparksPart
  | VfxGlowPart
  | VfxBeamPart
  | VfxGhostPart
  | VfxShakePart
  | VfxHitstopPart
  | VfxFlashPart
  | VfxScreenPart
  | VfxPunchPart
  | VfxSoundPart
  | VfxTextPart;

export const VFX_PART_KINDS = ['ring', 'slash', 'sparks', 'glow', 'beam', 'ghost', 'shake', 'hitstop', 'flash', 'screen', 'punch', 'sound', 'text'] as const;

/**
 * Who wins presentation capacity when the effect budget is full: critical effects have finite overflow; "normal" ones take room from cosmetic ones; "cosmetic" ones (dust, sparkle) are the first to go.
 */
export const VFX_PRIORITIES = ['critical', 'normal', 'cosmetic'] as const;
export type VfxPriority = (typeof VFX_PRIORITIES)[number];

/** A complete effect: its parts, its own colour ("main"), its priority. */
export interface VfxEffect {
  parts: VfxPart[];
  /** Reserve one essential warning primitive independently of presentation priority. */
  warning?: boolean;
  color?: string;
  priority?: VfxPriority;
}

/**
 * A named effect of the game (`GameProject.effects`): made once, used by any `vfx` action by its id. Either its own
 * `parts`, or a library `preset` (optionally in a `style`, recoloured with `color`, sized with `scale`), or both:
 * the parts then come after the preset's (a reward preset plus the game's own sound).
 */
export interface EffectProfile {
  id: string;
  preset?: VfxPresetName;
  style?: VfxStyle;
  parts?: VfxPart[];
  color?: string;
  scale?: number;
  priority?: VfxPriority;
  /** True reserves essential warning geometry for custom parts. False opts out of inherited reservation. */
  warning?: boolean;
  /** What it is for, for people reading the game. */
  about?: string;
}

/** Style variants of the library: the same moments, looked at differently. "clean" is the presets as written. */
export const VFX_STYLES = ['clean', 'neon', 'retro', 'minimal', 'fantasy', 'pixel'] as const;
export type VfxStyle = (typeof VFX_STYLES)[number];

// ── Limits (bounded by construction; checked by vfxProblems and enforced again at run time) ─────────────────────

export const VFX_LIMITS = {
  parts: 12,
  /** Seconds any part may last, and wait. */
  seconds: 3,
  delay: 2,
  /** Pieces one sparks part may let out, and one effect in all. */
  sparks: 120,
  sparksPerEffect: 240,
  radius: 2000,
  width: 400,
  size: 200,
  speed: 5000,
  gravity: 5000,
  shake: 40,
  hitstop: 0.4,
  punch: 0.3,
  screenAlpha: 0.5,
  text: 80,
  /** Streak and afterimage behaviors. */
  streakSeconds: 2,
  streakWidth: 200,
  afterimageCount: 12,
} as const;

// ── Curves ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** Eases a share of the way, 0 to 1. Cheap and deterministic. */
export function ease(kind: number, t: number): number {
  switch (kind) {
    case 1: return t * t;
    case 2: return 1 - (1 - t) * (1 - t);
    case 3: return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
    case 4: {
      const s = 1.70158;
      const u = t - 1;
      return 1 + (s + 1) * u * u * u + s * u * u;
    }
    default: return t;
  }
}

export const easeIndex = (e: VfxEase | undefined): number => Math.max(0, VFX_EASES.indexOf(e ?? 'linear'));

/** A random pick from a range (or the number itself), by `random()` so tests can make it repeatable. */
export function pick(r: VfxRange | undefined, random: () => number, fallback = 0): number {
  if (r === undefined) return fallback;
  if (typeof r === 'number') return r;
  return r[0] + (r[1] - r[0]) * random();
}

/**
 * A curve, its ranges picked, written into `out` at `at`: start, middle (NaN: none), end, ease. Four numbers, so
 * a pooled particle keeps its curves in one preallocated array and nothing is allocated per particle.
 */
export function resolveCurve(c: VfxCurve | undefined, fallback: number, random: () => number, out: Float32Array | number[], at: number, scale = 1): void {
  if (c === undefined || typeof c === 'number' || Array.isArray(c)) {
    const v = pick(c, random, fallback) * scale;
    out[at] = v;
    out[at + 1] = NaN;
    out[at + 2] = v;
    out[at + 3] = 0;
    return;
  }
  out[at] = pick(c.from, random) * scale;
  out[at + 1] = c.mid === undefined ? NaN : pick(c.mid, random) * scale;
  out[at + 2] = pick(c.to, random) * scale;
  out[at + 3] = easeIndex(c.ease);
}

/** The value of a resolved curve at `t` (0 to 1 of the life). */
export function curveAt(v: Float32Array | number[], at: number, t: number): number {
  const a = v[at];
  const b = v[at + 2];
  const m = v[at + 1];
  const u = ease(v[at + 3], t < 0 ? 0 : t > 1 ? 1 : t);
  if (m !== m) return a + (b - a) * u;
  return u < 0.5 ? a + (m - a) * u * 2 : m + (b - m) * (u - 0.5) * 2;
}

/** A curve's largest value over its life (for cost and size checks): the largest of its points' largest picks. */
export function curveMax(c: VfxCurve | undefined, fallback = 0): number {
  const top = (r: VfxRange | undefined) => (r === undefined ? -Infinity : typeof r === 'number' ? r : Math.max(r[0], r[1]));
  if (c === undefined) return fallback;
  if (typeof c === 'number' || Array.isArray(c)) return top(c);
  return Math.max(top(c.from), top(c.to), top(c.mid));
}

// ── Colours ────────────────────────────────────────────────────────────────────────────────────────────────────

const HEX = /^#[0-9a-fA-F]{6}$/;
export const isVfxColor = (c: unknown): boolean => typeof c === 'string' && (HEX.test(c) || c === 'main' || c === 'light' || c === 'dark');

/** Mixes a packed colour toward white (amount > 0) or black (< 0). */
export function shadePacked(rgb: number, amount: number): number {
  const ch = (v: number) => Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount));
  return (ch((rgb >> 16) & 255) << 16) | (ch((rgb >> 8) & 255) << 8) | ch(rgb & 255);
}

/** A colour of an effect as a packed number: "main", "light" and "dark" from the effect's colour. */
export function colorOf(c: string, main: number): number {
  if (c === 'main') return main;
  if (c === 'light') return shadePacked(main, 0.55);
  if (c === 'dark') return shadePacked(main, -0.5);
  return HEX.test(c) ? parseInt(c.slice(1), 16) : 0xffffff;
}

/** A colour curve resolved into `out` at `at`: start, middle (-1: none), end, ease, as packed colours. */
export function resolveColor(c: VfxColorCurve | undefined, main: number, out: Float32Array | number[], at: number): void {
  if (c === undefined || typeof c === 'string') {
    const v = c === undefined ? main : colorOf(c, main);
    out[at] = v;
    out[at + 1] = -1;
    out[at + 2] = v;
    out[at + 3] = 0;
    return;
  }
  out[at] = colorOf(c.from, main);
  out[at + 1] = c.mid === undefined ? -1 : colorOf(c.mid, main);
  out[at + 2] = colorOf(c.to, main);
  out[at + 3] = easeIndex(c.ease);
}

const mix = (a: number, b: number, u: number) => {
  const ch = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * u);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};

export function colorAt(v: Float32Array | number[], at: number, t: number): number {
  const a = v[at];
  const b = v[at + 2];
  if (a === b && v[at + 1] < 0) return a;
  const m = v[at + 1];
  const u = ease(v[at + 3], t < 0 ? 0 : t > 1 ? 1 : t);
  if (m < 0) return mix(a, b, u);
  return u < 0.5 ? mix(a, m, u * 2) : mix(m, b, (u - 0.5) * 2);
}

// ── The library ────────────────────────────────────────────────────────────────────────────────────────────────

/** What one preset is for and what it costs, for the catalogue, the editor and agents choosing one. */
export interface VfxPresetInfo {
  use: string;
  look: string;
  /** Seconds until the last of it is gone. */
  seconds: number;
  /** "low": under 20 pieces; "medium": under 60; "high": more, or a screen tint. */
  cost: 'low' | 'medium' | 'high';
  intensity: 'subtle' | 'medium' | 'strong';
  limits: string;
  /** Whether it needs `toward` (a beam) or an object at `at` (a ghost, a flash, text). */
  needs?: string;
}

const W = '#ffffff';

/**
 * The curated library. Colours "main", "light" and "dark" follow the effect's colour, so one preset serves every
 * element of a game. Kept small: each is a distinct moment of play (game-feel guidance in AGENTS-GAMES.md).
 */
export const VFX_PRESETS = {
  /** A light hit: quick spark spray and a small ring. */
  hit: {
    color: '#ffe27a',
    priority: 'normal',
    parts: [
      { kind: 'glow', seconds: 0.12, radius: { from: 26, to: 10 }, color: W, alpha: { from: 0.9, to: 0 }, blend: 'add' },
      { kind: 'sparks', count: [7, 9], life: [0.16, 0.28], speed: [260, 460], spread: 55, size: { from: [3, 5], to: 0.5 }, speedCurve: { from: 1, to: 0.15, ease: 'out' }, color: { from: W, to: 'main' }, shape: 'spark', blend: 'add' },
      { kind: 'ring', seconds: 0.2, radius: { from: 8, to: 34, ease: 'out' }, width: { from: 4, to: 1 }, color: 'main', alpha: { from: 0.9, to: 0 }, blend: 'add' },
    ],
  },
  /** A heavy hit: bigger ring, more and slower sparks, a short hit-stop and shake. */
  hitHeavy: {
    color: '#ffb347',
    priority: 'normal',
    parts: [
      { kind: 'hitstop', seconds: 0.06 },
      { kind: 'shake', strength: 6 },
      { kind: 'glow', seconds: 0.18, radius: { from: 48, to: 16 }, color: W, alpha: { from: 1, to: 0 }, blend: 'add' },
      { kind: 'sparks', count: [14, 18], life: [0.22, 0.4], speed: [300, 620], spread: 70, size: { from: [4, 7], to: 0.5 }, speedCurve: { from: 1, to: 0.1, ease: 'out' }, color: { from: W, mid: 'light', to: 'main' }, shape: 'spark', blend: 'add', gravity: 300 },
      { kind: 'ring', seconds: 0.3, radius: { from: 12, to: 70, ease: 'out' }, width: { from: 9, to: 1 }, color: 'main', alpha: { from: 1, to: 0 }, blend: 'add' },
    ],
  },
  /** A critical hit: everything of a heavy hit, plus a second ring, stars, a brief screen tint and "CRIT". */
  hitCritical: {
    color: '#ff5ad1',
    priority: 'normal',
    parts: [
      { kind: 'hitstop', seconds: 0.09 },
      { kind: 'shake', strength: 9 },
      { kind: 'screen', color: W, alpha: 0.18, seconds: 0.12 },
      { kind: 'glow', seconds: 0.24, radius: { from: 70, to: 20 }, color: W, alpha: { from: 1, to: 0 }, blend: 'add' },
      { kind: 'sparks', count: [18, 22], life: [0.25, 0.45], speed: [360, 720], spread: 180, size: { from: [4, 8], to: 0.5 }, speedCurve: { from: 1, to: 0.1, ease: 'out' }, color: { from: W, to: 'main' }, shape: 'spark', blend: 'add' },
      { kind: 'sparks', count: 6, life: [0.5, 0.7], speed: [120, 220], spread: 180, size: { from: 10, mid: 12, to: 0 }, spin: 360, color: 'light', shape: 'star', blend: 'add', delay: 0.04 },
      { kind: 'ring', seconds: 0.32, radius: { from: 14, to: 90, ease: 'out' }, width: { from: 10, to: 1 }, color: 'main', alpha: { from: 1, to: 0 }, blend: 'add' },
      { kind: 'ring', seconds: 0.3, radius: { from: 8, to: 60, ease: 'out' }, width: { from: 4, to: 1 }, color: W, alpha: { from: 0.8, to: 0 }, blend: 'add', delay: 0.06 },
      { kind: 'text', text: 'CRIT!', color: '#ffe27a', size: 30 },
    ],
  },
  /** An enemy defeated: a burst of its colour, a ring, debris falling. */
  defeat: {
    color: '#ff5a5f',
    priority: 'normal',
    parts: [
      { kind: 'glow', seconds: 0.2, radius: { from: 56, to: 0 }, color: 'light', alpha: { from: 0.9, to: 0 }, blend: 'add' },
      { kind: 'sparks', count: [16, 20], life: [0.4, 0.7], speed: [160, 420], spread: 180, size: { from: [5, 9], to: 1 }, speedCurve: { from: 1, to: 0.2, ease: 'out' }, color: { from: 'light', to: 'dark' }, shape: 'square', spin: [-540, 540], gravity: 700 },
      { kind: 'ring', seconds: 0.36, radius: { from: 10, to: 80, ease: 'out' }, width: { from: 6, to: 1 }, color: 'main', alpha: { from: 0.9, to: 0 }, blend: 'add' },
      { kind: 'sparks', count: 8, life: [0.3, 0.5], speed: [60, 140], spread: 180, size: { from: 14, to: 2 }, alpha: { from: 0.6, to: 0 }, color: 'main', shape: 'dot', blend: 'add', delay: 0.05 },
    ],
  },
  /** The player hurt: a red edge to the screen, a sharp shake, red shards. */
  damage: {
    color: '#ff3b30',
    priority: 'critical',
    parts: [
      { kind: 'flash', color: '#ff5252', seconds: 0.2 },
      { kind: 'shake', strength: 8 },
      { kind: 'screen', color: 'main', alpha: 0.22, seconds: 0.2 },
      { kind: 'sparks', count: 10, life: [0.25, 0.4], speed: [180, 360], spread: 180, size: { from: 5, to: 1 }, color: { from: 'light', to: 'main' }, shape: 'square', gravity: 500 },
    ],
  },
  /** A blow blocked by a shield: a flat arc of white across the direction, sparks thrown back, no hit-stop. */
  block: {
    color: '#9be7ff',
    priority: 'normal',
    parts: [
      { kind: 'slash', seconds: 0.18, radius: 30, arc: 110, width: { from: 8, to: 2 }, color: { from: W, to: 'main' }, edge: W, alpha: { from: 1, to: 0 }, blend: 'add', sweep: false },
      { kind: 'sparks', count: [6, 8], life: [0.15, 0.25], speed: [220, 380], spread: 40, size: { from: 3, to: 0.5 }, color: W, shape: 'spark', blend: 'add' },
      { kind: 'shake', strength: 2 },
    ],
  },
  /** A dash starting: a puff behind and a short streak of dust. Pair with a `streak` behavior for the path. */
  dash: {
    color: '#c8f7ff',
    priority: 'cosmetic',
    parts: [
      { kind: 'sparks', count: [6, 8], life: [0.2, 0.35], speed: [80, 200], spread: 30, size: { from: 8, to: 2 }, alpha: { from: 0.7, to: 0 }, color: 'main', shape: 'dot', offset: 6 },
      { kind: 'ring', seconds: 0.18, radius: { from: 6, to: 26, ease: 'out' }, width: { from: 3, to: 1 }, color: 'main', alpha: { from: 0.7, to: 0 } },
    ],
  },
  /** A blink: a beam from where it was to where it is, a ghost left at the start, a flash at the end. */
  blink: {
    color: '#7fe7ff',
    priority: 'normal',
    parts: [
      { kind: 'beam', seconds: 0.22, width: { from: 14, to: 0, ease: 'in' }, color: { from: W, to: 'main' }, alpha: { from: 1, to: 0 }, blend: 'add' },
      { kind: 'glow', seconds: 0.16, radius: { from: 30, to: 8 }, color: 'main', alpha: { from: 0.9, to: 0 }, blend: 'add' },
      { kind: 'sparks', count: 8, life: [0.15, 0.3], speed: [120, 260], spread: 180, size: { from: 4, to: 0 }, color: 'light', shape: 'dot', blend: 'add' },
    ],
    needs: 'toward',
  },
  /** A projectile hitting something: a small directional splash back along the shot, a ring. */
  impact: {
    color: '#ffd54a',
    priority: 'normal',
    parts: [
      { kind: 'glow', seconds: 0.1, radius: { from: 20, to: 6 }, color: W, alpha: { from: 0.9, to: 0 }, blend: 'add' },
      { kind: 'sparks', count: [6, 8], life: [0.14, 0.24], speed: [200, 380], spread: 50, size: { from: 3, to: 0.5 }, speedCurve: { from: 1, to: 0.2 }, color: { from: W, to: 'main' }, shape: 'spark', blend: 'add' },
      { kind: 'ring', seconds: 0.16, radius: { from: 4, to: 22, ease: 'out' }, width: { from: 3, to: 1 }, color: 'main', alpha: { from: 0.9, to: 0 }, blend: 'add' },
    ],
  },
  /** An ability switched on: rising particles and two rings closing in. */
  ability: {
    color: '#a78bfa',
    priority: 'normal',
    parts: [
      { kind: 'ring', seconds: 0.35, radius: { from: 70, to: 14, ease: 'in' }, width: { from: 2, to: 6 }, color: 'main', alpha: { from: 0, mid: 0.9, to: 0 }, blend: 'add' },
      { kind: 'ring', seconds: 0.35, radius: { from: 50, to: 10, ease: 'in' }, width: { from: 2, to: 4 }, color: 'light', alpha: { from: 0, mid: 0.8, to: 0 }, blend: 'add', delay: 0.08 },
      { kind: 'glow', seconds: 0.3, radius: { from: 10, mid: 40, to: 0 }, color: 'main', alpha: { from: 0.4, mid: 0.9, to: 0 }, blend: 'add', delay: 0.3 },
      { kind: 'sparks', count: 12, seconds: 0.4, life: [0.4, 0.6], speed: [60, 120], spread: 25, size: { from: 5, to: 0 }, color: 'light', shape: 'dot', blend: 'add', offset: 14, gravity: -200 },
    ],
  },
  /** A power-up taken: a column of light, a sparkle, a ring. */
  powerUp: {
    color: '#43e97b',
    priority: 'normal',
    parts: [
      { kind: 'glow', seconds: 0.4, radius: { from: 20, mid: 60, to: 0 }, color: 'main', alpha: { from: 0.8, to: 0 }, blend: 'add' },
      { kind: 'ring', seconds: 0.4, radius: { from: 10, to: 80, ease: 'out' }, width: { from: 6, to: 1 }, color: 'light', alpha: { from: 1, to: 0 }, blend: 'add' },
      { kind: 'sparks', count: 14, seconds: 0.3, life: [0.5, 0.8], speed: [80, 180], spread: 20, size: { from: 8, mid: 10, to: 0 }, spin: 270, color: { from: W, to: 'main' }, shape: 'star', blend: 'add', gravity: -120 },
    ],
  },
  /** A coin or point collected: a small twinkle. Cheap enough to fire on every pickup. */
  reward: {
    color: '#ffd54a',
    priority: 'cosmetic',
    parts: [
      { kind: 'sparks', count: 5, life: [0.3, 0.45], speed: [70, 150], spread: 180, size: { from: 7, to: 0 }, spin: 360, color: { from: W, to: 'main' }, shape: 'star', blend: 'add' },
      { kind: 'ring', seconds: 0.22, radius: { from: 6, to: 24, ease: 'out' }, width: { from: 3, to: 1 }, color: 'main', alpha: { from: 0.9, to: 0 }, blend: 'add' },
    ],
  },
  /** A combo step: a ring and a burst that both grow with `scale` (give a larger scale to a longer combo). */
  combo: {
    color: '#ffe27a',
    priority: 'cosmetic',
    parts: [
      { kind: 'ring', seconds: 0.26, radius: { from: 16, to: 54, ease: 'out' }, width: { from: 5, to: 1 }, color: 'main', alpha: { from: 1, to: 0 }, blend: 'add' },
      { kind: 'sparks', count: 10, life: [0.25, 0.4], speed: [180, 320], spread: 180, size: { from: 4, to: 0 }, color: { from: W, to: 'main' }, shape: 'spark', blend: 'add' },
    ],
  },
  /** A boss or big danger about to strike: a pulsing red ring closing in, then a wide flash. Critical priority with finite budgets. */
  warning: {
    warning: true,
    color: '#ff3b30',
    priority: 'critical',
    parts: [
      { kind: 'ring', seconds: 0.6, radius: { from: 120, to: 40, ease: 'inOut' }, width: { from: 3, to: 8 }, color: 'main', alpha: { from: 0, mid: 0.9, to: 0.6 } },
      { kind: 'ring', seconds: 0.6, radius: { from: 90, to: 40, ease: 'inOut' }, width: { from: 2, to: 5 }, color: 'light', alpha: { from: 0, mid: 0.7, to: 0.4 }, delay: 0.15 },
      { kind: 'ring', seconds: 0.25, radius: 40, width: 0, color: 'main', alpha: { from: 0.35, to: 0 }, fill: true, delay: 0.6 },
    ],
  },
  /** A large impact (a slam, a landing boss, a bomb): shockwave ring, dust, debris, shake. */
  bigImpact: {
    color: '#ffb347',
    priority: 'normal',
    parts: [
      { kind: 'hitstop', seconds: 0.08 },
      { kind: 'shake', strength: 14 },
      { kind: 'punch', amount: 0.06 },
      { kind: 'glow', seconds: 0.3, radius: { from: 110, to: 20 }, color: W, alpha: { from: 1, to: 0 }, blend: 'add' },
      { kind: 'ring', seconds: 0.5, radius: { from: 20, to: 220, ease: 'out' }, width: { from: 18, to: 1 }, color: 'main', alpha: { from: 1, to: 0 }, blend: 'add' },
      { kind: 'sparks', count: 24, life: [0.4, 0.8], speed: [260, 640], spread: 180, size: { from: [5, 10], to: 1 }, speedCurve: { from: 1, to: 0.1, ease: 'out' }, color: { from: 'light', to: 'dark' }, shape: 'square', spin: [-720, 720], gravity: 900 },
      { kind: 'sparks', count: 12, life: [0.6, 1.0], speed: [60, 160], spread: 180, size: { from: 16, to: 34 }, alpha: { from: 0.5, to: 0 }, color: '#bfa98a', shape: 'dot', offset: 30 },
    ],
  },
  /** Dust kicked up (a landing, a skid, a step). Low and soft; cosmetic. */
  dust: {
    color: '#d7c4a3',
    priority: 'cosmetic',
    parts: [{ kind: 'sparks', count: [5, 7], life: [0.3, 0.5], speed: [40, 110], spread: 70, size: { from: 6, to: 16, ease: 'out' }, alpha: { from: 0.6, to: 0 }, color: 'main', shape: 'dot', gravity: -40 }],
  },
  /** A sword's slash in the attack direction: a swept arc with a bright edge and a few sparks off its tip. */
  slash: {
    color: '#bdf3ff',
    priority: 'normal',
    parts: [
      { kind: 'slash', seconds: 0.22, radius: 46, arc: 125, sweepSeconds: 0.04, taper: 0.18, width: { from: 14, mid: 17, to: 0, ease: 'out' }, color: { from: W, to: 'main' }, edge: W, alpha: { from: 1, mid: 0.9, to: 0 }, blend: 'add' },
      { kind: 'sparks', count: 4, life: [0.12, 0.2], speed: [200, 320], spread: 30, size: { from: 3, to: 0 }, color: W, shape: 'spark', blend: 'add', offset: 40, delay: 0.06 },
    ],
  },
  /** A heavy slash: wider, thicker, slower, with a second crossing arc. */
  slashHeavy: {
    color: '#ffcf6b',
    priority: 'normal',
    parts: [
      { kind: 'slash', seconds: 0.3, radius: 64, arc: 170, sweepSeconds: 0.055, taper: 0.14, width: { from: 22, mid: 26, to: 0, ease: 'out' }, color: { from: W, mid: 'light', to: 'main' }, edge: W, alpha: { from: 1, mid: 0.9, to: 0 }, blend: 'add' },
      { kind: 'slash', seconds: 0.22, radius: 52, arc: 120, sweepSeconds: 0.04, taper: 0.2, width: { from: 10, to: 0 }, color: 'main', alpha: { from: 0.8, to: 0 }, blend: 'add', turn: 25, flip: true, delay: 0.07 },
      { kind: 'sparks', count: 8, life: [0.15, 0.3], speed: [220, 420], spread: 45, size: { from: 4, to: 0 }, color: { from: W, to: 'main' }, shape: 'spark', blend: 'add', offset: 50, delay: 0.08 },
      { kind: 'shake', strength: 4, delay: 0.08 },
    ],
  },
  /** A shockwave: one wide ring, nothing else (pair with a `screen` or `shake` part if wanted). */
  shockwave: {
    color: '#ffffff',
    priority: 'normal',
    parts: [
      { kind: 'ring', seconds: 0.45, radius: { from: 10, to: 180, ease: 'out' }, width: { from: 14, to: 1 }, color: 'main', alpha: { from: 0.8, to: 0 }, blend: 'add' },
      { kind: 'ring', seconds: 0.4, radius: { from: 6, to: 130, ease: 'out' }, width: { from: 4, to: 1 }, color: 'main', alpha: { from: 0.5, to: 0 }, blend: 'add', delay: 0.05 },
    ],
  },
  /** A tiny spark, the cheapest feedback (a wall bump, a tick). */
  spark: {
    color: '#ffffff',
    priority: 'cosmetic',
    parts: [{ kind: 'sparks', count: 4, life: [0.1, 0.18], speed: [140, 260], spread: 60, size: { from: 2.5, to: 0 }, color: 'main', shape: 'spark', blend: 'add' }],
  },
} satisfies Record<string, VfxEffect & { needs?: string }>;

export type VfxPresetName = keyof typeof VFX_PRESETS;
export const VFX_PRESET_NAMES = Object.keys(VFX_PRESETS) as VfxPresetName[];

export const VFX_PRESET_INFO: Record<VfxPresetName, VfxPresetInfo> = {
  hit: { use: 'a light hit landing (every swing, every bullet on an enemy)', look: 'a white pop, a few sparks in the direction, a small ring', seconds: 0.28, cost: 'low', intensity: 'subtle', limits: 'Directional: give `toward`, `from` or `angle`, else it faces the object\'s movement or facing.' },
  hitHeavy: { use: 'a heavy blow, a charged attack, the last hit of a combo', look: 'a bigger flash and ring, more sparks that fall a little, 0.06 s hit-stop and a light shake', seconds: 0.4, cost: 'medium', intensity: 'medium', limits: 'Its hit-stop and shake are left out under reduced motion. Not for every hit: the stop gets tiring.' },
  hitCritical: { use: 'a critical hit, rare', look: 'two rings, sparks all round, stars, a soft white tint of the screen, "CRIT!"', seconds: 0.55, cost: 'high', intensity: 'strong', limits: 'Rare by design: its screen tint is limited to about three a second and much softer under reduced motion.' },
  defeat: { use: 'an enemy destroyed', look: 'a glow, squares of its colour thrown out and falling, a ring, soft smoke', seconds: 0.75, cost: 'medium', intensity: 'medium', limits: 'Give the enemy\'s colour with `color`. Play it before the object is destroyed, or at its place.' },
  damage: { use: 'the player hurt', look: 'the player flashes red, a red tint of the screen, a shake, red shards', seconds: 0.4, cost: 'medium', intensity: 'strong', limits: 'Critical priority within finite presentation budgets. Tint and shake are softened or left out under reduced motion.' },
  block: { use: 'a blow blocked or parried', look: 'a flat white arc across the direction, sparks thrown back, a tiny shake, no hit-stop', seconds: 0.25, cost: 'low', intensity: 'subtle', limits: 'Reads as "no damage" only if damage uses something else (hit or damage): keep them different.' },
  dash: { use: 'a dash beginning', look: 'a puff of soft dots behind and a small ring', seconds: 0.35, cost: 'low', intensity: 'subtle', limits: 'Cosmetic: the first to go when the budget is full. For the path use the `streak` or `afterimage` behavior.' },
  blink: { use: 'a teleport or blink, from where it was (at) to where it is (toward)', look: 'a narrowing beam of light along the path, a glow and sparks at the start', seconds: 0.3, cost: 'low', intensity: 'medium', limits: 'Needs `toward`; without it only the glow and sparks show.', needs: 'toward' },
  impact: { use: 'a projectile hitting', look: 'a small white pop, sparks back along the shot, a little ring', seconds: 0.24, cost: 'low', intensity: 'subtle', limits: 'Give `from` the projectile so the sparks fly back from the surface.' },
  ability: { use: 'an ability or spell switched on', look: 'two rings closing in, then a glow, with motes rising', seconds: 0.85, cost: 'medium', intensity: 'medium', limits: 'Slow on purpose (it reads as charging): not for instant actions.' },
  powerUp: { use: 'a power-up taken', look: 'a column of light, a wide ring, rising stars', seconds: 0.8, cost: 'medium', intensity: 'medium', limits: '' },
  reward: { use: 'a coin, gem or point collected', look: 'a few stars and a small ring', seconds: 0.45, cost: 'low', intensity: 'subtle', limits: 'Cosmetic. Cheap enough for every pickup.' },
  combo: { use: 'a combo step', look: 'a ring and sparks; give a growing `scale` (1, 1.2, 1.4…) as the combo grows', seconds: 0.4, cost: 'low', intensity: 'subtle', limits: 'Cosmetic.' },
  warning: { use: 'a boss or big attack about to land (with the attack behavior\'s telegraph, or alone)', look: 'two red rings closing in over 0.6 s, then a soft disc where it lands', seconds: 0.85, cost: 'low', intensity: 'medium', limits: 'Critical priority with finite budgets; warning indicators have a separate 32-slot reserve and expose exhaustion. It is only a picture: the attack\'s timing is the rules\' (or attack behavior\'s).' },
  bigImpact: { use: 'a slam, a landing boss, a bomb', look: 'a huge flash and ring, debris and dust, a strong shake, a zoom punch, a hit-stop', seconds: 1.0, cost: 'high', intensity: 'strong', limits: 'Rare by design. Shake, punch and hit-stop are left out under reduced motion.' },
  dust: { use: 'a landing, a skid, footsteps', look: 'soft brown puffs growing and fading', seconds: 0.5, cost: 'low', intensity: 'subtle', limits: 'Cosmetic.' },
  slash: { use: 'a sword or claw swing, in the attack direction', look: 'a swept arc of light with a bright edge, a few sparks off its tip', seconds: 0.26, cost: 'low', intensity: 'medium', limits: 'Visual only: it is not the attack\'s hit area. Keep its radius near the real reach so it never promises more.' },
  slashHeavy: { use: 'a heavy or finishing swing', look: 'a wider, thicker arc, a second crossing arc, sparks, a light shake', seconds: 0.38, cost: 'medium', intensity: 'strong', limits: 'As slash: not a hit area.' },
  shockwave: { use: 'a wave going out (a stomp, an explosion\'s edge, a ground pound)', look: 'two thin rings growing wide and fading', seconds: 0.45, cost: 'low', intensity: 'medium', limits: 'Unlike the `shockwave` action it does not bend the picture, so it works on a slow phone too.' },
  spark: { use: 'the smallest feedback: a wall bump, a tick', look: 'four tiny sparks', seconds: 0.18, cost: 'low', intensity: 'subtle', limits: 'Cosmetic.' },
};

// ── Styles ─────────────────────────────────────────────────────────────────────────────────────────────────────

const STYLE_SHAPE: Partial<Record<VfxStyle, VfxSparkShape>> = { retro: 'square', pixel: 'square', fantasy: 'star' };

/**
 * A preset in a style. Styles change looks, never timing or meaning: neon adds light; retro and pixel use square
 * pieces, plain blending and polygon rings (pixel also rounds sizes to whole steps of 3 px); minimal halves the
 * pieces and drops glows and text; fantasy turns sparks into stars and softens colours.
 */
export function styled(effect: VfxEffect, style: VfxStyle | undefined): VfxEffect {
  if (!style || style === 'clean') return effect;
  const parts: VfxPart[] = [];
  for (const p of effect.parts) {
    if (style === 'minimal' && (p.kind === 'glow' || p.kind === 'text' || p.kind === 'screen')) continue;
    if (p.kind === 'sparks') {
      const shape = (p.shape === 'spark' || p.shape === 'dot') && STYLE_SHAPE[style] ? STYLE_SHAPE[style]! : p.shape;
      const count: VfxRange = style === 'minimal' ? halve(p.count) : style === 'neon' ? grow(p.count, 1.25) : p.count;
      const size = style === 'pixel' ? stepped(p.size) : p.size;
      const blend: VfxBlend | undefined = style === 'neon' || style === 'fantasy' ? 'add' : style === 'retro' || style === 'pixel' ? 'normal' : p.blend;
      parts.push({ ...p, shape, count, size, blend });
    } else if (p.kind === 'ring') {
      const sides = style === 'pixel' ? 8 : style === 'retro' ? 12 : p.sides;
      const width = style === 'minimal' ? halfCurve(p.width) : p.width;
      parts.push({ ...p, sides, width, blend: style === 'neon' ? 'add' : style === 'retro' || style === 'pixel' ? 'normal' : p.blend });
    } else if (p.kind === 'slash') {
      parts.push({ ...p, width: style === 'minimal' ? halfCurve(p.width) : p.width, edge: style === 'minimal' || style === 'pixel' ? '' : p.edge, blend: style === 'retro' || style === 'pixel' ? 'normal' : 'add' });
    } else if (p.kind === 'glow' && (style === 'retro' || style === 'pixel')) {
      // A hard disc instead of a soft light.
      parts.push({ kind: 'ring', seconds: p.seconds, delay: p.delay, radius: halfCurve(p.radius), width: 0, fill: true, sides: style === 'pixel' ? 8 : 12, color: p.color, alpha: p.alpha, blend: 'normal' });
    } else parts.push(p);
  }
  if (style === 'neon') parts.unshift({ kind: 'glow', seconds: 0.18, radius: { from: 40, to: 10 }, color: 'main', alpha: { from: 0.5, to: 0 }, blend: 'add' });
  return { ...effect, parts, color: style === 'fantasy' && effect.color ? softened(effect.color) : effect.color };
}

const halve = (r: VfxRange): VfxRange => (typeof r === 'number' ? Math.max(1, Math.round(r / 2)) : [Math.max(1, Math.round(r[0] / 2)), Math.max(1, Math.round(r[1] / 2))]);
const grow = (r: VfxRange, k: number): VfxRange => (typeof r === 'number' ? Math.round(r * k) : [Math.round(r[0] * k), Math.round(r[1] * k)]);
const mapCurve = (c: VfxCurve, f: (v: number) => number): VfxCurve => {
  const m = (r: VfxRange): VfxRange => (typeof r === 'number' ? f(r) : [f(r[0]), f(r[1])]);
  if (typeof c === 'number' || Array.isArray(c)) return m(c);
  return { ...c, from: m(c.from), to: m(c.to), ...(c.mid === undefined ? {} : { mid: m(c.mid) }) };
};
const halfCurve = (c: VfxCurve): VfxCurve => mapCurve(c, (v) => v / 2);
const stepped = (c: VfxCurve): VfxCurve => mapCurve(c, (v) => Math.max(3, Math.round(v / 3) * 3));
const softened = (hex: string): string => (HEX.test(hex) ? `#${shadePacked(parseInt(hex.slice(1), 16), 0.2).toString(16).padStart(6, '0')}` : hex);

/**
 * The effect a `vfx` action or a profile names: a library preset, or one of the game's `effects` (which may build on
 * a preset), in a style. Null when the name is neither (the validator reports it; at run time nothing plays).
 */
export function effectNamed(name: string, profiles: EffectProfile[] | undefined, style: VfxStyle | undefined): (VfxEffect & { scale: number }) | null {
  const own = profiles?.find((p) => p.id === name);
  if (own) {
    const base = own.preset && own.preset in VFX_PRESETS ? styled(VFX_PRESETS[own.preset], own.style ?? style) : null;
    if (!base && !own.parts?.length) return null;
    return {
      parts: [...(base?.parts ?? []), ...(own.parts ?? [])],
      color: own.color ?? base?.color,
      priority: own.priority ?? base?.priority,
      warning: own.warning ?? base?.warning,
      scale: own.scale ?? 1,
    };
  }
  if (name in VFX_PRESETS) return { ...styled(VFX_PRESETS[name as VfxPresetName], style), scale: 1 };
  return null;
}

// ── Checks ─────────────────────────────────────────────────────────────────────────────────────────────────────

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function rangeProblem(r: unknown, low: number, high: number): string | null {
  if (finite(r)) return r < low || r > high ? `${r} is outside ${low} to ${high}` : null;
  if (Array.isArray(r) && r.length === 2 && finite(r[0]) && finite(r[1])) {
    if (r[0] > r[1]) return `the range [${r[0]}, ${r[1]}] runs backwards`;
    return r[0] < low || r[1] > high ? `[${r[0]}, ${r[1]}] is outside ${low} to ${high}` : null;
  }
  return `${JSON.stringify(r)} is not a number or a [low, high] pair of numbers`;
}

function curveProblem(c: unknown, low: number, high: number): string | null {
  if (finite(c) || Array.isArray(c)) return rangeProblem(c, low, high);
  if (!c || typeof c !== 'object') return `${JSON.stringify(c)} is not a number, a range or a curve {from, to}`;
  const o = c as Record<string, unknown>;
  for (const key of Object.keys(o)) if (!['from', 'to', 'mid', 'ease'].includes(key)) return `a curve has no "${key}" (from, to, mid, ease)`;
  if (o.from === undefined || o.to === undefined) return 'a curve needs both "from" and "to"';
  if (o.ease !== undefined && !(VFX_EASES as readonly unknown[]).includes(o.ease)) return `ease "${String(o.ease)}" is not one of ${VFX_EASES.join(', ')}`;
  for (const key of ['from', 'mid', 'to'] as const) {
    if (o[key] === undefined) continue;
    const p = rangeProblem(o[key], low, high);
    if (p) return `${key}: ${p}`;
  }
  return null;
}

function colorProblem(c: unknown): string | null {
  if (typeof c === 'string') return isVfxColor(c) ? null : `colour "${c}" is not "#rrggbb", "main", "light" or "dark"`;
  if (!c || typeof c !== 'object') return `colour ${JSON.stringify(c)} is not a colour or {from, to}`;
  const o = c as Record<string, unknown>;
  if (o.from === undefined || o.to === undefined) return 'a colour curve needs both "from" and "to"';
  for (const key of ['from', 'mid', 'to'] as const) if (o[key] !== undefined && !isVfxColor(o[key])) return `colour ${key} "${String(o[key])}" is not "#rrggbb", "main", "light" or "dark"`;
  if (o.ease !== undefined && !(VFX_EASES as readonly unknown[]).includes(o.ease)) return `ease "${String(o.ease)}" is not one of ${VFX_EASES.join(', ')}`;
  return null;
}

/**
 * What is wrong with an effect's parts: errors that would make it misbehave (non-finite or out-of-range numbers,
 * unknown kinds, blends or eases, too many pieces, too long). Never about references to other things of the game, so
 * an agent can write an effect before what uses it.
 */
export function vfxPartsProblems(parts: unknown): string[] {
  if (!Array.isArray(parts)) return ['"parts" must be a list'];
  const out: string[] = [];
  if (parts.length === 0) out.push('it has no parts');
  if (parts.length > VFX_LIMITS.parts) out.push(`it has ${parts.length} parts; at most ${VFX_LIMITS.parts}`);
  let pieces = 0;
  parts.forEach((raw, i) => {
    const at = `part ${i + 1}`;
    if (!raw || typeof raw !== 'object') return void out.push(`${at} is not an object`);
    const p = raw as Record<string, unknown>;
    const check = (key: string, problem: string | null) => problem && out.push(`${at} (${String(p.kind)}) "${key}": ${problem}`);
    if (!(VFX_PART_KINDS as readonly unknown[]).includes(p.kind)) return void out.push(`${at}: kind "${String(p.kind)}" is not one of ${VFX_PART_KINDS.join(', ')}`);
    if (p.delay !== undefined) check('delay', rangeProblem(p.delay, 0, VFX_LIMITS.delay));
    if (p.blend !== undefined && !(VFX_BLENDS as readonly unknown[]).includes(p.blend)) check('blend', `"${String(p.blend)}" is not one of ${VFX_BLENDS.join(', ')}`);
    const seconds = () => check('seconds', finite(p.seconds) && p.seconds > 0 ? rangeProblem(p.seconds, 0.01, VFX_LIMITS.seconds) : `${JSON.stringify(p.seconds)}: a part's life must be a number above 0 (at most ${VFX_LIMITS.seconds})`);
    const alpha = () => p.alpha !== undefined && check('alpha', curveProblem(p.alpha, 0, 1));
    switch (p.kind) {
      case 'ring':
        seconds();
        check('radius', curveProblem(p.radius, 0, VFX_LIMITS.radius));
        check('width', curveProblem(p.width, 0, VFX_LIMITS.width));
        check('color', colorProblem(p.color));
        alpha();
        if (p.sides !== undefined && !(finite(p.sides) && (p.sides === 0 || (p.sides >= 3 && p.sides <= 12)))) check('sides', 'must be 0 (round) or 3 to 12');
        break;
      case 'slash':
        seconds();
        check('radius', curveProblem(p.radius, 1, VFX_LIMITS.radius));
        check('arc', rangeProblem(p.arc, 10, 360));
        check('width', curveProblem(p.width, 0, VFX_LIMITS.width));
        check('color', colorProblem(p.color));
        if (p.edge !== undefined && p.edge !== '') check('edge', colorProblem(p.edge));
        if (p.turn !== undefined) check('turn', rangeProblem(p.turn, -360, 360));
        if (p.taper !== undefined) check('taper', finite(p.taper) ? rangeProblem(p.taper, 0, 0.5) : 'must be a number from 0 to 0.5');
        if (p.sweepSeconds !== undefined) check('sweepSeconds', finite(p.sweepSeconds) ? rangeProblem(p.sweepSeconds, 0.01, finite(p.seconds) ? p.seconds : VFX_LIMITS.seconds) : 'must be a number of seconds');
        alpha();
        break;
      case 'sparks': {
        check('count', rangeProblem(p.count, 1, VFX_LIMITS.sparks));
        if (p.seconds !== undefined) check('seconds', rangeProblem(p.seconds, 0, VFX_LIMITS.seconds));
        if (p.rate !== undefined) check('rate', curveProblem(p.rate, 0, 1000));
        check('life', rangeProblem(p.life, 0.01, VFX_LIMITS.seconds));
        check('speed', rangeProblem(p.speed, 0, VFX_LIMITS.speed));
        check('spread', rangeProblem(p.spread, 0, 180));
        check('size', curveProblem(p.size, 0, VFX_LIMITS.size));
        if (p.speedCurve !== undefined) check('speedCurve', curveProblem(p.speedCurve, -4, 4));
        if (p.spin !== undefined) check('spin', curveProblem(p.spin, -3600, 3600));
        if (p.gravity !== undefined) check('gravity', rangeProblem(p.gravity, -VFX_LIMITS.gravity, VFX_LIMITS.gravity));
        if (p.offset !== undefined) check('offset', rangeProblem(p.offset, 0, VFX_LIMITS.radius));
        check('color', colorProblem(p.color));
        if (!(VFX_SPARK_SHAPES as readonly unknown[]).includes(p.shape)) check('shape', `"${String(p.shape)}" is not one of ${VFX_SPARK_SHAPES.join(', ')}`);
        alpha();
        pieces += finite(p.count) ? p.count : Array.isArray(p.count) && finite(p.count[1]) ? p.count[1] : 0;
        break;
      }
      case 'glow':
        seconds();
        check('radius', curveProblem(p.radius, 0, VFX_LIMITS.radius));
        check('color', colorProblem(p.color));
        alpha();
        break;
      case 'beam':
        seconds();
        check('width', curveProblem(p.width, 0, VFX_LIMITS.width));
        check('color', colorProblem(p.color));
        alpha();
        break;
      case 'ghost':
        seconds();
        if (p.color !== undefined) check('color', colorProblem(p.color));
        if (p.alpha !== undefined) check('alpha', rangeProblem(p.alpha, 0, 1));
        break;
      case 'shake':
        check('strength', rangeProblem(p.strength, 0, VFX_LIMITS.shake));
        if (p.axis !== undefined && !['both', 'side', 'up'].includes(p.axis as string)) check('axis', 'must be both, side or up');
        break;
      case 'hitstop':
        check('seconds', rangeProblem(p.seconds, 0, VFX_LIMITS.hitstop));
        break;
      case 'flash':
        check('color', colorProblem(p.color));
        check('seconds', rangeProblem(p.seconds, 0.01, VFX_LIMITS.seconds));
        break;
      case 'screen':
        check('color', colorProblem(p.color));
        check('alpha', rangeProblem(p.alpha, 0, VFX_LIMITS.screenAlpha));
        check('seconds', rangeProblem(p.seconds, 0.05, 1));
        break;
      case 'punch':
        check('amount', rangeProblem(p.amount, 0, VFX_LIMITS.punch));
        break;
      case 'sound':
        if (typeof p.sound !== 'string' || !p.sound) out.push(`${at} (sound): "sound" must name a sound`);
        if (p.volume !== undefined) check('volume', rangeProblem(p.volume, 0, 1));
        break;
      case 'text':
        if (typeof p.text !== 'string' || p.text.length > VFX_LIMITS.text) out.push(`${at} (text): "text" must be a text of at most ${VFX_LIMITS.text} characters`);
        check('color', colorProblem(p.color));
        check('size', rangeProblem(p.size, 6, 120));
        break;
    }
  });
  if (pieces > VFX_LIMITS.sparksPerEffect) out.push(`its sparks parts let out up to ${pieces} pieces; at most ${VFX_LIMITS.sparksPerEffect} for one effect`);
  return out;
}

/** What is wrong with one of the game's named effects (GameProject.effects). */
export function profileProblems(p: unknown): string[] {
  if (!p || typeof p !== 'object') return ['an effect must be an object'];
  const o = p as Record<string, unknown>;
  const out: string[] = [];
  if (typeof o.id !== 'string' || !o.id) out.push('an effect needs an "id"');
  if (o.preset !== undefined && !(VFX_PRESET_NAMES as unknown[]).includes(o.preset)) out.push(`preset "${String(o.preset)}" is not in the library (${VFX_PRESET_NAMES.join(', ')})`);
  if (o.style !== undefined && !(VFX_STYLES as readonly unknown[]).includes(o.style)) out.push(`style "${String(o.style)}" is not one of ${VFX_STYLES.join(', ')}`);
  if (o.preset === undefined && o.parts === undefined) out.push('it needs a "preset", "parts", or both');
  if (o.parts !== undefined) out.push(...vfxPartsProblems(o.parts));
  if (o.color !== undefined && !(typeof o.color === 'string' && HEX.test(o.color))) out.push(`colour "${String(o.color)}" is not "#rrggbb"`);
  if (o.scale !== undefined) {
    const s = rangeProblem(o.scale, 0.1, 5);
    if (s) out.push(`scale: ${s}`);
  }
  if (o.warning !== undefined && typeof o.warning !== 'boolean') out.push('warning must be true or false');
  if (o.priority !== undefined && !(VFX_PRIORITIES as readonly unknown[]).includes(o.priority)) out.push(`priority "${String(o.priority)}" is not one of ${VFX_PRIORITIES.join(', ')}`);
  return out;
}

/**
 * About how much an effect costs, in "pieces" (a particle 1, a ring or glow 2, a slash 6, a beam 3, a ghost 2,
 * a screen tint 8): the editor shows it, and the validator's quality note fires past 120.
 */
export function vfxCost(effect: { parts: VfxPart[] }, scale = 1): number {
  let cost = 0;
  for (const p of effect.parts) {
    if (p.kind === 'sparks') cost += typeof p.count === 'number' ? p.count : p.count[1];
    else if (p.kind === 'ring' || p.kind === 'glow' || p.kind === 'ghost') cost += 2;
    else if (p.kind === 'slash') cost += 6;
    else if (p.kind === 'beam') cost += 3;
    else if (p.kind === 'screen') cost += 8;
  }
  void scale;
  return cost;
}

/** The longest an effect lasts, seconds (a part's delay plus its life). */
export function vfxSeconds(effect: { parts: VfxPart[] }): number {
  let most = 0;
  for (const p of effect.parts) {
    const life = p.kind === 'sparks' ? (p.seconds ?? 0) + (Array.isArray(p.life) ? p.life[1] : p.life) : 'seconds' in p ? p.seconds : 0;
    most = Math.max(most, (p.delay ?? 0) + life);
  }
  return most;
}

/** What is wrong with a particles behavior's lifetime `curves` (D1). */
export function particleCurvesProblems(curves: unknown): string[] {
  if (curves === undefined) return [];
  if (!curves || typeof curves !== 'object' || Array.isArray(curves)) return ['"curves" must be an object such as {"size": {"from": 1, "to": 0}}'];
  const out: string[] = [];
  const limits: Record<string, [number, number]> = { size: [0, 20], alpha: [0, 1], speed: [-4, 4], spin: [-3600, 3600] };
  for (const [key, value] of Object.entries(curves as Record<string, unknown>)) {
    if (key === 'color') {
      const p = colorProblem(value);
      if (p) out.push(`curves.color: ${p}`);
    } else if (limits[key]) {
      const p = curveProblem(value, limits[key][0], limits[key][1]);
      if (p) out.push(`curves.${key}: ${p}`);
    } else out.push(`curves has no "${key}" (size, alpha, speed, spin, color)`);
  }
  return out;
}

/** What is wrong with a streak or afterimage behavior's numbers (D2, D3). */
export function trailProblems(b: Record<string, unknown>): string[] {
  const out: string[] = [];
  const num = (key: string, low: number, high: number, optional = false) => {
    if (optional && b[key] === undefined) return;
    const p = rangeProblem(b[key], low, high);
    if (p || !finite(b[key])) out.push(`"${key}": ${p ?? 'must be one number'}`);
  };
  if (b.when !== undefined && !['always', 'moving', 'fast', 'dashing'].includes(b.when as string)) out.push(`"when" must be always, moving, fast or dashing, not "${String(b.when)}"`);
  num('speed', 0, 20000, true);
  if (b.type === 'streak') {
    num('width', 0.5, VFX_LIMITS.streakWidth);
    num('seconds', 0.02, VFX_LIMITS.streakSeconds);
    num('minDistance', 1, 200, true);
    const c = colorProblem(b.color);
    if (c || b.color === 'main' || b.color === 'light' || b.color === 'dark') out.push(`"color": ${c ?? 'must be "#rrggbb"'}`);
    if (b.endColor !== undefined && b.endColor !== '' && !(typeof b.endColor === 'string' && HEX.test(b.endColor))) out.push('"endColor" must be "#rrggbb" or ""');
    if (b.blend !== undefined && !(VFX_BLENDS as readonly unknown[]).includes(b.blend)) out.push(`"blend" must be one of ${VFX_BLENDS.join(', ')}`);
  } else {
    num('every', 0.02, 2);
    num('fade', 0.03, VFX_LIMITS.seconds);
    num('count', 1, VFX_LIMITS.afterimageCount);
    num('alpha', 0, 1, true);
    if (b.color !== undefined && b.color !== '' && !(typeof b.color === 'string' && HEX.test(b.color))) out.push('"color" must be "#rrggbb" or "" (its own colours)');
  }
  return out;
}
