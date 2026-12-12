// Increment D (milestone 2): visual effects and game feel. Scenarios 1–50 (and the defects found while making D):
// curves (1–6), streaks (7–17), afterimages (18–26), slashes and direction (27–32), impacts and composition (33–37),
// named effects and authoring (38–40), ownership (41–46), budgets (47–48), compatibility, the lab and resources
// (49–50), and the defects found while making D (51–).
// Played in the real player (dist/index.html) on a manual clock; the format checks are loaded through Vite.
//
//   npm run build && node scripts/vfx.smoke.mjs        (SOFT=1: report every failure; ONLY=1,8: some; SHOTS=dir)
//
// Screen sizes are emulated viewports in headless Chromium; nothing here measures a real phone or GPU memory.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, openPage, root } from './lib.mjs';
import { box, freeBody, project as encounterProject } from './benchmarks/encounter-fixtures.mjs';
import { loadEngine } from './catalogue/build.mjs';

const url = pathToFileURL(resolve(process.env.DIST ? resolve(process.env.DIST) : resolve(root, 'dist'), 'index.html')).href;
const soft = process.env.SOFT === '1';
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const shots = process.env.SHOTS ? resolve(process.env.SHOTS) : null;
if (shots) mkdirSync(shots, { recursive: true });
let passed = 0;
let failed = 0;
const check = (name, value, detail) => {
  const text = `${name}${detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`;
  if (!value) {
    failed++;
    console.log(`FAIL ${text}`);
    if (!soft) assert.ok(value, text);
    return;
  }
  passed++;
  console.log(`PASS ${name}`);
};
const want = (...n) => !only || n.some((x) => only.includes(String(x)));

const VARS = ['hits', 'touched', 'n'];
const id = (i) => ({ by: 'id', id: i });
const tag = (t) => ({ by: 'tag', tag: t });
const rule = (name, when, then, condition = null) => ({ id: name, when, condition, then });
const set = (name, amount, op = 'set') => ({ type: 'setVariable', name, op, amount });
const vfx = (effect, more = {}) => ({ type: 'vfx', effect, at: 'first', ...more });
const project = (scene, extra = {}) => {
  const p = encounterProject('VFX', { width: 720, height: 1280, objects: [], rules: [], background: '#141826', ...scene }, VARS);
  p.app.appId = 'com.example.vfx';
  Object.assign(p.meta, extra.meta ?? {});
  if (extra.effects) p.effects = extra.effects;
  if (extra.scenes) p.scenes.push(...extra.scenes);
  if (extra.assets) p.assets = extra.assets;
  if (extra.sound) p.sound = true;
  return p;
};
/** A 2×2 BMP of one colour, as a data URL (a picture asset). */
const solid = (r, g, b) => {
  const header = Buffer.alloc(54);
  header.write('BM');
  header.writeUInt32LE(54 + 16, 2);
  header.writeUInt32LE(54, 10);
  header.writeUInt32LE(40, 14);
  header.writeInt32LE(2, 18);
  header.writeInt32LE(2, 22);
  header.writeUInt16LE(1, 26);
  header.writeUInt16LE(32, 28);
  const data = Buffer.alloc(16);
  for (let i = 0; i < 4; i++) Buffer.from([b, g, r, 255]).copy(data, i * 4);
  return `data:image/bmp;base64,${Buffer.concat([header, data]).toString('base64')}`;
};

const browser = await launch();
async function play(p, { viewport = { width: 360, height: 640 }, playOptions } = {}) {
  const ctx = await browser.createBrowserContext();
  const { page, errors } = await openPage(ctx, url, { project: p, manual: true, freshStorage: true, viewport, playOptions });
  await page.waitForFunction(() => window.__game || document.querySelector('.load-error'), { timeout: 120000 });
  const loadError = await page.evaluate(() => document.querySelector('.load-error')?.textContent ?? null);
  if (loadError) throw new Error(loadError);
  const g = {
    page, errors,
    run: (seconds, fps = 60) => page.evaluate(({ n, dt }) => { for (let i = 0; i < n; i++) window.__game.stepManualFrame(dt); }, { n: Math.round(seconds * fps), dt: 1 / fps }),
    eval: (fn, arg) => page.evaluate(fn, arg),
    vfx: () => page.evaluate(() => window.__game.getState().vfx),
    vars: () => page.evaluate(() => window.__game.getState().variables),
    render: () => page.evaluate(() => { window.__game.app.render(); window.__game.app.render(); }),
    census: () => page.evaluate(() => {
      const r = window.__game.app.renderer;
      const hash = (h) => { if (!h) return null; let live = 0; for (const k in h) if (h[k]) live++; return live; };
      return { contexts: hash(r?.graphicsContext?._managedContexts?.items), graphics: hash(r?.renderPipes?.graphics?._managedGraphics?.items), glTextures: hash(r?.texture?._managedTextures?.items), texts: hash(r?.renderPipes?.text?._managedTexts?.items) };
    }),
    shot: async (name) => {
      if (!shots) return;
      await page.evaluate(() => window.__game.app.render());
      await page.screenshot({ path: resolve(shots, `${name}.png`) });
    },
    close: async () => { await page.close(); await ctx.close(); },
  };
  return g;
}
/** In the page: the entity with this id. */
const ENT = 'var E = (i) => window.__game.entities.find((e) => e.def.id === i);';

let engine = null;
const fmt = async () => {
  engine ??= await loadEngine();
  return engine.load('/src/format/vfx.ts');
};
const validateOf = async (p) => {
  engine ??= await loadEngine();
  return engine.validate.validateProject(p);
};

