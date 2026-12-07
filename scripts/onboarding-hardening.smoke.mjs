// Increment C, final hardening (milestone 2): the independent review's lifecycle and input concerns, and the owner's
// onboarding feedback, as numbered scenarios (the brief's §20 numbers). Played in the real player
// (dist/index.html) on a manual clock, with games made only of official blocks.
//
//   npm run build && node scripts/onboarding-hardening.smoke.mjs        (SOFT=1: report every failure, exit 1 at the end)
//
// Pointer scenarios use real browser PointerEvents on the page (mouse-type pointers in headless Chromium). They are
// not touch-screen validation on a device.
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
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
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

const project = (name, scene, variables = [], more = {}) => {
  const p = encounterProject(name, { width: 720, height: 1280, objects: [], ...scene }, variables);
  p.app.appId = 'com.example.hardening';
  return { ...p, ...more };
};
const set = (name, amount, op = 'set') => ({ type: 'setVariable', name, op, amount });
const id = (i) => ({ by: 'id', id: i });
const tag = (t) => ({ by: 'tag', tag: t });
const seq = (name, op = 'start') => ({ type: 'sequence', name, op });
const hero = (extra = {}) => box('hero', 320, 900, 80, 80, { tags: ['hero'], color: '#4fc3f7', behaviors: [{ type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'stop', oneWay: false }, { type: 'steer', speed: 300, control: 'stick' }], ...extra });

const browser = await launch();
async function play(p, { fresh = true, viewport = { width: 360, height: 640 }, context = null } = {}) {
  const ctx = context ?? (await browser.createBrowserContext());
  const { page, errors } = await openPage(ctx, url, { project: legacyReading(p), manual: true, freshStorage: fresh, viewport });
  await page.waitForFunction(() => window.__game || document.querySelector('.load-error'), { timeout: 120000 });
  const loadError = await page.evaluate(() => document.querySelector('.load-error')?.textContent ?? null);
  if (loadError) throw new Error(loadError);
  const api = {
    page, errors, ctx,
    run: (seconds, fps = 60, each = null) => page.evaluate(({ seconds, fps, each }) => {
      const g = window.__game;
      const out = [];
      const fn = each ? new Function('g', `return (${each})(g)`) : null;
      for (let i = 0; i < Math.round(seconds * fps); i++) {
        g.stepManualFrame(1 / fps);
        if (fn) out.push(fn(g));
      }
      return out;
    }, { seconds, fps, each: each ? each.toString() : null }),
    tap: (x, y) => page.evaluate(({ x, y }) => window.__game.tap(x, y), { x, y }),
    key: (code, down) => page.evaluate(({ code, down }) => document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code === 'Space' ? ' ' : code, bubbles: true, cancelable: true })), { code, down }),
    /** A real PointerEvent at view pixels (x, y): down on the game, move and up on the window, as a browser sends them. */
    pointer: (type, pointerId, x, y) => page.evaluate(({ type, pointerId, x, y }) => {
      const g = window.__game;
      const canvas = document.querySelector('canvas');
      const r = canvas.getBoundingClientRect();
      const clientX = r.left + (x / g.view.width) * r.width;
      const clientY = r.top + (y / g.view.height) * r.height;
      const ev = new PointerEvent(type, { pointerId, clientX, clientY, bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: pointerId === 1 });
      (type === 'pointerdown' ? canvas : window).dispatchEvent(ev);
    }, { type, pointerId, x, y }),
    eval: (fn, arg) => page.evaluate(fn, arg),
    read: () => page.evaluate(() => {
      const g = window.__game;
      const s = g.getState();
      return { time: s.time, scene: s.scene, paused: s.paused, variables: s.variables, onboarding: g.readOnboarding(), pointers: g.pointers.size, entities: s.entities.map((e) => ({ id: e.id, x: e.x, y: e.y, visible: e.visible })) };
    }),
    close: async () => {
      await page.close();
      if (!context) await ctx.close();
    },
  };
  return api;
}
const v = (r, name) => r.variables[name];
const at = (r, eid) => r.entities.find((e) => e.id === eid);

