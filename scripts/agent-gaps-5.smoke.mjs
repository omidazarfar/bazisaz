// Gaps a fresh agent met while making a tower defense from nothing (docs/trials/2026-12-20-shrine-guard), closed:
//  1. gameSpeed: the whole game runs faster (a "2x" button) — walkers, timers, waits — and is back to 1 at a scene start;
//  2. a fixed button that a tapObject rule names takes the tap from the world object under it; `tap` stays silent on both;
//  3. route start "nearest": a walker made in the middle of the road walks on instead of going back to the start;
//  4. shoot aimed with range and aimAt first/last/nearest (a tower: the foe farthest along the road, in range only);
//  5. barMaxOf: a bar full at another own value (a foe whose life a wave raised);
//  6. the lab takes taps anywhere in a tall phone's view and says what each tap hit; check counts a lose screen;
//  7. "tower defense" finds its genre guide; "new" points to the base game.
// Run `npm run build` first.   node scripts/agent-gaps-5.smoke.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, openPage, root } from './lib.mjs';
import { suggestStructure, guide } from '../server/learning.mjs';

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const thing = (id, x, y, w, h, more = {}) => ({ id, name: id, x, y, width: w, height: h, visual: { kind: 'rect', color: '#447744' }, tags: [], visible: true, behaviors: [], ...more });
const C = (name, op, value) => ({ name, op, value });
const set = (name, op, amount) => ({ type: 'setVariable', name, op, amount });
const values = (pairs) => Object.entries(pairs).map(([name, initial]) => ({ name, initial, saved: false }));
const shell = (name, vars, scenes) => ({
  formatVersion: 3, meta: { name, orientation: 'portrait', width: 720, height: 1280, background: '#223344' },
  app: { appId: 'com.example.gaps5', versionCode: 1, versionName: '1.0', icon: null },
  ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
  sound: false, assets: {}, startScene: scenes[0].id, variables: values(vars), textVariables: [], lists: [], scenes,
});
const scene = (id, objects, rules, prefabs = []) => ({ id, name: id, width: 720, height: 1280, background: null, music: null, gravity: 0, prefabs, objects, rules });
// A road of four markers: A1 (top left) → A2 (top right) → A3 (bottom right) → A4 (bottom left), centres 100/600.
const road = [[90, 90], [590, 90], [590, 590], [90, 590]].map(([x, y], i) => thing(`A${i + 1}`, x, y, 20, 20, { tags: ['road'], visible: false }));

// ── Game 1: speed and taps ──
const speedy = shell('Speedy', { fast: 0, slow: 0, again: 0, ticks: 0, waited: 0, padTaps: 0, cardTaps: 0, anyTaps: 0 }, [scene('play', [
  ...road,
  thing('w', 80, 80, 40, 40, { behaviors: [{ type: 'route', tag: 'road', speed: 60, end: 'stop' }] }),
  thing('pad', 300, 1000, 120, 120, { tags: ['pad'] }),
  thing('pad2', 520, 1000, 120, 120, { tags: ['pad'] }),
  thing('card', 300, 1000, 120, 120, { fixed: true, tags: ['card'], visual: { kind: 'rect', color: '#aa4444' } }),
  // A pad under a card of a screen (openScreen, not fixed): the screen's card takes the tap too.
  thing('pad3', 300, 700, 120, 120, { tags: ['pad'] }),
  thing('scard', 300, 700, 120, 120, { screen: 'menu', tags: ['card'], visual: { kind: 'rect', color: '#4444aa' } }),
], [
  { id: 'menu', when: { type: 'start' }, condition: null, then: [{ type: 'openScreen', screen: 'menu', pause: false }] },
  { id: 'fast', when: { type: 'every', seconds: 0.05 }, condition: C('fast', '==', 1), then: [{ type: 'gameSpeed', speed: 2 }, set('fast', 'set', 0)] },
  { id: 'slow', when: { type: 'every', seconds: 0.05 }, condition: C('slow', '==', 1), then: [{ type: 'gameSpeed', speed: { formula: '0.5 + 0.5' } }, set('slow', 'set', 0)] },
  { id: 'again', when: { type: 'every', seconds: 0.05 }, condition: C('again', '==', 1), then: [set('again', 'set', 0), { type: 'restartScene' }] },
  { id: 'tick', when: { type: 'every', seconds: 0.5 }, condition: null, then: [set('ticks', 'add', 1), { type: 'wait', seconds: 0.25 }, set('waited', 'add', 1)] },
  { id: 'pad', when: { type: 'tapObject', target: { by: 'tag', tag: 'pad' } }, condition: null, then: [set('padTaps', 'add', 1)] },
  { id: 'card', when: { type: 'tapObject', target: { by: 'tag', tag: 'card' } }, condition: null, then: [set('cardTaps', 'add', 1)] },
  { id: 'any', when: { type: 'tap' }, condition: null, then: [set('anyTaps', 'add', 1)] },
])]);

