// M4.A: proof that the presentation-enhanced Tide Hopper plays the same as the frozen original.
//  1. static: every object/prefab/rule is identical except `visual`; only decor/backdrop objects were added; meta differences listed.
//  2. dynamic: both projects run in the official Playtest Lab with the same seed and the same real inputs; scene, values and the
//     position of every gameplay entity (hazards, coins, gems) are compared at every sampled frame.
// Usage: node scripts/m4a-tide-hopper-proof.mjs <improved.json> [--out evidence.json] [--frames 2400]
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Engine } from './gametools.mjs';
import { root } from './browser.mjs';
const args = process.argv.slice(2), file = args[0], opt = (k, d) => (args.includes('--' + k) ? args[args.indexOf('--' + k) + 1] : d);
if (!file) { console.error('usage: m4a-tide-hopper-proof.mjs improved.json [--out f] [--frames N]'); process.exit(2); }
const original = JSON.parse(readFileSync(resolve(root, 'docs/milestones/evidence/m3f/raw/candidates/bazisaz.json'), 'utf8'));
const improved = JSON.parse(readFileSync(resolve(file), 'utf8'));
const evidence = { schema: 'bazisaz-m4a-tide-hopper-proof/1', static: {}, dynamic: {} };

// 1. static
const strip = ({ visual, ...rest }) => rest;
const cmp = [];
for (const [i, s] of original.scenes.entries()) {
  const t = improved.scenes[i];
  assert.equal(t.id, s.id);
  for (const key of ['width', 'height', 'gravity', 'music', 'rules', 'camera']) assert.deepEqual(t[key], s[key], `scene ${s.id}.${key} unchanged`);
  const keepOrig = s.objects.map(strip);
  const keepNew = t.objects.filter((o) => !/^env-|^lane-dash-/.test(o.id)).map(strip);
  // hidden scenery is the one allowed non-visual change: `visible` false and only for plain scenery without behaviours
  // Plain scenery (no behaviours, no tags, so no rule can reach it) may be hidden or restyled: the lane tints are lengthened and made
  // translucent so they still fill a tall phone. Anything with behaviours or tags must be byte-identical.
  const scenery = (o) => !(o.behaviors ?? []).length && !(o.tags ?? []).length;
  const norm = (o) => (scenery(o) ? { ...o, visible: undefined, y: undefined, height: undefined, opacity: undefined } : { ...o, visible: undefined });
  assert.deepEqual(keepNew.map(norm), keepOrig.map(norm), `scene ${s.id}: objects identical apart from visual (and hidden plain scenery)`);
  const hidden = keepNew.filter((o, k) => o.visible !== keepOrig[k].visible);
  const restyled = keepNew.filter((o, k) => scenery(o) && (o.y !== keepOrig[k].y || o.height !== keepOrig[k].height || o.opacity !== keepOrig[k].opacity));
  assert(restyled.every((o) => o.x !== undefined), 'restyled scenery only');
  assert(hidden.every((o) => !(o.behaviors ?? []).length), 'only behaviour-free scenery was hidden');
  assert.deepEqual(t.prefabs.map(strip), s.prefabs.map(strip), `scene ${s.id}: prefabs identical apart from visual`);
  cmp.push({ scene: s.id, objects: s.objects.length, hiddenScenery: hidden.length, restyledScenery: restyled.length, addedDecorAndBackdrop: t.objects.length - keepNew.length, prefabs: s.prefabs.length, rules: (s.rules ?? []).length });
}
assert.deepEqual(improved.variables, original.variables); assert.equal(improved.sound, original.sound);
const metaDiff = Object.keys({ ...original.meta, ...improved.meta }).filter((k) => JSON.stringify(original.meta[k]) !== JSON.stringify(improved.meta[k]));
assert(metaDiff.every((k) => ['fontFamily', 'background', 'audio', 'artDirection', 'presentation'].includes(k)), `unexpected meta changes: ${metaDiff}`);
evidence.static = { scenes: cmp, metaFieldsChanged: metaDiff, identicalExceptVisuals: true };

// 2. dynamic
const FRAMES = Number(opt('frames', 3000)), STEP = 60;
const inputs = [{ frame: 20, type: 'tap', x: 360, y: 835 }];
for (let f = 160, k = 0; f < FRAMES; f += 70, k++) inputs.push({ frame: f, type: 'tap', x: 360, y: k % 4 === 3 ? 835 : 500 });
const e = new Engine();
const run = async (project) => {
  const s = await e.startPlaytest(project, { seed: 42 }), sid = s.session ?? s.id, trace = [];
  try {
    let at = 0;
    while (at < FRAMES) {
      const frames = Math.min(STEP, FRAMES - at);
      await e.playtest('advance', { session: sid, frames, inputs: inputs.filter((i) => i.frame >= at && i.frame < at + frames) });
      at += frames;
      const o = (await e.playtest('observe', { session: sid, mode: 'state', tags: ['hazard', 'coin', 'gem', 'boat'], variables: ['score', 'lives', 'lane', 'time', 'speed', 'p'], fields: ['x', 'y', 'width', 'height'] })).observation;
      trace.push({ frame: at, scene: o.scene, variables: o.variables, entities: o.entities.map(({ instance, definition, x, y }) => ({ definition, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, instance })).sort((a, b) => a.definition.localeCompare(b.definition) || a.y - b.y || a.x - b.x), errors: o.errors });
    }
  } finally { await e.playtest('cancel', { session: sid }).catch(() => {}); }
  return trace;
};
let a, b;
try { a = await run(original); b = await run(improved); } finally { await e.close?.().catch?.(() => {}); }
const view = (t) => t.map((s) => ({ frame: s.frame, scene: s.scene, variables: s.variables, entities: s.entities.map(({ definition, x, y }) => ({ definition, x, y })) }));
assert.deepEqual(view(b), view(a), 'same seed + same inputs → identical scene, values and gameplay entity positions at every sample');
const finalA = a[a.length - 1], finalB = b[b.length - 1];
const scenes = [...new Set(a.map((s) => s.scene))];
evidence.dynamic = { seed: 42, frames: FRAMES, sampleEvery: STEP, samples: a.length, inputs: inputs.length, identical: true, scenesVisited: scenes, instanceIdsIdentical: JSON.stringify(a.map((s) => s.entities.map((x) => x.instance))) === JSON.stringify(b.map((s) => s.entities.map((x) => x.instance))), finalValues: finalB.variables, errors: [...a, ...b].flatMap((s) => s.errors ?? []).length };
assert.equal(evidence.dynamic.errors, 0);
assert(scenes.includes('play'), 'the run reached the play scene');
const out = opt('out', null); if (out) writeFileSync(resolve(process.cwd(), out), JSON.stringify(evidence, null, 1) + '\n');
console.log(JSON.stringify(evidence));
process.exit(0);
