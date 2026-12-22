// A route player for side-view games: follows a route of steps a good player would take (run to x, jump for n
// frames, wait, land, wait for a moving thing, jump onto an enemy, jump over a moving hazard) with the game's own keys,
// on the real game, frame by frame in the page (fast: no lab round trip per step), and says whether the goal was
// reached, where it got stuck, and what changed on the way. It proves a level can be finished; a careless player
// (autoplay, or a route of plain running and jumping) shows it can be lost.
// Guide: docs/agents/route.md. CLI: node scripts/game.mjs route <game.json> <route.json>. MCP: play_route.
// Gap 2 of the Star Hopper trial (2026-12-21): no tool proved a platformer level; the agent wrote one in Python.
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch, openPage, root } from './lib.mjs';

const OPS = ['==', '!=', '>=', '<=', '>', '<'];
const VERBS = {
  right: ['number'], left: ['number'], jump: ['number?'], wait: ['number'], stop: [], land: [],
  until: ['string', 'string', 'op', 'number'], value: ['string', 'op', 'number'],
  meet: ['string', 'number?', 'number?', 'number?', 'number?'], over: ['string', 'number?', 'number?', 'number?'],
  tap: ['number', 'number'], key: ['string', 'number?'],
};

export function normalizeRoute(input = {}) {
  const wrong = [];
  const r = {
    hero: input.hero, scene: input.scene ?? null, set: input.set ?? {}, seed: Number(input.seed ?? 1),
    keys: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'Space', ...(input.keys ?? {}) },
    steps: input.steps, goal: input.goal ?? null, fail: input.fail ?? null, watch: input.watch ?? [],
    limit: Number(input.limit ?? 600), seconds: Number(input.seconds ?? 180), sentBack: Number(input.sentBack ?? 300),
    viewport: input.viewport ?? null, stopWhenSentBack: input.stopWhenSentBack !== false,
  };
  if (typeof r.hero !== 'string' || !r.hero) wrong.push('hero: the id of the object the player moves, e.g. "hero".');
  if (!Array.isArray(r.steps) || !r.steps.length) wrong.push('steps: a list of steps, e.g. [["right", 700], ["jump", 20], ["land"]].');
  const cond = (c, name) => {
    if (c === null) return;
    if (typeof c !== 'object' || (typeof c.variable !== 'string' && typeof c.scene !== 'string')) wrong.push(`${name}: {"variable": "won", "op": "==", "value": 1} or {"scene": "win"}.`);
    else if (c.variable && !OPS.includes(c.op ?? '==')) wrong.push(`${name}.op: one of ${OPS.join(' ')}.`);
  };
  cond(r.goal, 'goal');
  cond(r.fail, 'fail');
  if (!r.goal) wrong.push('goal: what reaching the end is, e.g. {"variable": "won", "op": "==", "value": 1} or {"scene": "win"}.');
  if (!Array.isArray(r.watch) || r.watch.some((w) => typeof w !== 'string')) wrong.push('watch: names of values to report when they change, e.g. ["hp", "coins"].');
  if (!(r.limit >= 30 && r.limit <= 7200)) wrong.push('limit: frames one step may take before the route counts as stuck (30–7200; default 600).');
  if (!(r.seconds > 0 && r.seconds <= 900)) wrong.push('seconds: the most game time to play (default 180, at most 900).');
  for (const k of ['left', 'right', 'jump']) if (typeof r.keys[k] !== 'string') wrong.push(`keys.${k}: a key code, e.g. "ArrowRight" or "Space".`);
  (Array.isArray(r.steps) ? r.steps : []).forEach((st, i) => {
    const at = `steps[${i}] ${JSON.stringify(st)}`;
    if (!Array.isArray(st) || !VERBS[st[0]]) { wrong.push(`${at}: a step is a list starting with one of ${Object.keys(VERBS).join(', ')}.`); return; }
    const want = VERBS[st[0]];
    const args = st.slice(1);
    if (args.length > want.length || args.length < want.filter((w) => !w.endsWith('?')).length) { wrong.push(`${at}: "${st[0]}" takes ${want.length ? want.map((w) => w.replace('?', ' (may be left out)')).join(', ') : 'nothing'}.`); return; }
    args.forEach((a, j) => {
      const w = want[j].replace('?', '');
      if (w === 'number' && typeof a !== 'number') wrong.push(`${at}: argument ${j + 1} must be a number.`);
      if (w === 'string' && typeof a !== 'string') wrong.push(`${at}: argument ${j + 1} must be a name.`);
      if (w === 'op' && !OPS.includes(a)) wrong.push(`${at}: argument ${j + 1} must be one of ${OPS.join(' ')}.`);
    });
  });
  return { route: r, wrong };
}

