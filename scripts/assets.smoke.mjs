// Kenney's pack in the library, intent search, state pairs, and the restricted-mode provenance check
// (milestone "Good by default", increment E). Needs `npm run build` and Chrome.
import { blankGame, Engine } from './gametools.mjs';
import { check, finish } from './lib.mjs';

const engine = new Engine();
try {
  const lib = await engine.agent('library');
  check('the library lists Kenney pictures with families', lib.pack.length > 100 && lib.pack.some((e) => e.family === 'door'), String(lib.pack.length));
  const families = new Set(lib.pack.map((e) => e.family));
  check('families cover doors, locks, keys, levers, switches, hazards, flags, signs, springs, characters and enemies', ['door', 'lock', 'key', 'lever', 'switch', 'hazard', 'flag', 'sign', 'spring', 'character', 'enemy', 'collectible'].every((f) => families.has(f)), [...families].join(','));
  const door = lib.pack.find((e) => e.id === 'kenney:door_closed');
  check('a closed door knows its open state', door?.states?.open === 'kenney:door_open', JSON.stringify(door?.states));
  const sw = lib.pack.find((e) => e.id === 'kenney:switch_blue');
  check('a switch knows its pressed state', sw?.states?.pressed === 'kenney:switch_blue_pressed');
  const ids = lib.pack.map((e) => e.id);
  check('every state named is itself a picture', lib.pack.every((e) => !e.states || Object.values(e.states).every((id) => ids.includes(id))), lib.pack.flatMap((e) => Object.values(e.states ?? {}).filter((id) => !ids.includes(id))).join(','));
  const top = async (q) => (await engine.agent('searchPictures', q)).slice(0, 5);
  const gate = await top('gate');
  check('"gate" finds doors or locks first', gate.length && /door|lock/.test(gate[0]), gate.join(','));
  const plate = await top('pressure plate');
  check('"pressure plate" finds switches', plate.some((id) => id.includes('switch')), plate.join(','));
  const danger = await top('danger');
  check('"danger" finds hazards', danger.some((id) => /spike|saw|lava|bomb|fireball/.test(id)), danger.join(','));
  const checkpoint = await top('checkpoint');
  check('"checkpoint" finds flags', checkpoint.some((id) => id.includes('flag')), checkpoint.join(','));

  let p = blankGame('Assets lab');
  let made = await engine.agent('picture', p, 'kenney:door_closed');
  check('use_picture stores a Kenney frame cut to its content', !made.error && made.visual.kind === 'image' && made.width > 0 && Object.keys(made.project.assets).some((k) => k.startsWith('kenney-door-closed')), JSON.stringify(made.visual));
  p = made.project;
  made = await engine.agent('picture', p, 'kenney:character_beige');
  check('a Kenney character comes with walk, jump and hurt poses', !made.error && made.visual.moveFrames?.length >= 2 && made.visual.airFrames?.length && made.visual.flip, JSON.stringify(made.visual).slice(0, 200));
  p = made.project;
  made = await engine.agent('picture', p, 'kenney:slime_normal');
  check('a Kenney enemy is animated', !made.error && made.visual.frames?.length >= 1, JSON.stringify(made.visual));
  p = made.project;
  made = await engine.agent('picture', p, 'star');
  p = made.project;

  let origins = await engine.agent('provenance', p);
  check('restricted mode: library and pack pictures are recognised', origins.length > 3 && origins.every((a) => ['library', 'pack', 'pack-trimmed'].includes(a.origin)), JSON.stringify(origins.filter((a) => !['library', 'pack', 'pack-trimmed'].includes(a.origin))));
  const svg = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>').toString('base64');
  const forged = { ...p, assets: { ...p.assets, 'my-gate': { type: 'image', src: svg }, 'art-star': { type: 'image', src: p.assets['kenney-door-closed-trim']?.src ?? svg } } };
  origins = await engine.agent('provenance', forged);
  check('restricted mode: a custom SVG is named foreign', origins.find((a) => a.key === 'my-gate')?.origin === 'foreign');
  check('restricted mode: a picture named like the library but different is named changed', origins.find((a) => a.key === 'art-star')?.origin === 'changed', JSON.stringify(origins.find((a) => a.key === 'art-star')));
  made = await engine.agent('picture', blankGame('x'), 'kenney:spikes');
  const untrimmed = await engine.agent('provenance', { ...blankGame('x'), assets: { 'kenney-spikes': { type: 'image', src: 'data:image/png;base64,AAAA' } } });
  check('restricted mode: an untrimmed Kenney frame is compared byte for byte', untrimmed[0]?.origin === 'changed', JSON.stringify(untrimmed));
} finally {
  await engine.close();
}
finish();
