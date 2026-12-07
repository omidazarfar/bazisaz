// What building a tutorial card costs (C final resource audit, part 4: should the card be reused rather than rebuilt?).
//
//   npm run build && node scripts/benchmarks/c-card-cost.mjs [--out <file>]
//
// The card is built when a step shows and once more when its reading ends (Continue → practice: the same words, the
// Continue button becomes "Your turn!"). This times, in headless Chromium on this machine (not a phone):
//   render only      — drawing a frame with the card already there (the steady cost);
//   rebuild + render — the card destroyed and built again, then the first frame drawn (its text measured and its text
//                      textures drawn and uploaded again): what a reading→practice switch costs once;
// and the JS heap after 500 rebuilds (garbage collected), to see whether rebuilding keeps anything.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
import { launch, openPage, root } from '../lib.mjs';
import { box, project } from './encounter-fixtures.mjs';

const args = process.argv.slice(2);
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
const url = pathToFileURL(resolve(root, 'dist/index.html')).href;
const p = project('card cost', { width: 720, height: 1280, objects: [box('hero', 320, 900, 80, 80, { tags: ['hero'] })], rules: [], tutorials: [{ id: 'm', start: 'always', steps: [
  { id: 'a', text: 'Collect the sparks to open the door', why: 'The door needs six', target: { by: 'id', id: 'hero' }, gesture: 'tap', when: { type: 'message', name: 'never' } },
] }] }, []);
p.app.appId = 'com.example.cardcost';

const browser = await launch();
try {
  const { page, errors } = await openPage(browser, url, { project: p, manual: true, freshStorage: true, viewport: { width: 360, height: 640 } });
  await page.waitForFunction(() => window.__game);
  const cdp = await page.createCDPSession();
  const gc = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
  await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 30; i++) { g.stepManualFrame(1 / 60); g.app.render(); } });
  const time = (rebuild, n) => page.evaluate(({ rebuild, n }) => {
    const g = window.__game;
    const t = g.tutorials;
    const a = t.active;
    const step = a.tutorial.steps[a.step];
    const ms = [];
    for (let i = 0; i < n; i++) {
      const t0 = performance.now();
      if (rebuild) { const at = t.cardAt; t.build(a, step); t.cardAt = at; t.enterAge = 1; }
      g.tutorials.draw(0);
      g.app.render();
      ms.push(performance.now() - t0);
    }
    ms.sort((x, y) => x - y);
    const q = (f) => +ms[Math.min(ms.length - 1, Math.floor(ms.length * f))].toFixed(3);
    return { n, meanMs: +(ms.reduce((s, x) => s + x, 0) / n).toFixed(3), p50: q(0.5), p95: q(0.95), max: q(1) };
  }, { rebuild, n });
  // Interleaved, three rounds each, so a slow moment of the machine falls on both.
  const rows = { renderOnly: [], rebuildAndRender: [] };
  for (let r = 0; r < 3; r++) { rows.renderOnly.push(await time(false, 200)); rows.rebuildAndRender.push(await time(true, 200)); }
  await time(true, 50);
  const h0 = await gc();
  await time(true, 500);
  const h1 = await gc();
  const census = await page.evaluate(() => { const r = window.__game.app.renderer; let live = 0; for (const k in r.graphicsContext._managedContexts.items) if (r.graphicsContext._managedContexts.items[k]) live++; return { contextsLive: live, built: window.__game.tutorials.stats.overlayBuilt }; });
  const result = { machine: 'headless Chromium, this container (software WebGL; not a phone)', ...rows, heapAfter500RebuildsKB: +((h1 - h0) / 1024).toFixed(1), census };
  console.log(JSON.stringify(result, null, 2));
  if (errors.length) throw new Error(errors.join('\n'));
  if (out) writeFileSync(out, JSON.stringify(result, null, 2) + '\n');
} finally {
  await browser.close();
}
