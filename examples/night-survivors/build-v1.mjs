// Night Survivors, FIRST VERSION (2026-11-29, engine d89e504): made with Bazisaz as it was, before the gaps were
// fixed, to find out what the engine lacked for a medium-sized game (see GAPS.md). Kept to compare; build.mjs makes
// the current game with what the engine has now. It writes the game the way an agent
// would: as one project file, from the library pictures in art.json (stored with `scripts/game.mjs picture`),
// then adds the ready-made pause menu with `scripts/game.mjs part`.
//   node examples/night-survivors/build-v1.mjs   → examples/night-survivors/v1.json
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../..');
const out = resolve(here, 'v1.json');
const art = JSON.parse(readFileSync(resolve(here, 'art.json'), 'utf8')).assets;

// ── Small helpers ───────────────────────────────────────────────────────────────────────────────
let n = 0;
const uid = (p) => `${p}-${++n}`;
const T = (tag, extra = {}) => ({ by: 'tag', tag, ...extra });
const ID = (id) => ({ by: 'id', id });
const img = (asset) => ({ kind: 'image', asset: `art-${asset}` });
const hero = (asset) => ({ kind: 'image', asset: `art-${asset}`, moveFrames: [`art-${asset}-m1`, `art-${asset}-m2`], hurtFrames: [`art-${asset}-hurt`], fps: 8, flip: true });
const obj = (id, x, y, w, h, visual, extra = {}) => ({ id, name: extra.name ?? id, x, y, width: w, height: h, visual, tags: [], visible: true, behaviors: [], ...extra });
const text = (id, x, y, words, size, extra = {}) => obj(id, x, y, 0, 0, { kind: 'text', text: words, size, color: extra.color ?? '#ffffff', align: extra.align ?? 'center', weight: extra.weight ?? 'bold', outline: extra.outline ?? '#000000' }, { fixed: true, ...extra.o });
const rect = (id, x, y, w, h, color, extra = {}) => obj(id, x, y, w, h, { kind: 'rect', color, radius: extra.radius ?? 0, ...(extra.outline ? { outline: extra.outline } : {}) }, extra.o ?? {});
const rule = (when, then, extra = {}) => ({ id: uid('r'), when, condition: null, then, ...extra });
const sub = (condition, then, extra = {}) => ({ id: uid('s'), condition, then, ...extra });
const C = (name, op, value) => ({ name, op, value });
const V = (variable) => ({ variable });
const set = (name, amount) => ({ type: 'setVariable', name, op: 'set', amount });
const add = (name, amount) => ({ type: 'setVariable', name, op: 'add', amount });
const sub_ = (name, amount) => ({ type: 'setVariable', name, op: 'subtract', amount });
const mul = (name, amount) => ({ type: 'setVariable', name, op: 'multiply', amount });
const div = (name, amount) => ({ type: 'setVariable', name, op: 'divide', amount });
const go = (scene) => ({ type: 'goToScene', scene });
const sound = (s, volume = 60) => ({ type: 'playSound', sound: s, volume });
const tapTag = (tag) => ({ type: 'tapObject', target: T(tag) });
/** A button: a rounded box and its word, both in the group `tag`, so a tap on either counts. */
const button = (id, x, y, w, h, words, color, tag, size = 44) => [
  rect(`${id}-box`, x, y, w, h, color, { radius: 26, outline: '#ffffff', o: { fixed: true, tags: [tag], shadow: true } }),
  text(`${id}-word`, x + w / 2, y + h / 2 - size * 0.62, words, size, { o: { tags: [tag] } }),
];

// ── The game's values ─────────────────────────────────────────────────────────────────────────
// The ten upgrades, in the order of the lists upName / upDesc / upLvl (1 to 10).
const UPGRADES = [
  ['wand', 'Magic Wand', 'Bolts fly at the nearest enemy'],
  ['ring', 'Knife Ring', 'Knives fly out all around'],
  ['aura', 'Garlic Aura', 'Hurts enemies close to you'],
  ['orbit', 'Holy Stars', 'Stars circle around you'],
  ['bolt', 'Lightning', 'Strikes random enemies'],
  ['speed', 'Swift Boots', 'Move faster'],
  ['vital', 'Big Heart', '+20 max health, heals 20'],
  ['magnet', 'Magnet', 'Pick up gems from further'],
  ['might', 'Might', '+10% damage'],
  ['haste', 'Haste', 'Weapons fire 8% more often'],
];
const up = (k) => `up.${UPGRADES[k - 1][0]}`;
const num = (name, initial = 0, saved = false) => ({ name, initial, saved });
const variables = [
  ...['time', 'kills', 'level', 'xp', 'xpNeed', 'xpPct', 'hp', 'maxHp', 'hpPct', 'runGold', 'bank', 'picking', 'pick', 'oldSpeed', 'alive', 'roll',
    'card1', 'card2', 'card3', 'l1', 'l2', 'l3', 'c1Next', 'c2Next', 'c3Next', 'bad', 'rerolls', 'bossAlive', 'bossHp', 'bossMax', 'bossHpPct',
    'might', 'haste', 'greed', 'char'].map((v) => num(v, v === 'char' ? 1 : 0)),
  ...UPGRADES.map(([key]) => num(`up.${key}`)),
  ...['wand', 'ring', 'aura', 'orbit', 'bolt'].map((w) => num(`dmg.${w}`)),
  ...['wand', 'ring', 'bolt'].flatMap((w) => [num(`cd.${w}`, 1), num(`t.${w}`)]),
  // Kept on the device between runs.
  num('gold', 0, true), num('owned2', 0, true), num('best.time', 0, true),
  ...['might', 'vital', 'greed'].flatMap((s) => [num(`shop.${s}`, 0, true), num(`price.${s}`, 30)]),
];
const textVariables = ['c1Name', 'c2Name', 'c3Name', 'c1Desc', 'c2Desc', 'c3Desc'].map((name) => ({ name, initial: '', saved: false }));
const lists = [
  { name: 'upName', kind: 'text', initial: UPGRADES.map((u) => u[1]) },
  { name: 'upDesc', kind: 'text', initial: UPGRADES.map((u) => u[2]) },
  { name: 'upLvl', kind: 'number', initial: UPGRADES.map(() => 0) },
];

