import {visualNotes} from './visualNotes';
/**
 * Quality notes (milestone "Good by default", increment F): what a game made this way is likely to feel like to a
 * player, kept apart from validity. A game can run and still be flat; these notes say where, how sure the check is,
 * and what to do. They are heuristics read from the project, never a score of fun, and never a reason to refuse.
 *
 * Confidence: "high" when the effect was measured in the engine (a walker without acceleration starts at full speed
 * in one frame: scripts/authoring.smoke.mjs); "medium" when it usually matters but a design may intend it; "low"
 * when it is only a hint to look (a door drawn as a rectangle may still read as a door).
 */
import { ruleActions, type Action, type GameObject, type GameProject, type Rule, type Scene } from '../format/types';
import { effectNamed, vfxCost, vfxSeconds } from '../format/vfx';

export interface QualityNote {
  id: string;
  sceneId: string | null;
  confidence: 'high' | 'medium' | 'low';
  /** What the player will likely notice. */
  en: string;
  /** What to do about it. */
  fix: string;
  object?: string;
}

const isPlayer = (o: GameObject) => o.tags.includes('player') || o.tags.includes('بازیکن');
const behavior = <T extends GameObject['behaviors'][number]['type']>(o: GameObject, type: T) => o.behaviors.find((b) => b.type === type) as Extract<GameObject['behaviors'][number], { type: T }> | undefined;
const allActions = (rules: Rule[]): Action[] => rules.flatMap((r) => ruleActions(r));
const EFFECTS = new Set(['feedback', 'shake', 'burst', 'flash', 'zoomPunch', 'shockwave', 'floatText', 'playSound', 'vibrate', 'slowMotion', 'vfx']);
const DOORLIKE = /gate|door|exit|portal|lock|barrier/i;

