// The visual-effects showcase (milestone 2, D): one portrait scene per style, a hero that dashes back and forth with
// a ribbon and afterimages, a training dummy, and a button for each library preset; tapping a button plays that
// effect on the dummy, aimed from the hero. `--baseline` writes the same layout made only of the effects Bazisaz had
// before D (burst, flash, shake, shockwave, zoomPunch, floatText, feedback, trail), the closest composition of each,
// so the two can be compared side by side.
//
//   node scripts/vfx/showcase.mjs <out.json>             the D showcase (6 scenes: clean, neon, retro, minimal, fantasy, pixel)
//   node scripts/vfx/showcase.mjs <out.json> --baseline  the before-D composition (1 scene)
import { writeFileSync } from 'node:fs';

const PRESETS = ['hit', 'hitHeavy', 'hitCritical', 'defeat', 'damage', 'block', 'dash', 'blink', 'impact', 'ability', 'powerUp', 'reward', 'combo', 'warning', 'bigImpact', 'dust', 'slash', 'slashHeavy', 'shockwave', 'spark'];
const STYLES = ['clean', 'neon', 'retro', 'minimal', 'fantasy', 'pixel'];
const id = (i) => ({ by: 'id', id: i });
const DUMMY = id('dummy');
const HERO = id('hero');

const rect = (oid, x, y, width, height, color, ext = {}) => ({ id: oid, name: oid, x, y, width, height, visual: { kind: 'rect', color, radius: 12 }, tags: [], visible: true, behaviors: [], ...ext });
const text = (oid, x, y, words, size, color = '#ffffff', ext = {}) => ({ id: oid, name: oid, x, y, width: 0, height: 0, visual: { kind: 'text', text: words, color, size, weight: 'bold', align: 'center' }, tags: [], visible: true, behaviors: [], fixed: true, ...ext });

/** What each preset looked like before D: the nearest composition of the old effects. */
function before(name) {
  const burst = (color, count, target = DUMMY) => ({ type: 'burst', target, color, count });
  const flash = (color, seconds = 0.15, target = DUMMY) => ({ type: 'flash', target, color, seconds });
  switch (name) {
    case 'hit': return [burst('#ffffff', 8), flash('#ffffff')];
    case 'hitHeavy': return [{ type: 'feedback', event: 'hit', target: DUMMY, strength: 2 }];
    case 'hitCritical': return [{ type: 'feedback', event: 'hit', target: DUMMY, strength: 2 }, burst('#ffe066', 24), { type: 'floatText', target: DUMMY, text: 'CRIT!', color: '#ffe066', size: 44 }];
    case 'defeat': return [{ type: 'feedback', event: 'destroy', target: DUMMY, color: '#ef5350' }];
    case 'damage': return [{ type: 'feedback', event: 'damage', target: HERO }];
    case 'block': return [burst('#ffffff', 6), { type: 'shake', strength: 3, axis: 'side' }];
    case 'dash': return [{ type: 'feedback', event: 'dash', target: HERO }];
    case 'blink': return [burst('#7fe7ff', 10, HERO), burst('#7fe7ff', 10)];
    case 'impact': return [burst('#ffffff', 6)];
    case 'ability': return [flash('#b388ff', 0.6, HERO), burst('#b388ff', 12, HERO)];
    case 'powerUp': return [{ type: 'feedback', event: 'collect', target: HERO, strength: 2 }, { type: 'floatText', target: HERO, text: 'POWER!', color: '#ffe066', size: 40 }];
    case 'reward': return [{ type: 'feedback', event: 'collect', target: DUMMY }];
    case 'combo': return [{ type: 'floatText', target: DUMMY, text: 'x3', color: '#ffe066', size: 40 }, burst('#ffe066', 8)];
    case 'warning': return [flash('#ff3b30', 0.6)];
    case 'bigImpact': return [{ type: 'shockwave', at: DUMMY, size: 500 }, { type: 'shake', strength: 16 }, { type: 'zoomPunch', amount: 1.08, seconds: 0.3 }, burst('#ffd54a', 30)];
    case 'dust': return [burst('#a1887f', 6)];
    case 'slash': return [burst('#bdf3ff', 10), flash('#ffffff')];
    case 'slashHeavy': return [burst('#bdf3ff', 18), flash('#ffffff'), { type: 'shake', strength: 6 }];
    case 'shockwave': return [{ type: 'shockwave', at: DUMMY, size: 400 }];
    case 'spark': return [burst('#ffffff', 4)];
    default: throw new Error(name);
  }
}

