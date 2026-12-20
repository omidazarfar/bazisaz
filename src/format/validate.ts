import {artBudgetProblems, artProblems, originalArtUsage} from './art';
import {designProblems} from './design';
import { profileProblems, VFX_PART_KINDS, VFX_PRESET_NAMES, VFX_STYLES } from './vfx';
import { actionBlocks, behaviorBlocks, triggerBlocks } from '../blocks/registry';
import type { BehaviorCheckKit, CheckKit, HintKind } from '../blocks/types';
import { OLDEST_FORMAT } from './migrate';
import { formulaGroups, formulaNames, formulaProblem } from '../runtime/formula';
import { BLOCK_SHAPES, type BlockShape } from './blockShapes';
import { EFFECT_PLACES, effectProblems } from './effects';
import { closest, namesHint } from './hints';
import { amountProblem } from './amount';
import { GESTURES, INPUT_KINDS, type Action, type Condition, type Sequence, type Trigger } from './types';
import { SEQUENCE_LIMITS, TUTORIAL_LIMITS } from './limits';
import { AUDIO_EVENTS, BUILTIN_MUSIC, FORMAT_VERSION, isBuiltinMusic, nameGroups, ruleActions, ruleConditions, ruleTree, SOUND_NAMES, VALUE_NAME, type GameObject, type GameProject, type Place, type Ref, type Rule, type Scene, type SubRule } from './types';

const VARIABLE_NAME = VALUE_NAME;
export const APP_ID = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;

/** Where to read about every block, said when a block is not one Bazisaz has. */
const CATALOGUE = 'docs/agents/catalogue.md';
/**
 * Where an agent finds a block's example: the MCP tool search_catalogue (an agent that only has the tools cannot open
 * a file), or the catalogue file for one working in the engine folder.
 */
const exampleOf = (what: string) => {
  const block = /^(?:action|trigger|behavior|condition|visual|amount) (\w+)/.exec(what)?.[1];
  return block ? `search_catalogue {"block": "${block}"} (or ${CATALOGUE}) shows an example` : `${CATALOGUE} (search_catalogue with the tools) has an example`;
};

export interface ValidateOptions {
  /**
   * Also refuse what the game would only quietly get wrong (for AI agents writing a file by hand, `agentApi.check`):
   * a field a block, an object or a rule does not have (a typo), a field it must have, a word that is not one of a
   * field's choices. The editor and the player leave these out, so that a game an older editor saved still opens.
   */
  strict?: boolean;
}

/**
 * Checks the parts of a project that would otherwise fail at an unhelpful
 * moment during play: missing scenes, dangling references, duplicate ids.
 * Returns a list of problems; an empty list means the project can run. Each
 * says where it is (scene, object, rule), what is wrong, and how to fix it,
 * with the names that would be right when a name is wrong.
 */
