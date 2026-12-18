// M4.B: proof that a dressed game plays like the original. Same two checks as the M4.A Tide Hopper proof, for any game:
//  1. static: everything except `visual`/`visible` (and added env-* scenery) is identical, rules and prefabs byte-identical.
//  2. dynamic: same seed + same real taps in the official Playtest Lab; scene, variables and gameplay entity positions equal at each sample.
// Usage: node scripts/m4b-dress-proof.mjs original.json dressed.json --tags a,b --vars x,y [--start 360,855] [--frames 2400] [--out f]
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Engine } from './gametools.mjs';
const args = process.argv.slice(2), opt = (k, d) => (args.includes('--' + k) ? args[args.indexOf('--' + k) + 1] : d);
const [fa, fb] = args;
if (!fa || !fb) { console.error('usage: m4b-dress-proof.mjs original.json dressed.json --tags a,b --vars x,y'); process.exit(2); }
const original = JSON.parse(readFileSync(resolve(fa), 'utf8')), dressed = JSON.parse(readFileSync(resolve(fb), 'utf8'));
const tags = opt('tags', 'player,enemy').split(','), vars = opt('vars', '').split(',').filter(Boolean);
const FRAMES = Number(opt('frames', 2400)), STEP = 60, [sx, sy] = opt('start', '360,855').split(',').map(Number);
const evidence = { schema: 'bazisaz-m4b-dress-proof/1', static: {}, dynamic: {} };

const strip = ({ visual, visible, z, ...rest }) => rest;
const scenes = [];
for (const [i, s] of original.scenes.entries()) {
  const t = dressed.scenes[i]; assert.equal(t.id, s.id);
  for (const k of ['width', 'height', 'gravity', 'music', 'rules', 'camera']) assert.deepEqual(t[k], s[k], `scene ${s.id}.${k} unchanged`);
  const added = t.objects.filter((o) => /^(env|kit)-/.test(o.id)), kept = t.objects.filter((o) => !/^(env|kit)-/.test(o.id));
  assert.deepEqual(kept.map(strip), s.objects.map(strip), `scene ${s.id}: objects identical apart from visual/visible`);
  const hidden = kept.filter((o, k) => o.visible !== s.objects[k].visible);
  assert(hidden.every((o) => !(o.behaviors ?? []).length && !(o.tags ?? []).length), 'only behaviour-free, tag-free scenery was hidden');
  assert.deepEqual((t.prefabs ?? []).map(strip), (s.prefabs ?? []).map(strip), `scene ${s.id}: prefabs identical apart from visual`);
  scenes.push({ scene: s.id, objects: s.objects.length, prefabs: (s.prefabs ?? []).length, rules: (s.rules ?? []).length, hiddenScenery: hidden.map((o) => o.id), addedScenery: added.length });
}
assert.deepEqual(dressed.variables, original.variables); assert.equal(dressed.sound, original.sound);
evidence.static = { scenes, identicalExceptVisuals: true };

const inputs = [{ frame: 20, type: 'tap', x: sx, y: sy }];
for (let f = 90, k = 0; f < FRAMES; f += 37, k++) inputs.push({ frame: f, type: 'tap', x: 120 + ((k * 173) % 480), y: 300 + ((k * 229) % 700) });
const e = new Engine();
const run = async (project) => {
  const s = await e.startPlaytest(project, { seed: 42 }), sid = s.session ?? s.id, trace = [];
  try {
    for (let at = 0; at < FRAMES; at += STEP) {
      await e.playtest('advance', { session: sid, frames: STEP, inputs: inputs.filter((i) => i.frame >= at && i.frame < at + STEP) });
      const o = (await e.playtest('observe', { session: sid, mode: 'state', tags, variables: vars, fields: ['x', 'y', 'width', 'height'] })).observation;
      trace.push({ frame: at + STEP, scene: o.scene, variables: o.variables, entities: o.entities.map(({ definition, x, y }) => ({ definition, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 })).sort((a, b) => a.definition.localeCompare(b.definition) || a.y - b.y || a.x - b.x), errors: o.errors });
    }
  } finally { await e.playtest('cancel', { session: sid }).catch(() => {}); }
  return trace;
};
let a, b;
try { a = await run(original); b = await run(dressed); } finally { await e.close?.().catch?.(() => {}); }
const view = (t) => t.map(({ frame, scene, variables, entities }) => ({ frame, scene, variables, entities }));
assert.deepEqual(view(b), view(a), 'same seed + same inputs → identical scene, values and gameplay entity positions at every sample');
const seen = [...new Set(a.map((s) => s.scene))];
evidence.dynamic = { seed: 42, frames: FRAMES, sampleEvery: STEP, samples: a.length, inputs: inputs.length, identical: true, scenesVisited: seen, entitiesSeenMax: Math.max(...a.map((s) => s.entities.length)), finalValues: b[b.length - 1].variables, errors: [...a, ...b].flatMap((s) => s.errors ?? []).length };
assert.equal(evidence.dynamic.errors, 0);
assert(seen.length > 1, 'the run left the first scene (taps reached the game)');
const out = opt('out', null); if (out) writeFileSync(resolve(out), JSON.stringify(evidence, null, 1) + '\n');
console.log(JSON.stringify(evidence));
process.exit(0);
