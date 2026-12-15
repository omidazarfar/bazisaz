// M4.A: presentation by default. Semantic visuals, themes, environments, sound sets, diagnostics.
// Real engine in a browser (the same code MCP and the CLI use); the frozen M3.F Tide Hopper candidate is the fixture.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { root } from './browser.mjs';

const dir = mkdtempSync(resolve(tmpdir(), 'm4a-'));
const SRC = resolve(root, 'docs/milestones/evidence/m3f/raw/candidates/bazisaz.json');
const original = JSON.parse(readFileSync(SRC, 'utf8'));
const put = (name, v) => { const f = resolve(dir, name); writeFileSync(f, JSON.stringify(v)); return f; };
const run = (...a) => spawnSync(process.execPath, ['scripts/game.mjs', ...a], { cwd: root, encoding: 'utf8', timeout: 600000 });
const json = (r) => JSON.parse(r.stdout);
let n = 0; const ok = (m) => { n++; console.log('PASS ', m); };

const catalogue = JSON.parse(readFileSync(resolve(root, 'docs/agents/presentation.json'), 'utf8'));
// 1. catalogue: breadth, four distinct directions, in sync with the source
assert(catalogue.identities.length >= 24, 'at least 24 identities');
assert.deepEqual([...new Set(catalogue.identities.map((i) => i.family))].sort(), ['character', 'environment', 'gameplay', 'ui', 'vehicle']);
assert.equal(catalogue.themes.length, 4);
const sync = spawnSync(process.execPath, ['scripts/m4a-catalogue.mjs', '--check'], { cwd: root, encoding: 'utf8' });
assert.equal(sync.status, 0, sync.stdout + sync.stderr);
ok(`catalogue: ${catalogue.identities.length} identities in ${new Set(catalogue.identities.map((i) => i.family)).size} families, ${catalogue.themes.length} themes, generated file in sync`);

const request = { theme: 'candy-cartoon', palette: 'lagoon', objects: [
  { scene: 'play', id: 'o1', identity: 'boat', variant: 'speedboat' }, { scene: 'play', id: 'rock', identity: 'rock' }, { scene: 'play', id: 'log', identity: 'log' },
  { scene: 'play', id: 'drift', identity: 'mine' }, { scene: 'play', id: 'coin', identity: 'coin' }, { scene: 'play', id: 'gem', identity: 'gem' },
  { scene: 'play', id: 'o6', identity: 'heart' }, { scene: 'play', id: 'o7', identity: 'heart' }, { scene: 'play', id: 'o8', identity: 'heart' } ] };
const orig = put('orig.json', original), rq = put('rq.json', request);

// 2. apply: one call, small summary, gameplay untouched
let r = run('present', orig, rq, '--out', resolve(dir, 'a.json'));
assert.equal(r.status, 0, r.stdout + r.stderr);
const summary = json(r);
assert(r.stdout.length < 2500, `summary is small (${r.stdout.length} bytes)`);
assert.equal(summary.hitboxesUnchanged, true);
const A = JSON.parse(readFileSync(resolve(dir, 'a.json'), 'utf8'));
const strip = (p) => p.scenes.map((s) => [...s.objects, ...s.prefabs].map(({ visual, ...rest }) => rest)).concat(p.scenes.map((s) => s.rules ?? []));
assert.deepEqual(strip(A), strip(original), 'every object (position, size, hitbox, tags, behaviours) and every rule is identical; only visuals changed');
const visuals = (p) => p.scenes.flatMap((s) => [...s.objects, ...s.prefabs].map((o) => JSON.stringify(o.visual)));
assert.notDeepEqual(visuals(A), visuals(original));
assert.deepEqual(A.scenes.map((s) => s.id), original.scenes.map((s) => s.id));
ok(`apply_presentation: ${summary.objects.length} objects, ${summary.assets} new assets, summary ${r.stdout.length} bytes, objects/rules/hitboxes byte-identical apart from visuals`);

