/**
 * M4.A semantic identities. Each identity is a small pure function that returns SEMANTIC PARTS (not colours): a part has a
 * geometry and a ROLE (hull, trim, dark, light, glass, skin, glow ...). A theme's style kit turns roles into paint, outlines,
 * shading, grid snapping and glow, so one identity looks different in every direction while staying recognisable.
 * Nothing here runs in the game: the result is compiled to the existing declarative vector-v1 art and rasterised once.
 */
export type Role = 'hull' | 'hull2' | 'trim' | 'accent' | 'dark' | 'light' | 'glass' | 'skin' | 'glow' | 'shadow' | 'water' | 'leaf' | 'leaf2' | 'stone' | 'stone2' | 'wood' | 'wood2' | 'gold' | 'gold2' | 'cloud';
export type Part =
  | { t: 'e'; x: number; y: number; rx: number; ry: number; role: Role; o?: number; /** a thing of its own (a star), not a highlight: glow styles keep it */ keep?: boolean }
  | { t: 'r'; x: number; y: number; w: number; h: number; role: Role; rad?: number; o?: number }
  | { t: 'p'; pts: number[]; role: Role; o?: number }
  | { t: 'l'; pts: number[]; role: Role; w?: number; o?: number };
export interface IdentityArt { w: number; h: number; parts: Part[] }
export interface IdentityDef {
  id: string;
  family: 'character' | 'vehicle' | 'environment' | 'gameplay' | 'ui';
  about: string;
  variants: string[];
  /** Suggested box (px in a 720x1280 game) a game object would use; hitbox is never set by the presentation system. */
  suggested: { width: number; height: number };
  /** Presentation hints only: animation recipe and audio roles that suit it. */
  animation: string;
  sound: string[];
  /** Stretchable box art (panels, buttons): corner size in art units kept crisp by a nine-slice. */
  slice?: number;
  build: (variant: string) => IdentityArt;
}
const E = (x: number, y: number, rx: number, ry: number, role: Role, o?: number): Part => ({ t: 'e', x, y, rx, ry, role, o });
const R = (x: number, y: number, w: number, h: number, role: Role, rad = 0, o?: number): Part => ({ t: 'r', x, y, w, h, role, rad, o });
const P = (pts: number[], role: Role, o?: number): Part => ({ t: 'p', pts, role, o });
const L = (pts: number[], role: Role, w = 2, o?: number): Part => ({ t: 'l', pts, role, w, o });
/** mirror a half polygon (x,y pairs for the left half, ordered top to bottom) around cx into a full outline */
const mirror = (half: number[], cx: number): number[] => {
  const out = half.slice();
  for (let i = half.length - 2; i >= 0; i -= 2) out.push(2 * cx - half[i], half[i + 1]);
  return out;
};
const star = (cx: number, cy: number, r1: number, r2: number, n: number, rot = -Math.PI / 2): number[] => {
  const pts: number[] = [];
  for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, r = i % 2 ? r2 : r1; pts.push(+(cx + Math.cos(a) * r).toFixed(1), +(cy + Math.sin(a) * r).toFixed(1)); }
  return pts;
};
const ngon = (cx: number, cy: number, r: number, n: number, rot = -Math.PI / 2): number[] => star(cx, cy, r, r, n, rot).slice(0, n * 4).filter((_, i) => i % 4 < 2);

/** A heart outline from the classic parametric curve, fitted to a 60×56 box (point pairs, clockwise from the top notch). */
const heart = (): number[] => {
  const pts: number[] = [];
  for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; const x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); pts.push(+(30 + x * 1.78).toFixed(1), +(25 + y * 1.78 + 4).toFixed(1)); }
  return pts;
};
const D: IdentityDef[] = [];
const def = (d: IdentityDef) => D.push(d);

// ---------------------------------------------------------------- vehicles
def({ id: 'boat', family: 'vehicle', about: 'Top-down boat pointing up: hull, deck, cabin, wake foam.', variants: ['speedboat', 'sailboat', 'canoe'], suggested: { width: 90, height: 150 }, animation: 'buoyancy', sound: ['water', 'splash', 'bump'],
  build: (v) => {
    if (v === 'canoe') return { w: 60, h: 120, parts: [
      E(30, 112, 26, 7, 'shadow'),
      P([30, 4, 44, 30, 49, 62, 44, 96, 30, 114, 16, 96, 11, 62, 16, 30], 'hull'),
      P([30, 14, 39, 36, 42, 62, 39, 90, 30, 104, 21, 90, 18, 62, 21, 36], 'dark'),
      R(14, 48, 32, 7, 'trim', 3), R(14, 78, 32, 7, 'trim', 3),
      L([30, 8, 30, 108], 'light', 1.5, 0.55), L([8, 30, 52, 94], 'light', 0, 0),
      E(30, 52, 6, 6, 'skin'), E(30, 62, 9, 11, 'accent'),
      L([46, 40, 56, 80], 'trim', 3), P([52, 76, 60, 84, 54, 90], 'trim')] };
    if (v === 'sailboat') return { w: 70, h: 130, parts: [
      E(35, 122, 30, 7, 'shadow'),
      P([35, 8, 52, 40, 58, 80, 52, 112, 35, 122, 18, 112, 12, 80, 18, 40], 'hull'),
      P([35, 22, 46, 46, 50, 80, 46, 106, 35, 114, 24, 106, 20, 80, 24, 46], 'hull2'),
      R(31, 34, 8, 72, 'dark', 3),
      P([35, 30, 62, 62, 35, 92], 'light'), P([35, 38, 56, 62, 35, 84], 'accent', 0.55),
      E(35, 68, 7, 7, 'trim'), L([35, 14, 35, 108], 'trim', 2)] };
    return { w: 60, h: 100, parts: [
      E(30, 94, 26, 6, 'shadow'),
      P([30, 3, 42, 24, 48, 56, 46, 88, 30, 96, 14, 88, 12, 56, 18, 24], 'hull'),
      P([30, 10, 38, 28, 42, 56, 40, 84, 30, 90, 20, 84, 18, 56, 22, 28], 'hull2'),
      P([30, 4, 36, 22, 30, 28, 24, 22], 'accent'),
      R(18, 54, 24, 26, 'dark', 6), R(21, 56, 18, 12, 'glass', 4), R(21, 70, 18, 8, 'trim', 3),
      E(30, 40, 7, 8, 'trim'), E(30, 40, 3.5, 4, 'glass'),
      L([13, 90, 47, 90], 'light', 2, 0.6), E(30, 99, 12, 4, 'light', 0.6)] };
  } });
def({ id: 'car', family: 'vehicle', about: 'Top-down car pointing up with windscreen, wheels and lights.', variants: ['hatch', 'racer', 'truck'], suggested: { width: 80, height: 140 }, animation: 'drive', sound: ['engine', 'skid', 'bump'],
  build: (v) => {
    const long = v === 'truck' ? 20 : v === 'racer' ? 6 : 0;
    const h = 100 + long;
    return { w: 60, h, parts: [
      E(30, h - 4, 26, 5, 'shadow'),
      R(5, 18, 9, 18, 'dark', 3), R(46, 18, 9, 18, 'dark', 3), R(5, h - 36, 9, 18, 'dark', 3), R(46, h - 36, 9, 18, 'dark', 3),
      R(10, 4, 40, h - 12, 'hull', v === 'racer' ? 12 : 8),
      R(14, 8, 32, 14, 'hull2', 5),
      R(15, 30, 30, 22, 'glass', 5),
      R(17, 56, 26, h - 80, v === 'truck' ? 'trim' : 'hull2', 4),
      R(14, h - 24, 32, 12, 'glass', 4),
      E(17, 8, 3.5, 3, 'glow'), E(43, 8, 3.5, 3, 'glow'), R(15, h - 12, 8, 4, 'accent', 2), R(37, h - 12, 8, 4, 'accent', 2),
      L([30, 8, 30, 26], 'accent', 3, 0.9), L([13, 36, 47, 36], 'light', 1.5, 0.5)] };
  } });
