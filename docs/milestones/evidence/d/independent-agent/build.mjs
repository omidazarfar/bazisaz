// Builds game.json for "Ember Blink": a portrait one-thumb arena slasher.
// Tap anywhere: the hero blinks there and slashes every enemy on the way.
// Run: node build.mjs  (writes game.json next to this file)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const base = JSON.parse(readFileSync(join(here, 'blank.json'), 'utf8'));

let n = 0;
const rid = (p) => `${p}-${++n}`;
const rule = (when, then, extra = {}) => ({ id: rid('r'), when, condition: null, then, ...extra });
const tag = (t) => ({ by: 'tag', tag: t });
const id = (i) => ({ by: 'id', id: i });
const HERO = tag('hero');
const text = (oid, x, y, s, size, color, extra = {}) => ({
  id: oid, name: oid, x, y, width: 0, height: 0,
  visual: { kind: 'text', text: s, color, size, weight: 'bold', align: 'center', outline: '#12081f', ...(extra.visual || {}) },
  tags: extra.tags || [], visible: extra.visible ?? true, behaviors: extra.behaviors || [], fixed: true,
  ...(extra.enter ? { enter: extra.enter } : {}), ...(extra.z != null ? { z: extra.z } : {}),
});

const C = { hero: '#7fe7ff', wisp: '#ff9a3d', brute: '#e0408a', omen: '#ff2a2a', blast: '#ffd36b' };

const game0 = {
  ...base,
  meta: {
    ...base.meta,
    name: 'Ember Blink',
    background: '#0d0a18',
  },
  app: { ...base.app, appId: 'com.example.emberblink' },
  variables: [
    { name: 'score', initial: 0, saved: false },
    { name: 'best', initial: 0, saved: true },
    { name: 'lives', initial: 3, saved: false },
    { name: 'hurt', initial: 0, saved: false },
    { name: 'dashing', initial: 0, saved: false },
    { name: 'combo', initial: 0, saved: false },
    { name: 'kills', initial: 0, saved: false },
    { name: 'ready', initial: 0, saved: false },
  ],
  effects: [
    { id: 'wispWarn', preset: 'warning', color: '#ff3b30', scale: 0.8, about: 'a wisp about to lunge' },
    { id: 'bruteWarn', preset: 'warning', color: '#ff2266', scale: 0.9, about: 'a brute about to charge' },
    { id: 'omenWarn', preset: 'warning', color: '#ff2a2a', scale: 1.1, about: 'an omen: an ember strike lands here' },
    { id: 'omenBurst', preset: 'shockwave', color: '#ffb347', scale: 1.3, parts: [{ kind: 'sound', sound: 'boom' }], about: 'the ember strike landing' },
    { id: 'heroSlash', preset: 'slash', color: '#bdf3ff', about: 'the blink slash' },
  ],
  customBehaviors: [
    {
      id: 'blinkTo', name: 'پرش به نقطه', about: 'The hero blinks to this mark, then the mark goes.', settings: [],
      rules: [
        rule({ type: 'start' }, [
          { type: 'vfx', effect: 'blink', at: HERO, toward: { by: 'self' } },
          { type: 'setVariable', name: 'dashing', op: 'set', amount: 1 },
          { type: 'playSound', sound: 'whoosh' },
          { type: 'glide', target: HERO, x: { formula: 'clamp(self.x - 35, 10, 640)' }, y: { formula: 'clamp(self.y - 35, 210, 1190)' }, seconds: 0.14, ease: 'out' },
          { type: 'wait', seconds: 0.24 },
          { type: 'setVariable', name: 'dashing', op: 'set', amount: 0 },
          { type: 'destroy', target: { by: 'self' } },
        ]),
      ],
    },
    {
      id: 'cuttable', name: 'بریدنی', about: 'Cut once per blink while the hero, blinking, overlaps it.', settings: [{ name: 'cut', initial: 0 }],
      rules: [
        rule({ type: 'every', seconds: 0.05 }, [
          { type: 'setValue', target: { by: 'self' }, name: 'cut', op: 'set', amount: 1 },
          { type: 'damage', target: { by: 'self' }, amount: 1 },
          { type: 'vfx', effect: 'heroSlash', at: HERO, toward: { by: 'self' } },
          { type: 'vfx', effect: 'hit', at: { by: 'self' }, from: HERO },
          { type: 'playSound', sound: 'slash' },
          { type: 'wait', seconds: 0.3 },
          { type: 'setValue', target: { by: 'self' }, name: 'cut', op: 'set', amount: 0 },
        ], { condition: { name: 'dashing', op: '==', value: 1 }, also: [
          { name: '', op: '==', value: 1, of: { by: 'self' }, touching: 'hero' },
          { name: 'cut', op: '==', value: 0, of: { by: 'self' } },
        ] }),
      ],
    },
    {
      id: 'omen', name: 'نشانه‌ی خطر', about: 'Warns for 1.1 s, then an ember strike lands on this spot.', settings: [],
      rules: [
        rule({ type: 'start' }, [
          { type: 'vfx', effect: 'omenWarn', at: { by: 'self' } },
          { type: 'playSound', sound: 'tick' },
        ]),
        rule({ type: 'every', seconds: 1.1 }, [
          { type: 'vfx', effect: 'omenBurst', at: { by: 'self' } },
          { type: 'spawn', prefab: 'blast', at: { by: 'self' } },
          { type: 'destroy', target: { by: 'self' } },
        ]),
      ],
    },
  ],
};

