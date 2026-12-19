// Gaps a fresh agent met while adding stage 4 to the base game (docs/trials/2026-12-19-stage4), each closed:
//  1. the playtest lab can start in a chosen scene with chosen start values, recorded as a fixture start;
//  2. `check` does not count invisible helpers as plain shapes, and gathers a scene's unused prefabs in one line;
//  3. `export-web` without --out says what is missing (it said "needs npm install");
//  4. a desert has a weather: "sand" (blowing streaks and a warm haze; there was none, and the sand particles did not show).
// (The autoplay fixes are in autoplay.smoke.mjs.)   Run `npm run build` first.   node scripts/agent-gaps-2.smoke.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Engine } from './gametools.mjs';
import { pathToFileURL } from 'node:url';
import { launch, openPage, root } from './lib.mjs';

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const thing = (id, x, y, w, h, more = {}) => ({ id, name: id, x, y, width: w, height: h, visual: { kind: 'rect', color: '#447744' }, tags: [], visible: true, behaviors: [], ...more });
const scene = (id, name, objects = [], rules = [], prefabs = []) => ({ id, name, width: 720, height: 1280, background: null, music: null, gravity: 0, prefabs, objects, rules });
export const game = (scenes) => ({
  formatVersion: 3, meta: { name: 'Gaps 2', orientation: 'portrait', width: 720, height: 1280, background: '#223344' },
  app: { appId: 'com.example.gaps2', versionCode: 1, versionName: '1.0', icon: null },
  ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
  sound: false, assets: {}, variables: [{ name: 'level', initial: 1, saved: false }, { name: 'stage', initial: 1, saved: false }], textVariables: [{ name: 'who', initial: 'nobody', saved: false }], lists: [], startScene: 'one', scenes,
});
const stages = game([scene('one', 'Stage 1', [thing('a', 100, 100, 80, 80)]), scene('four', 'Stage 4', [thing('b', 300, 300, 80, 80)])]);

const engine = new Engine();
try {
  // 1. The lab starts where it is asked to, says so, and refuses what is not in the game.
  const start = await engine.startPlaytest(stages, { scene: 'Stage 4', values: { level: 20, who: 'crimson' } });
  const seen = (await engine.playtest('observe', { session: start.session, limit: 4, variables: ['level', 'stage'] })).observation;
  check('the lab starts in the chosen scene, with the chosen start values', JSON.stringify(seen).includes('"four"') && seen.variables?.level === 20 && seen.variables?.stage === 1, JSON.stringify(seen).slice(0, 400));
  const record = await engine.playtest('recording', { session: start.session });
  const find = (o, k) => (o && typeof o === 'object' ? (k in o ? o[k] : Object.values(o).map((x) => find(x, k)).find(Boolean)) : undefined);
  const fixture = JSON.stringify(find(record, 'fixtureStart') ?? {});
  check('the start says it is a fixture start (scene, values, the unchanged game)', start.fixtureStart?.scene === 'four' && fixture.includes('"scene":"four"') && fixture.includes('not a playthrough') && /"sourceRevision":"[0-9a-f]{64}"/.test(fixture), JSON.stringify(start.fixtureStart) + fixture);
  await engine.playtest('close', { session: start.session });
  const plain = await engine.startPlaytest(stages, {});
  check('without them the lab starts as before, with no fixture mark', !plain.fixtureStart && !JSON.stringify(await engine.playtest('recording', { session: plain.session })).includes('fixtureStart'));
  await engine.playtest('close', { session: plain.session });
  const refused = async (options) => { try { const r = await engine.startPlaytest(stages, options); await engine.playtest('close', { session: r.session }); return ''; } catch (e) { return String(e.message); } };
  const noScene = await refused({ scene: 'Stage 9' }), noValue = await refused({ values: { speed: 3 } });
  check('a scene or value the game does not have is refused in plain words', noScene.includes('"Stage 9" is not in the game') && noScene.includes('one, four') && noValue.includes('no value "speed"'), noScene + ' / ' + noValue);
} finally {
  await engine.close();
}

// 2. check: an invisible hit area is not "unfinished art"; four unused prefabs are one line, not four.
const cli = (...a) => { try { return execFileSync(process.execPath, [resolve(root, 'scripts/game.mjs'), ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: process.env }); } catch (e) { return String(e.stdout ?? '') + String(e.stderr ?? ''); } };
const dir = mkdtempSync(join(tmpdir(), 'gaps2-'));
const helpers = game([scene('one', 'Stage 1', [
  thing('hero', 300, 600, 80, 80, { tags: ['player'], behaviors: [{ type: 'steer', speed: 300, control: 'stick', upTag: '', downTag: '', leftTag: '', rightTag: '', face: false }] }),
  thing('foe-hitarea', 500, 300, 120, 120, { tags: ['enemy'], opacity: 0, behaviors: [{ type: 'chase', targetTag: 'player', speed: 60 }] }),
], [], ['p1', 'p2', 'p3', 'p4'].map((id) => thing(id, 0, 0, 40, 40, { tags: ['enemy'] })))]);
writeFileSync(join(dir, 'helpers.json'), JSON.stringify(helpers));
const said = cli('check', join(dir, 'helpers.json'));
check('check does not count an invisible hit area as a plain shape (the hero and four prefabs are)', /plain shape[^:]*: 5\b/.test(said) && !said.includes('foe-hitarea:'), said);
check('check says four unused prefabs in one line', said.includes('4 prefabs are never made in this scene: "p1", "p2", "p3", "p4"') && !said.includes('Prefab "p1" is never made'), said);

// 3. A command used without a flag it needs says which command and how it is used.
const noOut = cli('export-web', join(dir, 'helpers.json'));
check('export-web without --out names the command and its --out, not npm install', noOut.includes('export-web: a file or a flag is missing') && noOut.includes('--out <game.zip>') && !noOut.includes('npm install'), noOut);

// 4. Weather "sand": streaks blown across and a warm haze, and it moves.
const browser = await launch();
try {
  const desert = game([{ ...scene('one', 'Desert', [thing('hero', 300, 600, 80, 80, { tags: ['player'] })]), weather: 'sand' }]);
  const { page, errors } = await openPage(browser, pathToFileURL(resolve(root, 'dist/index.html')).href, { project: desert, manual: true });
  await page.waitForFunction(() => window.__game, { timeout: 60000 });
  const look = () => page.evaluate(() => { window.__game.stepManualFrame(1 / 60); return window.__game.getState().weather; });
  const a = await look();
  for (let i = 0; i < 30; i++) await look();
  const b = await look();
  check('weather "sand" blows: streaks and haze, and no page errors', a.kind === 'sand' && a.drops >= 100 && a.fog >= 3 && b.drops === a.drops && errors.length === 0, JSON.stringify({ a, b, errors }));
} finally {
  await browser.close();
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
