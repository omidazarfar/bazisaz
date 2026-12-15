/**
 * M4.A environments: a backdrop (one cached vector-v1 image per scene, composed of semantic parts so it follows the theme's
 * style kit) plus deterministic decor placement from the identity library. Pure and seeded: the same request always gives the
 * same scene. Decor is only ever placed OUTSIDE the declared keep-clear rectangles (the playfield), never overlaps the
 * playfield, and is tagged "decor" with no behaviours, so it cannot be mistaken for, or act as, a hazard.
 */
import type { IdentityArt, Part } from './identities';
export const ENVIRONMENT_KINDS = ['river', 'meadow', 'space', 'city', 'cave', 'arena'] as const;
export type EnvironmentKind = (typeof ENVIRONMENT_KINDS)[number];
export interface Rect { x: number; y: number; width: number; height: number }
export interface DecorItem { identity: string; variant: string; x: number; y: number; width: number; height: number; z: number }
/** A tiling layer that slides (water, stars). `art` is one tile drawn 1 unit = 8 px, transparent, never crossing its own edge. */
export interface FlowLayer { art: IdentityArt; vx: number; vy: number }
/**
 * The art covers MORE than the scene: the runtime shows up to 1.6x the design height (tall phones) and 1.6x its width (wide
 * screens), centred over the world, so `art` spans the scene plus EXTENT on every side. `box` is where unit 0 of the art sits
 * in scene pixels (the object that shows it adds the art's own margin). `front` is drawn above the flow layer (river banks).
 */
export interface Environment { kind: EnvironmentKind; art: IdentityArt; box: Rect; decor: DecorItem[]; about: string; flow?: FlowLayer; front?: IdentityArt }
/** How far beyond the scene (as a fraction of its width and height, each side) the backdrop and decor reach. */
export const EXTENT = 0.3;
export const UNIT = 8;

export function rng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const E = (x: number, y: number, rx: number, ry: number, role: Part['role'], o?: number): Part => ({ t: 'e', x, y, rx, ry, role, o });
const star = (x: number, y: number, rx: number, ry: number, o: number): Part => ({ t: 'e', x, y, rx, ry, role: 'light', o, keep: true });
const R = (x: number, y: number, w: number, h: number, role: Part['role'], rad = 0, o?: number): Part => ({ t: 'r', x, y, w, h, role, rad, o });
const P = (pts: number[], role: Part['role'], o?: number): Part => ({ t: 'p', pts, role, o });
const L = (pts: number[], role: Part['role'], w = 2, o?: number): Part => ({ t: 'l', pts, role, w, o });
const wave = (x0: number, x1: number, y: number, amp: number, n: number): number[] => { const out: number[] = []; for (let i = 0; i <= n; i++) out.push(x0 + ((x1 - x0) * i) / n, y + (i % 2 ? amp : -amp)); return out; };
const shift = (parts: Part[], dx: number, dy: number): Part[] => parts.map((q) => {
  if (q.t === 'e' || q.t === 'r') return { ...q, x: q.x + dx, y: q.y + dy };
  return { ...q, pts: q.pts.map((v, i) => v + (i % 2 ? dy : dx)) };
});

