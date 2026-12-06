// Encounters (milestone 2, increment B): spawning rules, size-aware spacing, attack turns and warnings, measured in
// the official playtest lab with small games made only of official blocks (scripts/benchmarks/encounter-fixtures.mjs).
// Also: old games move exactly as they did before increment B (positions hashed in the engine before it, 44670fb).
//
//   npm run build && node scripts/encounter.smoke.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Engine, blankGame } from './gametools.mjs';
import { arena, box, compatibility, freeBody, melee, obstacles, project, ranged, spawning } from './benchmarks/encounter-fixtures.mjs';

let passed = 0;
const check = (name, value, detail) => {
  assert.ok(value, `${name}${detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`);
  passed++;
  console.log(`PASS ${name}`);
};

const engine = new Engine();
const start = async (p) => (await engine.startPlaytest(p)).session;
const advance = (session, frames, inputs = []) => engine.playtest('advance', { session, frames, inputs });
const observe = async (session, limit = 32, entityIds) => (await engine.playtest('observe', { session, limit, ...(entityIds ? { entityIds } : {}) })).observation;
const close = (session) => engine.playtest('close', { session });
// The gap between two boxes, edge to edge (corner to corner when apart on both axes); negative when they overlap.
const gapOf = (a, b) => {
  const gx = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width));
  const gy = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height));
  return gx > 0 && gy > 0 ? Math.hypot(gx, gy) : Math.max(gx, gy);
};

