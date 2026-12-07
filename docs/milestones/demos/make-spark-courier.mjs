// Builds the increment-C demo "Spark Courier" in builds that differ only in how the game is taught:
//   A (minimal): one line of instructions that fades after a few seconds — what a game had before C.
//   B (tutorial): a first-play tutorial (C2–C5): move, collect, zap a drone, use PULSE, then a combined challenge.
//   C (C final, after the owner's feedback on B): the same tutorial with its words next to what they point at
//     (the engine's default now), the reason under each action (`why`), an objective line on the screen that changes
//     at each stage, a lesson when the door opens, a lesson when the player reaches the Hive Core (after its entrance),
//     and a hint if the player has not moved. Same gameplay, art and audio as B.
//   C2 (C final 2, after the owner's feedback on C: "the game does not stop during the tutorial … I lost during the
//     tutorial because I was reading the text"; "I did not see a Skip button"): C's onboarding on the engine's reading
//     phase (lessons stand still while read; Continue and Skip in the card), and these changes, each documented:
//     - the GOAL line says the whole mission in three stages (GOAL 1/3 … 3/3, GOAL COMPLETE!), and the first card says it;
//     - the PULSE step no longer holds the player still while its drones come (the cause of the lost lives in C);
//     - the practice drone is a target only (tag "dummy", its own zap rule): in C walking into it destroyed it, and
//       the zap lesson was then passed by unseen;
//     - training is safe: until the yard tutorial is over (finished or skipped), a drone that touches the player
//       is destroyed without costing a life (rule hurt-training, existing conditions; no invulnerability after it);
//     - the door's cut-scene (which holds the player still) clears the drones first, and none come until it is over;
//     - the door lesson is read with the game still (no timed wait) and is dropped if the door is not open at its turn;
//     - the Core: the drones start only after its lesson (variable "waves", set by the lesson's finish, or at once on a
//       later play), and the lesson teaches PULSE before the drones come, not after.
//   A, B and C are written with "reading": "none" on their lessons: how they were built and published (before C final
//   2's default), so a rebuild gives the same game.
// All builds have the same game, including two timed sequences (C1): the door opening when every spark is taken,
// and the boss's entrance.
//
//   node scripts/game.mjs new blank a.json && node scripts/game.mjs new blank b.json && node scripts/game.mjs new blank c.json
//   node docs/milestones/demos/make-spark-courier.mjs a.json b.json [c.json [c2.json]]      (rewrites them in place)
//   node docs/milestones/demos/make-spark-courier.mjs --check a.json b.json [c.json]   (only onboarding differs)
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const checkOnly = args[0] === '--check';
const [pathA, pathB, pathC, pathC2] = checkOnly ? args.slice(1) : args;
const W = 720, H = 1280;
const rect = (color, radius = 10, shade = true) => ({ kind: 'rect', color, radius, shade });
const ellipse = (color, outline = null) => ({ kind: 'ellipse', color, outline, shade: true });
const text = (t, size, color = '#ffffff', align = 'center') => ({ kind: 'text', text: t, color, size, weight: 'bold', align, outline: '#000000' });
const obj = (id, x, y, w, h, visual, tags = [], behaviors = [], more = {}) => ({ id, name: id, x, y, width: w, height: h, visual, tags, visible: true, behaviors, ...more });
const id = (i) => ({ by: 'id', id: i });
const tag = (t) => ({ by: 'tag', tag: t });
const set = (name, amount, op = 'set') => ({ type: 'setVariable', name, op, amount });
const body = () => ({ type: 'body', gravity: false, solidTag: 'wall', bounce: 0, edges: 'stop', oneWay: false });
const steer = () => ({ type: 'steer', speed: 330, control: 'stick', upTag: '', downTag: '', leftTag: '', rightTag: '', face: false });
const rule = (rid, when, then, condition = null, more = {}) => ({ id: rid, when, condition, then, ...more });

