// Builds the game's scenes into game.json (keeps assets stored by `picture`).
import fs from 'fs';
const F = process.argv[2];
const g = JSON.parse(fs.readFileSync(F, 'utf8'));
g.meta.name = 'Pip and the Gem Trail';
g.variables = [
  { name: 'score', initial: 0, saved: false },
  { name: 'gems', initial: 0, saved: false },
  { name: 'lives', initial: 3, saved: false },
  { name: 'hurt', initial: 0, saved: false },
];
const P = 'بازیکن', GROUND = 'زمین', GEM = 'الماس', HAZ = 'خطر';
const hero = { kind: 'image', asset: 'kenney-character-green-idle-trim', fps: 8, flip: true, moveFrames: ['kenney-character-green-walk-a-trim', 'kenney-character-green-walk-b-trim'], airFrames: ['kenney-character-green-jump-trim'], hurtFrames: ['kenney-character-green-hit-trim'] };
const gemV = { kind: 'image', asset: 'kenney-gem-blue-trim' };
const flagOn = { kind: 'image', asset: 'kenney-flag-green-a-trim', frames: ['kenney-flag-green-b-trim'], fps: 6 };
const flagOff = { kind: 'image', asset: 'kenney-flag-off-trim' };
const sawV = { kind: 'image', asset: 'kenney-saw-trim' };
const blockV = { kind: 'image', asset: 'kenney-block-green-trim' };
const GT = 940; // ground top
const id = (s) => ({ by: 'id', id: s });
const tag = (s) => ({ by: 'tag', tag: s });
const txt = (o) => ({ x: 0, y: 0, width: 0, height: 0, tags: [], visible: true, behaviors: [], fixed: true, ...o });

