// Contextual interaction and keyboard keys for on-screen buttons (milestone "Good by default", increment D).
// Needs `npm run build` and Chrome.
import { blankGame, Engine } from './gametools.mjs';
import { check, finish } from './lib.mjs';

const object = (id, x, y, width, height, extra = {}) => ({ id, name: id, x, y, width, height, visual: { kind: 'rect', color: '#80ccff' }, visible: true, tags: [], behaviors: [], ...extra });
const p = blankGame('Interaction lab'); p.sound = false; p.meta.transition = 'none';
const s = p.scenes[0]; s.music = null; s.sky = 'none'; s.width = 2000;
s.objects = [
  object('floor', 0, 1000, 2000, 280, { tags: ['ground'] }),
  object('player', 100, 900, 60, 100, { tags: ['player'], behaviors: [{ type: 'body', gravity: true, solidTag: 'ground', bounce: 0, edges: 'none', oneWay: false }, { type: 'walker', speed: 400, control: 'buttons', leftTag: '', rightTag: '' }] }),
  object('lever', 500, 920, 40, 80, { behaviors: [{ type: 'interactable', prompt: 'Pull', distance: 140, by: 'player', once: true }] }),
  object('door', 640, 800, 80, 200, { behaviors: [{ type: 'interactable', prompt: 'Open', distance: 140, by: 'player' }] }),
  object('pause', 600, 40, 80, 80, { fixed: true }),
];
p.variables.push({ name: 'pulled', initial: 0, saved: false }, { name: 'opened', initial: 0, saved: false }, { name: 'paused', initial: 0, saved: false });
s.rules = [
  { id: 'pull', when: { type: 'interact', target: { by: 'id', id: 'lever' } }, condition: null, then: [{ type: 'setVariable', name: 'pulled', op: 'add', amount: 1 }] },
  { id: 'open', when: { type: 'interact', target: { by: 'id', id: 'door' } }, condition: null, then: [{ type: 'setVariable', name: 'opened', op: 'add', amount: 1 }] },
  { id: 'pause', when: { type: 'tapObject', target: { by: 'id', id: 'pause' }, key: 'KeyP' }, condition: null, then: [{ type: 'setVariable', name: 'paused', op: 'add', amount: 1 }] },
];

const engine = new Engine();
try {
  const { session } = await engine.startPlaytest(p);
  const look = async () => (await engine.playtest('observe', { session, entityIds: ['player'], variables: ['pulled', 'opened', 'paused'] })).observation;
  const press = async (code) => {
    const f = (await look()).frame;
    await engine.playtest('advance', { session, frames: 3, inputs: [{ frame: f, type: 'keyDown', code }, { frame: f + 1, type: 'keyUp', code }] });
  };
  await engine.playtest('advance', { session, frames: 30 });
  await press('KeyE');
  let o = await look();
  check('far from everything, E does nothing', o.variables.pulled === 0 && o.variables.opened === 0, JSON.stringify(o.variables));
  // Walk to the lever (centre 520); the player's centre must be within 140.
  let f = o.frame;
  await engine.playtest('advance', { session, frames: 60, inputs: [{ frame: f, type: 'hold', code: 'ArrowRight', frames: 47 }] });
  o = await look();
  await press('KeyE');
  o = await look();
  check('near the lever, E uses the lever only (the nearest)', o.variables.pulled === 1 && o.variables.opened === 0, `x=${o.entities[0].x} ${JSON.stringify(o.variables)}`);
  await press('Enter');
  o = await look();
  check('a lever that works once is not used again', o.variables.pulled === 1, JSON.stringify(o.variables));
  f = o.frame;
  await engine.playtest('advance', { session, frames: 40, inputs: [{ frame: f, type: 'hold', code: 'ArrowRight', frames: 26 }] });
  await press('Enter');
  o = await look();
  check('near the door, Enter opens it', o.variables.opened === 1, `x=${o.entities[0].x} ${JSON.stringify(o.variables)}`);
  // A tap on the door itself does the same as the key (a phone).
  f = o.frame;
  await engine.playtest('advance', { session, frames: 3, inputs: [{ frame: f, type: 'tap', x: 680, y: 900 }] });
  o = await look();
  check('a tap on the door in reach uses it too', o.variables.opened === 2, JSON.stringify(o.variables));
  await press('KeyP');
  o = await look();
  check('a button with key P is pressed by the P key', o.variables.paused === 1, JSON.stringify(o.variables));
  await press('KeyQ');
  o = await look();
  check('another key does not press it', o.variables.paused === 1);
  await engine.playtest('close', { session });
} finally {
  await engine.close();
}
finish();
