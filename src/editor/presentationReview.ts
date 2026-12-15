/**
 * M4.A presentation diagnostics. Deterministic checks over a project's declared visuals, audio and layout; each finding
 * says what was observed (evidence), whether it is a fact or an artistic hypothesis, how sure the check is, and the
 * cheapest official operation that would fix it. Never edits the game and never scores beauty: a deliberately plain
 * game declares meta.presentation.intent = "abstract" and these checks stay quiet.
 */
import type { GameProject, GameObject, Scene, Rule } from '../format/types';
import { textBox, lum, contrast } from './presentation';

export interface PresentationFinding {
  id: string;
  /** "evidence": read directly from the project; "hypothesis": an artistic judgement the check cannot prove */
  kind: 'evidence' | 'hypothesis';
  confidence: 'high' | 'medium' | 'low';
  scene?: string;
  objects?: string[];
  reason: string;
  fix: { operation: string; request?: unknown };
  verify: string;
}
export interface PresentationReport { intent: 'abstract' | 'normal'; theme: string | null; findings: PresentationFinding[]; scenes: number; note?: string }

const PLAYER = /player|hero|boat|ship|car|robot|drone|bird|character/i;
const THREAT = /enemy|hazard|obstacle|rock|mine|spike|danger|boss/i;
const PICKUP = /coin|gem|pickup|collect|star|heart|key/i;
const plain = (o: GameObject) => o.visual.kind === 'rect' || o.visual.kind === 'ellipse';
const label = (o: GameObject) => `${o.id} ${o.name ?? ''} ${(o.tags ?? []).join(' ')}`;

const CONTROL = new Set(['steer', 'followFinger', 'jumper', 'walker', 'draggable', 'launch']);
const AUTONOMOUS = new Set(['patrol', 'chase', 'homing', 'spawner', 'guard', 'route']);
const HEX = /^#[0-9a-f]{6}$/i;
/** Who is the player, what is picked up and what hurts, from behaviours and rules (not names). Tags are the link rules use. */
export function rolesOf(s: Scene): { player: Set<string>; pickup: Set<string>; threat: Set<string> } {
  const objs = sceneObjects(s), player = new Set<string>(), pickup = new Set<string>(), threat = new Set<string>();
  for (const o of objs) {
    const types = (o.behaviors ?? []).map((b) => b.type as string);
    if (types.some((t) => CONTROL.has(t)) || (o.tags ?? []).includes('player')) player.add(o.id);
    else if (types.some((t) => AUTONOMOUS.has(t)) || (o.tags ?? []).includes('hazard')) threat.add(o.id);
  }
  const ids = (sel: unknown): string[] => {
    const q = sel as { by?: string; tag?: string; id?: string } | string | undefined;
    if (!q || typeof q === 'string') return [];
    if (q.by === 'tag' && q.tag) return objs.filter((o) => (o.tags ?? []).includes(q.tag!)).map((o) => o.id);
    if (q.by === 'id' && q.id) return [q.id];
    return [];
  };
  const rules = (s.rules ?? []) as Rule[];
  for (const r of rules) {
    const w = r.when as { type?: string; a?: unknown; b?: unknown };
    if (w?.type !== 'touch') continue;
    const a = ids(w.a), b = ids(w.b), acts = (r.then ?? []) as { type: string; target?: unknown; op?: string }[];
    const collects = acts.some((x) => x.type === 'destroy') && acts.some((x) => x.type === 'setVariable' && x.op === 'add');
    const hurts = !collects && acts.some((x) => x.type === 'send' || (x.type === 'setVariable' && x.op === 'subtract') || x.type === 'flash' || x.type === 'shake');
    if (collects) for (const id of b) if (!player.has(id)) pickup.add(id);
    if (hurts) for (const id of b) if (!player.has(id)) threat.add(id);
    // the thing that does the touching in a rule that collects or hurts is the one the player drives
    if ((collects || hurts) && a.length && !player.size) for (const id of a) player.add(id);
  }
  return { player, pickup, threat };
}
function sceneObjects(s: Scene): GameObject[] { return [...s.objects, ...s.prefabs]; }
function identityGuess(text: string, fallback = 'crate'): string {
  const t = text.toLowerCase();
  for (const id of ['boat', 'car', 'spaceship', 'drone', 'robot', 'slime', 'bird', 'boss', 'hero', 'coin', 'gem', 'heart', 'key', 'rock', 'mine', 'spikes', 'crate', 'log', 'tree', 'cloud']) if (t.includes(id)) return id;
  if (/ship/.test(t)) return 'spaceship';
  if (/enemy|hazard|obstacle/.test(t)) return 'rock';
  if (/player|character/.test(t)) return 'hero';
  if (/pickup|collect/.test(t)) return 'coin';
  return fallback;
}

