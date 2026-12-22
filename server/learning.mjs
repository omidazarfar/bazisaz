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
  if (topic === 'quality-review') return read('quality-review.md');
  if (topic === 'quality-standard') return read('quality-standard.md');
  if (topic === 'exploration') return read('exploration.md');
  if (topic === 'autoplay') return read('autoplay.md');
  if (topic === 'base-games') return read('base-games.md');
  if (topic === 'cli') return read('cli.md');
  if (topic === 'solve') return read('solve.md');
  if (topic === 'art-library') return read('art-library.md');
  if (topic === 'route') return read('route.md');
  if (topic === 'replay') return read('replay.md');
  if (topic === 'vfx') return read('vfx.md');
  if (topic === 'input') return read('input.md');
  if (topic === 'collision') return read('collision.md');
  if (topic === 'quality') return qualityBar();
  if (topic === 'level-design') return levelDesign();
  // M3.B: design intelligence, loaded progressively (one genre at a time).
  if (topic === 'game-design') return read('game-design.md');
  if (topic === 'compose') return read('compose.md');
  if (topic === 'workflow') return read('workflow.md');
  if (topic === 'presentation') return read('presentation.md');
  if (topic === 'repairs') return read('repairs.md');
  if (topic.startsWith('genre-') && GENRES.includes(topic.slice(6))) return read(`genres/${topic.slice(6)}.md`);
  if (topic === 'recipes') return recipeIndex(book);
  const recipe = book.recipes.find((r) => r.id === topic);
  if (recipe) return `${recipeMarkdown(recipe)}\n${PLACEHOLDERS}`;
  return null;
}
export const topics = () => ['start', 'reference', 'visual-assets', 'measurement', 'batch', 'diagnostics', 'quality', 'quality-standard', 'level-design', 'game-design', 'compose', 'workflow', 'presentation', 'repairs', ...GENRES.map((g) => `genre-${g}`), 'playtest', 'replay', 'exploration', 'autoplay', 'base-games', 'cli', 'solve', 'art-library', 'route', 'quality-review', 'vfx', 'input', 'collision', 'recipes', ...recipeBook().recipes.map((r) => r.id)];

// ── M3.B: design guides, genre skills and starting structures ──
const GENRES = ['arena', 'platformer', 'one-touch', 'puzzle', 'survival', 'tower-defense'];
export const structureBook = () => JSON.parse(read('structures.json'));
const words = (v) => String(v ?? '').toLowerCase().slice(0, 80);
/**
 * Bounded, deterministic starting-structure finder (M3.B template intelligence). Scores each structure by the brief's
 * attributes; returns at most 2 with the skill topic, starting recipes, optional recipes and combinations. It never
 * changes a game. Unknown attributes are reported, not guessed.
 */
export function suggestStructure(brief = {}) {
  const book = structureBook();
  // "tower defense", "tower_defense" and "tower-defense" are one genre.
  const want = { genre: words(brief.genre).replace(/[\s_]+/g, '-'), input: words(brief.input), movement: words(brief.movement), gravity: words(brief.gravity), camera: words(brief.camera), objective: words(brief.objective) };
  const scored = book.structures.map((s) => {
    let score = 0; const why = [];
    if (want.genre && (s.id === want.genre || want.genre.includes(s.id))) { score += 5; why.push(`genre ${s.id}`); }
    if (want.input && s.input.some((x) => want.input.includes(x))) { score += 2; why.push(`input ${want.input}`); }
    if (want.movement && s.movement.some((x) => want.movement.includes(x))) { score += 2; why.push(`movement ${want.movement}`); }
    if (want.gravity && (s.gravity === 'any' || want.gravity.includes(s.gravity))) { score += 1; why.push(`gravity ${s.gravity}`); }
    if (want.camera && (s.camera === 'any' || want.camera.includes(s.camera))) { score += 1; why.push(`camera ${s.camera}`); }
    if (want.objective && s.objectives.some((x) => want.objective.includes(x))) { score += 2; why.push(`objective ${want.objective}`); }
    return { s, score, why };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 2);
  const unknown = want.genre && !GENRES.some((g) => want.genre.includes(g)) ? [`No genre skill for "${want.genre}": use read_guide game-design and the nearest structure below; report_missing if a needed block is absent.`] : [];
  return {
    version: book.version,
    matches: scored.map(({ s, score, why }) => ({ id: s.id, score, why, skill: s.skill, start: s.start, add: s.add, compose: s.compose })),
    unknown,
    next: scored.length ? `read_guide {topic:"${scored[0].s.skill}"}, then read_guide each start recipe; combinations: read_guide {topic:"compose"}. Write the plan with design_review before building.` : 'Give genre, input, movement or objective (e.g. genre:"one-touch", input:"hold").',
    note: 'An authoring aid, not a template: nothing is copied into the game. Change every piece to fit the brief.',
  };
}
