// Parts of one panel keep their places on tall phones without an `anchor` on every part (2026-12-16).
// A card sits on a big backdrop, the card has a text and an icon that overhangs it, and a title sits just above the backdrop (the case that drifted).
// For three phone shapes, every part's offset from the panel it belongs to must equal its design offset.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { launch, openPage, root } from './lib.mjs';

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const box = (id, x, y, w, h, more = {}) => ({ id, name: id, x, y, width: w, height: h, visual: { kind: 'rect', color: '#446' }, tags: [], visible: true, behaviors: [], fixed: true, ...more });
const text = (id, x, y, t) => ({ id, name: id, x, y, width: 0, height: 0, visual: { kind: 'text', text: t, color: '#fff', size: 40, weight: 'bold', align: 'center' }, tags: [], visible: true, behaviors: [], fixed: true });
const project = {
  formatVersion: 3, meta: { name: 'Panels', fontFamily: 'DM Sans', orientation: 'portrait', width: 720, height: 1280, background: '#335533' },
  app: { appId: 'com.example.panels', versionCode: 1, versionName: '1.0', icon: null },
  ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
  sound: false, assets: { a: { type: 'image', src: PIXEL } }, variables: [], textVariables: [], lists: [], startScene: 's',
  scenes: [{ id: 's', name: 'S', width: 720, height: 1280, background: null, music: null, gravity: 0, prefabs: [], rules: [], objects: [
    box('backdrop', 60, 700, 600, 540),                        // big panel low on the screen
    text('title', 360, 640, 'Choose'),                          // above the panel
    box('card', 100, 780, 240, 300),                            // a card on the panel
    text('card-text', 220, 1000, 'Sword'),                       // inside the card
    box('icon', 200, 720, 40, 80, { visual: { kind: 'image', asset: 'a' } }), // overhangs the card's top edge
    box('card2', 380, 780, 240, 300),
    text('card2-text', 500, 1000, 'Bow'),
    box('retry', 250, 1110, 220, 90),                           // button low on the panel
    text('retry-text', 360, 1155, 'Retry'),
  ] }],
};
const parts = { card: ['card-text', 'icon'], card2: ['card2-text'], retry: ['retry-text'], backdrop: ['card', 'card2', 'retry', 'title'] };
import { loadEngine } from './catalogue/build.mjs';
const eng = await loadEngine();
check('the test project is valid', eng.validate.validateProject(project).length === 0);
await eng.close();
const browser = await launch();
try {
  for (const [w, h] of [[360, 640], [390, 844], [412, 915]]) {
    const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project, viewport: { width: w, height: h }, freshStorage: true, manual: true, fill: true });
    await page.waitForFunction(() => window.__game, { timeout: 20000 });
    await page.evaluate(async () => { await new Promise(requestAnimationFrame); window.__game.fitToMount(); for (let i = 0; i < 5; i++) window.__game.stepManualFrame(1 / 60); });
    const pos = await page.evaluate(() => Object.fromEntries(window.__game.entities.map((e) => [e.def.id, [e.x, e.y]])));
    const base = Object.fromEntries(project.scenes[0].objects.map((o) => [o.id, [o.x, o.y]]));
    const bad = [];
    for (const [owner, kids] of Object.entries(parts)) for (const k of kids) {
      const dx = pos[k][0] - pos[owner][0] - (base[k][0] - base[owner][0]), dy = pos[k][1] - pos[owner][1] - (base[k][1] - base[owner][1]);
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) bad.push(`${k} drifts ${Math.round(dx)},${Math.round(dy)} from ${owner}`);
    }
    check(`${w}x${h}: every part of a panel keeps its place`, bad.length === 0, bad.join('; '));
    check(`${w}x${h}: no page errors`, errors.length === 0, errors.join(' | '));
    await page.close();
  }
} finally { await browser.close(); }
if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('All checks passed.');
process.exit(0);