try {
  // ── Sequence ownership (§4; scenarios 1–6) ──
  if (want(1)) {
    // 1: two groups ask for the same child. The child has one owner (the first); the second waits for it, owns nothing,
    // and is told so. Stopping the second group must not stop the child the first owns.
    const p = project('S1', {
      objects: [hero()],
      rules: [{ id: 'stop-b', when: { type: 'message', name: 'stop-b' }, condition: null, then: [seq('group-b', 'stop')] }],
      sequences: [
        { id: 'group-a', autoStart: true, steps: [{ together: ['child'] }, { do: [set('aDone', 1)] }] },
        { id: 'group-b', autoStart: true, steps: [{ together: ['child'] }, { do: [set('bDone', 1)] }] },
        { id: 'child', steps: [{ wait: 2 }, { do: [set('childDone', 1)] }] },
      ],
    }, ['aDone', 'bDone', 'childDone']);
    const g = await play(p);
    await g.run(0.3);
    let r = await g.read();
    const child = r.onboarding.sequences.find((s) => s.id === 'child');
    check('1: the shared child is owned by the first group only', child?.parent === 'group-a', child);
    check('1: the second group is told it waits without owning', r.onboarding.notes.some((n) => n.includes('child') && n.includes('group-b') && n.includes('owned by "group-a"')), r.onboarding.notes);
    await g.eval(() => window.__game.outbox.push({ name: 'stop-b', context: {} }));
    await g.run(0.3);
    r = await g.read();
    check('1/4: stopping group-b does not stop the child group-a owns', r.onboarding.sequences.some((s) => s.id === 'child'), r.onboarding.sequences.map((s) => s.id));
    await g.run(2.2);
    r = await g.read();
    check('1: group-a completes only after the child finished', v(r, 'childDone') === 1 && v(r, 'aDone') === 1);
    check('1: no page errors', g.errors.length === 0, g.errors);
    await g.close();
  }
  if (want(2)) {
    // 2: the child is already running on its own. A group waits for it but does not take it: stopping the group
    // leaves it running; the group is not done before the child.
    const p = project('S2', {
      objects: [hero()],
      rules: [{ id: 'stop-g', when: { type: 'message', name: 'stop-g' }, condition: null, then: [seq('group', 'stop')] }],
      sequences: [
        { id: 'ambient', autoStart: true, steps: [{ wait: 3 }, { do: [set('ambientDone', 1)] }] },
        { id: 'group', autoStart: true, steps: [{ wait: 0.2 }, { together: ['ambient'] }, { do: [set('groupDone', 1)] }] },
      ],
    }, ['ambientDone', 'groupDone']);
    const g = await play(p);
    await g.run(0.6);
    let r = await g.read();
    const amb = r.onboarding.sequences.find((s) => s.id === 'ambient');
    check('2: an independently running sequence is not adopted by a group', amb?.parent === null, amb);
    check('2: the group waits for it (not done early)', v(r, 'groupDone') === 0);
    await g.eval(() => window.__game.outbox.push({ name: 'stop-g', context: {} }));
    await g.run(0.3);
    r = await g.read();
    check('2: stopping the group leaves the independent sequence running', r.onboarding.sequences.some((s) => s.id === 'ambient'), r.onboarding.sequences.map((s) => s.id));
    await g.run(3);
    r = await g.read();
    check('2: the independent sequence finishes by itself', v(r, 'ambientDone') === 1);
    await g.close();
  }
  if (want(3)) {
    // 3: a child (again: restart) is restarted by a rule while its group owns it. The new run stays the group's
    // child: the group is not done when the old run ends, and waits for the new one.
    const p = project('S3', {
      objects: [hero()],
      rules: [{ id: 'restart', when: { type: 'message', name: 'again' }, condition: null, then: [seq('child', 'start')] }],
      sequences: [
        { id: 'group', autoStart: true, steps: [{ together: ['child'] }, { do: [set('groupDone', 1)] }] },
        { id: 'child', again: 'restart', steps: [{ wait: 1 }, { do: [set('childRuns', 1, 'add')] }] },
      ],
    }, ['groupDone', 'childRuns']);
    const g = await play(p);
    await g.run(0.5);
    await g.eval(() => window.__game.outbox.push({ name: 'again', context: {} }));
    await g.run(0.2);
    let r = await g.read();
    const child = r.onboarding.sequences.find((s) => s.id === 'child');
    check('3: the restarted child is still owned by its group', child?.parent === 'group', child);
    check('3: the group is not done when the old run was replaced', v(r, 'groupDone') === 0);
    await g.run(1.2);
    r = await g.read();
    check('3: the group completes after the new run finished', v(r, 'groupDone') === 1 && v(r, 'childRuns') === 1, r.variables);
    await g.close();
  }
  if (want(5)) {
    // 5: nested groups: stopping the top stops everything it owns, at every depth, and nothing else.
    const p = project('S5', {
      objects: [hero()],
      rules: [{ id: 'stop', when: { type: 'message', name: 'stop' }, condition: null, then: [seq('top', 'stop')] }],
      sequences: [
        { id: 'top', autoStart: true, steps: [{ together: ['mid'] }] },
        { id: 'mid', steps: [{ together: ['leaf'] }] },
        { id: 'leaf', steps: [{ wait: 5 }] },
        { id: 'bystander', autoStart: true, steps: [{ wait: 5 }] },
      ],
    });
    const g = await play(p);
    await g.run(0.3);
    let r = await g.read();
    check('5: three nested runs and a bystander run', ['top', 'mid', 'leaf', 'bystander'].every((s) => r.onboarding.sequences.some((x) => x.id === s)), r.onboarding.sequences.map((s) => s.id));
    await g.eval(() => window.__game.outbox.push({ name: 'stop', context: {} }));
    await g.run(0.2);
    r = await g.read();
    check('5: stopping the top stops mid and leaf, not the bystander', r.onboarding.sequences.map((s) => s.id).join() === 'bystander', r.onboarding.sequences.map((s) => s.id));
    await g.close();
  }
  if (want(6)) {
    // 6: a rule starts and stops the same sequence 200 times in one step (forEach-like repeat). The ended events kept for
    // sequenceDone are bounded (one per sequence and outcome per step, with a count), and the trigger still fires.
    const p = project('S6', {
      objects: [hero()],
      rules: [
        { id: 'churn', when: { type: 'message', name: 'churn' }, condition: null, then: [{ type: 'repeat', times: 200, into: 'i', name: 'blip-churn' }] },
        { id: 'blip-churn', when: { type: 'called', name: 'blip-churn' }, condition: null, then: [seq('blip', 'start'), seq('blip', 'stop')] },
        { id: 'seen', when: { type: 'sequenceDone', name: 'blip', how: 'stopped' }, condition: null, then: [set('seen', 1, 'add')] },
      ],
      sequences: [{ id: 'blip', steps: [{ wait: 1 }] }],
    }, ['seen', 'i']);
    const g = await play(p);
    await g.run(0.2);
    await g.eval(() => window.__game.outbox.push({ name: 'churn', context: {} }));
    await g.run(0.1);
    const r = await g.read();
    const kept = await g.eval(() => window.__game.sequences.endedKept());
    check('6: 200 starts and stops in one step: ended events kept are bounded', kept <= 32, kept);
    check('6: the sequenceDone rule still fired (once for the step)', v(r, 'seen') === 1, v(r, 'seen'));
    check('6: nothing left running', r.onboarding.sequences.length === 0);
    await g.close();
  }

  // ── Input gates (§5, §6; scenarios 11–18) ──
  if (want(11)) {
    // 11–13: a sequence blocks taps; a tutorial allows taps on its drone. The tutorial's exception does not open the
    // sequence's block; when the sequence ends, the tutorial's exception works; releasing one owner keeps the other's.
    const p = project('G11', {
      objects: [hero(), box('drone', 300, 400, 120, 120, { tags: ['drone'], color: '#ef5350' })],
      rules: [{ id: 'hit', when: { type: 'tapObject', target: id('drone') }, condition: null, then: [set('hits', 1, 'add')] }],
      sequences: [{ id: 'intro', autoStart: true, block: ['tap'], steps: [{ wait: 1.5 }] }],
      tutorials: [{ id: 'zap', start: 'always', skip: false, steps: [{ id: 'z', text: 'Tap the drone', target: id('drone'), block: ['tap'], when: { type: 'tapObject', target: id('drone') } }] }],
    }, ['hits']);
    const g = await play(p);
    await g.run(0.5);
    await g.tap(360, 460);
    await g.run(0.1);
    let r = await g.read();
    check('12: the tutorial\'s exception does not open the sequence\'s tap block', v(r, 'hits') === 0, v(r, 'hits'));
    check('11: both owners hold taps', r.onboarding.inputBlocked.length === 2, r.onboarding.inputBlocked);
    check('11: the lab names the conflict', (r.onboarding.inputConflicts ?? []).some((c) => c.includes('sequence:intro') && c.includes('drone')), r.onboarding.inputConflicts);
    await g.run(1.3);
    r = await g.read();
    check('13: the sequence ended; the tutorial still holds taps', r.onboarding.inputBlocked.length === 1 && r.onboarding.inputBlocked[0].owner === 'tutorial:zap', r.onboarding.inputBlocked);
    await g.tap(100, 200);
    await g.tap(360, 460);
    await g.run(0.1);
    r = await g.read();
    check('12: with no other owner, the tutorial\'s target gets the tap (once)', v(r, 'hits') === 1, v(r, 'hits'));
    await g.close();
  }
  if (want(14)) {
    // 14: a finger held on the screen (stick steering) through a step that holds movement back: movement stops while
    // held back, and resumes when the step ends with the finger still down.
    const p = project('P14', {
      objects: [hero()],
      sequences: [{ id: 'freeze', block: ['move'], steps: [{ wait: 0.6 }] }],
      rules: [{ id: 'go', when: { type: 'message', name: 'freeze' }, condition: null, then: [seq('freeze')] }],
    });
    const g = await play(p);
    await g.run(0.5);
    const x0 = at(await g.read(), 'hero').x;
    await g.pointer('pointerdown', 1, 360, 900);
    await g.pointer('pointermove', 1, 560, 900);
    await g.run(0.3);
    await g.eval(() => window.__game.outbox.push({ name: 'freeze', context: {} }));
    await g.run(0.1);
    const x1 = at(await g.read(), 'hero').x;
    await g.run(0.3);
    const x2 = at(await g.read(), 'hero').x;
    // (Fixed after the baseline: x0 was read after steering began, so the check compared two moments that were both
    // already near the gate; it now reads the position before the finger went down.)
    check('14: the held finger steers before the gate', x1 > x0 + 10, { x0, x1 });
    check('14: movement held back while the step holds it (finger still down)', Math.abs(x2 - x1) < 2, { x1, x2 });
    await g.run(0.5);
    const x3 = at(await g.read(), 'hero').x;
    let r = await g.read();
    check('14: after the step, the finger still held steers again', x3 > x2 + 10, { x2, x3 });
    check('14: the held finger was never lost', r.pointers === 1, r.pointers);
    // 15: released while held back: nothing comes back after the gate.
    await g.eval(() => window.__game.outbox.push({ name: 'freeze', context: {} }));
    await g.run(0.2);
    await g.pointer('pointerup', 1, 560, 900);
    await g.run(0.7);
    const x4 = at(await g.read(), 'hero').x;
    await g.run(0.3);
    r = await g.read();
    check('15: a finger let go while held back does not come back', Math.abs(at(r, 'hero').x - x4) < 2 && r.pointers === 0, { x4, x: at(r, 'hero').x, pointers: r.pointers });
    await g.close();
  }
  if (want(16)) {
    // 16: two fingers: one steering (move, held back), one dragging a draggable (drag, not held back). The drag keeps
    // working during the gate; both fingers survive it.
    const p = project('P16', {
      objects: [hero(), box('crate', 80, 300, 120, 120, { color: '#8d6e63', behaviors: [{ type: 'draggable' }] })],
      sequences: [{ id: 'freeze', autoStart: false, block: ['move'], steps: [{ wait: 0.5 }] }],
      rules: [{ id: 'go', when: { type: 'message', name: 'freeze' }, condition: null, then: [seq('freeze')] }],
    });
    const g = await play(p);
    await g.run(0.5);
    await g.pointer('pointerdown', 1, 360, 900);
    await g.pointer('pointermove', 1, 560, 900);
    await g.pointer('pointerdown', 2, 140, 360);
    await g.run(0.1);
    await g.eval(() => window.__game.outbox.push({ name: 'freeze', context: {} }));
    await g.run(0.1);
    await g.pointer('pointermove', 2, 240, 460);
    await g.run(0.2);
    let r = await g.read();
    check('16: the drag (not held back) follows its finger during the move gate', at(r, 'crate').x > 150, at(r, 'crate'));
    await g.run(0.5);
    r = await g.read();
    check('16: both fingers survive the gate', r.pointers === 2, r.pointers);
    await g.close();
  }
  if (want(17)) {
    // 17: a scene change while input is held back: fingers are carried over as the scene change always does (held
    // over), not resurrected as live input in the new scene, and the gate is gone.
    const p = project('P17', {
      objects: [hero()],
      sequences: [{ id: 'freeze', autoStart: true, block: ['move'], steps: [{ wait: 0.3 }, { do: [{ type: 'goToScene', scene: 's2' }] }] }],
    }, [], {});
    p.scenes.push({ id: 's2', name: 's2', width: 720, height: 1280, background: null, music: null, gravity: 0, prefabs: [], rules: [], objects: [hero()] });
    const g = await play(p);
    await g.run(0.1);
    await g.pointer('pointerdown', 1, 360, 900);
    await g.run(0.8);
    const r = await g.read();
    const held = await g.eval(() => window.__game.heldOver.size);
    check('17: the scene changed', r.scene === 's2');
    check('17: no gate survives the scene change', (r.onboarding?.inputBlocked ?? []).length === 0, r.onboarding?.inputBlocked);
    check('17: the finger is held over (not live) in the new scene', r.pointers === 0 && held === 1, { pointers: r.pointers, held });
    await g.close();
  }
  if (want(18)) {
    // 18: the tutorial allows taps on the drone, which overlaps a tappable panel underneath, and a "tap anywhere"
    // rule. The permitted tap reaches the drone only.
    const p = project('G18', {
      objects: [hero(), box('panel', 200, 300, 320, 320, { color: '#455a64' }), box('drone', 300, 400, 120, 120, { color: '#ef5350' })],
      rules: [
        { id: 'drone', when: { type: 'tapObject', target: id('drone') }, condition: null, then: [set('drone', 1, 'add')] },
        { id: 'panel', when: { type: 'tapObject', target: id('panel') }, condition: null, then: [set('panel', 1, 'add')] },
        { id: 'anywhere', when: { type: 'tap' }, condition: null, then: [set('anywhere', 1, 'add')] },
      ],
      tutorials: [{ id: 't', start: 'always', skip: false, steps: [{ id: 'z', text: 'Tap the drone', target: id('drone'), block: ['tap'], when: { type: 'tapObject', target: id('drone') } }, { id: 'end', text: 'ok', wait: 5 }] }],
    }, ['drone', 'panel', 'anywhere']);
    const g = await play(p);
    await g.run(0.5);
    await g.tap(360, 460);
    await g.run(0.1);
    const r = await g.read();
    check('18: the permitted tap reached the drone', v(r, 'drone') === 1, r.variables);
    check('18: it did not also tap the panel underneath', v(r, 'panel') === 0, r.variables);
    check('18: it did not count as a tap anywhere', v(r, 'anywhere') === 0, r.variables);
    await g.close();
  }

  // ── Tutorial-owned work (§7; scenarios 7–10) ──
  if (want(7)) {
    // 7: a step plays a demonstration sequence (`play`): Skip stops it, its `ifStopped` cleans up the object it showed,
    // and its later actions never run. 8: a gameplay sequence the step started with an ordinary action survives.
    // Replaying the tutorial does not run two demonstrations.
    const p = project('T7', {
      objects: [hero(), box('ghost', 100, 300, 80, 80, { color: '#ffffff', visible: false })],
      sequences: [
        { id: 'demo', ifStopped: [{ type: 'hide', target: id('ghost') }], steps: [{ do: [{ type: 'show', target: id('ghost') }, set('demoStarts', 1, 'add')] }, { wait: 3 }, { do: [set('demoEnd', 1)] }] },
        { id: 'music', steps: [{ wait: 4 }, { do: [set('musicEnd', 1)] }] },
      ],
      rules: [{ id: 'replay', when: { type: 'message', name: 'replay' }, condition: null, then: [{ type: 'tutorial', name: 'learn', op: 'replay' }] }],
      tutorials: [{ id: 'learn', steps: [{ id: 'watch', text: 'Watch', play: 'demo', do: [seq('music')], wait: 5 }] }],
    }, ['demoStarts', 'demoEnd', 'musicEnd']);
    const g = await play(p);
    await g.run(0.6);
    let r = await g.read();
    check('7: the demonstration runs, owned by the step', r.onboarding.sequences.some((s) => s.id === 'demo' && s.owner === 'tutorial:learn'), r.onboarding.sequences);
    const skip = r.onboarding.tutorial.skipButton;
    await g.tap(skip.x + skip.width / 2, skip.y + skip.height / 2);
    await g.run(0.2);
    r = await g.read();
    check('7: Skip stops the demonstration', !r.onboarding.sequences.some((s) => s.id === 'demo'), r.onboarding.sequences);
    check('7: its ifStopped hid what it showed', at(r, 'ghost').visible === false);
    check('8: the gameplay sequence started by an ordinary action survives', r.onboarding.sequences.some((s) => s.id === 'music'));
    await g.eval(() => window.__game.outbox.push({ name: 'replay', context: {} }));
    await g.run(0.3);
    await g.eval(() => window.__game.outbox.push({ name: 'replay', context: {} }));
    await g.run(0.3);
    r = await g.read();
    check('7: replaying twice never runs two demonstrations', r.onboarding.sequences.filter((s) => s.id === 'demo').length === 1);
    await g.run(4);
    r = await g.read();
    check('7/8: the skipped demonstration\'s later action never ran; the gameplay sequence finished', v(r, 'musicEnd') === 1, r.variables);
    await g.close();
  }
  if (want(9)) {
    // 9–10: scene change while a tutorial's demonstration runs: everything it owned is gone, nothing waits.
    const p = project('T9', {
      objects: [hero()],
      sequences: [{ id: 'demo', steps: [{ wait: 3 }, { do: [set('late', 1)] }] }],
      rules: [{ id: 'leave', when: { type: 'message', name: 'leave' }, condition: null, then: [{ type: 'goToScene', scene: 's2' }] }],
      tutorials: [{ id: 'learn', steps: [{ id: 'watch', text: 'Watch', play: 'demo', wait: 5 }] }],
    }, ['late']);
    p.scenes.push({ id: 's2', name: 's2', width: 720, height: 1280, background: null, music: null, gravity: 0, prefabs: [], rules: [], objects: [hero()] });
    const g = await play(p);
    await g.run(0.4);
    await g.eval(() => window.__game.outbox.push({ name: 'leave', context: {} }));
    await g.run(3.5);
    const r = await g.read();
    const left = await g.eval(() => ({ waiting: window.__game.waiting.length, memory: window.__game.ruleClock.size + window.__game.ruleTruth.size + window.__game.touching.size }));
    check('9: no run, gate or tutorial survives the scene change', !r.onboarding || (r.onboarding.sequences.length === 0 && r.onboarding.inputBlocked.length === 0 && !r.onboarding.tutorial), r.onboarding);
    check('10: no queued actions or trigger memory left behind', left.waiting === 0 && left.memory === 0 && v(r, 'late') === 0, left);
    await g.close();
  }

  // ── Events and missing targets (§8; scenarios 19–23) ──
  if (want(19)) {
    // 19–20: the player taps the ringed drone; a game rule destroys it in the same step. The step completed (the player
    // did it): its done actions run once, and it is not reported as gone.
    const p = project('E19', {
      objects: [hero(), box('drone', 300, 400, 120, 120, { color: '#ef5350' })],
      rules: [{ id: 'kill', when: { type: 'tapObject', target: id('drone') }, condition: null, then: [{ type: 'destroy', target: 'first' }] }],
      tutorials: [{ id: 't', start: 'always', steps: [{ id: 'zap', text: 'Tap the drone', target: id('drone'), when: { type: 'tapObject', target: id('drone') }, ifGone: 'next', done: [set('done', 1, 'add')] }, { id: 'next', text: 'Next', wait: 3 }] }],
    }, ['done']);
    const g = await play(p);
    await g.run(0.5);
    await g.tap(360, 460);
    await g.run(0.3);
    const r = await g.read();
    check('19: the step completed by the player\'s tap although the target was destroyed', r.onboarding.tutorial?.stepId === 'next' && r.onboarding.tutorial.lastStep?.how === 'done', r.onboarding.tutorial);
    check('20: its done actions ran exactly once', v(r, 'done') === 1, v(r, 'done'));
    await g.close();
  }
  if (want(21)) {
    // 21–22: the target disappears without the player doing it (ifGone next): the step is passed as "gone", its done
    // actions do not run. A hidden target with ifGone "next" is waited for (hidden is not gone).
    const p = project('E21', {
      objects: [hero(), box('drone', 300, 400, 120, 120, { color: '#ef5350' }), box('lamp', 100, 200, 80, 80, { color: '#ffd23f' })],
      rules: [{ id: 'vanish', when: { type: 'after', seconds: 0.8 }, condition: null, then: [{ type: 'destroy', target: id('drone') }] }, { id: 'hide', when: { type: 'start' }, condition: null, then: [{ type: 'hide', target: id('lamp') }] }],
      tutorials: [{ id: 't', start: 'always', steps: [
        { id: 'zap', text: 'Tap the drone', target: id('drone'), when: { type: 'tapObject', target: id('drone') }, ifGone: 'next', done: [set('done', 1, 'add')] },
        { id: 'lamp', text: 'Tap the lamp', target: id('lamp'), when: { type: 'tapObject', target: id('lamp') }, ifGone: 'next' },
      ] }],
    }, ['done']);
    const g = await play(p);
    await g.run(1.3);
    const r = await g.read();
    check('21: a target gone without the player: passed as gone, done actions not run', r.onboarding.tutorial?.stepId === 'lamp' && r.onboarding.tutorial.lastStep?.how === 'gone' && v(r, 'done') === 0, { t: r.onboarding.tutorial, done: v(r, 'done') });
    check('22: a hidden target is waited for (hidden, not gone)', r.onboarding.tutorial?.target === 'hidden', r.onboarding.tutorial?.target);
    await g.close();
  }
  if (want(23)) {
    // 23: condition attached to an observed trigger: the condition is judged on the values at the moment of the event,
    // before the rules change them (a coin collected when score reaches 3; a rule resets score in the same step).
    const p = project('E23', {
      // The coin glides into the hero after the step began, so the touch happens in the world's step (as when the
      // player walks into it), before the rules run; a rule then takes it and resets the score in that same moment.
      objects: [hero(), box('coin', 330, 500, 40, 40, { color: '#ffd23f', tags: ['coin'] })],
      rules: [{ id: 'bring', when: { type: 'after', seconds: 0.2 }, condition: null, then: [{ type: 'glide', target: id('coin'), x: 330, y: 910, seconds: 0.2, ease: 'linear' }] }, { id: 'take', when: { type: 'touch', a: id('hero'), b: tag('coin') }, condition: null, then: [{ type: 'destroy', target: 'second' }, set('score', 0)] }],
      tutorials: [{ id: 't', start: 'always', steps: [{ id: 'c', text: 'Take the coin', when: { type: 'touch', a: id('hero'), b: tag('coin') }, condition: { name: 'score', op: '>=', value: 3 }, done: [set('done', 1)] }, { id: 'n', text: 'n', wait: 3 }] }],
    }, ['score', 'done']);
    p.variables.find((x) => x.name === 'score').initial = 3;
    const g = await play(p);
    await g.run(0.5);
    const r = await g.read();
    check('23: a condition with an observed trigger is judged when the event happened', v(r, 'done') === 1 && v(r, 'score') === 0, r.variables);
    await g.close();
  }
} finally {
  await browser.close();
}
console.log(`onboarding-hardening.smoke: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