// ── Prefabs: players (one per character and speed level), enemies, gems, shots ──────────────────
const SPEEDS = [250, 285, 320, 355, 390, 425];
const CHARS = [null, 'knight', 'cat'];
const players = [];
for (const c of [1, 2]) {
  for (let s = 0; s < SPEEDS.length; s++) {
    players.push(obj(`pl-c${c}-s${s}`, 0, 0, 80, 88, hero(CHARS[c]), {
      name: `Hero ${c} speed ${s}`,
      tags: ['player', `pc${c}s${s}`],
      behaviors: [{ type: 'steer', speed: SPEEDS[s], control: 'stick', upTag: '', downTag: '', leftTag: '', rightTag: '', face: false }, { type: 'camera', lock: 'free', smooth: 0.12 }],
      hitboxInset: 14,
      values: { hit: 0 },
    }));
  }
}
const ENEMIES = {
  bat: { pic: 'bat', w: 72, h: 38, hp: 4, speed: 120 },
  slime: { pic: 'slime', w: 66, h: 48, hp: 10, speed: 85 },
  skel: { pic: 'skeleton', w: 70, h: 70, hp: 26, speed: 105 },
  ghost: { pic: 'ghost', w: 64, h: 70, hp: 15, speed: 150 },
};
const enemyPrefabs = Object.entries(ENEMIES).map(([key, e]) => obj(`en-${key}`, 0, 0, e.w, e.h, img(e.pic), {
  name: key, tags: ['enemy'], values: { hp: e.hp }, hitboxInset: 6,
  behaviors: [{ type: 'chase', targetTag: 'player', speed: e.speed }],
}));
const bosses = [
  obj('boss1', 0, 0, 190, 122, img('ufo'), { name: 'Boss 1', tags: ['enemy', 'boss'], values: { hp: 900 }, behaviors: [{ type: 'chase', targetTag: 'player', speed: 85 }], glow: '#ff5252' }),
  obj('boss2', 0, 0, 200, 200, img('spikeball'), { name: 'Boss 2', tags: ['enemy', 'boss'], values: { hp: 2500 }, behaviors: [{ type: 'chase', targetTag: 'player', speed: 95 }, { type: 'rotate', speed: 90 }], glow: '#ff5252' }),
];
// A gem for each magnet level: the range it flies to the player from is a setting, not something a rule can change.
const gems = [0, 1, 2, 3, 4, 5].map((m) => obj(`gem-m${m}`, 0, 0, 30, 30, img('gem'), { name: `Gem magnet ${m}`, tags: ['gem'], behaviors: [{ type: 'chase', targetTag: 'player', speed: 560, range: 150 + 60 * m }] }));
const shots = [
  obj('wshot', 0, 0, 22, 22, { kind: 'ellipse', color: '#80d8ff', shade: true }, { tags: ['wshot'], glow: '#80d8ff', behaviors: [{ type: 'lifetime', seconds: 1.6 }] }),
  obj('knife', 0, 0, 42, 18, img('bullet'), { tags: ['kshot'], behaviors: [{ type: 'lifetime', seconds: 0.9 }] }),
  obj('zap', 0, 0, 150, 150, { kind: 'ellipse', color: '#fff59d' }, { tags: ['zap'], opacity: 0.55, glow: '#fff59d', behaviors: [{ type: 'lifetime', seconds: 0.18 }] }),
];

