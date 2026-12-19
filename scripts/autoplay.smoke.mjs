// The ready-made player (scripts/autoplay.mjs, `game.mjs autoplay`): a small game it must win from a plan of a few
// lines (run from enemies, pick up gems, choose a card on a paused screen, press a button and tap an enemy), a
// plan with a mistake it must refuse in plain words, a lost run whose health loss it puts on the right group, and a
// target under the pause button, which it taps beside the button (never opening the pause menu by accident).
// Run `npm run build` first.   node scripts/autoplay.smoke.mjs
import { autoplay, normalizePlan } from './autoplay.mjs';
import { launch } from './lib.mjs';

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const thing = (id, x, y, w, h, more = {}) => ({ id, name: id, x, y, width: w, height: h, visual: { kind: 'rect', color: '#447744' }, tags: [], visible: true, behaviors: [], ...more });
const tag = (t) => ({ by: 'tag', tag: t });
const C = (name, op, value) => ({ name, op, value });
const set = (name, amount, op = 'set') => ({ type: 'setVariable', name, op, amount });
const steer = { type: 'steer', speed: 320, control: 'stick', upTag: '', downTag: '', leftTag: '', rightTag: '', face: false };
const game = (enemySpeed) => ({
  formatVersion: 3, meta: { name: 'Autoplay', orientation: 'portrait', width: 720, height: 1280, background: '#223344' },
  app: { appId: 'com.example.autoplay', versionCode: 1, versionName: '1.0', icon: null },
  ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
  sound: false, assets: {}, textVariables: [], lists: [], startScene: 'play',
  variables: ['hp', 'score', 'card', 'aim', 'kills'].map((name) => ({ name, initial: name === 'hp' ? 100 : 0, saved: false })),
  scenes: [
    { id: 'play', name: 'Play', width: 1600, height: 1600, background: null, music: null, gravity: 0, prefabs: [], objects: [
      thing('hero', 770, 770, 60, 60, { tags: ['player'], behaviors: [steer, { type: 'camera', smoothing: 0 }] }),
      ...[[200, 200], [1300, 250], [250, 1300]].map(([x, y], k) => thing(`foe${k}`, x, y, 60, 60, { tags: ['enemy'], visual: { kind: 'rect', color: '#cc3333' }, behaviors: [{ type: 'chase', targetTag: 'player', speed: enemySpeed }] })),
      ...[[1000, 800], [600, 1050], [1100, 1150], [520, 560], [1250, 700]].map(([x, y], k) => thing(`gem${k}`, x, y, 30, 30, { tags: ['gem'], visual: { kind: 'rect', color: '#33ccff' } })),
      thing('card-a', 100, 500, 240, 300, { fixed: true, screen: 'pick', tags: ['card'] }), thing('card-b', 380, 500, 240, 300, { fixed: true, screen: 'pick', tags: ['card'] }),
      thing('zap', 560, 1100, 120, 120, { fixed: true, visible: false, visual: { kind: 'rect', color: '#ffcc00' } }),
    ], rules: [
      { id: 'gem', when: { type: 'touch', a: tag('player'), b: tag('gem') }, condition: null, then: [set('score', 1, 'add'), { type: 'destroy', target: 'second' }] },
      { id: 'hurt', when: { type: 'touch', phase: 'stay', every: 0.5, a: tag('player'), b: tag('enemy') }, condition: null, then: [set('hp', 10, 'subtract')] },
      { id: 'cards', when: { type: 'every', seconds: 0.2 }, condition: C('score', '>=', 3), also: [C('card', '==', 0)], then: [set('card', -1), { type: 'openScreen', screen: 'pick', pause: true }] },
      { id: 'pick-a', when: { type: 'tapObject', target: { by: 'id', id: 'card-a' } }, condition: null, then: [set('card', 1), { type: 'closeScreen', screen: 'pick' }, { type: 'show', target: { by: 'id', id: 'zap' } }] },
      { id: 'pick-b', when: { type: 'tapObject', target: { by: 'id', id: 'card-b' } }, condition: null, then: [set('card', 2), { type: 'closeScreen', screen: 'pick' }, { type: 'show', target: { by: 'id', id: 'zap' } }] },
      { id: 'press', when: { type: 'tapObject', target: { by: 'id', id: 'zap' } }, condition: null, then: [set('aim', 1), { type: 'hide', target: { by: 'id', id: 'zap' } }] },
      { id: 'cut', when: { type: 'tapObject', target: tag('enemy') }, condition: C('aim', '==', 1), then: [set('kills', 1, 'add'), set('aim', 0), { type: 'destroy', target: 'first' }] },
      { id: 'won', when: { type: 'every', seconds: 0.2 }, condition: C('kills', '>=', 1), also: [C('score', '>=', 5)], then: [{ type: 'goToScene', scene: 'win' }] },
      { id: 'lost', when: { type: 'every', seconds: 0.2 }, condition: C('hp', '<=', 0), then: [{ type: 'goToScene', scene: 'over' }] },
    ] },
    { id: 'win', name: 'Win', width: 720, height: 1280, background: null, music: null, gravity: 0, prefabs: [], objects: [], rules: [] },
    { id: 'over', name: 'Over', width: 720, height: 1280, background: null, music: null, gravity: 0, prefabs: [], objects: [], rules: [] },
  ],
});
const plan = {
  format: 'bazisaz-autoplay/1', player: 'player',
  avoid: [{ tag: 'enemy', radius: 260 }], seek: [{ tag: 'gem', radius: 1200, weight: 1 }],
  screens: [{ tag: 'card', pick: 'random' }],
  buttons: [{ id: 'zap', after: 10, then: { tag: 'enemy', times: 1, wait: 12 } }],
  health: 'hp', watch: ['score', 'kills'], every: 5, seconds: 60,
  end: [{ scene: 'win', result: 'won' }, { scene: 'over', result: 'lost' }],
};