// ---------- Title ----------
const title = {
  id: 'title', name: 'Title', width: 720, height: 1280, background: '#0d0a18', music: 'music:mystery', gravity: 0,
  sky: 'night', vignette: true, bloom: true,
  objects: [
    text('t-name', 360, 250, 'EMBER BLINK', 96, '#ffd36b', { enter: { kind: 'from-top' } }),
    text('t-sub', 360, 380, 'Tap anywhere to blink there.', 38, '#cfe9ff', { enter: { kind: 'fade', delay: 0.3 } }),
    text('t-sub2', 360, 430, 'Slash every enemy on the way.', 38, '#cfe9ff', { enter: { kind: 'fade', delay: 0.4 } }),
    text('t-sub3', 360, 480, 'Red rings = danger. Move!', 38, '#ff7a6b', { enter: { kind: 'fade', delay: 0.5 } }),
    { id: 't-hero', name: 'Hero demo', x: 320, y: 640, width: 80, height: 80, visual: { kind: 'ellipse', color: C.hero }, glow: C.hero, tags: [], visible: true,
      behaviors: [{ type: 'pulse', amount: 0.15, seconds: 1.2 }] },
    { id: 't-play', name: 'Play button', x: 190, y: 900, width: 340, height: 130, visual: { kind: 'rect', color: '#ff7a1a', radius: 34, shade: true }, tags: ['btn-play'], visible: true, fixed: true, behaviors: [{ type: 'pulse', amount: 0.06, seconds: 1.4 }], enter: { kind: 'pop', delay: 0.2 } },
    text('t-play-word', 360, 932, 'PLAY', 64, '#ffffff', { tags: ['btn-play'], enter: { kind: 'pop', delay: 0.2 } }),
    text('t-best', 360, 1090, 'Best: {best}', 36, '#9aa3c7'),
  ],
  prefabs: [],
  rules: [
    rule({ type: 'tapObject', target: tag('btn-play'), key: 'Enter' }, [
      { type: 'playSound', sound: 'click', channel: 'ui' },
      { type: 'resetVariables' },
      { type: 'goToScene', scene: 'arena' },
    ]),
  ],
};