// ── The play scene ──────────────────────────────────────────────────────────────────────────────
const W = 4000;
const playObjects = [];
// Scenery, scattered by a fixed seed so the build gives the same game every time.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const DECOR = [['boulder', 150, 110], ['toadstool', 70, 77], ['flower-bush', 120, 68], ['crystal', 66, 84], ['dungeon-stone', 60, 60], ['torch', 60, 60]];
for (let i = 0; i < 90; i++) {
  const [pic, w, h] = DECOR[i % DECOR.length];
  playObjects.push(obj(`decor${i}`, Math.round(rnd() * (W - 200)), Math.round(rnd() * (W - 200)), w, h, img(pic), { name: 'scenery', opacity: 0.8 }));
}
playObjects.push(obj('home', W / 2 - 5, W / 2 - 5, 10, 10, { kind: 'rect', color: '#000000' }, { opacity: 0, name: 'start point' }));
// Where enemies come from: eight points on a ring around the player, just off the screen.
for (let i = 0; i < 8; i++) {
  const a = (i * Math.PI) / 4 + Math.PI / 8;
  playObjects.push(obj(`sp${i}`, 0, 0, 10, 10, { kind: 'rect', color: '#000000' }, { name: 'enemy gate', opacity: 0, tags: ['spawnpt'], behaviors: [{ type: 'attach', targetTag: 'player', offsetX: Math.round(35 + 780 * Math.cos(a)), offsetY: Math.round(39 + 780 * Math.sin(a)) }] }));
}
// The aura: one object for each level (a size cannot be changed around the middle of what it is stuck to).
for (let l = 1; l <= 5; l++) {
  const d = 200 + 45 * l;
  playObjects.push(obj(`aura${l}`, 0, 0, d, d, { kind: 'ellipse', color: '#b388ff' }, { name: `aura ${l}`, tags: ['aura'], visible: false, opacity: 0.22, behaviors: [{ type: 'attach', targetTag: 'player', offsetX: 40 - d / 2, offsetY: 44 - d / 2 }] }));
}
// Holy stars: a turning pivot on the player, the stars stuck to it at a distance, turning with it.
playObjects.push(obj('pivot', 0, 0, 20, 20, { kind: 'rect', color: '#000000' }, { name: 'star pivot', opacity: 0, tags: ['pivot'], behaviors: [{ type: 'attach', targetTag: 'player', offsetX: 30, offsetY: 34 }, { type: 'rotate', speed: 220 }] }));
for (let i = 0; i < 4; i++) {
  const a = (i * Math.PI) / 2;
  playObjects.push(obj(`blade${i + 1}`, 0, 0, 56, 56, img('star'), { name: `star ${i + 1}`, tags: ['blade'], visible: false, behaviors: [{ type: 'attach', targetTag: 'pivot', offsetX: Math.round(170 * Math.cos(a) - 18), offsetY: Math.round(170 * Math.sin(a) - 18), followAngle: true }] }));
}
// The HUD.
playObjects.push(
  obj('xpbar', 0, 0, 720, 22, { kind: 'bar', variable: 'xpPct', max: 100, color: '#4fc3f7', back: '#0d1b2a' }, { fixed: true }),
  obj('hpbar', 24, 40, 250, 24, { kind: 'bar', variable: 'hpPct', max: 100, color: '#ef5350', back: '#3e1010' }, { fixed: true }),
  text('lvtext', 24, 72, 'Lv {level}', 34, { align: 'left' }),
  text('clock', 360, 36, '{time:time}', 50),
  text('killtext', 575, 30, 'Kills {kills}', 30, { align: 'right' }),
  text('goldtext', 575, 68, 'Gold {runGold:int}', 30, { align: 'right', color: '#ffd54a' }),
  obj('bossbar', 110, 140, 500, 26, { kind: 'bar', variable: 'bossHpPct', max: 100, color: '#ff5252', back: '#2a0d0d' }, { fixed: true, visible: false, tags: ['bossui'] }),
  text('bosstext', 360, 172, 'BOSS', 30, { color: '#ff8a80', o: { visible: false, tags: ['bossui'] } }),
);
// The level-up choice, hidden until a level is reached.
const lvlui = (o) => ({ ...o, visible: false, tags: [...o.tags, 'lvlui'] });
playObjects.push(
  lvlui(rect('lv-dim', 0, 0, 720, 1280, '#05070f', { o: { fixed: true, opacity: 0.78 } })),
  lvlui(text('lv-title', 360, 220, 'LEVEL UP!', 76, { color: '#ffd54a' })),
  lvlui(text('lv-hint', 360, 310, 'Choose one', 34, { color: '#cfd8dc', weight: 'normal' })),
);
for (const c of [1, 2, 3]) {
  const y = 380 + (c - 1) * 250;
  playObjects.push(
    lvlui(rect(`card${c}-box`, 70, y, 580, 210, '#263055', { radius: 28, outline: '#ffd54a', o: { fixed: true, tags: [`card${c}`], shadow: true } })),
    lvlui(text(`card${c}-name`, 360, y + 34, `{c${c}Name}`, 46, { o: { tags: [`card${c}`] } })),
    lvlui(text(`card${c}-lvl`, 360, y + 96, `Level {c${c}Next}`, 32, { color: '#ffd54a', o: { tags: [`card${c}`] } })),
    lvlui(text(`card${c}-desc`, 360, y + 146, `{c${c}Desc}`, 28, { color: '#cfd8dc', weight: 'normal', o: { tags: [`card${c}`] } })),
  );
}

// ── The play scene's rules ────────────────────────────────────────────────────────────────────────
const call = (name, a1) => ({ type: 'call', name, ...(a1 !== undefined ? { a1 } : {}) });
const hp = (tag, dmgVar) => rule({ type: 'touch', a: T(tag), b: T('enemy') }, [{ type: 'setValue', target: 'second', name: 'hp', op: 'subtract', amount: V(dmgVar) }, { type: 'flash', target: 'second', color: '#ffffff', seconds: 0.08 }]);
const playRules = [];

