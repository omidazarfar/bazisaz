/**
 * M4.A art directions. A theme is data: palettes, a STYLE KIT (how roles become paint, outline, shading, geometry rounding,
 * grid snapping and glow), a scene look (sky, background, ground) and the typography, UI style and audio profile that belong
 * with it. Four kits differ in construction, not only in colour: cartoon (thick ink outline, gradients, bubbly corners),
 * pixel (grid-snapped, flat, hard outline), neon (dark fills, bright glowing edges, sharp corners) and storybook (no outline,
 * soft gradients, organic curves, quiet palette).
 */
export interface Palette { main: string; second: string; accent: string; dark: string; light: string; water: string; skin?: string }
export interface Naturals { leaf: string; stone: string; wood: string; gold: string }
export interface StyleKit {
  /** art pixels per unit of an identity's native grid */
  scale: number;
  /** snap coordinates to this many art px (0 = off) */
  grid: number;
  /** outline width in units (0 = none) and colour source */
  outline: number;
  /** 0 none, 1 gentle corner cutting, 2 organic */
  round: 0 | 1 | 2;
  gradient: boolean;
  glow: boolean;
  /** fills are darkened toward the palette's dark colour (neon) */
  darkFill: number;
  shadowOpacity: number;
  lightOpacity: number;
}
export interface ThemeUi { panel: string; panelText: string; button: string; buttonText: string; accent: string; radius: number; border: number; hudFont: string; shadow: boolean }
export interface Theme {
  id: string; name: string; about: string;
  kit: StyleKit;
  naturals: Naturals;
  palettes: Record<string, Palette>;
  defaultPalette: string;
  sky: string; background: string; fontFamily: string;
  ui: ThemeUi;
  audio: string;
  /** motion personality: amplitude multiplier for animation recipes (1 = default) */
  motion: { amplitude: number; speed: number; snap: boolean };
  /** light, safe-for-reduced-motion descriptors for diagnostics */
  keywords: string[];
}
const P = (main: string, second: string, accent: string, dark: string, light: string, water: string, skin?: string): Palette => ({ main, second, accent, dark, light, water, skin });

