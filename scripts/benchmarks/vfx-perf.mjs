// Cost of the visual effects (milestone 2, D), in headless Chromium in this container: NOT a phone, and the JS heap
// is not GPU memory. Each case is a small game (360×640) advanced by the manual clock for `--seconds`; every frame is
// stepped and drawn, and the step (game logic, effects included) and the draw are timed apart. Each case runs
// `--runs` times in a fresh page; the table gives the median of the runs' p50/p95 and the spread.
//
//   npm run build && node scripts/benchmarks/vfx-perf.mjs [--runs 3] [--seconds 10] [--cases a,b] [--dist <dir>] [--out file]
//
// Cases:
//   none            40 moving boxes, no effects (the floor)
//   old-burst       the same, a pre-D `burst` of 16 every 0.1 s (the old way, for comparison; runs on any build)
//   hits-10         a `hit` every 0.1 s on a box, aimed at the hero
//   mixed-20        the 20 presets in turn, one every 0.05 s
//   saturate        bigImpact + hitCritical every frame (the budget full: drops counted)
//   ribbons-24      24 boxes with a streak and afterimages (the ribbon budget)
//   light-mixed-20  mixed-20 on a device marked light (half the pieces)
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { startBuiltPages } from '../built-pages.mjs';
import { launch, openPage, root } from '../lib.mjs';
import { loadEngine } from '../catalogue/build.mjs';
import { box, project } from './encounter-fixtures.mjs';

