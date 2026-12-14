/**
 * M4.A compose_environment: one call gives a scene a themed backdrop image plus deterministic decor. Reuses the original-art
 * pipeline (authorArtPack). Gameplay objects, rules and hitboxes are never touched; replaced scenery can be hidden by id.
 * Re-running with the same request is idempotent (the previous environment objects are replaced, assets are content-addressed).
 */
import type { GameObject, GameProject, ImageAsset } from '../format/types';
import { compile, compileParts, PresentationError, resolvePalette, visualId } from '../format/presentation/compile';
import { ENVIRONMENT_KINDS, environment, type EnvironmentKind, type Rect } from '../format/presentation/environments';
import { identityDef } from '../format/presentation/identities';
import { theme as themeById } from '../format/presentation/themes';
import { authorArtPack } from './assetIntelligence';

export interface EnvironmentRequest { scene: string; kind: EnvironmentKind; theme: string; palette?: string | Record<string, string>; seed?: number; density?: number; keepClear?: Rect[]; hide?: string[]; dryRun?: boolean }
export interface EnvironmentResult { project: GameProject; summary: { scene: string; kind: string; theme: string; backdrop: string; decor: number; assets: number; reused: number; hidden: string[]; payloadBytes: number; note?: string } }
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
  const env = environment(request.kind, scene.width, scene.height, seed, density, keep);
  const backdropArt = compileParts(env.art, th, palette, seed, false, 2);
  const backdropId = `pe-${request.kind}-${th.id}-${palName}-${seed}-${scene.width}x${scene.height}`.toLowerCase();
  const decorCompiled = new Map<string, ReturnType<typeof compile>>();
  for (const dc of env.decor) { if (!identityDef(dc.identity)) continue; const c = compile({ identity: dc.identity, theme: th.id, variant: dc.variant, palette: request.palette, seed }); decorCompiled.set(c.id, c); void visualId; }
  const fresh = [{ id: backdropId, art: backdropArt }, ...[...decorCompiled.values()].map((c) => ({ id: c.id, art: c.art }))].filter((a) => !next.assets[a.id]);
  const reused = decorCompiled.size + 1 - fresh.length;
  let working = next, payload = 0;
  const direction = { identity: th.name, palette: Object.values(th.palettes[th.defaultPalette]).filter((v): v is string => typeof v === 'string').slice(0, 12), typography: th.fontFamily, environment: env.about.slice(0, 200) };
  for (let i = 0; i < fresh.length; i += 16) {
    const made = await authorArtPack(working, { direction, assets: fresh.slice(i, i + 16).map((a) => ({ id: a.id, art: a.art, author: AUTHOR, license: 'CC0-1.0' as const, usage: `environment ${request.kind}`, sourceRevision: 'm4a-presentation/1' })) });
    working = made.project;
  }
  for (const a of fresh) payload += (working.assets[a.id] as ImageAsset | undefined)?.src.length ?? 0;
  const sc = working.scenes.find((s) => s.id === scene.id)!;
  sc.objects = sc.objects.filter((o) => !o.id.startsWith(PREFIX));
  const backdrop: GameObject = { id: `${PREFIX}backdrop`, name: 'Environment backdrop', x: 0, y: 0, width: sc.width, height: sc.height, visual: { kind: 'image', asset: backdropId }, tags: ['backdrop'], visible: true, behaviors: [], locked: true, z: -100 };
  const things: GameObject[] = [backdrop];
  env.decor.forEach((dc, i) => {
    const c = [...decorCompiled.values()].find((x) => x.id === compile({ identity: dc.identity, theme: th.id, variant: dc.variant, palette: request.palette, seed }).id)!;
    things.push({ id: `${PREFIX}decor-${i + 1}`, name: `Decor ${i + 1}`, x: dc.x, y: dc.y, width: dc.width, height: dc.height, visual: { kind: 'image', asset: c.id }, tags: ['decor'], visible: true, behaviors: [], locked: true, z: dc.z });
  });
  sc.objects.unshift(...things);
  const hidden: string[] = [];
  for (const id of hide) { const o = sc.objects.find((x) => x.id === id); if (o && o.visible) { o.visible = false; hidden.push(id); } }
  sc.background = null;
  const summary = { scene: sc.id, kind: request.kind, theme: th.id, backdrop: backdropId, decor: env.decor.length, assets: fresh.length, reused, hidden, payloadBytes: payload, ...(request.dryRun ? { note: 'dryRun: nothing is stored.' } : {}) };
  return { project: request.dryRun ? project : working, summary };
}
