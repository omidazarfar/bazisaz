// Comparative demonstration check (milestone "Good by default", increment H): the original Needle Run (kept as it
// was, rated 3/100 by the owner) against the improved demo built with the new defaults. Quality notes for both, and
// a scripted play of the improved demo's first level (the lever opens the door; the flag leads to level 2).
// This is evidence that the capabilities work together, NOT a judgement of fun: that needs a person playing.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { Engine } from './gametools.mjs';
import { check, finish, root } from './lib.mjs';
import { buildImproved } from './benchmarks/needle-run-improved.mjs';

const out = resolve(root, 'test-output/demos'); mkdirSync(out, { recursive: true });
const engine = new Engine();
try {
  const original = JSON.parse(readFileSync(resolve(root, 'benchmarks/needle-run/project.json'), 'utf8'));
  const before = await engine.agent('check', original);
  const ids = before.quality.map((n) => n.id);
  console.log('original quality notes:', before.quality.map((n) => `[${n.confidence}] ${n.id}`).join(', '));
  check('the original Needle Run still runs (kept unchanged)', before.problems.length === 0);
  check('quality notes name what the owner felt: stiff movement, a door opened by a far button, one level', ['instant-movement', 'remote-door-button', 'one-level'].every((i) => ids.includes(i)), ids.join(','));
  const improved = await buildImproved(engine);
  const after = await engine.agent('check', improved);
  console.log('improved quality notes:', after.quality.map((n) => `[${n.confidence}] ${n.id}`).join(', ') || 'none');
  check('the improved demo runs', after.problems.length === 0, after.problems.join('\n'));
  check('the improved demo has no medium or high quality notes', !after.quality.some((n) => n.confidence !== 'low'), after.quality.map((n) => n.id).join(','));
  const origins = await engine.agent('provenance', improved);
  check('the improved demo passes restricted mode (every picture from the library or the pack)', origins.every((a) => a.origin !== 'foreign' && a.origin !== 'changed'));

  const committed = JSON.parse(readFileSync(resolve(root, 'benchmarks/needle-run-improved/project.json'), 'utf8'));
  // The controls part names its buttons with random ids (obj-xxxxxx): compared without them.
  // Pictures the builder draws in the browser are saved as PNG, and the bytes of a PNG depend on the browser's encoder
  // (CI's Chrome writes different bytes for the same picture): each is compared by its size, read from the PNG header.
  // Where every picture comes from is checked above, in restricted mode.
  const pngSize = (b64) => { const h = Buffer.from(b64.slice(0, 44), 'base64'); return `${h.readUInt32BE(16)}x${h.readUInt32BE(20)}`; };
  const same = (x) => JSON.stringify(x).replace(/obj-[a-z0-9]{6}/g, 'obj-*')
    .replace(/data:image\/png;base64,([A-Za-z0-9+/=]+)/g, (_, b64) => `png:${pngSize(b64)}`);
  // On a mismatch, name the first place the two differ, so a failure on another machine can be read from its log.
  const [a, b] = [same(committed), same(improved)];
  let at = 0; while (at < a.length && a[at] === b[at]) at++;
  const where = a === b ? '' : `first difference at ${at}: committed …${a.slice(Math.max(0, at - 120), at + 120)}… built …${b.slice(Math.max(0, at - 120), at + 120)}…`;
  check('the committed demo is what the builder makes (apart from the part\'s random button ids; drawn pictures compared by size)', a === b, where);

  // Play level 1: from the title (Enter), run and jump the gap, pull the lever, go through the door to the flag.
  const { session } = await engine.startPlaytest(improved);
  const look = async (shot) => {
    const r = await engine.playtest('observe', { session, entityIds: improved.scenes.find((s) => s.id === 'level-1') ? undefined : undefined });
    if (shot) writeFileSync(resolve(out, `${shot}.png`), r.png);
    return r.observation;
  };
  let o = await look();
  await engine.playtest('advance', { session, frames: 30, inputs: [{ frame: o.frame + 25, type: 'keyDown', code: 'Enter' }, { frame: o.frame + 26, type: 'keyUp', code: 'Enter' }] });
  await engine.playtest('advance', { session, frames: 40 });
  o = await look('improved-level-1-start');
  check('Enter starts the game from the title', o.scene === 'level-1', o.scene);
  const runner = () => o.entities.find((e) => e.definition === 'runner');
  // Run right; jump at the edge of the gap.
  await engine.playtest('advance', { session, frames: 1, inputs: [{ frame: o.frame, type: 'keyDown', code: 'ArrowRight' }] });
  for (let i = 0; i < 40; i++) {
    await engine.playtest('advance', { session, frames: 3 });
    o = await look();
    if (runner().x > 400) break;
  }
  await engine.playtest('advance', { session, frames: 40, inputs: [{ frame: o.frame, type: 'hold', code: 'Space', frames: 20 }] });
  for (let i = 0; i < 30; i++) {
    await engine.playtest('advance', { session, frames: 3 });
    o = await look();
    if (runner().x > 900) break;
  }
  await engine.playtest('advance', { session, frames: 2, inputs: [{ frame: o.frame, type: 'keyUp', code: 'ArrowRight' }] });
  await engine.playtest('advance', { session, frames: 20 });
  o = await look('improved-lever-prompt');
  check('the runner crossed the gap and stands by the lever', o.scene === 'level-1' && runner().x > 860 && runner().x < 1100, `scene ${o.scene} x ${runner()?.x}`);
  await engine.playtest('advance', { session, frames: 10, inputs: [{ frame: o.frame, type: 'keyDown', code: 'KeyE' }, { frame: o.frame + 1, type: 'keyUp', code: 'KeyE' }] });
  o = await look('improved-door-open');
  check('E pulls the lever: the door shows open and the moment is answered', o.entities.some((e) => e.definition === 'door-open' && e.visible) && !o.entities.some((e) => e.definition === 'door-closed') && o.feedback.recent.some((r) => r.event === 'interact'), JSON.stringify(o.feedback.recent));
  await engine.playtest('advance', { session, frames: 1, inputs: [{ frame: o.frame, type: 'keyDown', code: 'ArrowRight' }] });
  for (let i = 0; i < 80 && o.scene === 'level-1'; i++) {
    await engine.playtest('advance', { session, frames: 4 });
    o = (await engine.playtest('observe', { session, entityIds: ['runner'] })).observation;
  }
  check('through the open door to the flag: level 2 starts', o.scene === 'level-2', o.scene);
  await engine.playtest('close', { session });
} finally {
  await engine.close();
}
finish();
