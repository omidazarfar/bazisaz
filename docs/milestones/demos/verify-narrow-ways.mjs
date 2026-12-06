// Usage: node docs/milestones/demos/verify-narrow-ways.mjs <narrow-ways project.json> — plays the arena 30 s in the lab
// (lives raised so it stays there) and reports wall penetration, brutes inside narrow gaps, nav statuses and reasons.
import { readFileSync } from 'node:fs';
const { Engine } = await import(new URL('../../../scripts/gametools.mjs', import.meta.url));
const p = JSON.parse(readFileSync(process.argv[2], 'utf8'));
p.startScene = 'arena';
p.variables.find((v) => v.name === 'lives').initial = 999;
const engine = new Engine();
const { session } = await engine.startPlaytest(p);
let worst = 0, n = 0, bruteNarrow = 0; const reasons = {}, statuses = {}; let maxEnemies = 0;
for (let k = 0; k < 120; k++) {
  await engine.playtest('advance', { session, frames: 15 });
  const o = (await engine.playtest('observe', { session, limit: 32 })).observation;
  const ents = o.entities ?? o.objects ?? [];
  const walls = ents.filter((e) => (e.tags ?? []).includes('wall') && e.visible !== false);
  const foes = ents.filter((e) => (e.tags ?? []).includes('enemy'));
  maxEnemies = Math.max(maxEnemies, foes.length);
  for (const f of foes) {
    n++;
    if (f.nav) { statuses[f.nav.status] = (statuses[f.nav.status] ?? 0) + 1; if (f.nav.reason) reasons[f.nav.reason] = (reasons[f.nav.reason] ?? 0) + 1; }
    for (const w of walls) {
      const ox = Math.min(f.x + f.width, w.x + w.width) - Math.max(f.x, w.x);
      const oy = Math.min(f.y + f.height, w.y + w.height) - Math.max(f.y, w.y);
      if (ox > 0 && oy > 0) worst = Math.max(worst, Math.min(ox, oy));
    }
    // A brute inside a wall row's band must be in a wide opening (row A 430..660, row B 130..370).
    if ((f.tags ?? []).includes('brute')) {
      const cx = f.x + f.width / 2, cy = f.y + f.height / 2;
      if (cy > 380 && cy < 420 && !(cx > 430 && cx < 660)) bruteNarrow++;
      if (cy > 760 && cy < 800 && !(cx > 130 && cx < 370)) bruteNarrow++;
    }
  }
  if (k === 0) console.log('keys', Object.keys(ents[0] ?? {}).join(','));
}
const o = (await engine.playtest('observe', { session, limit: 1 })).observation;
console.log(JSON.stringify({ samples: n, maxEnemies, worstPenetrationPx: +worst.toFixed(1), bruteInNarrowGap: bruteNarrow, statuses, reasons, navigation: o.navigation, errors: o.errors }));
await engine.playtest('close', { session });
await engine.close();
process.exit(0);
