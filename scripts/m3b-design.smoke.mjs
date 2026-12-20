// M3.B design intelligence (B1/B2): the optional design plan (meta.design), the advisory design review, progressive
// design guides, starting structures and the CLI fixes found by the B0 friction audit. One browser engine and one MCP
// server; small synthetic projects only (no published game is needed, so CI runs it anywhere).
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { Engine, blankGame } from './gametools.mjs';
import { root } from './browser.mjs';
import { guide, recipeBook, structureBook, suggestStructure, topics } from '../server/learning.mjs';

let passed = 0;
const ok = (name, fn) => Promise.resolve().then(fn).then(() => { passed++; console.log(`ok - ${name}`); });
const dir = mkdtempSync(resolve(tmpdir(), 'm3b-design-'));
const cli = (...a) => spawnSync(process.execPath, [resolve(root, 'scripts/game.mjs'), ...a], { cwd: dir, encoding: 'utf8', env: process.env });
const recipeIds = new Set(recipeBook().recipes.map((r) => r.id));

// A Petal-Afterglow-shaped fixture: one playable scene, four fixed flowers, one patrolling thorn whose touch ends the
// run, win/lost scenes with retry, no timed change.
function garden() {
  const p = blankGame('Garden'); p.sound = false;
  const s = p.scenes[0];
  Object.assign(s, { id: 'garden', name: 'Garden', gravity: 0, sky: null, background: '#1b2238' });
  p.startScene = 'garden';
  s.objects.push({ id: 'moth', name: 'Moth', x: 300, y: 1000, width: 70, height: 70, visual: { kind: 'rect', color: '#4fc3f7' }, tags: ['player'], behaviors: [{ type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'stop', oneWay: false }, { type: 'steer', speed: 300, control: 'stick', upTag: '', downTag: '', leftTag: '', rightTag: '', face: false }] });
  for (const [i, [x, y]] of [[60, 80], [600, 80], [60, 900], [600, 900]].entries()) s.objects.push({ id: `bloom${i}`, name: `Bloom ${i}`, x, y, width: 50, height: 50, visual: { kind: 'ellipse', color: '#ff8fab' }, tags: ['bloom'], behaviors: [] });
  s.objects.push({ id: 'thorn', name: 'Thorn', x: 100, y: 500, width: 60, height: 60, visual: { kind: 'rect', color: '#e5484d' }, tags: ['thorn'], behaviors: [{ type: 'patrol', axis: 'x', distance: 500, speed: 150 }] });
  s.rules.push({ id: 'r-bloom', when: { type: 'touch', a: { by: 'id', id: 'moth' }, b: { by: 'tag', tag: 'bloom' } }, then: [{ type: 'setVariable', name: 'score', op: 'add', amount: 1 }, { type: 'destroy', target: 'second' }] });
  s.rules.push({ id: 'r-thorn', when: { type: 'touch', a: { by: 'id', id: 'moth' }, b: { by: 'tag', tag: 'thorn' } }, then: [{ type: 'goToScene', scene: 'lost' }] });
  s.rules.push({ id: 'r-win', when: { type: 'variable', name: 'score', op: '>=', value: 4 }, then: [{ type: 'goToScene', scene: 'win' }] });
  for (const id of ['win', 'lost']) p.scenes.push({ id, name: id, width: 720, height: 1280, background: '#000000', music: null, gravity: 0, sky: null, objects: [], prefabs: [], rules: [{ id: `${id}-retry`, when: { type: 'tap' }, then: [{ type: 'goToScene', scene: 'garden' }] }] });
  // Raw project JSON needs every required field (visible, condition: null, a sky choice): the MCP tools fill them in.
  for (const sc of p.scenes) { sc.sky = 'none'; for (const o of sc.objects) o.visible = true; for (const r of sc.rules) r.condition ??= null; }
  return p;
}
const plan = { genre: 'one-touch', action: 'steer the moth', objective: 'bank four blossoms before dusk', loop: ['read the thorn', 'pick a route', 'glide', 'bank'], decisions: [{ choice: 'safe rim or the thorn gap', consequence: 'the gap is faster, a touch ends the run' }], progression: 'the thorn quickens', minimal: 'one short garden on purpose' };

