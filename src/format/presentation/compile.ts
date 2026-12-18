/**
 * Compiles (identity, variant, theme, palette, seed) to the EXISTING declarative vector-v1 art (format/art.ts). Pure and
 * deterministic: equal requests give byte-identical art, so assets are content-addressed and re-requests are idempotent.
 * Nothing is executed at game time; the art is rasterised once by the official art pipeline and stored as a normal image asset.
 */
import type { ArtShape, VectorArt } from '../art';
import { ART_LIMITS } from '../art';
import { identityDef, type IdentityArt, type Part, type Role } from './identities';
import { darken, jitter, lighten, mix, theme as themeById, type Naturals, type Palette, type Theme } from './themes';

export interface VisualRequest { identity: string; theme: string; variant?: string; palette?: string | Partial<Palette>; seed?: number }
export interface Compiled { surface?: string; slice?: number; art: VectorArt; id: string; width: number; height: number; shapes: number; theme: string; palette: string; variant: string }
export class PresentationError extends Error { code: string; path: string; suggestion: string; constructor(code: string, path: string, message: string, suggestion: string) { super(`${message} Fix: ${suggestion}`); this.code = code; this.path = path; this.suggestion = suggestion; } }

const HEX = /^#[0-9a-f]{6}$/i;
export function resolvePalette(t: Theme, p?: string | Partial<Palette>): { name: string; palette: Palette } {
  if (p === undefined) return { name: t.defaultPalette, palette: t.palettes[t.defaultPalette] };
  if (typeof p === 'string') {
    const found = t.palettes[p];
    if (!found) throw new PresentationError('presentation.palette', 'palette', `Theme ${t.id} has no palette "${p}".`, `Use one of: ${Object.keys(t.palettes).join(', ')}, or give colours {main,accent,...}.`);
    return { name: p, palette: found };
  }
  const base = t.palettes[t.defaultPalette], out: Palette = { ...base };
  for (const [k, v] of Object.entries(p)) {
    if (!(k in base)) throw new PresentationError('presentation.palette', `palette.${k}`, `Unknown palette field ${k}.`, 'Use main, second, accent, dark, light, water, skin.');
    if (typeof v !== 'string' || !HEX.test(v)) throw new PresentationError('presentation.palette', `palette.${k}`, 'Colours are #RRGGBB.', 'Example: {"main":"#ff8a3d"}.');
    (out as unknown as Record<string, string>)[k] = v;
  }
  return { name: 'custom', palette: out };
}
/** role -> colour for a palette. */
function ramp(p: Palette, seed: number, n: Naturals): Record<Role, string> {
  const main = seed ? jitter(p.main, seed, 0.05) : p.main;
  const nat = (c: string) => mix(c, p.main, 0.12);
  return {
    leaf: nat(n.leaf), leaf2: lighten(nat(n.leaf), 0.3), stone: nat(n.stone), stone2: lighten(nat(n.stone), 0.3), wood: nat(n.wood), wood2: lighten(nat(n.wood), 0.28), gold: nat(n.gold), gold2: darken(nat(n.gold), 0.18), cloud: p.light,
    hull: main, hull2: lighten(main, 0.28), trim: p.second, accent: p.accent, dark: p.dark, light: p.light,
    glass: mix(p.light, p.water, 0.55), skin: p.skin ?? mix(p.light, p.second, 0.35), glow: lighten(p.accent, 0.25), shadow: '#000000', water: p.water,
  };
}
const r1 = (n: number) => Math.round(n * 10) / 10;
function chaikin(pts: number[], times: number, closed = true): number[] {
  let p = pts;
  for (let k = 0; k < times; k++) {
    if (p.length / 2 * 2 > ART_LIMITS.points) break; // would exceed 64 pairs
    const out: number[] = [], n = p.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n; if (!closed && j === 0) break;
      const x0 = p[i * 2], y0 = p[i * 2 + 1], x1 = p[j * 2], y1 = p[j * 2 + 1];
      out.push(0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1, 0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1);
    }
    p = out;
  }
  return p;
}
const CRISP = new Set(['mine', 'gem', 'star', 'spikes', 'crate', 'building', 'platform', 'door', 'key', 'coin', 'shield', 'chest', 'spaceship', 'drone', 'car', 'rock']);
const NOFILL: Role[] = [];
export function visualId(r: VisualRequest, variant: string, paletteName: string): string {
  const s = [r.identity, variant, r.theme, paletteName, r.seed ? 's' + (r.seed >>> 0).toString(36) : ''].filter(Boolean).join('-');
  return 'pv-' + s.replace(/[^a-z0-9-]/gi, '').toLowerCase();
}
export function compile(req: VisualRequest): Compiled {
  const def = identityDef(req.identity);
  if (!def) throw new PresentationError('presentation.identity', 'identity', `Unknown identity "${req.identity}".`, 'Call suggest_visuals or read the presentation catalogue for the supported identities.');
  const th = themeById(req.theme);
  if (!th) throw new PresentationError('presentation.theme', 'theme', `Unknown theme "${req.theme}".`, 'Use candy-cartoon, pixel-retro, neon-grid or storybook.');
  const variant = req.variant ?? def.variants[0];
  if (!def.variants.includes(variant)) throw new PresentationError('presentation.variant', 'variant', `${def.id} has no variant "${variant}".`, `Use one of: ${def.variants.join(', ')}.`);
  if (req.seed !== undefined && (!Number.isFinite(req.seed) || req.seed < 0 || req.seed > 0xffffffff)) throw new PresentationError('presentation.seed', 'seed', 'seed is a whole number 0–4294967295.', 'Omit it for the default variation.');
  const { name: palName, palette } = resolvePalette(th, req.palette);
  const art = compileParts(def.build(variant), th, palette, req.seed ?? 0, CRISP.has(def.id));
  const margin = th.kit.glow ? 5 : th.kit.outline ? Math.ceil(th.kit.outline) + 1 : 2;
  // For interface identities (button, panel): the colour of the face that text will sit on, so labels can be made readable against it.
  const face = def.family === 'ui' ? ramp(palette, req.seed ?? 0, th.naturals)[variant === 'dark' ? 'dark' : 'hull'] : undefined;
  const surface = face ? (th.kit.darkFill ? mix(face, palette.dark, th.kit.darkFill) : face) : undefined;
  return { ...(surface ? { surface } : {}), ...(def.slice ? { slice: Math.round((def.slice + margin) * th.kit.scale) } : {}), art, id: visualId(req, variant, palName), width: art.width, height: art.height, shapes: art.shapes.length, theme: th.id, palette: palName, variant };
}
/** Empty border (in art units) the compiler adds around every drawing so strokes and glow are never clipped. */
export const artMargin = (th: Theme): number => (th.kit.glow ? 5 : th.kit.outline ? Math.ceil(th.kit.outline) + 1 : 2);
/** Parts -> vector-v1 art in a theme's style kit. Shared by identities and by environment backdrops. */
export function compileParts(art0: IdentityArt, th: Theme, palette: Palette, seed: number, crisp: boolean, scale?: number): VectorArt {
  const colors = ramp(palette, seed, th.naturals), kit = scale ? { ...th.kit, scale } : th.kit;
  // art size: units * scale; keep within ART_LIMITS side, add a margin so strokes/glow are never clipped.
  const margin = kit.glow ? 5 : kit.outline ? Math.ceil(kit.outline) + 1 : 2;
  const S = kit.scale, W = Math.round((art0.w + margin * 2) * S), H = Math.round((art0.h + margin * 2) * S);
  const snap = (v: number) => (kit.grid ? Math.round(v / kit.grid) * kit.grid : r1(v));
  const X = (u: number) => snap((u + margin) * S), Y = (u: number) => snap((u + margin) * S);
  const ink = darken(palette.dark, 0.35);
  const out: ArtShape[] = [];
  const fillFor = (role: Role, c: string, vertical = true): ArtShape['fill'] => {
    if (kit.darkFill && role !== 'glow') return mix(c, palette.dark, kit.darkFill);
    if (kit.gradient && ['hull', 'hull2', 'trim', 'accent', 'skin', 'water', 'leaf', 'leaf2', 'stone', 'stone2', 'wood', 'wood2', 'gold', 'gold2', 'cloud'].includes(role)) return { from: lighten(c, kit.outline ? 0.2 : 0.14), to: darken(c, kit.outline ? 0.14 : 0.1), vertical };
    return c;
  };
  const edge = (role: Role, c: string): { stroke?: string; lineWidth?: number } => {
    if (kit.glow) return role === 'shadow' || role === 'water' ? {} : { stroke: lighten(c, role === 'glow' ? 0.5 : 0.05), lineWidth: r1(kit.outline * S * 0.9) };
    if (!kit.outline || role === 'shadow' || role === 'light' || role === 'glow' || role === 'water') return {};
    return { stroke: ink, lineWidth: kit.grid ? kit.grid : r1(kit.outline * S) };
  };
  const push = (s: ArtShape) => { if (out.length < ART_LIMITS.shapes) out.push(s); };
  const pushGlow = (shape: ArtShape, c: string, base: number) => { if (kit.glow && out.length < ART_LIMITS.shapes - 12) push({ ...shape, fill: undefined, stroke: c, lineWidth: r1(base * 3.2), opacity: 0.2 }); };
  const rounding = crisp ? Math.min(kit.round, 1) : kit.round;
  for (const part of art0.parts as Part[]) {
    const role = part.role, c = colors[role];
    if (role === 'shadow') { if (kit.shadowOpacity > 0 && part.t === 'e') push({ kind: 'ellipse', x: X(part.x - part.rx), y: Y(part.y - part.ry), width: snap(part.rx * 2 * S), height: snap(part.ry * 2 * S), fill: '#000000', opacity: part.o ?? kit.shadowOpacity }); continue; }
    const opacity = part.o ?? (role === 'light' ? kit.lightOpacity : 1);
    if (kit.glow && role === 'light' && part.t !== 'l' && !(part.t === 'e' && part.keep)) { // neon: highlight parts become thin edge lines, not fills
      continue;
    }
    if (part.t === 'e') {
      const sh: ArtShape = { kind: 'ellipse', x: X(part.x - part.rx), y: Y(part.y - part.ry), width: Math.max(1, snap(part.rx * 2 * S)), height: Math.max(1, snap(part.ry * 2 * S)), fill: part.keep ? c : fillFor(role, c), opacity: opacity === 1 ? undefined : opacity, ...(part.keep ? {} : edge(role, c)) };
      if (kit.glow && ['hull', 'hull2', 'trim', 'accent', 'leaf', 'stone', 'wood', 'gold', 'cloud'].includes(role)) pushGlow(sh, c, kit.outline * S);
      push(sh);
    } else if (part.t === 'r') {
      const sh: ArtShape = { kind: 'rect', x: X(part.x), y: Y(part.y), width: Math.max(1, snap(part.w * S)), height: Math.max(1, snap(part.h * S)), radius: kit.round === 0 ? 0 : r1((part.rad ?? 0) * S * (kit.round === 2 ? 1.5 : 1)), fill: fillFor(role, c), opacity: opacity === 1 ? undefined : opacity, ...edge(role, c) };
      if (kit.glow && ['hull', 'hull2', 'trim', 'accent', 'leaf', 'stone', 'wood', 'gold', 'cloud'].includes(role)) pushGlow(sh, c, kit.outline * S);
      push(sh);
    } else if (part.t === 'p') {
      let pts = rounding ? chaikin(part.pts, rounding) : part.pts;
      const flat = pts.map((v, i) => (i % 2 ? Y(v) : X(v)));
      const pairs = flat.length / 2; if (pairs < 3 || pairs > ART_LIMITS.points) continue;
      const sh: ArtShape = { kind: 'polygon', points: flat, fill: fillFor(role, c), opacity: opacity === 1 ? undefined : opacity, ...edge(role, c) };
      if (kit.glow && ['hull', 'hull2', 'trim', 'accent', 'leaf', 'stone', 'wood', 'gold', 'cloud'].includes(role)) pushGlow(sh, c, kit.outline * S);
      push(sh); void pts; pts = [];
    } else {
      const flat = part.pts.map((v, i) => (i % 2 ? Y(v) : X(v)));
      const pairs = flat.length / 2; if (pairs < 2 || pairs > ART_LIMITS.points) continue;
      const lw = r1((part.w ?? 2) * S * (kit.grid ? 1 : 0.8));
      if (lw <= 0) continue;
      const col = role === 'light' || role === 'glow' ? lighten(c, 0.1) : role === 'dark' ? (kit.glow ? mix(c, palette.light, 0.3) : c) : c;
      push({ kind: 'line', points: flat, stroke: col, lineWidth: Math.max(kit.grid ? kit.grid : 1, lw), opacity: opacity === 1 ? undefined : opacity });
    }
  }
  void NOFILL;
  return { width: W, height: H, shapes: out.map(strip) };
}
function strip(s: ArtShape): ArtShape { const o: Record<string, unknown> = {}; for (const [k, v] of Object.entries(s)) if (v !== undefined) o[k] = v; return o as unknown as ArtShape; }

