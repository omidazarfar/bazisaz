/**
 * M4.A compose_environment: one call gives a scene a themed backdrop image plus deterministic decor. Reuses the original-art
 * pipeline (authorArtPack). Gameplay objects, rules and hitboxes are never touched; replaced scenery can be hidden by id.
 * Re-running with the same request is idempotent (the previous environment objects are replaced, assets are content-addressed).
 */
import type { GameObject, GameProject, ImageAsset } from '../format/types';
import { artMargin, compile, compileParts, PresentationError, resolvePalette, visualId } from '../format/presentation/compile';
import { ENVIRONMENT_KINDS, UNIT, environment, type EnvironmentKind, type Rect } from '../format/presentation/environments';
import { identityDef } from '../format/presentation/identities';
import { theme as themeById } from '../format/presentation/themes';
import { authorArtPack } from './assetIntelligence';
import { textBox } from './presentation';

export interface EnvironmentRequest { scene: string; kind: EnvironmentKind; theme: string; palette?: string | Record<string, string>; seed?: number; density?: number; keepClear?: Rect[]; hide?: string[]; dryRun?: boolean }
export interface EnvironmentResult { project: GameProject; summary: { scene: string; kind: string; theme: string; backdrop: string; layers: string[]; decor: number; assets: number; reused: number; hidden: string[]; payloadBytes: number; note?: string } }
const fail = (code: string, path: string, message: string, suggestion: string): never => { throw new PresentationError(code, path, message, suggestion); };
const AUTHOR = 'Bazisaz presentation library';
const PREFIX = 'env-';

