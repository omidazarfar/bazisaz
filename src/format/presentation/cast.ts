/**
 * M4.B casting: who is who in a game. One pure function used by inspect_presentation, suggest and dress. It reads controls,
 * behaviours, rules, health, size and speed first and names second (whole words, with plurals: "card" is never a car), gives
 * every enemy of a game a different silhouette that fits how it behaves, and leaves an object alone (saying why) when it is
 * not sure. Nothing here edits a project.
 */
import type { GameObject, GameProject, Scene } from '../types';
import { identityDef } from './identities';

export type CastRole = 'player' | 'enemy' | 'pickup' | 'projectile' | 'button' | 'card' | 'ground' | 'lookalike';
export interface CastEntry {
  scene: string; id: string; prefab: boolean; role: CastRole;
  identity?: string; variant?: string; confidence: 'high' | 'medium';
  /** one short sentence: the evidence */
  reason: string;
  /** enemies: how it behaves, projectiles: whose */
  trait?: string;
  /** the author's own colour for it (kept as the picture's main colour so colour-coding survives) */
  colour?: string;
}
export interface CastLeft { scene: string; id: string; reason: string }
export interface CastResult { topdown: boolean; entries: CastEntry[]; left: CastLeft[]; scenes: { id: string; kind: 'play' | 'menu' }[] }

