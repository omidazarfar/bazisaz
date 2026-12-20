// Gaps a fresh agent met while adding a fourth ninja to the base game (docs/trials/2026-12-20-night-ninja), closed:
//  1. start values (lab, autoplay) hold over the first scene's own start rules (a reset of everything, of a clock),
//     and the lab and autoplay say which ones a rule had changed;
//  2. autoplay answers a scene with no hero (game over with RETRY) like a paused screen, and says when it is stuck;
//  3. autoplay puts health lost only on what can hurt (an avoided group, or a group a rule names while it takes health),
//     never on the hero's own things lying on it; --values-out writes every value at the end;
//  4. lab pictures at 2x; lab assertions read value names with dots ("lvl.19");
//  5. export-web --check opens the export like a phone and says whether it runs.
// Run `npm run build` first.   node scripts/agent-gaps-3.smoke.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Engine } from './gametools.mjs';
import { autoplay } from './autoplay.mjs';
import { evaluateAssertion } from './playtest-script.mjs';
import { launch, root } from './lib.mjs';

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const thing = (id, x, y, w, h, more = {}) => ({ id, name: id, x, y, width: w, height: h, visual: { kind: 'rect', color: '#447744' }, tags: [], visible: true, behaviors: [], ...more });
const scene = (id, name, objects = [], rules = [], prefabs = []) => ({ id, name, width: 720, height: 1280, background: null, music: null, gravity: 0, prefabs, objects, rules });
const game = (scenes, variables) => ({
  formatVersion: 3, meta: { name: 'Gaps 3', orientation: 'portrait', width: 720, height: 1280, background: '#223344' },
  app: { appId: 'com.example.gaps3', versionCode: 1, versionName: '1.0', icon: null },
  ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
  sound: false, assets: {}, variables, textVariables: [], lists: [], startScene: scenes[0].id, scenes,
});
const steer = { type: 'steer', speed: 0, control: 'stick', upTag: '', downTag: '', leftTag: '', rightTag: '', face: false };
const hero = () => thing('hero', 320, 600, 80, 80, { tags: ['player'], behaviors: [steer] });
const values = (...names) => names.map((name) => ({ name, initial: 0, saved: false }));

// 1. A stage that resets everything and its clock when it starts.
const resets = game([scene('play', 'Stage', [hero()], [{ id: 'begin', when: { type: 'start' }, condition: null, then: [{ type: 'resetVariables' }, { type: 'setVariable', name: 'clock', op: 'set', amount: 0 }] }])], values('level', 'clock', 'lvl.19'));
const engine = new Engine();
try {
  const lab = await engine.startPlaytest(resets, { values: { level: 20, clock: 50, 'lvl.19': 1 }, pictureScale: 2 });
  const first = await engine.playtest('advance', { session: lab.session, frames: 2 });
  const seen = await engine.playtest('observe', { session: lab.session, mode: 'screenshot', variables: ['level', 'clock', 'lvl.19'] });
  check('lab start values hold over a start rule that resets everything and the clock', seen.observation.variables?.level === 20 && seen.observation.variables?.clock === 50, JSON.stringify(seen.observation.variables));
  // (resetVariables goes back to the first values, which the start values are too: only the clock was changed.)
  check('the first advance says which values a start rule had changed', /changed clock \(to 0\)/.test(first.note ?? '') && !/level/.test(first.note ?? ''), first.note);
  const record = JSON.stringify(await engine.playtest('recording', { session: lab.session }));
  check('the recording keeps them as fixtureStart.kept', record.includes('"kept":[{"name":"clock","ruleSet":0}]'), record.slice(record.indexOf('fixtureStart'), record.indexOf('fixtureStart') + 300));
  const png = seen.png;
  check('pictureScale 2: lab pictures at twice the pixels (720 wide for the 360-wide design layout)', png && png.readUInt32BE(16) === 720, png && png.readUInt32BE(16));
  check('a lab assertion reads a value named with a dot ("variables.lvl.19")', evaluateAssertion(seen.observation, { path: 'variables.lvl.19', op: 'eq', value: 1 }).pass, JSON.stringify(seen.observation.variables));
  await engine.playtest('close', { session: lab.session });
} finally {
  await engine.close();
}

