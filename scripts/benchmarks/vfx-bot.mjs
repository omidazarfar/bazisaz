// Plays an arena game with a simple bot in the official playtest lab and records its visual effects (milestone 2,
// D): how many effects started and by which name, the most pieces, shapes, afterimages and ribbons alive at once,
// what the budget dropped, effects left over, and the game's step time. The bot taps the enemy nearest the hero, every 20 frames (or less often in a long run, to fit the lab's 128
// observations).
// It is not a person: these numbers describe the effects' load and lifecycle, not how they look or feel.
//
//   npm run build
//   node scripts/benchmarks/vfx-bot.mjs <project.json> [--seconds 60] [--seed 1] [--start-wave N] [--json out.json]
import { readFileSync, writeFileSync } from 'node:fs';
import { Engine } from '../gametools.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const file = args[0];
if (!file) throw new Error('usage: node scripts/benchmarks/vfx-bot.mjs <project.json> [--seconds 60] [--seed 1]');
const seconds = Number(opt('seconds', 60));
const startWave = Number(opt('start-wave', 0));
// One observation per tap; the lab allows 128 a session, so a long run taps less often (60 s: every 30 frames).
const every = Math.max(20, Math.ceil((seconds * 60) / 120));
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
const names = {};
const seen = new Set();
const peak = { effects: 0, particles: 0, shapes: 0, ghosts: 0, trails: 0, pending: 0 };
let last = null;
let stepMs = [];
let t0 = 0;
let scene0 = null;
let frames = 0;
try {
  const { session } = await engine.startPlaytest(project);
  await engine.playtest('advance', { session, frames: 90, inputs: [{ frame: 60, type: 'hold', code: 'Enter', frames: 4 }] });
  const steps = Math.floor((seconds * 60) / every);
  for (let i = 0; i < steps; i++) {
    const o = (await engine.playtest('observe', { session, limit: 32, variables: ['wave', 'lives', 'score', 'combo'] })).observation;
    if (scene0 === null) { scene0 = o.scene; t0 = o.labSeconds; }
    if (o.scene !== scene0) break;
    last = o;
    frames += every;
    const v = o.vfx;
    if (v) {
      for (const k of Object.keys(peak)) peak[k] = Math.max(peak[k], v[k] ?? 0);
      for (const r of v.recent ?? []) {
        const key = `${r.name}@${r.at}@${r.x},${r.y}`;
        if (!seen.has(key)) { seen.add(key); names[r.name] = (names[r.name] ?? 0) + 1; }
      }
    }
    if (o.encounter?.stepMs) stepMs.push(o.encounter.stepMs.mean);
    const hero = o.entities.find((e) => e.tags.includes('hero'));
    const foes = o.entities.filter((e) => e.tags.includes('foe') && e.visible !== false);
    const c = (e) => [e.x + e.width / 2, e.y + e.height / 2];
    if (hero) foes.sort((a, b) => Math.hypot(c(a)[0] - c(hero)[0], c(a)[1] - c(hero)[1]) - Math.hypot(c(b)[0] - c(hero)[0], c(b)[1] - c(hero)[1]));
    const cam = o.camera ?? { x: 0, y: 0 };
    // Kept on the screen: a monster at the edge plus the jitter could fall just outside it.
    const W = project.meta?.width ?? 720, H = project.meta?.height ?? 1280;
    const on = (v, max) => Math.min(max - 1, Math.max(1, v));
    const inputs = foes[0] ? [{ frame: o.frame + 1, type: 'tap', x: on(c(foes[0])[0] - cam.x + (random() * 2 - 1) * 16, W), y: on(c(foes[0])[1] - cam.y + (random() * 2 - 1) * 16, H) }] : [];
    await engine.playtest('advance', { session, frames: every, inputs });
  }
  await engine.playtest('close', { session });
} finally {
  await engine.close();
}
const v = last?.vfx ?? null;
const summary = {
  file, seed: Number(opt('seed', 1)), startWave: startWave || 1, seconds: Math.round(((last?.labSeconds ?? 0) - t0) * 10) / 10, finalScene: last?.scene, final: last?.variables,
  vfx: v && { style: v.style, started: v.started, released: v.released, yielded: v.yielded, liveAtEnd: v.effects, peak, dropped: v.dropped, byNameSeen: names, // each effect when it started: one that yielded at once (a moment) is in it too pools: v.pools },
  stepMsMean: stepMs.length ? Math.round((stepMs.reduce((a, b) => a + b, 0) / stepMs.length) * 1000) / 1000 : null,
};
console.log(JSON.stringify(summary));
if (opt('json')) writeFileSync(opt('json'), JSON.stringify(summary, null, 1));
