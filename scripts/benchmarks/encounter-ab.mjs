// Usage: node scripts/benchmarks/encounter-ab.mjs <repo root> [scenario,...] — step time of the B hardening scenarios in the
// build at that root (headless; relative only). Run it on two worktrees (e.g. before/after) to compare.
const root = (await import('node:path')).resolve(process.argv[2] ?? '.');
const { Engine } = await import(`${root}/scripts/gametools.mjs`);
const { arena, box, freeBody, chase, project } = await import(`${root}/scripts/benchmarks/encounter-fixtures.mjs`);
const engine = new Engine();
async function stepMs(p, frames = 600, every = 120) {
  const { session } = await engine.startPlaytest(p);
  await engine.playtest('advance', { session, frames: 120 });
  await engine.playtest('observe', { session, limit: 1 });
  let sum = 0, steps = 0, worst = 0;
  for (let f = 0; f < frames; f += every) {
    await engine.playtest('advance', { session, frames: every });
    const e = (await engine.playtest('observe', { session, limit: 1 })).observation.encounter;
    sum += e.stepMs.mean * e.steps; steps += e.steps; worst = Math.max(worst, e.stepMs.worst);
  }
  await engine.playtest('close', { session });
  return +(sum / steps).toFixed(3);
}
const W = 1600;
const hero = () => box('hero', W / 2 - 36, W / 2 - 36, 72, 72, { tags: ['hero'], color: '#4fc3f7' });
const scenarios = {
  arena100: () => arena(100, 'space'),
  arena300: () => arena(300, 'space'),
  bosses4: () => { const p = arena(100, 'space'); for (let b = 0; b < 4; b++) p.scenes[0].objects.push(box(`boss${b}`, 100 + (b % 2) * 1100, 100 + Math.floor(b / 2) * 1100, 360, 300, { tags: ['foe'], behaviors: [freeBody(), chase(60, 'space')] })); return p; },
  spawners8: () => {
    const objects = [hero()];
    for (let i = 0; i < 8; i++) objects.push(box(`m${i}`, 200 + (i % 4) * 400, 200 + Math.floor(i / 4) * 1200, 10, 10, { behaviors: [{ type: 'spawner', prefabs: ['foe'], minInterval: 0.2, maxInterval: 0.2, spreadX: 200, spreadY: 200, everyDistance: 0, maxAlive: 120, countTags: ['foe'], apart: 16, awayFrom: 'hero', minDistance: 200, maxNearby: 8, nearbyRadius: 300, tries: 12 }] }));
    return project('spawners', { width: W, height: W, objects, prefabs: [box('foe', 0, 0, 48, 48, { tags: ['foe'], behaviors: [freeBody(), chase(90, 'space')] })] });
  },
  churn: () => {
    // High spawn/despawn: 8 spawners at 0.1 s, every foe lives 1.5 s.
    const objects = [hero()];
    for (let i = 0; i < 8; i++) objects.push(box(`m${i}`, 200 + (i % 4) * 400, 200 + Math.floor(i / 4) * 1200, 10, 10, { behaviors: [{ type: 'spawner', prefabs: ['foe'], minInterval: 0.1, maxInterval: 0.1, spreadX: 200, spreadY: 200, everyDistance: 0, maxAlive: 150, countTags: ['foe'], apart: 8 }] }));
    return project('churn', { width: W, height: W, objects, prefabs: [box('foe', 0, 0, 40, 40, { tags: ['foe'], behaviors: [freeBody(), chase(120, 'space'), { type: 'lifetime', seconds: 1.5 }] })] });
  },
  slots60: () => {
    const objects = [hero()];
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; objects.push(box(`f${i}`, W / 2 + Math.cos(a) * 500 - 28, W / 2 + Math.sin(a) * 500 - 28, 56, 56, { tags: ['foe'], behaviors: [freeBody(), chase(100, 'space'), { type: 'attack', targetTag: 'hero', reach: 40, slot: 'melee', telegraph: 0.5, active: 0.2, recover: 0.3, cooldown: 0.8, lunge: 200, waitAt: 160, warnColor: '#ffffff', wallTag: 'wall' }] })); }
    objects.push(box('wall', 100, 100, 40, 40, { tags: ['wall'] }));
    const p = project('slots', { width: W, height: W, objects, attackSlots: { melee: 2 } });
    return p;
  },
};
const only = process.argv[3]?.split(',');
const out = {};
for (const [k, make] of Object.entries(scenarios)) {
  if (only && !only.includes(k)) continue;
  try { out[k] = [await stepMs(make()), await stepMs(make())]; } catch (e) { out[k] = String(e.message).slice(0, 120); }
}
console.log(JSON.stringify(out));
await engine.close();
process.exit(0);
