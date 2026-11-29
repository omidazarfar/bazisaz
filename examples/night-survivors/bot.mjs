// A bot that plays Night Survivors from the title screen the way a player would: Play, the Knight, moving with the
// arrow keys away from the enemies close by and toward the nearest gem (the weapons fire on their own), taking the
// first card at each level-up,
// opening the pause menu once; after three minutes it gives up from the pause menu, then buys something in the
// shop. It photographs every screen. Run `npm run build` and `node examples/night-survivors/build.mjs` first.
//   node examples/night-survivors/bot.mjs [--minutes 3]
import { mkdirSync, readFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { launch, openPage, root, sleep, toPage } from '../../scripts/lib.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const shots = resolve(here, 'shots');
mkdirSync(shots, { recursive: true });
const minutes = Number(process.argv[process.argv.indexOf('--minutes') + 1]) || 3;
const project = JSON.parse(readFileSync(resolve(root, 'examples/night-survivors.json'), 'utf8'));
// The saved values start empty, as on a new phone.
const browser = await launch();
const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project, viewport: { width: 405, height: 720, deviceScaleFactor: 1 } });
await page.waitForFunction(() => window.__game, { timeout: 60000 });
await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('nightsurvivors')).forEach((k) => localStorage.removeItem(k)));
await page.reload();
await page.waitForFunction(() => window.__game, { timeout: 60000 });

const state = () => page.evaluate(() => {
  const s = window.__game.getState();
  return { scene: s.scene, time: s.time, v: s.variables, paused: window.__game.paused, enemies: s.entities.filter((e) => e.tags.includes('enemy')).length, cards: s.entities.some((e) => e.tags.includes('card1') && e.visible) };
});
const tap = async (x, y) => page.mouse.click(...(await toPage(page, x, y)));
const until = async (test, seconds = 20) => {
  for (let i = 0; i < seconds * 10; i++) {
    const s = await state();
    if (test(s)) return s;
    await sleep(100);
  }
  throw new Error('waited too long; now ' + JSON.stringify(await state()).slice(0, 300));
};
const settle = () => until((s) => s.time > 1, 60);
const shot = (name) => page.screenshot({ path: resolve(shots, `bot-${name}.png`) });
const log = (...a) => console.log(...a);

// Title → choose → play.
await settle();
await shot('1-title');
await tap(360, 875);
await until((s) => s.scene === 'choose');
await settle();
await shot('2-choose');
await tap(360, 425);
await until((s) => s.scene === 'play');
await settle();
log('playing');

// Which way to go: away from the enemies close by (the closer, the stronger), toward the nearest gem.
const way = () => page.evaluate(() => {
  const g = window.__game;
  const hero = g.entities.find((e) => e.alive && e.def.tags.includes('player'));
  if (!hero) return { fx: 0, fy: 0 };
  const [hx, hy] = [hero.x + hero.width / 2, hero.y + hero.height / 2];
  let [fx, fy] = [0, 0];
  let gem = null;
  let near = 700;
  for (const e of g.entities) {
    if (!e.alive) continue;
    const [dx, dy] = [e.x + e.width / 2 - hx, e.y + e.height / 2 - hy];
    const d = Math.hypot(dx, dy) || 1;
    if (e.def.tags.includes('enemy') && d < 420) {
      fx -= (dx / d) * ((420 - d) / 420) * 2;
      fy -= (dy / d) * ((420 - d) / 420) * 2;
    } else if (e.def.tags.includes('gem') && d < near) [gem, near] = [{ dx, dy, d }, d];
  }
  if (gem) {
    fx += (gem.dx / gem.d) * 0.7;
    fy += (gem.dy / gem.d) * 0.7;
  }
  return { fx, fy };
});
const held = new Set();
/** Holds exactly these arrow keys. */
const hold = async (...keys) => {
  for (const k of [...held]) if (!keys.includes(k)) { await page.keyboard.up(k); held.delete(k); }
  for (const k of keys) if (k && !held.has(k)) { await page.keyboard.down(k); held.add(k); }
};
let levelUps = 0;
let paused = false;
let photographed = { play: false, levelup: false };
let s = await state();
while (s.scene === 'play' && s.v.time < minutes * 60) {
  if (s.cards) {
    await hold();
    if (!photographed.levelup) { await sleep(300); await shot('4-levelup'); photographed.levelup = true; }
    log(`  level ${s.v.level} at ${s.v.time} s: ${s.v.c1Name} / ${s.v.c2Name} / ${s.v.c3Name} → takes ${s.v.c1Name}`);
    // (Several levels in a row open the choice again at once: the loop just takes the next one.)
    await tap(360, 485);
    await sleep(700);
  } else {
    if (!paused && s.v.time >= 75) {
      await hold();
      await tap(645, 75);
      await sleep(600);
      await shot('5-pause');
      await tap(360, 470);
      paused = true;
      await sleep(300);
    }
    if (!photographed.play && s.v.time >= 100) { await shot('3-play'); photographed.play = true; }
    const { fx, fy } = await way();
    await hold(fx > 0.2 ? 'ArrowRight' : fx < -0.2 ? 'ArrowLeft' : null, fy > 0.2 ? 'ArrowDown' : fy < -0.2 ? 'ArrowUp' : null);
  }
  await sleep(150);
  s = await state();
}
await hold();
const ran = s.v.time;
levelUps = s.v.level - 1;
log(`after ${ran} s of play: level ${s.v.level}, ${levelUps} level-ups, ${s.v.kills} kills, hp ${Math.round(s.v.hp)}, ${s.enemies} enemies, scene ${s.scene}`);
// Then it gives up, from the pause menu (a level reached just then still needs its card first).
for (let i = 0; i < 40 && s.scene === 'play'; i++) {
  if (s.cards) {
    await tap(360, 485);
    await sleep(700);
  } else {
    await tap(645, 75);
    await sleep(600);
    await tap(360, 960);
    await sleep(800);
  }
  s = await state();
}
await settle();
await shot('6-gameover');
log(`ended in "${s.scene}" with ${s.v.gold} gold (+${s.v.bank} this run)`);

// To the shop; buy Might.
await tap(360, 970);
s = await until((x) => x.scene === 'shop');
s = await settle();
const before = s.v.gold;
await tap(360, 360);
s = await until((x) => x.v['shop.might'] === 1, 20).catch(() => null);
await sleep(600);
await shot('7-shop');
const bought = Boolean(s);
log(bought ? `bought Might: gold ${before} → ${s.v.gold}` : `could not buy Might with ${before} gold`);
await browser.close();

const ok = ran >= minutes * 60 && levelUps >= 3 && bought && errors.length === 0;
console.log(JSON.stringify({ game: 'night-survivors', played: ran, levelUps, bought, errors }));
console.log(ok ? 'PASS' : 'FAIL');
process.exit(ok ? 0 : 1);