function level(n, W, ledges, gems, flagX, extra) {
  const L = `l${n}`;
  const objects = [
    { id: `${L}-ground`, name: 'Ground', x: 0, y: GT, width: W, height: 1280 - GT, visual: { kind: 'rect', color: '#6d8a3d', shade: true }, tags: [GROUND], visible: true, behaviors: [] },
    ...ledges.map((l, i) => ({ id: `${L}-ledge${i + 1}`, name: `Ledge ${i + 1}`, x: l[0], y: l[1], width: l[2], height: 64, visual: { kind: 'rect', color: '#8d6e63', shade: true, radius: 10 }, tags: [GROUND], visible: true, behaviors: [] })),
    ...gems.map((p, i) => ({ id: `${L}-gem${i + 1}`, name: `Gem ${i + 1}`, x: p[0], y: p[1], width: 56, height: 50, visual: gemV, tags: [GEM], visible: true, glow: '#7fdcff', behaviors: [{ type: 'pulse', amount: 0.1, seconds: 1.1 }] })),
    { id: `${L}-flag-off`, name: 'Exit flag (closed)', x: flagX, y: GT - 128, width: 44, height: 128, visual: flagOff, tags: [], visible: true, behaviors: [] },
    { id: `${L}-flag`, name: 'Exit flag (open)', x: flagX - 20, y: GT - 128, width: 128, height: 128, visual: flagOn, tags: ['exit'], visible: false, glow: '#b6ff8a', behaviors: [] },
    ...(extra || []),
    { id: `${L}-player`, name: 'Pip', x: 80, y: GT - 104, width: 88, height: 104, visual: hero, tags: [P], visible: true, behaviors: [
      { type: 'body', gravity: true, solidTag: GROUND, bounce: 0, edges: 'stop', oneWay: false },
      { type: 'walker', speed: 340, control: 'halves', leftTag: '', rightTag: '' },
      { type: 'jumper', jumpSpeed: 1100, maxJumps: 1, on: 'tap', buttonTag: '' },
      { type: 'camera', lock: 'free', smooth: 0.25, lookAhead: 140 },
    ] },
    txt({ id: `${L}-objective`, name: 'Objective line', x: 360, y: 150, visual: { kind: 'text', text: 'Gems {gems}/5', color: '#ffffff', size: 44, weight: 'bold', align: 'center', outline: '#1b3a57' } }),
    txt({ id: `${L}-banner`, name: 'Level banner', x: 360, y: 400, visual: { kind: 'text', text: n === 1 ? 'LEVEL 1: Gem Meadow' : 'LEVEL 2: Saw Mill', color: '#ffe066', size: 56, weight: 'bold', align: 'center', outline: '#5a2a00' }, enter: { kind: 'pop' } }),
  ];
  const rules = [
    { id: `${L}-r-start`, group: 'Goal', note: 'New level: count from 0', when: { type: 'start' }, then: [
      { type: 'setVariable', name: 'gems', op: 'set', amount: 0 },
      { type: 'setVariable', name: 'hurt', op: 'set', amount: 0 },
    ] },
    { id: `${L}-r-banner`, group: 'Goal', note: 'Fade the level banner', when: { type: 'after', seconds: 2.4 }, then: [ { type: 'effect', target: id(`${L}-banner`), kind: 'fadeOut', seconds: 0.6 } ] },
    { id: `${L}-r-gem`, group: 'Goal', note: 'Pick up a gem', when: { type: 'touch', a: tag(P), b: tag(GEM) }, then: [
      { type: 'feedback', event: 'collect', target: 'second' },
      { type: 'floatText', target: 'second', text: '+1', color: '#7fdcff', size: 40 },
      { type: 'destroy', target: 'second' },
      { type: 'setVariable', name: 'gems', op: 'add', amount: 1 },
      { type: 'setVariable', name: 'score', op: 'add', amount: 1 },
    ] },
    { id: `${L}-r-open`, group: 'Goal', note: 'All gems: the exit opens, the objective changes', when: { type: 'variable', name: 'gems', op: '>=', value: 5 }, then: [
      { type: 'setText', target: id(`${L}-objective`), text: 'Exit open! Reach the flag' },
      { type: 'setColor', target: id(`${L}-objective`), color: '#b6ff8a' },
      { type: 'hide', target: id(`${L}-flag-off`) },
      { type: 'show', target: id(`${L}-flag`) },
      { type: 'floatText', target: id(`${L}-player`), text: 'All gems! Flag open!', color: '#b6ff8a', size: 44 },
      { type: 'feedback', event: 'victory', target: id(`${L}-flag`), strength: 0.75 },
    ] },
    { id: `${L}-r-closed`, group: 'Goal', note: 'Flag still closed', when: { type: 'touch', a: tag(P), b: id(`${L}-flag-off`) }, condition: { name: 'gems', op: '<', value: 5 }, then: [
      { type: 'floatText', target: id(`${L}-flag-off`), text: 'Find all 5 gems first', color: '#ffe066', size: 36 },
    ] },
    { id: `${L}-r-exit`, group: 'Goal', note: 'Reach the open flag', when: { type: 'touch', a: tag(P), b: id(`${L}-flag`) }, then: [
      { type: 'feedback', event: 'victory', target: id(`${L}-flag`) },
      { type: 'setText', target: id(`${L}-objective`), text: n === 1 ? 'Level clear!' : 'You did it!' },
      { type: 'wait', seconds: 1.2 },
      { type: 'goToScene', scene: n === 1 ? 'level-2' : 'win' },
    ] },
    { id: `${L}-r-flaghint`, group: 'Hints', note: 'Exit open but not reached after 10 s: a hint', when: { type: 'variable', name: 'gems', op: '>=', value: 5 }, then: [
      { type: 'wait', seconds: 10 },
      { type: 'tutorial', name: `${L}-flag-hint`, op: 'start' },
    ] },
  ];
  return { objects, rules };
}

// ---------- Level 1 ----------
const l1 = level(1, 2500,
  [[700, 760, 300], [1380, 760, 260]],
  [[420, 860], [820, 680], [1150, 860], [1480, 680], [1820, 740]],
  2300);
