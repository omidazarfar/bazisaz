// M3.C: recording and deterministic replay, end to end. A real (trusted, CDP touch) session is recorded by the
// recording player, then replayed three times from frame 0 with checkpoint comparison; negative cases must be
// caught (changed input, seed, project, build; truncated, malformed and hostile files). Chromium only.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, openPage, root } from './browser.mjs';
import { encounterFixture, transitionFixture } from './m3c-fixtures.mjs';
import { loadEngine } from './catalogue/build.mjs';
import { validateRecording, replayRecording, playerIdentity, projectIdentity, markContext, proposeRegression, runRegression, evaluateAssertions, RECORDING_LIMITS } from './recording.mjs';

const only = process.env.ONLY?.split(',');
let passed = 0;
const check = async (name, fn) => {
  if (only && !only.some((o) => name.includes(o))) return;
  await fn();
  passed++;
  console.log('PASS', name);
};
const browser = await launch();
const playerHtml = readFileSync(resolve(root, 'dist/index.html'), 'utf8');
const playerHash = playerIdentity(playerHtml);
const url = pathToFileURL(resolve(root, 'dist/index.html')).href;
const openPlayer = async ({ project: proj, viewport, fill, storage, playOptions }) => {
  const ctx = await browser.createBrowserContext();
  try {
    const played = await openPage(ctx, url, { project: proj, viewport: { ...viewport, deviceScaleFactor: 1 }, fill, storage, playOptions, manual: true, freshStorage: true, watermark: false });
    await played.page.waitForFunction(() => window.__game, { timeout: 120000 });
    return { ...played, dispose: () => ctx.close() };
  } catch (e) { await ctx.close().catch(() => {}); throw e; }
};
const out = resolve(root, 'test-results/m3c');
mkdirSync(out, { recursive: true });
const diagnosticsOut = resolve(root, 'test-output/m3c');
mkdirSync(diagnosticsOut, { recursive: true });

