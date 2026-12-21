/**
 * M3.B advisory game-design review. It never scores fun and never refuses a game. It separates five kinds of output:
 *  - facts: read deterministically from the project (scenes, endings, retry, what changes over time…);
 *  - intent: the author's own plan (meta.design or a plan passed in), checked only for form;
 *  - concerns: heuristic questions with a confidence, each of which a stated design reason may answer;
 *  - runtime: Playtest Lab checks that would turn a concern into evidence;
 *  - human: qualities only a person playing can judge.
 * Counts of rules, objects or mechanics are reported as facts, never as a verdict.
 */
import { ruleActions, type Action, type GameObject, type GameProject, type Rule, type Scene } from '../format/types';
import { designProblems, type DesignPlan } from '../format/design';

export interface DesignConcern {
  id: string;
  confidence: 'medium' | 'low';
  question: string;
  evidence: string;
  /** True when the plan's `minimal` text or a matching plan field claims the choice is deliberate. */
  explained: boolean;
  /** What to read or try; never an automatic repair. */
  consider: string;
}
export interface DesignReview {
  facts: Record<string, unknown>;
  intent: { present: boolean; problems: { path: string; message: string }[]; plan: DesignPlan | null };
  concerns: DesignConcern[];
  runtime: string[];
  human: string[];
  note: string;
}

const isPlayer = (o: GameObject) => o.tags.includes('player') || o.tags.includes('بازیکن');
const HAZARD = /hazard|enemy|foe|boss|danger|thorn|spike|trap|monster|bullet|shadow|shade|ghost|wraith|drone|sentry/i;
const isHazard = (o: GameObject) => o.tags.some((t) => HAZARD.test(t));
const CHANGE_ACTIONS = new Set(['setBehavior', 'shoot', 'setDarkness', 'spawn', 'setVariable', 'setValue', 'setGravity', 'setPhysics', 'moveBy', 'moveTo', 'glide', 'show', 'hide', 'destroy', 'setLook', 'setImage', 'resize', 'musicIntensity', 'shuffle']);
const actionsOf = (rules: Rule[]): Action[] => rules.flatMap((r) => ruleActions(r));
const goTargets = (rules: Rule[]) => actionsOf(rules).flatMap((a) => (a.type === 'goToScene' ? [(a as { scene: string }).scene] : []));
const LOSS_ACTIONS = new Set(['goToScene', 'restartScene']);