/** Backdrop parts in UNITS (1 unit = 8 scene px), drawn scene-relative and shifted into the wider art, plus decor placement. */
export function environment(kind: EnvironmentKind, sceneW: number, sceneH: number, seed: number, density: number, keepClear: Rect[]): Environment {
  const U = UNIT, sw = Math.max(8, Math.round(sceneW / U)), sh = Math.max(8, Math.round(sceneH / U));
  const ex = Math.round(sw * EXTENT), ey = Math.round(sh * EXTENT), EW = sw + 2 * ex, EH = sh + 2 * ey;
  const EX = ey * U, more = 1 + EXTENT * 2 * 0.9;
  const rand = rng(seed * 7919 + kind.length * 131 + sceneW + sceneH);
  const rx = () => -ex + rand() * EW, ry = () => -ey + rand() * EH;
  const parts: Part[] = [];
  const decor: DecorItem[] = [];
  const box: Rect = { x: -ex * U, y: -ey * U, width: EW * U, height: EH * U };
  const out = (extra: Partial<Environment> & { about: string }, drawn: Part[]): Environment => ({ kind, art: { w: EW, h: EH, parts: shift(drawn, ex, ey) }, box, decor, ...extra });
  const free = (x: number, y: number, w: number, h: number) => !keepClear.some((k) => x < k.x + k.width && x + w > k.x && y < k.y + k.height && y + h > k.y);
  const place = (identity: string, variant: string, w: number, h: number, region: Rect, count: number, z: number) => {
    for (let i = 0, tries = 0; i < count && tries < count * 12; tries++) {
      const jw = w * (0.8 + rand() * 0.45), jh = h * (jw / w);
      const x = Math.round(region.x + rand() * Math.max(0, region.width - jw)), y = Math.round(region.y + ((i + rand() * 0.8) / count) * Math.max(1, region.height - jh));
      if (x < -sceneW * EXTENT || y < -EX || x + jw > sceneW * (1 + EXTENT) || y + jh > sceneH + EX) continue;
      if (!free(x, y, jw, jh)) continue;
      decor.push({ identity, variant, x, y, width: Math.round(jw), height: Math.round(jh), z }); i++;
    }
  };
  const d = Math.max(0, Math.min(1, density));
  const band = (f0: number, f1: number): Rect => ({ x: 0, y: f0 * sceneH, width: sceneW, height: (f1 - f0) * sceneH });
  const full: Rect = { x: 0, y: -EX, width: sceneW, height: sceneH + 2 * EX };
  if (kind === 'river') {
    const bank = Math.round(sw * 0.125);
    parts.push(R(-ex, -ey, EW, EH, 'water'));
    // Slow broad light patches give the water depth; the small moving highlights are the flow layer.
    for (let i = 0; i < 9; i++) parts.push(E(bank + 6 + rand() * (sw - 2 * bank - 12), ry(), 8 + rand() * 10, 3 + rand() * 4, 'light', 0.12));
    const front: Part[] = [R(-ex, -ey, bank + ex, EH, 'leaf'), R(sw - bank, -ey, bank + ex, EH, 'leaf'), R(bank - 1.6, -ey, 1.6, EH, 'light', 0, 0.75), R(sw - bank, -ey, 1.6, EH, 'light', 0, 0.75)];
    for (let i = 0; i < 10; i++) { const y = -ey + (i + 0.2 + rand() * 0.6) * (EH / 10), a = 0.5 + rand() * 0.6, n = 3 + Math.floor(rand() * 3) * 2; front.push(L(wave(bank - 0.5, bank + 2.5 + rand() * 3, y, a, n), 'light', 1.1, 0.5), L(wave(sw - bank - 2.5 - rand() * 3, sw - bank + 0.5, y + 6 * rand(), a, n), 'light', 1.1, 0.5)); }
    for (let i = 0; i < 16; i++) { const left = i % 2 === 0, x = left ? -ex + rand() * (bank + ex - 2) : sw - bank + 1 + rand() * (bank + ex - 2); front.push(E(x, ry(), 3 + rand() * 3, 1.6 + rand() * 1.4, 'light', 0.22)); }
    // One tile of small wave highlights (kept inside its own edges so the tile repeats without a seam), sliding downstream.
    const tw = sw, th = 48, tile: Part[] = [];
    for (let i = 0; i < 20; i++) { const w = 6 + rand() * 10, x = 1 + rand() * (tw - w - 2), y = 3 + rand() * (th - 6); tile.push(L([x, y, x + w * 0.33, y - 1.2, x + w * 0.66, y + 1.2, x + w, y], 'light', 1.1, 0.4)); }
    const bw = bank * U;
    const reach = sceneW * 0.1, sideL = { ...full, x: -reach, width: bw * 0.9 + reach }, sideR = { ...full, x: sceneW - bw * 0.9, width: bw * 0.9 + reach };
    place('tree', 'round', bw * 0.82, bw * 1.05, sideL, Math.round(7 * d * more), -60);
    place('tree', 'round', bw * 0.82, bw * 1.05, sideR, Math.round(7 * d * more), -60);
    place('bush', 'flowering', bw * 0.7, bw * 0.52, sideL, Math.round(6 * d * more), -59);
    place('bush', 'round', bw * 0.7, bw * 0.52, sideR, Math.round(6 * d * more), -59);
    place('rock', 'pebbles', bw * 0.5, bw * 0.3, { ...full, x: bw * 0.35, width: bw * 0.6 }, Math.round(3 * d * more), -58);
    return out({ about: 'River with grassy banks, foam and flowing water; trees, bushes and pebbles on the banks only.', flow: { art: { w: tw, h: th, parts: tile }, vx: 0, vy: 110 }, front: { w: EW, h: EH, parts: shift(front, ex, ey) } }, parts);
  }
  if (kind === 'meadow') {
    parts.push(R(-ex, -ey, EW, EH, 'water'), R(-ex, -ey, EW, sh * 0.55 + ey, 'cloud', 0, 0.55));
    parts.push(E(sw * 0.2, sh * 0.62, sw * 0.55, sh * 0.2, 'leaf2'), E(sw * 0.78, sh * 0.66, sw * 0.6, sh * 0.22, 'leaf'), R(-ex, sh * 0.7, EW, sh * 0.3 + ey, 'leaf'), R(-ex, sh * 0.7, EW, 2.2, 'leaf2'));
    for (let i = 0; i < 26; i++) parts.push(E(rx(), sh * 0.74 + rand() * (sh * 0.24 + ey), 0.9, 0.9, rand() > 0.5 ? 'accent' : 'trim'));
    parts.push(E(sw * 0.82, sh * 0.14, 6, 6, 'gold'));
    const wide = (r: Rect): Rect => ({ ...r, x: -sceneW * EXTENT, width: sceneW * (1 + 2 * EXTENT) });
    place('cloud', 'puffy', sceneW * 0.28, sceneW * 0.14, wide({ ...band(0, 0.4), y: -EX }), Math.round(4 * d), -70);
    place('tree', 'round', sceneW * 0.14, sceneW * 0.18, wide(band(0.5, 0.7)), Math.round(5 * d), -60);
    place('bush', 'flowering', sceneW * 0.1, sceneW * 0.075, wide({ ...band(0.62, 0.92), height: sceneH * 0.3 + EX }), Math.round(8 * d), -59);
    return out({ about: 'Meadow with sky, rolling hills, flowers, clouds and trees outside the playfield.' }, parts);
  }
  if (kind === 'space') {
    parts.push(R(-ex, -ey, EW, EH, 'dark'), E(sw * 0.3, sh * 0.28, sw * 0.7, sh * 0.18, 'accent', 0.16), E(sw * 0.78, sh * 0.7, sw * 0.6, sh * 0.2, 'trim', 0.16));
    for (let i = 0; i < 60; i++) parts.push(star(rx(), ry(), 0.25 + rand() * 0.55, 0.25 + rand() * 0.55, 0.35 + rand() * 0.6));
    const stars: Part[] = [];
    for (let i = 0; i < 26; i++) stars.push(star(2 + rand() * (sw - 4), 2 + rand() * 60, 0.3 + rand() * 0.5, 0.3 + rand() * 0.5, 0.4 + rand() * 0.6));
    parts.push(E(sw * 0.82, sh * 0.16, sw * 0.12, sw * 0.12, 'trim', 0.9), E(sw * 0.79, sh * 0.14, sw * 0.05, sw * 0.04, 'light', 0.35));
    place('rock', 'boulder', sceneW * 0.1, sceneW * 0.09, { ...full, x: -sceneW * EXTENT, width: sceneW * (1 + 2 * EXTENT) }, Math.round(5 * d * more), -50);
    return out({ about: 'Deep-space backdrop: nebula washes, star field (the near stars drift), a distant planet; asteroids only outside the playfield.', flow: { art: { w: sw, h: 64, parts: stars }, vx: 0, vy: 40 } }, parts);
  }
  if (kind === 'city') {
    parts.push(R(-ex, -ey, EW, EH, 'water'), R(-ex, -ey, EW, sh * 0.5 + ey, 'accent', 0, 0.18), E(sw * 0.7, sh * 0.25, 7, 7, 'gold', 0.8));
    // One picture holds at most 96 shapes and the compiler drops the rest, so the buildings and the street go first, whole, and
    // the lit windows share what is left evenly along the skyline (dropped from the end, they would cut the city off mid-screen).
    const windows: Part[] = [];
    let x = -ex; while (x < sw + ex) { const w = 6 + rand() * 8, h = sh * (0.22 + rand() * 0.3); parts.push(R(x, sh * 0.78 - h, w, h, 'dark', 0.4)); for (let wy = sh * 0.78 - h + 2; wy < sh * 0.76; wy += 3.4) if (rand() > 0.4) windows.push(R(x + 1.2 + rand() * (w - 3.6), wy, 1.4, 1.6, 'glow', 0.9)); x += w + 0.5; }
    parts.push(R(-ex, sh * 0.78, EW, sh * 0.22 + ey, 'stone'), R(-ex, sh * 0.78, EW, 1.6, 'stone2'));
    const room = Math.max(0, 90 - parts.length), step = Math.max(1, windows.length / Math.max(1, room));
    for (let i = 0; i < windows.length; i += step) parts.push(windows[Math.floor(i)]);
    place('building', 'house', sceneW * 0.24, sceneW * 0.22, { ...band(0.5, 0.76), x: -sceneW * EXTENT, width: sceneW * (1 + 2 * EXTENT) }, Math.round(4 * d), -60);
    return out({ about: 'City dusk: layered skyline with lit windows, moon, street; houses outside the playfield.' }, parts);
  }
  if (kind === 'arena') {
    // Top-down arena floor: dark ash ground with speckle and glowing cracks, a raised stone rim round a lighter fighting disc.
    // Brightness steps (ground < disc < rim) keep bright characters and shots apart from it. Ember cracks stay thin and dim.
    const cx = sw / 2, cy = sh * 0.46, rr = sw * 0.44;
    parts.push(R(-ex, -ey, EW, EH, 'water'));
    for (let i = 0; i < 26; i++) parts.push(E(rx(), ry(), 2 + rand() * 6, 1.4 + rand() * 4, rand() > 0.5 ? 'dark' : 'stone', 0.13 + rand() * 0.14));
    for (let i = 0; i < 9; i++) { const x = rx(), y = ry(), n = 4 + Math.floor(rand() * 3), pts: number[] = [x, y]; for (let k = 1; k <= n; k++) pts.push(x + (rand() - 0.5) * 16 * k * 0.5 + k * 2, y + (rand() - 0.2) * 10 * k * 0.6); parts.push(L(pts, 'accent', 0.7, 0.4)); }
    parts.push(E(cx, cy, rr + 1.8, rr + 1.8, 'stone'), E(cx, cy, rr + 0.2, rr + 0.2, 'accent', 0.55), E(cx, cy, rr - 0.8, rr - 0.8, 'water'));
    parts.push(E(cx, cy, rr - 0.8, rr - 0.8, 'stone', 0.22));
    for (let i = 0; i < 12; i++) { const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * (rr - 3); parts.push(E(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.6 + rand() * 1.2, 0.5 + rand() * 0.8, 'stone', 0.28)); }
    for (let i = 0; i < 6; i++) { const a = rand() * Math.PI * 2, d = rr * (0.3 + rand() * 0.65); parts.push(L([cx + Math.cos(a) * d, cy + Math.sin(a) * d, cx + Math.cos(a) * d + 3 + rand() * 4, cy + Math.sin(a) * d + (rand() - 0.5) * 5], 'accent', 0.5, 0.3)); }
    for (let i = 0; i < 22; i++) parts.push(star(rx(), ry(), 0.3 + rand() * 0.35, 0.3 + rand() * 0.35, 0.5 + rand() * 0.5));
    const wideTop: Rect = { x: -sceneW * EXTENT, y: -EX, width: sceneW * (1 + 2 * EXTENT), height: EX + sceneH * 0.2 }, wideBottom: Rect = { x: -sceneW * EXTENT, y: sceneH * 0.74, width: sceneW * (1 + 2 * EXTENT), height: sceneH * 0.26 + EX };
    place('rock', 'boulder', sceneW * 0.16, sceneW * 0.14, wideTop, Math.round(3 * d * more), -50);
    place('rock', 'pebbles', sceneW * 0.12, sceneW * 0.07, wideTop, Math.round(3 * d * more), -49);
    place('rock', 'boulder', sceneW * 0.16, sceneW * 0.14, wideBottom, Math.round(3 * d * more), -50);
    place('rock', 'pebbles', sceneW * 0.12, sceneW * 0.07, wideBottom, Math.round(3 * d * more), -49);
    return out({ about: 'Top-down arena: dark ash ground with cracks and embers, a stone-rimmed fighting disc, boulders in the far corners.' }, parts);
  }
  parts.push(R(-ex, -ey, EW, EH, 'dark'));
  // Rock hangs from the scene's own top and bottom edge, so it shows on every phone; solid rock fills what a taller screen adds.
  for (let i = 0; i < 10; i++) { const x = -ex + (i + 0.5) * (EW / 10) + (rand() - 0.5) * 4, w = 4 + rand() * 4, h = 6 + rand() * 10; parts.push(P([x - w, -2, x + w, -2, x, h], 'stone'), P([x - w, sh + 2, x + w, sh + 2, x, sh - h * 0.8], 'stone')); }
  parts.push(R(-ex, -ey, EW, ey, 'stone'), R(-ex, sh, EW, ey, 'stone'));
  for (let i = 0; i < 22; i++) parts.push(E(rx(), ry(), 0.7 + rand() * 1.4, 0.7 + rand() * 1.4, 'accent', 0.25 + rand() * 0.45));
  place('rock', 'crystal', sceneW * 0.1, sceneW * 0.13, { ...full, x: -sceneW * EXTENT, width: sceneW * (1 + 2 * EXTENT) }, Math.round(6 * d * more), -50);
  return { ...out({ about: 'Cave: dark rock with stalactites and glowing crystals outside the playfield.' }, parts), kind: 'cave' };
}
