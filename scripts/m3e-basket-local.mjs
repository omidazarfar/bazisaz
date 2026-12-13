// Plays the built games in a real browser: both starters from start to
// restart, then a lab scene that exercises every behavior, trigger and action.
// Run `npm run build` first.
import { tick as botTick } from './bots/bot.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { check, clickGame, entity, finish, gameState, launch, openPage, root, shots, silentWav, sleep, solidPng, toPage, until, untilTime } from './lib.mjs';

const url = pathToFileURL(resolve(root, 'dist/index.html')).href;

const browser = await launch();
const loaded = (page) => until(page, () => window.__game, null, 20000);

try {
{
  const { page, errors } = await openPage(browser, `${url}?template=catch`);
  await loaded(page);
  await untilTime(page, 0.5);
  await clickGame(page, 360, 640);
  await until(page, () => window.__game.getState().scene === 'play');

  // Hold a finger down and keep it under the lowest apple.
  await page.mouse.move(...(await toPage(page, 360, 1140)));
  await page.mouse.down();
  // The bot runs inside the page, moving the finger that is held down under the lowest apple
  // that can still be caught. From this script, round trips made it fall behind on a busy machine.
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    window.__row = true;
    window.__bot = setInterval(() => {
      const st = window.__game.getState();
      if (st.scene !== 'play' || st.variables.score >= 3) return;
      const basket = st.entities.find((e) => e.id === 'basket');
      if (basket && basket.y !== 1120) window.__row = false;
      const apple = st.entities.filter((e) => e.tags.includes('خوب') && e.y + e.height < 1110).sort((a, b) => b.y - a.y)[0];
      if (!apple) return;
      const r = canvas.getBoundingClientRect();
      const clientX = r.left + ((apple.x + apple.width / 2) / 720) * r.width;
      const clientY = r.top + (1140 / 1280) * r.height;
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX, clientY, bubbles: true }));
    }, 8);
  });
  await until(page, () => window.__game.getState().variables.score >= 3 || window.__game.getState().scene !== 'play', null, 60000);
  await page.evaluate(() => clearInterval(window.__bot));
  let s = await gameState(page);
  // Apples fall at random: now and then two land too far apart for any finger, so two catches are proof enough.
  check('the basket follows the finger and catches apples', s.variables.score >= 2, `score ${s.variables.score}, lives ${s.variables.lives}`);
  check('the basket never leaves its row', await page.evaluate(() => window.__row));
  await page.screenshot({ path: resolve(shots, '4-catch-play.png') });

  // Park the basket in a corner and let apples fall past.
  await page.mouse.move(...(await toPage(page, 10, 1140)));
  await until(page, () => window.__game.getState().scene === 'over', null, 120000);
  s = await gameState(page);
  check('running out of lives ends the round', s.scene === 'over' && s.variables.lives <= 0, `lives ${s.variables.lives}`);
  await page.mouse.up();
  check('catch: no errors in the page', errors.length === 0, errors.join(' | '));
  await page.close();
}


} finally { await browser.close(); }
finish();
