// The learning material for AI agents (Phase 4 of the agent plan): "start here", the quality bar and the recipes
// (docs/agents/), served by the MCP server (server/mcp.mjs) as resources, prompts and the read_guide tool.
// docs/agents/recipes.md is made from recipes.json by `npm run learning`; scripts/learning.smoke.mjs builds and plays
// every recipe through the tools.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../scripts/browser.mjs';

const read = (name) => readFileSync(resolve(root, 'docs/agents', name), 'utf8').replace(/\r\n/g, '\n');

export const startHere = () => read('quick-start.md');
export const qualityBar = () => read('quality-bar.md');
export const levelDesign = () => read('level-design.md');
export const recipeBook = () => JSON.parse(read('recipes.json'));

/** A tool call of a recipe with its pictures filled in: `pictures` maps a picture id to what use_picture gave. */
export function fill(value, pictures) {
  if (Array.isArray(value)) return value.map((v) => fill(v, pictures));
  if (!value || typeof value !== 'object') return value;
  if ('$picture' in value) return pictures.get(value.$picture)?.visual ?? value;
  if ('$asset' in value) return pictures.get(value.$asset)?.visual?.asset ?? value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fill(v, pictures)]));
}

/** One recipe, readable: what it is for, where it was learned, how it works, the tool calls in order, tips. */
export function recipeMarkdown(r) {
  const call = ([tool, args]) => `${tool} ${JSON.stringify(args)}`;
  const t = r.test;
  const plan = [`${t.seconds} s`, t.scene ? `starting in "${t.scene}"` : '', t.hold ? `holding ${t.hold.join(' + ')}` : '', t.tapEvery ? `tapping every ${t.tapEvery} s${t.tapAt ? ` at (${t.tapAt.x}, ${t.tapAt.y})` : ''}` : ''].filter(Boolean).join(', ');
  const says = t.expect.map((e) => e.log ? `the log says "${e.log}"` : e.scene ? `it ends in "${e.scene}"` : e.value ? `${e.value} ${e.is !== undefined ? `is ${e.is}` : `is at least ${e.atLeast}`}` : e.group ? `the group ${e.group} has ${e.is !== undefined ? e.is : `at least ${e.atLeast}`}` : `the player's ${e.player} is ${e.moreThan !== undefined ? `more than ${e.moreThan}` : `less than ${e.lessThan}`}`).join('; ');
  return [
    `## ${r.title}`,
    '',
    `\`${r.id}\` — ${r.use}`,
    '',
    `*Learned from:* ${r.learnedFrom}`,
    '',
    ...(r.experience ? [`**What the player should feel:** ${r.experience}`, ''] : []),
    ...(r.why ? [`**Why it works:** ${r.why}`, ''] : []),
    ...r.how.map((h) => `- ${h}`),
    '',
    ...(r.customize?.length ? ['**Make it your own:**', '', ...r.customize.map((h) => `- ${h}`), ''] : []),
    ...(r.mistakes?.length ? ['**Common mistakes:**', '', ...r.mistakes.map((h) => `- ${h}`), ''] : []),
    ...(r.playtest ? [`**Playtest it:** ${r.playtest}`, ''] : []),
    'With the tools, on a blank game (`create_game` from "blank"), in this order:',
    '',
    '```',
    ...r.calls.map(call),
    '```',
    '',
    ...(r.tips?.length ? ['Tips:', '', ...r.tips.map((h) => `- ${h}`), ''] : []),
    `Tested: \`run_game\` for ${plan}: ${says}.`,
    '',
  ].join('\n');
}

const PLACEHOLDERS = '`{"$picture": "knight"}` stands for the visual `use_picture` gave for that picture (`use_picture` is called first in the recipe); `{"$asset": "key"}` for its asset id (the visual\'s `asset`).';

/** All the recipes, readable (docs/agents/recipes.md). */
export function recipesMarkdown(book = recipeBook()) {
  return [
    '# Recipes: small working pieces of a Bazisaz game',
    '',
    'Made from `docs/agents/recipes.json` by `npm run learning`; do not edit by hand. Each recipe is built with the',
    'MCP tools on a blank game and played by `scripts/learning.smoke.mjs` (npm test), so every one works as written.',
    `Learned from the 10 genre games and Night Survivors. ${PLACEHOLDERS}`,
    '',
    ...book.recipes.map((r) => `- [${r.title}](#${r.title.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/ /g, '-')}) (\`${r.id}\`)`),
    '',
    ...book.recipes.map(recipeMarkdown),
  ].join('\n');
}

/** The list of recipes for an agent: id, title, what it is for. */
export function recipeIndex(book = recipeBook()) {
  return ['Recipes (read_guide with a recipe\'s id for its tool calls):', ...book.recipes.map((r) => `- ${r.id}: ${r.title}. ${r.use}`), '', PLACEHOLDERS].join('\n');
}

/** What read_guide and the resources give, by topic. */
export function guide(topic) {
  const book = recipeBook();
  if (!topic || topic === 'start') return startHere();
  if (topic === 'reference') return read('start-here.md');
  if (topic === 'visual-assets') return read('visual-assets.md');
  if (topic === 'measurement') return read('measurement.md');
  if (topic === 'batch') return read('batch.md');
  if (topic === 'diagnostics') return read('diagnostics.md');
  if (topic === 'playtest') return read('playtest.md');
  if (topic === 'vfx') return read('vfx.md');
  if (topic === 'input') return read('input.md');
  if (topic === 'collision') return read('collision.md');
  if (topic === 'quality') return qualityBar();
  if (topic === 'level-design') return levelDesign();
  if (topic === 'recipes') return recipeIndex(book);
  const recipe = book.recipes.find((r) => r.id === topic);
  if (recipe) return `${recipeMarkdown(recipe)}\n${PLACEHOLDERS}`;
  return null;
}
export const topics = () => ['start', 'reference', 'visual-assets', 'measurement', 'batch', 'diagnostics', 'quality', 'level-design', 'playtest', 'vfx', 'input', 'collision', 'recipes', ...recipeBook().recipes.map((r) => r.id)];
