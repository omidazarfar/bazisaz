import type { GameObject, GameProject, Scene, Sky, Visual } from '../format/types';
import { DANGER, light, MARKS, mark, quiet, roundButton, SHADE, silhouette } from './minimal';
import { SPRITES, styled, toPng, type Sprite } from './sprites';

/**
 * Changes a whole game to the minimal style or back (chosen by the owner on 2026-11-30). Every library picture the
 * game uses is drawn again in the new style under the same name, so every object, rule and animation that uses it
 * stays as it was. In the minimal style:
 * - skies become the minimal skies (dusk, dawn, mist, twilight);
 * - the ground of tile maps, and plain shapes in the ground group, become dark silhouettes lit along the top;
 * - texts are written in DM Sans, white, without the thick outline.
 * Back to classic, the pictures are drawn as before and the skies and font go back to their classic kin; a colour
 * changed in the minimal style is not changed back.
 */
export type GameStyle = 'classic' | 'minimal';

/** The minimal sky for each classic one, and back. */
const TO_MINIMAL: Partial<Record<Sky, Sky>> = {
  none: 'dusk', day: 'dawn', desert: 'dawn', snow: 'dawn', sunset: 'dusk', city: 'dusk',
  night: 'twilight', space: 'twilight', cave: 'twilight', forest: 'mist', underwater: 'mist',
};
const TO_CLASSIC: Partial<Record<Sky, Sky>> = { dusk: 'sunset', dawn: 'day', mist: 'forest', twilight: 'night' };
/** The group of the ground, walls and platforms in the genre games and the ready-made parts. */
const GROUND = 'زمین';

/** Which library picture, and which of its drawings, an asset of a game is: "art-hero-m1" is the hero's first stride. */
function pictureOf(key: string): { sprite: Sprite; part: string } | null {
  if (!key.startsWith('art-')) return null;
  const rest = key.slice(4);
  const posed = /^(.*)-(f\d+|m\d+|jump|hurt)$/.exec(rest);
  const tries = posed ? [[posed[1], posed[2]], [rest, '']] : [[rest, '']];
  for (const [id, part] of tries) {
    const sprite = SPRITES.find((s) => s.id === id);
    if (sprite) return { sprite, part };
  }
  return null;
}

function drawingOf(sprite: Sprite, part: string): string | undefined {
  if (!part) return sprite.body;
  if (part === 'jump') return sprite.jump;
  if (part === 'hurt') return sprite.hurt;
  const n = Number(part.slice(1)) - 1;
  return part.startsWith('f') ? sprite.frames?.[n] : sprite.move?.[n];
}

// ── Pictures not from the library: the flagship's Kenney pictures, by their names ──────────────────────────────

type Treatment =
  | { kind: 'shade'; rim?: string | null; flat?: boolean }
  | { kind: 'light'; colour: string }
  | { kind: 'quiet'; shape: 'pill' | 'panel' | 'round' | 'track' | 'knob' }
  | { kind: 'button'; mark: string }
  | { kind: 'mark' }
  | { kind: 'clear' };

/** How the minimal style draws one of Kenney's pictures, from its name; null: left as it is. */
function kenneyTreatment(key: string): Treatment | null {
  if (!key.startsWith('kenney-')) return null;
  const name = key.slice('kenney-'.length);
  if (name === 'ui-playRound') return { kind: 'button', mark: MARKS['btn-play'] };
  if (/^ui-\w+Round$/.test(name)) return { kind: 'quiet', shape: 'round' };
  if (/^ui-\w+Wide$/.test(name)) return { kind: 'quiet', shape: 'pill' };
  if (/^ui-\w+Panel$/.test(name)) return { kind: 'quiet', shape: 'panel' };
  if (name === 'ui-track') return { kind: 'quiet', shape: 'track' };
  if (name === 'ui-knob') return { kind: 'quiet', shape: 'knob' };
  if (name === 'ui-star') return { kind: 'light', colour: '#fff0b0' };
  if (name.startsWith('ui-')) return { kind: 'mark' };
  // The painted backgrounds give way to the minimal sky behind them.
  if (name.startsWith('background-')) return { kind: 'clear' };
  if (/coin/.test(name)) return { kind: 'light', colour: '#ffd98a' };
  if (/gem/.test(name)) return { kind: 'light', colour: '#9ff0ff' };
  if (/heart/.test(name)) return { kind: 'light', colour: '#ff8fa3' };
  if (/^star|key/.test(name)) return { kind: 'light', colour: '#ffe08a' };
  if (/slime|fly|spikes|saw|bee|worm|snail|fish|enemy/.test(name)) return { kind: 'shade', rim: DANGER };
  // Ground made of tiles: only a tile with open sky above it is lit along its top; the others are plain dark, so the
  // tiles join without seams.
  if (name.startsWith('terrain-')) return /top|horizontal|-block$|cloud/.test(name) ? { kind: 'shade', flat: true } : { kind: 'shade', rim: null };
  return { kind: 'shade' };
}

function size(src: string): Promise<{ w: number; h: number }> {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => ({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 }));
}

/** A drawing (SVG of the picture's own size) as a PNG data URL. */
async function rasterise(svgBody: string, w: number, h: number): Promise<string> {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${svgBody}</svg>`)}`;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/png');
}