def({ id: 'spaceship', family: 'vehicle', about: 'Spaceship pointing up with cockpit, wings, thruster.', variants: ['fighter', 'shuttle', 'saucer'], suggested: { width: 100, height: 110 }, animation: 'thrust', sound: ['thruster', 'laser', 'bump'],
  build: (v) => {
    if (v === 'saucer') return { w: 110, h: 70, parts: [
      E(55, 62, 40, 6, 'shadow'),
      E(55, 30, 22, 22, 'glass'), E(55, 36, 50, 18, 'hull'), E(55, 40, 50, 11, 'hull2'),
      ...[18, 36, 55, 74, 92].map((x) => E(x, 40, 4.5, 4, 'glow')), L([14, 36, 96, 36], 'light', 1.5, 0.6), E(48, 24, 6, 8, 'light', 0.6)] };
    const w = v === 'shuttle' ? 80 : 100;
    return { w, h: 110, parts: [
      P(mirror([w / 2 - 0.1, 6, w / 2 - 9, 38, 10, 70, 2, 98, 16, 98, w / 2 - 8, 92], w / 2), 'hull'),
      P(mirror([w / 2 - 0.1, 6, w / 2 - 9, 38, w / 2 - 9, 78, w / 2 - 5, 96], w / 2), 'hull2'),
      P([w / 2, 4, w / 2 + 9, 36, w / 2, 48, w / 2 - 9, 36], 'glass'),
      P([0, 100, 12, 62, 22, 92], 'trim'), P([w, 100, w - 12, 62, w - 22, 92], 'trim'),
      E(w / 2, 104, 8, 6, 'glow'), P([w / 2 - 6, 100, w / 2, 110, w / 2 + 6, 100], 'glow'),
      L([w / 2, 50, w / 2, 90], 'accent', 3, 0.9)] };
  } });
def({ id: 'drone', family: 'vehicle', about: 'Quad-rotor drone seen from above, with camera eye.', variants: ['scout', 'carrier'], suggested: { width: 90, height: 90 }, animation: 'hover', sound: ['rotor', 'beep', 'bump'],
  build: (v) => ({ w: 90, h: 90, parts: [
    E(45, 82, 26, 5, 'shadow'),
    ...(v === 'carrier' ? [
      R(10, 36, 70, 10, 'dark', 4), E(14, 41, 11, 11, 'hull2', 0.55), E(76, 41, 11, 11, 'hull2', 0.55), E(14, 41, 3.4, 3.4, 'trim'), E(76, 41, 3.4, 3.4, 'trim'),
      R(22, 26, 46, 30, 'hull', 6), R(26, 30, 38, 8, 'hull2', 4, 0.7), R(30, 58, 30, 22, 'wood', 3), R(33, 61, 24, 16, 'wood2', 2), L([45, 56, 45, 80], 'dark', 2, 0.6), E(45, 42, 6, 6, 'glow'), E(43, 40, 1.8, 1.8, 'light')]
    : [L([20, 20, 70, 70], 'dark', 7), L([70, 20, 20, 70], 'dark', 7),
    ...[[20, 20], [70, 20], [20, 70], [70, 70]].flatMap(([x, y]) => [E(x, y, 15, 15, 'hull2', 0.55), E(x, y, 4, 4, 'trim')]),
    E(45, 45, 20, 18, 'hull'), E(45, 45, 12, 11, 'dark'), E(45, 45, 7, 7, 'glow'), E(42, 42, 2.4, 2.4, 'light'), R(33, 59, 24, 4, 'accent', 2)])] }) });

// -------------------------------------------------------------- characters
def({ id: 'hero', family: 'character', about: 'Small human-like hero facing the viewer (front).', variants: ['adventurer', 'explorer'], suggested: { width: 70, height: 100 }, animation: 'idle-bob', sound: ['step', 'jump', 'hurt'],
  build: (v) => ({ w: 60, h: 90, parts: [
    E(30, 87, 20, 4, 'shadow'),
    R(18, 66, 10, 18, 'dark', 4), R(32, 66, 10, 18, 'dark', 4),
    R(13, 34, 34, 36, 'hull', 9), R(18, 52, 24, 10, 'hull2', 4), R(13, 55, 34, 4, 'trim'),
    R(5, 38, 9, 24, 'hull2', 5), R(46, 38, 9, 24, 'hull2', 5),
    E(9, 62, 5, 5, 'skin'), E(51, 62, 5, 5, 'skin'),
    E(30, 22, 17, 17, 'skin'),
    ...(v === 'explorer' ? [E(30, 12, 22, 7, 'trim'), E(30, 9, 13, 8, 'trim')] : [P([13, 20, 15, 5, 30, 1, 45, 5, 47, 20, 38, 12, 22, 12], 'accent')]),
    E(24, 24, 2.3, 3, 'dark'), E(36, 24, 2.3, 3, 'dark'), L([26, 31, 34, 31], 'dark', 1.6),
    L([20, 38, 40, 38], 'light', 1.5, 0.5)] }) });
def({ id: 'robot', family: 'character', about: 'Boxy friendly robot with visor eyes, antenna and chest light.', variants: ['scout', 'heavy'], suggested: { width: 80, height: 100 }, animation: 'idle-bob', sound: ['servo', 'beep', 'hurt'],
  build: (v) => { const w = v === 'heavy' ? 70 : 60; return { w, h: 90, parts: [
    E(w / 2, 87, 24, 4, 'shadow'),
    R(w / 2 - 17, 70, 12, 17, 'dark', 3), R(w / 2 + 5, 70, 12, 17, 'dark', 3),
    R(6, 30, w - 12, 42, 'hull', 8), R(12, 38, w - 24, 26, 'hull2', 5), E(w / 2, 50, 7, 7, 'glow'), R(14, 62, w - 28, 4, 'trim', 2),
    R(0, 34, 10, 30, 'dark', 4), R(w - 10, 34, 10, 30, 'dark', 4),
    R(10, 4, w - 20, 28, 'hull', 7), R(14, 10, w - 28, 15, 'dark', 5), E(w / 2 - 8, 17, 3.5, 3.5, 'glow'), E(w / 2 + 8, 17, 3.5, 3.5, 'glow'),
    R(w / 2 - 1.5, 0, 3, 6, 'dark'), E(w / 2, 1.5, 3, 3, 'accent'),
    L([16, 8, w - 16, 8], 'light', 1.5, 0.5)] }; } });
def({ id: 'slime', family: 'character', about: 'Squishy slime blob with glossy highlight and eyes.', variants: ['green', 'sleepy'], suggested: { width: 80, height: 64 }, animation: 'squash', sound: ['squish', 'hit'],
  build: (v) => ({ w: 80, h: 64, parts: [
    E(40, 60, 34, 4, 'shadow'),
    P([4, 58, 6, 36, 22, 14, 40, 8, 58, 14, 74, 36, 76, 58, 60, 62, 20, 62], 'hull'),
    P([10, 56, 12, 38, 24, 20, 40, 14, 56, 20, 68, 38, 70, 56, 40, 58], 'hull2'),
    E(27, 28, 7, 5, 'light', 0.7), E(31, 24, 2.5, 2, 'light'),
    E(30, 40, v === 'sleepy' ? 5 : 6, v === 'sleepy' ? 2 : 7, 'dark'), E(50, 40, v === 'sleepy' ? 5 : 6, v === 'sleepy' ? 2 : 7, 'dark'),
    ...(v === 'sleepy' ? [] : [E(31, 38, 2, 2, 'light'), E(51, 38, 2, 2, 'light')]),
    L([34, 50, 40, 53, 46, 50], 'dark', 2)] }) });
