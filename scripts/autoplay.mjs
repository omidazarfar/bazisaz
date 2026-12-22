// A ready-made player for testing a game (bazisaz-autoplay/1): it plays the real game, in the official player, with
// ordinary inputs (arrow keys and taps through the same dispatcher as replays), from a short plan of a few lines:
// what to run from, what to pick up, where to go, which button to press when, which card to choose on a paused
// screen. It says in a few lines how the run went: won or lost and when, what took the health, how the watched
// values grew. An agent writes the plan instead of writing a bot for each game.
//
//   node scripts/game.mjs autoplay <game.json> [plan.json] [--seconds 300] [--seed 7] [--skill 0.8]
//        [--set char=2,level=3] [--scene play] [--pictures folder] [--json]
//
// The plan (every field may be left out; see docs/agents/autoplay.md):
// {
//   "format": "bazisaz-autoplay/1",
//   "player": "player",                                    the group of the hero (steered with the arrow keys)
//   "avoid": [{"tag": "enemy", "radius": 240, "weight": 1}],  runs from these
//   "seek": [{"tag": "gem", "radius": 500, "weight": 0.6}],   goes to the nearest of these
//   "goal": [{"tag": "shrine", "radius": 200}],               walks towards the nearest of these when far
//   "buttons": [{"id": "sp-btn", "after": 30, "then": {"tag": "enemy", "prefer": ["boss"], "times": 3, "every": 20}}],
//   "screens": [{"ids": ["card1-box", "card2-box"], "pick": "random"}, {"ids": ["rs-btn"]}],
//   "health": "hp", "watch": ["stage", "level"], "every": 20,
//   "end": [{"scene": "over", "result": "lost"}, {"scene": "win", "result": "won"}]
// }
import { readFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { launch, openPage, root } from './lib.mjs';

const KEYS = ['format', 'player', 'avoid', 'seek', 'goal', 'buttons', 'screens', 'health', 'watch', 'every', 'end', 'seconds', 'seed', 'skill', 'scene', 'set', 'viewport', 'think'];

/** The plan with its defaults, or a list of what is wrong with it (plain sentences an agent can act on). */
export function normalizePlan(input = {}) {
  const wrong = [];
  for (const key of Object.keys(input)) if (!KEYS.includes(key)) wrong.push(`"${key}" is not a plan field. Fields: ${KEYS.join(', ')}.`);
  if (input.format !== undefined && input.format !== 'bazisaz-autoplay/1') wrong.push('"format" must be "bazisaz-autoplay/1".');
  const groups = (list, name, defaults) => {
    if (list === undefined) return defaults;
    if (!Array.isArray(list)) { wrong.push(`"${name}" must be a list.`); return []; }
    return list.map((g, i) => {
      if (!g || typeof g.tag !== 'string') wrong.push(`${name}[${i}] needs "tag": a group name.`);
      return { tag: g?.tag ?? '', radius: Number(g?.radius ?? (name === 'avoid' ? 240 : 500)), weight: Number(g?.weight ?? 1) };
    });
  };
  const plan = {
    player: input.player ?? 'player',
    avoid: groups(input.avoid, 'avoid', [{ tag: 'enemy', radius: 240, weight: 1 }]),
    seek: groups(input.seek, 'seek', []),
    goal: input.goal === undefined ? [] : groups(Array.isArray(input.goal) ? input.goal : [input.goal], 'goal', []).map((g, i) => ({ ...g, radius: Number((Array.isArray(input.goal) ? input.goal[i] : input.goal).radius ?? 200), weight: Number((Array.isArray(input.goal) ? input.goal[i] : input.goal).weight ?? 1.2) })),
    buttons: (input.buttons ?? []).map((b, i) => {
      if (!b.id && !b.tag) wrong.push(`buttons[${i}] needs "id" or "tag".`);
      const t = b.then;
      return { id: b.id ?? null, tag: b.tag ?? null, after: Number(b.after ?? 20), when: b.when ?? null, then: t ? { tag: t.tag, prefer: t.prefer ?? [], times: Number(t.times ?? 1), every: Number(t.every ?? 20), wait: Number(t.wait ?? 20), while: t.while ?? null } : null };
    }),
    screens: (input.screens ?? []).map((s, i) => {
      if (!s.ids && !s.tag) wrong.push(`screens[${i}] needs "ids" (a list) or "tag".`);
      return { ids: s.ids ?? null, tag: s.tag ?? null, pick: s.pick ?? 'first', wait: Number(s.wait ?? 30) };
    }),
    health: input.health ?? null,
    watch: input.watch ?? [],
    every: Number(input.every ?? 20),
    end: input.end ?? [],
    seconds: Number(input.seconds ?? 300),
    seed: Number(input.seed ?? 7),
    skill: Math.min(1, Math.max(0, Number(input.skill ?? 0.8))),
    scene: input.scene ?? null,
    set: input.set ?? {},
    viewport: input.viewport ?? { width: 390, height: 844 },
    think: Number(input.think ?? 6),
  };
  for (const [i, e] of plan.end.entries()) if (!e.scene && !e.variable) wrong.push(`end[${i}] needs "scene" or "variable" (with "op" and "value").`);
  return { plan, wrong };
}

/** What runs in the page: one call plays `frames` frames and returns what happened meanwhile. */
function playFrames(plan, frames) {
  const g = window.__game;
  const dispatch = window.__bazisazReplay.dispatch;
  const s = (window.__auto ??= { n: 0, keys: new Set(), fingers: new Map(), dmg: {}, events: [], taps: 0, pressed: 0, last: null, wait: null, pending: [], hp: null, pausedFor: 0, rnd: 1234567 + plan.seed, shots: [] });
  const rnd = () => { s.rnd = (s.rnd * 1103515245 + 12345) % 2147483648; return s.rnd / 2147483648; };
  const V = (k) => Number(g.variables.get(k) ?? 0);
  const test = (c) => { const a = V(c.variable), b = Number(c.value); return c.op === '>=' ? a >= b : c.op === '<=' ? a <= b : c.op === '>' ? a > b : c.op === '<' ? a < b : c.op === '!=' ? a !== b : a === b; };
  const key = (code, down) => { if (down === s.keys.has(code)) return; dispatch(g, { type: down ? 'keyDown' : 'keyUp', code, frame: s.n }, s.fingers, s.keys); };
  const box = (e) => (e.def.fixed ? g.boxOf(e) : g.screenBoxOf(e));
  // Buttons on the screen (pause, the special attack…): anything fixed that a tap rule or a control answers to.
  const buttonsOver = (target) => {
    const tapRules = g.scene.rules.filter((r) => r.when.type === 'tapObject');
    return g.entities.filter((e) => e !== target && e.alive && e.visible && e.def.fixed && (e.def.tags.some((t) => g.controlTags?.has?.(t)) || tapRules.some((r) => g.matching(r.when.target).includes(e))));
  };
  // A point inside the target that no other on-screen button covers (a person aims beside the pause button, too).
  const aim = (e) => {
    const q = box(e); const over = e.def.fixed ? [] : buttonsOver(e).map(box);
    for (const [fx, fy] of [[0.5, 0.5], [0.3, 0.5], [0.7, 0.5], [0.5, 0.3], [0.5, 0.7], [0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
      const x = q.x + q.width * fx, y = q.y + q.height * fy;
      if (x < 0 || y < 0 || x > g.view.width || y > g.view.height) continue;
      if (!over.some((b) => x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height)) return { x, y };
    }
    return null;
  };
  const tap = (e, at = aim(e)) => { if (!at) return false; dispatch(g, { type: 'tap', x: at.x, y: at.y, frame: s.n }, s.fingers, s.keys); s.taps++; return true; };
  const seen = (e) => { const q = box(e); return e.alive && e.visible && q.x + q.width > 0 && q.y + q.height > 0 && q.x < g.view.width && q.y < g.view.height; };
  const of = (sel) => g.entities.filter((e) => e.alive && e.visible && (sel.ids ? sel.ids.includes(e.def.id) : sel.id ? e.def.id === sel.id : e.def.tags.includes(sel.tag)));
  const centre = (e) => [e.x + e.width / 2, e.y + e.height / 2];
  const hero = () => g.entities.find((e) => e.alive && e.def.tags.includes(plan.player));
  // The groups a rule of this scene names while it takes the health value (subtracts it, or adds less than 0): what can
  // hurt the hero. Worked out once per scene, from the rules' own words.
  const hurtCache = new Map();
  const hurting = () => {
    if (hurtCache.has(g.scene.id)) return hurtCache.get(g.scene.id);
    const found = new Set();
    const takes = (a) => a && typeof a === 'object' && a.type === 'setVariable' && a.name === plan.health && (a.op === 'subtract' || (a.op === 'add' && typeof a.amount === 'number' && a.amount < 0));
    const deep = (x, test) => Array.isArray(x) ? x.some((y) => deep(y, test)) : x && typeof x === 'object' ? test(x) || Object.values(x).some((y) => deep(y, test)) : false;
    const names = (x) => { if (Array.isArray(x)) x.forEach(names); else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { if ((k === 'tag' || k === 'touching' || k === 'tagged') && typeof v === 'string') found.add(v); else names(v); } };
    const walk = (r, inherited) => {
      const own = [inherited, r.when, r.condition, r.also];
      if (deep(r.then ?? [], takes) || deep(r.otherwise ?? [], takes)) names(own);
      for (const sub of r.sub ?? []) walk(sub, own);
    };
    for (const r of g.scene.rules) walk(r, null);
    found.delete(plan.player);
    hurtCache.set(g.scene.id, found);
    return found;
  };
  const fold = (r) => 0.5 + 0.5 * plan.skill;
  const out = { end: null, shots: [] };

  const think = () => {
    const scene = g.scene;
    for (const e of plan.end) if ((e.scene && (scene.id === e.scene || scene.name === e.scene)) || (e.variable && test(e))) return { result: e.result ?? 'ended', why: e.scene ? `scene ${e.scene}` : `${e.variable} ${e.op} ${e.value}` };
    // A paused screen (cards, pause menu) or a scene with no hero (title, hero choice, game over with RETRY): the
    // plan's "screens" answer it.
    if (g.paused || !hero()) {
      for (const k of [...s.keys]) key(k, false);
      s.pausedFor += plan.think;
      for (const sc of plan.screens) {
        const found = of(sc);
        if (!found.length) continue;
        if (s.pausedFor < sc.wait) return null;
        const pick = sc.pick === 'random' ? found[Math.floor(rnd() * found.length)] : found[0];
        tap(pick);
        s.events.push({ t: +(s.n / 60).toFixed(1), tapped: pick.def.id });
        s.pausedFor = -plan.think * 2;
        return null;
      }
      if (s.pausedFor > 600) return { result: 'stuck', why: `${g.paused ? 'a paused screen' : 'a scene with no hero'} for 10 s with nothing the plan can tap (scene ${scene.id})` };
      return null;
    }
    s.pausedFor = 0;
    const h = hero();
    const [hx, hy] = centre(h);
    let fx = 0, fy = 0;
    for (const a of plan.avoid) {
      const R = a.radius * fold();
      for (const e of g.tagged(a.tag)) {
        if (!e.alive || !e.visible || e === h) continue;
        const [ex, ey] = centre(e); const dx = ex - hx, dy = ey - hy, d = Math.hypot(dx, dy) || 1;
        if (d < R) { const w = ((R - d) / R) * a.weight * 2.4; fx -= (dx / d) * w; fy -= (dy / d) * w; }
      }
    }
    const pull = (group, far) => {
      let best = null, bd = Infinity;
      for (const e of g.tagged(group.tag)) { if (!e.alive || !e.visible || e === h) continue; const [ex, ey] = centre(e); const d = Math.hypot(ex - hx, ey - hy); if (d < bd) [best, bd] = [[ex - hx, ey - hy], d]; }
      if (!best || (far ? bd <= group.radius : bd > group.radius)) return;
      fx += (best[0] / (bd || 1)) * group.weight; fy += (best[1] / (bd || 1)) * group.weight;
    };
    for (const sk of plan.seek) pull(sk, false);
    for (const go of plan.goal) pull(go, true);
    const k = 0.18;
    key('ArrowLeft', fx < -k); key('ArrowRight', fx > k); key('ArrowUp', fy < -k); key('ArrowDown', fy > k);
    // Buttons: pressed a little after they show (sooner by a more skilled player), then the targets they ask for.
    for (const [i, b] of plan.buttons.entries()) {
      const btn = of(b).find(seen);
      if (!btn || (b.when && !test(b.when)) || s.pending.length) { if (s.wait?.i === i && !btn) s.wait = null; continue; }
      if (!s.wait || s.wait.i !== i) { s.wait = { i, at: s.n + Math.round(b.after * (1.5 - plan.skill)) }; continue; }
      if (s.n < s.wait.at) continue;
      tap(btn); s.pressed++; s.wait = null;
      s.events.push({ t: +(s.n / 60).toFixed(1), pressed: btn.def.id });
      if (b.then) for (let t = 0; t < b.then.times; t++) s.pending.push({ at: s.n + b.then.wait + t * b.then.every, then: b.then });
      break;
    }
    return null;
  };

  const targets = () => {
    if (!s.pending.length || s.n < s.pending[0].at) return;
    const { then } = s.pending.shift();
    if (then.while && !test(then.while)) { s.pending = []; return; }
    const h = hero();
    const [hx, hy] = h ? centre(h) : [0, 0];
    const score = (e) => { const p = then.prefer.findIndex((t) => e.def.tags.includes(t)); const [ex, ey] = centre(e); return (p < 0 ? 0 : (then.prefer.length - p) * 10000) - Math.hypot(ex - hx, ey - hy) - (s.last === e ? 50000 : 0); };
    const list = g.tagged(then.tag).filter((e) => e.alive && seen(e)).sort((a, b) => score(b) - score(a));
    // The best target that can be tapped without touching a button on the screen.
    for (const e of list) { const at = aim(e); if (at) { s.last = e; tap(e, at); return; } }
    if (list.length) s.covered = (s.covered ?? 0) + 1;
  };

  for (let i = 0; i < frames; i++) {
    if (s.n % plan.think === 0) { const end = think(); if (end) { out.end = end; break; } }
    targets();
    const before = plan.health ? V(plan.health) : null;
    g.stepManualFrame(1 / 60);
    s.n++;
    if (plan.health) {
      const now = V(plan.health);
      if (before !== null && now < before && g.scene) {
        // What took it: what touches the hero now or was destroyed touching it this frame, and only a thing that can
        // hurt: of a group the plan runs from, or of a group some rule of this scene names while it takes this health
        // (so the hero's own caltrops, or its see-through copy, are never blamed). By that group; else "other" (a
        // rule on a timer, poison, a blast with nothing left on the hero).
        const h = hero(); let cause = 'other';
        if (h) {
          const hurts = hurting();
          const hb = { x: h.x - 12, y: h.y - 12, w: h.width + 24, h: h.height + 24 };
          const touches = (e) => e !== h && e.x < hb.x + hb.w && e.x + e.width > hb.x && e.y < hb.y + hb.h && e.y + e.height > hb.y;
          const avoided = (e) => plan.avoid.find((a) => e.def.tags.includes(a.tag))?.tag;
          const harmful = (e) => e.def.tags.find((t) => t !== plan.player && hurts.has(t));
          const near = [...g.entities.filter((e) => e.alive && touches(e)), ...(g.gone ?? []).filter(touches)].filter((e) => !e.def.fixed && e.visible !== false);
          const pick = near.find(avoided) ?? near.find(harmful);
          if (pick) cause = avoided(pick) ?? harmful(pick);
        }
        const where = g.scene.name || g.scene.id;
        s.dmg[where] ??= {}; s.dmg[where][cause] = Math.round(((s.dmg[where][cause] ?? 0) + (before - now)) * 10) / 10;
      }
    }
    if (s.n % Math.round(plan.every * 60) === 0) {
      const row = { t: +(s.n / 60).toFixed(0), scene: g.scene.name || g.scene.id };
      for (const w of plan.watch) row[w] = Math.round(V(w) * 100) / 100;
      s.events.push(row);
      out.shots.push(`${String(Math.round(s.n / 60)).padStart(4, '0')}`);
    }
  }
  out.frames = s.n;
  out.scene = g.scene.name || g.scene.id;
  return out;
}

/** Plays a game with a plan. `project` is the game (an object); returns the result and a few lines saying it. */
export async function autoplay(project, input = {}, { pictures = null, browser = null } = {}) {
  const { plan, wrong } = normalizePlan(input);
  if (wrong.length) return { status: 'invalid', wrong, text: 'The plan has mistakes:\n- ' + wrong.join('\n- ') };
  const game = structuredClone(project);
  if (plan.scene) game.startScene = game.scenes.find((s) => s.id === plan.scene || s.name === plan.scene)?.id ?? plan.scene;
  for (const [name, value] of Object.entries(plan.set)) { const v = game.variables.find((x) => x.name === name); if (v) v.initial = value; else return { status: 'invalid', wrong: [`set: the game has no value "${name}".`], text: `set: the game has no value "${name}".` }; }
  const own = !browser;
  const b = browser ?? await launch();
  const started = Date.now();
  let opened = null;
  try {
    opened = await openPage(b, pathToFileURL(resolve(root, 'dist/index.html')).href, { project: game, viewport: plan.viewport, fill: true, freshStorage: true, manual: true, watermark: false, playOptions: { seed: plan.seed, ...(Object.keys(plan.set).length ? { startValues: plan.set } : {}) } });
    const { page, errors } = opened;
    await page.waitForFunction(() => window.__game && window.__bazisazReplay, { timeout: 60000 });
    if (pictures) mkdirSync(pictures, { recursive: true });
    const total = Math.round(plan.seconds * 60);
    let done = 0, end = null, scene = null;
    while (done < total && !end) {
      const r = await page.evaluate(playFrames, plan, Math.min(pictures ? Math.round(plan.every * 60) - (done % Math.round(plan.every * 60)) : 600, total - done));
      if (pictures) await page.evaluate(() => { window.__game.app.render(); window.__game.app.render(); });
      done = r.frames; end = r.end; scene = r.scene;
      if (pictures) for (const name of r.shots) await page.screenshot({ path: resolve(pictures, `${name}.png`) });
      // (Pictures are of the moment each slice ends: the page draws when asked, in manual stepping.)
      if (errors.length) break;
    }
    const state = await page.evaluate(() => { const s = window.__auto, g = window.__game; return { dmg: s.dmg, events: s.events, taps: s.taps, pressed: s.pressed, covered: s.covered ?? 0, kept: g.startValuesKept, values: Object.fromEntries([...g.variables, ...g.textVariables]) }; });
    if (pictures) { await page.evaluate(() => { window.__game.app.render(); window.__game.app.render(); }); await page.screenshot({ path: resolve(pictures, 'end.png') }); }
    const seconds = Math.round(done / 60);
    const result = errors.length ? 'error' : end ? end.result : 'time';
    const mmss = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    const lost = Object.entries(state.dmg).map(([s, d]) => `${s}: ` + Object.entries(d).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')).join('; ');
    const text = [
      `${result === 'time' ? 'Still playing after' : result === 'error' ? 'Page error after' : `${result[0].toUpperCase() + result.slice(1)} at`} ${mmss}${end ? ` (${end.why})` : ''}, in scene ${scene}.`,
      plan.health ? `Health lost: ${lost || 'none'}.` : null,
      state.pressed ? `Buttons pressed ${state.pressed} times.` : null,
      state.covered ? `${state.covered} target taps skipped: every target was under a button on the screen.` : null,
      state.kept?.length ? `The first scene's start rules changed ${state.kept.map(([n, v]) => `${n} (to ${JSON.stringify(v)})`).join(', ')}; your start values were put back after them.` : null,
      ...state.events.filter((e) => e.scene).map((e) => `  ${Math.floor(e.t / 60)}:${String(e.t % 60).padStart(2, '0')} ${e.scene}` + plan.watch.map((w) => ` ${w} ${e[w]}`).join('')),
      errors.length ? `Errors: ${errors.slice(0, 3).join(' | ')}` : null,
    ].filter(Boolean).join('\n');
    return { status: 'ok', result, seconds, scene, end, damage: state.dmg, events: state.events, taps: state.taps, pressed: state.pressed, kept: state.kept ?? [], values: state.values, errors, wallSeconds: Math.round((Date.now() - started) / 1000), text };
  } finally {
    // A shared browser (the MCP engine's) keeps running: close the page, or every run leaves one open.
    await opened?.page.close().catch(() => {});
    if (own) await b.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [file, planFile] = process.argv.slice(2);
  const project = JSON.parse(readFileSync(resolve(file), 'utf8'));
  const r = await autoplay(project, planFile ? JSON.parse(readFileSync(resolve(planFile), 'utf8')) : {});
  console.log(r.text);
  process.exit(r.status === 'ok' ? 0 : 1);
}
