// Authoring defaults and controller profiles (milestone "Good by default", increment B).
//  1. The editor side (src/format/authoring.ts) and the MCP/CLI side (server/authoring.mjs) give the same result.
//  2. Old projects keep their behavior: a walker with only `ease` moves exactly as the old formula said.
//  3. Before/after: the same level with the legacy controller and with each profile, measured in the playtest lab.
// Needs `npm run build` and Chrome.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { blankGame, Engine } from './gametools.mjs';
import { check, finish, root } from './lib.mjs';
import * as node from '../server/authoring.mjs';

// ── 1. Both sides agree ───────────────────────────────────────────────────────────────────────────────────
const dir = mkdtempSync(join(tmpdir(), 'bazisaz-authoring-'));
const tsSource = readFileSync(resolve(root, 'src/format/authoring.ts'), 'utf8')
  .replace("import data from './authoring.json';", `import data from ${JSON.stringify(pathToFileURL(resolve(root, 'src/format/authoring.json')).href)} with { type: 'json' };`);
writeFileSync(join(dir, 'authoring.ts'), tsSource);
const ts = await import(pathToFileURL(join(dir, 'authoring.ts')).href);
const samples = [
  { behaviors: [{ type: 'walker', speed: 320, control: 'buttons', leftTag: '', rightTag: '' }, { type: 'jumper', jumpSpeed: 1100, maxJumps: 1, on: 'tap', buttonTag: '' }] },
  { behaviors: [{ type: 'walker', speed: 200, control: 'halves', leftTag: '', rightTag: '', accel: 0.5 }, { type: 'body', gravity: true }] },
  { behaviors: [{ type: 'steer', speed: 300, control: 'stick' }, { type: 'camera', lock: 'free' }] },
];
check('editor and MCP/CLI sides list the same controller profiles', JSON.stringify(ts.CONTROLLER_PROFILES) === JSON.stringify(node.CONTROLLER_PROFILES));
check('editor and MCP/CLI sides author new objects the same way', samples.every((o) => JSON.stringify(ts.authoredObject(o)) === JSON.stringify(node.authoredObject(o))));
check('editor and MCP/CLI sides apply every profile the same way', node.CONTROLLER_PROFILES.every((p) => samples.every((o) => JSON.stringify(ts.withControllerProfile(o, p)) === JSON.stringify(node.withControllerProfile(o, p)))));
const kept = node.authoredObject(samples[1]);
check('a value the author wrote is kept (accel 0.5 stays)', kept.behaviors[0].accel === 0.5 && kept.behaviors[0].decel === 0.05);
const before = { behaviors: [{ type: 'walker', speed: 320, control: 'halves', leftTag: '', rightTag: '' }] };
const changed = node.authoredObject({ behaviors: [...before.behaviors, { type: 'jumper', jumpSpeed: 900, maxJumps: 1, on: 'tap', buttonTag: '' }] }, before);
check('only a behavior new to the object gets defaults; one it already had is untouched', changed.behaviors[0].accel === undefined && changed.behaviors[1].coyote === 0.1);

