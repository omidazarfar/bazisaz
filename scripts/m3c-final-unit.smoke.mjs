// M3.C-Final: replay integrity, regression authority and recording validation, without a browser. The replay code
// (scripts/recording.mjs) drives a MOCK player here: a tiny deterministic simulation behind the same page API
// (window.__game, window.__bazisazReplay). This tests the replay tool's bookkeeping and decisions (completeness,
// prefix/mark/full semantics, assertion authority, ordering, bounds); it is NOT evidence about the real engine,
// which scripts/m3c-replay.smoke.mjs and scripts/m3c-final.smoke.mjs cover in Chromium.
import assert from 'node:assert/strict';
import { textHash, validateRecording, replayRecording, proposeRegression, runRegression, evaluateAssertions, checkAssertions, markContext, projectIdentity, RECORDING_FORMAT } from './recording.mjs';

const only = process.env.ONLY?.split(',');
const report = process.env.REPRO === '1';
let passed = 0;
const failures = [];
const check = async (name, fn) => {
  if (only && !only.some((o) => name.includes(o))) return;
  try { await fn(); passed++; console.log('PASS', name); } catch (e) {
    if (!report) throw Object.assign(e, { message: `${name}: ${e.message}` });
    failures.push({ name, message: e.message.split('\n')[0].slice(0, 300) });
    console.log('FAIL', name, '—', e.message.split('\n')[0].slice(0, 200));
  }
};

// ---------- mock player ----------
const STEP = 1 / 60;
const PROJECT = { meta: { name: 'Mock' }, app: { appId: 'com.example.mock' }, scenes: [{ id: 's' }] };
const BUILD = { playerHash: 'aaaaaaaaaaaaaa', engine: 'mock' };
const r3 = (n) => Math.round(n * 1000) / 1000;

/** A deterministic toy game: a pointerDown at x<50 scores, at x>=50 spawns an object; keyDown Space spawns many. */
function mockGame(seed, { start = 0, fail = null } = {}) {
  const g = {
    view: { width: 100, height: 200 }, rng: { seed, state: seed >>> 0, draws: 0 }, time: 0, scene: { id: 's' },
    variables: new Map([['score', 0]]), text: new Map(), objects: [], nextUid: 1, frame: 0,
    stepManualFrame(dt) {
      this.time += dt; this.frame++;
      this.rng.state = (Math.imul(this.rng.state, 1103515245) + 12345) >>> 0; this.rng.draws++;
      for (const o of this.objects) o.y += 1;
      if (fail !== null && this.frame === fail) throw new Error('mock gameplay error');
    },
    refit() { this.view = { width: Math.round(window.__css.width / 2), height: Math.round(window.__css.height / 2) }; },
    gameplayState() {
      return { scene: this.scene.id, time: r3(this.time), rng: { state: this.rng.state, draws: this.rng.draws }, variables: [...this.variables].sort(), text: [...this.text].sort(), camera: [0, 0],
        objects: this.objects.map((o) => [o.uid, o.id, o.x, o.y, 0, 0, 4, 4, 0, o.health, 1, o.values]) };
    },
  };
  for (let i = 0; i < start; i++) g.objects.push({ uid: g.nextUid++, id: i % 2 ? 'imp' : 'mob', x: i, y: 0, health: 1, values: [['note', 'x']] });
  return g;
}
const api = {
  dispatch(g, e) {
    if (e.type === 'pointerDown') {
      if (e.x < 50) g.variables.set('score', g.variables.get('score') + 1);
      else g.objects.push({ uid: g.nextUid++, id: 'mob', x: e.x, y: e.y, health: 3, values: [] });
    } else if (e.type === 'keyDown' && e.code === 'Space') {
      for (let i = 0; i < 120; i++) g.objects.push({ uid: g.nextUid++, id: i === 119 ? 'boss' : 'mob', x: i, y: 0, health: 1, values: [] });
    } else if (e.type === 'keyDown' && e.code === 'KeyX') {
      g.objects = g.objects.filter((o) => o.id !== 'boss');
    }
  },
  stateHash: (s) => textHash(JSON.stringify(s)),
  boundedState: (s) => (s.objects.length <= 96 ? s : { ...s, objects: s.objects.slice(0, 96), objectsOmitted: s.objects.length - 96 }),
};
let opened = 0;
function openPlayer({ playOptions, viewport }, extra = {}) {
  opened++;
  globalThis.window = { __css: { ...viewport } };
  window.__game = mockGame(playOptions.seed, extra);
  window.__bazisazReplay = api;
  const pageErrors = extra.pageErrors ?? [];
  const page = {
    evaluate: async (fn, arg) => {
      if (typeof fn === 'string') return (0, eval)(fn);
      try { return fn(arg); } catch (e) { pageErrors.push(String(e)); throw e; }
    },
    setViewport: async (v) => { window.__css = { width: v.width, height: v.height }; },
  };
  return { page, errors: [...pageErrors], pageErrors, dispose: async () => { delete globalThis.window; } };
}

