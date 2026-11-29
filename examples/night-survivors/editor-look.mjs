// Night Survivors in the editor: the play scene's rules tab (how long the list is) and the scene itself.
//   node examples/night-survivors/editor-look.mjs   → shots/editor-rules.png, shots/editor-scene.png
import { readFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { launch, openPage, root, sleep } from '../../scripts/lib.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const project = JSON.parse(readFileSync(resolve(root, 'examples/night-survivors.json'), 'utf8'));
const browser = await launch();
const { page } = await openPage(browser, pathToFileURL(resolve(root, 'dist-editor/editor.html')).href, { viewport: { width: 1440, height: 900 } });
await page.waitForFunction(() => window.__editor && window.__game, { timeout: 60000 });
await page.evaluate((p) => window.__editor.open(p), project);
await sleep(500);
// The scene list at the top of the left panel, as a person would pick "Play" in it.
await page.evaluate(() => {
  const select = [...document.querySelectorAll('select')].find((s) => [...s.options].some((o) => o.value === 'play'));
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(select, 'play');
  select.dispatchEvent(new Event('change', { bubbles: true }));
});
await sleep(300);
const sceneId = await page.evaluate(() => window.__editor.getState().sceneId);
await page.screenshot({ path: resolve(here, 'shots', 'editor-scene.png') });
await page.click('[data-panel-tab="rules"]');
await sleep(500);
const size = await page.evaluate(() => {
  const list = document.querySelector('.rules');
  const panel = list?.closest('.panel') ?? list?.parentElement;
  return { cards: document.querySelectorAll('.rules .rule').length, listHeight: list?.scrollHeight ?? 0, panelHeight: panel?.clientHeight ?? 0 };
});
await page.screenshot({ path: resolve(here, 'shots', 'editor-rules.png') });
console.log(JSON.stringify({ sceneId, ...size, screens: +(size.listHeight / Math.max(1, size.panelHeight)).toFixed(1) }));
await browser.close();