l1.rules.push({ id: 'l1-r-stuck', group: 'Hints', note: 'No gem after 12 s: a hint', when: { type: 'after', seconds: 12 }, condition: { name: 'gems', op: '==', value: 0 }, then: [ { type: 'tutorial', name: 'l1-move-hint', op: 'start' } ] });
const s1 = { id: 'level-1', name: 'Level 1', width: 2500, height: 1280, background: null, music: 'music:happy', gravity: 2400, sky: 'day', objects: l1.objects, prefabs: [], rules: l1.rules,
  tutorials: [
    { id: 'l1-lesson', version: 1, steps: [
      { id: 'goal', text: 'Collect all 5 gems', why: 'Five gems open the exit flag', target: id('l1-objective'), wait: 3 },
      { id: 'walk', text: 'Hold → to walk to the gem', why: 'Gems glow along the trail', target: id('l1-gem1'), gesture: 'hold', condition: { name: 'gems', op: '>=', value: 1 }, done: [ { type: 'floatText', target: id('l1-player'), text: 'Nice!', color: '#ffe066', size: 40 } ] },
      { id: 'jump', text: 'Tap JUMP to hop onto the ledge', why: 'A gem waits on top', target: id('l1-ledge1'), gesture: 'tap', when: { type: 'touch', a: id('l1-player'), b: id('l1-ledge1'), from: 'above' }, done: [ { type: 'floatText', target: id('l1-player'), text: 'Great jump!', color: '#ffe066', size: 40 } ] },
    ] },
    { id: 'l1-move-hint', start: 'action', style: 'hint', steps: [
      { id: 'go', text: 'Hold → to walk', target: id('l1-gem1'), gesture: 'hold', condition: { name: 'gems', op: '>=', value: 1 }, timeout: 10 },
    ] },
    { id: 'l1-flag-hint', start: 'action', style: 'hint', steps: [
      { id: 'flag', text: 'The flag is open: walk to it', target: id('l1-flag'), gesture: 'arrow', when: { type: 'touch', a: id('l1-player'), b: id('l1-flag') }, timeout: 12 },
    ] },
  ] };

// ---------- Level 2: saws are new ----------
const saws = [
  { id: 'l2-saw1', name: 'Saw (still)', x: 760, y: GT - 80, width: 80, height: 80, visual: sawV, tags: [HAZ, 'saw'], visible: true, hitboxInset: 8, behaviors: [ { type: 'rotate', speed: 360 } ] },
  { id: 'l2-saw2', name: 'Saw (rolling)', x: 1700, y: GT - 80, width: 80, height: 80, visual: sawV, tags: [HAZ, 'saw'], visible: true, hitboxInset: 8, behaviors: [ { type: 'rotate', speed: 360 }, { type: 'patrol', axis: 'x', distance: 220, speed: 140 } ] },
];
const l2 = level(2, 2700,
  [[1200, 760, 260]],
  [[400, 860], [1000, 860], [1300, 680], [2020, 860], [2220, 740]],
  2500, saws);
