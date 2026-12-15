// M4.B: Lab screenshots of a game at phone-portrait while real taps are played (no state injected). usage: <project.json> <outdir> [--frames 3000] [--every 150]
import { PlaytestLab } from './playtest.mjs';
import { launch, openPage, root } from './browser.mjs';
import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const [file, out, ...rest] = process.argv.slice(2), opt = (k, d) => (rest.includes('--' + k) ? rest[rest.indexOf('--' + k) + 1] : d);
const project = JSON.parse(readFileSync(file, 'utf8')), FRAMES = Number(opt('frames', 3000)), EVERY = Number(opt('every', 150));
mkdirSync(out, { recursive: true });
const browser = await launch();
const lab = new PlaytestLab(async (p) => { const ctx = await browser.createBrowserContext(); const played = await openPage(ctx, pathToFileURL(resolve(root, 'dist/index.html')).href, { project: p, manual: true, freshStorage: true, viewport: { width: 390, height: 844 } }); await played.page.waitForFunction(() => window.__game); return { ...played, dispose: () => ctx.close() }; }, async () => ({ fixture: true }));
try {
  const s = await lab.start(project, { layout: 'phone-portrait', seed: 42 });
  const shot = async (name) => { const o = await lab.observe({ session: s.session, mode: 'screenshot' }); writeFileSync(resolve(out, name + '.png'), o.png); };
  await shot('00-start');
  let r = await lab.advance({ session: s.session, frames: 30, inputs: [] });
  // tap the play button wherever the receipt says it is
  r = await lab.advance({ session: s.session, frames: 3, inputs: [{ frame: r.frame, type: 'tap', x: 360, y: 855 }] });
  if (r.taps?.[0]?.nearest) r = await lab.advance({ session: s.session, frames: 3, inputs: [{ frame: r.frame, type: 'tap', x: r.taps[0].nearest.centre[0], y: r.taps[0].nearest.centre[1] }] });
  console.log('after play tap:', r.scene, JSON.stringify(r.taps));
  for (let at = 0; at < FRAMES; at += EVERY) {
    const inputs = []; for (let k = 0; k < EVERY; k += 37) inputs.push({ frame: r.frame + k, type: 'tap', x: 120 + (((at + k) * 173) % 480), y: 300 + (((at + k) * 229) % 700) });
    r = await lab.advance({ session: s.session, frames: EVERY, inputs });
    await shot(String(at + EVERY).padStart(5, '0') + '-' + r.scene);
  }
} finally { await lab.close?.(); await browser.close(); }