// ── 2 and 3. Measured in the lab ──────────────────────────────────────────────────────────────────────────
const object = (id, x, y, width, height, extra = {}) => ({ id, name: id, x, y, width, height, visual: { kind: 'rect', color: '#80ccff' }, visible: true, tags: [], behaviors: [], ...extra });
function level(player) {
  const p = blankGame('Controller lab'); p.sound = false; p.meta.transition = 'none';
  const s = p.scenes[0]; s.music = null; s.sky = 'none'; s.width = 4000; s.rules = [];
  s.objects = [object('floor', 0, 1000, 4000, 280, { tags: ['ground'] }), object('player', 400, 900, 60, 100, { tags: ['player'], behaviors: player })];
  return p;
}
const body = { type: 'body', gravity: true, solidTag: 'ground', bounce: 0, edges: 'none', oneWay: false };
const legacy = [body, { type: 'walker', speed: 320, control: 'buttons', leftTag: '', rightTag: '' }, { type: 'jumper', jumpSpeed: 1100, maxJumps: 1, on: 'tap', buttonTag: '' }];
const engine = new Engine();
async function measure(behaviors) {
  let { session } = await engine.startPlaytest(level(behaviors));
  const vx = async () => (await engine.playtest('observe', { session, entityIds: ['player'] })).observation.entities[0];
  await engine.playtest('advance', { session, frames: 20 }); // settle on the floor
  const series = async (frames, inputs) => {
    const out = [];
    for (let f = 0; f < frames; f++) { await engine.playtest('advance', { session, frames: 1, inputs: f === 0 ? inputs : [] }); out.push(await vx()); }
    return out;
  };
  const start = (await engine.playtest('observe', { session, entityIds: ['player'] })).observation.frame;
  const run = await series(24, [{ frame: start, type: 'keyDown', code: 'ArrowRight' }]);
  const toFull = run.findIndex((e) => e.vx >= 320 * 0.9) + 1;
  const turnFrame = start + 24;
  const turn = await series(30, [{ frame: turnFrame, type: 'keyUp', code: 'ArrowRight' }, { frame: turnFrame, type: 'keyDown', code: 'ArrowLeft' }]);
  const toTurned = turn.findIndex((e) => e.vx <= -320 * 0.9) + 1;
  const stopFrame = turnFrame + 30;
  const stop = await series(24, [{ frame: stopFrame, type: 'keyUp', code: 'ArrowLeft' }]);
  const toStop = stop.findIndex((e) => e.vx === 0) + 1;
  // A short tap of jump against a held jump: how much higher the held one goes (jump control).
  const peak = async (holdFrames) => {
    await engine.playtest('advance', { session, frames: 40 });
    const f = (await engine.playtest('observe', { session, entityIds: ['player'] })).observation.frame;
    const ys = [];
    for (let i = 0; i < 25; i++) { await engine.playtest('advance', { session, frames: 2, inputs: i === 0 ? [{ frame: f, type: 'hold', code: 'Space', frames: holdFrames }] : [] }); ys.push(await vx()); }
    return Math.max(...ys.map((e) => 900 - e.y));
  };
  await engine.playtest('close', { session });
  // Jumps in a fresh session (the lab allows 128 observations a session), sampled every 2 frames.
  ({ session } = await engine.startPlaytest(level(behaviors)));
  await engine.playtest('advance', { session, frames: 20 });
  const tap = await peak(3);
  const held = await peak(40);
  await engine.playtest('close', { session });
  return { toFull, toTurned, toStop, tap: Math.round(tap), held: Math.round(held), run: run.map((e) => e.vx) };
}

