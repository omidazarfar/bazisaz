// Builds the block catalogue (docs/agents/catalogue.json and catalogue.md) from the code: the block registry
// (src/blocks/registry.ts: every trigger, action and behavior, with its editor fields and starting value) and the
// notes and shapes in src/format/types.ts and the block files. Nothing in it is written by hand: a block's
// purpose is its /** */ note, its example its `@example` (or what the editor starts it with), its fields the
// type's members joined with the editor's fields. Run by `npm run catalogue`; checked by scripts/catalogue.smoke.mjs.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createServer } from 'vite';
import { inlineObject, literals, readSource } from './parse-types.mjs';

export const root = new URL('../..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

/** The engine's own modules, loaded in Node through Vite (no build, no browser). Call `close` when done. */
export async function loadEngine() {
  const server = await createServer({
    configFile: false,
    root,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  const load = (path) => server.ssrLoadModule(path);
  const [registry, labels, validate, formula, types, migrate] = await Promise.all([
    load('/src/blocks/registry.ts'),
    load('/src/editor/labels.ts'),
    load('/src/format/validate.ts'),
    load('/src/runtime/formula.ts'),
    load('/src/format/types.ts'),
    load('/src/format/migrate.ts'),
  ]);
  return { registry, labels, validate, formula, types, migrate, load, close: () => server.close() };
}

/** Every source file whose notes the catalogue reads. */
function sources() {
  const files = [join(root, 'src/format/types.ts'), join(root, 'src/format/input.ts'), join(root, 'src/format/spatial.ts')];
  for (const dir of ['triggers', 'actions', 'behaviors']) {
    for (const f of readdirSync(join(root, 'src/blocks', dir)).sort()) if (f.endsWith('.ts')) files.push(join(root, 'src/blocks', dir, f));
  }
  return files;
}

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

/**
 * The small game every example is made in and checked against: one of each thing a block may name (objects in
 * groups, a prefab, values, a text value, lists, a thing to carry, a picture, a sound, a function, a question, a
 * screen over the game, a second scene).
 */
export function sampleProject() {
  const thing = (id, name, x, y, width, height, visual, tags, more = {}) => ({ id, name, x, y, width, height, visual, tags, visible: true, behaviors: [], ...more });
  const rule = (id, when, then = []) => ({ id, when, condition: null, then });
  return {
    formatVersion: 3,
    meta: { name: 'Sample', orientation: 'portrait', width: 720, height: 1280, background: '#8fd3f4', fontFamily: 'Fredoka', transition: 'fade' },
    app: { appId: 'com.example.sample', versionCode: 1, versionName: '1.0', icon: null },
    ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
    sound: true,
    assets: { hero: { type: 'image', src: PNG }, coin: { type: 'image', src: PNG }, ding: { type: 'sound', src: 'data:audio/wav;base64,', name: 'ding.wav' } },
    variables: [
      { name: 'score', initial: 0, saved: false },
      { name: 'lives', initial: 3, saved: false },
      { name: 'best', initial: 0, saved: true },
      { name: 'key', initial: 0, saved: false, item: { asset: 'coin' } },
      { name: 'lvl.1', initial: 0, saved: false },
      { name: 'lvl.2', initial: 0, saved: false },
      { name: 'pick', initial: 1, saved: false },
    ],
    textVariables: [{ name: 'playerName', initial: '', saved: false }],
    lists: [
      { name: 'deck', kind: 'number', initial: [1, 2, 3] },
      { name: 'names', kind: 'text', initial: ['Ann', 'Bob'] },
    ],
    scenes: [
      {
        id: 'level-1',
        name: 'Level 1',
        width: 720,
        height: 1280,
        background: null,
        music: null,
        gravity: 2400,
        objects: [
          thing('player', 'Player', 100, 900, 80, 100, { kind: 'image', asset: 'hero' }, ['player'], { health: 3 }),
          thing('ground', 'Ground', 0, 1000, 720, 280, { kind: 'rect', color: '#6d4c41' }, ['ground']),
          thing('coin', 'Coin', 400, 800, 50, 50, { kind: 'ellipse', color: '#ffd54a' }, ['coin']),
          thing('enemy', 'Enemy', 500, 920, 80, 80, { kind: 'rect', color: '#ff5a5f' }, ['enemy'], { values: { open: 0 } }),
          thing('scoreText', 'Score', 360, 60, 0, 0, { kind: 'text', text: 'Score {score}', color: '#ffffff', size: 48 }, [], { fixed: true }),
          thing('levelupTitle', 'Level up title', 360, 400, 0, 0, { kind: 'text', text: 'Level up!', color: '#ffffff', size: 64 }, [], { fixed: true, screen: 'levelup' }),
        ],
        prefabs: [thing('bullet', 'Bullet', 0, 0, 20, 20, { kind: 'ellipse', color: '#ffffff' }, ['bullet'])],
        rules: [
          rule('fn-reset', { type: 'called', name: 'reset', in1: '' }, [{ type: 'setVariable', name: 'score', op: 'set', amount: 0 }]),
          rule('ask-alive', { type: 'asked', name: 'alive', in1: '' }),
        ],
        // Milestone 2, C: one sequence and one tutorial, for the examples of the blocks that name them.
        sequences: [{ id: 'boss-intro', autoStart: true, steps: [{ do: [{ type: 'shake', strength: 12 }] }, { wait: 1 }] }],
        tutorials: [{ id: 'basics', steps: [{ id: 'coin', text: 'Grab the coin!', target: { by: 'id', id: 'coin' }, gesture: 'arrow', when: { type: 'touch', a: { by: 'id', id: 'player' }, b: { by: 'id', id: 'coin' } } }] }],
      },
      { id: 'game-over', name: 'Game Over', width: 720, height: 1280, background: '#1b3a4b', music: null, gravity: 0, objects: [], prefabs: [], rules: [] },
    ],
    customBehaviors: [{ id: 'bob', name: 'Bob', about: 'Bobs up and down.', settings: [{ name: 'height', initial: 20 }], rules: [] }],
    startScene: 'level-1',
  };
}

const firstSentence = (text) => {
  // Not at "e.g." or "i.e.": a sentence ends at . ! or ? before a space and a capital, or at the end.
  const m = text.match(/^[\s\S]*?(?<!\be\.g|\bi\.e)[.!?](?=\s+[A-Z"(«`]|\s*$)/);
  return (m ? m[0] : text).replace(/\s+/g, ' ').trim();
};

/** What an editor field kind names, in words for an agent. */
const KIND_NAMES = {
  ref: 'one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}',
  target: 'a Target: "first", "second", or a Ref',
  place: 'a Place: a Target, "tap" (where the screen was touched) or "offscreen"',
  flyFrom: 'a Target, or nothing',
  tag: 'the name of a group (tag)',
  valueName: "the name of one of an object's own values",
  variable: "the name of one of the game's number values (project.variables)",
  textVariable: "the name of one of the game's text values (project.textVariables)",
  anyValue: "the name of one of the game's values, of numbers or of text",
  amount: 'an Amount: a number, {"variable":…}, {"formula":…}, …',
  item: 'the name of a value that is a thing the player carries (variable with `item`)',
  scene: 'the id of a scene',
  prefab: "the id of one of the scene's prefabs",
  prefabs: "ids of the scene's prefabs",
  sound: 'a built-in sound name, or the id of a sound asset',
  image: 'the id of an image asset',
  music: 'the id of a sound asset or a built-in piece ("music:happy", …); "" for silence',
  text: 'a line of text; {name} shows a value',
  message: 'the name of a message (action send ↔ trigger message)',
  function: 'the name of a function (trigger called) or a question (trigger asked)',
  list: "the name of one of the game's lists",
  effectSetting: 'one of the settings of the effect named by `kind`',
  behaviorType: 'a behavior type, such as "steer"',
  behaviorSetting: 'one of the number settings of the behavior named by `behavior`',
  screen: 'the name of a screen over the game (objects with that `screen`)',
  color: 'a colour, "#rrggbb"',
  check: 'the name of a question (trigger asked)',
};

/**
 * The catalogue: `{ json, markdown, problems }`. A problem is something the code lacks for the catalogue to be
 * whole (a block without a purpose or an example, an example that does not pass the checks); the smoke test fails
 * on any.
 */
export async function buildCatalogue(engine) {
  const { registry, labels, validate, formula, types } = engine;
  // Visual effects (an object's or a scene's "effects"): each kind with its settings, as {"kind", "settings": {...}}.
  const { EFFECTS } = await engine.load('/src/format/effects.ts');
  const effectList = Object.entries(EFFECTS).map(([kind, e]) => `${kind} (${e.settings.length ? e.settings.map((x) => ('color' in x ? `${x.key}: a colour, ${x.initial}` : `${x.key}: ${x.min}–${x.max}, ${x.initial}`)).join('; ') : 'no settings'})`);
  const problems = [];
  const source = { interfaces: new Map(), aliases: new Map(), consts: new Map(), more: { MoreActions: new Map(), MoreTriggers: new Map(), MoreBehaviors: new Map() } };
  for (const file of sources()) readSource(readFileSync(file, 'utf8'), source);

  // The shapes of each kind of block, by type: written in the unions of types.ts or added by a block's own file.
  const shapes = { trigger: new Map(), action: new Map(), behavior: new Map() };
  const shapeFromInline = (type, doc) => {
    const members = inlineObject(type);
    const kind = members?.find((m) => m.name === 'type')?.type.match(/^'(.+)'$/)?.[1];
    return kind ? { type: kind, doc, members: members.filter((m) => m.name !== 'type') } : null;
  };
  for (const [category, union, more] of [['trigger', 'Trigger', 'MoreTriggers'], ['action', 'Action', 'MoreActions']]) {
    for (const member of source.aliases.get(union).union) {
      const shape = shapeFromInline(member.raw ?? member.type, member.doc);
      if (shape) shapes[category].set(shape.type, shape);
    }
    for (const [key, entry] of source.more[more]) {
      const shape = shapeFromInline(entry.type, entry.doc);
      if (shape) shapes[category].set(key, shape);
    }
  }
  const gate = source.interfaces.get('StateGate').members;
  for (const member of source.aliases.get('Behavior').type.replace(/^StateGate & \(|\)$/g, '').split('|').map((s) => s.trim())) {
    const iface = source.interfaces.get(member);
    const kind = iface?.members.find((m) => m.name === 'type')?.type.match(/^'(.+)'$/)?.[1];
    if (kind) shapes.behavior.set(kind, { type: kind, doc: iface.doc, members: [...iface.members.filter((m) => m.name !== 'type'), ...gate] });
  }
  for (const [key, entry] of source.more.MoreBehaviors) {
    const shape = shapeFromInline(entry.type, entry.doc);
    if (shape) shapes.behavior.set(key, { ...shape, members: [...shape.members, ...gate] });
  }

  const project = sampleProject();
  const scene = project.scenes[0];
  const ctx = { project, scene };
  // Examples are held to the strict checks an agent's game gets (agentApi.check).
  const check = (p) => validate.validateProject(p, { strict: true });
  const withRule = (rule) => {
    const p = structuredClone(project);
    p.scenes[0].rules.push({ id: 'example', condition: null, then: [], ...rule });
    return p;
  };

  // Editor groups: blocks shown together in the editor's pick lists.
  const groupOf = (groups) => new Map(groups.flatMap((g) => g.types.map((t) => [t, g])));
  const groups = { trigger: groupOf(labels.TRIGGER_GROUPS), action: groupOf(labels.ACTION_GROUPS), behavior: groupOf(labels.BEHAVIOR_GROUPS) };

  const exampleFrom = (doc, where) => {
    const given = doc.examples[0];
    if (!given) return undefined;
    try {
      return JSON.parse(given.code);
    } catch (error) {
      problems.push(`${where}: its @example is not JSON (${error.message}).`);
      return undefined;
    }
  };

  // An example should show the block doing something: no required name left empty, not an object meeting itself.
  const weak = (example, shape) => {
    const empty = (shape?.members ?? []).find((m) => !m.optional && (example[m.name] === '' || (m.type === 'Ref' && example[m.name]?.tag === '')));
    if (empty) return `leaves the required field "${empty.name}" empty`;
    if (example.a && example.b && JSON.stringify(example.a) === JSON.stringify(example.b)) return 'has a and b the same';
    return null;
  };
  const fieldsOf = (category, type, shape, block) => {
    const editorFields = new Map(block.editor.fields.map((f) => [f.key, f]));
    const keys = [...new Set([...(shape?.members ?? []).map((m) => m.name), ...editorFields.keys()])];
    return keys.map((key) => {
      const member = shape?.members.find((m) => m.name === key);
      const field = editorFields.get(key);
      if (!member) problems.push(`${category} ${type}: the editor has a field "${key}" that its type does not.`);
      const values = (member && literals(member.type, source)) ?? (field?.kind === 'choice' ? field.options.map((o) => o.value) : undefined);
      const out = { name: key, type: member?.type ?? 'unknown', required: member ? !member.optional && field?.fallback === undefined : false };
      if (member?.doc.text) out.about = member.doc.text;
      if (values) out.values = values;
      if (field?.kind === 'slider') out.range = { min: field.min, max: field.max, step: field.step };
      if (field && KIND_NAMES[field.kind]) out.names = KIND_NAMES[field.kind];
      if (field?.amount || member?.type === 'Amount') out.amount = true;
      if (field?.fallback !== undefined) out.whenAbsent = field.fallback;
      if (field) out.label = field.label;
      if (field?.advanced) out.advanced = true;
      if (field?.showIf) out.onlySometimes = true;
      if (!field && member) out.notInEditor = true;
      return out;
    });
  };

  const entries = { trigger: [], action: [], behavior: [] };
  for (const [category, list] of [['trigger', registry.TRIGGER_BLOCKS], ['action', registry.ACTION_BLOCKS], ['behavior', registry.BEHAVIOR_BLOCKS]]) {
    for (const block of list) {
      const type = block.type;
      const shape = shapes[category].get(type);
      const where = `${category} ${type}`;
      if (!shape) problems.push(`${where}: no type found for it in src/format/types.ts or its block file.`);
      const doc = shape?.doc ?? { text: '', examples: [] };
      if (!doc.text) problems.push(`${where}: no purpose. Write a /** */ note above its type (in src/format/types.ts or its MoreX entry).`);
      let example = exampleFrom(doc, where);
      if (example === undefined) {
        try {
          example = block.editor.make(ctx);
        } catch (error) {
          problems.push(`${where}: no @example, and the editor's make() failed (${error.message}).`);
        }
      }
      if (example === undefined) problems.push(`${where}: no example.`);
      else if (!doc.examples.length && weak(example, shape)) problems.push(`${where}: its example ${weak(example, shape)}; write a better one as an @example in its note.`);
      else if (example.type !== type) problems.push(`${where}: its example is of type "${example.type}".`);
      else {
        let p;
        if (category === 'trigger') p = withRule({ when: example });
        else if (category === 'action') p = withRule({ when: { type: 'start' }, then: [example] });
        else {
          p = structuredClone(project);
          const holder = p.scenes[0].objects.find((o) => o.id === 'player');
          // A jump needs a body to jump with; a picture's motion a picture.
          holder.behaviors = example.type === 'jumper' || example.type === 'moves' ? [{ type: 'body', gravity: true, solidTag: 'ground', bounce: 0, edges: 'none' }, example] : [example];
        }
        for (const problem of check(p)) problems.push(`${where}: its example does not pass the checks: ${problem}`);
      }
      const group = groups[category].get(type);
      entries[category].push({
        type,
        title: block.editor.title,
        purpose: firstSentence(doc.text),
        ...(doc.text !== firstSentence(doc.text) ? { about: doc.text } : {}),
        ...(group ? { group: group.title } : {}),
        fields: fieldsOf(category, type, shape, block),
        example,
        related: [],
        ...(category === 'behavior' && block.editor.needsImage ? { needsImage: true } : {}),
      });
    }
  }

  // Related blocks: those its notes name (`send`), those that name it, and those shown with it in the editor.
  const all = Object.entries(entries).flatMap(([category, list]) => list.map((e) => ({ category, e })));
  const byType = new Map();
  for (const x of all) byType.set(x.e.type, [...(byType.get(x.e.type) ?? []), x]);
  const named = (x) => {
    const text = [x.e.about ?? x.e.purpose, ...x.e.fields.map((f) => f.about ?? '')].join(' ');
    return [...text.matchAll(/`(\w+)`/g)].map((m) => m[1]).filter((t) => byType.has(t) && t !== x.e.type);
  };
  const links = new Map(all.map((x) => [x, new Set()]));
  const key = (x) => `${x.category} ${x.e.type}`;
  for (const x of all) {
    for (const t of named(x)) {
      for (const y of byType.get(t)) {
        links.get(x).add(key(y));
        links.get(y).add(key(x));
      }
    }
  }
  for (const x of all) {
    const group = groups[x.category].get(x.e.type);
    const kin = group ? group.types.filter((t) => t !== x.e.type).slice(0, 6).map((t) => `${x.category} ${t}`) : [];
    x.e.related = [...new Set([...links.get(x), ...kin])];
  }

  // Conditions, amounts, visuals and references: from their types and notes.
  const conditionDoc = source.interfaces.get('Condition').doc;
  const condition = {
    purpose: firstSentence(conditionDoc.text),
    about: conditionDoc.text,
    fields: source.interfaces.get('Condition').members.map((m) => ({ name: m.name, type: m.type, required: !m.optional, ...(m.doc.text ? { about: m.doc.text } : {}), ...(literals(m.type, source) ? { values: literals(m.type, source) } : {}) })),
    examples: conditionDoc.examples.map((x) => ({ title: x.title, json: parseOr(x.code, `condition example "${x.title}"`) })),
  };
  if (!condition.purpose) problems.push('Condition: no purpose.');
  if (!condition.examples.length) problems.push('Condition: no @example.');
  for (const x of condition.examples) {
    for (const problem of check(withRule({ when: { type: 'tap' }, condition: x.json }))) problems.push(`condition example "${x.title}" does not pass the checks: ${problem}`);
  }

  const amounts = source.aliases.get('Amount').union.map((member) => {
    const name = member.type === 'number' ? 'number' : member.type.match(/^\{\s*(\w+)/)?.[1] ?? member.type;
    const example = exampleFrom(member.doc, `amount ${name}`);
    if (!member.doc.text) problems.push(`amount ${name}: no purpose.`);
    if (example === undefined) problems.push(`amount ${name}: no @example.`);
    else for (const problem of check(withRule({ when: { type: 'tap' }, then: [{ type: 'setVariable', name: 'score', op: 'set', amount: example }] }))) problems.push(`amount ${name}: its example does not pass the checks: ${problem}`);
    return { kind: name, shape: member.type, purpose: firstSentence(member.doc.text), ...(member.doc.text !== firstSentence(member.doc.text) ? { about: member.doc.text } : {}), example };
  });

  const visuals = source.aliases.get('Visual').type.split('|').map((s) => s.trim()).map((name) => {
    const iface = source.interfaces.get(name);
    const kind = iface.members.find((m) => m.name === 'kind').type.replace(/'/g, '');
    const example = exampleFrom(iface.doc, `visual ${kind}`);
    if (!iface.doc.text) problems.push(`visual ${kind}: no purpose. Write a /** */ note above interface ${name}.`);
    if (example === undefined) problems.push(`visual ${kind}: no @example.`);
    else {
      const p = structuredClone(project);
      p.scenes[0].objects.push({ id: 'shown', name: 'Shown', x: 100, y: 100, width: 200, height: 60, visual: example, tags: [], visible: true, behaviors: [] });
      for (const problem of check(p)) problems.push(`visual ${kind}: its example does not pass the checks: ${problem}`);
    }
    // Types of its own that a field holds (a tile map's TileKind: gap 1 of the Star Hopper trial), shown below it.
    const fieldsOf = (i) => i.members.filter((m) => m.name !== 'kind').map((m) => ({ name: m.name, type: m.type, required: !m.optional, ...(m.doc.text ? { about: m.doc.text } : {}), ...(literals(m.type, source) ? { values: literals(m.type, source) } : {}) }));
    const partNames = [...new Set(iface.members.flatMap((m) => m.type.match(/\b[A-Z][A-Za-z]+\b/g) ?? []))].filter((n) => source.interfaces.has(n) && !['Record', 'Ref', 'Target'].includes(n));
    const parts = partNames.map((n) => ({ name: n, ...(source.interfaces.get(n).doc.text ? { about: source.interfaces.get(n).doc.text } : {}), fields: fieldsOf(source.interfaces.get(n)) }));
    return {
      kind,
      purpose: firstSentence(iface.doc.text),
      ...(iface.doc.text !== firstSentence(iface.doc.text) ? { about: iface.doc.text } : {}),
      fields: fieldsOf(iface),
      ...(parts.length ? { parts } : {}),
      example,
    };
  });

  const describe = (name) => {
    const iface = source.interfaces.get(name);
    if (iface) {
      return { name, about: iface.doc.text, fields: iface.members.map((m) => ({ name: m.name, type: m.type, required: !m.optional, ...(m.doc.text ? { about: m.doc.text } : {}), ...(literals(m.type, source) ? { values: literals(m.type, source) } : {}) })) };
    }
    const alias = source.aliases.get(name);
    return { name, about: alias.doc.text, type: alias.type, ...(alias.union.length > 1 ? { forms: alias.union.map((u) => ({ type: u.type, ...(u.doc.text ? { about: u.doc.text } : {}) })) } : {}) };
  };
  const structure = ['GameProject', 'GameMeta', 'Scene', 'GameObject', 'Variable', 'ListVariable', 'Rule', 'SubRule', 'CustomBehavior', 'CustomSetting', 'Sequence', 'SequenceStep', 'Tutorial', 'TutorialStep', 'ImageAsset', 'SoundAsset'].map(describe);
  const references = ['Target', 'Ref', 'Place', 'ValueCheck', 'Spot', 'Comparison', 'TouchSettings', 'SweepSettings'].map(describe);
  for (const x of [...structure, ...references]) if (!x.about) problems.push(`${x.name}: no note. Write a /** */ note above it in src/format/types.ts.`);

  const json = {
    about: 'Every block a Bazisaz game is made of, made from the engine code by `npm run catalogue`. Do not edit by hand.',
    formatVersion: types.FORMAT_VERSION,
    counts: { triggers: entries.trigger.length, actions: entries.action.length, behaviors: entries.behavior.length, visuals: visuals.length, amounts: amounts.length },
    structure,
    references,
    triggers: entries.trigger,
    condition,
    actions: entries.action,
    behaviors: entries.behavior,
    visuals,
    amounts,
    formula: { functions: formula.FORMULA_FUNCTIONS, operators: ['+', '-', '*', '/', '%', '<', '<=', '>', '>=', '==', '!='], about: firstSentence(source.aliases.get('Amount').union.find((u) => u.type.includes('formula')).doc.text) },
    lists: { sounds: [...types.SOUND_NAMES], music: [...types.BUILTIN_MUSIC], skies: [...types.SKIES], weathers: [...types.WEATHERS], looks: [...types.LOOKS], retros: [...types.RETROS], tileStyles: [...types.TILE_STYLES], eases: [...types.EASES], fonts: [...types.FONTS], effects: effectList },
  };
  // What the checks know of each block's fields (src/format/blockShapes.ts), for the strict checks.
  const shapeOf = (members, absentOk = new Set()) => ({
    fields: members.map((m) => m.name),
    required: members.filter((m) => !m.optional && !absentOk.has(m.name)).map((m) => m.name),
    choices: Object.fromEntries(members.map((m) => [m.name, literals(m.type, source)]).filter(([, v]) => v)),
    // Fields that hold an amount (a number, {"variable": …}, {"random": …}, …): checked always, as a wrong one stops the game.
    ...(members.some((m) => /\bAmount\b/.test(m.type)) ? { amounts: members.filter((m) => /\bAmount\b/.test(m.type)).map((m) => m.name) } : {}),
  });
  const blockShapes = { trigger: {}, action: {}, behavior: {}, visual: {}, structure: {} };
  for (const [category, list] of [['trigger', registry.TRIGGER_BLOCKS], ['action', registry.ACTION_BLOCKS], ['behavior', registry.BEHAVIOR_BLOCKS]]) {
    for (const block of list) {
      const known = shapes[category].get(block.type);
      if (known) blockShapes[category][block.type] = shapeOf(known.members, new Set(block.editor.fields.filter((f) => f.fallback !== undefined).map((f) => f.key)));
    }
  }
  for (const name of source.aliases.get('Visual').type.split('|').map((s) => s.trim())) {
    const iface = source.interfaces.get(name);
    blockShapes.visual[iface.members.find((m) => m.name === 'kind').type.replace(/'/g, '')] = shapeOf(iface.members.filter((m) => m.name !== 'kind'));
  }
  for (const [key, name] of [['scene', 'Scene'], ['object', 'GameObject'], ['rule', 'Rule'], ['subRule', 'SubRule'], ['condition', 'Condition'], ['sequence', 'Sequence'], ['sequenceStep', 'SequenceStep'], ['tutorial', 'Tutorial'], ['tutorialStep', 'TutorialStep']]) {
    blockShapes.structure[key] = shapeOf(source.interfaces.get(name).members);
  }
  const shapesModule = [
    '// Made by `npm run catalogue` (scripts/catalogue/build.mjs) from src/format/types.ts and the block files: do not edit',
    '// by hand. For each block, visual and part of a game: its fields, those it must have, and the words a field allows.',
    "// Read by the strict checks (validate.ts), which an AI agent's game gets.",
    'export interface BlockShape { fields: string[]; required: string[]; choices: Record<string, string[]>; amounts?: string[] }',
    "export const BLOCK_SHAPES: { trigger: Record<string, BlockShape>; action: Record<string, BlockShape>; behavior: Record<string, BlockShape>; visual: Record<string, BlockShape>; structure: Record<'scene' | 'object' | 'rule' | 'subRule' | 'condition' | 'sequence' | 'sequenceStep' | 'tutorial' | 'tutorialStep', BlockShape | undefined> } = {",
    ...Object.entries(blockShapes).flatMap(([category, map]) => [
      `  ${category}: {`,
      ...Object.entries(map).map(([type, s]) => `    ${/^w+$/.test(type) ? type : JSON.stringify(type)}: ${JSON.stringify(s)},`),
      '  },',
    ]),
    '};',
    '',
  ].join('\n');
  return { json, markdown: markdownOf(json), shapesModule, problems };

  function parseOr(code, where) {
    try {
      return JSON.parse(code);
    } catch (error) {
      problems.push(`${where}: not JSON (${error.message}).`);
      return null;
    }
  }
}

// ── The readable form ─────────────────────────────────────────────────────

const code = (v) => '`' + String(v).replace(/`/g, "'") + '`';
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n+/g, ' ');
const json1 = (v) => JSON.stringify(v);
const anchor = (category, type) => `${category}-${type}`.toLowerCase();

function fieldTable(fields) {
  if (!fields.length) return '_No fields._\n';
  const rows = fields.map((f) => {
    const notes = [
      f.about,
      f.values ? `One of: ${f.values.map(code).join(', ')}.` : '',
      f.range ? `Editor range ${f.range.min} to ${f.range.max}, step ${f.range.step}.` : '',
      f.names ? `Is ${f.names}.` : '',
      f.amount && f.type !== 'Amount' ? 'Takes an Amount.' : '',
      f.whenAbsent !== undefined ? `When absent: ${code(json1(f.whenAbsent))}.` : '',
      f.onlySometimes ? 'Only used with some values of the other fields.' : '',
    ].filter(Boolean).join(' ');
    return `| ${code(f.name)} | ${cell(code(f.type))} | ${f.required ? 'yes' : ''} | ${cell(notes)} | ${cell(f.label ?? '')} |`;
  });
  return ['| field | type | required | what it is | in the editor |', '|---|---|---|---|---|', ...rows].join('\n') + '\n';
}

function blockSection(category, e) {
  const related = e.related.map((r) => {
    const [c, t] = r.split(' ');
    return `[${t}](#${anchor(c, t)})`;
  });
  return [
    `### ${e.type}`,
    `<a id="${anchor(category, e.type)}"></a>`,
    '',
    `**${e.purpose}**${e.about ? ` ${e.about.slice(e.purpose.length).trim()}` : ''}`,
    '',
    `In the editor: «${e.title}»${e.group ? ` (group «${e.group}»)` : ''}.${e.needsImage ? ' Needs an object with a picture.' : ''}`,
    '',
    fieldTable(e.fields),
    'Example:',
    '',
    '```json',
    json1(e.example),
    '```',
    '',
    related.length ? `Related: ${related.join(', ')}.\n` : '',
  ].join('\n');
}

function shapeSection(x) {
  const lines = [`### ${x.name}`, '', x.about, ''];
  if (x.fields) lines.push(fieldTable(x.fields.map((f) => ({ ...f, label: '' }))));
  if (x.forms) lines.push(...x.forms.map((f) => `- ${code(f.type)}${f.about ? `: ${f.about}` : ''}`), '');
  return lines.join('\n');
}

export function markdownOf(c) {
  const index = (category, list) => list.map((e) => `[${e.type}](#${anchor(category, e.type)})`).join(' · ');
  return [
    '# The Bazisaz block catalogue',
    '',
    '_Made from the engine code by `npm run catalogue` (scripts/catalogue.mjs); do not edit by hand. The same, for tools: `catalogue.json` next to this file._',
    '',
    'A Bazisaz game is one JSON file (a **project**): scenes; in each scene, objects with **behaviors** and a **visual**, prefabs (templates copied during play), and **rules**. A rule is "when <trigger> [if <condition>] then <actions> [otherwise <actions>] [sub-rules]". Numbers and texts the game keeps are **values** (project variables, text variables, lists). Objects belong to **groups** (their `tags`), which rules and behaviors name. A **screen** over the game is the set of objects with the same `screen`, shown by the action openScreen. Rules can be put in **rule groups** (`group`, a folder in the editor) with a `note`.',
    '',
    `Format version ${c.formatVersion}: ${c.counts.triggers} triggers, ${c.counts.actions} actions, ${c.counts.behaviors} behaviors, ${c.counts.visuals} visuals, ${c.counts.amounts} kinds of amount.`,
    '',
    '## Contents',
    '',
    '- [The project](#the-project) · [References: who and where](#references-who-and-where)',
    `- [Triggers](#triggers): ${index('trigger', c.triggers)}`,
    '- [Conditions](#conditions)',
    `- [Actions](#actions): ${index('action', c.actions)}`,
    `- [Behaviors](#behaviors): ${index('behavior', c.behaviors)}`,
    `- [Visuals](#visuals): ${c.visuals.map((v) => `[${v.kind}](#visual-${v.kind})`).join(' · ')}`,
    '- [Amounts and formulas](#amounts-and-formulas) · [Names the engine knows](#names-the-engine-knows)',
    '',
    '## The project',
    '',
    ...c.structure.map(shapeSection),
    '## References: who and where',
    '',
    ...c.references.map(shapeSection),
    '## Triggers',
    '',
    'The `when` of a rule. "first" and "second" in its actions are the objects the trigger was about.',
    '',
    ...c.triggers.map((e) => blockSection('trigger', e)),
    '## Conditions',
    '',
    `**${c.condition.purpose}** ${c.condition.about.slice(c.condition.purpose.length).trim()}`,
    '',
    'A rule has `condition` (one, or null) and `also` (more, all of which must hold).',
    '',
    fieldTable(c.condition.fields),
    ...c.condition.examples.flatMap((x) => [`${x.title}:`, '', '```json', json1(x.json), '```', '']),
    '## Actions',
    '',
    'The `then` (and `otherwise`) of a rule, done in order.',
    '',
    ...c.actions.map((e) => blockSection('action', e)),
    '## Behaviors',
    '',
    "An object's `behaviors`: what it does by itself while the game runs. Every behavior may have `onlyIn` (works only while the object's value `state` is one of those numbers).",
    '',
    ...c.behaviors.map((e) => blockSection('behavior', e)),
    '## Visuals',
    '',
    "An object's `visual`: how it is drawn.",
    '',
    ...c.visuals.flatMap((v) => [`### ${v.kind}`, `<a id="visual-${v.kind}"></a>`, '', `**${v.purpose}**${v.about ? ` ${v.about.slice(v.purpose.length).trim()}` : ''}`, '', fieldTable(v.fields),
      ...(v.parts ?? []).flatMap((p) => [`**${p.name}**${p.about ? `: ${p.about}` : ''}`, '', fieldTable(p.fields)]), 'Example:', '', '```json', json1(v.example), '```', '']),
    '## Amounts and formulas',
    '',
    'Wherever a field takes an Amount, any of these may go:',
    '',
    '| kind | shape | what it is | example |',
    '|---|---|---|---|',
    ...c.amounts.map((a) => `| ${a.kind} | ${cell(code(a.shape))} | ${cell(a.about ?? a.purpose)} | ${cell(code(json1(a.example)))} |`),
    '',
    `Formulas (\`{"formula": "…"}\`): operators ${c.formula.operators.map(code).join(' ')}; functions ${c.formula.functions.map(code).join(', ')}. Names are the game's values; \`first.hp\`, \`second.x\` and \`self.speed\` read objects of the rule; \`lvl[pick]\` is \`lvl.3\` when pick is 3.`,
    '',
    '## Names the engine knows',
    '',
    ...Object.entries(c.lists).map(([k, v]) => `- **${k}**: ${v.map(code).join(', ')}`),
    '',
  ].join('\n');
}

export const relativeToRoot = (path) => relative(root, path).replace(/\\/g, '/');
