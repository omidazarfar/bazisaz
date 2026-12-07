// Increment C, final (milestone 2): what the player sees of onboarding — progressive lessons and hints (§13, scenarios
// 24–26) and the words placed next to what they point at, their entrance, and the room they keep for the HUD, controls
// and Skip (§10, §11, §15; scenarios 27–37). Played in the real player (dist/index.html) on a manual clock.
//
//   npm run build && node scripts/onboarding-ux.smoke.mjs        (SOFT=1: report every failure; ONLY=27,30: some)
//
// Screen sizes are emulated viewports in headless Chromium, not devices. RTL here means Persian words drawn by the
// browser's text shaping through Pixi; it is checked for size and placement, not read by a person.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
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
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const shots = process.env.SHOTS ? resolve(process.env.SHOTS) : null;
if (shots) mkdirSync(shots, { recursive: true });
let passed = 0;
let failed = 0;
const check = (name, value, detail) => {
  const text = `${name}${detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`;
  if (!value) {
    failed++;
    console.log(`FAIL ${text}`);
    if (!soft) assert.ok(value, text);
    return;
  }
  passed++;
  console.log(`PASS ${name}`);
};
const want = (n) => !only || only.includes(String(n));

const project = (name, scene, variables = [], meta = {}) => {
  const p = encounterProject(name, { width: 720, height: 1280, objects: [], ...scene }, variables);
  p.app.appId = 'com.example.ux';
  Object.assign(p.meta, meta);
  return p;
};
const set = (name, amount, op = 'set') => ({ type: 'setVariable', name, op, amount });
const id = (i) => ({ by: 'id', id: i });
const hero = (extra = {}) => box('hero', 320, 900, 80, 80, { tags: ['hero'], color: '#4fc3f7', behaviors: [{ type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'stop', oneWay: false }, { type: 'steer', speed: 300, control: 'stick', upTag: '', downTag: '', leftTag: '', rightTag: '' }], ...extra });
const hud = (i, x, y, text) => ({ ...box(i, x, y, 0, 0), fixed: true, visual: { kind: 'text', text, color: '#ffffff', size: 40, align: 'left', outline: '#000000' } });
const inside = (b, W, H) => b.x >= 0 && b.y >= 0 && b.x + b.width <= W + 0.5 && b.y + b.height <= H + 0.5;
const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const browser = await launch();
async function play(p, { viewport = { width: 360, height: 640 } } = {}) {
  const ctx = await browser.createBrowserContext();
  const { page, errors } = await openPage(ctx, url, { project: legacyReading(p), manual: true, freshStorage: true, viewport });
  await page.waitForFunction(() => window.__game || document.querySelector('.load-error'), { timeout: 120000 });
  const loadError = await page.evaluate(() => document.querySelector('.load-error')?.textContent ?? null);
  if (loadError) throw new Error(loadError);
  return {
    page, errors,
    run: (seconds, each = null) => page.evaluate(({ seconds, each }) => {
      const g = window.__game;
      const out = [];
      const fn = each ? new Function('g', `return (${each})(g)`) : null;
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        g.stepManualFrame(1 / 60);
        if (fn) out.push(fn(g));
      }
      return out;
    }, { seconds, each: each ? each.toString() : null }),
    tap: (x, y) => page.evaluate(({ x, y }) => window.__game.tap(x, y), { x, y }),
    send: (name) => page.evaluate((name) => window.__game.outbox.push({ name, context: {} }), name),
    read: () => page.evaluate(() => {
      const g = window.__game;
      const s = g.getState();
      const box = (e) => (e ? g.screenBoxOf(e) : null);
      return { view: { ...g.view }, variables: s.variables, onboarding: g.readOnboarding(), screen: Object.fromEntries(g.entities.filter((e) => e.alive).map((e) => [e.def.id, box(e)])), controls: g.controlBoxes(), hud: g.hudBoxes() };
    }),
    shot: async (name) => {
      if (!shots) return;
      // The manual clock moves the game but does not draw: draw this frame before taking it.
      await page.evaluate(() => window.__game.app.render());
      await page.screenshot({ path: resolve(shots, `${name}.png`) });
    },
    close: async () => {
      await page.close();
      await ctx.close();
    },
  };
}
const v = (r, name) => r.variables[name];
const T = (r) => r.onboarding?.tutorial;
const P = (r) => T(r)?.placement;