/** In the page: plays the route to its end, frame by frame. */
function runRoute(r) {
  const g = window.__game, dispatch = window.__bazisazReplay.dispatch;
  const s = { n: 0, keys: new Set(), fingers: new Map(), jumpLeft: 0, events: [], end: null, lastX: null, watch: {} };
  const V = (k) => g.variables.get(k);
  const test = (a, op, b) => op === '>=' ? a >= b : op === '<=' ? a <= b : op === '>' ? a > b : op === '<' ? a < b : op === '!=' ? a !== b : a === b;
  const reached = (c) => c && (c.scene ? g.scene.id === c.scene || g.scene.name === c.scene : test(Number(V(c.variable) ?? 0), c.op ?? '==', Number(c.value)));
  const hero = () => g.entities.find((e) => e.alive && e.def.id === r.hero);
  const thing = (id) => g.entities.find((e) => e.alive && (e.def.id === id || e.def.name === id));
  const key = (code, down) => { if (down === s.keys.has(code)) return; dispatch(g, { type: down ? 'keyDown' : 'keyUp', code, frame: s.n }, s.fingers, s.keys); };
  const hold = (want) => { for (const k of [r.keys.left, r.keys.right]) key(k, want.includes(k)); };
  // A new press needs the key up first: still held from the last jump, it is let go for one frame.
  const jump = (frames) => { if (s.keys.has(r.keys.jump)) { key(r.keys.jump, false); s.jumpLeft = 0; frame(); } key(r.keys.jump, true); s.jumpLeft = Math.max(1, frames); };
  for (const w of r.watch) s.watch[w] = V(w);
  const cap = Math.round(r.seconds * 60);
  const frame = () => {
    if (s.jumpLeft > 0 && --s.jumpLeft === 0) key(r.keys.jump, false);
    g.stepManualFrame(1 / 60);
    s.n++;
    for (const w of r.watch) { const v = V(w); if (v !== s.watch[w]) { const h = hero(); s.events.push({ frame: s.n, value: w, from: s.watch[w], to: v, x: h ? Math.round(h.x) : null }); s.watch[w] = v; } }
    const h = hero();
    if (h && s.lastX !== null && s.lastX - h.x > r.sentBack) s.events.push({ frame: s.n, sentBack: true, from: Math.round(s.lastX), to: Math.round(h.x) });
    if (h) s.lastX = h.x;
    if (reached(r.goal)) s.end = { result: 'won', why: 'the goal was reached' };
    else if (reached(r.fail)) s.end = { result: 'lost', why: 'the fail condition came true' };
    else if (s.events.at(-1)?.sentBack && s.events.at(-1).frame === s.n && r.stopWhenSentBack) s.end = { result: 'lost', why: `sent back from x ${s.events.at(-1).from} to ${s.events.at(-1).to} (a fall, or a lost life)` };
    else if (s.n >= cap) s.end = { result: 'time', why: `${r.seconds} s of game time` };
    return !s.end;
  };
  const stuck = (i, st, why) => { s.end = { result: 'stuck', why: `step ${i + 1} ${JSON.stringify(st)}: ${why}` }; };
  const wait = (i, st, done, what) => {
    const from = s.n;
    while (!done()) {
      if (!frame()) return false;
      if (s.n - from > r.limit) { stuck(i, st, `${what} did not happen within ${r.limit} frames`); return false; }
    }
    return true;
  };
  for (let i = 0; i < r.steps.length && !s.end; i++) {
    const st = r.steps[i], [verb] = st;
    if (verb === 'right' || verb === 'left') {
      hold([verb === 'right' ? r.keys.right : r.keys.left]);
      let last = hero()?.x ?? 0, since = s.n;
      while (!s.end) {
        const h = hero();
        if (!h) { stuck(i, st, `no object "${r.hero}" alive`); break; }
        if (verb === 'right' ? h.x >= st[1] : h.x <= st[1]) break;
        if (Math.abs(h.x - last) > 2) { last = h.x; since = s.n; } else if (s.n - since > 120) { stuck(i, st, `the hero stopped at x ${Math.round(h.x)}, y ${Math.round(h.y)} for 2 s (a wall too high, or a gap it fell into)`); break; }
        if (!frame()) break;
      }
    } else if (verb === 'jump') {
      jump(st[1] ?? 20);
    } else if (verb === 'wait') {
      for (let k = 0; k < st[1] && frame(); k++);
    } else if (verb === 'stop') {
      hold([]);
    } else if (verb === 'land') {
      frame();
      if (!s.end) wait(i, st, () => hero()?.grounded, 'landing');
    } else if (verb === 'until') {
      const [, id, field, op, value] = st;
      wait(i, st, () => { const e = thing(id); return e && test(Number(e[field]), op, value); }, `${id}.${field} ${op} ${value}`);
    } else if (verb === 'value') {
      const [, name, op, value] = st;
      wait(i, st, () => test(Number(V(name) ?? 0), op, value), `${name} ${op} ${value}`);
    } else if (verb === 'meet') {
      // Onto an enemy: jump when hero and enemy will meet lo..hi frames from now (the hero coming down then); dir 1
      // runs at it, -1 runs left at it, 0 waits for it to come.
      const [, id, lo = 30, hi = 48, holdFor = 20, dir = 1] = st;
      const go = dir > 0 ? [r.keys.right] : dir < 0 ? [r.keys.left] : [];
      hold(go);
      let prev = null; const from = s.n;
      while (!s.end) {
        const e = thing(id), h = hero();
        if (!e) break;
        if (!h) { stuck(i, st, `no object "${r.hero}" alive`); break; }
        const ve = prev === null ? 0 : e.x - prev; prev = e.x;
        const hv = h.vx / 60;
        const gap = (e.x + e.width / 2) - (h.x + h.width / 2);
        const rel = hv - ve, t = rel ? gap / rel : Infinity;
        if ((dir > 0 && gap < -h.width) || (dir < 0 && gap > h.width)) { stuck(i, st, `${id} is already behind the hero`); break; }
        if (h.grounded && t >= lo && t <= hi) {
          jump(holdFor);
          for (let k = 0; k < 90 && frame(); k++) if (!thing(id) || (k > 4 && hero()?.grounded)) break;
          hold([]);
          break;
        }
        if (s.n - from > r.limit) { stuck(i, st, `never in reach of ${id}`); break; }
        if (!frame()) break;
      }
    } else if (verb === 'over') {
      // Over a moving hazard: run right and jump when the hero's front reaches it lo..hi frames from now.
      const [, id, lo = 6, hi = 14, holdFor = 30] = st;
      hold([r.keys.right]);
      let prev = null; const from = s.n;
      while (!s.end) {
        const e = thing(id), h = hero();
        if (!e || !h) break;
        const ve = prev === null ? 0 : e.x - prev; prev = e.x;
        const gap = e.x - (h.x + h.width), rel = h.vx / 60 - ve, t = rel > 0 ? gap / rel : Infinity;
        if (gap + e.width + h.width < 0) break;
        if (h.grounded && t >= lo && t <= hi) { jump(holdFor); frame(); break; }
        if (s.n - from > r.limit) { stuck(i, st, `never in reach of ${id}`); break; }
        if (!frame()) break;
      }
    } else if (verb === 'tap') {
      dispatch(g, { type: 'tap', x: st[1], y: st[2], frame: s.n }, s.fingers, s.keys);
      frame();
    } else if (verb === 'key') {
      key(st[1], true);
      for (let k = 0; k < (st[2] ?? 1) && frame(); k++);
      key(st[1], false);
    }
  }
  // Out of steps: keep the last keys a little, in case the goal is a few steps on.
  if (!s.end) { const from = s.n; while (frame() && s.n - from < 120); }
  if (!s.end) s.end = { result: 'stuck', why: 'the steps ran out before the goal' };
  const h = hero();
  return { ...s.end, frames: s.n, hero: h ? { x: Math.round(h.x), y: Math.round(h.y) } : null, scene: g.scene.name, events: s.events, values: Object.fromEntries([...g.variables].filter(([, v]) => typeof v === 'number')) };
}

