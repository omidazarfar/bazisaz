import { formulaNames } from '../runtime/formula';
import { EMPTY_TILE, mapRuleActions, ruleActions, ruleConditions, type Action, type Behavior, type CustomBehavior, type GameObject, type GameProject, type Place, type Ref, type Rule, type Scene, type SubRule, type TilesVisual, type Visual } from '../format/types';
import { validateProject } from '../format/validate';
import { migrate } from '../format/migrate';
import { blank } from '../templates';
import { actionBlocks, behaviorBlocks, triggerBlocks } from '../blocks/registry';
import type { Field } from '../blocks/fields';

export interface EditorState {
  project: GameProject;
  /** Earlier versions, oldest first, for undo. */
  past: GameProject[];
  /** Versions that were undone, for redo. */
  future: GameProject[];
  /** The scene being edited. */
  sceneId: string;
  /** Ids of the selected objects in that scene, in the order they were picked. */
  selected: string[];
  /** The last of `selected`: the object whose settings are shown. Null when nothing is selected. */
  selection: string | null;
  /** What the last change touched and when, used to merge a slider drag into one undo step. */
  lastChange: { key: string; at: number } | null;
}

export type EditorAction =
  /** `label`: the words of this undo step, shown on the undo and redo buttons (an AI agent's changes have them). */
  | { type: 'change'; project: GameProject; key: string; select?: string | string[] | null; label?: string }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'select'; ids: string[] }
  | { type: 'scene'; id: string }
  /** Starts working on a different game (a new empty one or an opened file). */
  | { type: 'open'; project: GameProject };

const HISTORY_LIMIT = 100;

/** The words of an undo step, by the project it made: only steps that have words (an AI agent's changes). */
const stepLabels = new WeakMap<GameProject, string>();
export const stepLabel = (project: GameProject | undefined): string | undefined => (project ? stepLabels.get(project) : undefined);
/** Changes to the same setting within this time count as one undo step. */
const MERGE_WINDOW_MS = 800;

/** Opens the game saved in this browser, or an empty one. */
export function initialState(saved: GameProject | null): EditorState {
  const project = saved ?? blank();
  return { project, past: [], future: [], sceneId: project.startScene, selected: [], selection: null, lastChange: null };
}

const asList = (select: string | string[] | null): string[] => (select === null ? [] : typeof select === 'string' ? [select] : select);

export function reducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'change': {
      const now = Date.now();
      const merge = !action.label && state.lastChange?.key === action.key && now - state.lastChange.at < MERGE_WINDOW_MS;
      if (action.label) stepLabels.set(action.project, action.label);
      return settle({
        ...state,
        project: action.project,
        past: merge ? state.past : [...state.past, state.project].slice(-HISTORY_LIMIT),
        future: [],
        selected: action.select === undefined ? state.selected : asList(action.select),
        lastChange: { key: action.key, at: now },
      });
    }
    case 'undo': {
      const previous = state.past.at(-1);
      if (!previous) return state;
      return settle({ ...state, project: previous, past: state.past.slice(0, -1), future: [state.project, ...state.future], lastChange: null });
    }
    case 'redo': {
      const [next, ...rest] = state.future;
      if (!next) return state;
      return settle({ ...state, project: next, past: [...state.past, state.project], future: rest, lastChange: null });
    }
    case 'select':
      return settle({ ...state, selected: action.ids });
    case 'scene':
      return { ...state, sceneId: action.id, selected: [], selection: null };
    case 'open':
      return initialState(action.project);
  }
}

/** After any change of project, makes sure the scene and selection still exist. */
function settle(state: EditorState): EditorState {
  const project = state.project;
  const scene = project.scenes.find((s) => s.id === state.sceneId) ?? project.scenes[0];
  const all = [...scene.objects, ...scene.prefabs];
  const selected = state.selected.filter((id) => all.some((o) => o.id === id));
  return { ...state, sceneId: scene.id, selected, selection: selected.at(-1) ?? null };
}

// ── Reading and changing a project ─────────────────────────────────────────
// A project is never modified in place: every change returns a new project
// that shares the untouched parts. That is what makes undo a simple list of
// earlier projects.

export type ObjectList = 'objects' | 'prefabs';

export function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getScene(project: GameProject, sceneId: string): Scene {
  return project.scenes.find((s) => s.id === sceneId) ?? project.scenes[0];
}

