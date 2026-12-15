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
const ids = (scene, prefix, from, n) => Array.from({ length: n }, (_, i) => ({ scene, id: `${prefix}${from + i}`, identity: 'ripple', variant: 'foam' }));
run('present', { ...base, audio: 'river-adventure', objects: [
  { scene: 'play', id: 'o1', identity: 'boat', variant: 'speedboat', palette: 'sunset' }, { scene: 'play', id: 'rock', identity: 'rock' }, { scene: 'play', id: 'log', identity: 'log' },
  { scene: 'play', id: 'drift', identity: 'mine', palette: { main: '#e63946' } }, { scene: 'play', id: 'coin', identity: 'coin' }, { scene: 'play', id: 'gem', identity: 'gem', palette: { main: '#b388ff' } },
  ...['o6', 'o7', 'o8'].map((id) => ({ scene: 'play', id, identity: 'heart', palette: { main: '#ff5d73' } })), ...ids('play', 'o', 42, 12) ] });
run('present', { ...base, audio: false, look: false, objects: [...ids('start', 'o', 59, 12), ...ids('win', 'o', 81, 12), ...ids('lose', 'o', 103, 12), { scene: 'start', id: 'o73', identity: 'button' }, { scene: 'win', id: 'o95', identity: 'button' }, { scene: 'lose', id: 'o117', identity: 'button' }] });
// hide only the two bank rectangles and the plain river (the drawn environment replaces them); the lane tints STAY (lanes must read)
const hide = (a) => Array.from({ length: 3 }, (_, i) => `o${a + i}`);
for (const [scene, from] of [['play', 37], ['start', 54], ['win', 76], ['lose', 98]]) run('environment', { scene, kind: 'river', ...base, density: 0.8, keepClear: [{ x: 90, y: 0, width: 540, height: 1280 }], hide: hide(from) });
// Lanes must read on every phone: keep the two lane tints (translucent, so the flowing water shows through), stretch them and the
// divider dashes over the whole visible height (a tall phone shows well beyond the 1280 design), and leave every hitbox alone.
const lanes = { play: [40, 41], start: [57, 58], win: [79, 80], lose: [101, 102] };
const dashAsset = JSON.parse(readFileSync(file, 'utf8')).scenes.find((x) => x.id === 'play').objects.find((o) => o.id === 'o42').visual.asset;
const laneOps = [];
for (const [scene, ids] of Object.entries(lanes)) {
  for (const n of ids) laneOps.push({ op: 'updateObject', scene, id: `o${n}`, changes: { opacity: 0.42, y: -384, height: 2048 } });
  [-330, -220, -110, 1320, 1430, 1540, 1650].forEach((y, i) => laneOps.push({ op: 'addObject', scene, value: { id: `lane-dash-${i + 1}`, name: `Lane dash ${i + 1}`, x: 350, y, width: 20, height: 60, visual: { kind: 'image', asset: dashAsset }, z: -3, opacity: 0.8, tags: [], behaviors: [], visible: true } }));
}
run('batch', laneOps);
const done = JSON.parse(readFileSync(file, 'utf8'));
writeFileSync(resolve(process.cwd(), out), JSON.stringify(done));
console.log(JSON.stringify({ operations: ops.length, requestBytes: ops.reduce((a, o) => a + o.requestBytes, 0), responseBytes: ops.reduce((a, o) => a + o.responseBytes, 0), assets: Object.keys(done.assets).length, projectBytes: JSON.stringify(done).length }));