function scenes(kind) {
  const c2 = kind === 'C2';
  const cLike = kind === 'C' || c2;
  const start = {
    id: 'start', name: 'Start', width: W, height: H, background: '#10162a', music: 'music:happy', gravity: 0, sky: 'none',
    objects: [
      obj('title', 360, 300, 0, 0, text('SPARK COURIER', 78, '#ffd23f')),
      obj('sub', 360, 410, 0, 0, text('Carry the sparks. Open the door. Beat the Core.', 28, '#b3e5fc')),
      obj('play', 210, 640, 300, 120, rect('#43a047', 30), ['btn-play'], [], { fixed: true }),
      obj('play-word', 360, 672, 0, 0, text('PLAY', 56), ['btn-play'], [], { fixed: true }),
      obj('best-text', 360, 860, 0, 0, text('Best {best}', 34, '#b0bec5')),
    ],
    prefabs: [],
    rules: [rule('go', { type: 'tapObject', target: tag('btn-play'), key: 'Enter' }, [{ type: 'playSound', sound: 'click' }, { type: 'resetVariables' }, { type: 'goToScene', scene: 'yard' }])],
  };

  // The yard: six sparks, practice drone, the PULSE button, a door to the boss.
  const sparkAt = [[150, 860], [520, 700], [140, 560], [560, 980], [330, 470], [600, 420]];
  const sparks = sparkAt.map(([x, y], i) => obj(`spark${i + 1}`, x, y, 54, 54, ellipse('#ffe066', '#ffb300'), ['spark'], [{ type: 'pulse', amount: 0.12, seconds: 0.9 }]));
  const walls = [obj('wall-l', 0, 260, 250, 40, rect('#455a64', 6), ['wall']), obj('wall-r', 470, 260, 250, 40, rect('#455a64', 6), ['wall'])];
  const door = obj('door', 250, 260, 220, 40, rect('#ffb300', 6), ['wall', 'door']);
  const exit = obj('exit', 290, 120, 140, 90, rect('#7cfc8a', 20), ['exit']);
  const player = obj('player', 320, 1040, 76, 76, rect('#42a5f5', 22), ['player'], [body(), steer()]);
  const dummy = obj('dummy', 470, 820, 70, 70, rect('#ef5350', 18), ['drone'], [], { health: 1 });
  const drone = obj('drone', 0, 0, 64, 64, rect('#ef5350', 18), ['drone'], [{ type: 'body', gravity: false, solidTag: 'wall', bounce: 0, edges: 'stop', oneWay: false }, { type: 'chase', targetTag: 'player', speed: 95, avoidTag: 'wall', space: 10 }], { health: 1 });
  const portals = [obj('spawn-l', 40, 330, 10, 10, rect('#000000', 0), ['portal'], [], { visible: false }), obj('spawn-r', 660, 330, 10, 10, rect('#000000', 0), ['portal'], [], { visible: false })];
  const pulseBtn = obj('pulse-btn', 520, 1130, 170, 110, rect('#7e57c2', 28), ['pulse'], [], { fixed: true });
  const pulseWord = obj('pulse-word', 605, 1150, 0, 0, text('PULSE {charge}/3', 30), ['pulse'], [], { fixed: true });
  const hud = [obj('score-text', 24, 24, 0, 0, text('Sparks {sparks}/6', 34, '#ffe066', 'left'), [], [], { fixed: true }),
    obj('lives-text', 24, 70, 0, 0, text('Lives {lives}', 30, '#ff8a80', 'left'), [], [], { fixed: true })];
  const hint = obj('hint', 360, 170, 0, 0, text('Move, collect sparks, tap drones, PULSE when charged', 26, '#ffffff'), [], [], { fixed: true });
  // C: the objective line (recipe objective-line): the goal of this stage, changed by rules as the game moves on.
  const goal = (words) => obj('goal-text', 24, 112, 0, 0, text(words, 26, '#ffffff', 'left'), ['objective'], [], { fixed: true });

  const yardRules = [
    rule('collect', { type: 'touch', a: id('player'), b: tag('spark') }, [{ type: 'destroy', target: 'second' }, set('sparks', 1, 'add'), set('score', 10, 'add'), set('charge', 1, 'add'), { type: 'feedback', event: 'collect', target: 'second' }, { type: 'floatText', target: id('player'), text: '+10', color: '#ffe066', size: 40 }]),
    rule('charge-cap', { type: 'variable', name: 'charge', op: '>', value: 3 }, [set('charge', 3)]),
    rule('zap', { type: 'tapObject', target: tag('drone') }, [{ type: 'burst', target: 'first', color: '#ff8a80', count: 14 }, { type: 'damage', target: 'first', amount: 1 }, set('score', 5, 'add'), { type: 'playSound', sound: 'hit' }]),
    rule('pulse', { type: 'tapObject', target: tag('pulse') }, [set('charge', 0), { type: 'shockwave', at: id('player'), size: 520 }, { type: 'zoomPunch', amount: 1.08, seconds: 0.3 }, { type: 'destroy', target: tag('drone') }, set('score', 15, 'add')], { name: 'charge', op: '>=', value: 3 }),
    rule('hurt', { type: 'touch', a: id('player'), b: tag('drone') }, [{ type: 'destroy', target: 'second' }, set('lives', -1, 'add'), { type: 'shake', strength: 14 }, { type: 'flash', target: id('player'), color: '#ff5252', seconds: 0.25 }]),
    rule('waves', { type: 'every', seconds: 4 }, [{ type: 'spawn', prefab: 'drone', at: tag('portal'), maxAlive: 4 }], { name: 'ready', op: '==', value: 1 }),
    rule('all-sparks', { type: 'variable', name: 'sparks', op: '>=', value: 6 }, [{ type: 'sequence', name: 'door-open', op: 'start' }]),
    rule('leave', { type: 'touch', a: id('player'), b: id('exit') }, [{ type: 'goToScene', scene: 'core' }], { name: 'open', op: '==', value: 1 }),
    rule('record', { type: 'every', seconds: 0.25 }, [set('best', { variable: 'score' })], { name: 'score', op: '>', value: { variable: 'best' } }),
    rule('lost', { type: 'variable', name: 'lives', op: '<=', value: 0 }, [{ type: 'goToScene', scene: 'start' }]),
  ];
  // C1: the door opening, one declarative sequence (what took a `wait` chain and a flag before).
  const doorSequence = { id: 'door-open', block: ['move'], steps: [
    { do: [{ type: 'focus', target: id('door'), seconds: 0.6 }, { type: 'shake', strength: 8 }] },
    { wait: 0.6 },
    { do: [{ type: 'glide', target: id('door'), x: 250, y: -80, seconds: 0.8 }, { type: 'floatText', target: id('exit'), text: 'DOOR OPEN', color: '#7cfc8a', size: 48 }] },
    { wait: 0.9 },
    { do: [set('open', 1), { type: 'focus', target: id('player'), seconds: 0.5 }] },
  ] };

  const yard = {
    id: 'yard', name: 'Yard', width: W, height: H, background: '#18223a', music: 'music:happy', gravity: 0, sky: 'none',
    objects: [...walls, door, exit, ...portals, ...sparks, c2 ? { ...dummy, tags: ['dummy'] } : dummy, player, pulseBtn, pulseWord, ...hud, ...(kind === 'A' ? [hint] : []), ...(kind === 'C' ? [goal('GOAL: 6 sparks open the door')] : []), ...(c2 ? [goal('GOAL 1/3: Collect 6 sparks to open the door')] : [])],
    prefabs: [drone],
    rules: [...(c2 ? yardRulesC2(yardRules) : yardRules),
      ...(kind === 'A'
        // A: the instructions a game had before C: one line, gone after 5 s; the drones come at once.
        ? [rule('begin', { type: 'start' }, [set('ready', 1), { type: 'wait', seconds: 5 }, { type: 'hide', target: id('hint') }])]
        // B: the drones come when the tutorial is over (finished or skipped), and at once on later plays.
        : [rule('begin', { type: 'tutorialDone', name: 'courier-basics', how: 'any' }, [set('ready', 1)]),
          rule('later-plays', { type: 'start' }, [set('ready', 1)], { name: 'taught', op: '==', value: 1 })]),
      ...(cLike ? [
        // The objective changes when the door is open, and that new state gets a lesson of its own (once per player).
        rule('goal-door', { type: 'sequenceDone', name: 'door-open', how: 'finished' }, [{ type: 'setText', target: id('goal-text'), text: c2 ? 'GOAL 2/3: Go through the door' : 'GOAL: Go through the open door' }, { type: 'flash', target: id('goal-text'), color: '#7cfc8a', seconds: 0.4 }, { type: 'tutorial', name: 'door-lesson', op: 'start' }]),
        // A hint (not a lesson) for a player who skipped everything and has not taken a spark after a while.
        rule('teach-stuck', { type: 'after', seconds: 12 }, [{ type: 'tutorial', name: 'nudge-move', op: 'start' }], { name: 'sparks', op: '==', value: 0 }),
      ] : []),
    ],
    // C2: the door's cut-scene holds the player still, so it clears the drones first and none come until it is over
    // (in C the drones kept hitting a player who could not move: two lives lost in the slow-reader run).
    sequences: [c2 ? { ...doorSequence, steps: [{ do: [set('ready', 0), { type: 'burst', target: tag('drone'), color: '#ff8a80', count: 14 }, { type: 'destroy', target: tag('drone') }] }, ...doorSequence.steps.slice(0, -1), { do: [...doorSequence.steps.at(-1).do, set('ready', 1)] }] } : doorSequence],
    tutorials: kind === 'A' ? [] : kind === 'C' ? tutorialC() : c2 ? tutorialC2() : [{
      id: 'courier-basics', version: 1, reading: 'none', finish: [set('taught', 1), set('charge', 0)],
      steps: [
        { id: 'welcome', text: 'Welcome, courier! Tap anywhere to begin.' },
        { id: 'move', text: 'Drag anywhere (or use the arrow keys) to reach the spark', target: id('spark1'), gesture: 'drag', block: ['tap'], when: { type: 'touch', a: id('player'), b: id('spark1') } },
        { id: 'collect', text: 'Sparks charge your PULSE. Collect two more.', target: tag('spark'), gesture: 'arrow', condition: { name: 'sparks', op: '>=', value: 3 } },
        { id: 'zap', text: 'A drone! Tap it to zap it.', target: id('dummy'), gesture: 'tap', block: ['move'], when: { type: 'tapObject', target: id('dummy') }, ifGone: 'next' },
        { id: 'pulse', text: 'PULSE is charged: tap it to clear every drone', do: [set('charge', 3), { type: 'spawn', prefab: 'drone', at: id('spawn-l') }, { type: 'spawn', prefab: 'drone', at: id('spawn-r') }], target: id('pulse-btn'), gesture: 'tap', block: ['move'], when: { type: 'tapObject', target: id('pulse-btn') } },
        { id: 'together', text: 'Now together: grab the next spark while drones chase you', do: [{ type: 'spawn', prefab: 'drone', at: id('spawn-r') }], target: tag('spark'), gesture: 'arrow', condition: { name: 'sparks', op: '>=', value: 4 }, timeout: 25, ifTimeout: 'next' },
        { id: 'go', text: 'Take every spark to open the door. Good luck!' },
      ],
    }],
  };

  // The core: the boss's entrance (C1), then the fight.
  const core = obj('core', 260, -260, 200, 200, ellipse('#e040fb', '#7b1fa2'), ['boss'], [{ type: 'pulse', amount: 0.08, seconds: 1.2 }], { health: 12 });
  const bossTitle = obj('boss-title', 360, 520, 0, 0, text('THE HIVE CORE', 72, '#e040fb'), [], [], { fixed: true, visible: false });
  const coreScene = {
    id: 'core', name: 'Core', width: W, height: H, background: '#1a1030', music: 'music:happy', gravity: 0, sky: 'none',
    objects: [{ ...player, x: 320, y: 1040 }, core, obj('pillar-l', 120, 640, 90, 90, rect('#455a64', 12), ['wall']), obj('pillar-r', 510, 640, 90, 90, rect('#455a64', 12), ['wall']), ...portals.map((p) => ({ ...p, y: 420 })), pulseBtn, pulseWord, ...hud.slice(1),
      obj('core-hp', 360, 24, 0, 0, text('Core {corehp}', 34, '#e040fb'), [], [], { fixed: true }), bossTitle, ...(kind === 'C' ? [goal('GOAL: Destroy the Hive Core')] : []), ...(c2 ? [goal('GOAL 3/3: Destroy the Hive Core')] : [])],
    prefabs: [drone],
    rules: [
      rule('hp', { type: 'start' }, [set('corehp', 12)]),
      ...yardRules.filter((r) => ['zap', 'pulse', 'hurt', 'charge-cap', 'record', 'lost'].includes(r.id)),
      // C2: the drones come after the Core's lesson (its finish sets "waves"), or at once for a player who has had it.
      rule('core-hit', { type: 'tapObject', target: id('core') }, [{ type: 'damage', target: id('core'), amount: 1 }, set('corehp', -1, 'add'), set('charge', 1, 'add'), { type: 'flash', target: id('core'), color: '#ffffff', seconds: 0.15 }, { type: 'playSound', sound: 'hit' }], { name: 'fight', op: '==', value: 1 }),
      rule('core-waves', { type: 'every', seconds: 3 }, [{ type: 'spawn', prefab: 'drone', at: tag('portal'), maxAlive: 5 }], { name: c2 ? 'waves' : 'fight', op: '==', value: 1 }),
      ...(c2 ? [rule('core-later', { type: 'sequenceDone', name: 'core-intro', how: 'any' }, [set('waves', 1)], { name: 'coretaught', op: '==', value: 1 })] : []),
      rule('won', { type: 'variable', name: 'corehp', op: '<=', value: 0 }, [set('score', 100, 'add'), { type: 'slowMotion', amount: 0.3, seconds: 1 }, { type: 'wait', seconds: 1.2 }, { type: 'goToScene', scene: 'start' }]),
      ...(cLike ? [
        // Stage-entry guidance: after the Core's entrance (not over it), a short lesson for the boss, once per player.
        rule('teach-core', { type: 'sequenceDone', name: 'core-intro', how: 'any' }, [{ type: 'tutorial', name: 'core-lesson', op: 'start' }]),
        rule('goal-won', { type: 'variable', name: 'corehp', op: '<=', value: 0 }, [{ type: 'setText', target: id('goal-text'), text: 'GOAL COMPLETE!' }]),
      ] : []),
    ],
    sequences: [{ id: 'core-intro', autoStart: true, block: ['move', 'tap'], steps: [
      { wait: 0.4 },
      { do: [{ type: 'shake', strength: 10 }, { type: 'glide', target: id('core'), x: 260, y: 180, seconds: 1.4 }] },
      { wait: 1.4 },
      { do: [{ type: 'show', target: id('boss-title') }, { type: 'zoomPunch', amount: 1.1, seconds: 0.4 }, { type: 'shake', strength: 16 }] },
      { wait: 1.5 },
      { do: [{ type: 'hide', target: id('boss-title') }, set('fight', 1), { type: 'floatText', target: id('player'), text: 'Tap the Core!', color: '#ffffff', size: 44 }] },
    ] }],
    ...(c2 ? { tutorials: [coreLessonC2()] } : kind === 'C' ? { tutorials: [{
      id: 'core-lesson', start: 'action', version: 1, reading: 'none',
      steps: [
        { id: 'hit', text: 'Tap the Core to hit it', why: 'Each hit also charges your PULSE', target: id('core'), gesture: 'tap', when: { type: 'tapObject', target: id('core') }, ifGone: 'next', done: [{ type: 'feedback', event: 'collect', target: id('core') }] },
        { id: 'pulse', text: 'Drones keep coming: PULSE when it is charged', why: 'Core 0 wins the game', target: id('pulse-btn'), when: { type: 'tapObject', target: id('pulse-btn') }, condition: { name: 'charge', op: '>=', value: 3 }, timeout: 15 },
      ],
    }] } : {}),
  };
  return [start, yard, coreScene];
}

