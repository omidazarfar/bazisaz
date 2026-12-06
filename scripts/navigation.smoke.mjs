// Size-aware navigation (milestone 2, increment B2: `chase.fit`), measured in the official playtest lab with games
// made only of official blocks. Scenarios A–K of the B2 brief; each check says what it guards.
//
//   npm run build && node scripts/navigation.smoke.mjs
//
// Success means the object actually got through (its box is past the wall), never merely that a path exists. Every
// scenario also checks that no navigating box ever went into a wall (more than 2 px, the grid's edge tolerance).
import assert from 'node:assert/strict';
import { Engine } from './gametools.mjs';
import { box, project } from './benchmarks/encounter-fixtures.mjs';

let passed = 0;
let failed = 0;
const soft = process.env.SOFT === '1';
const only = process.env.ONLY;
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
const scenario = (letter) => !only || only.split(',').includes(letter);

const engine = new Engine();
const solid = { type: 'body', gravity: false, solidTag: 'wall', bounce: 0, edges: 'stop', oneWay: false };
const wall = (id, x, y, w, h, extra = {}) => box(id, x, y, w, h, { tags: ['wall'], color: '#455a64', ...extra });
const hero = (x, y, extra = {}) => box('hero', x - 36, y - 36, 72, 72, { tags: ['hero'], color: '#4fc3f7', ...extra });
const chaser = (id, x, y, w, h, extra = {}, chaseExtra = {}) =>
  box(id, Math.round(x - w / 2), Math.round(y - h / 2), w, h, { tags: ['foe'], color: '#ef5350', behaviors: [solid, { type: 'chase', targetTag: 'hero', speed: 220, avoidTag: 'wall', fit: true, ...chaseExtra }], ...extra });
/** How far one box is inside another (0 when apart). */
const depth = (a, b) => Math.max(0, Math.min(Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x), Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)));

/** Plays a project, reading every `every` frames; tracks the worst wall penetration of the foes. */
async function run(p, frames, { every: wanted = 10, look } = {}) {
  // The lab keeps at most 128 observations a session.
  const every = Math.max(wanted, Math.ceil(frames / 120));
  const { session } = await engine.startPlaytest(p);
  let worstWall = 0;
  let o;
  const reads = [];
  for (let f = 0; f < frames; f += every) {
    await engine.playtest('advance', { session, frames: every });
    o = (await engine.playtest('observe', { session, limit: 32 })).observation;
    const walls = o.entities.filter((e) => e.tags.includes('wall') && e.visible);
    const foes = o.entities.filter((e) => e.tags.includes('foe'));
    for (const e of foes) for (const w of walls) worstWall = Math.max(worstWall, depth(e, w));
    reads.push({ frame: f + every, foes, o });
    look?.(o, f + every);
  }
  await engine.playtest('close', { session });
  return { reads, last: o, worstWall: Math.round(worstWall * 10) / 10, errors: o.errors ?? [] };
}
const foe = (o, id) => o.entities.find((e) => e.definition === id);

/** A wall across the world at y 640..700 with one gap at x gx of width `gap`. */
const gapWall = (gx, gap) => [wall('wl', 0, 640, gx, 60), wall('wr', gx + gap, 640, 2000 - gx - gap, 60)];
const gapWorld = (name, gx, gap, objects) => project(name, { width: 2000, height: 1400, objects: [hero(1000, 1236), ...gapWall(gx, gap), ...objects] });

