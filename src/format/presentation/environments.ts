/**
 * M4.A environments: a backdrop (one cached vector-v1 image per scene, composed of semantic parts so it follows the theme's
 * style kit) plus deterministic decor placement from the identity library. Pure and seeded: the same request always gives the
 * same scene. Decor is only ever placed OUTSIDE the declared keep-clear rectangles (the playfield), never overlaps the
 * playfield, and is tagged "decor" with no behaviours, so it cannot be mistaken for, or act as, a hazard.
 */
import type { IdentityArt, Part } from './identities';
export const ENVIRONMENT_KINDS = ['river', 'meadow', 'space', 'city', 'cave'] as const;
export type EnvironmentKind = (typeof ENVIRONMENT_KINDS)[number];
export interface Rect { x: number; y: number; width: number; height: number }
export interface DecorItem { identity: string; variant: string; x: number; y: number; width: number; height: number; z: number }
export interface Environment { kind: EnvironmentKind; art: IdentityArt; decor: DecorItem[]; about: string }

export function rng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const E = (x: number, y: number, rx: number, ry: number, role: Part['role'], o?: number): Part => ({ t: 'e', x, y, rx, ry, role, o });
const R = (x: number, y: number, w: number, h: number, role: Part['role'], rad = 0, o?: number): Part => ({ t: 'r', x, y, w, h, role, rad, o });
const P = (pts: number[], role: Part['role'], o?: number): Part => ({ t: 'p', pts, role, o });
const L = (pts: number[], role: Part['role'], w = 2, o?: number): Part => ({ t: 'l', pts, role, w, o });
const wave = (x0: number, x1: number, y: number, amp: number, n: number): number[] => { const out: number[] = []; for (let i = 0; i <= n; i++) out.push(x0 + ((x1 - x0) * i) / n, y + (i % 2 ? amp : -amp)); return out; };