def({ id: 'bird', family: 'character', about: 'Flying creature seen from the side, wings up.', variants: ['songbird', 'bat'], suggested: { width: 90, height: 70 }, animation: 'flap', sound: ['flap', 'chirp'],
  build: (v) => v === 'bat' ? { w: 96, h: 60, parts: [
    P([48, 20, 30, 4, 4, 16, 14, 28, 22, 24, 30, 36, 40, 30, 48, 40], 'dark'), P([48, 20, 66, 4, 92, 16, 82, 28, 74, 24, 66, 36, 56, 30, 48, 40], 'hull2'),
    E(48, 34, 12, 16, 'hull'), P([42, 20, 40, 6, 47, 16], 'hull'), P([54, 20, 56, 6, 49, 16], 'hull'),
    E(44, 30, 3, 3, 'glow'), E(52, 30, 3, 3, 'glow'), P([46, 40, 48, 46, 50, 40], 'light')] } : { w: 90, h: 70, parts: [
    E(44, 62, 24, 3, 'shadow'),
    P([40, 30, 28, 4, 8, 6, 20, 24, 30, 36], 'hull2'), P([46, 30, 70, 20, 86, 40, 64, 46], 'hull'),
    E(44, 38, 24, 18, 'hull'), E(46, 46, 16, 10, 'light', 0.8), P([20, 34, 4, 44, 4, 56, 22, 46], 'accent'),
    E(62, 28, 14, 13, 'hull'), P([73, 28, 86, 31, 73, 35], 'trim'), E(66, 26, 3, 3, 'dark'), E(67, 25, 1, 1, 'light'),
    L([40, 54, 40, 62], 'trim', 2), L([50, 54, 50, 62], 'trim', 2)] } });
def({ id: 'enemy', family: 'character', about: 'Spiky grumpy enemy blob with readable angry eyes.', variants: ['spiky', 'masked'], suggested: { width: 76, height: 76 }, animation: 'menace', sound: ['growl', 'hit'],
  build: (v) => ({ w: 76, h: 76, parts: [
    E(38, 72, 28, 4, 'shadow'),
    P(star(38, 38, 36, 24, 9), 'dark'), E(38, 40, 25, 24, 'hull'), E(38, 46, 18, 14, 'hull2', 0.8),
    ...(v === 'masked' ? [R(15, 26, 46, 14, 'dark', 6)] : []),
    P([22, 28, 36, 36, 22, 36], 'glass'), P([54, 28, 40, 36, 54, 36], 'glass'), E(28, 34, 3, 3.5, 'dark'), E(48, 34, 3, 3.5, 'dark'),
    P([24, 24, 34, 31, 24, 30], 'dark'), P([52, 24, 42, 31, 52, 30], 'dark'),
    P([28, 52, 33, 48, 38, 52, 43, 48, 48, 52, 38, 58], 'light')] }) });
def({ id: 'boss', family: 'character', about: 'Large horned boss creature with glowing eyes and armour.', variants: ['demon', 'golem'], suggested: { width: 160, height: 170 }, animation: 'menace', sound: ['roar', 'stomp'],
  build: (v) => ({ w: 120, h: 130, parts: [
    E(60, 126, 46, 5, 'shadow'),
    ...(v === 'golem' ? [
      R(4, 50, 112, 70, 'stone', 6), R(14, 60, 92, 50, 'stone2', 4, 0.8), R(0, 44, 34, 30, 'stone', 4), R(86, 44, 34, 30, 'stone', 4),
      R(30, 8, 60, 44, 'stone', 6), R(34, 12, 52, 12, 'stone2', 3, 0.7), R(36, 26, 18, 8, 'glow', 2), R(66, 26, 18, 8, 'glow', 2), R(44, 40, 32, 6, 'dark', 2),
      L([20, 70, 40, 100], 'dark', 2, 0.5), L([80, 66, 98, 96], 'dark', 2, 0.5)]
    : [P(mirror([60, 6, 42, 22, 14, 14, 4, 4, 2, 36, 12, 60], 60), 'dark'),
    R(10, 56, 100, 62, 'hull', 18), R(22, 66, 76, 44, 'hull2', 12),
    E(60, 38, 38, 34, 'hull'), P([22, 32, 14, 6, 34, 20], 'light'), P([98, 32, 106, 6, 86, 20], 'light'),
    P([34, 30, 54, 40, 34, 42], 'glow'), P([86, 30, 66, 40, 86, 42], 'glow'),
    P([36, 56, 42, 66, 48, 56, 54, 66, 60, 56, 66, 66, 72, 56, 78, 66, 84, 56, 60, 74], 'light')]),
    R(26, 108, 26, 18, 'dark', 6), R(68, 108, 26, 18, 'dark', 6), E(60, 88, 11, 11, 'glow'), E(60, 88, 5, 5, 'light')] }) });

// ------------------------------------------------------------ environment
def({ id: 'tree', family: 'environment', about: 'Tree, seen from the front: trunk and layered crown.', variants: ['round', 'pine', 'palm'], suggested: { width: 90, height: 120 }, animation: 'sway', sound: ['rustle'],
  build: (v) => v === 'pine' ? { w: 70, h: 110, parts: [
    E(35, 106, 22, 4, 'shadow'), R(30, 86, 10, 20, 'wood', 2),
    P([35, 4, 56, 38, 46, 36, 62, 66, 48, 64, 66, 92, 4, 92, 22, 64, 8, 66, 24, 36, 14, 38], 'leaf'),
    P([35, 12, 50, 38, 35, 42], 'leaf2', 0.7), P([35, 40, 56, 70, 35, 76], 'leaf2', 0.6), L([35, 8, 35, 90], 'light', 1.4, 0.35)] }
    : v === 'palm' ? { w: 80, h: 120, parts: [
    E(40, 116, 24, 4, 'shadow'),
    P([36, 112, 38, 50, 44, 50, 46, 112], 'wood'), P([38, 112, 40, 50, 42, 50, 44, 112], 'wood2', 0.6),
    P([42, 52, 18, 30, 2, 38, 16, 28, 36, 28], 'leaf'), P([42, 52, 66, 30, 78, 38, 64, 28, 46, 28], 'leaf'),
    P([42, 52, 24, 12, 8, 14, 22, 8, 42, 30], 'leaf2'), P([42, 52, 60, 12, 74, 14, 62, 8, 44, 30], 'leaf2'),
    P([42, 52, 38, 8, 46, 8], 'leaf'), E(40, 54, 5, 5, 'accent'), E(48, 56, 5, 5, 'accent')] }
    : { w: 90, h: 120, parts: [
    E(45, 116, 28, 4, 'shadow'), R(38, 70, 14, 46, 'wood', 3), R(41, 74, 4, 38, 'wood2', 2, 0.6),
    E(45, 40, 32, 32, 'leaf'), E(24, 52, 22, 20, 'leaf'), E(66, 52, 22, 20, 'leaf'), E(46, 28, 20, 16, 'leaf2', 0.7), E(34, 24, 9, 7, 'light', 0.45), E(60, 56, 10, 8, 'wood', 0.2)] } });
