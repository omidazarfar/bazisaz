// M3.C-Final: the real recording player in Chromium. Its lifecycle (consent, stop, export, discard, retention,
// no overwrite, share outcomes, storage failure, a corrupt saved file, page closing) and its resource bounds
// (pending input queue, events, bytes, frames, committed-prefix termination, immutability, bounded stored state).
// Browser APIs a desktop test cannot really use are MOCKED in the page: navigator.share (ok / cancelled / failing),
// a full localStorage, confirm() and file downloads. These mocks check the recorder's decisions, not a real phone.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, openPage, root } from './browser.mjs';
import { encounterFixture } from './m3c-fixtures.mjs';
import { validateRecording, replayRecording, playerIdentity, validStoredState } from './recording.mjs';

const only = process.env.ONLY?.split(',');
const report = process.env.REPRO === '1';
let passed = 0;
const failures = [];
const check = async (name, fn) => {
  if (only && !only.some((o) => name.includes(o))) return;
  try { await fn(); passed++; console.log('PASS', name); } catch (e) {
    if (!report) throw Object.assign(e, { message: `${name}: ${e.message}` });
    failures.push({ name, message: e.message.split('\n')[0].slice(0, 300) });
    console.log('FAIL', name, '—', e.message.split('\n')[0].slice(0, 240));
  }
};

const browser = await launch();
const playerHtml = readFileSync(resolve(root, 'dist/index.html'), 'utf8');
const playerHash = playerIdentity(playerHtml);
const url = pathToFileURL(resolve(root, 'dist/index.html')).href;
const fixture = encounterFixture();
const KEY = `bazisaz-recording:${fixture.app.appId}`;
const utf8 = (s) => Buffer.byteLength(s);

/** The page's stand-ins: downloads are counted, not saved; share and storage behave as asked. */
function mocks(o) {
  window.__downloads = [];
  window.__revoked = 0;
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__downloads.push(this.download); return undefined; } return click.call(this); };
  const revoke = URL.revokeObjectURL;
  URL.revokeObjectURL = (u) => { window.__revoked++; return revoke.call(URL, u); };
  window.__shares = [];
  if (o.share) {
    Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 14; SM-S918B) Mobile', configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: () => o.share !== 'unsupported', configurable: true });
    Object.defineProperty(navigator, 'share', { value: () => { window.__shares.push(o.share); return o.share === 'ok' ? Promise.resolve() : Promise.reject(new DOMException('mock', o.share === 'cancel' ? 'AbortError' : 'NotAllowedError')); }, configurable: true });
  }
  if (o.quota) {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('bazisaz-recording:')) throw new DOMException('mock full', 'QuotaExceededError'); return set.call(this, k, v); };
  }
  if (o.limits) window.__BAZISAZ_RECORDER_LIMITS__ = o.limits;
  window.confirm = () => true;
}

async function open({ share = null, quota = false, limits = null, storage = null } = {}) {
  const ctx = await browser.createBrowserContext();
  const { page, pageErrors } = await openPage(ctx, url, { project: fixture, viewport: { width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true }, fill: true, recorder: true, freshStorage: true, storage, watermark: false, init: { fn: mocks, arg: { share, quota, limits } } });
  await page.evaluate((h) => (window.__BAZISAZ_BUILD__ = { playerHash: h, engine: 'smoke' }), playerHash);
  const texts = () => page.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.textContent));
  const has = (t) => page.evaluate((t) => [...document.querySelectorAll('button')].some((b) => b.textContent === t), t);
  const button = async (text) => {
    const h = await page.waitForFunction((t) => [...document.querySelectorAll('button')].find((b) => b.textContent === t), { timeout: 60000 }, text);
    await h.asElement().click();
  };
  const pill = async () => (await page.$('[data-bazisaz-recorder] > button'))?.click();
  const frames = (n) => new Promise((r) => setTimeout(r, n * 17));
  const center = () => page.evaluate(() => { const r = window.__game.app.canvas.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.4 }; });
  const tapGame = async () => { const c = await center(); await page.touchscreen.tap(c.x, c.y); };
  const rec = () => page.evaluate(() => (window.__bazisazRecording ? JSON.parse(JSON.stringify(window.__bazisazRecording)) : null));
  const status = () => page.evaluate(() => window.__bazisazRecorder?.status() ?? null);
  const kept = () => page.evaluate((k) => localStorage.getItem(k), KEY);
  const body = () => page.evaluate(() => document.body.innerText);
  const start = async () => { await button('Start recording'); await page.waitForFunction(() => window.__bazisazRecording && window.__game, { timeout: 120000 }); };
  const stop = async () => { await pill(); await button('Stop recording'); };
  return { ctx, page, pageErrors, texts, has, button, pill, frames, tapGame, rec, status, kept, body, start, stop, close: () => ctx.close() };
}
const openPlayer = async ({ project: proj, viewport, fill, storage, playOptions }) => {
  const ctx = await browser.createBrowserContext();
  try {
    const played = await openPage(ctx, url, { project: proj, viewport: { ...viewport, deviceScaleFactor: 1 }, fill, storage, playOptions, manual: true, freshStorage: true, watermark: false });
    await played.page.waitForFunction(() => window.__game, { timeout: 120000 });
    return { ...played, dispose: () => ctx.close() };
  } catch (e) { await ctx.close().catch(() => {}); throw e; }
};
const replay = (recording) => replayRecording({ recording, project: fixture, playerHash, openPlayer });

