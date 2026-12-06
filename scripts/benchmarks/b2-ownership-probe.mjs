// Usage: node --experimental-transform-types --no-warnings scripts/benchmarks/b2-ownership-probe.mjs "$PWD/src/runtime/navigation.ts"
// The same five ownership questions as b2-hardening-ownership-before.txt, on the hardened code. Retained objects are
// found by walking everything reachable from the NavSystem (not by trusting its maps).
const { NavSystem, MAX_GRIDS, GRID_BUSY_STEPS, GRID_IDLE_STEPS } = await import(process.argv[2]);
const world = { width: 2000, height: 1400, ws: [{ key: 1, x: 0, y: 600, width: 900, height: 40 }, { key: 2, x: 1300, y: 600, width: 700, height: 40 }], walls() { return this.ws.map((w) => ({ ...w })); } };
const sys = new NavSystem(world);
const a = {}; let t = 0;
const step = (agents, tag = 'wall') => { sys.beginStep(t += 1 / 60); for (const [o, hw] of agents) sys.aim(o, { x: 200, y: 200, hw, hh: hw, goal: { x: 1000, y: 1300 }, goalKey: 'p', tag, ifNoWay: 'closest' }); };
/** Every object reachable from root (own fields, maps, sets, arrays; typed arrays as leaves). */
function reach(root) {
  const seen = new Set(); const todo = [root];
  while (todo.length) {
    const o = todo.pop();
    if (o === null || typeof o !== 'object' || seen.has(o)) continue;
    seen.add(o);
    if (ArrayBuffer.isView(o)) continue;
    if (o instanceof Map) { for (const [k, v] of o) todo.push(k, v); continue; }
    if (o instanceof Set) { for (const v of o) todo.push(v); continue; }
    for (const v of Object.values(o)) todo.push(v);
  }
  return seen;
}
const named = (set, ctor) => [...set].filter((o) => o?.constructor?.name === ctor);
for (let i = 0; i < 5; i++) step([[a, 30]]);
const grid0 = named(reach(sys), 'NavGrid')[0];
const class0 = [...grid0.classes.values()][0];
const others = Array.from({ length: 14 }, (_, k) => [{}, 40 + k * 4]);
for (let i = 0; i < 40; i++) step(others);
let r = reach(sys);
const classes = named(r, 'NavClass');
const cached = [...grid0.classes.values()];
console.log('1. NavClass objects reachable:', classes.length, '| all in a grid cache:', classes.every((k) => cached.includes(k)), '| the agent\'s evicted class still reachable:', r.has(class0) && !cached.includes(class0));
const fields = named(r, 'NavField');
console.log('2. fields holding a class not in its grid cache:', fields.filter((f) => !cached.includes(f.klass)).length, 'of', fields.length);
world.ws[0].width = 880; step([[{}, 30]]);
r = reach(sys);
console.log('3. NavGrid objects reachable after a wall change:', named(r, 'NavGrid').length, '| old grid reachable:', r.has(grid0), '| old classes reachable:', r.has(class0));
const m = sys.read().memory;
console.log('4. routes in the memory reading: routesKB', m.routesKB, '| totalKB', m.totalKB, '=', ['gridsKB', 'classesKB', 'componentsKB', 'fieldsKB', 'routesKB', 'historyKB'].map((k) => m[k]).reduce((s, v) => s + v, 0), '(sum of parts, ±rounding)');
for (let k = 0; k < 20; k++) step([[{}, 10]], 'g' + k);
console.log(`5. grids kept after 21 groups used one step each: ${sys.read().grids} (MAX_GRIDS ${MAX_GRIDS}; groups used in the last ${GRID_BUSY_STEPS} steps are kept)`);
for (let k = 0; k < GRID_BUSY_STEPS + 5; k++) step([]);
for (let k = 0; k < 3; k++) step([[{}, 10]], 'late' + k);
console.log(`   after ${GRID_BUSY_STEPS} quiet steps and 3 more groups: ${sys.read().grids} grids (over the limit: ${sys.read().gridsOver})`);
for (let k = 0; k < GRID_IDLE_STEPS + 60; k++) step([]);
console.log(`   after ${GRID_IDLE_STEPS} idle steps: ${sys.read().grids} grids, ${named(reach(sys), 'NavGrid').length} NavGrid objects reachable, ${sys.read().memory.agents} agents kept`);
