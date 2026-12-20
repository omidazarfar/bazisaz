// The ready-made player and the puzzle solver as MCP tools (autoplay_game, solve_puzzle), tested as an agent would
// use them: an MCP client over stdio opens the two base games from its games folder and plays and solves them with
// the tools alone, plans given as JSON. Needs `npm run build`.
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { check, finish, root, shots } from './lib.mjs';

const work = resolve(shots, 'mcp-play');
rmSync(work, { recursive: true, force: true });
const games = resolve(work, 'games');
mkdirSync(games, { recursive: true });
const base = resolve(root, 'examples/base-games');
copyFileSync(resolve(base, 'stone-temple/game.json'), resolve(games, 'stone-temple.json'));
copyFileSync(resolve(base, 'village-survivors/game.json'), resolve(games, 'village-survivors.json'));

const transport = new StdioClientTransport({ command: process.execPath, args: [resolve(root, 'server/mcp.mjs'), '--games', games], env: process.env, stderr: 'pipe' });
let serverLog = '';
transport.stderr?.on('data', (d) => (serverLog += d));
const client = new Client({ name: 'mcp-play-smoke', version: '1.0.0' });
await client.connect(transport);
const call = async (name, args = {}) => {
  const r = await client.callTool({ name, arguments: args }, undefined, { timeout: 10 * 60 * 1000 });
  return { ok: !r.isError, text: r.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n') };
};

try {
  const { tools } = await client.listTools();
  const auto = tools.find((t) => t.name === 'autoplay_game'), solver = tools.find((t) => t.name === 'solve_puzzle');
  check('the server offers autoplay_game and solve_puzzle, each pointing to its guide', auto?.description.includes('read_guide autoplay') && solver?.description.includes('read_guide solve'));
  check('neither takes a path or a file: plans are given as JSON', !JSON.stringify([auto?.inputSchema, solver?.inputSchema]).match(/"(path|file|dir|folder|command|code)"/));

  // ── solve_puzzle: Stone Temple's first room, by the game's own rules ──
  let r = await call('open_game', { name: 'stone-temple' });
  check('open_game opens Stone Temple', r.ok, r.text.slice(0, 300));
  const plan = JSON.parse(readFileSync(resolve(base, 'stone-temple/build/solve-plan.json'), 'utf8'));
  r = await call('solve_puzzle', { plan, set: { lv: 1 }, seconds: 240 });
  check('solve_puzzle finds the fewest moves of room 1 and checks them by playing again', r.ok && /^Solved: fewest moves \d+/.test(r.text) && r.text.includes('Checked: played again'), r.text);
  r = await call('solve_puzzle', { plan: { ...plan, goal: { variable: 'won', op: '==', value: 1 }, moves: [] } });
  check('a plan with mistakes is refused with what is wrong', !r.ok && r.text.includes('The plan has mistakes'), r.text);
  r = await call('solve_puzzle', { plan, scene: 'nowhere' });
  check('a scene that is not there is refused with the scenes there are', !r.ok && r.text.includes('No scene "nowhere"'), r.text);

  // ── autoplay_game: a minute of Village Survivors with its own plan ──
  r = await call('open_game', { name: 'village-survivors' });
  check('open_game opens Village Survivors', r.ok, r.text.slice(0, 300));
  const autoPlan = JSON.parse(readFileSync(resolve(base, 'village-survivors/autoplay-plan.json'), 'utf8'));
  r = await call('autoplay_game', { plan: autoPlan, seconds: 45, set: { char: 2 }, values: true });
  const end = r.text.match(/Values at the end: (\{.*\})/);
  check('autoplay_game plays stage 1 and says how it went', r.ok && /in scene Stage 1\./.test(r.text) && !r.text.includes('Errors:'), r.text);
  check('values: true gives every value at the end, as JSON for start_playtest', end && Number.isFinite(JSON.parse(end[1]).hp), r.text.slice(-400));
  r = await call('autoplay_game', { plan: { avoid: 'monster' } });
  check('a wrong plan is refused with what is wrong', !r.ok && r.text.includes('The plan has mistakes'), r.text);
} finally {
  await client.close().catch(() => {});
  if (serverLog.trim()) console.log(`server log:\n${serverLog.slice(-1500)}`);
}
finish();