const CONTROL = new Set(['steer', 'followFinger', 'jumper', 'walker', 'draggable']);
const CHASERS = new Set(['chase', 'patrol', 'homing', 'spawner', 'guard', 'route']);
const stem = (w: string): string => (w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 4 && /(ches|shes|sses|xes)$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
/** Whole-word tokens of an id or name: camelCase and digits split, lower case, plurals folded ("enemies" -> "enemy"). */
export function tokens(text: string): string[] {
  return String(text ?? '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z]+/).filter(Boolean).map(stem);
}
const NAME_ENEMY = new Set(['enemy', 'monster', 'zombie', 'ghost', 'foe', 'hazard', 'ghoul', 'bandit', 'goblin', 'alien', 'invader', 'grunt', 'swarmer', 'spitter', 'brute', 'mob']);
const NAME_PICKUP = new Set(['coin', 'gem', 'pickup', 'pearl', 'collectible', 'treasure', 'star', 'heart', 'orb']);
const NAME_PROJECTILE = new Set(['bullet', 'shot', 'projectile', 'arrow', 'bolt', 'missile', 'spit', 'fireball', 'laser']);
const NAME_BUTTON = new Set(['button', 'btn', 'play', 'retry', 'again', 'start', 'restart']);
const NAME_CARD = new Set(['card', 'panel']);
const has = (set: Set<string>, toks: string[]) => toks.some((t) => set.has(t));

type Act = { type: string; prefab?: string; target?: unknown; op?: string; [k: string]: unknown };
function actionsOf(r: { then?: unknown; otherwise?: unknown; sub?: unknown }): Act[] {
  const out: Act[] = [];
  const walk = (list: unknown) => { for (const a of (Array.isArray(list) ? list : []) as Act[]) out.push(a); };
  walk(r.then); walk(r.otherwise);
  for (const s of (Array.isArray(r.sub) ? r.sub : []) as { then?: unknown }[]) walk(s.then);
  return out;
}
const hexOf = (o: GameObject): string | undefined => { const v = o.visual as { color?: string }; return typeof v.color === 'string' && /^#[0-9a-f]{6}$/i.test(v.color) ? v.color.toLowerCase() : undefined; };
const plain = (o: GameObject) => o.visual.kind === 'rect' || o.visual.kind === 'ellipse';
const bhv = (o: GameObject, ...types: string[]) => (o.behaviors ?? []).find((b) => types.includes(b.type as string)) as Record<string, unknown> | undefined;

export function castProject(project: GameProject): CastResult {
  const entries: CastEntry[] = [], left: CastLeft[] = [], scenes: CastResult['scenes'] = [];
  let topdown = false;
  const ENEMY_VARIANT_USED = new Map<string, number>();
  for (const s of project.scenes) {
    const objs = [...s.objects, ...s.prefabs];
    const byId = new Map(objs.map((o) => [o.id, o]));
    const rules = (s.rules ?? []) as unknown as { when?: Record<string, unknown>; then?: unknown; otherwise?: unknown; sub?: unknown; id?: string }[];
    const tagMembers = (tag: string) => objs.filter((o) => (o.tags ?? []).includes(tag));
    const sel = (x: unknown): GameObject[] => {
      const q = x as { by?: string; tag?: string; id?: string } | undefined;
      if (!q || typeof q !== 'object') return [];
      if (q.by === 'tag' && q.tag) return tagMembers(q.tag);
      if (q.by === 'id' && q.id) return byId.has(q.id) ? [byId.get(q.id)!] : [];
      return [];
    };
    // ---- facts from rules
    const implied = new Set<string>();
    const explicitPlayer = objs.some((o) => !o.screen && ((o.behaviors ?? []).some((b) => CONTROL.has(b.type as string)) || (o.tags ?? []).includes('player')));
    const hostile = new Set<string>(), friendlyHit = new Set<string>(), collected = new Set<string>(), spawned = new Set<string>(), shooters = new Set<string>();
    const refIds = new Set<string>();
    for (const r of rules) {
      const w = (r.when ?? {}) as { type?: string; a?: unknown; b?: unknown; target?: unknown };
      const acts = actionsOf(r);
      for (const x of [w.a, w.b, w.target]) for (const o of sel(x)) refIds.add(o.id);
      for (const a of acts) { if (a.target && typeof a.target === 'object') for (const o of sel(a.target)) refIds.add(o.id); }
      for (const a of acts) if ((a.type === 'spawn' || a.type === 'shoot') && typeof a.prefab === 'string') {
        spawned.add(a.prefab);
        if (w.target) for (const o of sel(w.target)) if (a.type === 'shoot' || /spit|shoot|fire/.test(JSON.stringify(a.prefab).toLowerCase()) || true) shooters.add(o.id);
      }
      if (w.type === 'touch') {
        const A = sel(w.a), B = sel(w.b);
        const collects = acts.some((a) => a.type === 'destroy') && acts.some((a) => a.type === 'setVariable' && a.op === 'add');
        const hurts = !collects && acts.some((a) => a.type === 'send' || (a.type === 'setVariable' && a.op === 'subtract') || a.type === 'flash' || a.type === 'shake' || a.type === 'damage');
        const dmgs = acts.some((a) => a.type === 'damage');
        if (collects) { for (const o of B) collected.add(o.id); if (!explicitPlayer && !A.some((o) => B.includes(o)) && A.length) for (const o of A) implied.add(o.id); }
        if (hurts) {
          // who is hurt: the side that controls (steer etc.) or is tagged player; the other side is hostile
          const ctrlA = A.some((o) => (o.behaviors ?? []).some((b) => CONTROL.has(b.type as string)) || (o.tags ?? []).includes('player'));
          const ctrlB = B.some((o) => (o.behaviors ?? []).some((b) => CONTROL.has(b.type as string)) || (o.tags ?? []).includes('player'));
          if (ctrlA && !ctrlB) for (const o of B) hostile.add(o.id);
          else if (ctrlB && !ctrlA) for (const o of A) hostile.add(o.id);
          else if (!explicitPlayer && !ctrlA && !ctrlB && A.length && B.length && !B.some((o) => A.includes(o))) { for (const o of A) implied.add(o.id); for (const o of B) hostile.add(o.id); }
          else if (dmgs) { for (const o of A) friendlyHit.add(o.id); }
        }
      }
    }
    // ---- spawner behaviour lists
    for (const o of objs) { const sp = bhv(o, 'spawner'); if (sp && Array.isArray(sp.prefabs)) for (const p of sp.prefabs as string[]) spawned.add(p); }
    // ---- roles
    const isPlayerObj = (o: GameObject) => (o.behaviors ?? []).some((b) => CONTROL.has(b.type as string)) || (o.tags ?? []).includes('player') || (implied.has(o.id) && !hostile.has(o.id) && !collected.has(o.id));
    const players = objs.filter((o) => isPlayerObj(o) && !o.screen);
    const player = players.find((o) => !byId.has(o.id) || true);
    const gravity = !!player && (bhv(player, 'body') as { gravity?: boolean } | undefined)?.gravity === true || (s.gravity ?? 0) > 0 || !!bhv(player ?? ({ behaviors: [] } as unknown as GameObject), 'jumper', 'walker');
    const sceneTopdown = !!player && !gravity && !!(bhv(player, 'steer', 'followFinger'));
    if (sceneTopdown) topdown = true;
    // enemies (per scene): size/speed/health ranking
    const enemyObjs: GameObject[] = [];
    const sceneArea = s.width * s.height;
    const classified = new Set<string>();
    const add = (e: CastEntry) => { entries.push(e); classified.add(e.id); };
    for (const o of objs) {
      if (o.screen || o.visual.kind === 'text' || !plain(o)) continue;
      const toks = [...tokens(o.id), ...tokens(o.name), ...(o.tags ?? []).flatMap(tokens)];
      const big = o.width * o.height >= 0.35 * sceneArea;
      const lifetime = bhv(o, 'lifetime', 'launch');
      const small = Math.max(o.width, o.height) <= 34;
      const isProjectile = (spawned.has(o.id) && (!!lifetime || small)) || (!isPlayerObj(o) && !!lifetime && small) || (has(NAME_PROJECTILE, toks) && small);
      if (isPlayerObj(o)) {
        if (Math.max(o.width, o.height) < 24) { left.push({ scene: s.id, id: o.id, reason: 'player-controlled but under 24 units: too small to draw anything recognisable' }); continue; }
        add({ scene: s.id, id: o.id, prefab: s.prefabs.includes(o), role: 'player', identity: sceneTopdown ? 'ranger' : 'hero', variant: sceneTopdown ? 'gunner' : 'adventurer', confidence: 'high', reason: (o.behaviors ?? []).some((b) => CONTROL.has(b.type as string)) ? `moved by its ${(o.behaviors ?? []).find((b) => CONTROL.has(b.type as string))?.type} control` : (o.tags ?? []).includes('player') ? 'tagged player' : 'it is the one that touches pickups and hazards in the rules', colour: hexOf(o) });
        continue;
      }
      if (isProjectile) {
        const foe = hostile.has(o.id) || !!(o.tags ?? []).some((t) => /^e|enemy|hostile|spit/.test(t)) || [...tagMembers('spitter'), ...[]].length > 0 && hostile.has(o.id);
        add({ scene: s.id, id: o.id, prefab: s.prefabs.includes(o), role: 'projectile', identity: 'shot', variant: foe ? 'spit' : 'bolt', trait: foe ? 'hostile' : 'friendly', confidence: 'high', reason: `${lifetime ? 'short-lived' : 'small'} and ${spawned.has(o.id) ? 'spawned by a rule' : 'named like a projectile'}${foe ? ', hurts the player' : ''}`, colour: hexOf(o) });
        continue;
      }
      if (collected.has(o.id) || (has(NAME_PICKUP, toks) && !hostile.has(o.id) && !chaser(o))) {
        const c = hexOf(o);
        const identity = /^#(?:f[0-9a-f]|e[0-9a-f])(?:[0-9a-f]{2})(?:[0-6][0-9a-f])$/i.test(c ?? '') ? 'coin' : toks.includes('heart') ? 'heart' : toks.includes('gem') ? 'gem' : toks.includes('star') ? 'star' : (c && isBlueish(c)) ? 'gem' : 'coin';
        add({ scene: s.id, id: o.id, prefab: s.prefabs.includes(o), role: 'pickup', identity, confidence: collected.has(o.id) ? 'high' : 'medium', reason: collected.has(o.id) ? 'a touch rule destroys it and adds to a value' : 'named like a pickup', colour: c });
        continue;
      }
      if ((hostile.has(o.id) || friendlyHit.has(o.id) || has(NAME_ENEMY, toks) || chaser(o)) && !big) {
        enemyObjs.push(o); continue;
      }
    }
    function chaser(o: GameObject): boolean { return (o.behaviors ?? []).some((b) => CHASERS.has(b.type as string)); }
    // ---- enemy archetypes by comparison within this scene
    if (enemyObjs.length) {
      const stats = enemyObjs.map((o) => {
        const ch = bhv(o, 'chase', 'patrol', 'homing') as { speed?: number; stopAt?: number } | undefined;
        return { o, size: Math.max(o.width, o.height), speed: Number(ch?.speed ?? 0), stop: Number(ch?.stopAt ?? 0), hp: Number(o.health ?? 0), shoots: shooters.has(o.id) || Number(ch?.stopAt ?? 0) >= 150 };
      });
      const med = (a: number[]) => { const b = a.filter((v) => v > 0).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
      const mSize = med(stats.map((x) => x.size)), mSpeed = med(stats.map((x) => x.speed));
      for (const st of stats) {
        const o = st.o, own = enemyObjs.length > 1;
        let trait = 'basic';
        if (st.shoots) trait = 'shooter';
        else if (st.size >= 150 || st.hp >= 30) trait = 'boss';
        else if (own && (st.size >= mSize * 1.35 || (st.hp > 0 && st.hp >= 6 && st.size >= mSize))) trait = 'heavy';
        else if (own && (st.size <= mSize * 0.72 || (mSpeed > 0 && st.speed >= mSpeed * 1.4))) trait = 'fast';
        const td = sceneTopdown || (!gravity && !player);
        const map: Record<string, [string, string[]]> = td
          ? { basic: ['grunt', ['ghoul', 'zombie']], fast: ['swarmer', ['beetle', 'wasp']], heavy: ['brute', ['ogre', 'golem']], shooter: ['spitter', ['toad', 'cultist']], boss: ['brute', ['golem', 'ogre']] }
          : { basic: ['enemy', ['spiky', 'masked']], fast: ['bird', ['bat', 'songbird']], heavy: ['robot', ['heavy', 'scout']], shooter: ['drone', ['quad', 'quad']], boss: ['boss', ['golem', 'golem']] };
        const [identity, variants] = map[trait];
        const def = identityDef(identity);
        const usedKey = `${s.id}|${identity}`, n = ENEMY_VARIANT_USED.get(usedKey) ?? 0; ENEMY_VARIANT_USED.set(usedKey, n + 1);
        const variant = def ? (def.variants.includes(variants[n % variants.length]) ? variants[n % variants.length] : def.variants[n % def.variants.length]) : undefined;
        const evidence = hostile.has(o.id) ? 'a rule hurts the player when it touches it' : chaser(o) ? `behaviour ${(o.behaviors ?? []).find((b) => CHASERS.has(b.type as string))?.type}` : 'named like an enemy';
        add({ scene: s.id, id: o.id, prefab: s.prefabs.includes(o), role: 'enemy', identity, variant, trait, confidence: hostile.has(o.id) || chaser(o) ? 'high' : 'medium', reason: `${evidence}; ${trait}${st.shoots ? ' (keeps range or is the source of a spawn rule)' : ''}`, colour: hexOf(o) });
      }
    }
    // ---- interface: plain boxes with words inside
    const texts = objs.filter((o) => o.visual.kind === 'text');
    const centre = (t: GameObject) => { const v = t.visual as { text: string; size: number; align?: string }; const lines = v.text.split('\n'); const w = Math.max(...lines.map((l) => l.length)) * v.size * 0.6, h = lines.length * v.size * 1.25; const x = v.align === 'left' ? t.x + w / 2 : v.align === 'right' ? t.x - w / 2 : t.x; return { x, y: t.y + h / 2 }; };
    for (const o of objs) {
      if (classified.has(o.id) || !plain(o) || o.visual.kind !== 'rect' || o.width * o.height >= 0.35 * sceneArea) continue;
      if (o.width < 90 || o.height < 40) continue;
      const inside = texts.filter((t) => { const c = centre(t); return c.x >= o.x && c.x <= o.x + o.width && c.y >= o.y && c.y <= o.y + o.height; });
      const toks = [...tokens(o.id), ...tokens(o.name), ...(o.tags ?? []).flatMap(tokens)];
      if (!inside.length && !has(NAME_BUTTON, toks) && !has(NAME_CARD, toks)) continue;
      const role: CastRole = inside.length >= 2 || o.height >= 160 || has(NAME_CARD, toks) ? 'card' : 'button';
      add({ scene: s.id, id: o.id, prefab: s.prefabs.includes(o), role, identity: role === 'card' ? 'panel' : 'button', variant: role === 'card' ? 'dark' : 'primary', confidence: inside.length ? 'high' : 'medium', reason: `a box with ${inside.length} text${inside.length === 1 ? '' : 's'} inside${(o.tags ?? []).length ? ` (tag ${(o.tags ?? [])[0]})` : ''}`, colour: hexOf(o) });
    }
    // ---- ground: big plain scenery nothing refers to
    for (const o of objs) {
      if (classified.has(o.id) || o.screen || !plain(o) || s.prefabs.includes(o) || o.visible === false) continue;
      const flush = (o.x <= 1 || o.x + o.width >= s.width - 1) && o.height >= 0.9 * s.height || (o.y <= 1 || o.y + o.height >= s.height - 1) && o.width >= 0.9 * s.width;
      const area = o.width * o.height / sceneArea;
      if (!(area >= 0.5 || flush || (o.visual.kind === 'ellipse' && area >= 0.3))) continue;
      if ((o.behaviors ?? []).length || (o.tags ?? []).length || refIds.has(o.id)) { left.push({ scene: s.id, id: o.id, reason: 'large shape that behaves or is referenced by a rule: left alone' }); continue; }
      add({ scene: s.id, id: o.id, prefab: false, role: 'ground', confidence: 'high', reason: 'large plain shape with no behaviour, tag or rule: scenery behind the game', colour: hexOf(o) });
    }
    // ---- everything plain and unclassified: say why it stays
    for (const o of objs) {
      if (classified.has(o.id) || o.visual.kind === 'text' || !plain(o) || o.visible === false || o.id.startsWith('env-') || left.some((l) => l.scene === s.id && l.id === o.id)) continue;
      if (o.visual.kind === 'ellipse' || o.visual.kind === 'rect') left.push({ scene: s.id, id: o.id, reason: 'no clear role from behaviour, rules or name: left alone' });
    }
    scenes.push({ id: s.id, kind: entries.some((e) => e.scene === s.id && (e.role === 'enemy' || e.role === 'player') && !e.prefab && e.role === 'player' && !scenes.length ? true : e.scene === s.id && (e.role === 'enemy' || (e.role === 'player' && sceneHasRules(s)))) ? 'play' : 'menu' });
  }
  // ---- start-screen lookalike of the player (after every scene is cast, since menus come before the arena)
  const pc = entries.find((e) => e.role === 'player');
  if (pc?.colour) for (const s of project.scenes) {
    if (s.id === pc.scene) continue;
    const refd = new Set(JSON.stringify(s.rules ?? []).match(/"id":"[^"]+"/g)?.map((x) => x.slice(6, -1)) ?? []);
    for (const o of s.objects) {
      if (entries.some((e) => e.scene === s.id && e.id === o.id) || !plain(o) || o.screen || (o.tags ?? []).length || refd.has(o.id)) continue;
      const deco = (o.behaviors ?? []).some((b) => ['pulse', 'rotate', 'bob', 'float'].includes(b.type as string));
      if ((hexOf(o) === pc.colour || deco) && Math.max(o.width, o.height) >= 40 && Math.max(o.width, o.height) <= 220) {
        entries.push({ scene: s.id, id: o.id, prefab: false, role: 'lookalike', identity: pc.identity, variant: pc.variant, confidence: 'medium', reason: 'same colour or a pulsing decoration, no tag or rule, on a screen without the player: a picture of the player', colour: pc.colour });
        const i = left.findIndex((l) => l.scene === s.id && l.id === o.id); if (i >= 0) left.splice(i, 1);
      }
    }
  }
  return { topdown, entries, left, scenes };
}
const sceneHasRules = (s: Scene) => (s.rules ?? []).length >= 3;
function isBlueish(c: string): boolean { const n = parseInt(c.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return b > r + 30 && b >= g; }
