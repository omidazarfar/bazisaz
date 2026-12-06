// Navigation unit and resource checks (B2 hardening): drives src/runtime/navigation.ts directly in Node, with a small
// deterministic mover (no Pixi, no Planck), so displacement, knockback, recovery, cache eviction, budgets and
// retained memory can be tested exactly. Each returned aim is checked: a box of the object's size swept in a straight
// line from where it stands to the aim must not touch a wall.
//
//   node scripts/navigation-unit.smoke.mjs            (re-runs itself with the flags it needs)
//   ONLY=cached,thin node scripts/navigation-unit.smoke.mjs
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const FLAGS = ['--experimental-transform-types', '--no-warnings', '--expose-gc'];
if (typeof globalThis.gc !== 'function' || !process.execArgv.includes('--experimental-transform-types')) {
  const r = spawnSync(process.execPath, [...FLAGS, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: process.env });
  process.exit(r.status ?? 1);
}

const nav = await import(new URL('../src/runtime/navigation.ts', import.meta.url).href);
const { NavSystem } = nav;
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const SOFT = process.env.SOFT === '1';
let failed = 0;
let passed = 0;
function check(name, ok, detail = '') {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
}

let seed = 1;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A world of walls in groups; walls are plain boxes with a key. */
class World {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.groups = new Map();
    this.nextKey = 1;
  }
  add(tag, x, y, w, h) {
    const wall = { key: this.nextKey++, x, y, width: w, height: h, shown: true };
    if (!this.groups.has(tag)) this.groups.set(tag, []);
    this.groups.get(tag).push(wall);
    return wall;
  }
  remove(tag, wall) {
    const list = this.groups.get(tag);
    list.splice(list.indexOf(wall), 1);
  }
  walls(tag) {
    return (this.groups.get(tag) ?? []).filter((w) => w.shown).map((w) => ({ key: w.key, x: w.x, y: w.y, width: w.width, height: w.height }));
  }
  /** Overlap depth of a box with any shown wall of a group (0 = clear). */
  overlap(tag, x0, y0, x1, y1) {
    let worst = 0;
    for (const w of this.groups.get(tag) ?? []) {
      if (!w.shown) continue;
      const ox = Math.min(x1, w.x + w.width) - Math.max(x0, w.x);
      const oy = Math.min(y1, w.y + w.height) - Math.max(y0, w.y);
      if (ox > 0 && oy > 0) worst = Math.max(worst, Math.min(ox, oy));
    }
    if (x0 < 0 || y0 < 0 || x1 > this.width || y1 > this.height) worst = Math.max(worst, 1);
    return worst;
  }
}

/** Whether a box of half size (hw, hh) moving straight from a to b touches a wall (1 px edge tolerance, as the grid). */
function sweepHits(world, tag, hw, hh, ax, ay, bx, by) {
  const len = Math.hypot(bx - ax, by - ay);
  const n = Math.max(1, Math.ceil(len / 2));
  for (let i = 0; i <= n; i++) {
    const x = ax + ((bx - ax) * i) / n;
    const y = ay + ((by - ay) * i) / n;
    if (world.overlap(tag, x - hw + 1, y - hh + 1, x + hw - 1, y + hh - 1) > 0) return true;
  }
  return false;
}

/** An object that navigates: its centre, half size, speed; it moves like a solid body (never into a wall). */
class Agent {
  constructor(x, y, hw, hh, speed = 150) {
    Object.assign(this, { x, y, hw, hh, speed });
  }
  /** Moves by (dx, dy) as a solid body would: each axis stops at a wall (an object already in one may move out). */
  push(world, tag, dx, dy) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 2));
    const depth = (x, y) => world.overlap(tag, x - this.hw, y - this.hh, x + this.hw, y + this.hh);
    for (let i = 0; i < steps; i++) {
      const nx = this.x + dx / steps;
      const d0 = depth(this.x, this.y);
      if (depth(nx, this.y) <= (d0 > 0 ? d0 : 0)) this.x = nx;
      const ny = this.y + dy / steps;
      const d1 = depth(this.x, this.y);
      if (depth(this.x, ny) <= (d1 > 0 ? d1 : 0)) this.y = ny;
    }
  }
}

