// Shared helpers for the browser tests.
import { appendFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { launch, openPage, root, sleep, TIME_SCALE } from './browser.mjs';

export { launch, openPage, root, sleep, TIME_SCALE };
export { builtUrl } from './browser.mjs';
export const shots = resolve(root, 'test-output');
mkdirSync(shots, { recursive: true });

let failures = 0;
let passes = 0;
const skipped = [];
const failed = [];
export function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  if (ok) passes += 1;
  else {
    failures += 1;
    failed.push(name);
  }
}
/** A check that was not run here, and why (a missing tool, another platform): reported, never counted as passed. */
export function skip(name, reason) {
  console.log(`SKIP  ${name}  (${reason})`);
  skipped.push(`${name}: ${reason}`);
}
/** The tally of this suite: executed (passed + failed) and skipped, in the log and in a GitHub job summary. */
export function finish() {
  const suite = process.argv[1]?.split(/[\\/]/).pop() ?? 'suite';
  const line = `${suite}: ${passes + failures} executed, ${passes} passed, ${failures} failed, ${skipped.length} skipped`;
  console.log(failures === 0 ? `\nAll checks passed. ${line}` : `\n${failures} check(s) failed. ${line}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const lines = [`### ${failures ? '❌' : '✅'} ${line}`, ...failed.map((f) => `- FAIL ${f}`), ...skipped.map((s) => `- SKIP ${s}`), ''];
    try { appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n'); } catch { /* the summary is a convenience */ }
  }
  process.exit(failures === 0 ? 0 : 1);
}

export const gameState = (page) => page.evaluate(() => window.__game.getState());
export const entity = async (page, id) => (await gameState(page)).entities.find((e) => e.id === id);

/** Waits on the game's own clock or state, never wall-clock time: headless rendering runs slower than real time. */
export const until = (page, fn, arg, timeout = 60000) =>
  page.waitForFunction(fn, { timeout: timeout * TIME_SCALE }, arg).then(() => true, () => false);
export const untilTime = (page, seconds) =>
  until(page, (t) => window.__game.getState().time >= t, seconds);

/** Page coordinates of a point given in the game's design pixels. */
export async function toPage(page, x, y, size = [720, 1280]) {
  const r = await page.$eval('canvas', (c) => {
    const b = c.getBoundingClientRect();
    return { left: b.left, top: b.top, width: b.width, height: b.height };
  });
  return [r.left + (x / size[0]) * r.width, r.top + (y / size[1]) * r.height];
}
export async function clickGame(page, x, y) {
  await page.mouse.click(...(await toPage(page, x, y)));
  await sleep(80);
}

/** A 4x4 PNG of one colour, as a data: URL. */
export function solidPng(r, g, b) {
  return png(4, 4, () => [r, g, b, 255]);
}

/** A PNG of any size, each pixel's [r, g, b, a] given by `pixel(x, y)`, as a data: URL. */
export function png(width, height, pixel) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const rows = Array.from({ length: height }, (_, y) => Buffer.from([0, ...Array.from({ length: width }, (_, x) => pixel(x, y)).flat()]));
  const file = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${file.toString('base64')}`;
}

/** A tenth of a second of silence as a WAV data: URL. */
export function silentWav() {
  const samples = 800;
  const wav = Buffer.alloc(44 + samples, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + samples, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(samples, 40);
  return `data:audio/wav;base64,${wav.toString('base64')}`;
}
