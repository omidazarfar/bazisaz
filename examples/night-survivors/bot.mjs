// A bot that plays Night Survivors from the title screen the way a player would: Play, the Knight, walking round
// in a square with the arrow keys (the weapons fire on their own), taking the first card at each level-up,
// opening the pause menu once; after three minutes it stands still until it falls, then buys something in the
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
  return { scene: s.scene, time: s.time, v: s.variables, paused: window.__game.paused, enemies: s.entities.filter((e) => e.tags.includes('enemy')).length, cards: s.entities.some((e) => e.tags.includes('lvlui') && e.visible) };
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

// Walk round a square (right, down, left, up), so the gems left behind are picked up on the next lap.
const KEYS = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'];
let leg = 0;
let legStart = Date.now();
let held = null;
const hold = async (key) => {
  if (held === key) return;
  if (held) await page.keyboard.up(held);
  held = key;
  if (key) await page.keyboard.down(key);
};
let levelUps = 0;
let paused = false;
let photographed = { play: false, levelup: false };
let s = await state();
while (s.scene === 'play' && s.v.time < minutes * 60) {
  if (s.cards) {
    await hold(null);
    if (!photographed.levelup) { await sleep(300); await shot('4-levelup'); photographed.levelup = true; }
    log(`  level ${s.v.level} at ${s.v.time} s: ${s.v.c1Name} / ${s.v.c2Name} / ${s.v.c3Name} → takes ${s.v.c1Name}`);
    await tap(360, 485);
    levelUps += 1;
    await until((x) => !x.cards);
  } else {
    if (!paused && s.v.time >= 75) {
      await hold(null);
      await tap(645, 75);
      await sleep(600);
      await shot('5-pause');
      await tap(360, 470);
      paused = true;
      await sleep(300);
    }
    if (!photographed.play && s.v.time >= 100) { await shot('3-play'); photographed.play = true; }
    if (Date.now() - legStart > 1300) { leg = (leg + 1) % 4; legStart = Date.now(); }
    await hold(KEYS[leg]);
  }
  await sleep(150);
  s = await state();
}
await hold(null);
const ran = s.v.time;
log(`after ${ran} s of play: level ${s.v.level}, ${levelUps} level-ups, ${s.v.kills} kills, hp ${Math.round(s.v.hp)}, ${s.enemies} enemies, scene ${s.scene}`);
// Stand still until the enemies win.
for (let i = 0; i < 4000 && s.scene === 'play'; i++) {
  // A level reached while waiting still needs a card.
  if (s.cards) {
    await tap(360, 485);
    levelUps += 1;
    await until((x) => !x.cards);
  }
  await sleep(150);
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