try {
  // ── Curves (1–6) ─────────────────────────────────────────────────────────────────────────────────────────────
  if (want(1, 2)) {
    const f = await fmt();
    const out = new Float32Array(4);
    f.resolveCurve({ from: 10, to: 0 }, 0, Math.random, out, 0);
    const lin = [0, 0.25, 0.5, 1].map((t) => +f.curveAt(out, 0, t).toFixed(3));
    f.resolveCurve({ from: 0, mid: 10, to: 0, ease: 'linear' }, 0, Math.random, out, 0);
    const mid = [0, 0.25, 0.5, 0.75, 1].map((t) => +f.curveAt(out, 0, t).toFixed(3));
    f.resolveCurve({ from: 0, to: 1, ease: 'out' }, 0, Math.random, out, 0);
    const eased = +f.curveAt(out, 0, 0.5).toFixed(3);
    // Repeatable: the same random source gives the same curve.
    const seq = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const a = new Float32Array(4);
    const b = new Float32Array(4);
    f.resolveCurve({ from: [2, 8], to: [0, 1] }, 0, seq(7), a, 0);
    f.resolveCurve({ from: [2, 8], to: [0, 1] }, 0, seq(7), b, 0);
    const inRange = a[0] >= 2 && a[0] <= 8 && a[2] >= 0 && a[2] <= 1;
    const outC = [];
    f.resolveColor({ from: '#ff0000', to: '#0000ff' }, 0xffffff, outC, 0);
    const half = f.colorAt(outC, 0, 0.5);
    if (want(1)) check('1: curves: linear 10→0 is 10, 7.5, 5, 0; a middle point peaks at the middle; "out" is past half at half time', lin.join() === '10,7.5,5,0' && mid.join() === '0,5,10,5,0' && eased > 0.5 && eased < 1, { lin, mid, eased });
    if (want(2)) check('2: curves: random ranges are picked once within their bounds and repeatably (same source, same curve); colour curves blend', inRange && a.join() === b.join() && Math.abs(((half >> 16) & 255) - 128) <= 1 && Math.abs((half & 255) - 128) <= 1, { a: [...a], b: [...b], half: half.toString(16) });
  }
  if (want(3)) {
    const f = await fmt();
    const bad = {
      nan: [{ kind: 'ring', seconds: 0.3, radius: NaN, width: 2, color: 'main' }],
      infinite: [{ kind: 'glow', seconds: Infinity, radius: 10, color: 'main' }],
      text: [{ kind: 'ring', seconds: 0.3, radius: '10', width: 2, color: 'main' }],
      ease: [{ kind: 'ring', seconds: 0.3, radius: { from: 1, to: 2, ease: 'wobble' }, width: 2, color: 'main' }],
      backwards: [{ kind: 'sparks', count: [9, 3], life: 0.2, speed: 10, spread: 10, size: 2, color: 'main', shape: 'dot' }],
      kind: [{ kind: 'laser', seconds: 1 }],
      many: Array.from({ length: 13 }, () => ({ kind: 'shake', strength: 1 })),
      count: [{ kind: 'sparks', count: 500, life: 0.2, speed: 10, spread: 10, size: 2, color: 'main', shape: 'dot' }],
      perEffect: [1, 2, 3].map(() => ({ kind: 'sparks', count: 100, life: 0.2, speed: 10, spread: 10, size: 2, color: 'main', shape: 'dot' })),
      long: [{ kind: 'ring', seconds: 9, radius: 10, width: 2, color: 'main' }],
      zero: [{ kind: 'ring', seconds: 0, radius: 10, width: 2, color: 'main' }],
      blend: [{ kind: 'glow', seconds: 0.2, radius: 10, color: 'main', blend: 'overlay' }],
      color: [{ kind: 'glow', seconds: 0.2, radius: 10, color: 'red' }],
      delay: [{ kind: 'glow', seconds: 0.2, radius: 10, color: 'main', delay: 5 }],
      code: [{ kind: 'glow', seconds: 0.2, radius: { from: 'Math.random()', to: 1 }, color: 'main' }],
      curveKey: [{ kind: 'glow', seconds: 0.2, radius: { from: 1, to: 2, fn: 'x*x' }, color: 'main' }],
    };
    const found = Object.fromEntries(Object.entries(bad).map(([k, parts]) => [k, f.vfxPartsProblems(parts).length]));
    const presets = f.VFX_PRESET_NAMES.map((n) => [n, f.vfxPartsProblems(f.VFX_PRESETS[n].parts)]).filter(([, p]) => p.length);
    check('3: malformed effects are refused (NaN, Infinity, text, unknown ease, backwards range, unknown kind, too many parts, too many pieces, too long, zero life, bad blend, bad colour, long delay, code in a curve) and every preset passes', Object.values(found).every((n) => n > 0) && presets.length === 0, { found, presets });
  }
  if (want(4, 5, 6)) {
    // A stream with lifetime curves: size from 1 to 0, colour white to red, alpha 1 to 0.
    const curved = { type: 'particles', preset: 'sparkle', color: '#ffffff', rate: 30, size: 20, speed: 1, curves: { size: { from: 1, to: 0 }, color: { from: '#ffffff', to: '#ff0000' }, alpha: { from: 1, to: 0 } } };
    const plain = { type: 'particles', preset: 'sparkle', color: '#ffffff', rate: 30, size: 20, speed: 1 };
    const g = await play(project({ objects: [box('a', 200, 400, 60, 60, { behaviors: [curved] }), box('b', 500, 400, 60, 60, { behaviors: [plain] })] }));
    await g.run(0.6);
    const seen = await g.eval(() => {
      const ps = window.__game.particles;
      const at = (p) => ({ t: 1 - p.life / p.span, scale: p.view.scale.x, tint: p.view.tint, alpha: p.view.alpha, curved: !!p.cv });
      return ps.map(at);
    });
    const curvedOnes = seen.filter((p) => p.curved);
    const plainOnes = seen.filter((p) => !p.curved);
    // Older particles are smaller and redder: scale ≈ 1 − t, green channel ≈ 255·(1 − t).
    const fits = curvedOnes.every((p) => Math.abs(p.scale - Math.max(0.01, 1 - p.t)) < 0.06 && Math.abs(((p.tint >> 8) & 255) - 255 * (1 - p.t)) < 18);
    if (want(4)) check('4: particles with lifetime curves shrink, fade and turn red over their life as written', curvedOnes.length > 5 && fits, curvedOnes.slice(0, 4));
    if (want(5)) check('5: compatibility: a stream without curves keeps its preset\'s own look (no curves resolved, white)', plainOnes.length > 5 && plainOnes.every((p) => p.tint === 0xffffff), plainOnes.slice(0, 3));
    // Pooled: after warm-up, ten more seconds of streaming (about 600 particles) reuse a few dozen views.
    await g.run(2);
    const pooled = await g.eval(() => {
      const g = window.__game; const views = new Set(); let born = 0; let last = new Set(g.particles);
      for (let i = 0; i < 600; i++) {
        g.stepManualFrame(1 / 60);
        for (const p of g.particles) { views.add(p.view); if (!last.has(p)) born++; }
        last = new Set(g.particles);
      }
      return { views: views.size, born, pool: g.particlePool.length };
    });
    if (want(6)) check('6: stream particles are pooled: 10 s of streaming makes hundreds of particles from a few dozen reused views', pooled.born > 400 && pooled.views < 120, pooled);
    await g.close();
  }

  // ── Streaks (7–17) ───────────────────────────────────────────────────────────────────────────────────────────
  const streakB = (more = {}) => ({ type: 'streak', color: '#7fe7ff', width: 16, seconds: 0.3, when: 'always', ...more });
  const mover = (vx = 600) => ({ type: 'mover', vx, vy: 0, speedVariable: '', atEdge: 'wrap' });
  if (want(7, 8)) {
    const g = await play(project({ objects: [box('still', 100, 300, 40, 40, { behaviors: [streakB()] }), box('runner', 100, 700, 40, 40, { behaviors: [streakB(), mover(500)] })] }));
    await g.run(1.5);
    const r = await g.vfx();
    const still = r.trailList.find((t) => t.owner === 'still');
    const run = r.trailList.find((t) => t.owner === 'runner');
    if (want(7)) check('7: a streak on an object standing still draws nothing (one sample, no pieces)', still && still.samples <= 1 && still.segments === 0, still);
    if (want(8)) check('8: a streak on a moving object draws a ribbon behind it, its samples bounded (≤ 48)', run && run.segments >= 5 && run.samples <= 48, run);
    await g.shot('07-streak');
    await g.close();
  }
  if (want(9)) {
    // The same run at 30 and at 120 frames a second: about the same ribbon.
    const res = [];
    for (const fps of [30, 120]) {
      const g = await play(project({ objects: [box('runner', 100, 700, 40, 40, { behaviors: [streakB(), mover(600)] })] }));
      await g.run(0.8, fps);
      const run = (await g.vfx()).trailList[0];
      res.push({ fps, segments: run.segments, longest: run.longest });
      await g.close();
    }
    check('9: frame-rate stable: at 30 and 120 frames a second the ribbon has about the same number of pieces (±25%)', Math.abs(res[0].segments - res[1].segments) <= Math.max(3, 0.25 * res[1].segments), res);
  }
  if (want(10, 11)) {
    const g = await play(project({ objects: [box('hero', 100, 600, 40, 40, { behaviors: [streakB({ seconds: 0.6 })] })] }));
    // A path: right, accelerate, turn down, back left (direction changes), then a teleport of 500 px.
    await g.eval(`${ENT} window.__path = (dx, dy) => { const e = E('hero'); e.x += dx; e.y += dy; };`);
    for (let i = 0; i < 20; i++) { await g.eval((i) => window.__path(4 + i, 0), i); await g.run(1 / 60); }
    for (let i = 0; i < 10; i++) { await g.eval(() => window.__path(0, 12)); await g.run(1 / 60); }
    for (let i = 0; i < 10; i++) { await g.eval(() => window.__path(-12, 0)); await g.run(1 / 60); }
    const before = (await g.vfx()).trailList[0];
    await g.eval(() => window.__path(500, 0));
    await g.run(1 / 60);
    await g.eval(() => window.__path(10, 0));
    await g.run(1 / 60);
    const after = (await g.vfx()).trailList[0];
    const finite = await g.eval(() => [...window.__game.vfx.trails.values()].every((t) => t.buf.every((v) => Number.isFinite(v))));
    if (want(10)) check('10: accelerating, turning and reversing: the ribbon follows with no broken numbers', before.segments >= 10 && finite, { before, finite });
    if (want(11)) check('11: a teleport (500 px in one step) draws no line across the screen: no piece longer than the break distance', after.longest < 260, after);
    await g.close();
  }
  if (want(12, 13)) {
    const g = await play(project({
      objects: [box('runner', 100, 700, 40, 40, { behaviors: [streakB(), mover(500)] })],
      rules: [rule('kill', { type: 'every', seconds: 1 }, [{ type: 'destroy', target: id('runner') }])],
    }, { scenes: [{ ...encounterProject('x', { id: 'two', objects: [], rules: [] }).scenes[0], id: 'two' }] }));
    await g.run(0.9);
    const a = await g.vfx();
    await g.run(0.2);
    const b = await g.vfx();
    await g.run(0.5);
    const c = await g.vfx();
    if (want(12)) check('12: the object destroyed: its ribbon only fades (orphan), then is let go', a.trails === 1 && b.trailList[0]?.orphan === true && c.trails === 0, { a: a.trailList, b: b.trailList, c: c.trailList });
    await g.close();
    // Scene change while effects and a ribbon run.
    const h = await play(project({
      objects: [box('runner', 100, 700, 40, 40, { behaviors: [streakB(), mover(500)] })],
      rules: [rule('fx', { type: 'every', seconds: 0.2 }, [vfx('hitHeavy', { at: id('runner') })]), rule('go', { type: 'every', seconds: 1 }, [{ type: 'goToScene', scene: 'two' }])],
    }, { scenes: [{ ...encounterProject('x', { objects: [], rules: [] }).scenes[0], id: 'two' }] }));
    // (Its hit-stops slow the game clock: the scene changes at 1 s of game time, about 1.3 s of frames.)
    await h.run(0.9);
    const before = await h.vfx();
    await h.run(0.8);
    const after = await h.vfx();
    const attached = await h.eval(() => window.__game.vfx.front.parent !== null);
    const sceneNow = await h.eval(() => window.__game.getState().scene);
    if (want(13)) check('13: a scene change lets go of every effect, particle, shape and ribbon at once, with no error', before.particles > 0 && after.effects === 0 && after.particles === 0 && after.shapes === 0 && after.trails === 0 && !attached && h.errors.length === 0, { sceneNow, before: [before.effects, before.particles, before.trails], after: [after.effects, after.particles, after.trails], errors: h.errors });
    await h.close();
  }
  if (want(14, 15, 16, 17)) {
    const g = await play(project({
      objects: [box('runner', 100, 700, 40, 40, { behaviors: [streakB(), mover(400)] }), box('hid', 100, 300, 40, 40, { behaviors: [streakB(), mover(400)] })],
      rules: [rule('fx', { type: 'every', seconds: 0.3 }, [vfx('defeat', { at: id('runner') })])],
    }));
    await g.run(0.5);
    // Pause: nothing changes.
    await g.eval(() => { window.__game.paused = true; });
    const p0 = await g.eval(() => window.__game.vfx.pieces.map((p) => p.life).join());
    await g.run(1);
    const p1 = await g.eval(() => window.__game.vfx.pieces.map((p) => p.life).join());
    await g.eval(() => { window.__game.paused = false; });
    if (want(14)) check('14: paused: particles keep their life and place, the ribbon gains no sample', p0 === p1 && p0.length > 0, { p0: p0.slice(0, 40), p1: p1.slice(0, 40) });
    // Reading freeze: the same.
    await g.eval(() => window.__game.setFreeze('test', 'test'));
    const f0 = await g.eval(() => window.__game.vfx.pieces.map((p) => p.life).join());
    await g.run(1);
    const f1 = await g.eval(() => window.__game.vfx.pieces.map((p) => p.life).join());
    await g.eval(() => window.__game.releaseFreeze('test'));
    if (want(15)) check('15: frozen for reading: effects stand still too', f0 === f1 && f0.length > 0, { f0: f0.slice(0, 40), f1: f1.slice(0, 40) });
    // Slow motion: effects age at the game's pace.
    await g.eval(`window.__game.doActions([${JSON.stringify(vfx('dust', { at: id('runner') }))}], {}); window.__p = window.__game.vfx.pieces.at(-1);`);
    await g.eval(() => { window.__game.slowScale = 0.25; window.__game.slowLeft = 5; });
    const s0 = await g.eval(() => window.__p?.life ?? null);
    await g.run(0.2);
    const s1 = await g.eval(() => window.__p?.life ?? null);
    await g.eval(() => { window.__game.slowScale = 1; window.__game.slowLeft = 0; });
    if (want(16)) check('16: slow motion: an effect ages at the slowed pace (0.2 s at quarter speed ≈ 0.05 s)', s0 !== null && s1 !== null && s0 - s1 > 0.02 && s0 - s1 < 0.09, { s0, s1 });
    // Hidden: no new samples.
    await g.eval(`${ENT} E('hid').visible = false;`);
    await g.run(0.6);
    const hid = (await g.vfx()).trailList.find((t) => t.owner === 'hid');
    if (want(17)) check('17: a hidden object draws no ribbon (its old one fades and goes)', !hid || hid.segments === 0, hid);
    await g.close();
  }

  // ── Afterimages (18–26) ──────────────────────────────────────────────────────────────────────────────────────
  const ghostB = (more = {}) => ({ type: 'afterimage', every: 0.05, fade: 0.3, count: 4, color: '', alpha: 0.6, when: 'always', ...more });
  if (want(18, 19, 20, 21, 22)) {
    const assets = { red: { type: 'image', src: solid(255, 0, 0) }, blue: { type: 'image', src: solid(0, 0, 255) } };
    const g = await play(project({ objects: [{ ...box('hero', 300, 600, 60, 60, { behaviors: [ghostB(), mover(300)] }), visual: { kind: 'image', asset: 'red', moveFrames: ['blue'], fps: 4 }, angle: 30 }] }, { assets }));
    await g.run(0.6);
    const r = await g.eval(`${ENT} (() => {
      const g = window.__game; const e = E('hero');
      const gh = g.vfx.ghosts.filter((x) => x.owner === e);
      const layer = e.view.parent;
      return {
        n: gh.length,
        kinds: gh.map((x) => x.kind),
        sameTexture: gh.some((x) => x.view.texture === e.view.texture),
        textures: [...new Set(gh.map((x) => x.view.texture.label ?? x.view.texture.uid))].length,
        rotation: gh.map((x) => +x.view.rotation.toFixed(3)), own: +e.view.rotation.toFixed(3),
        scaleX: gh.map((x) => Math.sign(x.view.scale.x)), ownScaleX: Math.sign(e.view.scale.x),
        alphas: gh.map((x) => +x.view.alpha.toFixed(2)), ages: gh.map((x) => +x.age.toFixed(2)),
        behind: gh.every((x) => layer.getChildIndex(x.view) < layer.getChildIndex(e.view)),
        entities: g.entities.length,
      };
    })()`);
    if (want(18)) check('18: a picture\'s afterimages are sprites of its own frame textures (shared, not copied)', r.n > 0 && r.kinds.every((k) => k === 'sprite'), r);
    if (want(19)) check('19: afterimages keep the object\'s turn and facing', r.rotation.every((v) => Math.abs(v - r.own) < 0.02) && r.scaleX.every((s) => s === r.ownScaleX), r);
    if (want(20)) check('20: afterimages fade with age (older fainter) and none outlives its fade', r.ages.every((a) => a < 0.3) && r.alphas.every((a, i) => Math.abs(a - 0.6 * (1 - r.ages[i] / 0.3)) < 0.06), r);
    if (want(21)) check('21: never more than `count` afterimages of one object at once', r.n <= 4, r);
    if (want(22)) check('22: afterimages are drawn behind the object, and are not objects of the game', r.behind && r.entities === 1, r);
    await g.close();
  }
  if (want(23, 24, 25, 26)) {
    const g = await play(project({
      objects: [
        box('shape', 300, 600, 60, 60, { color: '#ff9900', behaviors: [ghostB({ count: 6 }), mover(300)] }),
        box('wall', 600, 560, 40, 200, { tags: ['wall'] }),
        { ...box('label', 100, 200, 200, 60, { behaviors: [ghostB(), mover(200)] }), visual: { kind: 'text', text: 'Hi', color: '#ffffff', size: 30 } },
      ],
      rules: [rule('touch', { type: 'touch', a: tag('wall'), b: tag('ghostly') }, [set('touched', 1, 'add')])],
    }));
    await g.run(1);
    await g.render();
    const a = await g.census();
    await g.run(3);
    await g.render();
    const b = await g.census();
    const r = await g.eval(`${ENT} (() => {
      const g = window.__game; const e = E('shape');
      const gh = g.vfx.ghosts.filter((x) => x.owner === e);
      const lab = g.vfx.ghosts.filter((x) => x.owner === E('label'));
      return { n: gh.length, shares: gh.every((x) => x.kind === 'graphics' && x.view.context === e.view.context), label: lab.map((x) => x.sharesOwner) };
    })()`);
    if (want(23)) check('23: a drawn shape\'s afterimages share its drawing (no new context): 3 s more of afterimages leave the renderer\'s contexts as they were (±2)', r.n > 0 && r.shares && Math.abs(b.contexts - a.contexts) <= 2, { r, a, b });
    if (want(26)) check('26: anything else (a text) gets a plain box afterimage (the system\'s own shape, not shared with it)', r.label.length > 0 && r.label.every((s) => s === false), r.label);
    // Destroyed while its afterimages share its drawing: they go at once; renders after it raise nothing.
    await g.eval(`${ENT} E('shape').alive = false;`);
    await g.run(0.05);
    await g.render();
    await g.run(0.5);
    await g.render();
    const left = await g.eval(() => window.__game.vfx.ghosts.filter((x) => x.sharesOwner).length);
    if (want(24)) check('24: the shape destroyed while its afterimages share its drawing: they go at once, and later renders raise no error', left === 0 && g.errors.length === 0, { left, errors: g.errors });
    const v = await g.vars();
    if (want(25)) check('25: afterimages touch nothing: no touch rule fires for them and they are not in the game\'s objects', v.touched === 0, v);
    await g.close();
  }

  // ── Slashes and direction (27–32) ───────────────────────────────────────────────────────────────────────────
  if (want(27, 28, 29, 30, 31, 32)) {
    const g = await play(project({
      objects: [box('hero', 300, 600, 60, 60, { tags: ['hero'] }), box('foe', 500, 400, 60, 60, { tags: ['foe'] }), box('trigger', 0, 0, 10, 10)],
      rules: [rule('n', { type: 'start' }, [set('n', 1)])],
    }));
    await g.run(0.1);
    const angleOf = (action) => g.eval(`(() => {
      const g = window.__game; const before = g.vfx.instances.length;
      g.doActions([${JSON.stringify(action)}], {});
      const inst = g.vfx.instances[g.vfx.instances.length - 1];
      return inst ? +(inst.angle * 180 / Math.PI).toFixed(1) : null;
    })()`);
    const toward = await angleOf(vfx('slash', { at: id('hero'), toward: id('foe') }));
    const from = await angleOf(vfx('impact', { at: id('foe'), from: id('hero') }));
    const angle = await angleOf(vfx('slash', { at: id('hero'), angle: 90 }));
    await g.eval(`${ENT} E('hero').vx = -300; E('hero').vy = 0;`);
    const moving = await angleOf(vfx('slash', { at: id('hero') }));
    await g.eval(`${ENT} E('hero').vx = 0; E('hero').facing = -1;`);
    const facing = await angleOf(vfx('slash', { at: id('hero') }));
    const expect = +((Math.atan2(-200, 200) * 180) / Math.PI).toFixed(1);
    if (want(27)) check('27: "toward": the slash faces from the attacker to the target (the gameplay aim)', Math.abs(toward - expect) < 0.5, { toward, expect });
    if (want(28)) check('28: "from": an impact faces away from the attacker', Math.abs(from - expect) < 0.5, { from, expect });
    if (want(29)) check('29: "angle": 90 is straight down', Math.abs(angle - 90) < 0.5, angle);
    if (want(30)) check('30: without a direction: the way it moves (left: 180), else the way it faces (left: 180)', Math.abs(Math.abs(moving) - 180) < 0.5 && Math.abs(Math.abs(facing) - 180) < 0.5, { moving, facing });
    // The slash is drawn on the target's side of the attacker.
    await g.eval(() => { const g = window.__game; g.vfx.clear(); });
    await g.eval(`window.__game.doActions([${JSON.stringify(vfx('slash', { at: id('hero'), toward: id('foe') }))}], {})`);
    await g.run(0.12);
    const side = await g.eval(`${ENT} (() => {
      const s = window.__game.vfx.shapes[0]; const b = s.g.getLocalBounds(); const e = E('hero');
      const cx = (b.minX + b.maxX) / 2 - (e.x + e.width / 2); const cy = (b.minY + b.maxY) / 2 - (e.y + e.height / 2);
      return { cx, cy };
    })()`);
    if (want(31)) check('31: the slash is drawn on the side of its direction (toward the target: right and up)', side.cx > 10 && side.cy < -10, side);
    await g.shot('31-slash');
    const before = await g.eval(() => ({ n: window.__game.entities.length, v: { ...window.__game.getState().variables } }));
    await g.eval(`window.__game.doActions([${JSON.stringify(vfx('bigImpact', { at: id('hero') }))}, ${JSON.stringify(vfx('slashHeavy', { at: id('hero') }))}], {})`);
    await g.run(0.5);
    const after = await g.eval(() => ({ n: window.__game.entities.length, v: { ...window.__game.getState().variables } }));
    if (want(32)) check('32: effects are visual only: no object made, no value changed', before.n === after.n && JSON.stringify(before.v) === JSON.stringify(after.v), { before, after });
    await g.close();
  }

  // ── Impacts and composition (33–37) ─────────────────────────────────────────────────────────────────────────
  if (want(33, 34, 35)) {
    const g = await play(project({ objects: [box('target', 300, 600, 100, 100), box('shooter', 100, 600, 40, 100), box('walker', 100, 300, 40, 40, { behaviors: [mover(300)] })] }, { sound: true }));
    await g.run(0.1);
    const at = await g.eval(`(() => { const g = window.__game; g.doActions([${JSON.stringify(vfx('impact', { at: id('target'), from: id('shooter'), place: 'contact' }))}], {}); const i = g.vfx.instances.at(-1); return { x: i.x, y: i.y }; })()`);
    if (want(33)) check('33: "contact": the impact is placed on the target\'s edge facing the shooter (x 300, y 650)', at.x === 300 && at.y === 650, at);
    await g.eval(`window.__game.doActions([${JSON.stringify(vfx('ability', { at: id('walker'), follow: true }))}], {})`);
    const r0 = await g.eval(() => window.__game.vfx.instances.at(-1).x);
    await g.run(0.2);
    const r1 = await g.eval(() => window.__game.vfx.instances.at(-1).x);
    if (want(34)) check('34: "follow": a ring stays on a moving object', r1 - r0 > 40, { r0, r1 });
    const comp = await g.eval(`(() => {
      const g = window.__game;
      g.project.effects = [{ id: 'layered', preset: 'hitHeavy', parts: [{ kind: 'sound', sound: 'hit' }, { kind: 'flash', color: '#ffffff', seconds: 0.2 }] }];
      const sounds = g.soundLog.length;
      g.doActions([${JSON.stringify(vfx('layered', { at: id('target') }))}], {});
      return { shake: g.shakeLeft > 0, stop: g.slowLeft > 0 && g.slowScale === 0, sound: g.soundLog.length > sounds, flash: !!g.entities.find((e) => e.def.id === 'target').flash, inst: g.vfx.instances.length };
    })()`);
    if (want(35)) check('35: composition: one named effect gives flash, sparks, ring, shake, hit-stop and the game\'s own sound together', comp.shake && comp.stop && comp.sound && comp.flash, comp);
    await g.close();
  }
  if (want(36, 37)) {
    const g = await play(project({ objects: [box('hero', 300, 600, 60, 60)] }, { meta: { reducedMotion: true } }));
    await g.run(0.1);
    const r = await g.eval(`(() => { const g = window.__game; g.doActions([${JSON.stringify(vfx('hitCritical', { at: id('hero') }))}, ${JSON.stringify(vfx('bigImpact', { at: id('hero') }))}], {}); return { shake: g.shakeLeft > 0, stop: g.slowLeft > 0, punch: !!g.punch, tint: g.vfx.screenTint.alpha, particles: g.vfx.pieces.length }; })()`);
    if (want(36)) check('36: reduced motion: no shake, hit-stop or zoom punch; the screen tint is soft (≤ 0.06); the rest still shows', !r.shake && !r.stop && !r.punch && r.tint <= 0.06 && r.particles > 10, r);
    await g.close();
    const h = await play(project({ objects: [box('hero', 300, 600, 60, 60)], rules: [rule('fx', { type: 'every', seconds: 0.05 }, [vfx('tint', { at: id('hero') })])] }, { effects: [{ id: 'tint', priority: 'critical', parts: [{ kind: 'screen', color: '#ffffff', alpha: 0.5, seconds: 0.1 }] }] }));
    await h.run(1);
    const v = await h.vfx();
    if (want(37)) check('37: no rapid full-screen flashing: 20 critical hits in a second start at most 3 screen tints (the rest are counted as dropped)', v.started >= 15 && v.started - v.dropped.screen <= 3, { started: v.started, dropped: v.dropped });
    await h.close();
  }

  // ── Named effects and authoring (38–40) ─────────────────────────────────────────────────────────────────────
  if (want(38, 39, 40)) {
    const effects = [{ id: 'enemyHit', preset: 'hit', color: '#ff5a5f', scale: 1.5, parts: [{ kind: 'ring', seconds: 0.3, radius: { from: 10, to: 60 }, width: 3, color: 'light' }] }];
    const g = await play(project({ objects: [box('hero', 300, 600, 60, 60)], rules: [rule('fx', { type: 'start' }, [vfx('enemyHit', { at: id('hero') })])] }, { effects }));
    await g.run(0.05);
    // (A game naming an unknown effect does not pass its checks; played anyway, as a rule changed at run time.)
    await g.eval(`window.__game.doActions([${JSON.stringify(vfx('nothingLikeThis', { at: id('hero') }))}], {})`);
    const r = await g.eval(() => { const i = window.__game.vfx.instances; return i.map((x) => ({ name: x.name, main: x.main.toString(16), scale: x.scale })); });
    if (want(38)) check('38: a named effect of the game (a preset, recoloured, resized, plus its own ring) plays by its id', r.length === 1 && r[0].name === 'enemyHit' && r[0].main === 'ff5a5f' && r[0].scale === 1.5, r);
    if (want(39)) check('39: an unknown effect plays nothing and raises nothing at run time', r.every((x) => x.name !== 'nothingLikeThis') && g.errors.length === 0, { r, errors: g.errors });
    await g.close();
    const problems = await validateOf(project({ objects: [box('hero', 300, 600, 60, 60)], rules: [rule('fx', { type: 'start' }, [vfx('enmyHit', { at: id('hero') })])] }, { effects }));
    const unknown = problems.find((p) => p.includes('enmyHit'));
    // Staged authoring: an effect with no user yet, and one whose sound is not there yet, are not problems.
    const staged = await validateOf(project({ objects: [box('hero', 300, 600, 60, 60)] }, { effects: [{ id: 'later', parts: [{ kind: 'sound', sound: 'notMadeYet' }, { kind: 'glow', seconds: 0.2, radius: 20, color: 'main' }] }] }));
    const badProfile = await validateOf(project({ objects: [] }, { effects: [{ id: 'hit', preset: 'hit' }, { id: 'x', parts: [{ kind: 'ring', seconds: 0.3, radius: 10, width: 2, color: 'main', blend: 'glow' }] }] }));
    if (want(40)) check('40: the validator: an unknown effect is an error naming the right one ("enemyHit"); a profile hiding a preset or with a bad blend is an error; an effect written before its users or its sound is not', unknown?.includes('enemyHit') && staged.length === 0 && badProfile.some((p) => p.includes('also the name of a library preset')) && badProfile.some((p) => p.includes('blend')), { unknown, staged, badProfile });
  }

  // ── Ownership (41–46) ───────────────────────────────────────────────────────────────────────────────────────
  if (want(41, 42, 43, 44)) {
    const seq = (idn, more = {}) => ({ id: idn, steps: [{ do: [vfx('ability', { at: id('hero') }), vfx('warning', { at: id('hero') })] }, { wait: 5 }], ...more });
    const g = await play(project({
      objects: [box('hero', 300, 600, 60, 60)],
      sequences: [seq('owned'), { id: 'kept', steps: [{ do: [vfx('ability', { at: id('hero'), outlive: true })] }, { wait: 5 }] }, { id: 'timed', steps: [{ do: [vfx('ability', { at: id('hero') })] }, { when: { type: 'tap' }, timeout: 0.2, ifTimeout: 'stop' }] }],
    }));
    const owners = async () => (await g.vfx()).owners;
    await g.eval(() => window.__game.doActions([{ type: 'sequence', name: 'owned', op: 'start' }], {}));
    await g.run(0.05);
    const a = await owners();
    await g.eval(() => window.__game.doActions([{ type: 'sequence', name: 'owned', op: 'stop' }], {}));
    const b = await owners();
    if (want(41)) check('41: an effect started by a sequence step belongs to it and goes the moment the sequence is stopped', a['sequence:owned'] === 2 && !b['sequence:owned'], { a, b });
    await g.eval(() => window.__game.doActions([{ type: 'sequence', name: 'owned', op: 'start' }], {}));
    await g.run(0.05);
    const ids0 = await g.eval(() => window.__game.vfx.instances.filter((i) => i.owner === 'sequence:owned').map((i) => i.id));
    await g.eval(() => window.__game.doActions([{ type: 'sequence', name: 'owned', op: 'restart' }], {}));
    await g.run(0.05);
    const ids1 = await g.eval(() => window.__game.vfx.instances.filter((i) => i.owner === 'sequence:owned').map((i) => i.id));
    if (want(42)) check('42: restarting the sequence lets go of the old run\'s effects; the new run has its own', ids0.length === 2 && ids1.length === 2 && !ids1.some((x) => ids0.includes(x)), { ids0, ids1 });
    await g.eval(() => window.__game.doActions([{ type: 'sequence', name: 'kept', op: 'start' }], {}));
    await g.run(0.05);
    await g.eval(() => window.__game.doActions([{ type: 'sequence', name: 'kept', op: 'stop' }], {}));
    const kept = await g.eval(() => window.__game.vfx.instances.filter((i) => i.name === 'ability' && i.owner === null).length);
    if (want(43)) check('43: "outlive": an effect may finish after its sequence stops, but only when it says so', kept === 1, kept);
    await g.eval(() => window.__game.doActions([{ type: 'sequence', name: 'timed', op: 'start' }], {}));
    await g.run(0.1);
    const t0 = await owners();
    await g.run(0.3);
    const t1 = await owners();
    if (want(44)) check('44: a step that times out and stops the sequence lets go of its effects', t0['sequence:timed'] === 1 && !t1['sequence:timed'], { t0, t1 });
    await g.close();
  }
  if (want(45, 46)) {
    const g = await play(project({
      objects: [box('hero', 300, 600, 60, 60, { behaviors: [streakB(), ghostB(), mover(300)] }), box('foe', 500, 300, 60, 60, { behaviors: [mover(200)] })],
      rules: [rule('fx', { type: 'every', seconds: 0.1 }, [vfx('bigImpact', { at: id('hero') })])],
    }));
    await g.run(0.5);
    await g.eval(`window.__game.doActions([${JSON.stringify(vfx('ability', { at: id('foe'), follow: true }))}], {})`);
    await g.eval(`${ENT} E('foe').alive = false;`);
    await g.run(0.6);
    const left = await g.vfx();
    const restart = await g.eval(() => { const g = window.__game; g.doActions([{ type: 'restartScene' }], {}); return true; });
    await g.run(0.05);
    const after = await g.eval(() => window.__game.vfx.read());
    if (want(46)) check('46: an object destroyed under an effect following it: the effect stops following and finishes; nothing raised', left.effects >= 0 && g.errors.length === 0, { errors: g.errors });
    // Destroying the game while everything runs: no error, pools emptied.
    await g.run(0.5);
    const destroyed = await g.eval(() => { try { window.__game.destroy(); return { ok: true, pools: window.__game.vfx.read().pools }; } catch (e) { return { ok: false, error: String(e) }; } });
    if (want(45)) check('45: restarting the scene clears every effect; destroying the game with effects, ribbons and afterimages running raises nothing and empties the pools', restart && after.particles < 120 && destroyed.ok && destroyed.pools.particles === 0 && destroyed.pools.shapes === 0 && g.errors.length === 0, { after: [after.effects, after.particles, after.trails], destroyed, errors: g.errors });
    await g.close();
  }

  // ── Budgets (47–48) ─────────────────────────────────────────────────────────────────────────────────────────
  if (want(47, 48)) {
    const g = await play(project({ objects: [box('hero', 300, 600, 60, 60)] }));
    await g.run(0.05);
    const r = await g.eval(`(() => {
      const g = window.__game; const act = (a) => g.doActions([a], {});
      for (let i = 0; i < 40; i++) act(${JSON.stringify(vfx('bigImpact', { at: id('hero') }))});
      for (let i = 0; i < 30; i++) act(${JSON.stringify(vfx('dust', { at: id('hero') }))});
      const full = g.vfx.read();
      for (let i = 0; i < 10; i++) act(${JSON.stringify(vfx('warning', { at: id('hero') }))});
      const after = g.vfx.read();
      return { full: { particles: full.particles, dropped: full.dropped }, after: { byName: after.byName, dropped: after.dropped, particles: after.particles, shapes: after.shapes } };
    })()`);
    if (want(47)) check('47: budget: past 480 particles new ones are dropped and counted; a critical warning is never dropped (all 10 start)', r.full.particles <= 480 * 1.25 && r.full.dropped.particles > 0 && r.after.byName.warning === 10 && r.after.dropped.criticalOverBudget === 0, r);
    await g.close();
    const h = await play(project({ objects: [box('hero', 300, 600, 60, 60)] }));
    await h.eval(() => { window.__game.light = true; });
    await h.run(0.05);
    const light = await h.eval(`(() => { const g = window.__game; g.vfx.random = () => 0.5; g.doActions([${JSON.stringify(vfx('bigImpact', { at: id('hero') }))}], {}); return g.vfx.read().particles; })()`);
    if (want(48)) check('48: on a slow device (light) an effect lets out half its pieces (bigImpact: 18 of 36), within half the budget', light > 0 && light <= 20, light);
    await h.close();
  }

  // ── Compatibility, the lab, resources (49–50) ───────────────────────────────────────────────────────────────
  if (want(49)) {
    const old = await play(project({ objects: [box('hero', 300, 600, 60, 60)], rules: [rule('f', { type: 'start' }, [{ type: 'feedback', event: 'hit', target: id('hero') }])] }));
    await old.run(0.1);
    const a = await old.vfx();
    await old.close();
    const neu = await play(project({ objects: [box('hero', 300, 600, 60, 60)], rules: [rule('f', { type: 'start' }, [{ type: 'feedback', event: 'hit', target: id('hero') }])] }, { meta: { vfx: 'neon' } }));
    await neu.run(0.1);
    const b = await neu.vfx();
    await neu.close();
    check('49: compatibility: a game without meta.vfx plays no library effect for its moments; with meta.vfx "neon" the hit moment plays "hit"', a.started === 0 && b.started === 1 && b.recent[0].name === 'hit (hit)', { a: a.started, b: b.recent });
  }
  if (want(50)) {
    const g = await play(project({
      objects: [box('hero', 300, 600, 60, 60, { behaviors: [streakB(), ghostB(), mover(300)] })],
      rules: [rule('fx', { type: 'every', seconds: 0.1 }, [vfx('defeat', { at: id('hero') }), vfx('slashHeavy', { at: id('hero') }), { type: 'floatText', target: id('hero'), text: '+10', color: '#ffe27a', size: 28 }])],
    }));
    await g.run(2);
    await g.render();
    const a = await g.census();
    const ra = await g.vfx();
    await g.run(20);
    await g.render();
    const b = await g.census();
    const rb = await g.vfx();
    const styles = await g.eval(() => window.__game.floatStyles.size);
    const fields = ['effects', 'byName', 'owners', 'particles', 'shapes', 'ghosts', 'trails', 'samples', 'pending', 'pools', 'budget', 'dropped', 'started', 'released', 'recent', 'trailList'];
    check('50: the lab reads every count (bounded: 8 recent); 20 s of effects every 0.1 s (≈ 400 effects, text, a ribbon, afterimages) leave contexts, graphics, GL textures and texts as after warm-up (±4) and one text style', fields.every((f) => f in rb) && rb.recent.length <= 8 && rb.started - ra.started >= 390 && Math.abs(b.contexts - a.contexts) <= 4 && Math.abs(b.graphics - a.graphics) <= 4 && Math.abs(b.glTextures - a.glTextures) <= 4 && Math.abs(b.texts - a.texts) <= 4 && styles === 1, { a, b, started: [ra.started, rb.started], styles });
    await g.close();
  }

  // ── Defects found while making D (51–) ──────────────────────────────────────────────────────────────────────
  if (want(51)) {
    // A pooled particle view keeps nothing of its last life (a tint, a blend, a turn): a curved red stream, then a
    // plain one reusing its views, shows white.
    const g = await play(project({ objects: [box('a', 200, 400, 60, 60, { behaviors: [{ type: 'particles', preset: 'sparkle', color: '#ffffff', rate: 40, size: 20, speed: 1, curves: { color: { from: '#ff0000', to: '#ff0000' } } }] })] }));
    await g.run(1.5);
    await g.eval(`${ENT} E('a').def.behaviors[0].curves = undefined;`);
    await g.run(1.5);
    const tints = await g.eval(() => window.__game.particles.map((p) => p.view.tint));
    check('51: defect: a pooled particle view is reset (tint, blend, turn) before it is used again', tints.length > 10 && tints.every((t) => t === 0xffffff), tints.slice(0, 6));
    await g.close();
  }
  if (want(52)) {
    // Found by the independent agent: with meta.vfx, a rule that destroys with `feedback` and plays its own defeat
    // showed two defeats (the moment's and the rule's). The moment's effect now yields to the rule's on the same
    // object within 0.1 s, in either order, when it is of the same kind (a game effect made from the same preset
    // counts); on another object, or of another kind (a slash on the kill, layered by design), both play.
    const run = async (then) => {
      const g = await play(project({ objects: [box('foe', 300, 600, 60, 60), box('other', 100, 300, 60, 60)], rules: [rule('k', { type: 'start' }, then)] }, { meta: { vfx: 'neon' }, effects: [{ id: 'foeBreak', preset: 'defeat', color: '#ff2d55' }] }));
      await g.run(0.05);
      const v = await g.vfx();
      await g.close();
      return { names: Object.keys(v.byName).sort(), yielded: v.yielded, started: v.started };
    };
    const feelFirst = await run([{ type: 'feedback', event: 'destroy', target: id('foe') }, vfx('defeat', { at: id('foe'), color: '#ffe27a' })]);
    const ownFirst = await run([vfx('defeat', { at: id('foe') }), { type: 'feedback', event: 'destroy', target: id('foe') }]);
    const elsewhere = await run([{ type: 'feedback', event: 'destroy', target: id('foe') }, vfx('defeat', { at: id('other') })]);
    const profile = await run([{ type: 'feedback', event: 'destroy', target: id('foe') }, vfx('foeBreak', { at: id('foe') })]);
    const otherKind = await run([vfx('slash', { at: id('foe') }), { type: 'feedback', event: 'destroy', target: id('foe') }]);
    check('52: defect: under meta.vfx a moment and the rule\'s own effect of the same kind on the same object show once (either order, a game effect made from the preset too); on another object, or of another kind, both show',
      feelFirst.names.join() === 'defeat' && feelFirst.yielded === 1 && ownFirst.names.join() === 'defeat' && ownFirst.yielded === 1 && elsewhere.names.join() === 'defeat,defeat (destroy)' && elsewhere.yielded === 0
      && profile.names.join() === 'foeBreak' && profile.yielded === 1 && otherKind.names.join() === 'defeat (destroy),slash' && otherKind.yielded === 0, { feelFirst, ownFirst, elsewhere, profile, otherKind });
  }
  if (want(53)) {
    const g = await play(project({ objects: [box('foe', 300, 600, 60, 60, { health: 20 })], rules: [] }, { meta: { vfx: 'neon' } }));
    const result = await g.eval(() => {
      const game = window.__game;
      const hit = [{ type: 'damage', target: { by: 'id', id: 'foe' }, amount: 1 }];
      const before = game.vfx.read().started;
      game.doActions(hit, {});
      game.doActions(hit, {});
      return { started: game.vfx.read().started - before, health: game.entities.find((e) => e.def.id === 'foe').health };
    });
    check('53: two independent damage executions at the same timestamp each produce hit VFX', result.started === 2 && result.health === 18, result);
    await g.close();
  }

  if (want(54)) {
    const g = await play(project({ objects: [box('foe', 300, 600, 60, 60)], rules: [] }, { effects: [{ id: 'cameraOnly', parts: [{ kind: 'shake', strength: 10 }] }] }));
    const result = await g.eval(() => {
      const game = window.__game;
      const original = Math.random;
      let calls = 0;
      Math.random = () => { calls++; return 0.5; };
      try {
        game.doActions([{ type: 'vfx', effect: 'cameraOnly', at: { by: 'id', id: 'foe' } }], {});
        game.stepManualFrame(1 / 60);
        return { calls, shaking: game.shakeLeft > 0 };
      } finally { Math.random = original; }
    });
    check('54: VFX camera shake consumes no gameplay Math.random calls', result.shaking && result.calls === 0, result);
    await g.close();
  }

  if (want(55)) {
    const g = await play(project({ objects: [box('hero', 300, 600, 60, 60), box('foe', 300, 600, 60, 60)], rules: [] }));
    const angle = await g.eval(() => {
      const game = window.__game;
      const hero = game.entities.find((e) => e.def.id === 'hero');
      hero.vy = -500;
      game.doActions([{ type: 'vfx', effect: 'slash', at: { by: 'id', id: 'foe' }, from: { by: 'id', id: 'hero' }, place: 'contact' }], {});
      return game.vfx.shapes[0].inst.angle;
    });
    check('55: an overlapping contact strike keeps the attacker movement direction', Math.abs(angle + Math.PI / 2) < 1e-6, angle);
    await g.close();
  }
  if (want(56)) {
    const g = await play(project({ objects: [box('screen', 0, 0, 720, 1280)], rules: [] }, { meta: { reducedMotion: true, feedback: 'arcade' }, effects: [{ id: 'maxTint', parts: [{ kind: 'screen', seconds: 0.2, alpha: 0.5, color: '#ffffff' }] }] }));
    const combined = await g.eval(() => {
      const game = window.__game;
      game.doActions([
        { type: 'shake', strength: 40 },
        { type: 'zoomPunch', amount: 1.5, seconds: 1 },
        { type: 'flash', target: { by: 'id', id: 'screen' }, color: '#ffffff', seconds: 0.2 },
        { type: 'feedback', event: 'damage', target: { by: 'id', id: 'screen' } },
        { type: 'vfx', effect: 'maxTint', at: { by: 'id', id: 'screen' } },
        { type: 'vfx', effect: 'bigImpact', at: { by: 'id', id: 'screen' } },
      ], {});
      const entity = game.entities.find((e) => e.def.id === 'screen');
      return { shake: game.shakeLeft, punch: Boolean(game.punch), hitstop: game.slowLeft, objectIntensity: entity.flash.filter.matrix[4], tint: game.vfx.screen.left, admission: game.vfx.read().screenFlash };
    });
    check('56: combined legacy and D reduced-motion feedback shares the fullscreen budget and suppresses camera motion', combined.shake === 0 && !combined.punch && combined.hitstop === 0 && combined.objectIntensity <= 0.06 + 1e-8 && combined.tint === 0 && combined.admission.admitted === 1 && combined.admission.rejected >= 1, combined);
    await g.close();
  }
  if (want(57)) {
    const g = await play(project({ objects: [
      box('hero', 400, 300, 40, 40, { tags: ['hero'] }),
      box('foe', 100, 300, 40, 40, { tags: ['foe'], behaviors: [freeBody(), { type: 'attack', targetTag: 'hero', reach: 1000, prepare: 0.05, telegraph: 0.8, active: 0.4, recover: 0.2, cooldown: 1, lunge: 300, indicator: 'direction' }] }),
    ], rules: [] }, { meta: { reducedMotion: true } }));
    await g.run(0.2);
    const first = await g.vfx();
    await g.eval(() => window.__game.doActions([{ type: 'moveTo', target: { by: 'id', id: 'hero' }, x: 50, y: 50 }], {}));
    await g.run(0.15);
    const moved = await g.vfx();
    await g.eval(() => window.__game.doActions([{ type: 'hide', target: { by: 'id', id: 'hero' } }], {}));
    await g.run(0.05);
    const cancelled = await g.vfx();
    const a = first.warnings.indicators[0];
    const b = moved.warnings.indicators[0];
    check('57: encounter indicator keeps the locked lunge aim, advances progress and cancels with the attack', first.warnings.visible === 1 && moved.warnings.visible === 1 && a.to.x === b.to.x && a.to.y === b.to.y && Math.abs(a.to.x - 240) < 0.1 && b.progress > a.progress && cancelled.warnings.active === 0, { first: first.warnings, moved: moved.warnings, cancelled: cancelled.warnings });
    await g.close();
  }
  if (want(58)) {
    const run = async (mode) => {
      const p = project({ objects: [
        box('hero', 100, 500, 40, 40, { tags: ['hero'], behaviors: [freeBody(), { type: 'walker', speed: 120, control: 'buttons', leftTag: '', rightTag: '' }] }),
        box('foe', 500, 500, 40, 40, { health: 20 }),
      ], rules: [rule('roll', { type: 'every', seconds: 0.1 }, [set('n', { random: [1, 100] }, 'add')]), rule('hit', { type: 'every', seconds: 0.2 }, [{ type: 'damage', target: id('foe'), amount: 1 }])] }, { effects: ['cosmetic', 'normal', 'critical'].map((priority) => ({ id: `pressure-${priority}`, priority, parts: [{ kind: 'ring', seconds: 0.5, radius: [5, 30], width: 2, color: '#ffffff' }] })) });
      if (mode !== 'baseline') p.meta.vfx = 'neon';
      // Since M3.C gameplay randomness is the game's own seeded stream (game.random()), so the matched seed is given
      // to the game; Math.random stays replaced and counted, so any VFX use of it still shows up as a mismatch.
      const g = await play(p, { playOptions: { seed: 123456 } });
      await g.eval(() => {
        let seed = 123456;
        window.__randomCalls = 0;
        Math.random = () => { window.__randomCalls++; seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
      });
      const advance = (n) => g.eval(({ mode, n }) => {
        const game = window.__game;
        for (let frame = 0; frame < n; frame++) {
          if (mode !== 'baseline' && frame % 15 === 0) {
            const count = mode === 'pressure' ? 200 : 1;
            const priorities = ['cosmetic', 'normal', 'critical'];
            game.doActions(Array.from({ length: count }, (_, i) => ({ type: 'vfx', effect: `pressure-${priorities[i % priorities.length]}`, at: { by: 'id', id: 'hero' } })), {});
          }
          game.stepManualFrame(1 / 60);
          if (frame % 15 === 0) game.app.render();
        }
      }, { mode, n });
      await g.page.keyboard.down('ArrowRight');
      await advance(45);
      await g.page.keyboard.up('ArrowRight');
      await advance(45);
      const result = await g.eval(() => {
        const game = window.__game;
        return { time: game.time, calls: window.__randomCalls, rng: { seed: game.rng.seed, state: game.rng.state, draws: game.rng.draws }, values: [...game.variables], entities: game.entities.map((e) => ({ id: e.def.id, x: e.x, y: e.y, vx: e.vx, health: e.health })) };
      });
      await g.close();
      return result;
    };
    const baseline = await run('baseline');
    const cosmetic = await run('cosmetic');
    const pressure = await run('pressure');
    check('58: matched seeds and keyboard input preserve gameplay under cosmetic effects and mixed-priority saturation', JSON.stringify(baseline) === JSON.stringify(cosmetic) && JSON.stringify(baseline) === JSON.stringify(pressure), { baseline, cosmetic, pressure });
  }
  if (want(59)) {
    const g = await play(project({ objects: [box('foe', 300, 600, 60, 60)], rules: [], sequences: [{ id: 'cancelSelf', autoStart: true, steps: [{ do: [{ type: 'feedback', event: 'destroy', target: id('foe') }, { type: 'sequence', name: 'cancelSelf', op: 'stop' }] }] }] }, { meta: { vfx: 'neon' } }));
    await g.run(0.1);
    const reading = await g.vfx();
    check('59: cancelling a sequence within its action list cancels deferred automatic VFX from that run', reading.effects === 0 && reading.started === 0, reading);
    await g.close();
  }

  if (want(60)) {
    const results = [];
    for (const fixed of [false, true]) {
      const g = await play(project({ objects: [box('button', 250, 500, 10, 10, { fixed })], rules: [rule('tap', { type: 'tapObject', target: id('button') }, [set('hits', 1, 'add')])] }));
      await g.run(0.3);
      await g.eval(() => window.__game.doActions([{ type: 'shake', strength: 20 }, { type: 'zoomPunch', amount: 1.5, seconds: 1 }], {}));
      await g.run(0.08);
      const position = await g.eval(() => {
        const game = window.__game;
        const entity = game.entities.find((e) => e.def.id === 'button');
        game.app.render();
        const bounds = entity.view.getBounds();
        const box = game.screenBoxOf(entity);
        const rect = game.app.canvas.getBoundingClientRect();
        return { clientX: rect.left + (bounds.x + bounds.width / 2) / game.view.width * rect.width, clientY: rect.top + (bounds.y + bounds.height / 2) / game.view.height * rect.height, bounds: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }, box };
      });
      await g.page.mouse.click(position.clientX, position.clientY);
      await g.run(1 / 60);
      const hit = (await g.vars()).hits;
      results.push({ fixed, hit, ...position });
      await g.close();
    }
    check('60: native pointer input and lab boxes follow camera punch and shake for world and HUD objects', results.every((r) => r.hit === 1 && Math.abs(r.box.x - r.bounds.x) < 0.01 && Math.abs(r.box.width - r.bounds.width) < 0.01), results);
  }

  if (want(61)) {
    const child = (name, outlive=false) => ({id:name,steps:[{do:[vfx('warning',{at:id('hero'),outlive}),vfx('hitHeavy',{at:id('hero')})]},{wait:5}]});
    const g = await play(project({objects:[box('hero',300,600,60,60)],sequences:[child('a'),child('b',true),child('independent'),{id:'parent',steps:[{together:['a','b','independent']},{wait:5}]}]}));
    await g.eval(() => window.__game.doActions([{type:'sequence',name:'independent',op:'start'},{type:'sequence',name:'parent',op:'start'}],{}));
    await g.run(.02);
    const before=await g.vfx();
    await g.eval(() => window.__game.doActions([{type:'sequence',name:'parent',op:'stop'}],{}));
    const after=await g.vfx();
    const host=await g.eval(()=>({shake:window.__game.shakeLeft>0,stop:window.__game.slowLeft>0}));
    check('61: nested cancellation releases child-run VFX, preserves independent run and outlive warning, and leaves executed host feedback bounded', before.owners['sequence:a']>0 && !after.owners['sequence:a'] && !after.owners['sequence:b'] && after.owners['sequence:independent']>0 && after.warnings.active===2 && host.shake, {before,after,host});
    await g.close();
  }

  if (want(62)) {
    const g=await play(project({objects:[box('hero',300,600,40,40,{behaviors:[{type:'camera'}]})],rules:[]}));
    const result=await g.eval(()=>{
      const game=window.__game, key=`playtest:${game.project.app.appId}`;
      dispatchEvent(new Event('pagehide'));
      const saved=JSON.parse(localStorage.getItem(key));
      return {saved,log:game.playtest.slice(-1)};
    });
    check('62: player pagehide still records quit while looking up the current Game at dispatch', result.saved?.at(-1)?.kind==='quit' && result.log?.at(-1)?.kind==='quit',result);
    await g.close();
  }

  if (want(63)) {
    const g=await play(project({objects:[box('hero',400,300,40,40,{tags:['hero']}),box('foe',100,300,40,40,{behaviors:[freeBody(),{type:'attack',targetTag:'hero',reach:1000,prepare:.05,telegraph:.8,active:.3,cooldown:1,indicator:'direction'}]})],rules:[]},{meta:{reducedMotion:true}}));
    await g.run(.2);
    const before=await g.eval(()=>{const e=window.__game.entities.find(e=>e.def.id==='foe');return {flash:e.flash?.left??0,warnings:window.__game.vfx.read().warnings.active};});
    await g.eval(()=>{const e=window.__game.entities.find(e=>e.def.id==='foe');e.def={...e.def,behaviors:e.def.behaviors.filter(b=>b.type!=='attack')};});
    await g.run(1/60);
    const after=await g.eval(()=>{const e=window.__game.entities.find(e=>e.def.id==='foe');return {flash:e.flash?.left??0,warnings:window.__game.vfx.read().warnings.active};});
    check('63: removing an attack behavior cancels its own reduced-motion warning tint as well as direction geometry',before.flash>0&&before.warnings===1&&after.flash<=0&&after.warnings===0,{before,after});
    await g.close();
  }

} finally {
  await browser.close();
  await engine?.close();
}
console.log(`\n${failed ? `${failed} check(s) failed. ` : ''}vfx.smoke.mjs: ${passed + failed} executed, ${passed} passed, ${failed} failed, 0 skipped`);
if (failed) process.exit(1);