def({ id: 'rock', family: 'environment', about: 'Boulder or river rock (a hazard-looking solid), highlighted from top-left.', variants: ['boulder', 'pebbles', 'crystal'], suggested: { width: 90, height: 80 }, animation: 'none', sound: ['thud'],
  build: (v) => v === 'crystal' ? { w: 70, h: 90, parts: [
    E(35, 86, 26, 4, 'shadow'), P([35, 2, 52, 34, 46, 84, 24, 84, 18, 34], 'stone'), P([35, 2, 52, 34, 35, 44, 18, 34], 'light', 0.7), P([35, 44, 52, 34, 46, 84, 35, 80], 'stone2'),
    P([14, 52, 22, 84, 6, 84], 'trim'), P([56, 58, 64, 84, 48, 84], 'trim')] }
    : v === 'pebbles' ? { w: 80, h: 50, parts: [E(40, 46, 34, 3, 'shadow'), E(24, 32, 18, 13, 'stone'), E(54, 28, 20, 15, 'stone2'), E(40, 36, 10, 8, 'stone'), E(20, 28, 7, 4, 'light', 0.5), E(50, 22, 8, 4, 'light', 0.5)] }
    : { w: 90, h: 80, parts: [
    E(45, 75, 38, 4, 'shadow'), P([4, 70, 8, 40, 28, 12, 52, 6, 74, 22, 86, 48, 84, 70, 50, 74], 'stone'),
    P([28, 12, 52, 6, 74, 22, 56, 28, 36, 26], 'light', 0.55), P([56, 28, 74, 22, 86, 48, 84, 70, 56, 70], 'stone2'), L([30, 44, 42, 56, 38, 68], 'dark', 2, 0.6), L([58, 40, 66, 52], 'dark', 2, 0.5)] } });
def({ id: 'bush', family: 'environment', about: 'Rounded bush with berries.', variants: ['round', 'flowering'], suggested: { width: 80, height: 60 }, animation: 'sway', sound: ['rustle'],
  build: (v) => ({ w: 80, h: 60, parts: [
    E(40, 56, 34, 4, 'shadow'), E(22, 38, 20, 18, 'leaf'), E(58, 38, 20, 18, 'leaf'), E(40, 30, 24, 24, 'leaf'), E(40, 20, 14, 8, 'light', 0.4), E(30, 40, 14, 12, 'leaf2', 0.6),
    ...(v === 'flowering' ? [E(26, 26, 5, 5, 'accent'), E(52, 20, 5, 5, 'accent'), E(60, 42, 5, 5, 'accent'), E(34, 46, 4, 4, 'accent')] : [E(28, 44, 3, 3, 'accent'), E(52, 46, 3, 3, 'accent')])] }) });
def({ id: 'cloud', family: 'environment', about: 'Soft cloud (decorative).', variants: ['puffy', 'storm'], suggested: { width: 140, height: 70 }, animation: 'drift', sound: [],
  build: (v) => v === 'storm' ? { w: 140, h: 70, parts: [
    E(70, 30, 62, 14, 'stone'), E(34, 38, 28, 14, 'stone'), E(106, 38, 28, 14, 'stone'), R(20, 34, 100, 16, 'stone', 8), E(70, 26, 30, 9, 'stone2', 0.5), P([72, 46, 62, 62, 70, 60, 64, 70, 80, 54, 72, 56, 78, 46], 'gold')] }
    : ({ w: 140, h: 70, parts: [
    E(70, 56, 56, 6, 'shadow', 0.15), E(36, 44, 26, 18, 'cloud'), E(70, 34, 32, 26, 'cloud'), E(104, 44, 26, 18, 'cloud'), R(28, 40, 88, 22, 'cloud', 11),
    E(60, 24, 14, 7, 'cloud', 0.35)] }) });
def({ id: 'island', family: 'environment', about: 'Small island with sand, grass and a palm.', variants: ['tropical'], suggested: { width: 160, height: 120 }, animation: 'none', sound: [],
  build: () => ({ w: 160, h: 120, parts: [
    E(80, 98, 70, 18, 'water', 0.5), E(80, 88, 66, 22, 'gold'), E(80, 80, 56, 18, 'leaf'), E(80, 76, 44, 12, 'leaf2', 0.7),
    P([84, 78, 86, 28, 92, 28, 92, 78], 'wood'), P([89, 30, 66, 8, 50, 14, 70, 18, 86, 30], 'leaf'), P([89, 30, 112, 8, 128, 14, 108, 18, 92, 30], 'leaf'), P([89, 30, 80, 4, 98, 4], 'leaf2'), E(86, 32, 4, 4, 'accent')] }) });
def({ id: 'building', family: 'environment', about: 'Building facade with lit windows.', variants: ['house', 'tower'], suggested: { width: 120, height: 150 }, animation: 'none', sound: [],
  build: (v) => v === 'tower' ? { w: 70, h: 160, parts: [
    R(10, 20, 50, 136, 'hull', 3), R(10, 20, 50, 8, 'trim'), ...[0, 1, 2, 3, 4, 5].flatMap((i) => [R(18, 36 + i * 20, 12, 12, 'glow', 1), R(40, 36 + i * 20, 12, 12, i % 3 === 1 ? 'dark' : 'glow', 1)]), R(28, 138, 14, 18, 'dark', 2), R(33, 4, 4, 18, 'dark')] }
    : { w: 120, h: 110, parts: [
    E(60, 106, 52, 4, 'shadow'), R(14, 44, 92, 62, 'hull', 2), P([6, 46, 60, 6, 114, 46], 'accent'), P([20, 46, 60, 14, 100, 46], 'hull2', 0.5),
    R(24, 60, 22, 22, 'glass', 2), R(74, 60, 22, 22, 'glass', 2), R(50, 70, 20, 36, 'dark', 3), E(66, 90, 2, 2, 'trim'), R(84, 18, 12, 20, 'dark', 1)] } });
def({ id: 'platform', family: 'environment', about: 'Ground / platform slab with a grass lip.', variants: ['grass', 'stone', 'metal'], suggested: { width: 240, height: 60 }, animation: 'none', sound: [],
  build: (v) => v === 'metal' ? { w: 240, h: 60, parts: [
    R(0, 8, 240, 46, 'dark', 3), R(0, 8, 240, 12, 'stone2', 3), R(0, 10, 240, 3, 'light', 0, 0.5), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => L([i * 30, 54, i * 30 + 30, 20], 'stone', 3, 0.85)), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => E(i * 30, 14, 2.2, 2.2, 'light', 0.8)), R(0, 50, 240, 6, 'stone', 2)] } : ({ w: 240, h: 60, parts: [
    R(0, 12, 240, 48, v === 'grass' ? 'wood' : 'stone', 4), R(0, 16, 240, 8, v === 'grass' ? 'leaf2' : 'stone2', 0, 0.5),
    R(0, 0, 240, 18, v === 'grass' ? 'leaf' : 'stone2', 6), ...[20, 70, 120, 170, 214].map((x, i) => R(x, 30 + (i % 2) * 10, 16, 6, 'stone2', 3, 0.5)), L([0, 18, 240, 18], 'light', 2, 0.45), ...(v === 'stone' ? [L([0, 38, 240, 38], 'dark', 1.6, 0.45), ...[30, 90, 150, 210].map((x) => L([x, 18, x, 38], 'dark', 1.6, 0.45)), ...[0, 60, 120, 180, 240].map((x) => L([x, 38, x, 60], 'dark', 1.6, 0.45))] : [])] }) });
