// Gaps a fresh agent met while making a side-view platformer from nothing (docs/trials/2026-12-21-star-hopper), closed:
//  1. the route player (route.mjs, MCP play_route): a side-view level played by a route of steps, fast, in the page;
//  2. openScreen pauses the game when "pause" is left out, as documented;
//  3. setBehavior on a patrol's speed: it goes on from where it is instead of jumping;
//  4. the catalogue shows a tile map's kinds (TileKind) and how a checkpoint catches a jump; the lives recipe keeps
//     hurting a hero who stays in danger (touch phase "stay");
//  5. the art library says which packs have interface pieces and named sounds, and lists a pack's sounds.
// Run `npm run build` first.   node scripts/agent-gaps-6.smoke.mjs
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { launch, openPage, root } from './lib.mjs';
import { route, normalizeRoute } from './route.mjs';
import { findArt, pack } from './art-library.mjs';

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const read = (p) => readFileSync(resolve(root, p), 'utf8');
const thing = (id, x, y, w, h, more = {}) => ({ id, name: id, x, y, width: w, height: h, visual: { kind: 'rect', color: '#447744' }, tags: [], visible: true, behaviors: [], ...more });
const C = (name, op, value) => ({ name, op, value });
const set = (name, op, amount) => ({ type: 'setVariable', name, op, amount });
const shell = (scene, vars) => ({
  formatVersion: 3, meta: { name: 'Gaps6', orientation: 'portrait', width: 720, height: 1280, background: '#223344' },
  app: { appId: 'com.example.gaps6', versionCode: 1, versionName: '1.0', icon: null },
  ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
  sound: false, assets: {}, startScene: scene.id, variables: Object.entries(vars).map(([name, initial]) => ({ name, initial, saved: false })), textVariables: [], lists: [], scenes: [scene],
});

const star = JSON.parse(read('examples/base-games/star-hopper/game.json'));
const r11 = JSON.parse(read('examples/base-games/star-hopper/build/routes/1-1.json'));
const browser = await launch();
try {
  // 1. The route player.
  const won = await route(star, r11, { browser });
  check('route: Star Hopper 1-1 won by its route, every star, no heart lost, in seconds', won.status === 'ok' && won.result === 'won' && won.values.sn === 3 && won.values.hp === 3 && won.wallSeconds < 60, won.text?.slice(0, 400));
  check('route: it lists the watched values as they change (the coins, where)', won.events.filter((e) => e.value === 'coins').length >= 10 && /coins 0 → 1 \(hero at x \d+\)/.test(won.text));
  const careless = await route(star, { hero: 'l1-hero', scene: 'l1', goal: { variable: 'won', op: '==', value: 1 }, steps: [['right', 99999]] }, { browser });
  check('route: holding right only gets stuck at the first wall, and says where', careless.result === 'stuck' && /the hero stopped at x \d+/.test(careless.text), careless.text);
  const hopper = await route(star, { hero: 'l2-hero', scene: 'l2', goal: { variable: 'won', op: '==', value: 1 }, fail: { variable: 'won', op: '==', value: 2 }, stopWhenSentBack: false, watch: ['hp'], steps: [['right', 0], ...Array.from({ length: 60 }, () => [['jump', 8], ['wait', 36]]).flat()], seconds: 60 }, { browser });
  check('route: a careless hopper (right held, jumping every 0.73 s) loses 1-2, and its lost hearts are listed', hopper.status === 'ok' && hopper.result === 'lost' && /hp 3 → 2 \(hero at x \d+\)/.test(hopper.text), hopper.text);
  const bad = normalizeRoute({ hero: 'h', goal: { variable: 'won' }, steps: [['run', 5], ['jump', 'high'], ['until', 'saw', 'x', '=>', 3]] });
  check('route: a wrong route is refused with every mistake named', bad.wrong.length === 3 && bad.wrong.some((w) => w.includes('a step is a list starting with one of')) && bad.wrong.some((w) => w.includes('must be a number')) && bad.wrong.some((w) => w.includes('one of == !=')), JSON.stringify(bad.wrong));
  const nohero = await route(star, { hero: 'nobody', scene: 'l1', goal: { variable: 'won', op: '==', value: 1 }, steps: [['wait', 1]] }, { browser });
  check('route: a hero that is not in the starting scene is refused', nohero.status === 'invalid' && nohero.text.includes('No object "nobody" in scene "l1"'), nohero.text);

  // 2 and 3. A screen opened without "pause", and a patrol whose speed changes.
  const scene = { id: 'play', name: 'play', width: 720, height: 1280, background: null, music: null, gravity: 0, prefabs: [], objects: [
    thing('guard', 100, 300, 40, 40, { behaviors: [{ type: 'patrol', axis: 'x', distance: 400, speed: 100 }] }),
    thing('menu-bg', 100, 600, 300, 200, { screen: 'menu' }),
  ], rules: [
    { id: 'open', when: { type: 'every', seconds: 0.05 }, condition: C('open', '==', 1), then: [set('open', 'set', 0), { type: 'openScreen', screen: 'menu' }] },
    { id: 'close', when: { type: 'every', seconds: 0.05 }, condition: C('close', '==', 1), then: [set('close', 'set', 0), { type: 'closeScreen', screen: 'menu' }] },
    { id: 'fast', when: { type: 'every', seconds: 0.05 }, condition: C('fast', '==', 1), then: [set('fast', 'set', 0), { type: 'setBehavior', target: { by: 'id', id: 'guard' }, behavior: 'patrol', setting: 'speed', op: 'set', amount: 300 }] },
  ] };
  const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project: shell(scene, { open: 0, close: 0, fast: 0 }), viewport: { width: 360, height: 640 }, manual: true, freshStorage: true, watermark: false });
  await page.waitForFunction(() => window.__game);
  const run = (frames, values = {}, close = false) => page.evaluate(({ frames, values, close }) => {
    const g = window.__game;
    // (While the screen pauses the game its timed rules wait too, so the test closes it as a button would.)
    if (close) g.closeScreen('menu');
    for (const [k, v] of Object.entries(values)) g.variables.set(k, v);
    const xs = [];
    for (let i = 0; i < frames; i++) { g.stepManualFrame(1 / 60); xs.push(g.entities.find((e) => e.def.id === 'guard').x); }
    return { xs, paused: g.paused };
  }, { frames, values, close });
  await run(30);
  const opened = await run(60, { open: 1 });
  check('openScreen with "pause" left out pauses the game behind it', opened.paused && opened.xs.at(-1) === opened.xs[10], JSON.stringify({ paused: opened.paused, a: opened.xs[10], b: opened.xs.at(-1) }));
  const closed = await run(30, {}, true);
  check('closing it lets the game go on', !closed.paused && closed.xs.at(-1) > closed.xs[5], JSON.stringify(closed.xs.slice(-3)));
  const before = await run(5);
  const after = await run(20, { fast: 1 });
  const steps = [before.xs.at(-1), ...after.xs].map((x, i, a) => i ? Math.abs(x - a[i - 1]) : 0).slice(1);
  check('setBehavior on a patrol\'s speed: no jump, and three times as fast after', Math.max(...steps) <= 300 / 60 + 0.01 && Math.abs(after.xs.at(-1) - after.xs.at(-2) - 5) < 0.01, JSON.stringify(steps.map((x) => +x.toFixed(2))));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await page.close();
} finally {
  await browser.close();
}

