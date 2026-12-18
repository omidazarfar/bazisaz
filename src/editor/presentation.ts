/**
 * M4.A high-level presentation operation. One call applies an art direction and/or gives existing objects a semantic
 * visual (boat, coin, tree ...). It reuses the existing original-art pipeline (authorArtPack: vector-v1 declaration,
 * offline PNG rasterisation, content hash, explicit provenance, one shared project budget) and never touches gameplay:
 * object x/y/width/height/hitboxInset/behaviors/rules are left exactly as they are, so the collision box stays declared.
 * The reply is a small summary; expanded geometry lives in the project's assets, not in the reply.
 */
import type { GameProject, GameObject, ImageAsset } from '../format/types';
import { compile, poseArt, ANIMATION_RECIPES, PresentationError, type VisualRequest } from '../format/presentation/compile';
import { identityDef } from '../format/presentation/identities';
import { theme as themeById, darken, lighten, type Theme } from '../format/presentation/themes';
import { authorArtPack } from './assetIntelligence';
import { applyAudioProfile } from './packs/arcade';

export interface PresentObject { scene?: string; id: string; identity: string; variant?: string; palette?: VisualRequest['palette']; /** mirror when moving left */ flip?: boolean; /** false = a still picture (default: the identity's idle animation) */ animate?: boolean }
export interface PresentRequest {
  theme: string;
  palette?: VisualRequest['palette'];
  seed?: number;
  /** also set game font, background colour and scene sky from the theme (default true) */
  look?: boolean;
  /** the sound set: true/omitted = the theme's audio profile, a profile id ("river-adventure") = that one, false = leave sounds alone */
  audio?: boolean | string;
  /** idle animation for identities that have one (default true); false = still pictures */
  animate?: boolean;
  objects?: PresentObject[];
  dryRun?: boolean;
}
export interface PresentResult {
  project: GameProject;
  summary: { theme: string; palette: string; assets: number; reused: number; objects: { scene: string; id: string; asset: string; identity: string }[]; changed: string[]; hitboxesUnchanged: true; payloadBytes: number; note?: string };
}
const MAX_OBJECTS = 48;
const fail = (code: string, path: string, message: string, suggestion: string): never => { throw new PresentationError(code, path, message, suggestion); };
const AUTHOR = 'Bazisaz presentation library';

export function themeSummary(t: Theme) { return { id: t.id, name: t.name, about: t.about, palettes: Object.keys(t.palettes), defaultPalette: t.defaultPalette, font: t.fontFamily, audio: t.audio, keywords: t.keywords }; }

