// Increment C, final 2 (milestone 2): reading a lesson is safe. While a lesson's card is read the game world stands
// still (the tutorial's own clock goes on), Continue and Skip sit in the card and answer at once, and a step with
// something to do starts its practice only after Continue. Scenarios 1–35: reading safety (1–7), interaction (8–13),
// Skip and lifecycle (14–21), contextual timing (22–25), what the player sees (26–30), compatibility (31–35); C final
// resource audit (36–41): fades, the pause rule, demonstrations, tap anywhere, and what cards leave in the renderer.
// Played in the real player (dist/index.html) on a manual clock.
//
//   npm run build && node scripts/onboarding-reading.smoke.mjs      (SOFT=1: report every failure; ONLY=1,8: some)
//   DIST=<folder with index.html> SOFT=1 node scripts/onboarding-reading.smoke.mjs   the same scenarios on another build
//                                                                    (the C-final build, before this change)
//
// Screen sizes are emulated viewports in headless Chromium, not devices; taps are synthetic (window.__game.tap), not
// touches on a real screen. 31–35 also load the engine's own checks (validate.ts, quality.ts) through Vite.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, openPage, root } from './lib.mjs';
import { box, project as encounterProject } from './benchmarks/encounter-fixtures.mjs';
import { loadEngine } from './catalogue/build.mjs';

const url = pathToFileURL(resolve(process.env.DIST ? resolve(process.env.DIST) : resolve(root, 'dist'), 'index.html')).href;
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

const VARS = ['hits', 'ticks', 'taps', 'waited', 'seqdone', 'done', 'ready', 'zapped', 'fight', 'spawned', 'pauses', 'other'];
const project = (name, scene, extra = {}) => {
  const p = encounterProject(name, { width: 720, height: 1280, objects: [], ...scene }, VARS);
  p.app.appId = 'com.example.reading';
  Object.assign(p.meta, extra.meta ?? {});
  if (extra.scenes) p.scenes.push(...extra.scenes);
  return p;
};
const set = (name, amount, op = 'set') => ({ type: 'setVariable', name, op, amount });
const id = (i) => ({ by: 'id', id: i });
const tag = (t) => ({ by: 'tag', tag: t });
const rule = (name, when, then, condition = null) => ({ id: name, when, condition, then });
const steer = { type: 'steer', speed: 300, control: 'stick', upTag: '', downTag: '', leftTag: '', rightTag: '' };
const body = { type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'stop', oneWay: false };
const hero = (x = 320, y = 900) => box('hero', x, y, 80, 80, { tags: ['hero'], color: '#4fc3f7', behaviors: [body, steer] });
const drone = (i, x, y) => box(i, x, y, 64, 64, { tags: ['drone'], color: '#ef5350', behaviors: [{ ...body }, { type: 'chase', targetTag: 'hero', speed: 140 }] });
const faller = () => box('rock', 100, 100, 60, 60, { tags: ['rock'], color: '#a1887f', behaviors: [{ type: 'body', gravity: true, solidTag: '', bounce: 0, edges: 'none', oneWay: false }] });
const shot = () => box('shot', 20, 400, 30, 30, { tags: ['shot'], color: '#ffee58', behaviors: [{ type: 'mover', vx: 290, vy: 0, speedVariable: '', atEdge: 'wrap' }] });
const pauseBtn = () => ({ ...box('pause-btn', 620, 20, 80, 80, { color: '#ffffff' }), fixed: true });
/** The busy world of 1–7: a drone chasing the hero, a falling rock, a flying shot, a timer, a damage rule, a sequence. */
const busyRules = [
  rule('hurt', { type: 'touch', a: id('hero'), b: tag('drone') }, [set('hits', 1, 'add')]),
  rule('tick', { type: 'every', seconds: 1 }, [set('ticks', 1, 'add')]),
  rule('tapped', { type: 'tap' }, [set('taps', 1, 'add')]),
  rule('later', { type: 'start' }, [{ type: 'wait', seconds: 2 }, set('waited', 1)]),
];
const busy = (tutorials, more = {}) => project('R', {
  objects: [hero(), drone('drone', 320, 500), faller(), shot()],
  rules: [...busyRules],
  sequences: [{ id: 'clock', autoStart: true, steps: [{ wait: 2 }, { do: [set('seqdone', 1)] }] }],
  tutorials,
  // Some gravity, so the rock (the only body with gravity) falls when the world runs.
  gravity: 300,
  ...more,
});
const lesson = (steps, more = {}) => ({ id: 'learn', start: 'always', finish: [set('ready', 1)], steps, ...more });
const readStep = (text = 'Drones chase you. Keep moving!') => ({ id: 'read', text });
const zapStep = (more = {}) => ({ id: 'zap', text: 'Tap the drone to zap it', target: id('drone'), gesture: 'tap', when: { type: 'tapObject', target: id('drone') }, done: [set('zapped', 1)], ...more });