export async function composeEnvironment(project: GameProject, request: EnvironmentRequest): Promise<EnvironmentResult> {
  if (!request || typeof request !== 'object') fail('environment.request', 'request', 'Expected {scene, kind, theme}.', 'Example: {"scene":"play","kind":"river","theme":"candy-cartoon"}.');
  const allowed = ['scene', 'kind', 'theme', 'palette', 'seed', 'density', 'keepClear', 'hide', 'dryRun'];
  for (const k of Object.keys(request)) if (!allowed.includes(k)) fail('environment.request', k, `Unsupported field "${k}".`, `Use: ${allowed.join(', ')}.`);
  const th = themeById(request.theme);
  if (!th) return fail('presentation.theme', 'theme', `Unknown theme "${String(request.theme)}".`, 'Use candy-cartoon, pixel-retro, neon-grid or storybook.');
  if (!ENVIRONMENT_KINDS.includes(request.kind)) return fail('environment.kind', 'kind', `Unknown environment "${String(request.kind)}".`, `Use one of: ${ENVIRONMENT_KINDS.join(', ')}.`);
  const next: GameProject = structuredClone(project);
  const scene = next.scenes.find((s) => s.id === request.scene);
  if (!scene) return fail('environment.scene', 'scene', `No scene "${String(request.scene)}".`, `Scenes: ${next.scenes.map((s) => s.id).join(', ')}.`);
  const seed = request.seed ?? 0, density = request.density ?? 0.7;
  if (!Number.isFinite(density) || density < 0 || density > 1) fail('environment.density', 'density', 'density is 0–1.', 'Omit it for 0.7.');
  const keep = request.keepClear ?? [];
  if (!Array.isArray(keep) || keep.length > 16 || keep.some((k) => !k || ![k.x, k.y, k.width, k.height].every(Number.isFinite))) fail('environment.keepClear', 'keepClear', 'keepClear is up to 16 {x,y,width,height} rectangles.', 'These stay free of decor (e.g. the playfield).');
  const hide = request.hide ?? [];
  if (!Array.isArray(hide) || hide.length > 128 || hide.some((h) => typeof h !== 'string')) fail('environment.hide', 'hide', 'hide is up to 128 object ids.', 'Scenery you want to replace, e.g. the old rectangle banks.');
  for (const id of hide) if (!scene.objects.some((o) => o.id === id)) fail('environment.hide', 'hide', `No object "${id}" in scene ${scene.id}.`, 'Check the ids with game_summary.');
  const { name: palName, palette } = resolvePalette(th, request.palette);
  // Decor also keeps clear of every visible text in the scene (titles, instructions, HUD words): it never runs behind lettering.
  // Screen-fixed words sit at screen coordinates, decor at world coordinates: on a taller phone they drift apart by up to this much.
  const sceneExtra = Math.round(scene.height * 0.12);
  const texts = scene.objects.filter((o) => o.visible !== false && !o.id.startsWith(PREFIX)).flatMap((o) => { const b = textBox(o); const pad = o.fixed ? sceneExtra : 10; return b ? [{ x: b.x - 16, y: b.y - pad, width: b.width + 32, height: b.height + pad * 2 }] : []; });
  const env = environment(request.kind, scene.width, scene.height, seed, density, [...keep, ...texts]);
  const tag = `${request.kind}-${th.id}-${palName}-${seed}`.toLowerCase();
  const backdropId = `pe-${tag}-${scene.width}x${scene.height}`;
  const side = Math.max(env.art.w, env.art.h) + 2 * artMargin(th);
  const backScale = Math.max(1, Math.min(4, Math.floor(1000 / side)));
  const backdropArt = compileParts(env.art, th, palette, seed, false, backScale);
  const frontId = env.front ? `pb-${tag}-${scene.width}x${scene.height}` : null;
  const frontArt = env.front ? compileParts(env.front, th, palette, seed, false, backScale) : null;
  const flowId = env.flow ? `pf-${tag}-${scene.width}` : null;
  const flowArt = env.flow ? compileParts(env.flow.art, th, palette, seed, false, Math.max(1, Math.min(8, Math.floor(1000 / (env.flow.art.w + 2 * artMargin(th)))))) : null;
  const decorCompiled = new Map<string, ReturnType<typeof compile>>();
  for (const dc of env.decor) { if (!identityDef(dc.identity)) continue; const c = compile({ identity: dc.identity, theme: th.id, variant: dc.variant, palette: request.palette, seed }); decorCompiled.set(c.id, c); void visualId; }
  const fresh = [{ id: backdropId, art: backdropArt }, ...(frontId && frontArt ? [{ id: frontId, art: frontArt }] : []), ...(flowId && flowArt ? [{ id: flowId, art: flowArt }] : []), ...[...decorCompiled.values()].map((c) => ({ id: c.id, art: c.art }))].filter((a) => !next.assets[a.id]);
  const reused = decorCompiled.size + 1 + (frontId ? 1 : 0) + (flowId ? 1 : 0) - fresh.length;
  let working = next, payload = 0;
  const direction = { identity: th.name, palette: Object.values(th.palettes[th.defaultPalette]).filter((v): v is string => typeof v === 'string').slice(0, 12), typography: th.fontFamily, environment: env.about.slice(0, 200) };
  for (let i = 0; i < fresh.length; i += 16) {
    const made = await authorArtPack(working, { direction, assets: fresh.slice(i, i + 16).map((a) => ({ id: a.id, art: a.art, author: AUTHOR, license: 'CC0-1.0' as const, usage: `environment ${request.kind}`, sourceRevision: 'm4a-presentation/1' })) });
    working = made.project;
  }
  for (const a of fresh) payload += (working.assets[a.id] as ImageAsset | undefined)?.src.length ?? 0;
  const sc = working.scenes.find((s) => s.id === scene.id)!;
  sc.objects = sc.objects.filter((o) => !o.id.startsWith(PREFIX));
  // One box for every layer: the art's own margin included, so art units line up with world units whatever the theme.
  const m = artMargin(th) * UNIT, lb = { x: env.box.x - m, y: env.box.y - m, width: env.box.width + 2 * m, height: env.box.height + 2 * m };
  const cover = (id: string, name: string, asset: string, z: number, behaviors: GameObject['behaviors'] = []): GameObject => ({ id: `${PREFIX}${id}`, name, x: Math.round(lb.x), y: Math.round(lb.y), width: Math.round(lb.width), height: Math.round(lb.height), visual: { kind: 'image', asset }, tags: ['backdrop'], visible: true, behaviors, locked: true, z });
  const backdrop = cover('backdrop', 'Environment backdrop', backdropId, -100);
  const things: GameObject[] = [backdrop];
  if (flowId && env.flow) things.push(cover('flow', 'Environment flow', flowId, -99, [{ type: 'scrollImage', vx: env.flow.vx, vy: env.flow.vy }]));
  if (frontId) things.push(cover('banks', 'Environment banks', frontId, -98));
  env.decor.forEach((dc, i) => {
    const c = [...decorCompiled.values()].find((x) => x.id === compile({ identity: dc.identity, theme: th.id, variant: dc.variant, palette: request.palette, seed }).id)!;
    things.push({ id: `${PREFIX}decor-${i + 1}`, name: `Decor ${i + 1}`, x: dc.x, y: dc.y, width: dc.width, height: dc.height, visual: { kind: 'image', asset: c.id }, tags: ['decor'], visible: true, behaviors: [], locked: true, z: dc.z });
  });
  sc.objects.unshift(...things);
  const hidden: string[] = [];
  for (const id of hide) { const o = sc.objects.find((x) => x.id === id); if (o && o.visible) { o.visible = false; hidden.push(id); } }
  sc.background = null;
  const summary = { scene: sc.id, kind: request.kind, theme: th.id, backdrop: backdropId, layers: things.filter((t) => t.tags.includes('backdrop')).map((t) => t.id), decor: env.decor.length, assets: fresh.length, reused, hidden, payloadBytes: payload, ...(request.dryRun ? { note: 'dryRun: nothing is stored.' } : {}) };
  return { project: request.dryRun ? project : working, summary };
}