// ── Game 2: roads, towers, bars ──
const foe = (id, x, y) => thing(id, x, y, 40, 40, { tags: ['foe'], behaviors: [{ type: 'route', tag: 'road', speed: 1, end: 'stop', start: 'nearest' }] });
const shot = (id) => thing(id, 0, 0, 10, 10, { tags: ['shot', id] });
const tower = (id, x, y) => thing(id, x, y, 40, 40, { tags: ['tower'] });
const shoots = (id, from, prefab, more) => ({ id, when: { type: 'every', seconds: 0.3 }, condition: C('shoot', '==', 1), then: [{ type: 'shoot', from: { by: 'id', id: from }, prefab, pattern: 'aimed', count: 1, direction: 0, spread: 10, speed: 300, aimTag: 'foe', ...more }] });
const towers = shell('Towers', { shoot: 1 }, [scene('play', [
  ...road,
  // Along the road: fC on the first stretch (nearest the towers), fA early on the second, fB late on the second.
  foe('fC', 300, 80), foe('fA', 580, 150), foe('fB', 580, 500),
  tower('tF', 200, 300), tower('tN', 200, 300), tower('tL', 200, 300), tower('tR', 60, 1180),
  thing('b1', 100, 800, 80, 80, { values: { hp: 200, mhp: 400 }, barOf: 'hp', barMaxOf: 'mhp' }),
  thing('b2', 400, 800, 80, 80, { values: { hp: 200 }, barOf: 'hp' }),
], [
  shoots('first', 'tF', 'arF', { range: 500, aimAt: 'first' }),
  shoots('nearest', 'tN', 'arN', { range: 500 }),
  shoots('last', 'tL', 'arL', { range: { formula: '250 * 2' }, aimAt: 'last' }),
  shoots('far', 'tR', 'arR', { range: 100, aimAt: 'first' }),
  { id: 'kids', when: { type: 'start' }, condition: null, then: [
    { type: 'spawn', prefab: 'kid', at: { by: 'id', id: 'mid' } }, { type: 'spawn', prefab: 'kid0', at: { by: 'id', id: 'mid' } }] },
], [shot('arF'), shot('arN'), shot('arL'), shot('arR'),
  thing('kid', 0, 0, 40, 40, { tags: ['kid'], behaviors: [{ type: 'route', tag: 'road', speed: 120, end: 'stop', start: 'nearest' }] }),
  thing('kid0', 0, 0, 40, 40, { tags: ['kid0'], behaviors: [{ type: 'route', tag: 'road', speed: 120, end: 'stop' }] })])]);
towers.scenes[0].objects.push(thing('mid', 580, 330, 40, 40, { visible: false }));

