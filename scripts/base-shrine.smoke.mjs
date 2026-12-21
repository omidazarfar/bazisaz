// The third base game (examples/base-games/shrine-guard, a tower defense): it is valid, its parts are there, and a
// scripted lab session goes from the title to map 1, builds an archer with two taps on its card (the card, an object
// of the open build screen, takes the taps; the pad under it does not), turns on 2x, starts wave 1 and sees foes die.
// Run `npm run build` first.   node scripts/base-shrine.smoke.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { root } from './lib.mjs';
import { loadEngine } from './catalogue/build.mjs';

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const file = resolve(root, 'examples/base-games/shrine-guard/game.json');
const project = JSON.parse(readFileSync(file, 'utf8'));
const engine = await loadEngine();
const problems = engine.validate.validateProject(project);
check('the base game is valid', problems.length === 0, JSON.stringify(problems).slice(0, 400));
await engine.close();
const scene = (id) => project.scenes.find((s) => s.id === id);
check('a title, a map select and three maps', ['title', 'maps', 'play1', 'play2', 'play3'].every(scene));
const play1 = scene('play1');
check('map 1 has 11 pads and a build panel of four cards on a screen', play1.objects.filter((o) => o.tags.includes('spot')).length === 11 && play1.objects.filter((o) => o.tags.includes('card') && o.screen === 'build').length === 4);

// A scripted session, by the game's own buttons (positions from build/features.py).
let frame = 0;
const steps = [];
const advance = (frames, tap) => { steps.push({ operation: 'advance', frames, ...(tap ? { inputs: [{ frame, type: 'tap', x: tap[0], y: tap[1] }] } : {}) }); frame += frames; };
const look = (variables, entityIds = []) => steps.push({ operation: 'observe', mode: 'state', variables, entityIds, fields: ['values', 'visible'], diagnostics: [] });
const expect = (path, op, value) => steps.push({ operation: 'assert', path, op, value });
advance(40); look(['coins']); expect('scene', 'eq', 'title');
advance(60, [360, 1040]); look(['coins']); expect('scene', 'eq', 'maps');
advance(70, [360, 298]); look(['coins', 'lives', 'wave']); expect('scene', 'eq', 'play1'); expect('variables.coins', 'eq', 220); expect('variables.lives', 'eq', 20);
advance(8, [336, 472]); look(['pan', 'sel']); expect('variables.pan', 'eq', 1); expect('variables.sel', 'eq', 3);
advance(8, [98, 1045]); look(['pick', 'coins', 'sel']); expect('variables.pick', 'eq', 1); expect('variables.coins', 'eq', 220); expect('variables.sel', 'eq', 3);
advance(8, [98, 1045]); look(['coins', 'pan'], ['m1-sp3']); expect('variables.coins', 'eq', 150); expect('variables.pan', 'eq', 0); expect('entities.0.values.k', 'eq', 1);
advance(6, [581, 62]); look(['spd']); expect('variables.spd', 'eq', 2);
advance(30, [565, 1212]); look(['wave', 'run']); expect('variables.wave', 'eq', 1);
advance(900); look(['kills', 'lives', 'wave']); expect('variables.kills', 'gt', 0); expect('variables.lives', 'gt', 0);
steps.push({ operation: 'close' });

const dir = mkdtempSync(join(tmpdir(), 'shrine-'));
writeFileSync(join(dir, 'script.json'), JSON.stringify({ version: 1, steps }));
let out = '';
try { out = execFileSync(process.execPath, [resolve(root, 'scripts/game.mjs'), 'playtest', file, '--script', join(dir, 'script.json'), '--out', join(dir, 'lab')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 600000 }); } catch (e) { out = String(e.stdout ?? '') + String(e.stderr ?? ''); }
let result = null;
try { result = JSON.parse(out.trim().split('\n').at(-1)); } catch { /* reported below */ }
const asserted = result?.assertions ?? [];
check('the scripted session: title → map 1 → an archer built in two taps on its card → 2x → wave 1, foes killed', result?.ok === true && asserted.length === steps.filter((x) => x.operation === 'assert').length && asserted.every((a) => a.pass === true), JSON.stringify(result ?? out).slice(0, 1500));
check('no page errors in the session', result && !(result.errors ?? []).length, JSON.stringify(result?.errors ?? []).slice(0, 400));
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