def({ id: 'water', family: 'environment', about: 'Stylised water surface tile (wide).', variants: ['river', 'sea'], suggested: { width: 360, height: 360 }, animation: 'ripple', sound: ['water'],
  build: (v) => v === 'sea' ? { w: 120, h: 120, parts: [
    R(0, 0, 120, 120, 'water'), R(0, 0, 120, 40, 'dark', 0, 0.12), ...[0, 1, 2, 3].flatMap((r) => [0, 1].map((c) => L([c * 60 - 6 + (r % 2) * 30, 18 + r * 30, c * 60 + 12 + (r % 2) * 30, 8 + r * 30, c * 60 + 30 + (r % 2) * 30, 18 + r * 30, c * 60 + 48 + (r % 2) * 30, 10 + r * 30], 'light', 3, 0.4)))] }
    : ({ w: 120, h: 120, parts: [
    R(0, 0, 120, 120, 'water'), ...[[14, 20, 40], [66, 10, 36], [28, 52, 52], [80, 60, 30], [10, 88, 36], [60, 100, 44]].map(([x, y, w]) => L([x, y, x + w * 0.3, y - 3, x + w * 0.6, y + 2, x + w, y], 'light', 2.4, 0.5)),
    ...[[44, 36], [100, 84], [20, 70]].map(([x, y]) => E(x, y, 4, 2, 'light', 0.4))] }) });

// ---------------------------------------------------------------- gameplay
def({ id: 'coin', family: 'gameplay', about: 'Collectible coin with embossed rim and shine.', variants: ['gold', 'token'], suggested: { width: 56, height: 56 }, animation: 'spin-shine', sound: ['collect'],
  build: (v) => ({ w: 60, h: 60, parts: [E(30, 55, 18, 3, 'shadow'), E(30, 30, 27, 27, 'gold2'), E(30, 30, 21, 21, 'gold'), E(30, 30, 16, 16, 'gold'),
    ...(v === 'token' ? [P(ngon(30, 30, 11, 6), 'gold2'), E(30, 30, 4, 4, 'gold')] : [P(star(30, 30, 11, 5, 5), 'gold2')]), P([14, 20, 20, 12, 26, 10, 18, 22], 'light', 0.8)] }) });
def({ id: 'gem', family: 'gameplay', about: 'Faceted gem.', variants: ['diamond', 'emerald'], suggested: { width: 56, height: 56 }, animation: 'float-shine', sound: ['collect'],
  build: (v) => ({ w: 60, h: 60, parts: [E(30, 57, 16, 3, 'shadow'),
    P(v === 'emerald' ? [18, 6, 42, 6, 54, 24, 54, 38, 42, 54, 18, 54, 6, 38, 6, 24] : [14, 8, 46, 8, 58, 24, 30, 56, 2, 24], 'hull'),
    P(v === 'emerald' ? [18, 6, 42, 6, 36, 20, 24, 20] : [14, 8, 46, 8, 38, 24, 22, 24], 'light', 0.8), P(v === 'emerald' ? [6, 24, 24, 20, 24, 40, 6, 38] : [2, 24, 22, 24, 30, 56], 'hull2'), P(v === 'emerald' ? [54, 24, 36, 20, 36, 40, 54, 38] : [58, 24, 38, 24, 30, 56], 'dark', 0.45), E(40, 16, 2.5, 2.5, 'light')] }) });
def({ id: 'heart', family: 'gameplay', about: 'Heart: life / health pickup or HUD icon.', variants: ['full', 'empty'], suggested: { width: 52, height: 48 }, animation: 'pulse', sound: ['collect'],
  build: (v) => ({ w: 60, h: 56, parts: [P(heart(), v === 'empty' ? 'dark' : 'hull'), ...(v === 'empty' ? [] : [E(18, 17, 5.5, 3.6, 'light', 0.75), E(24.5, 12.5, 1.8, 1.4, 'light', 0.9)])] }) });
def({ id: 'key', family: 'gameplay', about: 'Key pickup.', variants: ['gold', 'silver'], suggested: { width: 40, height: 80 }, animation: 'float-shine', sound: ['collect'],
  build: (v) => v === 'silver' ? { w: 40, h: 90, parts: [R(17, 34, 7, 52, 'light', 2), R(6, 66, 11, 5, 'light', 1), R(6, 76, 9, 5, 'light', 1), R(24, 70, 8, 5, 'light', 1), E(20, 10, 8, 8, 'light'), E(10, 20, 8, 8, 'light'), E(30, 20, 8, 8, 'light'), E(20, 22, 9, 9, 'light'), E(20, 18, 4, 4, 'dark'), E(17, 8, 2.4, 2, 'hull2', 0.9)] } : ({ w: 40, h: 90, parts: [R(17, 28, 7, 56, 'gold', 2), R(24, 60, 10, 6, 'gold', 1), R(24, 74, 8, 6, 'gold', 1), E(20, 18, 16, 16, 'gold'), E(20, 18, 8, 8, 'dark'), E(14, 12, 4, 3, 'light', 0.8)] }) });
def({ id: 'chest', family: 'gameplay', about: 'Treasure chest.', variants: ['wood', 'iron'], suggested: { width: 90, height: 70 }, animation: 'none', sound: ['open'],
  build: (v) => v === 'iron' ? { w: 90, h: 70, parts: [E(45, 66, 38, 4, 'shadow'), R(6, 32, 78, 32, 'stone', 3), P([6, 34, 10, 14, 24, 6, 66, 6, 80, 14, 84, 34], 'stone2'), R(6, 30, 78, 7, 'dark', 2), R(14, 30, 7, 34, 'dark', 1), R(69, 30, 7, 34, 'dark', 1), R(38, 28, 14, 20, 'gold', 3), E(45, 37, 3.2, 3.2, 'dark'), ...[16, 28, 62, 74].map((x) => E(x, 44, 1.8, 1.8, 'light', 0.8)), L([12, 20, 36, 12], 'light', 2, 0.35)] } : ({ w: 90, h: 70, parts: [E(45, 66, 38, 4, 'shadow'), R(6, 30, 78, 34, 'wood', 4), P([6, 32, 8, 12, 45, 4, 82, 12, 84, 32], 'wood2'), R(6, 28, 78, 6, 'gold'), R(40, 24, 10, 24, 'gold', 2), R(43, 32, 4, 8, 'dark', 1), L([22, 12, 22, 62], 'dark', 2, 0.4), L([68, 12, 68, 62], 'dark', 2, 0.4)] }) });
def({ id: 'door', family: 'gameplay', about: 'Door / exit.', variants: ['wood', 'steel'], suggested: { width: 80, height: 120 }, animation: 'none', sound: ['open'],
  build: (v) => v === 'steel' ? { w: 70, h: 110, parts: [R(4, 4, 62, 104, 'dark', 3), R(8, 8, 54, 98, 'stone', 2), R(12, 12, 46, 42, 'stone2', 2), R(12, 58, 46, 44, 'stone2', 2), R(18, 18, 34, 9, 'glass', 2), ...[[14, 14], [56, 14], [14, 98], [56, 98]].map(([x, y]) => E(x, y, 2, 2, 'light', 0.8)), E(54, 56, 4.5, 4.5, 'gold'), L([8, 56, 62, 56], 'dark', 2, 0.6)] } : ({ w: 70, h: 110, parts: [R(4, 6, 62, 102, 'dark', 6), P([10, 108, 10, 28, 35, 10, 60, 28, 60, 108], 'wood'), P([14, 108, 14, 30, 35, 16, 56, 30, 56, 108], 'wood2', 0.7), E(48, 66, 4.5, 4.5, 'trim'), L([35, 14, 35, 108], 'dark', 1.5, 0.4)] }) });