/**
 * Idle animation recipes: a few extra pictures of the same art, each a small shift/stretch of the shapes (as fractions
 * of the picture), shown in turn by the existing image `frames` animation. Pure presentation: the picture is stretched to
 * the object's own box, so the declared hitbox never moves. Frame 0 is the art itself. Amplitudes are deliberately small
 * (a few percent) so the motion supports the object rather than shaking it; `calm` makes reduced motion show frame 0 only.
 */
export interface AnimationRecipe { fps: number; anchor: 'center' | 'bottom'; /** [dx, dy, sx, sy] per extra picture */ poses: [number, number, number, number][]; /** order the pictures play in (0 is the base art) */ order: number[] }
export const ANIMATION_RECIPES: Record<string, AnimationRecipe> = {
  buoyancy: { fps: 3, anchor: 'center', poses: [[0.014, 0.008, 1.01, 0.99], [-0.014, -0.006, 0.99, 1.01]], order: [0, 1, 0, 2] },
  drift: { fps: 2.5, anchor: 'center', poses: [[0.012, 0.01, 1, 1], [-0.012, -0.01, 1, 1]], order: [0, 1, 0, 2] },
  bob: { fps: 3, anchor: 'center', poses: [[0, -0.03, 1, 1]], order: [0, 1] },
  'idle-bob': { fps: 2.5, anchor: 'bottom', poses: [[0, 0, 1.03, 0.96]], order: [0, 1] },
  hover: { fps: 4, anchor: 'center', poses: [[0, -0.03, 1, 1], [0, 0.02, 1, 1]], order: [0, 1, 0, 2] },
  flap: { fps: 6, anchor: 'center', poses: [[0, -0.03, 1.05, 0.93]], order: [0, 1] },
  drive: { fps: 6, anchor: 'center', poses: [[0.008, 0, 1, 1.01]], order: [0, 1] },
  thrust: { fps: 8, anchor: 'center', poses: [[0, 0.012, 0.99, 1.025]], order: [0, 1] },
  'float-shine': { fps: 3, anchor: 'center', poses: [[0, -0.045, 1.02, 1.02]], order: [0, 1] },
  'spin-shine': { fps: 4, anchor: 'center', poses: [[0, 0, 0.82, 1], [0, 0, 0.55, 1]], order: [0, 1, 2, 1] },
  pulse: { fps: 3, anchor: 'center', poses: [[0, 0, 1.07, 1.07]], order: [0, 1] },
  squash: { fps: 3, anchor: 'bottom', poses: [[0, 0, 1.06, 0.92]], order: [0, 1] },
  sway: { fps: 2, anchor: 'bottom', poses: [[0.02, 0, 1, 1], [-0.02, 0, 1, 1]], order: [0, 1, 0, 2] },
  swirl: { fps: 3, anchor: 'center', poses: [[0, 0, 0.94, 1.04], [0, 0, 1.04, 0.94]], order: [0, 1, 0, 2] },
  menace: { fps: 3, anchor: 'bottom', poses: [[0, 0, 1.04, 0.95]], order: [0, 1] },
  ripple: { fps: 2.5, anchor: 'center', poses: [[0.02, 0, 1.02, 1], [-0.02, 0, 0.98, 1]], order: [0, 1, 0, 2] },
};
/** One extra picture of an art: every shape shifted and stretched about the anchor (a copy; the art is not changed). */
export function poseArt(art: VectorArt, pose: [number, number, number, number], anchor: 'center' | 'bottom'): VectorArt {
  const [fx, fy, sx, sy] = pose, ax = art.width / 2, ay = anchor === 'bottom' ? art.height * 0.95 : art.height / 2;
  const dx = fx * art.width, dy = fy * art.height, r = (v: number) => Math.round(v * 10) / 10;
  const px = (x: number) => r(ax + (x - ax) * sx + dx), py = (y: number) => r(ay + (y - ay) * sy + dy);
  const shapes = art.shapes.map((s): ArtShape => {
    const n: ArtShape = { ...s };
    if (s.points) n.points = s.points.map((v, i) => (i % 2 ? py(v) : px(v)));
    if (s.x !== undefined && s.width !== undefined && s.y !== undefined && s.height !== undefined) {
      n.x = px(s.x); n.y = py(s.y); n.width = r(s.width * sx); n.height = r(s.height * sy);
    }
    return n;
  });
  return { width: art.width, height: art.height, shapes };
}
