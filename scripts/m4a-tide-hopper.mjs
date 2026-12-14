// M4.A controlled comparison: builds the presentation-enhanced Tide Hopper from the frozen M3.F Bazisaz candidate using only
// the official presentation operations (CLI). Usage: node scripts/m4a-tide-hopper.mjs <out.json>
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { root } from './browser.mjs';
const out = process.argv[2]; if (!out) { console.error('usage: m4a-tide-hopper.mjs out.json'); process.exit(2); }
const dir = mkdtempSync(resolve(tmpdir(), 'th-'));
const original = JSON.parse(readFileSync(resolve(root, 'docs/milestones/evidence/m3f/raw/candidates/bazisaz.json'), 'utf8'));
const file = resolve(dir, 'g.json'); writeFileSync(file, JSON.stringify(original));
const ops = [];
const run = (cmd, req) => { const rq = resolve(dir, `r${ops.length}.json`); writeFileSync(rq, JSON.stringify(req)); const r = spawnSync(process.execPath, ['scripts/game.mjs', cmd, file, rq], { cwd: root, encoding: 'utf8', timeout: 600000 }); if (r.status !== 0) { console.error(r.stdout, r.stderr); process.exit(1); } ops.push({ cmd, requestBytes: JSON.stringify(req).length, responseBytes: r.stdout.length }); };
const base = { theme: 'candy-cartoon', palette: 'lagoon', seed: 3 };
const ids = (scene, prefix, from, n) => Array.from({ length: n }, (_, i) => ({ scene, id: `${prefix}${from + i}`, identity: 'ripple' }));
run('present', { ...base, audio: 'river-adventure', objects: [
  { scene: 'play', id: 'o1', identity: 'boat', variant: 'speedboat', palette: 'sunset' }, { scene: 'play', id: 'rock', identity: 'rock' }, { scene: 'play', id: 'log', identity: 'log' },
  { scene: 'play', id: 'drift', identity: 'mine', palette: { main: '#e63946' } }, { scene: 'play', id: 'coin', identity: 'coin' }, { scene: 'play', id: 'gem', identity: 'gem', palette: { main: '#b388ff' } },
  ...['o6', 'o7', 'o8'].map((id) => ({ scene: 'play', id, identity: 'heart', palette: { main: '#ff5d73' } })), ...ids('play', 'o', 42, 12) ] });
run('present', { ...base, audio: false, look: false, objects: [...ids('start', 'o', 59, 12), ...ids('win', 'o', 81, 12), ...ids('lose', 'o', 103, 12), { scene: 'start', id: 'o73', identity: 'button' }, { scene: 'win', id: 'o95', identity: 'button' }, { scene: 'lose', id: 'o117', identity: 'button' }] });
const hide = (a) => Array.from({ length: 5 }, (_, i) => `o${a + i}`);
for (const [scene, from] of [['play', 37], ['start', 54], ['win', 76], ['lose', 98]]) run('environment', { scene, kind: 'river', ...base, density: 0.8, keepClear: [{ x: 90, y: 0, width: 540, height: 1280 }], hide: hide(from) });
const done = JSON.parse(readFileSync(file, 'utf8'));
writeFileSync(resolve(process.cwd(), out), JSON.stringify(done));
console.log(JSON.stringify({ operations: ops.length, requestBytes: ops.reduce((a, o) => a + o.requestBytes, 0), responseBytes: ops.reduce((a, o) => a + o.responseBytes, 0), assets: Object.keys(done.assets).length, projectBytes: JSON.stringify(done).length }));
