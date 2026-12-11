// M3.B verified repair knowledge (B3). For each verified record: the minimal failing example is reproduced through
// the real engine, the official repair is applied with the official operation (batch_edit / author_art_pack), and the
// record counts as verified only if the specific failure passes and the project has no problem left; fewer errors is
// not enough (a partial repair is shown to fail the policy). Also: record validation, bounded retrieval, false-match
// rejection, version filtering, rollback, proposals (always "proposed", bounded) through MCP and the CLI.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { Engine, blankGame } from './gametools.mjs';
import { root } from './browser.mjs';
import { bookProblems, findRepairs, proposalFrom, repairBook, repairProblems, repairVerified, REPAIR_LIMITS } from '../server/repairs.mjs';

let passed = 0;
const ok = (name, fn) => Promise.resolve().then(fn).then(() => { passed++; console.log(`ok - ${name}`); });
const book = repairBook();
const record = (id) => book.records.find((r) => r.id === id);
const base = () => { const p = blankGame('Repair'); p.sound = false; p.scenes[0].sky = 'none'; return p; };
const object = (id) => ({ id, name: id, x: 100, y: 100, width: 60, height: 60, visual: { kind: 'rect', color: '#ffffff' }, tags: ['thing'], visible: true, behaviors: [] });
const dir = mkdtempSync(resolve(tmpdir(), 'm3b-repairs-'));
const engine = new Engine();
const verifiedIds = [];
let client;

/** Reproduce → retrieve by the actual message → apply the official repair → policy. */
async function verify(id, failing, repairOf) {
  const r = record(id);
  const before = (await engine.agent('check', failing)).problems;
  const found = findRepairs({ message: before[0] ?? '', formatVersion: failing.formatVersion });
  assert(found.matches.some((m) => m.id === id), `${id}: retrieved by its real message (${before[0]})`);
  const operations = repairOf(found.matches.find((m) => m.id === id).change.operations, failing);
  const made = await engine.agent('batch', failing, operations, {});
  assert(made.ok, `${id}: ${JSON.stringify(made.errors)}`);
  const after = (await engine.agent('check', made.project)).problems;
  const policy = repairVerified(r, before, after);
  assert.deepEqual(policy, { reproduced: true, specificPasses: true, clean: true, verified: true }, `${id}: ${after.join('\n')}`);
  verifiedIds.push(id);
  return made.project;
}