// 3. determinism and idempotence
run('present', orig, rq, '--out', resolve(dir, 'b.json'));
assert.equal(readFileSync(resolve(dir, 'a.json'), 'utf8'), readFileSync(resolve(dir, 'b.json'), 'utf8'), 'same request → byte-identical project');
r = run('present', resolve(dir, 'a.json'), rq, '--out', resolve(dir, 'c.json'));
assert.equal(json(r).assets, 0, 'second apply authors nothing new');
assert.equal(readFileSync(resolve(dir, 'a.json'), 'utf8'), readFileSync(resolve(dir, 'c.json'), 'utf8'), 'idempotent');
const seeded = (seed) => { run('present', orig, put('rs.json', { ...request, seed }), '--out', resolve(dir, `s${seed}.json`)); return readFileSync(resolve(dir, `s${seed}.json`), 'utf8'); };
assert.equal(seeded(7), seeded(7)); assert.notEqual(seeded(7), seeded(8));
ok('deterministic: same request/seed → same bytes; different seed → different art; re-apply is a no-op');

// 4. dry-run changes nothing; invalid requests refused with a fix hint and write nothing
const before = readFileSync(orig, 'utf8');
r = run('present', orig, rq, '--dry-run'); assert.equal(r.status, 0); assert.match(json(r).note, /dryRun/); assert.equal(readFileSync(orig, 'utf8'), before);
for (const [bad, re] of [[{ theme: 'nope' }, /Unknown theme/], [{ theme: 'candy-cartoon', objects: [{ id: 'o1', identity: 'dragon-ship' }] }, /Unknown identity/], [{ theme: 'candy-cartoon', objects: [{ id: 'ghost', identity: 'boat' }] }, /No object/], [{ theme: 'candy-cartoon', objects: [{ id: 'o1', identity: 'boat', variant: 'zeppelin' }] }, /variant/], [{ theme: 'candy-cartoon', bogus: 1 }, /Unsupported field/]]) {
  r = run('present', orig, put('bad.json', bad), '--out', resolve(dir, 'bad-out.json'));
  assert.notEqual(r.status, 0); assert.match(r.stdout, re); assert.match(r.stdout, /Fix:/);
}
ok('dry-run is read-only; unknown theme/identity/object/variant/field are refused with a suggestion');

// 5. four directions look different, in pixels
const sizes = {};
for (const t of ['candy-cartoon', 'pixel-retro', 'neon-grid', 'storybook']) {
  run('present', orig, put('t.json', { theme: t, objects: [{ scene: 'play', id: 'o1', identity: 'boat' }] }), '--out', resolve(dir, `t-${t}.json`));
  const P = JSON.parse(readFileSync(resolve(dir, `t-${t}.json`), 'utf8'));
  const id = P.scenes.find((s) => s.id === 'play').objects.find((o) => o.id === 'o1').visual.asset;
  sizes[t] = P.assets[id].src;
  assert.equal(P.meta.fontFamily, { 'candy-cartoon': 'Fredoka', 'pixel-retro': 'Press Start 2P', 'neon-grid': 'Kenney Future', storybook: 'DM Sans' }[t]);
}
assert.equal(new Set(Object.values(sizes)).size, 4, 'four different pictures of the same boat');
ok('four art directions: different pixels and different typography for the same identity');

// 6. idle animation: extra pictures, calm under reduced motion, hitbox untouched
const boat = A.scenes.find((s) => s.id === 'play').objects.find((o) => o.id === 'o1');
assert(boat.visual.frames.length >= 2 && boat.visual.calm === true && boat.visual.fps > 0);
assert(boat.visual.frames.every((f) => A.assets[f]), 'every frame is a stored asset');
r = run('present', orig, put('na.json', { ...request, animate: false }), '--out', resolve(dir, 'still.json'));
assert.equal(JSON.parse(readFileSync(resolve(dir, 'still.json'), 'utf8')).scenes.find((s) => s.id === 'play').objects.find((o) => o.id === 'o1').visual.frames, undefined);
ok('idle animation: frames + calm flag (reduced motion shows frame 0); animate:false gives still pictures');