export function findObject(scene: Scene, id: string): { object: GameObject; list: ObjectList } | null {
  for (const list of ['objects', 'prefabs'] as const) {
    const object = scene[list].find((o) => o.id === id);
    if (object) return { object, list };
  }
  return null;
}

export function updateScene(project: GameProject, sceneId: string, change: (scene: Scene) => Scene): GameProject {
  return { ...project, scenes: project.scenes.map((s) => (s.id === sceneId ? change(s) : s)) };
}

export function updateObject(project: GameProject, sceneId: string, id: string, change: (object: GameObject) => GameObject): GameProject {
  const mapList = (list: GameObject[]) => list.map((o) => (o.id === id ? change(o) : o));
  return updateScene(project, sceneId, (s) => ({ ...s, objects: mapList(s.objects), prefabs: mapList(s.prefabs) }));
}

/** A new object with nothing but a look, placed so that its middle is at `centre`. */
export function makeObject(name: string, visual: Visual, width: number, height: number, centre: { x: number; y: number }, extra: Partial<GameObject> = {}): GameObject {
  return {
    id: newId('obj'),
    name,
    // A text is placed by its anchor, which sits in the middle of its top edge.
    x: Math.round(visual.kind === 'text' ? centre.x : centre.x - width / 2),
    y: Math.round(centre.y - height / 2),
    width,
    height,
    visual,
    tags: [],
    visible: true,
    behaviors: [],
    ...extra,
  };
}

/** A place for a new object at or near `centre` where it will not land exactly on top of one already there. */
export function freeSpot(scene: Scene, centre: { x: number; y: number }, width = 0, height = 0): { x: number; y: number } {
  // Search outwards from the insertion point. A small offset between centres
  // still leaves full-size roles touching and can trigger a loss on frame one.
  const fits = (x: number, y: number) =>
    x - width / 2 >= 0 && x + width / 2 <= scene.width &&
    y - height / 2 >= 0 && y + height / 2 <= scene.height &&
    !scene.objects.some(o => x + width / 2 + 12 > o.x && x - width / 2 - 12 < o.x + o.width &&
      y + height / 2 + 12 > o.y && y - height / 2 - 12 < o.y + o.height);
  for (let radius = 0; radius <= 12; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const x = centre.x + dx * 40, y = centre.y + dy * 40;
        if (fits(x, y)) return { x, y };
      }
    }
  }
  return centre;
}

export function addObject(project: GameProject, sceneId: string, list: ObjectList, object: GameObject): GameProject {
  return updateScene(project, sceneId, (s) => ({ ...s, [list]: [...s[list], object] }));
}

const pointsAt = (ref: Ref | Place, id: string) => typeof ref === 'object' && ref.by === 'id' && ref.id === id;

function actionUses(action: Action, id: string): boolean {
  if ('target' in action && pointsAt(action.target, id)) return true;
  if (action.type === 'blast') return pointsAt(action.at, id);
  return action.type === 'spawn' && (action.prefab === id || pointsAt(action.at, id));
}

function ruleTriggerUses(rule: Rule, id: string): boolean {
  const w = rule.when;
  if ('target' in w && w.target) return pointsAt(w.target, id);
  return (w.type === 'touch' || w.type === 'near' || w.type === 'hit') && (pointsAt(w.a, id) || pointsAt(w.b, id));
}

/**
 * Removes an object and everything that only made sense with it: rules
 * triggered by it, actions aimed at it, and its place in spawners' lists.
 * A spawner left with nothing to create loses its spawner behavior.
 */
export function removeObject(project: GameProject, sceneId: string, id: string): GameProject {
  const clean = (o: GameObject): GameObject => ({
    ...o,
    behaviors: o.behaviors
      .map((b): Behavior => (b.type === 'spawner' ? { ...b, prefabs: b.prefabs.filter((p) => p !== id) } : b))
      .filter((b) => b.type !== 'spawner' || b.prefabs.length > 0),
  });
  return updateScene(project, sceneId, (s) => ({
    ...s,
    objects: s.objects.filter((o) => o.id !== id).map(clean),
    prefabs: s.prefabs.filter((o) => o.id !== id).map(clean),
    rules: s.rules
      .filter((r) => !ruleTriggerUses(r, id))
      .map((r) => mapRuleActions(r, (list) => list.filter((a) => !actionUses(a, id)))),
  }));
}

