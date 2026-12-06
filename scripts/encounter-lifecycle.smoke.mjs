// Encounters, hardening (milestone 2, increment B final review): the edges of spawning rules, attack line of sight
// and attack slots, measured in the official playtest lab with games made only of official blocks.
//
//   npm run build && node scripts/encounter-lifecycle.smoke.mjs
//
// Each check names the defect it guards against. Those marked (regression) failed before the fix in the same commit.
import assert from 'node:assert/strict';
import { Engine } from './gametools.mjs';
import { box, freeBody, project } from './benchmarks/encounter-fixtures.mjs';

let passed = 0;
// SOFT=1 reports every failure instead of stopping at the first (used to show the regressions before a fix).
const soft = process.env.SOFT === '1';
let failed = 0;
const check = (name, value, detail) => {
  if (soft && !value) {
    failed++;
    console.log(`FAIL ${name}${detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`);
    return;
  }
  assert.ok(value, `${name}${detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`);
  passed++;
  console.log(`PASS ${name}`);
};

const engine = new Engine();
const start = async (p) => (await engine.startPlaytest(p)).session;
const advance = (session, frames, inputs = []) => engine.playtest('advance', { session, frames, inputs });
const observe = async (session, limit = 32) => (await engine.playtest('observe', { session, limit })).observation;
const close = (session) => engine.playtest('close', { session });
const gapOf = (a, b) => {
  const gx = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width));
  const gy = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height));
  return gx > 0 && gy > 0 ? Math.hypot(gx, gy) : Math.max(gx, gy);
};
const W = 1400;
const hero = (x, y, extra = {}) => box('hero', x - 36, y - 36, 72, 72, { tags: ['hero'], color: '#4fc3f7', ...extra });
const spawner = (rules) => ({ type: 'spawner', prefabs: ['small', 'large'], minInterval: 0.5, maxInterval: 0.5, spreadX: 260, spreadY: 260, everyDistance: 0, ...rules });
const prefabs = [box('small', 0, 0, 40, 40, { tags: ['foe'], color: '#ef5350' }), box('large', 0, 0, 120, 100, { tags: ['foe'], color: '#ab47bc' })];
/** Plays `frames`, reading every `every` frames; returns every reading's foes. */
async function watch(p, frames, every = 5) {
  const session = await start(p);
  const reads = [];
  for (let f = 0; f < frames; f += every) {
    await advance(session, every);
    const o = await observe(session, 32);
    reads.push({ foes: o.entities.filter((e) => e.tags.includes('foe')), o });
  }
  await close(session);
  return reads;
}

