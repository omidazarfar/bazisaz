// M3.C replay fixtures: small games from official blocks. Importing this file runs nothing.
import { box, project } from './benchmarks/encounter-fixtures.mjs';

const id = (i) => ({ by: 'id', id: i }), tag = (t) => ({ by: 'tag', tag: t });
const rule = (rid, when, then) => ({ id: rid, when, condition: null, then });
const set = (name, amount, op = 'add') => ({ type: 'setVariable', name, amount, op });

/** Seeded encounter fixture: random spawn times and places, chasing mobs, taps, drags, collisions, score. */
export function encounterFixture() {
  const p = project('M3C replay fixture', {
    width: 720, height: 1280,
    objects: [
      box('hero', 324, 900, 72, 72, { tags: ['hero'], color: '#4fc3f7', behaviors: [{ type: 'draggable' }] }),
      box('gate', 330, 40, 60, 40, { color: '#555555', behaviors: [{ type: 'spawner', prefabs: ['mob', 'imp'], minInterval: 0.25, maxInterval: 0.9, spreadX: 300, spreadY: 0, everyDistance: 0 }] }),
    ],
    prefabs: [
      box('mob', 0, 0, 64, 64, { tags: ['mob'], color: '#e57373', behaviors: [{ type: 'chase', targetTag: 'hero', speed: 110, axis: 'both', range: 0, away: false, avoidTag: '' }] }),
      box('imp', 0, 0, 48, 48, { tags: ['mob'], color: '#ffb74d', behaviors: [{ type: 'chase', targetTag: 'hero', speed: 160, axis: 'both', range: 0, away: false, avoidTag: '' }] }),
    ],
    rules: [
      rule('zap', { type: 'tapObject', target: tag('mob') }, [{ type: 'destroy', target: 'first' }, set('score', { random: [1, 3] })]),
      rule('bump', { type: 'touch', a: id('hero'), b: tag('mob') }, [{ type: 'destroy', target: 'second' }, set('hits', 1)]),
      rule('tick', { type: 'every', seconds: 1 }, [set('bonus', { formula: 'random(0, 9)' }, 'set')]),
    ],
  }, ['score', 'hits', 'bonus']);
  p.app.appId = 'com.example.m3creplay';
  return p;
}


/**
 * Input and state-transition fixture: two draggable pads (two fingers at once), a button to the end scene
 * (victory) that saves the best score, a retry button back, a score clock and a saved value read at start.
 */
export function transitionFixture() {
  const p = project('M3C input fixture', {
    width: 720, height: 1280,
    objects: [
      box('padA', 120, 700, 140, 140, { color: '#4fc3f7', behaviors: [{ type: 'draggable' }] }),
      box('padB', 460, 700, 140, 140, { color: '#81c784', behaviors: [{ type: 'draggable' }] }),
      box('win', 280, 200, 160, 100, { color: '#ffd54f' }),
    ],
    rules: [
      rule('clock', { type: 'every', seconds: 0.5 }, [set('score', 1)]),
      rule('finish', { type: 'tapObject', target: id('win') }, [set('best', { formula: 'max(best, score)' }, 'set'), { type: 'goToScene', scene: 'end' }]),
    ],
  }, ['score']);
  p.app.appId = 'com.example.m3cinput';
  p.variables.push({ name: 'best', initial: 0, saved: true });
  p.scenes.push({ id: 'end', name: 'end', width: 720, height: 1280, background: null, music: null, gravity: 0, prefabs: [], objects: [box('again', 260, 600, 200, 120, { color: '#e57373' })], rules: [rule('retry', { type: 'tapObject', target: id('again') }, [set('score', 0, 'set'), { type: 'goToScene', scene: 's' }])] });
  return p;
}