try {
  // ── The book and the record contract ──
  await ok('the book is valid: every record well formed, ids unique, bounded', () => {
    assert.deepEqual(bookProblems(book), []);
    assert(book.records.length <= REPAIR_LIMITS.records);
    assert(book.records.filter((r) => r.status === 'verified').length >= 5);
  });
  await ok('invalid records are refused: status, verified without a passed fixture, code-like repair, vague or unsafe signature', () => {
    const good = record('raw-sky-null');
    assert.deepEqual(repairProblems(good), []);
    const bad = (change) => repairProblems({ ...structuredClone(good), ...change }).join('\n');
    assert(bad({ status: 'trusted' }).includes('status'));
    assert(bad({ verification: { fixture: 'x', result: 'fewer-errors', policy: 'errors-decreased' } }).includes('fewer errors is not enough'));
    assert(bad({ repair: { tool: 'run_javascript', operations: [] } }).includes('repair'));
    assert(bad({ repair: { tool: 'batch_edit', operations: [{ script: 'alert(1)' }] } }).includes('code- or URL-like'));
    assert(bad({ signature: { symptoms: ['sky'] } }).includes('matches everything'));
    assert(bad({ signature: { pattern: '(a+)+$' } }).includes('nested quantifiers'));
    assert(bad({ signature: { pattern: '(?<=x)y' } }).includes('look-around'));
    assert(bad({ engine: {} }).includes('formatVersion'));
    assert(bad({ extra: 1 }).includes('Unsupported'));
    assert(bad({ rootCause: 'x'.repeat(5000) }).includes('rootCause'));
  });

  // ── Each verified record: reproduce, retrieve, repair officially, the specific failure passes ──
  await ok('raw-sky-null: reproduced, repaired with updateScene sky "none", clean', async () => {
    const p = base(); p.scenes[0].sky = null;
    await verify('raw-sky-null', p, (ops) => ops);
  });
  await ok('raw-missing-visible: reproduced, repaired with updateObject visible true, clean', async () => {
    const p = base(); const o = object('lamp'); delete o.visible; p.scenes[0].objects.push(o);
    const fixed = await verify('raw-missing-visible', p, (ops) => ops);
    assert.equal(fixed.scenes[0].objects[0].visible, true);
  });
  await ok('raw-missing-condition: reproduced, repaired with updateRule condition null, clean', async () => {
    const p = base(); p.scenes[0].rules.push({ id: 'tick', when: { type: 'tap' }, then: [{ type: 'setVariable', name: 'score', op: 'add', amount: 1 }] });
    const fixed = await verify('raw-missing-condition', p, (ops) => ops);
    assert.equal(fixed.scenes[0].rules[0].condition, null);
  });
  await ok('feedback-needs-target: reproduced, repaired with the whole then list and a target, clean', async () => {
    const p = base(); p.scenes[0].objects.push(object('lamp'));
    p.scenes[0].rules.push({ id: 'glow', when: { type: 'tapObject', target: { by: 'id', id: 'lamp' } }, condition: null, then: [{ type: 'setVariable', name: 'score', op: 'add', amount: 1 }, { type: 'feedback', event: 'collect' }] });
    await verify('feedback-needs-target', p, (ops, failing) => {
      const [op] = ops; assert.equal(op.id, 'glow'); assert.equal(op.scene, 'level-1');
      const then = structuredClone(failing.scenes[0].rules[0].then); then[1].target = 'first';
      return [{ ...op, changes: { then } }];
    });
  });
  await ok('batch-op-key: the batch error is reproduced; renaming type to op applies; the specific error is gone', async () => {
    const r = record('batch-op-key');
    const wrong = [r.failing.operation];
    const failed = await engine.agent('batch', base(), wrong, { dryRun: true });
    assert(!failed.ok);
    const found = findRepairs({ message: failed.errors[0].message, code: failed.errors[0].code });
    assert.equal(found.matches[0].id, 'batch-op-key');
    const { type, ...rest } = r.failing.operation;
    const made = await engine.agent('batch', base(), [{ op: type, ...rest }], { dryRun: true });
    assert(made.ok, JSON.stringify(made.errors));
    assert.deepEqual(repairVerified(r, failed.errors, made.errors ?? []), { reproduced: true, specificPasses: true, clean: true, verified: true });
    verifiedIds.push('batch-op-key');
  });
  await ok('art-canvas-side: author_art_pack refuses 1280 px; scaled to 1024 it is authored and keeps the object size', async () => {
    const r = record('art-canvas-side');
    const art = { width: 1280, height: 720, shapes: [{ kind: 'rect', x: 0, y: 0, width: 1280, height: 720, fill: '#223344' }, { kind: 'ellipse', x: 440, y: 240, width: 400, height: 240, fill: '#ffd23f' }] };
    const pack = (a) => ({ assets: [{ id: 'backdrop', art: a, author: 'Test', license: 'LicenseRef-Project-Owner' }] });
    const failed = await engine.agent('authorArtPack', base(), pack(art));
    assert(failed.error);
    assert.equal(findRepairs({ message: failed.errors[0].message, code: failed.errors[0].code, path: failed.errors[0].path }).matches[0]?.id, 'art-canvas-side');
    const k = 1024 / 1280, scale = (s) => Object.fromEntries(Object.entries(s).map(([key, v]) => [key, typeof v === 'number' ? Math.round(v * k) : v]));
    const made = await engine.agent('authorArtPack', base(), pack({ width: 1024, height: Math.round(720 * k), shapes: art.shapes.map(scale) }));
    assert(!made.error, made.error);
    const p = made.project; p.scenes[0].objects.push({ ...object('bg'), width: 1280, height: 720, visual: { kind: 'image', asset: 'backdrop' } });
    const after = (await engine.agent('check', p)).problems;
    assert.deepEqual(repairVerified(r, failed.errors, after), { reproduced: true, specificPasses: true, clean: true, verified: true });
    verifiedIds.push('art-canvas-side');
  });
  await ok('every verified record in the book was verified by this run (no unverified "verified")', () => {
    const want = book.records.filter((r) => r.status === 'verified').map((r) => r.id).sort();
    assert.deepEqual([...new Set(verifiedIds)].sort(), want);
    for (const id of want) assert.equal(record(id).verification.fixture, `scripts/m3b-repairs.smoke.mjs#${id}`);
  });

  // ── The policy: fewer errors is not verification (OpenGame debug-loop.ts:266-267 is not adopted) ──
  await ok('a partial repair that removes other errors but leaves the specific one is not verified', async () => {
    const p = base(); p.scenes[0].sky = null; const o = object('lamp'); delete o.visible; p.scenes[0].objects.push(o);
    const before = (await engine.agent('check', p)).problems;
    assert.equal(before.length, 2);
    // batch_edit itself refuses a result that still does not validate, so the partial edit is made by hand here.
    const refusedPartial = await engine.agent('batch', p, [{ op: 'updateObject', scene: 'level-1', id: 'lamp', changes: { visible: true } }], {});
    assert.equal(refusedPartial.ok, false);
    const partial = structuredClone(p); partial.scenes[0].objects[0].visible = true;
    const after = (await engine.agent('check', partial)).problems;
    assert(after.length < before.length);
    assert.equal(repairVerified(record('raw-sky-null'), before, after).verified, false);
    assert.equal(repairVerified(record('raw-sky-null'), [], []).verified, false, 'not reproduced: not verified');
  });
  await ok('rollback: a wrong repair leaves the project unchanged (atomic transaction)', async () => {
    const p = base(); p.scenes[0].sky = null; const json = JSON.stringify(p);
    const made = await engine.agent('batch', p, [{ op: 'updateScene', scene: 'level-1', changes: { sky: 'nowhere' } }], {});
    assert(!made.ok); assert.equal(JSON.stringify(p), json);
  });

  // ── Retrieval: bounded, false matches rejected, inactive and other versions left out ──
  await ok('retrieval: unrelated messages and vague words match nothing; deprecated and other versions are hidden', () => {
    assert.equal(findRepairs({ message: 'scene "a": object "b" has no "width", which it needs.' }).matches.length, 0);
    assert.equal(findRepairs({ symptom: 'sky' }).matches.length, 0);
    assert.equal(findRepairs({ code: 'validation.project' }).matches.length, 0);
    assert.equal(findRepairs({ message: 'Provide1–64 operations.' }).matches.length, 0, 'deprecated');
    assert.equal(findRepairs({ message: 'Provide1–64 operations.', includeInactive: true }).matches[0].id, 'cli-batch-envelope');
    assert.equal(findRepairs({ symptom: 'sky null', formatVersion: 2 }).matches.length, 0, 'other format version');
    assert.equal(findRepairs({ id: 'raw-sky-null', expand: true }).matches[0].rootCause, record('raw-sky-null').rootCause);
    const all = findRepairs({ symptom: 'required object rule visible condition target feedback batch operation type art canvas sky null width height' });
    assert(all.matches.length <= REPAIR_LIMITS.results && JSON.stringify(all).length < 8000);
  });
  await ok('proposals are always "proposed", bounded and checked for form', () => {
    const { record: r, problems } = proposalFrom({ ...structuredClone(record('raw-sky-null')), id: 'new-thing', status: 'verified' });
    assert.equal(r.status, 'proposed'); assert.equal(r.verification.result, 'unverified'); assert.deepEqual(problems, []);
    assert(proposalFrom({ id: 'x' }).problems.length > 3);
  });

  // ── MCP and CLI ──
  const games = resolve(dir, 'games'); mkdirSync(games, { recursive: true });
  const broken = base(); broken.scenes[0].sky = null; writeFileSync(resolve(games, 'broken.json'), JSON.stringify(broken));
  client = new Client({ name: 'm3b-repairs', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [resolve(root, 'server/mcp.mjs'), '--games', games], env: process.env, stderr: 'pipe' }));
  const call = async (name, args = {}) => { const r = await client.callTool({ name, arguments: args }); return { ok: !r.isError, text: r.content.map((c) => c.text ?? '').join('\n'), data: r.structuredContent }; };
  await ok('MCP: check_game names the known repair; known_repairs finds it and never changes the game', async () => {
    await call('open_game', { name: 'broken' });
    const c = await call('check_game');
    assert(!c.ok && c.text.includes('Known repairs: raw-sky-null'), c.text);
    const k = await call('known_repairs', { message: c.text.split('\n')[1] });
    assert(k.ok && k.data.matches[0].change.operations[0].scene === 'level-1', k.text);
    assert.equal(JSON.parse(readFileSync(resolve(games, 'broken.json'), 'utf8')).scenes[0].sky, null);
    assert((await call('batch_edit', { operations: k.data.matches[0].change.operations })).ok);
    assert((await call('check_game')).ok);
  });
  await ok('MCP: propose stores a proposed record in the games folder, not in the book; refuses malformed ones', async () => {
    const before = readFileSync(resolve(root, 'docs/agents/repairs.json'), 'utf8');
    const p = await call('known_repairs', { propose: { ...structuredClone(record('raw-sky-null')), id: 'agent-idea', status: 'verified' } });
    assert(p.ok, p.text);
    const stored = JSON.parse(readFileSync(resolve(games, 'REPAIR-PROPOSALS.repairs'), 'utf8'));
    assert.equal(stored.proposals[0].record.status, 'proposed');
    assert.equal(readFileSync(resolve(root, 'docs/agents/repairs.json'), 'utf8'), before);
    assert.equal((await call('known_repairs', { id: 'agent-idea' })).data.matches.length, 0);
    assert(!(await call('known_repairs', { propose: { id: 'x' } })).ok);
    assert(!(await call('list_games')).text.includes('REPAIR-PROPOSALS'));
  });
  await ok('CLI repairs: by symptom, and for each problem of a file', () => {
    const run = (...a) => spawnSync(process.execPath, [resolve(root, 'scripts/game.mjs'), 'repairs', ...a], { cwd: dir, encoding: 'utf8', env: process.env });
    assert.equal(JSON.parse(run('--symptom', 'sky null').stdout).matches[0].id, 'raw-sky-null');
    writeFileSync(resolve(dir, 'b.json'), JSON.stringify(broken));
    const out = JSON.parse(run('b.json').stdout);
    assert.equal(out.problems, 1); assert.equal(out.repairs[0].matches[0].id, 'raw-sky-null');
    assert(!existsSync(resolve(dir, 'REPAIR-PROPOSALS.repairs')));
  });
  console.log(`m3b-repairs: ${passed} passed`);
} finally {
  await client?.close().catch(() => {});
  await engine.close();
}