/**
 * Runs agents toward goals. `goalOf(a)` gives {x, y, key}; `between(step)` may displace agents or change walls.
 * Returns what happened: unsafe aims (a straight move toward the aim would touch a wall, while the object was clear),
 * arrivals, the worst penetration, statuses and reasons seen.
 */
function run(world, agents, { tag = 'wall', steps = 600, dt = 1 / 60, goalOf, between, ifNoWay = 'closest', system } = {}) {
  const sys = system ?? new NavSystem(world);
  const out = { unsafe: 0, unsafeAt: [], arrived: new Set(), worst: 0, statuses: {}, reasons: {}, sys, aims: 0 };
  let t = 0;
  for (let s = 0; s < steps; s++) {
    t += dt;
    sys.beginStep(t);
    between?.(s, sys);
    for (const a of agents) {
      if (a.gone) continue;
      const g = goalOf(a);
      const tagOf = a.tag ?? tag;
      const aim = sys.aim(a, { x: a.x, y: a.y, hw: a.hw, hh: a.hh, goal: { x: g.x, y: g.y }, goalKey: g.key, tag: tagOf, ifNoWay: a.ifNoWay ?? ifNoWay });
      const st = sys.agentOf(a);
      if (st) {
        out.statuses[st.status] = (out.statuses[st.status] ?? 0) + 1;
        if (st.reason) out.reasons[st.reason] = (out.reasons[st.reason] ?? 0) + 1;
      }
      const clear = world.overlap(tagOf, a.x - a.hw + 1, a.y - a.hh + 1, a.x + a.hw - 1, a.y + a.hh - 1) === 0;
      if (aim && clear && st?.status !== 'unstuck') {
        out.aims++;
        if (sweepHits(world, tagOf, a.hw, a.hh, a.x, a.y, aim.x, aim.y)) {
          out.unsafe++;
          if (out.unsafeAt.length < 5) out.unsafeAt.push({ s, x: Math.round(a.x), y: Math.round(a.y), aim: { x: Math.round(aim.x), y: Math.round(aim.y) }, status: st?.status });
        }
      }
      if (aim) {
        const dx = aim.x - a.x;
        const dy = aim.y - a.y;
        const d = Math.hypot(dx, dy);
        const v = Math.min(d, a.speed * dt);
        if (d > 0) a.push(world, tagOf, (dx / d) * v, (dy / d) * v);
      }
      out.worst = Math.max(out.worst, world.overlap(tagOf, a.x - a.hw, a.y - a.hh, a.x + a.hw, a.y + a.hh));
      if (Math.hypot(g.x - a.x, g.y - a.y) < Math.max(a.hw, a.hh) + 40) out.arrived.add(a);
    }
  }
  return out;
}

const want = (name) => !ONLY || ONLY.includes(name);
const fmt = (o) => JSON.stringify(o);

