// Gaps a fresh agent met while making a grid puzzle from nothing (docs/trials/2026-12-20-stone-temple), closed:
//  1. the actions remember/undo: a move is taken back (values, lists, the objects of named groups), a restart forgets;
//  2. solve: the fewest moves by the game's own rules, every answer played again from a fresh start, dead ends,
//     clocks left out, a counter or history named when it stops positions merging;
//  3. on-screen buttons answer the arrow keys; listGet into a numbered value; a group's where compares with a value;
//     glide takes a formula for its time;
//  4. check counts levels kept as data in one scene, and a puzzle's undo as its retry.
// Run `npm run build` first.   node scripts/agent-gaps-4.smoke.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, openPage, root } from './lib.mjs';
import { solve } from './solve.mjs';

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const thing = (id, x, y, w, h, more = {}) => ({ id, name: id, x, y, width: w, height: h, visual: { kind: 'rect', color: '#447744' }, tags: [], visible: true, behaviors: [], ...more });
const C = (name, op, value) => ({ name, op, value });
const set = (name, op, amount) => ({ type: 'setVariable', name, op, amount });
const values = (pairs) => Object.entries(pairs).map(([name, initial]) => ({ name, initial, saved: false }));

// A corridor of six cells (0…5): swipe right or left to walk, down to undo. Cell 0 is a pit: fallen in, no way on.
const game = {
  formatVersion: 3, meta: { name: 'Corridor', orientation: 'portrait', width: 720, height: 1280, background: '#223344' },
  app: { appId: 'com.example.corridor', versionCode: 1, versionName: '1.0', icon: null },
  ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
  sound: false, assets: {}, startScene: 'play',
  variables: values({ p: 2, moves: 0, undos: 0, t: 0, k: 0, i: 3, pick: 2, room: 1, 'T.1': 0, 'T.2': 0, 'T.3': 0 }),
  textVariables: [], lists: [{ name: 'L', kind: 'number', initial: [10, 20, 30] }],
  scenes: [{
    id: 'play', name: 'Play', width: 720, height: 1280, background: null, music: null, gravity: 0, prefabs: [],
    objects: [
      thing('stone', 100, 200, 60, 60, { tags: ['stone'], values: { v: 0 } }),
      thing('runner', 100, 900, 60, 60),
      thing('up', 300, 1100, 120, 120, { fixed: true, tags: ['btn'] }),
      ...[1, 2, 3].map((c) => thing(`cell${c}`, 100 + c * 120, 600, 80, 80, { tags: ['cell'], values: { c, hit: 0 } })),
    ],
    rules: [
      { id: 'right', when: { type: 'swipe', direction: 'right' }, condition: C('p', '>', 0), also: [C('p', '<', 5)], then: [
        { type: 'remember', groups: ['stone'], count: 'undos' }, set('p', 'add', 1), set('moves', 'add', 1),
        { type: 'setValue', target: { by: 'id', id: 'stone' }, name: 'v', op: 'add', amount: 1 }, { type: 'hide', target: { by: 'id', id: 'stone' } }] },
      { id: 'left', when: { type: 'swipe', direction: 'left' }, condition: C('p', '>', 0), then: [
        { type: 'remember', groups: ['stone'], count: 'undos' }, set('p', 'subtract', 1), set('moves', 'add', 1)] },
      { id: 'back', when: { type: 'swipe', direction: 'down' }, condition: null, then: [{ type: 'undo', count: 'undos' }] },
      { id: 'again', when: { type: 'swipe', direction: 'up' }, condition: null, then: [{ type: 'undo', clear: true, count: 'undos' }, set('p', 'set', 2)] },
      { id: 'clock', when: { type: 'every', seconds: 0.5 }, condition: null, then: [set('t', 'add', 1)] },
      { id: 'key', when: { type: 'tapObject', target: { by: 'id', id: 'up' }, key: 'ArrowUp' }, condition: null, then: [set('k', 'add', 1)] },
      { id: 'begin', when: { type: 'start' }, condition: null, then: [
        { type: 'listGet', list: 'L', at: 2, into: 'T[i]' },
        { type: 'setValue', target: { by: 'tag', tag: 'cell', where: { name: 'c', op: '==', value: { variable: 'pick' } } }, name: 'hit', op: 'set', amount: 1 },
        { type: 'glide', target: { by: 'id', id: 'runner' }, x: 500, y: 900, seconds: { formula: '0.5 * 2' } },
        set('room', 'set', 1)] },
    ],
  }],
};