/** Records a session with the mock game, as the recorder does (inputs dispatched at the boundary before a step). */
function record(inputs, frames, { seed = 7, marks = [], start = 0, end = 'stopped' } = {}) {
  const g = mockGame(seed, { start });
  globalThis.window = { __css: { width: 200, height: 400 } };
  const rec = {
    format: RECORDING_FORMAT, id: 'rec-a', createdAt: '2026-12-12T00:00:00Z',
    project: { name: 'Mock', appId: PROJECT.app.appId, hash: projectIdentity(PROJECT) }, build: { ...BUILD },
    settings: { seed, deterministic: true, stepSeconds: STEP, reducedMotion: false, fill: true, lighten: false, startScene: 's' },
    viewport: { css: { width: 200, height: 400 }, view: { width: 100, height: 200 } }, storage: { policy: 'snapshot', complete: true, entries: {} },
    inputs: [], scenes: [{ frame: 0, scene: 's', reason: 'start' }], checks: { every: 60, hashes: [] }, keyframes: [], marks: [], unsupported: [], end: null,
  };
  let i = 0;
  for (let f = 0; f <= frames; f++) {
    for (const m of marks) if (m.frame === f) { const st = g.gameplayState(); rec.marks.push({ id: m.id, frame: f, scene: 's', run: 0, type: m.type ?? 'other', hash: api.stateHash(st), state: api.boundedState(st), inputIndex: rec.inputs.length }); }
    if (f === frames) break;
    while (i < inputs.length && inputs[i].frame === f) { const e = inputs[i++]; rec.inputs.push(e); if (e.type === 'viewport') { window.__css = e.css; g.refit(); } else api.dispatch(g, e); }
    g.stepManualFrame(STEP);
    if ((f + 1) % 60 === 0) { const st = g.gameplayState(), h = api.stateHash(st); rec.checks.hashes.push(h); if ((f + 1) % 600 === 0) rec.keyframes.push({ frame: f + 1, hash: h, state: api.boundedState(st) }); }
  }
  rec.end = { frame: frames, reason: end, complete: end === 'stopped', finalHash: api.stateHash(g.gameplayState()) };
  delete globalThis.window;
  return rec;
}
const tap = (frame, x, y = 10, id = 1) => [{ frame, type: 'pointerDown', pointerId: id, x, y }, { frame: frame + 1, type: 'pointerUp', pointerId: id, x, y }];
const base = record([...tap(10, 5), ...tap(70, 80), ...tap(130, 5), ...tap(250, 5)], 300, { marks: [{ id: 'm1', frame: 0 }, { id: 'm2', frame: 150, type: 'input-problem' }] });
const replay = (rec, more = {}) => replayRecording({ recording: rec, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, ...more });
const clone = (x) => structuredClone(x);