// 4. The catalogue and the recipes.
const cat = read('docs/agents/catalogue.md');
check('catalogue: the tile map\'s kinds are shown (TileKind, autotile order, what is solid)', /\*\*TileKind\*\*: What one character of a tile map paints/.test(cat) && cat.includes('top 1 + right 2 +') && cat.includes("matched against the body's `solidTag`"));
check('catalogue: a checkpoint is caught by a zone as tall as the level', cat.includes('an invisible zone as tall as the') && cat.includes('level at the flag'));
check('catalogue: openScreen pauses when "pause" is left out', cat.includes('With `pause` (true when left out)'));
const lives = JSON.parse(read('docs/agents/recipes.json')).recipes.find((x) => x.id === 'lives-and-game-over');
check('the lives recipe hurts with touch phase "stay" every 0.25 s, and says why', JSON.stringify(lives.calls).includes('"phase":"stay","every":0.25') && lives.how.some((h) => h.includes('A plain touch fires only when contact starts')));
check('the platformer guide: double jump on phones, tiles, staying hazards, tall checkpoints, the route player', ['maxJumps` 2', 'TileKind', 'phase "stay"', 'as tall as the level', 'read_guide `route`'].every((x) => read('docs/agents/genres/platformer.md').includes(x)));

// 5. The art library.
const redux = pack('kenney-platformer-redux');
check('art library: a pack says its interface pieces and sounds', /no buttons or panels/.test(redux.ui) && redux.sounds === 'none' && /named/.test(pack('ninja-adventure').sounds));
const sounds = findArt('', { pack: 'rpg-battle-system', kind: 'sound', limit: 100 });
check('art library: no words lists every sound of a pack', sounds.total === pack('rpg-battle-system').counts.sounds && sounds.files.every((f) => f.kind === 'sound'));

// The MCP tool.
const transport = new StdioClientTransport({ command: process.execPath, args: [resolve(root, 'server/mcp.mjs'), '--games', resolve(root, 'examples/base-games/star-hopper')], env: process.env, stderr: 'pipe' });
const client = new Client({ name: 'gaps6', version: '1.0.0' });
await client.connect(transport);
try {
  const call = async (name, args) => { const r = await client.callTool({ name, arguments: args }, undefined, { timeout: 300000 }); return { ok: !r.isError, text: r.content.map((c) => c.text).join('\n') }; };
  const opened = await call('open_game', { name: 'game' });
  check('MCP: open the base game', opened.ok, opened.text.slice(0, 200));
  const played = await call('play_route', { route: r11 });
  check('MCP play_route: 1-1 won by its route', played.ok && played.text.startsWith('Won at frame'), played.text.slice(0, 300));
  const wrong = await call('play_route', { route: { hero: 'l1-hero', goal: { variable: 'won' }, steps: [['fly', 3]] } });
  check('MCP play_route: a wrong route is refused', !wrong.ok && wrong.text.includes('The route has mistakes'), wrong.text);
  const sounds2 = await call('find_art', { pack: 'kenney-space-shooter', kind: 'sound' });
  check('MCP find_art: a pack\'s sounds without words', sounds2.ok && sounds2.text.includes('sfx_laser1.ogg'), sounds2.text.slice(0, 200));
} finally {
  await client.close().catch(() => {});
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
