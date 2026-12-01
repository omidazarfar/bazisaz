import type { Sprite } from './sprites';

/**
 * The minimal style (chosen by the owner on 2026-11-30): the library drawn again as dark silhouettes with a rim of
 * warm light along their tops, enemies with a red rim and eyes that glow, things to collect as small lights, and
 * buttons and frames as quiet see-through shapes with white marks. Each picture keeps its size and its poses, so a
 * game changes style without anything else changing (src/editor/restyle.ts).
 *
 * Most pictures are made from the classic drawing itself: its outline filled dark (an SVG filter on its shape), or
 * filled with light and a glow. The ones that need more (the hero, the buttons, the frames) are drawn here.
 */

/** The dark of every silhouette, and the light along its top edge. */
export const SHADE = '#170d22';
const RIM = '#ffbe98';
export const DANGER = '#ff5a6e';

/** What colour each thing to collect glows. */
const LIGHTS: Record<string, string> = {
  coin: '#ffd98a', star: '#fff0b0', gem: '#9ff0ff', heart: '#ff8fa3', key: '#ffe08a', apple: '#ff9a8a', berry: '#ff8fb8',
  cherries: '#ff7a8a', bullet: '#fff1d6', shield: '#a8d8ff', candy: '#ffb3e6', slash: '#ffffff', clock: '#cfe8ff',
  trophy: '#ffd98a', crystal: '#9ff0ff', sun: '#fff4dc', moon: '#f2f0dc', ghost: '#dfe8ff',
};
/** Pale and see-through rather than dark: water, clouds. */
const VEILS: Record<string, string> = { water: '#9fd8ff', cloud: '#fff1e6', 'cloud-step': '#fff1e6' };
/** Left as they are: their faces are the game (numbers, noughts and crosses, cards). */
const KEEP = new Set(['card', 'ring', 'tile-empty', 'tile-x', 'tile-o', 'n-2', 'n-4', 'n-8', 'n-16', 'n-32', 'n-64', 'n-128', 'n-256', 'n-512', 'n-1024', 'n-2048']);

/** A silhouette of what `body` draws: its shape in the dark, lit along the top by `rim`. */
export function silhouette(body: string, rim: string | null = RIM, w = 100, h = 100, sideways = true): string {
  // No rim: the dark shape alone (the inside of a ground made of tiles, which must join without seams).
  if (rim === null) return `<defs><filter id="ms"><feFlood flood-color="${SHADE}"/><feComposite in2="SourceAlpha" operator="in"/></filter></defs><g filter="url(#ms)">${body}</g>`;
  const lift = Math.max(2.5, Math.min(w, h) * 0.035);
  return `<defs><filter id="ms" x="-5%" y="-5%" width="110%" height="115%" color-interpolation-filters="sRGB">` +
    `<feFlood flood-color="${SHADE}"/><feComposite in2="SourceAlpha" operator="in" result="dark"/>` +
    `<feOffset in="SourceAlpha" dx="${sideways ? (lift * 0.4).toFixed(1) : 0}" dy="${lift.toFixed(1)}" result="down"/>` +
    `<feComposite in="SourceAlpha" in2="down" operator="out" result="edge"/>` +
    `<feFlood flood-color="${rim}"/><feComposite in2="edge" operator="in" result="lit"/>` +
    `<feMerge><feMergeNode in="dark"/><feMergeNode in="lit"/></feMerge></filter></defs>` +
    `<g filter="url(#ms)">${body}</g>`;
}

/** A small light in the shape of what `body` draws, with a soft glow round it; drawn a little smaller to leave room for the glow. */
export function light(body: string, colour: string, w: number, h: number, alpha = 1): string {
  const blur = Math.max(3, Math.min(w, h) * 0.06);
  return `<defs><filter id="ml" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">` +
    `<feFlood flood-color="${colour}"/><feComposite in2="SourceAlpha" operator="in" result="shape"/>` +
    `<feGaussianBlur in="shape" stdDeviation="${blur.toFixed(1)}" result="glow"/>` +
    `<feFlood flood-color="#ffffff" flood-opacity="0.55"/><feComposite in2="SourceAlpha" operator="in" result="white"/>` +
    `<feMorphology in="white" operator="erode" radius="${(Math.min(w, h) * 0.12).toFixed(1)}" result="core"/>` +
    `<feGaussianBlur in="core" stdDeviation="${(blur * 0.6).toFixed(1)}" result="soft"/>` +
    `<feMerge><feMergeNode in="glow"/><feMergeNode in="shape"/><feMergeNode in="soft"/></feMerge></filter></defs>` +
    `<g opacity="${alpha}" filter="url(#ml)" transform="translate(${(w * 0.11).toFixed(1)} ${(h * 0.11).toFixed(1)}) scale(0.78)">${body}</g>`;
}