// Start of a run: every run value from scratch, the starting weapon of the character, the hero.
playRules.push(rule({ type: 'start' }, [
  ...['picking', 'xp', 'kills', 'runGold', 'time', 'bossAlive', 'bad', 'rerolls'].map((v) => set(v, 0)),
  set('level', 1), set('xpNeed', 5),
  ...UPGRADES.map(([key]) => set(`up.${key}`, 0)),
  ...['wand', 'ring', 'bolt'].map((w) => set(`t.${w}`, 0)),
  set('maxHp', V('shop.vital')), mul('maxHp', 25), add('maxHp', 100), set('hp', V('maxHp')),
], { sub: [
  sub(C('char', '==', 1), [set('up.wand', 1), { type: 'spawn', prefab: 'pl-c1-s0', at: ID('home') }]),
  sub(C('char', '==', 2), [set('up.ring', 1), { type: 'spawn', prefab: 'pl-c2-s0', at: ID('home') }]),
  sub(null, [call('recompute')]),
] }));

// Everything that follows from the upgrades: damage, cooldowns, the aura and the stars shown. (No formulas: each
// value is worked out one step at a time.)
const formula = (name, from, times, plus, then = []) => [set(name, V(from)), mul(name, times), add(name, plus), ...then];
playRules.push(rule({ type: 'called', name: 'recompute' }, [
  set('might', V('up.might')), add('might', V('shop.might')), mul('might', 0.1), add('might', 1),
  set('haste', V('up.haste')), mul('haste', -0.08), add('haste', 1),
  ...formula('dmg.wand', 'up.wand', 3, 6, [mul('dmg.wand', V('might'))]),
  ...formula('dmg.ring', 'up.ring', 2, 4, [mul('dmg.ring', V('might'))]),
  ...formula('dmg.aura', 'up.aura', 1.5, 2, [mul('dmg.aura', V('might'))]),
  ...formula('dmg.orbit', 'up.orbit', 3, 5, [mul('dmg.orbit', V('might'))]),
  ...formula('dmg.bolt', 'up.bolt', 6, 12, [mul('dmg.bolt', V('might'))]),
  ...formula('cd.wand', 'up.wand', -0.1, 1.0, [mul('cd.wand', V('haste'))]),
  ...formula('cd.ring', 'up.ring', -0.15, 2.2, [mul('cd.ring', V('haste'))]),
  ...formula('cd.bolt', 'up.bolt', -0.3, 3.0, [mul('cd.bolt', V('haste'))]),
  { type: 'hide', target: T('aura') }, { type: 'hide', target: T('blade') },
], { sub: [
  ...[1, 2, 3, 4, 5].map((l) => sub(C('up.aura', '==', l), [{ type: 'show', target: ID(`aura${l}`) }])),
  ...[1, 2, 3, 4].map((b) => sub(C('up.orbit', '>=', b), [{ type: 'show', target: ID(`blade${b}`) }])),
] }));

// A level: the upgrade chosen goes up; Swift Boots swap the hero for a faster copy (a speed cannot be changed by a rule).
playRules.push(rule({ type: 'called', name: 'apply', in1: 'pick' }, [], { sub: [
  ...UPGRADES.map(([key], i) => {
    const k = i + 1;
    if (key === 'speed') {
      return sub(C('pick', '==', k), [set('oldSpeed', V('up.speed')), add('up.speed', 1)], { sub: [1, 2].flatMap((c) => [0, 1, 2, 3, 4].map((s) =>
        sub(C('char', '==', c), [{ type: 'spawn', prefab: `pl-c${c}-s${s + 1}`, at: T(`pc${c}s${s}`) }, { type: 'destroy', target: T(`pc${c}s${s}`) }], { also: [C('oldSpeed', '==', s)] }))) });
    }
    if (key === 'vital') return sub(C('pick', '==', k), [add('up.vital', 1), add('maxHp', 20), add('hp', 20)]);
    return sub(C('pick', '==', k), [add(`up.${key}`, 1)]);
  }),
  sub(null, [call('recompute'), sound('powerup', 50)]),
] }));