/** C: the yard's tutorial (B's steps, each with its reason and its target), the door lesson and the hint. */
function tutorialC() {
  return [
    {
      id: 'courier-basics', version: 1, reading: 'none', finish: [set('taught', 1), set('charge', 0)],
      steps: [
        { id: 'welcome', text: 'Your goal: carry 6 sparks to open the door', why: 'The door leads to the Hive Core', target: id('goal-text') },
        { id: 'move', text: 'Drag anywhere (or use the arrow keys) to reach this spark', why: 'Sparks charge your PULSE', target: id('spark1'), gesture: 'drag', block: ['tap'], when: { type: 'touch', a: id('player'), b: id('spark1') } },
        { id: 'collect', text: 'Collect two more sparks', why: 'Watch the count: Sparks 3/6', target: tag('spark'), gesture: 'arrow', condition: { name: 'sparks', op: '>=', value: 3 } },
        { id: 'zap', text: 'A drone! Tap it to zap it', why: 'Drones take a life if they touch you', target: id('dummy'), gesture: 'tap', block: ['move'], when: { type: 'tapObject', target: id('dummy') }, ifGone: 'next' },
        { id: 'pulse', text: 'PULSE is charged: tap it', why: 'It clears every drone at once', do: [set('charge', 3), { type: 'spawn', prefab: 'drone', at: id('spawn-l') }, { type: 'spawn', prefab: 'drone', at: id('spawn-r') }], target: id('pulse-btn'), gesture: 'tap', block: ['move'], when: { type: 'tapObject', target: id('pulse-btn') } },
        { id: 'together', text: 'Now grab the next spark while drones chase you', why: 'Keep moving: drones are slow', do: [{ type: 'spawn', prefab: 'drone', at: id('spawn-r') }], target: tag('spark'), gesture: 'arrow', condition: { name: 'sparks', op: '>=', value: 4 }, timeout: 25, ifTimeout: 'next' },
        { id: 'go', text: 'Take every spark to open the door. Good luck!', why: 'Your count is at the top left', target: id('goal-text') },
      ],
    },
    { id: 'door-lesson', start: 'action', version: 1, reading: 'none', steps: [{ id: 'open', text: 'New: the door is open! Go through it', why: 'The Hive Core is waiting', target: id('exit'), gesture: 'arrow', wait: 2.5 }] },
    { id: 'nudge-move', start: 'action', style: 'hint', steps: [{ id: 'go', text: 'Drag anywhere to move to a spark', target: tag('spark'), gesture: 'drag', condition: { name: 'sparks', op: '>=', value: 1 }, timeout: 10 }] },
  ];
}