try {
  // ── Backward compatibility ──────────────────────────────────────────────────────────────────────────────
  // Hashes of every object's position every 10 frames for 600 frames, recorded with the engine before increment B
  // (main at 44670fb) by the same procedure. A change here means old games move differently: not allowed.
  const BEFORE_B = { arenaOld: 'c671c74cce553602', arenaNone: 'a6a64a0e7c9b97c4', walls: 'cb982ac8ff3ae627', spawns: '1da55cd4718eaa99', meleeOld: '2adae5eb2602e441' };
  for (const [name, p] of Object.entries(compatibility())) {
    const session = await start(p);
    const h = createHash('sha256');
    for (let i = 0; i < 60; i++) {
      const o = await observe(session);
      h.update(JSON.stringify(o.entities.map((e) => [e.definition, Math.round(e.x * 1000), Math.round(e.y * 1000)])));
      await advance(session, 10);
    }
    await close(session);
    const got = h.digest('hex').slice(0, 16);
    check(`old game "${name}" moves exactly as before increment B`, got === BEFORE_B[name], { got, want: BEFORE_B[name] });
  }

  // ── B2: size-aware spacing ──────────────────────────────────────────────────────────────────────────────
  for (const n of [25, 100]) {
    const run = async (mode) => {
      const session = await start(arena(n, mode));
      await advance(session, 720);
      await observe(session, 1);
      await advance(session, 240);
      const o = await observe(session, 1);
      await close(session);
      return o;
    };
    const old = await run('old');
    const now = await run('space');
    check(`arena ${n}: the old centre-to-centre spread leaves chasers on top of each other (the baseline)`, old.encounter.overlapping.mean > n, old.encounter.overlapping);
    check(`arena ${n}: with "space", no two chasers of mixed sizes are on top of each other`, now.encounter.overlapping.max === 0 && now.encounter.worstOverlap < 0.25, { overlapping: now.encounter.overlapping, worst: now.encounter.worstOverlap });
    check(`arena ${n}: a settled crowd with "space" does not shake (mean speed under 15 px/s)`, now.encounter.moving < 15, now.encounter.moving);
    check(`arena ${n}: chasers still reach the player`, now.encounter.pressing.now >= 4, now.encounter.pressing);
    check(`arena ${n}: no errors`, (now.errors ?? []).length === 0, now.errors);
  }
  {
    // A boss among the swarm: kept aside by the crowd grid (far larger than the rest), it still keeps its room.
    const p = arena(60, 'space');
    for (let b = 0; b < 2; b++) p.scenes[0].objects.push(box(`boss${b}`, 200 + b * 1000, 200, 360, 300, { tags: ['foe'], color: '#ef5350', behaviors: [freeBody(), { type: 'chase', targetTag: 'hero', speed: 60, space: 16 }] }));
    const session = await start(p);
    await advance(session, 720);
    await observe(session, 1);
    await advance(session, 240);
    const o = await observe(session, 1);
    await close(session);
    check('a boss among the swarm: nothing ends up on top of it, or of each other', o.encounter.overlapping.max === 0 && o.encounter.worstOverlap < 0.25, { overlapping: o.encounter.overlapping, worst: o.encounter.worstOverlap });
  }
  {
    // A 200 px gap: the old grid path finding (cell = the object's size, from the world's corner) cannot see a 140 px
    // gap for the 104 px chasers at all, before increment B as now (see the B report, path finding).
    const session = await start(obstacles(12, 'space', 200));
    await advance(session, 1500);
    const o = await observe(session, 32);
    await close(session);
    const walls = o.entities.filter((e) => e.tags.includes('wall'));
    const foes = o.entities.filter((e) => e.tags.includes('foe'));
    const inWall = foes.filter((f) => walls.some((w) => gapOf(f, w) < -2));
    check('obstacles: spacing never pushes a chaser into a wall', inWall.length === 0, inWall.map((f) => f.definition));
    check('obstacles: chasers queue through the narrow gap and reach the player', foes.filter((f) => f.y > 680).length >= 10, foes.map((f) => Math.round(f.y)));
    check('obstacles: no two chasers on top of each other at the gap', o.encounter.overlapping.max <= 1, o.encounter.overlapping);
  }

  // ── B1: spawning rules ──────────────────────────────────────────────────────────────────────────────────
  {
    const session = await start(spawning(true));
    await observe(session, 1);
    await advance(session, 600);
    const o = await observe(session, 32);
    await close(session);
    const hero = o.entities.find((e) => e.definition === 'hero');
    const wall = o.entities.find((e) => e.definition === 'wall');
    const foes = o.entities.filter((e) => e.definition === 'foe');
    const s = o.encounter.spawns;
    check('spawn rules: never more alive than maxAlive (12)', foes.length <= 12 && foes.length >= 8, foes.length);
    check('spawn rules: none within minDistance (220 px) of the player', foes.every((f) => gapOf(f, hero) >= 220 - 0.01), foes.map((f) => Math.round(gapOf(f, hero))));
    check('spawn rules: none on the wall (clearOf)', foes.every((f) => gapOf(f, wall) >= 0));
    check('spawn rules: kept apart (24 px, edge to edge)', foes.every((a, i) => foes.every((b, j) => i === j || gapOf(a, b) >= 24 - 0.01)));
    check('spawn rules: refusals are reported with a reason ("full" once 12 are alive)', (s.refused.full ?? 0) > 0 && s.made === foes.length, s);
    check('spawn rules: tries are bounded (at most 12 per spawn)', s.tries <= 12 * (s.made + Object.values(s.refused).reduce((a, b) => a + b, 0)), s);
  }
  {
    const session = await start(spawning(false));
    await advance(session, 600);
    const o = await observe(session, 1, ['foe']);
    await close(session);
    check('without rules, a spawner makes as it always did (no cap, no refusals)', o.entityCount >= 30 && o.encounter.spawns.made === 0, o.encounter.spawns);
  }
  {
    // Impossible: farther from the player than the scene allows. Each attempt is bounded, nothing is made, no stall.
    const p = spawning(true);
    Object.assign(p.scenes[0].objects.find((o) => o.id === 'maker').behaviors[0], { minDistance: 100000, maxAlive: undefined, tries: 50 });
    const session = await start(p);
    await observe(session, 1);
    const t0 = Date.now();
    await advance(session, 600);
    const took = Date.now() - t0;
    const o = await observe(session, 32);
    await close(session);
    check('an impossible spawn rule makes nothing and says why ("near")', o.entities.every((e) => e.definition !== 'foe') && (o.encounter.spawns.refused.near ?? 0) >= 30, o.encounter.spawns);
    check('an impossible spawn rule does not stall the game (600 frames well under 10 s)', took < 10000, took);
  }
  {
    // The spawn action: a place inside the view, kept away from the player, with ifNoRoom "anyway" as the fallback.
    const p = project('Spawn action rules', {
      width: 720, height: 1280,
      objects: [box('hero', 300, 600, 120, 120, { tags: ['hero'] })],
      prefabs: [box('foe', 0, 0, 60, 60, { tags: ['foe'] })],
      rules: [
        { id: 'make', when: { type: 'every', seconds: 0.1 }, condition: null, then: [{ type: 'spawn', prefab: 'foe', at: 'inView', margin: 20, awayFrom: 'hero', minDistance: 150, apart: 10, maxAlive: 15 }] },
        { id: 'crowd', when: { type: 'every', seconds: 0.5 }, condition: null, then: [{ type: 'spawn', prefab: 'foe', at: { by: 'id', id: 'hero' }, awayFrom: 'hero', minDistance: 9000, ifNoRoom: 'anyway', tries: 3, countTags: ['nothing'], maxAlive: 1 }] },
      ],
    });
    const session = await start(p);
    await advance(session, 240);
    const o = await observe(session, 32);
    await close(session);
    const hero = o.entities.find((e) => e.definition === 'hero');
    const foes = o.entities.filter((e) => e.definition === 'foe');
    const inView = foes.filter((f) => f.x >= 20 - 0.01 && f.y >= 20 - 0.01 && f.x + f.width <= 700 + 0.01 && f.y + f.height <= 1260 + 0.01);
    check('spawn at "inView" with a margin puts objects inside the view', inView.length >= 12, foes.length);
    check('spawn action keeps away from the player except where ifNoRoom says "anyway"', foes.filter((f) => gapOf(f, hero) < 150).length >= 1 && foes.filter((f) => gapOf(f, hero) >= 150).length >= 12);
  }

  // ── B3/B4: attack turns and warnings ────────────────────────────────────────────────────────────────────
  {
    const session = await start(melee(10, 'slots', 2));
    await observe(session, 1);
    let mostAtOnce = 0;
    let started = 0;
    let shortest = Infinity;
    let waitedFar = true;
    const waitGaps = [];
    let o;
    for (let i = 0; i < 40; i++) {
      await advance(session, 45);
      o = await observe(session, 32);
      mostAtOnce = Math.max(mostAtOnce, o.encounter.attacks.mostAtOnce);
      started += o.encounter.attacks.started;
      if (o.encounter.attacks.shortestWarning !== null) shortest = Math.min(shortest, o.encounter.attacks.shortestWarning);
      const hero = o.entities.find((e) => e.definition === 'hero');
      // Waiting for a first turn, they hold back near waitAt (150 px); one that has just struck backs off from there.
      for (const e of o.entities) if (e.attack?.phase === 'wait' && e.attack.turns === 0 && gapOf(e, hero) < 90) waitedFar = false;
      const waiting = o.entities.filter((e) => e.attack?.phase === 'wait');
      if (waiting.length >= 4) waitGaps.push(waiting.reduce((a, e) => a + gapOf(e, hero), 0) / waiting.length);
      const holding = o.entities.filter((e) => e.attack?.slot).length;
      if (holding > 2) throw new Error(`more than 2 slots held: ${holding}`);
    }
    const turns = o.entities.filter((e) => e.attack).map((e) => e.attack.turns);
    check('attack slots: never more than 2 attack the player at once (attackSlots.melee 2)', mostAtOnce >= 1 && mostAtOnce <= 2, mostAtOnce);
    check('attack slots: attacks happen', started >= 10, started);
    check('telegraph: every attack warned for its full 0.6 s', shortest >= 0.6 - 1 / 60 - 1e-6, shortest);
    check('fairness: every one of the 10 had a turn in 30 s', turns.length === 10 && Math.min(...turns) >= 1, turns);
    check('fairness: turns are shared evenly (most minus fewest at most 2)', Math.max(...turns) - Math.min(...turns) <= 2, turns);
    check('waiting enemies keep their distance instead of crowding the player', waitedFar && waitGaps.length > 10 && Math.min(...waitGaps) >= 80, waitGaps.map(Math.round));
    await close(session);
  }
  {
    // Telegraph timing, exact: one attacker, 0.1 s prepare, 0.6 s telegraph, 0.25 s active, 0.5 s recover.
    const p = melee(1, 'slots', 1);
    // Starting 100 px from the player, so the whole cycle fits the lab's 128 observations.
    const [heroObj, brute] = p.scenes[0].objects;
    Object.assign(brute, { x: heroObj.x + heroObj.width + 100, y: heroObj.y });
    // Each phase counted by the attackPhase trigger, so a phase shorter than an observation step is still seen.
    const PH = ['wait', 'engage', 'prepare', 'telegraph', 'active', 'recover', 'cooldown'];
    p.variables.push(...PH.map((ph) => ({ name: `n_${ph}`, initial: 0, saved: false })));
    p.scenes[0].rules = PH.map((ph) => ({ id: `count_${ph}`, when: { type: 'attackPhase', target: { by: 'tag', tag: 'foe' }, phase: ph }, condition: null, then: [{ type: 'setVariable', name: `n_${ph}`, op: 'add', amount: 1 }] }));
    const session = await start(p);
    const phases = [];
    let last = null;
    // Coarse steps until the slot is granted (the lab allows 128 observations a session), then frame by frame.
    for (let f = 0; f < 60 && !phases.some(([ph]) => ph === 'prepare'); f++) {
      await advance(session, 2);
      const o = await observe(session, 4);
      const a = o.entities.find((e) => e.attack)?.attack;
      if (a && a.phase !== last) phases.push([a.phase, o.frame]);
      last = a?.phase;
    }
    for (let f = 0; f < 100; f++) {
      await advance(session, 1);
      const o = await observe(session, 4);
      const a = o.entities.find((e) => e.attack)?.attack;
      if (a && a.phase !== last) phases.push([a.phase, o.frame]);
      last = a?.phase;
      if (phases.filter(([ph]) => ph === 'cooldown').length) break;
    }
    const counted = (await engine.playtest('observe', { session, limit: 1, variables: PH.map((ph) => `n_${ph}`) })).observation.variables;
    await close(session);
    const at = (ph) => phases.find(([x]) => x === ph)?.[1];
    const frames = (a, b) => at(b) - at(a);
    check('lifecycle: approach → wait → engage → prepare → telegraph → active → recover → cooldown', PH.every((ph) => counted[`n_${ph}`] === 1) && PH.slice(2).every((ph) => at(ph) !== undefined), { counted, phases });
    check('lifecycle: telegraph lasts 0.6 s (36 frames ±1)', Math.abs(frames('telegraph', 'active') - 36) <= 1, phases);
    check('lifecycle: active lasts 0.25 s (15 frames ±1)', Math.abs(frames('active', 'recover') - 15) <= 1, phases);
    check('lifecycle: recover lasts 0.5 s (30 frames ±1)', Math.abs(frames('recover', 'cooldown') - 30) <= 1, phases);
  }
  {
    // Destroyed while holding a slot: the slot goes to the next in line.
    const p = melee(4, 'slots', 1);
    p.scenes[0].rules = [{ id: 'kill', when: { type: 'attackPhase', target: { by: 'tag', tag: 'foe' }, phase: 'telegraph' }, condition: null, then: [{ type: 'destroy', target: 'first' }] }];
    const session = await start(p);
    await advance(session, 900);
    const o = await observe(session, 32);
    await close(session);
    const left = o.entities.filter((e) => e.tags.includes('foe'));
    check('destroyed while holding a slot: the slot is freed and the others get their turns', left.length <= 1, left.map((e) => e.attack));
  }
  {
    // Ranged: they keep their distance, fire on "active" through a rule, one at a time.
    const session = await start(ranged(6, 1));
    await observe(session, 1);
    let most = 0;
    let shots = 0;
    let o;
    for (let i = 0; i < 20; i++) {
      await advance(session, 30);
      o = await observe(session, 32);
      most = Math.max(most, o.encounter.attacks.mostAtOnce);
      shots = Math.max(shots, o.entities.filter((e) => e.definition === 'shot').length);
    }
    await close(session);
    const hero = o.entities.find((e) => e.definition === 'hero');
    const gunners = o.entities.filter((e) => e.tags.includes('gunner'));
    check('ranged: shooters keep their distance (chase stopAt)', gunners.every((g) => gapOf(g, hero) > 180), gunners.map((g) => Math.round(gapOf(g, hero))));
    check('ranged: one shooter at a time (attackSlots.ranged 1)', most === 1, most);
    check('ranged: the attackPhase trigger drives the game\'s own action (a shot)', shots >= 1, shots);
  }
  {
    // Line of sight (attack wallTag): a shooter does not warn or fire through a wall; without the setting it does; once
    // the wall is gone it does.
    const sight = (wallTag, wallGoesAt) => project('Sight', {
      width: 1400, height: 1400,
      objects: [
        box('hero', 900, 660, 72, 72, { tags: ['hero'], color: '#4fc3f7' }),
        box('wall', 560, 460, 40, 480, { tags: ['wall'], color: '#546e7a' }),
        box('gunner', 300, 668, 56, 56, { tags: ['gunner'], color: '#ab47bc', behaviors: [freeBody(), { type: 'attack', targetTag: 'hero', reach: 700, slot: 'ranged', telegraph: 0.4, active: 0.1, cooldown: 0.5, warnColor: '#ffffff', ...(wallTag ? { wallTag } : {}) }] }),
      ],
      rules: wallGoesAt ? [{ id: 'open', when: { type: 'after', seconds: wallGoesAt }, condition: null, then: [{ type: 'destroy', target: { by: 'id', id: 'wall' } }] }] : [],
    });
    const started = async (p, frames) => {
      const session = await start(p);
      await observe(session, 1);
      await advance(session, frames);
      const o = await observe(session, 4);
      await close(session);
      return o.encounter.attacks.started;
    };
    const blind = await started(sight('wall'), 300);
    const ignores = await started(sight(''), 300);
    const opened = await started(sight('wall', 2), 300);
    check('line of sight: with wallTag a shooter behind a wall never starts an attack', blind === 0, blind);
    check('line of sight: without wallTag the same shooter attacks through it (old behavior kept)', ignores >= 1, ignores);
    check('line of sight: once the wall is gone, it attacks', opened >= 1, opened);
  }
  {
    // Scene restart: turns start afresh, nothing held from before.
    const p = melee(6, 'slots', 2);
    p.scenes[0].rules = [{ id: 'again', when: { type: 'every', seconds: 3 }, condition: null, then: [{ type: 'restartScene' }] }];
    const session = await start(p);
    await advance(session, 1000);
    const o = await observe(session, 32);
    await close(session);
    check('scene restart clears attack slots (no slot held by a gone object blocks the new scene)', o.entities.filter((e) => e.attack?.slot).length <= 2 && (o.errors ?? []).length === 0);
  }

  // ── Validation ──────────────────────────────────────────────────────────────────────────────────────────
  {
    const bad = melee(2, 'slots', 2);
    bad.scenes[0].attackSlots = { melee: 0 };
    await assert.rejects(engine.startPlaytest(bad), /attackSlots "melee" must be a whole number/);
    const bad2 = spawning(true);
    bad2.scenes[0].objects.find((o) => o.id === 'maker').behaviors[0].tries = 500;
    await assert.rejects(engine.startPlaytest(bad2), /"tries" must be a whole number from 1 to 50/);
    const bad3 = melee(2, 'slots', 2);
    bad3.scenes[0].objects[1].behaviors[2].active = 0;
    await assert.rejects(engine.startPlaytest(bad3), /"active" must be above 0/);
    check('validation: impossible encounter settings are refused with a fix', true);
    const fine = blankGame('ok');
    fine.scenes[0].objects.push(box('x', 0, 0, 10, 10, { behaviors: [freeBody()] }));
    check('validation: a game without encounter settings is unaffected', ((await engine.agent('check', fine)).problems ?? []).length === 0);
  }
} finally {
  await engine.close();
}
console.log(`encounter smoke: ${passed} checks passed`);
