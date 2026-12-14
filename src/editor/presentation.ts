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
import { theme as themeById, darken, type Theme } from '../format/presentation/themes';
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
  // 4b. readable interface text: an outline in the theme's ink and the theme's shadow, only where the text has none of its own
  if (request.look !== false) {
    const ink = darken(th.palettes[th.defaultPalette].dark, 0.35);
    for (const s of working.scenes) for (const o of s.objects) {
      const v = o.visual;
      if (v.kind !== 'text') continue;
      if (v.outline == null) { v.outline = ink; changed.push(`${s.id}/${o.id}.outline`); }
      if (v.shadow === undefined && th.ui.shadow) v.shadow = true;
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
