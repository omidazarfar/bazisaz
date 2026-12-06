// Small games built only from official blocks, for the encounter increment (milestone 2, B): the scenarios measured
// by encounter-scenarios.mjs and the fixtures checked by encounter.smoke.mjs. Importing this file runs nothing.
// They demonstrate general capabilities, independent of any one game; they say nothing about fun.

let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const reseed = (s = 11) => {
  seed = s;
};

export const box = (id, x, y, width, height, { color = '#888888', ...ext } = {}) => ({
  id, name: id, x: Math.round(x), y: Math.round(y), width, height, visual: { kind: 'rect', color }, tags: [], visible: true, behaviors: [], ...ext,
});

export const project = (name, scene, variables = []) => ({
  formatVersion: 3,
  meta: { name, orientation: 'portrait', width: 720, height: 1280, background: '#101820', fontFamily: 'Fredoka', transition: 'none' },
  app: { appId: 'com.example.encounter', versionCode: 1, versionName: '1.0', icon: null },
  ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
  sound: false, assets: {}, lists: [],
  variables: variables.map((n) => ({ name: n, initial: 0, saved: false })),
  startScene: 's',
  scenes: [{ id: 's', name: 's', background: null, music: null, gravity: 0, prefabs: [], rules: [], ...scene }],
});

export const freeBody = () => ({ type: 'body', gravity: false, solidTag: '', bounce: 0, edges: 'none', oneWay: false });
export const solidBody = (tag) => ({ type: 'body', gravity: false, solidTag: tag, bounce: 0, edges: 'stop', oneWay: false });
const hero = (x, y) => box('hero', x - 36, y - 36, 72, 72, { tags: ['hero'], color: '#4fc3f7', behaviors: [{ type: 'camera', lock: 'free', smooth: 0 }] });

/**
 * The chase of a crowd member. mode "old": the old centre-to-centre `spread` (80 px, as BLINKSTRIKE had); "space":
 * the size-aware spacing of increment B (16 px edge to edge); "none": no keeping apart at all.
 */
export function chase(speed, mode, extra = {}) {
  const b = { type: 'chase', targetTag: 'hero', speed, ...extra };
  if (mode === 'old') b.spread = 80;
  if (mode === 'space') b.space = 16;
  return b;
}

const SIZES = [[48, 48], [72, 60], [104, 76], [128, 82]];

/** Arena: a still player in the middle of an open 1600 px world, N chasers of four sizes and five speeds on a ring. */
export function arena(n, mode) {
  reseed();
  const W = 1600;
  const objects = [hero(W / 2, W / 2)];
  for (let i = 0; i < n; i++) {
    const [w, h] = SIZES[i % 4];
    const a = (i / n) * Math.PI * 2;
    const r = 560 + random() * 180;
    objects.push(box(`foe${i}`, W / 2 + Math.cos(a) * r - w / 2, W / 2 + Math.sin(a) * r - h / 2, w, h, { tags: ['foe'], color: '#ef5350', behaviors: [freeBody(), chase(70 + (i % 5) * 18, mode)] }));
  }
  return project(`Arena ${n} (${mode})`, { width: W, height: W, objects });
}

/**
 * Melee: N chasers that attack in turns. "old" is how a game had to do it before (contact is the attack: they all
 * press at once); "slots" uses the attack behavior with at most `slots` at once, a 0.6 s warning and a lunge.
 */
export function melee(n, mode, slots = 2) {
  reseed(23);
  const W = 1400;
  const objects = [hero(W / 2, W / 2)];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 420 + random() * 160;
    const behaviors = [freeBody(), chase(90 + (i % 3) * 20, mode === 'old' ? 'old' : 'space')];
    if (mode === 'slots') behaviors.push({ type: 'attack', targetTag: 'hero', reach: 30, slot: 'melee', prepare: 0.1, telegraph: 0.6, active: 0.25, recover: 0.5, cooldown: 1.2, lunge: 260, waitAt: 150, warnColor: '#ffeb3b' });
    objects.push(box(`brute${i}`, W / 2 + Math.cos(a) * r - 32, W / 2 + Math.sin(a) * r - 32, 64, 64, { tags: ['foe'], color: '#ef5350', behaviors }));
  }
  return project(`Melee ${n} (${mode})`, { width: W, height: W, objects, ...(mode === 'slots' ? { attackSlots: { melee: slots } } : {}) });
}

/**
 * Ranged: N shooters that keep their distance (chase stopAt 260) and fire after a warning; at most `slots` shoot at
 * once. The shot is made by a rule on attackPhase "active", so the game decides what an attack is.
 */