export function reviewDesign(project: GameProject, given?: unknown): DesignReview {
  const planValue = given ?? project.meta.design;
  const problems = planValue === undefined ? [] : designProblems(planValue, given === undefined ? 'meta.design' : 'plan').map(({ path, message }) => ({ path, message }));
  const plan = planValue !== undefined && problems.length === 0 ? (planValue as DesignPlan) : null;
  const scenes = project.scenes.slice(0, 64);
  // Playable: an avatar, or (tap/drag games without one) something that spawns, touches or harms. A title or ending
  // card with only buttons is not playable.
  const playable = scenes.filter((s) => s.objects.some(isPlayer)
    || s.rules.some((r) => r.when.type === 'touch')
    || actionsOf(s.rules).some((a) => a.type === 'spawn')
    || [...s.objects, ...s.prefabs].some((o) => isHazard(o) || o.behaviors.some((b) => b.type === 'spawner' || b.type === 'wave')));
  const playableIds = new Set(playable.map((s) => s.id));
  const endings = scenes.filter((s) => !playableIds.has(s.id) && playable.some((p) => goTargets(p.rules).includes(s.id)));
  // Retry per ending, from declarations only: a goToScene back to a playable scene is a declared return; restartScene
  // in an ending restarts that ending screen, not the game. A declaration is not proof the player can reach and use
  // it: the Lab check below is what verifies a retry.
  const endingRetry = endings.map((s) => {
    const back = goTargets(s.rules).some((id) => playableIds.has(id));
    const restarts = actionsOf(s.rules).some((a) => a.type === 'restartScene');
    const elsewhere = goTargets(s.rules).some((id) => !playableIds.has(id) && id !== s.id) || actionsOf(s.rules).some((a) => a.type === 'nextScene');
    return { scene: s.id, retry: back ? 'declared-return' : restarts ? 'restarts-ending-only' : elsewhere ? 'unproven' : 'missing' };
  });
  const retry = endings.length > 0 && endingRetry.every((e) => e.retry === 'declared-return');
  // Endings shown as a screen over the play scene (openScreen "lose"/"win", as in Shrine Guard) rather than a scene.
  const endingScreens = [...new Set(playable.flatMap((s) => actionsOf(s.rules)).filter((a) => a.type === 'openScreen' && /over|lose|lost|fail|dead|defeat|win|won|victory|clear/i.test(String(a.screen ?? ''))).map((a) => String((a as { screen?: string }).screen)))];
  const levelLinks = playable.filter((s) => goTargets(s.rules).some((id) => id !== s.id && playableIds.has(id)) || actionsOf(s.rules).some((a) => a.type === 'nextScene')).length;

  const per = playable.map((s: Scene) => {
    // A stage counter counts too: an every/after rule setting a value that a value-triggered rule turns into a change.
    const staged = new Set(s.rules.filter((r) => r.when.type === 'variable' && ruleActions(r).some((a) => CHANGE_ACTIONS.has(a.type) && a.type !== 'setVariable')).map((r) => (r.when as { name: string }).name));
    const timed = s.rules.filter((r) => (r.when.type === 'every' || r.when.type === 'after') && ruleActions(r).some((a) => (CHANGE_ACTIONS.has(a.type) && !(a.type === 'setVariable' && isClockOnly(r))) || (a.type === 'setVariable' && staged.has((a as { name: string }).name))));
    const harmful = harmfulTags(s);
    const hazards = [...s.objects, ...s.prefabs].filter((o) => isHazard(o) || o.tags.some((t) => harmful.has(t)));
    const hazardMotion = new Set(hazards.flatMap((o) => o.behaviors.map((b) => b.type)));
    const spawners = s.objects.filter((o) => o.behaviors.some((b) => b.type === 'spawner' || b.type === 'wave')).length + s.prefabs.filter((p) => p.behaviors.some((b) => b.type === 'spawner')).length;
    const instantLoss = s.rules.filter((r) => r.when.type === 'touch' && !r.condition && ruleActions(r).some((a) => LOSS_ACTIONS.has(a.type)) && involvesHazard(r, s)).length;
    return { scene: s.id, rules: s.rules.length, objects: s.objects.length, hazards: hazards.length, hazardMotions: [...hazardMotion].slice(0, 8), timedChanges: timed.length, spawners, sequences: (s.sequences ?? []).length, tutorials: (s.tutorials ?? []).length, instantLoss };
  });
  const variables = (project.variables ?? []).map((v) => v.name).slice(0, 32);
  const conditionVars = new Set<string>();
  for (const s of playable) for (const r of s.rules) {
    if (r.when.type === 'variable') conditionVars.add((r.when as { name: string }).name);
    JSON.stringify(r.condition ?? null).replace(/"name":"([^"]{1,64})"/g, (_, n) => { conditionVars.add(n); return ''; });
  }
  // Blocked taps (M3B-Final, Last Lamp): a tapObject rule with a condition refuses the tap when the condition fails.
  // Where does the refusal answer? At the tapped object ("first", or the tapped object/group), only elsewhere (a
  // meter or the hero across the screen), by sound only, or silently (no otherwise). Declarations only: whether the
  // answer is seen and understood is a Lab screenshot and a human question.
  const blockedTaps = playable.flatMap((s) => s.rules.filter((r) => r.when.type === 'tapObject' && (r.condition || r.also?.length)).map((r) => ({ scene: s.id, rule: r.id, answer: blockedAnswer(r, s) }))).slice(0, 16);
  const feedbackActions = playable.reduce((n, s) => n + actionsOf(s.rules).filter((a) => ['feedback', 'vfx', 'burst', 'floatText', 'playSound', 'shake', 'flash'].includes(a.type)).length, 0);
  const facts = {
    scenes: scenes.length, playableScenes: playable.map((s) => s.id), endingScenes: endings.map((s) => s.id), endingScreens, retryFromEveryEnding: retry, endingRetry, retryVerified: false,
    linkedLevels: levelLinks, perScene: per, variables, variablesInConditions: [...conditionVars].slice(0, 32), feedbackActions, blockedTaps,
  };

  const concerns: DesignConcern[] = [];
  const minimal = plan?.minimal ?? '';
  const add = (c: Omit<DesignConcern, 'explained'>, claims: (string | undefined)[] = []) => concerns.push({ ...c, explained: Boolean(minimal) || claims.some((x) => Boolean(x)) });
  if (!planValue) concerns.push({ id: 'no-plan', confidence: 'low', question: 'What experience is this game for, and what does the player decide?', evidence: 'No meta.design plan and none passed.', explained: false, consider: 'read_guide {topic:"game-design"} and write a 5–10 line plan (action, objective, loop, one decision).' });
  if (plan && !(plan.decisions?.length)) add({ id: 'no-stated-decision', confidence: 'medium', question: 'Which player choice changes the outcome of a run?', evidence: 'The plan lists no decisions.', consider: 'A choice needs two options with different consequences: route, timing, spending a scarce use, risk for reward. Pure execution games can say so in `minimal`.' });
  const changes = per.reduce((n, p) => n + p.timedChanges + p.spawners + p.sequences, 0);
  if (playable.length === 1 && changes === 0) add({ id: 'one-unchanging-situation', confidence: 'medium', question: 'Does the challenge change during a run, or is the first second the same as the last?', evidence: `One playable scene ("${playable[0].id}") with no timed change, spawner or sequence.`, consider: 'Escalate (new hazard pattern, faster sweep, fewer resources), add a second situation, or add levels. read_guide {topic:"game-design"} § progression.' }, [plan?.progression, plan?.difficulty]);
  if (per.reduce((n, p) => n + p.hazards, 0) === 1) add({ id: 'single-threat', confidence: 'low', question: 'Is there more than one kind of threat or obstacle to read?', evidence: 'Exactly one hazard-tagged object or prefab in the playable scenes.', consider: 'Vary threats by pattern (sweep, chase, timed gate) rather than by health or speed alone.' }, [plan?.variety?.length ? 'variety' : undefined]);
  if (per.some((p) => p.instantLoss > 0)) add({ id: 'instant-loss', confidence: 'low', question: 'Does one touch end the whole run, and does the player see why?', evidence: `${per.filter((p) => p.instantLoss).map((p) => p.scene).join(', ')}: a touch rule goes straight to another scene or restarts.`, consider: 'Fine for short runs with instant retry; otherwise give lives/a hurt window, and feedback naming the cause.' }, [plan?.lose]);
  if (plan && !plan.riskReward && conditionVars.size <= 2) add({ id: 'no-risk-reward', confidence: 'low', question: 'Is there an optional risk that pays off (a bonus, time, score) for a skilled player?', evidence: `Plan has no riskReward; ${conditionVars.size} variable(s) gate any rule.`, consider: 'An optional riskier route or target with a visible reward gives experts something to master.' });
  if (endings.length && !retry) { const gaps = endingRetry.filter((e) => e.retry !== 'declared-return'); add({ id: 'no-retry', confidence: 'medium', question: 'Can the player try again from every ending?', evidence: `Ending scene(s) ${gaps.map((e) => `${e.scene} (${e.retry})`).join(', ')} without a declared way back to play; restartScene in an ending only restarts that screen.`, consider: 'Add a Try again button whose rule resets the values and goes to the level (goToScene), then retry from each ending in the Lab.' }); }
  if (plan?.progression && /level|stage|wave|night|round/i.test(plan.progression) && playable.length === 1 && changes === 0) add({ id: 'plan-progression-unbuilt', confidence: 'medium', question: 'The plan promises progression; where is it in the game?', evidence: `plan.progression: "${plan.progression.slice(0, 80)}"; one playable scene, no timed change.`, consider: 'Build it, or update the plan.' });

  const farOrSilent = blockedTaps.filter((b) => b.answer === 'silent' || b.answer === 'elsewhere');
  // Not answered by plan.minimal: a short game still has to say why a tap did nothing.
  if (farOrSilent.length) concerns.push({ explained: false, id: 'blocked-tap-unexplained', confidence: 'medium', question: 'When a tap is refused (no resource, cooldown), does the thing the player touched say why?', evidence: `${farOrSilent.map((b) => `${b.rule} (${b.answer === 'silent' ? 'no otherwise' : 'otherwise answers away from the tapped object'})`).join(', ')}. Last Lamp: "No oil!" shown at the lamp while the finger was on a shade read as "taps do nothing".`, consider: 'Give the rule an otherwise whose text or effect targets "first" (the tapped object) and pulse the resource meter; read_guide {topic:"genre-arena"} § blocked actions. Check one refused tap with a Lab screenshot.' });
  const runtime = [
    'Lab: an idle run and a deliberate run should end differently (skill matters).',
    ...(plan?.decisions?.length ? ['Lab: play each option of a stated decision and compare the outcome (state fields named in the plan).'] : []),
    ...(changes > 0 ? ['Lab: observe early and late in a run; the challenge should differ as planned.'] : []),
    'Lab: reach every ending through ordinary input and retry from it; state injection does not count.',
  ];
  const human = ['Overall enjoyment', 'Desire to play again', 'Whether decisions feel meaningful', 'Challenge variety and fairness', 'Sense of mastery', 'Clarity of the objective', 'Controls and feedback feel'];
  return { facts, intent: { present: planValue !== undefined, problems, plan }, concerns: concerns.slice(0, 12), runtime, human, note: 'Advisory. No fun score; concerns are questions, not errors, and a stated design reason (plan.minimal or the matching plan field) may answer them.' };
}