export function qualityNotes(project: GameProject): QualityNote[] {
  const notes: QualityNote[] = [];
  const playable = project.scenes.filter((s) => s.objects.some(isPlayer));
  const actions = project.scenes.flatMap((s) => allActions(s.rules));
  const hasEffects = actions.some((a) => EFFECTS.has(a.type));

  for (const scene of project.scenes) {
    for (const o of scene.objects.filter(isPlayer)) {
      const walker = behavior(o, 'walker');
      if (walker && walker.accel === undefined && walker.decel === undefined && !walker.ease && walker.control !== 'auto') {
        notes.push({ id: 'instant-movement', sceneId: scene.id, object: o.id, confidence: 'high', en: `"${o.id}" starts and stops at full speed in one frame (no acceleration): movement feels stiff.`, fix: 'set_controller with "action" (or give its walker accel/decel/turn/air).' });
      }
      const jumper = behavior(o, 'jumper');
      if (jumper && jumper.on !== 'none' && !jumper.variable) {
        notes.push({ id: 'fixed-jump', sceneId: scene.id, object: o.id, confidence: 'high', en: `"${o.id}" always jumps the same height: a short tap cannot make a short hop, so precise jumps are hard.`, fix: 'Give its jumper "variable": true (set_controller "action" does this), unless every jump should be equal.' });
      }
      if (jumper && !scene.objects.some((x) => x.tags.includes(jumper.on === 'button' ? jumper.buttonTag : '__none__')) && jumper.on === 'button' && !project.scenes.some((s) => s.objects.some((x) => x.tags.includes(jumper.buttonTag)))) {
        notes.push({ id: 'jump-button-missing', sceneId: scene.id, object: o.id, confidence: 'medium', en: `"${o.id}" jumps with a button of group "${jumper.buttonTag}" that no object has: on a phone it cannot jump.`, fix: 'add_part "controls", or give a button that group.' });
      }
    }
    // A door opened by tapping a separate button instead of using it where it stands.
    for (const rule of scene.rules) {
      if (rule.when.type !== 'tapObject') continue;
      const tapped = rule.when.target.by === 'id' ? scene.objects.find((x) => x.id === (rule.when as { target: { id: string } }).target.id) : undefined;
      const acts = ruleActions(rule);
      const touchesDoor = acts.some((a) => {
        const t = (a as { target?: { by?: string; id?: string; tag?: string } }).target;
        const id = t?.by === 'id' ? t.id : t?.by === 'tag' ? t.tag : '';
        return Boolean(id && DOORLIKE.test(id)) && ['hide', 'destroy', 'setImage', 'moveBy', 'moveTo', 'glide', 'tween', 'setOpacity'].includes(a.type);
      });
      if (tapped && touchesDoor && !DOORLIKE.test(tapped.id)) {
        notes.push({ id: 'remote-door-button', sceneId: scene.id, object: tapped.id, confidence: 'medium', en: `A door or gate is opened by tapping "${tapped.id}", a separate button: players do not connect the two.`, fix: 'Give the door (or a lever beside it) the interactable behavior and open it in an interact rule.' });
      }
    }
    for (const o of scene.objects) {
      if (DOORLIKE.test(`${o.id} ${o.name}`) && (o.visual.kind === 'rect' || o.visual.kind === 'ellipse') && !o.fixed) {
        notes.push({ id: 'shape-door', sceneId: scene.id, object: o.id, confidence: 'low', en: `"${o.id}" is a door or gate drawn as a plain ${o.visual.kind}: it may not read as one.`, fix: 'library search "gate" or "door" for a Kenney picture with open and closed states.' });
      }
    }
    // Collecting with no answer at all.
    for (const rule of scene.rules) {
      if (rule.when.type !== 'touch') continue;
      const acts = ruleActions(rule);
      const collects = acts.some((a) => a.type === 'destroy' && (a as { target?: unknown }).target === 'second') && acts.some((a) => a.type === 'setVariable');
      if (collects && !acts.some((a) => EFFECTS.has(a.type)) && !project.meta.feedback) {
        notes.push({ id: 'silent-collect', sceneId: scene.id, confidence: 'medium', en: `Collecting in rule "${rule.id}" makes no sound or effect: it will feel flat.`, fix: 'Add { "type": "feedback", "event": "collect", "target": "second" } to the rule.' });
      }
    }
    const fixedButtons = scene.rules.filter((r) => r.when.type === 'tapObject' && !(r.when as { key?: string }).key).map((r) => (r.when as { target: { by: string; id?: string } }).target).filter((t) => t.by === 'id').map((t) => scene.objects.find((o) => o.id === t.id)).filter((o): o is GameObject => Boolean(o?.fixed));
    if (fixedButtons.length && project.meta.orientation === 'landscape') {
      notes.push({ id: 'mouse-only-buttons', sceneId: scene.id, confidence: 'low', en: `On-screen buttons (${fixedButtons.slice(0, 4).map((o) => o.id).join(', ')}) have no keyboard key: desktop players must use the mouse.`, fix: 'Give their tapObject rules a "key" (P for pause, Escape, Enter).' });
    }
  }
  if (!project.meta.feedback && !hasEffects && playable.length) {
    notes.push({ id: 'no-feedback', sceneId: null, confidence: 'medium', en: 'Nothing in the game answers the player with sound or effects beyond the built-in ones: moments will feel flat.', fix: 'change_settings meta.feedback "responsive", and a feedback action in rules for collecting, hits and doors.' });
  }
  // Levels kept as data in one scene (a value naming the level that rules change) are levels too.
  const levelNames = project.variables.map((v) => v.name).filter((n) => /^(lv|lvl|level|room|stage|wave|round|puzzle|board)s?$/i.test(n));
  const setsLevel = (x: unknown): boolean => Array.isArray(x) ? x.some(setsLevel) : Boolean(x) && typeof x === 'object' && (((x as { type?: string }).type === 'setVariable' && levelNames.includes((x as { name?: string }).name ?? '')) || Object.values(x as object).some(setsLevel));
  const levelsInData = levelNames.length > 0 && project.scenes.some((s) => setsLevel(s.rules));
  if (playable.length === 1 && !levelsInData) {
    notes.push({ id: 'one-level', sceneId: playable[0].id, confidence: 'low', en: 'There is one playable scene: the game may end before it has built up any challenge.', fix: 'Consider more levels (make_levels) that add one new idea each, if the game is meant to last.' });
  }
  const finishes = actions.some((a) => ['goToScene', 'nextScene', 'achieve', 'recordScore', 'openScreen'].includes(a.type));
  if (playable.length && !finishes) {
    notes.push({ id: 'no-ending', sceneId: null, confidence: 'medium', en: 'No rule leads anywhere (another scene, a win screen): the player cannot finish or win.', fix: 'Add a goal: a rule that goes to the next scene or opens a win screen.' });
  }
  // C final 2: a lesson must never punish a player for reading or for doing what it asks.
  for (const scene of project.scenes) {
    for (const t of scene.tutorials ?? []) {
      if (t.style === 'hint') continue;
      for (const st of t.steps ?? []) {
        const spawned = (st.do ?? []).filter((a) => a.type === 'spawn').map((a) => scene.prefabs.find((p) => p.id === (a as { prefab: string }).prefab)).filter((p): p is GameObject => !!p);
        const chasers = spawned.filter((p) => behavior(p, 'chase'));
        if (chasers.length && (st.block ?? t.block ?? []).includes('move')) {
          notes.push({ id: 'dangerous-practice', sceneId: scene.id, confidence: 'high', en: `Tutorial "${t.id}", step "${st.id}" brings in something that chases the player (${chasers.map((p) => p.id).join(', ')}) while it stops the player moving: the player can be hurt and cannot get away while practising.`, fix: 'Leave "move" out of the step\'s "block", spawn the hazard after the step (its "finish"), or keep it harmless until the lesson is over (a rule condition).' });
        }
        if ((st.reading ?? t.reading) === 'none' && chasers.length && st.when === undefined && st.condition === undefined) {
          notes.push({ id: 'dangerous-reading', sceneId: scene.id, confidence: 'medium', en: `Tutorial "${t.id}", step "${st.id}" keeps the game running ("reading": "none") while a chaser is on its way: a slow reader can be hurt before reading the words.`, fix: 'Remove "reading": "none" so the game waits while the player reads.' });
        }
        if ((st.reading ?? t.reading ?? 'pause') === 'pause' && st.play && st.when === undefined && st.condition === undefined) {
          notes.push({ id: 'demonstration-not-shown', sceneId: scene.id, confidence: 'medium', en: `Tutorial "${t.id}", step "${st.id}" plays "${st.play}" but is only read: the game stands still while it is read and the step ends at Continue, so the demonstration never runs.`, fix: 'Give the step something to do ("when": it plays during the practice after Continue), or set "reading": "none" on the step so it plays while the words show.' });
        }
        if ((st.reading ?? t.reading ?? 'pause') === 'pause' && st.wait !== undefined && st.when === undefined && st.condition === undefined) {
          notes.push({ id: 'reading-wait-ignored', sceneId: scene.id, confidence: 'low', en: `Tutorial "${t.id}", step "${st.id}" has "wait" but the game stands still while it is read: the player goes on with Continue, the wait does not count.`, fix: 'Remove "wait", or set "reading": "none" on the step if it should go on by itself.' });
        }
      }
    }
  }
  notes.push(...vfxNotes(project));
  return [...notes,...visualNotes(project)];
}