/** Records a real session: trusted touches through Chrome's input pipeline, marks through the recorder's panel. */
async function recordSession(proj, { seconds = 6, storage = null } = {}) {
  const ctx = await browser.createBrowserContext();
  try {
  const { page } = await openPage(ctx, url, { project: proj, viewport: { width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true }, fill: true, recorder: true, freshStorage: true, storage, watermark: false });
  await page.evaluateOnNewDocument(() => {});
  await page.evaluate((h) => (window.__BAZISAZ_BUILD__ = { playerHash: h, engine: 'smoke' }), playerHash);
  const button = async (text) => {
    const h = await page.waitForFunction((t) => [...document.querySelectorAll('button')].find((b) => b.textContent === t), { timeout: 60000 }, text);
    await h.asElement().click();
  };
  await button('Start recording');
  await page.waitForFunction(() => window.__bazisazRecording && window.__game, { timeout: 120000 });
  const screenOf = (wantTag) => page.evaluate((wantTag) => {
    const g = window.__game, r = g.app.canvas.getBoundingClientRect();
    const e = g.entities.find((x) => x.alive && (wantTag ? x.def.tags.includes(wantTag) : x.def.id === 'hero'));
    if (!e) return null;
    const p = g.worldToScreen({ x: e.x + e.width / 2, y: e.y + e.height / 2 });
    return { x: r.left + p.x * r.width / g.view.width, y: r.top + p.y * r.height / g.view.height };
  }, wantTag);
  // A divergence negative needs an observably consequential input. An early/fully batched gesture can
  // correctly do nothing; changing such an input need not change any projected checkpoint.
  const committed = async (count) => {
    const frame = await page.evaluate(() => window.__bazisazRecorder.status().frame);
    await page.waitForFunction((target) => window.__bazisazRecorder.status().frame >= target, { timeout: 30000 }, frame + count);
  };
  await page.waitForFunction(() => window.__bazisazRecorder.status().frame >= 24, { timeout: 30000 });
  const heroPosition = () => page.evaluate(() => { const e = window.__game.entities.find((e) => e.alive && e.def.id === 'hero'); return { x: e.x, y: e.y }; });
  const before = await heroPosition(), hero = await screenOf(null);
  assert.ok(hero, 'the controlled first gesture needs the fixture hero');
  await page.touchscreen.touchStart(hero.x, hero.y);
  await committed(2);
  for (let i = 1; i <= 6; i++) { await page.touchscreen.touchMove(hero.x + i * 8, hero.y - i * 4); await committed(2); }
  await page.touchscreen.touchEnd();
  await committed(2);
  const after = await heroPosition();
  assert.ok(Math.hypot(after.x - before.x, after.y - before.y) > 10, 'first gesture must actually move the hero');
  // Preserve that displacement through a recorded checkpoint before another drag may undo it.
  const firstFrame = await page.evaluate(() => window.__bazisazRecorder.status().frame);
  const checkpoint = (Math.floor(firstFrame / 60) + 1) * 60;
  await page.waitForFunction((target) => window.__bazisazRecorder.status().frame >= target, { timeout: 30000 }, checkpoint);
  const firstGesture = { before, after, checkpoint };
  let drags = 1, taps = 0, marked = false;
  const until = Date.now() + seconds * 1000;
  while (Date.now() < until) {
    const mob = await screenOf('mob');
    if (mob) { await page.touchscreen.tap(mob.x, mob.y); taps++; }
    if (drags < 2) {
      const hero = await screenOf(null);
      if (hero) {
        await page.touchscreen.touchStart(hero.x, hero.y);
        for (let i = 1; i <= 6; i++) await page.touchscreen.touchMove(hero.x + i * 8 * (drags ? -1 : 1), hero.y - i * 4);
        await page.touchscreen.touchEnd();
        drags++;
      }
    }
    if (!marked && Date.now() > until - seconds * 500) {
      await (await page.$('[data-bazisaz-recorder] button')).click();
      await button('Tap didn\'t work');
      marked = true;
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  await (await page.$('[data-bazisaz-recorder] button')).click();
  await button('Stop recording');
  const rec = await page.evaluate(() => JSON.parse(JSON.stringify(window.__bazisazRecording)));
  const kept = await page.evaluate((k) => localStorage.getItem(k), `bazisaz-recording:${proj.app.appId}`);
  return { rec, taps, drags, kept, firstGesture };
  } finally { await ctx.close(); }
}

const fixture = encounterFixture();
{ const engine = await loadEngine(); assert.deepEqual(engine.validate.validateProject(fixture, { strict: true }), []); await engine.close(); }
const session = await recordSession(fixture, { seconds: 8 });
const rec = session.rec;
writeFileSync(resolve(out, 'fixture-recording.json'), JSON.stringify(rec));
// The CI uploader retains test-output, not test-results: keep the actual failing synthetic trace available.
writeFileSync(resolve(diagnosticsOut, 'fixture-recording.json'), JSON.stringify(rec));
writeFileSync(resolve(diagnosticsOut, 'first-gesture.json'), JSON.stringify(session.firstGesture));

await check('the recording player records a real session (trusted touches, marks, checkpoints) and keeps it on the phone', async () => {
  const v = validateRecording(JSON.stringify(rec));
  assert.equal(v.ok, true, JSON.stringify(v.errors));
  assert.ok(rec.end && rec.end.reason === 'stopped' && rec.end.complete, JSON.stringify(rec.end));
  assert.ok(rec.end.frame >= 120, `frames ${rec.end.frame}`);
  assert.ok(rec.inputs.filter((e) => e.type === 'pointerDown').length >= 3, 'touches recorded');
  assert.ok(rec.inputs.some((e) => e.type === 'pointerMove'), 'drag moves recorded');
  assert.equal(rec.marks.length, 1);
  assert.equal(rec.marks[0].type, 'input-problem');
  assert.ok(rec.checks.hashes.length === Math.floor(rec.end.frame / 60), `${rec.checks.hashes.length} checks for ${rec.end.frame} frames`);
  assert.equal(rec.project.hash.value, projectIdentity(fixture).value, 'project identity');
  assert.equal(rec.build.playerHash, playerHash);
  assert.ok(session.kept && JSON.parse(session.kept).id === rec.id, 'kept in local storage');
  // The recorder's own panel taps are not game input: every recorded pointer is a game finger in view pixels.
  assert.ok(rec.inputs.every((e) => e.type !== 'pointerDown' || (e.x >= 0 && e.x <= rec.viewport.view.width && e.y >= 0 && e.y <= rec.viewport.view.height)));
});

const results = [];
await check('three independent replays of the recorded session match every checkpoint and the final state', async () => {
  for (let i = 0; i < 3; i++) {
    const r = await replayRecording({ recording: rec, project: fixture, playerHash, openPlayer });
    results.push(r);
    assert.equal(r.status, 'matched', JSON.stringify({ status: r.status, reason: r.reason, divergence: r.divergence, finalHash: r.finalHash }));
    assert.equal(r.checkpoints.compared, rec.checks.hashes.length);
    assert.equal(r.checkpoints.matched, r.checkpoints.compared);
    assert.equal(r.finalHash.match, true);
  }
});

await check('a changed input is detected as divergence at a checkpoint, not hidden by the ending', async () => {
  const bad = structuredClone(rec);
  const i = bad.inputs.findIndex((e) => e.type === 'pointerDown');
  // Move the entire controlled first lifecycle away, preserving scheduling and balanced pointer ownership.
  assert.ok(i >= 0 && bad.inputs[i].frame >= 24, 'a first touch after scene-start grace');
  const up = bad.inputs.findIndex((e, j) => j > i && e.pointerId === bad.inputs[i].pointerId && ['pointerUp', 'pointerCancel'].includes(e.type));
  assert.ok(up > i, 'the first controlled lifecycle is complete');
  for (let j = i; j <= up; j++) if (bad.inputs[j].pointerId === bad.inputs[i].pointerId) { bad.inputs[j].x = 5; bad.inputs[j].y = 5; }
  const r = await replayRecording({ recording: bad, project: fixture, playerHash, openPlayer });
  assert.equal(r.status, 'diverged', JSON.stringify(r.status));
  assert.ok(r.divergence.checkpointFrame > r.divergence.lastMatchingFrame);
  assert.ok(r.divergence.inputsAround.length >= 0);
});

await check('a different seed diverges (the seed is what makes random spawns replayable)', async () => {
  const bad = structuredClone(rec);
  bad.settings.seed = (bad.settings.seed + 1) >>> 0;
  const r = await replayRecording({ recording: bad, project: fixture, playerHash, openPlayer });
  assert.equal(r.status, 'diverged');
  assert.equal(r.divergence.checkpointFrame, 60, 'spawn times differ within the first second');
});

await check('a changed project is incompatible in exact mode and is not called divergence in experimental mode', async () => {
  const changed = structuredClone(fixture);
  changed.scenes[0].prefabs[0].behaviors[0].speed = 200;
  const exact = await replayRecording({ recording: rec, project: changed, playerHash, openPlayer });
  assert.equal(exact.status, 'incompatible');
  assert.equal(exact.identity.project.match, false);
  const exp = await replayRecording({ recording: rec, project: changed, playerHash, openPlayer, mode: 'experimental' });
  assert.equal(exp.status, 'unverified');
  assert.ok(exp.divergence, 'differences reported');
});

await check('another player build is incompatible in exact mode, replayable as "compatible"', async () => {
  const exact = await replayRecording({ recording: rec, project: fixture, playerHash: '00000000000000', openPlayer });
  assert.equal(exact.status, 'incompatible');
  const compat = await replayRecording({ recording: rec, project: fixture, playerHash: '00000000000000', openPlayer, mode: 'compatible' });
  assert.equal(compat.status, 'matched');
  const unknown = await replayRecording({ recording: { ...rec, build: null }, project: fixture, playerHash, openPlayer });
  assert.equal(unknown.status, 'unverified', 'no build identity: matched gameplay is not called exact');
});

await check('a truncated recording (missing end / missing inputs) is incomplete or diverged, never matched', async () => {
  const open = { ...structuredClone(rec), end: null };
  const r1 = await replayRecording({ recording: open, project: fixture, playerHash, openPlayer });
  assert.equal(r1.status, 'incomplete');
  const cut = structuredClone(rec);
  const half = Math.floor(cut.inputs.length / 2);
  cut.inputs = cut.inputs.slice(0, half);
  // A cut that leaves a finger down is rejected outright; otherwise the replay must diverge.
  const v = validateRecording(cut);
  if (v.ok) {
    const r2 = await replayRecording({ recording: cut, project: fixture, playerHash, openPlayer });
    assert.notEqual(r2.status, 'matched');
  }
});

await check('a mark is inspected at its frame: replayed state equals the recorded state there', async () => {
  const m = rec.marks[0];
  const ctx = markContext(rec, m.id, 180);
  assert.equal(ctx.mark.type, 'input-problem');
  assert.ok(ctx.inputsBefore.every((e) => e.frame <= m.frame));
  const r = await replayRecording({ recording: rec, project: fixture, playerHash, openPlayer, stopAt: m.frame, collect: [m.frame] });
  const state = r.actualStates[m.frame];
  assert.ok(state, 'state at the mark');
  assert.deepEqual(state, m.state);
});

await check('a regression proposal replays to its frame and evaluates only declarative assertions', async () => {
  const m = rec.marks[0];
  const score = m.state.variables.find(([k]) => k === 'score')[1];
  const fx = proposeRegression(rec, { markId: m.id, assertions: [{ path: 'variables.score', op: '==', value: score }, { path: 'count.hero', op: '==', value: 1 }], expected: 'score as recorded', failing: 'n/a (fixture)' });
  assert.equal(fx.status, 'proposed');
  const run = await runRegression({ fixture: fx, recording: rec, project: fixture, playerHash, openPlayer, mode: 'exact' });
  assert.equal(run.status, 'passed', JSON.stringify(run));
  const wrong = { ...fx, assertions: [{ path: 'variables.score', op: '==', value: score + 1000 }] };
  const failed = await runRegression({ fixture: wrong, recording: rec, project: fixture, playerHash, openPlayer, mode: 'exact' });
  assert.equal(failed.status, 'failed');
  assert.throws(() => proposeRegression(rec, { markId: m.id, assertions: [{ path: 'constructor.prototype', op: '==', value: 1 }] }), /path must be/);
  assert.throws(() => proposeRegression(rec, { markId: m.id, assertions: [{ path: 'variables.score', op: 'eval', value: 'process.exit()' }] }), /op must be/);
  assert.equal(evaluateAssertions({ objects: [] }, [{ path: 'object.hero.x', op: 'absent' }])[0].passed, true);
});


/** Records a scripted session with the real recorder: `drive(page, at)` sends trusted CDP input; `at(id)` = page point of an object. */
async function recordDriven(proj, drive, { storage = null } = {}) {
  const ctx = await browser.createBrowserContext();
  const { page } = await openPage(ctx, url, { project: proj, viewport: { width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true }, fill: true, recorder: true, freshStorage: true, storage, watermark: false });
  await page.evaluate((h) => (window.__BAZISAZ_BUILD__ = { playerHash: h, engine: 'smoke' }), playerHash);
  const button = async (text) => {
    const h = await page.waitForFunction((t) => [...document.querySelectorAll('button')].find((b) => b.textContent === t), { timeout: 60000 }, text);
    await h.asElement().click();
  };
  await button('Start recording');
  await page.waitForFunction(() => window.__bazisazRecording && window.__game, { timeout: 120000 });
  const find = (oid) => page.evaluate((oid) => {
    const g = window.__game, r = g.app.canvas.getBoundingClientRect();
    const e = g.entities.find((x) => x.alive && x.def.id === oid);
    if (!e) return null;
    const p = g.worldToScreen({ x: e.x + e.width / 2, y: e.y + e.height / 2 });
    return { x: r.left + p.x * r.width / g.view.width, y: r.top + p.y * r.height / g.view.height };
  }, oid);
  // What the page shows (scene, committed frame, recorder state, view, recent inputs, scenes, objects, overlays), for failures.
  const evidence = () => page.evaluate(() => ({
      view: window.__game ? { ...window.__game.view } : null, css: { width: innerWidth, height: innerHeight },
      scene: window.__game?.scene?.id, time: window.__game?.time, recorder: window.__bazisazRecorder?.status?.(),
      end: window.__bazisazRecording?.end, scenes: window.__bazisazRecording?.scenes, inputs: window.__bazisazRecording?.inputs?.slice(-6),
      objects: window.__game?.entities?.filter((e) => e.alive).map((e) => e.def.id),
      overlays: [...document.querySelectorAll('[data-bazisaz-recorder]')].map((x) => x.innerText.slice(0, 80)),
    }));
  // Waits (bounded) for a condition in the page; on timeout fails with the evidence above. Never resends input.
  const until = async (label, fn, arg, timeout = 30000) => {
    try { await page.waitForFunction(fn, { timeout, polling: 'raf' }, arg); }
    catch { throw new Error(`timed out waiting for ${label}: ${JSON.stringify(await evidence())}`); }
  };
  // An object that is not there fails with what the page shows.
  const at = async (oid) => {
    const p = await find(oid);
    if (p) return p;
    throw new Error(`object "${oid}" is not in the game: ${JSON.stringify(await evidence())}`);
  };
  // n committed simulation frames (the recorder's own step count), not wall-clock time: a slow runner waits longer.
  const frames = async (n) => {
    const f0 = await page.evaluate(() => window.__bazisazRecorder.status().frame);
    await until(`${n} committed frames after frame ${f0}`, (f) => window.__bazisazRecorder.status().frame >= f, f0 + n);
  };
  // A resize is settled once the recorder has committed a viewport input for the new CSS size (the refit the game uses).
  const resize = async (width, height) => {
    await page.setViewport({ width, height, deviceScaleFactor: 1, hasTouch: true });
    await until(`a recorded viewport of ${width}x${height}`, ([w, h]) => {
      const v = window.__bazisazRecording.inputs.filter((e) => e.type === 'viewport').at(-1);
      return Boolean(v) && v.css.width === w && v.css.height === h;
    }, [width, height]);
  };
  // The scene has become `id` and, if given, object `oid` exists in it.
  const scene = (id, oid = null) => until(`scene "${id}"${oid ? ` with object "${oid}"` : ''}`, ([id, oid]) =>
    window.__game?.scene?.id === id && (!oid || window.__game.entities.some((e) => e.alive && e.def.id === oid)), [id, oid]);
  const cdp = await page.createCDPSession();
  await drive(page, { at, cdp, frames, button, resize, scene });
  await (await page.$('[data-bazisaz-recorder] button')).click();
  await button('Stop recording');
  const rec = await page.evaluate(() => JSON.parse(JSON.stringify(window.__bazisazRecording)));
  await ctx.close();
  return rec;
}

const trans = transitionFixture();
let transRec = null;
await check('input/transition session: two fingers, a cancelled touch, a screen resize, victory, retry and a saved value are recorded', async () => {
  transRec = await recordDriven(trans, async (page, { at, cdp, frames, button, resize, scene }) => {
    await frames(20);
    const a = await at('padA'), b = await at('padB');
    // Two fingers at once, moving together, lifted together.
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x, y: a.y, id: 1 }, { x: b.x, y: b.y, id: 2 }] });
    for (let i = 1; i <= 5; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + i * 6, y: a.y - i * 5, id: 1 }, { x: b.x - i * 6, y: b.y - i * 5, id: 2 }] }); await frames(2); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await frames(10);
    // A touch the system cancels.
    const a2 = await at('padA');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a2.x, y: a2.y, id: 3 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a2.x + 20, y: a2.y, id: 3 }] });
    await frames(3);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await frames(10);
    // The screen changes shape (a browser bar appears), then back.
    // Each input is sent once; the test then waits (bounded) for its committed result, and fails with evidence otherwise.
    await resize(390, 720);
    await frames(20);
    await resize(390, 844);
    await frames(20);
    // Victory, then retry, then victory again (a new run of the first scene).
    await scene('s', 'win');
    const w = await at('win'); await page.touchscreen.tap(w.x, w.y); await scene('end', 'again'); await frames(20);
    const again = await at('again'); await page.touchscreen.tap(again.x, again.y); await scene('s', 'win'); await frames(40);
    const w2 = await at('win'); await page.touchscreen.tap(w2.x, w2.y); await scene('end', 'again'); await frames(20);
    await (await page.$('[data-bazisaz-recorder] button')).click();
    await button('Fun moment!');
  }, { storage: { 'save:com.example.m3cinput:best': '7' } });
  writeFileSync(resolve(out, 'transition-recording.json'), JSON.stringify(transRec));
  assert.equal(validateRecording(transRec).ok, true, JSON.stringify(validateRecording(transRec).errors));
  const downs = transRec.inputs.filter((e) => e.type === 'pointerDown');
  assert.ok(new Set(downs.map((e) => e.pointerId)).size >= 2, 'two fingers');
  assert.ok(transRec.inputs.some((e) => e.type === 'pointerCancel'), 'a cancelled touch');
  assert.ok(transRec.inputs.filter((e) => e.type === 'viewport').length >= 2, 'resize recorded');
  assert.deepEqual(transRec.storage.entries, { 'save:com.example.m3cinput:best': '7' });
  assert.ok(transRec.scenes.some((x) => x.scene === 'end') && transRec.scenes.filter((x) => x.scene === 's').length >= 2, JSON.stringify(transRec.scenes));
  assert.equal(transRec.marks[0]?.type, 'enjoyable');
});