const browser = await launch();
try {
  const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project: speedy, viewport: { width: 360, height: 640 }, manual: true, freshStorage: true, watermark: false });
  await page.waitForFunction(() => window.__game && window.__bazisazReplay);
  const run = (steps) => page.evaluate((steps) => {
    const g = window.__game, R = window.__bazisazReplay, fingers = new Map(), keys = new Set();
    const step = (n) => { for (let i = 0; i < n; i++) g.stepManualFrame(1 / 60); };
    for (const s of steps) {
      if (s.frames) step(s.frames);
      if (s.set) for (const [k, v] of Object.entries(s.set)) g.variables.set(k, v);
      if (s.tap) { R.dispatch(g, { type: 'tap', x: s.tap[0], y: s.tap[1], frame: 0 }, fingers, keys); step(2); }
    }
    const w = g.entities.find((e) => e.def.id === 'w'), v = (k) => g.variables.get(k);
    return { x: w.x, speed: g.gameSpeed, ticks: v('ticks'), waited: v('waited'), padTaps: v('padTaps'), cardTaps: v('cardTaps'), anyTaps: v('anyTaps') };
  }, steps);
  const a = await run([{ frames: 30 }]);
  const b = await run([{ frames: 120 }]);
  const c = await run([{ set: { fast: 1 } }, { frames: 4 }]);
  const d = await run([{ frames: 120 }]);
  const walked1 = b.x - a.x, walked2 = d.x - c.x;
  check('gameSpeed 2: a walker goes twice as far in the same frames', Math.abs(walked2 / walked1 - 2) < 0.1 && d.speed === 2, `${walked1} then ${walked2}, speed ${d.speed}`);
  check('gameSpeed 2: an every-0.5 s timer ticks twice as often (2 s: 4 then 8), and what waits after it follows', Math.abs(b.ticks - a.ticks - 4) <= 1 && Math.abs(d.ticks - c.ticks - 8) <= 1 && d.waited - c.waited >= 7, JSON.stringify({ a, b, c, d }));
  const e = await run([{ set: { slow: 1 } }, { frames: 4 }]);
  check('gameSpeed takes a formula (0.5 + 0.5 = back to normal)', e.speed === 1, e.speed);
  const f = await run([{ set: { fast: 1 } }, { frames: 4 }, { set: { again: 1 } }, { frames: 60 }]);
  check('a scene start puts the speed back to 1', f.speed === 1, f.speed);
  const t0 = await run([{ frames: 30 }]);
  const t1 = await run([{ tap: [360, 1060] }]);
  check('a tap on a fixed button over a world pad: the button only, and not "tap anywhere"', t1.cardTaps - t0.cardTaps === 1 && t1.padTaps === t0.padTaps && t1.anyTaps === t0.anyTaps, JSON.stringify({ t0, t1 }));
  const t2 = await run([{ tap: [600, 1060] }]);
  check('a tap on a pad with no button over it reaches the pad, and not "tap anywhere"', t2.padTaps - t1.padTaps === 1 && t2.anyTaps === t1.anyTaps, JSON.stringify(t2));
  const t25 = await run([{ tap: [360, 760] }]);
  check('a tap on a card of an open screen over a world pad: the card only', t25.cardTaps - t2.cardTaps === 1 && t25.padTaps === t2.padTaps && t25.anyTaps === t2.anyTaps, JSON.stringify(t25));
  const t3 = await run([{ tap: [100, 1200] }]);
  check('a tap on open ground fires "tap anywhere"', t3.anyTaps - t25.anyTaps === 1 && t3.padTaps === t25.padTaps, JSON.stringify(t3));
  check('no page errors (speed and taps)', errors.length === 0, errors.join(' | '));
  await page.close();

  // Roads, towers and bars.
  const two = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project: towers, viewport: { width: 360, height: 640 }, manual: true, freshStorage: true, watermark: false });
  await two.page.waitForFunction(() => window.__game);
  const seen = await two.page.evaluate(() => {
    const g = window.__game;
    for (let i = 0; i < 25; i++) g.stepManualFrame(1 / 60);
    const one = (id) => g.entities.find((e) => e.def.id === id);
    const kid = g.entities.find((e) => e.def.tags.includes('kid')), kid0 = g.entities.find((e) => e.def.tags.includes('kid0'));
    const centre = (e) => [e.x + e.width / 2, e.y + e.height / 2];
    const towardFrom = (from, to) => { const [ax, ay] = centre(one(from)), [bx, by] = centre(one(to)); return Math.atan2(by - ay, bx - ax); };
    const shots = (prefab) => g.entities.filter((e) => e.alive && e.def.tags.includes(prefab)).map((e) => Math.atan2(e.vy, e.vx));
    g.app.render();
    const screen = g.app.canvas, canvas = document.createElement('canvas');
    canvas.width = screen.width; canvas.height = screen.height; canvas.getContext('2d').drawImage(screen, 0, 0);
    const k = screen.width / 720, pick = (x, y) => [...canvas.getContext('2d').getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data].slice(0, 3);
    return {
      kid: kid && { x: kid.x, y: kid.y, at: kid.routeAt }, kid0: kid0 && { x: kid0.x, y: kid0.y, at: kid0.routeAt },
      F: shots('arF'), N: shots('arN'), L: shots('arL'), Rn: shots('arR').length,
      toB: towardFrom('tF', 'fB'), toC: towardFrom('tF', 'fC'),
      bar1: pick(106, 787), bar2: pick(406, 787),
    };
  });
  check('route start "nearest": made mid-road, it heads for the next marker (down the second stretch)', seen.kid && seen.kid.at === 2 && seen.kid.y > 330 && Math.abs(seen.kid.x - 580) < 2, JSON.stringify(seen.kid));
  check('route start "first" (the default) still goes back to the first marker', seen.kid0 && seen.kid0.at === 0 && seen.kid0.x < 580, JSON.stringify(seen.kid0));
  const near = (a, b) => a.length > 0 && a.every((x) => Math.abs(x - b) < 0.05);
  check('shoot aimAt "first": at the foe farthest along the road (fB), not the nearest', near(seen.F, seen.toB), JSON.stringify({ F: seen.F, toB: seen.toB }));
  check('shoot aimed with range only: at the nearest (fC); aimAt "last": at the least far along (fC)', near(seen.N, seen.toC) && near(seen.L, seen.toC), JSON.stringify({ N: seen.N, L: seen.L, toC: seen.toC }));
  check('shoot with a range no foe is within: nothing fired', seen.Rn === 0, seen.Rn);
  const yellow = ([r, g, b]) => r > 200 && g > 160 && b < 120, green = ([r, g, b]) => r < 120 && g > 160;
  check('barMaxOf: hp 200 of mhp 400 shows a half bar (yellow); without it the same hp is full (green)', yellow(seen.bar1) && green(seen.bar2), JSON.stringify([seen.bar1, seen.bar2]));
  check('no page errors (roads, towers, bars)', two.errors.length === 0, two.errors.join(' | '));
  await two.page.close();
} finally {
  await browser.close();
}