// ---------- Arena ----------
const enemyBody = { type: 'body', gravity: false, solidTag: 'wall', bounce: 0, edges: 'stop', oneWay: false };
const arena = {
  id: 'arena', name: 'Arena', width: 720, height: 1280, background: '#0d0a18', music: 'music:tense', gravity: 0,
  sky: 'night', vignette: true, bloom: true,
  attackSlots: { melee: 2, heavy: 1, total: 2 },
  objects: [
    { id: 'floor', name: 'Arena floor', x: 20, y: 200, width: 680, height: 1060, visual: { kind: 'rect', color: '#1a1430', radius: 60, outline: '#3d2c66' }, tags: [], visible: true, behaviors: [], z: -5 },
    { id: 'hud-band', name: 'HUD band (keeps enemies out of the score area)', x: 0, y: 0, width: 720, height: 200, visual: { kind: 'rect', color: '#0d0a18' }, opacity: 0, tags: ['wall'], visible: true, behaviors: [] },
    { id: 'hero', name: 'Hero', x: 325, y: 700, width: 70, height: 70, visual: { kind: 'ellipse', color: C.hero }, glow: C.hero, tags: ['hero', 'بازیکن'], visible: true, hitboxInset: 6, z: 5,
      behaviors: [
        { type: 'streak', color: '#bdf3ff', endColor: '#2a6cff', width: 26, seconds: 0.18, when: 'fast', speed: 700, blend: 'add' },
        { type: 'afterimage', every: 0.03, fade: 0.22, count: 5, color: '#7fe7ff', alpha: 0.45, when: 'fast', speed: 700 },
      ] },
    text('hud-score', 360, 40, '{score}', 72, '#ffffff'),
    text('hud-combo', 360, 128, 'Kills {kills}', 30, '#9aa3c7'),
    { id: 'hud-life', name: 'Life bar', x: 30, y: 60, width: 180, height: 26, visual: { kind: 'bar', variable: 'lives', max: 3, color: '#7fe7ff', back: '#2a2140' }, tags: [], visible: true, fixed: true, behaviors: [] },
    text('hud-life-word', 120, 96, 'LIFE', 26, '#7fe7ff'),
  ],
  prefabs: [
    { id: 'mark', name: 'Blink mark', x: 0, y: 0, width: 10, height: 10, visual: { kind: 'ellipse', color: '#ffffff' }, opacity: 0, tags: ['mark'], visible: true,
      behaviors: [{ type: 'custom', behavior: 'blinkTo' }] },
    { id: 'wisp', name: 'Wisp', x: 0, y: 0, width: 64, height: 64, visual: { kind: 'ellipse', color: C.wisp }, glow: '#ff6a00', tags: ['enemy', 'wisp'], visible: true, health: 1, invincible: 0.3,
      behaviors: [
        enemyBody,
        { type: 'chase', targetTag: 'hero', speed: 140, space: 18 },
        { type: 'custom', behavior: 'cuttable' },
        { type: 'attack', targetTag: 'hero', reach: 26, slot: 'melee', prepare: 0.1, telegraph: 0.6, active: 0.3, recover: 0.6, cooldown: 1.4, lunge: 380, waitAt: 170, warnColor: '#ff2a2a' },
      ] },
    { id: 'brute', name: 'Brute', x: 0, y: 0, width: 110, height: 110, visual: { kind: 'rect', color: C.brute, radius: 26, shade: true }, tags: ['enemy', 'brute'], visible: true, health: 3, healthBar: true, invincible: 0.3,
      behaviors: [
        enemyBody,
        { type: 'chase', targetTag: 'hero', speed: 80, space: 22 },
        { type: 'custom', behavior: 'cuttable' },
        { type: 'attack', targetTag: 'hero', reach: 40, slot: 'heavy', prepare: 0.2, telegraph: 0.9, active: 0.35, recover: 0.9, cooldown: 2, lunge: 560, waitAt: 200, warnColor: '#ff2266', priority: 1 },
      ] },
    { id: 'omen', name: 'Omen', x: 0, y: 0, width: 190, height: 190, visual: { kind: 'ellipse', color: C.omen }, opacity: 0.22, tags: ['omen'], visible: true,
      behaviors: [{ type: 'pulse', amount: 0.08, seconds: 0.35 }, { type: 'custom', behavior: 'omen' }] },
    { id: 'blast', name: 'Ember strike', x: 0, y: 0, width: 190, height: 190, visual: { kind: 'ellipse', color: C.blast }, opacity: 0.55, tags: ['blast'], visible: true, round: true,
      behaviors: [{ type: 'lifetime', seconds: 0.2 }] },
  ],
  rules: [],
  tutorials: [
    { id: 'learn-blink', version: 1, start: 'firstPlay',
      steps: [{ id: 'tap-step', text: 'Tap anywhere to blink there', target: { by: 'id', id: 'hero' }, why: 'You slash every enemy you pass', gesture: 'tap', when: { type: 'tap' } }],
      finish: [{ type: 'setVariable', name: 'ready', op: 'set', amount: 1 }] },
  ],
};

