// Increment C (milestone 2): what it takes an agent to write the same 3-step tutorial (1) with the rules that existed
// before C, and (2) with a tutorial. Both are checked by the same validator, then played in the real player on a
// manual clock: does each step go on only when done, does skip work, does it stay finished after a reload, does replay
// work, and is the movement given back on every way out. The counts are of the JSON an agent must write.
//
//   npm run build && node scripts/benchmarks/c-authoring-bench.mjs [--out file.json]
//
// It measures structure and behaviour, not how long a person or a model took; the iterations the authoring needed are
// recorded by hand in docs/milestones/onboarding-c-report.md.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
import { launch, openPage, root } from '../lib.mjs';
import { box, project } from './encounter-fixtures.mjs';
import { loadEngine } from '../catalogue/build.mjs';

const args = process.argv.slice(2);
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
const url = pathToFileURL(resolve(root, 'dist/index.html')).href;
const id = (i) => ({ by: 'id', id: i });
const set = (name, amount, op = 'set') => ({ type: 'setVariable', name, op, amount });
const is = (name, value) => ({ name, op: '==', value });

// The game the tutorial teaches: move to the flag, collect the coin, tap the enemy (the game's own rules).
const world = () => [
  box('player', 120, 560, 90, 90, { color: '#4fc3f7', tags: ['player'], behaviors: [{ type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'stop', oneWay: false }, { type: 'steer', speed: 330, control: 'stick', upTag: '', downTag: '', leftTag: '', rightTag: '', face: false }] }),
  box('flag', 330, 560, 90, 90, { color: '#7cfc8a' }),
  box('coin', 560, 560, 60, 60, { color: '#ffd23f', tags: ['coin'] }),
  box('enemy', 315, 300, 90, 90, { color: '#ef5350', tags: ['enemy'] }),
];
const gameRules = [
  { id: 'collect', when: { type: 'touch', a: id('player'), b: { by: 'tag', tag: 'coin' } }, condition: null, then: [{ type: 'destroy', target: 'second' }, set('score', 1, 'add')] },
  { id: 'hit', when: { type: 'tapObject', target: { by: 'tag', tag: 'enemy' } }, condition: null, then: [set('hits', 1, 'add')] },
];
const texts = ['Hold → to reach the flag', 'Now collect the coin', 'Tap the enemy to attack!'];

// (1) Before C: a step number, a hint text, a pointer and a skip button, and a rule for each way in and out.
function legacy(fixed = false) {
  const hide = ['hint', 'pointer', 'skipBtn'].map((o) => ({ type: 'hide', target: id(o) }));
  const finish = [set('tstep', 0), set('tdone', 1), set('ready', 1), ...hide, { type: 'setBehavior', target: id('player'), behavior: 'steer', setting: 'speed', op: 'set', amount: 330 }];
  const begin = [set('tstep', 1), { type: 'setText', target: id('hint'), text: texts[0] }, { type: 'show', target: id('hint') }, { type: 'show', target: id('pointer') }, { type: 'show', target: id('skipBtn') }, { type: 'moveTo', target: id('pointer'), x: 350, y: 500 }];
  const p = project('Legacy tutorial', {
    width: 720, height: 1280,
    objects: [...world(),
      box('hint', 360, 120, 0, 0, { visual: { kind: 'text', text: '', color: '#ffffff', size: 40, align: 'center', outline: '#000000' }, fixed: true, visible: false }),
      box('pointer', 350, 500, 50, 40, { color: '#ffffff', visible: false }),
      box('skipBtn', 560, 1160, 140, 80, { color: '#555555', fixed: true, visible: false })],
    // The first draft lists the game's rules first; the coin rule then destroys the coin before 't-2' asks about it,
    // so step 2 never ends. The fix (a second draft) is to list the tutorial's rules first.
    rules: [...(fixed ? [] : gameRules),
      { id: 't-start', when: { type: 'start' }, condition: is('tdone', 0), then: begin, otherwise: [set('ready', 1)] },
      { id: 't-1', when: { type: 'touch', a: id('player'), b: id('flag') }, condition: is('tstep', 1), then: [set('tstep', 2), { type: 'setText', target: id('hint'), text: texts[1] }, { type: 'moveTo', target: id('pointer'), x: 570, y: 500 }] },
      { id: 't-2', when: { type: 'touch', a: id('player'), b: id('coin') }, condition: is('tstep', 2), then: [set('tstep', 3), { type: 'setText', target: id('hint'), text: texts[2] }, { type: 'moveTo', target: id('pointer'), x: 335, y: 240 }, { type: 'setBehavior', target: id('player'), behavior: 'steer', setting: 'speed', op: 'set', amount: 0 }] },
      { id: 't-3', when: { type: 'tapObject', target: id('enemy') }, condition: is('tstep', 3), then: finish },
      { id: 't-skip', when: { type: 'tapObject', target: id('skipBtn') }, condition: { name: 'tstep', op: '>', value: 0 }, then: finish },
      { id: 't-replay', when: { type: 'message', name: 'replay' }, condition: null, then: [set('tdone', 0), ...begin] },
      ...(fixed ? gameRules : []),
    ],
  }, ['score', 'hits', 'ready', 'tstep']);
  p.variables.push({ name: 'tdone', initial: 0, saved: true });
  return p;
}

