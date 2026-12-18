// M4.B: the engine decides who is who and dresses a whole game in one call. Fixture: Run B's Ash Arena (frozen, untouched).
// Real engine in a browser (the same code MCP and the CLI use). Mocked nothing; the Lab receipts use the real player.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { launch, openPage, root } from './browser.mjs';
import { PlaytestLab } from './playtest.mjs';
import { suggestVisuals } from '../server/presentation.mjs';

const dir = mkdtempSync(resolve(tmpdir(), 'm4b-'));
const SRC = resolve(root, 'docs/milestones/evidence/m4a/raw/final-runs/runB-ash-arena.json');
const ash = JSON.parse(readFileSync(SRC, 'utf8'));
const put = (name, v) => { const f = resolve(dir, name); writeFileSync(f, JSON.stringify(v)); return f; };
const run = (...a) => spawnSync(process.execPath, ['scripts/game.mjs', ...a], { cwd: root, encoding: 'utf8', timeout: 600000 });
const json = (r) => { assert.equal(r.status, 0, r.stdout + r.stderr); return JSON.parse(r.stdout); };
let n = 0; const ok = (m) => { n++; console.log('PASS ', m); };

// 1. suggest understands ordinary words, plurals and does not match on "top-down"
const ids = (q) => suggestVisuals(q).identities.map((i) => i.identity);
assert(ids('enemies').includes('grunt') && ids('enemies').includes('swarmer'), 'plural "enemies" finds the enemy identities');
const zombie = ids('zombie shooter top-down');
assert(zombie.includes('grunt') && zombie.includes('ranger'), 'zombie shooter finds grunt and ranger');
for (const bad of ['boat', 'car', 'button', 'rock']) assert(!zombie.includes(bad), `"top-down" no longer finds ${bad}`);
const arenaWords = ids('top-down arena survival, ash and embers, waves of enemies');
for (const bad of ['boat', 'car', 'button', 'coin', 'island']) assert(!arenaWords.includes(bad), `arena words do not find ${bad}`);
assert(ids('upgrade cards').includes('panel') || ids('upgrade cards').includes('icon'), 'cards find the panel/icon');
assert(!ids('upgrade cards').includes('car'), 'a card is never a car');
ok('suggest: plurals work, "top-down" is not a word to match, cards are not cars');

// 2. inspect: ids that merely contain "car" are not cars; every enemy kind is found; the unsure are named
const rep = json(run('inspect-presentation', put('ash.json', ash)));
const of = (id) => rep.findings.filter((f) => f.id === id).flatMap((f) => f.objects);
assert(of('placeholder-threat').includes('swarmer') && of('placeholder-threat').includes('grunt'), 'swarmer and grunt found as threats');
const asked = JSON.stringify(rep);
assert(!/"identity":"car"/.test(asked), 'no object is cast as a car');
assert(['card1', 'card2', 'card3'].every((c) => of('placeholder-ui').includes(c)), 'cards found as interface pieces');
assert(/hpback|lv-dim/.test(rep.note ?? ''), 'objects it is unsure about are named, not guessed');
ok('inspect: cards are interface, every enemy found, unsure objects listed');

// 3. dress: one call, short reply, rules/behaviours/hitboxes identical, four enemy silhouettes
const file = put('a.json', ash);
const r1 = run('dress', file, '--drawn', '--out', resolve(dir, 'd1.json'));
const sum = json(r1);
assert(sum.dressed === true && sum.hitboxesUnchanged === true);
assert(r1.stdout.length < 2500, `reply is short (${r1.stdout.length} bytes)`);
const d1 = JSON.parse(readFileSync(resolve(dir, 'd1.json'), 'utf8'));
const strip = (o) => { const { visual, visible, ...rest } = o; return rest; };
for (const sc of ash.scenes) {
  const after = d1.scenes.find((s) => s.id === sc.id);
  assert.deepEqual(after.rules, sc.rules, `${sc.id}: rules identical`);
  assert.equal(after.gravity, sc.gravity);
  for (const o of [...sc.objects, ...sc.prefabs]) {
    const q = [...after.objects, ...after.prefabs].find((x) => x.id === o.id);
    assert(q, `${sc.id}/${o.id} still exists`);
    const { grow, ...unused } = q.visual ?? {}; void unused;
    assert.deepEqual(strip(q), strip(o), `${sc.id}/${o.id}: everything but its picture is identical (size, hitbox, behaviours, tags)`);
  }
}
const grunt = d1.scenes.find((s) => s.id === 'arena').prefabs;
const pics = ['grunt', 'swarmer', 'spitter', 'brute'].map((id) => grunt.find((p) => p.id === id).visual.asset);
assert.equal(new Set(pics).size, 4, 'four enemy kinds have four different pictures');
for (const id of ['bullet', 'ebullet']) assert.equal(grunt.find((p) => p.id === id).visual.kind, 'image');
assert.notEqual(grunt.find((p) => p.id === 'bullet').visual.asset, grunt.find((p) => p.id === 'ebullet').visual.asset, 'friendly and hostile shots differ');
const arena = d1.scenes.find((s) => s.id === 'arena');
for (const c of ['card1', 'card2', 'card3']) assert.equal(arena.objects.find((o) => o.id === c).visual.kind, 'image', `${c} is drawn`);
for (const o of arena.objects.filter((x) => x.id.startsWith('env-'))) assert(!(o.behaviors ?? []).length, 'environment objects have no behaviours');
for (const id of ['floor', 'ring']) assert.equal(arena.objects.find((o) => o.id === id).visible, false, `${id} scenery hidden, not deleted`);
ok(`dress: ${r1.stdout.length} byte reply; rules, sizes, hitboxes, behaviours identical; 4 enemy silhouettes; shots, cards, ground drawn`);

