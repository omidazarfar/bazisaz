// M4.A-Final: screenshots of one scene at real phone shapes (the runtime stretches the view to the screen, fill:true).
// usage: node scripts/m4a-viewport-shots.mjs <project.json> <outdir> [--scene id|name,...] [--sizes 390x844,412x880] [--frames 90]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, openPage, root } from './browser.mjs';
const [file, out, ...rest] = process.argv.slice(2);
if (!file || !out) { console.error('usage: m4a-viewport-shots.mjs <project.json> <outdir> [--scene a,b] [--sizes 390x844,412x880] [--frames 90]'); process.exit(1); }
const opt = (k, d) => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : d; };
const sizes = opt('sizes', '390x844,412x880').split(',').map((s) => s.split('x').map(Number));
const frames = Number(opt('frames', 90));
const project = JSON.parse(readFileSync(file, 'utf8'));
const wanted = (opt('scene', '') || '').split(',').filter(Boolean);
const scenes = project.scenes.filter((s) => !wanted.length || wanted.includes(s.id) || wanted.includes(s.name));
mkdirSync(out, { recursive: true });
const browser = await launch();
try {
  for (const sc of scenes) for (const [w, h] of sizes) {
    const p = structuredClone(project); p.startScene = sc.id;
    const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project: p, manual: true, fill: true, freshStorage: true, viewport: { width: w, height: h } });
    await (await page.waitForFunction(() => Boolean(window.__game))).dispose();
    await page.evaluate(async () => { await new Promise(requestAnimationFrame); window.__game.fitToMount(); });
    await page.evaluate((n) => { const g = window.__game; for (let i = 0; i < n; i++) g.stepManualFrame(1 / 60); g.openScreen("levelup", true); for (let i = 0; i < 10; i++) g.stepManualFrame(1 / 60); g.app.render(); }, frames);
    const view = await page.evaluate(() => ({ ...window.__game.view }));
    const name = `${sc.id}-${w}x${h}.png`;
    writeFileSync(resolve(out, name), await page.screenshot({ type: 'png' }));
    console.log(name, JSON.stringify(view), errors.length ? 'errors: ' + errors.slice(0, 2).join(' | ') : '');
    await page.close();
  }
} finally { await browser.close(); }