// (2) With C: one tutorial; the overlay, skip, persistence, held input and its release are the engine's.
function withTutorial() {
  return project('Tutorial', {
    width: 720, height: 1280,
    objects: world(),
    rules: [...gameRules, { id: 'replay', when: { type: 'message', name: 'replay' }, condition: null, then: [{ type: 'tutorial', name: 'basics', op: 'replay' }] }],
    tutorials: [{ id: 'basics', finish: [set('ready', 1)], steps: [
      { id: 'move', text: texts[0], target: id('flag'), gesture: 'swipeRight', when: { type: 'touch', a: id('player'), b: id('flag') } },
      { id: 'coin', text: texts[1], target: id('coin'), when: { type: 'touch', a: id('player'), b: id('coin') } },
      { id: 'attack', text: texts[2], target: id('enemy'), gesture: 'tap', block: ['move'], when: { type: 'tapObject', target: id('enemy') } },
    ] }],
  }, ['score', 'hits', 'ready']);
}

/** What an agent writes: the onboarding's own part of the JSON (the game's objects and rules are the same in both). */
function count(p, kind) {
  const s = p.scenes[0];
  const own = kind.startsWith('legacy')
    ? { rules: s.rules.filter((r) => r.id.startsWith('t-')), objects: s.objects.filter((o) => ['hint', 'pointer', 'skipBtn'].includes(o.id)), variables: ['tstep', 'tdone'], tutorials: [] }
    : { rules: s.rules.filter((r) => r.id === 'replay'), objects: [], variables: [], tutorials: s.tutorials };
  const actions = (list) => list.reduce((n, r) => n + r.then.length + (r.otherwise?.length ?? 0), 0);
  const lifecycle = (list) => list.reduce((n, r) => n + [...r.then, ...(r.otherwise ?? [])].filter((a) => ['show', 'hide', 'setBehavior', 'moveTo'].includes(a.type) || (a.type === 'setVariable' && ['tstep', 'tdone'].includes(a.name))).length, 0);
  const json = JSON.stringify({ rules: own.rules, objects: own.objects, variables: own.variables, tutorials: own.tutorials });
  return {
    rules: own.rules.length, actions: actions(own.rules) + own.tutorials.reduce((n, t) => n + (t.finish?.length ?? 0), 0),
    helperObjects: own.objects.length, helperVariables: own.variables.length,
    lifecycleActions: lifecycle(own.rules),
    conditionsOnStepNumber: own.rules.filter((r) => r.condition?.name === 'tstep').length,
    jsonBytes: json.length,
    // One MCP call per rule, object or value added, one change_scene for the tutorial.
    toolCalls: own.rules.length + own.objects.length + own.variables.length + (own.tutorials.length ? 1 : 0),
  };
}