const browser = await launch();
let engine = null;
async function play(p, { viewport = { width: 360, height: 640 } } = {}) {
  const ctx = await browser.createBrowserContext();
  const { page, errors } = await openPage(ctx, url, { project: p, manual: true, freshStorage: true, viewport });
  await page.waitForFunction(() => window.__game || document.querySelector('.load-error'), { timeout: 120000 });
  const loadError = await page.evaluate(() => document.querySelector('.load-error')?.textContent ?? null);
  if (loadError) throw new Error(loadError);
  const g = {
    page, errors,
    run: (seconds) => page.evaluate((n) => { for (let i = 0; i < n; i++) window.__game.stepManualFrame(1 / 60); }, Math.round(seconds * 60)),
    tap: (x, y) => page.evaluate(({ x, y }) => window.__game.tap(x, y), { x, y }),
    key: (code, down = true) => page.evaluate(({ code, down }) => document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true })), { code, down }),
    eval: (fn, arg) => page.evaluate(fn, arg),
    read: () => page.evaluate(() => {
      const g = window.__game;
      const s = g.getState();
      const ent = Object.fromEntries(s.entities.map((e) => [e.id, { x: e.x, y: e.y }]));
      return { time: g.time, scene: s.scene, variables: s.variables, ent, count: s.entities.length, drones: s.entities.filter((e) => e.tags.includes('drone')).length, paused: g.paused, onboarding: g.readOnboarding(), frozen: g.frozen ?? null, viewPerCss: g.viewPerCssPixel?.() ?? null, overlayChildren: g.tutorials.view.children.length };
    }),
    shot: async (name) => {
      if (!shots) return;
      await page.evaluate(() => window.__game.app.render());
      await page.screenshot({ path: resolve(shots, `${name}.png`) });
    },
    close: async () => { await page.close(); await ctx.close(); },
  };
  return g;
}
const T = (r) => r.onboarding?.tutorial ?? null;
const v = (r, n) => r.variables[n];
const mid = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
/** Taps the step's Continue button (where the readout says it is). */
const pressContinue = async (g) => { const b = T(await g.read())?.continueButton; if (b) await g.tap(mid(b).x, mid(b).y); return b; };
const pressSkip = async (g) => { const b = T(await g.read())?.skipButton; if (b) await g.tap(mid(b).x, mid(b).y); return b; };

