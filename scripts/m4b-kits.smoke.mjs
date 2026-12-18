// M4.B-Final: art kits, roles, kit-based dress, export policy, recipes that use roles, text that fits. Mostly browser-free;
// the dress/export steps use the real CLI (and so the real engine in a browser).
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { root } from './browser.mjs';
import { expandRoles, kitIds, kitLines, loadKit, roleNames, roleVisual } from '../server/kits.mjs';
import { wantsDress } from '../server/dresspolicy.mjs';

const dir = mkdtempSync(resolve(tmpdir(), 'm4bk-'));
const run = (...a) => spawnSync(process.execPath, ['scripts/game.mjs', ...a], { cwd: root, encoding: 'utf8', timeout: 600000 });
const read = (p) => JSON.parse(readFileSync(resolve(root, p), 'utf8'));
let n = 0; const ok = (m) => { n++; console.log('PASS ', m); };
const ASH = 'docs/milestones/evidence/m4a/raw/final-runs/runB-ash-arena.json';
const REQUIRED = ['hero', 'enemy.basic', 'enemy.fast', 'enemy.shooter', 'enemy.heavy', 'boss', 'shot', 'shot.enemy', 'pickup', 'hazard', 'obstacle', 'ground', 'panel', 'button', 'slot'];

// 1. three kits, every role loads, one artist and one scale per kit, small, credited
assert.deepEqual([...kitIds()].sort(), ['ember-dungeon', 'green-village', 'pixel-space']);
for (const id of kitIds()) {
  const kit = loadKit(id);
  for (const r of REQUIRED) assert(kit.roles[r], `${id} has role ${r}`);
  assert(roleNames(kit).filter((r) => r.startsWith('icon.')).length >= 5, `${id} has at least 5 icons`);
  assert(kit.style === 'pixel' && kit.source.licence === 'CC0-1.0' && kit.source.commit, `${id}: one pixel style, CC0, source commit`);
  for (const r of roleNames(kit)) roleVisual(kit, r, { width: 40, height: 40 });
  const bytes = readdirSync(resolve(root, 'assets/kits', id)).reduce((s, f) => s + statSync(resolve(root, 'assets/kits', id, f)).size, 0);
  assert(bytes < 400 * 1024, `${id} is ${Math.round(bytes / 1024)} KB (limit 400)`);
}
const credits = readFileSync(resolve(root, 'CREDITS.md'), 'utf8');
for (const id of kitIds()) assert(credits.includes(id) && credits.includes('e8674a0'), `CREDITS.md names ${id} and the source commit`);
ok('three pixel kits with every role, 5+ icons, CC0 source and commit credited, each under 400 KB');

// 2. a role becomes an ordinary image visual; an unknown role is an error that lists the valid ones
const mk = (visual) => ({ meta: { name: 'x', width: 720, height: 1280 }, scenes: [{ id: 's', name: 's', objects: [{ id: 'z', x: 0, y: 0, width: 40, height: 40, visual, behaviors: [], tags: [] }], prefabs: [] }], assets: {} });
const made = expandRoles(mk({ role: 'enemy.fast' }), 'green-village');
const v = made.project.scenes[0].objects[0].visual;
assert.equal(v.kind, 'image'); assert(made.project.assets[v.asset ?? v.image], 'asset stored in the project'); assert.equal(made.project.meta.kit, 'green-village');
assert.throws(() => expandRoles(mk({ role: 'dragon' }), 'green-village'), /enemy\.fast/, 'unknown role lists valid roles');
ok('{"role"} becomes a normal image visual; unknown role errors with the valid list');

// 3. creating a game prints name + roles + one example in at most 15 lines
const lines = kitLines(loadKit('ember-dungeon'));
assert(lines.length <= 15 && lines.join('\n').includes('"role"') && lines[1].includes('enemy.fast'), 'kit lines');
const made2 = run('new', 'blank', resolve(dir, 'n.json'), 'a dark dungeon survival game');
assert.equal(made2.status, 0, made2.stdout + made2.stderr);
assert(made2.stdout.trim().split('\n').length <= 15 && made2.stdout.includes('ember-dungeon') && made2.stdout.includes('Roles:'), 'new prints the kit and roles in <= 15 lines:\n' + made2.stdout);
assert.equal(read(resolve(dir, 'n.json')).meta.kit, 'ember-dungeon');
ok('new: picks a kit from the description, prints it with roles and an example in <= 15 lines');

// 4. recipes use roles, never plain shapes, for the player, enemies, shots and pickups
const book = read('docs/agents/recipes.json');
const bad = [];
const walk = (x, path) => {
  if (Array.isArray(x)) return x.forEach((y, i) => walk(y, `${path}[${i}]`));
  if (!x || typeof x !== 'object') return;
  const vis = x.visual;
  if (vis && ['rect', 'ellipse'].includes(vis.kind)) {
    const tags = (x.tags ?? []).join(' ');
    if (/بازیکن|دشمن|تیر|سکه|الماس|enemy|player|coin|bonus|shot/.test(tags) || /^(player|hero|enemy|bolt|orb|coin|gem|bat|boss)$/i.test(x.id ?? '')) bad.push(`${path}:${x.id}`);
  }
  for (const [k, y] of Object.entries(x)) walk(y, `${path}/${k}`);
};
walk(book.recipes, 'recipes');
assert.deepEqual(bad, [], 'a recipe draws a gameplay object as a plain shape: ' + bad.join(', '));
assert(JSON.stringify(book).includes('"role"'), 'recipes use roles');
ok('recipes: no player, enemy, shot or pickup is a plain shape (they use roles)');

