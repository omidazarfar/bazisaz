// M4.A-Final: review findings. Environments cover the whole view (all five kinds), words stay readable and clear of decor,
// diagnostics find the same problems without relying on English names, `check` points at the fix. Real engine through the CLI.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { root } from './browser.mjs';

const dir = mkdtempSync(resolve(tmpdir(), 'm4a-final-'));
const run = (...a) => spawnSync(process.execPath, ['scripts/game.mjs', ...a], { cwd: root, encoding: 'utf8', timeout: 600000 });
const put = (n, v) => { const f = resolve(dir, n); writeFileSync(f, JSON.stringify(v)); return f; };
let n = 0; const ok = (m) => { n++; console.log('PASS ', m); };
const original = JSON.parse(readFileSync(resolve(root, 'docs/milestones/evidence/m3f/raw/candidates/bazisaz.json'), 'utf8'));
const lantern = resolve(root, 'docs/milestones/evidence/m4a/raw/independent/deep-lantern.json');

// 1. every environment kind: backdrop layers reach 30% beyond the scene on every side (tall and wide phones show that much)
for (const kind of ['river', 'meadow', 'space', 'city', 'cave']) {
  const f = put(`${kind}.json`, original), req = put(`${kind}-rq.json`, { scene: original.scenes[0].id, kind, theme: 'candy-cartoon' });
  const r = run('environment', f, req, '--out', resolve(dir, `${kind}-out.json`));
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const out = JSON.parse(readFileSync(resolve(dir, `${kind}-out.json`), 'utf8')), sc = out.scenes.find((s) => s.id === original.scenes[0].id);
  const layers = sc.objects.filter((o) => (o.tags ?? []).includes('backdrop'));
  assert(layers.length >= 1, `${kind}: has backdrop layers`);
  for (const o of layers) {
    assert(o.x <= -0.29 * sc.width && o.y <= -0.29 * sc.height && o.x + o.width >= 1.29 * sc.width && o.y + o.height >= 1.29 * sc.height, `${kind}: ${o.id} covers the extended view (${o.x},${o.y},${o.width},${o.height})`);
    assert(!o.fixed, `${kind}: ${o.id} stays in the world, under the game objects`);
  }
  const rep = JSON.parse(run('inspect-presentation', resolve(dir, `${kind}-out.json`)).stdout);
  assert(!rep.findings.some((x) => x.id === 'backdrop-bands'), `${kind}: no band finding after compose`);
  if (kind === 'river') { assert(layers.some((o) => o.behaviors.some((b) => b.type === 'scrollImage')), 'river water flows (scrollImage layer)'); }
}
ok('5 environment kinds: backdrop covers the extended view, sits in the world, river flows');

// 2. diagnostics find the three layout defects when they exist, and nothing when they do not
const sc0 = original.scenes[0].id;
const seeded = put('river.json', original), rq = put('rq.json', { scene: sc0, kind: 'river', theme: 'candy-cartoon' });
assert.equal(run('environment', seeded, rq, '--out', resolve(dir, 'good.json')).status, 0);
const good = JSON.parse(readFileSync(resolve(dir, 'good.json'), 'utf8'));
const clean = JSON.parse(run('inspect-presentation', resolve(dir, 'good.json')).stdout).findings.map((x) => x.id);
assert(!clean.includes('backdrop-bands') && !clean.includes('text-low-contrast') && !clean.includes('decor-over-text'), clean.join());
const bad = JSON.parse(JSON.stringify(good)), s = bad.scenes.find((x) => x.id === sc0);
for (const o of s.objects) if ((o.tags ?? []).includes('backdrop')) { o.x = 0; o.y = 0; o.width = s.width; o.height = s.height; }
s.objects.push({ id: 'dark-label', name: 'dark label', x: 100, y: 100, width: 0, height: 0, visual: { kind: 'text', text: 'PLAY', color: '#4a2c0e', size: 40, align: 'left', outline: '#281c32' }, tags: [], visible: true, behaviors: [] });
const decor = s.objects.find((o) => (o.tags ?? []).includes('decor'));
assert(decor, 'composed scene has decor');
s.objects.push({ id: 'over-tree', name: 'tree words', x: decor.x, y: decor.y, width: 0, height: 0, visual: { kind: 'text', text: 'Tap to move', color: '#ffffff', size: 30, align: 'left' }, tags: [], visible: true, behaviors: [] });
const found = JSON.parse(run('inspect-presentation', put('bad.json', bad)).stdout).findings.map((x) => x.id);
for (const id of ['backdrop-bands', 'text-low-contrast', 'decor-over-text']) assert(found.includes(id), `finds ${id} (got ${found.join()})`);
ok('inspect_presentation finds bands, dark-on-dark words and decor over words, and stays quiet on the fixed scene');

