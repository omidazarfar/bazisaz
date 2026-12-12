// M3.C-Final review E: probes the transition test's tap after a screen resize, with the real recorder in Chromium.
// Variant "immediate": the win tap is sent right after the resize, before the recorder has stepped (and refitted).
// Variant "settled": the tap is sent once the recorder has written the new viewport (the committed refit).
// usage: node docs/milestones/evidence/m3c/final/transition-probe.mjs  (from the engine root, after npm run build)
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
import { launch, openPage, root } from '../../../../../scripts/browser.mjs';
import { transitionFixture } from '../../../../../scripts/m3c-fixtures.mjs';
const url = pathToFileURL(resolve(root, 'dist/index.html')).href;
const browser = await launch();
const results = [];
for (const variant of ['immediate', 'settled']) {
  const ctx = await browser.createBrowserContext();
  const { page } = await openPage(ctx, url, { project: transitionFixture(), viewport: { width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true }, fill: true, recorder: true, freshStorage: true, watermark: false });
  const h = await page.waitForFunction(() => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Start recording'), { timeout: 60000 });
  await h.asElement().click();
  await page.waitForFunction(() => window.__bazisazRecording && window.__game);
  const frame = () => page.evaluate(() => window.__bazisazRecorder.status().frame);
  const at = (oid) => page.evaluate((oid) => {
    const g = window.__game, r = g.app.canvas.getBoundingClientRect();
    const e = g.entities.find((x) => x.alive && x.def.id === oid);
    if (!e) return null;
    const p = g.worldToScreen({ x: e.x + e.width / 2, y: e.y + e.height / 2 });
    return { x: r.left + p.x * r.width / g.view.width, y: r.top + p.y * r.height / g.view.height, view: { ...g.view } };
  }, oid);
  const f0 = await frame();
  await page.waitForFunction((f) => window.__bazisazRecorder.status().frame >= f + 20, {}, f0);
  const viewports = () => page.evaluate(() => window.__bazisazRecording.inputs.filter((e) => e.type === 'viewport').length);
  const v0 = await viewports();
  await page.setViewport({ width: 390, height: 720, deviceScaleFactor: 1, hasTouch: true });
  if (variant === 'settled') await page.waitForFunction((n) => window.__bazisazRecording.inputs.filter((e) => e.type === 'viewport').length > n, { timeout: 10000 }, v0);
  const before = await frame();
  const w = await at('win');
  await page.touchscreen.tap(w.x, w.y);
  let scene = null;
  try { await page.waitForFunction(() => window.__game.scene.id === 'end', { timeout: 3000 }); scene = 'end'; } catch { scene = await page.evaluate(() => window.__game.scene.id); }
  const rec = await page.evaluate(() => ({ inputs: window.__bazisazRecording.inputs.slice(-4), view: { ...window.__game.view } }));
  results.push({ variant, frameAtTap: before, winComputedIn: w.view, viewAfter: rec.view, lastInputs: rec.inputs, sceneAfterTap: scene });
  await ctx.close();
}
await browser.close();
writeFileSync(resolve(root, 'docs/milestones/evidence/m3c/final/transition-probe.json'), JSON.stringify(results, null, 1));
console.log(JSON.stringify(results.map((r) => [r.variant, r.sceneAfterTap, r.winComputedIn, r.viewAfter])));