/** Removes several objects, each as `removeObject` does. */
export function removeObjects(project: GameProject, sceneId: string, ids: string[]): GameProject {
  return ids.reduce((next, id) => removeObject(next, sceneId, id), project);
}

/**
 * Copies objects within their scene, a little down and to the right of the
 * originals. Returns the new project and the ids of the copies.
 */
export function duplicateObjects(project: GameProject, sceneId: string, ids: string[], offset = 30): { project: GameProject; ids: string[] } {
  const scene = getScene(project, sceneId);
  const copies = new Map<string, GameObject>();
  for (const id of ids) {
    const found = findObject(scene, id);
    if (!found) continue;
    const shift = found.list === 'objects' ? offset : 0;
    copies.set(id, { ...found.object, id: newId('obj'), name: `${found.object.name} (کپی)`, x: found.object.x + shift, y: found.object.y + shift });
  }
  // A copied prefab joins the same spawners as the original, so it shows up in the game straight away.
  const joinSpawners = (o: GameObject): GameObject => ({
    ...o,
    behaviors: o.behaviors.map((b) =>
      b.type === 'spawner' ? { ...b, prefabs: [...b.prefabs, ...b.prefabs.flatMap((p) => (copies.has(p) ? [copies.get(p)!.id] : []))] } : b,
    ),
  });
  const withCopies = (list: GameObject[]) => [...list, ...list.flatMap((o) => (copies.has(o.id) ? [copies.get(o.id)!] : []))].map(joinSpawners);
  return {
    project: updateScene(project, sceneId, (s) => ({ ...s, objects: withCopies(s.objects), prefabs: withCopies(s.prefabs) })),
    ids: [...copies.values()].map((o) => o.id),
  };
}

/** Objects taken with "copy", to be put into any scene with "paste". */
export interface Clipboard {
  objects: GameObject[];
  prefabs: GameObject[];
}

export function copyObjects(scene: Scene, ids: string[]): Clipboard {
  return { objects: scene.objects.filter((o) => ids.includes(o.id)), prefabs: scene.prefabs.filter((o) => ids.includes(o.id)) };
}

/** Adds copied objects to a scene. What they pointed at in the scene they came from (things to spawn) is kept only if it is here too. */
export function pasteObjects(project: GameProject, sceneId: string, clip: Clipboard, offset = 30): { project: GameProject; ids: string[] } {
  const scene = getScene(project, sceneId);
  const here = new Set(scene.prefabs.map((p) => p.id));
  const fresh = (o: GameObject, shift: number): GameObject => ({
    ...o,
    id: newId('obj'),
    x: o.x + shift,
    y: o.y + shift,
    behaviors: o.behaviors
      .map((b): Behavior => (b.type === 'spawner' ? { ...b, prefabs: b.prefabs.filter((p) => here.has(p)) } : b))
      .filter((b) => b.type !== 'spawner' || b.prefabs.length > 0),
  });
  const objects = clip.objects.map((o) => fresh(o, offset));
  const prefabs = clip.prefabs.map((o) => fresh(o, 0));
  return {
    project: updateScene(project, sceneId, (s) => ({ ...s, objects: [...s.objects, ...objects], prefabs: [...s.prefabs, ...prefabs] })),
    ids: [...objects, ...prefabs].map((o) => o.id),
  };
}

/**
 * Makes a copy of a whole scene, for building the next level from this one.
 * Every object and rule gets a new id, and everything that pointed at an
 * object of the old scene points at its copy in the new one.
 */
export function duplicateScene(project: GameProject, sceneId: string, name: string): { project: GameProject; id: string } {
  const scene = getScene(project, sceneId);
  const ids = new Map([...scene.objects, ...scene.prefabs].map((o) => [o.id, newId('obj')]));
  const object = (o: GameObject): GameObject => ({
    ...o,
    id: ids.get(o.id)!,
    behaviors: o.behaviors.map((b) => (b.type === 'spawner' ? { ...b, prefabs: b.prefabs.map((p) => ids.get(p) ?? p) } : b)),
  });
  const renamed = (old: unknown) => (typeof old === 'string' ? (ids.get(old) ?? old) : old);
  // A rule can point at an object from many places: its trigger, a condition, an action, an amount inside an action.
  // Rather than list them all, every reference by id found anywhere in the rule is redirected.
  const redirect = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(redirect);
    if (value === null || typeof value !== 'object') return value;
    const entry = value as Record<string, unknown>;
    if (entry.by === 'id') return { ...entry, id: renamed(entry.id) };
    return Object.fromEntries(
      Object.entries(entry).map(([key, inner]) => [key, key === 'prefab' ? renamed(inner) : key === 'prefabs' && Array.isArray(inner) ? inner.map(renamed) : redirect(inner)]),
    );
  };
  const id = newId('scene');
  const copy: Scene = {
    ...scene,
    id,
    name,
    objects: scene.objects.map(object),
    prefabs: scene.prefabs.map(object),
    rules: scene.rules.map((r) => withNewIds(redirect(r) as Rule)),
  };
  return { project: { ...project, scenes: [...project.scenes, copy] }, id };
}

