// Web export (item 7 of the 2026-11-27 roadmap): the editor's «ساختن فایل zip برای وب» saves a .zip; it is
// opened here as itch.io or any web server would: unpacked into a folder, served over http, and played in Chrome.
// Run `npm run build` first.
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32 } from 'node:zlib';
import { check, finish, launch, openPage, root, shots, sleep, until } from './lib.mjs';

/** The files in a .zip, read by hand (a stored zip, as the editor makes), each checked against its CRC. */
function unzip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  if (view.getUint32(end, true) !== 0x06054b50) throw new Error('no end of zip');
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const files = [];
  for (let i = 0; i < count; i++) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error('bad zip entry');
    const method = view.getUint16(at + 10, true);
    const crc = view.getUint32(at + 16, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const extra = view.getUint16(at + 30, true);
    const comment = view.getUint16(at + 32, true);
    const offset = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    const start = offset + 30 + view.getUint16(offset + 26, true) + view.getUint16(offset + 28, true);
    const data = bytes.subarray(start, start + size);
    files.push({ name, method, data, crcOk: crc32(data) === crc });
    at += 46 + nameLength + extra + comment;
  }
  return files;
}

const browser = await launch();
const work = mkdtempSync(join(tmpdir(), 'bazisaz-web-'));
const downloads = join(work, 'downloads');
mkdirSync(downloads);

// ── A game to export: the runner example, renamed, with a text that could end a script early ─────────
const { page: player } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href);
await until(player, () => window.__project);
const project = await player.evaluate(() => window.__project);
await player.close();
project.meta.name = 'Sky Runner!';
const tricky = 'Score </script><b> “quoted”   done';
project.textVariables = [...(project.textVariables ?? []), { name: 'note', initial: tricky, saved: false }];

// ── In the editor: open the dialog and save the web export ─────────────────────────────────────────
const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist-editor/editor.html')).href, { viewport: { width: 1500, height: 950 } });
await until(page, () => window.__editor && window.__game, null, 20000);
await page.evaluate((p) => window.__editor.open(p), project);
await sleep(300);
const cdp = await page.createCDPSession();
await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
await page.click('[data-open-export]');
await page.waitForSelector('[data-save-web]');
check('the export dialog offers the web export next to Android', (await page.$eval('.modal', (m) => m.textContent)).includes('اندروید'));
await page.screenshot({ path: join(shots, 'web-export-dialog.png') });
await page.click('[data-save-web]');
let saved = [];
for (let i = 0; i < 100 && !saved.some((f) => f.endsWith('.zip')); i++) {
  await sleep(100);
  saved = readdirSync(downloads);
}
const zipName = saved.find((f) => f.endsWith('.zip'));
check('a .zip is saved, named after the game', zipName === 'sky-runner-web.zip', String(saved));
check('the dialog says it was saved and how to upload it to itch.io', (await page.$eval('.modal', (m) => m.textContent)).includes('itch.io'));
check('the editor logged no errors', errors.length === 0, errors.join(' | '));
await page.close();

// ── Unpacked into a folder and served over http, as on itch.io ─────────────────────────────────────
const files = zipName ? unzip(readFileSync(join(downloads, zipName))) : [];
if (zipName) writeFileSync(join(shots, zipName), readFileSync(join(downloads, zipName)));
check('the zip holds an index.html, whole and unbroken', files.length === 1 && files[0].name === 'index.html' && files[0].crcOk, files.map((f) => f.name).join());
const site = join(work, 'site');
mkdirSync(site);
for (const f of files) writeFileSync(join(site, f.name), f.data);
const html = files[0] ? new TextDecoder().decode(files[0].data) : '';
check('nothing in it is fetched from elsewhere: no outside scripts or links', !/<script[^>]+src=|<link[^>]+href=["']?https?:/i.test(html));

const requests = [];
const server = createServer((req, res) => {
  requests.push(req.url);
  // No icon of its own, as on itch.io: answered with nothing rather than "not found", which Chrome logs as an error.
  if (req.url === '/favicon.ico') return res.writeHead(204).end();
  const path = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  try {
    const body = readFileSync(join(site, decodeURIComponent(path)));
    res.writeHead(200, { 'content-type': path.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

// The page is opened as a visitor would, with nothing handed to it (no project, the usual settings).
const visitor = await browser.newPage();
await visitor.setViewport({ width: 412, height: 915, deviceScaleFactor: 1 });
const visitorErrors = [];
visitor.on('pageerror', (e) => visitorErrors.push(String(e)));
visitor.on('console', (m) => m.type() === 'error' && visitorErrors.push(m.text()));
await visitor.goto(url);
const started = await until(visitor, () => window.__game && window.__game.getState().time > 0.3, null, 30000);
check('served from a web server, the game starts', Boolean(started));
const shown = await visitor.evaluate(() => ({ title: document.title, name: window.__project?.meta.name, note: window.__project?.textVariables?.find((v) => v.name === 'note')?.initial }));
check('it is the exported game, by its name', shown.title === 'Sky Runner!' && shown.name === 'Sky Runner!', JSON.stringify(shown));
check('texts with "</script>" and line separators survive the export', shown.note === tricky);
const before = await visitor.evaluate(() => window.__game.getState().scene);
// Tapped in the middle of the screen, again every few seconds, as a player would on a slow computer.
let played = false;
for (let i = 0; i < 8 && !played; i++) {
  await visitor.mouse.click(206, 457);
  played = await visitor.waitForFunction((s) => window.__game.getState().scene !== s, { timeout: 4000 }, before).then(() => true, () => false);
}
check('a tap plays it', Boolean(played), `from ${before}`);
await sleep(500);
await visitor.screenshot({ path: join(shots, 'web-export-game.png') });
check('only the page itself was asked of the server', requests.every((r) => r === '/' || r.startsWith('/index.html') || r === '/favicon.ico'), requests.join(' '));
check('the game logged no errors', visitorErrors.length === 0, visitorErrors.join(' | '));

server.close();
await browser.close();
rmSync(work, { recursive: true, force: true });
finish();
