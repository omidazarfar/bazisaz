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
    const makers = Array.from({ length: 6 }, (_, i) => box(`maker${i}`, 700, 500, 10, 10, { behaviors: [spawner({ maxNearby: 2, nearbyRadius: 600 })] }));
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
} finally {
  await engine.close();
}
console.log(`encounter lifecycle smoke: ${passed} checks passed${failed ? `, ${failed} FAILED` : ''}`);
if (failed) process.exitCode = 1;