// ---------- Finding 1: completeness, full / prefix / mark ----------
await check('F1 baseline: a complete recording with every hash replays as a full exact match', async () => {
  assert.equal(validateRecording(base).ok, true, JSON.stringify(validateRecording(base).errors));
  const r = await replay(base);
  assert.equal(r.status, 'matched', JSON.stringify(r));
  assert.equal(r.claim, 'full-exact');
  assert.equal(r.coverage.checkpoints.expected, 5);
  assert.equal(r.coverage.checkpoints.compared, 5);
  assert.equal(r.coverage.finalHash.compared, true);
});
await check('F1 a complete recording missing one checkpoint hash is rejected, never matched', async () => {
  const bad = clone(base); bad.checks.hashes.pop();
  assert.equal(validateRecording(bad).ok, false);
  assert.notEqual((await replay(bad)).status, 'matched');
});
await check('F1 a complete recording missing every checkpoint hash is rejected', async () => {
  const bad = clone(base); bad.checks.hashes = [];
  assert.equal(validateRecording(bad).ok, false);
});
await check('F1 an unexpected additional checkpoint hash is rejected', async () => {
  const bad = clone(base); bad.checks.hashes.push(bad.checks.hashes[0]);
  assert.equal(validateRecording(bad).ok, false);
});
await check('F1 a wrong final hash diverges', async () => {
  const bad = clone(base); bad.end.finalHash = '00000000000000';
  assert.equal((await replay(bad)).status, 'diverged');
});
await check('F1 a changed input and a changed seed diverge', async () => {
  const a = clone(base); a.inputs[2].x = 5; a.inputs[3].x = 5;
  assert.equal((await replay(a)).status, 'diverged');
  const b = clone(base); b.settings.seed = 8;
  assert.equal((await replay(b)).status, 'diverged');
});
await check('F1 a short recording (no periodic checkpoint) is verified by its final hash', async () => {
  const short = record(tap(3, 5), 40);
  assert.equal(short.checks.hashes.length, 0);
  const r = await replay(short);
  assert.equal(r.status, 'matched');
  assert.equal(r.coverage.finalHash.compared, true);
  const bad = clone(short); bad.end.finalHash = '00000000000000';
  assert.equal((await replay(bad)).status, 'diverged');
});
await check('F1 stopping before the first checkpoint is a prefix, not a full match', async () => {
  const r = await replay(base, { stopAt: 30 });
  assert.notEqual(r.status, 'matched');
  assert.equal(r.scope, 'prefix');
  assert.equal(r.coverage.reachedFrame, 30);
  assert.equal(r.coverage.totalFrames, 300);
  assert.equal(r.coverage.checkpoints.expected, 0);
  assert.equal(r.coverage.finalHash.compared, false);
});
await check('F1 stopping between checkpoints reports the prefix coverage', async () => {
  const r = await replay(base, { stopAt: 150 });
  assert.equal(r.status, 'prefix-matched');
  assert.deepEqual([r.coverage.checkpoints.expected, r.coverage.checkpoints.compared, r.coverage.checkpoints.matched], [2, 2, 2]);
});
await check('F1 a replay capped by maxFrames is a prefix, never a full match', async () => {
  const r = await replay(base, { maxFrames: 120 });
  assert.notEqual(r.status, 'matched');
  assert.equal(r.scope, 'prefix');
  assert.equal(r.coverage.reachedFrame, 120);
});
await check('F1 a mark is compared by its exact recorded hash (match and mismatch), including frame 0', async () => {
  const ok = await replay(base, { mark: 'm2' });
  assert.equal(ok.mark.match, true, JSON.stringify(ok.mark));
  assert.equal(ok.status, 'prefix-matched');
  const zero = await replay(base, { mark: 'm1' });
  assert.equal(zero.mark.frame, 0);
  assert.equal(zero.mark.match, true);
  const bad = clone(base); bad.marks[1].hash = '00000000000000';
  const r = await replay(bad, { mark: 'm2' });
  assert.equal(r.mark.match, false);
  assert.notEqual(r.status, 'prefix-matched');
});
await check('F1 missing build identity is unverified; another build is incompatible (exact) or a compatible replay', async () => {
  assert.equal((await replay({ ...clone(base), build: null })).status, 'unverified');
  assert.equal((await replay(base, { playerHash: 'bbbbbbbbbbbbbb' })).status, 'incompatible');
  const c = await replay(base, { playerHash: 'bbbbbbbbbbbbbb', mode: 'compatible' });
  assert.equal(c.status, 'matched');
  assert.equal(c.claim, 'full-compatible');
});
await check('F1 incomplete initial storage prevents a full match even without an unsupported note', async () => {
  const bad = clone(base); bad.storage.complete = false;
  assert.notEqual((await replay(bad)).status, 'matched');
});
await check('F1 a gameplay error during replay prevents a successful result', async () => {
  const r = await replayRecording({ recording: base, project: PROJECT, playerHash: BUILD.playerHash, openPlayer: (o) => openPlayer(o, { fail: 200 }) });
  assert.equal(r.status, 'error', JSON.stringify(r.status));
  const r2 = await replayRecording({ recording: base, project: PROJECT, playerHash: BUILD.playerHash, openPlayer: (o) => openPlayer(o, { pageErrors: ['TypeError: boom'] }) });
  assert.equal(r2.status, 'error');
});
await check('F1 a legitimately incomplete recording replays its committed prefix but is not a full match', async () => {
  const cut = record(tap(10, 5), 200, { end: 'limit-events' });
  assert.equal(validateRecording(cut).ok, true, JSON.stringify(validateRecording(cut).errors));
  const r = await replay(cut);
  assert.equal(r.status, 'incomplete');
  assert.equal(r.claim, 'verified-prefix');
  assert.equal(r.coverage.finalHash.match, true);
  const lie = clone(cut); lie.end.complete = true;
  assert.equal(validateRecording(lie).ok, false, 'complete must agree with the end reason');
});