try {
  // ── Progressive lessons and hints (§13; 24–26) ──
  if (want(24)) {
    // 24: two lessons eligible when the scene starts: they show one at a time, in the scene's order, each saying why it
    // started; a lesson started later by a rule (a new mechanic appears) waits its turn behind them.
    const p = project('L24', {
      objects: [hero(), box('drone', 300, 400, 100, 100, { color: '#ef5350' })],
      rules: [{ id: 'new', when: { type: 'after', seconds: 0.2 }, condition: null, then: [{ type: 'tutorial', name: 'drones', op: 'start' }] }],
      tutorials: [
        { id: 'move', steps: [{ id: 'm', text: 'Drag to move', wait: 0.6 }] },
        { id: 'goal', steps: [{ id: 'g', text: 'Collect the sparks', wait: 0.6 }] },
        { id: 'drones', start: 'action', steps: [{ id: 'd', text: 'Tap a drone to zap it', target: id('drone'), when: { type: 'tapObject', target: id('drone') } }] },
      ],
    });
    const g = await play(p);
    await g.run(0.3);
    let r = await g.read();
    check('24: the first eligible lesson shows first', T(r)?.id === 'move' && /firstPlay/.test(T(r)?.startedBy), T(r));
    check('24: the others wait in order (scene order, then the rule\'s)', r.onboarding.tutorialQueue.map((q) => q.id).join() === 'goal,drones', r.onboarding.tutorialQueue);
    await g.run(0.6);
    r = await g.read();
    check('24: then the second', T(r)?.id === 'goal');
    await g.run(0.7);
    r = await g.read();
    check('24: then the mechanic\'s lesson, started by the rule', T(r)?.id === 'drones' && /action/.test(T(r)?.startedBy), T(r));
    await g.close();
  }
  if (want(25)) {
    // 25: each lesson is remembered on its own: finishing one does not mark the other seen; a replay shows a seen one.
    const p = project('L25', {
      objects: [hero()],
      rules: [
        { id: 'b', when: { type: 'message', name: 'b' }, condition: null, then: [{ type: 'tutorial', name: 'jump', op: 'start' }] },
        { id: 'again', when: { type: 'message', name: 'again' }, condition: null, then: [{ type: 'tutorial', name: 'move', op: 'replay' }] },
      ],
      tutorials: [
        { id: 'move', steps: [{ id: 'm', text: 'Drag to move', wait: 0.3 }] },
        { id: 'jump', start: 'action', steps: [{ id: 'j', text: 'Tap to jump', wait: 0.3 }] },
      ],
    });
    const g = await play(p);
    await g.run(0.8);
    let r = await g.read();
    const seen = Object.fromEntries(r.onboarding.tutorials.map((t) => [t.id, t.seen]));
    check('25: the finished lesson is remembered, the other is not', seen.move === 1 && seen.jump === 0, seen);
    await g.send('b');
    await g.run(0.2);
    r = await g.read();
    check('25: the other still shows when its rule starts it', T(r)?.id === 'jump');
    await g.run(0.5);
    await g.send('again');
    await g.run(0.2);
    r = await g.read();
    check('25: a seen lesson shows again on replay', T(r)?.id === 'move' && T(r)?.replay === true, T(r));
    await g.close();
  }
  if (want(26)) {
    // 26: a hint, started by a rule when the player has not moved for a while: no Skip, holds nothing back, never takes a
    // tap; a lesson (mandatory) keeps its Skip and its block.
    const p = project('L26', {
      objects: [hero()],
      rules: [
        { id: 'idle', when: { type: 'after', seconds: 1 }, condition: { name: 'moved', op: '==', value: 0 }, then: [{ type: 'tutorial', name: 'nudge', op: 'start' }] },
        { id: 'tap', when: { type: 'tap' }, condition: null, then: [set('taps', 1, 'add')] },
      ],
      tutorials: [{ id: 'nudge', start: 'action', style: 'hint', steps: [{ id: 'n', text: 'Try dragging anywhere', why: 'Move to find the sparks', gesture: 'drag', wait: 3 }] }],
    }, ['moved', 'taps']);
    const g = await play(p);
    await g.run(1.3);
    let r = await g.read();
    check('26: the hint shows after the idle time', T(r)?.id === 'nudge' && T(r)?.style === 'hint', T(r));
    check('26: a hint has no Skip and holds nothing back', !T(r)?.skipButton && r.onboarding.inputBlocked.length === 0, { skip: T(r)?.skipButton, blocked: r.onboarding.inputBlocked });
    // Found by the independent authoring agent (C final §19): the lab said `skippable: true` for a hint it drew no Skip for.
    check('26: the lab does not call a hint skippable', T(r)?.skippable === false, { skippable: T(r)?.skippable });
    await g.tap(360, 300);
    await g.run(0.1);
    r = await g.read();
    check('26: a tap during a hint is the game\'s', v(r, 'taps') === 1 && T(r)?.id === 'nudge', { taps: v(r, 'taps') });
    await g.shot('26-hint');
    await g.close();
  }

  // ── Words next to what they point at (§10, §15; 27–35, 37) ──
  if (want(27)) {
    // 27: a target in the middle: the words go next to it (not across the screen), cover neither it nor anything else,
    // and a pointer joins them.
    const p = project('U27', {
      objects: [hero(), box('drone', 300, 560, 120, 120, { color: '#ef5350' })],
      tutorials: [{ id: 't', steps: [{ id: 'z', text: 'Tap the drone to zap it', why: 'Drones steal your sparks', target: id('drone'), gesture: 'tap', when: { type: 'tapObject', target: id('drone') } }] }],
    });
    const g = await play(p);
    await g.run(0.6);
    const r = await g.read();
    const pl = P(r);
    check('27: placed as a callout next to the target', pl?.mode === 'callout' && pl.distance <= 60, pl);
    check('27: it does not cover the target', !overlap(pl.box, r.screen.drone), { box: pl.box, target: r.screen.drone });
    check('27: it covers nothing reserved', pl.covers.length === 0, pl.covers);
    check('27: inside the screen', inside(pl.box, r.view.width, r.view.height), pl.box);
    check('27: the reason shows with the action', T(r).why === 'Drones steal your sparks');
    await g.shot('27-callout');
    await g.close();
  }
  if (want(28)) {
    // 28: the target sits right above an on-screen jump button and next to the HUD line: the words keep clear of both.
    const p = project('U28', {
      objects: [
        hero({ behaviors: [{ type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'stop', oneWay: false }, { type: 'jumper', jumpSpeed: 600, maxJumps: 1, on: 'button', buttonTag: 'jumpbtn' }] }),
        { ...box('jump', 520, 1080, 160, 160, { tags: ['jumpbtn'], color: '#ffd23f' }), fixed: true },
        box('crate', 540, 900, 110, 110, { color: '#8d6e63' }),
        hud('lives', 24, 860, 'Lives 3'),
      ],
      tutorials: [{ id: 't', steps: [{ id: 'c', text: 'Push the crate onto the switch', target: id('crate'), wait: 5 }] }],
    });
    const g = await play(p);
    await g.run(0.6);
    const r = await g.read();
    const pl = P(r);
    check('28: next to the target', pl?.mode === 'callout' && pl.distance <= 80, pl);
    check('28: it covers neither the jump button nor the HUD', !r.controls.some((c) => overlap(pl.box, c)) && !r.hud.some((h) => overlap(pl.box, h)), { pl: pl.box, controls: r.controls, hud: r.hud, candidates: pl.candidates });
    await g.shot('28-controls-hud');
    await g.close();
  }
  if (want(29)) {
    // 29: a target just under the Skip button, top right: the words do not cover Skip, and Skip still works.
    const p = project('U29', {
      objects: [hero(), box('gem', 560, 120, 100, 100, { color: '#7c4dff' })],
      tutorials: [{ id: 't', steps: [{ id: 'g', text: 'This gem opens the gate', target: id('gem'), wait: 5 }] }],
    });
    const g = await play(p);
    await g.run(0.6);
    let r = await g.read();
    const pl = P(r);
    check('29: the words keep clear of Skip', !overlap(pl.box, T(r).skipButton), { pl: pl.box, skip: T(r).skipButton });
    const s = T(r).skipButton;
    await g.tap(s.x + s.width / 2, s.y + s.height / 2);
    await g.run(0.1);
    r = await g.read();
    check('29: Skip works', !T(r));
    await g.close();
  }
  if (want(30)) {
    // 30: hysteresis: a target that jitters (a few pixels each frame) does not make the words change side.
    const p = project('U30', {
      objects: [hero(), box('bob', 300, 600, 100, 100, { color: '#26a69a', behaviors: [{ type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'none', oneWay: false }] })],
      rules: [
        { id: 'l', when: { type: 'every', seconds: 0.1 }, condition: null, then: [{ type: 'moveBy', target: id('bob'), dx: 18, dy: 14 }] },
        { id: 'r', when: { type: 'every', seconds: 0.2 }, condition: null, then: [{ type: 'moveBy', target: id('bob'), dx: -36, dy: -28 }] },
      ],
      tutorials: [{ id: 't', steps: [{ id: 'b', text: 'Follow the little robot', target: id('bob'), wait: 5 }] }],
    });
    const g = await play(p);
    await g.run(0.4);
    const sides = await g.run(2, (g) => g.readOnboarding()?.tutorial?.placement?.side ?? null);
    const changes = sides.filter((s, i) => i && s !== sides[i - 1]).length;
    check('30: the side does not flip as the target jitters', changes === 0, { changes, first: sides[0] });
    await g.close();
  }
  if (want(31)) {
    // 31: a target moving through the world while the camera scrolls: the words follow it, stay next to it, and are
    // never laid out again (no text rebuilt per frame: one card per step).
    const p = project('U31', {
      width: 2400,
      objects: [
        hero({ x: 300, behaviors: [{ type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'none', oneWay: false }, { type: 'camera', lock: 'free', smooth: 0 }] }),
        box('drone', 400, 600, 100, 100, { color: '#ef5350' }),
      ],
      rules: [{ id: 'go', when: { type: 'start' }, condition: null, then: [{ type: 'glide', target: id('hero'), x: 1500, y: 900, seconds: 3, ease: 'linear' }, { type: 'glide', target: id('drone'), x: 1600, y: 600, seconds: 3, ease: 'linear' }] }],
      tutorials: [{ id: 't', steps: [{ id: 'd', text: 'Chase the drone', target: id('drone'), wait: 6 }] }],
    });
    const g = await play(p);
    await g.run(0.3);
    const built0 = (await g.read()).onboarding.counts.tutorials.overlayBuilt;
    const samples = await g.run(2.4, (g) => {
      const t = g.readOnboarding()?.tutorial;
      const d = g.entities.find((e) => e.def.id === 'drone');
      return { pl: t?.placement, target: g.screenBoxOf(d), cam: g.camera.x };
    });
    const r = await g.read();
    const far = samples.filter((s) => s.pl && s.pl.distance > 90);
    check('31: the camera scrolled', samples.at(-1).cam - samples[0].cam > 300, { from: samples[0].cam, to: samples.at(-1).cam });
    check('31: the words stay next to the moving target', far.length === 0 && samples.every((s) => s.pl?.mode === 'callout'), far.slice(0, 2));
    check('31: the card is built once for the step (no per-frame text)', r.onboarding.counts.tutorials.overlayBuilt === built0, { built0, now: r.onboarding.counts.tutorials.overlayBuilt });
    await g.close();
  }
  if (want(32)) {
    // 32: a target off screen: an arrow at the edge points to it, and the words go with the arrow (not a far panel).
    const p = project('U32', {
      width: 2400,
      objects: [hero({ behaviors: [{ type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'none', oneWay: false }, { type: 'camera', lock: 'free', smooth: 0 }] }), box('door', 2000, 600, 120, 200, { color: '#ffd23f' })],
      tutorials: [{ id: 't', steps: [{ id: 'd', text: 'The door is this way', target: id('door'), wait: 5 }] }],
    });
    const g = await play(p);
    await g.run(0.6);
    const r = await g.read();
    const pl = P(r);
    check('32: off screen: the words go with the edge arrow', pl?.mode === 'edge' && T(r).target === 'offscreen', pl);
    check('32: next to the arrow, at the side the target is', pl.target.x > r.view.width * 0.75 && pl.distance <= 60 && inside(pl.box, r.view.width, r.view.height), pl);
    await g.shot('32-offscreen');
    await g.close();
  }
  if (want(33)) {
    // 33: a target that is gone: the panel takes the words (fallback), and the lab says why.
    const p = project('U33', {
      objects: [hero(), box('drone', 300, 400, 100, 100)],
      rules: [{ id: 'k', when: { type: 'start' }, condition: null, then: [{ type: 'destroy', target: id('drone') }] }],
      tutorials: [{ id: 't', steps: [{ id: 'z', text: 'Tap the drone', target: id('drone'), when: { type: 'tapObject', target: id('drone') } }] }],
    });
    const g = await play(p);
    await g.run(0.6);
    const r = await g.read();
    const pl = P(r);
    check('33: missing target: the panel, with the reason', pl?.mode === 'fallback' && pl.fallback === 'the target is gone', pl);
    check('33: the lab notes the target is gone', /gone/.test(T(r).note ?? ''), T(r).note);
    await g.close();
  }
  if (want(34)) {
    // 34: a small portrait screen and a wide landscape one: the words stay on screen, next to the target.
    for (const [label, viewport, meta, scene, at] of [
      ['small portrait', { width: 320, height: 568 }, {}, {}, [560, 1100]],
      ['wide landscape', { width: 960, height: 540 }, { orientation: 'landscape', width: 1280, height: 720 }, { width: 1280, height: 720 }, [1150, 80]],
    ]) {
      const p = project('U34', { ...scene, objects: [hero({ x: 200, y: 300 }), box('gem', at[0], at[1], 100, 100, { color: '#7c4dff' })], tutorials: [{ id: 't', steps: [{ id: 'g', text: 'Grab the gem in the corner to power the gate', target: id('gem'), wait: 5 }] }] }, [], meta);
      const g = await play(p, { viewport });
      await g.run(0.6);
      const r = await g.read();
      const pl = P(r);
      check(`34: ${label}: inside the screen, next to the target`, pl?.mode === 'callout' && inside(pl.box, r.view.width, r.view.height) && pl.distance <= 80 && !overlap(pl.box, r.screen.gem), { pl, view: r.view });
      await g.shot(`34-${label.replace(' ', '-')}`);
      await g.close();
    }
  }
  if (want(35)) {
    // 35: the longest text allowed, and Persian (right-to-left) words: wrapped inside the screen, not over the target.
    for (const [label, text] of [
      ['long text', 'Hold the button to charge the pulse, then release it near three drones at once to clear them all and save the sparks they were carrying away fast'],
      ['Persian text', 'روی پهپاد بزن تا جرقه‌ها را پس بگیری'],
    ]) {
      const p = project('U35', { objects: [hero(), box('drone', 280, 700, 120, 120)], tutorials: [{ id: 't', steps: [{ id: 'z', text, target: id('drone'), wait: 5 }] }] });
      const g = await play(p);
      await g.run(0.6);
      const r = await g.read();
      const pl = P(r);
      check(`35: ${label}: inside the screen, not over the target`, inside(pl.box, r.view.width, r.view.height) && !overlap(pl.box, r.screen.drone) && pl.box.width <= r.view.width, pl);
      check(`35: ${label}: no page errors`, g.errors.length === 0, g.errors);
      await g.shot(`35-${label.replace(' ', '-')}`);
      await g.close();
    }
  }
  if (want(37)) {
    // 37: an author's explicit side is kept; "panel" gives the first C layout (across the screen) for a game that wants it.
    const p = project('U37', {
      objects: [hero(), box('drone', 300, 600, 100, 100)],
      tutorials: [{ id: 't', steps: [{ id: 'a', text: 'Above it', target: id('drone'), placement: 'above', wait: 0.5 }, { id: 'b', text: 'The old panel', target: id('drone'), placement: 'panel', wait: 5 }] }],
    });
    const g = await play(p);
    await g.run(0.3);
    let r = await g.read();
    check('37: an explicit side is kept', P(r)?.side === 'above' && P(r).reason === 'forced', P(r));
    await g.run(0.5);
    r = await g.read();
    check('37: placement "panel" keeps the first layout', P(r)?.mode === 'panel' && P(r).box.width > r.view.width * 0.3, P(r));
    await g.close();
  }

  // ── A new step is noticed (§11; 36) ──
  if (want(36)) {
    // 36: a new step's card fades and grows in, with an accent; it is not replayed while the target moves; with reduced
    // motion it only fades (no scaling). The tick for a step done shows where the words were, not mid-screen.
    for (const calm of [false, true]) {
      const p = project('U36', {
        objects: [hero(), box('drone', 300, 600, 100, 100, { behaviors: [{ type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'none', oneWay: false }] })],
        rules: [{ id: 'm', when: { type: 'every', seconds: 0.05 }, condition: null, then: [{ type: 'moveBy', target: id('drone'), dx: 3, dy: 0 }] }],
        tutorials: [{ id: 't', steps: [{ id: 'a', text: 'First', target: id('drone'), wait: 0.8 }, { id: 'b', text: 'Second', target: id('drone'), wait: 3 }] }],
      }, [], calm ? { reducedMotion: true } : {});
      const g = await play(p);
      await g.run(0.05);
      const first = await g.run(0.35, (g) => g.readOnboarding()?.tutorial?.card);
      const later = await g.run(0.35, (g) => g.readOnboarding()?.tutorial?.entrance);
      const at = await g.run(0.2, (g) => ({ step: g.readOnboarding()?.tutorial?.stepId, entrance: g.readOnboarding()?.tutorial?.entrance, card: g.readOnboarding()?.tutorial?.card }));
      const entered = at.find((x) => x.step === 'b');
      const label = calm ? 'reduced motion' : 'normal';
      check(`36: ${label}: the card fades in`, first[0].alpha < 0.6 && first.at(-1).alpha === 1, first.map((c) => c.alpha));
      check(`36: ${label}: ${calm ? 'no scaling' : 'it grows in'}`, calm ? first.every((c) => c.scale === 1) : first[0].scale < 0.95, first.map((c) => c.scale));
      check(`36: ${label}: a moving target does not replay the entrance`, later.every((e, i) => !i || e > later[i - 1]), later.slice(0, 5));
      check(`36: ${label}: the next step enters afresh`, entered && entered.entrance < 0.1 && entered.card.alpha < 0.8, entered);
      await g.close();
    }
  }
} finally {
  await browser.close();
}
console.log(`onboarding-ux.smoke: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
