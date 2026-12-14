/**
 * M4.A presentation diagnostics. Deterministic checks over a project's declared visuals, audio and layout; each finding
 * says what was observed (evidence), whether it is a fact or an artistic hypothesis, how sure the check is, and the
 * cheapest official operation that would fix it. Never edits the game and never scores beauty: a deliberately plain
 * game declares meta.presentation.intent = "abstract" and these checks stay quiet.
 */
import type { GameProject, GameObject, Scene } from '../format/types';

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

function sceneObjects(s: Scene): GameObject[] { return [...s.objects, ...s.prefabs]; }
function identityGuess(text: string): string {
  const t = text.toLowerCase();
  for (const id of ['boat', 'car', 'spaceship', 'drone', 'robot', 'slime', 'bird', 'boss', 'hero', 'coin', 'gem', 'heart', 'key', 'rock', 'mine', 'spikes', 'crate', 'log', 'tree', 'cloud']) if (t.includes(id)) return id;
  if (/ship/.test(t)) return 'spaceship';
  if (/enemy|hazard|obstacle/.test(t)) return 'rock';
  if (/player|character/.test(t)) return 'hero';
  if (/pickup|collect/.test(t)) return 'coin';
  return 'crate';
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
    const stand = (re: RegExp, id: string, why: string, min: number) => {
      const hit = objs.filter((o) => plain(o) && re.test(label(o)) && Math.max(o.width, o.height) >= min);
      if (hit.length) add({ id, kind: 'evidence', confidence: 'high', scene: s.id, objects: hit.slice(0, 6).map((o) => o.id), reason: `${why}: ${hit.slice(0, 4).map((o) => `${o.id} is a plain ${o.visual.kind}`).join(', ')}.`, fix: { operation: 'apply_presentation', request: { theme: themeHint, objects: hit.slice(0, 6).map((o) => ({ scene: s.id, id: o.id, identity: identityGuess(label(o)) })) } }, verify: 'Run inspect_presentation again; hitboxes are unchanged (the summary says hitboxesUnchanged). Use preview_theme or take_picture to look.' });
    };
    stand(PLAYER, 'placeholder-player', 'The player-controlled thing has no picture', 40);
    stand(THREAT, 'placeholder-threat', 'Threats are plain shapes, so they read as boxes rather than dangers', 40);
    stand(PICKUP, 'placeholder-pickup', 'Collectibles are plain shapes', 30);
    // 2. no layering: a scene with many things but no backdrop/decor picture
    const hasBackdrop = objs.some((o) => /^env-/.test(o.id) || (o.visual.kind === 'image' && (o.z ?? 0) < 0));
    const gameplay = objs.filter((o) => (o.width >= 30 || o.height >= 30) && o.visual.kind !== 'text');
    if (!/^(start|menu|title|win|lose|over|victory|gameover|end)/i.test(s.id) && gameplay.length >= 5 && !hasBackdrop && !s.background?.toString().startsWith('data:') && s.sky === 'none')
      add({ id: 'flat-scene', kind: 'hypothesis', confidence: 'medium', scene: s.id, reason: `${gameplay.length} objects on one flat colour with no backdrop or decor layer: foreground and background are hard to tell apart.`, fix: { operation: 'compose_environment', request: { scene: s.id, kind: 'meadow', theme: themeHint } }, verify: 'Run inspect_presentation; look at the scene with take_picture.' });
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