/** C2: the yard's rules with safe training: before the tutorial is over a drone's touch costs no life. */
function yardRulesC2(rules) {
  return rules.flatMap((r) => r.id === 'zap' ? [r, { ...r, id: 'zap-dummy', when: { type: 'tapObject', target: id('dummy') } }] : r.id !== 'hurt' ? [r] : [
    { ...r, condition: { name: 'taught', op: '==', value: 1 } },
    rule('hurt-training', r.when, [{ type: 'destroy', target: 'second' }, { type: 'shake', strength: 6 }, { type: 'floatText', target: id('player'), text: 'Training: no life lost', color: '#b3e5fc', size: 34 }], { name: 'taught', op: '==', value: 0 }),
  ]);
}

/** C2: the yard's lessons, read with the game still (the engine's default for a lesson now). */
function tutorialC2() {
  return [
    {
      id: 'courier-basics', version: 1, finish: [set('taught', 1), set('charge', 0)],
      steps: [
        { id: 'welcome', text: 'Your mission: collect 6 sparks, open the door, then destroy the Hive Core', why: 'Your goal is always at the top left', target: id('goal-text') },
        { id: 'move', text: 'Drag anywhere (or use the arrow keys) to reach this spark', why: 'Sparks charge your PULSE', target: id('spark1'), gesture: 'drag', block: ['tap'], when: { type: 'touch', a: id('player'), b: id('spark1') } },
        { id: 'collect', text: 'Collect two more sparks', why: 'Watch the count: Sparks 3/6', target: tag('spark'), gesture: 'arrow', condition: { name: 'sparks', op: '>=', value: 3 } },
        { id: 'zap', text: 'A drone! Tap it to zap it', why: 'Drones take a life if they touch you', target: id('dummy'), gesture: 'tap', block: ['move'], when: { type: 'tapObject', target: id('dummy') }, ifGone: 'next' },
        { id: 'pulse', text: 'Two drones are coming. PULSE is charged: tap it', why: 'It clears every drone at once. Training: no life lost', do: [set('charge', 3), { type: 'spawn', prefab: 'drone', at: id('spawn-l') }, { type: 'spawn', prefab: 'drone', at: id('spawn-r') }], target: id('pulse-btn'), gesture: 'tap', when: { type: 'tapObject', target: id('pulse-btn') } },
        { id: 'together', text: 'Now grab the next spark while a drone chases you', why: 'Keep moving: drones are slow', do: [{ type: 'spawn', prefab: 'drone', at: id('spawn-r') }], target: tag('spark'), gesture: 'arrow', condition: { name: 'sparks', op: '>=', value: 4 }, timeout: 25, ifTimeout: 'next' },
        { id: 'go', text: 'Training over: drones now cost a life. Take every spark to open the door!', why: 'Your count is at the top left', target: id('goal-text') },
      ],
    },
    { id: 'door-lesson', start: 'action', version: 1, condition: { name: 'open', op: '==', value: 1 }, steps: [{ id: 'open', text: 'The door is open! Go through it', why: 'The Hive Core is waiting', target: id('exit'), gesture: 'arrow' }] },
    { id: 'nudge-move', start: 'action', style: 'hint', steps: [{ id: 'go', text: 'Drag anywhere to move to a spark', target: tag('spark'), gesture: 'drag', condition: { name: 'sparks', op: '>=', value: 1 }, timeout: 10 }] },
  ];
}

