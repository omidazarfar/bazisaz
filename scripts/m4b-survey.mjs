// M4.B survey: dress saved games of different kinds and screenshot before/after at 390x844 and 412x880.
// usage: node scripts/m4b-survey.mjs <outdir> name=file[:scene,scene] ...   (one browser job at a time)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
const [out, ...games] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const sh = (...a) => spawnSync(process.execPath, a, { encoding: 'utf8', timeout: 900000 });
for (const g of games) {
  const [name, rest] = g.split('='); const [file, scenes] = rest.split(':');
  const before = resolve(out, `${name}.before.json`), after = resolve(out, `${name}.after.json`);
  writeFileSync(before, readFileSync(file));
  const d = sh('scripts/game.mjs', 'dress', before, '--out', after);
  console.log(name, d.stdout.slice(0, 700).replace(/\n/g, ' '), d.stderr.slice(0, 200));
  if (d.status !== 0) continue;
  for (const [tag, f] of [['before', before], ['after', after]]) {
    const r = sh('scripts/m4a-viewport-shots.mjs', f, resolve(out, `${name}-${tag}`), ...(scenes ? ['--scene', scenes] : []), '--sizes', '390x844,412x880', '--frames', '120');
    if (r.status !== 0) console.log(name, tag, 'shots failed', r.stderr.slice(0, 300));
  }
}