/**
 * Visual effects (milestone 2, D): clutter, constant shake, costly effects, a ribbon on every spawned thing, effects
 * that follow an object the same rule destroys, screen tints over attack warnings. Hints, never refusals.
 */
function vfxNotes(project: GameProject): QualityNote[] {
  const notes: QualityNote[] = [];
  const style = project.meta.vfx;
  for (const scene of project.scenes) {
    let shakyFrequent = 0;
    const warned = scene.objects.concat(scene.prefabs).some((o) => o.behaviors.some((b) => b.type === 'attack' && (b as { warnColor?: string }).warnColor !== ''));
    for (const rule of scene.rules) {
      const acts = ruleActions(rule);
      const every = rule.when.type === 'every' || rule.when.type === 'eachEvery' ? (rule.when as { seconds: unknown }).seconds : undefined;
      const frequent = (typeof every === 'number' && every < 1) || rule.when.type === 'holding' || rule.when.type === 'near';
      const destroyed = new Set(acts.filter((x) => x.type === 'destroy').map((x) => JSON.stringify((x as { target?: unknown }).target)));
      const perRule = acts.filter((x) => x.type === 'vfx').length;
      if (perRule > 3) notes.push({ id: 'vfx-cluttered', sceneId: scene.id, confidence: 'medium', en: `A rule (${rule.id}) plays ${perRule} effects at once: layered effects already combine; more reads as noise and hides what happened.`, fix: 'Keep one effect per moment (a preset already has a ring, sparks and a flash), or make one named effect in "effects".' });
      for (const x of acts) {
        if (x.type !== 'vfx') continue;
        const v = x as Extract<Action, { type: 'vfx' }>;
        const effect = effectNamed(v.effect, project.effects, v.style ?? style);
        if (!effect) continue;
        if (effect.warning && rule.when.type === 'attackPhase' && rule.when.phase === 'telegraph' && v.at === 'first') {
          const ref = rule.when.target;
          const owners = scene.objects.concat(scene.prefabs).filter((o) => ref.by === 'id' ? o.id === ref.id : ref.by === 'tag' && o.tags.includes(ref.tag));
          const essential = effect.parts.find((part) => part.kind === 'ring' || part.kind === 'beam');
          const ends = essential && 'seconds' in essential ? (essential.delay ?? 0) + essential.seconds : vfxSeconds(effect);
          for (const owner of owners) {
            const attack = owner.behaviors.find((b) => b.type === 'attack');
            if (attack?.type === 'attack' && Math.abs(ends - attack.telegraph) > 0.05) notes.push({ id: 'vfx-warning-timing', sceneId: scene.id, object: owner.id, confidence: 'medium', en: `Warning "${v.effect}" ends at ${ends} s while "${owner.id}" telegraphs for ${attack.telegraph} s.`, fix: 'Use attack indicator "direction" for phase synchronization, or author warning:true parts with the matching duration.' });
          }
        }
        if (effect.warning === false && (v.effect === 'warning' || project.effects?.find((profile) => profile.id === v.effect)?.preset === 'warning')) notes.push({ id: 'vfx-warning-reservation-disabled', sceneId: scene.id, confidence: 'low', en: `Warning "${v.effect}" explicitly disables essential reservation.`, fix: 'Use warning:true for gameplay-critical communication.' });
        const cost = vfxCost(effect);
        if (cost > 120) notes.push({ id: 'vfx-expensive', sceneId: scene.id, confidence: 'medium', en: `Effect "${v.effect}" costs about ${cost} pieces each time: several at once fill the effect budget on a phone, and cosmetic effects are then dropped.`, fix: 'Fewer sparks (a smaller "count"), the "minimal" style, or keep it for rare moments.' });
        const shakes = effect.parts.some((p) => p.kind === 'shake' || p.kind === 'hitstop' || p.kind === 'screen');
        if (shakes && frequent) shakyFrequent++;
        if (v.follow && destroyed.has(JSON.stringify(v.at))) notes.push({ id: 'vfx-outlives-target', sceneId: scene.id, confidence: 'medium', en: `Effect "${v.effect}" follows an object the same rule destroys: it stops following at once and plays where the object was.`, fix: 'Leave out "follow" (the effect plays where the object was), or play it on something that stays.' });
        if (warned && effect.parts.some((p) => p.kind === 'screen' && p.alpha > 0.25)) notes.push({ id: 'vfx-hides-telegraph', sceneId: scene.id, confidence: 'low', en: `Effect "${v.effect}" tints the whole screen strongly while enemies warn before attacking: the tint can hide a warning.`, fix: 'A screen tint at most 0.25, or none (the "minimal" style drops it).' });
      }
    }
    for (const sequence of scene.sequences ?? []) {
      const last = sequence.steps.at(-1);
      if (!last?.do || last.wait !== undefined || last.when || last.condition || last.together) continue;
      for (const action of last.do) {
        if (action.type !== 'vfx' || action.outlive) continue;
        const effect = effectNamed(action.effect, project.effects, action.style ?? style);
        if (effect && effect.parts.some((part) => ['ring', 'slash', 'sparks', 'glow', 'beam', 'ghost'].includes(part.kind))) notes.push({ id: 'vfx-sequence-final-step', sceneId: scene.id, confidence: 'medium', en: `Sequence "${sequence.id}" ends immediately after starting owned effect "${action.effect}".`, fix: 'Use outlive:true for feedback that should finish after completion, or wait for the owned visual before the sequence ends.' });
      }
    }
    if (shakyFrequent) notes.push({ id: 'vfx-constant-shake', sceneId: scene.id, confidence: 'medium', en: `${shakyFrequent} effect(s) with shake, hit-stop or a screen tint play on a frequent trigger (every under a second, while holding, while near): constant shaking tires players and hides the big moments.`, fix: 'Keep shake for rare, heavy moments; use "hit" or "spark" for frequent ones.' });
    for (const prefab of scene.prefabs) {
      const ribbon = prefab.behaviors.find((b) => (b.type === 'streak' || b.type === 'afterimage') && ((b as { when?: string }).when ?? 'moving') === 'always');
      if (ribbon) notes.push({ id: 'vfx-ribbon-on-every-spawn', sceneId: scene.id, object: prefab.id, confidence: 'low', en: `Every "${prefab.id}" spawned draws a ${ribbon.type} all the time: with many on screen they crowd the picture, and past 24 ribbons new ones are not drawn.`, fix: 'Use "when": "moving" or "fast", or keep ribbons for the hero and a few special things.' });
    }
  }
  return notes;
}

export type { Scene };