try {
  // ── Spawning: several spawners deciding in the same frame ────────────────────────────────────────────────────
  {
    // Six spawners fire on the same frame (same interval), competing for the last places under maxAlive 4.
    const makers = Array.from({ length: 6 }, (_, i) => box(`maker${i}`, 700 + (i % 3) * 30, 500 + Math.floor(i / 3) * 30, 10, 10, { behaviors: [spawner({ maxAlive: 4, countTags: ['foe'] })] }));
    const reads = await watch(project('Same-frame cap', { width: W, height: W, objects: [hero(700, 1200), ...makers], prefabs }), 120);
    const most = Math.max(...reads.map((r) => r.foes.length));
    check('(regression) spawners in the same frame never make more than maxAlive between them', most === 4, most);
  }
  {
    // Five spawners at one point, same frame, with `apart`: none may be made on top of another being made.
    const makers = Array.from({ length: 5 }, (_, i) => box(`maker${i}`, 700, 500, 10, 10, { behaviors: [spawner({ apart: 30, tries: 20, maxAlive: 5, countTags: ['foe'] })] }));
    const reads = await watch(project('Same-frame apart', { width: W, height: W, objects: [hero(700, 1200), ...makers], prefabs }), 40);
    const foes = reads.at(-1).foes;
    const close_ = foes.flatMap((a, i) => foes.slice(i + 1).map((b) => gapOf(a, b))).filter((g) => g < 30 - 0.01);
    check('(regression) spawners in the same frame keep `apart` from each other\'s new objects (mixed sizes)', foes.length >= 3 && close_.length === 0, { made: foes.length, tooClose: close_.map(Math.round) });
  }
  {
    // maxNearby counts the new objects of the same frame too.
    const makers = Array.from({ length: 6 }, (_, i) => box(`maker${i}`, 700, 500, 10, 10, { behaviors: [spawner({ maxNearby: 2, nearbyRadius: 1000 })] }));
    const reads = await watch(project('Same-frame nearby', { width: W, height: W, objects: [hero(700, 1300), ...makers], prefabs }), 40);
    const n = reads.at(-1).foes.length;
    check('(regression) spawners in the same frame respect maxNearby together', n === 2, n);
  }
  {
    // countTags: two groups, each capped by its own count; one group's spawns do not use the other's places.
    const prefabs2 = [box('red', 0, 0, 40, 40, { tags: ['foe', 'red'] }), box('blue', 0, 0, 40, 40, { tags: ['foe', 'blue'] })];
    const objects = [hero(700, 1200)];
    for (let i = 0; i < 4; i++) objects.push(box(`r${i}`, 600, 500, 10, 10, { behaviors: [{ ...spawner({ maxAlive: 2, countTags: ['red'] }), prefabs: ['red'] }] }));
    for (let i = 0; i < 4; i++) objects.push(box(`b${i}`, 800, 500, 10, 10, { behaviors: [{ ...spawner({ maxAlive: 3, countTags: ['blue'] }), prefabs: ['blue'] }] }));
    const reads = await watch(project('Same-frame groups', { width: W, height: W, objects, prefabs: prefabs2 }), 60);
    const last = reads.at(-1).foes;
    const red = last.filter((e) => e.tags.includes('red')).length;
    const blue = last.filter((e) => e.tags.includes('blue')).length;
    check('(regression) each group is capped by its own count, in the same frame', red === 2 && blue === 3, { red, blue });
  }
  {
    // ifNoRoom "anyway" relaxes where (distance, apart, crowding) but never how many: maxAlive is a hard cap.
    const makers = Array.from({ length: 6 }, (_, i) => box(`maker${i}`, 700, 500, 10, 10, { behaviors: [spawner({ maxAlive: 3, countTags: ['foe'], apart: 2000, ifNoRoom: 'anyway', tries: 3 })] }));
    const reads = await watch(project('Anyway cap', { width: W, height: W, objects: [hero(700, 1200), ...makers], prefabs }), 60);
    const most = Math.max(...reads.map((r) => r.foes.length));
    check('"anyway" still never makes more than maxAlive (a hard cap), even with an impossible apart', most === 3, most);
  }
  {
    // ifNoRoom "anyway" never puts an object inside a wall of clearOf (a hard limit too): nothing is made instead.
    const wall = box('wall', 0, 0, W, W, { tags: ['wall'], color: '#546e7a' });
    const makers = [box('maker', 700, 500, 10, 10, { behaviors: [spawner({ clearOf: 'wall', ifNoRoom: 'anyway', tries: 5 })] })];
    const session = await start(project('Anyway wall', { width: W, height: W, objects: [wall, hero(700, 1200), ...makers], prefabs }));
    await observe(session, 1);
    await advance(session, 90);
    const o = await observe(session, 32);
    await close(session);
    const n = o.entities.filter((e) => e.tags.includes('foe')).length;
    check('(regression) "anyway" never places inside a clearOf wall; the refusal says "blocked"', n === 0 && (o.encounter.spawns.refused.blocked ?? 0) > 0, { made: n, refused: o.encounter.spawns.refused });
  }
  {
    // A failed attempt reserves nothing: one spawner whose rule cannot pass, three that can, maxAlive 3.
    const objects = [hero(700, 1200), box('blocked', 700, 500, 10, 10, { behaviors: [spawner({ maxAlive: 3, countTags: ['foe'], awayFrom: 'hero', minDistance: 5000 })] })];
    for (let i = 0; i < 3; i++) objects.push(box(`maker${i}`, 700, 500, 10, 10, { behaviors: [spawner({ maxAlive: 3, countTags: ['foe'] })] }));
    const reads = await watch(project('Failed reserves nothing', { width: W, height: W, objects, prefabs }), 40);
    const n = reads.at(-1).foes.length;
    check('a refused spawn holds no place: the others fill all of maxAlive in the same frame', n === 3, n);
  }
  {
    // Destroyed this frame frees its place for the next decision (rules run after behaviors: the spawner sees it the
    // next frame). Every 0.5 s a rule destroys all foes and three spawners refill to maxAlive 2.
    const objects = [hero(700, 1200)];
    for (let i = 0; i < 3; i++) objects.push(box(`maker${i}`, 700, 500, 10, 10, { behaviors: [spawner({ maxAlive: 2, countTags: ['foe'], minInterval: 0.25, maxInterval: 0.25 })] }));
    const p = project('Destroy and refill', { width: W, height: W, objects, prefabs, rules: [{ id: 'clear', when: { type: 'every', seconds: 0.5 }, condition: null, then: [{ type: 'destroy', target: { by: 'tag', tag: 'foe' } }] }] });
    const reads = await watch(p, 180, 3);
    const most = Math.max(...reads.map((r) => r.foes.length));
    const refilled = reads.filter((r) => r.foes.length === 2).length;
    check('destroying and spawning around the same frames never exceeds maxAlive, and places are refilled', most <= 2 && refilled > 5, { most, refilled });
  }
  {
    // Scene restart mid-game: nothing pending carries over; the cap holds in the new scene from its first frame.
    const objects = [hero(700, 1200)];
    for (let i = 0; i < 5; i++) objects.push(box(`maker${i}`, 700, 500, 10, 10, { behaviors: [spawner({ maxAlive: 3, countTags: ['foe'] })] }));
    const p = project('Restart', { width: W, height: W, objects, prefabs, rules: [{ id: 'again', when: { type: 'every', seconds: 0.75 }, condition: null, then: [{ type: 'restartScene' }] }] });
    const reads = await watch(p, 240, 3);
    const most = Math.max(...reads.map((r) => r.foes.length));
    const errors = reads.flatMap((r) => r.o.errors ?? []);
    check('scene restarts: the cap holds afterwards, nothing stale, no errors', most <= 3 && errors.length === 0, { most, errors });
  }
  {
    // Plain spawners (no rules) are untouched: same frame, no cap, as before.
    const makers = Array.from({ length: 6 }, (_, i) => box(`maker${i}`, 700, 500, 10, 10, { behaviors: [{ type: 'spawner', prefabs: ['small'], minInterval: 0.5, maxInterval: 0.5, spreadX: 200, spreadY: 200, everyDistance: 0 }] }));
    const reads = await watch(project('Plain', { width: W, height: W, objects: [hero(700, 1200), ...makers], prefabs }), 40);
    check('spawners without rules make one each, as before (6 in the same frame)', reads.at(-1).foes.length === 6, reads.at(-1).foes.length);
  }

  // ── Attacks: line of sight at every stage, targets and attackers leaving, slots ─────────────────────────────────
  const PH = ['wait', 'engage', 'prepare', 'telegraph', 'active', 'recover', 'cooldown'];
  const attack = (extra = {}) => ({ type: 'attack', targetTag: 'hero', reach: 900, slot: 'ranged', prepare: 0.2, telegraph: 0.6, active: 0.1, recover: 0.2, cooldown: 0.8, warnColor: '', ...extra });
  /** A small arena: the hero at the right, attackers at the left, rules counting each phase into n_<phase>. */
  const duel = ({ attackers = [attack()], heroes = [hero(1100, 700)], objects = [], rules = [], prefabs: pf = [], slots = undefined, variables = [] } = {}) => {
    const objs = [...heroes, ...attackers.map((b, i) => box(`gunner${i}`, 200, 600 + i * 90, 56, 56, { tags: ['foe'], color: '#ab47bc', behaviors: [freeBody(), b] })), ...objects];
    const counting = PH.map((ph) => ({ id: `count_${ph}`, when: { type: 'attackPhase', target: { by: 'tag', tag: 'foe' }, phase: ph }, condition: null, then: [{ type: 'setVariable', name: `n_${ph}`, op: 'add', amount: 1 }] }));
    return project('Duel', { width: W, height: W, objects: objs, prefabs: pf, rules: [...counting, ...rules], ...(slots ? { attackSlots: slots } : {}) }, [...PH.map((ph) => `n_${ph}`), ...variables]);
  };
  /** Plays `frames` (in steps of `every`), returning the counted phases, the lab's encounter totals and the last observation. */
  async function play(p, frames, { every = 30, options = {}, look } = {}) {
    const session = (await engine.startPlaytest(p, options)).session;
    await observe(session, 1);
    const totals = { started: 0, cancelled: 0, mostAtOnce: 0, shortestWarning: Infinity };
    let o;
    for (let f = 0; f < frames; f += every) {
      await advance(session, every);
      o = await observe(session, 32);
      const a = o.encounter.attacks;
      totals.started += a.started;
      totals.cancelled += a.cancelled;
      totals.mostAtOnce = Math.max(totals.mostAtOnce, a.mostAtOnce);
      if (a.shortestWarning !== null) totals.shortestWarning = Math.min(totals.shortestWarning, a.shortestWarning);
      look?.(o, f + every);
    }
    const names = p.variables.map((v) => v.name);
    const vars = (await engine.playtest('observe', { session, limit: 1, variables: names })).observation.variables;
    await close(session);
    return { vars, totals, o };
  }
  const wallPrefab = box('wall', 0, 0, 40, 500, { tags: ['wall'], color: '#546e7a' });
  const spot = box('spot', 640, 470, 40, 500, { tags: ['spot'], color: '#000000' });
  {
    // A wall appears in the line during the warning: by default the strike is cancelled (no "active").
    const rules = [{ id: 'wallIn', when: { type: 'attackPhase', target: { by: 'tag', tag: 'foe' }, phase: 'telegraph' }, condition: null, then: [{ type: 'spawn', prefab: 'wall', at: { by: 'id', id: 'spot' } }] }];
    const cancel = await play(duel({ attackers: [attack({ wallTag: 'wall' })], objects: [spot], prefabs: [wallPrefab], rules }), 120);
    check('(regression) wallTag: a wall closing the line during the warning cancels the strike', cancel.vars.n_telegraph >= 1 && cancel.vars.n_active === 0 && cancel.totals.cancelled >= 1, { vars: cancel.vars, totals: cancel.totals });
    const strike = await play(duel({ attackers: [attack({ wallTag: 'wall', ifBlocked: 'strike' })], objects: [spot], prefabs: [wallPrefab], rules }), 120);
    check('wallTag with ifBlocked "strike": it strikes anyway (the shot meets the wall by the game\'s rules)', strike.vars.n_active >= 1, strike.vars);
    const none = await play(duel({ attackers: [attack()], objects: [spot], prefabs: [wallPrefab], rules }), 120);
    check('without wallTag walls never matter (old behavior)', none.vars.n_active >= 1 && none.totals.cancelled === 0, { vars: none.vars, totals: none.totals });
  }
  {
    // A wall appears while it gets ready: it never fixes an aim or warns through it.
    const rules = [{ id: 'wallIn', when: { type: 'attackPhase', target: { by: 'tag', tag: 'foe' }, phase: 'prepare' }, condition: null, then: [{ type: 'spawn', prefab: 'wall', at: { by: 'id', id: 'spot' } }] }];
    const r = await play(duel({ attackers: [attack({ wallTag: 'wall', prepare: 0.3 })], objects: [spot], prefabs: [wallPrefab], rules }), 120);
    check('(regression) wallTag: a wall appearing during "prepare" stops the warning from starting', r.vars.n_prepare >= 1 && r.vars.n_telegraph === 0 && r.vars.n_active === 0, r.vars);
  }
  {
    // The target runs behind a wall during the warning: the aim stays where it was (no tracking), the line to that
    // aim is clear, so the strike goes there and misses; after that it no longer attacks someone behind a wall.
    const wall = box('wall0', 640, 900, 40, 400, { tags: ['wall'], color: '#546e7a' });
    const rules = [{ id: 'hideBehind', when: { type: 'attackPhase', target: { by: 'tag', tag: 'foe' }, phase: 'telegraph' }, condition: null, then: [{ type: 'moveTo', target: { by: 'id', id: 'hero' }, x: 1100, y: 1100 }] }];
    const r = await play(duel({ attackers: [attack({ wallTag: 'wall' })], objects: [wall], rules }), 180);
    check('wallTag: aim fixed at the warning; a target that moved still sees the strike at the old aim, then no new attack through the wall', r.vars.n_telegraph === 1 && r.vars.n_active === 1, r.vars);
  }
  {
    // The target is destroyed during the warning: cancelled, never redirected to another target mid-warning.
    const heroes = [hero(1100, 700), box('hero2', 1150, 400, 72, 72, { tags: ['hero'], color: '#4fc3f7' })];
    const rules = [{ id: 'kill', when: { type: 'attackPhase', target: { by: 'tag', tag: 'foe' }, phase: 'telegraph' }, condition: { name: 'killed', op: '==', value: 0 }, then: [{ type: 'destroy', target: { by: 'id', id: 'hero' } }, { type: 'setVariable', name: 'killed', op: 'set', amount: 1 }] }];
    const r = await play(duel({ heroes, attackers: [attack({ reach: 1000 })], rules, variables: ['killed'] }), 240);
    check('(regression) target destroyed during the warning: that attack is cancelled, the next one warns afresh', r.totals.cancelled >= 1 && r.vars.n_telegraph >= 2 && r.vars.n_active === r.vars.n_telegraph - 1, { vars: r.vars, totals: r.totals });
  }
  {
    // The target is hidden during the warning: cancelled; while hidden, nothing strikes; shown again, attacks resume.
    const rules = [
      { id: 'hide', when: { type: 'attackPhase', target: { by: 'tag', tag: 'foe' }, phase: 'telegraph' }, condition: { name: 'hidden', op: '==', value: 0 }, then: [{ type: 'hide', target: { by: 'id', id: 'hero' } }, { type: 'setVariable', name: 'hidden', op: 'set', amount: 1 }] },
      { id: 'back', when: { type: 'after', seconds: 2 }, condition: null, then: [{ type: 'show', target: { by: 'id', id: 'hero' } }, { type: 'setVariable', name: 'hidden', op: 'set', amount: 2 }] },
      { id: 'struckHidden', when: { type: 'attackPhase', target: { by: 'tag', tag: 'foe' }, phase: 'active' }, condition: { name: 'hidden', op: '==', value: 1 }, then: [{ type: 'setVariable', name: 'bad', op: 'add', amount: 1 }] },
    ];
    const r = await play(duel({ rules, variables: ['hidden', 'bad'] }), 240);
    check('(regression) target hidden during the warning: cancelled, no strike while hidden, attacks resume when shown', r.vars.bad === 0 && r.totals.cancelled >= 1 && r.vars.n_active >= 1, { vars: r.vars, totals: r.totals });
  }
  {
    // An attacker hidden while it holds the only slot: the slot is freed for the others at once; shown again it
    // starts from the beginning, not mid-warning.
    const attackers = [attack(), attack(), attack()];
    const rules = [
      { id: 'hideOne', when: { type: 'attackPhase', target: { by: 'id', id: 'gunner0' }, phase: 'telegraph' }, condition: { name: 'gone', op: '==', value: 0 }, then: [{ type: 'hide', target: { by: 'id', id: 'gunner0' } }, { type: 'setVariable', name: 'gone', op: 'set', amount: 1 }] },
      { id: 'showOne', when: { type: 'after', seconds: 3 }, condition: null, then: [{ type: 'show', target: { by: 'id', id: 'gunner0' } }] },
    ];
    const seen = [];
    const r = await play(duel({ attackers, rules, slots: { ranged: 1 }, variables: ['gone'] }), 270, { every: 6, look: (o, f) => { const g = o.entities.find((e) => e.definition === 'gunner0'); if (g?.visible && f > 180 && f < 200) seen.push(g.attack?.phase); } });
    check('(regression) attacker hidden holding a slot: the others keep attacking, never more than the slot', r.totals.mostAtOnce <= 1 && r.vars.n_active >= 2, { vars: r.vars, totals: r.totals });
    check('(regression) shown again, it starts afresh (no stale warning or strike)', seen.length > 0 && !['telegraph', 'active', 'recover', 'prepare'].includes(seen[0]), seen);
  }
  {
    // Its attack switched off by a state (onlyIn) while holding a slot: slot freed, "attacking" back to 0.
    const attackers = [{ ...attack(), onlyIn: [0] }, attack(), attack()];
    const rules = [
      { id: 'off', when: { type: 'attackPhase', target: { by: 'id', id: 'gunner0' }, phase: 'active' }, condition: null, then: [{ type: 'setValue', target: { by: 'id', id: 'gunner0' }, name: 'state', op: 'set', amount: 1 }] },
      { id: 'stuck', when: { type: 'every', seconds: 0.1 }, condition: { name: 'attacking', op: '==', value: 1, of: { by: 'id', id: 'gunner0' } }, also: [{ of: { by: 'id', id: 'gunner0' }, name: 'state', op: '==', value: 1 }], then: [{ type: 'setVariable', name: 'stuck', op: 'add', amount: 1 }] },
    ];
    const r = await play(duel({ attackers, rules, slots: { ranged: 1 }, variables: ['stuck'] }), 300);
    check('(regression) attack switched off by a state while striking: slot freed for the others, "attacking" not left at 1', r.vars.stuck === 0 && r.vars.n_active >= 3 && r.totals.mostAtOnce <= 1, { vars: r.vars, totals: r.totals });
  }
  {
    // A target out of reach that it cannot get to (it does not move): the slot is given back after 3 s, so two such
    // attackers take turns holding it, and no warning is ever given.
    const attackers = [attack({ reach: 30, waitAt: 1200 }), attack({ reach: 30, waitAt: 1200 })];
    const r = await play(duel({ attackers, slots: { ranged: 1 } }), 600, { every: 60 });
    check('unreachable target: the slot is released and passed on, no warning without reach', r.vars.n_engage >= 2 && r.vars.n_telegraph === 0, r.vars);
  }
  {
    // Two targets: slots are per target. Melee 1 each → at most 2 at once across both.
    const heroes = [hero(1100, 300), box('hero2', 1064, 1064, 72, 72, { tags: ['hero'], color: '#4fc3f7' })];
    const attackers = [0, 1, 2, 3].map(() => attack({ slot: 'melee' }));
    const r = await play(duel({ heroes, attackers, slots: { melee: 1 } }), 300);
    check('two targets: never more than one attacker per target (slots are per target)', r.totals.mostAtOnce <= 2 && r.vars.n_active >= 2, { vars: r.vars, totals: r.totals });
  }
  {
    // Kinds together with `total`: melee 2 and ranged 2, but total 2 on one target.
    const attackers = [0, 1, 2].map(() => attack({ slot: 'melee' })).concat([0, 1, 2].map(() => attack()));
    const r = await play(duel({ attackers, slots: { melee: 2, ranged: 2, total: 2 } }), 300);
    check('kinds and total: never more than total at once on one target', r.totals.mostAtOnce <= 2 && r.vars.n_active >= 4, { vars: r.vars, totals: r.totals });
  }
  {
    // Priority: a priority-5 attacker gets the slot first whenever it asks; equal ones share by waiting time; with a
    // cooldown, lower ones still get turns (priority orders, it does not starve while the high one rests).
    const attackers = [attack({ priority: 5 }), attack(), attack(), attack()];
    const turns = {};
    const r = await play(duel({ attackers, slots: { ranged: 1 } }), 1200, { every: 60, look: (o) => { for (const e of o.entities) if (e.attack) turns[e.definition] = e.attack.turns; } });
    const low = ['gunner1', 'gunner2', 'gunner3'].map((g) => turns[g] ?? 0);
    check('priority: the high-priority attacker has the most turns, and every other still has turns', (turns.gunner0 ?? 0) >= Math.max(...low) && Math.min(...low) >= 1, turns);
    check('contention over 20 s: never more than the slot', r.totals.mostAtOnce <= 1, r.totals);
  }
  {
    // Optional phases at 0 (prepare, recover, cooldown): the cycle still runs, the warning keeps its full length.
    const r = await play(duel({ attackers: [attack({ prepare: 0, recover: 0, cooldown: 0 })] }), 240);
    check('zero-length optional phases: the cycle runs and the warning is never shortened', r.vars.n_active >= 3 && r.totals.shortestWarning >= 0.6 - 1e-6, { vars: r.vars, totals: r.totals });
  }
  {
    // Low frame rate (15 fps lab clock): warnings are never shorter than set (a phase ends on the first frame after).
    const r = await play(duel({ attackers: [attack({ telegraph: 0.5 })] }), 120, { every: 15, options: { fps: 15 } });
    check('15 fps: the warning is never shorter than its 0.5 s', r.vars.n_telegraph >= 1 && r.totals.shortestWarning >= 0.5 - 1e-6, { vars: r.vars, totals: r.totals });
  }
  {
    // Scene transitions back and forth: no stale slots or states, no errors, never more than the slot.
    const p = duel({ attackers: [attack(), attack(), attack()], slots: { ranged: 1 } });
    const other = JSON.parse(JSON.stringify(p.scenes[0]));
    other.id = 't';
    other.name = 't';
    other.rules.push({ id: 'back', when: { type: 'after', seconds: 0.7 }, condition: null, then: [{ type: 'goToScene', scene: 's' }] });
    p.scenes[0].rules.push({ id: 'away', when: { type: 'after', seconds: 1.3 }, condition: null, then: [{ type: 'goToScene', scene: 't' }] });
    p.scenes.push(other);
    const r = await play(p, 360);
    check('scene transitions: no errors, never more than the slot, attacks continue', (r.o.errors ?? []).length === 0 && r.totals.mostAtOnce <= 1 && r.vars.n_active >= 2, { vars: r.vars, totals: r.totals, errors: r.o.errors });
  }

  // ── Crowd: a pile (what ifNoRoom "anyway" can make at worst) next to a wall ────────────────────────────────────
  {
    const wall = box('wall', 0, 0, 260, W, { tags: ['wall'], color: '#546e7a' });
    const objects = [hero(1100, 700), wall];
    for (let i = 0; i < 20; i++) objects.push(box(`f${i}`, 262, 400, 64, 64, { tags: ['foe'], behaviors: [{ type: 'body', gravity: false, solidTag: 'wall', bounce: 0, edges: 'none', oneWay: false }, { type: 'chase', targetTag: 'hero', speed: 120, space: 16, avoidTag: 'wall' }] }));
    const session = await start(project('Pile', { width: W, height: W, objects }));
    await observe(session, 1);
    let fastest = 0;
    let open = null;
    let inWall = 0;
    for (let f = 2; f <= 90; f += 2) {
      await advance(session, 2);
      const o = await observe(session, 32);
      fastest = Math.max(fastest, o.encounter.moving);
      if (open === null && o.encounter.overlapping.now === 0) open = f;
      inWall += o.entities.filter((e) => e.tags.includes('foe') && e.x < 260 - 1).length;
    }
    await close(session);
    check('a pile of 20 on one spot opens within a second, without bursting apart (mean under 2 000 px/s)', open !== null && open <= 60 && fastest < 2000, { open, fastest });
    check('opening a pile never pushes anyone into the wall', inWall === 0, inWall);
  }

  // ── Authoring: set_encounter (encounterProfile) is explicit and repeatable ─────────────────────────────────────
  {
    const game = project('Authoring', {
      width: W, height: W, attackSlots: { boss: 1 },
      objects: [
        hero(700, 1200),
        box('portal', 700, 200, 40, 40, { tags: ['portal'] }),
        box('maker', 700, 300, 10, 10, { behaviors: [{ type: 'spawner', prefabs: ['bat'], minInterval: 1, maxInterval: 2, spreadX: 100, spreadY: 100, everyDistance: 0, apart: 40, maxAlive: 9 }] }),
        box('pet', 600, 600, 40, 40, { tags: ['bat'], behaviors: [freeBody(), { type: 'chase', targetTag: 'ball', speed: 100 }, { type: 'attack', targetTag: 'ball', reach: 30, telegraph: 0.1, active: 0.2, cooldown: 1 }] }),
      ],
      prefabs: [box('bat', 0, 0, 40, 40, { tags: ['bat'], behaviors: [freeBody(), { type: 'chase', targetTag: 'hero', speed: 100 }, { type: 'attack', targetTag: 'hero', reach: 30, slot: 'melee', telegraph: 0.3, active: 0.2, cooldown: 1 }, { type: 'rotate', speed: 90 }] })],
    });
    const one = await engine.agent('encounterProfile', game, 'fair', 'bat', 'hero');
    const s = one.project.scenes[0];
    const spawner = s.objects.find((o) => o.id === 'maker').behaviors[0];
    const bat = s.prefabs[0].behaviors;
    const pet = s.objects.find((o) => o.id === 'pet').behaviors;
    check('(regression) set_encounter reports a custom spawn value it replaces (apart 40 → 24) and keeps the rest (maxAlive 9)', spawner.apart === 24 && spawner.maxAlive === 9 && one.changes.some((c) => /apart.*40.*24|was.*40/.test(c)), one.changes);
    check('(regression) set_encounter keeps the scene\'s own attack slot kinds (boss: 1) beside the profile\'s', s.attackSlots.boss === 1 && s.attackSlots.melee === 2, s.attackSlots);
    check('(regression) set_encounter leaves attacks on other targets alone (a pet attacking a ball keeps its 0.1 s warning)', pet[2].telegraph === 0.1 && pet[1].space === undefined, pet);
    check('set_encounter keeps unrelated behaviors and their order', bat.map((b) => b.type).join() === 'body,chase,attack,rotate' && bat[2].telegraph === 0.6, bat);
    const two = await engine.agent('encounterProfile', one.project, 'fair', 'bat', 'hero');
    check('(regression) set_encounter applied twice changes nothing the second time, and says so', JSON.stringify(two.project) === JSON.stringify(one.project) && two.changes.length === 1 && /nothing to change/.test(two.changes[0]), two.changes);
    const bad = await engine.agent('encounterProfile', game, 'brutal', 'bat', 'hero').catch((e) => ({ error: String(e.message ?? e) }));
    check('an unknown profile is refused with the list of profiles', /gentle, fair, intense/.test(JSON.stringify(bad)), bad);
  }
} finally {
  await engine.close();
}
console.log(`encounter lifecycle smoke: ${passed} checks passed${failed ? `, ${failed} FAILED` : ''}`);
if (failed) process.exitCode = 1;