const bad = normalizePlan({ ...plan, avoid: [{ radius: 3 }], speed: 2 });
check('a plan with mistakes is refused in plain words', bad.wrong.length === 2 && bad.wrong.some((w) => w.includes('"speed" is not a plan field')) && bad.wrong.some((w) => w.includes('avoid[0] needs "tag"')), JSON.stringify(bad.wrong));

const browser = await launch();
try {
  const won = await autoplay(game(60), plan, { browser });
  check('it wins the small game: gems, a card on the paused screen, the button, an enemy tapped', won.status === 'ok' && won.result === 'won' && won.pressed === 1 && won.taps >= 3, won.text);
  check('it says when and why it ended, in a few lines', /^Won at 0:\d\d \(scene win\)/.test(won.text) && won.text.split('\n').length <= 20, won.text);
  check('no page errors while it plays', won.errors.length === 0, won.errors.join(' | '));
  const lost = await autoplay(game(420), { ...plan, seek: [], buttons: [], seconds: 40 }, { browser });
  check('fast enemies beat it: lost, and the health went to "enemy"', lost.result === 'lost' && (lost.damage.Play?.enemy ?? 0) >= 90, lost.text);
  // A pause button on the screen over the middle of the only target: a person taps the target beside it.
  const covered = game(0);
  const sc = covered.scenes[0];
  sc.objects = sc.objects.filter((o) => !/^foe[12]$/.test(o.id) && !o.id.startsWith('gem'));
  sc.objects.find((o) => o.id === 'hero').behaviors[0] = { ...steer, speed: 0 };
  Object.assign(sc.objects.find((o) => o.id === 'foe0'), { x: 1000, y: 900, width: 160, height: 160 });
  sc.objects.find((o) => o.id === 'zap').visible = true;
  sc.objects.push(thing('pause', 610, 790, 60, 60, { fixed: true, visual: { kind: 'rect', color: '#ffffff' } }), thing('menu-box', 160, 400, 400, 200, { fixed: true, screen: 'menu' }));
  sc.rules.push({ id: 'pause', when: { type: 'tapObject', target: { by: 'id', id: 'pause' } }, condition: null, then: [{ type: 'openScreen', screen: 'menu', pause: true }] });
  sc.rules.find((r) => r.id === 'won').also = [];
  const aimed = await autoplay(covered, { ...plan, seek: [], screens: [], seconds: 30 }, { browser });
  check('a target under the pause button is tapped beside the button, not through it', aimed.result === 'won' && aimed.pressed >= 1, aimed.text);
  sc.objects.find((o) => o.id === 'pause').width = sc.objects.find((o) => o.id === 'pause').height = 400;
  Object.assign(sc.objects.find((o) => o.id === 'pause'), { x: 400, y: 600 });
  const hidden = await autoplay(covered, { ...plan, seek: [], screens: [], seconds: 8 }, { browser });
  check('a target the button hides completely is not tapped at all (and the run says so)', hidden.result === 'time' && hidden.text.includes('target taps skipped'), hidden.text);
  const tooFew = await autoplay(game(60), { ...plan, screens: [] , seconds: 40 }, { browser });
  check('a paused screen the plan cannot answer is reported as stuck, not waited on for ever', tooFew.result === 'stuck' && tooFew.text.includes('paused screen'), tooFew.text);
} finally {
  await browser.close();
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