export async function route(project, input = {}, { pictures = null, browser = null } = {}) {
  const { route: r, wrong } = normalizeRoute(input);
  if (wrong.length) return { status: 'invalid', wrong, text: 'The route has mistakes:\n- ' + wrong.join('\n- ') };
  const game = structuredClone(project);
  if (r.scene) {
    const sc = game.scenes.find((s) => s.id === r.scene || s.name === r.scene);
    if (!sc) return { status: 'invalid', wrong: [`scene: no scene "${r.scene}"`], text: `No scene "${r.scene}". Scenes: ${game.scenes.map((s) => s.id).join(', ')}.` };
    game.startScene = sc.id;
  }
  const start = game.scenes.find((s) => s.id === game.startScene);
  if (!start.objects.some((o) => o.id === r.hero)) return { status: 'invalid', wrong: [`hero: no object "${r.hero}" in scene ${start.id}`], text: `No object "${r.hero}" in scene "${start.id}" (where the route starts). Give the hero's id, and "scene" if the route starts elsewhere.` };
  for (const [name, value] of Object.entries(r.set)) { const v = game.variables.find((x) => x.name === name); if (v) v.initial = value; else return { status: 'invalid', wrong: [`set: no value "${name}"`], text: `set: the game has no value "${name}".` }; }
  const own = !browser;
  const b = browser ?? await launch();
  const started = Date.now();
  let page = null;
  try {
    const opened = await openPage(b, pathToFileURL(resolve(root, 'dist/index.html')).href, { project: game, viewport: r.viewport ?? undefined, fill: true, freshStorage: true, manual: true, watermark: false, playOptions: { seed: r.seed, noTutorials: true, ...(Object.keys(r.set).length ? { startValues: r.set } : {}) } });
    page = opened.page;
    const errors = opened.errors;
    await page.waitForFunction(() => window.__game && window.__bazisazReplay, { timeout: 60000 });
    const out = await page.evaluate(runRoute, r);
    if (pictures) { mkdirSync(pictures, { recursive: true }); await page.evaluate(() => { window.__game.app.render(); window.__game.app.render(); }); await page.screenshot({ path: resolve(pictures, 'end.png') }); }
    const t = (f) => `${(f / 60).toFixed(1)} s`;
    const watched = r.watch.map((w) => `${w} ${out.values[w]}`).join(', ');
    const text = [
      `${out.result === 'won' ? 'Won' : out.result === 'lost' ? 'Lost' : out.result === 'time' ? 'Out of time' : 'Stuck'} at frame ${out.frames} (${t(out.frames)} of game time), in scene ${out.scene}: ${out.why}.${out.hero ? ` The hero at x ${out.hero.x}, y ${out.hero.y}.` : ''}${watched ? ` ${watched}.` : ''}`,
      ...out.events.slice(0, 40).map((e) => e.sentBack ? `  frame ${e.frame}: sent back from x ${e.from} to ${e.to}` : `  frame ${e.frame}: ${e.value} ${e.from} → ${e.to}${e.x !== null ? ` (hero at x ${e.x})` : ''}`),
      out.events.length > 40 ? `  … and ${out.events.length - 40} more changes` : null,
      errors.length ? `Errors: ${errors.slice(0, 3).join(' | ')}` : null,
    ].filter(Boolean).join('\n');
    return { status: 'ok', ...out, result: errors.length ? 'error' : out.result, errors, wallSeconds: Math.round((Date.now() - started) / 1000), text };
  } finally {
    // A shared browser (the MCP engine's, a test's) keeps running: its page must not be left open, or memory runs out.
    await page?.close().catch(() => {});
    if (own) await b.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [file, routeFile] = process.argv.slice(2);
  const r = await route(JSON.parse(readFileSync(resolve(file), 'utf8')), JSON.parse(readFileSync(resolve(routeFile), 'utf8')));
  console.log(r.text);
  process.exit(r.status === 'ok' && r.result === 'won' ? 0 : 1);
}
