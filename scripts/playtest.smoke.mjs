// Isolated laboratory contract regressions. These fixtures are NOT full gameplay victories.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { Engine, blankGame } from './gametools.mjs';
import { PlaytestLab, normalizeInputs, sha256 } from './playtest.mjs';
import { root, launch, openPage } from './browser.mjs';
import { pathToFileURL } from 'node:url';

const out = resolve(root, 'test-output/phase-1a/contracts'); mkdirSync(out, { recursive: true });
let passed = 0;
const check = (name, value) => { assert.ok(value, name); passed++; console.log('PASS ' + name); };
const object = (id, x, y, width, height, extra = {}) => ({ id, name: id, x, y, width, height, visual: { kind: 'rect', color: '#80ccff' }, visible: true, tags: [], behaviors: [], ...extra });
const ref = (id) => ({ by: 'id', id });
const p = blankGame('Lab contract fixture'); p.sound = false; p.meta.transition = 'none';
const scene = p.scenes[0]; scene.music = null; scene.sky = 'none';
scene.objects = [object('floor', 0, 1000, 720, 280, { tags: ['ground'] }), object('player', 100, 920, 60, 80, { tags: ['player'], behaviors: [{ type: 'body', gravity: true, solidTag: 'ground', bounce: 0, edges: 'none', oneWay: false }, { type: 'walker', speed: 240, control: 'buttons', leftTag: '', rightTag: '' }] }), object('score-button', 300, 40, 100, 80, { fixed: true }), object('pause', 600, 40, 80, 80, { fixed: true }), object('resume', 300, 500, 100, 80, { fixed: true, screen: 'pause', z: 5 }), object('hitstop', 450, 40, 80, 80, { fixed: true }), object('slow', 450, 160, 80, 80, { fixed: true }), object('talk', 50, 160, 80, 80, { fixed: true }), object('load', 50, 300, 80, 80, { fixed: true })];
scene.prefabs = [object('orb', 0, 0, 10, 10)];
scene.rules = [
  { id: 'spawn', when: { type: 'start' }, condition: null, then: [{ type: 'spawn', prefab: 'orb', at: ref('player'), count: 2 }] },
  { id: 'score', when: { type: 'tapObject', target: ref('score-button') }, condition: null, then: [{ type: 'setVariable', name: 'score', op: 'add', amount: 1 }, { type: 'saveGame' }] },
  { id: 'pause', when: { type: 'tapObject', target: ref('pause') }, condition: null, then: [{ type: 'openScreen', screen: 'pause', pause: true }] },
  { id: 'resume', when: { type: 'tapObject', target: ref('resume') }, condition: null, then: [{ type: 'closeScreen', screen: 'pause' }] },
  { id: 'load', when: { type: 'tapObject', target: ref('load') }, condition: null, then: [{ type: 'setVariable', name: 'score', op: 'set', amount: 0 }, { type: 'loadGame', scene: scene.id }] },
  { id: 'talk', when: { type: 'tapObject', target: ref('talk') }, condition: null, then: [{ type: 'say', speaker: 'Guide', text: 'A'.repeat(1000), color: '#ffffff' }] },
  { id: 'slow', when: { type: 'tapObject', target: ref('slow') }, condition: null, then: [{ type: 'slowMotion', amount: 0.5, seconds: 0.5 }] },
  { id: 'hitstop', when: { type: 'tapObject', target: ref('hitstop') }, condition: null, then: [{ type: 'slowMotion', amount: 0, seconds: 0.1 }] },
];
let finishIdentity;
const startupLab = new PlaytestLab(async () => { throw new Error('cancelled startup must not open a player'); }, () => new Promise((r) => { finishIdentity = r; }));
const starting = startupLab.start(p);
const startupRejected = assert.rejects(starting, /cancelled/);
await startupLab.close({ cancel: true }); finishIdentity({}); await startupRejected;
check('cancellation during initialization closes cleanly before player allocation', startupLab.active === null && startupLab.last.status === 'cancelled');
const engine = new Engine();
try {
  const start = await engine.startPlaytest(p); const session = start.session;
  const obs = async (args = {}) => engine.playtest('observe', { session, entityIds: ['player', 'orb'], ...args });
  const adv = (args) => engine.playtest('advance', { session, ...args });
  let a = await obs();
  check('startup is exactly frame zero and scene time zero', a.observation.frame === 0 && a.observation.sceneTime === 0);
  await new Promise((r) => setTimeout(r, 150));
  let b = await obs();
  if(sha256(b.png)!==a.observation.image.sha256){writeFileSync(resolve(out,'frame-zero-first.png'),a.png);writeFileSync(resolve(out,'frame-zero-second.png'),b.png);console.log('Frame-zero mismatch',JSON.stringify({firstTime:a.observation.sceneTime,secondTime:b.observation.sceneTime,firstFrame:a.observation.frame,secondFrame:b.observation.frame,hashes:[a.observation.image.sha256,b.observation.image.sha256]}));}
  check('no automatic progress between calls; rendered observation is the same frame', b.observation.sceneTime === 0 && b.observation.image.frame === 0 && sha256(b.png) === a.observation.image.sha256);
  await adv({ frames: 30 });
  b = await obs();
  const orbs = b.observation.entities.filter((e) => e.definition === 'orb');
  check('spawned instances sharing one prefab have different runtime identities', orbs.length === 2 && orbs[0].instance !== orbs[1].instance);
  check('normal 60 Hz frame advancement uses the authoritative runtime', Math.abs(b.observation.sceneTime - 0.5) < 1e-8);
  await adv({ frames: 5, inputs: [{ frame: 30, type: 'hold', code: 'ArrowRight', frames: 10 }] });
  a = await obs(); const x = a.observation.entities[0].x;
  await adv({ frames: 5 }); b = await obs();
  check('key hold persists between calls', Math.abs(b.observation.entities[0].x - x - 20) < 0.01);
  await adv({ frames: 1 }); a = await obs();
  check('scheduled release is dispatched at its exact boundary', a.observation.heldKeys.length === 0 && a.observation.entities[0].vx === 0);
  const stopped = a.observation.entities[0].x;
  await adv({ frames: 1, inputs: [{ frame: 41, type: 'keyDown', code: 'ArrowRight' }, { frame: 41, type: 'keyUp', code: 'ArrowRight' }] });
  a = await obs(); check('same-frame input order is preserved', a.observation.entities[0].x === stopped);
  await assert.rejects(adv({ frames: 1, inputs: [{ frame: 42, type: 'keyDown', code: 'ArrowLeft' }, { frame: 41, type: 'keyUp', code: 'ArrowLeft' }] }), /input.frame/);
  a = await obs(); check('invalid input batch changes neither frame nor held inputs', a.observation.frame === 42 && a.observation.heldKeys.length === 0);
  await adv({ frames: 1, inputs: [{ frame: 42, type: 'tap', x: 350, y: 80 }] });
  a = await obs(); check('tap follows normal pointer handlers and fires the rule', a.observation.variables.score === 1);
  check('screenshot bytes and state carry a matching frame/hash', a.observation.image.frame === a.observation.frame && sha256(a.png) === a.observation.image.sha256);
  writeFileSync(resolve(out, 'aligned.png'), a.png);
  await adv({ frames: 1, inputs: [{ frame: 43, type: 'tap', x: 640, y: 80 }] });
  a = await obs(); check('normal pause menu pauses gameplay', a.observation.gamePaused);
  await adv({ frames: 30 }); b = await obs();
  check('lab time advances while game simulation is paused', b.observation.frame === a.observation.frame + 30 && b.observation.sceneTime === a.observation.sceneTime);
  await adv({ frames: 1, inputs: [{ frame: 74, type: 'tap', x: 350, y: 540 }] });
  a = await obs(); check('paused game accepts its normal resume UI', !a.observation.gamePaused);
  await engine.playtest('control', { session, paused: true });
  await assert.rejects(adv({ frames: 1, inputs: [{ frame: 75, type: 'keyDown', code: 'ArrowLeft' }] }), /Debug-frozen/);
  a = await obs(); check('debug freeze refuses unexpected advance and queues nothing', a.observation.frame === 75 && a.observation.pendingInputs === 0);
  await engine.playtest('control', { session, paused: false });
  await adv({ frames: 0, inputs: [{ frame: 75, type: 'keyDown', code: 'ArrowRight' }] });
  await engine.playtest('control', { session, paused: true });
  await engine.playtest('control', { session, step: true });
  a = await obs(); check('explicit debug step advances exactly one frame and dispatches due input', a.observation.frame === 76 && a.observation.debugPaused && a.observation.heldKeys.includes('ArrowRight'));
  await engine.playtest('control', { session, paused: false });
  await adv({ frames: 1, inputs: [{ frame: 76, type: 'keyUp', code: 'ArrowRight' }, { frame: 76, type: 'tap', x: 490, y: 80 }] }); a = await obs();
  await adv({ frames: 3 }); b = await obs();
  check('hit stop consumes lab time without prematurely advancing the scene', b.observation.sceneTime === a.observation.sceneTime);
  await adv({ frames: 12 }); b = await obs();
  check('hit stop expires through the existing unscaled clock', b.observation.sceneTime > a.observation.sceneTime);
  await adv({ frames: 1, inputs: [{ frame: b.observation.frame, type: 'tap', x: 490, y: 200 }] }); a = await obs();
  await adv({ frames: 12 }); b = await obs();
  check('slow motion scales scene time while lab advances at 60 Hz', Math.abs(b.observation.sceneTime - a.observation.sceneTime - 0.1) < 1e-8);
  await engine.run(p, { seconds: 0.1, hold: [] });
  await adv({ frames: 1, inputs: [{ frame: b.observation.frame, type: 'tap', x: 90, y: 340 }] }); b = await obs();
  check('independent legacy probes cannot clear an active lab saved-game storage', b.observation.variables.score === 1);
  const restarted = await engine.playtest('restart', { session }); a = await obs();
  check('explicit restart creates a new run at frame zero with fresh initialization', restarted.run === 1 && a.observation.frame === 0 && a.observation.variables.score === 0);
  const record = await engine.playtest('recording', { session });
  check('recording preserves exact normalized inputs and prior run observations', record.inputs.length >= 8 && record.observations.some((o) => o.run === 0) && record.runs.length === 2 && record.engine.playerSha256.length === 64);
  writeFileSync(resolve(out, 'recording.json'), JSON.stringify(record, null, 2));
  await adv({ frames: 1, inputs: [{ frame: 0, type: 'keyDown', code: 'ArrowRight' }] });
  const cancelled = await engine.playtest('cancel', { session });
  check('cancellation releases held inputs and terminates the session', cancelled.status === 'cancelled' && cancelled.heldKeys.length === 0);
  await assert.rejects(adv({ frames: 1 }), /active playtest/);
  const next = await engine.startPlaytest(p);
  const timed = await engine.playtest('advance', { session: next.session, seconds: 1 / 120 });
  check('bounded seconds round up to one lab frame', timed.frame === 1);
  await assert.rejects(engine.playtest('advance', { session: next.session, seconds: 31 }), /seconds/);
  await engine.playtest('advance', { session: next.session, frames: 24, inputs: [{ frame: 24, type: 'tap', x: 90, y: 200 }] });
  const talk = await engine.playtest('observe', { session: next.session });
  check('dialogue observation is bounded with explicit original length', talk.observation.debug.dialogue.text.length === 320 && talk.observation.debug.dialogue.textLength === 1000 && talk.observation.debug.dialogue.truncated);
  await new Promise((r) => setTimeout(r, 160));
  const stillTalk = await engine.playtest('observe', { session: next.session });
  check('dialogue uses the lab clock rather than model or screenshot wall time', stillTalk.observation.debug.dialogue.shown === talk.observation.debug.dialogue.shown);
  const running = engine.playtest('advance', { session: next.session, frames: 1800 });
  const rejected = assert.rejects(running, /cancel|closed|Target|Session/i);
  await new Promise((r) => setTimeout(r, 10));
  await engine.playtest('cancel', { session: next.session }); await rejected;
  check('an in-flight advance can be cancelled', true);
} finally { await engine.close(); }