def({ id: 'portal', family: 'gameplay', about: 'Swirling portal ring.', variants: ['violet', 'sun'], suggested: { width: 90, height: 120 }, animation: 'swirl', sound: ['whoosh'],
  build: (v) => v === 'sun' ? { w: 80, h: 110, parts: [...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); return P([40 + c * 24 - sn * 5, 55 + sn * 36 + c * 5 * 1.4, 40 + c * 40, 55 + sn * 53, 40 + c * 24 + sn * 5, 55 + sn * 36 - c * 5 * 1.4], i % 2 ? 'gold2' : 'gold'); }), E(40, 55, 26, 36, 'gold'), E(40, 55, 20, 29, 'hull2'), E(40, 55, 12, 18, 'glow', 0.85), E(34, 46, 4, 6, 'light', 0.8)] } : ({ w: 80, h: 110, parts: [E(40, 55, 38, 52, 'hull'), E(40, 55, 30, 44, 'hull2'), E(40, 55, 22, 34, 'dark'), E(40, 55, 12, 22, 'glow', 0.7), E(40, 55, 5, 11, 'light'), L([14, 55, 20, 30, 40, 14], 'light', 2.5, 0.7), L([66, 55, 60, 80, 40, 96], 'light', 2.5, 0.7)] }) });
def({ id: 'shield', family: 'gameplay', about: 'Shield power-up.', variants: ['round', 'heater'], suggested: { width: 60, height: 70 }, animation: 'float-shine', sound: ['powerup'],
  build: (v) => v === 'round' ? { w: 60, h: 70, parts: [E(30, 37, 28, 28, 'hull'), E(30, 37, 23, 23, 'hull2'), E(30, 37, 23, 23, 'dark', 0.12), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => E(30 + Math.cos((i / 8) * 6.2832) * 25.5, 37 + Math.sin((i / 8) * 6.2832) * 25.5, 1.8, 1.8, 'light', 0.8)), E(30, 37, 8.5, 8.5, 'trim'), E(30, 37, 4.5, 4.5, 'light', 0.9), E(21, 26, 7, 4, 'light', 0.5)] } : ({ w: 60, h: 70, parts: [P([30, 2, 56, 10, 54, 40, 30, 68, 6, 40, 4, 10], 'hull'), P([30, 10, 48, 15, 47, 38, 30, 58, 13, 38, 12, 15], 'hull2'), P([30, 10, 48, 15, 47, 38, 30, 38], 'light', 0.35), P(star(30, 34, 11, 5, 5), 'trim'), L([30, 6, 30, 62], 'light', 1.2, 0.3)] }) });
def({ id: 'star', family: 'gameplay', about: 'Star power-up / reward.', variants: ['gold', 'comet'], suggested: { width: 60, height: 60 }, animation: 'float-shine', sound: ['powerup'],
  build: (v) => v === 'comet' ? { w: 64, h: 64, parts: [P([34, 18, 2, 46, 26, 36], 'accent', 0.6), P([40, 28, 12, 62, 36, 42], 'hull2', 0.5), P(star(42, 24, 18, 8, 5), 'gold2'), P(star(42, 24, 14, 6, 5), 'gold'), P([42, 24, 31, 19, 36, 14], 'light', 0.7), E(42, 26, 3, 3, 'gold2', 0.6)] } : ({ w: 64, h: 64, parts: [P(star(32, 33, 30, 13, 5), 'gold2'), P(star(32, 33, 23, 10, 5), 'gold'), P([32, 33, 12, 22, 20, 14], 'light', 0.7), E(32, 36, 4.5, 4.5, 'gold2', 0.6)] }) });
def({ id: 'crate', family: 'gameplay', about: 'Wooden/metal crate: a solid obstacle or pickup box.', variants: ['wood', 'metal'], suggested: { width: 70, height: 70 }, animation: 'none', sound: ['thud'],
  build: (v) => v === 'metal' ? { w: 70, h: 70, parts: [E(35, 67, 30, 3, 'shadow'), R(4, 4, 62, 62, 'dark', 3), R(7, 7, 56, 56, 'stone', 2), ...[18, 31, 44].map((y) => R(9, y, 52, 6, 'stone2', 1, 0.9)), ...[[4, 4], [48, 4], [4, 48], [48, 48]].map(([x, y]) => R(x, y, 18, 18, 'dark', 2)), ...[[13, 13], [57, 13], [13, 57], [57, 57]].map(([x, y]) => E(x, y, 2.2, 2.2, 'light', 0.85)), R(26, 26, 18, 18, 'gold', 2, 0.9)] } : ({ w: 70, h: 70, parts: [E(35, 67, 30, 3, 'shadow'), R(4, 4, 62, 62, 'wood', 3), R(10, 10, 50, 50, 'wood2', 2), L([10, 10, 60, 60], 'dark', 4, 0.7), L([60, 10, 10, 60], 'dark', 4, 0.7), R(4, 4, 62, 62, 'dark', 3, 0.0), E(12, 12, 2, 2, 'light'), E(58, 12, 2, 2, 'light'), E(12, 58, 2, 2, 'light'), E(58, 58, 2, 2, 'light')] }) });
def({ id: 'spikes', family: 'gameplay', about: 'Spike row: an unmistakable hazard (never decoration).', variants: ['floor', 'bar'], suggested: { width: 100, height: 50 }, animation: 'none', sound: ['hurt'],
  build: (v) => v === 'bar' ? { w: 100, h: 50, parts: [R(0, 20, 100, 10, 'dark', 4), R(2, 22, 96, 4, 'stone2', 2, 0.8), ...[0, 1, 2, 3, 4].flatMap((i) => [P([8 + i * 20, 20, 16 + i * 20, 1, 24 + i * 20, 20], 'hull'), P([8 + i * 20, 30, 16 + i * 20, 49, 24 + i * 20, 30], 'hull'), E(16 + i * 20, 25, 4.2, 4.2, 'glow')])] } : ({ w: 100, h: 50, parts: [R(0, 38, 100, 12, 'dark', 3), ...[0, 1, 2, 3].map((i) => P([4 + i * 24, 40, 16 + i * 24, 2, 28 + i * 24, 40], 'hull')), ...[0, 1, 2, 3].map((i) => P([16 + i * 24, 2, 22 + i * 24, 40, 16 + i * 24, 40], 'light', 0.5)), ...[0, 1, 2, 3].map((i) => E(16 + i * 24, 6, 2.2, 2.2, 'glow'))] }) });
def({ id: 'log', family: 'environment', about: 'Floating log / plank obstacle, wide and low (side view).', variants: ['log', 'plank'], suggested: { width: 250, height: 64 }, animation: 'bob', sound: ['thud'],
  build: (v) => v === 'plank' ? { w: 100, h: 26, parts: [E(50, 24, 44, 3, 'shadow'), R(2, 3, 96, 20, 'wood', 4), L([6, 9, 94, 9], 'wood2', 1.6, 0.7), L([6, 15, 94, 15], 'wood2', 1.6, 0.7), E(12, 13, 1.6, 1.6, 'dark'), E(88, 13, 1.6, 1.6, 'dark')] }
    : { w: 100, h: 26, parts: [E(50, 24, 44, 3, 'shadow'), R(8, 2, 84, 21, 'wood', 10), R(12, 4, 76, 7, 'wood2', 3, 0.7), L([20, 15, 36, 15], 'dark', 1.4, 0.5), L([52, 18, 74, 18], 'dark', 1.4, 0.5), E(10, 12.5, 6, 10, 'wood2'), E(10, 12.5, 3, 5.5, 'wood'), E(90, 12.5, 6, 10, 'wood2'), E(90, 12.5, 3, 5.5, 'wood')] } });
