#!/usr/bin/env node
// Writes docs/agents/recipes.md from docs/agents/recipes.json (the recipes for AI agents, Phase 4 of the agent plan).
//   node scripts/learning.mjs           write it
//   node scripts/learning.mjs --check   write nothing; fail if it is out of date
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from './browser.mjs';
import { recipesMarkdown } from '../server/learning.mjs';

const path = resolve(root, 'docs/agents/recipes.md');
const made = recipesMarkdown();
if (process.argv.includes('--check')) {
  let now = '';
  try {
    now = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  } catch {}
  if (now !== made) {
    console.error('docs/agents/recipes.md is out of date: run `npm run learning`.');
    process.exit(1);
  }
  console.log('docs/agents/recipes.md is up to date.');
} else {
  writeFileSync(path, made);
  console.log('Wrote docs/agents/recipes.md.');
}