const g = (group, r) => ({ ...r, group });
arena.rules = [
  g('Start', rule({ type: 'start' }, [
    { type: 'setVariable', name: 'dashing', op: 'set', amount: 0 },
    { type: 'setVariable', name: 'hurt', op: 'set', amount: 0 },
    { type: 'musicIntensity', level: 40 },
  ])),
  g('Start', rule({ type: 'after', seconds: 2 }, [{ type: 'setVariable', name: 'ready', op: 'set', amount: 1 }], { note: 'Returning players (no lesson) start after 2 s.' })),
  g('Blink', rule({ type: 'tap' }, [{ type: 'spawn', prefab: 'mark', at: 'tap' }], { condition: { name: 'lives', op: '>', value: 0 }, note: 'Each tap makes a mark; its blinkTo behavior moves the hero there.' })),
  g('Kills', rule({ type: 'dead', target: tag('wisp') }, [
    { type: 'setVariable', name: 'combo', op: 'add', amount: 1 },
    { type: 'setVariable', name: 'kills', op: 'add', amount: 1 },
    { type: 'setVariable', name: 'score', op: 'add', amount: { formula: '10 * combo' } },
    { type: 'vfx', effect: 'defeat', at: 'first', color: C.wisp },
    { type: 'floatText', target: 'first', text: '+{combo}0', color: '#ffd36b', size: 50 },
    { type: 'playSound', sound: 'pop', pitch: { formula: 'min(12, combo * 2)' } },
    { type: 'destroy', target: 'first' },
  ])),
  g('Kills', rule({ type: 'dead', target: tag('brute') }, [
    { type: 'setVariable', name: 'combo', op: 'add', amount: 1 },
    { type: 'setVariable', name: 'kills', op: 'add', amount: 1 },
    { type: 'setVariable', name: 'score', op: 'add', amount: { formula: '30 * combo' } },
    { type: 'vfx', effect: 'defeat', at: 'first', color: C.brute, scale: 1.6 },
    { type: 'shake', strength: 8 },
    { type: 'floatText', target: 'first', text: 'BRUTE DOWN', color: '#ff7ab8', size: 44 },
    { type: 'playSound', sound: 'boom' },
    { type: 'destroy', target: 'first' },
  ])),
  g('Kills', rule({ type: 'variable', name: 'combo', op: '==', value: 2 }, [
    { type: 'vfx', effect: 'combo', at: HERO, scale: 1.2 },
    { type: 'floatText', target: HERO, text: 'x2 CHAIN', color: '#7fe7ff', size: 46 },
  ], { note: 'Two kills in one blink.' })),
  g('Kills', rule({ type: 'variable', name: 'combo', op: '==', value: 3 }, [
    { type: 'vfx', effect: 'hitCritical', at: HERO, color: '#7fe7ff' },
    { type: 'floatText', target: HERO, text: 'x3 CHAIN!', color: '#bdf3ff', size: 56 },
  ], { note: 'Three kills in one blink: rare, so the big effect.' })),
  g('Kills', rule({ type: 'variable', name: 'dashing', op: '==', value: 0 }, [
    { type: 'setVariable', name: 'combo', op: 'set', amount: 0 },
  ], { note: 'A chain ends when the blink ends.' })),
  // danger
  g('Danger', rule({ type: 'attackPhase', target: tag('wisp'), phase: 'telegraph' }, [
    { type: 'vfx', effect: 'wispWarn', at: 'first', follow: true },
  ])),
  g('Danger', rule({ type: 'attackPhase', target: tag('brute'), phase: 'telegraph' }, [
    { type: 'vfx', effect: 'bruteWarn', at: 'first', follow: true },
    { type: 'playSound', sound: 'tick' },
  ])),
  g('Danger', rule({ type: 'touch', a: HERO, b: tag('enemy') }, [{ type: 'send', name: 'hurt' }],
    { condition: { name: 'attacking', op: '==', value: 1, of: 'second' }, also: [{ name: 'dashing', op: '==', value: 0 }] })),
  g('Danger', rule({ type: 'touch', a: HERO, b: tag('blast') }, [{ type: 'send', name: 'hurt' }],
    { condition: { name: 'dashing', op: '==', value: 0 } })),
  g('Danger', rule({ type: 'touch', a: tag('enemy'), b: tag('blast') }, [
    { type: 'damage', target: 'first', amount: 3 },
  ], { note: 'Ember strikes burn enemies too: lure them in.' })),
  g('Danger', rule({ type: 'message', name: 'hurt' }, [
    { type: 'setVariable', name: 'hurt', op: 'set', amount: 1 },
    { type: 'setVariable', name: 'lives', op: 'subtract', amount: 1 },
    { type: 'vfx', effect: 'damage', at: HERO },
    { type: 'damage', target: 'second', amount: 0, push: 700 },
    { type: 'setEffect', place: 'world', target: HERO, kind: 'split', setting: 'amount', amount: 6, seconds: 0 },
    { type: 'playSound', sound: 'hit', duck: true },
    { type: 'wait', seconds: 0.15 },
    { type: 'setEffect', place: 'world', target: HERO, kind: 'split', setting: 'amount', amount: 0, seconds: 0.3 },
    { type: 'wait', seconds: 1.0 },
    { type: 'setVariable', name: 'hurt', op: 'set', amount: 0 },
  ], { condition: { name: 'hurt', op: '==', value: 0 }, note: 'Lose a life, then about 1.1 s safe.' })),
  g('Danger', rule({ type: 'variable', name: 'lives', op: '<=', value: 0 }, [
    { type: 'vfx', effect: 'defeat', at: HERO, color: C.hero, scale: 1.8 },
    { type: 'hide', target: HERO },
    { type: 'playSound', sound: 'lose', duck: true },
    { type: 'wait', seconds: 1.2 },
    { type: 'goToScene', scene: 'over' },
  ])),
  // waves
  g('Waves', rule({ type: 'every', seconds: { formula: 'max(0.7, 1.5 - kills * 0.03)' } }, [
    { type: 'spawn', prefab: 'wisp', at: 'inView', margin: 80, awayFrom: 'hero', minDistance: 320, apart: 30, maxAlive: 6, countTags: ['enemy'], clearOf: 'wall' },
  ], { condition: { name: 'ready', op: '==', value: 1 }, note: 'Wisps come faster as kills grow.' })),
  g('Waves', rule({ type: 'every', seconds: 6 }, [
    { type: 'spawn', prefab: 'brute', at: 'inView', margin: 100, awayFrom: 'hero', minDistance: 380, apart: 40, maxAlive: 2, clearOf: 'wall' },
  ], { condition: { name: 'kills', op: '>=', value: 8 } })),
  g('Waves', rule({ type: 'every', seconds: 4 }, [
    { type: 'spawn', prefab: 'omen', at: HERO },
  ], { condition: { name: 'kills', op: '>=', value: 4 }, note: 'An ember strike aimed where the hero stands now.' })),
  g('Waves', rule({ type: 'variable', name: 'kills', op: '>=', value: 8 }, [
    { type: 'musicIntensity', level: 80 },
  ])),
];

