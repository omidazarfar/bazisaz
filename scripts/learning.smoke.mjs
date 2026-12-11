// The learning material for AI agents (Phase 4 of the agent plan): "start here", the quality bar and the recipes,
// served by the MCP server as resources, prompts and read_guide. Every recipe is built exactly as written, with the
// MCP tools on a blank game, then checked and played, and what its test expects must happen. Needs `npm run build`.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { check, finish, root, shots } from './lib.mjs';
import { fill, recipeBook, recipesMarkdown } from '../server/learning.mjs';

const book = recipeBook();
let now = '';
try {
  now = readFileSync(resolve(root, 'docs/agents/recipes.md'), 'utf8').replace(/\r\n/g, '\n');
} catch {}
check('docs/agents/recipes.md is up to date with recipes.json (else run `npm run learning`)', now === recipesMarkdown(book));
check(`at least 15 recipes (${book.recipes.length})`, book.recipes.length >= 15);
const SOURCES = /Pulse Harbor|Petal Afterglow|Firefly Post|Sky Quest|Dungeon Escape|Star Raiders|Gem Crush|Rock Smash|Rescue Relay|Tower Climb|Brick Blitz|Rooftop Run|Sky Hopper|Night Survivors|BLINKSTRIKE|Spark Courier|genre game/;
const lacking = book.recipes.filter((r) => !r.id || !r.title || !r.use || !SOURCES.test(r.learnedFrom ?? '') || !r.how?.length || !r.calls?.length || !r.test?.expect?.length);
check('every recipe says what it is for, which game it was learned from, how it works, its calls and its test', lacking.length === 0, lacking.map((r) => r.id).join(', '));
check('recipe ids are unique', new Set(book.recipes.map((r) => r.id)).size === book.recipes.length);
const WANTED = ['platform-player', 'top-down-player', 'collectible-score', 'lives-and-game-over', 'chasing-enemy', 'shooting', 'levels', 'start-screen', 'game-over-screen', 'pause-menu', 'dialogue', 'key-and-door', 'timer', 'boss', 'shop-and-saving', 'level-up-choice', 'functions-and-groups',
  // Milestone 2, C: onboarding and sequences.
  'first-run-movement', 'tap-to-attack', 'collect-and-unlock', 'contextual-ability', 'gameplay-sequence', 'boss-intro', 'skip-and-replay'];
check('the recipes cover movement, enemies, score, lives, levels, menus, pause, shop and saving, dialogue, timer, boss, formulas, screens and groups', WANTED.every((id) => book.recipes.some((r) => r.id === id)), WANTED.filter((id) => !book.recipes.some((r) => r.id === id)).join(', '));

