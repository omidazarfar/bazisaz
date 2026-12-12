// M3.C-Final reproduction against the PRE-FIX scripts/recording.mjs (revision 6de92bd). Mock player copied from scripts/m3c-final-unit.smoke.mjs.
// Run at that revision: node docs/milestones/evidence/m3c/final/repro-before.mjs. Output kept in repro-before.json.
// M3.C-Final: replay integrity, regression authority and recording validation, without a browser. The replay code
// (scripts/recording.mjs) drives a MOCK player here: a tiny deterministic simulation behind the same page API
// (window.__game, window.__bazisazReplay). This tests the replay tool's bookkeeping and decisions (completeness,
// prefix/mark/full semantics, assertion authority, ordering, bounds); it is NOT evidence about the real engine,
// which scripts/m3c-replay.smoke.mjs and scripts/m3c-final.smoke.mjs cover in Chromium.
import assert from 'node:assert/strict';
import { textHash, validateRecording, replayRecording, proposeRegression, runRegression, evaluateAssertions, checkAssertions, markContext, projectIdentity, RECORDING_FORMAT } from '../../../../../scripts/recording.mjs';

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
const out = {};
const st = async (k, p) => { try { const r = await p; out[k] = typeof r === 'object' ? (r.status ?? r) : r; } catch (e) { out[k] = 'THROWS: ' + e.message; } };
const c1 = clone(base); c1.checks.hashes.pop(); out.missingOneValid = validateRecording(c1).ok; await st('missingOneReplay', replay(c1));
const c0 = clone(base); c0.checks.hashes = []; out.missingAllValid = validateRecording(c0).ok; await st('missingAllReplay', replay(c0));
await st('stopAt30', replay(base, { stopAt: 30 }));
await st('stopAt150', replay(base, { stopAt: 150 }));
await st('maxFrames120', replay(base, { maxFrames: 120 }));
const bm = clone(base); bm.marks[1].hash = '00000000000000'; await st('stopAtMarkWithWrongMarkHash', replay(bm, { stopAt: 150 }));
const sc = clone(base); sc.storage.complete = false; await st('storageIncomplete', replay(sc));
await st('gameplayErrorInPage', replayRecording({ recording: base, project: PROJECT, playerHash: BUILD.playerHash, openPlayer: (o) => openPlayer(o, { fail: 200 }) }));
const pe = await replayRecording({ recording: base, project: PROJECT, playerHash: BUILD.playerHash, openPlayer: (o) => openPlayer(o, { pageErrors: ['TypeError: boom'] }) }); out.pageErrorReplay = pe.status + ' playerErrors=' + JSON.stringify(pe.playerErrors);
const lie = record(tap(10,5), 200, { end: 'limit-events' }); lie.end.complete = true; out.limitEventsClaimingCompleteValid = validateRecording(lie).ok;
const crowd = record([{ frame: 5, type: 'keyDown', code: 'Space' }, { frame: 6, type: 'keyUp', code: 'Space' }], 120, { marks: [{ id: 'm1', frame: 100 }] });
const fx = proposeRegression(crowd, { markId: 'm1', assertions: [{ path: 'object.boss.x', op: 'absent' }, { path: 'count.mob', op: '==', value: 96 }] });
const rr = await runRegression({ fixture: fx, recording: crowd, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, mode: 'exact' });
out.regressionBossAbsentAndCount96_onLiveState_with_120objects = rr.status + ' ' + JSON.stringify(rr.results.map(r=>[r.path,r.op,r.actual,r.passed]));
const fx2 = proposeRegression(base, { markId: 'm2', assertions: [{ path: 'scene', op: '==', value: 's' }] });
const bad = clone(base); bad.settings.seed = 8;
const rd = await runRegression({ fixture: fx2, recording: bad, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, mode: 'exact' }); out.regressionOnDivergedBaseline = rd.status + ' (replay ' + rd.replay.status + ')';
const rw = await runRegression({ fixture: { ...fx2, source: { ...fx2.source, recording: 'other', project: { algorithm: 'sha256', value: '0'.repeat(64) } } }, recording: base, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, mode: 'exact' }); out.regressionWrongSource = rw.status;
const f0 = proposeRegression(base, { markId: 'm1', assertions: [{ path: 'variables.score', op: '==', value: 0 }] });
out.regressionFrame0 = (await runRegression({ fixture: f0, recording: base, project: PROJECT, playerHash: BUILD.playerHash, openPlayer, mode: 'exact' })).status;
out.missingVarNe = JSON.stringify(evaluateAssertions({objects:[]}, [{path:'object.ghost.x',op:'!=',value:3}])[0]);
out.numericStringValueAccepted = (() => { try { checkAssertions([{ path: 'variables.a', op: '<', value: 'x' }]); return true; } catch { return false; } })();
const vp = { frame: 90, type: 'viewport', css: { width: 200, height: 300 }, view: { width: 100, height: 150 } };
const good = record([...tap(10, 5), vp, ...tap(90, 5, 10, 2), ...tap(120, 5)], 180);
const tr = clone(good); const i = tr.inputs.findIndex((e) => e.type === 'viewport'); [tr.inputs[i], tr.inputs[i + 1]] = [tr.inputs[i + 1], tr.inputs[i]];
out.trailingViewportValid = validateRecording(tr).ok;
const trr = await replay(tr); out.trailingViewportReplay = trr.status + ' frames=' + trr.frames;
const dup = clone(base); dup.marks[1].id = 'm1'; out.duplicateMarkIdValid = validateRecording(dup).ok;
const ix = clone(base); ix.marks[1].inputIndex = 9999; out.markInputIndexPastEndValid = validateRecording(ix).ok;
const ef = clone(base); ef.inputs.push({ frame: 300, type: 'keyDown', code: 'Space' }); out.inputAtEndFrameValid = validateRecording(ef).ok;
const r2 = record([...tap(150, 5)], 200, { marks: [{ id: 'm1', frame: 150 }] }); out.markContextBeforeIncludesLaterSameFrame = markContext(r2, 'm1').inputsBefore.length;
const long = record(tap(10, 5), 1300); const kf = clone(long); kf.keyframes[0].frame = 61; out.offScheduleKeyframeValid = validateRecording(kf).ok;
const kh = clone(long); kh.keyframes[0].hash = kh.checks.hashes[0]; out.keyframeHashMismatchValid = validateRecording(kh).ok;
const wide = clone(base); wide.marks[1].state = { ...wide.marks[1].state, extra: Object.fromEntries(Array.from({ length: 50000 }, (_, i) => [`k${i}`, i])) };
let t = performance.now(); out.wideStateValid = validateRecording(wide).ok; out.wideStateMs = Math.round(performance.now() - t);
const nodes = clone(base); nodes.marks[1].state.variables = Array.from({ length: 300000 }, (_, i) => [`v${i}`, i]);
t = performance.now(); out.hugeStateValid = validateRecording(nodes).ok; out.hugeStateMs = Math.round(performance.now() - t);
const many = clone(base); many.inputs = Array.from({ length: 19000 }, (_, i) => ({ frame: 1, type: 'bogus', n: i }));
const errs = []; const origPush = Array.prototype.push; // count accumulated errors in walk via a wrapper is intrusive; report returned only
out.manyBadInputsReturnedErrors = validateRecording(many).errors.length;
console.log(JSON.stringify(out, null, 1));
