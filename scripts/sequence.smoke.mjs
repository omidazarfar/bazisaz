// Sequences, tutorials, guidance and input gates (milestone 2, increment C): the acceptance scenarios A–R (and S), played in
// the real player (dist/index.html) on a manual clock, with games made only of official blocks.
//
//   npm run build && node scripts/sequence.smoke.mjs
//
// Each scenario names what it guards against. N and Q (checks without a browser) are in onboarding-checks.smoke.mjs.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, openPage, root } from './lib.mjs';

/** C final 2: these checks were written for tutorials that keep the game running while a card is read. Lessons now
 *  stand still by default (`"reading": "pause"`), so every tutorial here that does not say otherwise is given
 *  `"reading": "none"`: the same behaviour these assertions were written for. The reading phase has its own suite
 *  (onboarding-reading.smoke.mjs). */
const legacyReading = (p) => { for (const s of p?.scenes ?? []) for (const t of s.tutorials ?? []) if (t.style !== 'hint' && t.reading === undefined) t.reading = 'none'; return p; };
import { box, project as encounterProject } from './benchmarks/encounter-fixtures.mjs';

const url = pathToFileURL(resolve(root, 'dist/index.html')).href;
const soft = process.env.SOFT === '1';
let passed = 0;
let failed = 0;
const check = (name, value, detail) => {
  const text = `${name}${detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`;
  if (soft && !value) {
    failed++;
    console.log(`FAIL ${text}`);
    return;
  }
  assert.ok(value, text);
  passed++;
  console.log(`PASS ${name}`);
};

const project = (name, scene, variables = [], more = {}) => {
  const p = encounterProject(name, { width: 720, height: 1280, objects: [], ...scene }, variables);
  p.app.appId = 'com.example.onboarding';
  return { ...p, ...more };
};
const set = (name, amount, op = 'set') => ({ type: 'setVariable', name, op, amount });
const button = (id, x, y, extra = {}) => box(id, x, y, 160, 100, { color: '#ffd23f', fixed: true, ...extra });

const browser = await launch();
/**
 * Opens a game on a manual clock. `context`: a browser context to share storage between pages (persistence);
 * `fresh`: clear storage first. Returns helpers to move time, tap, hold keys and read.
 */
async function play(p, { context = null, fresh = true, before = null } = {}) {
  const ctx = context ?? (await browser.createBrowserContext());
  const { page, errors } = await (async () => {
    return openPage(ctx, url, { project: legacyReading(p), manual: true, freshStorage: fresh, viewport: { width: 360, height: 640 } });
  })();
  if (before) {
    // Set up before the game's own scripts (storage that throws, …): from the next document on, so load it again.
    await page.evaluateOnNewDocument(before);
    await page.reload();
  }
  await page.waitForFunction(() => window.__game || document.querySelector('.load-error'), { timeout: 120000 });
  const loadError = await page.evaluate(() => document.querySelector('.load-error')?.textContent ?? null);
  if (loadError) throw new Error(loadError);
  const api = {
    page, errors, ctx,
    /** Plays `seconds` at `fps`; `each` is called (in the page) after every frame with the game; returns its results. */
    run: (seconds, fps = 60, each = null) => page.evaluate(({ seconds, fps, each }) => {
      const g = window.__game;
      const out = [];
      const fn = each ? new Function('g', `return (${each})(g)`) : null;
      const frames = Math.round(seconds * fps);
      for (let i = 0; i < frames; i++) {
        g.stepManualFrame(1 / fps);
        if (fn) out.push(fn(g));
      }
      return out;
    }, { seconds, fps, each: each ? each.toString() : null }),
    tap: (x, y) => page.evaluate(({ x, y }) => window.__game.tap(x, y), { x, y }),
    key: (code, down) => page.evaluate(({ code, down }) => document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code === 'Space' ? ' ' : code, bubbles: true, cancelable: true })), { code, down }),
    read: () => page.evaluate(() => {
      const g = window.__game;
      const s = g.getState();
      return { time: s.time, scene: s.scene, paused: s.paused, variables: s.variables, onboarding: g.readOnboarding(), entities: s.entities.map((e) => ({ id: e.id, x: e.x, y: e.y, visible: e.visible })) };
    }),
    close: async () => {
      await page.close();
      if (!context) await ctx.close();
    },
  };
  return api;
}
const v = (r, name) => r.variables[name];
const firstAt = (frames, test) => frames.find(test) ?? null;