// ---------------------------------------------------------------------------------------------------------------------
// 9 + 10. Displacement while an aim is cached: a crowd push or a knockback toward a corner.
if (want('cached')) {
  // An L-shaped corridor: down a vertical shaft, then right. Agents are pushed sideways toward the inner corner
  // every few steps (a crowd, a knockback), while their aim is still the one worked out before the push.
  const world = new World(1200, 900);
  world.add('wall', 0, 0, 300, 600); // left block
  world.add('wall', 460, 0, 740, 600); // right block: shaft x 300..460, down to y 600
  world.add('wall', 0, 760, 1200, 140); // floor: corridor y 600..760 going right
  const agents = [];
  for (let i = 0; i < 12; i++) agents.push(new Agent(330 + (i % 4) * 33, 40 + Math.floor(i / 4) * 60, 18 + (i % 3) * 6, 18 + (i % 3) * 6, 160));
  seed = 5;
  const res = run(world, agents, {
    steps: 900,
    goalOf: () => ({ x: 1100, y: 680, key: 'p:goal' }),
    between: (s) => {
      // Every 7 steps a push of 10–40 px toward the right block / corner (knockback): body rules keep it out of walls.
      if (s % 7 === 0) for (const a of agents) a.push(world, 'wall', 10 + random() * 30, (random() - 0.3) * 30);
    },
  });
  check('cached aim: after a crowd push or knockback, no aim leads a box into a wall', res.unsafe === 0, `${res.unsafe} unsafe of ${res.aims} ${fmt(res.unsafeAt)}`);
  if (process.env.DEBUG) for (const a of agents) if (!res.arrived.has(a)) console.log('stuck', a.x.toFixed(1), a.y.toFixed(1), a.hw, fmt(res.sys.agentOf(a)));
  check('cached aim: everyone still gets round the corner', res.arrived.size === agents.length, `${res.arrived.size}/${agents.length}`);
  check('cached aim: never pushed into a wall', res.worst <= 1, `worst ${res.worst.toFixed(1)} px`);
}

// 11. Recovery next to a thin wall: physically clear, in a cell that is not walkable for its size; the nearest walkable
// cell is on the other side of the thin wall.
if (want('thin')) {
  const world = new World(800, 800);
  // A thin wall (8 px) down the middle with no gap except far below; the agent stands against it on the left,
  // its cell not walkable (too close to the wall), with open, walkable space on the right only 2 cells away.
  world.add('wall', 396, 0, 8, 640);
  const a = new Agent(396 - 21, 300, 20, 20, 120); // box x 355..395: 1 px from the wall, clear
  const res = run(world, [a], {
    steps: 400,
    goalOf: () => ({ x: 380, y: 60, key: 'p:up' }),
  });
  check('thin wall: a clear object never aims across the thin wall to reach a walkable cell', res.unsafe === 0, `${res.unsafe} unsafe ${fmt(res.unsafeAt)}`);
  check('thin wall: it stays on its own side', a.x < 396, `x ${a.x.toFixed(1)}`);
  check('thin wall: it reaches its goal on its own side', res.arrived.size === 1, `at ${a.x.toFixed(0)},${a.y.toFixed(0)}`);
}

// Corner trap: wedged in a corner whose cell is not walkable for its size.
if (want('corner')) {
  const world = new World(600, 600);
  world.add('wall', 0, 0, 600, 40);
  world.add('wall', 0, 0, 40, 600);
  world.add('wall', 100, 40, 6, 120); // a thin fin next to the corner
  const a = new Agent(40 + 26 + 1, 40 + 26 + 1, 26, 26, 120); // between the corner and the fin, clear
  const res = run(world, [a], { steps: 400, goalOf: () => ({ x: 500, y: 500, key: 'p:far' }) });
  check('corner: no unsafe aim out of a corner', res.unsafe === 0, `${res.unsafe} ${fmt(res.unsafeAt)}`);
  check('corner: it gets out and arrives', res.arrived.size === 1, `at ${a.x.toFixed(0)},${a.y.toFixed(0)}`);
}