try {
  // ── Reading safety (1–7): nothing in the world moves, hurts or counts down while a lesson is read ──
  if (want(1) || want(2) || want(3) || want(4) || want(5) || want(6) || want(7)) {
    const g = await play(busy([lesson([readStep(), zapStep()])]));
    await g.run(0.5);
    const a = await g.read();
    await g.run(30);
    const b = await g.read();
    const t = T(b);
    if (want(1)) check('1: a slow reader (30 s): the chasing drone does not move and the game clock stands still', t?.phase === 'reading' && b.ent.drone && a.ent.drone && b.ent.drone.y === a.ent.drone.y && b.time === a.time, { before: a.ent.drone, after: b.ent.drone, time: [a.time, b.time], phase: t?.phase });
    if (want(2)) check('2: physics stands still: a falling rock stays where it was', b.ent.rock && b.ent.rock.y === a.ent.rock.y, { before: a.ent.rock, after: b.ent.rock });
    if (want(3)) check('3: a flying shot stays where it was', b.ent.shot && b.ent.shot.x === a.ent.shot.x, { before: a.ent.shot, after: b.ent.shot });
    if (want(4)) check('4: an "every 1 s" timer does not tick while read', v(b, 'ticks') === v(a, 'ticks'), { before: v(a, 'ticks'), after: v(b, 'ticks') });
    if (want(5)) check('5: a sequence\'s wait and a rule\'s wait do not run out while read', v(b, 'seqdone') === 0 && v(b, 'waited') === 0, b.variables);
    if (want(6)) check('6: no damage while read (30 s next to a chaser)', v(b, 'hits') === 0, b.variables);
    // 7: the tutorial's own clock goes on (the card came in) and the freeze is said, with its owner.
    const fr = b.onboarding?.frozen;
    if (want(7)) check('7: the card keeps its own clock (entrance done) and the readout names the freeze and its owner', b.onboarding?.tutorial?.card?.alpha === 1 && fr?.owners?.length === 1 && fr.owners[0].owner === 'tutorial:learn' && fr.worldClock === 'stopped' && t?.readingFor >= 29, { frozen: fr, card: t?.card, readingFor: t?.readingFor });
    // After the reading: no catch-up. The timer ticks once a second from now, not 30 times at once.
    await pressContinue(g);
    await g.run(0.5);
    const c = await g.read();
    if (want(4)) check('4: … and after Continue no burst: at most one tick in the first half second', v(c, 'ticks') - v(b, 'ticks') <= 1 && c.time - b.time < 0.6, { ticks: [v(b, 'ticks'), v(c, 'ticks')], time: [b.time, c.time] });
    if (want(5)) check('5: … nor do the waits finish at once (they had 2 s, about 1.5 s are left)', v(c, 'seqdone') === 0 && v(c, 'waited') === 0, c.variables);
    await g.close();
  }

  // ── Interaction (8–13) ──
  if (want(8)) {
    const g = await play(busy([lesson([readStep(), zapStep()])]));
    await g.run(0.6);
    const b = await pressContinue(g);
    await g.run(0.1);
    const r = await g.read();
    check('8: Continue on a step with nothing to do completes it; the tap does not reach the game (no "tap" rule)', b && T(r)?.stepId === 'zap' && v(r, 'taps') === 0, { cont: b, t: T(r)?.stepId, taps: v(r, 'taps') });
    await g.close();
  }
  if (want(9) || want(10)) {
    const g = await play(busy([lesson([zapStep({ timeout: 3, ifTimeout: 'next' }), readStep('Well done')])]));
    // 10 s of reading first: the step's timeout must not be used up by it.
    await g.run(10);
    // Tapping the target itself while reading only goes on to the practice: it neither zaps nor completes the step.
    await g.eval(() => { const g = window.__game; const e = g.entities.find((x) => x.def.id === 'drone'); const b = g.screenBoxOf(e); g.tap(b.x + b.width / 2, b.y + b.height / 2); });
    await g.run(0.1);
    const r = await g.read();
    if (want(9)) check('9: a tap on the target while reading neither zaps it nor completes the step (it only ends the reading)', T(r)?.stepId === 'zap' && v(r, 'zapped') === 0, { t: T(r)?.stepId, zapped: v(r, 'zapped') });
    if (want(9)) check('9: … the practice starts: the world runs, the card stays, no Continue button now, Skip still there', T(r)?.phase === 'practice' && !r.onboarding.frozen && !T(r)?.continueButton && T(r)?.skipButton, T(r));
    let r2;
    // The timeout counts from the practice, not from when the card came: 10 s of reading did not use it up.
    await g.run(2);
    r2 = await g.read();
    const still = T(r2)?.stepId === 'zap';
    await g.run(1.5);
    const r3 = await g.read();
    if (want(10)) check('10: the step\'s timeout (3 s) counts from the practice, after 10 s of reading: still there after 2 s, over after 3.5 s', still && T(r3)?.stepId !== 'zap', { at2: T(r2)?.stepId, at35: T(r3)?.stepId, ended: r3.onboarding.ended });
    await g.close();
  }
  if (want(10)) {
    const g = await play(busy([lesson([zapStep(), readStep('Well done')])]));
    await g.run(0.6);
    await pressContinue(g);
    await g.run(0.1);
    await g.eval(() => { const g = window.__game; const e = g.entities.find((x) => x.def.id === 'drone'); const b = g.screenBoxOf(e); g.tap(b.x + b.width / 2, b.y + b.height / 2); });
    await g.run(0.2);
    const r = await g.read();
    check('10: in practice, doing what it asks completes the step (and its done ran)', v(r, 'zapped') === 1 && T(r)?.stepId === 'read' && T(r)?.phase === 'reading', { zapped: v(r, 'zapped'), t: T(r)?.stepId, phase: T(r)?.phase });
    await g.close();
  }
  if (want(11)) {
    const g = await play(busy([lesson([readStep('First'), readStep('Second'), readStep('Third')].map((s, i) => ({ ...s, id: `r${i}` })))]));
    await g.run(0.6);
    await pressContinue(g);
    // A second tap in the very next frames (a double tap, the same finger) does not skip the next card unread.
    await g.run(0.05);
    await g.tap(360, 200);
    await g.run(0.1);
    let r = await g.read();
    check('11: a double tap does not pass the next card unread (taps in its first 0.6 s are ignored)', T(r)?.stepId === 'r1', T(r)?.stepId);
    await g.run(1);
    await g.tap(360, 200);
    await g.run(0.1);
    r = await g.read();
    check('11: a tap anywhere, once the card has been up a moment, goes on (Continue is not the only way)', T(r)?.stepId === 'r2' && v(r, 'taps') === 0, { t: T(r)?.stepId, taps: v(r, 'taps') });
    await g.close();
  }
  if (want(12)) {
    const g = await play(busy([lesson([readStep(), readStep('Two')].map((s, i) => ({ ...s, id: `r${i}` })))]));
    await g.run(0.6);
    const a = await g.read();
    await g.key('ArrowRight', true);
    await g.run(1);
    const b = await g.read();
    await g.key('ArrowRight', false);
    await g.key('Enter', true);
    await g.run(0.1);
    await g.key('Enter', false);
    const c = await g.read();
    check('12: a held arrow does not move the hero while reading; Enter goes on', b.ent.hero.x === a.ent.hero.x && T(c)?.stepId === 'r1', { hero: [a.ent.hero.x, b.ent.hero.x], step: T(c)?.stepId });
    await g.close();
  }
  if (want(13)) {
    const p = busy([lesson([readStep()])]);
    p.scenes[0].objects.push(pauseBtn());
    p.scenes[0].rules.push(rule('pause', { type: 'tapObject', target: id('pause-btn') }, [{ type: 'pause' }, set('pauses', 1, 'add')]));
    const g = await play(p);
    await g.run(0.6);
    await g.eval(() => { const g = window.__game; const e = g.entities.find((x) => x.def.id === 'pause-btn'); const b = g.screenBoxOf(e); g.tap(b.x + b.width / 2, b.y + b.height / 2); });
    await g.run(0.2);
    const r = await g.read();
    check('13: the game\'s own pause button still works while reading; the card is hidden while paused, the lesson waits', r.paused && v(r, 'pauses') === 1 && T(r)?.phase === 'reading' && T(r)?.overlayVisible === false, { paused: r.paused, pauses: v(r, 'pauses'), t: T(r) && { phase: T(r).phase, visible: T(r).overlayVisible } });
    await g.close();
  }

  // ── Skip and lifecycle (14–21) ──
  if (want(14)) {
    const g = await play(busy([lesson([readStep(), zapStep()])]));
    await g.run(0.6);
    const sb = await pressSkip(g);
    await g.run(0.1);
    const a = await g.read();
    await g.run(1.2);
    const b = await g.read();
    check('14: Skip in the card ends the lesson as skipped, runs its finish, and lets the world go', sb && T(a) === null && a.onboarding.ended.tutorials.at(-1)?.how === 'skipped' && v(a, 'ready') === 1 && !a.onboarding.frozen && b.time > a.time + 1 && v(a, 'taps') === 0, { sb, ended: a.onboarding.ended.tutorials, frozen: a.onboarding.frozen });
    await g.close();
  }
  if (want(15)) {
    const g = await play(busy([lesson([zapStep()])]));
    await g.run(0.6);
    await pressContinue(g);
    await g.run(0.2);
    await pressSkip(g);
    await g.run(0.1);
    const r = await g.read();
    check('15: Skip works in practice too (it stays in the card), and nothing is left frozen', T(r) === null && r.onboarding.ended.tutorials.at(-1)?.how === 'skipped' && !r.onboarding.frozen, { ended: r.onboarding.ended.tutorials, frozen: r.onboarding.frozen });
    await g.close();
  }
  if (want(16)) {
    const g = await play(busy([lesson([readStep()])]));
    await g.run(0.6);
    await g.eval(() => { window.__game.tutorials.command('learn', 'replay'); });
    await g.run(0.6);
    await g.eval(() => { window.__game.tutorials.command('learn', 'replay'); });
    await g.run(0.6);
    const r = await g.read();
    check('16: replaying a lesson while it is read leaves one owner of the freeze, not one per replay', (r.onboarding.frozen?.owners?.length ?? 0) <= 1 && (T(r) === null || T(r).phase === 'reading'), { frozen: r.onboarding.frozen, t: T(r)?.phase });
    await g.close();
  }
  if (want(17)) {
    const p = busy([lesson([readStep()])], {});
    p.scenes.push({ ...p.scenes[0], id: 'two', name: 'two', tutorials: [], sequences: [], objects: [hero(), drone('drone', 320, 300)] });
    const g = await play(p);
    await g.run(0.6);
    await g.eval(() => { window.__game.nextScene = 'two'; });
    await g.run(0.2);
    const a = await g.read();
    await g.run(1);
    const b = await g.read();
    check('17: a scene change while reading lets the freeze go; the new scene runs', a.scene === 'two' && !a.onboarding.frozen && b.time > a.time + 0.9 && b.ent.drone.y !== a.ent.drone.y, { scene: a.scene, frozen: a.onboarding.frozen, time: [a.time, b.time] });
    await g.close();
  }
  if (want(18)) {
    const p = busy([lesson([readStep()])]);
    p.scenes[0].rules.push(rule('again', { type: 'variable', name: 'other', op: '==', value: 1 }, [{ type: 'restartScene' }]));
    const g = await play(p);
    await g.run(0.6);
    await g.eval(() => { window.__game.nextScene = window.__game.getState().scene; });
    await g.run(0.6);
    const r = await g.read();
    check('18: restarting the scene while reading: the lesson (start "always") reads again, with one owner', T(r)?.phase === 'reading' && r.onboarding.frozen?.owners?.length === 1, { t: T(r)?.phase, frozen: r.onboarding.frozen });
    await g.close();
  }
  if (want(19)) {
    const g = await play(busy([lesson([zapStep({ timeout: 1, ifTimeout: 'skip' })])]));
    await g.run(0.6);
    await pressContinue(g);
    await g.run(1.5);
    const r = await g.read();
    check('19: a practice that times out ends as its ifTimeout says, and nothing stays frozen', T(r) === null && !r.onboarding.frozen && r.onboarding.ended.tutorials.at(-1)?.how === 'skipped', { ended: r.onboarding.ended.tutorials, frozen: r.onboarding.frozen });
    await g.close();
  }
  if (want(20)) {
    const g = await play(busy([lesson([readStep()])]));
    await g.run(0.6);
    // Something goes wrong while reading (an error thrown by the tutorial's own step): the game is not left frozen.
    await g.eval(() => { const t = window.__game.tutorials; t.reading = () => { throw new Error('test: broken reading'); }; });
    await g.run(0.1);
    const a = await g.read();
    await g.run(1);
    const b = await g.read();
    check('20: an error while reading stops the lesson and lets the world go (no game stuck frozen)', !a.onboarding.frozen && T(a) === null && b.time > a.time + 0.9, { frozen: a.onboarding.frozen, t: T(a), ended: a.onboarding.ended?.tutorials });
    await g.close();
  }
  if (want(21)) {
    const steps = Array.from({ length: 4 }, (_, i) => ({ id: `r${i}`, text: `Card ${i + 1}` }));
    const g = await play(busy([lesson(steps)]));
    await g.run(0.6);
    const before = await g.read();
    for (let k = 0; k < 25; k++) {
      // Through every card with Continue, then Skip the replay half way, 25 times.
      for (let i = 0; i < 2; i++) { await g.run(0.65); await pressContinue(g); }
      await g.run(0.4);
      await pressSkip(g);
      await g.run(0.1);
      await g.eval(() => window.__game.tutorials.command('learn', 'replay'));
    }
    await g.run(0.7);
    const r = await g.read();
    const c = r.onboarding.counts.tutorials;
    check('21: 25 rounds of Continue and Skip: one freeze owner at most, overlay drawings made = destroyed (+1 showing), no queue left', (r.onboarding.frozen?.owners?.length ?? 0) <= 1 && [0, 1].includes(c.overlayBuilt - c.overlayDestroyed) && r.onboarding.tutorialQueue.length === 0 && r.overlayChildren <= before.overlayChildren + 2, { frozen: r.onboarding.frozen, counts: c, queued: r.onboarding.tutorialQueue, overlay: [before.overlayChildren, r.overlayChildren] });
    await g.close();
  }

  // ── Contextual timing (22–25) ──
  if (want(22)) {
    // A lesson about the door, queued behind another; by its turn the door is already open: it is not shown.
    const p = busy([
      lesson([readStep('First lesson')], { id: 'first' }),
      { id: 'door', start: 'action', condition: { name: 'other', op: '==', value: 0 }, steps: [{ id: 'd', text: 'Collect sparks to open the door' }] },
    ]);
    p.scenes[0].rules.push(rule('queue', { type: 'start' }, [{ type: 'tutorial', name: 'door', op: 'start' }]));
    const g = await play(p);
    await g.run(0.6);
    const q = await g.read();
    await g.eval(() => window.__game.variables.set('other', 1));
    await pressContinue(g);
    await g.run(0.3);
    const r = await g.read();
    const ended = r.onboarding.ended.tutorials.find((e) => e.id === 'door');
    check('22: a queued lesson whose condition no longer holds at its turn is not shown (stale), and says why', q.onboarding.tutorialQueue.some((x) => x.id === 'door') && T(r) === null && ended?.how === 'stopped' && /condition/.test(ended?.reason ?? ''), { queued: q.onboarding.tutorialQueue, t: T(r)?.id, ended });
    await g.close();
  }
  if (want(23)) {
    const p = busy([lesson([readStep('One')], { id: 'one' }), lesson([readStep('Two')], { id: 'two' })]);
    const g = await play(p);
    await g.run(0.6);
    const a = await g.read();
    await pressContinue(g);
    await g.run(0.6);
    const b = await g.read();
    check('23: two lessons at once: one reads at a time, each with its own freeze owner in turn', T(a)?.id === 'one' && a.onboarding.frozen?.owners?.map((o) => o.owner).join() === 'tutorial:one' && T(b)?.id === 'two' && b.onboarding.frozen?.owners?.map((o) => o.owner).join() === 'tutorial:two', { a: a.onboarding.frozen, b: b.onboarding.frozen });
    await g.close();
  }
  if (want(24)) {
    // Teach before danger: the waves start in the lesson's finish (after the player read it), not alongside it.
    const p = project('R24', {
      objects: [hero(), box('portal', 320, 80, 60, 60, { tags: ['portal'] })],
      prefabs: [drone('d', 0, 0)],
      rules: [rule('waves', { type: 'every', seconds: 1 }, [{ type: 'spawn', prefab: 'd', at: tag('portal') }, set('spawned', 1, 'add')], { name: 'fight', op: '==', value: 1 }), rule('hurt', { type: 'touch', a: id('hero'), b: tag('drone') }, [set('hits', 1, 'add')])],
      tutorials: [lesson([{ id: 'r', text: 'Drones come from the portal. Tap them to zap.' }], { finish: [set('fight', 1)] })],
    });
    const g = await play(p);
    await g.run(20);
    const a = await g.read();
    await pressContinue(g);
    await g.run(1.5);
    const b = await g.read();
    check('24: a hazard that starts in the lesson\'s finish comes only after the player read it', a.drones === 0 && v(a, 'hits') === 0 && b.drones >= 1, { reading: a.drones, after: b.drones });
    await g.close();
  }
  if (want(25)) {
    const p = busy([{ id: 'nudge', start: 'always', style: 'hint', steps: [{ id: 'n', text: 'Try dragging anywhere', wait: 3 }] }]);
    const g = await play(p);
    await g.run(0.3);
    const a = await g.read();
    await g.run(1);
    const b = await g.read();
    check('25: a hint never stops the game (no freeze, the clock runs, no buttons)', !b.onboarding.frozen && b.time > a.time + 0.9 && !T(b)?.continueButton && T(b)?.phase !== 'reading', { frozen: b.onboarding.frozen, t: T(b) && { phase: T(b).phase, cont: T(b).continueButton } });
    await g.close();
  }

  // ── What the player sees (26–30) ──
  const W = 720, H = 1280;
  const near = (box, card, m = 8) => box && card && box.x >= card.x - m && box.x + box.width <= card.x + card.width + m && box.y >= card.y - m && box.y + box.height <= card.y + card.height + m;
  // Each box includes the 8 px margin a finger is given: two that only touch do not overlap.
  const overlap = (a, b) => a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1;
  for (const [n, viewport, label] of [[26, { width: 360, height: 640 }, 'portrait 360×640'], [27, { width: 640, height: 360 }, 'landscape 640×360'], [28, { width: 320, height: 568 }, 'small portrait 320×568']]) {
    if (!want(n)) continue;
    const g = await play(busy([lesson([zapStep(), readStep()])]), { viewport });
    await g.run(0.6);
    const r = await g.read();
    const t = T(r);
    const card = t?.placement?.box;
    const s = t?.skipButton, c = t?.continueButton;
    const css = (b) => b && { w: +(b.width / r.viewPerCss).toFixed(1), h: +(b.height / r.viewPerCss).toFixed(1) };
    const inScreen = (b) => b && b.x >= 0 && b.y >= 0 && b.x + b.width <= W + 0.5 && b.y + b.height <= H + 0.5;
    check(`${n}: ${label}: Continue and Skip are in the card, on the screen, apart, and at least 44 CSS px high`, t?.buttonsInCard && near(s, card) && near(c, card) && inScreen(s) && inScreen(c) && !overlap(s, c) && css(s).h >= 44 && css(c).h >= 44 && css(c).w >= 44 && css(s).w >= 44, { card, skip: s, cont: c, cssSkip: css(s), cssCont: css(c), viewPerCss: r.viewPerCss });
    await g.shot(`reading-${n}-${viewport.width}x${viewport.height}`);
    await g.close();
  }
  if (want(29)) {
    // The target stands still here (the hero, no input), so the card does not follow anything while it is compared.
    const g = await play(busy([lesson([{ id: 'go', text: 'Walk to the top of the screen', target: id('hero'), gesture: 'arrow', when: { type: 'message', name: 'never' } }, readStep()])]));
    await g.run(0.6);
    const a = await g.read();
    await pressContinue(g);
    await g.run(0.05);
    const b = await g.read();
    await g.run(0.5);
    const c = await g.read();
    await g.shot('reading-29-practice');
    const pa = T(a)?.placement?.box, pb = T(b)?.placement?.box;
    // Skip is compared with the card it is in.
    const pc = T(c)?.placement?.box;
    const sa = T(a)?.skipButton && pa && { x: T(a).skipButton.x - pa.x, y: T(a).skipButton.y - pa.y };
    const sc = T(c)?.skipButton && pc && { x: T(c).skipButton.x - pc.x, y: T(c).skipButton.y - pc.y };
    check('29: in practice the card stays where it was (no new entrance, no jump), without Continue, with Skip at the same place in the card', pa && pb && Math.abs(pa.y - pb.y) < 40 && Math.abs(pa.x - pb.x) < 40 && !T(c)?.continueButton && sa && sc && Math.abs(sa.x - sc.x) < 3 && Math.abs(sa.y - sc.y) < 3 && T(c)?.buttonsInCard, { reading: pa, practice: pb, skip: [sa, sc], cont: T(c)?.continueButton });
    await g.close();
  }
  if (want(30)) {
    const g = await play(busy([lesson([readStep()])]));
    await g.run(2);
    const r = await g.read();
    const t = T(r);
    check('30: the readout tells it all: phase, reading, waiting for Continue, how long, the freeze, the frozen seconds', t?.phase === 'reading' && t?.reading === 'pause' && t?.waitingFor === 'continue' && t?.readingFor >= 1.9 && t?.continueButton && t?.skipButton && r.onboarding.frozen?.owners?.[0]?.for >= 1.9 && r.onboarding.frozenSeconds >= 1.9 && /Continue/.test(t?.completion ?? ''), { t, frozen: r.onboarding.frozen, frozenSeconds: r.onboarding.frozenSeconds });
    await g.close();
  }

  // ── Compatibility (31–35) ──
  if (want(31)) {
    const g = await play(busy([lesson([readStep(), zapStep()], { reading: 'none' })]));
    await g.run(0.6);
    const a = await g.read();
    await g.run(1);
    const b = await g.read();
    check('31: "reading": "none" keeps the earlier behaviour: the game runs, no Continue, Skip in the corner, "tap to continue"', !b.onboarding.frozen && b.time > a.time + 0.9 && !T(b)?.continueButton && T(b)?.waitingFor === 'tap to continue' && !T(b)?.buttonsInCard, { frozen: b.onboarding.frozen, t: T(b) && { cont: T(b).continueButton, wait: T(b).waitingFor, inCard: T(b).buttonsInCard } });
    await g.close();
  }
  if (want(32)) {
    // A step's own "reading" wins over the tutorial's, both ways.
    const g = await play(busy([lesson([{ ...readStep(), reading: 'none' }, { id: 'r2', text: 'Stop and read', reading: 'pause' }], { reading: 'none' })]));
    await g.run(0.6);
    const a = await g.read();
    await g.run(0.6);
    await g.tap(360, 200);
    await g.run(0.6);
    const b = await g.read();
    check('32: a step\'s "reading" wins over the tutorial\'s (none in a pause lesson, pause in a none lesson)', !a.onboarding.frozen && T(a)?.stepId === 'read' && T(b)?.stepId === 'r2' && T(b)?.phase === 'reading' && b.onboarding.frozen?.owners?.length === 1, { a: [T(a)?.stepId, a.onboarding.frozen], b: [T(b)?.stepId, T(b)?.phase, b.onboarding.frozen] });
    await g.close();
  }
  if (want(33) || want(34) || want(35)) engine = await loadEngine();
  if (want(33)) {
    const { validateProject } = engine.validate;
    const base = busy([]);
    const problems = (tutorials) => { const p = structuredClone(base); p.scenes[0].tutorials = tutorials; return validateProject(p, { strict: false }); };
    const said = (list, ...parts) => list.some((x) => parts.every((s) => x.includes(s)));
    const bad = problems([lesson([readStep()], { reading: 'stop' })]);
    const badStep = problems([lesson([{ ...readStep(), reading: 'yes' }])]);
    const hint = problems([{ id: 'h', style: 'hint', reading: 'pause', steps: [{ id: 'n', text: 'Drag', wait: 2 }] }]);
    const cond = problems([lesson([readStep()], { condition: { name: 'nope', op: '==', value: 1 } })]);
    const ok = problems([lesson([readStep(), zapStep()]), lesson([readStep()], { id: 'old', reading: 'none' })]);
    check('33: the checks refuse a wrong "reading" (tutorial and step), a hint that stops the game and a condition on a missing variable; a good lesson passes', said(bad, '"reading"', 'Fix:') && said(badStep, '"reading"', 'Fix:') && said(hint, 'hint', 'never interrupt') && said(cond, 'nope') && ok.length === 0, { bad, badStep, hint, cond, ok });
  }
  if (want(34)) {
    const g = await play(project('R34', { objects: [hero(), drone('drone', 320, 500)], rules: [...busyRules] }));
    await g.run(1);
    const r = await g.read();
    const { migrateProject } = engine.migrate;
    const old = busy([]);
    delete old.scenes[0].tutorials;
    const migrated = migrateProject ? migrateProject(structuredClone(old)) : old;
    check('34: a game with no tutorial never freezes; migrating an old game adds no tutorial and no "reading"', !r.onboarding?.frozen && r.time > 0.9 && !JSON.stringify(migrated).includes('"reading"') && !(migrated.scenes[0].tutorials?.length), { frozen: r.onboarding?.frozen, time: r.time });
    await g.close();
  }
  if (want(35)) {
    const { qualityNotes } = await engine.load('/src/editor/quality.ts');
    const p = busy([lesson([{ id: 'pulse', text: 'Tap PULSE', block: ['move'], do: [{ type: 'spawn', prefab: 'd', at: id('hero') }], when: { type: 'tapObject', target: id('drone') } }])]);
    p.scenes[0].prefabs = [drone('d', 0, 0)];
    const notes = qualityNotes(p).map((n) => n.id);
    const safe = busy([lesson([{ id: 'pulse', text: 'Tap PULSE', do: [{ type: 'spawn', prefab: 'd', at: id('hero') }], when: { type: 'tapObject', target: id('drone') } }])]);
    safe.scenes[0].prefabs = [drone('d', 0, 0)];
    const safeNotes = qualityNotes(safe).map((n) => n.id);
    const none = busy([lesson([{ id: 'r', text: 'Read', do: [{ type: 'spawn', prefab: 'd', at: id('hero') }] }], { reading: 'none' })]);
    none.scenes[0].prefabs = [drone('d', 0, 0)];
    check('35: the quality notes say "dangerous practice" (move blocked while a chaser comes) and "dangerous reading" (reading none with a chaser); not for the safe version', notes.includes('dangerous-practice') && !safeNotes.includes('dangerous-practice') && qualityNotes(none).some((n) => n.id === 'dangerous-reading'), { notes, safeNotes });
  }

  // ── C final resource audit (36–41): the review's four questions, and what a card leaves behind ──
  if (want(36)) {
    // A scene change with a fade: no lesson freezes the old scene while it fades out (a lesson waits while the game
    // is leaving the scene); the next scene's lesson starts while it fades in, and the fade goes on over the card
    // (the curtain is drawn above the lesson layer: frozen, it would stay dark over the words). Intended.
    const p = project('R36', { objects: [hero()], rules: [rule('go', { type: 'start' }, [{ type: 'goToScene', scene: 'b' }])], tutorials: [lesson([readStep('The old scene')], { id: 'old' })] }, { meta: { transition: 'fade' } });
    p.scenes.push({ ...structuredClone(p.scenes[0]), id: 'b', name: 'B', objects: [hero(), drone('drone', 320, 500)], rules: [rule('hurt', { type: 'touch', a: id('hero'), b: tag('drone') }, [set('hits', 1, 'add')])], tutorials: [lesson([readStep('The new scene')], { id: 'fresh' })] });
    const g = await play(p);
    const frames = await g.eval(() => {
      const g = window.__game;
      const out = [];
      for (let i = 0; i < 60; i++) { g.stepManualFrame(1 / 60); const o = g.readOnboarding(); out.push({ scene: g.scene.id, owners: (o?.frozen?.owners ?? []).map((x) => x.owner), curtain: +g.curtain.alpha.toFixed(2), time: +g.time.toFixed(3) }); }
      return out;
    });
    await g.run(5);
    const r = await g.read();
    const oldFroze = frames.some((f) => f.scene !== 'b' && f.owners.length);
    const fadedInWhileRead = frames.some((f) => f.scene === 'b' && f.owners.includes('tutorial:fresh') && f.curtain > 0) && frames.at(-1).curtain === 0;
    check('36: a fade-out never runs under a frozen lesson (the old scene\'s lesson does not start while the game leaves it); the new scene\'s fade-in finishes over its card', !oldFroze && fadedInWhileRead && r.scene === 'b' && T(r)?.id === 'fresh' && T(r)?.phase === 'reading' && v(r, 'hits') === 0, { oldFroze, last: frames.at(-1), firstB: frames.find((f) => f.scene === 'b'), t: T(r)?.id, phase: T(r)?.phase });
    const tB = frames.filter((f) => f.scene === 'b' && f.owners.length).map((f) => f.time);
    check('36: … and the new scene\'s world does not move while its card fades in and is read (game time stands still)', tB.length > 1 && tB.every((t) => t === tB[0]) && +r.time.toFixed(3) === tB[0], { tB: [tB[0], tB.at(-1)], now: r.time });
    await g.close();
  }
  if (want(37)) {
    // The game's pause button while reading: its whole rule runs once, as in play (its menu, its sound — and here a
    // spawn, to see a side effect), the game pauses, the world stays still; the lesson is still there after. Intended:
    // the pause button's rule is the author's own way to pause.
    const p = busy([lesson([readStep()])]);
    p.scenes[0].objects.push(pauseBtn());
    p.scenes[0].prefabs = [drone('d', 0, 0)];
    p.scenes[0].rules.push(rule('pause', { type: 'tapObject', target: id('pause-btn') }, [{ type: 'pause' }, set('pauses', 1, 'add'), { type: 'spawn', prefab: 'd', at: id('hero') }]));
    const g = await play(p);
    await g.run(0.6);
    const a = await g.read();
    await g.eval(() => { const g = window.__game; const e = g.entities.find((x) => x.def.id === 'pause-btn'); const b = g.screenBoxOf(e); g.tap(b.x + b.width / 2, b.y + b.height / 2); });
    await g.run(0.5);
    const b = await g.read();
    await g.eval(() => { window.__game.paused = false; });
    await g.run(2);
    const c = await g.read();
    check('37: the pause button\'s rule runs once while reading (pauses 1, its spawn too), and the world stays still: the new drone and the old do not move, no damage, the lesson still reads', v(b, 'pauses') === 1 && b.drones === a.drones + 1 && b.paused && c.drones === b.drones && c.ent.drone.y === a.ent.drone.y && c.time === a.time && v(c, 'hits') === 0 && T(c)?.phase === 'reading', { pauses: v(b, 'pauses'), drones: [a.drones, b.drones, c.drones], time: [a.time, c.time], phase: T(c)?.phase });
    await g.close();
  }
  if (want(38)) {
    // A step's demonstration ("play") needs the world running (review of C final 2: started frozen, it could not move,
    // and a read step stopped it at Continue before it showed anything). Now: it starts with the practice.
    const demo = { id: 'demo', steps: [{ wait: 0.5 }, { do: [set('other', 1)] }], ifStopped: [set('seqdone', 9)] };
    const g = await play(busy([lesson([{ ...zapStep(), play: 'demo' }])], { sequences: [{ id: 'clock', autoStart: true, steps: [{ wait: 2 }, { do: [set('seqdone', 1)] }] }, demo] }));
    await g.run(3);
    const a = await g.read();
    const runningWhileRead = a.onboarding.sequences.some((x) => x.id === 'demo');
    await pressContinue(g);
    await g.run(1);
    const b = await g.read();
    check('38: an interactive step\'s demonstration does not start frozen while the card is read, and plays in the practice after Continue', !runningWhileRead && v(a, 'other') === 0 && v(b, 'other') === 1 && T(b)?.phase === 'practice', { runningWhileRead, other: [v(a, 'other'), v(b, 'other')], phase: T(b)?.phase });
    await g.close();
    const h = await play(busy([lesson([{ ...readStep(), play: 'demo' }, readStep('Two')].map((x, i) => ({ ...x, id: `s${i}` })))], { sequences: [demo] }));
    await h.run(1);
    const c = await h.read();
    await pressContinue(h);
    await h.run(1);
    const d = await h.read();
    const said = (c.onboarding.tutorial?.note ?? '') + JSON.stringify(c.onboarding.tutorialNotes ?? c.onboarding.notes ?? '');
    check('38: a read-only step read with the game still does not start its demonstration (no start-and-stop, no ifStopped) and the lab says why', !c.onboarding.sequences.some((x) => x.id === 'demo') && v(d, 'other') === 0 && v(d, 'seqdone') === 0 && (await h.eval(() => window.__game.readOnboarding().notes)).some((n) => /demonstration "demo" is not played/.test(n)), { other: v(d, 'other'), seqdone: v(d, 'seqdone'), said });
    await h.close();
    engine ??= await loadEngine();
    const { qualityNotes } = await engine.load('/src/editor/quality.ts');
    const noted = qualityNotes(busy([lesson([{ ...readStep(), play: 'demo' }])], { sequences: [demo] })).map((n) => n.id);
    const fine = qualityNotes(busy([lesson([{ ...zapStep(), play: 'demo' }])], { sequences: [demo] })).map((n) => n.id);
    check('38: the quality notes name it ("demonstration-not-shown"), not for a step with something to do', noted.includes('demonstration-not-shown') && !fine.includes('demonstration-not-shown'), { noted, fine });
  }
  if (want(39)) {
    // Tap anywhere (after 0.6 s) goes on, as designed (11): it is never also a tap in the world — no tap rule, no
    // tapped-object rule fires, the target is not done; before 0.6 s it does nothing. Documented as a limitation.
    const p = busy([lesson([readStep(), zapStep()])]);
    p.scenes[0].rules.push(rule('hit-drone', { type: 'tapObject', target: id('drone') }, [set('other', 1, 'add')]));
    const g = await play(p);
    await g.run(0.3);
    const tapDrone = () => g.eval(() => { const g = window.__game; const e = g.entities.find((x) => x.def.id === 'drone'); const b = g.screenBoxOf(e); g.tap(b.x + b.width / 2, b.y + b.height / 2); });
    await tapDrone();
    await g.run(0.1);
    const a = await g.read();
    await g.run(0.6);
    await tapDrone();
    await g.run(0.1);
    const b = await g.read();
    check('39: an early tap (< 0.6 s) does nothing; a later tap in the world ends the reading only — no tap rule, no tapped-object rule, not the step', T(a)?.stepId === 'read' && T(a)?.phase === 'reading' && T(b)?.stepId === 'zap' && v(b, 'taps') === 0 && v(b, 'other') === 0 && v(b, 'zapped') === 0, { a: [T(a)?.stepId, T(a)?.phase], b: [T(b)?.stepId, T(b)?.phase], taps: v(b, 'taps'), other: v(b, 'other') });
    await g.close();
  }
  if (want(40) || want(41)) {
    // What a card leaves behind in the renderer (C final resource audit): PixiJS 8 kept the drawing data of every
    // destroyed card's Graphics registered until its own GC (60 s unused, only while rendering). Drawn every frame here.
    const contexts = () => {
      const r = window.__game.app.renderer;
      const items = r.graphicsContext._managedContexts.items;
      let live = 0;
      for (const k in items) if (items[k]) live++;
      const texts = r.renderPipes.text._managedTexts.items;
      let t = 0;
      for (const k in texts) if (texts[k]) t++;
      return { contexts: live, texts: t, built: window.__game.tutorials.stats.overlayBuilt };
    };
    const churn = (n) => g.eval(({ n }) => {
      const g = window.__game;
      for (let i = 0; i < n; i++) {
        if (!g.tutorials.active) g.tutorials.command('learn', 'replay'); else g.tap();
        // A read step goes on with a tap 0.25 s after it shows: 20 frames a round, drawn once.
        for (let k = 0; k < 20; k++) g.stepManualFrame(1 / 60);
        g.app.render();
      }
    }, { n });
    var g = await play(busy([lesson([readStep('One'), readStep('Two')].map((x, i) => ({ ...x, id: `s${i}` })), { reading: 'none' })]));
    await g.run(1);
    await churn(10);
    const a = await g.eval(contexts);
    await churn(100);
    const b = await g.eval(contexts);
    if (want(40)) check('40: 60 or more cards built, drawn and destroyed leave no drawing data in the renderer (graphics contexts and texts the same as after the first few)', b.built - a.built >= 60 && b.contexts <= a.contexts + 2 && b.texts <= a.texts + 2, { a, b });
    await g.close();
    if (want(41)) {
      g = await play(busy([lesson([readStep('One')], { reading: 'none' })]));
      const reload = (n) => g.eval(({ n }) => { const g = window.__game; for (let i = 0; i < n; i++) { g.loadScene(g.scene.id); g.stepManualFrame(1 / 60); g.app.render(); } }, { n });
      await reload(3);
      const c = await g.eval(contexts);
      await reload(40);
      const d = await g.eval(contexts);
      check('41: a scene loaded 40 more times (its objects and card made and destroyed, drawn each time) leaves no drawing data behind', d.contexts <= c.contexts + 2 && d.texts <= c.texts + 2, { c, d });
      await g.close();
    }
  }
} finally {
  await browser.close();
  await engine?.close();
}
console.log(`onboarding-reading.smoke: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