// ---------- Finding 2: regression authority ----------
const crowd = record([{ frame: 5, type: 'keyDown', code: 'Space' }, { frame: 6, type: 'keyUp', code: 'Space' }], 120, { start: 0, marks: [{ id: 'm1', frame: 100 }] });
await check('F2 an omitted object in a bounded state is unknown, not absent; count is unknown, not the truncated count', async () => {
  const bounded = crowd.marks[0].state;
  assert.equal(bounded.objectsOmitted, 24);
  const [absent, count] = evaluateAssertions(bounded, [{ path: 'object.boss.x', op: 'absent' }, { path: 'count.mob', op: '==', value: 96 }]);
  assert.equal(absent.outcome, 'unknown');
  assert.equal(count.outcome, 'unknown');
});
await check('F2 regressions are evaluated on the full in-page state (120 objects, a boss beyond the first 96)', async () => {
  const fx = proposeRegression(crowd, { markId: 'm1', assertions: [{ path: 'count.mob', op: '==', value: 119 }, { path: 'object.boss.x', op: 'exists' }] });
  const run = await runRegression({ fixture: fx, recording: crowd, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, mode: 'exact' });
  assert.equal(run.status, 'passed', JSON.stringify(run));
  const absent = await runRegression({ fixture: { ...fx, assertions: [{ path: 'object.boss.x', op: 'absent' }] }, recording: crowd, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, mode: 'exact' });
  assert.equal(absent.status, 'failed', 'the boss is alive beyond the display bound');
});
await check('F2 several instances of one object id make an object assertion ambiguous (unknown)', async () => {
  const [r] = evaluateAssertions({ scene: 's', time: 0, variables: [], text: [], objects: [[1, 'mob', 0, 0, 0, 0, 4, 4, 0, 1, 1, []], [2, 'mob', 5, 0, 0, 0, 4, 4, 0, 1, 1, []]] }, [{ path: 'object.mob.x', op: '==', value: 0 }]);
  assert.equal(r.outcome, 'unknown');
  assert.equal(r.instances, 2);
});
await check('F2 missing is not zero or false; strict types; non-finite numbers refused', async () => {
  const st = { scene: 's', time: 0, variables: [['a', 0]], text: [], objects: [[1, 'hero', 0, 0, 0, 0, 4, 4, 0, 1, 0, []]] };
  const [missing, zero, vis, str] = evaluateAssertions(st, [{ path: 'variables.b', op: '==', value: 0 }, { path: 'variables.a', op: '==', value: 0 }, { path: 'object.hero.visible', op: '==', value: false }, { path: 'variables.a', op: '==', value: '0' }]);
  assert.equal(missing.outcome, 'failed'); assert.equal(missing.missing, true);
  assert.equal(zero.outcome, 'passed');
  assert.equal(vis.outcome, 'passed');
  assert.equal(str.outcome, 'failed', 'no coercion of "0" to 0');
  const [ne] = evaluateAssertions(st, [{ path: 'object.ghost.x', op: '!=', value: 3 }]);
  assert.notEqual(ne.outcome, 'passed', 'inequality does not pass on a missing object');
  assert.throws(() => checkAssertions([{ path: 'variables.a', op: '<', value: Infinity }]), /finite/);
  assert.throws(() => checkAssertions([{ path: 'variables.a', op: '<', value: 'x' }]), /number/);
});
await check('F2 a fixture for another recording, mark or project is refused', async () => {
  const fx = proposeRegression(base, { markId: 'm2', assertions: [{ path: 'scene', op: '==', value: 's' }] });
  const run = (fixture) => runRegression({ fixture, recording: base, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, mode: 'exact' });
  assert.equal((await run({ ...fx, source: { ...fx.source, recording: 'other' } })).status, 'invalid');
  assert.equal((await run({ ...fx, source: { ...fx.source, mark: 'm9' } })).status, 'invalid');
  assert.equal((await run({ ...fx, source: { ...fx.source, project: { algorithm: 'sha256', value: '0'.repeat(64) } } })).status, 'invalid');
  assert.equal((await run({ ...fx, reproduction: { ...fx.reproduction, seed: 99 } })).status, 'invalid');
  assert.equal((await run(fx)).status, 'passed');
});
await check('F2 a diverged baseline with a coincidentally passing assertion is untrusted, not passed', async () => {
  const bad = clone(base); bad.settings.seed = 8; // diverges at the first checkpoint
  const fx = proposeRegression(base, { markId: 'm2', assertions: [{ path: 'scene', op: '==', value: 's' }] });
  const run = await runRegression({ fixture: { ...fx, reproduction: { ...fx.reproduction, seed: 8 } }, recording: bad, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, mode: 'exact' });
  assert.equal(run.status, 'untrusted', JSON.stringify(run));
  assert.equal(run.assertions, 'passed');
  assert.equal(run.reproduced, false);
});
await check('F2 an unverified baseline (no build identity) is not a verified reproduction', async () => {
  const nob = { ...clone(base), build: null };
  const fx = proposeRegression(nob, { markId: 'm2', assertions: [{ path: 'scene', op: '==', value: 's' }] });
  const run = await runRegression({ fixture: fx, recording: nob, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, mode: 'exact' });
  assert.equal(run.status, 'untrusted');
});
await check('F2 a corrected build is an experimental verification: assertions decide, nothing claims reproduction', async () => {
  const changed = { ...PROJECT, meta: { name: 'Mock fixed' } };
  const fx = proposeRegression(base, { markId: 'm2', assertions: [{ path: 'variables.score', op: '>=', value: 1 }] });
  const run = await runRegression({ fixture: fx, recording: base, project: changed, playerHash: BUILD.playerHash, openPlayer, mode: 'experimental' });
  assert.equal(run.kind, 'modified-project');
  assert.equal(run.status, 'passed');
  assert.equal(run.reproduced, null);
});
await check('F2 a frame-0 assertion works', async () => {
  const fx = proposeRegression(base, { markId: 'm1', assertions: [{ path: 'variables.score', op: '==', value: 0 }] });
  const run = await runRegression({ fixture: fx, recording: base, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, mode: 'exact' });
  assert.equal(run.status, 'passed', JSON.stringify(run));
  assert.equal(run.frame, 0);
});