// 12. No safe neighbouring position: boxed in a pocket narrower than its size can be "walkable" in, every way out
// crosses a wall. It must not press into a wall or oscillate, and must say why.
if (want('boxed')) {
  const world = new World(600, 600);
  // A pocket 50×50 px inside walls on three sides and a thin wall on the fourth; the agent is 44 px: clear inside,
  // but no cell there is walkable for it.
  world.add('wall', 200, 200, 70, 10);
  world.add('wall', 200, 260, 70, 10);
  world.add('wall', 200, 200, 10, 70);
  world.add('wall', 260, 200, 10, 70);
  const a = new Agent(235, 235, 22, 22, 120);
  const before = { x: a.x, y: a.y };
  const res = run(world, [a], { steps: 240, goalOf: () => ({ x: 500, y: 500, key: 'p:out' }) });
  const reading = res.sys.agentOf(a);
  check('boxed in: no aim through the walls', res.unsafe === 0, `${res.unsafe} ${fmt(res.unsafeAt)}`);
  check('boxed in: it stays put (no oscillation)', Math.hypot(a.x - before.x, a.y - before.y) < 6, `moved to ${a.x.toFixed(1)},${a.y.toFixed(1)}`);
  check('boxed in: the lab says why', reading?.status === 'waiting' && /no (room|safe way)/.test(reading?.reason ?? ''), fmt(reading));
}

// Mixed sizes in a crowd: random pushes in a room with pillars and thin walls.
if (want('crowd')) {
  const world = new World(1400, 1000);
  for (let i = 0; i < 6; i++) world.add('wall', 200 + i * 180, 200 + (i % 2) * 300, 30 + (i % 3) * 40, 160);
  world.add('wall', 0, 700, 600, 8);
  world.add('wall', 760, 700, 640, 8);
  seed = 11;
  const agents = [];
  for (let i = 0; i < 40; i++) {
    const s = [10, 16, 24, 40, 56][i % 5];
    agents.push(new Agent(40 + random() * 1300, 40 + random() * 120, s, s * (i % 2 ? 1 : 0.6), 120 + random() * 60));
  }
  const res = run(world, agents, {
    steps: 1500,
    goalOf: () => ({ x: 700, y: 900, key: 'p:down' }),
    between: (s) => {
      if (s % 5 === 0) for (const a of agents) a.push(world, 'wall', (random() - 0.5) * 24, (random() - 0.5) * 24);
    },
  });
  check('crowd of mixed sizes, pushed every 5 steps: no unsafe aim', res.unsafe === 0, `${res.unsafe} of ${res.aims} ${fmt(res.unsafeAt)}`);
  check('crowd: nobody pushed into a wall', res.worst <= 1, `worst ${res.worst.toFixed(1)}`);
  check('crowd: everyone gets through the gap', res.arrived.size === agents.length, `${res.arrived.size}/${agents.length}`);
}

// Spawned partly inside a wall, a wall moved into it, teleported by a rule.
if (want('overlap')) {
  const world = new World(800, 600);
  const block = world.add('wall', 300, 200, 200, 200);
  const a = new Agent(310, 300, 24, 24, 140); // inside the block's left edge
  const b = new Agent(100, 100, 24, 24, 140);
  const res = run(world, [a, b], {
    steps: 600,
    goalOf: () => ({ x: 700, y: 550, key: 'p:corner' }),
    between: (s) => {
      if (s === 120) {
        block.x = b.x - 120;
        block.y = b.y - 30; // the block moves onto b's box
      }
      if (s === 300) [b.x, b.y] = [650, 80]; // teleported by a rule
    },
  });
  check('overlapping objects get out and arrive (spawned in a wall, wall moved onto it, teleported)', res.arrived.size === 2, `a ${a.x.toFixed(0)},${a.y.toFixed(0)} b ${b.x.toFixed(0)},${b.y.toFixed(0)}`);
  check('while clear, never an aim into a wall', res.unsafe === 0, `${res.unsafe} ${fmt(res.unsafeAt)}`);
}

