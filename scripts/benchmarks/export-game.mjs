#!/usr/bin/env node
// Any game, exported through the editor's official web exporter and visited as a stranger would (generic successor
// of export-needle.mjs, which stays as it was for the published original).
//
//   node scripts/benchmarks/export-game.mjs <project.json> <out folder> [--press Enter --expect-scene level-1]
//
// Writes index.html (the exported page), <slug>-web.zip, project.json, visitor.png and verification.json (engine
// commit, player and editor hashes, export hashes, what was checked). Fails on a page error, a request that leaves
// the page, a clock that does not run, or (with --press/--expect-scene) a first input that does not start play.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { EDITOR, Engine, PLAYER } from '../gametools.mjs';
import { launch, root } from '../browser.mjs';
import { sha256 } from '../playtest.mjs';

const [file, outArg, ...rest] = process.argv.slice(2);
if (!file || !outArg) {
  console.error('usage: node scripts/benchmarks/export-game.mjs <project.json> <out folder> [--press <KeyboardEvent code> --expect-scene <id>]');
  process.exit(1);
}
const flag = (name) => (rest.includes(`--${name}`) ? rest[rest.indexOf(`--${name}`) + 1] : undefined);
const project = JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8'));
const out = resolve(process.cwd(), outArg);
mkdirSync(out, { recursive: true });
const slug = basename(out) || basename(dirname(resolve(file)));
let engineCommit = null;
try { engineCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(); } catch { /* not a checkout */ }

const engine = new Engine();
try {
  const made = await engine.agent('web', project);
  assert.ok(!made.error, made.error);
  const zip = Buffer.from(made.base64, 'base64');
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  assert.equal(zip.readUInt16LE(8), 0, 'the official zip stores files uncompressed');
  const size = zip.readUInt32LE(18), nameLength = zip.readUInt16LE(26), extraLength = zip.readUInt16LE(28);
  assert.equal(zip.subarray(30, 30 + nameLength).toString(), 'index.html');
  const html = zip.subarray(30 + nameLength + extraLength, 30 + nameLength + extraLength + size);
  writeFileSync(resolve(out, `${slug}-web.zip`), zip);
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
    const page = await browser.newPage();
    await page.setViewport({ width: project.meta.width, height: project.meta.height });
    const errors = [], outside = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      if (/^https?:/.test(req.url()) && !req.url().startsWith(url)) { outside.push(req.url()); void req.abort(); }
      else void req.continue();
    });
    await page.goto(url);
    await page.waitForFunction(() => window.__game?.getState().time > 0.5, { timeout: 60000 });
    assert.equal(await page.title(), project.meta.name);
    const checks = ['loads from its own bytes', 'title is the game name', 'the clock runs'];
    const press = flag('press'), expect = flag('expect-scene');
    if (press) {
      await page.keyboard.press(press === 'Space' ? ' ' : press);
      if (expect) await page.waitForFunction((s) => window.__game.getState().scene === s, { timeout: 20000 }, expect);
      checks.push(`pressing ${press} ${expect ? `starts scene ${expect}` : 'is accepted'}`);
    }
    await new Promise((ok) => setTimeout(ok, 800));
    await page.screenshot({ path: resolve(out, 'visitor.png') });
    assert.equal(outside.length, 0, JSON.stringify(outside));
    assert.equal(errors.length, 0, JSON.stringify(errors));
    checks.push('no page errors', 'no request leaves the page');
    const result = {
      game: project.meta.name, slug,
      build: { engineCommit, playerSha256: sha256(readFileSync(PLAYER)), editorSha256: sha256(readFileSync(EDITOR)) },
      export: { htmlSha256: sha256(html), zipSha256: sha256(zip), bytes: { html: html.length, zip: zip.length }, projectSha256: sha256(JSON.stringify(project)) },
      verified: checks, errors, outsideRequests: outside, testedAt: new Date().toISOString(),
    };
    writeFileSync(resolve(out, 'verification.json'), JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result, null, 1));
  } finally {
    await browser.close();
    await new Promise((ok) => { server.close(ok); server.closeAllConnections(); });
  }
} finally {
  await engine.close();
}