l2.objects.push(txt({ id: 'l2-hearts', name: 'Hearts', x: 40, y: 220, visual: { kind: 'text', text: 'Hearts {lives}', color: '#ff8a9a', size: 36, weight: 'bold', align: 'left', outline: '#3a0010' } }));
l2.rules.push(
  { id: 'l2-r-sawnear', group: 'Saws', note: 'First saw comes into view: teach it here', when: { type: 'near', a: id('l2-player'), b: id('l2-saw1'), distance: 480 }, then: [ { type: 'tutorial', name: 'l2-saws', op: 'start' } ] },
  { id: 'l2-r-saw', group: 'Lives', note: 'A saw hurts', when: { type: 'touch', a: tag(P), b: tag(HAZ) }, then: [ { type: 'send', name: 'hurt' } ] },
  { id: 'l2-r-hurt', group: 'Lives', note: 'Lose a heart, back to the start, 1.3 s safe', when: { type: 'message', name: 'hurt' }, condition: { name: 'hurt', op: '==', value: 0 }, then: [
    { type: 'setVariable', name: 'hurt', op: 'set', amount: 1 },
    { type: 'setVariable', name: 'lives', op: 'subtract', amount: 1 },
    { type: 'feedback', event: 'damage', target: id('l2-player') },
    { type: 'floatText', target: id('l2-player'), text: 'Ouch! -1 heart', color: '#ff5c6c', size: 40 },
    { type: 'respawn', target: id('l2-player') },
    { type: 'wait', seconds: 1.3 },
    { type: 'setVariable', name: 'hurt', op: 'set', amount: 0 },
  ] },
  { id: 'l2-r-checkpoint', group: 'Lives', note: 'Past the first saw: come back here', when: { type: 'touch', a: id('l2-player'), b: id('l2-ledge1'), from: 'above' }, then: [ { type: 'checkpoint', target: id('l2-player') } ] },
  { id: 'l2-r-dead', group: 'Lives', note: 'No hearts left', when: { type: 'variable', name: 'lives', op: '<=', value: 0 }, then: [
    { type: 'feedback', event: 'death', target: id('l2-player') },
    { type: 'wait', seconds: 0.8 },
    { type: 'goToScene', scene: 'game-over' },
  ] },
);
const s2 = { id: 'level-2', name: 'Level 2', width: 2700, height: 1280, background: null, music: 'music:adventure', gravity: 2400, sky: 'sunset', objects: l2.objects, prefabs: [], rules: l2.rules,
  tutorials: [
    { id: 'l2-arrive', version: 1, steps: [
      { id: 'goal', text: 'Collect 5 gems again', why: 'Watch your hearts: new dangers ahead', target: id('l2-hearts'), wait: 3 },
    ] },
    { id: 'l2-saws', start: 'action', version: 1, steps: [
      { id: 'saw', text: 'New: saws! Jump over this one', why: 'A saw costs one heart', target: id('l2-saw1'), gesture: 'tap', condition: { name: 'gems', op: '>=', value: 2 }, done: [ { type: 'floatText', target: id('l2-player'), text: 'Safe!', color: '#b6ff8a', size: 40 } ] },
      { id: 'roll', text: 'This saw rolls: wait, then jump', why: 'Time your jump as it turns back', target: id('l2-saw2'), gesture: 'tap', condition: { name: 'gems', op: '>=', value: 4 } },
    ] },
    { id: 'l2-flag-hint', start: 'action', style: 'hint', steps: [
      { id: 'flag', text: 'The flag is open: walk to it', target: id('l2-flag'), gesture: 'arrow', when: { type: 'touch', a: id('l2-player'), b: id('l2-flag') }, timeout: 12 },
    ] },
  ] };