// 3. roles come from behaviours and rules, not names (preserved independent game: diver + pearls are plain rects)
const rep = JSON.parse(run('inspect-presentation', lantern).stdout);
const ids = (id) => rep.findings.find((f) => f.id === id)?.objects ?? [];
assert(ids('placeholder-player').includes('diver'), 'player found by its steer behaviour');
for (const p of ['pearl-safe-1', 'pearl-risk-1']) assert(ids('placeholder-pickup').includes(p), `${p} found as a pickup by its collecting rule`);
const renamed = JSON.parse(readFileSync(lantern, 'utf8'));
// Rename everything to meaningless ids: detection must not change
let k = 0; const map = new Map();
for (const sc of renamed.scenes) for (const o of [...sc.objects, ...sc.prefabs]) { const nid = `zz${k++}`; map.set(o.id, nid); o.id = nid; o.name = ''; }
const ren = JSON.parse(run('inspect-presentation', put('renamed.json', renamed)).stdout);
assert(ren.findings.some((f) => f.id === 'placeholder-player'), 'player still found with meaningless ids');
assert(ren.findings.some((f) => f.id === 'placeholder-pickup'), 'pickups still found with meaningless ids');
ok('player and pickups are found from behaviours and rules, also with meaningless names');

// 4. `check` gives one short line with the exact fix; new/structure point at present --suggest
const chk = run('check', lantern);
assert.equal(chk.status, 0);
const line = chk.stdout.split('\n').filter((l) => l.startsWith('Look and sound:'));
assert.equal(line.length, 1);
assert(line[0].includes('present') && line[0].includes('--suggest') && line[0].includes('inspect-presentation'), line[0]);
const nw = run('new', 'blank', resolve(dir, 'fresh.json'));
assert(nw.stdout.includes('present') && nw.stdout.includes('--suggest'));
const st = run('structure', '--genre', 'arena');
assert(st.stderr.includes('present') && st.stderr.includes('--suggest') && !('presentation' in JSON.parse(st.stdout)), 'structure keeps its JSON unchanged and points at present on stderr');
ok('check prints one Look-and-sound line with the fix command; new and structure point to present --suggest');

// 5. reduced motion: the scrolling layer honours it
const src = readFileSync(resolve(root, 'src/blocks/behaviors/scrollImage.ts'), 'utf8');
assert(/reducedMotion\(\)/.test(src));
ok('scrollImage stops under reduced motion');
// 6. every environment works in every art direction and arrives whole: the art format holds 96 shapes and the compiler drops the
// rest without a word, so a picture at the limit has lost something; a layer with no shapes is refused (space + neon-grid was).
for (const kind of ['river', 'meadow', 'space', 'city', 'cave']) for (const theme of ['candy-cartoon', 'pixel-retro', 'neon-grid', 'storybook']) {
  const f = put('m.json', original), req = put('m-rq.json', { scene: sc0, kind, theme }), o = resolve(dir, 'm-out.json');
  const r = run('environment', f, req, '--out', o);
  assert.equal(r.status, 0, `${kind} in ${theme}: ${r.stdout}${r.stderr}`);
  const out = JSON.parse(readFileSync(o, 'utf8')), scene = out.scenes.find((x) => x.id === sc0);
  for (const l of scene.objects.filter((x) => (x.tags ?? []).includes('backdrop'))) {
    const art = out.assets[l.visual.asset].provenance.art ?? out.assets[l.visual.asset].provenance;
    assert(art.shapes.length < 96, `${kind} in ${theme}: ${l.id} has ${art.shapes.length} shapes, so some were dropped`);
    if (kind === 'cave' && theme === 'candy-cartoon') {
      const unit = l.height / art.height, tips = art.shapes.filter((x) => x.kind === 'polygon').map((x) => x.points.filter((_, i) => i % 2).map((y) => l.y + y * unit));
      assert(tips.some((ys) => Math.min(...ys) < 0.05 * scene.height && Math.max(...ys) > 0.03 * scene.height && Math.max(...ys) < 0.3 * scene.height), 'cave: rock hangs into the scene from its top edge');
      assert(tips.some((ys) => Math.max(...ys) > 0.95 * scene.height && Math.min(...ys) < 0.97 * scene.height && Math.min(...ys) > 0.7 * scene.height), 'cave: rock rises into the scene from its bottom edge');
    }
  }
}
ok('5 environments x 4 art directions compose, none is cut off by the shape limit, cave rock is inside the scene');
console.log(`m4a-final.smoke.mjs: ${n} groups passed.`);