// The choice of three: rolled, then rolled again (a step later, by a message) until they are three different
// upgrades that are not at level 5. There is no "pick N different from a list", and no loops.
playRules.push(rule({ type: 'called', name: 'offer' }, [
  { type: 'listRemove', list: 'upLvl', which: 'all' },
  ...UPGRADES.map(([key]) => ({ type: 'listAdd', list: 'upLvl', value: V(`up.${key}`), text: '' })),
  set('rerolls', 0),
  set('card1', { random: [1, 10] }), set('card2', { random: [1, 10] }), set('card3', { random: [1, 10] }),
  { type: 'send', name: 'reroll' },
]));
const reroll = (c) => [set(`card${c}`, { random: [1, 10] }), set('bad', 1)];
playRules.push(rule({ type: 'message', name: 'reroll' }, [
  ...[1, 2, 3].map((c) => ({ type: 'listGet', list: 'upLvl', at: V(`card${c}`), into: `l${c}` })),
  set('bad', 0), add('rerolls', 1),
], { sub: [
  sub(C('l1', '>=', 5), reroll(1)),
  sub(C('l2', '>=', 5), reroll(2)),
  sub(C('card2', '==', V('card1')), reroll(2)),
  sub(C('l3', '>=', 5), reroll(3)),
  sub(C('card3', '==', V('card1')), reroll(3)),
  sub(C('card3', '==', V('card2')), reroll(3)),
  sub(C('bad', '==', 1), [{ type: 'send', name: 'reroll' }], {
    also: [C('rerolls', '<', 80)],
    otherwise: [
      ...[1, 2, 3].flatMap((c) => [
        { type: 'listGet', list: 'upName', at: V(`card${c}`), into: `c${c}Name` },
        { type: 'listGet', list: 'upDesc', at: V(`card${c}`), into: `c${c}Desc` },
        { type: 'listGet', list: 'upLvl', at: V(`card${c}`), into: `c${c}Next` }, add(`c${c}Next`, 1),
      ]),
      { type: 'show', target: T('lvlui') }, sound('win', 50), { type: 'pause' },
    ],
  }),
] }));
for (const c of [1, 2, 3]) {
  playRules.push(rule(tapTag(`card${c}`), [call('apply', V(`card${c}`)), { type: 'hide', target: T('lvlui') }, set('picking', 0), { type: 'resume' }], { condition: C('picking', '==', 1) }));
}

// Every tenth of a second: weapons on their own clocks, the level-up, the bars.
const weapon = (key, fire) => sub(C(`up.${key}`, '>=', 1), [add(`t.${key}`, 0.1)], { sub: [
  sub(C(`t.${key}`, '>=', V(`cd.${key}`)), [set(`t.${key}`, 0)], { sub: [1, 2, 3, 4, 5].map((l) => sub(C(`up.${key}`, '==', l), fire(l))) }),
] });
const WAND_COUNT = [0, 1, 1, 2, 2, 3];
playRules.push(rule({ type: 'every', seconds: 0.1 }, [], { sub: [
  weapon('wand', (l) => [{ type: 'shoot', from: T('player'), prefab: 'wshot', pattern: 'aimed', count: WAND_COUNT[l], direction: 0, spread: 20, speed: 760, aimTag: 'enemy' }, sound('laser', 20)]),
  weapon('ring', (l) => [{ type: 'shoot', from: T('player'), prefab: 'knife', pattern: 'ring', count: 4 + 2 * l, direction: 0, spread: 0, speed: 620, aimTag: '' }]),
  weapon('bolt', (l) => [...Array.from({ length: l }, () => ({ type: 'spawn', prefab: 'zap', at: T('enemy', { pick: 'random' }) })), sound('boom', 25)]),
  sub(C('xp', '>=', V('xpNeed')), [set('picking', 1), add('level', 1), sub_('xp', V('xpNeed')), mul('xpNeed', 1.15), add('xpNeed', 2), call('offer')], { also: [C('picking', '==', 0)] }),
  sub(null, [set('xpPct', V('xp')), mul('xpPct', 100), div('xpPct', V('xpNeed')), set('hpPct', V('hp')), mul('hpPct', 100), div('hpPct', V('maxHp'))]),
  sub(C('bossAlive', '==', 1), [set('bossHp', { value: 'hp', of: T('boss') }), set('bossHpPct', V('bossHp')), mul('bossHpPct', 100), div('bossHpPct', V('bossMax'))]),
] }));

// Hurt: no condition can ask "is the player touching an enemy", so a value is set on the player when it overlaps one.
playRules.push(rule({ type: 'every', seconds: 0.5 }, [
  { type: 'setValue', target: T('player'), name: 'hit', op: 'set', amount: 0 },
  { type: 'setValue', target: T('player', { spot: { is: 'on', tag: 'enemy' } }), name: 'hit', op: 'set', amount: 1 },
], { sub: [sub({ of: T('player'), name: 'hit', op: '==', value: 1 }, [sub_('hp', 4), { type: 'flash', target: T('player'), color: '#ff1744', seconds: 0.15 }, sound('hit', 40)])] }));
playRules.push(rule({ type: 'variable', name: 'hp', op: '<=', value: 0 }, [call('endRun'), go('over')]));

// The aura: every half second, whatever stands in it.
playRules.push(rule({ type: 'every', seconds: 0.5 }, [{ type: 'setValue', target: T('enemy', { spot: { is: 'on', tag: 'aura' } }), name: 'hp', op: 'subtract', amount: V('dmg.aura') }], { condition: C('up.aura', '>=', 1) }));

// Hits.
playRules.push(
  rule({ type: 'touch', a: T('wshot'), b: T('enemy') }, [{ type: 'setValue', target: 'second', name: 'hp', op: 'subtract', amount: V('dmg.wand') }, { type: 'destroy', target: 'first' }, { type: 'flash', target: 'second', color: '#ffffff', seconds: 0.08 }]),
  hp('kshot', 'dmg.ring'), hp('zap', 'dmg.bolt'), hp('blade', 'dmg.orbit'),
);