try {
  // ── A, B, C: one gap, seven offsets against the grid ─────────────────────────────────────────────────────────
  for (const [letter, gap, size, passes] of [['A', 260, 210, true], ['B', 140, 210, false], ['C', 120, 72, true]]) {
    if (!scenario(letter)) continue;
    const results = [];
    let worst = 0;
    const reasons = new Set();
    for (let k = 0; k < 7; k++) {
      const gx = 700 + k * 30 + (k % 2) * 3; // 7 offsets, every residue class of the 16 px grid touched
      const r = await run(gapWorld(`${letter}${k}`, gx, gap, [chaser('big', 1000, 255, size, size)]), 720, { every: 30 });
      const b = foe(r.last, 'big');
      results.push(Math.round(b.y));
      worst = Math.max(worst, r.worstWall);
      if (b.nav?.reason) reasons.add(b.nav.reason);
    }
    if (passes) check(`${letter}: a ${size} px enemy gets through a ${gap} px gap at all 7 offsets (box fully past the wall)`, results.every((y) => y > 700), results);
    else {
      check(`${letter}: a ${size} px enemy never gets through a ${gap} px gap (7 offsets)`, results.every((y) => y + size <= 642), results);
      check(`${letter}: the lab says why ("too big for the way")`, reasons.has('too big for the way'), [...reasons]);
    }
    check(`${letter}: never pushed into the wall`, worst <= 2, worst);
  }

  // ── D: mixed sizes, one target: small through the narrow gap, big round by the wide one ──────────────────────
  if (scenario('D')) {
    const objects = [hero(1000, 1236), wall('w1', 0, 640, 950, 60), wall('w2', 1050, 640, 600, 60), wall('w3', 1950, 640, 50, 60)];
    // Narrow gap x 950..1050 (100 px) straight ahead; wide gap x 1650..1950 (300 px) to the side.
    objects.push(chaser('small', 1000, 300, 48, 48), chaser('big', 1000, 300 - 0, 180, 180, { y: 60 }));
    const crossing = {};
    const r = await run(project('D', { width: 2000, height: 1400, objects }), 900, {
      every: 5,
      look: (o) => {
        for (const id of ['small', 'big']) {
          const e = foe(o, id);
          const cy = e.y + e.height / 2;
          if (cy > 640 && cy < 700 && crossing[id] === undefined) crossing[id] = Math.round(e.x + e.width / 2);
        }
      },
    });
    check('D: the small enemy takes the narrow gap (straight ahead)', crossing.small > 950 && crossing.small < 1050, crossing);
    check('D: the big enemy goes round by the wide gap', crossing.big > 1650 && crossing.big < 1950, crossing);
    check('D: both reach the target side; nobody pushed into a wall', foe(r.last, 'small').y > 700 && foe(r.last, 'big').y > 700 && r.worstWall <= 2, { worst: r.worstWall, small: foe(r.last, 'small').y, big: foe(r.last, 'big').y });
  }

  // ── E: rectangular enemies, gaps across and along ────────────────────────────────────────────────────────────
  if (scenario('E')) {
    // A horizontal wall with a 100 px gap: a tall thin enemy (60×240) fits going down; a wide flat one (240×60) does not.
    const across = async (w, h) => {
      const r = await run(gapWorld(`E${w}x${h}`, 950, 100, [chaser('rect', 1000, 300, w, h)]), 600, { every: 30 });
      return { y: foe(r.last, 'rect').y, h, worst: r.worstWall, reason: foe(r.last, 'rect').nav?.reason };
    };
    const tall = await across(60, 240);
    const flat = await across(240, 60);
    check('E: a 60×240 enemy passes a 100 px gap in a horizontal wall', tall.y > 700, tall);
    check('E: a 240×60 enemy does not, and says why', flat.y + flat.h <= 642 && flat.reason === 'too big for the way', flat);
    // A vertical wall (x 960..1020) with a 100 px gap at y 650..750: the flat one passes going right, the tall one not.
    const along = async (w, h) => {
      const objects = [hero(1700, 700), wall('wt', 960, 0, 60, 650), wall('wb', 960, 750, 60, 650), chaser('rect', 400, 700, w, h)];
      const r = await run(project(`E2${w}x${h}`, { width: 2000, height: 1400, objects }), 600, { every: 30 });
      return { x: foe(r.last, 'rect').x, w, worst: r.worstWall, reason: foe(r.last, 'rect').nav?.reason };
    };
    const flat2 = await along(240, 60);
    const tall2 = await along(60, 240);
    check('E: a 240×60 enemy passes a 100 px gap in a vertical wall', flat2.x > 1020, flat2);
    check('E: a 60×240 enemy does not, and says why', tall2.x + tall2.w <= 962 && tall2.reason === 'too big for the way', tall2);
    check('E: no rectangle pushed into a wall', Math.max(tall.worst, flat.worst, flat2.worst, tall2.worst) <= 2, [tall.worst, flat.worst, flat2.worst, tall2.worst]);
  }

  // ── F: a door closes during the chase, then opens again ──────────────────────────────────────────────────────
  if (scenario('F')) {
    // Two ways down: a door gap straight ahead (x 900..1100) and a far gap (x 1700..1960). The door shuts at 0.5 s.
    const objects = [hero(1000, 1236), wall('w1', 0, 640, 900, 60), wall('w2', 1100, 640, 600, 60), wall('w3', 1960, 640, 40, 60), wall('door', 900, 640, 200, 60, { visible: false, color: '#ffb300' }), chaser('big', 1000, 255, 150, 150)];
    const rules = [{ id: 'shut', when: { type: 'after', seconds: 0.5 }, condition: null, then: [{ type: 'show', target: { by: 'id', id: 'door' } }] }];
    let route = null;
    let rebuilds = 0;
    const r = await run(project('F1', { width: 2000, height: 1400, objects, rules }), 900, {
      every: 5,
      look: (o) => {
        rebuilds += o.navigation?.rebuilds ?? 0;
        const e = foe(o, 'big');
        const cy = e.y + e.height / 2;
        if (cy > 640 && cy < 700 && route === null) route = Math.round(e.x + e.width / 2);
      },
    });
    check('F: door shut mid-chase: re-routed by the far gap and arrived', route > 1700 && route < 1960 && foe(r.last, 'big').y > 700, { route, y: foe(r.last, 'big').y });
    check('F: never through the shut door (no wall penetration)', r.worstWall <= 2, r.worstWall);
    check('F: the grid was rebuilt once for the start and once for the door, no more', rebuilds === 2, rebuilds);
    // Only one way (the door): shut at 0.3 s, open again at 3 s. It waits (no pressing), then goes through.
    const objects2 = [hero(1000, 1236), wall('w1', 0, 640, 900, 60), wall('w2', 1100, 640, 900, 60), wall('door', 900, 640, 200, 60, { visible: false, color: '#ffb300' }), chaser('big', 1000, 255, 150, 150)];
    const rules2 = [
      { id: 'shut', when: { type: 'after', seconds: 0.3 }, condition: null, then: [{ type: 'show', target: { by: 'id', id: 'door' } }] },
      { id: 'open', when: { type: 'after', seconds: 3 }, condition: null, then: [{ type: 'hide', target: { by: 'id', id: 'door' } }] },
    ];
    const seen = [];
    const r2 = await run(project('F2', { width: 2000, height: 1400, objects: objects2, rules: rules2 }), 420, { every: 15, look: (o, f) => seen.push({ f, y: Math.round(foe(o, 'big').y), s: foe(o, 'big').nav?.status, why: foe(o, 'big').nav?.reason }) });
    const closed = seen.filter((s) => s.f > 60 && s.f < 175);
    check('F: while shut, it waits at the nearest reachable place and says why', closed.length > 0 && closed.every((s) => s.y + 150 <= 642 && s.why === 'target walled off'), closed.slice(-3));
    check('F: reopened, it goes through within a second', foe(r2.last, 'big').y > 700, seen.slice(-4));
    check('F: never pushed into the shut door', r2.worstWall <= 2, r2.worstWall);
    // The door slides into the gap (moveTo) instead of appearing: the same.
    const objects3 = [hero(1000, 1236), wall('w1', 0, 640, 900, 60), wall('w2', 1100, 640, 900, 60), wall('door', 900, 900, 200, 60, { color: '#ffb300' }), chaser('big', 1000, 255, 150, 150)];
    const rules3 = [{ id: 'slide', when: { type: 'after', seconds: 0.3 }, condition: null, then: [{ type: 'moveTo', target: { by: 'id', id: 'door' }, x: 900, y: 640 }] }];
    const r3 = await run(project('F3', { width: 2000, height: 1400, objects: objects3, rules: rules3 }), 300, { every: 15 });
    check('F: a door moved into the gap is seen too (it stops above it)', foe(r3.last, 'big').y + 150 <= 642 && r3.worstWall <= 2 && foe(r3.last, 'big').nav?.reason === 'target walled off', { y: foe(r3.last, 'big').y, worst: r3.worstWall, nav: foe(r3.last, 'big').nav });
  }

  // ── G: target against a wall, and in a space too small for the enemy ────────────────────────────────────────
  if (scenario('G')) {
    // The hero stands in a corner (against two walls); a 150 px enemy comes from the far side.
    const objects = [wall('top', 0, 0, 2000, 40), wall('left', 0, 0, 40, 1400), hero(76, 76), chaser('big', 1500, 1000, 150, 150)];
    const r = await run(project('G1', { width: 2000, height: 1400, objects }), 600, { every: 30 });
    const b = foe(r.last, 'big');
    const h = foe(r.last, 'hero');
    const gap = Math.max(b.x - (h.x + h.width), b.y - (h.y + h.height), 0);
    check('G: target in a corner: it comes right up to it (within 20 px), no wall penetration', gap <= 20 && r.worstWall <= 2, { gap, worst: r.worstWall, nav: b.nav });
    // The hero in an alcove 100 px wide: a 150 px enemy cannot get in; it waits as near as it can, and says why.
    // The alcove: walls at x 900..940 and 1040..1080 from y 1100 down to the world's edge; it opens upward.
    const objects2 = [wall('al', 900, 1100, 40, 300), wall('ar', 1040, 1100, 40, 300), hero(990, 1300), chaser('big', 400, 300, 150, 150)];
    const r2 = await run(project('G2', { width: 2000, height: 1400, objects: objects2 }), 600, { every: 30 });
    const b2 = foe(r2.last, 'big');
    check('G: target in a 100 px alcove: the 150 px enemy waits near it and says why', ['no room at the target', 'too big for the way'].includes(b2.nav?.reason) && Math.hypot(b2.x + 75 - 990, b2.y + 75 - 1300) < 400 && r2.worstWall <= 2, { nav: b2.nav, at: [b2.x, b2.y], worst: r2.worstWall });
  }

  // ── H: several bosses through one passage, with space and attacks ────────────────────────────────────────────
  if (scenario('H')) {
    const attack = { type: 'attack', targetTag: 'hero', reach: 30, slot: 'boss', telegraph: 0.5, active: 0.2, recover: 0.4, cooldown: 1, lunge: 0, waitAt: 120, warnColor: '#ffffff' };
    const objects = [hero(1000, 1236), ...gapWall(800, 420)];
    for (let i = 0; i < 3; i++) objects.push(chaser(`boss${i}`, 500 + i * 450, 250, 180, 180, { behaviors: [solid, { type: 'chase', targetTag: 'hero', speed: 160, avoidTag: 'wall', fit: true, space: 16 }, attack] }));
    let most = 0;
    let started = 0;
    let worstPair = 0;
    const r = await run(project('H', { width: 2000, height: 1400, objects, attackSlots: { boss: 1 } }), 900, {
      every: 15,
      look: (o, f) => {
        most = Math.max(most, o.encounter.attacks.mostAtOnce);
        started += o.encounter.attacks.started;
        const bosses = o.entities.filter((e) => e.definition.startsWith('boss'));
        if (f > 600) for (let i = 0; i < bosses.length; i++) for (let j = i + 1; j < bosses.length; j++) worstPair = Math.max(worstPair, depth(bosses[i], bosses[j]));
      },
    });
    const through = r.last.entities.filter((e) => e.definition.startsWith('boss') && e.y > 700).length;
    check('H: three 180 px bosses all get through a 420 px passage', through === 3, r.last.entities.filter((e) => e.definition.startsWith('boss')).map((e) => [Math.round(e.x), Math.round(e.y), e.nav?.status]));
    check('H: attack slots still hold (never more than 1 at once) and attacks happen', most <= 1 && started >= 2, { most, started });
    check('H: no lasting overlap between bosses, none pushed into a wall', worstPair <= 4 && r.worstWall <= 2, { worstPair, worst: r.worstWall });
  }

  // ── I: many targets and sizes: bounded fields and classes, everyone still served ─────────────────────────────
  if (scenario('I')) {
    const objects = [...gapWall(600, 500)];
    for (let i = 0; i < 6; i++) objects.push(box(`hero${i}`, 150 + i * 300, 1250, 60, 60, { tags: ['hero'], color: '#4fc3f7' }));
    for (let i = 0; i < 20; i++) objects.push(chaser(`f${i}`, 100 + i * 90, 200 + (i % 3) * 120, 30 + i * 6, 30 + ((i * 7) % 11) * 8, {}, { space: 8 }));
    let fields = 0;
    let classes = 0;
    let memory = 0;
    const r = await run(project('I', { width: 2000, height: 1400, objects }), 900, {
      every: 30,
      look: (o) => {
        fields = Math.max(fields, o.navigation?.fields ?? 0);
        classes = Math.max(classes, o.navigation?.classes ?? 0);
        memory = Math.max(memory, o.navigation?.memoryKB ?? 0);
      },
    });
    const through = r.last.entities.filter((e) => e.definition.startsWith('f') && e.y > 700).length;
    check('I: 20 sizes × 6 targets: fields stay within 16, size classes within 12, memory bounded (< 4 MB)', fields <= 16 && classes <= 12 && memory < 4096, { fields, classes, memory });
    check('I: and everyone still gets through (cache churn does not strand anyone)', through === 20, r.last.entities.filter((e) => e.definition.startsWith('f') && e.y <= 700).map((e) => [e.definition, Math.round(e.x), Math.round(e.y), e.width, e.height, e.nav]));
    check('I: no errors, no wall penetration', r.errors.length === 0 && r.worstWall <= 2, { errors: r.errors, worst: r.worstWall });
  }

  // ── J: a large world: the grid coarsens; ways are refused, never unsafe ──────────────────────────────────────
  if (scenario('J')) {
    const big = (gap, size) => {
      const W = 12000;
      return project(`J${gap}`, { width: W, height: 3000, objects: [hero(6000, 2700), wall('wl', 0, 1500, 5900, 60), wall('wr', 5900 + gap, 1500, W - 5900 - gap, 60), chaser('big', 6000, 1000, size, size)] });
    };
    const wide = await run(big(420, 210), 600, { every: 60 });
    const narrow = await run(big(240, 210), 600, { every: 60 });
    const cell = wide.last.navigation?.cellPx?.[0];
    check('J: 12000×3000 world: the grid is coarser (cell > 16 px) and says so', cell > 16, wide.last.navigation);
    check('J: a 420 px gap is still found by a 210 px enemy', foe(wide.last, 'big').y > 1560, foe(wide.last, 'big'));
    check('J: a 240 px gap may be refused at this coarseness, but never crossed unsafely', narrow.worstWall <= 2 && (foe(narrow.last, 'big').y > 1560 || foe(narrow.last, 'big').nav?.reason === 'too big for the way'), { y: foe(narrow.last, 'big').y, nav: foe(narrow.last, 'big').nav, worst: narrow.worstWall });
  }

  // ── K: lifecycle ─────────────────────────────────────────────────────────────────────────────────────────────
  if (scenario('K')) {
    const base = (extra = {}) => ({ width: 2000, height: 1400, objects: [hero(1000, 1236), ...gapWall(870, 260), chaser('big', 1000, 255, 150, 150)], ...extra });
    // Scene restarts every second: no stale fields, no errors, it starts afresh each time.
    const r1 = await run(project('K1', base({ rules: [{ id: 'again', when: { type: 'every', seconds: 1 }, condition: null, then: [{ type: 'restartScene' }] }] })), 300, { every: 30 });
    check('K: scene restarts: no errors, navigation starts afresh', r1.errors.length === 0 && foe(r1.last, 'big').y < 640 && r1.worstWall <= 2, { errors: r1.errors, y: foe(r1.last, 'big').y });
    // Two scenes, switching every 1.5 s, each navigating.
    const p2 = project('K2', base({ rules: [{ id: 'go', when: { type: 'after', seconds: 1.5 }, condition: null, then: [{ type: 'goToScene', scene: 't' }] }] }));
    p2.scenes.push({ ...JSON.parse(JSON.stringify(p2.scenes[0])), id: 't', name: 't', rules: [] });
    const r2 = await run(p2, 600, { every: 30 });
    check('K: scene change: the new scene navigates with its own grid (gets through)', r2.errors.length === 0 && r2.last.scene === 't' && foe(r2.last, 'big').y > 700, { scene: r2.last.scene, y: foe(r2.last, 'big').y, errors: r2.errors });
    // The target destroyed: the chasers stop where they are; no errors.
    const r3 = await run(project('K3', base({ rules: [{ id: 'gone', when: { type: 'after', seconds: 1 }, condition: null, then: [{ type: 'destroy', target: { by: 'id', id: 'hero' } }] }] })), 240, { every: 30 });
    const ys = r3.reads.slice(-3).map((x) => Math.round(foe(x.o, 'big').y));
    check('K: target destroyed: it stops, no errors', r3.errors.length === 0 && ys.every((y) => y === ys[0]), { ys, errors: r3.errors });
    // Enemies destroyed and new ones spawned all the time (with a spawner) keep navigating.
    const spawnerObj = box('maker', 1000, 100, 10, 10, { behaviors: [{ type: 'spawner', prefabs: ['grunt'], minInterval: 0.4, maxInterval: 0.4, spreadX: 400, spreadY: 40, everyDistance: 0, maxAlive: 8, countTags: ['foe'], apart: 10 }] });
    const grunt = chaser('grunt', 0, 0, 60, 60, { behaviors: [solid, { type: 'chase', targetTag: 'hero', speed: 260, avoidTag: 'wall', fit: true }, { type: 'lifetime', seconds: 3 }] });
    const r4 = await run(project('K4', { width: 2000, height: 1400, objects: [hero(1000, 1236), ...gapWall(870, 260), spawnerObj], prefabs: [grunt] }), 600, { every: 30 });
    check('K: spawned enemies navigate and die without errors or penetration', r4.errors.length === 0 && r4.worstWall <= 2 && r4.reads.some((x) => x.foes.some((f) => f.y > 700)), { errors: r4.errors, worst: r4.worstWall });
    // A wall spawned in the middle of the chase (a new member of the obstacle group) closes the gap.
    const blocker = wall('blocker', 0, 0, 300, 60, { color: '#ffb300' });
    const r5 = await run(project('K5', { ...base({ rules: [{ id: 'block', when: { type: 'after', seconds: 0.3 }, condition: null, then: [{ type: 'spawn', prefab: 'blocker', at: { by: 'id', id: 'anchor' } }] }] }), prefabs: [blocker], objects: [...base().objects, box('anchor', 850, 640, 300, 60, { visible: false })] }), 300, { every: 15 });
    check('K: a wall spawned into the gap: it stops above, never through', foe(r5.last, 'big').y + 150 <= 642 && r5.worstWall <= 2, { y: foe(r5.last, 'big').y, worst: r5.worstWall, nav: foe(r5.last, 'big').nav });
    // Navigation switched off by a state (onlyIn) and on again: no stale state; it resumes.
    const toggled = chaser('big', 1000, 255, 150, 150, { behaviors: [solid, { type: 'chase', targetTag: 'hero', speed: 220, avoidTag: 'wall', fit: true, onlyIn: [0] }] });
    const rules6 = [
      { id: 'off', when: { type: 'after', seconds: 0.5 }, condition: null, then: [{ type: 'setValue', target: { by: 'id', id: 'big' }, name: 'state', op: 'set', amount: 1 }] },
      { id: 'on', when: { type: 'after', seconds: 1.5 }, condition: null, then: [{ type: 'setValue', target: { by: 'id', id: 'big' }, name: 'state', op: 'set', amount: 0 }] },
    ];
    const seen6 = [];
    const r6 = await run(project('K6', { width: 2000, height: 1400, objects: [hero(1000, 1236), ...gapWall(870, 260), toggled], rules: rules6 }), 360, { every: 15, look: (o, f) => seen6.push({ f, y: Math.round(foe(o, 'big').y) }) });
    // Switched off, a chase no longer steers (its body keeps its last velocity until a wall stops it, as with any
    // behaviour switched off by a state; the old chase does the same). Its navigation state is not used meanwhile.
    check('K: switched off and on again: it resumes and gets through, no errors, no wall penetration', foe(r6.last, 'big').y > 700 && r6.errors.length === 0 && r6.worstWall <= 2, { seen: seen6.slice(0, 8), end: foe(r6.last, 'big').y });
  }

  // ── Legacy: without `fit`, the old path finding runs as before (and is measured) ─────────────────────────────
  if (scenario('L')) {
    const legacy = box('old', 925, 180, 150, 150, { tags: ['foe'], behaviors: [solid, { type: 'chase', targetTag: 'hero', speed: 220, avoidTag: 'wall' }] });
    const r = await run(gapWorld('L', 870, 260, [legacy]), 120, { every: 60 });
    check('legacy chase (no fit): no navigation fields made, old searches measured', r.last.navigation && r.last.navigation.fields === 0 && r.last.navigation.legacyQueries > 0 && r.last.entities.find((e) => e.definition === 'old').nav === undefined, r.last.navigation);
  }
} finally {
  await engine.close();
}
console.log(`navigation.smoke: ${passed} passed${failed ? `, ${failed} FAILED` : ''}`);
if (failed) process.exit(1);
process.exit(0);