// ---------- Finding 5: ordering, marks, keyframes, bounded validation ----------
await check('F5 viewport events lead their frame: a valid leading viewport replays; a trailing one is rejected', async () => {
  const vp = { frame: 90, type: 'viewport', css: { width: 200, height: 300 }, view: { width: 100, height: 150 } };
  const good = record([...tap(10, 5), vp, ...tap(90, 5, 10, 2), ...tap(120, 5)], 180);
  assert.equal(validateRecording(good).ok, true, JSON.stringify(validateRecording(good).errors));
  const r = await replay(good);
  assert.equal(r.status, 'matched', JSON.stringify(r));
  const bad = clone(good);
  const i = bad.inputs.findIndex((e) => e.type === 'viewport');
  [bad.inputs[i], bad.inputs[i + 1]] = [bad.inputs[i + 1], bad.inputs[i]];
  assert.equal(validateRecording(bad).ok, false, 'trailing same-frame viewport accepted');
});
await check('F5 two viewport changes in one frame and inputs right after them replay without skipping', async () => {
  const two = [{ frame: 50, type: 'viewport', css: { width: 220, height: 400 }, view: { width: 110, height: 200 } }, { frame: 50, type: 'viewport', css: { width: 200, height: 400 }, view: { width: 100, height: 200 } }];
  const rec = record([...two, ...tap(50, 5), ...tap(60, 5)], 120);
  const r = await replay(rec);
  assert.equal(r.status, 'matched', JSON.stringify(r));
  assert.equal(r.coverage.inputs.dispatched, rec.inputs.length);
});
await check('F5 an input at or after the end frame of a finished recording is rejected', async () => {
  const bad = clone(base); bad.inputs.push({ frame: 300, type: 'keyDown', code: 'Space' });
  assert.equal(validateRecording(bad).ok, false);
});
await check('F5 marks: duplicate id, wrong inputIndex, frame past the end, bad hash, bad state are rejected', async () => {
  const cases = {
    dup: (r) => { r.marks[1].id = r.marks[0].id; },
    index: (r) => { r.marks[1].inputIndex = r.inputs.length + 5; },
    indexInside: (r) => { r.marks[1].inputIndex = 1; },
    frame: (r) => { r.marks[1].frame = 999; },
    hash: (r) => { r.marks[1].hash = 'xyz'; },
    state: (r) => { r.marks[1].state = { objects: 'no' }; },
    run: (r) => { r.marks[1].run = 3; },
  };
  for (const [name, edit] of Object.entries(cases)) { const r = clone(base); edit(r); assert.equal(validateRecording(r).ok, false, `${name} accepted`); }
});
await check('F5 mark context: inputs at the mark frame recorded after the mark are not "before" it', async () => {
  const rec = record([...tap(150, 5), ...tap(160, 5)], 200, { marks: [{ id: 'm1', frame: 150 }] });
  const ctx = markContext(rec, 'm1', 180);
  assert.ok(ctx.inputsBefore.every((e) => e.frame < 150), JSON.stringify(ctx.inputsBefore));
  assert.ok(ctx.inputsAfter.some((e) => e.frame === 150));
});
await check('F5 keyframes: off-schedule, out of order, or a hash that disagrees with its checkpoint is rejected', async () => {
  const long = record(tap(10, 5), 1300);
  assert.equal(long.keyframes.length, 2);
  for (const edit of [(r) => { r.keyframes[0].frame = 61; }, (r) => { r.keyframes.reverse(); }, (r) => { r.keyframes[0].hash = r.checks.hashes[0]; }, (r) => { r.keyframes[0].state = { objects: [[1]] }; }]) {
    const r = clone(long); edit(r); assert.equal(validateRecording(r).ok, false);
  }
});
await check('F5 validation work and errors are bounded (wide objects, huge arrays, many errors)', async () => {
  const wide = clone(base); wide.keyframes = []; wide.marks[1].state = { ...wide.marks[1].state, extra: Object.fromEntries(Array.from({ length: 50000 }, (_, i) => [`k${i}`, i])) };
  const t0 = performance.now();
  const v = validateRecording(wide);
  assert.equal(v.ok, false);
  const many = clone(base); many.inputs = Array.from({ length: 19000 }, (_, i) => ({ frame: 1, type: 'bogus', n: i }));
  const v2 = validateRecording(many);
  assert.equal(v2.ok, false);
  assert.ok(v2.errors.length <= 20);
  const nodes = clone(base); nodes.unsupported = []; nodes.marks[1].state.variables = Array.from({ length: 300000 }, (_, i) => [`v${i}`, i]);
  assert.equal(validateRecording(nodes).ok, false);
  assert.ok(performance.now() - t0 < 3000, `validation took ${Math.round(performance.now() - t0)} ms`);
});

