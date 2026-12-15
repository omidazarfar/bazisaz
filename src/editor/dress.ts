/**
 * M4.B dress: one call gives a whole game a finished look, with no choices required. It casts the game (cast.ts: controls,
 * behaviours, rules and size first, names second), picks a theme / palette / environment / sound set from the game's own
 * words and colours, then reuses applyPresentation and composeEnvironment. Geometry, hitboxes, rules, behaviours and
 * difficulty are never touched: only visuals, scenery visibility, the theme's font/background and the sound set change.
 * Objects it is not sure about are left alone and listed with the reason.
 */
import type { GameObject, GameProject } from '../format/types';
import { castProject, tokens, type CastEntry } from '../format/presentation/cast';
import { theme as themeById, lighten } from '../format/presentation/themes';
import { lum } from './presentation';
import { applyPresentation, type PresentObject } from './presentation';
import { composeEnvironment } from './environment';
import type { EnvironmentKind } from '../format/presentation/environments';

export interface DressRequest { theme?: string; palette?: string; seed?: number; environment?: boolean; dryRun?: boolean; /** export hook: do nothing unless every gameplay object is still a plain shape */ onlyIfPlain?: boolean }
/** True when no object or prefab has a picture yet and at least one is a plain shape: the signature of a game nobody has dressed. */
export function allPlain(project: GameProject): boolean {
  let plain = 0;
  for (const s of project.scenes) for (const o of [...s.objects, ...s.prefabs]) { if (o.visual.kind === 'image') return false; if (o.visual.kind === 'rect' || o.visual.kind === 'ellipse') plain++; }
  return plain > 0 && !(project.meta as { presentation?: unknown }).presentation;
}
export interface DressResult {
  project: GameProject;
  summary: { dressed: boolean; theme?: string; palette?: string; environment?: string; sound?: string; cast: { scene: string; id: string; as: string }[]; left: { scene: string; id: string; reason: string }[]; hiddenScenery: string[]; assets: number; payloadBytes: number; hitboxesUnchanged: true; note?: string };
}
interface Look { theme: string; palette?: string; kind: EnvironmentKind; audio: string; why: string }
const WORDS: { words: string[]; look: Omit<Look, 'why'> }[] = [
  { words: ['ash', 'ember', 'zombie', 'arena', 'horde', 'survivor', 'survival', 'wave', 'dungeon', 'undead', 'inferno'], look: { theme: 'candy-cartoon', palette: 'ash', kind: 'arena', audio: 'neon-arcade' } },
  { words: ['boat', 'river', 'water', 'ocean', 'sea', 'tide', 'fish', 'island', 'harbor', 'swim'], look: { theme: 'candy-cartoon', kind: 'river', audio: 'river-adventure' } },
  { words: ['space', 'star', 'galaxy', 'planet', 'alien', 'rocket', 'cyber', 'neon', 'robot', 'laser'], look: { theme: 'neon-grid', kind: 'space', audio: 'neon-arcade' } },
  { words: ['cave', 'lantern', 'deep', 'diver', 'mine', 'crypt', 'abyss'], look: { theme: 'storybook', kind: 'cave', audio: 'fantasy-magic' } },
  { words: ['city', 'street', 'car', 'race', 'taxi', 'urban', 'courier'], look: { theme: 'pixel-retro', kind: 'city', audio: 'retro-arcade' } },
  { words: ['pixel', 'retro', '8bit', 'platformer'], look: { theme: 'pixel-retro', kind: 'meadow', audio: 'retro-arcade' } },
  { words: ['forest', 'meadow', 'garden', 'petal', 'cozy', 'flower', 'lamp', 'night'], look: { theme: 'storybook', kind: 'meadow', audio: 'storybook-calm' } },
];
function pickLook(project: GameProject, topdown: boolean): Look {
  const bag: string[] = [...tokens(project.meta.name ?? '')];
  for (const s of project.scenes) { bag.push(...tokens(s.id)); for (const o of s.objects) { bag.push(...tokens(o.id)); if (o.visual.kind === 'text') bag.push(...tokens(o.visual.text)); } }
  const meta = project.meta as { description?: string };
  if (meta.description) bag.push(...tokens(meta.description));
  const counts = WORDS.map((w) => ({ w, n: w.words.filter((x) => bag.includes(x)).length + (tokens(project.meta.name ?? '').some((t) => w.words.includes(t)) ? 2 : 0) }));
  counts.sort((a, b) => b.n - a.n);
  const best = counts[0];
  if (best.n > 0) return { ...best.w.look, why: `words in the game (${best.w.words.filter((x) => bag.includes(x)).join(', ')})` };
  return topdown ? { theme: 'candy-cartoon', palette: 'ash', kind: 'arena', audio: 'neon-arcade', why: 'top-down game, no theme words' } : { theme: 'candy-cartoon', kind: 'meadow', audio: 'candy-pop', why: 'no theme words in the game' };
}
const overlapBox = (o: GameObject, pad: number) => ({ x: Math.round(o.x - pad), y: Math.round(o.y - pad), width: Math.round(o.width + 2 * pad), height: Math.round(o.height + 2 * pad) });