try {
  // Legacy equivalence: the old walker with `ease` changed speed by speed/ease per second, clamped to the gap.
  const eased = await measure([body, { type: 'walker', speed: 320, control: 'buttons', leftTag: '', rightTag: '', ease: 0.2 }, legacy[2]]);
  let v = 0; const expected = [];
  for (let f = 0; f < 24; f++) { v += Math.max(-320 / 0.2 / 60, Math.min(320 / 0.2 / 60, 320 - v)); expected.push(v); }
  check('an old walker with only `ease` accelerates exactly as before', eased.run.every((x, i) => Math.abs(x - expected[i]) < 1e-6), `${eased.run.slice(0, 4).map((x) => x.toFixed(2))} vs ${expected.slice(0, 4).map((x) => x.toFixed(2))}`);
  const old = await measure(legacy);
  check('an old walker without ease still starts and stops instantly', old.toFull === 1 && old.toStop === 1, JSON.stringify(old));
  const rows = [['legacy (no new fields)', old]];
  for (const profile of node.CONTROLLER_PROFILES) {
    const authored = node.withControllerProfile(node.authoredObject({ behaviors: legacy.map((b) => ({ ...b })) }), profile);
    rows.push([profile, await measure(authored.behaviors)]);
  }
  const by = Object.fromEntries(rows);
  console.log('\ncontroller          frames-to-full  frames-to-turn  frames-to-stop  short-jump px  held-jump px');
  for (const [name, m] of rows) console.log(`${name.padEnd(22)}${String(m.toFull).padStart(8)}${String(m.toTurned).padStart(16)}${String(m.toStop).padStart(16)}${String(m.tap).padStart(15)}${String(m.held).padStart(14)}`);
  check('legacy has no jump control (short tap = full jump)', Math.abs(old.tap - old.held) < 5, `${old.tap} vs ${old.held}`);
  check('action profile: short tap gives a clearly lower jump than holding', by.action.tap < by.action.held * 0.75, `${by.action.tap} vs ${by.action.held}`);
  check('action profile: reaches full speed in a few frames, not instantly (2-8)', by.action.toFull >= 2 && by.action.toFull <= 8, String(by.action.toFull));
  check('precise is quicker than action, action quicker than heavy', by.precise.toFull <= by.action.toFull && by.action.toFull < by.heavy.toFull);
  check('heavy slides longer to a stop than precise', by.heavy.toStop > by.precise.toStop, `${by.heavy.toStop} vs ${by.precise.toStop}`);
  check('heavy has no jump control (variable off)', Math.abs(by.heavy.tap - by.heavy.held) < 5);
  // ── Feedback (increment C): engine moments under a profile, the feedback action, no doubles, reduced motion ──
  const feelGame = (meta) => {
    const p = level([body, ...node.authoredObject({ behaviors: legacy.slice(1).map((b) => ({ ...b })) }).behaviors]);
    Object.assign(p.meta, meta);
    const s = p.scenes[0];
    s.objects.push(object('coin', 300, 300, 60, 60, { fixed: true, tags: ['coin'] }));
    // Two rules answer the same tap with the same moment: it must be answered once.
    const tap = { type: 'tapObject', target: { by: 'id', id: 'coin' } };
    s.rules = [
      { id: 'a', when: tap, condition: null, then: [{ type: 'feedback', event: 'collect', target: 'first' }] },
      { id: 'b', when: tap, condition: null, then: [{ type: 'feedback', event: 'collect', target: 'first' }] },
    ];
    return p;
  };
  const feelRun = async (meta) => {
    const { session } = await engine.startPlaytest(feelGame(meta));
    await engine.playtest('advance', { session, frames: 30 });
    const f = (await engine.playtest('observe', { session, entityIds: ['player'] })).observation.frame;
    await engine.playtest('advance', { session, frames: 90, inputs: [{ frame: f, type: 'hold', code: 'Space', frames: 30 }, { frame: f + 75, type: 'tap', x: 330, y: 330 }] });
    const o = (await engine.playtest('observe', { session, entityIds: ['player'] })).observation;
    await engine.playtest('close', { session });
    return o.feedback;
  };
  const none = await feelRun({ feedback: undefined });
  check('without meta.feedback the engine adds nothing to a jump or landing (old games unchanged)', !none.recent.some((r) => r.event === 'jump' || r.event === 'land'), JSON.stringify(none));
  check('the feedback action answers even without a profile, once for two rules', none.recent.filter((r) => r.event === 'collect').length === 1, JSON.stringify(none.recent));
  const on = await feelRun({ feedback: 'responsive' });
  const events = on.recent.map((r) => r.event);
  check('responsive: the jump and the landing are answered', events.includes('jump') && events.includes('land'), events.join(','));
  check('responsive: a full landing shakes the screen a little', on.recent.find((r) => r.event === 'land')?.shake > 0, JSON.stringify(on.recent));
  check('responsive: two rules asking for the same moment answer once', events.filter((e) => e === 'collect').length === 1, events.join(','));
  const calm = await feelRun({ feedback: 'heavy', reducedMotion: true });
  check('reduced motion: no shake or hit-stop even under the heavy profile', calm.reducedMotion && calm.recent.length > 0 && calm.recent.every((r) => r.shake === 0 && r.hitstop === 0), JSON.stringify(calm.recent));
  const heavy = await feelRun({ feedback: 'heavy' });
  check('heavy shakes harder on landing than responsive', heavy.recent.find((r) => r.event === 'land')?.shake > on.recent.find((r) => r.event === 'land')?.shake);

  writeFileSync(resolve(root, 'test-output/controller-profiles.json'), JSON.stringify(Object.fromEntries(rows.map(([n, m]) => [n, { ...m, run: undefined }])), null, 1));
} finally {
  await engine.close();
}
finish();