// ---------- Final independent review corrections (A–D) ----------
// A: the recorded final hash is compared whenever replay actually reaches the recorded end, not only on a full request.
const odd = record([...tap(10, 5), ...tap(70, 80), ...tap(200, 5)], 250, { marks: [{ id: 'mz', frame: 250, type: 'stuck' }] });
const short = record([...tap(5, 5)], 40);
const cutShort = record([...tap(5, 5)], 250, { end: 'limit-events' });
await check('A1 a full replay compares the final hash (and says the end was reached)', async () => {
  const r = await replay(odd);
  assert.equal(r.status, 'matched'); assert.equal(r.claim, 'full-exact');
  assert.equal(r.coverage.reachedEnd, true); assert.equal(r.coverage.finalHash.compared, true); assert.equal(r.coverage.finalHash.match, true);
});
await check('A2 stopAt exactly at the final (checkpoint) frame compares the final hash; still a prefix, not a full attempt', async () => {
  const r = await replay(base, { stopAt: 300 });
  assert.equal(r.coverage.fullAttempted, false); assert.equal(r.coverage.reachedEnd, true);
  assert.equal(r.coverage.finalHash.compared, true); assert.equal(r.coverage.finalHash.match, true);
  assert.equal(r.status, 'prefix-matched'); assert.equal(r.scope, 'prefix'); assert.equal(r.claim, 'verified-prefix');
});
await check('A3 stopAt at a final frame between checkpoints compares the final hash', async () => {
  const r = await replay(odd, { stopAt: 250 });
  assert.equal(r.coverage.finalHash.compared, true); assert.equal(r.coverage.finalHash.match, true); assert.equal(r.status, 'prefix-matched');
});
await check('A4 a final-frame regression without a mark is confirmed by the final hash', async () => {
  const fx = proposeRegression(odd, { frame: 250, assertions: [{ path: 'variables.score', op: '==', value: 2 }] });
  const plain = { ...fx, source: { ...fx.source } };
  const run = await runRegression({ fixture: plain, recording: { ...odd, marks: [] }, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, mode: 'exact' });
  assert.equal(run.status, 'passed', JSON.stringify(run)); assert.equal(run.reproduced, true);
});
await check('A5 a recording shorter than one checkpoint interval is confirmed at its end by the final hash', async () => {
  assert.equal(short.checks.hashes.length, 0);
  const r = await replay(short, { stopAt: 40 });
  assert.equal(r.coverage.finalHash.compared, true); assert.equal(r.status, 'prefix-matched');
  const fx = proposeRegression(short, { frame: 40, assertions: [{ path: 'variables.score', op: '==', value: 1 }] });
  const run = await runRegression({ fixture: fx, recording: short, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, mode: 'exact' });
  assert.equal(run.status, 'passed', JSON.stringify(run)); assert.equal(run.reproduced, true);
});
await check('A6 a final-hash mismatch at an explicit end boundary is a divergence, never a match', async () => {
  const bad = clone(odd); bad.end.finalHash = 'ffffffffffffff';
  const r = await replay(bad, { stopAt: 250 });
  assert.equal(r.coverage.finalHash.compared, true); assert.equal(r.coverage.finalHash.match, false);
  assert.equal(r.status, 'diverged');
  const fx = proposeRegression(bad, { frame: 250, assertions: [{ path: 'variables.score', op: '==', value: 2 }] });
  const run = await runRegression({ fixture: fx, recording: bad, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, mode: 'exact' });
  assert.equal(run.status, 'untrusted'); assert.equal(run.reproduced, false);
});
await check('A7 a mark at the final frame checks both the mark hash and the final hash', async () => {
  const r = await replay(odd, { mark: 'mz' });
  assert.equal(r.mark.match, true); assert.equal(r.coverage.finalHash.compared, true); assert.equal(r.coverage.finalHash.match, true);
  assert.equal(r.claim, 'mark-reproduced');
});
await check('A8 stopping one frame before the end does not claim the final hash', async () => {
  const r = await replay(odd, { stopAt: 249 });
  assert.equal(r.coverage.reachedEnd, false); assert.equal(r.coverage.finalHash.compared, false);
});
await check('A9 a work-limited replay that does not reach the end compares no final hash and claims nothing full', async () => {
  const r = await replay(odd, { maxFrames: 100 });
  assert.equal(r.coverage.reachedEnd, false); assert.equal(r.coverage.finalHash.compared, false);
  assert.notEqual(r.status, 'matched'); assert.notEqual(r.claim, 'full-exact');
});
await check('A10 a legitimately incomplete recording: its committed end is verified by its final hash', async () => {
  assert.equal(validateRecording(cutShort).ok, true, JSON.stringify(validateRecording(cutShort).errors));
  const at = await replay(cutShort, { stopAt: 250 });
  assert.equal(at.coverage.finalHash.compared, true); assert.equal(at.coverage.finalHash.match, true);
  const full = await replay(cutShort);
  assert.equal(full.status, 'incomplete'); assert.equal(full.claim, 'verified-prefix'); assert.equal(full.coverage.finalHash.match, true);
});

