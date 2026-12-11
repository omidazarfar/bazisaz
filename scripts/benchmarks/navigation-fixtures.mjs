// Historical B2 deterministic fixtures, shared by its original benchmark and F matched audit.
import {box,project} from './encounter-fixtures.mjs';
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const solid = { type: 'body', gravity: false, solidTag: 'wall', bounce: 0, edges: 'stop', oneWay: false };
const wall = (id, x, y, w, h) => box(id, x, y, w, h, { tags: ['wall'], color: '#455a64' });
const SIZES = [24, 40, 64, 96];

/**
 * A representative 2000×1400 maze: three walls across with gaps of 60–320 px (some only small enemies fit), short
 * pillars between, the target at the bottom. `n` chasers of four sizes in the upper bands.
 */
export function maze(n, { fit = true, moving = false, door = false, space = 8 } = {}) {
  seed = 7;
  const W = 2000;
  const H = 1400;
  const objects = [];
  const rows = [[330, [[120, 60], [700, 200], [1500, 320]]], [680, [[300, 320], [980, 90], [1700, 140]]], [1030, [[200, 140], [900, 320], [1600, 70]]]];
  let k = 0;
  for (const [y, gaps] of rows) {
    let x = 0;
    for (const [gx, gw] of gaps) {
      objects.push(wall(`w${k++}`, x, y, gx - x, 40));
      x = gx + gw;
    }
    objects.push(wall(`w${k++}`, x, y, W - x, 40));
  }
  for (let i = 0; i < 6; i++) objects.push(wall(`p${i}`, 250 + i * 300, 480 + (i % 2) * 350, 60, 120));
  if (door) objects.push(box('door', 900, 1030, 320, 40, { tags: ['wall'], color: '#ffb300' }));
  objects.push(box('hero', W / 2 - 36, 1250, 72, 72, { tags: ['hero'], color: '#4fc3f7', behaviors: moving ? [{ type: 'patrol', axis: 'x', distance: 800, speed: 260 }] : [] }));
  // Chasers in the two upper bands (y 0..330 and 370..680), placed on a jittered lattice.
  const bands = [[10, 320], [380, 670]];
  for (let i = 0; i < n; i++) {
    const size = SIZES[i % 4];
    const [y0, y1] = bands[i % 2];
    const x = 20 + random() * (W - 40 - size);
    const y = y0 + random() * (y1 - y0 - size);
    const chase = { type: 'chase', targetTag: 'hero', speed: 140, avoidTag: 'wall', ...(fit ? { fit: true } : {}), ...(space ? { space } : {}) };
    objects.push(box(`f${i}`, x, y, size, size, { tags: ['foe'], color: '#ef5350', behaviors: [solid, chase] }));
  }
  const rules = door ? [
    { id: 'shut', when: { type: 'every', seconds: 1 }, condition: null, then: [{ type: 'hide', target: { by: 'id', id: 'door' } }] },
    { id: 'open', when: { type: 'every', seconds: 1 }, condition: null, then: [{ type: 'wait', seconds: 0.5 }, { type: 'show', target: { by: 'id', id: 'door' } }] },
  ] : [];
  return project(`Nav ${n}`, { width: W, height: H, objects, rules });
}

/** A 4000×4000 world (≈ 40 000 cells of 20 px): grid rebuild and size-class cost at the limit, walls toggling. */
export function bigWorld() {
  seed = 9;
  const objects = [box('hero', 1964, 3800, 72, 72, { tags: ['hero'] })];
  for (let i = 0; i < 60; i++) objects.push(wall(`w${i}`, random() * 3800, 400 + random() * 3000, 60 + random() * 300, 40 + random() * 200));
  objects.push(box('door', 1800, 2000, 400, 40, { tags: ['wall'] }));
  for (let i = 0; i < 40; i++) objects.push(box(`f${i}`, 100 + (i % 20) * 190, 40 + Math.floor(i / 20) * 120, SIZES[i % 4], SIZES[i % 4], { tags: ['foe'], behaviors: [solid, { type: 'chase', targetTag: 'hero', speed: 140, avoidTag: 'wall', fit: true }] }));
  const rules = [{ id: 'toggle', when: { type: 'every', seconds: 0.5 }, condition: null, then: [{ type: 'hide', target: { by: 'id', id: 'door' } }, { type: 'wait', seconds: 0.25 }, { type: 'show', target: { by: 'id', id: 'door' } }] }];
  return project('Big world', { width: 4000, height: 4000, objects, rules });
}

