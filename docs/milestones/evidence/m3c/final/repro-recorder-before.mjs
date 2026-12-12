// M3.C-Final: reproduction of the recorder findings (F3, F4) against the PRE-FIX recording player (dist built from
// src/player/recorder.ts at 6de92bd). Browser APIs are mocked in the page (share sheet, storage quota, downloads).
// Run from the engine root: CHROME_PATH=... node docs/milestones/evidence/m3c/final/repro-recorder-before.mjs
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, openPage, root } from '../../../../../scripts/browser.mjs';
import { encounterFixture } from '../../../../../scripts/m3c-fixtures.mjs';

const browser = await launch();
const url = pathToFileURL(resolve(root, 'dist/index.html')).href;
const fixture = encounterFixture();
const KEY = `bazisaz-recording:${fixture.app.appId}`;
function mocks(o) {
  window.__downloads = [];
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__downloads.push(this.download); return undefined; } return click.call(this); };
  window.__shares = [];
  if (o.share) {
    Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 14) Mobile', configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    Object.defineProperty(navigator, 'share', { value: () => { window.__shares.push(o.share); return Promise.reject(new DOMException('mock', 'AbortError')); }, configurable: true });
  }
  if (o.quota) { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('bazisaz-recording:')) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); }; }
  window.confirm = () => true;
}
async function open(o = {}, storage = null) {
  const ctx = await browser.createBrowserContext();
  const { page } = await openPage(ctx, url, { project: fixture, viewport: { width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true }, fill: true, recorder: true, freshStorage: true, storage, watermark: false, init: { fn: mocks, arg: o } });
  const button = async (t) => (await page.waitForFunction((t) => [...document.querySelectorAll('button')].find((b) => b.textContent === t), { timeout: 30000 }, t)).asElement().click();
  const pill = async () => (await page.$('[data-bazisaz-recorder] > button')).click();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const stopped = async () => { await button('Start recording'); await page.waitForFunction(() => window.__bazisazRecording, { timeout: 120000 }); await wait(800); await pill(); await button('Stop recording'); };
  return { ctx, page, button, pill, wait, stopped, kept: () => page.evaluate((k) => localStorage.getItem(k), KEY) };
}
const out = {};
{ // F3 discard
  const p = await open();
  await p.stopped();
  await p.button('Discard'); await p.wait(300);
  out.discard_savedCopyRemoved = (await p.kept()) === null;
  out.discard_payloadStillInPage = await p.page.evaluate(() => Boolean(window.__bazisazRecording));
  await p.pill(); await p.wait(200);
  out.discard_exportStillOffered = await p.page.evaluate(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'Export file'));
  if (out.discard_exportStillOffered) { await p.button('Export file'); await p.wait(300); }
  out.discard_downloadAfterDiscard = (await p.page.evaluate(() => window.__downloads)).length;
  out.discard_pillText = await p.page.evaluate(() => document.querySelector('[data-bazisaz-recorder] > button')?.textContent);
  await p.ctx.close();
}
let kept;
{ // retention + overwrite
  const p = await open();
  await p.stopped();
  kept = await p.kept();
  await p.ctx.close();
  const q = await open({}, { [KEY]: kept });
  await q.button('Keep & continue');
  await q.stopped();
  out.keep_thenRecord_overwritesKept = JSON.parse(await q.kept()).id !== JSON.parse(kept).id;
  await q.ctx.close();
}
{ // share cancel
  const p = await open({ share: 'cancel' });
  await p.stopped();
  await p.button('Export file'); await p.wait(500);
  out.shareCancelled_shares = (await p.page.evaluate(() => window.__shares)).length;
  out.shareCancelled_downloads = (await p.page.evaluate(() => window.__downloads)).length;
  await p.ctx.close();
}
{ // quota
  const p = await open({ quota: true });
  await p.stopped(); await p.wait(200);
  out.quota_panelText = await p.page.evaluate(() => document.body.innerText.match(/\d+ s,.*$/m)?.[0]);
  out.quota_unsupportedPolluted = await p.page.evaluate(() => window.__bazisazRecording.unsupported);
  await p.ctx.close();
}
{ // corrupt kept file
  const p = await open({}, { [KEY]: '{"format":' });
  await p.page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'Start recording'), { timeout: 60000 });
  out.corrupt_removedSilently = (await p.kept()) === null && !(await p.page.evaluate(() => /could not be read/.test(document.body.innerText)));
  await p.ctx.close();
}
{ // page close
  const p = await open();
  await p.button('Start recording'); await p.page.waitForFunction(() => window.__bazisazRecording, { timeout: 120000 }); await p.wait(500);
  await p.page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await p.wait(200);
  out.pageClosed_end = JSON.parse(await p.kept()).end;
  await p.ctx.close();
}
await browser.close();
console.log(JSON.stringify(out, null, 1));
