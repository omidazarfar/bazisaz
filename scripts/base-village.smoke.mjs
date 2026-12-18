// The first base game (examples/base-games/village-survivors): it is valid, its parts are there, and the ready-made
// player plays its first stage for a minute without an error, pressing the special-attack button.
// Run `npm run build` first.   node scripts/base-village.smoke.mjs
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from './lib.mjs';
import { loadEngine } from './catalogue/build.mjs';
import { autoplay } from './autoplay.mjs';

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const dir = resolve(root, 'examples/base-games/village-survivors');
const project = JSON.parse(readFileSync(resolve(dir, 'game.json'), 'utf8'));
const engine = await loadEngine();
const problems = engine.validate.validateProject(project);
check('the base game is valid', problems.length === 0, JSON.stringify(problems).slice(0, 400));
await engine.close();
const scene = (id) => project.scenes.find((s) => s.id === id);
check('three stages, a shop and a choice of three ninjas', ['play', 'play2', 'play3', 'shop', 'choose'].every(scene) && ['pl-c1', 'pl-c2', 'pl-c3'].every((id) => scene('play').prefabs.some((p) => p.id === id)));
check('stage 2 has a shrine to guard, stage 3 totems and a signpost to them', scene('play2').objects.some((o) => o.tags.includes('shrine')) && scene('play3').prefabs.some((p) => p.id === 'totem') && scene('play3').objects.some((o) => o.id === 'compass'));
check('the special-attack button is hidden until the meter is full', scene('play').objects.find((o) => o.id === 'sp-btn')?.visible === false);
const plan = JSON.parse(readFileSync(resolve(dir, 'autoplay-plan.json'), 'utf8'));
const r = await autoplay(project, { ...plan, seconds: 60, set: { char: 2 } });
check('the ready-made player plays a minute of stage 1 with no error', r.status === 'ok' && r.errors.length === 0 && r.scene === 'Stage 1', r.text);
check('it gets the special attack and uses it', r.pressed >= 1, r.text);
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