// Review corrections (2026-12-04): actionable observation errors, phone layout, slower frame times, adaptive graphics.
const lab2 = new Engine();
try {
  const s1 = (await lab2.startPlaytest(p)).session;
  await assert.rejects(lab2.playtest('observe', { session: s1, entityIds: ['playr'] }), /not an object or prefab of the current scene \(did you mean "player"\?\)/);
  check('an unknown observation id is an actionable error, not an empty result', true);
  await assert.rejects(lab2.playtest('observe', { session: s1, variables: ['scor'] }), /did you mean "score"/);
  check('an unknown observation value is an actionable error', true);
  const early = await lab2.playtest('observe', { session: s1, entityIds: ['player', 'orb'] });
  check('a defined prefab with no copy alive yet is reported as absent', early.observation.absent.includes('orb') && early.observation.entities.length === 1);
  await lab2.playtest('close', { session: s1 });
  await assert.rejects(lab2.startPlaytest(p, { layout: 'tablet' }), /layout must be one of/);
  await assert.rejects(lab2.startPlaytest(p, { fps: 45 }), /fps must be/);
  check('unknown lab options are refused', true);
  const phone = (await lab2.startPlaytest(p, { layout: 'phone-portrait' })).session;
  const tall = await lab2.playtest('observe', { session: phone });
  check('phone-portrait layout fills the screen as an export does (taller view than the design)', tall.observation.view.width === p.meta.width && tall.observation.view.height > p.meta.height);
  await lab2.playtest('close', { session: phone });
  const slow = (await lab2.startPlaytest(p, { fps: 20 })).session;
  const twenty = await lab2.playtest('advance', { session: slow, frames: 20 });
  check('fps 20: one lab second, but the runtime caps each frame at 1/30 s and slows down as on a device', Math.abs(twenty.labSeconds - 1) < 1e-9 && Math.abs(twenty.sceneTime - 20 / 30) < 1e-6);
  await lab2.playtest('close', { session: slow });
  const light = (await lab2.startPlaytest(p, { fps: 15, adaptiveGraphics: true })).session;
  await lab2.playtest('advance', { session: light, frames: 75 });
  const lit = await lab2.playtest('observe', { session: light, entityIds: ['player'] });
  check('adaptiveGraphics: 5 s at 15 fps lightens the graphics as the exported player does', lit.observation.graphicsLightened === true);
  await lab2.playtest('close', { session: light });
  const plain = (await lab2.startPlaytest(p, { fps: 15 })).session;
  await lab2.playtest('advance', { session: plain, frames: 75 });
  const kept = await lab2.playtest('observe', { session: plain, entityIds: ['player'] });
  check('without adaptiveGraphics the full look is kept at any frame rate', kept.observation.graphicsLightened === false);
  await lab2.playtest('close', { session: plain });
} finally { await lab2.close(); }

