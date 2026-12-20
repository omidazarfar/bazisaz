// solve: the fewest moves of a puzzle, found by playing the game itself (gaps 1-2 of the Stone Temple trial).
//
// A breadth-first search over the positions a room can reach, in one browser page: each position is the game's own
// state (Game.takeSnapshot: values, text values, lists, and the objects of the plan's groups), put back in a moment
// (Game.restoreSnapshot) before each move is tried. So the rules are the game's, not a second copy of them, and equal
// positions reached by different paths are searched once. Every answer is then played again from a fresh start, move
// after move with nothing put back, and must win after exactly that many moves.
//
//   node scripts/game.mjs solve game.json plan.json [--set room=3] [--seconds 300] [--json]
//
// Plan (format bazisaz-solve/1): see docs/agents/solve.md.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch, openPage, root } from './lib.mjs';

const KEYS = ['format', 'scene', 'set', 'settle', 'moves', 'groups', 'ignore', 'key', 'goal', 'fail', 'frames', 'still', 'maxStates', 'seconds', 'deadEnds', 'viewport'];

/** A plan with defaults, and plain-word mistakes. */
export function normalizePlan(input = {}) {
  const wrong = [];
  for (const k of Object.keys(input)) if (!KEYS.includes(k)) wrong.push(`unknown field "${k}" (known: ${KEYS.join(', ')}).`);
  const moves = Array.isArray(input.moves) ? input.moves : [];
  if (!moves.length) wrong.push('moves: give the moves a player can make, e.g. [{"name":"U","swipe":"up"},{"name":"D","swipe":"down"},{"name":"L","swipe":"left"},{"name":"R","swipe":"right"}].');
  for (const [i, m] of moves.entries()) {
    const kinds = ['swipe', 'key', 'tap'].filter((k) => m?.[k] !== undefined);
    if (kinds.length !== 1) wrong.push(`moves[${i}] needs exactly one of "swipe" (up/down/left/right), "key" (a key code such as "ArrowUp") or "tap" ({"id": …} or {"x": …, "y": …}).`);
    if (m?.swipe !== undefined && !['up', 'down', 'left', 'right'].includes(m.swipe)) wrong.push(`moves[${i}].swipe must be up, down, left or right.`);
    if (m && typeof m.name !== 'string') m.name = m.swipe ?? m.key ?? (m.tap?.id ?? `move${i + 1}`);
  }
  const goal = input.goal;
  const condition = (c, what) => {
    if (!c || typeof c !== 'object' || (!c.scene && !c.variable)) wrong.push(`${what} needs "scene" (the game goes to it) or "variable" with "op" and "value", e.g. {"variable":"won","op":"==","value":1}.`);
  };
  condition(goal, 'goal');
  if (input.fail !== undefined) condition(input.fail, 'fail');
  const plan = {
    scene: input.scene ?? null,
    set: input.set ?? {},
    settle: Number(input.settle ?? 30),
    moves,
    groups: input.groups ?? [],
    ignore: input.ignore ?? [],
    key: input.key ?? null,
    goal,
    fail: input.fail ?? null,
    frames: Number(input.frames ?? 60),
    still: Number(input.still ?? 2),
    maxStates: Number(input.maxStates ?? 100000),
    seconds: Number(input.seconds ?? 300),
    deadEnds: input.deadEnds !== false,
    viewport: input.viewport ?? { width: 390, height: 844 },
  };
  if (!(plan.frames >= 1 && plan.frames <= 600)) wrong.push('frames must be 1 to 600 (the most frames one move may take to settle).');
  if (!(plan.maxStates >= 1 && plan.maxStates <= 2000000)) wrong.push('maxStates must be 1 to 2000000.');
  return { plan, wrong };
}

