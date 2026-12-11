// M3.A-Final review findings through the official tools and a real browser decoder (the arithmetic and test-double
// halves are in m3-final-unit.smoke.mjs). Only two seed pictures are rasterized for the budget cases; the large
// projects are clones of them, so nothing is decoded or rasterized just to learn that a budget is exceeded.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { build } from 'vite';
import { Engine, blankGame } from './gametools.mjs';
import { launch, root } from './browser.mjs';

const art = (w, h, fill = '#336699') => ({ width: w, height: h, shapes: [{ kind: 'rect', x: 0, y: 0, width: w, height: h, fill }] });
const entry = (id, w, h, fill) => ({ id, art: art(w, h, fill), author: 'Test', license: 'LicenseRef-Project-Owner' });
const budget = (problems) => problems.filter((p) => /Original-art/.test(String(p)));
const dir = mkdtempSync(resolve(tmpdir(), 'm3-final-'));
const engine = new Engine();
try {
  const blank = blankGame('Budget'); blank.sound = false;
  const seed = async (w, h) => { const r = await engine.agent('authorArtPack', blank, { assets: [entry('seed', w, h)] }); assert(!r.error, r.error); return r.project.assets.seed; };
  const tiny = await seed(1, 1), big = await seed(1024, 1024);
  const clones = (n, asset, prefix = 'a') => { const p = structuredClone(blank); for (let i = 0; i < n; i++) p.assets[`${prefix}${i}`] = structuredClone(asset); return p; };

  // Directly written projects: at the count limit everything works; one over, check, restricted provenance and the
  // official exporter all refuse with the observed total, the maximum and the repair.
  const at = clones(128, tiny), past = clones(129, tiny);
  assert.equal((await engine.agent('check', at)).problems.length, 0);
  assert((await engine.agent('provenance', at)).every((o) => o.origin === 'authored'));
  assert((await engine.agent('web', at)).base64?.length > 1000);
  assert.deepEqual(budget((await engine.agent('check', past)).problems), ['assets: Original-art asset count 129 exceeds the project maximum 128. Fix: Reuse one original asset in several places, replace or remove unused vector-v1 assets, or author smaller art; stock and imported images do not count.']);
  const refusedOrigins = await engine.agent('provenance', past);
  assert(refusedOrigins.every((o) => o.origin === 'foreign' && /^Not verified: Original-art asset count 129/.test(o.note)));
  assert.match((await engine.agent('web', past)).error, /Original-art asset count 129 exceeds the project maximum 128/);
  const pixelsAt = clones(16, big), pixelsPast = clones(17, big);
  assert.equal((await engine.agent('check', pixelsAt)).problems.length, 0);
  assert.match(budget((await engine.agent('check', pixelsPast)).problems)[0], /declared pixels 17825792 exceed the project maximum 16777216/);
  assert.match((await engine.agent('web', pixelsPast)).error, /declared pixels 17825792/);
  // Provenance of an over-budget project returns without re-rasterizing its 17 megapixel proofs.
  const started = Date.now(); assert((await engine.agent('provenance', pixelsPast)).every((o) => o.origin === 'foreign')); const refusalMs = Date.now() - started;
  console.log(`M3A-Final 1a: direct JSON at/over count and pixel budgets through check, restricted provenance (${refusalMs} ms, no re-raster) and the official exporter passed.`);

  // Several individually valid packs (each within its own 4M-pixel pack limit) reaching the project budget.
  let project = structuredClone(blank);
  for (let k = 0; k < 4; k++) { const r = await engine.agent('authorArtPack', project, { assets: [0, 1, 2, 3].map((i) => entry(`b${k * 4 + i}`, 1024, 1024, `#${k}0${i}0ff`)) }); assert(!r.error, r.error); project = r.project; }
  assert.equal((await engine.agent('check', project)).problems.length, 0);
  const fifth = await engine.agent('authorArtPack', project, { assets: [entry('one-more', 1, 1)] });
  assert.equal(fifth.errors[0].code, 'asset.project-limit'); assert.match(fifth.error, /declared pixels 16777217 exceed the project maximum 16777216/);
  // Replacement in a full project keeps the total; replacement with smaller art reduces it.
  const same = await engine.agent('authorArtPack', project, { replace: true, assets: [entry('b0', 1024, 1024, '#ffffff')] }); assert(!same.error, same.error);
  const smaller = await engine.agent('authorArtPack', project, { replace: true, assets: [entry('b0', 1, 1)] }); assert(!smaller.error, smaller.error);
  assert.equal((await engine.agent('check', smaller.project)).problems.length, 0);
  // An over-budget project can be repaired only by replacements that bring it back under.
  const notEnough = await engine.agent('authorArtPack', pixelsPast, { replace: true, assets: [entry('a0', 1, 1)] });
  assert.match(notEnough.error, /declared pixels 16777217/);
  const repaired = await engine.agent('authorArtPack', pixelsPast, { replace: true, assets: [entry('a0', 1, 1), entry('a1', 1, 1)] }); assert(!repaired.error, repaired.error);
  assert.equal((await engine.agent('check', repaired.project)).problems.length, 0);
  // A malformed existing proof is named by check and blocks authoring until repaired.
  const broken = clones(2, tiny); broken.assets.a1.provenance.art.width = 'wide';
  assert((await engine.agent('check', broken)).problems.some((p) => /assets\.a1\.provenance/.test(p)));
  assert.match((await engine.agent('authorArtPack', broken, { assets: [entry('n', 1, 1)] })).error, /Repair invalid existing original-art proof first/);
  // Existing games (stock pictures, imports and the accepted original-art game) are untouched by the budget.
  for (const name of ['m3a-pulse-harbor.json', 'night-survivors.json', 'star-catch.json']) {
    const game = JSON.parse(readFileSync(resolve(root, 'examples', name), 'utf8'));
    assert.deepEqual((await engine.agent('check', game)).problems, [], name);
  }
  console.log('M3A-Final 1b: combined packs, replacement (equal, reducing, insufficient, repairing), malformed proofs and existing examples passed.');

  // Restricted CLI and MCP on the same directly written projects.
  writeFileSync(resolve(dir, 'at.json'), JSON.stringify(at)); writeFileSync(resolve(dir, 'past.json'), JSON.stringify(past));
  const cli = (file) => spawnSync(process.execPath, ['scripts/game.mjs', 'check', resolve(dir, file), '--restricted'], { cwd: root, encoding: 'utf8', timeout: 600000 });
  let r = cli('at.json'); assert.equal(r.status, 0, r.stdout + r.stderr);
  r = cli('past.json'); assert.equal(r.status, 1); assert.match(r.stdout, /Original-art asset count 129 exceeds the project maximum 128/);
  const transport = new StdioClientTransport({ command: process.execPath, args: [resolve(root, 'server/mcp.mjs'), '--games', dir], stderr: 'pipe' });
  const client = new Client({ name: 'm3-final-test', version: '1' }); await client.connect(transport);
  try {
    const call = (name, args = {}) => client.callTool({ name, arguments: args }, undefined, { timeout: 600000 });
    assert(!(await call('open_game', { name: 'past' })).isError);
    const checked = await call('check_game'); assert(checked.isError); assert.match(JSON.stringify(checked), /Original-art asset count 129/);
    const exported = await call('export_web'); assert(exported.isError); assert.match(JSON.stringify(exported), /Original-art asset count 129/);
    assert(!(await call('open_game', { name: 'at' })).isError);
    assert(!(await call('check_game')).isError);
  } finally { await client.close(); await transport.close(); }
  console.log('M3A-Final 1c: restricted CLI and restricted MCP check/export refuse over budget and accept at budget.');

  // ── 2. The real Chromium decoder ──
  // A GIF whose logical-screen header says 16×16 but whose frame is larger: Chromium decodes the frame's size.
  const gif = (sw, sh, fw, fh, frames = 1) => {
    const u16 = (v) => [v & 255, v >> 8], b = [...Buffer.from('GIF89a'), ...u16(sw), ...u16(sh), 0x80, 0, 0, 0, 0, 0, 255, 255, 255];
    for (let f = 0; f < frames; f++) {
      b.push(0x2c, 0, 0, 0, 0, ...u16(fw), ...u16(fh), 0, 2);
      const data = []; let acc = 0, n = 0; const put = (c) => { acc |= c << n; n += 3; while (n >= 8) { data.push(acc & 255); acc >>= 8; n -= 8; } };
      for (let i = 0; i < fw * fh; i++) { if (i % 2 === 0) put(4); put(f % 2); } put(5); if (n) data.push(acc & 255);
      for (let i = 0; i < data.length; i += 255) { const c = data.slice(i, i + 255); b.push(c.length, ...c); } b.push(0);
    }
    b.push(0x3b); return Buffer.from(b).toString('base64');
  };
  const bundle = await build({ root, logLevel: 'silent', configFile: false, build: { write: false, minify: false, lib: { entry: resolve(root, 'src/editor/images.ts'), name: 'Images', formats: ['iife'] } } });
  const code = (Array.isArray(bundle) ? bundle[0] : bundle).output[0].code;
  const server = createServer((q, s) => s.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><title>decode</title>'));
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await launch();
  try {
    const page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.addScriptTag({ content: code });
    const cases = { small: gif(16, 16, 16, 16), wide: gif(16, 16, 5000, 10), many: gif(16, 16, 2100, 2100), disagree: gif(16, 16, 40, 40), animated: gif(16, 16, 16, 16, 3) };
    const results = await page.evaluate(async (cases) => {
      const create = window.createImageBitmap; let opened = 0, closed = 0;
      window.createImageBitmap = async (...a) => { const bm = await create(...a); opened++; const c = bm.close.bind(bm); bm.close = () => { closed++; c(); }; return bm; };
      const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
      const canvasFile = async (type, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#c33'; g.fillRect(0, 0, w, h); return new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, type, 0.9))).arrayBuffer()); };
      const jpeg = await canvasFile('image/jpeg', 40, 20);
      // The same JPEG with an EXIF orientation of 6 (rotate 90°): the decoder swaps the sides the header gives.
      const exif = [0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, 73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 0x12, 0x01, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0];
      const rotated = new Uint8Array([0xff, 0xd8, ...exif, ...jpeg.subarray(2)]);
      const bmp = new Uint8Array(70), v = new DataView(bmp.buffer); bmp.set([66, 77]); v.setUint32(2, 70, true); v.setUint32(10, 54, true); v.setUint32(14, 40, true); v.setInt32(18, 2, true); v.setInt32(22, 2, true); v.setUint16(26, 1, true); v.setUint16(28, 32, true); bmp.fill(200, 54);
      const corrupt = (await canvasFile('image/png', 8, 8)).slice(0, 40);
      const files = { png: [await canvasFile('image/png', 30, 12), 'image/png'], jpeg: [jpeg, 'image/jpeg'], rotated: [rotated, 'image/jpeg'], webp: [await canvasFile('image/webp', 24, 10), 'image/webp'], bmp: [bmp, 'image/bmp'], corrupt: [corrupt, 'image/png'],
        ...Object.fromEntries(Object.entries(cases).map(([k, s]) => [`gif-${k}`, [bytes(s), 'image/gif']])) };
      const out = {};
      for (const [name, [data, type]] of Object.entries(files)) {
        opened = closed = 0;
        try { const img = await Images.readImage(new File([data], name, { type }), 4096); out[name] = { ok: true, size: [img.width, img.height], opened, closed }; }
        catch (e) { out[name] = { ok: false, error: String(e.message ?? e), opened, closed }; }
      }
      window.createImageBitmap = create; return out;
    }, cases);
    for (const [name, r] of Object.entries(results)) assert.equal(r.closed, r.opened, `${name}: every bitmap closed (${JSON.stringify(r)})`);
    assert.deepEqual(results.png.size, [30, 12]); assert.deepEqual(results.jpeg.size, [40, 20]); assert.deepEqual(results.webp.size, [24, 10]); assert.deepEqual(results.bmp.size, [2, 2]); assert.deepEqual(results['gif-small'].size, [16, 16]);
    assert(results.rotated.ok, JSON.stringify(results.rotated)); // header 40×20, decoded 20×40 (or 40×20 where orientation is ignored)
    assert.deepEqual(results['gif-animated'].size, [16, 16], 'an animated GIF is flattened to one still frame');
    assert.match(results['gif-wide'].error, /Decoded image 5000x16 exceeds/); assert.equal(results['gif-wide'].opened, 1);
    assert.match(results['gif-many'].error, /Decoded image 2100x2100 exceeds/);
    assert.match(results['gif-disagree'].error, /Header says 16x16 but the decoder produced 40x40/);
    assert(!results.corrupt.ok); assert.equal(results.corrupt.opened, 0, 'a decoder failure creates no bitmap');
    console.log(`M3A-Final 2a: real Chromium readImage: PNG/JPEG/EXIF-JPEG/WebP/BMP/GIF accepted, animated GIF flattened, GIF header 16x16 decoding to 5000x16 / 2100x2100 / 40x40 refused after decode, decode failure, every bitmap closed (EXIF-JPEG decoded ${results.rotated.size.join('x')}).`);

    // Atlas sheets and Tiled tilesets through the editor's own import: the same GIF is refused after decoding.
    const editor = await engine.editor();
    const imports = await editor.evaluate(async ({ wide, small }) => {
      const { project, sceneId } = window.__editor.getState();
      const atlas = JSON.stringify({ frames: { 'a 0': { frame: { x: 0, y: 0, w: 8, h: 8 }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: 8, h: 8 }, sourceSize: { w: 8, h: 8 }, duration: 100 } }, meta: {} });
      const tmj = JSON.stringify({ type: 'map', width: 1, height: 1, tilewidth: 8, tileheight: 8, infinite: false, orientation: 'orthogonal', tilesets: [{ firstgid: 1, name: 't', image: 't.gif', imagewidth: 16, imageheight: 16, columns: 2, tilewidth: 8, tileheight: 8, margin: 0, spacing: 0, tilecount: 4 }], layers: [{ type: 'tilelayer', name: 'l', width: 1, height: 1, visible: true, data: [1] }] });
      const run = async (f) => { try { await f(); return 'ok'; } catch (e) { return String(e.message ?? e); } };
      const src = (s) => `data:image/gif;base64,${s}`;
      return { atlasOk: await run(() => window.__editor.agent.importAtlas(project, src(small), atlas, 'ok')), atlasWide: await run(() => window.__editor.agent.importAtlas(project, src(wide), atlas, 'bad')),
        tiledOk: await run(() => window.__editor.agent.importTiled(project, sceneId, tmj, { 't.gif': src(small) })), tiledWide: await run(() => window.__editor.agent.importTiled(project, sceneId, tmj, { 't.gif': src(wide) })) };
    }, { wide: cases.wide, small: cases.small });
    assert.equal(imports.atlasOk, 'ok'); assert.equal(imports.tiledOk, 'ok');
    assert.match(imports.atlasWide, /Decoded image 5000x16 exceeds/); assert.match(imports.tiledWide, /Decoded image 5000x16 exceeds/);
    console.log('M3A-Final 2b: atlas sheet and Tiled tileset decoded larger than their headers are refused; matching ones import.');
  } finally { await browser.close(); server.close(); }
} finally { await engine.close(); }