// ---------- Finding 3: lifecycle, retention, privacy ----------
let retained = null;
await check('F3 consent declined: nothing is recorded or kept, no recorder controls', async () => {
  const p = await open();
  await p.button('Play without recording');
  await p.page.waitForFunction(() => window.__game, { timeout: 120000 });
  await p.frames(20);
  assert.equal(await p.rec(), null);
  assert.equal(await p.kept(), null);
  assert.equal(await p.page.$('[data-bazisaz-recorder]'), null);
  await p.close();
});
await check('F3 start, stop, export: the stopped recording is kept and exported once as a download', async () => {
  const p = await open();
  await p.start();
  for (let i = 0; i < 3; i++) { await p.tapGame(); await p.frames(10); }
  await p.stop();
  assert.ok(await p.has('Export file'));
  const st = await p.status();
  assert.equal(st.state, 'stopped');
  assert.equal(st.retention, 'saved');
  assert.ok(/Kept on this phone/.test(await p.body()));
  await p.button('Export file');
  await p.frames(5);
  assert.equal((await p.page.evaluate(() => window.__downloads)).length, 1);
  retained = await p.kept();
  assert.equal(JSON.parse(retained).id, (await p.rec()).id);
  await p.close();
});
await check('F3 discard really discards: no saved copy, no export, no resave on page hide or close', async () => {
  const p = await open();
  await p.start();
  await p.tapGame(); await p.frames(30);
  await p.stop();
  await p.button('Discard');
  await p.frames(5);
  assert.equal(await p.kept(), null, 'saved copy removed');
  assert.equal(await p.rec(), null, 'payload released');
  assert.equal((await p.status()).state, 'discarded');
  await p.pill().catch(() => {});
  await p.frames(5);
  assert.equal(await p.has('Export file'), false, 'export offered after discard');
  await p.page.evaluate(() => { window.dispatchEvent(new Event('pagehide')); document.dispatchEvent(new Event('visibilitychange')); });
  await p.frames(5);
  assert.equal(await p.kept(), null, 'resaved after discard');
  assert.equal((await p.page.evaluate(() => window.__downloads)).length, 0);
  await p.tapGame(); await p.frames(10);
  assert.ok(await p.page.evaluate(() => window.__game.time > 0), 'the game goes on');
  await p.close();
});
await check('F3 reopening after discard asks for consent afresh (nothing kept)', async () => {
  const p = await open();
  await p.page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'Start recording'), { timeout: 60000 });
  assert.equal(/Saved recording/.test(await p.body()), false);
  await p.close();
});
await check('F3 a kept recording is never silently overwritten: keeping it plays without recording', async () => {
  assert.ok(retained, 'needs the kept recording from the export check');
  const p = await open({ storage: { [KEY]: retained } });
  await p.page.waitForFunction(() => /Saved recording/.test(document.body.innerText), { timeout: 60000 });
  await p.button('Keep it, play without recording');
  await p.page.waitForFunction(() => window.__game, { timeout: 120000 });
  await p.frames(20);
  assert.equal(await p.has('Start recording'), false, 'asked to record over a kept recording');
  assert.equal(await p.rec(), null);
  assert.equal(await p.kept(), retained, 'the kept recording is unchanged');
  await p.close();
});
await check('F3 reopening a kept recording: export it, or discard it and record a new one', async () => {
  const p = await open({ storage: { [KEY]: retained } });
  await p.page.waitForFunction(() => /Saved recording/.test(document.body.innerText), { timeout: 60000 });
  await p.button('Export file');
  await p.frames(5);
  assert.equal((await p.page.evaluate(() => window.__downloads)).length, 1);
  await p.button('Discard');
  await p.start();
  await p.frames(20);
  await p.stop();
  assert.notEqual(JSON.parse(await p.kept()).id, JSON.parse(retained).id, 'the new recording replaced the discarded one');
  await p.close();
});
await check('F3 share sheet: cancelled → no download; failing → download fallback; shared → no download (mocked share)', async () => {
  for (const [mode, downloads] of [['cancel', 0], ['fail', 1], ['ok', 0], ['unsupported', 1]]) {
    const p = await open({ share: mode });
    await p.start();
    await p.frames(20);
    await p.stop();
    await p.button('Export file');
    await p.frames(10);
    assert.equal((await p.page.evaluate(() => window.__downloads)).length, downloads, `${mode}: downloads`);
    assert.equal((await p.page.evaluate(() => window.__shares)).length, mode === 'unsupported' ? 0 : 1, `${mode}: shares`);
    assert.equal((await p.status()).exported, mode !== 'cancel', `${mode}: exported`);
    await p.close();
  }
});
await check('F3 storage full: the UI never claims the recording is kept; the recording itself is not altered (mocked quota)', async () => {
  const p = await open({ quota: true });
  await p.start();
  await p.tapGame(); await p.frames(30);
  await p.stop();
  const st = await p.status();
  assert.equal(st.retention, 'not-saved');
  assert.equal(/Kept on this phone/.test(await p.body()), false);
  assert.ok(/not kept/i.test(await p.body()));
  const r = await p.rec();
  assert.deepEqual(r.unsupported, [], 'a storage failure is not a replay limitation');
  assert.equal(validateRecording(r).ok, true);
  await p.button('Export file');
  await p.frames(5);
  assert.equal((await p.page.evaluate(() => window.__downloads)).length, 1, 'still exportable from memory');
  await p.close();
});
await check('F3 a corrupt kept recording is removed and the player is told', async () => {
  const p = await open({ storage: { [KEY]: '{"format":"bazisaz-recording/1",' } });
  await p.page.waitForFunction(() => /could not be read/.test(document.body.innerText), { timeout: 60000 });
  await p.button('OK');
  await p.page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'Start recording'), { timeout: 60000 });
  assert.equal(await p.kept(), null);
  await p.close();
});
await check('F3/F4 closing the page keeps the committed prefix, marked incomplete (never a complete session)', async () => {
  const p = await open();
  await p.start();
  await p.tapGame(); await p.frames(30);
  await p.page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await p.frames(5);
  const r = JSON.parse(await p.kept());
  assert.equal(r.end.reason, 'page-closed');
  assert.equal(r.end.complete, false);
  assert.equal(validateRecording(r).ok, true, JSON.stringify(validateRecording(r).errors));
  await p.close();
});

