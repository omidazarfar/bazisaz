// Bundles repro.js with the project's own pixi.js (8.23.0) and runs it in headless Chromium.
//   node scripts/benchmarks/pixi-repro/run.mjs
import { mkdtempSync, writeFileSync } from 'node:fs';
import { build } from 'vite';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, root } from '../../lib.mjs';

const dir = mkdtempSync(join(tmpdir(), 'pixi-repro-'));
// Built with the project's own pixi.js (node_modules, 8.23.0) into one classic script a file:// page can load.
await build({ configFile: false, logLevel: 'silent', build: { outDir: dir, emptyOutDir: false, lib: { entry: resolve(root, 'scripts/benchmarks/pixi-repro/repro.js'), formats: ['iife'], name: 'repro', fileName: () => 'repro.js' } } });
writeFileSync(join(dir, 'index.html'), '<!doctype html><body><script src="repro.js"></script></body>');
const browser = await launch();
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(join(dir, 'index.html')).href);
  for (const mode of ['children', 'children+context', 'destroy()']) console.log(JSON.stringify(await page.evaluate((m) => window.run(m, 200), mode)));
} finally {
  await browser.close();
}