const work = mkdtempSync(resolve(out, 'cli-')); const projectPath = resolve(work, 'fixture.json'); writeFileSync(projectPath, JSON.stringify(p));
const cli = spawnSync(process.execPath, ['scripts/game.mjs', 'playtest', projectPath, '--out', resolve(work, 'evidence')], { cwd: root, encoding: 'utf8', input: '{"operation":"advance","frames":30}\n{"operation":"observe","entityIds":["player"]}\n{"operation":"close"}\n', timeout: 90000 });
check('JSON-lines CLI exits cleanly and preserves a recording and screenshot', cli.status === 0 && cli.stdout.includes('screenshotPath') && JSON.parse(readFileSync(resolve(work, 'evidence/recording.json'))).status === 'closed');

const games = resolve(out, 'mcp-games'); mkdirSync(games, { recursive: true }); writeFileSync(resolve(games, 'fixture.json'), JSON.stringify(p));
const client = new Client({ name: 'lab-contract-tests', version: '1' });
const transport = new StdioClientTransport({ command: process.execPath, args: ['server/mcp.mjs', '--games', games], cwd: root, stderr: 'pipe', env: process.env });
try {
  await client.connect(transport);
  const call = async (name, args = {}) => {
    const r = await client.callTool({ name, arguments: args }, undefined, { timeout: 90000 });
    assert.ok(!r.isError, JSON.stringify(r.content));
    return { data: JSON.parse(r.content.find((c) => c.type === 'text').text), images: r.content.filter((c) => c.type === 'image') };
  };
  // Existing open_game returns prose; inspect it separately.
  const opened = await client.callTool({ name: 'open_game', arguments: { name: 'fixture' } }); assert.ok(!opened.isError);
  const start = (await call('start_playtest')).data; const session = start.session;
  const help = await client.callTool({ name: 'read_guide', arguments: { topic: 'playtest' } });
  check('MCP discovery explains the persistent playtest contract', !help.isError && help.content[0].text.includes('bazisaz-playtest/1'));
  const first = await call('observe_playtest', { session, entityIds: ['player'] });
  check('MCP returns a correlated image and frame-zero state', first.data.frame === 0 && first.images.length === 1);
  await call('advance_playtest', { session, frames: 30 });
  await call('control_playtest', { session, paused: true }); await call('control_playtest', { session, step: true });
  await call('restart_playtest', { session });
  const saved = await call('playtest_recording', { session }); check('MCP persists bounded recording inside its games folder', saved.data.runs.length === 2 && saved.data.recordingPath.startsWith(games));
  await call('close_playtest', { session });
  const next = (await call('start_playtest')).data;
  const pending = client.callTool({ name: 'advance_playtest', arguments: { session: next.session, frames: 1800 } }, undefined, { timeout: 90000 });
  await new Promise((r) => setTimeout(r, 10));
  await call('cancel_playtest', { session: next.session });
  const interrupted = await pending;
  check('MCP cancellation bypasses its authoring queue to interrupt an advance', interrupted.isError);
  check('all eight official MCP lifecycle operations work', true);
} finally { await client.close(); }