/** The same moment with D: one vfx action (blink and dash start at the hero). */
function after(name, style) {
  if (name === 'blink') return [{ type: 'vfx', effect: name, at: HERO, toward: DUMMY, style }];
  if (name === 'dash' || name === 'damage' || name === 'ability' || name === 'powerUp') return [{ type: 'vfx', effect: name, at: HERO, toward: DUMMY, style }];
  const color = name === 'defeat' ? '#ef5350' : undefined;
  return [{ type: 'vfx', effect: name, at: DUMMY, from: HERO, place: name === 'impact' || name === 'block' ? 'contact' : undefined, style, ...(color ? { color } : {}) }];
}

function scene(sid, label, baseline, style, next) {
  const objects = [
    text('title', 360, 70, baseline ? 'EFFECTS BEFORE D' : `EFFECTS: ${label.toUpperCase()}`, 46, '#ffe066'),
    text('hint', 360, 130, 'Tap a button: it plays on the dummy', 26, '#9fb0d0'),
    rect('dummy', 470, 330, 110, 110, '#ef5350'),
    rect('hero', 90, 350, 70, 70, '#4fc3f7', {
      behaviors: [
        { type: 'patrol', axis: 'x', distance: 220, speed: 520 },
        ...(baseline ? [{ type: 'trail', color: '#7fe7ff', size: 14, rate: 30 }] : [
          { type: 'streak', color: '#7fe7ff', endColor: '#2a6cff', width: 18, seconds: 0.22, when: 'moving', blend: 'add' },
          { type: 'afterimage', every: 0.06, fade: 0.22, count: 4, color: '#7fe7ff', alpha: 0.35, when: 'fast', speed: 300 },
        ]),
      ],
    }),
  ];
  const rules = [];
  PRESETS.forEach((name, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 30 + col * 168, y = 560 + row * 128;
    objects.push(rect(`b-${name}`, x, y, 156, 108, '#26304a', { fixed: true, tags: ['button'] }));
    objects.push(text(`l-${name}`, x + 78, y + 40, name, name.length > 9 ? 22 : 26, '#ffffff'));
    rules.push({ id: `r-${name}`, when: { type: 'tapObject', target: id(`b-${name}`) }, condition: null, then: [{ type: 'flash', target: 'first', color: '#4fc3f7', seconds: 0.15 }, ...(baseline ? before(name) : after(name, style))] });
  });
  if (next) {
    objects.push(rect('next', 210, 1210, 300, 60, '#3b4a7a', { fixed: true }));
    objects.push(text('next-l', 360, 1226, `Next style: ${next.label}`, 26));
    rules.push({ id: 'r-next', when: { type: 'tapObject', target: id('next') }, condition: null, then: [{ type: 'goToScene', scene: next.id }] });
  }
  return { id: sid, name: label, width: 720, height: 1280, background: null, music: null, gravity: 0, prefabs: [], objects, rules };
}

export function showcase({ baseline = false } = {}) {
  const scenes = baseline
    ? [scene('before', 'before D', true, undefined, null)]
    : STYLES.map((s, i) => scene(s, s, false, s, { id: STYLES[(i + 1) % STYLES.length], label: STYLES[(i + 1) % STYLES.length] }));
  return {
    formatVersion: 3,
    meta: { name: baseline ? 'Effects before D' : 'Bazisaz effects showcase', orientation: 'portrait', width: 720, height: 1280, background: '#141826', fontFamily: 'Fredoka', transition: 'none' },
    app: { appId: 'com.example.vfxshowcase', versionCode: 1, versionName: '1.0', icon: null },
    ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
    sound: false, assets: {}, lists: [], variables: [],
    startScene: scenes[0].id,
    scenes,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = process.argv[2];
  if (!out) throw new Error('usage: node scripts/vfx/showcase.mjs <out.json> [--baseline]');
  writeFileSync(out, JSON.stringify(showcase({ baseline: process.argv.includes('--baseline') }), null, 1) + '\n');
  console.log('wrote', out);
}