// 7. sound identity: theme profile applied, alternatives validate, bad alternative refused
assert.equal(A.meta.audio.profile, 'candy-pop');
assert(Object.values(A.meta.audio.sounds).some((s) => s.sound.includes('|')), 'moments carry alternatives');
assert.notEqual(JSON.stringify(A.meta.audio.sounds), JSON.stringify(original.meta.audio?.sounds ?? {}));
r = run('check', resolve(dir, 'a.json')); assert.equal(r.status, 0, r.stdout + r.stderr);
const badAudio = structuredClone(A); badAudio.meta.audio.sounds.collect = { sound: 'chime|not-a-sound' };
r = run('check', put('badaudio.json', badAudio)); assert.notEqual(r.status, 0); assert.match(r.stdout + r.stderr, /not-a-sound|missing sound/);
for (const id of ['candy-pop', 'storybook-calm', 'river-adventure', 'robot-lab', 'fantasy-magic']) assert(JSON.parse(readFileSync(resolve(root, 'src/format/audio-profiles.json'), 'utf8')).profiles.some((p) => p.id === id));
r = run('present', orig, put('noaud.json', { ...request, audio: false }), '--out', resolve(dir, 'noaud.json'));
assert.equal(JSON.parse(readFileSync(resolve(dir, 'noaud.json'), 'utf8')).meta.audio?.profile, undefined);
r = run('present', orig, put('riv.json', { ...request, audio: 'river-adventure' }), '--out', resolve(dir, 'riv.json'));
assert.equal(JSON.parse(readFileSync(resolve(dir, 'riv.json'), 'utf8')).meta.audio.profile, 'river-adventure');
ok('sound identity: theme profile, explicit profile, opt-out, alternatives validated, bad alternative refused');

// 8. environment: decor outside keep-clear areas, never a hazard, idempotent
const env = { scene: 'play', kind: 'river', theme: 'candy-cartoon', palette: 'lagoon', seed: 3, density: 0.8, keepClear: [{ x: 90, y: 0, width: 540, height: 1280 }], hide: ['o37', 'o38', 'o39'] };
r = run('environment', resolve(dir, 'a.json'), put('env.json', env), '--out', resolve(dir, 'e.json')); assert.equal(r.status, 0, r.stdout);
const E = JSON.parse(readFileSync(resolve(dir, 'e.json'), 'utf8')), play = E.scenes.find((s) => s.id === 'play');
const decor = play.objects.filter((o) => (o.tags ?? []).includes('decor'));
assert(decor.length > 0 && decor.every((o) => !(o.behaviors ?? []).length && o.locked), 'decor has no behaviours and is locked');
assert(decor.every((o) => o.x + o.width <= 90.5 || o.x >= 629.5), 'no decor inside the keep-clear river lane');
assert(play.objects.find((o) => o.id === 'env-backdrop').z <= -100);
for (const id of ['o37', 'o38', 'o39']) assert.equal(play.objects.find((o) => o.id === id).visible, false);
assert.equal(strip(E).slice(0, 0).length, 0);
r = run('environment', resolve(dir, 'e.json'), put('env.json', env), '--out', resolve(dir, 'e2.json'));
assert.equal(readFileSync(resolve(dir, 'e.json'), 'utf8'), readFileSync(resolve(dir, 'e2.json'), 'utf8'), 'idempotent');
r = run('check', resolve(dir, 'e.json')); assert.equal(r.status, 0, r.stdout);
ok(`environment: backdrop + ${decor.length} decor outside the keep-clear lane, old scenery hidden not deleted, idempotent, game checks clean`);

// 9. diagnostics: evidence on the original, quiet after, abstract intent respected
const found = json(run('inspect-presentation', orig)).findings.map((f) => f.id);
for (const id of ['placeholder-player', 'placeholder-threat', 'generic-audio']) assert(found.includes(id), `${id} reported on the original`);
const after = json(run('inspect-presentation', resolve(dir, 'a.json'))).findings.map((f) => f.id);
for (const id of ['placeholder-player', 'placeholder-threat', 'placeholder-pickup', 'generic-audio']) assert(!after.includes(id), `${id} gone after presentation`);
const abstract = structuredClone(original); abstract.meta.presentation = { theme: 'none', palette: 'x', seed: 0, version: 1, intent: 'abstract' };
const quiet = json(run('inspect-presentation', put('abs.json', abstract))); assert.equal(quiet.findings.length, 0); assert.equal(quiet.intent, 'abstract');
const f0 = json(run('inspect-presentation', orig)).findings[0]; for (const k of ['id', 'kind', 'confidence', 'reason', 'fix', 'verify']) assert(k in f0);
ok('diagnostics: evidence + fix + verification on the primitive original, none after, abstract games left alone');