// C final resource audit: the lab draws nothing between observations, and PixiJS 8 keeps every changed (and every
// destroyed) object in its update queue until frames are drawn. advance() draws two frames at its end, so a long
// session keeps nothing of what it destroyed. Here 600 frames make and destroy two objects every 0.05 s.
{
  const churn = structuredClone(p);
  churn.scenes[0].prefabs = [object('spark', 0, 0, 8, 8, { tags: ['spark'] })];
  churn.scenes[0].rules = [{ id: 'churn', when: { type: 'every', seconds: 0.05 }, condition: null, then: [{ type: 'destroy', target: { by: 'tag', tag: 'spark' } }, { type: 'spawn', prefab: 'spark', at: ref('player'), count: 2 }] }];
  const browser = await launch();
  const lab = new PlaytestLab(async (project) => {
    const context = await browser.createBrowserContext();
    const played = await openPage(context, pathToFileURL(resolve(root, 'dist/index.html')).href, { project, viewport: { width: 360, height: 640 }, freshStorage: true, manual: true });
    await played.page.waitForFunction(() => window.__game);
    return { ...played, dispose: () => context.close() };
  }, async () => ({}));
  try {
    const { session } = await lab.start(churn);
    await lab.advance({ session, frames: 600 });
    const queued = await lab.active.page.evaluate(() => {
      const walk = (rg) => { let all = 0, destroyed = 0; for (const k in rg.childrenToUpdate) for (const x of rg.childrenToUpdate[k].list) if (x) { all++; if (x.destroyed) destroyed++; } for (const c of rg.renderGroupChildren) { const n = walk(c); all += n.all; destroyed += n.destroyed; } return { all, destroyed }; };
      return { ...walk(window.__game.app.stage.renderGroup), made: window.__game.entities.length };
    });
    check(`a 600-frame lab advance keeps no destroyed object in the renderer's update queue (queued ${queued.all}, destroyed ${queued.destroyed})`, queued.destroyed === 0);
    await lab.close({ session });
  } finally { await browser.close(); }
}

assert.throws(() => normalizeInputs([{ type: 'keyDown', frame: 0, code: 'process.exit()' }], 0, p.meta), /Unsupported key/);
check('keyboard codes accept no arbitrary executable input', true);
assert.throws(() => normalizeInputs([{ type: 'tap', frame: 0, x: -1, y: 0 }], 0, p.meta));
check('input contract rejects invalid coordinates', true);
writeFileSync(resolve(out, 'results.json'), JSON.stringify({ passed, failures: 0, purpose: 'isolated contract fixtures; not gameplay completion' }, null, 2));
console.log(`${passed} playtest checks passed.`);