try {
  // ── A. Ordered sequence with accurate delays ────────────────────────────────────────────────────────────────
  {
    const p = project('A', {
      sequences: [{ id: 'order', autoStart: true, steps: [{ do: [set('step', 1)] }, { wait: 0.5 }, { do: [set('step', 2)] }, { wait: 0.25 }, { do: [set('step', 3)] }, { wait: 0.25 }] }],
    }, ['step']);
    const g = await play(p);
    const frames = await g.run(1.2, 60, (g) => ({ t: g.time, step: g.getState().variables.step }));
    const at2 = firstAt(frames, (f) => f.step >= 2);
    const at3 = firstAt(frames, (f) => f.step >= 3);
    check('A: the first step runs at once (first frame)', frames[0].step === 1, frames[0]);
    check('A: step 2 after 0.5 s, within one 1/120 s step', at2 && at2.t >= 0.5 - 1e-6 && at2.t < 0.5 + 1 / 60 + 1e-6, at2);
    check('A: step 3 0.25 s later, anchored (no drift)', at3 && at3.t >= 0.75 - 1e-6 && at3.t < 0.75 + 1 / 60 + 1e-6, at3);
    const r = await g.read();
    const ended = r.onboarding.ended.sequences.find((e) => e.id === 'order');
    check('A: it finishes at 1.0 s (all three waits, error under 1/120 s)', ended && ended.how === 'finished' && ended.at >= 1 - 1e-6 && ended.at <= 1 + 1 / 120 + 1e-6, ended);
    check('A: nothing runs once finished', r.onboarding.sequences.length === 0);
    check('A: no page errors', g.errors.length === 0, g.errors);
    await g.close();
  }

  // ── B. Conditional sequence ─────────────────────────────────────────────────────────────────────────────────
  {
    const p = project('B', {
      rules: [{ id: 'tap-score', when: { type: 'tap' }, condition: null, then: [set('score', 1, 'add')] }],
      sequences: [{ id: 'cond', autoStart: true, steps: [
        { condition: { name: 'score', op: '>=', value: 3 } }, { do: [set('flag', 1)] },
        { when: { type: 'tap' }, condition: { name: 'score', op: '>=', value: 5 } }, { do: [set('flag', 2)] },
      ] }],
    }, ['score', 'flag']);
    const g = await play(p);
    await g.run(0.5);
    for (let i = 0; i < 2; i++) { await g.tap(360, 640); await g.run(0.1); }
    let r = await g.read();
    check('B: the condition step waits while it does not hold (score 2)', v(r, 'flag') === 0 && r.onboarding.sequences[0]?.waitingFor === 'condition', { flag: v(r, 'flag'), s: r.onboarding.sequences });
    await g.tap(360, 640); await g.run(0.1);
    r = await g.read();
    check('B: it goes on the moment it holds (score 3)', v(r, 'flag') === 1);
    await g.tap(360, 640); await g.run(0.1);
    r = await g.read();
    check('B: a trigger with a condition: a tap while score < 5 does not count', v(r, 'flag') === 1 && v(r, 'score') === 4, r.variables);
    await g.tap(360, 640); await g.run(0.1);
    r = await g.read();
    check('B: … the tap that makes score 5 counts (rules run first in a moment)', v(r, 'flag') === 2, r.variables);
    await g.close();
  }

  // ── C. Event-driven sequence: repeated, early and unexpected events ────────────────────────────────────────
  {
    const p = project('C', {
      objects: [button('go', 40, 1100), button('go2', 260, 1100), button('other', 480, 1100)],
      rules: [
        { id: 'early', when: { type: 'start' }, condition: null, then: [{ type: 'send', name: 'go' }] },
        { id: 'go', when: { type: 'tapObject', target: { by: 'id', id: 'go' } }, condition: null, then: [{ type: 'send', name: 'go' }] },
        { id: 'go-twice', when: { type: 'tapObject', target: { by: 'id', id: 'go2' } }, condition: null, then: [{ type: 'send', name: 'go' }, { type: 'send', name: 'go' }] },
        { id: 'other', when: { type: 'tapObject', target: { by: 'id', id: 'other' } }, condition: null, then: [{ type: 'send', name: 'other' }] },
      ],
      sequences: [{ id: 'events', autoStart: true, steps: [
        { wait: 0.3 },
        { when: { type: 'message', name: 'go' } }, { do: [set('n', 1, 'add')] },
        { when: { type: 'message', name: 'go' } }, { do: [set('n', 1, 'add')] },
        { when: { type: 'message', name: 'go' } }, { do: [set('n', 1, 'add')] },
      ] }],
    }, ['n']);
    const g = await play(p);
    await g.run(0.6);
    let r = await g.read();
    check('C: a message sent before the step waited for it does not count', v(r, 'n') === 0, r.variables);
    await g.tap(120, 1150); await g.run(0.1);
    r = await g.read();
    check('C: a message advances exactly one step', v(r, 'n') === 1, r.variables);
    await g.tap(560, 1150); await g.run(0.1);
    r = await g.read();
    check('C: an unexpected message does not advance it', v(r, 'n') === 1 && r.onboarding.sequences[0].waitingFor === 'event');
    await g.tap(340, 1150); await g.run(0.1);
    r = await g.read();
    check('C: two copies of a message in one moment advance one step, not two', v(r, 'n') === 2, r.variables);
    await g.tap(120, 1150); await g.run(0.1);
    r = await g.read();
    check('C: … and the next one advances the next step', v(r, 'n') === 3 && r.onboarding.ended.sequences.some((e) => e.id === 'events' && e.how === 'finished'));
    await g.close();
  }

  // ── D. Bounded parallel group, with and without timeout ─────────────────────────────────────────────────────
  {
    const seqs = (timeout) => [
      { id: 'main', autoStart: true, steps: [{ together: ['a', 'b'], ...(timeout ? { timeout, ifTimeout: 'next' } : {}) }, { do: [set('done', 1)] }] },
      { id: 'a', steps: [{ wait: 0.3 }, { do: [set('a', 1)] }] },
      { id: 'b', steps: [{ wait: 0.6 }, { do: [set('b', 1)] }] },
    ];
    let g = await play(project('D', { sequences: seqs(0) }, ['a', 'b', 'done']));
    const frames = await g.run(1, 60, (g) => ({ t: g.time, ...g.getState().variables, running: g.readOnboarding()?.sequences.length ?? 0 }));
    const doneAt = firstAt(frames, (f) => f.done === 1);
    check('D: the group runs both at once and goes on when the last ends (0.6 s)', doneAt && doneAt.t >= 0.6 && doneAt.t < 0.6 + 2 / 60 + 1e-6 && doneAt.a === 1 && doneAt.b === 1, doneAt);
    check('D: never more runs than sequences (3)', Math.max(...frames.map((f) => f.running)) <= 3);
    await g.close();
    g = await play(project('D2', { sequences: seqs(0.4) }, ['a', 'b', 'done']));
    await g.run(1.2);
    const r = await g.read();
    check('D: a group that times out stops what it still owns (b never finishes)', v(r, 'done') === 1 && v(r, 'a') === 1 && v(r, 'b') === 0 && r.onboarding.ended.sequences.some((e) => e.id === 'b' && e.how === 'stopped'), { vars: r.variables, ended: r.onboarding.ended.sequences });
    await g.close();
  }

  // ── E, F, G, H: a tutorial taught through real input ────────────────────────────────────────────────────────
  const steerHero = (x, y) => box('hero', x, y, 80, 80, { tags: ['hero'], color: '#4fc3f7', behaviors: [{ type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'stop', oneWay: false }, { type: 'steer', speed: 400, control: 'stick' }] });
  const lesson = (extra = {}) => project('Lesson', {
    objects: [steerHero(320, 900), box('flag', 320, 300, 80, 80, { tags: ['flag'], color: '#7cfc8a' }), button('attack', 520, 1120), button('replay', 40, 1120)],
    rules: [
      { id: 'taps', when: { type: 'tap' }, condition: null, then: [set('screenTaps', 1, 'add')] },
      { id: 'attack', when: { type: 'tapObject', target: { by: 'id', id: 'attack' } }, condition: null, then: [set('attacks', 1, 'add')] },
      { id: 'replay', when: { type: 'tapObject', target: { by: 'id', id: 'replay' } }, condition: null, then: [{ type: 'tutorial', name: 'basics', op: 'replay' }] },
    ],
    tutorials: [{
      id: 'basics', finish: [set('ready', 1)], ...extra,
      steps: [
        { id: 'hello', text: 'Welcome! Learn the basics.' },
        { id: 'attack', text: 'Tap the button to attack', target: { by: 'id', id: 'attack' }, gesture: 'tap', when: { type: 'tapObject', target: { by: 'id', id: 'attack' } }, block: ['tap', 'move'], done: [set('praise', 1, 'add')] },
        { id: 'move', text: 'Hold the arrow up to reach the flag', target: { by: 'id', id: 'flag' }, gesture: 'arrow', when: { type: 'touch', a: { by: 'id', id: 'hero' }, b: { by: 'id', id: 'flag' } }, block: ['tap'] },
      ],
    }],
  }, ['screenTaps', 'attacks', 'ready', 'praise']);
  {
    const g = await play(lesson());
    await g.run(0.5);
    let r = await g.read();
    check('E: a first play starts the tutorial at its first step', r.onboarding.tutorial?.id === 'basics' && r.onboarding.tutorial.stepId === 'hello' && r.onboarding.tutorial.waitingFor === 'tap to continue', r.onboarding.tutorial);
    check('E: the guidance is drawn', r.onboarding.tutorial.overlayVisible === true && r.onboarding.counts.overlayObjects > 0);
    await g.run(5);
    r = await g.read();
    check('E: it does not go on by time (5 s later, same step)', r.onboarding.tutorial.stepId === 'hello');
    await g.tap(360, 640); await g.run(0.2);
    r = await g.read();
    check('E: a tap goes on, and is the tutorial\'s (no game tap counted)', r.onboarding.tutorial.stepId === 'attack' && v(r, 'screenTaps') === 0, { t: r.onboarding.tutorial, v: r.variables });
    // F: gates. Taps elsewhere are held back; moving is held back; the target is let through.
    await g.tap(360, 400); await g.run(0.2);
    const heroY = (r) => r.entities.find((e) => e.id === 'hero').y;
    const y0 = heroY(await g.read());
    await g.key('ArrowUp', true); await g.run(0.5);
    r = await g.read();
    check('F: a tap on the screen is held back while the step blocks taps', v(r, 'screenTaps') === 0);
    check('F: moving is held back (arrow held, hero still)', Math.abs(heroY(r) - y0) < 1, { y0, y: heroY(r) });
    check('F: the lab says what is held back, and by whom', r.onboarding.inputBlocked.some((gate) => gate.owner === 'tutorial:basics' && gate.blocks.includes('tap') && gate.blocks.includes('move')));
    await g.tap(600, 1170); await g.run(0.2);
    r = await g.read();
    check('F: a tap on the step\'s target gets through and completes it', v(r, 'attacks') === 1 && v(r, 'praise') === 1 && r.onboarding.tutorial.stepId === 'move', { v: r.variables, t: r.onboarding.tutorial?.stepId });
    await g.run(0.6);
    r = await g.read();
    check('F: moving given back while the key is still held: the hero moves now (nothing stuck)', heroY(r) < y0 - 100, { y0, y: heroY(r) });
    check('E: the move step is not done until the hero reaches the flag', r.onboarding.tutorial?.stepId === 'move' || v(r, 'ready') === 1);
    await g.run(2);
    await g.key('ArrowUp', false);
    r = await g.read();
    check('E: reaching the flag completes the tutorial; finish ran', r.onboarding.tutorial === null && v(r, 'ready') === 1 && r.onboarding.ended.tutorials.at(-1)?.how === 'completed', { t: r.onboarding.tutorial, v: r.variables });
    check('F/G: every gate is released at the end', r.onboarding.inputBlocked.length === 0);
    const y1 = heroY(r);
    await g.run(0.5);
    check('F: key let go: the hero stops (no stuck key)', Math.abs(heroY(await g.read()) - y1) < 1);
    // H: replay.
    await g.tap(120, 1170); await g.run(0.2);
    r = await g.read();
    check('H: replay starts it again from step 1 although seen', r.onboarding.tutorial?.stepId === 'hello' && r.onboarding.tutorial.replay === true && r.onboarding.tutorial.completedSteps.length === 0, r.onboarding.tutorial);
    // G: skip, while a gate is on.
    await g.tap(360, 640); await g.run(0.2);
    r = await g.read();
    const skip = r.onboarding.tutorial.skipButton;
    check('G: a Skip button is shown', Boolean(skip));
    await g.page.evaluate(() => { window.__game.variables.set('ready', 0); });
    await g.tap(skip.x + skip.width / 2, skip.y + skip.height / 2); await g.run(0.2);
    r = await g.read();
    check('G: Skip ends it as skipped; finish still runs (the game is not left stuck)', r.onboarding.tutorial === null && r.onboarding.ended.tutorials.at(-1)?.how === 'skipped' && v(r, 'ready') === 1, { ended: r.onboarding.ended.tutorials, v: r.variables });
    check('G: skipping releases its gates and clears its drawing', r.onboarding.inputBlocked.length === 0 && r.onboarding.counts.overlayObjects <= 1, r.onboarding.counts);
    check('G: the tap on Skip is not a game tap', v(r, 'screenTaps') === 0);
    check('E–H: no page errors', g.errors.length === 0, g.errors);
    await g.close();
  }

  // ── I. Persistence, reset (forget), version change, storage unavailable ────────────────────────────────────
  {
    const ctx = await browser.createBrowserContext();
    const one = lesson();
    const tutorialStep = async (g) => (await g.read()).onboarding?.tutorial?.stepId ?? null;
    let g = await play(one, { context: ctx, fresh: true });
    await g.run(0.4);
    const skip = (await g.read()).onboarding.tutorial.skipButton;
    await g.tap(skip.x + skip.width / 2, skip.y + skip.height / 2); await g.run(0.2);
    await g.close();
    g = await play(one, { context: ctx, fresh: false });
    await g.run(0.4);
    let r = await g.read();
    check('I: once skipped (or finished), a new play does not show it again', (await tutorialStep(g)) === null && r.onboarding.tutorials[0].seen === 1, r.onboarding.tutorials);
    await g.close();
    const two = lesson({ version: 2 });
    g = await play(two, { context: ctx, fresh: false });
    await g.run(0.4);
    check('I: raising its version shows it again', (await tutorialStep(g)) === 'hello');
    await g.close();
    const forget = lesson();
    forget.scenes[0].rules.push({ id: 'forget', when: { type: 'tapObject', target: { by: 'id', id: 'attack' } }, condition: null, then: [{ type: 'tutorial', name: 'basics', op: 'forget' }] });
    g = await play(forget, { context: ctx, fresh: false });
    await g.run(0.4);
    check('I: (version 1 seen) not shown', (await tutorialStep(g)) === null);
    await g.tap(600, 1170); await g.run(0.2);
    await g.page.evaluate(() => window.__game.restartScene?.() ?? null).catch(() => null);
    await g.close();
    g = await play(forget, { context: ctx, fresh: false });
    await g.run(0.4);
    check('I: after "forget" the next play shows it again', (await tutorialStep(g)) === 'hello');
    await g.close();
    await ctx.close();
    // Storage that throws (private browsing): the tutorial still works, remembered while the page lives.
    g = await play(lesson(), { before: () => { const deny = () => { throw new Error('denied'); }; Object.defineProperty(window, 'localStorage', { get: deny, configurable: true }); } });
    await g.run(0.4);
    r = await g.read();
    check('I: with no storage the tutorial still starts', r.onboarding.tutorial?.stepId === 'hello', r.onboarding);
    const s2 = r.onboarding.tutorial.skipButton;
    await g.tap(s2.x + s2.width / 2, s2.y + s2.height / 2); await g.run(0.2);
    r = await g.read();
    check('I: … is skipped, and says it is remembered in memory only', r.onboarding.tutorial === null && /memory only/.test(r.onboarding.storage), r.onboarding.storage);
    check('I: no page errors without storage', g.errors.length === 0, g.errors);
    await g.close();
  }

  // ── J. Missing targets ──────────────────────────────────────────────────────────────────────────────────────
  {
    const p = project('J', {
      objects: [box('coin', 300, 600, 60, 60, { tags: ['coin'] }), box('crate', 100, 600, 60, 60, { tags: ['crate'] })],
      rules: [{ id: 'gone', when: { type: 'after', seconds: 1 }, condition: null, then: [{ type: 'destroy', target: { by: 'id', id: 'coin' } }] }],
      tutorials: [{ id: 'j', steps: [
        { id: 'coin', text: 'Look at the coin', target: { by: 'id', id: 'coin' }, gesture: 'tap', when: { type: 'message', name: 'never' } },
      ] }, { id: 'j2', start: 'action', steps: [
        { id: 'ghost', text: 'Nothing here', target: { by: 'tag', tag: 'ghost' }, ifGone: 'next', when: { type: 'message', name: 'never' } },
        { id: 'crate', text: 'The crate', target: { by: 'id', id: 'crate' }, wait: 0.3 },
      ] }],
    });
    p.scenes[0].rules.push({ id: 'j2', when: { type: 'after', seconds: 2 }, condition: null, then: [{ type: 'tutorial', name: 'j', op: 'skip' }, { type: 'tutorial', name: 'j2', op: 'start' }] });
    const g = await play(p);
    await g.run(0.5);
    let r = await g.read();
    check('J: target shown', r.onboarding.tutorial.target === 'shown');
    await g.run(1);
    r = await g.read();
    check('J: target destroyed mid-step: no crash, the lab says it is gone, the step still waits (ifGone "wait")', r.onboarding.tutorial.target === 'gone' && /gone/.test(r.onboarding.tutorial.note) && g.errors.length === 0, r.onboarding.tutorial);
    await g.run(1.2);
    r = await g.read();
    check('J: a target never made, with ifGone "next": the step is passed by', r.onboarding.tutorial?.stepId === 'crate' || r.onboarding.ended.tutorials.some((e) => e.id === 'j2'), r.onboarding.tutorial);
    await g.run(0.6);
    r = await g.read();
    check('J: … and the tutorial ends normally', r.onboarding.ended.tutorials.some((e) => e.id === 'j2' && e.how === 'completed') && g.errors.length === 0, r.onboarding.ended);
    await g.close();
  }

  // ── K. Pause and resume ─────────────────────────────────────────────────────────────────────────────────────
  {
    const p = project('K', {
      objects: [button('resume', 280, 1100)],
      rules: [
        { id: 'pause', when: { type: 'after', seconds: 0.3 }, condition: null, then: [{ type: 'pause' }] },
        { id: 'resume', when: { type: 'tapObject', target: { by: 'id', id: 'resume' } }, condition: null, then: [{ type: 'resume' }] },
      ],
      sequences: [{ id: 'k', autoStart: true, steps: [{ wait: 1 }, { do: [set('done', 1)] }] }],
      tutorials: [{ id: 'kt', steps: [{ id: 'read', text: 'Paused tutorials hide', when: { type: 'message', name: 'never' } }] }],
    }, ['done']);
    const g = await play(p);
    await g.run(0.5);
    let r = await g.read();
    check('K: the game is paused', r.paused === true);
    check('K: the tutorial\'s guidance is hidden while paused', r.onboarding.tutorial.overlayVisible === false && r.onboarding.tutorial.status === 'paused', r.onboarding.tutorial);
    await g.run(3);
    r = await g.read();
    check('K: game time and the sequence\'s wait stand still while paused', v(r, 'done') === 0 && r.time < 0.32, { t: r.time, s: r.onboarding.sequences });
    await g.tap(360, 1150); await g.run(0.1);
    r = await g.read();
    check('K: resumed, the guidance shows again', r.paused === false && r.onboarding.tutorial.overlayVisible === true);
    const frames = await g.run(1, 60, (g) => ({ t: g.time, done: g.getState().variables.done }));
    const at = firstAt(frames, (f) => f.done === 1);
    check('K: the wait goes on where it was: done at game time 1.0', at && at.t >= 1 - 1e-6 && at.t < 1 + 1 / 60 + 1e-6, at);
    await g.close();
  }

  // ── L. Scene lifecycle: change scene, restart scene, restart game ──────────────────────────────────────────
  {
    const p = project('L', {
      objects: [steerHero(320, 900), button('restart', 40, 1100), button('leave', 480, 1100)],
      rules: [
        { id: 'restart', when: { type: 'tapObject', target: { by: 'id', id: 'restart' } }, condition: null, then: [{ type: 'restartScene' }] },
        { id: 'leave', when: { type: 'tapObject', target: { by: 'id', id: 'leave' } }, condition: null, then: [{ type: 'goToScene', scene: 't' }] },
      ],
      sequences: [{ id: 'late', autoStart: true, block: ['move'], steps: [{ wait: 1 }, { do: [set('late', 1, 'add')] }] }],
      tutorials: [{ id: 'lt', block: ['swipe'], steps: [{ id: 'a', text: 'First' }, { id: 'b', text: 'Second', when: { type: 'message', name: 'never' } }] }],
    }, ['late']);
    p.scenes.push({ id: 't', name: 't', width: 720, height: 1280, background: null, music: null, gravity: 0, objects: [], prefabs: [], rules: [] });
    const g = await play(p);
    await g.run(0.4);
    await g.tap(360, 640); await g.run(0.2);
    let r = await g.read();
    check('L: tutorial on step 2, sequence waiting, two gates held', r.onboarding.tutorial.stepId === 'b' && r.onboarding.sequences.length === 1 && r.onboarding.inputBlocked.length === 2, r.onboarding);
    await g.tap(120, 1150); await g.run(0.2);
    r = await g.read();
    check('L: restarting the scene starts the unfinished tutorial from step 1 (no mid-tutorial saves)', r.onboarding.tutorial?.stepId === 'a', r.onboarding.tutorial);
    check('L: … the sequence starts afresh (one run, from its first step)', r.onboarding.sequences.length === 1 && r.onboarding.sequences[0].step === 1 && r.onboarding.sequences[0].number === 1, r.onboarding.sequences);
    check('L: … the old runs ended "stopped: the scene ended"', r.onboarding.ended.sequences.some((e) => e.how === 'stopped' && /scene ended/.test(e.reason)));
    // Step "a" is read and goes on with any tap (the tutorial takes it); the next tap reaches the game.
    await g.run(0.4);
    await g.tap(360, 640); await g.run(0.2);
    await g.tap(600, 1150); await g.run(0.3);
    r = await g.read();
    check('L: going to another scene lets go of every run, gate and drawing', r.scene === 't' && r.onboarding === null || (r.onboarding.sequences.length === 0 && r.onboarding.tutorial === null && r.onboarding.inputBlocked.length === 0 && r.onboarding.counts.overlayObjects <= 1), r.onboarding);
    await g.run(2);
    r = await g.read();
    check('L: no action of the old scene\'s sequence runs later (no stale timer)', v(r, 'late') === 0, r.variables);
    await g.page.reload();
    await g.page.waitForFunction(() => window.__game);
    await g.run(0.4);
    r = await g.read();
    check('L: a whole new game (reload): the unfinished tutorial shows again, once', r.onboarding.tutorial?.stepId === 'a' && r.onboarding.sequences.length === 1);
    check('L: no page errors', g.errors.length === 0, g.errors);
    await g.close();
  }

  // ── M. Several sequences: stopping one leaves the others ────────────────────────────────────────────────────
  {
    const p = project('M', {
      objects: [button('stop', 280, 1100)],
      rules: [{ id: 'stop', when: { type: 'tapObject', target: { by: 'id', id: 'stop' } }, condition: null, then: [{ type: 'sequence', name: 'one', op: 'stop' }] }],
      sequences: ['one', 'two', 'three'].map((id) => ({ id, autoStart: true, steps: [{ wait: 0.8 }, { do: [set(id, 1)] }] })),
    }, ['one', 'two', 'three']);
    const g = await play(p);
    await g.run(0.4);
    await g.tap(360, 1150);
    await g.run(1);
    const r = await g.read();
    check('M: the stopped sequence never acts; the others finish on time', v(r, 'one') === 0 && v(r, 'two') === 1 && v(r, 'three') === 1, r.variables);
    check('M: its end is "stopped", theirs "finished"', r.onboarding.ended.sequences.find((e) => e.id === 'one')?.how === 'stopped' && r.onboarding.ended.sequences.filter((e) => e.how === 'finished').length === 2);
    await g.close();
  }

  // ── O. Low frame rate: 15, 30, 60 fps give the same timing ──────────────────────────────────────────────────
  {
    const p = project('O', { sequences: [{ id: 'o', autoStart: true, steps: [{ wait: 0.3 }, { wait: 0.3 }, { do: [set('x', 1)] }, { wait: 0.3 }, { wait: 0.1 }] }] }, ['x']);
    const ends = {};
    for (const fps of [15, 30, 60]) {
      const g = await play(p);
      // A slow frame stands for a slow device: game time may run slower than the lab's clock; play until 1.5 s of game time.
      for (let i = 0; i < 20 && (await g.read()).time < 1.5; i++) await g.run(0.5, fps);
      const e = (await g.read()).onboarding.ended.sequences.find((x) => x.id === 'o');
      ends[fps] = e?.at;
      await g.close();
    }
    check('O: at 15, 30 and 60 fps the sequence ends at 1.0 s game time, within 1/120 s', Object.values(ends).every((t) => t >= 1 - 1e-6 && t <= 1 + 1 / 120 + 1e-6), ends);
  }

  // ── P. Resource stress ─────────────────────────────────────────────────────────────────────────────────────
  {
    const sequences = Array.from({ length: 32 }, (_, i) => ({ id: `s${i}`, autoStart: true, again: 'restart', steps: [
      { wait: 0.01 + (i % 5) * 0.01 }, { when: { type: 'variable', name: 'tick', op: '>=', value: 0 }, timeout: 0.05 }, { do: [set('n', 1, 'add'), { type: 'sequence', name: `s${(i + 1) % 32}`, op: 'restart' }] },
    ] }));
    const p = project('P', {
      sequences,
      rules: [{ id: 'churn', when: { type: 'every', seconds: 0.05 }, condition: null, then: [{ type: 'tutorial', name: 'pt', op: 'replay' }, { type: 'tutorial', name: 'pt', op: 'skip' }, { type: 'tutorial', name: 'pt', op: 'replay' }] }],
      tutorials: [{ id: 'pt', start: 'action', steps: [{ id: 'a', text: 'Stress', target: { by: 'tag', tag: 'none' }, gesture: 'drag', wait: 0.02 }, { id: 'b', text: 'More', wait: 0.02 }] }],
    }, ['n', 'tick']);
    const g = await play(p);
    const before = await g.page.evaluate(() => performance.now());
    const samples = await g.run(20, 60, (g) => ({ runs: g.readOnboarding().sequences.length, overlay: g.tutorials.view.children.length, memo: g.ruleTruth.size + g.ruleClock.size + g.ruleHeld.size + g.touching.size, gates: g.readOnboarding().inputBlocked.length }));
    const took = (await g.page.evaluate(() => performance.now())) - before;
    const r = await g.read();
    const c = r.onboarding.counts;
    check('P: never more runs than the scene\'s 32 sequences', Math.max(...samples.map((s) => s.runs)) <= 32, Math.max(...samples.map((s) => s.runs)));
    check('P: what triggers remember stays bounded (no leak by step or run)', Math.max(...samples.map((s) => s.memo)) <= 40, Math.max(...samples.map((s) => s.memo)));
    check('P: the drawing stays bounded through 400 tutorial starts and skips', Math.max(...samples.map((s) => s.overlay)) <= 8, Math.max(...samples.map((s) => s.overlay)));
    check('P: runs made = ended + running (nothing lost or kept)', c.sequences.started === c.sequences.ended + c.sequences.running, c.sequences);
    check('P: overlay drawings made = destroyed (+1 showing)', [0, 1].includes(c.tutorials.overlayBuilt - c.tutorials.overlayDestroyed), c.tutorials);
    check('P: work stayed done (sequences kept acting)', v(r, 'n') > 1000, v(r, 'n'));
    console.log(`     P: 20 s of play (32 sequences restarting each other, a tutorial started/skipped 20 times a second): ${took.toFixed(0)} ms wall, counts ${JSON.stringify(c)}`);
    check('P: no page errors', g.errors.length === 0, g.errors);
    await g.close();
  }

  // ── R. A tutorial with a chasing enemy (B2 navigation, B attack slots, spawning) ───────────────────────────
  {
    const wall = (id, x, y, w, h) => box(id, x, y, w, h, { tags: ['wall'], color: '#455a64' });
    const foe = box('foe', 0, 0, 70, 70, { tags: ['foe'], color: '#ef5350', behaviors: [{ type: 'body', gravity: false, solidTag: 'wall', bounce: 0, edges: 'stop', oneWay: false }, { type: 'chase', targetTag: 'hero', speed: 200, avoidTag: 'wall', fit: true }, { type: 'attack', targetTag: 'hero', reach: 40, slot: 'melee', prepare: 0.15, telegraph: 0.6, active: 0.25, recover: 0.4, cooldown: 1.2, lunge: 0, waitAt: 180, warnColor: '#ff3b30' }] });
    const p = project('R', {
      attackSlots: { melee: 1 },
      objects: [box('hero', 320, 1000, 80, 80, { tags: ['hero'], color: '#4fc3f7', health: 100, behaviors: [{ type: 'body', gravity: false, solidTag: 'wall', bounce: 0, edges: 'stop', oneWay: false }, { type: 'steer', speed: 300, control: 'stick' }] }), wall('w1', 0, 600, 560, 40), box('gate', 600, 200, 80, 80, { tags: ['gate'], color: '#7cfc8a' })],
      prefabs: [foe],
      tutorials: [{ id: 'fight', block: ['swipe'], finish: [set('ready', 1)], steps: [
        { id: 'watch', text: 'An enemy comes around the wall', do: [{ type: 'spawn', prefab: 'foe', at: { by: 'id', id: 'gate' } }, { type: 'spawn', prefab: 'foe', at: { by: 'id', id: 'gate' } }], target: { by: 'tag', tag: 'foe' }, gesture: 'arrow', block: ['move'], when: { type: 'near', a: { by: 'tag', tag: 'foe' }, b: { by: 'id', id: 'hero' }, distance: 220 }, timeout: 12 },
        { id: 'go', text: 'Now move!', wait: 1 },
      ] }],
    }, ['ready']);
    const g = await play(p);
    const reads = await g.run(14, 60, (g) => {
      const n = g.readNavigation?.();
      const foes = g.entities.filter((e) => e.alive && e.def.tags.includes('foe'));
      return { foes: foes.length, attacking: foes.filter((e) => g.attackOf(e)?.slot).length, inWall: foes.filter((e) => e.x + e.width > 0 && e.x < 560 && e.y + e.height > 600 && e.y < 640).length, nav: n ? { agents: n.agents ?? null } : null, step: g.readOnboarding()?.tutorial?.stepId ?? null };
    });
    const r = await g.read();
    check('R: the tutorial step spawned the enemies once each (2)', Math.max(...reads.map((x) => x.foes)) === 2, Math.max(...reads.map((x) => x.foes)));
    check('R: the enemies went round the wall, never inside it (B2 navigation)', reads.every((x) => x.inWall === 0));
    check('R: attack slots respected (at most 1 melee attacker)', Math.max(...reads.map((x) => x.attacking)) <= 1);
    check('R: the step finished when an enemy came near; the tutorial completed', v(r, 'ready') === 1 && r.onboarding.ended.tutorials.some((e) => e.id === 'fight' && e.how === 'completed'), { ended: r.onboarding.ended, steps: [...new Set(reads.map((x) => x.step))] });
    check('R: no page errors', g.errors.length === 0, g.errors);
    await g.close();
  }
  {
    // S (found by the authoring benchmark): a step waits for the same event a game rule answers by changing the
    // world — the coin touched is destroyed, the enemy tapped is destroyed. The step must see the event exactly as
    // the rule did, whatever the rule's place in the list (it is asked with the rules, before their actions).
    const p = project('S', {
      objects: [box('hero', 100, 600, 80, 80, { tags: ['hero'], color: '#4fc3f7', behaviors: [{ type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'stop', oneWay: false }, { type: 'steer', speed: 400, control: 'stick' }] }),
        box('coin', 400, 610, 60, 60, { tags: ['coin'], color: '#ffd23f' }), box('enemy', 320, 300, 80, 80, { tags: ['enemy'], color: '#ef5350' })],
      rules: [
        { id: 'collect', when: { type: 'touch', a: { by: 'id', id: 'hero' }, b: { by: 'tag', tag: 'coin' } }, condition: null, then: [{ type: 'destroy', target: 'second' }] },
        { id: 'kill', when: { type: 'tapObject', target: { by: 'tag', tag: 'enemy' } }, condition: null, then: [{ type: 'destroy', target: 'first' }] },
      ],
      tutorials: [{ id: 'learn', finish: [set('ready', 1)], steps: [
        { id: 'coin', text: 'Get the coin', target: { by: 'id', id: 'coin' }, when: { type: 'touch', a: { by: 'id', id: 'hero' }, b: { by: 'id', id: 'coin' } } },
      ] }],
      sequences: [{ id: 'after-kill', autoStart: true, steps: [{ when: { type: 'tapObject', target: { by: 'id', id: 'enemy' } } }, { do: [set('killed', 1)] }] }],
    }, ['ready', 'killed']);
    const g = await play(p);
    await g.run(0.5);
    await g.key('ArrowRight', true);
    await g.run(1.5);
    await g.key('ArrowRight', false);
    await g.tap(360, 340);
    await g.run(0.5);
    const r = await g.read();
    check('S: the coin was collected (destroyed by the game rule listed first)', !r.entities.some((e) => e.id === 'coin'));
    check('S: the tutorial step waiting on that touch still ended; the tutorial completed', v(r, 'ready') === 1, r.onboarding?.tutorial);
    check('S: the sequence step waiting on the tap of an enemy the rule destroyed still ended', v(r, 'killed') === 1, r.onboarding?.sequences);
    check('S: no page errors', g.errors.length === 0, g.errors);
    await g.close();
  }
} finally {
  await browser.close();
}
console.log(`sequence.smoke: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