/** A copy of a rule with a new id for it and for each of its sub-rules. */
export function withNewIds<R extends Rule | SubRule>(rule: R): R {
  return { ...rule, id: newId('rule'), ...(rule.sub ? { sub: rule.sub.map(withNewIds) } : {}) };
}

/**
 * A rule of a scene by its id, at any depth (item 2), with the rule at the top that it is inside (itself for a
 * rule at the top): that one's trigger is what it is about.
 */
export function findRule(scene: Scene, id: string): { rule: Rule | SubRule; top: Rule } | null {
  const inside = (rule: Rule | SubRule): Rule | SubRule | null => (rule.id === id ? rule : (rule.sub ?? []).reduce<Rule | SubRule | null>((found, s) => found ?? inside(s), null));
  for (const top of scene.rules) {
    const rule = inside(top);
    if (rule) return { rule, top };
  }
  return null;
}

type RuleNode = Rule | SubRule;

/** A rule as a sub-rule: without a trigger of its own. */
export function asSubRule(rule: RuleNode): SubRule {
  const { when: _when, ...rest } = rule as Rule;
  return rest;
}

/**
 * The rules with the one of this id, at any depth, replaced by what `change` gives for it: one rule, several,
 * or none to remove it.
 */
export function changeRule(rules: Rule[], id: string, change: (rule: RuleNode) => RuleNode[]): Rule[] {
  const inList = (list: RuleNode[]): RuleNode[] =>
    list.flatMap((r) => (r.id === id ? change(r) : r.sub ? [{ ...r, sub: inList(r.sub) as SubRule[] }] : [r]));
  return inList(rules) as Rule[];
}

/**
 * The rule of this id moved inside the one just above it (item 2), as that one's last sub-rule; a rule at the
 * top leaves its own trigger behind. `fit` makes it fit its new place (for instance, about the objects of the
 * trigger it now hangs on). With no rule above it in its list, nothing changes.
 */
export function moveRuleIn(rules: Rule[], id: string, fit: (rule: SubRule, top: Rule) => SubRule = (r) => r): Rule[] {
  const inList = (list: RuleNode[], top: Rule | null): RuleNode[] | null => {
    const i = list.findIndex((r) => r.id === id);
    if (i === 0) return null;
    if (i > 0) {
      const host = list[i - 1];
      const moved = fit(asSubRule(list[i]), top ?? (host as Rule));
      return [...list.slice(0, i - 1), { ...host, sub: [...(host.sub ?? []), moved] }, ...list.slice(i + 1)];
    }
    for (let j = 0; j < list.length; j++) {
      const r = list[j];
      const inner = r.sub ? inList(r.sub, top ?? (r as Rule)) : null;
      if (inner) return list.map((x, k) => (k === j ? { ...r, sub: inner as SubRule[] } : x));
    }
    return null;
  };
  return (inList(rules, null) as Rule[] | null) ?? rules;
}

/**
 * The sub-rule of this id moved out of its parent, to just after it (item 2). Out at the top, it takes its
 * parent's trigger, so it still happens when it did.
 */
export function moveRuleOut(rules: Rule[], id: string): Rule[] {
  const inList = (list: RuleNode[], atTop: boolean): RuleNode[] | null => {
    for (let j = 0; j < list.length; j++) {
      const parent = list[j];
      const sub = parent.sub ?? [];
      const i = sub.findIndex((s) => s.id === id);
      if (i >= 0) {
        const rest = sub.filter((_, k) => k !== i);
        const { sub: _sub, ...bare } = parent;
        const left = rest.length ? { ...bare, sub: rest } : bare;
        const out: RuleNode = atTop ? { ...sub[i], when: (parent as Rule).when } : sub[i];
        return [...list.slice(0, j), left, out, ...list.slice(j + 1)];
      }
      const inner = sub.length ? inList(sub, false) : null;
      if (inner) return list.map((x, k) => (k === j ? { ...parent, sub: inner as SubRule[] } : x));
    }
    return null;
  };
  return (inList(rules, true) as Rule[] | null) ?? rules;
}