// ---------------------------------------------------------------------------------------------------------------------
// 1, 2, 8. More size classes and fields than the caches hold, all active; eviction must not strand or endanger anyone.
if (want('caches')) {
  const world = new World(2000, 1400);
  world.add('wall', 0, 600, 900, 40);
  world.add('wall', 1300, 600, 700, 40);
  seed = 3;
  const agents = [];
  for (let i = 0; i < 60; i++) {
    const hw = 8 + (i % 20) * 5; // 20 sizes, all fit the 400 px gap
    agents.push(new Agent(60 + random() * 1880, 40 + random() * 400, hw, 8 + ((i * 7) % 20) * 4, 160));
    agents.at(-1).target = i % 24; // 24 goals: more than 16 fields
  }
  const goals = Array.from({ length: 24 }, (_, k) => ({ x: 100 + k * 75, y: 1300, key: `p:g${k}` }));
  let maxFields = 0;
  let maxClasses = 0;
  const res = run(world, agents, {
    steps: 1800,
    goalOf: (a) => goals[a.target],
    between: (s, sys) => {
      if (s % 30 === 0) {
        const r = sys.read();
        maxFields = Math.max(maxFields, r.fields);
        maxClasses = Math.max(maxClasses, r.classes);
      }
    },
  });
  const r = res.sys.read();
  check('20 sizes × 24 goals: fields and classes stay within their limits', maxFields <= nav.MAX_FIELDS && maxClasses <= nav.MAX_CLASSES + 1, `fields ≤ ${maxFields}, classes ≤ ${maxClasses}`);
  if (process.env.DEBUG) for (const a of agents) if (!res.arrived.has(a)) console.log('stuck', a.x.toFixed(1), a.y.toFixed(1), a.hw, fmt(res.sys.agentOf(a)));
  check('cache eviction while active: everyone still arrives, safely', res.arrived.size === agents.length && res.unsafe === 0 && res.worst <= 1, `${res.arrived.size}/${agents.length}, unsafe ${res.unsafe}, worst ${res.worst.toFixed(1)}`);
  check('memory reading has its parts and a total', r.memory && typeof r.memory.totalKB === 'number' && r.memory.totalKB === r.memoryKB, fmt(r.memory));
}

// 3. Many obstacle groups.
if (want('groups')) {
  const world = new World(1200, 800);
  for (let g = 0; g < 10; g++) world.add(`w${g}`, 0, 380, 500 + g * 10, 40), world.add(`w${g}`, 700 + g * 10, 380, 500, 40);
  const agents = [];
  for (let i = 0; i < 30; i++) {
    const a = new Agent(100 + (i % 10) * 100, 100, 20, 20, 150);
    a.tag = `w${i % 10}`;
    agents.push(a);
  }
  let [maxGrids, over] = [0, 0];
  const res = run(world, agents, {
    steps: 900,
    goalOf: () => ({ x: 600, y: 700, key: 'p:g' }),
    between: (s, sys) => {
      if (s % 30 === 0) {
        const r = sys.read();
        if (r.grids > maxGrids) [maxGrids, over] = [r.grids, r.gridsOver];
      }
    },
  });
  // Once those groups are no longer navigated against, their grids go (idle, then over the limit).
  const sys2 = res.sys;
  let after = null;
  let quiet = null;
  if (sys2) {
    for (let s = 0; s < nav.GRID_IDLE_STEPS + 60; s++) {
      sys2.beginStep(s / 60 + 100);
      if (s === nav.GRID_BUSY_STEPS + 2) quiet = sys2.read().grids;
    }
    after = sys2.read().grids;
  }
  if (quiet !== null) check('10 wall groups: back within the limit once no longer in use', quiet <= nav.MAX_GRIDS, `${quiet} grids ${nav.GRID_BUSY_STEPS + 2} steps later`);
  // A soft limit: grids in use are kept (dropping one would rebuild it the next step); never more than the groups in use.
  check('10 wall groups: one grid per group in use, no more, and the excess is reported', maxGrids <= 10 && over === maxGrids - nav.MAX_GRIDS, `max ${maxGrids} (limit ${nav.MAX_GRIDS}, over ${over})`);
  if (after !== null) check('10 wall groups: idle grids are dropped afterwards', after === 0, `${after} grids left`);
  check('10 wall groups: everyone still arrives safely', res.arrived.size === agents.length && res.unsafe === 0, `${res.arrived.size}/${agents.length}, unsafe ${res.unsafe}`);
}

