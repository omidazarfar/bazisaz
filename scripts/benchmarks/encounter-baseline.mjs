// Measures how a crowd of enemies behaves in a game, in the official persistent playtest lab (milestone 2, increment
// B): each session plays for up to `--seconds` with a simple bot and reads the lab's `encounter` measurements every
// half second (crowd, overlap, pressure on the player, spawns, attacks, step time), plus the game's own values.
//
//   npm run build
//   node scripts/benchmarks/encounter-baseline.mjs <project.json> [--policy aimed|passive] [--seconds 60]
//        [--start-wave N] [--seed 1] [--hero hero] [--foe foe] [--press Enter] [--json out.json]
//
// Policies: "aimed" taps the enemy nearest the hero every `--every` frames (30), up to `--noise` px off centre (18);
// "passive" never taps after the start (the crowd's own behaviour). --start-wave N is a labelled FIXTURE: it rewrites
// the game's `wave` start value, only to reach later waves quickly. The bot is not a person: these numbers describe
// the crowd, not whether the game is fun.
import { readFileSync, writeFileSync } from 'node:fs';
import { Engine } from '../gametools.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const file = args[0];
if (!file) throw new Error('usage: node scripts/benchmarks/encounter-baseline.mjs <project.json> [--policy aimed|passive] ...');
const policy = opt('policy', 'aimed');
const seconds = Number(opt('seconds', 60));
const startWave = Number(opt('start-wave', 0));
const heroTag = opt('hero', 'hero');
const foeTag = opt('foe', 'foe');
const press = opt('press', 'Enter');
/** Frames between decisions, and how far off centre a tap may land (px). */
const every = Number(opt('every', 30));
const noise = Number(opt('noise', 18));
let seed = Number(opt('seed', 1));
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

let project = JSON.parse(readFileSync(file, 'utf8'));
if (startWave > 0) {
  // FIXTURE, labelled: the run starts at a later wave.
  const text = JSON.stringify(project).replaceAll('{"type":"setVariable","name":"wave","op":"set","amount":1}', `{"type":"setVariable","name":"wave","op":"set","amount":${startWave}}`);
  if (text === JSON.stringify(project)) throw new Error('--start-wave: the game has no "wave set 1" action to rewrite.');
  project = JSON.parse(text);
}

const engine = new Engine();
const rows = [];
try {
  const { session } = await engine.startPlaytest(project);
  await engine.playtest('advance', { session, frames: 90, inputs: press ? [{ frame: 60, type: 'hold', code: press, frames: 4 }] : [] });
  await engine.playtest('observe', { session, limit: 1 }); // starts the measured stretch after the title screen
  const steps = Math.min(120, Math.floor((seconds * 60) / every));
  for (let i = 0; i < steps; i++) {
    const o = (await engine.playtest('observe', { session, limit: 32, variables: ['wave', 'lives', 'score', 'charge', 'combo'].filter((v) => v in (project.variables ? Object.fromEntries(project.variables.map((x) => [x.name, 1])) : {})) })).observation;
    rows.push({ t: o.labSeconds, scene: o.scene, variables: o.variables, encounter: o.encounter });
    // The run ends when the game leaves the scene it was played in (a game-over screen).
    if (rows.length > 1 && o.scene !== rows[0].scene) break;
    const inputs = [];
    if (policy === 'aimed') {
      const hero = o.entities.find((e) => e.tags.includes(heroTag));
      const foes = o.entities.filter((e) => e.tags.includes(foeTag) && e.visible !== false);
      const cx = (e) => e.x + e.width / 2;
      const cy = (e) => e.y + e.height / 2;
      foes.sort((a, b) => (hero ? Math.hypot(cx(a) - cx(hero), cy(a) - cy(hero)) - Math.hypot(cx(b) - cx(hero), cy(b) - cy(hero)) : 0));
      const t = foes[0];
      const cam = o.camera ?? { x: 0, y: 0 };
      if (t) inputs.push({ frame: o.frame + 1, type: 'tap', x: cx(t) - cam.x + (random() * 2 - 1) * noise, y: cy(t) - cam.y + (random() * 2 - 1) * noise });
    }
    await engine.playtest('advance', { session, frames: every, inputs });
  }
  await engine.playtest('close', { session });
} finally {
  await engine.close();
}

// The summary: over every measured step.
const enc = rows.map((r) => r.encounter).filter(Boolean);
const steps = enc.reduce((a, e) => a + e.steps, 0);
const weighted = (f) => enc.reduce((a, e) => a + f(e) * e.steps, 0) / Math.max(1, steps);
const last = rows.at(-1) ?? {};
const summary = {
  file, policy, every, noise, startWave: startWave || 1, seed: Number(opt('seed', 1)), seconds: last.t ?? 0,
  finalScene: last.scene, final: last.variables,
  crowdMax: Math.max(0, ...enc.map((e) => e.crowd.max)),
  crowdMean: Math.round(weighted((e) => e.crowd.now) * 100) / 100,
  overlappingMean: Math.round(weighted((e) => e.overlapping.mean) * 100) / 100,
  overlappingMax: Math.max(0, ...enc.map((e) => e.overlapping.max)),
  stepsWithOverlapShare: Math.round((enc.reduce((a, e) => a + (e.overlapping.mean > 0 ? e.steps : 0), 0) / Math.max(1, steps)) * 100) / 100,
  worstOverlap: Math.max(0, ...enc.map((e) => e.worstOverlap)),
  pressingMean: Math.round(weighted((e) => e.pressing.mean) * 100) / 100,
  pressingMax: Math.max(0, ...enc.map((e) => e.pressing.max)),
  spawns: enc.reduce((a, e) => ({ made: a.made + e.spawns.made, tries: a.tries + e.spawns.tries, refused: Object.entries(e.spawns.refused).reduce((r, [k, v]) => ({ ...r, [k]: (r[k] ?? 0) + v }), a.refused) }), { made: 0, tries: 0, refused: {} }),
  attacks: { started: enc.reduce((a, e) => a + e.attacks.started, 0), mostAtOnce: Math.max(0, ...enc.map((e) => e.attacks.mostAtOnce)), longestWait: Math.max(0, ...enc.map((e) => e.attacks.longestWait)), shortestWarning: enc.map((e) => e.attacks.shortestWarning).filter((x) => x !== null).reduce((a, x) => Math.min(a, x), Infinity) },
  stepMs: { mean: Math.round(weighted((e) => e.stepMs.mean) * 1000) / 1000, worst: Math.max(0, ...enc.map((e) => e.stepMs.worst)) },
};
if (!Number.isFinite(summary.attacks.shortestWarning)) summary.attacks.shortestWarning = null;
console.log(JSON.stringify(summary));
if (opt('json')) writeFileSync(opt('json'), JSON.stringify({ summary, rows }, null, 1));