// ---------- Game over ----------
const over = {
  id: 'over', name: 'Game over', width: 720, height: 1280, background: '#0d0a18', music: 'music:mystery', gravity: 0,
  sky: 'night', vignette: true,
  objects: [
    text('o-title', 360, 230, 'BURNED OUT', 92, '#ff7a6b', { enter: { kind: 'from-top' } }),
    text('o-score', 360, 440, 'Score {score}', 60, '#ffffff', { enter: { kind: 'pop', delay: 0.2 } }),
    text('o-kills', 360, 530, 'Kills {kills}', 40, '#cfe9ff'),
    text('o-best', 360, 600, 'Best {best}', 40, '#ffd36b'),
    { id: 'o-retry', name: 'Try again', x: 190, y: 800, width: 340, height: 120, visual: { kind: 'rect', color: '#ff7a1a', radius: 32, shade: true }, tags: ['btn-retry'], visible: true, fixed: true, behaviors: [], enter: { kind: 'pop', delay: 0.4 } },
    text('o-retry-word', 360, 828, 'TRY AGAIN', 52, '#ffffff', { tags: ['btn-retry'], enter: { kind: 'pop', delay: 0.4 } }),
    { id: 'o-menu', name: 'Menu', x: 240, y: 970, width: 240, height: 96, visual: { kind: 'rect', color: '#3d2c66', radius: 28 }, tags: ['btn-menu'], visible: true, fixed: true, behaviors: [], enter: { kind: 'pop', delay: 0.5 } },
    text('o-menu-word', 360, 992, 'MENU', 42, '#ffffff', { tags: ['btn-menu'], enter: { kind: 'pop', delay: 0.5 } }),
  ],
  prefabs: [],
  rules: [
    rule({ type: 'start' }, [{ type: 'setVariable', name: 'best', op: 'max', amount: { variable: 'score' } }]),
    rule({ type: 'tapObject', target: tag('btn-retry'), key: 'Enter' }, [
      { type: 'playSound', sound: 'click', channel: 'ui' }, { type: 'resetVariables' }, { type: 'goToScene', scene: 'arena' }]),
    rule({ type: 'tapObject', target: tag('btn-menu'), key: 'Escape' }, [
      { type: 'playSound', sound: 'click', channel: 'ui' }, { type: 'goToScene', scene: 'title' }]),
  ],
};

delete game0.meta.feedback;
// No meta.vfx: with it the engine also plays its own preset on destroy/damage, doubling ours (seen in the lab).
// Every vfx action and effect profile names the style itself instead.
const neon = (v) => { if (Array.isArray(v)) v.forEach(neon); else if (v && typeof v === 'object') {
  if (v.type === 'vfx' && !v.style) v.style = 'neon';
  Object.values(v).forEach(neon); } };
const game = game0;
game.scenes = [title, arena, over];
game.startScene = 'title';
neon(game.scenes); neon(game.customBehaviors);
for (const e of game.effects) e.style = 'neon';
writeFileSync(join(here, 'game.json'), JSON.stringify(game, null, 1));
console.log('wrote game.json');
