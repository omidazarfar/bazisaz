// Increment C (milestone 2): what sequences, tutorials, guidance and input gates cost, and what they own.
//
//   npm run build && node scripts/benchmarks/c-onboarding-bench.mjs [--baseline <dist/index.html of another build>]
//        [--compare <dist/index.html of another build>]   every case on both builds, runs interleaved (C final, §21)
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
const compare = args.includes('--compare') ? pathToFileURL(resolve(args[args.indexOf('--compare') + 1])).href : null;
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
// The C cases keep the game running while their card shows ("reading": "none"), as when they were first measured; the
// C final 2 cases below measure the reading phase itself.
const tutorial = { id: 'bench', reading: 'none', block: ['tap', 'swipe'], steps: [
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
  // C final: the words follow a target moving through a scrolling world, with HUD lines and a control to keep clear of.
  ['tutorial following a moving target (camera, HUD, control)', base({ width: 2400, objects: [
    { ...hero, behaviors: [...hero.behaviors, { type: 'camera', lock: 'free', smooth: 0 }] }, ghost, ...movers,
    box('runner', 400, 600, 90, 90, { tags: ['runner'], behaviors: [{ type: 'mover', vx: 140, vy: 0, atEdge: 'bounce' }] }),
    { ...box('hud1', 24, 24, 0, 0), fixed: true, visual: { kind: 'text', text: 'Sparks {tick}/6', color: '#ffffff', size: 34, align: 'left', outline: '#000000' } },
    { ...box('hud2', 24, 70, 0, 0), fixed: true, visual: { kind: 'text', text: 'Lives 3', color: '#ffffff', size: 30, align: 'left', outline: '#000000' } },
  ], rules: [{ id: 'tick', when: { type: 'every', seconds: 0.5 }, condition: null, then: [{ type: 'setVariable', name: 'tick', op: 'add', amount: 1 }] }, { id: 'follow', when: { type: 'every', seconds: 0.1 }, condition: null, then: [{ type: 'moveTo', target: { by: 'id', id: 'hero' }, x: { formula: 'tick * 30' }, y: 1000 }] }],
  tutorials: [{ id: 'chase', reading: 'none', steps: [{ id: 'c', text: 'Follow the runner to the door at the end', why: 'It knows the way', target: { by: 'id', id: 'runner' }, gesture: 'arrow', when: { type: 'message', name: 'never' } }] }] }), current],
  // C final 2 (§17): a lesson being read (the world held still, the card's clock running), its practice after Continue,
  // and a player going through cards with Continue and Skip again and again (owners, overlays and timers must not grow).
  ['C2: a lesson being read (world frozen, card animating)', base({ tutorials: [{ id: 'read', steps: [{ id: 'r', text: 'Drones chase you: keep moving', why: 'They are slow', target: { by: 'id', id: 'hero' } }] }] }), current],
  ['C2: a lesson in practice after Continue', base({ tutorials: [{ id: 'prac', steps: [{ id: 'p', text: 'Reach the top of the screen', target: { by: 'id', id: 'hero' }, gesture: 'arrow', when: { type: 'message', name: 'never' } }] }] }), current, `if (i === 40) { const b = g.readOnboarding()?.tutorial?.continueButton; if (b) g.tap(b.x + b.width / 2, b.y + b.height / 2); }`],
  // Matched on every build (C final resource audit): only what both builds have — a tap in the middle (it goes on in
  // both: "Tap to continue" before C final 2, a tap after 0.6 s since), the skip and replay commands. The first version
  // of this case looked for `continueButton`, which the C-final build has not: there it built 1 card, here 22.
  ['C2: cards gone through again and again (4 cards, tapped on, skipped, replayed)', base({ tutorials: [{ id: 'cyc', start: 'always', steps: [0, 1, 2, 3].map((k) => ({ id: `c${k}`, text: `Card ${k + 1}: read me` })) }] }), current, `if (i % 45 === 44) { const t = g.tutorials.active; if (!t) g.tutorials.command('cyc', 'replay'); else if ((i / 45) % 7 === 6) g.tutorials.command('cyc', 'skip'); else g.tap(); }`],
];
// With --compare, each case also runs on the other build (the previous C build), alternating builds run by run.
const plan = compare ? cases.filter(([, , url]) => url === current).flatMap(([name, p, , drive]) => [[name, p, current, 'current', drive], [name, p, compare, 'previous C', drive]]) : cases.map(([name, p, url, drive]) => [name, p, url, 'current', drive]);

const browser = await launch();
const results = [];
try {
  for (const [name, p, url, build, drive] of plan) {
    const runs = [];
    let own = null;
    for (let r = 0; r < 3; r++) {
      const ctx = await browser.createBrowserContext();
      const { page, errors } = await openPage(ctx, url, { project: p, manual: true, freshStorage: true, viewport: { width: 360, height: 640 } });
      await page.waitForFunction(() => window.__game);
      // Heap (C final, §21): garbage collected before and after the measured frames. `heapGrewKB` (before the second
      // collection) is a rough upper view of what the frames allocated and was not yet collected; `heapRetainedKB` (after
      // it) is what they kept. Not an allocation count: V8 may collect during the frames.
      const cdp = await page.createCDPSession();
      const heap = async (gc) => {
        if (gc) await cdp.send('HeapProfiler.collectGarbage');
        return (await cdp.send('Runtime.getHeapUsage')).usedSize;
      };
      await page.evaluate(() => { for (let i = 0; i < 60; i++) window.__game.stepManualFrame(1 / 60); });
      const heap0 = await heap(true);
      const m = await page.evaluate((drive) => {
        const g = window.__game;
        // A case's player (C final 2): taps Continue or Skip, or replays, at given frames; outside the timed step.
        const act = drive ? new Function('g', 'i', drive) : null;
        const times = [];
        let frameMs = 0;
        for (let i = 0; i < 1200; i++) {
          if (act) act(g, i);
          const t0 = performance.now();
          g.stepManualFrame(1 / 60);
          const dt = performance.now() - t0;
          times.push(dt);
          frameMs += dt;
        }
        times.sort((a, b) => a - b);
        const o = g.readOnboarding?.() ?? null;
        const memo = (g.ruleTruth?.size ?? 0) + (g.ruleClock?.size ?? 0) + (g.ruleHeld?.size ?? 0) + (g.touching?.size ?? 0);
        return { meanFrameMs: frameMs / 1200, p95FrameMs: times[Math.floor(times.length * 0.95)], worstFrameMs: times.at(-1), own: o ? { runs: o.sequences.length, gates: o.inputBlocked.length, overlayObjects: o.counts.overlayObjects, overlayBuilt: o.counts.tutorials?.overlayBuilt ?? null, triggerMemory: memo, endedKept: o.ended.sequences.length + o.ended.tutorials.length, endedPeak: g.sequences.endedKept?.() ?? null, instances: g.entities.length, waitingActions: g.waiting.length, queuedTutorials: o.tutorialQueue?.length ?? null, freezeOwners: o.frozen?.owners?.length ?? 0, frozenSeconds: o.frozenSeconds ?? null, gameTime: +g.time.toFixed(2), overlayChildren: g.tutorials.view.children.length, endedTutorials: o.ended.tutorials.length, counts: o.counts } : { triggerMemory: memo, instances: g.entities.length } };
      }, drive ?? null);
      m.heapGrewKB = ((await heap(false)) - heap0) / 1024;
      m.heapRetainedKB = ((await heap(true)) - heap0) / 1024;
      if (errors.length) throw new Error(`${name}: ${errors.join('\n')}`);
      runs.push(m);
      own = m.own;
      await ctx.close();
    }
    const mean = (k) => runs.reduce((s, x) => s + x[k], 0) / runs.length;
    // The same work on both builds? (cards built in each run; a comparison of builds that did not build the same
    // number of cards is not a like-for-like one.)
    const built = runs.map((x) => x.own?.overlayBuilt ?? null);
    const row = { case: name, build, cardsBuilt: built, meanFrameMs: +mean('meanFrameMs').toFixed(3), p95FrameMs: +mean('p95FrameMs').toFixed(3), worstFrameMs: +Math.max(...runs.map((x) => x.worstFrameMs)).toFixed(2), runs: runs.map((x) => +x.meanFrameMs.toFixed(3)), heapGrewKB: +mean('heapGrewKB').toFixed(1), heapRetainedKB: +mean('heapRetainedKB').toFixed(1), owned: own };
    const twin = compare ? results.find((r) => r.case === name && r.build !== build) : null;
    if (twin) {
      row.matchedWith = twin.build;
      row.matched = JSON.stringify(twin.cardsBuilt) === JSON.stringify(row.cardsBuilt);
      twin.matched = row.matched;
      if (!row.matched) console.log(`NOT MATCHED: "${name}" built ${JSON.stringify(twin.cardsBuilt)} cards on ${twin.build} and ${JSON.stringify(row.cardsBuilt)} on ${build}; do not compare its numbers`);
    }
    results.push(row);
    console.log(JSON.stringify(row));
  }
} finally {
  await browser.close();
}
if (out) writeFileSync(out, JSON.stringify({ machine: 'headless Chromium, this container', framesPerRun: 1200, runsPerCase: 3, results }, null, 2) + '\n');
