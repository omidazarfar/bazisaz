#!/usr/bin/env node
// A COMPARATIVE DEMONSTRATION, not the independent experiment (that must be run by a separate agent).
// The same brief as Needle Run (cross a gap, open the way, reach the flag), built through the same agent paths
// (library pictures, parts, authoring defaults) with the Good-by-default capabilities: Kenney pictures with states,
// the action controller, feedback, a lever used where it stands, a key and a lock, two levels.
// The original benchmarks/needle-run/project.json and its 3/100 human evaluation are kept untouched.
//
//   node scripts/benchmarks/needle-run-improved.mjs        writes benchmarks/needle-run-improved/project.json
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { authoredObject, withControllerProfile } from '../../server/authoring.mjs';
import { blankGame, Engine } from '../gametools.mjs';
import { root } from '../browser.mjs';

const id = (x) => ({ by: 'id', id: x });
const rule = (rid, when, then, extra = {}) => ({ id: rid, when, condition: null, then, ...extra });

export async function buildImproved(engine) {
  let p = blankGame('Needle Run — Relay Crossing (improved demo)');
  Object.assign(p.meta, { orientation: 'landscape', width: 960, height: 540, background: '#9fd8ff', transition: 'fade', feedback: 'responsive' });
  // This demo was scored by the owner (13.5/100) as built at the end of "Good by default", before the sound mix
  // existed; it is kept exactly as it was so the score stays tied to what was played.
  delete p.meta.audio;
  p.variables.push({ name: 'hasKey', initial: 0, saved: false }, { name: 'falls', initial: 0, saved: false });
  const pic = async (picture) => {
    const made = await engine.agent('picture', p, picture);
    if (made.error) throw new Error(made.error);
    p = made.project;
    return made;
  };
  const hero = await pic('kenney:character_beige');
  const grass = await pic('kenney:block_green');
  const spikes = await pic('kenney:spikes');
  const lever = await pic('kenney:lever_left');
  await pic('kenney:lever_right');
  const doorClosed = await pic('kenney:door_closed');
  const doorClosedTop = await pic('kenney:door_closed_top');
  const doorOpen = await pic('kenney:door_open');
  const doorOpenTop = await pic('kenney:door_open_top');
  const flag = await pic('kenney:flag_green');
  const coin = await pic('kenney:coin_gold');
  const key = await pic('kenney:key_yellow');
  const lock = await pic('kenney:lock_yellow');
  const saw = await pic('kenney:saw');
  const play = await pic('btn-play');
  const bricks = await pic('kenney:bricks_grey');

  const object = (oid, x, y, w, h, visual, extra = {}) => authoredObject({ id: oid, name: oid, x, y, width: w, height: h, visual, visible: true, tags: [], behaviors: [], ...extra });
  const ground = (oid, x, y, w, h = 64) => object(oid, x, y, w, h, { kind: 'image', asset: grass.visual.asset, repeat: 'x' }, { tags: ['ground'] });
  const player = (x, y) => withControllerProfile(object('runner', x, y, 54, 74, hero.visual, { tags: ['player', 'بازیکن'], behaviors: [
    { type: 'body', gravity: true, solidTag: 'ground', bounce: 0, edges: 'none', oneWay: false },
    { type: 'walker', speed: 300, control: 'buttons', leftTag: '', rightTag: '' },
    { type: 'jumper', jumpSpeed: 760, maxJumps: 1, on: 'button', buttonTag: '' },
    { type: 'camera', lock: 'free' },
  ] }), 'action');
  const coins = (prefix, xs, y) => xs.map((x, i) => object(`${prefix}-${i + 1}`, x, y, 40, 40, coin.visual, { tags: ['coin'] }));
  const caption = (oid, text) => object(oid, 480, 24, 0, 0, { kind: 'text', text, color: '#16324f', size: 26, weight: 'bold', align: 'center' }, { fixed: true });

  // Title.
  const title = { id: 'title', name: 'Title', width: 960, height: 540, background: null, music: 'music:happy', gravity: 1800, sky: 'day', prefabs: [], objects: [
    object('title-name', 480, 110, 0, 0, { kind: 'text', text: 'NEEDLE RUN', color: '#16324f', size: 72, weight: 'bold', align: 'center' }),
    object('title-how', 480, 210, 0, 0, { kind: 'text', text: 'Pull levers, find the key, reach the flag.', color: '#16324f', size: 30, align: 'center' }),
    object('play', 425, 300, 110, 110, play.visual, { fixed: true }),
  ], rules: [rule('begin', { type: 'tapObject', target: id('play'), key: 'Enter' }, [{ type: 'resetVariables' }, { type: 'goToScene', scene: 'level-1' }])] };

  // Level 1: a gap, then a door that a lever beside it opens.
  const l1 = { id: 'level-1', name: 'Level 1 — The Lever', width: 1900, height: 540, background: null, music: 'music:happy', gravity: 1800, sky: 'day', prefabs: [], objects: [
    ground('bank-a', 0, 476, 520), ground('bank-b', 680, 476, 1220),
    object('pit', 520, 520, 160, 20, { kind: 'rect', color: '#16324f' }, { tags: ['hazard'], visible: false }),
    player(80, 380),
    ...coins('c1', [300, 600, 760], 330),
    object('lever', 960, 412, 64, 64, lever.visual, { behaviors: [{ type: 'interactable', prompt: 'Pull', distance: 120, by: 'player', once: true }] }),
    object('door-closed', 1180, 348, 64, 64, doorClosed.visual, { tags: ['ground'] }),
    object('door-closed-top', 1180, 284, 64, 64, doorClosedTop.visual, { tags: ['ground'] }),
    object('wall-1', 1180, 0, 64, 284, { kind: 'image', asset: bricks.visual.asset, repeat: 'y' }, { tags: ['ground'] }),
    object('door-open', 1180, 348, 64, 64, doorOpen.visual, { visible: false }),
    object('door-open-top', 1180, 284, 64, 64, doorOpenTop.visual, { visible: false }),
    object('flag', 1760, 412, 64, 64, flag.visual),
    caption('hint-1', 'Pull the lever to open the door'),
  ], rules: [
    rule('pull', { type: 'interact', target: id('lever') }, [
      { type: 'setImage', target: id('lever'), asset: 'kenney-lever-right-trim' },
      { type: 'destroy', target: id('door-closed') }, { type: 'destroy', target: id('door-closed-top') },
      { type: 'show', target: id('door-open') }, { type: 'show', target: id('door-open-top') },
      { type: 'feedback', event: 'interact', target: id('door-open') },
    ]),
    rule('coin-1', { type: 'touch', a: id('runner'), b: { by: 'tag', tag: 'coin' } }, [{ type: 'setVariable', name: 'score', op: 'add', amount: 1 }, { type: 'feedback', event: 'collect', target: 'second' }, { type: 'destroy', target: 'second' }]),
    rule('fall-1', { type: 'touch', a: id('runner'), b: { by: 'tag', tag: 'hazard' } }, [{ type: 'setVariable', name: 'falls', op: 'add', amount: 1 }, { type: 'feedback', event: 'death', target: 'first' }, { type: 'restartScene' }]),
    rule('done-1', { type: 'touch', a: id('runner'), b: id('flag') }, [{ type: 'feedback', event: 'victory', target: 'second' }, { type: 'goToScene', scene: 'level-2' }]),
  ] };

  // Level 2: spikes between platforms, a key up high, a lock in the way, a saw on patrol.
  const l2 = { id: 'level-2', name: 'Level 2 — Key and Lock', width: 2200, height: 540, background: null, music: 'music:happy', gravity: 1800, sky: 'day', prefabs: [], objects: [
    ground('floor-a', 0, 476, 700), ground('floor-b', 900, 476, 1300),
    ...[0, 1, 2].map((i) => object(`spikes-${i + 1}`, 700 + i * 64, 476, 64, 64, spikes.visual, { tags: ['hazard'] })),
    ...[0].map(() => object('pit-2', 892, 530, 8, 10, { kind: 'rect', color: '#16324f' }, { tags: ['hazard'], visible: false })),
    ground('ledge-1', 380, 360, 192), ground('ledge-2', 560, 250, 128),
    object('key', 600, 190, 48, 48, key.visual, { tags: ['key'] }),
    player(60, 380),
    object('saw', 1200, 420, 56, 56, saw.visual, { tags: ['hazard'], behaviors: [{ type: 'patrol', axis: 'x', distance: 220, speed: 140 }] }),
    object('lock', 1600, 412, 64, 64, lock.visual, { tags: ['ground'], behaviors: [{ type: 'interactable', prompt: 'Unlock', distance: 110, by: 'player' }] }),
    object('lock-top', 1600, 348, 64, 64, lock.visual, { tags: ['ground'] }),
    object('wall-2', 1600, 0, 64, 348, { kind: 'image', asset: bricks.visual.asset, repeat: 'y' }, { tags: ['ground'] }),
    ...coins('c2', [420, 1000, 1400], 300),
    object('flag-2', 2060, 412, 64, 64, flag.visual),
    caption('hint-2', 'Get the key, then unlock the way'),
  ], rules: [
    rule('take-key', { type: 'touch', a: id('runner'), b: id('key') }, [{ type: 'setVariable', name: 'hasKey', op: 'set', amount: 1 }, { type: 'feedback', event: 'collect', target: 'second' }, { type: 'destroy', target: 'second' }]),
    { id: 'unlock', when: { type: 'interact', target: id('lock') }, condition: { name: 'hasKey', op: '==', value: 1 }, then: [{ type: 'feedback', event: 'interact', target: id('lock') }, { type: 'destroy', target: id('lock') }, { type: 'destroy', target: id('lock-top') }], otherwise: [{ type: 'floatText', target: id('lock'), text: 'Need the key', color: '#ffffff', size: 30 }] },
    rule('coin-2', { type: 'touch', a: id('runner'), b: { by: 'tag', tag: 'coin' } }, [{ type: 'setVariable', name: 'score', op: 'add', amount: 1 }, { type: 'feedback', event: 'collect', target: 'second' }, { type: 'destroy', target: 'second' }]),
    rule('hurt-2', { type: 'touch', a: id('runner'), b: { by: 'tag', tag: 'hazard' } }, [{ type: 'setVariable', name: 'falls', op: 'add', amount: 1 }, { type: 'feedback', event: 'death', target: 'first' }, { type: 'restartScene' }]),
    rule('done-2', { type: 'touch', a: id('runner'), b: id('flag-2') }, [{ type: 'feedback', event: 'victory', target: 'second' }, { type: 'goToScene', scene: 'complete' }]),
  ] };

  const complete = { id: 'complete', name: 'Complete', width: 960, height: 540, background: null, music: 'music:happy', gravity: 1800, sky: 'day', prefabs: [], objects: [
    object('done-title', 480, 150, 0, 0, { kind: 'text', text: 'RELAY CONNECTED', color: '#16324f', size: 64, weight: 'bold', align: 'center' }),
    object('done-score', 480, 240, 0, 0, { kind: 'text', text: 'Coins {score}   Falls {falls}', color: '#16324f', size: 32, align: 'center' }),
    object('again', 425, 300, 110, 110, play.visual, { fixed: true }),
  ], rules: [rule('again', { type: 'tapObject', target: id('again'), key: 'Enter' }, [{ type: 'resetVariables' }, { type: 'goToScene', scene: 'level-1' }])] };

  p.scenes = [title, l1, l2, complete];
  p.startScene = 'title';
  // On-screen buttons for phones (a ready-made part), wired to the runner in both levels.
  for (const scene of ['level-1', 'level-2']) {
    const made = await engine.agent('part', p, scene, 'controls');
    if (made.error) throw new Error(made.error);
    p = made.project;
  }
  return p;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const engine = new Engine();
  try {
    const p = await buildImproved(engine);
    const checked = await engine.agent('check', p);
    if (checked.problems?.length) throw new Error(checked.problems.join('\n'));
    writeFileSync(resolve(root, 'benchmarks/needle-run-improved/project.json'), JSON.stringify(p, null, 1));
    console.log('Wrote benchmarks/needle-run-improved/project.json');
    console.log('Quality notes:', checked.quality.map((n) => `[${n.confidence}] ${n.id}`).join(', ') || 'none');
  } finally {
    await engine.close();
  }
}