const browser = await launch();
try {
  const plan = { player: 'player', health: 'hp', avoid: [], seconds: 4, set: { level: 20, clock: 50 } };
  const held = await autoplay(resets, plan, { browser });
  check('autoplay start values hold over the start rules too, and it says so', held.values.level === 20 && held.values.clock === 50 && held.kept.some(([n]) => n === 'clock') && held.text.includes('your start values were put back'), held.text);

  // 2. Game over with RETRY: no hero there, not paused.
  const retry = game([
    scene('play', 'Play', [hero()], [{ id: 'die', when: { type: 'every', seconds: 1 }, condition: null, then: [{ type: 'goToScene', scene: 'over' }] }]),
    scene('over', 'Game over', [thing('retry', 260, 600, 200, 100, { fixed: true })], [{ id: 'again', when: { type: 'tapObject', target: { by: 'id', id: 'retry' } }, condition: null, then: [{ type: 'setVariable', name: 'retries', op: 'add', amount: 1 }, { type: 'goToScene', scene: 'play' }] }]),
  ], values('retries', 'hp'));
  const again = await autoplay(retry, { player: 'player', screens: [{ ids: ['retry'] }], end: [{ variable: 'retries', op: '>=', value: 2, result: 'won' }], seconds: 30 }, { browser });
  check('autoplay presses RETRY on a game-over scene (no hero, not paused)', again.result === 'won', again.text);
  const sits = await autoplay(retry, { player: 'player', screens: [], seconds: 30 }, { browser });
  check('with nothing to press there, it says it is stuck on a scene with no hero', sits.result === 'stuck' && sits.text.includes('a scene with no hero'), sits.text);

  // 3. The hero's own caltrop lies on it; an enemy touching it is what a rule uses to take health.
  const hurt = game([scene('play', 'Play', [hero(), thing('foe', 330, 610, 60, 60, { tags: ['enemy'] })], [
    { id: 'drop', when: { type: 'start' }, condition: null, then: [{ type: 'spawn', prefab: 'caltrop', at: { by: 'id', id: 'hero' } }] },
    { id: 'contact', when: { type: 'every', seconds: 0.5 }, condition: { of: { by: 'tag', tag: 'player' }, touching: 'enemy', name: '', op: '==', value: 1 }, then: [{ type: 'setVariable', name: 'hp', op: 'subtract', amount: 5 }] },
  ], [thing('caltrop', 0, 0, 90, 90, { tags: ['caltrop'] })])], [{ name: 'hp', initial: 100, saved: false }]);
  const blamed = await autoplay(hurt, { player: 'player', health: 'hp', avoid: [], seconds: 4 }, { browser });
  const causes = blamed.damage.Play ?? {};
  check('health lost is put on the enemy a rule names, never on the hero\'s own caltrop', causes.enemy > 0 && !causes.caltrop, JSON.stringify(causes));
} finally {
  await browser.close();
}

// --values-out and export-web --check, from the command line.
const dir = mkdtempSync(join(tmpdir(), 'gaps3-'));
const file = join(dir, 'game.json');
writeFileSync(file, JSON.stringify(resets));
const cli = (...a) => { try { return execFileSync(process.execPath, [resolve(root, 'scripts/game.mjs'), ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: process.env }); } catch (e) { return String(e.stdout ?? '') + String(e.stderr ?? ''); } };
writeFileSync(join(dir, 'plan.json'), JSON.stringify({ player: 'player', seconds: 2 }));
cli('autoplay', file, join(dir, 'plan.json'), '--set', 'level=7', '--values-out', join(dir, 'end.json'));
const dumped = existsSync(join(dir, 'end.json')) ? JSON.parse(readFileSync(join(dir, 'end.json'), 'utf8')) : null;
check('autoplay --values-out writes every value at the end', dumped?.values?.level === 7 && 'clock' in dumped.values, JSON.stringify(dumped));
const exported = cli('export-web', file, '--out', join(dir, 'game.zip'), '--check', '--plain');
const result = (() => { try { return JSON.parse(exported.trim().split('\n').at(-1)); } catch { return null; } })();
check('export-web --check opens the export, says it runs, with no network request, and leaves a picture', result?.check?.runs === true && result.check.networkRequests === 0 && existsSync(result.check.picture), exported);

// The catalogue now carries the notes of spawn's placement fields.
const catalogue = readFileSync(resolve(root, 'docs/agents/catalogue.md'), 'utf8');
const spawn = catalogue.slice(catalogue.indexOf('### spawn'), catalogue.indexOf('### ', catalogue.indexOf('### spawn') + 5));
check('the catalogue explains spawn\'s apart and scatter', /`apart` \| `number` \|  \| At least this far/.test(spawn) && /`scatter` \| `number` \|  \| Each try moves/.test(spawn));

console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