def({ id: 'mine', family: 'gameplay', about: 'Floating spiked mine: an unmistakable hazard.', variants: ['naval', 'buoy'], suggested: { width: 100, height: 100 }, animation: 'bob', sound: ['hurt'],
  build: (v) => v === 'buoy' ? { w: 60, h: 60, parts: [E(30, 57, 18, 3, 'shadow'), P(star(30, 32, 25, 20, 8), 'dark', 0.55), P([14, 44, 20, 22, 40, 22, 46, 44], 'accent'), P([20, 22, 40, 22, 38, 14, 22, 14], 'light'), R(15, 31, 30, 5, 'light', 1), R(27, 4, 6, 12, 'dark', 2), E(30, 4, 5, 5, 'glow'), E(22, 30, 3, 3, 'light', 0.8)] } : ({ w: 60, h: 60, parts: [E(30, 57, 18, 3, 'shadow'), P(star(30, 30, 29, 19, 8), 'dark'), E(30, 30, 18, 18, 'hull'), E(30, 30, 11, 11, 'hull2'), E(30, 30, 4.5, 4.5, 'glow'), E(24, 23, 4, 3, 'light', 0.8), R(27, 0, 6, 8, 'dark', 2)] }) });
def({ id: 'ripple', family: 'environment', about: 'Short water streak / foam dash for scrolling water or lane markers (decorative).', variants: ['streak', 'foam'], suggested: { width: 20, height: 60 }, animation: 'none', sound: [],
  build: (v) => v === 'foam' ? { w: 20, h: 60, parts: [E(10, 14, 6, 10, 'cloud', 0.85), E(10, 32, 8, 12, 'cloud', 0.9), E(10, 50, 5, 8, 'cloud', 0.8)] } : { w: 20, h: 60, parts: [L([10, 2, 7, 16, 13, 30, 7, 44, 10, 58], 'light', 3.4, 0.9), E(10, 30, 2.4, 2.4, 'cloud', 0.9)] } });

// ---------------------------------------------------------------- top-down (M4.B): seen from above, drawn to read at 36-100 px
def({ id: 'ranger', family: 'character', about: 'Top-down hero seen from above: hood, shoulders and a weapon pointing up (arena shooters, survival, twin-stick).', variants: ['gunner', 'mage'], suggested: { width: 56, height: 56 }, animation: 'hover', sound: ['step', 'hurt'],
  build: (v) => ({ w: 64, h: 64, parts: [
    E(32, 40, 25, 22, 'shadow'),
    E(32, 38, 24, 20, 'dark'), E(32, 37, 22, 18, 'hull'), E(32, 40, 15, 9, 'hull2', 0.7),
    E(11, 38, 8, 11, 'hull2'), E(53, 38, 8, 11, 'hull2'),
    ...(v === 'mage'
      ? [R(46, 4, 4, 44, 'wood', 2), E(48, 6, 7, 7, 'glow'), E(48, 6, 3.5, 3.5, 'light'), E(48, 30, 5, 5, 'skin')]
      : [R(36, 3, 10, 30, 'dark', 3), R(38, 5, 6, 24, 'stone', 2), E(41, 4, 5, 3, 'glow'), E(41, 33, 6, 6, 'skin'), R(37, 26, 8, 4, 'trim', 1)]),
    E(23, 36, 5, 5, 'skin'),
    E(32, 31, 13, 13, 'accent'), E(32, 29, 10, 9, 'hull2', 0.6), R(21, 24, 22, 6, 'dark', 3), R(23, 25, 18, 3, 'glow', 1.5), E(32, 44, 8, 4, 'trim')] }) });
def({ id: 'grunt', family: 'character', about: 'Top-down basic enemy: a hunched shambler with long reaching arms and glowing eyes.', variants: ['ghoul', 'zombie'], suggested: { width: 54, height: 54 }, animation: 'menace', sound: ['growl', 'hit'],
  build: (v) => ({ w: 64, h: 64, parts: [
    E(32, 38, 26, 22, 'shadow'),
    P([16, 34, 4, 16, 2, 6, 10, 3, 14, 14, 22, 28], 'hull2'), P([48, 34, 60, 16, 62, 6, 54, 3, 50, 14, 42, 28], 'hull2'),
    P([8, 6, 10, 0, 13, 7], 'light'), P([56, 6, 54, 0, 51, 7], 'light'),
    E(32, 38, 20, 19, 'dark'), E(32, 37, 18, 17, 'hull'),
    ...(v === 'zombie' ? [L([18, 34, 46, 40], 'light', 2.2, 0.8), L([20, 44, 44, 32], 'light', 2.2, 0.8)] : [E(32, 42, 11, 6, 'hull2', 0.8), L([24, 30, 24, 46], 'dark', 1.6, 0.5), L([40, 30, 40, 46], 'dark', 1.6, 0.5)]),
    E(32, 24, 11, 10, 'hull2'), E(27, 23, 3.4, 3.4, 'glow'), E(37, 23, 3.4, 3.4, 'glow'), L([27, 30, 30, 32, 34, 32, 37, 30], 'dark', 1.6)] }) });
def({ id: 'swarmer', family: 'character', about: 'Top-down small fast enemy: a beetle with a pointed shell, legs and feelers.', variants: ['beetle', 'wasp'], suggested: { width: 36, height: 36 }, animation: 'hover', sound: ['skitter', 'hit'],
  build: (v) => ({ w: 40, h: 44, parts: [
    E(20, 26, 14, 16, 'shadow'),
    ...[10, 20, 30].flatMap((y) => [L([10, y, 2, y - 4], 'dark', 2.2), L([30, y, 38, y - 4], 'dark', 2.2)]),
    L([16, 8, 11, 1], 'dark', 1.6), L([24, 8, 29, 1], 'dark', 1.6),
    P([20, 6, 31, 14, 33, 28, 26, 40, 20, 43, 14, 40, 7, 28, 9, 14], 'dark'), P([20, 9, 29, 16, 30, 28, 24, 38, 20, 40, 16, 38, 10, 28, 11, 16], 'hull'),
    ...(v === 'wasp' ? [R(10, 20, 20, 4, 'dark', 1), R(11, 28, 18, 4, 'dark', 1), R(13, 35, 14, 3, 'dark', 1)] : [L([20, 12, 20, 40], 'dark', 1.4), E(14, 22, 3, 5, 'light', 0.7), E(26, 22, 3, 5, 'light', 0.7)]),
    E(20, 12, 6.5, 5.5, 'hull2'), E(17, 11, 1.8, 1.8, 'glow'), E(23, 11, 1.8, 1.8, 'glow')] }) });
def({ id: 'brute', family: 'character', about: 'Top-down heavy enemy: a wide armoured hulk with spiked shoulders and a small head.', variants: ['ogre', 'golem'], suggested: { width: 100, height: 100 }, animation: 'menace', sound: ['growl', 'thud'],
  build: (v) => ({ w: 88, h: 88, parts: [
    E(44, 50, 38, 32, 'shadow'),
    E(44, 48, 34, 30, 'dark'),
    ...(v === 'golem'
      ? [P([10, 40, 18, 22, 34, 18, 44, 24, 54, 18, 70, 22, 78, 40, 72, 62, 56, 70, 32, 70, 16, 62], 'stone'), P([20, 40, 28, 28, 44, 30, 60, 28, 68, 40, 62, 58, 44, 62, 26, 58], 'stone2'), L([24, 36, 36, 46, 30, 56], 'dark', 2), L([64, 34, 54, 44, 60, 56], 'dark', 2), E(44, 24, 10, 8, 'stone2'), E(40, 23, 2.4, 2.4, 'glow'), E(48, 23, 2.4, 2.4, 'glow')]
      : [E(44, 47, 31, 27, 'hull'), E(44, 52, 20, 14, 'hull2', 0.7), R(28, 36, 32, 24, 'stone', 6), R(30, 38, 28, 7, 'stone2', 3, 0.8), ...[33, 44, 55].map((x) => E(x, 54, 1.8, 1.8, 'dark')),
         E(44, 24, 12, 11, 'skin'), P([34, 20, 30, 8, 38, 16], 'light'), P([54, 20, 58, 8, 50, 16], 'light'), E(40, 24, 2.6, 2.6, 'glow'), E(48, 24, 2.6, 2.6, 'glow'), R(38, 30, 12, 3, 'dark', 1)]),
    E(10, 40, 11, 13, 'stone'), E(78, 40, 11, 13, 'stone'), P([2, 34, 6, 22, 10, 33], 'light'), P([86, 34, 82, 22, 78, 33], 'light'), P([4, 46, 0, 40, 6, 41], 'light'), P([84, 46, 88, 40, 82, 41], 'light'),
    E(14, 66, 9, 9, 'skin'), E(74, 66, 9, 9, 'skin')] }) });
