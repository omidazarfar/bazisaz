// Gaps an agent met while making a whole game (Village Survivors, 2026-12-18), each closed in the engine:
//  1. angles in formulas: sin, cos, angle(dx, dy), dist(dx, dy);
//  2. a `value` trigger counts an object even when another rule removed it in the same frame (the order of the
//     rules no longer decides whether "when its life reaches 0" happens: a totem that was never counted);
//  3. `setBehavior` can change a group setting: an enemy chasing a shrine goes after the player instead;
//  4. `barOf`: every object shows its own bar for one of its own values (life kept in a value `hp`);
//  5. the `signpost` behavior shows the way to a goal off the screen, and hides when it is near;
//  6. a thumb that lands on a tappable enemy still steers the hero (the joystick), on a phone.
// Run `npm run build` first.   node scripts/agent-gaps.smoke.mjs
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { launch, openPage, root } from './lib.mjs';
import { loadEngine } from './catalogue/build.mjs';

const engine = await loadEngine();
const { validateProject } = engine.validate;
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const thing = (id, x, y, w, h, more = {}) => ({ id, name: id, x, y, width: w, height: h, visual: { kind: 'rect', color: '#447744' }, tags: [], visible: true, behaviors: [], ...more });
const tag = (t) => ({ by: 'tag', tag: t });
const v = (name, amount) => ({ type: 'setVariable', name, op: 'set', amount: { formula: amount } });
const game = (objects, rules, variables, prefabs = []) => ({
  formatVersion: 3, meta: { name: 'Gaps', orientation: 'portrait', width: 720, height: 1280, background: '#223344' },
  app: { appId: 'com.example.gaps', versionCode: 1, versionName: '1.0', icon: null },
  ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
  sound: false, assets: {}, variables: variables.map((name) => ({ name, initial: 0, saved: false })), textVariables: [], lists: [], startScene: 's',
  scenes: [{ id: 's', name: 'S', width: 2400, height: 2400, background: null, music: null, gravity: 0, prefabs, objects, rules }],
});
const steer = { type: 'steer', speed: 300, control: 'stick', upTag: '', downTag: '', leftTag: '', rightTag: '', face: false };
const hero = (x, y) => thing('hero', x, y, 60, 60, { tags: ['player'], behaviors: [steer, { type: 'camera', smoothing: 0 }] });