// 5. one-page start
const start = readFileSync(resolve(root, 'docs/agents/quick-start.md'), 'utf8');
assert(Buffer.byteLength(start) <= 6 * 1024, `quick-start.md is ${Buffer.byteLength(start)} bytes (limit 6144)`);
assert(/role/.test(start) && /check/.test(start), 'the start page names roles and the check picture');
ok(`one-page start is ${Buffer.byteLength(start)} bytes (limit 6144) and names roles and the check picture`);

// 6. export policy: games that already have a look are left alone; plain ones are dressed; never on disk
for (const f of ['docs/milestones/evidence/d-final/independent-trial/game.json', 'docs/milestones/evidence/d/independent-agent/game.json', 'docs/milestones/evidence/m3a/pulse-harbor-baseline.json']) {
  const w = wantsDress(read(f), null);
  assert.equal(w.dress, false, `${f}: ${w.why}`);
}
assert.equal(wantsDress(read(ASH), null).dress, true, 'Ash Arena (all plain shapes) is dressed');
const out = resolve(dir, 'still.zip');
const e = run('export-web', 'docs/milestones/evidence/d-final/independent-trial/game.json', '--out', out);
assert.equal(e.status, 0, e.stdout + e.stderr);
assert(/left the look alone/.test(e.stderr) && !/"dressed":true/.test(e.stdout), 'one line says why it was left alone:\n' + e.stderr + e.stdout);
ok('export: games with their own sky, scenery or style are left alone with one line; an all-plain game is dressed');

// 7. dress with a kit: rules and hitboxes identical, pictures are images, text fits its panel
writeFileSync(resolve(dir, 'ash.json'), readFileSync(resolve(root, ASH)));
let fitChecked = 0;
for (const kit of ['ember-dungeon', 'pixel-space', 'green-village']) {
  const d = run('dress', resolve(dir, 'ash.json'), '--kit', kit, '--out', resolve(dir, `ash-${kit}.json`));
  assert.equal(d.status, 0, d.stdout + d.stderr);
  const before = read(ASH), after = JSON.parse(readFileSync(resolve(dir, `ash-${kit}.json`), 'utf8'));
  assert.equal(after.meta.kit, kit);
  for (const [i, sc] of before.scenes.entries()) {
    assert.deepEqual(after.scenes[i].rules, sc.rules, `${kit}: rules identical`);
    for (const o of sc.objects) {
      const a = after.scenes[i].objects.find((x) => x.id === o.id); assert(a, `${kit}: ${o.id} still there`);
      for (const k of ['x', 'y', 'width', 'height', 'behaviors', 'tags']) assert.deepEqual(a[k], o[k], `${kit}: ${o.id}.${k} unchanged`);
    }
    // text fits inside the panel (button or card) it sits on: estimated width of the longest line <= panel width
    const objs = after.scenes[i].objects;
    for (const t of objs.filter((o) => o.visual.kind === 'text')) {
      const over = objs.find((p) => p !== t && p.visual.kind === 'image' && /panel|btn|card|button/.test(`${p.id} ${(p.tags ?? []).join(' ')}`) && t.x >= p.x - 2 && t.x + t.width <= p.x + p.width + 2 && t.y >= p.y - 2 && t.y + t.height <= p.y + p.height + 2);
      if (!over) continue;
      const size = t.visual.size ?? 24, longest = Math.max(...String(t.visual.text ?? '').split('\n').map((s) => s.length));
      const wide = /Press Start/.test(t.visual.font ?? after.meta.fontFamily) ? 1.0 : 0.6;
      fitChecked++;
      assert(longest * size * wide <= over.width * 1.02, `${kit}: "${t.visual.text}" (${t.id}) fits its panel ${over.id}`);
    }
  }
}
assert(fitChecked >= 6, `text-fit actually compared ${fitChecked} texts`);
ok('dress --kit with all three kits: rules, hitboxes, behaviours and tags identical; text fits its panel');

// 8. the automatic standard: a one-scene collecting game without stakes or progression fails them; Ash Arena has 4 enemy kinds and 3 cards
import { standardAudit } from '../server/standard.mjs';
const mkProject = (over) => ({ meta: { width: 720, height: 1280 }, assets: {}, scenes: [], ...over });
const thin = standardAudit(mkProject({ scenes: [{ id: 'play', name: 'Play', objects: [{ id: 'p', width: 80, height: 80, visual: { kind: 'rect' }, behaviors: [{ type: 'steer' }], tags: [] }], prefabs: [], rules: [] }] }), { entries: [] });
assert(thin.failed.some((f) => f.id === 'stakes') && thin.failed.some((f) => f.id === 'progression'), 'no way to lose and no progression is flagged');
const smallBtn = standardAudit(mkProject({ scenes: [{ id: 's', name: 's', objects: [{ id: 'b', width: 40, height: 40, visual: { kind: 'rect' }, behaviors: [], tags: ['btn-go'] }], prefabs: [], rules: [] }] }), { entries: [] });
assert(smallBtn.failed.some((f) => f.id === 'touch-target'), 'a 40-unit button is too small for a thumb');
ok('automatic standard flags missing stakes/progression and tiny touch targets');

console.log(`\nm4b-kits.smoke.mjs: ${n} groups passed`);