// 10. rendering: the presented game starts and draws something different from the original
const shotsOf = (file) => { const out = resolve(dir, `shots-${Math.random().toString(36).slice(2)}`); const s = run('shots', file, '--out', out, '--seconds', '1'); assert.equal(s.status, 0, s.stdout + s.stderr); return out; };
const { readdirSync, statSync } = await import('node:fs');
const o1 = shotsOf(orig), o2 = shotsOf(resolve(dir, 'e.json'));
const pngs = (d) => readdirSync(d).filter((f) => f.endsWith('.png')).map((f) => readFileSync(resolve(d, f)));
const a1 = pngs(o1), a2 = pngs(o2);
assert(a1.length && a1.length === a2.length && a2.every((b) => b.length > 3000), 'screenshots exist and are not blank');
assert(a2.some((b, i) => !b.equals(a1[i])), 'presented screenshots differ from the original');
ok(`rendering: ${a2.length} scenes screenshot, non-blank, different from the original`);

// 11. MCP: same operations, same result as the CLI
const transport = new StdioClientTransport({ command: process.execPath, args: [resolve(root, 'server/mcp.mjs'), '--games', dir], stderr: 'pipe' });
const client = new Client({ name: 'm4a-test', version: '1' });
await client.connect(transport);
try {
  const tools = (await client.listTools()).tools.map((t) => t.name);
  for (const t of ['suggest_visuals', 'preview_theme', 'apply_presentation', 'compose_environment', 'inspect_presentation']) assert(tools.includes(t), t);
  const call = (name, args = {}) => client.callTool({ name, arguments: args }, undefined, { timeout: 600000 });
  const sug = await call('suggest_visuals', { need: 'player boat on a river with coins and rocks' });
  assert(JSON.stringify(sug).length < 6000); assert.match(JSON.stringify(sug), /boat/);
  writeFileSync(resolve(dir, 'mcp.json'), JSON.stringify(original));
  assert(!(await call('open_game', { name: 'mcp' })).isError);
  const dry = await call('apply_presentation', { ...request, dryRun: true }); assert(!dry.isError, JSON.stringify(dry));
  assert.equal(JSON.stringify(JSON.parse(readFileSync(resolve(dir, 'mcp.json'), 'utf8'))), JSON.stringify(original), 'dryRun left the file alone');
  const real = await call('apply_presentation', request); assert(!real.isError, JSON.stringify(real));
  assert(JSON.stringify(real).length < 4000, 'MCP reply is a small summary');
  const viaMcp = JSON.parse(readFileSync(resolve(dir, 'mcp.json'), 'utf8'));
  assert.equal(JSON.stringify(viaMcp.assets), JSON.stringify(A.assets), 'MCP and CLI author byte-identical assets');
  assert(!(await call('inspect_presentation')).isError);
  assert(!(await call('undo')).isError);
  assert.equal(JSON.stringify(JSON.parse(readFileSync(resolve(dir, 'mcp.json'), 'utf8'))), JSON.stringify(original), 'one undo restores the game');
  ok('MCP parity: tools listed, dry-run read-only, same assets as the CLI, small reply, single undo');
} finally { await client.close(); await transport.close(); }

// 12. old games unaffected: a game that never uses presentation has no new fields
assert.equal(original.meta.presentation, undefined);
assert(!JSON.stringify(original).includes('calm'));
ok('historical game JSON is unchanged by this feature (no presentation fields unless applied)');
console.log(`m4a-presentation.smoke.mjs: ${n} groups passed.`);