export function validateProject(project: GameProject, options: ValidateOptions = {}): string[] {
  const problems: string[] = [];
  const say = (text: string) => problems.push(text);
  const strict = options.strict === true;

  if (project === null || typeof project !== 'object') return ['The file is not a game: it must be a JSON object (a project). See docs/agents/catalogue.md, "The project".'];
  if (project.formatVersion !== FORMAT_VERSION) {
    const v = project.formatVersion as unknown;
    const why = typeof v === 'number' && v > FORMAT_VERSION ? ' It was made with a newer Bazisaz. Fix: open it with a newer Bazisaz, or remake it.' : ` Fix: write "formatVersion": ${FORMAT_VERSION} for a new game.`;
    say(`formatVersion is ${String(v)}; this runtime reads version ${FORMAT_VERSION} (and older ones from ${OLDEST_FORMAT}, made current first).${why}`);
    return problems; // Nothing below can be trusted on another version's shape.
  }
  // The parts everything below reads: without them a check would fail with a message nobody could act on.
  for (const key of ['variables', 'scenes'] as const) {
    if (!Array.isArray(project[key])) say(`The project has no list "${key}". Fix: add "${key}": [] (see ${CATALOGUE}, "The project").`);
  }
  if (!project.meta || typeof project.meta !== 'object') say('The project has no "meta". Fix: add it, e.g. "meta": {"name": "My Game", "orientation": "portrait", "width": 720, "height": 1280, "background": "#8fd3f4", "fontFamily": "Fredoka"}.');
  if (!project.app || typeof project.app !== 'object') say('The project has no "app". Fix: add "app": {"appId": "com.example.mygame", "versionCode": 1, "versionName": "1.0", "icon": null}.');
  if (!project.assets || typeof project.assets !== 'object') say('The project has no "assets". Fix: add "assets": {} (pictures and sounds by id).');
  if (problems.length) return problems;
  for (const scene of project.scenes) {
    if (!scene || typeof scene !== 'object') {
      say('One of the scenes is not an object. Fix: each scene is {"id", "name", "width", "height", "background", "music", "gravity", "objects": [], "prefabs": [], "rules": []}.');
      continue;
    }
    const where = `scene "${scene.id}"`;
    for (const key of ['objects', 'prefabs', 'rules'] as const) {
      if (!Array.isArray(scene[key])) say(`${where} has no list "${key}". Fix: add "${key}": [] to it.`);
    }
    for (const obj of [...(Array.isArray(scene.objects) ? scene.objects : []), ...(Array.isArray(scene.prefabs) ? scene.prefabs : [])]) {
      if (!obj || typeof obj !== 'object') {
        say(`${where}: one of its objects is not an object. Fix: each is {"id", "name", "x", "y", "width", "height", "visual", "tags": [], "visible": true, "behaviors": []}.`);
        continue;
      }
      for (const key of ['tags', 'behaviors'] as const) if (!Array.isArray(obj[key])) say(`${where}: object "${obj.id}" has no list "${key}". Fix: add "${key}": [] to it.`);
      if (!obj.visual || typeof obj.visual !== 'object') say(`${where}: object "${obj.id}" has no "visual". Fix: give it one, e.g. "visual": {"kind": "rect", "color": "#43a047"} (${CATALOGUE}, Visuals).`);
    }
    for (const rule of Array.isArray(scene.rules) ? scene.rules : []) {
      if (!rule || typeof rule !== 'object' || !rule.when || typeof rule.when !== 'object' || !Array.isArray(rule.then)) {
        say(`${where}: rule "${rule?.id}" needs a "when" (a trigger) and a "then" (a list of actions). Fix: write it as {"id": "...", "when": {"type": "tap"}, "condition": null, "then": [...]}.`);
      }
    }
  }
  if (problems.length) return problems;

  if (!(project.meta.width > 0) || !(project.meta.height > 0)) {
    say('meta.width and meta.height must be positive numbers. Fix: 720 and 1280 for a portrait phone game, 1280 and 720 for landscape.');
  }
  if (!APP_ID.test(project.app.appId)) {
    say(`app.appId "${project.app.appId}" is not a valid package name: lower-case words joined by dots. Fix: something like "com.example.mygame".`);
  }

  const variables = new Set<string>();
  for (const v of project.variables) {
    if (!VARIABLE_NAME.test(v.name)) say(`Variable name "${v.name}" must be Latin letters, digits or _, or such parts joined by dots. Fix: a name like "score", "maxHp" or "player.hp".`);
    if (variables.has(v.name)) say(`Variable "${v.name}" is defined more than once. Fix: keep one of them in project.variables.`);
    variables.add(v.name);
  }
  const texts = new Set<string>();
  if (project.textVariables !== undefined && !Array.isArray(project.textVariables)) {
    say('textVariables must be a list. Fix: "textVariables": [{"name": "playerName", "initial": "", "saved": false}], or leave it out.');
    return problems;
  }
  for (const v of project.textVariables ?? []) {
    if (!v || typeof v.name !== 'string' || !VARIABLE_NAME.test(v.name) || typeof v.initial !== 'string' || typeof v.saved !== 'boolean') {
      say(`A text variable (${JSON.stringify(v)}) needs a valid name, initial text and a save setting. Fix: write it as {"name": "playerName", "initial": "", "saved": false}.`);
      continue;
    }
    if (variables.has(v.name) || texts.has(v.name)) say(`Variable "${v.name}" is defined more than once (as a number value and a text value, or twice). Fix: rename or remove one.`);
    texts.add(v.name);
  }
  // Lists (format 3): a name like a variable's, numbers or text, and items of that kind.
  const listNames = new Set<string>();
  if (!Array.isArray(project.lists)) {
    say('lists must be a list. Fix: write "lists": [] when the game has none.');
    return problems;
  }
  for (const l of project.lists) {
    if (!l || typeof l.name !== 'string' || !VARIABLE_NAME.test(l.name) || (l.kind !== 'number' && l.kind !== 'text') || !Array.isArray(l.initial)) {
      say(`A list (${JSON.stringify(l)}) needs a valid name, a kind (number or text) and its starting items. Fix: write it as {"name": "deck", "kind": "number", "initial": [1, 2, 3]}.`);
      continue;
    }
    if (listNames.has(l.name) || variables.has(l.name) || texts.has(l.name)) say(`"${l.name}" is defined more than once (as a list and as a value, or twice). Fix: rename or remove one.`);
    if (l.initial.some((item) => typeof item !== (l.kind === 'number' ? 'number' : 'string'))) say(`List "${l.name}" starts with an item that is not ${l.kind === 'number' ? 'a number' : 'text'}. Fix: make every item of "initial" ${l.kind === 'number' ? 'a number' : 'a text in quotes'}, or change its "kind".`);
    listNames.add(l.name);
  }
  // Values with parts (item 2): "player.hp" makes "player" a group of values, which is then not a value itself.
  const allNames = [...variables, ...texts, ...listNames];
  const groups = new Set(allNames.flatMap(nameGroups));
  for (const n of allNames) if (groups.has(n)) say(`"${n}" is a value and also the group of other values (${n}.…). Fix: rename the value "${n}" (e.g. "${n}.value") or the others.`);
  const missingVariable = (name: string, where: string) =>
    `${where} uses missing variable "${name}".${namesHint("The game's number values", name, variables)} Fix: add {"name": "${name}", "initial": 0, "saved": false} to project.variables, or use one of these.`;
  const checkText = (name: string, text: string, where: string) => {
    if (!texts.has(name)) say(`${where} uses missing text variable "${name}".${namesHint("The game's text values", name, texts)} Fix: add {"name": "${name}", "initial": "", "saved": false} to project.textVariables, or use one of these.`);
    if (typeof text !== 'string') say(`${where} needs a text value. Fix: give it a text in quotes.`);
  };
  // A group of numbered parts (gap 7), "lvl" when lvl.1, lvl.2… are values: a name "lvl[pick]" reads one of them.
  const hasGroup = (group: string) => [...variables].some((v) => v.startsWith(`${group}.`));
  const numbered = () => [...new Set([...variables].filter((v) => /\.\d+$/.test(v)).map((v) => v.replace(/\.\d+$/, '')))];
  const noGroup = (group: string) => ` Fix: add values "${group}.1", "${group}.2"… to project.variables.${namesHint('Groups of numbered values the game has', group, numbered())}`;
  const needVariable = (name: string, where: string) => {
    if (typeof name !== 'string') {
      say(`${where} names a value with ${JSON.stringify(name)}, which is not a name. Fix: write the value's name in quotes, e.g. "score".`);
      return;
    }
    if (name.includes('[')) {
      const groups = [...name.matchAll(/([A-Za-z_][A-Za-z0-9_.]*)\[([^\]]*)\]/g)];
      if (!groups.length || name.replace(/[A-Za-z_][A-Za-z0-9_.]*\[[^\]]*\]/g, '').replace(/^\.[A-Za-z0-9_.]*$/, '') !== '') say(`${where} uses "${name}", which is not a value's name nor a group with a number in brackets. Fix: a name like "score", or "lvl[pick]" for lvl.1, lvl.2….`);
      for (const [, group, inner] of groups) {
        if (!hasGroup(group)) say(`${where} uses "${name}", but the game has no values "${group}.1", "${group}.2"….${noGroup(group)}`);
        const problem = formulaProblem(inner);
        if (problem) say(`${where} uses "${name}", whose number "${inner}" ${problem}. Fix: the part in brackets is a formula, e.g. "lvl[pick]" or "lvl[pick + 1]".`);
        else for (const value of formulaNames(inner)) if (!variables.has(value)) say(missingVariable(value, where));
      }
      return;
    }
    if (!variables.has(name)) say(missingVariable(name, where));
  };
  if(project.meta.design!==undefined)for(const e of designProblems(project.meta.design))say(`${e.path}: ${e.message} Fix: ${e.suggestion}`);
  if(project.meta.artDirection!==undefined)for(const e of artProblems(project.meta.artDirection,'direction','meta.artDirection'))say(`${e.path}: ${e.message} Fix: ${e.suggestion}`);
  for(const [id,a]of Object.entries(project.assets))if(a?.sourceInfo!==undefined)for(const e of artProblems(a.sourceInfo,'source',`assets.${id}.sourceInfo`))say(`${e.path}: ${e.message} Fix: ${e.suggestion}`);
  for(const [id,a]of Object.entries(project.assets))if(a?.type==='image'&&a.provenance!==undefined)for(const e of artProblems(a.provenance,'proof',`assets.${id}.provenance`))say(`${e.path}: ${e.message} Fix: ${e.suggestion}`);
  for(const e of artBudgetProblems(originalArtUsage(project.assets)))say(`${e.path}: ${e.message} Fix: ${e.suggestion}`);
  const imageIds = Object.entries(project.assets).filter(([, a]) => a?.type === 'image').map(([id]) => id);
  const soundIds = Object.entries(project.assets).filter(([, a]) => a?.type === 'sound').map(([id]) => id);
  // The sound mix: levels in range, and every moment's sound one that exists.
  const audio = project.meta.audio;
  if (audio && typeof audio === 'object') {
    for (const key of ['music', 'effects', 'ui', 'vary'] as const) {
      const v = audio[key];
      if (v !== undefined && !(typeof v === 'number' && v >= 0 && v <= 100)) say(`meta.audio "${key}" is ${JSON.stringify(v)}. Fix: a number from 0 to 100.`);
    }
    for (const [event, given] of Object.entries(audio.sounds ?? {})) {
      if (!(AUDIO_EVENTS as readonly string[]).includes(event)) say(`meta.audio.sounds has "${event}", which is not a moment.${namesHint('The moments', event, AUDIO_EVENTS)} Fix: use one of these.`);
      const sound = (given as { sound?: unknown } | undefined)?.sound;
      const parts = typeof sound === 'string' ? sound.split('|') : [];
      if (typeof sound !== 'string' || parts.length > 6 || parts.some((one) => !(SOUND_NAMES as readonly string[]).includes(one) && !soundIds.includes(one))) {
        say(`meta.audio.sounds "${event}" plays missing sound ${JSON.stringify(sound)}.${namesHint('The sounds', String(sound), [...SOUND_NAMES, ...soundIds])} Fix: {"sound": "<built-in name or sound asset id, or up to 6 joined with |>", "volume": 0–100}.`);
      }
      const volume = (given as { volume?: unknown }).volume;
      if (volume !== undefined && !(typeof volume === 'number' && volume >= 0 && volume <= 100)) say(`meta.audio.sounds "${event}" has volume ${JSON.stringify(volume)}. Fix: a number from 0 to 100.`);
    }
  }
  for (const [id, asset] of Object.entries(project.assets)) {
    if (asset?.type !== 'sound') continue;
    if (asset.variants !== undefined && !(Array.isArray(asset.variants) && asset.variants.every((v) => typeof v === 'string'))) say(`Sound "${id}" has "variants" that are not a list of files. Fix: a list of file URLs, or leave it out.`);
    if (asset.volume !== undefined && !(typeof asset.volume === 'number' && asset.volume >= 0 && asset.volume <= 100)) say(`Sound "${id}" has volume ${JSON.stringify(asset.volume)}. Fix: a number from 0 to 100.`);
    const loop = asset.loop;
    if (loop !== undefined && !(loop && typeof loop.start === 'number' && typeof loop.end === 'number' && loop.end > loop.start && loop.start >= 0)) say(`Sound "${id}" has a "loop" that is not {"start", "end"} in seconds with end after start. Fix: correct it or leave it out.`);
  }
  const missingImage = (asset: string, where: string) =>
    `${where} uses missing image "${asset}".${namesHint("The game's pictures (image assets)", asset, imageIds)} Fix: store a library picture or add an image asset with that id, or use one of these.`;
  const items = new Set(project.variables.filter((v) => v.item).map((v) => v.name));
  for (const v of project.variables) {
    if (v.item && project.assets[v.item.asset]?.type !== 'image') say(missingImage(v.item.asset, `Item "${v.name}"`));
  }
  const needItem = (name: string, where: string) => {
    if (!items.has(name)) say(`${where} uses "${name}", which is not a thing the player can carry.${namesHint('The things the player can carry', name, items)} Fix: give the value "${name}" an "item": {"asset": "<image id>"} in project.variables, or use one of these.`);
  };

  const sceneIds = new Set<string>();
  for (const scene of project.scenes) {
    if (sceneIds.has(scene.id)) say(`Scene id "${scene.id}" is used more than once. Fix: give each scene its own id.`);
    sceneIds.add(scene.id);
  }
  if (!sceneIds.has(project.startScene)) say(`startScene "${project.startScene}" is not one of the scenes.${namesHint("The game's scenes", project.startScene, sceneIds)} Fix: set startScene to the id of the first scene.`);
  const customIds = new Set((Array.isArray(project.customBehaviors) ? project.customBehaviors : []).map((b) => b?.id).filter((id): id is string => typeof id === 'string'));

  /** The right names for a wrong one, of each kind a block can name, as seen from one scene. */
  const hintIn = (scene: Scene) => (kind: HintKind, wrong: string): string => {
    const named = (type: string) => scene.rules.flatMap((r) => (r.when.type === type && 'name' in r.when ? [String(r.when.name)] : []));
    switch (kind) {
      case 'object': return namesHint("The scene's objects", wrong, [...scene.objects, ...scene.prefabs].map((o) => o.id));
      case 'prefab': return namesHint("The scene's prefabs", wrong, scene.prefabs.map((p) => p.id));
      case 'scene': return namesHint("The game's scenes", wrong, sceneIds);
      case 'variable': return namesHint("The game's number values", wrong, variables);
      case 'text': return namesHint("The game's text values", wrong, texts);
      case 'value': return namesHint("The game's values", wrong, [...variables, ...texts]);
      case 'list': return namesHint("The game's lists", wrong, listNames);
      case 'item': return namesHint('The things the player can carry', wrong, items);
      case 'image': return namesHint("The game's pictures (image assets)", wrong, imageIds);
      case 'sound': return namesHint('The sounds', wrong, [...SOUND_NAMES, ...soundIds]);
      case 'music': return namesHint('The music', wrong, [...BUILTIN_MUSIC, ...soundIds]);
      case 'function': return namesHint("The scene's functions (rules with the trigger called)", wrong, named('called'));
      case 'question': return namesHint("The scene's questions (rules with the trigger asked)", wrong, named('asked'));
      case 'message': return namesHint('The messages its rules wait for', wrong, named('message'));
      case 'screen': return namesHint("The scene's screens over the game (its objects' screen)", wrong, scene.objects.map((o) => o.screen ?? ''));
      case 'sequence': return namesHint("The scene's sequences", wrong, (scene.sequences ?? []).map((q) => q?.id ?? ''));
      case 'tutorial': return namesHint("The scene's tutorials", wrong, (scene.tutorials ?? []).map((q) => q?.id ?? ''));
      case 'effect': return namesHint('The library presets and the game\'s effects', wrong, [...VFX_PRESET_NAMES, ...(Array.isArray(project.effects) ? project.effects : []).map((e) => e?.id ?? '')]);
      case 'behavior': return namesHint('The behaviors', wrong, [...behaviorBlocks.keys()]);
      case 'customBehavior': return namesHint("The game's custom behaviors", wrong, customIds);
    }
  };

  /** Strict: a block, object or rule with a field it does not have, without one it must have, or a word not among a field's choices. */
  const shape = (what: string, value: unknown, known: BlockShape | undefined, where: string) => {
    if (!known || value === null || typeof value !== 'object') return;
    // Its amounts, always (not only strict): a wrong one would stop the game when worked out (src/format/amount.ts).
    for (const key of known.amounts ?? []) {
      const given = (value as Record<string, unknown>)[key];
      const problem = given === undefined ? null : amountProblem(given);
      if (problem) say(`${where}: ${what} has "${key}" that ${problem}`);
    }
    if (!strict) return;
    const fieldNames = () => known.fields.map((f) => (known.required.includes(f) ? `${f} (required)` : f)).join(', ');
    for (const key of Object.keys(value)) {
      if (key === 'type' || key === 'kind' || known.fields.includes(key)) continue;
      const near = closest(key, known.fields);
      say(`${where}: ${what} has a field "${key}" that it does not have.${near.length ? ` Did you mean "${near[0]}"?` : ''} Its fields: ${fieldNames()}. Fix: rename or remove "${key}".`);
    }
    for (const key of known.required) {
      if (!(key in value)) say(`${where}: ${what} has no "${key}", which it needs. Its fields: ${fieldNames()}. Fix: add "${key}"; ${exampleOf(what)}.`);
    }
    for (const [key, words] of Object.entries(known.choices)) {
      const given = (value as Record<string, unknown>)[key];
      if (given !== undefined && !words.includes(given as string)) say(`${where}: ${what} has "${key}": ${JSON.stringify(given)}, which is not one of its choices.${namesHint('Its choices', String(given), words)} Fix: use one of these.`);
    }
  };
  /** A block of a type Bazisaz does not have: always refused, as the game would stop at it. */
  const unknownBlock = (category: 'trigger' | 'action' | 'behavior', type: unknown, where: string) => {
    const types = Object.keys(BLOCK_SHAPES[category]);
    const near = closest(String(type), types);
    say(`${where}: there is no ${category} of type ${JSON.stringify(type)} in Bazisaz.${near.length ? ` Did you mean ${near.map((n) => `"${n}"`).join(' or ')}?` : ''} Fix: use one of the ${types.length} ${category}s (search_catalogue {"search": "<word>"} finds them; or ${CATALOGUE}).`);
  };

  for (const scene of project.scenes) {
    const where = `scene "${scene.id}"${scene.name && scene.name !== scene.id ? ` ("${scene.name}")` : ''}`;
    const hint = hintIn(scene);
    shape('the scene', scene, BLOCK_SHAPES.structure.scene, where);
    if (scene.music !== null && project.assets[scene.music]?.type !== 'sound' && !isBuiltinMusic(scene.music)) {
      say(`${where}: its music "${scene.music}" is missing.${hint('music', String(scene.music))} Fix: use one of these, or null for none.`);
    }
    if (scene.attackSlots !== undefined) {
      if (!scene.attackSlots || typeof scene.attackSlots !== 'object' || Array.isArray(scene.attackSlots)) say(`${where}: "attackSlots" must be an object of kinds and numbers, e.g. {"melee": 2, "ranged": 1, "total": 3}.`);
      else for (const [k, v] of Object.entries(scene.attackSlots)) if (!(Number.isInteger(v) && v >= 1 && v <= 50)) say(`${where}: attackSlots "${k}" must be a whole number from 1 to 50 (now ${JSON.stringify(v)}).`);
    }
    if (scene.width < project.meta.width || scene.height < project.meta.height) {
      say(`${where}: the world (${scene.width}×${scene.height}) cannot be smaller than the screen (${project.meta.width}×${project.meta.height}). Fix: make the scene's width and height at least the screen's.`);
    }
    if (scene.effects !== undefined) {
      if (typeof scene.effects !== 'object' || scene.effects === null) say(`${where}: effects must be places with lists of effects. Fix: write "effects": {"all": [{"kind": "bloom"}]}, or leave it out.`);
      else for (const [place, list] of Object.entries(scene.effects)) {
        if (!(EFFECT_PLACES as readonly string[]).includes(place)) say(`${where}: effects on "${place}", which is not a place in a scene.${namesHint('The places', place, EFFECT_PLACES)} Fix: use one of these.`);
        else effectProblems(list, `${where}: ${place}`, strict).forEach(say);
      }
    }
    const ids = new Set<string>();
    const prefabIds = new Set(scene.prefabs.map((p) => p.id));

    const checkObject = (obj: GameObject) => {
      const it = `${where}: "${obj.id}"`;
      if (ids.has(obj.id)) say(`${where}: id "${obj.id}" is used more than once. Fix: give each object and prefab of the scene its own id.`);
      ids.add(obj.id);
      shape(`object "${obj.id}"`, obj, BLOCK_SHAPES.structure.object, where);
      if(obj.queryLayer!==undefined&&(!Number.isInteger(obj.queryLayer)||obj.queryLayer<0||obj.queryLayer>65535))say(`${it}.queryLayer must be an integer0–65535 (query category bits).`);
      if(obj.querySensor!==undefined&&typeof obj.querySensor!=='boolean')say(`${it}.querySensor must be true or false.`);
      if(obj.behaviors.some(b=>b.type==='physics')&&obj.behaviors.some(b=>(b.type==='mover'||b.type==='attack')&&b.sweep))say(`${it}: swept movement is for non-Planck/arcade actors. Fix: use physics.bullet for physical motion, or cast for explicit hit queries.`);
      if (obj.touch !== undefined && (!obj.touch || typeof obj.touch !== 'object' || Array.isArray(obj.touch))) say(`${it}.touch must be an object. Fix: use {"minSize":44}.`);
      else if (obj.touch) {
        for (const key of Object.keys(obj.touch)) if (!['padding','minSize','priority','enabled'].includes(key)) say(`${it}.touch.${key} is unknown. Fix: use padding, minSize, priority or enabled.`);
        if (obj.touch.enabled !== undefined && typeof obj.touch.enabled !== 'boolean') say(`${it}.touch.enabled must be true or false.`);
        for (const [field, lo, hi] of [['padding', 0, 64], ['minSize', 0, 128], ['priority', -100, 100]] as const) {
          const n = obj.touch[field];
          if (n !== undefined && (!Number.isFinite(n) || n < lo || n > hi)) say(`${it}.touch.${field} must be a finite number from ${lo} to ${hi}. Fix: use ${field === 'minSize' ? 44 : 0}.`);
        }
      }
      const visualShape = BLOCK_SHAPES.visual[obj.visual.kind];
      if (!visualShape) say(`${it} has a visual of kind ${JSON.stringify(obj.visual.kind)}, which Bazisaz does not have.${namesHint('The kinds', String(obj.visual.kind), Object.keys(BLOCK_SHAPES.visual))} Fix: use one of these (${CATALOGUE}, Visuals).`);
      else shape(`the visual (${obj.visual.kind}) of "${obj.id}"`, obj.visual, visualShape, where);
      if (obj.visual.kind === 'image') {
        for (const asset of [obj.visual.asset, ...(obj.visual.frames ?? [])]) {
          if (project.assets[asset]?.type !== 'image') say(missingImage(asset, it));
        }
      }
      if (obj.visual.kind === 'image') {
        for (const asset of [...(obj.visual.moveFrames ?? []), ...(obj.visual.airFrames ?? []), ...(obj.visual.hurtFrames ?? []), ...Object.values(obj.visual.faces ?? {}).flat()]) {
          if (project.assets[asset]?.type !== 'image') say(missingImage(asset, it));
        }
      }
      if (obj.visual.kind === 'terrain') {
        const h = obj.visual.heights;
        if (!Array.isArray(h) || h.length < 2 || h.length > 129 || !h.every(y => Number.isFinite(y) && y >= 0 && y <= 0.95))
          say(`${where}: terrain "${obj.id}" needs 2–129 heights from 0 to 0.95. Fix: e.g. "heights": [0.3, 0.2, 0.4].`);
      }
      if (obj.visual.kind === 'bar') {
        needVariable(obj.visual.variable, `${where}: bar "${obj.id}"`);
        if (obj.visual.maxVariable) needVariable(obj.visual.maxVariable, `${where}: bar "${obj.id}"`);
      }
      // A text-input box (item 6) fills a text value.
      if (obj.visual.kind === 'input') {
        if (!texts.has(obj.visual.variable)) say(`${where}: text input "${obj.id}" fills text value "${obj.visual.variable}", which the game does not have.${namesHint("The game's text values", obj.visual.variable, texts)} Fix: add {"name": "${obj.visual.variable}", "initial": "", "saved": false} to project.textVariables, or use one of these.`);
        if (!(obj.visual.size > 0)) say(`${where}: text input "${obj.id}" needs a letter size above zero. Fix: e.g. "size": 40.`);
      }
      if (obj.visual.kind === 'bag' && !(obj.visual.slots >= 1)) say(`${where}: bag "${obj.id}" needs at least one place. Fix: e.g. "slots": 4.`);
      if (obj.visual.kind === 'tiles') {
        const tiles = obj.visual;
        if (!(tiles.cell > 0)) say(`${where}: tile map "${obj.id}" needs a cell size above zero. Fix: e.g. "cell": 64.`);
        if (!Array.isArray(tiles.rows) || tiles.rows.some((r) => typeof r !== 'string')) say(`${where}: tile map "${obj.id}" has broken rows. Fix: "rows" is a list of texts, one per row, e.g. ["....", "####"].`);
        for (const [key, kind] of Object.entries(tiles.kinds ?? {})) {
          if (key.length !== 1 || key === '.') say(`${where}: tile map "${obj.id}" names a kind "${key}"; kinds are one character other than ".". Fix: use one letter or sign, such as "#".`);
          if (kind.asset && project.assets[kind.asset]?.type !== 'image') say(missingImage(kind.asset, `${where}: tile map "${obj.id}"`));
          for (const asset of kind.autotile ?? []) if (asset && project.assets[asset]?.type !== 'image') say(missingImage(asset, `${where}: tile map "${obj.id}"`));
        }
      }
      if (obj.behaviors.some((b) => b.type === 'scrollImage') && obj.visual.kind !== 'image') {
        say(`${it} scrolls its image but has no image. Fix: give it an image visual, or remove the behavior scrollImage.`);
      }
      // Visual effects (item 4): kinds Bazisaz has, one of each, settings they have.
      effectProblems(obj.effects, it, strict).forEach(say);
      if (obj.z !== undefined && !(typeof obj.z === 'number' && Number.isFinite(obj.z))) say(`${it} has a drawing order "z" that is not a number. Fix: a number, higher in front, e.g. "z": 5 (or leave it out: 0).`);
      const types = new Set(obj.behaviors.map((b) => b.type));
      if (types.has('jumper') && !types.has('body') && !types.has('physics')) say(`${it} jumps but has no body. Fix: add a behavior {"type": "body", "gravity": true, "solidTag": "<the ground's group>", "bounce": 0, "edges": "none", "oneWay": false} to it.`);
      if (types.has('body') && types.has('physics')) say(`${it} has both a body and real physics; it can have only one. Fix: remove one of the behaviors body and physics.`);
      // Every behavior is a block in its own file (src/blocks/behaviors/), which checks itself.
      const kit: BehaviorCheckKit = {
        project,
        object: obj,
        say: (problem) => say(`${where}: ${problem}`),
        needVariable: (variable) => needVariable(variable, it),
        hasPrefab: (id) => prefabIds.has(id),
        hint,
      };
      obj.behaviors.forEach((b, i) => {
        const block = behaviorBlocks.get(b?.type);
        if (!block) return unknownBlock('behavior', b?.type, `${it}, behaviors[${i}]`);
        shape(`behavior ${b.type}`, b, BLOCK_SHAPES.behavior[b.type], `${it}, behaviors[${i}]`);
        block.check?.(b as never, kit);
      });
    };
    scene.objects.forEach(checkObject);
    scene.prefabs.forEach(checkObject);

    checkRules(scene.rules, scene, where, ids, prefabIds, null);
    checkOnboarding(scene, where, ids, prefabIds);
  }
  // Tutorial ids are the device's memory of what each player saw: unique in the whole game.
  const tutorialIds = new Map<string, string>();
  for (const scene of project.scenes) {
    for (const t of Array.isArray(scene.tutorials) ? scene.tutorials : []) {
      if (!t || typeof t.id !== 'string') continue;
      const other = tutorialIds.get(t.id);
      if (other !== undefined) say(`scene "${scene.id}": tutorial id "${t.id}" is also used in scene "${other}". The device remembers each tutorial by its id. Fix: give each tutorial an id of its own in the whole game.`);
      else tutorialIds.set(t.id, scene.id);
    }
  }

  // Visual effects (milestone 2, D): the game's named effects and its effects style. Never about what uses them, so
  // an effect can be written before the rules that play it.
  const effects = project.effects;
  if (effects !== undefined && !Array.isArray(effects)) say('effects must be a list. Fix: write "effects": [{"id": "enemyHit", "preset": "hit", "color": "#ff5a5f"}], or leave it out.');
  const effectIds = new Set<string>();
  for (const [i, effect] of (Array.isArray(effects) ? effects : []).entries()) {
    const id = effect && typeof effect === 'object' && typeof effect.id === 'string' ? effect.id : `#${i + 1}`;
    for (const problem of profileProblems(effect)) say(`effect "${id}": ${problem}. Fix: see the vfx parts in the catalogue (kinds ${VFX_PART_KINDS.join(', ')}), or start from a preset: {"id": "${id}", "preset": "hit"}.`);
    if (effectIds.has(id)) say(`effect id "${id}" is used twice. Fix: give each effect its own id.`);
    effectIds.add(id);
    if (VFX_PRESET_NAMES.includes(id as never)) say(`effect id "${id}" is also the name of a library preset, which it would hide. Fix: give it a name of its own ("my${id[0].toUpperCase()}${id.slice(1)}").`);
  }
  if (project.meta.vfx !== undefined && !(VFX_STYLES as readonly string[]).includes(project.meta.vfx)) say(`meta.vfx "${String(project.meta.vfx)}" is not a style. Fix: use one of ${VFX_STYLES.join(', ')}, or leave it out.`);

  // Custom behaviors (item 3): a name, settings with names like values', and rules about "this object" and groups.
  const made = project.customBehaviors;
  if (made !== undefined && !Array.isArray(made)) say('customBehaviors must be a list. Fix: write "customBehaviors": [...], or leave it out.');
  const madeIds = new Set<string>();
  for (const behavior of Array.isArray(made) ? made : []) {
    if (!behavior || typeof behavior.id !== 'string' || typeof behavior.name !== 'string' || !Array.isArray(behavior.settings) || !Array.isArray(behavior.rules)) {
      say('A custom behavior needs an id, a name, a list of settings and a list of rules. Fix: write it as {"id": "bob", "name": "Bob", "settings": [{"name": "height", "initial": 20}], "rules": []}.');
      continue;
    }
    const where = `custom behavior "${behavior.id}"`;
    if (madeIds.has(behavior.id)) say(`Custom behavior id "${behavior.id}" is used more than once. Fix: give each custom behavior its own id.`);
    madeIds.add(behavior.id);
    if (!behavior.name.trim()) say(`${where} has no name. Fix: give it a "name", shown in the editor.`);
    const settingNames = new Set<string>();
    for (const setting of behavior.settings) {
      if (!setting || typeof setting.name !== 'string' || !VALUE_NAME.test(setting.name) || typeof setting.initial !== 'number' || !Number.isFinite(setting.initial)) {
        say(`${where}: a setting needs a name of Latin letters, digits or _ and a starting number. Fix: write it as {"name": "speed", "initial": 100}.`);
        continue;
      }
      if (settingNames.has(setting.name)) say(`${where}: the setting "${setting.name}" is there twice. Fix: keep one.`);
      settingNames.add(setting.name);
    }
    // Its rules are checked against every scene that has an object with it (or the start scene, if none yet).
    const using = project.scenes.filter((sc) => [...sc.objects, ...sc.prefabs].some((o) => o.behaviors.some((b) => b.type === 'custom' && b.behavior === behavior.id)));
    const scenes = using.length ? using : project.scenes.filter((sc) => sc.id === project.startScene).slice(0, 1);
    for (const scene of scenes) {
      const ids = new Set([...scene.objects, ...scene.prefabs].map((o) => o.id));
      checkRules(behavior.rules, scene, `${where} (in scene "${scene.id}")`, ids, new Set(scene.prefabs.map((p) => p.id)), behavior.id);
    }
  }
  return problems;

  /**
   * Sequences and tutorials of a scene (milestone 2, C): their shape, their limits, the blocks in their steps (checked
   * as the rules' are, said by where they are), the sequences they name, and what would make one impossible to finish.
   */
  function checkOnboarding(scene: Scene, where: string, ids: Set<string>, prefabIds: Set<string>): void {
    const fix = (text: string): void => {
      say(`${where}: ${text}`);
    };
    const kinds = INPUT_KINDS as readonly string[];
    const checkBlock = (block: unknown, at: string) => {
      if (block === undefined) return;
      if (!Array.isArray(block) || block.some((k) => !kinds.includes(k as string))) fix(`${at} has "block": ${JSON.stringify(block)}; it is a list of kinds of input. Fix: use some of ${INPUT_KINDS.map((k) => `"${k}"`).join(', ')}, e.g. "block": ["tap"].`);
    };
    const amountAt = (value: unknown, key: string, at: string) => {
      // Its shape is checked with the step's (shape: amounts); a time also cannot be below zero.
      if (value === undefined) return;
      if (typeof value === 'number' && value < 0) fix(`${at} has "${key}": ${value}, a time below zero. Fix: a number of seconds, 0 or more.`);
    };
    /** Actions, a trigger and a condition of one step, checked by the same code as a rule's, said as the step. */
    const checkPart = (part: string, actions: Action[] | undefined, when: Trigger | undefined, condition: Condition | undefined) => {
      if (actions !== undefined && !Array.isArray(actions)) return fix(`${part} has "do" (or "done", "finish") that is not a list of actions. Fix: write a list, e.g. [{"type": "shake", "strength": 12}].`);
      for (const a of actions ?? []) {
        if (a?.type === 'wait') fix(`${part} has the action "wait" in a list of actions; there it would set the rest aside outside the sequence. Fix: make the wait a step of its own: {"wait": ${JSON.stringify((a as { seconds?: unknown }).seconds ?? 1)}}.`);
      }
      if (when !== undefined && (when === null || typeof when !== 'object')) return fix(`${part} has "when" that is not a trigger. Fix: e.g. "when": {"type": "tap"}.`);
      if (when && ['start', 'called', 'asked'].includes(when.type)) fix(`${part} waits for the trigger "${when.type}", which never happens while a step waits. Fix: start the sequence from a rule with that trigger instead, or wait for another trigger.`);
      const rule: Rule = { id: part, when: when ?? { type: 'start' }, condition: condition ?? null, then: actions ?? [] };
      checkRules([rule], scene, where, ids, prefabIds, null, part);
    };
    // ── Sequences ──
    const sequences = scene.sequences;
    if (sequences !== undefined && !Array.isArray(sequences)) return fix('"sequences" must be a list. Fix: write "sequences": [...], or leave it out.');
    const seqIds = new Set<string>();
    const list = (sequences ?? []).filter((q) => {
      if (q && typeof q === 'object' && typeof q.id === 'string' && q.id && Array.isArray(q.steps)) return true;
      fix(`a sequence (${JSON.stringify(q)?.slice(0, 80)}) needs an id and a list of steps. Fix: write it as {"id": "intro", "steps": [{"do": [...]}, {"wait": 1}]}.`);
      return false;
    });
    if (list.length > SEQUENCE_LIMITS.sequences) fix(`has ${list.length} sequences; a scene can have ${SEQUENCE_LIMITS.sequences}. Fix: join some, or move some to other scenes.`);
    for (const q of list) {
      const at = `sequence "${q.id}"`;
      if (seqIds.has(q.id)) fix(`${at}: the id is used by two sequences. Fix: give each sequence of the scene its own id.`);
      seqIds.add(q.id);
      shape('the sequence', q, BLOCK_SHAPES.structure.sequence, `${where}: ${at}`);
      if (q.steps.length === 0) fix(`${at} has no steps. Fix: add steps, e.g. [{"do": [...]}, {"wait": 1}].`);
      if (q.steps.length > SEQUENCE_LIMITS.steps) fix(`${at} has ${q.steps.length} steps; a sequence can have ${SEQUENCE_LIMITS.steps}. Fix: split it into sequences run one after another (sequenceDone) or together.`);
      if (q.again !== undefined && q.again !== 'ignore' && q.again !== 'restart') fix(`${at} has "again": ${JSON.stringify(q.again)}. Fix: "ignore" or "restart".`);
      checkBlock(q.block, at);
      if (q.ifStopped !== undefined) {
        if (!Array.isArray(q.ifStopped)) fix(`${at} has "ifStopped" that is not a list of actions. Fix: e.g. "ifStopped": [{"type": "hide", "target": {...}}].`);
        else checkPart(`${at}, ifStopped`, q.ifStopped, undefined, undefined);
      }
      q.steps.forEach((step, i) => {
        const part = `${at}, step ${i + 1}${step && typeof step === 'object' && typeof step.name === 'string' ? ` ("${step.name}")` : ''}`;
        if (!step || typeof step !== 'object' || Array.isArray(step)) return fix(`${part} is not a step. Fix: a step is {"do": [...]}, {"wait": 1}, {"when": {...}}, {"condition": {...}} or {"together": [...]}.`);
        shape('the step', step, BLOCK_SHAPES.structure.sequenceStep, `${where}: ${part}`);
        const has = (['do', 'wait', 'when', 'together'] as const).filter((k) => step[k] !== undefined);
        const kindsOf = has.length + (step.condition !== undefined && step.when === undefined ? 1 : 0);
        if (kindsOf !== 1) return fix(`${part} is ${kindsOf === 0 ? 'none' : `${has.join(' and ')}${step.condition !== undefined && step.when === undefined ? ' and condition' : ''} at once`}; a step is one kind. Fix: one of {"do": [...]}, {"wait": 1}, {"when": {...}} (with "condition" if it must also hold), {"condition": {...}} or {"together": [...]}; split the rest into steps of their own.`);
        if ((step.timeout !== undefined || step.ifTimeout !== undefined) && (step.do !== undefined || step.wait !== undefined)) fix(`${part} has a timeout, but a ${step.do ? '"do"' : '"wait"'} step never waits for anything else. Fix: remove "timeout"/"ifTimeout".`);
        if (step.ifTimeout !== undefined && step.ifTimeout !== 'next' && step.ifTimeout !== 'stop') fix(`${part} has "ifTimeout": ${JSON.stringify(step.ifTimeout)}. Fix: "next" or "stop".`);
        amountAt(step.wait, 'wait', part);
        amountAt(step.timeout, 'timeout', part);
        if (step.together !== undefined) {
          if (!Array.isArray(step.together) || step.together.length === 0 || step.together.some((x) => typeof x !== 'string')) fix(`${part} has "together" that is not a list of sequence ids. Fix: e.g. "together": ["door", "music"].`);
          else if (step.together.length > SEQUENCE_LIMITS.together) fix(`${part} starts ${step.together.length} sequences together; at most ${SEQUENCE_LIMITS.together}. Fix: group some in a sequence of their own.`);
          for (const child of Array.isArray(step.together) ? step.together : []) {
            if (child === q.id) fix(`${part} starts its own sequence "${child}" together with itself, which can never end. Fix: name other sequences.`);
            else if (!list.some((o) => o.id === child)) fix(`${part} starts sequence "${child}", which the scene does not have.${namesHint("The scene's sequences", child, list.map((o) => o.id))} Fix: name one of these, or add it.`);
          }
        }
        checkPart(part, step.do, step.when, step.condition);
      });
    }
    // Groups inside groups: no circle, and no deeper than the limit.
    const childrenOf = (id: string) => list.find((o) => o.id === id)?.steps.flatMap((st) => (st && Array.isArray(st.together) ? st.together : [])) ?? [];
    const depthOf = (id: string, path: string[]): number => {
      if (path.includes(id)) {
        fix(`sequences start each other in a circle: ${[...path, id].join(' → ')}; it would never end. Fix: break the circle.`);
        return Infinity;
      }
      const kids = childrenOf(id).filter((c) => c !== id && list.some((o) => o.id === c));
      return 1 + Math.max(0, ...kids.map((c) => depthOf(c, [...path, id])));
    };
    for (const q of list) {
      const depth = depthOf(q.id, []);
      if (Number.isFinite(depth) && depth > SEQUENCE_LIMITS.depth) fix(`sequence "${q.id}" starts sequences ${depth} deep together; at most ${SEQUENCE_LIMITS.depth}. Fix: flatten some of them.`);
      if (!Number.isFinite(depth)) break;
    }
    // A sequence that takes no time and starts itself again would run 120 times a second for ever.
    const takesTime = (q: Sequence) => q.steps.some((st) => st && (st.wait !== undefined || st.when !== undefined || st.condition !== undefined || st.together !== undefined));
    const startsIt = (actions: Action[] | undefined, id: string) => (actions ?? []).some((a) => a?.type === 'sequence' && a.name === id && a.op !== 'stop');
    for (const q of list) {
      if (takesTime(q)) continue;
      const self = q.steps.some((st) => st && startsIt(st.do, q.id) && (q.again === 'restart' || st.do?.some((a) => a?.type === 'sequence' && a.name === q.id && a.op === 'restart')));
      const onEnd = scene.rules.some((r) => r.when.type === 'sequenceDone' && r.when.name === q.id && startsIt(ruleActions(r), q.id));
      if (self || onEnd) fix(`sequence "${q.id}" takes no time and is started again ${self ? 'by its own steps' : 'when it ends'}: it would repeat for ever, 120 times a second. Fix: give it a {"wait": …} step, or do not start it again.`);
    }
    // A sequence no rule starts yet is not refused: an agent adds a sequence and then the rule that starts it, one
    // checked change at a time (the recipes found that refusing it made neither order possible). The lab shows it.
    // ── Tutorials ──
    const tutorials = scene.tutorials;
    if (tutorials !== undefined && !Array.isArray(tutorials)) return fix('"tutorials" must be a list. Fix: write "tutorials": [...], or leave it out.');
    const tutList = (tutorials ?? []).filter((t) => {
      if (t && typeof t === 'object' && typeof t.id === 'string' && t.id && Array.isArray(t.steps)) return true;
      fix(`a tutorial (${JSON.stringify(t)?.slice(0, 80)}) needs an id and a list of steps. Fix: write it as {"id": "basics", "steps": [{"id": "move", "text": "Drag to move", "when": {...}}]}.`);
      return false;
    });
    if (tutList.length > TUTORIAL_LIMITS.tutorials) fix(`has ${tutList.length} tutorials; a scene can have ${TUTORIAL_LIMITS.tutorials}. Fix: join some (one tutorial can hold several steps, each a card).`);
    for (const t of tutList) {
      const at = `tutorial "${t.id}"`;
      shape('the tutorial', t, BLOCK_SHAPES.structure.tutorial, `${where}: ${at}`);
      if (t.steps.length === 0) fix(`${at} has no steps. Fix: add steps, e.g. [{"id": "move", "text": "Drag to move", "when": {...}}].`);
      if (t.steps.length > TUTORIAL_LIMITS.steps) fix(`${at} has ${t.steps.length} steps; a tutorial can have ${TUTORIAL_LIMITS.steps}. Fix: split it into tutorials started one after another (tutorialDone).`);
      if (t.start !== undefined && !['firstPlay', 'always', 'action'].includes(t.start)) fix(`${at} has "start": ${JSON.stringify(t.start)}. Fix: "firstPlay" (the default), "always" or "action".`);
      if (t.version !== undefined && !(Number.isInteger(t.version) && t.version >= 1)) fix(`${at} has "version": ${JSON.stringify(t.version)}; it is a whole number from 1. Fix: e.g. "version": 2.`);
      if (t.skip !== undefined && typeof t.skip !== 'boolean') fix(`${at} has "skip": ${JSON.stringify(t.skip)}. Fix: true or false.`);
      if (t.style !== undefined && t.style !== 'lesson' && t.style !== 'hint') fix(`${at} has "style": ${JSON.stringify(t.style)}. Fix: "lesson" (the default) or "hint".`);
      if (t.style === 'hint' && (t.block?.length || t.steps.some((st) => st?.block?.length))) fix(`${at} is a hint but holds input back ("block"): a hint only suggests, the player stays free. Fix: remove "block", or make it a lesson ("style": "lesson").`);
      checkBlock(t.block, at);
      checkPart(`${at}, finish`, t.finish, undefined, undefined);
      // C final 2: reading with the game held still; a hint never stops the game.
      if (t.reading !== undefined && t.reading !== 'pause' && t.reading !== 'none') fix(`${at} has "reading": ${JSON.stringify(t.reading)}. Fix: "pause" (the default for a lesson: the game stands still while the player reads, until Continue) or "none" (the game keeps running).`);
      if (t.style === 'hint' && (t.reading === 'pause' || t.steps.some((st) => st?.reading === 'pause'))) fix(`${at} is a hint but stops the game ("reading": "pause"): a hint must never interrupt play. Fix: remove "reading", or make it a lesson ("style": "lesson").`);
      if (t.condition !== undefined) checkPart(`${at}, condition`, undefined, undefined, t.condition);
      const stepIds = new Set<string>();
      t.steps.forEach((step, i) => {
        const part = `${at}, step ${i + 1}${step && typeof step.id === 'string' ? ` ("${step.id}")` : ''}`;
        if (!step || typeof step !== 'object' || typeof step.id !== 'string' || !step.id || typeof step.text !== 'string') return fix(`${part} needs an id and a text. Fix: write it as {"id": "move", "text": "Drag to move", "when": {...}}.`);
        shape('the step', step, BLOCK_SHAPES.structure.tutorialStep, `${where}: ${part}`);
        if (stepIds.has(step.id)) fix(`${part}: the id "${step.id}" is used by two steps. Fix: give each step its own id.`);
        stepIds.add(step.id);
        if (!step.text.trim()) fix(`${part} has no words. Fix: a short "text" saying what to do, e.g. "Tap the enemy to attack".`);
        if (step.text.length > TUTORIAL_LIMITS.text) fix(`${part} has ${step.text.length} letters of text; at most ${TUTORIAL_LIMITS.text} fit on a phone. Fix: say it shorter, or split the step.`);
        if (step.why !== undefined && (typeof step.why !== 'string' || step.why.length > TUTORIAL_LIMITS.why)) fix(`${part} has "why" ${typeof step.why !== 'string' ? 'that is not words' : `of ${step.why.length} letters; at most ${TUTORIAL_LIMITS.why}`}. Fix: a few words on what it is for, e.g. "why": "Sparks open the door".`);
        if (step.placement !== undefined && !['auto', 'above', 'below', 'left', 'right', 'panel'].includes(step.placement)) fix(`${part} has "placement": ${JSON.stringify(step.placement)}. Fix: "auto" (the default: next to the target), "above", "below", "left", "right" or "panel".`);
        if (step.reading !== undefined && step.reading !== 'pause' && step.reading !== 'none') fix(`${part} has "reading": ${JSON.stringify(step.reading)}. Fix: "pause" (the game stands still while it is read, until Continue) or "none" (the game keeps running).`);
        if (t.style === 'hint' && step.when === undefined && step.condition === undefined && step.wait === undefined) fix(`${part} is a step of a hint with nothing that ends it: a hint never takes a tap. Fix: add "when", "condition" or "wait".`);
        if (step.gesture !== undefined && !(GESTURES as readonly string[]).includes(step.gesture)) fix(`${part} has "gesture": ${JSON.stringify(step.gesture)}.${namesHint('The gestures', String(step.gesture), [...GESTURES])} Fix: use one of these.`);
        if (step.ifTimeout !== undefined && step.ifTimeout !== 'next' && step.ifTimeout !== 'skip') fix(`${part} has "ifTimeout": ${JSON.stringify(step.ifTimeout)}. Fix: "next" or "skip".`);
        if (step.ifGone !== undefined && step.ifGone !== 'wait' && step.ifGone !== 'next') fix(`${part} has "ifGone": ${JSON.stringify(step.ifGone)}. Fix: "wait" or "next".`);
        if (step.ifGone !== undefined && !step.target) fix(`${part} has "ifGone" but no "target" that could be gone. Fix: add a "target", or remove "ifGone".`);
        if (step.target !== undefined) {
          if (!step.target || typeof step.target !== 'object') fix(`${part} has a "target" that is not a reference. Fix: {"by": "id", "id": "<object>"} or {"by": "tag", "tag": "<group>"}.`);
          else if (step.target.by === 'id' && !ids.has(step.target.id)) fix(`${part} points at missing object "${step.target.id}".${namesHint("The scene's objects and prefabs", step.target.id, [...ids])} Fix: use one of these ids, or a group: {"by": "tag", "tag": "<group>"}.`);
          else if (step.target.by === 'self') fix(`${part} points at "this object", which only a custom behavior's rules can. Fix: {"by": "id", …} or {"by": "tag", …}.`);
        }
        if (step.wait !== undefined && (step.when !== undefined || step.condition !== undefined)) fix(`${part} has "wait" and ${step.when ? '"when"' : '"condition"'}: a step goes on by itself after a wait only when the player has nothing to do. Fix: remove "wait" (use "timeout" to stop waiting), or remove "${step.when ? 'when' : 'condition'}".`);
        if (step.timeout !== undefined && step.when === undefined && step.condition === undefined) fix(`${part} has a timeout but waits for nothing the player does (it goes on with a tap${step.wait !== undefined ? ' or after its wait' : ''}). Fix: remove "timeout", or add a "when"/"condition".`);
        amountAt(step.wait, 'wait', part);
        amountAt(step.timeout, 'timeout', part);
        checkBlock(step.block, part);
        if (step.play !== undefined) {
          if (typeof step.play !== 'string' || !step.play) fix(`${part} has "play": ${JSON.stringify(step.play)}; it names a sequence of the scene. Fix: e.g. "play": "show-jump".`);
          else if (!list.some((o) => o.id === step.play)) fix(`${part} plays sequence "${step.play}", which the scene does not have.${namesHint("The scene's sequences", step.play, list.map((o) => o.id))} Fix: name one of these, or add it.`);
          else if (list.find((o) => o.id === step.play)?.autoStart) fix(`${part} plays sequence "${step.play}", which also starts by itself with the scene: the step would not own it. Fix: remove "autoStart" from it, or play another sequence.`);
        }
        checkPart(part, step.do, step.when, step.condition);
        checkPart(`${part}, done`, step.done, undefined, undefined);
        // Contradictions: the step holds back the very input it waits for (C4).
        const blocked = new Set([...(Array.isArray(t.block) ? t.block : []), ...(Array.isArray(step.block) ? step.block : [])]);
        const w = step.when;
        const sameTarget = (ref: Ref | undefined) => Boolean(ref && step.target && JSON.stringify(ref) === JSON.stringify(step.target));
        const clash =
          w?.type === 'tap' && blocked.has('tap') ? 'a tap on the screen, while it holds back taps (only a tap on its target gets through)' :
          w?.type === 'tapObject' && blocked.has('tap') && !sameTarget(w.target) ? 'a tap on an object that is not its target, while it holds back taps' :
          w?.type === 'swipe' && blocked.has('swipe') ? 'a swipe, while it holds back swipes' :
          w?.type === 'padButton' && blocked.has('pad') ? 'a gamepad button, while it holds back the gamepad' :
          w?.type === 'holding' && blocked.has('move') ? 'a finger held on the screen, while it holds back moving (a free finger moves)' :
          step.when === undefined && step.condition === undefined && step.wait === undefined && blocked.has('tap') && false ? '' : null;
        if (clash) fix(`${part} can never be done: it waits for ${clash}. Fix: remove "${w?.type === 'swipe' ? 'swipe' : w?.type === 'padButton' ? 'pad' : w?.type === 'holding' ? 'move' : 'tap'}" from "block"${w?.type === 'tapObject' ? ', or make the step\'s "target" the object to tap' : ''}.`);
      });
    }
  }

  /**
   * The rules of a scene, or of a custom behavior (`behavior`, its id), seen from that scene: dangling references,
   * duplicate ids, and what every block checks itself.
   */
  function checkRules(rules: Rule[], scene: Scene, where: string, ids: Set<string>, prefabIds: Set<string>, behavior: string | null, part?: string): void {
    const hint = hintIn(scene);
    const checkRef = (ref: Ref | Place, rule: string) => {
      if (typeof ref === 'string') {
        if (!['first', 'second', 'self', 'tap', 'offscreen', 'inView', 'inScene'].includes(ref)) say(`${where}: ${rule} has invalid reference ${JSON.stringify(ref)}. Fix: use {"by":"id","id":${JSON.stringify(ref)}} or {"by":"tag","tag":${JSON.stringify(ref)}}.`);
        return;
      }
      if (typeof ref !== 'object' || ref === null) { say(`${where}: ${rule} needs a reference object. Fix: {"by":"id","id":"hero"}.`); return; }
      if (ref.by === 'id' && behavior !== null) say(`${where}: ${rule} names one object ("${ref.id}"); a behavior's rules name "this object" or groups. Fix: use {"by": "self"} or {"by": "tag", "tag": "<group>"}.`);
      else if (ref.by === 'id' && !ids.has(ref.id)) say(`${where}: ${rule} refers to missing object "${ref.id}".${hint('object', ref.id)} Fix: use one of these ids, or a group: {"by": "tag", "tag": "<group>"}.`);
      if (ref.by === 'self' && behavior === null) say(`${where}: ${rule} says "this object", which only a custom behavior's rules can. Fix: use "first", "second", {"by": "id", "id": …} or {"by": "tag", "tag": …}.`);
      // A group's where test may compare with a game value or a formula of game values (gap 7 of the Stone Temple trial).
      if (ref.by === 'tag' && ref.where && typeof ref.where.value !== 'number') {
        const v = ref.where.value as unknown as Record<string, unknown> | null;
        if (v && typeof v.variable === 'string') needVariable(v.variable, `${where}: ${rule}'s where`);
        else if (v && typeof v.formula === 'string') {
          const problem = formulaProblem(v.formula);
          if (problem) say(`${where}: ${rule}'s where compares with the formula "${v.formula}", which ${problem}.`);
          else for (const name of formulaNames(v.formula)) if (!variables.has(name)) say(missingVariable(name, `${where}: ${rule}'s where`));
        } else say(`${where}: ${rule}'s where compares with ${JSON.stringify(ref.where.value)}. Fix: a number, {"variable":"c"} or {"formula":"c + 1"}.`);
      }
      if (ref.by !== 'id' && ref.by !== 'tag' && ref.by !== 'self') say(`${where}: ${rule} has a reference ${JSON.stringify(ref)} that is not one. Fix: {"by": "id", "id": "<object id>"} or {"by": "tag", "tag": "<group>"}.`);
    };
    const ruleIds = new Set(rules.map((r) => r.id));
    for (const rule of rules) {
      // `part`: the actions and waits of a sequence or tutorial step, checked as a rule but said as what they are.
      const name = part ?? `rule "${rule.id}" (when ${rule.when.type})`;
      const label = part ?? `rule "${rule.id}"`;
      if (behavior !== null && (rule.when.type === 'called' || rule.when.type === 'asked')) {
        say(`${where}: ${name} is a function or a question; those belong to a scene's rules, not a behavior's. Fix: move it to the scene's rules.`);
      }
      const w = rule.when;
      // What every block checks with; a problem is said after where the rule is.
      const kit: CheckKit = {
        project,
        scene,
        needList: (list) => {
          if (!listNames.has(list)) say(`${where}: ${name} uses list "${list}", which the game does not have.${hint('list', list)} Fix: add {"name": "${list}", "kind": "number", "initial": []} to project.lists, or use one of these.`);
        },
        say: (problem) => say(`${where}: ${name} ${problem}`),
        checkRef: (ref) => checkRef(ref, name),
        needVariable: (variable) => needVariable(variable, `${where}: ${name}`),
        needItem: (item) => needItem(item, `${where}: ${name}`),
        checkText: (text, value) => checkText(text, value, `${where}: ${name}`),
        hasPrefab: (id) => prefabIds.has(id),
        hasScene: (id) => sceneIds.has(id),
        hint,
      };
      // Every trigger is a block in its own file (src/blocks/triggers/), which checks itself.
      const trigger = triggerBlocks.get(w.type);
      if (!trigger) unknownBlock('trigger', w.type, `${where}: ${label}`);
      else {
        if ('target' in w && w.target !== undefined) checkRef(w.target, name);
        shape(`its trigger (${w.type})`, w, BLOCK_SHAPES.trigger[w.type], `${where}: ${label}`);
        trigger.check?.(w as never, kit);
      }
      // Sub-rules (item 2): each a rule without a trigger, with its own id, conditions and actions.
      const badSub = (s: SubRule): boolean =>
        !s || typeof s.id !== 'string' || !Array.isArray(s.then) || (s.sub !== undefined && (!Array.isArray(s.sub) || s.sub.some(badSub)));
      if (rule.sub !== undefined && (!Array.isArray(rule.sub) || rule.sub.some(badSub))) {
        say(`${where}: ${name} has a sub-rule without an id or a list of actions. Fix: each sub-rule is {"id": "...", "condition": {...}, "then": [...]}.`);
        continue;
      }
      for (const r of ruleTree(rule)) {
        if (r !== rule && ruleIds.has(r.id)) say(`${where}: ${name} has a sub-rule "${r.id}" whose id is used twice. Fix: give it an id of its own.`);
        ruleIds.add(r.id);
        const at = r === rule ? `${where}: ${label}` : `${where}: ${label}, sub-rule "${r.id}"`;
        if (part === undefined) shape(r === rule ? 'the rule' : 'the sub-rule', r, r === rule ? BLOCK_SHAPES.structure.rule : BLOCK_SHAPES.structure.subRule, at);
        // Each action, said by where it is in the rule (then[0], otherwise[1]).
        for (const list of ['then', 'otherwise'] as const) {
          (r[list] ?? []).forEach((a, i) => {
            if (!actionBlocks.get(a?.type)) return unknownBlock('action', a?.type, `${at}, ${list}[${i}]`);
            shape(`action ${a.type}`, a, BLOCK_SHAPES.action[a.type], `${at}, ${list}[${i}]`);
          });
        }
        [r.condition, ...(r.also ?? [])].forEach((c, i) => {
          if (c) shape('the condition', c, BLOCK_SHAPES.structure.condition, `${at}, ${i === 0 ? 'condition' : `also[${i - 1}]`}`);
        });
      }
      for (const condition of ruleConditions(rule)) {
        const amounts = [condition.value, condition.a1, condition.a2, condition.a3];
        if (condition.touching !== undefined) {
          // Touching (gap 8): an object and a group.
          if (condition.of !== undefined) checkRef(condition.of, name);
          if (!condition.touching) say(`${where}: ${name} asks whether something touches a group, but names no group. Fix: set "touching" to a group's name, e.g. "enemy".`);
        } else if (condition.check !== undefined) {
          // A question the user made: some rule of the scene must answer it.
          if (!scene.rules.some((r) => r.when.type === 'asked' && r.when.name === condition.check)) {
            say(`${where}: ${name} asks "${condition.check}", which no rule of the scene answers.${hint('question', condition.check)} Fix: add a rule {"when": {"type": "asked", "name": "${condition.check}"}, ...} whose conditions are the answer, or ask one of these.`);
          }
        } else if (condition.of === undefined) needVariable(condition.name, `${where}: ${name}`);
        // A condition about an object's own value names no game variable.
        for (const than of amounts) if (typeof than === 'object' && than !== null && 'variable' in than) needVariable(than.variable, `${where}: ${name}`);
      }

      for (const a of ruleActions(rule)) {
        const block = actionBlocks.get(a?.type);
        if (!block) continue; // Said above, where it is.
        if ('target' in a) checkRef(a.target, name);
        // Blocks in their own files (src/blocks/) check themselves.
        block.check?.(a as never, kit);
        // An empty picture or music is "not chosen yet" (or, for music, silence), which plays fine.
      }
      // Formulas (gap 3), wherever an amount is: they must read, and name only values the game has.
      for (const formula of formulasIn(rule)) {
        const problem = formulaProblem(formula);
        if (problem) say(`${where}: ${name} has a formula "${formula}" that ${problem}. Fix: write it like "(score + 2) * 3" (${CATALOGUE}, Amounts and formulas).`);
        else {
          for (const value of formulaNames(formula)) needVariable(value, `${where}: ${name}`);
          for (const group of formulaGroups(formula)) if (!hasGroup(group)) say(`${where}: ${name} has a formula "${formula}" that numbers parts of "${group}", but the game has no values "${group}.1", "${group}.2"….${noGroup(group)}`);
        }
      }
    }
  }
}

/** Every formula in a rule (its trigger, conditions, actions and sub-rules), however deep in an amount. */
function formulasIn(part: unknown, into: string[] = []): string[] {
  if (Array.isArray(part)) part.forEach((inner) => formulasIn(inner, into));
  else if (part !== null && typeof part === 'object') {
    const entry = part as Record<string, unknown>;
    if (typeof entry.formula === 'string' && Object.keys(entry).length === 1) into.push(entry.formula);
    else Object.values(entry).forEach((inner) => formulasIn(inner, into));
  }
  return into;
}