const benchmarkSha256=createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex');
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const runs = Number(opt('--runs', 3));
const seconds = Number(opt('--seconds', 10));
const playerPath = resolve(opt('--dist', resolve(root, 'dist')), 'index.html');
const transport = await startBuiltPages({player:playerPath,editor:resolve(root,'dist-editor/editor.html')});
const url = transport.player;
const sourceCommit=execFileSync('git',['-C',dirname(playerPath),'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const runtimeDiff=execFileSync('git',['-C',dirname(playerPath),'diff','--name-only','HEAD','--','src'],{encoding:'utf8'}).trim();
const playerSha256 = createHash('sha256').update(readFileSync(playerPath)).digest('hex');
const PRESETS = ['hit', 'hitHeavy', 'hitCritical', 'defeat', 'damage', 'block', 'dash', 'blink', 'impact', 'ability', 'powerUp', 'reward', 'combo', 'warning', 'bigImpact', 'dust', 'slash', 'slashHeavy', 'shockwave', 'spark'];

const game = (ribbons = 0) => {
  const movers = Array.from({ length: 40 }, (_, i) => box(`m${i}`, 20 + (i % 10) * 32, 60 + Math.floor(i / 10) * 70, 16, 16, {
    tags: ['m'],
    behaviors: [
      { type: 'mover', vx: 60 + (i % 7) * 10, vy: 40, speedVariable:'', atEdge: 'wrap' },
      ...(i < ribbons ? [{ type: 'streak', color: '#7fe7ff', width: 12, seconds: 0.25, when: 'moving' }, { type: 'afterimage', every: 0.08, fade: 0.25, count: 3, color: '#7fe7ff', alpha: 0.4, when: 'moving' }] : []),
    ],
  }));
  const p = project('vfx perf', { width: 360, height: 640, objects: [box('hero', 160, 500, 40, 40, { tags: ['hero'] }), ...movers], rules: [] }, []);
  Object.assign(p.meta, { width: 360, height: 640 });
  return p;
};
// In the page, each frame: `n` is the frame number. Returns nothing.
const PLAY = (effect) => `g.doActions([{ type: 'vfx', effect: ${effect}, at: { by: 'id', id: 'm' + (n % 40) }, toward: { by: 'id', id: 'hero' } }], {});`;
const CASES = {
  none: { project: game(), each: '' },
  'old-burst': { project: game(), each: "if (n % 6 === 0) g.doActions([{ type: 'burst', target: { by: 'id', id: 'm' + (n % 40) }, color: '#ffffff', count: 16 }], {});" },
  'hits-10': { project: game(), each: `if (n % 6 === 0) ${PLAY("'hit'")}` },
  'mixed-20': { project: game(), each: `if (n % 3 === 0) ${PLAY(`${JSON.stringify(PRESETS)}[(n / 3) % 20]`)}` },
  saturate: { project: game(), each: `${PLAY("'bigImpact'")} ${PLAY("'hitCritical'")}` },
  'ribbons-24': { project: game(24), each: '' },
  'light-mixed-20': { project: game(), each: `if (n % 3 === 0) ${PLAY(`${JSON.stringify(PRESETS)}[(n / 3) % 20]`)}`, light: true },
};
const wanted = opt('--cases', Object.keys(CASES).join(',')).split(',');

async function once(browser, name, c) {
  const ctx = await browser.createBrowserContext();
  const { page, errors } = await openPage(ctx, url, { project: c.project, manual: true, freshStorage: true, viewport: { width: 360, height: 640 } });
  await page.waitForFunction(() => window.__game || document.querySelector('.load-error'), { timeout: 120000 });
  const r = await page.evaluate(async ({ each, frames, light }) => {
    const g = window.__game;
    if (light) g.light = true;
    const fn = new Function('g', 'n', each);
    const step = [], draw = [];
    for (let n = 0; n < 120; n++) { fn(g, n); g.stepManualFrame(1 / 60); g.app.render(); if(n%10===9)await new Promise(requestAnimationFrame); } // warm-up
    for (let n = 0; n < frames; n++) {
      const t0 = performance.now();
      fn(g, n);
      g.stepManualFrame(1 / 60);
      const t1 = performance.now();
      g.app.render();
      step.push(t1 - t0);
      draw.push(performance.now() - t1);
      if(n%10===9)await new Promise(requestAnimationFrame);
    }
    const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(3); };
    const v = g.vfx?.read ? g.vfx.read() : null;
    return { step: { p50: q(step, 0.5), p95: q(step, 0.95), max: q(step, 1) }, draw: { p50: q(draw, 0.5), p95: q(draw, 0.95), max: q(draw, 1) }, completedFrames:frames, vfx: v && { started: v.started, live: v.effects, particles: v.particles, shapes: v.shapes, ghosts: v.ghosts, trails: v.trails, dropped: v.dropped, pending: v.pending, warnings: v.warnings, pools:v.pools } };
  }, { each: c.each, frames: seconds * 60, light: !!c.light });
  await ctx.close();
  if (errors.length) throw new Error(`${name}: ${errors.join('\n')}`);
  return r;
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const validator=await loadEngine();
try { for(const name of wanted) { if(!CASES[name]) throw Error(`no case ${name}`);
 const problems=validator.validate.validateProject(CASES[name].project,{strict:true});if(problems.length)throw Error(`invalid ${name}: ${problems.join('; ')}`); }
} finally {await validator.close();}
const browser = await launch();
const results = [];
try {
  for (const name of wanted) {
    const c = CASES[name];
    if (!c) throw new Error(`no case ${name}`);
    const all = [];
    for (let i = 0; i < runs; i++) all.push(await once(browser, name, c));
    const row = {
      case: name, runs,
      stepP50: median(all.map((r) => r.step.p50)), stepP95: median(all.map((r) => r.step.p95)), stepMax: Math.max(...all.map((r) => r.step.max)),
      drawP50: median(all.map((r) => r.draw.p50)), drawP95: median(all.map((r) => r.draw.p95)),
      stepP95Spread: [Math.min(...all.map((r) => r.step.p95)), Math.max(...all.map((r) => r.step.p95))],
      vfx: all.at(-1).vfx,
      each: all,
    };
    results.push(row);
    console.log(JSON.stringify({ ...row, each: undefined }));
  }
} finally {
  await browser.close();
  await transport.close();
}
if (opt('--out', null)) writeFileSync(opt('--out'), JSON.stringify({ machine: 'headless Chromium (software GL), this container; not a phone; JS step/draw submission ms per frame, excluding RAF pacing every10 frames; not end-to-end GPU frame time', seconds, sourceCommit, runtimeDiff, benchmarkSha256, playerPath, playerSha256, results }, null, 1) + '\n');
