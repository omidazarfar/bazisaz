// Reproduce the cloud-agent workflow on a new temporary blank game. No existing game is opened or changed.
// Needs npm install, npm run build, and Chrome/Chromium. Set BAZISAZ_BROWSER_TRANSPORT=file to test legacy mode.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('./game.mjs', import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'bazisaz-cloud-smoke-'));
const transport = process.env.BAZISAZ_BROWSER_TRANSPORT ?? 'http';
const prefix = transport === 'http' ? 'http://127.0.0.1:' : 'file://';
function game(...args) {
  const r = spawnSync(process.execPath, [cli, ...args], { cwd: work, encoding: 'utf8', timeout: 600000, env: process.env });
  const out = (r.stdout ?? '') + (r.stderr ?? '');
  console.log(`\n> game ${args.join(' ')}\n${out.trim()}`);
  if (r.error) throw r.error;
  assert.equal(r.status, 0, out);
  return out;
}
try {
  assert.match(game('--help'), /preflight/);
  const readiness = game('preflight');
  assert.ok(readiness.includes('PASS editor: ' + prefix), readiness);
  assert.ok(readiness.includes('PASS player: ' + prefix), readiness);
  game('new', 'blank', 'blank.json');
  game('style', 'blank.json', 'minimal');
  assert.match(game('check', 'blank.json'), /It runs/);
  assert.match(game('run', 'blank.json', '--seconds', '0.2'), /End:/);
  game('shots', 'blank.json', '--seconds', '0.2', '--out', 'shots');
  assert.equal(readdirSync(join(work, 'shots')).filter((name) => name.endsWith('.png')).length, 2);
  console.log('\nCloud-agent blank-project smoke test passed.');
} finally {
  rmSync(work, { recursive: true, force: true });
}