export function inspectPresentation(project: GameProject): PresentationReport {
  const pres = project.meta.presentation;
  const intent = pres?.intent === 'abstract' ? 'abstract' : 'normal';
  const findings: PresentationFinding[] = [];
  const theme = pres?.theme ?? null;
  if (intent === 'abstract') return { intent, theme, findings, scenes: project.scenes.length, note: 'meta.presentation.intent is "abstract": plain shapes are intentional, so visual-identity checks are skipped.' };
  const add = (f: PresentationFinding) => { if (findings.length < 12) findings.push(f); };
  const themeHint = theme ?? 'candy-cartoon';
  // 1. plain shapes standing in for things that have an identity
  for (const s of project.scenes) {
    const objs = sceneObjects(s).filter((o) => o.visible !== false);
    const roles = rolesOf(s), named = (re: RegExp) => new Set(objs.filter((o) => re.test(label(o))).map((o) => o.id));
    const stand = (ids: Set<string>, id: string, why: string, min: number, dflt: string) => {
      const hit = objs.filter((o) => plain(o) && ids.has(o.id) && !o.tags?.includes('decor') && Math.max(o.width, o.height) >= min);
      if (hit.length) add({ id, kind: 'evidence', confidence: 'high', scene: s.id, objects: hit.slice(0, 6).map((o) => o.id), reason: `${why}: ${hit.slice(0, 4).map((o) => `${o.id} is a plain ${o.visual.kind}`).join(', ')}.`, fix: { operation: 'apply_presentation', request: { theme: themeHint, objects: hit.slice(0, 6).map((o) => ({ scene: s.id, id: o.id, identity: identityGuess(label(o), dflt) })) } }, verify: 'Run inspect_presentation again; hitboxes are unchanged (the summary says hitboxesUnchanged). Use preview_theme or take_picture to look.' });
    };
    const union = (a: Set<string>, b: Set<string>) => new Set([...a, ...b]);
    stand(union(roles.player, named(PLAYER)), 'placeholder-player', 'The player-controlled thing has no picture', 40, 'hero');
    stand(union(roles.threat, named(THREAT)), 'placeholder-threat', 'Threats are plain shapes, so they read as boxes rather than dangers', 40, 'rock');
    stand(union(roles.pickup, named(PICKUP)), 'placeholder-pickup', 'Collectibles are plain shapes', 24, 'gem');
    // 2. no layering: a scene with many things but no backdrop/decor picture
    const hasBackdrop = objs.some((o) => /^env-/.test(o.id) || (o.visual.kind === 'image' && (o.z ?? 0) < 0));
    const gameplay = objs.filter((o) => (o.width >= 30 || o.height >= 30) && o.visual.kind !== 'text');
    if (!/^(start|menu|title|win|lose|over|victory|gameover|end)/i.test(s.id) && gameplay.length >= 5 && !hasBackdrop && !s.background?.toString().startsWith('data:') && s.sky === 'none')
      add({ id: 'flat-scene', kind: 'hypothesis', confidence: 'medium', scene: s.id, reason: `${gameplay.length} objects on one flat colour with no backdrop or decor layer: foreground and background are hard to tell apart.`, fix: { operation: 'compose_environment', request: { scene: s.id, kind: 'meadow', theme: themeHint } }, verify: 'Run inspect_presentation; look at the scene with take_picture.' });
    // 2b. a backdrop picture that does not reach the edges of a taller or wider phone leaves flat bands
    const layers = objs.filter((o) => o.visual.kind === 'image' && !o.fixed && (o.z ?? 0) <= -50 && o.width * o.height >= 0.6 * s.width * s.height);
    const short = layers.filter((o) => o.x > -0.2 * s.width + 1 || o.y > -0.25 * s.height + 1 || o.x + o.width < 1.2 * s.width - 1 || o.y + o.height < 1.25 * s.height - 1);
    if (short.length && layers.length === short.length) add({ id: 'backdrop-bands', kind: 'evidence', confidence: 'high', scene: s.id, objects: short.map((o) => o.id).slice(0, 4), reason: `The backdrop only covers the scene (${short[0].x}..${short[0].x + short[0].width} by ${short[0].y}..${short[0].y + short[0].height}); phones taller or wider than the design show flat bands outside it, with objects floating in them.`, fix: { operation: 'compose_environment', request: { scene: s.id, kind: 'meadow', theme: themeHint } }, verify: 'Run inspect_presentation; take_picture at 390x844 and 412x880 shows the picture to the edges.' });
    // 2c. words that are hard to read: dark letters with a dark outline, or letters close in colour to a plain face under them
    const texts = objs.filter((o) => o.visual.kind === 'text');
    const weak: string[] = [];
    for (const t of texts) {
      const v = t.visual as { color: string; outline?: string | null; text: string };
      if (!HEX.test(v.color)) continue;
      if (v.outline && HEX.test(v.outline) && lum(v.color) < 0.25 && lum(v.outline) < 0.25) { weak.push(t.id); continue; }
      const box = textBox(t); if (!box) continue;
      const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
      const under = objs.filter((o) => o !== t && (o.z ?? 0) <= (t.z ?? 0) && (o.visual.kind === 'rect' || o.visual.kind === 'ellipse') && (o.opacity ?? 1) >= 0.9 && o.width * o.height < 0.35 * s.width * s.height && cx >= o.x && cx <= o.x + o.width && cy >= o.y && cy <= o.y + o.height).sort((p, q) => (q.z ?? 0) - (p.z ?? 0));
      const face = under[0] && under[0].visual.kind !== 'image' && HEX.test((under[0].visual as { color: string }).color) ? (under[0].visual as { color: string }).color : null;
      if (face && contrast(v.color, face) < 3) weak.push(t.id);
    }
    if (weak.length) add({ id: 'text-low-contrast', kind: 'evidence', confidence: 'medium', scene: s.id, objects: weak.slice(0, 6), reason: `Hard to read: ${weak.slice(0, 4).join(', ')} have dark letters on a dark outline or colour close to what is behind them.`, fix: { operation: 'apply_presentation', request: { theme: themeHint, note: 'step 4b picks readable letter and outline colours against the face behind each text' } }, verify: 'Run inspect_presentation; look at the screen with take_picture.' });
    // 2d. decor drawn over words
    const decor = objs.filter((o) => (o.tags ?? []).includes('decor') && o.visual.kind === 'image');
    const covered = texts.filter((t) => { const b = textBox(t); return !!b && decor.some((d) => d.x < b.x + b.width && d.x + d.width > b.x && d.y < b.y + b.height && d.y + d.height > b.y); });
    if (covered.length) add({ id: 'decor-over-text', kind: 'evidence', confidence: 'high', scene: s.id, objects: covered.map((o) => o.id).slice(0, 6), reason: `Decor (trees, rocks) is drawn behind or over the words ${covered.slice(0, 4).map((o) => o.id).join(', ')}, which makes them hard to read.`, fix: { operation: 'compose_environment', request: { scene: s.id, kind: 'meadow', theme: themeHint } }, verify: 'compose_environment avoids visible text; run inspect_presentation again.' });
    // 3. clipped or off-screen text
    const clipped = objs.filter((o) => o.visual.kind === 'text' && (o.x < -4 || o.y < -4 || o.x > s.width + 4 || o.y > s.height + 4));
    if (clipped.length) add({ id: 'text-off-screen', kind: 'evidence', confidence: 'high', scene: s.id, objects: clipped.map((o) => o.id).slice(0, 6), reason: 'Text is placed outside the scene, so it is clipped.', fix: { operation: 'batch_edit', request: { note: 'move the text inside 0..width, 0..height' } }, verify: 'check_game shows no off-screen text.' });
  }
  // 4. default sound identity
  const audio = project.meta.audio;
  if (project.sound && !audio?.profile && !Object.keys(audio?.sounds ?? {}).length)
    add({ id: 'generic-audio', kind: 'evidence', confidence: 'high', reason: 'Every event uses the engine\'s default built-in sounds (the set every Bazisaz game shares); nothing gives this game its own sound identity.', fix: { operation: 'apply_presentation', request: { theme: themeHint, audio: true } }, verify: 'meta.audio.profile is set and meta.audio.sounds has several moments; audition with the sound audition page.' });
  // 5. mixed art directions
  const themes = new Set<string>();
  for (const id of Object.keys(project.assets)) { const m = /^pv-.+-(candy-cartoon|pixel-retro|neon-grid|storybook)(?:-|$)/.exec(id); if (m) themes.add(m[1]); }
  const used = new Set<string>();
  for (const s of project.scenes) for (const o of sceneObjects(s)) if (o.visual.kind === 'image') { const m = /^pv-.+-(candy-cartoon|pixel-retro|neon-grid|storybook)(?:-|$)/.exec(o.visual.asset); if (m) used.add(m[1]); }
  if (used.size > 1) add({ id: 'mixed-directions', kind: 'evidence', confidence: 'high', reason: `Objects on screen use ${used.size} different art directions (${[...used].join(', ')}), which looks unplanned.`, fix: { operation: 'apply_presentation', request: { theme: [...used][0], objects: '(re-apply the objects that differ)' } }, verify: 'inspect_presentation lists one direction.' });
  if (theme && used.size === 1 && !used.has(theme)) add({ id: 'theme-record-mismatch', kind: 'evidence', confidence: 'medium', reason: `meta.presentation says ${theme} but the pictures are ${[...used][0]}.`, fix: { operation: 'apply_presentation', request: { theme } }, verify: 'inspect_presentation shows a matching record.' });
  // 6. feedback: pictures but no sound at all
  if (!project.sound) add({ id: 'silent-game', kind: 'hypothesis', confidence: 'low', reason: 'Sound is off for the whole game, so actions have no audible feedback.', fix: { operation: 'apply_presentation', request: { theme: themeHint, audio: true } }, verify: 'project.sound is true and an audio profile is set.' });
  return { intent, theme, findings, scenes: project.scenes.length };
}