// B: an experimental (corrected-build) regression passes only on a valid execution that reached its frame.
const changedProject = { ...PROJECT, meta: { name: 'Mock changed' } };
const fxB = proposeRegression(base, { markId: 'm2', assertions: [{ path: 'variables.score', op: '>=', value: 1 }] });
const runB = (more = {}, open = openPlayer) => runRegression({ fixture: fxB, recording: base, project: changedProject, playerHash: BUILD.playerHash, openPlayer: open, mode: 'experimental', ...more });
await check('B1 a successful experimental correction: valid execution, assertions passed, no reproduction claimed', async () => {
  const run = await runB();
  assert.equal(run.status, 'passed', JSON.stringify(run)); assert.equal(run.reproduced, null); assert.equal(run.execution.valid, true);
});
await check('B2 assertions pass but the page raised an error: not passed; the assertion outcome is kept as evidence', async () => {
  const run = await runB({}, (o) => openPlayer(o, { pageErrors: ['TypeError: boom'] }));
  assert.equal(run.status, 'error', JSON.stringify(run)); assert.equal(run.assertions, 'passed'); assert.equal(run.execution.valid, false); assert.equal(run.reproduced, null);
});
await check('B3 assertions pass but not every input was dispatched: not passed', async () => {
  const lossy = (o) => { const p = openPlayer(o); const ev = p.page.evaluate; p.page.evaluate = async (fn, arg) => { const out = await ev(fn, arg); if (out && typeof out === 'object' && 'dispatched' in out && out.dispatched > 0) out.dispatched--; return out; }; return p; };
  const run = await runB({}, lossy);
  assert.notEqual(run.status, 'passed', JSON.stringify(run)); assert.equal(run.reproduced, null);
});
await check('B4 the requested frame is not reached: not passed', async () => {
  const run = await runB({ maxFrames: 100 });
  assert.equal(run.status, 'not-reached', JSON.stringify(run)); assert.equal(run.reproduced, null);
  const crash = await runB({}, (o) => openPlayer(o, { fail: 100 }));
  assert.equal(crash.status, 'error');
});
await check('B5 failing assertions on a valid experimental execution fail', async () => {
  const run = await runRegression({ fixture: { ...fxB, assertions: [{ path: 'variables.score', op: '>', value: 99 }] }, recording: base, project: changedProject, playerHash: BUILD.playerHash, openPlayer, mode: 'experimental' });
  assert.equal(run.status, 'failed'); assert.equal(run.execution.valid, true);
});
await check('B6 an unknown assertion result stays unknown', async () => {
  const fx = proposeRegression(crowd, { markId: 'm1', assertions: [{ path: 'object.mob.x', op: '==', value: 0 }] }); // 119 mobs: ambiguous
  const run = await runRegression({ fixture: fx, recording: crowd, project: changedProject, playerHash: BUILD.playerHash, openPlayer, mode: 'experimental' });
  assert.equal(run.status, 'unknown', JSON.stringify(run.results)); assert.equal(run.execution.valid, true);
});
await check('B7 intentional divergence from the recorded state with a valid execution: the assertions decide', async () => {
  const other = clone(base); other.checks.hashes = other.checks.hashes.map(() => 'eeeeeeeeeeeeee');
  const fx = proposeRegression(other, { markId: 'm2', assertions: [{ path: 'variables.score', op: '>=', value: 1 }] });
  const run = await runRegression({ fixture: fx, recording: other, project: changedProject, playerHash: BUILD.playerHash, openPlayer, mode: 'experimental' });
  assert.equal(run.status, 'passed', JSON.stringify(run)); assert.equal(run.reproduced, null);
});