/** One of Kenney's pictures in the minimal style. */
async function minimalImage(src: string, t: Treatment): Promise<string> {
  const { w, h } = await size(src);
  const picture = `<image href="${src}" width="${w}" height="${h}"/>`;
  switch (t.kind) {
    case 'shade': return rasterise(silhouette(picture, t.rim === undefined ? undefined : t.rim, w, h, !t.flat), w, h);
    case 'light': return rasterise(light(picture, t.colour, w, h), w, h);
    case 'quiet': return rasterise(quiet(t.shape, w, h), w, h);
    case 'button': return rasterise(`<g transform="scale(${w / 100} ${h / 100})">${roundButton(t.mark)}</g>`, w, h);
    case 'mark': return rasterise(mark(picture), w, h);
    case 'clear': return rasterise('', Math.min(w, 8), Math.min(h, 8));
  }
}

/**
 * The floor of a top-down scene (no gravity) in the minimal style: not a silhouette, which would hide everything on
 * it, but a quiet colour of its sky's, so the dark figures and walls stand out on it.
 */
const FLOORS: Partial<Record<Sky, string>> = { dusk: '#4a2f5e', dawn: '#3d5680', mist: '#46676b', twilight: '#2c3263' };

function visualIn(style: GameStyle, o: GameObject, floor: string | null): Visual {
  const v = o.visual;
  if (style !== 'minimal') return v;
  switch (v.kind) {
    case 'text': {
      const { font: _font, ...rest } = v;
      // Quiet white letters with a soft shadow, rather than coloured ones in a thick outline.
      return { ...rest, outline: null, shadow: true, color: '#ffffff' };
    }
    case 'tiles':
      return {
        ...v,
        kinds: Object.fromEntries(Object.entries(v.kinds).map(([k, kind]) => {
          if (kind.style === 'water' || kind.style === 'lava') return [k, kind];
          // Seen from above, what is not a wall is floor: a flat quiet colour. Otherwise: a silhouette lit along its top.
          if (floor && !kind.tags?.includes(GROUND)) return [k, { ...kind, style: 'flat', color: floor }];
          return [k, { ...kind, style: 'shade', color: SHADE }];
        })) as typeof v.kinds,
      };
    case 'terrain':
      return { ...v, color: SHADE };
    case 'rect':
    case 'ellipse':
      return o.tags.includes(GROUND) ? { ...v, color: SHADE, shade: false, outline: null } : { ...v, shade: false, outline: null };
    default:
      return v;
  }
}

function sceneIn(style: GameStyle, scene: Scene): Scene {
  const map = style === 'minimal' ? TO_MINIMAL : TO_CLASSIC;
  const sky = map[(scene.sky ?? 'none') as Sky];
  const minimal = style === 'minimal';
  const floor = minimal && !scene.gravity ? FLOORS[(sky ?? scene.sky) as Sky] ?? FLOORS.dusk! : null;
  return {
    ...scene,
    ...(sky ? { sky } : {}),
    // Clean: no dark vignette round the edges, which greys the titles near them.
    ...(minimal ? { vignette: false } : {}),
    objects: scene.objects.map((o) => ({ ...o, visual: visualIn(style, o, floor) })),
    prefabs: scene.prefabs.map((o) => ({ ...o, visual: visualIn(style, o, floor) })),
  };
}

/** The game in another style; `changes` says in words (Persian, for the editor) what was done. */
export async function restyle(project: GameProject, style: GameStyle): Promise<{ project: GameProject; changes: string[] }> {
  const meta = { ...project.meta, style };
  const target = { ...project, meta };
  const assets = { ...project.assets };
  let pictures = 0;
  for (const key of Object.keys(assets)) {
    const asset = assets[key];
    // Not from the library (Kenney's): drawn from the original, which is kept for the way back.
    const treatment = asset.type === 'image' ? kenneyTreatment(key) : null;
    if (asset.type === 'image' && treatment) {
      const original = asset.original ?? asset.src;
      assets[key] = style === 'minimal' ? { type: 'image', src: await minimalImage(original, treatment), original } : { type: 'image', src: original };
      pictures += 1;
      continue;
    }
    const found = pictureOf(key);
    if (!found) continue;
    const sprite = styled(target, found.sprite);
    const body = drawingOf(sprite, found.part);
    if (!body) continue;
    assets[key] = { type: 'image', src: await toPng(sprite, body) };
    pictures += 1;
  }
  const minimal = style === 'minimal';
  const restyled: GameProject = {
    ...target,
    meta: { ...meta, fontFamily: minimal ? 'DM Sans' : meta.fontFamily === 'DM Sans' ? 'Fredoka' : meta.fontFamily, background: minimal ? SHADE : meta.background },
    assets,
    scenes: project.scenes.map((s) => sceneIn(style, s)),
  };
  const changes = minimal
    ? [`${pictures.toLocaleString('fa-IR')} عکس به سبک مینیمال کشیده شد`, 'آسمان‌ها مینیمال شدند', 'زمین‌ها سایه‌ی تیره با لبه‌ی نور شدند', 'نوشته‌ها با فونت DM Sans و سفید شدند']
    : [`${pictures.toLocaleString('fa-IR')} عکس به سبک کلاسیک برگشت`, 'آسمان‌ها و فونت به سبک کلاسیک برگشتند'];
  return { project: restyled, changes };
}