/** C2: the Core's lesson before its drones: hit it, then what PULSE is for; the drones start in its finish. */
function coreLessonC2() {
  return {
    id: 'core-lesson', start: 'action', version: 1, finish: [set('waves', 1), set('coretaught', 1)],
    steps: [
      { id: 'hit', text: 'Tap the Core to hit it', why: 'Each hit also charges your PULSE', target: id('core'), gesture: 'tap', when: { type: 'tapObject', target: id('core') }, ifGone: 'next', done: [{ type: 'feedback', event: 'collect', target: id('core') }] },
      { id: 'drones', text: 'Drones come next. At PULSE 3/3, tap PULSE to clear them all', why: 'Core 0 wins the game', target: id('pulse-btn') },
    ],
  };
}

function build(path, kind) {
  const p = JSON.parse(readFileSync(path, 'utf8'));
  p.meta = { ...p.meta, name: `Spark Courier (${kind === 'A' ? 'minimal onboarding' : kind === 'B' ? 'tutorial' : kind === 'C2' ? 'safe reading' : 'contextual onboarding'})`, background: '#10162a' };
  p.app = { ...p.app, appId: `com.bazisaz.sparkcourier${kind.toLowerCase()}` };
  p.variables = ['score', 'sparks', 'charge', 'ready', 'open', 'fight', 'corehp', 'taught'].map((name) => ({ name, initial: 0, saved: name === 'taught' }))
    .concat([{ name: 'lives', initial: 3, saved: false }, { name: 'best', initial: 0, saved: true }]);
  if (kind === 'A') p.variables = p.variables.filter((v) => v.name !== 'taught');
  if (kind === 'C2') p.variables.push({ name: 'waves', initial: 0, saved: false }, { name: 'coretaught', initial: 0, saved: true });
  p.scenes = scenes(kind);
  p.startScene = 'start';
  return p;
}