// ---------- Finding 4: bounds and the committed prefix ----------
/** After the recording ends: still valid, every input before the end, exact size within the budget, and the
 *  committed prefix replays (incomplete, but every hash and the final state verified). */
async function verifyEnded(r, reason) {
  assert.equal(r.end.reason, reason, JSON.stringify(r.end));
  assert.equal(r.end.complete, false);
  const v = validateRecording(r);
  assert.equal(v.ok, true, JSON.stringify(v.errors));
  assert.ok(r.inputs.every((e) => e.frame < r.end.frame), 'an input at or after the end boundary');
  const out = await replay(r);
  assert.equal(out.status, 'incomplete', JSON.stringify({ status: out.status, reason: out.reason, divergence: out.divergence }));
  assert.equal(out.claim, 'verified-prefix');
  assert.equal(out.coverage.finalHash.match, true);
  assert.equal(out.coverage.checkpoints.compared, r.checks.hashes.length);
  return out;
}
await check('F4 the input-event limit ends recording at a frame boundary; the prefix replays', async () => {
  const p = await open({ limits: { events: 6 } });
  await p.start();
  for (let i = 0; i < 8 && !(await p.rec()).end; i++) { await p.tapGame(); await p.frames(8); }
  await p.frames(10);
  const r = await p.rec();
  assert.ok(r.inputs.length <= 6, `${r.inputs.length} inputs`);
  await verifyEnded(r, 'limit-events');
  await p.tapGame(); await p.frames(30);
  assert.deepEqual(await p.rec(), r, 'the recording changed after it ended');
  assert.equal(JSON.parse(await p.kept()).id, r.id);
  await p.close();
});
await check('F4 a burst beyond the pending-input bound ends recording before the burst (nothing silently dropped)', async () => {
  const p = await open({ limits: { pending: 4 } });
  await p.start();
  await p.frames(30);
  const cdp = await p.page.createCDPSession();
  const c = await p.page.evaluate(() => { const r = window.__game.app.canvas.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  // Six fingers in one touch event: six pointerdowns in one task, before the next step.
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: Array.from({ length: 6 }, (_, i) => ({ x: c.x + i * 30 - 75, y: c.y, id: i + 1 })) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.frames(20);
  const r = await p.rec();
  assert.equal(r.inputs.filter((e) => e.type === 'pointerDown').length, 0, 'part of the burst kept');
  await verifyEnded(r, 'limit-pending');
  assert.ok(await p.page.evaluate(() => window.__game.time > 0));
  await p.close();
});
await check('F4 the byte budget is real UTF-8 bytes (a long Persian note) and the file stays within it', async () => {
  const p = await open({ limits: { bytes: 9000 } });
  await p.start();
  const note = 'ض'.repeat(200);
  for (let i = 0; i < 12 && !(await p.rec()).end; i++) {
    await p.pill(); await p.page.type('[data-bazisaz-recorder] input', note); await p.button('Other');
    await p.frames(12);
  }
  await p.frames(80);
  const r = await p.rec();
  const st = await p.status();
  assert.ok(utf8(JSON.stringify(r)) <= 9000, `${utf8(JSON.stringify(r))} bytes`);
  assert.ok(st.bytes >= utf8(JSON.stringify(r)) && st.bytes - utf8(JSON.stringify(r)) < 64, `accounted ${st.bytes}, actual ${utf8(JSON.stringify(r))}`);
  assert.ok(r.marks.length >= 1);
  await verifyEnded(r, 'limit-bytes');
  await p.close();
});
await check('F4 the frame limit ends recording exactly at its frame', async () => {
  const p = await open({ limits: { frames: 120 } });
  await p.start();
  await p.tapGame();
  await p.page.waitForFunction(() => window.__bazisazRecording?.end, { timeout: 60000 });
  const r = await p.rec();
  assert.equal(r.end.frame, 120);
  await verifyEnded(r, 'limit-frames');
  await p.close();
});
await check('F4 stop with input still pending: the recording ends at the last committed boundary and replays fully', async () => {
  const p = await open();
  await p.start();
  await p.frames(40);
  const cdp = await p.page.createCDPSession();
  const c = await p.page.evaluate(() => { const r = window.__game.app.canvas.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c.x, y: c.y, id: 1 }] });
  await p.page.evaluate(() => window.dispatchEvent(new Event('pagehide'))); // closing while the touch waits for its step
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.frames(10);
  const r = JSON.parse(await p.kept());
  assert.ok(r.inputs.every((e) => e.frame < r.end.frame));
  await verifyEnded(r, 'page-closed');
  await p.close();
});
await check('F4 stored states are bounded (objects, variables, texts, values, long strings) and say what was cut; the hash is of the full state', async () => {
  const p = await open();
  await p.button('Play without recording');
  await p.page.waitForFunction(() => window.__game && window.__bazisazReplay, { timeout: 120000 });
  const out = await p.page.evaluate(() => {
    const api = window.__bazisazReplay;
    const big = { scene: 's', time: 1, rng: { state: 1, draws: 1 }, variables: Array.from({ length: 300 }, (_, i) => [`v${i}`, i]), text: [['t', 'x'.repeat(5000)], ...Array.from({ length: 80 }, (_, i) => [`t${i}`, 'y'])], camera: [0, 0],
      objects: Array.from({ length: 150 }, (_, i) => [i + 1, 'mob', 0, 0, 0, 0, 1, 1, 0, 1, 1, Array.from({ length: 100 }, (_, j) => [`k${j}`, j])]) };
    const small = { ...big, variables: big.variables.slice(0, 3), text: [['t', 'ok']], objects: big.objects.slice(0, 2).map((o) => [...o.slice(0, 11), [['k', 1]]]) };
    const cut = api.boundedState(big);
    return { cut, small: api.boundedState(small) === small, bigHash: api.stateHash(big), cutHash: api.stateHash(cut), chars: JSON.stringify(cut).length };
  });
  assert.equal(out.small, true, 'a state within bounds is kept as is');
  assert.equal(out.cut.objects.length, 96);
  assert.equal(out.cut.objectsOmitted, 54);
  assert.ok(out.cut.truncated.variables && out.cut.truncated.text && out.cut.truncated.values && out.cut.truncated.chars, JSON.stringify(out.cut.truncated));
  assert.equal(validStoredState(out.cut), null, validStoredState(out.cut));
  assert.notEqual(out.bigHash, out.cutHash);
  assert.ok(out.chars < 80000, `${out.chars} chars`);
  await p.close();
});

await browser.close();
if (report) console.log(JSON.stringify({ passed, failed: failures.length, failures }, null, 1));
console.log(`M3C-Final browser: ${passed} checks passed${failures.length ? `, ${failures.length} failed` : ''}`);
if (failures.length) process.exitCode = 1;