// 4, 5, 6, 7. Long run: walls changing, targets changing identity, sizes changing, groups changing, agents made and
// destroyed, scenes restarted. What is kept must stop growing; the JS heap (after GC) must stop growing.
if (want('long')) {
  const heap = () => {
    globalThis.gc();
    globalThis.gc();
    return process.memoryUsage().heapUsed;
  };
  const world = new World(2000, 1400);
  const doors = [];
  for (let k = 0; k < 4; k++) {
    world.add('wall', 0, 300 + k * 260, 800 + k * 100, 30);
    world.add('wall', 1100 + k * 100, 300 + k * 260, 900, 30);
    doors.push(world.add('wall', 800 + k * 100, 300 + k * 260, 300, 30));
  }
  for (let k = 0; k < 3; k++) world.add('alt', 0, 500 + k * 200, 1600, 20);
  seed = 21;
  let agents = [];
  let made = 0;
  const spawn = () => {
    const a = new Agent(100 + random() * 1800, 40 + random() * 200, 8 + Math.floor(random() * 30) * 3, 8 + Math.floor(random() * 30) * 3, 150);
    a.tag = random() < 0.8 ? 'wall' : 'alt';
    a.target = Math.floor(random() * 40);
    made++;
    return a;
  };
  for (let i = 0; i < 80; i++) agents.push(spawn());
  let sys = new NavSystem(world);
  const samples = [];
  const reads = [];
  let restarts = 0;
  const STEPS = 12000;
  for (let block = 0; block < STEPS / 600; block++) {
    // A scene restart every 2400 steps: a new system, as Game.loadScene makes.
    if (block > 0 && block % 4 === 0) {
      sys = new NavSystem(world);
      restarts++;
    }
    run(world, agents, {
      system: sys,
      steps: 600,
      goalOf: (a) => ({ x: 60 + (a.target % 20) * 95, y: 1340, key: `e:${a.target + block * 40}` }), // target identities change
      between: (s) => {
        if (s % 20 === 0) for (const d of doors) d.shown = !d.shown;
        if (s % 7 === 0) doors[s % 4].x += s % 14 === 0 ? 3 : -3; // small repeated moves
        if (s % 50 === 0) {
          // Agents destroyed and made; some change size (another size class), some change wall group.
          agents = agents.filter((a) => random() > 0.1);
          while (agents.length < 80) agents.push(spawn());
          for (const a of agents) if (random() < 0.05) a.hw = 8 + Math.floor(random() * 30) * 3;
          for (const a of agents) if (random() < 0.02) a.tag = a.tag === 'wall' ? 'alt' : 'wall';
        }
      },
    });
    samples.push(heap());
    reads.push(sys.read());
  }
  const mb = (n) => (n / 1048576).toFixed(1);
  const firstHalf = Math.max(...samples.slice(2, 10));
  const secondHalf = Math.max(...samples.slice(10));
  const kb = reads.map((r) => r.memoryKB);
  check('long run: navigation resources stay bounded', Math.max(...reads.map((r) => r.fields)) <= nav.MAX_FIELDS && Math.max(...reads.map((r) => r.grids)) <= nav.MAX_GRIDS, `fields ≤ ${Math.max(...reads.map((r) => r.fields))}, grids ≤ ${Math.max(...reads.map((r) => r.grids))}`);
  check('long run: reported memory stops growing', Math.max(...kb.slice(10)) <= Math.max(...kb.slice(0, 10)) * 1.25, `KB ${kb.join(',')}`);
  check('long run: JS heap after GC stops growing (12 000 steps, 2 restarts per 4 800, agents made and destroyed)', secondHalf <= firstHalf * 1.15 + 2 * 1048576, `MB ${samples.map(mb).join(',')}; agents made ${made}, restarts ${restarts}`);
  const last = reads.at(-1);
  check('long run: agent routes are accounted', last.memory && last.memory.routesKB >= 0 && last.memory.agents >= 0, fmt(last.memory));
}

