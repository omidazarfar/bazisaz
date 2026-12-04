// SCRIPTED REGRESSION, not acceptance and not adaptive play: every input frame below (including the deliberate late
// jump at frame 97 that fails, and the ACTIVATE tap) was fixed in advance from an earlier exploration. The `note`
// strings narrate the script; nothing is decided from observations. It proves the benchmark stays completable through
// the official MCP playtest tools on this engine build. It says nothing about whether the game is good to play.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { root } from '../browser.mjs';
import { sha256 } from '../playtest.mjs';
const out = resolve(root, 'test-output/benchmarks/needle-run-scripted'); mkdirSync(out, { recursive: true });
const project = JSON.parse(readFileSync(resolve(root, 'benchmarks/needle-run/project.json')));
writeFileSync(resolve(out, 'needle-run.json'), JSON.stringify(project, null, 2));
const calls = [], cliLines = [];
const client = new Client({ name: 'needle-run-scripted-regression', version: '1' });
const transport = new StdioClientTransport({ command: process.execPath, args: ['server/mcp.mjs', '--games', out], cwd: root, stderr: 'pipe', env: process.env });
let session;
try {
  await client.connect(transport);
  const call = async (name, args = {}, note) => {
    const start = performance.now();
    const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 90000 });
    assert.ok(!result.isError, JSON.stringify(result.content));
    const raw = result.content.find((c) => c.type === 'text').text;
    let data; try { data = JSON.parse(raw); } catch { data = raw; }
    calls.push({ name, arguments: args, note, milliseconds: performance.now() - start, result: data });
    const png = result.content.find((c) => c.type === 'image');
    if (png) {
      const bytes = Buffer.from(png.data, 'base64'); assert.equal(sha256(bytes), data.image.sha256);
      writeFileSync(resolve(out, `run-${data.run}-frame-${data.frame}.png`), bytes);
    }
    writeFileSync(resolve(out, 'calls.json'), JSON.stringify(calls, null, 2));
    return data;
  };
  await call('open_game', { name: 'needle-run' });
  session = (await call('start_playtest')).session;
  // Only objects alive at that moment may be named: an unknown id is an error, so screens without the runner observe all.
  const observe = (note, entityIds) => call('observe_playtest', { session, ...(entityIds ? { entityIds } : {}) }, note);
  const crossing = ['runner', 'relay', 'gate', 'finish'];
  const advance = (frames, inputs = [], note) => {
    cliLines.push({ operation: 'advance', frames, inputs });
    return call('advance_playtest', { session, frames, inputs }, note);
  };
  const hold = (frame, code, frames) => ({ frame, type: 'hold', code, frames });
  const tap = (frame, x, y) => ({ frame, type: 'tap', x, y });
  let o = await observe('Read actual title. Start through its Play button.'); assert.equal(o.scene, 'title'); assert.equal(o.frame, 0);
  await advance(25, [tap(24, 480, 385)]); o = await observe('Runner is grounded at x=100. Gap begins at 350.', crossing);
  assert.equal(o.scene, 'crossing');
  await advance(100, [hold(25, 'ArrowRight', 85), hold(97, 'Space', 5)], 'First attempt: jump too late after leaving the bank.');
  o = await observe('Physical failure observed. Retry using the normal game button; move jump earlier.');
  assert.equal(o.scene, 'failure'); assert.equal(o.variables.failures, 1);
  await advance(7, [tap(131, 480, 365)]); o = await observe('Normal retry restored runner and closed gate; failure count remains one.', crossing);
  assert.equal(o.scene, 'crossing'); assert.equal(o.variables.failures, 1);
  await advance(50, [hold(132, 'ArrowRight', 50)]); const takeoff = await observe('x=300, grounded: jump now while still on the bank.', crossing);
  assert.ok(Math.abs(takeoff.entities.find((e) => e.definition === 'runner').x - 300) < 0.1);
  await advance(25, [hold(182, 'ArrowRight', 50), hold(182, 'Space', 8)]); const air = await observe('Player is airborne above the gap; keep the already held right input.', crossing);
  assert.ok(air.entities.find((e) => e.definition === 'runner').y < 360);
  await advance(25); o = await observe('Landed at x=500; relay is ahead, gate is still closed.', crossing);
  assert.ok(o.entities.find((e) => e.definition === 'runner').grounded);
  await advance(25, [hold(232, 'ArrowRight', 25)]); o = await observe('Within relay range. Stop and choose ACTIVATE rather than walking into the locked gate.', crossing);
  assert.equal(o.variables.relayReady, 1); assert.equal(o.variables.gateOpen, 0);
  await advance(1, [tap(257, 700, 139)]); o = await observe('Relay interaction opened the gate; proceed toward the flag.', ['runner', 'relay', 'finish']);
  assert.equal(o.variables.gateOpen, 1); assert.equal(o.variables.score, 1);
  await advance(70, [hold(258, 'ArrowRight', 65)]); o = await observe('Normal completion reached after one failure and ordinary retry, same session and run.');
  assert.equal(o.scene, 'complete'); assert.equal(o.run, 0); assert.equal(o.frame, 328); assert.equal(o.variables.failures, 1);
  const initialRecord = await call('playtest_recording', { session });
  writeFileSync(resolve(out, 'continuous-recording.json'), JSON.stringify(initialRecord, null, 2));
  writeFileSync(resolve(out, 'inputs.json'), JSON.stringify(initialRecord.inputs, null, 2));
  writeFileSync(resolve(out, 'inputs.jsonl'), [...cliLines, { operation: 'observe' }, { operation: 'close' }].map((x) => JSON.stringify(x)).join('\n') + '\n');
  // Ordinary fresh re-execution, NOT snapshot restore or a determinism proof.
  await call('restart_playtest', { session });
  const normalized = initialRecord.inputs.map(({ frame, type, code, x, y }) => type === 'tap' ? { frame, type, x, y } : { frame, type, code });
  await call('advance_playtest', { session, frames: 328, inputs: normalized });
  const again = await observe('Fresh re-execution of recorded inputs: compare normal outcome, without claiming deterministic replay.');
  assert.equal(again.scene, 'complete'); assert.equal(again.variables.failures, 1);
  const closed = await call('close_playtest', { session }); assert.equal(closed.status, 'closed');
  const recording = await call('playtest_recording', { session });
  writeFileSync(resolve(out, 'recording.json'), JSON.stringify(recording, null, 2));
  const results = { scriptedRegression: 'PASS', method: 'Official MCP only; a fixed input script (late jump at frame 97 fails, normal Retry, earlier jump, relay tap, completion). No direct state edits. Not adaptive play and not evidence of entertainment value.', projectRevision: recording.projectRevision, engine: recording.engine, firstRunFrames: 328, firstRunLabSeconds: 328 / 60, humanParticipants: 0, humanRatings: null, reexecution: 'Fresh run 1 with original normalized inputs reaches complete with failures=1; not a determinism proof.', measurements: { controller: 'x=100 at frame132 → x=300 at frame182: 240 design px/s, 4px per 60Hz frame', timingAdjustment: 'late jump frame97 fails; retry jump frame182 at x300 succeeds', air: air.entities.find((e) => e.definition === 'runner'), takeoff: takeoff.entities.find((e) => e.definition === 'runner'), toolMilliseconds: calls.map(({ name, milliseconds }) => ({ name, milliseconds })) }, errors: recording.terminalErrors };
  assert.equal(results.errors.length, 0);
  writeFileSync(resolve(out, 'results.json'), JSON.stringify(results, null, 2));
  console.log(JSON.stringify({ scriptedRegression: results.scriptedRegression, frame: 328, errors: results.errors, engine: results.engine, evidence: out }));
} finally { await client.close(); }