export async function applyPresentation(project: GameProject, request: PresentRequest): Promise<PresentResult> {
  if (!request || typeof request !== 'object' || Array.isArray(request)) fail('presentation.request', 'request', 'Expected {theme, objects?, palette?, seed?, look?}.', 'Example: {"theme":"candy-cartoon","objects":[{"id":"boat","identity":"boat"}]}.');
  const known = ['theme', 'palette', 'seed', 'look', 'audio', 'animate', 'objects', 'dryRun'];
  for (const k of Object.keys(request)) if (!known.includes(k)) fail('presentation.request', k, `Unsupported field "${k}".`, `Use: ${known.join(', ')}.`);
  const th = themeById(request.theme);
  if (!th) return fail('presentation.theme', 'theme', `Unknown theme "${String(request.theme)}".`, 'Use candy-cartoon, pixel-retro, neon-grid or storybook (preview_theme lists them).');
  const objects = request.objects ?? [];
  if (!Array.isArray(objects) || objects.length > MAX_OBJECTS) fail('presentation.objects', 'objects', `Use 0–${MAX_OBJECTS} objects per call.`, 'Split larger games into several calls; identical objects share one asset.');
  const next: GameProject = structuredClone(project);
  const changed: string[] = [];
  // 1. compile each distinct visual once (deterministic, content-addressed ids -> idempotent and shared)
  const compiled = new Map<string, ReturnType<typeof compile>>();
  const plan: { sceneId: string; obj: GameObject; id: string; identity: string; flip: boolean; frames: string[]; fps?: number; slice?: number }[] = [];
  for (const [i, o] of objects.entries()) {
    const path = `objects[${i}]`;
    if (!o || typeof o !== 'object' || typeof o.id !== 'string' || typeof o.identity !== 'string') fail('presentation.object', path, 'Each object needs {id, identity}.', 'Example: {"id":"boat","identity":"boat","variant":"speedboat"}.');
    const scenes = o.scene ? next.scenes.filter((s) => s.id === o.scene) : next.scenes;
    if (o.scene && !scenes.length) fail('presentation.scene', `${path}.scene`, `No scene "${o.scene}".`, `Scenes: ${next.scenes.map((s) => s.id).join(', ')}.`);
    const matches = scenes.flatMap((s) => [...s.objects, ...s.prefabs].filter((x) => x.id === o.id).map((x) => ({ s, x })));
    if (!matches.length) fail('presentation.object-missing', `${path}.id`, `No object or prefab "${o.id}"${o.scene ? ` in scene ${o.scene}` : ''}.`, 'Create the object first (batch_edit addObject/addPrefab) with the size and hitbox you want; presentation only restyles it.');
    const def = identityDef(o.identity);
    if (!def) return fail('presentation.identity', `${path}.identity`, `Unknown identity "${o.identity}".`, 'suggest_visuals {need:"..."} lists identities; examples: boat, coin, tree, rock, hero, robot, crate, spikes.');
    const c = compile({ identity: o.identity, theme: th.id, variant: o.variant, palette: o.palette ?? request.palette, seed: request.seed });
    compiled.set(c.id, c);
    // idle animation: extra pictures of the same art (frames), pure presentation
    const recipe = request.animate !== false && o.animate !== false ? ANIMATION_RECIPES[def.animation] : undefined;
    const frameIds: string[] = [];
    if (recipe) {
      const extra = recipe.poses.map((pose, k) => { const id = `${c.id}-f${k + 1}`; if (!compiled.has(id)) compiled.set(id, { ...c, id, art: poseArt(c.art, pose, recipe.anchor) }); return id; });
      for (const idx of recipe.order.slice(1)) frameIds.push(idx === 0 ? c.id : extra[idx - 1]);
    }
    for (const m of matches) plan.push({ sceneId: m.s.id, obj: m.x, id: c.id, identity: o.identity, flip: Boolean(o.flip ?? def.family === 'character'), frames: frameIds, ...(recipe ? { fps: recipe.fps } : {}), ...(c.slice ? { slice: c.slice } : {}) });
  }
  // 2. author new assets only (existing identical declarations are reused); one atomic pack call per 16
  const fresh = [...compiled.values()].filter((c) => !next.assets[c.id]);
  const reused = compiled.size - fresh.length;
  let payload = 0, working = next;
  const direction = { identity: th.name, palette: Object.values(th.palettes[request.palette && typeof request.palette === 'string' && th.palettes[request.palette] ? request.palette : th.defaultPalette]).filter((v): v is string => typeof v === 'string').slice(0, 12), typography: th.fontFamily, shapes: th.about.slice(0, 200), ui: `${th.ui.panel} panels, ${th.ui.accent} accents`, animation: `motion x${th.motion.amplitude}` };
  for (let i = 0; i < fresh.length; i += 16) {
    const chunk = fresh.slice(i, i + 16);
    const made = await authorArtPack(working, { direction, assets: chunk.map((c) => ({ id: c.id, art: c.art, author: AUTHOR, license: 'CC0-1.0' as const, usage: `${c.theme} ${c.variant}`, sourceRevision: 'm4a-presentation/1' })) });
    working = made.project;
  }
  for (const c of fresh) payload += (working.assets[c.id] as ImageAsset | undefined)?.src.length ?? 0;
  // 3. attach visuals; geometry and behaviour stay as they were
  const attached: PresentResult['summary']['objects'] = [];
  for (const p of plan) {
    const scene = working.scenes.find((s) => s.id === p.sceneId)!;
    const target = [...scene.objects, ...scene.prefabs].find((x) => x.id === p.obj.id)!;
    const before = JSON.stringify(target.visual);
    target.visual = { kind: 'image', asset: p.id, ...(p.slice ? { slice: { left: p.slice, top: p.slice, right: p.slice, bottom: p.slice } } : {}), ...(p.frames.length ? { frames: p.frames, fps: p.fps, calm: true } : {}), ...(p.flip ? { flip: true } : {}) };
    if (before !== JSON.stringify(target.visual)) changed.push(`${p.sceneId}/${target.id}`);
    attached.push({ scene: p.sceneId, id: target.id, asset: p.id, identity: p.identity });
  }
  // 4. look: the theme's font, background and sky (only when asked; default true)
  if (request.look !== false) {
    const meta = working.meta;
    if (meta.fontFamily !== th.fontFamily) { meta.fontFamily = th.fontFamily as typeof meta.fontFamily; changed.push('meta.fontFamily'); }
    if (meta.background !== th.background) { meta.background = th.background; changed.push('meta.background'); }
    for (const s of working.scenes) { const sky = th.sky as typeof s.sky; if (s.sky !== sky && s.background === null) { s.sky = sky; changed.push(`${s.id}.sky`); } }
  }
  // 4b. readable interface text, chosen against what is behind it: where the face behind is known (a drawn button, a plain
  // rectangle) the label keeps its colour if it already reads there and gets the better of white or near-black if not, with
  // no outline needed; over open scenery the outline goes the opposite way to the letters (dark letters get a light line).
  if (request.look !== false) {
    const ink = darken(th.palettes[th.defaultPalette].dark, 0.35);
    const surfaceByAsset = new Map<string, string>();
    for (const c of compiled.values()) if (c.surface) surfaceByAsset.set(c.id, c.surface);
    for (const s of working.scenes) for (const o of s.objects) {
      const v = o.visual;
      if (v.kind !== 'text') continue;
      const behind = faceBehind(s.objects, o, surfaceByAsset, s.width * s.height);
      const letters = HEXRE.test(v.color) ? v.color : '#ffffff';
      if (behind) {
        if (contrast(letters, behind) < 4.5) {
          const best = contrast('#ffffff', behind) >= contrast('#1b1b2f', behind) ? '#ffffff' : '#1b1b2f';
          if (best !== v.color) { v.color = best; changed.push(`${s.id}/${o.id}.color`); }
        }
        const lettersNow = HEXRE.test(v.color) ? v.color : '#ffffff';
        // M4.B: an outline the author chose for the old letters must not swallow the new ones (dark letters on a dark outline)
        if (typeof v.outline === 'string' && HEXRE.test(v.outline) && contrast(v.outline, lettersNow) < 2) {
          if (lum(lettersNow) > 0.5) v.outline = darken(behind, 0.6); else delete (v as { outline?: string }).outline;
          changed.push(`${s.id}/${o.id}.outline`);
        }
        if (v.outline == null && lum(lettersNow) > 0.5 && th.ui.shadow !== false) { v.outline = darken(behind, 0.6); changed.push(`${s.id}/${o.id}.outline`); }
      } else if (v.outline == null || (typeof v.outline === 'string' && HEXRE.test(v.outline) && contrast(v.outline, letters) < 2)) {
        v.outline = lum(letters) > 0.5 ? ink : lighten(letters, 0.88);
        changed.push(`${s.id}/${o.id}.outline`);
      }
      if (v.shadow === true && lum(HEXRE.test(v.color) ? v.color : '#ffffff') <= 0.5) { v.shadow = false; changed.push(`${s.id}/${o.id}.shadow`); }
      if (v.shadow === undefined && th.ui.shadow && lum(HEXRE.test(v.color) ? v.color : '#ffffff') > 0.5) v.shadow = true;
    }
  }
  // 5. sound identity: the theme's audio profile (or the one asked), so a new game does not sound like every other
  if (request.audio !== false) {
    const profileId = typeof request.audio === 'string' ? request.audio : th.audio;
    try {
      const r = await applyAudioProfile(working, profileId);
      working = r.project;
      changed.push(`meta.audio:${profileId}`);
    } catch (e) { fail('presentation.audio', 'audio', (e as Error).message, 'Use an id from set_audio_style, or "audio": false.'); }
  }
  working.meta.presentation = { theme: th.id, palette: typeof request.palette === 'string' ? request.palette : request.palette ? 'custom' : th.defaultPalette, seed: request.seed ?? 0, version: 1 };
  const summary = { theme: th.id, palette: typeof request.palette === 'string' ? request.palette : request.palette ? 'custom' : th.defaultPalette, assets: fresh.length, reused, objects: attached, changed, hitboxesUnchanged: true as const, payloadBytes: payload, ...(request.dryRun ? { note: 'dryRun: nothing is stored; call again without dryRun to apply.' } : {}) };
  return { project: request.dryRun ? project : working, summary };
}

