// Controlled encounter scenarios (milestone 2, increment B), built from official blocks only
// (encounter-fixtures.mjs) and measured in the official playtest lab. They demonstrate the general capabilities,
// independent of any one game; they say nothing about fun.
//
//   npm run build
//   node scripts/benchmarks/encounter-scenarios.mjs [--only arena|melee|ranged|obstacles|perf|boss] [--json out.json]
//
// - arena: 25 and 100 chasers of four sizes converge on a still player; old `spread` vs `space` vs none. Read over
//   4 s after 12 s of settling: pairs on top of each other, worst overlap, pressure, residual movement, step time.
// - melee: 10 brutes; "old" (contact is the attack, all at once) vs attack slots (2 at once, 0.6 s warning).
// - ranged: 6 shooters keeping 260 px, one firing at a time after a 0.5 s warning; shots made by a rule.
// - obstacles: 12 chasers through a 140 px and a 200 px gap in a wall (path finding + spacing).
// - perf: step time at 25 / 50 / 100 / 200 / 300 chasers, old vs space. HEADLESS Chromium in a container: relative
//   numbers between modes only, not a phone's frame time.
import { writeFileSync } from 'node:fs';
import { Engine } from '../gametools.mjs';
import { arena, box, chase, freeBody, melee, obstacles, ranged } from './encounter-fixtures.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const only = opt('only', null);
const want = (name) => !only || only === name;
const engine = new Engine();
const results = [];
const log = (r) => {
  results.push(r);
  console.log(JSON.stringify(r));
};
const gapOf = (a, b) => {
  const gx = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width));
  const gy = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height));
  return gx > 0 && gy > 0 ? Math.hypot(gx, gy) : Math.max(gx, gy);
};

/** Plays `frames`, reading the encounter every `every` frames; the summary over the readings. */
async function measure(p, { settle = 0, frames = 240, every = 60 } = {}) {
  const { session } = await engine.startPlaytest(p);
  if (settle) await engine.playtest('advance', { session, frames: settle });
  await engine.playtest('observe', { session, limit: 1 });
  const reads = [];
  let last;
  for (let f = 0; f < frames; f += every) {
    await engine.playtest('advance', { session, frames: every });
    last = (await engine.playtest('observe', { session, limit: 32 })).observation;
    reads.push(last.encounter);
  }
  await engine.playtest('close', { session });
  const steps = reads.reduce((a, e) => a + e.steps, 0);
  const avg = (f) => Math.round((reads.reduce((a, e) => a + f(e) * e.steps, 0) / steps) * 1000) / 1000;
  return {
    last,
    overlappingMean: avg((e) => e.overlapping.mean), overlappingMax: Math.max(...reads.map((e) => e.overlapping.max)), worstOverlap: Math.max(...reads.map((e) => e.worstOverlap)),
    pressingMean: avg((e) => e.pressing.mean), pressingMax: Math.max(...reads.map((e) => e.pressing.max)), moving: avg((e) => e.moving),
    attacksStarted: reads.reduce((a, e) => a + e.attacks.started, 0), mostAtOnce: Math.max(...reads.map((e) => e.attacks.mostAtOnce)), longestWait: Math.max(...reads.map((e) => e.attacks.longestWait)),
    shortestWarning: reads.map((e) => e.attacks.shortestWarning).filter((x) => x !== null).reduce((a, x) => Math.min(a, x), Infinity),
    stepMs: { mean: avg((e) => e.stepMs.mean), worst: Math.max(...reads.map((e) => e.stepMs.worst)) },
    errors: (last.errors ?? []).length,
  };
}
const strip = ({ last, ...r }) => ({ ...r, shortestWarning: Number.isFinite(r.shortestWarning) ? r.shortestWarning : null });

try {
  if (want('arena')) for (const n of [25, 100]) for (const mode of ['old', 'space', 'none']) log({ scenario: 'arena', n, mode, ...strip(await measure(arena(n, mode), { settle: 720 })) });
  if (want('melee')) {
    for (const mode of ['old', 'slots']) {
      const r = await measure(melee(10, mode, 2), { settle: 60, frames: 1800, every: 120 });
      const turns = r.last.entities.filter((e) => e.attack).map((e) => e.attack.turns);
      log({ scenario: 'melee', n: 10, mode, ...strip(r), turns: turns.length ? turns : undefined });
    }
  }
  if (want('ranged')) {
    const r = await measure(ranged(6, 1), { settle: 60, frames: 1200, every: 120 });
    const hero = r.last.entities.find((e) => e.definition === 'hero');
    log({ scenario: 'ranged', n: 6, ...strip(r), gunnerGaps: r.last.entities.filter((e) => e.tags.includes('gunner')).map((g) => Math.round(gapOf(g, hero))) });
  }
  if (want('obstacles')) {
    const marks = [5, 10, 15, 30];
    for (const gap of [140, 200]) {
      for (const mode of ['old', 'space', 'none']) {
        const through = [];
        const { session } = await engine.startPlaytest(obstacles(12, mode, gap));
        let o;
        for (let i = 0; i < marks.length; i++) {
          await engine.playtest('advance', { session, frames: (marks[i] - (i ? marks[i - 1] : 0)) * 60 });
          o = (await engine.playtest('observe', { session, limit: 32 })).observation;
          through.push(o.entities.filter((e) => e.tags.includes('foe') && e.y > 680).length);
        }
        await engine.playtest('close', { session });
        log({ scenario: 'obstacles', n: 12, gap, mode, throughAt5_10_15_30s: through, overlappingNow: o.encounter.overlapping.now });
      }
    }
  }
  if (want('perf')) {
    for (const n of [25, 50, 100, 200, 300]) {
      for (const mode of ['old', 'space']) {
        const r = await measure(arena(n, mode), { settle: 120, frames: 600, every: 120 });
        log({ scenario: 'perf', n, mode, stepMs: r.stepMs, overlappingMean: r.overlappingMean });
      }
    }
  }
  if (want('boss')) {
    // Two 360 × 300 bosses among the swarm: the crowd grid keeps them aside rather than growing every cell to their size.
    for (const n of [100, 200]) {
      for (const bosses of [0, 2]) {
        const p = arena(n, 'space');
        for (let b = 0; b < bosses; b++) p.scenes[0].objects.push(box(`boss${b}`, 200 + b * 1000, 200, 360, 300, { tags: ['foe'], color: '#ef5350', behaviors: [freeBody(), chase(60, 'space')] }));
        const r = await measure(p, { settle: 120, frames: 600, every: 120 });
        log({ scenario: 'boss', n, bosses, stepMs: r.stepMs, overlappingMean: r.overlappingMean });
      }
    }
  }
} finally {
  await engine.close();
}
if (opt('json')) writeFileSync(opt('json'), JSON.stringify(results, null, 1));