/** Backdrop parts in UNITS (1 unit = 8 scene px), plus decor lanes. */
export function environment(kind: EnvironmentKind, sceneW: number, sceneH: number, seed: number, density: number, keepClear: Rect[]): Environment {
  const U = 8, W = Math.max(8, Math.round(sceneW / U)), H = Math.max(8, Math.round(sceneH / U));
  const rand = rng(seed * 7919 + kind.length * 131 + sceneW + sceneH);
  const parts: Part[] = [];
  const decor: DecorItem[] = [];
  const free = (x: number, y: number, w: number, h: number) => !keepClear.some((k) => x < k.x + k.width && x + w > k.x && y < k.y + k.height && y + h > k.y);
  const place = (identity: string, variant: string, w: number, h: number, region: Rect, count: number, z: number) => {
    for (let i = 0, tries = 0; i < count && tries < count * 12; tries++) {
      const jw = w * (0.8 + rand() * 0.45), jh = h * (jw / w);
      const x = Math.round(region.x + rand() * Math.max(0, region.width - jw)), y = Math.round(region.y + ((i + rand() * 0.8) / count) * Math.max(1, region.height - jh));
      if (x < 0 || y < -jh * 0.3 || x + jw > sceneW + 1 || y + jh > sceneH + jh * 0.3) continue;
      if (!free(x, y, jw, jh)) continue;
      decor.push({ identity, variant, x, y, width: Math.round(jw), height: Math.round(jh), z }); i++;
    }
  };
  const d = Math.max(0, Math.min(1, density));
  if (kind === 'river') {
    const bank = Math.round(W * 0.125);
    parts.push(R(0, 0, W, H, 'water'));
    for (let i = 0; i < 26; i++) { const x = bank + 3 + rand() * (W - 2 * bank - 16), y = rand() * H, w = 6 + rand() * 10; parts.push(L([x, y, x + w * 0.33, y - 1.2, x + w * 0.66, y + 1.2, x + w, y], 'light', 1.1, 0.32)); }
    parts.push(R(0, 0, bank, H, 'leaf'), R(W - bank, 0, bank, H, 'leaf'), R(bank - 2.2, 0, 2.2, H, 'gold'), R(W - bank, 0, 2.2, H, 'gold'));
    for (let i = 0; i < 7; i++) { const y = (i + 0.2 + rand() * 0.6) * (H / 7), a = 0.5 + rand() * 0.6, n = 3 + Math.floor(rand() * 3) * 2; parts.push(L(wave(bank - 0.5, bank + 2.5 + rand() * 3, y, a, n), 'light', 1.1, 0.5), L(wave(W - bank - 2.5 - rand() * 3, W - bank + 0.5, y + 6 * rand(), a, n), 'light', 1.1, 0.5)); }
    for (let i = 0; i < 12; i++) { const side = i % 2 ? W - bank : 0, y = rand() * H; parts.push(E(side + 1 + rand() * (bank - 2), y, 3 + rand() * 3, 1.6 + rand() * 1.4, 'leaf2', 0.55)); }
    const bw = bank * U;
    place('tree', 'round', bw * 0.82, bw * 1.05, { x: 0, y: -30, width: bw * 0.9, height: sceneH }, Math.round(7 * d), -60);
    place('tree', 'round', bw * 0.82, bw * 1.05, { x: sceneW - bw * 0.9, y: -30, width: bw * 0.9, height: sceneH }, Math.round(7 * d), -60);
    place('bush', 'flowering', bw * 0.7, bw * 0.52, { x: 0, y: 0, width: bw * 0.95, height: sceneH }, Math.round(6 * d), -59);
    place('bush', 'round', bw * 0.7, bw * 0.52, { x: sceneW - bw * 0.95, y: 0, width: bw * 0.95, height: sceneH }, Math.round(6 * d), -59);
    place('rock', 'pebbles', bw * 0.5, bw * 0.3, { x: bw * 0.35, y: 0, width: bw * 0.6, height: sceneH }, Math.round(3 * d), -58);
    return { kind, art: { w: W, h: H, parts }, decor, about: 'River with grassy banks, foam, ripples; trees, bushes and pebbles on the banks only.' };
  }
  if (kind === 'meadow') {
    parts.push(R(0, 0, W, H, 'water'), R(0, 0, W, H * 0.55, 'cloud', 0, 0.55));
    parts.push(E(W * 0.2, H * 0.62, W * 0.55, H * 0.2, 'leaf2'), E(W * 0.78, H * 0.66, W * 0.6, H * 0.22, 'leaf'), R(0, H * 0.7, W, H * 0.3, 'leaf'), R(0, H * 0.7, W, 2.2, 'leaf2'));
    for (let i = 0; i < 18; i++) parts.push(E(rand() * W, H * 0.74 + rand() * H * 0.24, 0.9, 0.9, rand() > 0.5 ? 'accent' : 'trim'));
    parts.push(E(W * 0.82, H * 0.14, 6, 6, 'gold'));
    place('cloud', 'puffy', sceneW * 0.28, sceneW * 0.14, { x: 0, y: 0, width: sceneW, height: sceneH * 0.4 }, Math.round(3 * d), -70);
    place('tree', 'round', sceneW * 0.14, sceneW * 0.18, { x: 0, y: sceneH * 0.5, width: sceneW, height: sceneH * 0.2 }, Math.round(4 * d), -60);
    place('bush', 'flowering', sceneW * 0.1, sceneW * 0.075, { x: 0, y: sceneH * 0.62, width: sceneW, height: sceneH * 0.3 }, Math.round(6 * d), -59);
    return { kind, art: { w: W, h: H, parts }, decor, about: 'Meadow with sky, rolling hills, flowers, clouds and trees outside the playfield.' };
  }
  if (kind === 'space') {
    parts.push(R(0, 0, W, H, 'dark'), E(W * 0.3, H * 0.28, W * 0.7, H * 0.18, 'accent', 0.16), E(W * 0.78, H * 0.7, W * 0.6, H * 0.2, 'trim', 0.16));
    for (let i = 0; i < 70; i++) parts.push(E(rand() * W, rand() * H, 0.25 + rand() * 0.55, 0.25 + rand() * 0.55, 'light', 0.35 + rand() * 0.6));
    parts.push(E(W * 0.82, H * 0.16, W * 0.12, W * 0.12, 'trim', 0.9), E(W * 0.79, H * 0.14, W * 0.05, W * 0.04, 'light', 0.35));
    place('rock', 'boulder', sceneW * 0.1, sceneW * 0.09, { x: 0, y: 0, width: sceneW, height: sceneH }, Math.round(4 * d), -50);
    return { kind, art: { w: W, h: H, parts }, decor, about: 'Deep-space backdrop: nebula washes, star field, a distant planet; asteroids only outside the playfield.' };
  }
  if (kind === 'city') {
    parts.push(R(0, 0, W, H, 'water'), R(0, 0, W, H * 0.5, 'accent', 0, 0.18), E(W * 0.7, H * 0.25, 7, 7, 'gold', 0.8));
    let x = 0; while (x < W) { const w = 6 + rand() * 8, h = H * (0.22 + rand() * 0.3); parts.push(R(x, H * 0.78 - h, w, h, 'dark', 0.4)); for (let wy = H * 0.78 - h + 2; wy < H * 0.76; wy += 3.4) if (rand() > 0.4) parts.push(R(x + 1.2 + rand() * (w - 3.6), wy, 1.4, 1.6, 'glow', 0.9)); x += w + 0.5; }
    parts.push(R(0, H * 0.78, W, H * 0.22, 'stone'), R(0, H * 0.78, W, 1.6, 'stone2'));
    place('building', 'house', sceneW * 0.24, sceneW * 0.22, { x: 0, y: sceneH * 0.5, width: sceneW, height: sceneH * 0.3 }, Math.round(3 * d), -60);
    return { kind, art: { w: W, h: H, parts }, decor, about: 'City dusk: layered skyline with lit windows, moon, street; houses outside the playfield.' };
  }
  parts.push(R(0, 0, W, H, 'dark'));
  for (let i = 0; i < 7; i++) { const x = (i + 0.5) * (W / 7) + (rand() - 0.5) * 4, w = 4 + rand() * 4, h = 6 + rand() * 10; parts.push(P([x - w, 0, x + w, 0, x, h], 'stone'), P([x - w, H, x + w, H, x, H - h * 0.8], 'stone')); }
  for (let i = 0; i < 20; i++) parts.push(E(rand() * W, rand() * H, 0.7 + rand() * 1.4, 0.7 + rand() * 1.4, 'accent', 0.25 + rand() * 0.45));
  place('rock', 'crystal', sceneW * 0.1, sceneW * 0.13, { x: 0, y: 0, width: sceneW, height: sceneH }, Math.round(5 * d), -50);
  return { kind: 'cave', art: { w: W, h: H, parts }, decor, about: 'Cave: dark rock with stalactites and glowing crystals outside the playfield.' };
}