const browser = await launch();
try {
  // 1. remember / undo, in the game itself.
  const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project: game, viewport: { width: 360, height: 640 }, manual: true, freshStorage: true, watermark: false });
  await page.waitForFunction(() => window.__game && window.__bazisazReplay);
  const run = (steps) => page.evaluate((steps) => {
    const g = window.__game, R = window.__bazisazReplay, fingers = new Map(), keys = new Set();
    const step = (n) => { for (let i = 0; i < n; i++) g.stepManualFrame(1 / 60); };
    for (const s of steps) {
      if (s.frames) step(s.frames);
      if (s.swipe) {
        const [dx, dy] = { up: [0, -160], down: [0, 160], left: [-160, 0], right: [160, 0] }[s.swipe];
        R.dispatch(g, { type: 'pointerDown', pointerId: 3, x: 360, y: 640, frame: 0 }, fingers, keys); step(1);
        R.dispatch(g, { type: 'pointerMove', pointerId: 3, x: 360 + dx / 2, y: 640 + dy / 2, frame: 0 }, fingers, keys); step(1);
        R.dispatch(g, { type: 'pointerUp', pointerId: 3, x: 360 + dx, y: 640 + dy, frame: 0 }, fingers, keys); step(4);
      }
      if (s.key) { R.dispatch(g, { type: 'keyDown', code: s.key, frame: 0 }, fingers, keys); step(1); R.dispatch(g, { type: 'keyUp', code: s.key, frame: 0 }, fingers, keys); step(2); }
    }
    const stone = g.entities.find((e) => e.def.id === 'stone'), runner = g.entities.find((e) => e.def.id === 'runner');
    const v = (k) => g.variables.get(k);
    return { p: v('p'), moves: v('moves'), undos: v('undos'), k: v('k'), T3: v('T.3'), stoneV: stone.values.get('v'), stoneShown: stone.visible, runnerX: runner.x, hits: g.entities.filter((e) => e.def.tags.includes('cell')).map((e) => e.values.get('hit')) };
  }, steps);
  const begun = await run([{ frames: 36 }]);
  check('glide takes a formula for its time: not there after 0.6 s of a 1 s glide', begun.runnerX > 100 && begun.runnerX < 500, JSON.stringify(begun));
  check('listGet puts an item into a numbered value ("T[i]" with i 3)', begun.T3 === 20, JSON.stringify(begun));
  check('a group\'s where compares with a game value (the cell whose c is pick)', JSON.stringify(begun.hits) === '[0,1,0]', JSON.stringify(begun.hits));
  const walked = await run([{ frames: 40 }, { swipe: 'right' }, { swipe: 'right' }]);
  check('the glide arrives after its formula time', walked.runnerX === 500, walked.runnerX);
  check('two moves: p 4, moves 2, two steps remembered, the stone changed and hidden', walked.p === 4 && walked.moves === 2 && walked.undos === 2 && walked.stoneV === 2 && walked.stoneShown === false, JSON.stringify(walked));
  const back = await run([{ swipe: 'down' }]);
  check('undo takes one move back: values, the counter, and the stone (its own value, shown again only if it was)', back.p === 3 && back.moves === 1 && back.undos === 1 && back.stoneV === 1 && back.stoneShown === false, JSON.stringify(back));
  const start = await run([{ swipe: 'down' }, { swipe: 'down' }]);
  check('undo to the start (and once more does nothing): the stone shown again', start.p === 2 && start.moves === 0 && start.undos === 0 && start.stoneV === 0 && start.stoneShown === true, JSON.stringify(start));
  const cleared = await run([{ swipe: 'right' }, { swipe: 'up' }, { swipe: 'down' }]);
  check('undo with clear forgets every step (a restart): nothing to take back after it', cleared.undos === 0 && cleared.p === 2, JSON.stringify(cleared));
  const keyed = await run([{ key: 'ArrowUp' }]);
  check('an on-screen button with key ArrowUp answers the arrow key', keyed.k === 1, JSON.stringify(keyed));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await page.close();

  // 2. The solver.
  const plan = { scene: 'play', moves: [{ name: 'R', swipe: 'right' }, { name: 'L', swipe: 'left' }], ignore: ['moves', 'undos'], goal: { variable: 'p', op: '==', value: 5 }, seconds: 120 };
  const r = await solve(game, plan, { browser });
  check('solve: fewest moves 3 (R R R), played again from a fresh start', r.fewest === 3 && r.solution.join(' ') === 'R R R' && r.checked, r.text);
  check('solve: every position searched, one of five a dead end (the pit), the clock left out', r.exhausted && r.deadEnds === 20 && r.clocks.includes('t'), r.text);
  const counted = await solve(game, { ...plan, ignore: [], deadEnds: true }, { browser });
  check('solve names a counter that stops positions merging (moves left in the key)', counted.fewest === 3 && (counted.suspects ?? []).some((s) => s === 'moves' || s === 'undos'), counted.text);
  const fromThree = await solve(game, { ...plan, set: { p: 4 } }, { browser });
  check('solve starts from chosen values (p 4: one move)', fromThree.fewest === 1 && fromThree.checked, fromThree.text);
  const nowhere = await solve(game, { ...plan, goal: { variable: 'p', op: '==', value: 9 } }, { browser });
  check('solve says when there is no win', !nowhere.solution && nowhere.text.startsWith('No win found'), nowhere.text);
} finally {
  await browser.close();
}

// 4. check: levels kept as data, and undo as a puzzle's retry.
const dir = mkdtempSync(join(tmpdir(), 'gaps4-'));
writeFileSync(join(dir, 'game.json'), JSON.stringify(game));
let said = '';
try { said = execFileSync(process.execPath, [resolve(root, 'scripts/game.mjs'), 'check', join(dir, 'game.json')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { said = String(e.stdout ?? '') + String(e.stderr ?? ''); }
check('check runs the puzzle and does not ask it for a way to lose or for levels', said.includes('It runs') && !/stakes:/.test(said) && !/progression:/.test(said), said);
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
