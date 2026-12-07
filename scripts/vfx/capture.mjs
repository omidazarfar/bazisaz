// Pictures of the showcase (scripts/vfx/showcase.mjs) mid-effect, on any build of the player: for each preset button,
// tap it, step the game by hand and take a picture at `--at` seconds. Used for the D baseline (DIST = a build of the
// engine before D) and the D evidence.
//
//   CHROME_PATH=… node scripts/vfx/capture.mjs <project.json> <out dir> [--dist <dist dir>] [--scene id] [--at 0.1]
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, openPage, root } from '../lib.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const [file, out] = args;
const dist = resolve(opt('--dist', resolve(root, 'dist')));
const at = Number(opt('--at', '0.1'));
const project = JSON.parse(readFileSync(file, 'utf8'));
const sceneId = opt('--scene', project.startScene);
project.startScene = sceneId;
mkdirSync(out, { recursive: true });

const browser = await launch();
const ctx = await browser.createBrowserContext();
const { page, errors } = await openPage(ctx, pathToFileURL(resolve(dist, 'index.html')).href, { project, manual: true, freshStorage: true, viewport: { width: 360, height: 640 } });
await page.waitForFunction(() => window.__game || document.querySelector('.load-error'), { timeout: 120000 });
const step = (seconds) => page.evaluate((n) => { for (let i = 0; i < n; i++) window.__game.stepManualFrame(1 / 60); window.__game.app.render(); }, Math.max(1, Math.round(seconds * 60)));
await step(0.5);
const scene = project.scenes.find((s) => s.id === sceneId);
const buttons = scene.objects.filter((o) => o.id.startsWith('b-'));
const k = 360 / 720;
const shots = [];
for (const b of buttons) {
  await page.mouse.click((b.x + b.width / 2) * k, (b.y + b.height / 2) * k);
  await step(at);
  const name = b.id.slice(2);
  const path = `${out}/${sceneId}-${name}.png`;
  await page.screenshot({ path });
  shots.push(path);
  await step(1.6);
}
const state = await page.evaluate(() => window.__game.getState().vfx ?? null);
console.log(JSON.stringify({ shots: shots.length, errors, vfx: state && { started: state.started, released: state.released, dropped: state.dropped } }));
await browser.close();