// ---- In the page ---------------------------------------------------------------------------------------------------
/* eslint-disable no-undef */
function pageSide() {
  const g = window.__game;
  const R = window.__bazisazReplay;
  const S = (window.__solve = {});
  const fingers = new Map(), keys = new Set();
  const test = (v, op, x) => op === '==' ? v === x : op === '!=' ? v !== x : op === '>=' ? v >= x : op === '<=' ? v <= x : op === '>' ? v > x : v < x;
  const holds = (c) => c && ((c.scene && (g.scene.id === c.scene || g.scene.name === c.scene)) || (c.variable && test(g.variables.get(c.variable) ?? g.textVariables.get(c.variable), c.op, c.value)));
  const step = (n = 1) => { for (let i = 0; i < n; i++) g.stepManualFrame(1 / 60); };
  // The position's key: the values that make it (all but the ignored and clocks, or only `key`), lists, group objects.
  let keyNames = [], listNames = [];
  const partsOf = () => {
    const parts = [g.scene.id];
    for (const k of keyNames) parts.push(g.variables.has(k) ? g.variables.get(k) : g.textVariables.get(k));
    for (const k of listNames) parts.push((g.lists.get(k) ?? []).join(','));
    if (S.plan.groups.length) for (const e of g.entities) if (e.alive && S.plan.groups.some((t) => e.def.tags.includes(t))) parts.push(`${e.def.id}:${Math.round(e.x)}:${Math.round(e.y)}:${e.visible ? 1 : 0}`);
    return parts;
  };
  const keyOf = () => partsOf().join('|');
  // Which part of a position keeps equal positions apart: a moves counter, a clock or a history list left in the key
  // makes every path a new position (the search never merges them). Over the first new positions, each part is left
  // out in turn (by sums of the parts' hashes): a part whose leaving out merges many positions is named.
  const sample = [];
  const hash = (text) => { let h1 = 0x9e3779b9, h2 = 0x85ebca6b; for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } return [(h1 ^ (h1 >>> 16)) >>> 0, (h2 ^ (h2 >>> 13)) >>> 0]; };
  const watch = () => {
    if (sample.length >= 3000) return;
    sample.push(partsOf().map((x, j) => { const [a, b] = hash(`${j}\u0001${x}`); return [a, b]; }));
  };
  const suspects = () => {
    if (sample.length < 200) return [];
    const width = sample[0].length;
    const sums = sample.map((row) => row.reduce(([s1, s2], [a, b]) => [(s1 + a) >>> 0, (s2 + b) >>> 0], [0, 0]));
    const all = new Set(sums.map(([a, b]) => `${a}:${b}`)).size;
    const names = ['scene', ...keyNames, ...listNames.map((n) => `${n} (list)`), ...Array(Math.max(0, width - 1 - keyNames.length - listNames.length)).fill('an object of the groups')];
    const out = [];
    for (let i = 1; i < width; i++) {
      const merged = new Set(sample.map((row, r) => `${(sums[r][0] - (row[i]?.[0] ?? 0)) >>> 0}:${(sums[r][1] - (row[i]?.[1] ?? 0)) >>> 0}`)).size;
      if (merged <= all * 0.6) out.push([names[i], merged]);
    }
    return out.sort((a, b) => a[1] - b[1]).map(([n]) => n).filter((n, k, list) => list.indexOf(n) === k).slice(0, 6);
  };
  // A move as a player makes it: a swipe across the middle of the screen, a key pressed and let go, a tap.
  const act = (m) => {
    if (m.swipe) {
      const cx = g.view.width / 2, cy = g.view.height / 2, d = 160;
      const [dx, dy] = { up: [0, -d], down: [0, d], left: [-d, 0], right: [d, 0] }[m.swipe];
      R.dispatch(g, { type: 'pointerDown', pointerId: 7, x: cx, y: cy, frame: 0 }, fingers, keys); step();
      R.dispatch(g, { type: 'pointerMove', pointerId: 7, x: cx + dx / 2, y: cy + dy / 2, frame: 0 }, fingers, keys); step();
      R.dispatch(g, { type: 'pointerUp', pointerId: 7, x: cx + dx, y: cy + dy, frame: 0 }, fingers, keys); step();
      return 3;
    }
    if (m.key) { R.dispatch(g, { type: 'keyDown', code: m.key, frame: 0 }, fingers, keys); step(); R.dispatch(g, { type: 'keyUp', code: m.key, frame: 0 }, fingers, keys); step(); return 2; }
    let x = m.tap.x, y = m.tap.y;
    if (m.tap.id) { const e = g.entities.find((o) => o.alive && o.def.id === m.tap.id); if (!e) return -1; const b = e.def.fixed ? g.boxOf(e) : g.screenBoxOf(e); x = b.x + b.width / 2; y = b.y + b.height / 2; }
    R.dispatch(g, { type: 'tap', x, y, frame: 0 }, fingers, keys); step();
    return 1;
  };
  // After a move: frames until the position has not changed for `still` frames (a slide, a fall…), at most `frames`.
  const settle = () => {
    let last = keyOf(), same = 0, used = 0;
    while (used < S.plan.frames) {
      step(); used++;
      const now = keyOf();
      if (now === last && g.waiting.length === 0) { if (++same >= S.plan.still) break; } else { same = 0; last = now; }
    }
    return { key: last, used, waiting: g.waiting.length };
  };
  // A position kept small: only what differs from the start (most values of a room never change).
  let base = null;
  const pack = (snap) => {
    const vi = [], vv = [];
    for (let i = 0; i < snap.values.length; i++) if (snap.values[i][1] !== base.values[i][1]) { vi.push(i); vv.push(snap.values[i][1]); }
    const ti = [], tv = [];
    for (let i = 0; i < snap.texts.length; i++) if (snap.texts[i][1] !== base.texts[i][1]) { ti.push(i); tv.push(snap.texts[i][1]); }
    const lists = [];
    for (let i = 0; i < snap.lists.length; i++) if (snap.lists[i][1].join('\u0001') !== base.listText[i]) lists.push([i, snap.lists[i][1]]);
    return { vi: Int32Array.from(vi), vv: Float64Array.from(vv), ti, tv, lists, objects: snap.objects };
  };
  const unpack = (p) => {
    const values = base.values.map(([k, v]) => [k, v]);
    for (let j = 0; j < p.vi.length; j++) values[p.vi[j]][1] = p.vv[j];
    const texts = base.texts.map(([k, v]) => [k, v]);
    for (let j = 0; j < p.ti.length; j++) texts[p.ti[j]][1] = p.tv[j];
    const lists = base.lists.map(([k, items]) => [k, items]);
    for (const [i, items] of p.lists) lists[i] = [lists[i][0], items];
    return { values, texts, lists, groups: S.plan.groups, objects: p.objects };
  };
  const put = (p) => {
    g.restoreSnapshot(unpack(p));
    // Nothing of another branch may go on: no glide half done, no rule waiting to finish, no finger down.
    g.tweens = [];
    g.waiting.length = 0;
    fingers.clear();
  };

  S.init = (plan) => {
    S.plan = plan;
    step(plan.settle);
    S.home = g.scene.id;
    // Clocks: values that change with no move at all are not part of a position (a timer, an animation counter).
    const before = new Map(g.variables);
    step(150);
    const clocks = [...g.variables].filter(([k, v]) => before.get(k) !== v).map(([k]) => k);
    const ignore = new Set([...plan.ignore, ...clocks]);
    const saved = new Set([...(g.project.variables ?? []), ...(g.project.textVariables ?? [])].filter((v) => v.saved).map((v) => v.name));
    keyNames = plan.key ?? [...g.variables.keys(), ...g.textVariables.keys()].filter((k) => !ignore.has(k) && !saved.has(k));
    listNames = plan.key ? plan.key.filter((k) => g.lists.has(k)) : [...g.lists.keys()].filter((k) => !ignore.has(k));
    if (plan.key) keyNames = keyNames.filter((k) => !g.lists.has(k));
    const first = g.takeSnapshot(plan.groups);
    base = { values: first.values, texts: first.texts, lists: first.lists, listText: first.lists.map(([, items]) => items.join('\u0001')) };
    S.nodes = [{ snap: pack(first), parent: -1, move: -1, depth: 0 }];
    S.keys = new Map([[keyOf(), 0]]);
    S.edges = [];
    S.queue = [0];
    S.head = 0;
    S.goals = [];
    S.fails = 0;
    S.tried = 0;
    S.frames = 0;
    S.unsettled = 0;
    S.found = holds(plan.goal) ? 0 : -1;
    return { clocks, keyValues: keyNames.length, lists: listNames.length, startKeyLength: keyOf().length, startIsGoal: S.found === 0 };
  };

  // Search for `ms` milliseconds; with deadEnds, every position (to measure them), else until the first win.
  S.run = (ms) => {
    const until = performance.now() + ms;
    const plan = S.plan;
    while (S.head < S.queue.length && performance.now() < until && S.nodes.length < plan.maxStates) {
      if (S.found >= 0 && !plan.deadEnds) break;
      const at = S.queue[S.head++];
      const node = S.nodes[at];
      for (let mi = 0; mi < plan.moves.length; mi++) {
        put(node.snap);
        S.frames += act(plan.moves[mi]);
        const r = settle();
        S.frames += r.used;
        S.tried++;
        if (r.used >= plan.frames) S.unsettled++;
        let id = S.keys.get(r.key);
        if (id === undefined) {
          id = S.nodes.length;
          // A move that leaves the scene (a win screen, a game over) ends that path: its position is not searched on.
          const away = g.scene.id !== S.home;
          const won = holds(plan.goal), lost = !won && ((plan.fail && holds(plan.fail)) || away);
          watch();
          S.nodes.push({ snap: pack(g.takeSnapshot(plan.groups)), parent: at, move: mi, depth: node.depth + 1, won, lost });
          S.keys.set(r.key, id);
          if (won) { S.goals.push(id); if (S.found < 0) S.found = id; }
          else if (lost) S.fails++;
          else S.queue.push(id);
        }
        if (id !== at && plan.deadEnds) S.edges.push(at, id);
        // Back to the room's scene (its objects are made anew: positions are values then, not objects of groups).
        if (g.scene.id !== S.home) { g.nextScene = S.home; step(3); }
        if (S.nodes.length >= plan.maxStates) break;
      }
    }
    return S.report(false);
  };

  S.report = (final) => {
    const done = S.head >= S.queue.length || (S.found >= 0 && !S.plan.deadEnds);
    const out = { positions: S.nodes.length, tried: S.tried, frames: S.frames, unsettled: S.unsettled, exhausted: S.head >= S.queue.length, limit: S.nodes.length >= S.plan.maxStates, done, wins: S.goals.length, fails: S.fails };
    if (S.found >= 0) {
      const path = [];
      for (let n = S.found; n > 0; n = S.nodes[n].parent) path.unshift(S.nodes[n].move);
      out.solution = path.map((i) => S.plan.moves[i].name);
      out.fewest = path.length;
    }
    if (final) out.suspects = suspects();
    if (final && out.exhausted && S.plan.deadEnds) {
      // Positions from which a win can still be reached: backwards from every win along the moves found.
      const back = new Map();
      for (let i = 0; i < S.edges.length; i += 2) { const to = S.edges[i + 1]; if (!back.has(to)) back.set(to, []); back.get(to).push(S.edges[i]); }
      const can = new Set(S.goals), stack = [...S.goals];
      while (stack.length) for (const from of back.get(stack.pop()) ?? []) if (!can.has(from)) { can.add(from); stack.push(from); }
      const open = S.nodes.length - S.goals.length;
      out.deadEnds = open ? Math.round(((open - (can.size - S.goals.length)) / open) * 1000) / 10 : 0;
    }
    return out;
  };

  // Playing an answer again from the start: no position put back, move after move as a player would.
  S.replay = (plan, names) => {
    S.plan = plan;
    step(plan.settle);
    const moves = names.map((n) => plan.moves.find((m) => m.name === n));
    for (let i = 0; i < moves.length; i++) {
      act(moves[i]);
      let used = 0;
      while (used < plan.frames) { step(); used++; if (g.waiting.length === 0 && used >= plan.still) break; }
      if (holds(plan.goal)) return { wonAfter: i + 1 };
    }
    return { wonAfter: null };
  };
}
/* eslint-enable no-undef */