def({ id: 'spitter', family: 'character', about: 'Top-down ranged enemy: a squat toad-like thing with a glowing, open maw it spits from.', variants: ['toad', 'cultist'], suggested: { width: 62, height: 62 }, animation: 'squash', sound: ['spit', 'hit'],
  build: (v) => ({ w: 64, h: 64, parts: [
    E(32, 38, 27, 23, 'shadow'),
    ...(v === 'cultist'
      ? [P([32, 6, 50, 26, 58, 56, 32, 60, 6, 56, 14, 26], 'dark'), P([32, 10, 46, 28, 52, 52, 32, 55, 12, 52, 18, 28], 'hull'), E(32, 24, 11, 11, 'dark'), E(32, 26, 8, 7, 'hull2'), E(28, 25, 2, 2, 'glow'), E(36, 25, 2, 2, 'glow'), E(32, 40, 7, 7, 'glow'), E(32, 40, 3.5, 3.5, 'light')]
      : [E(32, 40, 26, 20, 'dark'), E(32, 39, 24, 18, 'hull'), E(32, 44, 16, 9, 'hull2', 0.7), ...[[16, 36], [48, 36], [22, 52], [42, 52]].map(([x, y]) => E(x, y, 3.2, 3.2, 'hull2')),
         E(32, 22, 17, 11, 'dark'), E(32, 22, 14, 8, 'accent'), E(32, 21, 8, 6, 'glow'), E(32, 21, 4, 3, 'light'), E(18, 12, 6, 6, 'hull2'), E(46, 12, 6, 6, 'hull2'), E(18, 12, 3, 3, 'light'), E(46, 12, 3, 3, 'light'), E(18, 12, 1.4, 1.4, 'dark'), E(46, 12, 1.4, 1.4, 'dark')])] }) });
def({ id: 'shot', family: 'gameplay', about: 'A projectile: a friendly bolt or a hostile glob, bright against dark ground.', variants: ['bolt', 'spit', 'orb'], suggested: { width: 20, height: 20 }, animation: 'pulse', sound: ['shoot'],
  build: (v) => v === 'spit' ? { w: 28, h: 28, parts: [E(14, 14, 13, 13, 'accent', 0.35), E(14, 15, 9, 10, 'accent'), E(12, 12, 4, 4, 'light', 0.85), E(19, 8, 2.4, 2.4, 'accent'), E(7, 20, 2, 2, 'accent')] }
    : v === 'orb' ? { w: 28, h: 28, parts: [E(14, 14, 13, 13, 'glow', 0.3), E(14, 14, 9, 9, 'trim'), E(14, 14, 6, 6, 'glow'), E(14, 14, 3, 3, 'light')] }
    : { w: 28, h: 28, parts: [E(14, 14, 13, 13, 'glow', 0.3), P([14, 1, 21, 14, 14, 27, 7, 14], 'trim'), P([14, 5, 18, 14, 14, 23, 10, 14], 'light')] } });
def({ id: 'icon', family: 'gameplay', about: 'Small round icon for upgrade cards and HUD: damage, speed, health, multishot, rate, shield.', variants: ['damage', 'speed', 'health', 'multishot', 'rate', 'shield'], suggested: { width: 64, height: 64 }, animation: 'none', sound: ['powerup'],
  build: (v) => { const base: Part[] = [E(24, 24, 23, 23, 'dark'), E(24, 24, 21, 21, 'hull'), E(24, 20, 17, 12, 'light', 0.2)]; const art = (parts: Part[]) => ({ w: 48, h: 48, parts: [...base, ...parts] });
    if (v === 'speed') return art([P([10, 14, 22, 24, 10, 34, 14, 34, 26, 24, 14, 14], 'accent'), P([24, 14, 36, 24, 24, 34, 28, 34, 40, 24, 28, 14], 'accent')]);
    if (v === 'health') return art([R(20, 10, 8, 28, 'accent', 2), R(10, 20, 28, 8, 'accent', 2)]);
    if (v === 'multishot') return art([...[12, 24, 36].map((x) => P([x, 8, x + 5, 16, x + 5, 32, x - 5, 32, x - 5, 16], 'accent')), ...[12, 24, 36].map((x) => R(x - 5, 34, 10, 4, 'dark', 1))]);
    if (v === 'rate') return art([P([27, 6, 12, 26, 22, 26, 18, 42, 36, 20, 26, 20], 'accent')]);
    if (v === 'shield') return art([P([24, 8, 38, 14, 36, 30, 24, 42, 12, 30, 10, 14], 'accent'), P([24, 13, 33, 17, 31, 28, 24, 36, 17, 28, 15, 17], 'dark', 0.5)]);
    return art([P([24, 6, 30, 20, 42, 24, 30, 28, 24, 42, 18, 28, 6, 24, 18, 20], 'accent'), E(24, 24, 5, 5, 'accent')]); } });

// ---------------------------------------------------------------- interface (nine-slice: stretches to any size)
def({ id: 'panel', family: 'ui', about: 'Stretchable panel/card for menus, dialogs and HUD backplates (nine-slice; any size keeps crisp corners).', variants: ['plain', 'ribbon', 'dark'], suggested: { width: 560, height: 360 }, animation: 'none', sound: ['tap'], slice: 9,
  build: (v) => v === 'dark' ? { w: 40, h: 40, parts: [R(1, 2, 38, 37, 'shadow', 8, 0.3), R(0, 0, 38, 37, 'accent', 8), R(2.2, 2.2, 33.6, 32.6, 'dark', 6.5), R(2.2, 2.2, 33.6, 32.6, 'hull2', 6.5, 0.1)] } : { w: 40, h: 40, parts: [R(1, 2, 38, 37, 'shadow', 8, 0.25), R(0, 0, 38, 37, 'dark', 8), R(1.6, 1.6, 34.8, 33.8, 'hull', 7), R(3, 3, 32, 14, 'light', 6, 0.35), ...(v === 'ribbon' ? [R(0, 0, 38, 6, 'accent', 6)] : [])] } });
def({ id: 'button', family: 'ui', about: 'Stretchable button: raised, with a lighter top edge so it reads as pressable (nine-slice).', variants: ['primary', 'soft'], suggested: { width: 360, height: 110 }, animation: 'none', sound: ['tap'], slice: 9,
  build: (v) => v === 'soft' ? { w: 40, h: 20, parts: [R(1, 3, 38, 16, 'shadow', 8, 0.2), R(0, 0, 38, 17, 'hull', 8.5), R(1.6, 1.6, 34.8, 13.8, 'hull2', 7.5), R(1.6, 8, 34.8, 7.4, 'hull', 6, 0.35)] } : ({ w: 40, h: 20, parts: [R(1, 3, 38, 16, 'shadow', 8, 0.3), R(0, 0, 38, 17, 'dark', 8), R(1.4, 1.4, 35.2, 14.2, 'accent', 7), R(3, 2.6, 32, 5.2, 'light', 3, 0.45)] }) });

export const IDENTITIES: readonly IdentityDef[] = D;
export const identityIds = (): string[] => D.map((d) => d.id);
export function identityDef(id: string): IdentityDef | undefined { return D.find((d) => d.id === id); }