// ── text readability helpers (colour maths on #RRGGBB only) ──
const HEXRE = /^#[0-9a-f]{6}$/i;
const channel = (c: number) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
/** WCAG relative luminance, 0–1. */
export const lum = (hex: string): number => { const n = parseInt(hex.slice(1), 16); return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255); };
/** WCAG contrast ratio, 1–21. */
export const contrast = (a: string, b: string): number => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** The size a text will take, estimated without a renderer: longest line x 0.6 x size, lines x 1.25 x size. */
export function textBox(o: GameObject): { x: number; y: number; width: number; height: number } | null {
  const v = o.visual; if (v.kind !== 'text') return null;
  const lines = v.text.split('\n'), width = Math.max(...lines.map((l) => l.length)) * v.size * 0.6, height = lines.length * v.size * 1.25;
  const x = v.align === 'left' ? o.x : v.align === 'right' ? o.x - width : o.x - width / 2;
  return { x, y: o.y, width, height };
}
/** The face colour directly behind a text (a drawn interface identity or a plain shape under its middle), or null if unknown. */
function faceBehind(objects: GameObject[], text: GameObject, surfaces: Map<string, string>, sceneArea: number): string | null {
  const box = textBox(text); if (!box) return null;
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2, tz = text.z ?? 0;
  let best: { z: number; i: number; colour: string | null } | null = null;
  objects.forEach((o, i) => {
    // Only faces (a button, a card, a badge) count: not translucent tints and not scene-sized backgrounds.
    if (o === text || o.visible === false || o.visual.kind === 'text' || o.id.startsWith('env-') || (o.opacity ?? 1) < 0.9 || o.width * o.height > 0.35 * sceneArea) return;
    if (cx < o.x || cx > o.x + o.width || cy < o.y || cy > o.y + o.height) return;
    const z = o.z ?? 0; if (z > tz) return;
    const colour = o.visual.kind === 'image' ? surfaces.get(o.visual.asset) ?? null : o.visual.kind === 'rect' || o.visual.kind === 'ellipse' ? (HEXRE.test(o.visual.color) ? o.visual.color : null) : null;
    if (!best || z > best.z || (z === best.z && i > best.i)) best = { z, i, colour };
  });
  return best ? (best as { colour: string | null }).colour : null;
}