type BlockedAnswer = 'at-input' | 'elsewhere' | 'sound-only' | 'silent';
const FEEDBACKISH = new Set(['floatText', 'feedback', 'vfx', 'burst', 'effect', 'flash', 'shake', 'say', 'setOpacity', 'setColor', 'show']);
function blockedAnswer(r: Rule, s: Scene): BlockedAnswer {
  const other = r.otherwise ?? [];
  if (!other.length) return 'silent';
  const tapped = (r.when as { target?: { by?: string; tag?: string; id?: string } }).target;
  const atInput = (t: unknown): boolean => {
    if (t === 'first' || t === undefined) return t === 'first';
    const ref = t as { by?: string; tag?: string; id?: string };
    if (!tapped || typeof ref !== 'object') return false;
    if (ref.by === 'tag') return tapped.by === 'tag' && ref.tag === tapped.tag;
    if (ref.by === 'id') return (tapped.by === 'id' && ref.id === tapped.id) || (tapped.by === 'tag' && s.objects.some((o) => o.id === ref.id && o.tags.includes(tapped.tag ?? '')));
    return false;
  };
  const visible = other.filter((a) => FEEDBACKISH.has(a.type));
  if (visible.some((a) => atInput((a as { target?: unknown }).target))) return 'at-input';
  if (visible.length) return 'elsewhere';
  return other.some((a) => a.type === 'playSound' || a.type === 'vibrate') ? 'sound-only' : 'silent';
}