const engine = new Engine();
let client;
try {
  // ── Plan form: valid, minimal, invalid; validation of meta.design ──
  await ok('a compact plan and a three-field plan are valid; meta.design never blocks a valid game', async () => {
    const p = garden(); p.meta.design = plan;
    assert.equal((await engine.agent('check', p)).problems.length, 0);
    p.meta.design = { action: 'tap', objective: 'survive 30 s', loop: ['dodge', 'tap'] };
    assert.equal((await engine.agent('check', p)).problems.length, 0);
  });
  await ok('an invalid plan is a precise check problem (unknown field, missing loop, bad genre, decision, length)', async () => {
    const p = garden();
    p.meta.design = { action: 'x', objective: 'y', genre: 'racing', loop: ['one'], decisions: [{ choice: 'a' }], bogus: 1, fantasy: 'z'.repeat(241) };
    const problems = (await engine.agent('check', p)).problems.join('\n');
    for (const w of ['meta.design.bogus', 'meta.design.genre', 'meta.design.loop', 'meta.design.decisions[0].consequence', 'meta.design.fantasy']) assert(problems.includes(w), `${w} in ${problems}`);
    p.meta.design = 'a plan';
    assert((await engine.agent('check', p)).problems.some((x) => x.includes('meta.design')));
  });

  // ── The advisory review: facts, concerns, explanations; no score ──
  await ok('review of the Petal-shaped game: deterministic facts and the expected concerns, no fun score', async () => {
    const r = await engine.agent('designReview', garden());
    assert.deepEqual(r.facts.playableScenes, ['garden']);
    assert.deepEqual(r.facts.endingScenes.sort(), ['lost', 'win']);
    assert.equal(r.facts.retryFromEveryEnding, true);
    assert.equal(r.facts.perScene[0].hazards, 1);
    assert.equal(r.facts.perScene[0].instantLoss, 1);
    assert.equal(r.facts.perScene[0].timedChanges, 0);
    const ids = r.concerns.map((c) => c.id);
    for (const id of ['no-plan', 'one-unchanging-situation', 'single-threat', 'instant-loss']) assert(ids.includes(id), ids.join());
    assert(r.concerns.every((c) => ['low', 'medium'].includes(c.confidence) && c.explained === false));
    assert(r.human.length > 0 && r.runtime.length > 0);
    assert(!/"(score|fun|rating|boring)"\s*:/.test(JSON.stringify(r)), 'no score-like field');
  });
  await ok('a tap-only game with no avatar (Last Lamp shape) still has a playable scene; title and endings do not', async () => {
    // Found by the M3.B independent agent: a tap-to-burn defence game has no player-tagged object, and the review
    // reported no playable scene, no endings and no feedback.
    const p = garden();
    const s = p.scenes[0];
    s.objects = s.objects.filter((o) => o.id !== 'moth' && o.id !== 'thorn');
    s.objects.push({ id: 'lamp', name: 'Lamp', x: 330, y: 200, width: 60, height: 60, visible: true, visual: { kind: 'rect', color: '#ffd166' }, tags: ['lamp'], behaviors: [] });
    s.objects.push({ id: 'gate', name: 'Gate', x: 330, y: 1200, width: 20, height: 20, visible: true, visual: { kind: 'rect', color: '#000000' }, tags: [], behaviors: [] });
    s.prefabs.push({ id: 'shade', name: 'Shade', x: 0, y: 0, visible: true, width: 50, height: 50, visual: { kind: 'ellipse', color: '#6c5ce7' }, tags: ['shade'], behaviors: [] });
    s.rules = [
      { id: 'r-spawn', when: { type: 'every', seconds: 2 }, condition: null, then: [{ type: 'spawn', prefab: 'shade', at: { by: 'id', id: 'gate' }, scatter: 200 }] },
      { id: 'r-burn', when: { type: 'tapObject', target: { by: 'tag', tag: 'shade' } }, condition: null, then: [{ type: 'destroy', target: 'first' }, { type: 'feedback', event: 'hit', target: { by: 'id', id: 'lamp' } }] },
      { id: 'r-bite', when: { type: 'touch', a: { by: 'tag', tag: 'shade' }, b: { by: 'id', id: 'lamp' } }, condition: null, then: [{ type: 'goToScene', scene: 'lost' }] },
      { id: 'r-dawn', when: { type: 'variable', name: 'score', op: '>=', value: 10 }, condition: null, then: [{ type: 'goToScene', scene: 'win' }] },
    ];
    p.scenes.unshift({ id: 'title', name: 'Title', width: 720, height: 1280, background: '#000000', music: null, gravity: 0, sky: 'none', objects: [{ id: 'play', name: 'Play', x: 260, y: 900, width: 200, height: 80, visible: true, visual: { kind: 'rect', color: '#264653' }, tags: ['button'], behaviors: [] }], prefabs: [], rules: [{ id: 'go', when: { type: 'tapObject', target: { by: 'id', id: 'play' } }, condition: null, then: [{ type: 'goToScene', scene: 'garden' }] }] });
    p.startScene = 'title';
    assert.equal((await engine.agent('check', p)).problems.length, 0, (await engine.agent('check', p)).problems.join('\n'));
    const r = await engine.agent('designReview', p);
    assert.deepEqual(r.facts.playableScenes, ['garden']);
    assert.deepEqual(r.facts.endingScenes.sort(), ['lost', 'win']);
    assert.equal(r.facts.retryFromEveryEnding, true);
    assert(r.facts.feedbackActions >= 1);
    assert.equal(r.facts.perScene[0].timedChanges, 1);
  });
  await ok('retry per ending: a return to play is declared; restartScene in an ending only restarts that screen; mixed endings', async () => {
    // M3.B-Final review finding (b98703d): restartScene anywhere in an ending counted as a retry.
    const withEndings = (win, lost) => { const p = garden(); p.scenes.find((x) => x.id === 'win').rules[0].then = win; p.scenes.find((x) => x.id === 'lost').rules[0].then = lost; return p; };
    const back = [{ type: 'goToScene', scene: 'garden' }], self = [{ type: 'restartScene' }], nothing = [{ type: 'setVariable', name: 'score', op: 'set', amount: 0 }];
    const facts = async (p) => { const r = await engine.agent('designReview', p); return { every: r.facts.retryFromEveryEnding, by: Object.fromEntries(r.facts.endingRetry.map((e) => [e.scene, e.retry])), verified: r.facts.retryVerified, concern: r.concerns.find((c) => c.id === 'no-retry') }; };
    let f = await facts(withEndings(back, back));
    assert.deepEqual([f.every, f.by, f.verified, f.concern], [true, { win: 'declared-return', lost: 'declared-return' }, false, undefined]);
    f = await facts(withEndings(back, self));
    assert.deepEqual([f.every, f.by.lost], [false, 'restarts-ending-only']); assert(f.concern.evidence.includes('lost (restarts-ending-only)'), f.concern.evidence);
    f = await facts(withEndings(self, self));
    assert.deepEqual(f.by, { win: 'restarts-ending-only', lost: 'restarts-ending-only' }); assert(f.concern);
    f = await facts(withEndings(back, nothing));
    assert.deepEqual([f.every, f.by.lost], [false, 'missing']); assert(!f.concern.evidence.includes('win'));
    const r = await engine.agent('designReview', withEndings(back, back));
    assert(r.runtime.some((x) => /retry from it/.test(x)), 'retry is verified in the Lab, not by the declaration');
  });
  await ok('blocked taps: where a refused tapObject answers (at the tapped object, elsewhere, sound only, silent)', async () => {
    // M3.B-Final, Last Lamp: the beam's "No oil!" was drawn at the lamp while the finger was on a shade.
    const lamp = (otherwise) => { const p = garden(); const s = p.scenes[0];
      s.objects.push({ id: 'lamp', name: 'Lamp', x: 320, y: 100, width: 80, height: 80, visible: true, visual: { kind: 'ellipse', color: '#ffd166' }, tags: ['lamp'], values: { oil: 6 }, behaviors: [] });
      s.objects.push({ id: 'shade1', name: 'Shade', x: 320, y: 700, width: 70, height: 70, visible: true, health: 1, visual: { kind: 'ellipse', color: '#8a4fbf' }, tags: ['shade'], behaviors: [] });
      s.rules.push({ id: 'beam', when: { type: 'tapObject', target: { by: 'tag', tag: 'shade' } }, condition: { name: 'oil', of: { by: 'id', id: 'lamp' }, op: '>', value: 0 }, then: [{ type: 'setValue', target: { by: 'id', id: 'lamp' }, name: 'oil', op: 'subtract', amount: 1 }, { type: 'damage', target: 'first', amount: 1 }], ...(otherwise ? { otherwise } : {}) });
      return p; };
    const view = async (p) => { assert.equal((await engine.agent('check', p)).problems.length, 0, (await engine.agent('check', p)).problems.join('\n')); const r = await engine.agent('designReview', p); return { answer: r.facts.blockedTaps.find((b) => b.rule === 'beam')?.answer, concern: r.concerns.find((c) => c.id === 'blocked-tap-unexplained') }; };
    let v = await view(lamp([{ type: 'floatText', target: { by: 'id', id: 'lamp' }, text: 'No oil!', color: '#ff6b6b', size: 34 }]));
    assert.equal(v.answer, 'elsewhere'); assert(v.concern && v.concern.evidence.includes('beam (otherwise answers away'), JSON.stringify(v.concern));
    { const p = lamp([{ type: 'floatText', target: { by: 'id', id: 'lamp' }, text: 'No oil!' }]); p.meta.design = plan; assert.equal((await engine.agent('designReview', p)).concerns.find((c) => c.id === 'blocked-tap-unexplained').explained, false, 'plan.minimal does not explain away a silent tap'); }
    v = await view(lamp(null));
    assert.equal(v.answer, 'silent'); assert(v.concern.evidence.includes('beam (no otherwise)'));
    v = await view(lamp([{ type: 'floatText', target: 'first', text: 'No oil!', color: '#ff6b6b', size: 34 }, { type: 'effect', target: { by: 'id', id: 'lamp' }, kind: 'pop', seconds: 0.25 }]));
    assert.deepEqual([v.answer, v.concern], ['at-input', undefined]);
    v = await view(lamp([{ type: 'effect', target: { by: 'id', id: 'shade1' }, kind: 'pop', seconds: 0.25 }]));
    assert.equal(v.answer, 'at-input', 'an object of the tapped group, named by id, is at the input');
    v = await view(lamp([{ type: 'playSound', sound: 'click' }]));
    assert.deepEqual([v.answer, v.concern], ['sound-only', undefined]);
    // A tap rule without a condition is never "blocked".
    const p = lamp(null); delete p.scenes[0].rules.at(-1).condition; p.scenes[0].rules.at(-1).condition = null;
    assert.equal((await engine.agent('designReview', p)).facts.blockedTaps.length, 0);
  });
  await ok('a stated plan answers concerns (explained) without hiding the facts; a timed change removes "unchanging"', async () => {
    const r = await engine.agent('designReview', garden(), plan);
    assert.equal(r.intent.present, true); assert.equal(r.intent.problems.length, 0);
    assert(!r.concerns.some((c) => c.id === 'no-plan'));
    assert(r.concerns.every((c) => c.explained), JSON.stringify(r.concerns));
    const g = garden();
    g.scenes[0].rules.push({ id: 'quicken', when: { type: 'every', seconds: 5 }, condition: null, then: [{ type: 'setBehavior', target: { by: 'id', id: 'thorn' }, behavior: 'patrol', setting: 'speed', op: 'multiply', amount: 1.2 }] });
    const after = await engine.agent('designReview', g);
    assert(!after.concerns.some((c) => c.id === 'one-unchanging-situation'));
    assert.equal(after.facts.perScene[0].timedChanges, 1);
  });
  await ok('a hazard-free puzzle is not flagged for threats; counts alone never produce a verdict', async () => {
    const g = garden(); g.scenes[0].objects = g.scenes[0].objects.filter((o) => o.id !== 'thorn'); g.scenes[0].rules = g.scenes[0].rules.filter((r) => r.id !== 'r-thorn');
    const r = await engine.agent('designReview', g);
    assert(!r.concerns.some((c) => c.id === 'single-threat' || c.id === 'instant-loss'));
    assert(r.concerns.length <= 12);
  });
  await ok('a malformed plan passed to the review is reported as intent problems, never thrown', async () => {
    const r = await engine.agent('designReview', garden(), { loop: 'x' });
    assert(!r.error); assert(r.intent.problems.length >= 2); assert.equal(r.intent.plan, null);
  });

  // ── Progressive guides and starting structures ──
  await ok('read_guide topics: game-design, compose and one topic per genre skill; each small', () => {
    for (const t of ['game-design', 'compose', 'genre-arena', 'genre-platformer', 'genre-one-touch', 'genre-puzzle', 'genre-survival', 'genre-tower-defense']) {
      assert(topics().includes(t), t);
      const text = guide(t); assert(text && text.length < 6500, `${t}: ${text?.length}`);
    }
    assert.equal(guide('genre-racing'), null);
  });
  await ok('every recipe id named by the genre skills, compose and structures exists', () => {
    const named = new Set();
    for (const t of ['compose', 'genre-arena', 'genre-platformer', 'genre-one-touch', 'genre-puzzle', 'genre-survival', 'genre-tower-defense']) for (const m of guide(t).matchAll(/`([a-z0-9]+(?:-[a-z0-9]+)+)`/g)) named.add(m[1]);
    const notRecipes = new Set(['batch-edit', 'game-design', 'design-review', 'suggest-structure', 'on-screen']);
    const qualityIds = new Set([...readFileSync(resolve(root, 'src/editor/quality.ts'), 'utf8').matchAll(/id: '([a-z-]+)'/g)].map((m) => m[1]));
    const missing = [...named].filter((id) => !recipeIds.has(id) && !notRecipes.has(id) && !topics().includes(id) && !qualityIds.has(id));
    assert.deepEqual(missing, []);
    for (const s of structureBook().structures) { assert(topics().includes(s.skill)); for (const id of [...s.start, ...s.add]) assert(recipeIds.has(id), id); for (const c of s.compose) assert(guide('compose').includes(c), c); }
  });
  await ok('suggest_structure: bounded, deterministic, honest about unknown genres', () => {
    const a = suggestStructure({ genre: 'puzzle', input: 'tap' });
    assert.equal(a.matches[0].id, 'puzzle'); assert(a.matches.length <= 2);
    assert.deepEqual(a, suggestStructure({ genre: 'puzzle', input: 'tap' }));
    const u = suggestStructure({ genre: 'racing' });
    assert.equal(u.matches.length, 0); assert(u.unknown[0].includes('racing'));
    assert(JSON.stringify(suggestStructure({ genre: 'x'.repeat(5000) })).length < 2000);
    assert(['risk-reward-bonus', 'scarce-ability-recharge', 'escalating-threat'].every((id) => recipeIds.has(id)));
  });

  // ── MCP: design_review (read and save, undo), suggest_structure, read_guide ──
  const games = resolve(dir, 'games'); mkdirSync(games, { recursive: true });
  writeFileSync(resolve(games, 'garden.json'), JSON.stringify(garden()));
  client = new Client({ name: 'm3b-design', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [resolve(root, 'server/mcp.mjs'), '--games', games], env: process.env, stderr: 'pipe' }));
  const call = async (name, args = {}) => { const r = await client.callTool({ name, arguments: args }); return { ok: !r.isError, text: r.content.map((c) => c.text ?? '').join('\n'), data: r.structuredContent }; };
  await ok('MCP design_review reads, refuses an invalid plan without writing, saves a valid one as one undo step', async () => {
    assert((await call('open_game', { name: 'garden' })).ok);
    let r = await call('design_review');
    assert(r.ok && r.data.concerns.some((c) => c.id === 'no-plan'));
    r = await call('design_review', { plan: { action: 'x' }, save: true });
    assert(!r.ok && r.text.includes('Not saved'));
    assert.equal(JSON.parse(readFileSync(resolve(games, 'garden.json'), 'utf8')).meta.design, undefined);
    r = await call('design_review', { plan, save: true });
    assert(r.ok, r.text); assert.equal(r.data.intent.present, true);
    assert.deepEqual(JSON.parse(readFileSync(resolve(games, 'garden.json'), 'utf8')).meta.design, plan);
    assert((await call('undo')).ok);
    assert.equal(JSON.parse(readFileSync(resolve(games, 'garden.json'), 'utf8')).meta.design, undefined);
  });
  await ok('MCP suggest_structure and read_guide genre topics', async () => {
    const r = await call('suggest_structure', { genre: 'one-touch', input: 'hold', objective: 'collect' });
    assert(r.ok && r.data.matches[0].skill === 'genre-one-touch');
    const g = await call('read_guide', { topic: 'genre-survival' });
    assert(g.ok && g.text.startsWith('# Genre skill'));
  });

  // ── CLI: design/structure, and the B0 fixes (switch order, batch envelope, unknown operation) ──
  writeFileSync(resolve(dir, 'g.json'), JSON.stringify(garden()));
  writeFileSync(resolve(dir, 'plan.json'), JSON.stringify(plan));
  await ok('CLI design --plan --save stores meta.design; structure prints the same JSON as the tool', () => {
    let r = cli('design', 'g.json', '--plan', 'plan.json', '--save');
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(readFileSync(resolve(dir, 'g.json'), 'utf8')).meta.design, plan);
    writeFileSync(resolve(dir, 'bad.json'), JSON.stringify({ action: 'x' }));
    r = cli('design', 'g.json', '--plan', 'bad.json', '--save', '--out', 'never.json');
    assert.equal(r.status, 1); assert(!existsSync(resolve(dir, 'never.json')));
    r = cli('structure', '--genre', 'survival');
    assert.deepEqual(JSON.parse(r.stdout), suggestStructure({ genre: 'survival' }));
  });
  await ok('CLI B0 fixes: a switch before the file, the MCP batch envelope, the list of operations', () => {
    let r = cli('check', '--restricted', 'g.json');
    assert.equal(r.status, 0, r.stderr); assert(!/Tools for an agent/.test(r.stdout + r.stderr));
    const op = { op: 'updateObject', scene: 'garden', id: 'thorn', changes: { name: 'Big thorn' } };
    writeFileSync(resolve(dir, 'env.json'), JSON.stringify({ operations: [op], dryRun: true }));
    r = cli('batch', 'g.json', 'env.json');
    const out = JSON.parse(r.stdout); assert(out.ok && out.dryRun === true && out.applied === 1, r.stdout);
    assert.equal(JSON.parse(readFileSync(resolve(dir, 'g.json'), 'utf8')).scenes[0].objects.find((o) => o.id === 'thorn').name, 'Thorn');
    writeFileSync(resolve(dir, 'wrong.json'), JSON.stringify([{ op: 'addThing' }]));
    r = cli('batch', 'g.json', 'wrong.json');
    assert.equal(r.status, 1); assert(/Unknown operation type "addThing"\. Use one of: addObject/.test(JSON.parse(r.stdout).errors[0].message), r.stdout);
    writeFileSync(resolve(dir, 'wrong.json'), JSON.stringify([{ type: 'updateObject', scene: 'garden', id: 'thorn', changes: {} }]));
    r = cli('batch', 'g.json', 'wrong.json');
    assert.equal(r.status, 1); assert(JSON.parse(r.stdout).errors[0].message.includes('The kind goes in "op", not "type"'), r.stdout);
  });
  await ok('CLI batch addVariable declares a number value a rule can use in the same transaction (M3.B trial gap)', () => {
    // The independent agent could not declare "oil" from the CLI (only MCP add_value) and repurposed stock parts.
    const ops = [
      { op: 'addVariable', value: { name: 'oil', initial: 6 } },
      { op: 'addRule', scene: 'garden', value: { id: 'burn', when: { type: 'tap' }, condition: { name: 'oil', op: '>', value: 0 }, then: [{ type: 'setVariable', name: 'oil', op: 'subtract', amount: 1 }] } },
    ];
    writeFileSync(resolve(dir, 'oil.json'), JSON.stringify(ops));
    let r = cli('batch', 'g.json', 'oil.json', '--out', 'oil-game.json');
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const g = JSON.parse(readFileSync(resolve(dir, 'oil-game.json'), 'utf8'));
    assert.deepEqual(g.variables.find((v) => v.name === 'oil'), { name: 'oil', initial: 6, saved: false });
    // Without the declaration the same rule is refused and nothing is written (atomic).
    writeFileSync(resolve(dir, 'oil-missing.json'), JSON.stringify([ops[1]]));
    r = cli('batch', 'g.json', 'oil-missing.json', '--out', 'oil-bad.json');
    assert.equal(r.status, 1); assert(!existsSync(resolve(dir, 'oil-bad.json')));
    // Duplicate, bad initial, unknown field and scene are refused with the path; ifAbsent with the same value is a no-op.
    for (const [bad, code] of [[{ op: 'addVariable', value: { name: 'score' } }, 'batch.duplicate'], [{ op: 'addVariable', value: { name: 'x', initial: 'six' } }, 'batch.type'], [{ op: 'addVariable', value: { name: 'x', kind: 'text' } }, 'batch.field'], [{ op: 'addVariable', scene: 'garden', value: { name: 'x' } }, 'batch.field']]) {
      writeFileSync(resolve(dir, 'bad.json'), JSON.stringify([bad]));
      r = cli('batch', 'g.json', 'bad.json', '--dry-run');
      assert.equal(r.status, 1, JSON.stringify(bad)); assert.equal(JSON.parse(r.stdout).errors[0].code, code, r.stdout);
    }
    writeFileSync(resolve(dir, 'again.json'), JSON.stringify([{ op: 'addVariable', value: { name: 'oil', initial: 6 }, ifAbsent: true }]));
    r = cli('batch', 'oil-game.json', 'again.json', '--dry-run');
    assert.equal(r.status, 0, r.stdout);
  });
  console.log(`m3b-design: ${passed} passed`);
} finally {
  await client?.close().catch(() => {});
  await engine.close();
}