/** Removes a scene, and every "go to scene" action that led to it. */
export function removeScene(project: GameProject, sceneId: string): GameProject {
  const scenes = project.scenes
    .filter((s) => s.id !== sceneId)
    .map((s) => ({
      ...s,
      rules: s.rules.map((r) => {
        const keep = (a: Action) => !((a.type === 'goToScene' || a.type === 'loadGame') && a.scene === sceneId);
        return mapRuleActions(r, (list) => list.filter(keep));
      }),
    }));
  return { ...project, scenes, startScene: project.startScene === sceneId ? scenes[0].id : project.startScene };
}

/** What every copy of a template shares with it: everything but its own id, name, place and size. */
function shared(o: GameObject): Omit<GameObject, 'id' | 'name' | 'x' | 'y' | 'width' | 'height' | 'template'> {
  const { id: _id, name: _name, x: _x, y: _y, width: _w, height: _h, template: _t, ...rest } = o;
  return rest;
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Keeps templates and their copies in step after a change. A copy that was
 * edited directly passes the change to its template; then every copy takes
 * the template's looks, behaviors, groups and health, keeping its own place,
 * size and name. A copy whose template is gone becomes an ordinary object.
 */
export function syncTemplates(before: GameProject, after: GameProject): GameProject {
  if (!after.scenes.some((s) => s.objects.some((o) => o.template))) return after;
  return {
    ...after,
    scenes: after.scenes.map((scene) => {
      if (!scene.objects.some((o) => o.template)) return scene;
      const old = before.scenes.find((s) => s.id === scene.id);
      let prefabs = scene.prefabs;
      for (const copy of scene.objects) {
        if (!copy.template) continue;
        const was = old?.objects.find((o) => o.id === copy.id);
        const template = prefabs.find((p) => p.id === copy.template);
        const oldTemplate = old?.prefabs.find((p) => p.id === copy.template);
        if (!template || !was) continue;
        // The copy changed while its template did not: the change was meant for all of them.
        if (!same(shared(was), shared(copy)) && oldTemplate && same(shared(template), shared(oldTemplate))) {
          prefabs = prefabs.map((p) => (p.id === template.id ? { id: p.id, name: p.name, x: p.x, y: p.y, width: p.width, height: p.height, ...shared(copy) } : p));
        }
      }
      const objects = scene.objects.map((o): GameObject => {
        if (!o.template) return o;
        const template = prefabs.find((p) => p.id === o.template);
        if (!template) {
          const { template: _gone, ...plain } = o;
          return plain;
        }
        return { ...shared(template), id: o.id, name: o.name, x: o.x, y: o.y, width: o.width, height: o.height, template: o.template };
      });
      return { ...scene, prefabs, objects };
    }),
  };
}

/** Whether any rule uses a list (Phase 4), so it is not removed from under them. */
export function isListUsed(project: GameProject, name: string): boolean {
  return everyRuleList(project).some((rules) => rules.some((r) => ruleActions(r).some((a) => 'list' in a && a.list === name)));
}

/** The rules of every scene and of every custom behavior (item 3), list by list. */
export function everyRuleList(project: GameProject): Rule[][] {
  return [...project.scenes.map((s) => s.rules), ...(project.customBehaviors ?? []).map((b) => b.rules)];
}

/** A new custom behavior (item 3), with no settings or rules yet. */
export function newBehavior(project: GameProject): CustomBehavior {
  const taken = new Set((project.customBehaviors ?? []).map((b) => b.name));
  let name = 'رفتار تازه';
  for (let n = 2; taken.has(name); n++) name = `رفتار تازه ${new Intl.NumberFormat('fa-IR').format(n)}`;
  return { id: newId('beh'), name, settings: [], rules: [] };
}

/** The game with one custom behavior changed (item 3). */
export function updateBehavior(project: GameProject, id: string, change: (behavior: CustomBehavior) => CustomBehavior): GameProject {
  return { ...project, customBehaviors: (project.customBehaviors ?? []).map((b) => (b.id === id ? change(b) : b)) };
}

/**
 * Takes a custom behavior away from the game and from every object that has it, with the values its settings gave
 * them (item 3).
 */
export function removeBehavior(project: GameProject, id: string): GameProject {
  const without = (o: GameObject): GameObject =>
    o.behaviors.some((b) => b.type === 'custom' && b.behavior === id) ? { ...o, behaviors: o.behaviors.filter((b) => !(b.type === 'custom' && b.behavior === id)) } : o;
  return {
    ...project,
    customBehaviors: (project.customBehaviors ?? []).filter((b) => b.id !== id),
    scenes: project.scenes.map((s) => ({ ...s, objects: s.objects.map(without), prefabs: s.prefabs.map(without) })),
  };
}

/**
 * Whether a block's value names a game value, read from the block's own fields (a value, a text value, a thing
 * for the bag, an amount that may be a value, a text that shows {name}), so every block is known, new ones too.
 */
function blockNames(fields: readonly Field[] | undefined, block: object, name: string): boolean {
  const values = block as Record<string, unknown>;
  return (fields ?? []).some((f) => {
    const v = values[f.key];
    switch (f.kind) {
      case 'variable':
      case 'textVariable':
      case 'item':
      case 'anyValue':
        return v === name;
      case 'amount':
        return typeof v === 'object' && v !== null && (v as { variable?: string }).variable === name;
      case 'text':
        return typeof v === 'string' && v.includes(`{${name}}`);
      default:
        return false;
    }
  });
}

export function isVariableUsed(project: GameProject, name: string): boolean {
  return project.scenes.some(
    (s) =>
      [...s.objects, ...s.prefabs].some((o) =>
        (o.visual.kind === 'text' && o.visual.text.includes(`{${name}}`)) ||
        (o.visual.kind === 'bar' && (o.visual.variable === name || o.visual.maxVariable === name)) ||
        (o.visual.kind === 'input' && o.visual.variable === name) ||
        o.behaviors.some((b) => blockNames(behaviorBlocks.get(b.type)?.editor.fields, b, name))) ||
      rulesUse(s.rules, name),
  ) || (project.customBehaviors ?? []).some((b) => rulesUse(b.rules, name));
}

/** Whether any of these rules names a game value. */
function rulesUse(rules: Rule[], name: string): boolean {
  return rules.some(
    (r) =>
      blockNames(triggerBlocks.get(r.when.type)?.editor.fields, r.when, name) ||
      ruleConditions(r).some((c) => c.of === undefined && c.name === name) ||
      ruleActions(r).some((a) => blockNames(actionBlocks.get(a.type)?.editor.fields, a, name)) ||
      amountsName(r, name),
  );
}

/** Whether a value is named by any amount in a rule, however deep: `{ variable }` or a formula (gaps 2 and 3). */
function amountsName(part: unknown, name: string): boolean {
  if (Array.isArray(part)) return part.some((inner) => amountsName(inner, name));
  if (part === null || typeof part !== 'object') return false;
  const entry = part as Record<string, unknown>;
  if (Object.keys(entry).length === 1 && entry.variable === name) return true;
  if (Object.keys(entry).length === 1 && typeof entry.formula === 'string') return formulaNames(entry.formula).includes(name);
  return Object.values(entry).some((inner) => amountsName(inner, name));
}

/** Every message a rule of a scene sends or waits for, for offering them when one is named. */
export function messageNames(scene: Scene): string[] {
  const names = new Set<string>();
  for (const r of scene.rules) {
    if (r.when.type === 'message' && r.when.name) names.add(r.when.name);
    for (const a of ruleActions(r)) if (a.type === 'send' && a.name) names.add(a.name);
  }
  return [...names].sort();
}

/** Every name used for an object's own value in a scene, for offering them when one is asked for. */
export function valueNames(scene: Scene): string[] {
  const names = new Set<string>();
  for (const o of [...scene.objects, ...scene.prefabs]) {
    Object.keys(o.values ?? {}).forEach((n) => names.add(n));
    // The attack behavior (milestone 2, B) keeps "attacking" and "warning" on its object, for rules to read.
    if (o.behaviors.some((b) => b.type === 'attack')) ['attacking', 'warning'].forEach((n) => names.add(n));
  }
  return [...names].sort();
}

/**
 * Lays copies of an object out in rows and columns, starting from the object
 * itself, each one `pitch` further along: a board of cards, a wall of bricks.
 */
export function tileObject(project: GameProject, sceneId: string, id: string, cols: number, rows: number, pitchX: number, pitchY: number): GameProject {
  return updateScene(project, sceneId, (s) => {
    const object = s.objects.find((o) => o.id === id);
    if (!object) return s;
    const copies: GameObject[] = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (row === 0 && col === 0) continue;
        copies.push({ ...object, id: newId('obj'), name: `${object.name} ${row * cols + col + 1}`, x: object.x + col * pitchX, y: object.y + row * pitchY });
      }
    }
    return { ...s, objects: [...s.objects, ...copies] };
  });
}