// Deaths: bosses first (the general rule takes the object away).
playRules.push(rule({ type: 'value', target: T('boss'), name: 'hp', op: '<=', value: 0 }, [set('bossAlive', 0), { type: 'hide', target: T('bossui') }, add('runGold', 50), { type: 'shake', strength: 20 }, sound('win')], { sub: [
  sub(C('time', '>=', 600), [call('endRun'), go('win')]),
] }));
playRules.push(rule({ type: 'value', target: T('enemy'), name: 'hp', op: '<=', value: 0 }, [add('kills', 1), add('runGold', { random: [0, 1] }), { type: 'burst', target: 'first', color: '#b2ff59', count: 6 }], { sub: [
  ...[0, 1, 2, 3, 4, 5].map((m) => sub(C('up.magnet', '==', m), [{ type: 'spawn', prefab: `gem-m${m}`, at: 'first' }])),
  sub(null, [{ type: 'destroy', target: 'first' }]),
] }));
playRules.push(rule({ type: 'touch', a: T('player'), b: T('gem') }, [add('xp', 1), { type: 'destroy', target: 'second' }, sound('coin', 15)]));

// The clock, the bosses.
playRules.push(rule({ type: 'every', seconds: 1 }, [add('time', 1)], { sub: [
  sub(C('time', '==', 300), [{ type: 'spawn', prefab: 'boss1', at: T('spawnpt', { pick: 'random' }) }, set('bossAlive', 1), set('bossMax', 900), { type: 'show', target: T('bossui') }, sound('boom', 80), { type: 'shake', strength: 14 }]),
  sub(C('time', '==', 600), [{ type: 'spawn', prefab: 'boss2', at: T('spawnpt', { pick: 'random' }) }, set('bossAlive', 1), set('bossMax', 2500), { type: 'show', target: T('bossui') }, sound('boom', 80), { type: 'shake', strength: 20 }]),
] }));

// Waves: how many of each enemy come per second, minute by minute; a fraction is a chance each half second.
const RATES = [ // bat, slime, skel, ghost per second
  [0.8, 0, 0, 0], [1.2, 0.4, 0, 0], [1.5, 0.8, 0, 0], [1.5, 1, 0, 0.4], [2, 1.2, 0.3, 0.6],
  [2, 1.5, 0.6, 0.8], [3, 2, 1, 1], [4, 2.5, 1.5, 1.5], [5, 3, 2, 2], [6, 3, 2.5, 2.5],
];
const KINDS = ['bat', 'slime', 'skel', 'ghost'];
playRules.push(rule({ type: 'every', seconds: 0.5 }, [set('alive', { count: 'enemy' })], { condition: null, sub: RATES.map((rates, m) => sub(C('time', '>=', m * 60), [], {
  also: [C('time', '<', m === 9 ? 100000 : (m + 1) * 60), C('alive', '<', 320)],
  sub: rates.flatMap((r, k) => {
    const per = r * 0.5;
    const whole = Math.floor(per);
    const part = Math.round((per - whole) * 100);
    const spawn = { type: 'spawn', prefab: `en-${KINDS[k]}`, at: T('spawnpt', { pick: 'random' }) };
    const subs = [];
    if (whole > 0) subs.push(sub(null, Array.from({ length: whole }, () => spawn)));
    if (part > 0) subs.push(sub(null, [set('roll', { random: [1, 100] })], { sub: [sub(C('roll', '<=', part), [spawn])] }));
    return subs;
  }),
})) }));

// The end of a run: the gold it found, times the shop's greed, kept for the shop; the best time.
playRules.push(rule({ type: 'called', name: 'endRun' }, [
  set('greed', V('shop.greed')), mul('greed', 0.25), add('greed', 1),
  set('bank', V('runGold')), mul('bank', V('greed')), add('gold', V('bank')),
  { type: 'setVariable', name: 'best.time', op: 'max', amount: V('time') },
]));

