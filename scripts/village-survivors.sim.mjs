// Simulated players for Village Survivors (a tool, not part of `npm test`: a full run is a few minutes).
//   node scripts/village-survivors.sim.mjs weak|mid|best [seed]
// Three skills: `weak` ignores enemies and takes the first card; `mid` runs from crowds and takes random cards;
// `best` runs from crowds and from the boss' warning, collects gems when safe and takes the strongest cards.
// A simulated player shows that a game CAN be played, lost and won. It cannot say whether it is fun: only a person can.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { launch, openPage, root } from './browser.mjs';

const skill = process.argv[2] ?? 'mid', seed = Number(process.argv[3] ?? 1);
const project = JSON.parse(readFileSync(resolve(root, 'examples/village-survivors.json'), 'utf8'));
project.startScene = 'play';
const browser = await launch();
const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project, viewport: { width: 390, height: 844, deviceScaleFactor: 1 }, freshStorage: true, manual: true, fill: true });
await page.waitForFunction(() => window.__game, { timeout: 30000 });
await page.evaluate(async () => { await new Promise(requestAnimationFrame); window.__game.fitToMount(); });
await page.evaluate((skill, seed) => {
  const g = window.__game;
  let s = seed * 2654435761 >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const PRIORITY = [1, 5, 2, 3, 4, 9, 10, 6, 7, 8]; // wand, lightning, knives, garlic, stars, might, haste, boots, heart, magnet
  const keys = new Set();
  const press = (code, down) => document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
  const hold = (want) => { for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) { const w = want.has(k); if (w && !keys.has(k)) { press(k, true); keys.add(k); } if (!w && keys.has(k)) { press(k, false); keys.delete(k); } } };
  let drift = [0, 0], driftLeft = 0, frame = 0;
  window.__sim = { picks: [], cards: 0, minHp: 1e9, charges: 0 };
  window.__tick = (n) => {
    for (let i = 0; i < n; i++, frame++) {
      if (g.scene.id !== 'play') return g.scene.id;
      const card = g.entities.find((e) => e.def.tags.includes('card1') && e.visible && e.def.visual.kind === 'image' && e.width > 300);
      if (card) {
        const choice = (k) => Number(g.variables.get('card' + k));
        const options = [1, 2, 3].map(choice);
        let pick = 0;
        if (skill === 'mid') pick = Math.floor(rnd() * 3);
        if (skill === 'best') pick = options.map((o, i) => [PRIORITY.indexOf(o), i]).sort((a, b) => a[0] - b[0])[0][1];
        const target = g.entities.find((e) => e.def.tags.includes('card' + (pick + 1)) && e.visible && e.def.visual.kind === 'image' && e.width > 300);
        g.tap(target.x + target.width / 2, target.y + target.height / 2);
        window.__sim.cards++; window.__sim.picks.push(options[pick]);
      }
      if (frame % 4 === 0) {
        const hero = g.entities.find((e) => e.def.tags.includes('player') && e.visible);
        if (hero) {
          const hx = hero.x + hero.width / 2, hy = hero.y + hero.height / 2;
          let vx = 0, vy = 0;
          if (skill !== 'weak') {
            for (const e of g.entities) {
              if (!e.alive || !e.visible || !e.def.tags.includes('enemy')) continue;
              const dx = hx - (e.x + e.width / 2), dy = hy - (e.y + e.height / 2), d = Math.hypot(dx, dy) || 1;
              const boss = e.def.tags.includes('boss'), warning = boss && skill === 'best' && e.values.get('warning') === 1;
              const reach = boss ? (skill === 'best' ? 300 : 520) : 240;
              if (d < reach) { const w = (boss ? 3 : 1) * (1 - d / reach) ** 2; vx += dx / d * w; vy += dy / d * w; }
              if (warning && e.def.tags.includes('boss2') && d < 380) { vx += dx / d * 8; vy += dy / d * 8; }   // out of the red ring
              if (warning && e.def.tags.includes('boss1') && d < 520) { const px = -dy / d, py = dx / d, side = (px * (hero.x - 1972) + py * (hero.y - 1972)) > 0 ? 1 : -1; vx += px * side * 6; vy += py * side * 6; } // off the charge line
            }
          }
          const mag = Math.hypot(vx, vy);
          if (mag < 0.25 || skill === 'weak') {
            let best = null, bd = skill === 'weak' ? 260 : 700;
            for (const e of g.entities) if (e.alive && e.def.tags.includes('gem')) { const d = Math.hypot(e.x - hx, e.y - hy); if (d < bd) { bd = d; best = e; } }
            if (best) { vx = best.x - hx; vy = best.y - hy; } else if (skill === 'weak') { if (--driftLeft < 0) { driftLeft = 30; drift = [rnd() - .5, rnd() - .5]; } vx = drift[0]; vy = drift[1]; }
            else { vx = 1972 - hx; vy = 1972 - hy; }
          }
          const m = Math.hypot(vx, vy) || 1, want = new Set();
          if (vx / m > 0.38) want.add('ArrowRight'); if (vx / m < -0.38) want.add('ArrowLeft'); if (vy / m > 0.38) want.add('ArrowDown'); if (vy / m < -0.38) want.add('ArrowUp');
          hold(want);
        }
      }
      g.stepManualFrame(1 / 60);
      window.__sim.minHp = Math.min(window.__sim.minHp, Number(g.variables.get('hp')));
    }
    return g.scene.id;
  };
}, skill, seed);
const t0 = Date.now(); let scene = 'play', frames = 0, last = {};
while (scene === 'play' && frames < 60 * 480) {
  scene = await page.evaluate(() => window.__tick(300)); frames += 300;
  if (frames % 3000 === 0) { last = await page.evaluate(() => { const g = window.__game; return { t: g.variables.get('time'), hp: Math.round(g.variables.get('hp')), lvl: g.variables.get('level'), kills: g.variables.get('kills') }; }); console.log(skill, seed, JSON.stringify(last)); }
}
const end = await page.evaluate(() => { const g = window.__game; return { scene: g.scene.id, time: g.variables.get('time'), kills: g.variables.get('kills'), level: g.variables.get('level'), cards: window.__sim.cards, picks: window.__sim.picks.join(','), bossAlive: g.variables.get('bossAlive') }; });
console.log(JSON.stringify({ skill, seed, outcome: end.scene === 'win' ? 'WON' : end.scene === 'over' ? 'DIED' : 'STILL FIGHTING', ...end, seconds: Math.round((Date.now() - t0) / 1000), errors: errors.slice(0, 2) }));
await browser.close(); process.exit(0);
