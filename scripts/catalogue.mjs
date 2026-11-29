#!/usr/bin/env node
// The block catalogue, made from the engine code (see scripts/catalogue/build.mjs):
//
//   npm run catalogue              writes docs/agents/catalogue.json, docs/agents/catalogue.md and src/format/blockShapes.ts
//   node scripts/catalogue.mjs --check
//                                  writes nothing; fails if they are not what the code makes now, or if the code
//                                  lacks something the catalogue needs (a block with no purpose or no example)
//
// No build and no browser: the engine's modules are loaded in Node through Vite.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildCatalogue, loadEngine, root } from './catalogue/build.mjs';

const checking = process.argv.includes('--check');
const engine = await loadEngine();
let made;
try {
  made = await buildCatalogue(engine);
} finally {
  await engine.close();
}
const outputs = {
  'docs/agents/catalogue.json': JSON.stringify(made.json, null, 1) + '\n',
  'docs/agents/catalogue.md': made.markdown,
  'src/format/blockShapes.ts': made.shapesModule,
};
// Line ends as git gives them on this computer do not make a file out of date.
const same = (a, b) => a.replace(/\r\n/g, '\n') === b.replace(/\r\n/g, '\n');
let failed = false;
for (const problem of made.problems) {
  console.log(`PROBLEM ${problem}`);
  failed = true;
}
for (const [path, text] of Object.entries(outputs)) {
  const file = join(root, path);
  const now = existsSync(file) ? readFileSync(file, 'utf8') : null;
  if (now !== null && same(now, text)) continue;
  if (checking) {
    console.log(`OUT OF DATE ${path}: run \`npm run catalogue\` and commit it.`);
    failed = true;
  } else {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
    console.log(`wrote ${path}`);
  }
}
const c = made.json.counts;
console.log(`${checking ? 'Checked' : 'Made'} the catalogue: ${c.triggers} triggers, ${c.actions} actions, ${c.behaviors} behaviors, ${c.visuals} visuals, ${c.amounts} amounts${made.problems.length ? `, ${made.problems.length} problems` : ''}.`);
process.exit(failed ? 1 : 0);
