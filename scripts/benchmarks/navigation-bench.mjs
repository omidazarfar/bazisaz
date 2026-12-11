// Usage: node scripts/benchmarks/navigation-bench.mjs [repo root] [scenario,...] [--repeat N]
// Navigation cost of B2 (chase.fit) in the playtest lab, headless Chromium: per-step navigation time (mean, median,
// p95, worst), cold (first second: grid, size classes, first fields) and warm (the next 10 s), grid rebuild, size
// class and field build times, fields kept, memory, and the whole step time. Relative numbers on one machine; they
// say nothing about phones. Prints one JSON object.
import path from 'node:path';
import os from 'node:os';

const args = process.argv.slice(2);
const repeatAt = args.indexOf('--repeat');
const repeat = repeatAt >= 0 ? Number(args[repeatAt + 1]) : 2;
const positional = args.filter((a, i) => !a.startsWith('--') && i !== repeatAt + 1);
const root = path.resolve(positional[0] ?? '.');
const only = positional[1]?.split(',');
const { Engine } = await import(`${root}/scripts/gametools.mjs`);
const {maze,bigWorld}=await import(`${root}/scripts/benchmarks/navigation-fixtures.mjs`);
const engine = new Engine();

/** One run: cold (first 60 frames) then warm (600 frames), read separately. */
async function measure(p) {
  const { session } = await engine.startPlaytest(p);
  await engine.playtest('observe', { session, limit: 1 });
  await engine.playtest('advance', { session, frames: 60 });
  const cold = (await engine.playtest('observe', { session, limit: 1 })).observation;
  await engine.playtest('advance', { session, frames: 600 });
  const warm = (await engine.playtest('observe', { session, limit: 1 })).observation;
  await engine.playtest('close', { session });
  const pick = (o) => ({
    nav: o.navigation && { ...o.navigation.ms, rebuilds: o.navigation.rebuilds, rebuildWorstMs: o.navigation.rebuildWorstMs, classBuilds: o.navigation.classBuilds, classWorstMs: o.navigation.classWorstMs, fieldBuilds: o.navigation.fieldBuilds, fieldWorstMs: o.navigation.fieldWorstMs, deferred: o.navigation.deferred, fields: o.navigation.fields, memoryKB: o.navigation.memoryKB, agents: o.navigation.agents, legacyQueries: o.navigation.legacyQueries, cellPx: o.navigation.cellPx },
    stepMs: o.encounter?.stepMs,
  });
  return { cold: pick(cold), warm: pick(warm) };
}

const scenarios = {};
for (const n of [1, 25, 50, 100, 200, 300]) scenarios[`still${n}`] = () => maze(n);
for (const n of [25, 100, 300]) scenarios[`moving${n}`] = () => maze(n, { moving: true });
scenarios.door100 = () => maze(100, { door: true });
scenarios.still100NoSpace = () => maze(100, { space: 0 });
scenarios.legacy100 = () => maze(100, { fit: false });
scenarios.legacyMoving100 = () => maze(100, { fit: false, moving: true });
scenarios.bigWorld = bigWorld;

const out = { environment: { node: process.version, cpus: os.cpus().length, cpu: os.cpus()[0]?.model, platform: `${os.platform()} ${os.release()}`, browser: 'headless Chromium (Playwright)', repeat }, results: {} };
for (const [name, make] of Object.entries(scenarios)) {
  if (only && !only.includes(name)) continue;
  out.results[name] = [];
  for (let r = 0; r < repeat; r++) {
    try {
      out.results[name].push(await measure(make()));
    } catch (error) {
      out.results[name].push({ error: String(error.message).slice(0, 200) });
    }
  }
  console.error(name, JSON.stringify(out.results[name].map((x) => x.warm?.nav && [x.warm.nav.mean, x.warm.nav.p95, x.warm.nav.worst, x.warm.stepMs?.mean])));
}
console.log(JSON.stringify(out, null, 1));
await engine.close();
process.exit(0);