const engine = await loadEngine();
const browser = await launch();
const results = {};
try {
  for (const [kind, make] of [['legacy', () => legacy(false)], ['legacy (second draft)', () => legacy(true)], ['tutorial', withTutorial]]) {
    const p = make();
    const problems = engine.validate.validateProject(p, { strict: true });
    const ctx = await browser.createBrowserContext();
    const open = async (fresh) => {
      const { page, errors } = await openPage(ctx, url, { project: p, manual: true, freshStorage: fresh, viewport: { width: 360, height: 640 } });
      await page.waitForFunction(() => window.__game);
      return { page, errors };
    };
    const ev = (page, fn, a) => page.evaluate(fn, a);
    const frames = (page, s) => ev(page, (s) => { for (let i = 0; i < Math.round(s * 60); i++) window.__game.stepManualFrame(1 / 60); }, s);
    const key = (page, code, down) => ev(page, ({ code, down }) => document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true })), { code, down });
    const vars = (page) => ev(page, () => window.__game.getState().variables);
    const steps = (page) => ev(page, () => {
      const o = window.__game.readOnboarding();
      return o?.tutorial?.stepId ?? null;
    });
    const behaviour = {};
    // A: play it through. Waiting does not move it on; holding → reaches the flag, then the coin; tapping the enemy ends it.
    let { page, errors } = await open(true);
    await frames(page, 2);
    behaviour.waitingDoesNotAdvance = kind.startsWith('legacy') ? (await vars(page)).tstep === 1 : (await steps(page)) === 'move';
    await key(page, 'ArrowRight', true);
    await frames(page, 2.5);
    await key(page, 'ArrowRight', false);
    await frames(page, 0.5);
    const before = await vars(page);
    const x0 = await ev(page, () => window.__game.getState().entities.find((e) => e.id === 'player').x);
    await key(page, 'ArrowLeft', true);
    await frames(page, 0.5);
    await key(page, 'ArrowLeft', false);
    const x1 = await ev(page, () => window.__game.getState().entities.find((e) => e.id === 'player').x);
    behaviour.moveHeldOnAttackStep = Math.abs(x1 - x0) < 1;
    behaviour.reachedAttackStep = kind.startsWith('legacy') ? before.tstep === 3 : (await steps(page)) === 'attack';
    await ev(page, () => window.__game.tap(360, 345));
    await frames(page, 0.5);
    behaviour.completed = (await vars(page)).ready === 1;
    await key(page, 'ArrowLeft', true);
    await frames(page, 0.5);
    await key(page, 'ArrowLeft', false);
    const x2 = await ev(page, () => window.__game.getState().entities.find((e) => e.id === 'player').x);
    behaviour.movementGivenBack = x2 < x1 - 5;
    // B: reload — it stays finished.
    await page.close();
    ({ page, errors } = await open(false));
    await frames(page, 1);
    behaviour.staysFinishedAfterReload = kind.startsWith('legacy') ? (await vars(page)).tstep === 0 : (await steps(page)) === null;
    // C: replay brings it back.
    await ev(page, () => window.__game.outbox.push({ name: 'replay', context: {} }));
    await frames(page, 0.5);
    behaviour.replays = kind.startsWith('legacy') ? (await vars(page)).tstep === 1 : (await steps(page)) === 'move';
    // D: skip on the attack step (movement held) — the movement must come back.
    await page.close();
    ({ page, errors } = await open(true));
    await frames(page, 0.5);
    await key(page, 'ArrowRight', true);
    await frames(page, 2.5);
    await key(page, 'ArrowRight', false);
    const skip = await ev(page, (kind) => {
      const g = window.__game;
      if (kind.startsWith('legacy')) return { x: 630, y: 1200 };
      const b = g.readOnboarding()?.tutorial?.skipButton;
      return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null;
    }, kind);
    if (skip) await ev(page, ({ x, y }) => window.__game.tap(x, y), skip);
    await frames(page, 0.5);
    behaviour.skipEnds = (await vars(page)).ready === 1;
    const x3 = await ev(page, () => window.__game.getState().entities.find((e) => e.id === 'player').x);
    await key(page, 'ArrowLeft', true);
    await frames(page, 0.5);
    await key(page, 'ArrowLeft', false);
    behaviour.movementGivenBackAfterSkip = (await ev(page, () => window.__game.getState().entities.find((e) => e.id === 'player').x)) < x3 - 5;
    if (errors.length) throw new Error(`${kind}: ${errors.join('\n')}`);
    await ctx.close();
    results[kind] = { problems, ...count(p, kind), behaviour };
    console.log(kind, JSON.stringify(results[kind]));
  }
} finally {
  await browser.close();
  await engine.close();
}
if (out) writeFileSync(out, JSON.stringify({ about: 'the same 3-step tutorial written with pre-C rules and with a C tutorial; see the header of c-authoring-bench.mjs', results }, null, 2) + '\n');
