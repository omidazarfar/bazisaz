// Export through the editor's official web exporter, then visit the actual unpacked bytes without project injection.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { Engine } from '../gametools.mjs';
import { launch, root } from '../browser.mjs';
import { sha256 } from '../playtest.mjs';

const out = resolve(root, 'test-output/phase-1a/release'); mkdirSync(out, { recursive: true });
const project = JSON.parse(readFileSync(resolve(root, 'benchmarks/needle-run/project.json')));
const engine = new Engine();
try {
  const made = await engine.agent('web', project);
  assert.ok(!made.error, made.error);
  const zip = Buffer.from(made.base64, 'base64');
  writeFileSync(resolve(out, 'needle-run-web.zip'), zip);
  // Official zip is stored/uncompressed. Check the first local member and exact exported HTML bytes.
  assert.equal(zip.readUInt32LE(0), 0x04034b50); assert.equal(zip.readUInt16LE(8), 0);
  const size = zip.readUInt32LE(18), nameLength = zip.readUInt16LE(26), extraLength = zip.readUInt16LE(28);
  assert.equal(zip.subarray(30, 30 + nameLength).toString(), 'index.html');
  const html = zip.subarray(30 + nameLength + extraLength, 30 + nameLength + extraLength + size);
  writeFileSync(resolve(out, 'index.html'), html);
  writeFileSync(resolve(out, 'project.json'), JSON.stringify(project, null, 2));
  const server = createServer((req, res) => {
    if (req.url === '/favicon.ico') return res.writeHead(204).end();
    if (req.url !== '/' && req.url !== '/index.html') return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await launch();
  const url = `http://127.0.0.1:${server.address().port}/`;
  try {
    const page = await browser.newPage(); await page.setViewport({ width: 960, height: 540 });
    const errors = [], outside = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      if (/^https?:/.test(req.url()) && !req.url().startsWith(url)) { outside.push(req.url()); void req.abort(); }
      else void req.continue();
    });
    await page.goto(url); await page.waitForFunction(() => window.__game?.getState().time > 0.4);
    assert.equal(await page.title(), project.meta.name);
    await page.mouse.click(480, 385);
    await page.waitForFunction(() => window.__game.getState().scene === 'crossing');
    await page.screenshot({ path: resolve(out, 'standalone-visitor.png') });
    assert.equal(outside.length, 0, JSON.stringify(outside)); assert.equal(errors.length, 0, JSON.stringify(errors));
    const result = { export: 'official editor agent.web → webPage/zip', verification: 'actual exported bytes, fresh browser page, no injected project or manual clock, external HTTP blocked; normal Play click starts crossing', projectRevision: sha256(JSON.stringify(project)), htmlSha256: sha256(html), zipSha256: sha256(zip), bytes: { html: html.length, zip: zip.length }, outsideRequests: outside, errors, testedAt: new Date().toISOString() };
    writeFileSync(resolve(out, 'verification.json'), JSON.stringify(result, null, 2)); console.log(JSON.stringify(result));
  } finally { await browser.close(); await new Promise((ok) => { server.close(ok); server.closeAllConnections(); }); }
} finally { await engine.close(); }
