// Builds the audio audition page into a folder: index.html (the page, its code inlined), sounds/ (the curated
// library's files) and CREDITS.md. The page plays everything through the engine's own audio code.
//
//   node scripts/audio-library/audition.mjs <out folder>
import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2];
if (!out) throw new Error('Usage: node scripts/audio-library/audition.mjs <out folder>');
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'sounds'), { recursive: true });
// Bundled with vite (the engine's own build tool): one ES module, its code inlined into the page.
const { build } = await import('vite');
const tmp = join(out, '.build');
await build({ root, logLevel: 'error', configFile: false, build: { outDir: tmp, emptyOutDir: true, minify: true, lib: { entry: join(root, 'src/audition/audition.ts'), formats: ['es'], fileName: () => 'audition.js' } } });
const code = readFileSync(join(tmp, 'audition.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
rmSync(tmp, { recursive: true, force: true });
cpSync(join(root, 'src/editor/packs/arcade-audio'), join(out, 'sounds'), { recursive: true });
cpSync(join(root, 'AUDIO-CREDITS.md'), join(out, 'CREDITS.md'));
let commit = 'unknown';
try {
  commit = execFileSync('git', ['-C', root, 'rev-parse', '--short', 'HEAD']).toString().trim();
} catch {
  // Not a checkout: the page still works.
}
const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bazisaz audio audition</title>
<style>
  body { font: 15px/1.4 system-ui, sans-serif; margin: 0; background: #12141c; color: #e8eaf2; }
  main { max-width: 860px; margin: 0 auto; padding: 16px; }
  h1 { font-size: 20px; margin: 4px 0 2px; } h2 { font-size: 16px; margin: 22px 0 8px; color: #9fd8ff; } h3 { font-size: 13px; margin: 14px 0 4px; color: #b9bdd0; text-transform: uppercase; letter-spacing: .05em; }
  p { margin: 4px 0; color: #b9bdd0; }
  button { font: inherit; background: #262a3a; color: #fff; border: 1px solid #3a4058; border-radius: 8px; padding: 8px 12px; margin: 3px; min-height: 40px; }
  button:active { background: #3d4566; } button.on { background: #2f6fed; border-color: #2f6fed; }
  .row { display: flex; align-items: center; gap: 4px; } .row span { width: 110px; color: #cfd3e4; } .wrap { flex-wrap: wrap; }
  label { display: block; margin: 8px 0; } input[type=range] { width: 100%; max-width: 420px; vertical-align: middle; }
  #state { position: sticky; top: 0; background: #1b1e2a; padding: 8px 16px; font-size: 13px; color: #9fd8ff; z-index: 1; }
  #log { font: 12px/1.5 ui-monospace, monospace; color: #9aa0b8; max-height: 180px; overflow: auto; background: #0c0e14; padding: 8px; border-radius: 8px; }
</style>
</head>
<body>
<div id="state">tap anything to start the audio</div>
<main>
  <h1>Bazisaz audio audition</h1>
  <p>Every sound of the curated library and the engine, played by the engine's own audio code, outside any game. Use headphones or the phone's speaker, as players would. Engine ${commit}.</p>
  <h2>1. Profile</h2>
  <div id="profiles"></div><p id="about"></p>
  <h2>2. Demos</h2>
  <div id="demos"></div>
  <h2>3. Music</h2>
  <div id="music" class="wrap"></div>
  <label>Intensity <span id="intensityValue">100</span> <input id="intensity" type="range" min="0" max="100" value="100"></label>
  <div id="ramps"></div>
  <h2>4. Volume and ducking</h2>
  <label>Effects volume <input id="fx" type="range" min="0" max="100" value="100"></label>
  <label>Music volume <input id="mu" type="range" min="0" max="100" value="100"></label>
  <div id="duck"></div>
  <h2>5. Every sound</h2>
  <p>▶ plays the sound as a game would (a different variant each time, a little variation); the numbers play each variant on its own.</p>
  <div id="sounds"></div>
  <h2>What happened</h2>
  <div id="log"></div>
  <p>All library sounds are CC0 (public domain): <a href="CREDITS.md" style="color:#9fd8ff">credits</a>.</p>
</main>
<script type="module">${code}</script>
</body>
</html>
`;
writeFileSync(join(out, 'index.html'), page);
console.log(`Audition page written to ${out} (engine ${commit}, ${Math.round(page.length / 1024)} KB page).`);