// 1, 2, 3, 4, 5 in one scene.
const one = game([
  hero(600, 1000),
  thing('a', 100, 1000, 40, 40, { tags: ['a'] }), thing('b', 2200, 1000, 40, 40, { tags: ['b'] }),
  thing('runner', 1100, 300, 50, 50, { tags: ['runner'], behaviors: [{ type: 'chase', targetTag: 'a', speed: 200 }] }),
  thing('goal', 2000, 1000, 80, 80, { tags: ['goal'] }),
  thing('sign', 0, 0, 40, 40, { tags: ['sign'], behaviors: [{ type: 'signpost', fromTag: 'player', toTag: 'goal', distance: 200, hideWithin: 500 }] }),
  ...[0, 1, 2, 3].map((k) => thing(`e${k}`, 400 + k * 120, 200, 50, 50, { tags: ['enemy'], values: { hp: 10 }, barOf: 'hp' })),
], [
  { id: 'maths', when: { type: 'start' }, condition: null, then: [v('s', 'sin(90)'), v('c', 'cos(180)'), v('a1', 'angle(0, 5)'), v('a2', 'angle(-3, 0)'), v('d', 'dist(3, 4)')] },
  // The order that lost the count: the watcher first, the blow after it, the removal last.
  { id: 'counted', when: { type: 'value', target: tag('enemy'), name: 'hp', op: '<=', value: 0 }, condition: null, then: [{ type: 'setVariable', name: 'count', op: 'add', amount: 1 }] },
  { id: 'half', when: { type: 'every', seconds: 0.2 }, condition: { name: 'half', op: '==', value: 0 }, then: [{ type: 'setValue', target: tag('enemy'), name: 'hp', op: 'set', amount: 5 }, { type: 'setVariable', name: 'half', op: 'set', amount: 1 }] },
  { id: 'blow', when: { type: 'every', seconds: 0.6 }, condition: { name: 'half', op: '==', value: 1 }, then: [{ type: 'setValue', target: tag('enemy'), name: 'hp', op: 'set', amount: 0 }] },
  { id: 'kill', when: { type: 'value', target: tag('enemy'), name: 'hp', op: '<=', value: 0 }, condition: null, then: [{ type: 'destroy', target: 'first' }] },
  { id: 'turn', when: { type: 'every', seconds: 0.5 }, condition: { name: 'turned', op: '==', value: 0 }, then: [{ type: 'setBehavior', target: tag('runner'), behavior: 'chase', setting: 'targetTag', op: 'set', amount: 0, group: 'b' }, { type: 'setVariable', name: 'turned', op: 'set', amount: 1 }] },
], ['s', 'c', 'a1', 'a2', 'd', 'count', 'half', 'turned']);
const problems = validateProject(one);
check('the platform accepts the new formulas, signpost, barOf and a group in setBehavior', problems.length === 0, JSON.stringify(problems).slice(0, 500));
const wrong = structuredClone(one);
wrong.scenes[0].rules.find((r) => r.id === 'turn').then[0] = { type: 'setBehavior', target: tag('runner'), behavior: 'chase', setting: 'targetTag', op: 'set', amount: 0 };
check('a group setting without "group" is reported', validateProject(wrong).some((m) => String(m).includes('group')), JSON.stringify(validateProject(wrong)).slice(0, 300));

// 6: enemies that can be tapped, walking under the thumb.
const six = game([
  hero(330, 900),
  ...Array.from({ length: 12 }, (_, k) => thing(`m${k}`, 40 + (k % 4) * 170, 980 + Math.floor(k / 4) * 90, 80, 80, { tags: ['enemy'], behaviors: [{ type: 'chase', targetTag: 'player', speed: 20 }] })),
], [{ id: 'aim', when: { type: 'tapObject', target: tag('enemy') }, condition: null, then: [{ type: 'setVariable', name: 'tapped', op: 'add', amount: 1 }] }], ['tapped']);
check('the crowd game is valid', validateProject(six).length === 0, JSON.stringify(validateProject(six)).slice(0, 300));
await engine.close();