/** Eyes that glow, laid over a silhouette, at shares of its size. */
const glowEyes = (w: number, h: number, eyes: [number, number][], r: number, colour = DANGER) =>
  `<defs><filter id="me" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="${(r * 0.8).toFixed(1)}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>` +
  eyes.map(([x, y]) => `<circle cx="${(x * w).toFixed(1)}" cy="${(y * h).toFixed(1)}" r="${r}" fill="${colour}" filter="url(#me)"/>`).join('');

/** Where the eyes of the enemies are, as shares of the picture. */
const EYES: Record<string, { at: [number, number][]; r: number; colour?: string }> = {
  slime: { at: [[0.4, 0.48], [0.62, 0.48]], r: 4.5 },
  bat: { at: [[0.45, 0.42], [0.55, 0.42]], r: 3.5 },
  spikeball: { at: [[0.4, 0.48], [0.6, 0.48]], r: 4.5 },
  skeleton: { at: [[0.39, 0.33], [0.63, 0.33]], r: 4.5 },
  alien: { at: [[0.34, 0.46], [0.66, 0.46]], r: 5, colour: '#8affc1' },
  bomb: { at: [[0.42, 0.6], [0.6, 0.6]], r: 4 },
  ufo: { at: [[0.3, 0.68], [0.5, 0.7], [0.7, 0.68]], r: 4, colour: '#8ff7ff' },
  robot: { at: [[0.38, 0.33], [0.62, 0.33]], r: 4, colour: '#8ff7ff' },
  knight: { at: [[0.5, 0.4]], r: 0 },
};

// ── Drawn here ─────────────────────────────────────────────────────────────────────────────────────────────

/** The hero: a small runner, a long scarf catching the light. `legs`: the feet's x, for its strides. */
const runner = (legs: [number, number], lean = 0, scarf = 0) =>
  `<defs><linearGradient id="sc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffb347" stop-opacity="0"/><stop offset="1" stop-color="#ffcf6b"/></linearGradient>` +
  `<filter id="sg" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>` +
  `<g transform="rotate(${lean} 50 80)">` +
  `<path d="M44 52Q22 ${48 + scarf} 6 ${60 + scarf}Q24 ${50 + scarf} 44 58Z" fill="url(#sc)" filter="url(#sg)"/>` +
  `<path d="M44 76 ${legs[0]} 104M56 76 ${legs[1]} 104" stroke="${SHADE}" stroke-width="10" stroke-linecap="round"/>` +
  `<rect x="31" y="40" width="38" height="44" rx="17" fill="${SHADE}"/>` +
  `<circle cx="51" cy="27" r="18" fill="${SHADE}"/>` +
  `<path d="M35 20Q51 4 67 20" stroke="${RIM}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
  `<path d="M33 44Q50 39 67 44" stroke="${RIM}" stroke-width="2.5" fill="none" opacity="0.8"/>` +
  `<path d="M40 53Q50 58 64 52" stroke="#ffcf6b" stroke-width="7" stroke-linecap="round" fill="none"/>` +
  `<circle cx="59" cy="26" r="3" fill="#fff1d6"/></g>`;

/** A see-through round button with a white mark. */
export const roundButton = (mark: string) =>
  `<circle cx="50" cy="50" r="44" fill="#ffffff" fill-opacity="0.12" stroke="#ffffff" stroke-opacity="0.6" stroke-width="3"/>` +
  `<g fill="#ffffff" stroke="#ffffff" stroke-linecap="round" stroke-linejoin="round">${mark}</g>`;
export const MARKS: Record<string, string> = {
  'btn-play': '<path d="M41 33v34l27-17z" stroke="none"/>',
  'btn-pause': '<rect x="37" y="33" width="9" height="34" rx="3" stroke="none"/><rect x="54" y="33" width="9" height="34" rx="3" stroke="none"/>',
  'btn-left': '<path d="M58 32 36 50l22 18z" stroke="none"/>',
  'btn-right': '<path d="M42 32l22 18-22 18z" stroke="none"/>',
  'btn-up': '<path d="M32 60l18-22 18 22z" stroke="none"/>',
  'btn-down': '<path d="M32 40l18 22 18-22z" stroke="none"/>',
  'btn-restart': '<path d="M66 50a16 16 0 1 1-6-12.5" fill="none" stroke-width="6"/><path d="M57 29l9 9-12 3z" stroke="none"/>',
  'btn-home': '<path d="M30 50 50 33l20 17" fill="none" stroke-width="6"/><path d="M37 48v18h26V48" fill="none" stroke-width="6"/>',
  'btn-sound': '<path d="M30 43h9l12-10v34L39 57h-9z" stroke="none"/><path d="M60 40q6 10 0 20M66 34q11 16 0 32" fill="none" stroke-width="4.5"/>',
  'btn-mute': '<path d="M30 43h9l12-10v34L39 57h-9z" stroke="none"/><path d="M59 41l14 18M73 41 59 59" fill="none" stroke-width="5"/>',
  'btn-sword': '<path d="M34 66 64 36" fill="none" stroke-width="6"/><path d="M60 32l10-2-2 10z" stroke="none"/><path d="M36 54l10 10" fill="none" stroke-width="6"/>',
  'btn-dash': '<path d="M32 34l15 16-15 16M52 34l15 16-15 16" fill="none" stroke-width="6"/>',
  'btn-smoke': '<circle cx="40" cy="56" r="10" stroke="none"/><circle cx="55" cy="45" r="12" stroke="none"/><circle cx="61" cy="60" r="9" stroke="none"/>',
  'btn-noise': '<circle cx="38" cy="50" r="7" stroke="none"/><path d="M53 40q6 10 0 20M62 33q11 17 0 34" fill="none" stroke-width="4.5"/>',
  'btn-roll': '<path d="M50 32a18 18 0 1 1-17 12" fill="none" stroke-width="6"/><path d="M28 36l6 11 9-8z" stroke="none"/>',
};

/** A white mark in the shape of what `body` draws: an icon on a see-through button. */
export function mark(body: string): string {
  return `<defs><filter id="mw"><feFlood flood-color="#ffffff"/><feComposite in2="SourceAlpha" operator="in"/></filter></defs><g filter="url(#mw)">${body}</g>`;
}
/** A see-through shape for a frame or a button, `w` by `h`: a pill, a rounded panel, or a circle. */
export function quiet(kind: 'pill' | 'panel' | 'round' | 'track' | 'knob', w: number, h: number): string {
  switch (kind) {
    case 'round': return `<circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) / 2 - 3}" fill="#ffffff" fill-opacity="0.12" stroke="#ffffff" stroke-opacity="0.6" stroke-width="3"/>`;
    case 'pill': return `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="${Math.min(w, h) / 2 - 3}" fill="#ffffff" fill-opacity="0.14" stroke="#ffffff" stroke-opacity="0.55" stroke-width="3"/>`;
    case 'panel': return `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="${Math.min(w, h) * 0.12}" fill="#120a1c" fill-opacity="0.72" stroke="#ffffff" stroke-opacity="0.25" stroke-width="3"/>`;
    case 'track': return `<rect x="2" y="${h / 2 - 3}" width="${w - 4}" height="6" rx="3" fill="#ffffff" fill-opacity="0.45"/>`;
    case 'knob': return `<circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) / 2 - 2}" fill="#ffffff"/>`;
  }
}

