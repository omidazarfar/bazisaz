// M3.B B4: UTF-8 bytes of representative tool responses per context layer, measured through the real MCP server on a
// blank game. Bytes are not tokens and not billed cost. Writes docs/milestones/evidence/m3b/context-bytes.json.
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { root } from '../browser.mjs';

const games = resolve(mkdtempSync(resolve(tmpdir(), 'm3b-bytes-')), 'games'); mkdirSync(games, { recursive: true });
const client = new Client({ name: 'm3b-bytes', version: '1.0.0' });
await client.connect(new StdioClientTransport({ command: process.execPath, args: [resolve(root, 'server/mcp.mjs'), '--games', games], env: process.env, stderr: 'pipe' }));
const bytes = async (name, args = {}) => { const r = await client.callTool({ name, arguments: args }); return Buffer.byteLength(r.content.map((c) => c.text ?? '').join('\n')); };
const rows = [];
const at = async (layer, label, name, args) => rows.push({ layer, label, tool: name, args, bytes: await bytes(name, args) });
try {
  await client.callTool({ name: 'create_game', arguments: { name: 'blank', from: 'blank', title: 'Blank', style: 'classic' } });
  await at(1, 'start (quick start)', 'read_guide', { topic: 'start' });
  await at(1, 'workflow (tool choice)', 'read_guide', { topic: 'workflow' });
  await at(2, 'game-design guide', 'read_guide', { topic: 'game-design' });
  await at(2, 'one genre skill', 'read_guide', { topic: 'genre-one-touch' });
  await at(2, 'starting structure', 'suggest_structure', { genre: 'one-touch', input: 'hold', objective: 'collect' });
  await at(2, 'design review of a blank game', 'design_review', {});
  await at(3, 'compose', 'read_guide', { topic: 'compose' });
  await at(3, 'one recipe', 'read_guide', { topic: 'risk-reward-bonus' });
  await at(3, 'one catalogue block', 'search_catalogue', { block: 'setBehavior' });
  await at(4, 'diagnostics guide', 'read_guide', { topic: 'diagnostics' });
  await at(4, 'known_repairs by message', 'known_repairs', { message: 'scene "level-1" ("Level 1"): the scene has "sky": null, which is not one of its choices.' });
  await at(4, 'repairs guide', 'read_guide', { topic: 'repairs' });
  await at(5, 'full reference', 'read_guide', { topic: 'reference' });
  await at(5, 'playtest reference', 'read_guide', { topic: 'playtest' });
  await at(5, 'every recipe listed', 'read_guide', { topic: 'recipes' });
} finally { await client.close(); }
const sum = (l) => rows.filter((r) => l.includes(r.layer)).reduce((n, r) => n + r.bytes, 0);
const record = {
  measuredAt: new Date().toISOString(), unit: 'UTF-8 bytes of the tool response text', caveat: 'Bytes are not tokens and not billed cost; provider token usage was not available here.',
  rows, typicalDesignStart: { layers: '1+2 (start, workflow, game-design, one genre skill, structure)', bytes: rows.filter((r) => r.layer === 1 || (r.layer === 2 && r.tool !== 'design_review')).reduce((n, r) => n + r.bytes, 0) },
  totals: { layer1: sum([1]), layer2: sum([2]), layer3: sum([3]), layer4: sum([4]), layer5: sum([5]) },
};
writeFileSync(resolve(root, 'docs/milestones/evidence/m3b/context-bytes.json'), `${JSON.stringify(record, null, 1)}\n`);
console.log(JSON.stringify(record.totals), JSON.stringify(record.typicalDesignStart));
for (const r of rows) console.log(r.layer, r.bytes, r.label);