// ---------- Start, win, game over ----------
const btn = (sceneId, idp, label, y, color, tg) => [
  { id: `${idp}`, name: `${label} button`, x: 210, y, width: 300, height: 120, visual: { kind: 'rect', color, radius: 30, shade: true }, tags: [tg], visible: true, behaviors: [], fixed: true, enter: { kind: 'pop', delay: 0.1 } },
  txt({ id: `${idp}-word`, name: `${label} word`, x: 360, y: y + 30, visual: { kind: 'text', text: label, color: '#ffffff', size: 52, weight: 'bold', align: 'center' }, tags: [tg], enter: { kind: 'pop', delay: 0.1 } }),
];
const start = { id: 'start', name: 'Start', width: 720, height: 1280, background: '#16213e', music: 'music:happy', gravity: 2400, sky: 'day', prefabs: [],
  objects: [
    txt({ id: 'title', name: 'Title', x: 360, y: 260, visual: { kind: 'text', text: 'PIP AND THE', color: '#ffffff', size: 56, weight: 'bold', align: 'center', outline: '#1b3a57' }, enter: { kind: 'from-top' } }),
    txt({ id: 'title2', name: 'Title 2', x: 360, y: 330, visual: { kind: 'text', text: 'GEM TRAIL', color: '#ffd23f', size: 92, weight: 'bold', align: 'center', outline: '#5a2a00' }, enter: { kind: 'from-top' } }),
    { id: 'start-gem', name: 'Gem', x: 320, y: 480, width: 84, height: 75, visual: gemV, tags: [], visible: true, fixed: true, glow: '#7fdcff', behaviors: [ { type: 'pulse', amount: 0.15, seconds: 1.2 } ] },
    ...btn('start', 'play', 'PLAY', 640, '#43a047', 'btn-play'),
  ],
  rules: [ { id: 'start-r-play', when: { type: 'tapObject', target: tag('btn-play') }, then: [ { type: 'playSound', sound: 'click', channel: 'ui' }, { type: 'resetVariables' }, { type: 'goToScene', scene: 'level-1' } ] } ] };
const win = { id: 'win', name: 'Win', width: 720, height: 1280, background: '#1b5e20', music: 'music:happy', gravity: 2400, sky: 'day', prefabs: [],
  objects: [
    txt({ id: 'win-title', name: 'Win title', x: 360, y: 280, visual: { kind: 'text', text: 'YOU WIN!', color: '#ffd23f', size: 96, weight: 'bold', align: 'center', outline: '#5a2a00' }, enter: { kind: 'pop' } }),
    txt({ id: 'win-score', name: 'Win score', x: 360, y: 420, visual: { kind: 'text', text: 'Gems found: {score}', color: '#ffffff', size: 48, weight: 'bold', align: 'center', outline: '#1b3a57' } }),
    ...btn('win', 'again', 'PLAY AGAIN', 640, '#ffb300', 'btn-again'),
  ],
  rules: [
    { id: 'win-r-start', when: { type: 'start' }, then: [ { type: 'feedback', event: 'victory', target: id('win-title') } ] },
    { id: 'win-r-again', when: { type: 'tapObject', target: tag('btn-again') }, then: [ { type: 'playSound', sound: 'click', channel: 'ui' }, { type: 'resetVariables' }, { type: 'goToScene', scene: 'start' } ] },
  ] };
const over = { id: 'game-over', name: 'Game over', width: 720, height: 1280, background: '#1d1d2b', music: 'music:calm', gravity: 2400, sky: 'night', prefabs: [],
  objects: [
    txt({ id: 'over-title', name: 'Over title', x: 360, y: 280, visual: { kind: 'text', text: 'OUT OF HEARTS', color: '#ff8a9a', size: 72, weight: 'bold', align: 'center', outline: '#3a0010' }, enter: { kind: 'pop' } }),
    txt({ id: 'over-tip', name: 'Over tip', x: 360, y: 420, visual: { kind: 'text', text: 'Jump when the saw turns away', color: '#ffffff', size: 38, align: 'center' } }),
    ...btn('game-over', 'retry', 'TRY AGAIN', 640, '#ffb300', 'btn-retry'),
  ],
  rules: [ { id: 'over-r-retry', when: { type: 'tapObject', target: tag('btn-retry') }, then: [ { type: 'playSound', sound: 'click', channel: 'ui' }, { type: 'setVariable', name: 'lives', op: 'set', amount: 3 }, { type: 'goToScene', scene: 'level-2' } ] } ] };

g.scenes = [start, s1, s2, win, over];
for (const sc of g.scenes) for (const r of sc.rules) if (!('condition' in r)) r.condition = null;
g.startScene = 'start';
fs.writeFileSync(F, JSON.stringify(g, null, 1));
console.log('built', g.scenes.map((s) => s.id).join(', '));