export function ranged(n, slots = 1) {
  reseed(31);
  const W = 1400;
  const objects = [hero(W / 2, W / 2)];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    objects.push(box(`gunner${i}`, W / 2 + Math.cos(a) * 560 - 28, W / 2 + Math.sin(a) * 560 - 28, 56, 56, {
      tags: ['foe', 'gunner'], color: '#ab47bc',
      behaviors: [freeBody(), chase(110, 'space', { stopAt: 260 }), { type: 'attack', targetTag: 'hero', reach: 300, slot: 'ranged', telegraph: 0.5, active: 0.1, recover: 0.3, cooldown: 1.5, waitAt: 320, warnColor: '#ffffff' }],
    }));
  }
  return project(`Ranged ${n}`, {
    width: W, height: W, objects, attackSlots: { ranged: slots },
    prefabs: [box('shot', 0, 0, 14, 14, { tags: ['shot'], color: '#ffffff', behaviors: [freeBody(), { type: 'chase', targetTag: 'hero', speed: 420 }, { type: 'lifetime', seconds: 1.5 }] })],
    rules: [{ id: 'fire', when: { type: 'attackPhase', target: { by: 'tag', tag: 'gunner' }, phase: 'active' }, condition: null, then: [{ type: 'spawn', prefab: 'shot', at: 'first' }] }],
  }, ['shots']);
}

/**
 * Obstacles: N chasers come at the player through a wall with one narrow gap (`gap` px). They keep apart with
 * `space` and go around walls with `avoidTag` (the grid path finding chase already has).
 */
export function obstacles(n, mode, gap = 140) {
  reseed(41);
  const W = 1400;
  const objects = [hero(W / 2, 1150), box('wallL', 0, 640, W / 2 - gap / 2, 40, { tags: ['wall'], color: '#546e7a' }), box('wallR', W / 2 + gap / 2, 640, W / 2 - gap / 2, 40, { tags: ['wall'], color: '#546e7a' })];
  for (let i = 0; i < n; i++) {
    const [w, h] = SIZES[i % 3];
    objects.push(box(`foe${i}`, 80 + random() * (W - 260), 60 + random() * 380, w, h, { tags: ['foe'], color: '#ef5350', behaviors: [solidBody('wall'), chase(100 + (i % 4) * 15, mode, { avoidTag: 'wall' })] }));
  }
  return project(`Obstacles ${n} (${mode})`, { width: W, height: 1300, objects });
}

/**
 * Spawning: a spawner drops a foe every 0.25 s around the player, with or without the spawning rules of B1 (at least
 * 220 px from the player, 24 px apart, at most 3 within 300 px, at most 12 alive, not on the wall).
 */
export function spawning(rules) {
  const W = 1400;
  const objects = [hero(W / 2, W / 2), box('wall', 400, 300, 600, 40, { tags: ['wall'], color: '#546e7a' })];
  const spawner = { type: 'spawner', prefabs: ['foe'], minInterval: 0.25, maxInterval: 0.25, spreadX: 520, spreadY: 520, everyDistance: 0 };
  if (rules) Object.assign(spawner, { awayFrom: 'hero', minDistance: 220, apart: 24, maxNearby: 3, nearbyRadius: 300, maxAlive: 12, clearOf: 'wall', tries: 12 });
  objects.push(box('maker', W / 2, W / 2, 10, 10, { color: '#000000', behaviors: [spawner] }));
  return project(`Spawning (${rules ? 'rules' : 'plain'})`, { width: W, height: W, objects, prefabs: [box('foe', 0, 0, 64, 64, { tags: ['foe'], color: '#ef5350' })] });
}

/**
 * Games as they were before increment B, deterministic (no randomness while playing), whose object positions must be
 * the same in the new engine: crowds with the old `spread`, chasers without it, path finding round walls, and spawns
 * on an object with `limit` and `count`.
 */
export function compatibility() {
  const walls = obstacles(8, 'old');
  const spawns = project('Spawns as before', {
    width: 1400, height: 1400,
    objects: [hero(700, 700), box('nest', 200, 200, 40, 40, { tags: ['nest'] })],
    prefabs: [box('bug', 0, 0, 30, 30, { tags: ['foe'], behaviors: [freeBody(), chase(120, 'old')] })],
    rules: [{ id: 'make', when: { type: 'every', seconds: 0.5 }, condition: null, then: [{ type: 'spawn', prefab: 'bug', at: { by: 'tag', tag: 'nest' }, count: 2, limit: 7 }] }],
  });
  return { arenaOld: arena(25, 'old'), arenaNone: arena(25, 'none'), walls, spawns, meleeOld: melee(10, 'old') };
}
