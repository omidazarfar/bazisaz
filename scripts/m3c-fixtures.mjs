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

