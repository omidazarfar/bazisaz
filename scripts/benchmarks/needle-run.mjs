// Engine-development fixture authoring. The resulting game contains only supported data and official assets.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { Engine, blankGame } from '../gametools.mjs';
import { sha256 } from '../playtest.mjs';

export async function buildNeedleRun(engine) {
  let project = blankGame('Needle Run — Relay Crossing');
  const operations = [];
  const picture = async (id) => {
    const start = performance.now();
    const made = await engine.agent('picture', project, id);
    if (made.error) throw new Error(made.error);
    project = made.project;
    operations.push({ operation: 'official editor picture', asset: id, milliseconds: performance.now() - start });
    return made.visual;
  };
  Object.assign(project.meta, { width: 960, height: 540, orientation: 'landscape', style: 'minimal', fontFamily: 'DM Sans', background: '#241539', transition: 'none' });
  project.sound = true;
  const visuals = {};
  for (const id of ['hero', 'coin', 'flag', 'btn-play', 'btn-restart', 'btn-pause', 'btn-left', 'btn-right', 'btn-up']) visuals[id] = await picture(id);
  const assemblyStart = performance.now();
  const object = (id, x, y, width, height, visual, extra = {}) => ({ id, name: id, x, y, width, height, visual, visible: true, tags: [], behaviors: [], ...extra });
  const text = (id, value, x, y, size = 25, extra = {}) => object(id, x, y, 0, 0, { kind: 'text', text: value, size, color: '#ffffff', weight: 'normal', align: 'center', font: 'DM Sans' }, extra);
  const rule = (id, when, then, condition = null) => ({ id, when, condition, then, group: 'Benchmark' });
  const ref = (id) => ({ by: 'id', id });
  const set = (name, amount) => ({ type: 'setVariable', name, op: 'set', amount });
  const scene = (id, name, objects, rules) => ({ id, name, width: 960, height: 540, background: null, music: 'music:calm', gravity: 1600, sky: 'dusk', objects, prefabs: [], rules });
  const go = (id) => ({ type: 'goToScene', scene: id });
  const button = (id, picture, x, y, size, tag, extra = {}) => object(id, x, y, size, size, visuals[picture], { tags: [tag], fixed: true, ...extra });
  project.variables = ['score', 'relayReady', 'gateOpen', 'failures'].map((name) => ({ name, initial: 0, saved: false }));
  const start = scene('title', 'Start', [
    text('title-name', 'NEEDLE RUN', 480, 95, 55), text('title-sub', 'Relay Crossing', 480, 165, 30),
    text('title-how', 'Jump the gap. Reach the relay, then tap ACTIVATE.', 480, 225, 22),
    text('title-controls', 'Arrows + Space, or touch controls. Failure is safe: retry.', 480, 265, 22),
    button('play', 'btn-play', 425, 330, 110, 'play'),
  ], [rule('begin', { type: 'tapObject', target: ref('play') }, [{ type: 'resetVariables' }, go('crossing')])]);
  const floor = (id, x, width) => object(id, x, 420, width, 120, { kind: 'rect', color: '#170d22', outline: '#ffbe98' }, { tags: ['ground'] });
  const game = scene('crossing', 'Crossing', [
    floor('left-bank', 0, 350), floor('right-bank', 490, 470),
    object('pit', 350, 515, 140, 25, { kind: 'rect', color: '#ff5a6e' }, { tags: ['hazard'] }),
    object('runner', 100, 360, 40, 60, visuals.hero, { tags: ['player', 'بازیکن'], behaviors: [
      { type: 'body', gravity: true, solidTag: 'ground', bounce: 0, edges: 'none', oneWay: false },
      { type: 'walker', speed: 240, control: 'buttons', leftTag: 'left', rightTag: 'right', ease: 0 },
      { type: 'jumper', jumpSpeed: 650, maxJumps: 1, on: 'button', buttonTag: 'jump', variable: false, feel: 'classic' },
      { type: 'camera', lock: 'free', smooth: 0 },
    ] }),
    object('relay', 630, 350, 55, 55, visuals.coin, { tags: ['relay'] }),
    object('gate', 770, 160, 25, 260, { kind: 'rect', color: '#ff5a6e', outline: '#ffe0e4' }, { tags: ['ground'] }),
    object('finish', 890, 340, 50, 80, visuals.flag, { tags: ['finish'] }),
    text('goal', 'Jump the gap, activate the relay, reach the flag', 480, 35, 25, { fixed: true }),
    text('relay-status', 'Relay nearby: {relayReady}  Gate open: {gateOpen}', 480, 76, 22, { fixed: true }),
    object('activate', 625, 115, 150, 48, { kind: 'rect', color: '#443652', outline: '#ffbe98', radius: 12 }, { fixed: true }),
    text('activate-label', 'ACTIVATE', 700, 128, 22, { fixed: true }),
    button('left', 'btn-left', 20, 455, 65, 'left'), button('right', 'btn-right', 100, 455, 65, 'right'), button('jump', 'btn-up', 850, 455, 65, 'jump'),
    button('pause', 'btn-pause', 880, 15, 55, 'pause-button'),
    object('pause-panel', 250, 140, 460, 220, { kind: 'rect', color: '#170d22', outline: '#ffbe98', radius: 15 }, { fixed: true, screen: 'pause', z: 5 }),
    text('pause-title', 'PAUSED', 480, 180, 36, { fixed: true, screen: 'pause', z: 6 }),
    button('resume', 'btn-play', 440, 250, 80, 'resume', { screen: 'pause', z: 6 }),
  ], [
    rule('enter', { type: 'start' }, [set('relayReady', 0), set('gateOpen', 0)]),
    rule('fell', { type: 'touch', a: ref('runner'), b: { by: 'tag', tag: 'hazard' } }, [{ type: 'setVariable', name: 'failures', op: 'add', amount: 1 }, { type: 'playSound', sound: 'lose' }, go('failure')]),
    rule('relay-near', { type: 'near', a: ref('runner'), b: ref('relay'), distance: 120 }, [set('relayReady', 1)]),
    rule('relay-away', { type: 'near', a: ref('runner'), b: ref('relay'), distance: 120, leave: true }, [set('relayReady', 0)]),
    rule('activate-relay', { type: 'tapObject', target: ref('activate') }, [set('gateOpen', 1), { type: 'destroy', target: ref('gate') }, { type: 'playSound', sound: 'powerup' }, { type: 'setVariable', name: 'score', op: 'add', amount: 1 }], { name: 'relayReady', op: '==', value: 1 }),
    rule('finish-crossing', { type: 'touch', a: ref('runner'), b: ref('finish') }, [{ type: 'playSound', sound: 'win' }, go('complete')], { name: 'gateOpen', op: '==', value: 1 }),
    rule('pause-play', { type: 'tapObject', target: ref('pause') }, [{ type: 'openScreen', screen: 'pause', pause: true }]),
    rule('resume-play', { type: 'tapObject', target: ref('resume') }, [{ type: 'closeScreen', screen: 'pause' }]),
  ]);
  const fail = scene('failure', 'Try again', [text('failure-title', 'MISSED THE CROSSING', 480, 150, 40), text('failure-tip', 'Jump before the near edge. The relay waits on the far bank.', 480, 225, 22), button('retry', 'btn-restart', 430, 315, 100, 'retry')], [rule('retry-normal', { type: 'tapObject', target: ref('retry') }, [go('crossing')])]);
  const complete = scene('complete', 'Complete', [text('complete-title', 'RELAY CONNECTED', 480, 160, 44), text('complete-score', 'Completed with {failures} missed crossing(s).', 480, 230, 25), button('again', 'btn-restart', 430, 315, 100, 'again')], [rule('again-normal', { type: 'tapObject', target: ref('again') }, [{ type: 'resetVariables' }, go('crossing')])]);
  project.scenes = [start, game, fail, complete]; project.startScene = 'title';
  operations.push({ operation: 'assemble supported declarative definitions', milliseconds: performance.now() - assemblyStart });
  const t = performance.now();
  const check = await engine.agent('check', project);
  operations.push({ operation: 'official editor check', milliseconds: performance.now() - t, result: check });
  if (check.error || check.problems.length) throw new Error(JSON.stringify(check));
  return { project, operations, projectRevision: sha256(JSON.stringify(project)), assetPolicy: 'Built-in pictures through official picture API; native shapes for terrain, gate and UI; official dusk sky, fonts, synthesis. No imports or custom artwork.' };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  const engine = new Engine();
  try {
    const result = await buildNeedleRun(engine);
    const dir = resolve('benchmarks/needle-run'); mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, 'project.json'), JSON.stringify(result.project, null, 2));
    mkdirSync(resolve('test-output/phase-0'), { recursive: true });
    writeFileSync(resolve('test-output/phase-0/authoring.json'), JSON.stringify({ ...result, project: undefined, engine: { gitHead: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), playerSha256: sha256(readFileSync('dist/index.html')), editorSha256: sha256(readFileSync('dist-editor/editor.html')) }, measuredAt: new Date().toISOString(), durationScope: 'Executed picture/check API calls and data assembly only; model reasoning and total authoring wall time not measured' }, null, 2));
    console.log(JSON.stringify({ projectRevision: result.projectRevision, operations: result.operations }));
  } finally { await engine.close(); }
}