// ── Title, character choice, end screens, shop ─────────────────────────────────────────────────
const backdrop = (id) => [rect(`${id}-sky`, 0, 0, 720, 1280, '#101626', { o: { fixed: true } })];
const titleScene = {
  id: 'title', name: 'Title', width: 720, height: 1280, background: '#101626', music: 'music:mystery', gravity: 0, prefabs: [],
  objects: [
    ...backdrop('t'),
    obj('t-moon', 470, 120, 180, 180, { kind: 'ellipse', color: '#fff8e1' }, { fixed: true, glow: '#fff8e1' }),
    text('t-title1', 360, 300, 'NIGHT', 110, { color: '#ffd54a' }),
    text('t-title2', 360, 420, 'SURVIVORS', 92, { color: '#ffd54a' }),
    obj('t-hero', 300, 600, 120, 132, hero('knight'), { fixed: true }),
    obj('t-bat1', 120, 560, 108, 57, img('bat'), { fixed: true, behaviors: [{ type: 'wave', axis: 'y', distance: 20, seconds: 1.4 }] }),
    obj('t-bat2', 500, 640, 108, 57, img('bat'), { fixed: true, behaviors: [{ type: 'wave', axis: 'y', distance: 26, seconds: 1.1 }] }),
    ...button('t-play', 160, 820, 400, 110, 'PLAY', '#43a047', 'btn-play'),
    ...button('t-shop', 160, 960, 400, 100, 'SHOP', '#6d4c41', 'btn-shop', 40),
    text('t-gold', 360, 1100, 'Gold {gold:int}   Best {best.time:time}', 32, { color: '#ffd54a' }),
  ],
  rules: [rule(tapTag('btn-play'), [sound('click'), go('choose')]), rule(tapTag('btn-shop'), [sound('click'), go('shop')])],
};
const chooseScene = {
  id: 'choose', name: 'Choose', width: 720, height: 1280, background: '#101626', music: 'music:mystery', gravity: 0, prefabs: [],
  objects: [
    ...backdrop('c'),
    text('c-title', 360, 150, 'Choose your hero', 60, { color: '#ffd54a' }),
    rect('c-card1', 60, 260, 600, 330, '#263055', { radius: 30, outline: '#ffd54a', o: { fixed: true, tags: ['pick1'], shadow: true } }),
    obj('c-knight', 110, 330, 150, 165, hero('knight'), { fixed: true, tags: ['pick1'] }),
    text('c-n1', 470, 340, 'Knight', 54, { o: { tags: ['pick1'] } }),
    text('c-d1', 470, 420, 'Starts with', 30, { weight: 'normal', color: '#cfd8dc', o: { tags: ['pick1'] } }),
    text('c-w1', 470, 460, 'Magic Wand', 36, { color: '#80d8ff', o: { tags: ['pick1'] } }),
    rect('c-card2', 60, 650, 600, 330, '#263055', { radius: 30, outline: '#ffd54a', o: { fixed: true, tags: ['pick2'], shadow: true } }),
    obj('c-cat', 110, 730, 165, 150, hero('cat'), { fixed: true, tags: ['pick2'] }),
    text('c-n2', 470, 730, 'Rogue Cat', 54, { o: { tags: ['pick2'] } }),
    text('c-d2', 470, 810, 'Starts with', 30, { weight: 'normal', color: '#cfd8dc', o: { tags: ['pick2'] } }),
    text('c-w2', 470, 850, 'Knife Ring', 36, { color: '#80d8ff', o: { tags: ['pick2'] } }),
    rect('c-lock', 60, 650, 600, 330, '#000000', { radius: 30, o: { fixed: true, opacity: 0.7, tags: ['lock2', 'pick2'] } }),
    text('c-lockt', 360, 780, 'LOCKED - 150 gold in the Shop', 34, { color: '#ffd54a', o: { tags: ['lock2', 'pick2'] } }),
    ...button('c-back', 210, 1060, 300, 90, 'BACK', '#546e7a', 'btn-back', 38),
  ],
  rules: [
    rule({ type: 'start' }, [], { sub: [sub(C('owned2', '==', 1), [{ type: 'hide', target: T('lock2') }])] }),
    rule(tapTag('pick1'), [set('char', 1), sound('click'), go('play')]),
    rule(tapTag('pick2'), [set('char', 2), sound('click'), go('play')], { condition: C('owned2', '==', 1), otherwise: [sound('knock'), { type: 'shake', strength: 8 }] }),
    rule(tapTag('btn-back'), [sound('click'), go('title')]),
  ],
};
const endScene = (id, name, title, color) => ({
  id, name, width: 720, height: 1280, background: '#101626', music: null, gravity: 0, prefabs: [],
  objects: [
    ...backdrop(id),
    text(`${id}-title`, 360, 170, title, 78, { color }),
    rect(`${id}-panel`, 90, 300, 540, 420, '#1c2440', { radius: 28, outline: '#ffffff', o: { fixed: true } }),
    text(`${id}-s1`, 360, 340, 'Time  {time:time}', 44),
    text(`${id}-s2`, 360, 420, 'Level  {level}', 44),
    text(`${id}-s3`, 360, 500, 'Kills  {kills}', 44),
    text(`${id}-s4`, 360, 580, 'Gold  +{bank:int}', 44, { color: '#ffd54a' }),
    text(`${id}-s5`, 360, 650, 'You have {gold:int} gold', 30, { color: '#cfd8dc', weight: 'normal' }),
    ...button(`${id}-retry`, 160, 790, 400, 105, 'PLAY AGAIN', '#43a047', `${id}-retry`, 40),
    ...button(`${id}-shop`, 160, 920, 400, 100, 'SHOP', '#6d4c41', `${id}-shop`, 40),
    ...button(`${id}-title`, 160, 1045, 400, 100, 'TITLE', '#546e7a', `${id}-home`, 40),
  ],
  rules: [
    rule({ type: 'start' }, [sound(id === 'win' ? 'win' : 'lose')]),
    rule(tapTag(`${id}-retry`), [sound('click'), go('choose')]),
    rule(tapTag(`${id}-shop`), [sound('click'), go('shop')]),
    rule(tapTag(`${id}-home`), [sound('click'), go('title')]),
  ],
});
// The shop: three upgrades with five levels each, and the second hero.
const SHOP = [['might', 'Might', '+10% damage'], ['vital', 'Vitality', '+25 max health'], ['greed', 'Greed', '+25% gold']];
const shopObjects = [...backdrop('s'), text('s-title', 360, 90, 'SHOP', 80, { color: '#ffd54a' }), text('s-gold', 360, 190, 'Gold {gold:int}', 44, { color: '#ffd54a' })];
const shopRules = [rule({ type: 'start' }, [call('prices')])];
SHOP.forEach(([key, name, about], i) => {
  const y = 270 + i * 210;
  shopObjects.push(
    rect(`s-${key}`, 60, y, 600, 180, '#263055', { radius: 26, outline: '#ffd54a', o: { fixed: true, tags: [`buy-${key}`], shadow: true } }),
    text(`s-${key}-n`, 90, y + 24, name, 44, { align: 'left', o: { tags: [`buy-${key}`] } }),
    text(`s-${key}-a`, 90, y + 84, about, 30, { align: 'left', weight: 'normal', color: '#cfd8dc', o: { tags: [`buy-${key}`] } }),
    text(`s-${key}-l`, 630, y + 28, 'Lv {shop.' + key + '}/5', 34, { align: 'right', o: { tags: [`buy-${key}`] } }),
    text(`s-${key}-p`, 630, y + 112, '{price.' + key + ':int} g', 38, { align: 'right', color: '#ffd54a', o: { tags: [`buy-${key}`] } }),
  );
  shopRules.push(rule(tapTag(`buy-${key}`), [sub_('gold', V(`price.${key}`)), add(`shop.${key}`, 1), call('prices'), sound('powerup'), { type: 'floatText', target: ID(`s-${key}`), text: 'Bought!', color: '#b2ff59', size: 40 }], {
    condition: C('gold', '>=', V(`price.${key}`)), also: [C(`shop.${key}`, '<', 5)], otherwise: [sound('knock'), { type: 'shake', strength: 6 }],
  }));
});
shopObjects.push(
  rect('s-cat', 60, 900, 600, 150, '#263055', { radius: 26, outline: '#80d8ff', o: { fixed: true, tags: ['buy-cat'], shadow: true } }),
  obj('s-cat-pic', 80, 920, 110, 100, hero('cat'), { fixed: true, tags: ['buy-cat'] }),
  text('s-cat-n', 220, 935, 'Rogue Cat', 42, { align: 'left', o: { tags: ['buy-cat'] } }),
  text('s-cat-p', 630, 975, '150 g', 38, { align: 'right', color: '#ffd54a', o: { tags: ['buy-cat', 'cat-price'] } }),
  text('s-cat-o', 630, 975, 'OWNED', 38, { align: 'right', color: '#b2ff59', o: { tags: ['buy-cat', 'cat-owned'], visible: false } }),
  ...button('s-back', 210, 1110, 300, 90, 'BACK', '#546e7a', 's-back', 38),
);
shopRules.push(
  rule({ type: 'called', name: 'prices' }, [
    ...SHOP.map(([key]) => [set(`price.${key}`, V(`shop.${key}`)), mul(`price.${key}`, 30), add(`price.${key}`, 30)]).flat(),
  ], { sub: [sub(C('owned2', '==', 1), [{ type: 'hide', target: T('cat-price') }, { type: 'show', target: T('cat-owned') }])] }),
  rule(tapTag('buy-cat'), [sub_('gold', 150), set('owned2', 1), call('prices'), sound('win')], { condition: C('owned2', '==', 0), also: [C('gold', '>=', 150)], otherwise: [sound('knock')] }),
  rule(tapTag('s-back'), [sound('click'), go('title')]),
);