export const THEMES: readonly Theme[] = [
  { id: 'candy-cartoon', name: 'Colourful cartoon', about: 'Bright casual look: thick ink outlines, glossy gradients, bubbly shapes, chunky friendly type.',
    kit: { scale: 3, grid: 0, outline: 2.4, round: 1, gradient: true, glow: false, darkFill: 0, shadowOpacity: 0.22, lightOpacity: 0.6 },
    naturals: { leaf: '#58c957', stone: '#a9a3b8', wood: '#c98a4b', gold: '#ffc933' },
    palettes: {
      sunset: P('#ff8a3d', '#ffd23f', '#ef476f', '#3d2b4d', '#fff3d6', '#3fb8d9', '#ffcfa6'),
      lagoon: P('#26c6da', '#ffe066', '#ff6b6b', '#1d4e6b', '#f4ffff', '#2aa6e0', '#ffd8b5'),
      meadow: P('#7ed957', '#ffd23f', '#ff7a5c', '#3b4d2e', '#fffbe0', '#4cc9f0', '#ffd9b0'),
      ash: P('#ff7a3d', '#ffc857', '#ff4d6d', '#140d10', '#ffeedd', '#2b2126', '#f2c9a5'),
      candy: P('#ff5fa2', '#ffd1e8', '#7c5cff', '#4a2548', '#fff0f8', '#6ec6ff', '#ffd9c7'),
    }, defaultPalette: 'sunset', sky: 'day', background: '#8fd3f4', fontFamily: 'Fredoka',
    ui: { panel: '#fff7e0', panelText: '#3d2b4d', button: '#ff8a3d', buttonText: '#ffffff', accent: '#ef476f', radius: 28, border: 6, hudFont: 'Fredoka', shadow: true },
    audio: 'candy-pop', motion: { amplitude: 1.2, speed: 1, snap: false }, keywords: ['casual', 'kids', 'cartoon', 'bright', 'friendly', 'river', 'water', 'tropical'] },
  { id: 'pixel-retro', name: 'Pixel / retro', about: 'Chunky pixel look: grid-snapped flat colour, hard outline, limited palette, step animation.',
    kit: { scale: 2, grid: 4, outline: 2, round: 0, gradient: false, glow: false, darkFill: 0, shadowOpacity: 0.4, lightOpacity: 1 },
    naturals: { leaf: '#3fa34d', stone: '#8c8aa0', wood: '#a0623a', gold: '#ffcf4a' },
    palettes: {
      gameboy: P('#8bac0f', '#9bbc0f', '#306230', '#0f380f', '#c4e07a', '#306230', '#c4e07a'),
      arcade: P('#e84a5f', '#ffd166', '#06d6a0', '#2a1a3a', '#f8f1e4', '#118ab2', '#f4b68a'),
      dusk: P('#7b5ea7', '#f2a65a', '#e4572e', '#1b1b3a', '#f3e9dc', '#3a6ea5', '#f1c6a0'),
      mint: P('#2ec4b6', '#ffbf69', '#ff5964', '#1c2541', '#f0fff4', '#3a86ff', '#ffd6b0'),
    }, defaultPalette: 'arcade', sky: 'dusk', background: '#1b1b3a', fontFamily: 'Press Start 2P',
    ui: { panel: '#2a1a3a', panelText: '#f8f1e4', button: '#e84a5f', buttonText: '#f8f1e4', accent: '#ffd166', radius: 0, border: 6, hudFont: 'Press Start 2P', shadow: false },
    audio: 'retro-arcade', motion: { amplitude: 1, speed: 1, snap: true }, keywords: ['retro', 'pixel', '8-bit', 'arcade', 'platformer'] },
  { id: 'neon-grid', name: 'Neon arcade / sci-fi', about: 'Dark glass look: near-black fills, bright glowing edges, sharp geometry, light trails.',
    kit: { scale: 3, grid: 0, outline: 1.6, round: 0, gradient: false, glow: true, darkFill: 0.82, shadowOpacity: 0, lightOpacity: 0.7 },
    naturals: { leaf: '#3dff9a', stone: '#6f7bff', wood: '#ff9a3d', gold: '#ffe14d' },
    palettes: {
      cyan: P('#27e6ff', '#7b5cff', '#ff3d8b', '#05060f', '#c8fbff', '#0b6cff'),
      magenta: P('#ff3df0', '#27e6ff', '#ffe14d', '#07040f', '#ffd6fb', '#7a2cff'),
      lime: P('#a8ff3d', '#27ffd0', '#ff6a3d', '#03090a', '#eaffcf', '#17b890'),
      ember: P('#ff7a2e', '#ffd23f', '#3dd9ff', '#0b0505', '#fff0d9', '#ff3d3d'),
    }, defaultPalette: 'cyan', sky: 'space', background: '#05060f', fontFamily: 'Kenney Future',
    ui: { panel: '#0b0e24', panelText: '#c8fbff', button: '#0b0e24', buttonText: '#27e6ff', accent: '#ff3d8b', radius: 6, border: 3, hudFont: 'Kenney Future', shadow: false },
    audio: 'neon-arcade', motion: { amplitude: 0.8, speed: 1.2, snap: false }, keywords: ['neon', 'sci-fi', 'space', 'cyber', 'synth', 'robot', 'arcade'] },
  { id: 'storybook', name: 'Soft illustrated / cozy', about: 'Gentle storybook look: no outline, soft gradients, organic curves, warm muted palette, calm motion.',
    kit: { scale: 3, grid: 0, outline: 0, round: 2, gradient: true, glow: false, darkFill: 0, shadowOpacity: 0.18, lightOpacity: 0.5 },
    naturals: { leaf: '#8fb583', stone: '#b3aaa0', wood: '#c49a6c', gold: '#e8c872' },
    palettes: {
      meadow: P('#8fb996', '#f2cc8f', '#e07a5f', '#4a5759', '#fdf6e3', '#9ac5d8', '#f4c9a8'),
      dusk: P('#b78fa9', '#f4d6a0', '#e8847c', '#4b3f5c', '#fff4e6', '#8aa6c8', '#f6cdb0'),
      cottage: P('#d9a37a', '#a8c3a0', '#c8553d', '#5a4636', '#fff1dd', '#8fb5c4', '#f5cfae'),
      moon: P('#8ea6d4', '#e8d9a8', '#f08ea0', '#2f3a5a', '#f5f1ff', '#7a95c8', '#f1d2c0'),
    }, defaultPalette: 'meadow', sky: 'dawn', background: '#f6ead7', fontFamily: 'DM Sans',
    ui: { panel: '#fdf6e3', panelText: '#4a5759', button: '#e07a5f', buttonText: '#fdf6e3', accent: '#8fb996', radius: 36, border: 0, hudFont: 'DM Sans', shadow: true },
    audio: 'storybook-calm', motion: { amplitude: 0.7, speed: 0.8, snap: false }, keywords: ['cozy', 'calm', 'storybook', 'gentle', 'puzzle', 'nature'] },
];
export const themeIds = (): string[] => THEMES.map((t) => t.id);
export function theme(id: string): Theme | undefined { return THEMES.find((t) => t.id === id); }

// ------------------------------------------------------------------- colour helpers (pure)
export const parse = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
export const toHex = (c: number[]): string => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a: string, b: string, t: number): string => { const x = parse(a), y = parse(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
export const lighten = (c: string, t: number) => mix(c, '#ffffff', t);
export const darken = (c: string, t: number) => mix(c, '#000000', t);
/** deterministic small hue-ish variation from a seed: shifts channels by a few percent, never changes the identity */
export function jitter(c: string, seed: number, amount = 0.06): string {
  const r = (n: number) => { let s = (seed * 2654435761 + n * 40503) >>> 0; s ^= s >>> 15; s = Math.imul(s, 2246822519) >>> 0; s ^= s >>> 13; return (s % 2001) / 1000 - 1; };
  const x = parse(c);
  return toHex(x.map((v, i) => v * (1 + r(i + 1) * amount)));
}