// 4. idempotent, dry-run, abstract, theme override
const again = json(run('dress', resolve(dir, 'd1.json'), '--drawn', '--out', resolve(dir, 'd2.json')));
assert.equal(again.dressed, false, 'a second run finds nothing left to dress'); assert.deepEqual(again.changed, []);
const before = readFileSync(file, 'utf8');
const dry = json(run('dress', file, '--drawn', '--dry-run'));
assert.equal(readFileSync(file, 'utf8'), before, 'dry-run stores nothing'); assert(dry.note.includes('dryRun'));
const abs = structuredClone(ash); abs.meta.presentation = { theme: 'none', palette: 'x', seed: 0, version: 1, intent: 'abstract' };
const af = put('abs.json', abs); const absum = json(run('dress', af, '--drawn', '--out', resolve(dir, 'abs-out.json')));
assert.equal(absum.dressed, false); assert.equal(readFileSync(af, 'utf8'), JSON.stringify(abs), 'abstract game left exactly alone');
const neon = json(run('dress', file, '--drawn', '--theme', 'neon-grid', '--out', resolve(dir, 'n.json')));
assert.equal(neon.theme, 'neon-grid');
ok('dress: idempotent, dry-run read-only, abstract left alone, theme can be forced');

// 5. text over a dark outline: the readable colour must not sit on the author's dark outline (fact 3)
const lum = (hex) => { const v = parseInt(hex.slice(1), 16), c = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
let bad = 0, checked = 0;
for (const d of [d1, JSON.parse(readFileSync(resolve(dir, 'n.json'), 'utf8'))]) for (const s of d.scenes) for (const o of s.objects) if (o.visual.kind === 'text' && /^#[0-9a-f]{6}$/i.test(o.visual.color) && /^#[0-9a-f]{6}$/i.test(o.visual.outline ?? '')) { checked++; if (ratio(o.visual.color, o.visual.outline) < 2) { bad++; console.log('  weak', s.id, o.id, o.visual.color, o.visual.outline); } }
assert(checked > 5 && bad === 0, `${bad} of ${checked} outlined texts are dark on dark`);
ok(`labels: ${checked} outlined texts all contrast with their outline (was #1b1b2f on #000000)`);

// 6. export auto-dress: only when every object is still a plain shape; original untouched; --plain turns it off
const plainSize = (zip) => statSync(zip).size;
const ex1 = run('export-web', file, '--out', resolve(dir, 'dressed.zip'));
assert.equal(ex1.status, 0, ex1.stderr); assert(/Export dressed a copy/.test(ex1.stderr), 'one line says the export was dressed');
assert.equal(ex1.stderr.trim().split('\n').length, 1, 'exactly one line');
assert.equal(readFileSync(file, 'utf8'), before, 'the original file is untouched');
const ex2 = run('export-web', file, '--out', resolve(dir, 'plain.zip'), '--plain');
assert.equal(ex2.status, 0, ex2.stderr); assert(!/dressed/.test(ex2.stderr));
assert(plainSize(resolve(dir, 'dressed.zip')) > plainSize(resolve(dir, 'plain.zip')), 'the dressed export carries pictures, the plain one does not');
const ex3 = run('export-web', resolve(dir, 'd1.json'), '--out', resolve(dir, 'again.zip'));
assert(!/dressed/.test(ex3.stderr), 'an already dressed game is exported as it is');
ok('export: dresses a copy of an all-plain game (one line, original untouched); --plain and already-dressed games are exported as they are');

// 7. Lab tap receipts (real player): ignored while the scene fades in, hit nothing -> nearest tappable, accepted on a real button
const browser = await launch();
const lab = new PlaytestLab(async (project) => { const ctx = await browser.createBrowserContext(); const played = await openPage(ctx, pathToFileURL(resolve(root, 'dist/index.html')).href, { project, manual: true, freshStorage: true, viewport: { width: 360, height: 640 } }); await played.page.waitForFunction(() => window.__game); return { ...played, dispose: () => ctx.close() }; }, async () => ({ fixture: true }));
try {
  const s = await lab.start(ash, { layout: 'design' });
  const early = await lab.advance({ session: s.session, frames: 2, inputs: [{ frame: 0, type: 'tap', x: 360, y: 855 }] });
  assert.equal(early.taps.length, 1); assert.equal(early.taps[0].result, 'ignored'); assert(/first 0\.35 s/.test(early.taps[0].why), early.taps[0].why);
  const quiet = await lab.advance({ session: s.session, frames: 40 });
  assert.equal(quiet.taps, undefined, 'no taps, no receipts (responses stay small)');
  const miss = await lab.advance({ session: s.session, frames: 1, inputs: [{ frame: quiet.frame, type: 'tap', x: 30, y: 30 }] });
  assert.equal(miss.taps[0].result, 'hit nothing'); assert.equal(miss.taps[0].nearest.id, 'play'); assert(Array.isArray(miss.taps[0].nearest.centre) && miss.taps[0].nearest.distance > 0);
  const hit = await lab.advance({ session: s.session, frames: 45, inputs: [{ frame: miss.frame, type: 'tap', x: 360, y: 855 }] });
  assert.equal(hit.taps[0].result, 'accepted'); assert(hit.taps[0].hit.includes('play'));
  assert.equal(hit.scene, 'arena', 'and the tap really started the game: receipts do not change input handling');
} finally { await lab.cancel?.(lab.active?.id).catch(() => {}); await lab.closeAll?.().catch(() => {}); await browser.close(); }
ok('lab: a tap gets one short receipt (ignored while opening, nearest tappable when it misses, accepted on a button); no taps = no receipt');

console.log(`m4b-dress.smoke.mjs: ${n} groups passed.`);
process.exit(0);