// C: project and player build are told apart.
const runC = (project, playerHash, mode) => runRegression({ fixture: proposeRegression(base, { markId: 'm2', assertions: [{ path: 'scene', op: '==', value: 's' }] }), recording: base, project, playerHash, openPlayer, mode });
await check('C1 same project and build: original; exact reproduction', async () => {
  const run = await runC(PROJECT, BUILD.playerHash, 'exact');
  assert.equal(run.kind, 'original'); assert.deepEqual(run.identity, { project: 'same', player: 'same' }); assert.equal(run.reproduced, true); assert.equal(run.reproduction, 'exact');
});
await check('C2 changed project only (experimental)', async () => {
  const run = await runC(changedProject, BUILD.playerHash, 'experimental');
  assert.equal(run.kind, 'modified-project'); assert.deepEqual(run.identity, { project: 'changed', player: 'same' });
});
await check('C3 changed player build only: compatible replay is a compatible reproduction, not the original build', async () => {
  const run = await runC(PROJECT, 'bbbbbbbbbbbbbb', 'compatible');
  assert.equal(run.kind, 'modified-player'); assert.deepEqual(run.identity, { project: 'same', player: 'changed' });
  assert.equal(run.reproduced, true); assert.equal(run.reproduction, 'compatible');
  const exact = await runC(PROJECT, 'bbbbbbbbbbbbbb', 'exact');
  assert.equal(exact.status, 'incompatible'); assert.equal(exact.kind, 'modified-player');
});
await check('C4 both changed', async () => {
  const run = await runC(changedProject, 'bbbbbbbbbbbbbb', 'experimental');
  assert.equal(run.kind, 'modified-project-and-player');
});
await check('C5 missing build identity is unknown, never the original', async () => {
  const run = await runC(PROJECT, null, 'compatible');
  assert.equal(run.identity.player, 'unknown'); assert.notEqual(run.kind, 'original');
});
await check('C6 experimental against a changed engine with unchanged game declarations', async () => {
  const run = await runC(PROJECT, 'bbbbbbbbbbbbbb', 'experimental');
  assert.equal(run.kind, 'modified-player'); assert.equal(run.reproduced, null);
});

// D: assertions over a stored (display) state whose texts were cut.
const textState = (cutChars, ...text) => ({ scene: 's', time: 0, variables: [], text, objects: [], ...(cutChars ? { truncated: { chars: cutChars } } : {}) });
const cut200 = `${'a'.repeat(200)}…`;
await check('D complete texts are known; a text cut to its bound is unknown for == and !=; a cut collection is unknown', async () => {
  const short = evaluateAssertions(textState(0, ['t', 'hi']), [{ path: 'text.t', op: '==', value: 'hi' }])[0];
  assert.equal(short.outcome, 'passed');
  const edge = evaluateAssertions(textState(1, ['t', 'b'.repeat(200)], ['u', cut200]), [{ path: 'text.t', op: '==', value: 'b'.repeat(200) }])[0];
  assert.equal(edge.outcome, 'passed', 'a complete text exactly at the bound');
  const [eq, ne] = evaluateAssertions(textState(1, ['u', cut200]), [{ path: 'text.u', op: '==', value: cut200 }, { path: 'text.u', op: '!=', value: 'x' }]);
  assert.equal(eq.outcome, 'unknown'); assert.equal(ne.outcome, 'unknown');
  const valueCut = evaluateAssertions({ scene: 's', variables: [], text: [], objects: [[1, 'hero', 0, 0, 0, 0, 1, 1, 0, 1, 1, [['tag', cut200]]]], truncated: { chars: 1 } }, [{ path: 'object.hero.values.tag', op: '!=', value: 'x' }])[0];
  assert.equal(valueCut.outcome, 'unknown', 'a cut object value');
  const missing = evaluateAssertions({ ...textState(0), truncated: { text: 3 } }, [{ path: 'text.gone', op: 'absent' }])[0];
  assert.equal(missing.outcome, 'unknown');
  const live = evaluateAssertions(textState(0, ['u', 'c'.repeat(500)]), [{ path: 'text.u', op: '==', value: 'c'.repeat(500) }])[0];
  assert.equal(live.outcome, 'passed', 'the full (uncut) state is unaffected');
});

if (report) console.log(JSON.stringify({ passed, failed: failures.length, failures }, null, 1));
console.log(`M3C-Final unit: ${passed} checks passed${failures.length ? `, ${failures.length} failed` : ''}`);
if (failures.length) process.exitCode = 1;