/** What differs between the builds, outside the onboarding: must be nothing. */
function differences(a, b) {
  const strip = (p) => {
    const q = structuredClone(p);
    delete q.meta.name;
    delete q.app.appId;
    q.variables = q.variables.filter((v) => v.name !== 'taught');
    for (const scene of q.scenes) {
      scene.objects = scene.objects.filter((o) => !['hint', 'goal-text'].includes(o.id));
      scene.rules = scene.rules.filter((r) => !['begin', 'later-plays'].includes(r.id) && !/^(goal|teach)-/.test(r.id));
      delete scene.tutorials;
    }
    return JSON.stringify(q);
  };
  return strip(a) === strip(b) ? [] : ['the builds differ outside their onboarding'];
}

if (checkOnly) {
  const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
  const d = [...differences(read(pathA), read(pathB)), ...(pathC ? differences(read(pathB), read(pathC)).map((x) => `${x} (B and C)`) : [])];
  console.log(d.length ? d.join('\n') : `Only the onboarding differs: the hint line and its rule (A); the tutorial, its two rules and "taught" (B)${pathC ? '; the objective line, its goal-/teach- rules and the tutorials (C)' : ''}.`);
  process.exit(d.length ? 1 : 0);
}
const a = build(pathA, 'A');
const b = build(pathB, 'B');
writeFileSync(pathA, JSON.stringify(a, null, 1) + '\n');
writeFileSync(pathB, JSON.stringify(b, null, 1) + '\n');
if (pathC) writeFileSync(pathC, JSON.stringify(build(pathC, 'C'), null, 1) + '\n');
if (pathC2) writeFileSync(pathC2, JSON.stringify(build(pathC2, 'C2'), null, 1) + '\n');
console.log(`Wrote ${pathA} (A) and ${pathB} (B)${pathC ? ` and ${pathC} (C)` : ''}${pathC2 ? ` and ${pathC2} (C2)` : ''}.`);