const browser = await launch();
try {
  const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project: one, viewport: { width: 360, height: 640 }, freshStorage: true, manual: true });
  await page.waitForFunction(() => window.__game, { timeout: 60000 });
  const seen = await page.evaluate(() => {
    const g = window.__game;
    const V = (k) => g.variables.get(k);
    const find = (id) => g.entities.find((e) => e.def.id === id);
    const step = (n) => { for (let i = 0; i < n; i++) g.stepManualFrame(1 / 60); };
    step(3);
    step(6);
    const bars = g.healthBars.bounds.width;
    const sign = find('sign');
    const signAt = { x: Math.round(sign.x + 20), y: Math.round(sign.y + 20), visible: sign.visible };
    step(21);
    const runner0b = find('runner').x;
    step(39);
    const runnerLater = find('runner').x;
    const hero = find('hero');
    hero.x = 1700;
    step(2);
    return { s: V('s'), c: V('c'), a1: V('a1'), a2: V('a2'), d: V('d'), count: V('count'), left: g.entities.filter((e) => e.alive && e.def.tags.includes('enemy')).length, bars, signAt, signNear: sign.visible, runner0: runner0b, runnerLater };
  });
  check('sin, cos, angle and dist work in degrees (0 right, 90 down)', Math.abs(seen.s - 1) < 1e-9 && Math.abs(seen.c + 1) < 1e-9 && seen.a1 === 90 && seen.a2 === 180 && seen.d === 5, JSON.stringify(seen));
  check('every enemy is counted when its life reaches 0, although "kill" removed it in that frame', seen.count === 4 && seen.left === 0, JSON.stringify(seen));
  check('each enemy shows its own bar for its value hp (barOf)', seen.bars > 100, JSON.stringify(seen));
  check('the signpost stands 200 px from the hero towards the goal, and shows', Math.abs(seen.signAt.x - 830) <= 2 && Math.abs(seen.signAt.y - 1030) <= 2 && seen.signAt.visible, JSON.stringify(seen));
  check('the signpost hides when the goal is near', seen.signNear === false, JSON.stringify(seen));
  check('setBehavior with a group: the runner chased "a" (left), then goes after "b" (right)', seen.runnerLater > seen.runner0 + 80, JSON.stringify(seen));
  check('no page errors (1-5)', errors.length === 0, errors.join(' | '));
  await page.close();

  const phone = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project: six, viewport: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, fill: true, freshStorage: true, manual: true });
  await phone.page.waitForFunction(() => window.__game, { timeout: 60000 });
  const cdp = await phone.page.createCDPSession();
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([id, x, y]) => ({ id, x, y })) });
  const step = (n) => phone.page.evaluate((n) => { const g = window.__game; for (let i = 0; i < n; i++) g.stepManualFrame(1 / 60); const h = g.entities.find((e) => e.def.id === 'hero'); return { x: h.x, y: h.y, tapped: g.variables.get('tapped') }; }, n);
  await step(60);
  // A thumb on open ground, dragged up: the hero walks. Then an enemy walks right under where the thumb landed
  // (as a crowd does): the thumb must go on steering. It stopped before 2026-12-18.
  const at = await phone.page.evaluate(() => { const g = window.__game; const r = g.app.canvas.getBoundingClientRect(); const h = g.entities.find((e) => e.def.id === 'hero'); const s = g.screenBoxOf(h); return [r.left + (s.x + s.width / 2) * r.width / g.view.width, r.top + (s.y - 120) * r.height / g.view.height]; });
  await touch('touchStart', [[1, ...at]]);
  await step(2);
  await touch('touchMove', [[1, at[0], at[1] - 60]]);
  const before = await step(1);
  const walking = await step(20);
  await phone.page.evaluate((at) => { const g = window.__game; const r = g.app.canvas.getBoundingClientRect(); const e = g.entities.find((x) => x.def.id === 'm5'); const w = g.screenToWorld ? null : null; const cam = g.camera; const z = g.z ?? 1; const sx = (at[0] - r.left) * g.view.width / r.width, sy = (at[1] - r.top) * g.view.height / r.height; e.x = cam.x + sx / z - e.width / 2; e.y = cam.y + sy / z - e.height / 2; void w; }, at);
  const covered = await phone.page.evaluate((at) => { const g = window.__game; return g.onControl ? true : false; }, at);
  const later = await step(40);
  await touch('touchEnd', []);
  check('a thumb steering keeps steering when an enemy walks under where it landed', before.y - walking.y > 40 && walking.y - later.y > 60, JSON.stringify({ before, walking, later, covered }));
  // A quick tap on an enemy is still a tap.
  const spot = await phone.page.evaluate(() => { const g = window.__game; const e = g.entities.find((x) => x.def.id === 'm2'); const s = g.screenBoxOf(e); const r = g.app.canvas.getBoundingClientRect(); return [r.left + (s.x + s.width / 2) * r.width / g.view.width, r.top + (s.y + s.height / 2) * r.height / g.view.height]; });
  await touch('touchStart', [[2, ...spot]]);
  await step(2);
  await touch('touchEnd', []);
  const tap = await step(2);
  check('a tap on an enemy still counts as a tap on it', tap.tapped >= 1, JSON.stringify(tap));
  check('no page errors (6)', phone.errors.length === 0, phone.errors.join(' | '));
} finally {
  await browser.close();
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
