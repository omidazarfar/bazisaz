// Usage: node scripts/benchmarks/b2-gap-probe.mjs <repo root> — baseline for B2 (clearance-aware paths): a chaser with
// avoidTag behind a wall with one gap, the gap at 7 offsets (30 px apart). Prints the chaser's centre y after 15 s;
// > 760 means it went through. Wall: y 640..700. Headless, relative only.
const root = (await import('node:path')).resolve(process.argv[2] ?? '.');
// A third argument "fit" turns on size-aware navigation (chase.fit, B2) for the chaser.
const FIT = process.argv[3] === 'fit';
const { Engine } = await import(`${root}/scripts/gametools.mjs`);
const { box, freeBody, solidBody, project } = await import(`${root}/scripts/benchmarks/encounter-fixtures.mjs`);
const engine = new Engine();
const W = 2000, H = 1400;
async function trial(gap, gx, size, cell) {
  const objs = [box('hero', W/2-36, 1200, 72, 72, { tags: ['hero'] })];
  objs.push(box('wl', 0, 640, gx, 60, { tags: ['wall'] }));
  objs.push(box('wr', gx + gap, 640, W - gx - gap, 60, { tags: ['wall'] }));
  objs.push(box('big', W/2 - size/2, 150, size, size, { tags: ['foe'], behaviors: [solidBody('wall'), { type: 'chase', targetTag: 'hero', speed: 200, avoidTag: 'wall', ...(FIT ? { fit: true } : {}) }] }));
  const sc = { width: W, height: H, objects: objs }; if (cell) sc.cell = cell;
  const { session } = await engine.startPlaytest(project('b2', sc));
  await engine.playtest('advance', { session, frames: 900 });
  const o = (await engine.playtest('observe', { session, limit: 32 })).observation;
  await engine.playtest('close', { session });
  const big = o.entities.find((e) => e.definition === 'big');
  return big ? Math.round(big.y + size/2) + (FIT && big.nav?.reason ? `(${big.nav.reason})` : '') : JSON.stringify(Object.keys(o)).slice(0,200);
}
for (const [gap, size] of [[260, 210], [140, 210], [400, 210], [120, 72]]) {
  const res = [];
  for (let gx = 700; gx < 700 + 210; gx += 30) res.push(await trial(gap, gx, size));
  const passed = res.filter((y) => parseInt(y) > 760).length;
  console.log(`gap ${gap} size ${size}: passed ${passed}/${res.length}`, res.join(','));
}
await engine.close(); process.exit(0);