const work = resolve(shots, 'learning');
rmSync(work, { recursive: true, force: true });
mkdirSync(resolve(work, 'games'), { recursive: true });
const transport = new StdioClientTransport({ command: process.execPath, args: [resolve(root, 'server/mcp.mjs'), '--games', resolve(work, 'games')], env: process.env, stderr: 'pipe' });
const client = new Client({ name: 'learning-smoke', version: '1.0.0' });
await client.connect(transport);
const call = async (name, args = {}) => {
  const r = await client.callTool({ name, arguments: args }, undefined, { timeout: 10 * 60 * 1000 });
  return { ok: !r.isError, text: r.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n'), images: r.content.filter((c) => c.type === 'image') };
};

try {
  // ── Resources, prompts and read_guide ──────────────────────────────────
  const { resources } = await client.listResources();
  const uris = resources.map((r) => r.uri);
  check('resources: start here, the quality bar, the recipes and each recipe', ['bazisaz://guide/start', 'bazisaz://guide/quality', 'bazisaz://recipes', ...book.recipes.map((r) => `bazisaz://recipes/${r.id}`)].every((u) => uris.includes(u)), uris.join(' '));
  const start = (await client.readResource({ uri: 'bazisaz://guide/start' })).contents[0].text;
  check('"start here" explains the loop: plan, build, check, run, look at pictures, fix', ['Plan', 'check_game', 'run_game', 'take_pictures', 'Fix', 'report_missing'].every((w) => start.includes(w)));
  const quality = (await client.readResource({ uri: 'bazisaz://guide/quality' })).contents[0].text;
  check('the quality bar: screens, feel, phone controls, readable text, groups', ['start screen', 'pause menu', 'burst', 'controls', '34 px', 'Groups'].every((w) => quality.includes(w)));
  const boss = (await client.readResource({ uri: 'bazisaz://recipes/boss' })).contents[0].text;
  check('a recipe as a resource: its tool calls in order', boss.includes('add_rule {') && boss.includes('Learned from'));
  const { prompts } = await client.listPrompts();
  check('prompts: make-game and finish-game', ['make-game', 'finish-game'].every((n) => prompts.some((p) => p.name === n)), prompts.map((p) => p.name).join(', '));
  const made = await client.getPrompt({ name: 'make-game', arguments: { idea: 'A frog hops across lily pads' } });
  check('the make-game prompt carries the idea and the guide', made.messages[0].content.text.includes('A frog hops across lily pads') && made.messages[0].content.text.includes('The loop'));
  let r = await call('read_guide');
  check('read_guide gives "start here" by default (for programs that do not read resources)', r.ok && r.text.includes('The loop'), r.text.slice(0, 200));
  r = await call('read_guide', { topic: 'recipes' });
  check('read_guide recipes: every recipe in a list', r.ok && book.recipes.every((x) => r.text.includes(x.id)));

  // ── Every recipe, built with the tools as written, checked and played ──
  // RECIPES=a,b plays only these (while writing them); the full run plays every one.
  const only = process.env.RECIPES ? process.env.RECIPES.split(',') : null;
  for (const recipe of book.recipes.filter((r) => !only || only.includes(r.id))) {
    const fail = [];
    r = await call('create_game', { name: `r-${recipe.id}`, from: 'blank', title: recipe.title.split(':')[0], style: 'classic' });
    if (!r.ok) fail.push(`create: ${r.text}`);
    const pictures = new Map();
    for (const [tool, args] of recipe.calls) {
      if (fail.length) break;
      r = await call(tool, fill(args, pictures));
      if (!r.ok) fail.push(`${tool} ${JSON.stringify(args).slice(0, 120)}: ${r.text}`);
      if (tool === 'use_picture' && r.ok) pictures.set(args.picture, { visual: JSON.parse(r.text.split('\n').find((l) => l.startsWith('{'))) });
    }
    if (!fail.length) {
      r = await call('check_game');
      if (!r.ok) fail.push(`check: ${r.text}`);
    }
    let end = null;
    let log = '';
    if (!fail.length) {
      const t = recipe.test;
      r = await call('run_game', { seconds: t.seconds, ...(t.scene ? { scene: t.scene } : {}), ...(t.hold ? { hold: t.hold } : {}), ...(t.tapEvery ? { tapEvery: t.tapEvery } : {}), ...(t.tapAt ? { tapAt: t.tapAt } : {}) });
      log = r.text;
      const line = r.text.split('\n').find((l) => l.startsWith('End: '));
      end = line ? JSON.parse(line.slice(5)) : null;
      if (!r.ok || !end) fail.push(`run: ${r.text.slice(-500)}`);
      if (r.text.includes('Errors in the page')) fail.push(`errors: ${r.text.slice(r.text.indexOf('Errors in the page'))}`);
    }
    if (end) {
      for (const e of recipe.test.expect) {
        const player = end.players[0];
        const ok = e.log !== undefined ? log.includes(e.log)
          : e.scene !== undefined ? end.scene === e.scene
          : e.value !== undefined ? (e.is !== undefined ? end.variables[e.value] === e.is : end.variables[e.value] >= e.atLeast)
          : e.group !== undefined ? (e.is !== undefined ? (end.groups[e.group] ?? 0) === e.is : (end.groups[e.group] ?? 0) >= e.atLeast)
          : e.player !== undefined ? Boolean(player) && (e.moreThan !== undefined ? player[e.player] > e.moreThan : player[e.player] < e.lessThan)
          : false;
        if (!ok) fail.push(`expected ${JSON.stringify(e)}; end ${JSON.stringify(end)}; log ${JSON.stringify(log.split('\n').slice(-6))}`);
      }
      // Pictures of its scenes, for a person to look at (test-output/learning/<id>-<n>.png).
      const pic = await call('take_pictures', { seconds: 1 });
      pic.images.forEach((image, i) => writeFileSync(resolve(work, `${recipe.id}-${i + 1}.png`), Buffer.from(image.data, 'base64')));
    }
    check(`recipe ${recipe.id}: built with the tools as written, it runs and does what it says`, fail.length === 0, fail.join(' | ').slice(0, 1500));
  }
} finally {
  await client.close();
}
finish();