async function openGame(browser, game, plan) {
  const project = structuredClone(game);
  if (plan.scene) {
    const s = project.scenes.find((x) => x.id === plan.scene || x.name === plan.scene);
    if (!s) throw new Error(`scene "${plan.scene}" is not in the game.`);
    project.startScene = s.id;
  }
  for (const name of Object.keys(plan.set)) if (![...project.variables, ...(project.textVariables ?? [])].some((v) => v.name === name)) throw new Error(`set: the game has no value "${name}".`);
  for (const v of project.variables) if (typeof plan.set[v.name] === 'number') v.initial = plan.set[v.name];
  const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project, viewport: plan.viewport, fill: true, freshStorage: true, manual: true, watermark: false, playOptions: { seed: 7, deterministic: true, noTutorials: true, ...(Object.keys(plan.set).length ? { startValues: plan.set } : {}) } });
  await page.waitForFunction(() => window.__game && window.__bazisazReplay, { timeout: 60000 });
  await page.evaluate(pageSide);
  return { page, errors };
}

/** Solves one room: the fewest moves, one shortest answer (played again to be sure), positions and dead ends. */
export async function solve(game, input, { browser = null, seconds = null } = {}) {
  const { plan, wrong } = normalizePlan(input);
  if (seconds) plan.seconds = seconds;
  if (wrong.length) return { status: 'invalid', wrong, text: 'The plan has mistakes:\n- ' + wrong.join('\n- ') };
  const own = !browser;
  const b = browser ?? await launch();
  const started = Date.now();
  try {
    const { page, errors } = await openGame(b, game, plan);
    const setup = await page.evaluate((p) => window.__solve.init(p), plan);
    let r;
    for (;;) {
      r = await page.evaluate((ms) => window.__solve.run(ms), 2000);
      if (r.done || r.limit || errors.length || Date.now() - started > plan.seconds * 1000) break;
    }
    r = await page.evaluate(() => window.__solve.report(true));
    await page.close();
    let check = null;
    if (r.solution) {
      const again = await openGame(b, game, plan);
      check = await again.page.evaluate((p, s) => window.__solve.replay(p, s), plan, r.solution);
      await again.page.close();
    }
    const secs = Math.round((Date.now() - started) / 100) / 10;
    const stopped = r.exhausted ? 'every position searched' : r.limit ? `stopped at maxStates (${plan.maxStates})` : `stopped after ${plan.seconds} s`;
    const lines = [
      r.solution ? `Solved: fewest moves ${r.fewest}${r.exhausted || !plan.deadEnds ? '' : ' (within the positions searched)'}: ${r.solution.join(' ')}` : setup.startIsGoal ? 'The start already wins.' : `No win found (${stopped}).`,
      `Positions: ${r.positions} (${stopped}); moves tried ${r.tried}, ${r.frames} frames, ${secs} s.`,
      r.solution ? (check?.wonAfter === r.fewest ? `Checked: played again from a fresh start, won after exactly ${r.fewest} moves.` : `NOT CONFIRMED: played again from a fresh start it ${check?.wonAfter ? `won after ${check.wonAfter} moves` : 'did not win'}. The state misses something (a value, a list or a group of objects the move changes): add it ("groups"), or a value that changes on its own to "ignore".`) : null,
      r.deadEnds !== undefined ? `Dead ends: ${r.deadEnds}% of the positions that are not wins cannot reach a win any more (a mistake there needs undo).` : null,
      setup.clocks.length ? `Not part of a position (they change with no move): ${setup.clocks.join(', ')}.` : null,
      r.suspects?.length ? `Positions that are otherwise equal differ in ${r.suspects.join(', ')}: if that is a counter, a clock or a history (moves made, an undo list), add it to "ignore" (or name the position's own values in "key"), or equal positions are never merged.` : null,
      r.unsettled ? `${r.unsettled} moves had not settled after ${plan.frames} frames: raise "frames", or a value keeps changing (add it to "ignore").` : null,
      errors.length ? `Errors: ${errors.slice(0, 3).join(' | ')}` : null,
    ].filter(Boolean);
    return { status: 'ok', ...r, checked: check?.wonAfter === r.fewest, clocks: setup.clocks, seconds: secs, errors, text: lines.join('\n') };
  } finally {
    if (own) await b.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [file, planFile] = process.argv.slice(2);
  const r = await solve(JSON.parse(readFileSync(resolve(file), 'utf8')), JSON.parse(readFileSync(resolve(planFile), 'utf8')));
  console.log(r.text);
  process.exit(r.status === 'ok' ? 0 : 1);
}