// 6. The lab: a tall phone's whole view takes taps, and each tap says what it hit.
const dir = mkdtempSync(join(tmpdir(), 'gaps5-'));
const tall = structuredClone(speedy);
tall.scenes[0].objects.push(thing('bottom', 300, 1180, 120, 90, { fixed: true, tags: ['card'], anchor: 'bottom' }));
writeFileSync(join(dir, 'tall.json'), JSON.stringify(tall));
let labOut = '';
try { labOut = execFileSync(process.execPath, [resolve(root, 'scripts/game.mjs'), 'playtest', join(dir, 'tall.json'), '--layout', 'phone-portrait', '--out', join(dir, 'lab')], { encoding: 'utf8', input: [
  { operation: 'advance', frames: 30 },
  { operation: 'advance', frames: 6, inputs: [{ frame: 30, type: 'tap', x: 360, y: 1500 }] },
  { operation: 'advance', frames: 6, inputs: [{ frame: 36, type: 'tap', x: 360, y: 1700 }] },
  { operation: 'close' },
].map((x) => JSON.stringify(x)).join('\n') + '\n', stdio: ['pipe', 'pipe', 'pipe'], timeout: 180000 }); } catch (e) { labOut = String(e.stdout ?? '') + String(e.stderr ?? ''); }
const lines = labOut.split('\n').filter((l) => l.trim().startsWith('{')).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
const lowTap = lines.map((l) => l.result?.taps?.find((t) => t.at?.[1] === 1500)).find(Boolean);
check('lab, tall phone: a tap at y 1500 (below the 1280 design) is taken and says what it hit', lowTap && ['accepted', 'hit nothing'].includes(lowTap.result), JSON.stringify(lowTap) + labOut.slice(0, 600));
check('lab: a tap outside the view is refused with the view size', /inside the view \(0–720 x 0–15\d\d/.test(labOut), labOut.slice(-800));

// check: a lose screen over the map is a way to lose.
const lose = structuredClone(speedy);
lose.scenes[0].rules.push({ id: 'lost', when: { type: 'every', seconds: 60 }, condition: null, then: [{ type: 'openScreen', screen: 'lose', pause: true }] });
lose.scenes[0].objects.push(thing('retry', 260, 600, 200, 100, { screen: 'lose', fixed: true, tags: ['retry'] }));
lose.scenes[0].rules.push({ id: 'retry', when: { type: 'tapObject', target: { by: 'id', id: 'retry' } }, condition: null, then: [{ type: 'restartScene' }] });
writeFileSync(join(dir, 'lose.json'), JSON.stringify(lose));
let said = '';
try { said = execFileSync(process.execPath, [resolve(root, 'scripts/game.mjs'), 'check', join(dir, 'lose.json')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { said = String(e.stdout ?? '') + String(e.stderr ?? ''); }
check('check counts a lose screen (openScreen "lose") as the way to lose', said.includes('It runs') && !/stakes:/.test(said), said);

// 7. The genre.
const td = suggestStructure({ genre: 'tower defense' });
check('"tower defense" finds its structure and guide', td.matches[0]?.id === 'tower-defense' && !td.unknown.length && guide('genre-tower-defense')?.includes('shrine-guard'), JSON.stringify(td).slice(0, 300));
let newSaid = '';
try { execFileSync(process.execPath, [resolve(root, 'scripts/game.mjs'), 'new', 'tower-defense', join(dir, 'td.json')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { newSaid = String(e.stdout ?? '') + String(e.stderr ?? ''); }
check('"new tower-defense" points to the base game', newSaid.includes('examples/base-games/shrine-guard'), newSaid);

console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