/** A tile map's rows made `cols` wide and `count` tall, keeping what is painted where it still fits. */
export function resizeRows(rows: string[], cols: number, count: number): string[] {
  return Array.from({ length: count }, (_, r) => (rows[r] ?? '').slice(0, cols).padEnd(cols, EMPTY_TILE));
}

/** A new tile map of `cols` by `rows` cells, with a row of ground along its bottom and a kind for coins. */
export function newTileMap(cell: number, cols: number, rows: number): TilesVisual {
  const grid = resizeRows([], cols, rows);
  grid[rows - 1] = 'a'.repeat(cols);
  return {
    kind: 'tiles',
    cell,
    rows: grid,
    kinds: {
      // Ground starts as grass on earth, a wall as stone: a level looks like a level from the first stroke.
      a: { name: 'زمین', color: '#6d4c41', tags: ['زمین'], style: 'grass' },
      b: { name: 'سکه', color: '#ffd54a', tags: ['سکه'], separate: true },
      c: { name: 'دیوار سنگی', color: '#8a96a3', tags: ['زمین'], style: 'stone' },
    },
  };
}

export function allTags(scene: Scene): string[] {
  const tags = new Set<string>();
  for (const o of [...scene.objects, ...scene.prefabs]) {
    o.tags.forEach((t) => tags.add(t));
    // The cells of a tile map belong to the groups of their kind as well.
    if (o.visual.kind === 'tiles') Object.values(o.visual.kinds).forEach((k) => k.tags.forEach((t) => tags.add(t)));
  }
  return [...tags].sort();
}