/** Pictures drawn for the minimal style by hand, by id: a body, and poses when the classic one has them. */
function handmade(s: Sprite): Sprite | null {
  if (s.id === 'hero') {
    return { ...s, body: runner([46, 56]), move: [runner([36, 66], 4, -2), runner([54, 46], 4, 3)], jump: runner([38, 62], -6, -6), hurt: runner([42, 60], -14, 4) };
  }
  if (MARKS[s.id]) return { ...s, body: roundButton(MARKS[s.id]) };
  const { width: w, height: h } = s;
  const pill = (fill: number) => `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="${Math.min(w, h) / 2 - 3}" fill="#ffffff" fill-opacity="${fill}" stroke="#ffffff" stroke-opacity="0.55" stroke-width="3"/>`;
  if (s.id === 'btn-wide') return { ...s, body: pill(0.14) };
  if (s.id === 'btn-level') return { ...s, body: `<rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="30" fill="#ffffff" fill-opacity="0.12" stroke="#ffffff" stroke-opacity="0.55" stroke-width="3"/>` };
  if (s.id === 'hud') return { ...s, body: `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="${h / 2 - 2}" fill="#0e0718" fill-opacity="0.38" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2"/>` };
  if (s.id === 'panel') return { ...s, body: `<rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="40" fill="#120a1c" fill-opacity="0.74" stroke="#ffffff" stroke-opacity="0.25" stroke-width="3"/><path d="M60 8H${w - 60}" stroke="${RIM}" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round"/>` };
  return null;
}

/** The minimal style's picture for a classic one: the same id, size and poses. */
export function minimalOf(s: Sprite): Sprite {
  if (KEEP.has(s.id)) return s;
  const made = handmade(s);
  if (made) return made;
  const { width: w, height: h } = s;
  const each = (paint: (body: string) => string): Sprite => ({
    ...s,
    body: paint(s.body),
    frames: s.frames?.map(paint),
    move: s.move?.map(paint),
    jump: s.jump && paint(s.jump),
    hurt: s.hurt && paint(s.hurt),
  });
  if (VEILS[s.id]) return each((b) => light(b, VEILS[s.id], w, h, 0.45));
  if (LIGHTS[s.id]) return each((b) => light(b, LIGHTS[s.id], w, h));
  const eyes = EYES[s.id];
  const enemy = s.category === 'enemy' || ['skeleton', 'alien', 'ufo'].includes(s.id);
  return each((b) => silhouette(b, enemy ? DANGER : RIM, w, h) + (eyes && eyes.r ? glowEyes(w, h, eyes.at, eyes.r, eyes.colour) : ''));
}