function isClockOnly(r: Rule): boolean {
  // A once-a-second countdown changes a number on the HUD, not the situation the player faces.
  return ruleActions(r).every((a) => a.type === 'setVariable' || a.type === 'setText' || a.type === 'setTextVariable');
}
function involvesHazard(r: Rule, s: Scene): boolean {
  const w = r.when as { a?: { by?: string; tag?: string; id?: string }; b?: { by?: string; tag?: string; id?: string } };
  const hit = (t?: { by?: string; tag?: string; id?: string }) => Boolean(t && ((t.by === 'tag' && t.tag && HAZARD.test(t.tag)) || (t.by === 'id' && s.objects.some((o) => o.id === t.id && isHazard(o)))));
  return hit(w.a) || hit(w.b);
}

/** Tags whose touch with the player loses a run, restarts, damages or takes away a value: hazards by behaviour, not name. */
function harmfulTags(s: Scene): Set<string> {
  const players = new Set(s.objects.filter(isPlayer).flatMap((o) => [...o.tags, o.id]));
  const out = new Set<string>();
  for (const r of s.rules) {
    if (r.when.type !== 'touch') continue;
    const w = r.when as { a?: { by?: string; tag?: string; id?: string }; b?: { by?: string; tag?: string; id?: string } };
    const name = (t?: { by?: string; tag?: string; id?: string }) => (t?.by === 'tag' ? t.tag : t?.id) ?? '';
    const other = players.has(name(w.a)) ? w.b : players.has(name(w.b)) ? w.a : undefined;
    if (other?.by !== 'tag' || !other.tag) continue;
    const harm = ruleActions(r).some((a) => LOSS_ACTIONS.has(a.type) || a.type === 'damage' || (a.type === 'setVariable' && (a as { op?: string }).op === 'subtract'));
    if (harm) out.add(other.tag);
  }
  return out;
}