// ── Saving in the browser ──────────────────────────────────────────────────
// IndexedDB rather than localStorage, because a game with a few images is
// larger than localStorage allows. If it is unavailable the editor still
// works; it just starts empty next time.

const DB_NAME = 'editor';
const STORE = 'projects';
const KEY = 'current-v2';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadSaved(): Promise<GameProject | null> {
  try {
    const db = await openDb();
    const project = await new Promise<GameProject | undefined>((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).get(KEY);
      request.onsuccess = () => resolve(request.result as GameProject | undefined);
      request.onerror = () => reject(request.error);
    });
    // Saved by an older Bazisaz: made current first (src/format/migrate.ts).
    const current = project && migrate(project);
    return current && validateProject(current).length === 0 ? current : null;
  } catch {
    return null;
  }
}

/** Resolves to false when the project could not be saved. Every few minutes the save also keeps a version to go back to. */
export async function saveProject(project: GameProject): Promise<boolean> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(project, KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    const versions = await listVersions();
    if (!versions.length || Date.now() - versions[0].at > AUTO_VERSION_MS) await keepVersion(project, 'خودکار');
    return true;
  } catch {
    return false;
  }
}

// ── Versions to go back to ─────────────────────────────────────────────────

export interface Version {
  at: number;
  label: string;
  project: GameProject;
}

const HISTORY = 'history-v1';
/** A version is kept on its own at most this often while working. */
const AUTO_VERSION_MS = 3 * 60 * 1000;
const MOST_VERSIONS = 15;

/** Kept versions, newest first. */
export async function listVersions(): Promise<Version[]> {
  try {
    const db = await openDb();
    const list = await new Promise<Version[] | undefined>((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).get(HISTORY);
      request.onsuccess = () => resolve(request.result as Version[] | undefined);
      request.onerror = () => reject(request.error);
    });
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** Keeps the project as a version; the oldest go once there are too many. */
export async function keepVersion(project: GameProject, label: string): Promise<boolean> {
  try {
    const list = [{ at: Date.now(), label, project }, ...(await listVersions())].slice(0, MOST_VERSIONS);
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(list, HISTORY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    return false;
  }
}
