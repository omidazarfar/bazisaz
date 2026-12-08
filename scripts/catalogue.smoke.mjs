// The block catalogue for AI agents (docs/agents/, Phase 1 of the agent plan) and the checks' messages. No build and
// no browser: the engine's modules are loaded in Node through Vite.
//
// 1. The catalogue is what the code makes now (`npm run catalogue` writes it); every block has a purpose and an
//    example, and every example passes the strict checks in a small game.
// 2. A broken game is refused with messages that say where (scene, object, rule), what is wrong and how to fix
//    it, with the right names when a name is wrong.
// 3. The strict checks an agent's game gets find nothing in the example games and the old-format fixtures.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildCatalogue, loadEngine, sampleProject } from './catalogue/build.mjs';
import { check, finish, root } from './lib.mjs';

const engine = await loadEngine();
try {
  // ── 1. The catalogue ────────────────────────────────────────────────────
  const made = await buildCatalogue(engine);
  check('the catalogue: the code has everything it needs (a purpose and a working example for every block)', made.problems.length === 0, made.problems.slice(0, 8).join('\n'));
  const files = { 'docs/agents/catalogue.json': JSON.stringify(made.json, null, 1) + '\n', 'docs/agents/catalogue.md': made.markdown, 'src/format/blockShapes.ts': made.shapesModule };
  for (const [path, text] of Object.entries(files)) {
    let now = '';
    try {
      now = readFileSync(join(root, path), 'utf8');
    } catch {}
    check(`the catalogue: ${path} is up to date with the code (else run \`npm run catalogue\`)`, now.replace(/\r\n/g, '\n') === text.replace(/\r\n/g, '\n'));
  }
  const c = made.json;
  const { registry } = engine;
  check('the catalogue has every trigger, action and behavior of the registry', c.triggers.length === registry.TRIGGER_BLOCKS.length && c.actions.length === registry.ACTION_BLOCKS.length && c.behaviors.length === registry.BEHAVIOR_BLOCKS.length,
    `${c.triggers.length}/${registry.TRIGGER_BLOCKS.length} ${c.actions.length}/${registry.ACTION_BLOCKS.length} ${c.behaviors.length}/${registry.BEHAVIOR_BLOCKS.length}`);
  const blocks = [...c.triggers, ...c.actions, ...c.behaviors];
  const lacking = blocks.filter((b) => !b.purpose || !b.example || !b.title);
  check('every block has a purpose, an example and its editor name', lacking.length === 0, lacking.map((b) => b.type).join(', '));
  check('every visual and amount has a purpose and an example', [...c.visuals, ...c.amounts].every((v) => v.purpose && v.example !== undefined));
  check('conditions: a purpose and an example of each kind (value, object value, touching, question)', Boolean(c.condition.purpose) && c.condition.examples.length >= 4);
  const setVariable = c.actions.find((a) => a.type === 'setVariable');
  const op = setVariable.fields.find((f) => f.name === 'op');
  check('a field says its type, whether it is required and its allowed values', op.required === true && op.values.includes('add') && setVariable.fields.find((f) => f.name === 'amount').amount === true, JSON.stringify(op));
  const speed = c.behaviors.find((b) => b.type === 'chase').fields.find((f) => f.name === 'speed');
  check('a field with a slider gives its range; a field with a fallback its value when absent', speed.range?.min === 10 && c.behaviors.find((b) => b.type === 'chase').fields.find((f) => f.name === 'spread').whenAbsent === 0, JSON.stringify(speed));
  check('related blocks: send ↔ message, tween ↔ tweenDone', c.actions.find((a) => a.type === 'send').related.includes('trigger message') && c.actions.find((a) => a.type === 'tween').related.includes('trigger tweenDone'));
  check('the project structure is explained: project, scene, object, rule, variable', ['GameProject', 'Scene', 'GameObject', 'Rule', 'Variable'].every((n) => c.structure.some((s) => s.name === n && s.about)));
  // D defect: the field notes inside a nested { } (streak's fields) became the purpose of the next block (afterimage).
  const purposeOf = (t) => [...c.triggers, ...c.actions, ...c.behaviors].find((b) => b.type === t)?.purpose ?? '';
  check('a block\'s purpose is its own note, not the fields of the block before it (afterimage, show)', purposeOf('afterimage').startsWith('Afterimages:') && purposeOf('show').startsWith('Shows objects'), `${purposeOf('afterimage').slice(0, 80)} | ${purposeOf('show').slice(0, 80)}`);
  check('the readable catalogue has a section for every block', blocks.every((b) => made.markdown.includes(`\n### ${b.type}\n`)));

  // ── 2. Messages that say where, what and how to fix ─────────────────────
  const { validateProject } = engine.validate;
  const broken = (change) => {
    const p = sampleProject();
    change(p, p.scenes[0]);
    return validateProject(p, { strict: true });
  };
  const rule = (then, when = { type: 'tap' }) => ({ id: 'r1', when, condition: null, then });
  const said = (problems, ...words) => problems.some((p) => words.every((w) => p.includes(w)));
  let p = broken((_, s) => s.rules.push(rule([{ type: 'destroy', target: { by: 'id', id: 'hero' } }])));
  check('a missing object: where (scene, rule), what, the scene\'s objects and how to fix', said(p, 'scene "level-1" ("Level 1")', 'rule "r1" (when tap)', 'missing object "hero"', '"player"', '"coin"', 'Fix:'), p.join('\n'));
  p = broken((_, s) => s.rules.push(rule([{ type: 'setVariable', name: 'scroe', op: 'add', amount: 1 }])));
  check('a misspelt value: "did you mean" the right one', said(p, 'missing variable "scroe"', 'Did you mean "score"?', 'Fix: add {"name": "scroe"'), p.join('\n'));
  p = broken((_, s) => s.rules.push(rule([{ type: 'moveTowards', target: 'first' }])));
  check('an action Bazisaz does not have: where in the rule, and the nearest real ones', said(p, 'rule "r1", then[0]', 'no action of type "moveTowards"', 'Did you mean "moveTo"', 'catalogue.md'), p.join('\n'));
  p = broken((_, s) => s.rules.push(rule([], { type: 'whenTouch', a: 'first' })));
  check('a trigger Bazisaz does not have', said(p, 'no trigger of type "whenTouch"', 'Fix:'), p.join('\n'));
  p = broken((_, s) => s.objects[0].behaviors.push({ type: 'gravity' }));
  check('a behavior Bazisaz does not have: which object, which behavior', said(p, '"player", behaviors[0]', 'no behavior of type "gravity"'), p.join('\n'));
  p = broken((_, s) => s.rules.push(rule([{ type: 'spawn', prefab: 'bulet', at: 'first' }])));
  check('a missing prefab: the scene\'s prefabs, and where they go', said(p, 'missing prefab "bulet"', 'Did you mean "bullet"?', '"prefabs" (not its "objects")'), p.join('\n'));
  p = broken((_, s) => s.rules.push(rule([{ type: 'goToScene', scene: 'Game Over' }])));
  check('a scene named by its name: "did you mean" its id', said(p, 'goes to missing scene "Game Over"', 'Did you mean "game-over"?', 'not the scene\'s name'), p.join('\n'));
  p = broken((_, s) => s.rules.push(rule([{ type: 'setVariable', name: 'score', op: 'plus', ammount: 1 }])));
  check('strict: a misspelt field, a missing one, and a word not among the choices', said(p, 'field "ammount"', 'Did you mean "amount"?') && said(p, 'has no "amount"') && said(p, '"op": "plus"', '"add"'), p.join('\n'));
  p = broken((_, s) => s.objects.push({ id: 'box', name: 'Box', x: 0, y: 0, width: 10, height: 10, visual: { kind: 'square', color: '#fff' }, tags: [], visible: true, behaviors: [] }));
  check('a visual Bazisaz does not have: the kinds there are', said(p, '"box" has a visual of kind "square"', '"rect"'), p.join('\n'));
  p = broken((_, s) => s.rules.push(rule([{ type: 'call', name: 'rest' }])));
  check('a missing function: the scene\'s functions', said(p, 'calls function "rest"', 'Did you mean "reset"?'), p.join('\n'));
  p = broken((_, s) => s.rules.push(rule([{ type: 'openScreen', screen: 'shop', pause: true }])));
  check('a missing screen: the scene\'s screens', said(p, 'opens screen "shop"', '"levelup"'), p.join('\n'));
  p = broken((_, s) => s.rules.push({ id: 'r1', when: { type: 'tap' }, condition: { name: 'live', op: '>', value: 0 }, then: [] }));
  check('a condition on a misspelt value', said(p, 'missing variable "live"', 'Did you mean "lives"?'), p.join('\n'));
  p = broken((_, s) => s.rules.push({ id: 'r1', when: { type: 'tap' }, conditon: null, then: [] }));
  check('strict: a misspelt part of a rule', said(p, 'the rule has a field "conditon"', 'Did you mean "condition"?'), p.join('\n'));
  // Everything at once: every message says how to fix it.
  const all = broken((project, s) => {
    s.rules.push(rule([{ type: 'destroy', target: { by: 'id', id: 'hero' } }, { type: 'setVariable', name: 'scroe', op: 'plus', amount: { formula: 'max(1' } }, { type: 'spawn', prefab: 'x', at: 'first' }, { type: 'goToScene', scene: 'x' }, { type: 'playSound', sound: 'dingg' }, { type: 'setImage', target: 'first', asset: 'nope' }]));
    s.objects.push({ id: 'player', name: 'Again', x: 0, y: 0, width: 10, height: 10, visual: { kind: 'image', asset: 'heroo' }, tags: [], visible: true, behaviors: [{ type: 'jumper', jumpSpeed: 900, maxJumps: 1, on: 'tap', buttonTag: '' }, { type: 'spawner', prefabs: ['nope'], minInterval: 2, maxInterval: 1 }] });
    s.music = 'music:hapy';
    project.startScene = 'level1';
  });
  const noFix = all.filter((m) => !m.includes('Fix:'));
  check(`every message says how to fix it (${all.length} messages)`, all.length >= 10 && noFix.length === 0, noFix.join('\n'));
  check('the start scene, music and pictures say the right names', said(all, 'startScene "level1"', '"level-1"') && said(all, 'music "music:hapy"', '"music:happy"') && said(all, 'missing image "heroo"', '"hero"'), all.join('\n'));

  // The editor's warnings come in English too, for agents (agentApi.check gives them).
  const issues = (await engine.load('/src/editor/issues.ts')).findIssues;
  const warned = sampleProject();
  warned.scenes[0].rules.push({ id: 'r2', when: { type: 'message', name: 'won' }, condition: null, then: [] });
  warned.scenes[0].prefabs.push({ ...warned.scenes[0].prefabs[0], id: 'unused' });
  const ws = issues(warned);
  check('the editor\'s warnings have English words with a fix', ws.length >= 3 && ws.every((w) => w.en && !/[؀-ۿ]/.test(w.en.replace(/"[^"]*"/g, '')) && w.en.includes('Fix:')), ws.map((w) => w.en).join('\n'));

  // ── 3. No false alarms ──────────────────────────────────────────────────
  const games = [
    ...readdirSync(join(root, 'examples')).filter((f) => f.endsWith('.json')).map((f) => join(root, 'examples', f)),
    ...readdirSync(join(root, 'scripts/fixtures')).filter((f) => f.endsWith('.json')).map((f) => join(root, 'scripts/fixtures', f)),
  ];
  for (const file of games) {
    const project = engine.migrate.migrate(JSON.parse(readFileSync(file, 'utf8')));
    const problems = validateProject(project, { strict: true });
    check(`strict checks find nothing in ${file.slice(root.length + 1).replace(/\\/g, '/')}`, problems.length === 0, problems.slice(0, 5).join('\n'));
  }
} finally {
  await engine.close();
}
finish();