await check('input/transition session replays three times with every checkpoint matched', async () => {
  for (let i = 0; i < 3; i++) {
    const r = await replayRecording({ recording: transRec, project: trans, playerHash, openPlayer });
    assert.equal(r.status, 'matched', JSON.stringify({ status: r.status, reason: r.reason, divergence: r.divergence, finalHash: r.finalHash }));
    results.push(r);
  }
});

await check('replaying without the recorded saved value is caught (initial storage is part of identity)', async () => {
  const bad = structuredClone(transRec);
  bad.storage.entries = { 'save:com.example.m3cinput:best': '999' };
  const r = await replayRecording({ recording: bad, project: trans, playerHash, openPlayer });
  assert.notEqual(r.status, 'matched');
});

await check('a recording whose screen cannot be reproduced is incompatible, not replayed into wrong taps', async () => {
  const bad = structuredClone(transRec);
  bad.viewport.view = { width: bad.viewport.view.width, height: bad.viewport.view.height + 100 };
  const r = await replayRecording({ recording: bad, project: trans, playerHash, openPlayer });
  assert.equal(r.status, 'incompatible');
  assert.match(r.reason, /view pixels/);
});

await check('hostile and malformed files are rejected safely', async () => {
  const cases = {
    notJson: '{"format":',
    proto: JSON.stringify({ ...rec, __proto__: null }).replace('"format"', '"__proto__":{"polluted":1},"format"'),
    deep: JSON.stringify({ ...rec, keyframes: [{ frame: 60, hash: rec.checks.hashes[0], state: JSON.parse('['.repeat(20) + ']'.repeat(20)) }] }),
    huge: 'x'.repeat(RECORDING_LIMITS.importBytes + 1),
    badPointer: JSON.stringify({ ...rec, inputs: [{ frame: 0, type: 'pointerDown', pointerId: 99, x: 1, y: 1 }] }),
    nan: JSON.stringify(rec).replace(`"seed":${rec.settings.seed}`, '"seed":1e999'),
    order: JSON.stringify({ ...rec, inputs: [{ frame: 5, type: 'keyDown', code: 'Space' }, { frame: 2, type: 'keyUp', code: 'Space' }] }),
    script: JSON.stringify({ ...rec, inputs: [{ frame: 0, type: 'eval', code: 'alert(1)' }] }),
    longNote: JSON.stringify({ ...rec, marks: [{ ...rec.marks[0], note: 'n'.repeat(500) }] }),
    foreignStorage: JSON.stringify({ ...rec, storage: { policy: 'snapshot', complete: true, entries: { 'other-site-token': 'x' } } }),
    unknownField: JSON.stringify({ ...rec, url: 'https://example.com' }),
  };
  for (const [name, text] of Object.entries(cases)) {
    const v = validateRecording(text);
    assert.equal(v.ok, false, `${name} accepted`);
    assert.ok(v.errors.length >= 1);
  }
  assert.equal({}.polluted, undefined, 'no prototype pollution');
});

