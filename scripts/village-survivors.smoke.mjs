// Village Survivors, the base game (2026-12-16): the project is valid, the hero cannot walk through a house, walkers go
// round it, and each boss shows a warning before its own attack. (`village-survivors.sim.mjs` plays whole runs.)
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { launch, openPage, root } from './browser.mjs';
import { loadEngine } from './catalogue/build.mjs';

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const project = JSON.parse(readFileSync(resolve(root, 'examples/village-survivors.json'), 'utf8'));
const engine = await loadEngine();
check('the game is valid', engine.validate.validateProject(project).length === 0);
await engine.close();
const play = project.scenes.find((s) => s.id === 'play');
check('houses, ruins and big stumps have solid feet', play.objects.filter((o) => o.tags?.includes('wall')).length >= 20);
check('the hero has a body that stops at walls', ['pl-c1', 'pl-c2'].every((id) => play.prefabs.find((p) => p.id === id).behaviors.some((b) => b.type === 'body' && b.solidTag === 'wall')));
check('walking enemies go round walls', ['en-slime', 'en-skel', 'boss1', 'boss2'].every((id) => play.prefabs.find((p) => p.id === id).behaviors.some((b) => b.type === 'chase' && b.avoidTag === 'wall')));
check('each boss has its own attack with a warning', ['boss1', 'boss2'].every((id) => play.prefabs.find((p) => p.id === id).behaviors.some((b) => b.type === 'attack' && b.telegraph >= 0.8)));

project.startScene = 'play';
const browser = await launch();
try {
  const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project, viewport: { width: 390, height: 844 }, freshStorage: true, manual: true });
  await page.waitForFunction(() => window.__game, { timeout: 60000 });
  const seen = await page.evaluate(() => {
    const g = window.__game, step = (n) => { for (let i = 0; i < n; i++) g.stepManualFrame(1 / 60); };
    const key = (code, d) => document.body.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
    step(30);
    const hero = g.entities.find((e) => e.def.tags.includes('player'));
    const wall = g.entities.filter((e) => e.def.tags.includes('wall')).find((w) => w.width > 100);
    hero.x = wall.x - hero.width - 60; hero.y = wall.y + wall.height / 2 - hero.height / 2;
    key('ArrowRight', true); step(120); key('ArrowRight', false);
    const stopped = hero.x + hero.width - wall.x;
    // a boss: its warning comes before its strike
    g.variables.set('time', 148); g.variables.set('hp', 100000); g.variables.set('maxHp', 100000);
    const phases = []; for (let i = 0; i < 60 * 30 && !(phases.includes('telegraph') && phases.includes('active')); i++) {
      const card = g.entities.find((e) => e.def.tags.includes('card1') && e.visible && e.def.visual.kind === 'image' && e.width > 300);
      if (card) g.tap(card.x + card.width / 2, card.y + card.height / 2);
      g.stepManualFrame(1 / 60);
      const b = g.entities.find((e) => e.def.tags.includes('boss1') && e.alive);
      if (b?.values.get('warning') === 1 && !phases.includes('telegraph')) phases.push('telegraph');
      if (b?.values.get('attacking') === 1 && phases.includes('telegraph') && !phases.includes('active')) phases.push('active');
    }
    return { stopped, phases };
  });
  check('the hero stops at the foot of a house (inside it by less than a third of its width)', seen.stopped < 28 && seen.stopped > -4, JSON.stringify(seen));
  check('the first boss warns, then strikes', seen.phases.includes('telegraph') && seen.phases.includes('active'), JSON.stringify(seen.phases));
  check('no page errors', errors.length === 0, errors.join(' | '));
} finally { await browser.close(); }
if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('All checks passed.');
process.exit(0);