// 13. Diagnostics under budget contention: many objects with no way, of many sizes, on a fresh grid. The work per step
// must stay within the build limits; a provisional reason first, the exact one later.
if (want('budget')) {
  const world = new World(2000, 1400);
  world.add('wall', 0, 600, 2000, 40); // fully walled off
  const agents = [];
  for (let i = 0; i < 40; i++) agents.push(new Agent(100 + i * 45, 200, 8 + (i % 14) * 4, 8 + (i % 14) * 4, 150));
  const sys = new NavSystem(world);
  const perStep = [];
  let reasons = {};
  for (let s = 0; s < 120; s++) {
    sys.beginStep(s / 60);
    const before = sys.workDone();
    for (const a of agents) sys.aim(a, { x: a.x, y: a.y, hw: a.hw, hh: a.hh, goal: { x: 1000, y: 1200 }, goalKey: 'p:shut', tag: 'wall', ifNoWay: 'closest' });
    const after = sys.workDone();
    perStep.push({ classes: after.classes - before.classes, fields: after.fields - before.fields, components: after.components - before.components });
    if (s === 119) reasons = Object.fromEntries(agents.map((a) => [a.hw, sys.agentOf(a)?.reason]));
  }
  const worst = perStep.reduce((m, p) => ({ classes: Math.max(m.classes, p.classes), fields: Math.max(m.fields, p.fields), components: Math.max(m.components, p.components) }), { classes: 0, fields: 0, components: 0 });
  const passes = Math.max(...perStep.map((p) => p.classes + p.components)); // in one and the same step
  check('diagnostics under contention: class + connectivity builds per step stay within the class budget', passes <= nav.CLASS_BUILDS_PER_STEP, `${passes} in one step; ${fmt(worst)}`);
  check('diagnostics under contention: field builds per step within the field budget', worst.fields <= nav.FIELD_BUILDS_PER_STEP, fmt(worst));
  check('diagnostics under contention: in the end everyone has the exact reason', Object.values(reasons).every((r) => r === 'target walled off'), fmt(reasons));
}

// Dynamic obstacles: a quick door within one step, tiny repeated moves, resizing, a group becoming empty.
if (want('dynamic')) {
  const world = new World(1000, 800);
  world.add('wall', 0, 380, 400, 40);
  world.add('wall', 600, 380, 400, 40);
  const door = world.add('wall', 400, 380, 200, 40);
  const a = new Agent(500, 100, 30, 30, 150);
  let unsafeShut = 0;
  const res = run(world, [a], {
    steps: 900,
    goalOf: () => ({ x: 500, y: 700, key: 'p:d' }),
    between: (s) => {
      if (s === 60) door.shown = false; // opens
      if (s === 61) door.shown = true; // and shuts again one step later
      if (s > 61 && s < 200 && a.y > 400) unsafeShut++;
      if (s >= 200 && s < 400 && s % 3 === 0) door.x += s % 6 === 0 ? 0.2 : -0.2; // tiny repeated moves
      if (s === 400) door.width = 120; // resized: a 80 px opening, too narrow for 60 px + margin? (needs ≥ ~76 px)
      if (s === 500) door.shown = false; // the group's door gone
      if (s === 600) {
        for (const w of [...world.groups.get('wall')]) world.remove('wall', w); // the group becomes empty
      }
    },
  });
  check('door opened and shut within one step: never through it', unsafeShut === 0 && res.worst <= 1, `crossed ${unsafeShut}, worst ${res.worst}`);
  check('tiny moves, resize, empty group: no unsafe aim, it arrives', res.unsafe === 0 && res.arrived.size === 1, `unsafe ${res.unsafe} ${fmt(res.unsafeAt)}, at ${a.x.toFixed(0)},${a.y.toFixed(0)}`);
}

console.log(`navigation-unit.smoke: ${passed} passed, ${failed} failed`);
process.exit(failed && !SOFT ? 1 : 0);