writeFileSync(resolve(out, 'replay-results.json'), JSON.stringify({ recording: { frames: rec.end.frame, inputs: rec.inputs.length, marks: rec.marks.length, checks: rec.checks.hashes.length, bytes: JSON.stringify(rec).length, taps: session.taps, drags: session.drags }, replays: results.map((r) => ({ status: r.status, frames: r.frames, wallSeconds: r.wallSeconds, checkpoints: r.checkpoints })) }, null, 2));
await browser.close();

// The official MCP tools on the same files: an agent replays, inspects a mark and proposes a regression with
// names in the games folder only; a recording-enabled export carries the recorder and a normal export does not.
await check('mcp/replay, inspect, propose, export', async () => {
  const games = resolve(out, 'mcp-games');
  rmSync(games, { recursive: true, force: true });
  mkdirSync(games, { recursive: true });
  writeFileSync(resolve(games, 'fixture.json'), JSON.stringify(fixture));
  writeFileSync(resolve(games, 'session.recording.json'), JSON.stringify(rec));
  const transport = new StdioClientTransport({ command: process.execPath, args: [resolve(root, 'server/mcp.mjs'), '--games', games], env: process.env, stderr: 'pipe' });
  const client = new Client({ name: 'm3c-smoke', version: '1.0.0' });
  await client.connect(transport);
  const call = async (name, args = {}) => { const r = await client.callTool({ name, arguments: args }, undefined, { timeout: 5 * 60 * 1000 }); return { ok: !r.isError, text: r.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n') }; };
  try {
    assert.ok((await call('open_game', { name: 'fixture' })).ok);
    const replay = await call('replay_recording', { recording: 'session' });
    assert.ok(replay.ok, replay.text);
    const r = JSON.parse(replay.text);
    assert.equal(r.status, 'matched', replay.text.slice(0, 400));
    assert.equal(r.actualStates, undefined, 'no bulk states in the answer');
    const list = JSON.parse((await call('inspect_recording', { recording: 'session' })).text);
    assert.equal(list.marks.length, rec.marks.length);
    const inspected = await call('inspect_recording', { recording: 'session', mark: rec.marks[0].id, window: 60 });
    assert.ok(inspected.ok, inspected.text);
    assert.equal(JSON.parse(inspected.text).sameAsRecorded, true);
    const proposed = await call('propose_regression', { recording: 'session', mark: rec.marks[0].id, name: 'tap-mark', assertions: [{ path: 'scene', op: '==', value: 's' }], expected: 'the game stays in its scene' });
    assert.ok(proposed.ok, proposed.text);
    assert.equal(JSON.parse(proposed.text).run.status, 'passed');
    const fixtureFile = JSON.parse(readFileSync(resolve(games, 'tap-mark.regression.json'), 'utf8'));
    assert.equal(fixtureFile.status, 'proposed', 'only a person promotes a proposal');
    for (const bad of ['../outside', '/etc/passwd', 'missing']) assert.equal((await call('replay_recording', { recording: bad })).ok, false, `${bad} accepted`);
    writeFileSync(resolve(games, 'hostile.recording.json'), JSON.stringify({ ...rec, inputs: [{ frame: 0, type: 'eval', code: 'alert(1)' }] }));
    assert.equal((await call('replay_recording', { recording: 'hostile' })).ok, false);
    assert.equal((await call('propose_regression', { recording: 'session', name: 'evil', assertions: [{ path: 'constructor.prototype', op: '==', value: 1 }] })).ok, false);
    const index = (zipName) => execFileSync('unzip', ['-p', resolve(games, zipName), 'index.html'], { maxBuffer: 64 << 20 }).toString();
    assert.ok((await call('export_web')).ok);
    assert.ok((await call('export_web', { recording: true })).ok);
    const zips = (await import('node:fs')).readdirSync(games).filter((f) => f.endsWith('.zip'));
    const normal = zips.find((f) => !f.includes('-recording')), recording = zips.find((f) => f.includes('-recording'));
    assert.ok(normal && recording, zips.join(','));
    assert.ok(!index(normal).includes('__BAZISAZ_RECORDER__=true'), 'a normal export never records');
    assert.ok(index(recording).includes('__BAZISAZ_RECORDER__=true'), 'the recording export carries the recorder flag');
  } finally { await client.close(); }
});
console.log(`M3C replay: ${passed} checks passed`);
