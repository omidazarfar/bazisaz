// Games seen from above (2026-12-16): a character that faces four ways (`faces`), things that stand on the ground
// drawn nearer or further by their feet (`stands`), and a picture chosen by a value changing on a paused screen.
// Run `npm run build` first.   node scripts/topdown.smoke.mjs
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { launch, openPage, root } from './lib.mjs';
import { loadEngine } from './catalogue/build.mjs';

const engine = await loadEngine();
const { validateProject } = engine.validate;

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const ways = ['down', 'up', 'left', 'right'];
const assets = Object.fromEntries([...ways.flatMap((w) => [`${w}0`, `${w}1`]), 'a', 'b', 'c'].map((k) => [k, { type: 'image', src: PIXEL }]));
const faces = Object.fromEntries(ways.map((w) => [w, [`${w}0`, `${w}1`]]));
const thing = (id, x, y, w, h, more = {}) => ({ id, name: id, x, y, width: w, height: h, visual: { kind: 'rect', color: '#447744' }, tags: [], visible: true, behaviors: [], ...more });
const project = {
  formatVersion: 3, meta: { name: 'Top down', orientation: 'portrait', width: 720, height: 1280, background: '#335533' },
  app: { appId: 'com.example.topdown', versionCode: 1, versionName: '1.0', icon: null },
  ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
  sound: false, assets, variables: [], textVariables: [], lists: [], startScene: 's',
  scenes: [{ id: 's', name: 'S', width: 720, height: 1280, background: null, music: null, gravity: 0, prefabs: [], objects: [
    thing('ground', 0, 0, 720, 1280),
    thing('hero', 300, 700, 60, 60, { stands: true, visual: { kind: 'image', asset: 'down0', faces, fps: 8 }, behaviors: [{ type: 'steer', speed: 300, control: 'stick', upTag: '', downTag: '', leftTag: '', rightTag: '', face: false }] }),
    thing('tree', 280, 500, 100, 150, { stands: true }),
    thing('cloud', 0, 0, 720, 1280, { z: 2 }),
    thing('icon', 20, 20, 60, 60, { fixed: true, visual: { kind: 'image', asset: 'a', frames: ['b', 'c'], frameBy: 'pic' }, values: { pic: 0 } }),
    thing('button', 600, 20, 80, 80, { fixed: true }),
  ], rules: [
    { id: 'r1', when: { type: 'tapObject', target: { by: 'id', id: 'button' } }, condition: null, then: [{ type: 'setValue', target: { by: 'id', id: 'icon' }, name: 'pic', op: 'set', amount: 2 }, { type: 'pause' }] },
  ] }],
};

const problems = validateProject(project);
check('the platform accepts `faces` and `stands`', problems.length === 0, JSON.stringify(problems).slice(0, 400));
const broken = structuredClone(project);
broken.scenes[0].objects[1].visual.faces.left[1] = 'nowhere';
check('a picture missing from one of the four ways is reported', validateProject(broken).some((m) => String(m).includes('nowhere')));

await engine.close();
const browser = await launch();
try {
  const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project, viewport: { width: 360, height: 640 }, freshStorage: true, manual: true });
  await page.waitForFunction(() => window.__game, { timeout: 60000 });
  const seen = await page.evaluate(() => {
    const g = window.__game;
    const find = (id) => g.entities.find((e) => e.def.id === id);
    const hero = find('hero');
    const name = () => [...g.textures].find(([, t]) => t.texture === hero.view.texture)?.[0] ?? Object.entries(hero.faces).map(([w, set]) => (set.includes(hero.view.texture) ? w + set.indexOf(hero.view.texture) : '')).join('');
    const key = (code, down) => document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
    const step = (n) => { for (let i = 0; i < n; i++) g.stepManualFrame(1 / 60); };
    const order = () => g.world.children.filter((c) => [find('ground'), hero, find('tree'), find('cloud')].some((e) => e.view === c)).map((c) => g.entities.find((e) => e.view === c).def.id).join(' ');
    const out = { start: name(), below: null, walked: {} };
    step(5);
    out.below = order();
    for (const [way, code] of [['right', 'ArrowRight'], ['left', 'ArrowLeft'], ['up', 'ArrowUp']]) {
      key(code, true); step(20); const seen = new Set(); for (let i = 0; i < 20; i++) { step(1); seen.add(name()); } key(code, false); step(20);
      out.walked[way] = { walking: [...seen].sort().join(' '), standing: name() };
    }
    [hero.x, hero.y] = [300, 520];
    step(2);
    out.behind = order();
    return out;
  });
  check('it starts facing the player', seen.start === 'down0', seen.start);
  for (const way of ['right', 'left', 'up']) {
    check(`walking ${way} shows both steps of that way`, seen.walked[way].walking === `${way}0 ${way}1`, JSON.stringify(seen.walked[way]));
    check(`stopped, it stands facing ${way}`, seen.walked[way].standing === `${way}0`, JSON.stringify(seen.walked[way]));
  }
  check('lower on the screen than the tree: drawn in front of it', seen.below === 'ground tree hero cloud', seen.below);
  check('further up than the foot of the tree: drawn behind it, ground and cloud keep their places', seen.behind === 'ground hero tree cloud', seen.behind);

  const icon = await page.evaluate(() => {
    const g = window.__game;
    const e = g.entities.find((x) => x.def.id === 'icon');
    const which = () => e.frames.indexOf(e.view.texture);
    const before = which();
    const rect = g.app.canvas.getBoundingClientRect();
    const init = { pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: rect.left + 640 * rect.width / g.view.width, clientY: rect.top + 60 * rect.height / g.view.height, button: 0, bubbles: true, cancelable: true };
    document.getElementById('game').dispatchEvent(new PointerEvent('pointerdown', { ...init, buttons: 1 }));
    window.dispatchEvent(new PointerEvent('pointerup', { ...init, buttons: 0 }));
    for (let i = 0; i < 4; i++) g.stepManualFrame(1 / 60);
    return { before, after: which(), paused: g.paused };
  });
  check('a picture chosen by a value follows it on a paused screen', icon.before === 0 && icon.after === 2 && icon.paused, JSON.stringify(icon));
  check('no page errors', errors.length === 0, errors.join(' | '));
} finally { await browser.close(); }
console.log(failed ? `${failed} failed` : 'All passed');
process.exit(failed ? 1 : 0);