const project = {
  formatVersion: 3,
  meta: { name: 'Night Survivors', orientation: 'portrait', width: 720, height: 1280, background: '#101626', fontFamily: 'Fredoka', transition: 'fade' },
  app: { appId: 'com.example.nightsurvivors', versionCode: 1, versionName: '1.0', icon: null },
  ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
  sound: true,
  assets: art,
  variables,
  textVariables,
  lists,
  startScene: 'title',
  scenes: [
    titleScene,
    chooseScene,
    { id: 'play', name: 'Play', width: W, height: W, background: '#16261d', music: 'music:tense', gravity: 0, prefabs: [...players, ...enemyPrefabs, ...bosses, ...gems, ...shots], objects: playObjects, rules: playRules },
    endScene('over', 'Game over', 'GAME OVER', '#ff5252'),
    endScene('win', 'You win', 'YOU SURVIVED!', '#b2ff59'),
    { id: 'shop', name: 'Shop', width: 720, height: 1280, background: '#101626', music: 'music:calm', gravity: 0, prefabs: [], objects: shopObjects, rules: shopRules },
  ],
};
writeFileSync(out, JSON.stringify(project, null, 1));
// The ready-made pause menu, as a user would add it.
console.log(execFileSync(process.execPath, [resolve(root, 'scripts/game.mjs'), 'part', out, 'Play', 'pause-menu'], { encoding: 'utf8' }).trim());
const all = JSON.parse(readFileSync(out, 'utf8'));
const count = (rules) => rules.reduce((k, r) => k + 1 + count(r.sub ?? []), 0);
console.log(`Wrote ${out}: ${all.scenes.length} scenes, ${all.scenes.reduce((k, s) => k + s.objects.length, 0)} objects, ${all.scenes.reduce((k, s) => k + s.prefabs.length, 0)} prefabs, ` +
  `${all.scenes.reduce((k, s) => k + s.rules.length, 0)} rules (${all.scenes.reduce((k, s) => k + count(s.rules), 0)} with sub-rules), ${all.variables.length} values.`);