export async function dress(project: GameProject, request: DressRequest = {}): Promise<DressResult> {
  if (request.onlyIfPlain && !allPlain(project)) return { project, summary: { dressed: false, cast: [], left: [], hiddenScenery: [], assets: 0, payloadBytes: 0, hitboxesUnchanged: true, note: 'Already has pictures or a presentation: not dressed.' } };
  const cast = castProject(project);
  const left = cast.left.map((l) => ({ ...l }));
  const abstract = (project.meta as { presentation?: { intent?: string } }).presentation?.intent === 'abstract';
  const base = { dressed: false, cast: [] as DressResult['summary']['cast'], left, hiddenScenery: [] as string[], assets: 0, payloadBytes: 0, hitboxesUnchanged: true as const };
  if (abstract) return { project, summary: { ...base, note: 'Marked abstract (meta.presentation.intent): left exactly as it is.' } };
  const todo = cast.entries.filter((e) => e.identity);
  const grounds = cast.entries.filter((e) => e.role === 'ground');
  if (!todo.length && !grounds.length) return { project, summary: { ...base, note: 'Nothing to dress: no plain shapes with a clear role (already dressed, or not sure what anything is).' } };
  const look = pickLook(project, cast.topdown);
  const themeId = request.theme ?? look.theme;
  const th = themeById(themeId);
  if (!th) return { project, summary: { ...base, note: `Unknown theme ${themeId}.` } };
  const paletteName = request.palette ?? (request.theme ? undefined : look.palette);
  const paletteOk = paletteName && th.palettes[paletteName] ? paletteName : undefined;
  const basePal = th.palettes[paletteOk ?? th.defaultPalette];
  // Each entry keeps the colour its author chose as the picture's main colour (colour coding survives), lightened when it
  // would sink into a dark ground. Players and shots are always bright.
  const objects: PresentObject[] = [];
  const seen = new Set<string>();
  for (const e of todo) {
    const key = `${e.scene}/${e.id}`; if (seen.has(key)) continue; seen.add(key);
    let main = e.colour;
    if (main && (e.role === 'enemy' || e.role === 'projectile' || e.role === 'player') && lum(main) < 0.12) main = lighten(main, 0.45);
    const pal = main && e.role !== 'card' && e.role !== 'button' ? { main, second: basePal.second } : undefined;
    objects.push({ scene: e.scene, id: e.id, identity: e.identity!, ...(e.variant ? { variant: e.variant } : {}), ...(pal ? { palette: pal } : {}), ...(e.role === 'lookalike' ? { animate: false } : {}) });
  }
  let working = project, assets = 0, payload = 0;
  const changedKinds: string[] = [];
  for (let i = 0; i < objects.length || i === 0; i += 48) {
    const r = await applyPresentation(working, { theme: th.id, ...(paletteOk ? { palette: paletteOk } : {}), seed: request.seed, audio: look.audio, objects: objects.slice(i, i + 48) });
    working = r.project; assets += r.summary.assets; payload += r.summary.payloadBytes; changedKinds.push(...r.summary.changed);
    if (i + 48 >= objects.length) break;
  }
  // On a phone a 56-unit character is about 30 px: the PICTURE (never the box) is drawn larger so it still reads.
  // The box, hitboxInset, behaviours and rules stay exactly as authored.
  const GROW_TO: Record<string, number> = { player: 84, enemy: 72, projectile: 34, pickup: 52, lookalike: 0 };
  if (!request.dryRun) {
    working = structuredClone(working);
    for (const e of todo) {
      const want = e.trait === 'fast' ? 60 : (GROW_TO[e.role] ?? 0); if (!want) continue;
      const sc = working.scenes.find((s) => s.id === e.scene); const o = sc && [...sc.objects, ...sc.prefabs].find((x) => x.id === e.id);
      if (!o || o.visual.kind !== 'image') continue;
      const side = Math.max(o.width, o.height), g = Math.min(2.2, want / side);
      if (g > 1.05) o.visual.grow = Math.round(g * 100) / 100;
    }
  }
  // scenery: one environment per scene that has big plain scenery or the player (menus and win/lose screens included)
  const hidden: string[] = [];
  let envKind: string | undefined;
  if (request.environment !== false) {
    const sceneIds = new Set([...grounds.map((g) => g.scene), ...cast.entries.filter((e) => e.role === 'player').map((e) => e.scene)]);
    for (const sid of sceneIds) {
      const sc = working.scenes.find((s) => s.id === sid)!;
      const hide = grounds.filter((g) => g.scene === sid).map((g) => g.id);
      const keep = sc.objects.filter((o) => !o.screen && !o.fixed && o.visual.kind !== 'text' && (cast.entries.some((e) => e.scene === sid && e.id === o.id && e.role !== 'ground'))).slice(0, 12).map((o) => overlapBox(o, 24));
      const kind = look.kind;
      const r = await composeEnvironment(working, { scene: sid, kind, theme: th.id, ...(paletteOk ? { palette: paletteOk } : {}), seed: request.seed ?? 0, keepClear: keep, hide });
      working = r.project; assets += r.summary.assets; payload += r.summary.payloadBytes; hidden.push(...r.summary.hidden.map((h) => `${sid}/${h}`)); envKind = kind;
    }
  }
  const castOut = todo.map((e: CastEntry) => ({ scene: e.scene, id: e.id, as: `${e.identity}${e.variant ? '/' + e.variant : ''}` }));
  const summary = { dressed: true, theme: th.id, palette: paletteOk ?? th.defaultPalette, ...(envKind ? { environment: envKind } : {}), sound: look.audio, cast: castOut, left, hiddenScenery: hidden, assets, payloadBytes: payload, hitboxesUnchanged: true as const, note: `Chosen from: ${look.why}.${request.dryRun ? ' dryRun: nothing is stored.' : ''}` };
  return { project: request.dryRun ? project : working, summary };
}
