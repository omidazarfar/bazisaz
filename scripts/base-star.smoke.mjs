// The fourth base game (examples/base-games/star-hopper, a side-view platformer held sideways): it is valid, has its
// title, level select, 12 levels and ending, every hero can double-jump (the owner's ask, 2026-12-22), the art is from
// the library with its licences, 1-1 is won by its route with every star, and a careless player loses 2-1.
// Run `npm run build` first.   node scripts/base-star.smoke.mjs
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from './lib.mjs';
import { loadEngine } from './catalogue/build.mjs';
import { route } from './route.mjs';

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const dir = resolve(root, 'examples/base-games/star-hopper');
const project = JSON.parse(readFileSync(resolve(dir, 'game.json'), 'utf8'));
const engine = await loadEngine();
const problems = engine.validate.validateProject(project);
await engine.close();
check('the base game is valid', problems.length === 0, JSON.stringify(problems).slice(0, 400));
check('landscape, a title, a level select, 12 levels and an ending', project.meta.orientation === 'landscape' && ['title', 'select', 'end', ...Array.from({ length: 12 }, (_, i) => `l${i + 1}`)].every((id) => project.scenes.some((s) => s.id === id)));
const heroes = project.scenes.filter((s) => /^l\d+$/.test(s.id)).map((s) => s.objects.find((o) => o.id === `${s.id}-hero`));
check('every level\'s hero double-jumps', heroes.length === 12 && heroes.every((h) => h?.behaviors.some((b) => b.type === 'jumper' && b.maxJumps === 2)));
check('art from the library, each pack with its licence', existsSync(resolve(dir, 'art/LICENSE.txt')) && existsSync(resolve(dir, 'art/sound-packs/prehistoric-platformer/LICENSE.txt')));
const won = await route(project, JSON.parse(readFileSync(resolve(dir, 'build/routes/1-1.json'), 'utf8')));
check('1-1 won by its route with every star and every heart', won.result === 'won' && won.values.sn === 3 && won.values.hp === 3, won.text?.slice(0, 300));
const careless = await route(project, { hero: 'l5-hero', scene: 'l5', goal: { variable: 'won', op: '==', value: 1 }, fail: { variable: 'won', op: '==', value: 2 }, stopWhenSentBack: false, steps: [['right', 0], ...Array.from({ length: 80 }, () => [['jump', 8], ['wait', 36]]).flat()], seconds: 60 });
check('a careless player (right held, jumping all the time) loses 2-1', careless.result === 'lost', careless.text?.slice(0, 300));
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
