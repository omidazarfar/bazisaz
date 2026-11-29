// How long a step and a frame of Night Survivors take with 300 enemies on screen, measured the way
// scripts/stress.smoke.mjs measures (Game.startProfile, the clock stepped by hand). The run is set to minute 8
// with a hero who cannot die, left to fill up with enemies, then measured with every weapon at level 3.
//   node examples/night-survivors/perf.mjs
import { readFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { launch, openPage, root } from '../../scripts/lib.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const project = JSON.parse(readFileSync(resolve(root, 'examples/night-survivors.json'), 'utf8'));
project.startScene = 'play';
const browser = await launch();
const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project, viewport: { width: 405, height: 720, deviceScaleFactor: 1 } });
await page.waitForFunction(() => window.__game, { timeout: 60000 });
const result = await page.evaluate(() => {
  const g = window.__game;
  g.app.ticker.stop();
  for (let i = 0; i < 30; i++) g.advance(1 / 60);
  // Filled up with the weapons put away and a hero who cannot die; then measured with every weapon at level 3.
  const weapons = (level) => {
    // The five weapons are the upgrades lvl.1 to lvl.5.
    for (let w = 1; w <= 5; w++) g.setValueOf(`lvl.${w}`, level);
    g.callFunction('recompute', [], {});
  };
  weapons(0);
  const enemies = () => g.entities.filter((e) => e.alive && e.def.tags.includes('enemy')).length;
  let steps = 0;
  while (enemies() < 300 && steps < 60 * 240) {
    g.setValueOf('hp', 100000);
    g.setValueOf('time', 480);
    g.advance(1 / 60);
    steps += 1;
  }
  const count = enemies();
  // One measure: 180 frames, the hero kept alive; the logic per frame (two steps of 1/120 s) and the drawing apart.
  const gl = g.app.renderer.gl;
  const pixel = new Uint8Array(4);
  const measure = () => {
    g.startProfile();
    for (let i = 0; i < 180; i++) {
      g.setValueOf('hp', 100000);
      g.setValueOf('time', 480);
      g.advance(1 / 60);
    }
    const p = g.readProfile();
    const t0 = performance.now();
    for (let i = 0; i < 30; i++) {
      g.app.render();
      gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    }
    const parts = Object.entries(p.ms).map(([part, ms]) => [part, +(part.startsWith('frame:') ? ms / p.frames : ms / p.steps).toFixed(2)]).sort((x, y) => y[1] - x[1]).slice(0, 5);
    return { enemiesAtEnd: enemies(), objects: g.entities.length, logicPerFrameMs: +((p.stepMs / p.frames)).toFixed(2), stepMs: +(p.stepMs / p.steps).toFixed(2), worstStepMs: +p.worst.toFixed(2), drawMs: +((performance.now() - t0) / 30).toFixed(2), parts };
  };
  // The crowd on its own: 300 enemies chasing, nothing firing.
  const crowd = measure();
  // Then every weapon at level 3 (they thin the crowd quickly; the minute-8 waves keep coming).
  weapons(3);
  const fighting = measure();
  g.app.ticker.start();
  return { enemies: count, filledAfterSeconds: +(steps / 60).toFixed(1), crowd, fighting };
});
await page.screenshot({ path: resolve(here, 'shots', 'perf-300.png') });
await browser.close();
console.log(JSON.stringify({ ...result, errors }, null, 1));
