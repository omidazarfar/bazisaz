// Increment C (milestone 2): what sequences, tutorials, guidance and input gates cost, and what they own.
//
//   npm run build && node scripts/benchmarks/c-onboarding-bench.mjs [--baseline <dist/index.html of another build>]
//
// Headless Chrome on this machine: the numbers compare settings and builds with each other; they are not a phone.
// Each case plays 20 s (1200 frames at 60 fps, manual clock) of a game of 120 moving objects, three times, and reports
// the mean and 95th percentile of the time per game step (Game.startProfile), and the onboarding ownership counts.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
import { launch, openPage, root } from '../lib.mjs';
import { box, project } from './encounter-fixtures.mjs';

const args = process.argv.slice(2);
const baseline = args.includes('--baseline') ? args[args.indexOf('--baseline') + 1] : null;
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
const current = pathToFileURL(resolve(root, 'dist/index.html')).href;

const movers = Array.from({ length: 120 }, (_, i) => box(`m${i}`, 40 + (i % 12) * 55, 100 + Math.floor(i / 12) * 100, 30, 30, { tags: ['m'], behaviors: [{ type: 'mover', vx: 60 + (i % 7) * 10, vy: 40, atEdge: 'bounce' }] }));
const hero = box('hero', 320, 1100, 80, 80, { tags: ['hero'], behaviors: [{ type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'stop', oneWay: false }, { type: 'steer', speed: 300, control: 'stick', upTag: '', downTag: '', leftTag: '', rightTag: '', face: false }] });
// Off the screen, so the 32 'touch' sequences keep waiting (the movers bounce at the edges and never reach it).
const ghost = box('ghost', -600, -600, 20, 20, { tags: ['ghost'] });
const base = (extra = {}) => {
  const p = project('C bench', { width: 720, height: 1280, objects: [hero, ghost, ...movers], rules: [{ id: 'tick', when: { type: 'every', seconds: 0.5 }, condition: null, then: [{ type: 'setVariable', name: 'tick', op: 'add', amount: 1 }] }], ...extra }, ['tick', 'n']);
  p.app.appId = 'com.example.cbench';
  return p;
};
const tutorial = { id: 'bench', block: ['tap', 'swipe'], steps: [
  { id: 'a', text: 'Reach the top of the screen to go on', target: { by: 'id', id: 'hero' }, gesture: 'tap', when: { type: 'message', name: 'never' }, block: ['jump'] },
] };
const sequences = (n, kind) => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, autoStart: true, again: 'restart', steps:
  kind === 'waiting' ? [{ when: { type: 'touch', a: { by: 'id', id: 'hero' }, b: { by: 'id', id: 'ghost' } } }, { do: [{ type: 'setVariable', name: 'n', op: 'add', amount: 1 }] }]
    : kind === 'condition' ? [{ condition: { name: 'tick', op: '>=', value: 1e9 } }]
      : [{ wait: 0.05 + (i % 4) * 0.01 }, { do: [{ type: 'setVariable', name: 'n', op: 'add', amount: 1 }, { type: 'sequence', name: `s${i}`, op: 'restart' }] }] }));
const cases = [
  ['no onboarding (current build)', base(), current],
  ...(baseline ? [['no onboarding (baseline build)', base(), pathToFileURL(resolve(baseline)).href]] : []),
  ['a tutorial showing (ring, gesture, panel, gate)', base({ tutorials: [tutorial] }), current],
  ['32 sequences waiting on a touch trigger', base({ sequences: sequences(32, 'waiting') }), current],
  ['32 sequences waiting on a condition', base({ sequences: sequences(32, 'condition') }), current],
  ['32 sequences restarting every ~0.06 s (timers, events)', base({ sequences: sequences(32, 'timers') }), current],
  ['tutorial + 32 timer sequences', base({ tutorials: [tutorial], sequences: sequences(32, 'timers') }), current],
];

const browser = await launch();
const results = [];
try {
  for (const [name, p, url] of cases) {
    const runs = [];
    let own = null;
    for (let r = 0; r < 3; r++) {
      const ctx = await browser.createBrowserContext();
      const { page, errors } = await openPage(ctx, url, { project: p, manual: true, freshStorage: true, viewport: { width: 360, height: 640 } });
      await page.waitForFunction(() => window.__game);
      const m = await page.evaluate(() => {
        const g = window.__game;
        for (let i = 0; i < 60; i++) g.stepManualFrame(1 / 60);
        const times = [];
        let frameMs = 0;
        for (let i = 0; i < 1200; i++) {
          const t0 = performance.now();
          g.stepManualFrame(1 / 60);
          const dt = performance.now() - t0;
          times.push(dt);
          frameMs += dt;
        }
        times.sort((a, b) => a - b);
        const o = g.readOnboarding?.() ?? null;
        const memo = (g.ruleTruth?.size ?? 0) + (g.ruleClock?.size ?? 0) + (g.ruleHeld?.size ?? 0) + (g.touching?.size ?? 0);
        return { meanFrameMs: frameMs / 1200, p95FrameMs: times[Math.floor(times.length * 0.95)], worstFrameMs: times.at(-1), own: o ? { runs: o.sequences.length, gates: o.inputBlocked.length, overlayObjects: o.counts.overlayObjects, triggerMemory: memo, endedKept: o.ended.sequences.length + o.ended.tutorials.length, counts: o.counts } : { triggerMemory: memo } };
      });
      if (errors.length) throw new Error(`${name}: ${errors.join('\n')}`);
      runs.push(m);
      own = m.own;
      await ctx.close();
    }
    const mean = (k) => runs.reduce((s, x) => s + x[k], 0) / runs.length;
    const row = { case: name, meanFrameMs: +mean('meanFrameMs').toFixed(3), p95FrameMs: +mean('p95FrameMs').toFixed(3), worstFrameMs: +Math.max(...runs.map((x) => x.worstFrameMs)).toFixed(2), runs: runs.map((x) => +x.meanFrameMs.toFixed(3)), owned: own };
    results.push(row);
    console.log(JSON.stringify(row));
  }
} finally {
  await browser.close();
}
if (out) writeFileSync(out, JSON.stringify({ machine: 'headless Chromium, this container', framesPerRun: 1200, runsPerCase: 3, results }, null, 2) + '\n');
