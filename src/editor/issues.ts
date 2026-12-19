import { behaviorMessages } from '../blocks/fields';
import { ruleActions, ruleTree, type Action, type GameObject, type GameProject, type Ref, type Scene, type Target } from '../format/types';
import { BEHAVIORS } from './labels';
import { describeRef, triggerSentence } from './sentences';
import { allTags, valueNames } from './state';
import { namesHint } from '../format/hints';

/** Every name of an object's own value that a rule reads, wherever in the rule it is read. */
function valuesRead(part: unknown, into: Set<string>): void {
  if (Array.isArray(part)) return part.forEach((inner) => valuesRead(inner, into));
  if (part === null || typeof part !== 'object') return;
  const entry = part as Record<string, unknown>;
  // A group narrowed by a value, an amount taken from an object's value, a condition on an object's value.
  if (entry.where && typeof entry.where === 'object') into.add(String((entry.where as { name: unknown }).name));
  if (typeof entry.value === 'string' && 'of' in entry) into.add(entry.value);
  if (typeof entry.name === 'string' && 'of' in entry && 'op' in entry) into.add(entry.name);
  Object.values(entry).forEach((inner) => valuesRead(inner, into));
}

/**
 * Things that are allowed but almost certainly not what the maker meant: a
 * rule that does nothing, a group nobody belongs to, an object that can never
 * appear. Each is said in a sentence, with the place to go and fix it.
 */
export interface Issue {
  sceneId: string;
  text: string;
  /** The same in English, with how to fix it, for AI agents (agentApi.check). */
  en: string;
  /** The object to select, or the rule to open, to deal with it. */
  object?: string;
  rule?: string;
}

export function findIssues(project: GameProject): Issue[] {
  const issues: Issue[] = [];
  const variables = new Set([...project.variables, ...(project.textVariables ?? [])].map(v => v.name));
  const reached = new Set([project.startScene]);
  let showsAd = false;

  for (const scene of project.scenes) {
    const all = [...scene.objects, ...scene.prefabs];
    // Including the groups of tile map cells.
    const tags = new Set(allTags(scene));
    const say = (text: string, en: string, where: { object?: string; rule?: string } = {}) => issues.push({ sceneId: scene.id, text, en, ...where });
    const missing = (tag: string) => tag !== '' && !tags.has(tag);

    // Groups that behaviors rely on.
    const tagFields = (o: GameObject) =>
      o.behaviors.flatMap((b) => {
        const info = BEHAVIORS[b.type];
        const value = b as unknown as Record<string, unknown>;
        return info.fields.filter((f) => f.kind === 'tag' && (!f.showIf || f.showIf(value))).map((f) => ({ type: b.type, behavior: info.title, label: f.label, key: f.key, tag: String(value[f.key] ?? f.fallback ?? '') }));
      });
    // Groups that may well be left empty: nothing solid, no walls to go around.
    const optional = new Set(['solidTag', 'avoidTag', 'roomTag', 'bumpTag', 'passTag', 'shadowTag', 'dashTag', 'poundTag', 'climbTag', 'rollTag', 'wallTag', 'takedownTag', 'hideTag', 'noiseTag', 'awayFrom', 'clearOf']);
    // Encounters (milestone 2, B): crowds that will overlap, warnings too short to react to, waiting too close.
    for (const o of all) {
      for (const b of o.behaviors) {
        if (b.type === 'chase' && (b.spread ?? 0) > 0 && !(b.space ?? 0) && b.spread! < Math.max(o.width, o.height)) {
          say(`«${o.name}»: «فاصله از هم‌گروه‌ها» (${b.spread}) از اندازه‌ی خودش (${Math.max(o.width, o.height)}) کمتر است، پس دشمن‌ها روی هم می‌افتند. «فاصله از بقیه‌ی دشمن‌ها» را بگذار.`, `"${o.id}": chase "spread" (${b.spread} px) is measured centre to centre and is smaller than the object (${Math.max(o.width, o.height)} px), so these chasers will still overlap. Fix: use "space" (edge to edge, size-aware), e.g. "space": 16.`, { object: o.id });
        }
        if (b.type === 'attack') {
          if (b.telegraph < 0.25) say(`«${o.name}»: هشدار حمله فقط ${b.telegraph} ثانیه است؛ آدم حدود ۰٫۲۵ ثانیه لازم دارد تا واکنش نشان دهد.`, `"${o.id}": its attack warns only ${b.telegraph} s before striking; a person needs about 0.25 s to react. Fix: "telegraph": 0.4 or more, unless this attack cannot hurt.`, { object: o.id });
          if (b.waitAt && b.waitAt > 0 && b.waitAt < b.reach) say(`«${o.name}»: فاصله‌ی انتظار نوبت از فاصله‌ی حمله کمتر است.`, `"${o.id}": it waits for its turn at ${b.waitAt} px, closer than its reach (${b.reach} px), so waiting enemies still crowd the target. Fix: "waitAt" above "reach".`, { object: o.id });
          const slots = scene.attackSlots ?? {};
          const kind = b.slot || 'attack';
          if (Object.keys(slots).length && slots[kind] === undefined && slots.total === undefined) say(`«${o.name}»: نوبت «${kind}» در تنظیم صحنه نیست، پس تعدادشان محدود نیست.`, `"${o.id}": its attack slot "${kind}" is not in the scene's attackSlots (${Object.keys(slots).join(', ')}), so any number of them may attack at once. Fix: add "${kind}" to the scene's "attackSlots", or use one of those kinds.`, { object: o.id });
        }
      }
    }
    for (const o of all) {
      for (const f of tagFields(o)) {
        if (f.tag === '' && !optional.has(f.key)) say(`«${o.name}»: در رفتار «${f.behavior}» هنوز گروهی برای «${f.label}» انتخاب نشده.`, `"${o.id}": its behavior ${f.type} has no group for "${f.key}" yet. Fix: set "${f.key}" to the group it works with.`, { object: o.id });
        else if (missing(f.tag)) say(`«${o.name}»: رفتار «${f.behavior}» با گروه «${f.tag}» کار می‌کند، ولی هیچ شیئی در این گروه نیست.`, `"${o.id}": its behavior ${f.type} works with the group "${f.tag}" ("${f.key}"), but no object is in that group.${namesHint("The scene's groups", f.tag, tags)} Fix: give some objects the tag "${f.tag}", or use one of these.`, { object: o.id });
      }
      const body = o.behaviors.find((b) => b.type === 'body');
      if (body?.type === 'body' && body.gravity && body.solidTag === '' && body.edges === 'none') {
        say(`«${o.name}» جاذبه دارد ولی روی چیزی نمی‌ایستد و از صفحه پایین می‌افتد. در «جسم فیزیکی» گروه زمین را انتخاب کن.`, `"${o.id}" has gravity but stands on nothing and falls off the screen. Fix: set its body's "solidTag" to the ground's group, or "edges" to "stop".`, { object: o.id });
      }
      const physics = o.behaviors.find((b) => b.type === 'physics');
      if (physics?.type === 'physics' && physics.kind === 'moving' && physics.gravity !== false && !physics.edges && physics.solidTag === '' && !o.behaviors.some((b) => b.type === 'joint') && !all.some((x) => x !== o && x.behaviors.some((b) => b.type === 'physics' && b.kind === 'still'))) {
        say(`«${o.name}» فیزیک واقعی دارد ولی چیزی زیرش نیست که رویش بایستد و از دنیا بیرون می‌افتد. در «فیزیک واقعی» گروه زمین را انتخاب کن یا «لبه‌های دنیا دیوار باشند» را روشن کن.`, `"${o.id}" has real physics but nothing under it to stand on, so it falls out of the world. Fix: set its physics "solidTag" to the ground's group, or "edges": true.`, { object: o.id });
      }
      if (o.behaviors.some((b) => b.type === 'joint') && !o.behaviors.some((b) => b.type === 'physics')) {
        say(`«${o.name}» «اتصال» دارد ولی «فیزیک واقعی» ندارد، پس تکان نمی‌خورد. رفتار «فیزیک واقعی» را هم به آن بده.`, `"${o.id}" has a joint but no real physics, so it never moves. Fix: give it the behavior physics too.`, { object: o.id });
      }
      if (o.behaviors.some((b) => b.type === 'field') && !all.some((x) => x.behaviors.some((b) => b.type === 'physics' && b.kind === 'moving'))) {
        say(`«${o.name}» منطقه‌ی نیرو است، ولی هیچ شیئی «فیزیک واقعی» ندارد که آن را هل بدهد.`, `"${o.id}" is a force field, but no object has moving real physics for it to push. Fix: give the objects to push the behavior physics (kind "moving").`, { object: o.id });
      }
      if (o.fixed && o.behaviors.some((b) => b.type === 'physics')) {
        say(`«${o.name}» به صفحه چسبیده، و چیزهای چسبیده به صفحه فیزیک واقعی ندارند.`, `"${o.id}" is fixed to the screen, and things fixed to the screen have no real physics. Fix: remove "fixed" or its physics.`, { object: o.id });
      }
      if (o.visual.kind === 'text') {
        // {time:time} shows the variable "time" as a clock; the part after the colon is how, not a name.
        for (const [, name] of o.visual.text.matchAll(/\{([^{}:]+)(?::(?:time|int))?\}/g)) {
          if (!variables.has(name)) say(`متن «${o.name}» می‌خواهد مقدار «${name}» را نشان بدهد، ولی چنین مقداری ساخته نشده.`, `Text "${o.id}" shows the value {${name}}, which the game does not have.${namesHint("The game's values", name, variables)} Fix: add that value, or use one of these.`, { object: o.id });
        }
      }
    }

    // Things that are never brought into the game.
    const spawned = new Set<string>();
    for (const o of all) for (const b of o.behaviors) if (b.type === 'spawner') b.prefabs.forEach((p) => spawned.add(p));
    // Custom behaviors' rules spawn too (a portal that makes the enemy of its kind).
    for (const r of [...scene.rules, ...(project.customBehaviors ?? []).flatMap((c) => c.rules)]) {
      for (const a of ruleActions(r)) {
        if (a.type === 'spawn' || a.type === 'slideAll' || a.type === 'shoot') spawned.add(a.prefab);
        if (a.type === 'settle') a.prefabs.forEach((p) => spawned.add(p));
      }
    }
    // Spawning rules (milestone 2, B1) that cannot do what they seem to say.
    const ruleSpawns: { rules: import('../format/types').SpawnRules; who: string; prefabs: string[]; where: { object?: string; rule?: string } }[] = [];
    for (const o of all) for (const b of o.behaviors) if (b.type === 'spawner') ruleSpawns.push({ rules: b, who: o.id, prefabs: b.prefabs, where: { object: o.id } });
    for (const r of scene.rules) for (const a of ruleActions(r)) if (a.type === 'spawn') ruleSpawns.push({ rules: a, who: `rule ${r.id}`, prefabs: [a.prefab], where: { rule: r.id } });
    for (const { rules, who, prefabs, where } of ruleSpawns) {
      if (rules.minDistance !== undefined && !rules.awayFrom) say('«دست‌کم چند پیکسل دور» گذاشته شده ولی «دور از گروه» نه، پس اثری ندارد.', `${who}: "minDistance" without "awayFrom" does nothing. Fix: add "awayFrom": "<player group>".`, where);
      if (rules.awayFrom && missing(rules.awayFrom)) say(`گروه «${rules.awayFrom}» برای «دور از گروه» هیچ شیئی ندارد.`, `${who}: "awayFrom" names the group "${rules.awayFrom}", which no object has.`, where);
      if (rules.maxAlive === 0) say('«حداکثر چند تا زنده» صفر است، پس هیچ‌وقت چیزی ساخته نمی‌شود.', `${who}: "maxAlive": 0 means nothing is ever made. Fix: 1 or more, or leave it out.`, where);
      const biggest = Math.max(0, ...prefabs.map((id) => scene.prefabs.find((p) => p.id === id)).map((p) => (p ? Math.max(p.width, p.height) : 0)));
      if ((rules.minDistance ?? 0) > Math.max(scene.width, scene.height) - biggest) say('«دست‌کم چند پیکسل دور» از کل صحنه بزرگ‌تر است، پس هیچ جایی پیدا نمی‌شود.', `${who}: "minDistance" ${rules.minDistance} px is more than the scene allows (${Math.max(scene.width, scene.height)} px), so no place can pass and nothing is made. Fix: a smaller distance.`, where);
    }
    // Prefabs nothing makes: one line each, or one line for the lot when a scene keeps several (a base game often gives
    // every stage the same list, so most of them are unused in any one stage: one line, not twenty).
    const unused = scene.prefabs.filter((p) => !spawned.has(p.id));
    if (unused.length <= 2) {
      for (const p of unused) say(`«${p.name}» هیچ‌وقت ساخته نمی‌شود. به یک شیء رفتار «ساخت خودکار» بده یا در یک قانون کار «ساختن یک شیء» را بگذار.`, `Prefab "${p.id}" is never made. Fix: give an object the behavior spawner with it in "prefabs", or a rule the action spawn (or shoot) with "prefab": "${p.id}".`, { object: p.id });
    } else {
      const ids = unused.map((p) => p.id);
      say(`${unused.length} پیش‌ساخته هیچ‌وقت ساخته نمی‌شوند: ${unused.map((p) => `«${p.name}»`).join('، ')}.`, `${unused.length} prefabs are never made in this scene: ${ids.map((id) => `"${id}"`).join(', ')}. Fix: spawn the ones this scene needs (spawner behavior, or the action spawn/shoot), and remove the rest from this scene's "prefabs" (a list shared by several scenes keeps unused ones).`, { object: ids[0] });
    }

    // Values an object starts with, and values some rule gives to objects as the game goes.
    const knownValues = new Set([...valueNames(scene), ...scene.rules.flatMap((r) => ruleActions(r).flatMap((a) => (a.type === 'setValue' ? [a.name] : [])))]);
    const refMissing = (ref: Ref | Target) => typeof ref === 'object' && ref.by === 'tag' && (ref.tag === '' || missing(ref.tag));
    for (const r of scene.rules) {
      const where = { rule: r.id };
      const title = triggerSentence(scene, r.when);
      if (r.then.length === 0 && !r.sub?.length && r.when.type !== 'asked') say(`قانون «${title}» هنوز هیچ کاری انجام نمی‌دهد.`, `Rule "${r.id}" (when ${r.when.type}) does nothing yet. Fix: give it actions in "then", or remove it.`, where);
      // Sub-rules follow "then" only: under a rule with "otherwise" they never run when its condition fails.
      for (const s of ruleTree(r)) if (s.otherwise?.length && s.sub?.length && (s.condition || s.also?.length)) say(`زیرقانون‌های «${title}» فقط وقتی اجرا می‌شوند که شرطش درست باشد، نه در «وگرنه».`, `Rule "${s.id}" has "otherwise" and sub-rules: its sub-rules run only when its condition holds, never with "otherwise". Fine if they belong to the condition; if one is meant for the "otherwise" case, give it the opposite condition in a rule of its own.`, { rule: s.id });
      for (const s of ruleTree(r).slice(1)) if (s.then.length === 0 && !s.sub?.length) say(`یک زیرقانونِ قانون «${title}» هنوز هیچ کاری انجام نمی‌دهد.`, `Sub-rule "${s.id}" of rule "${r.id}" does nothing yet. Fix: give it actions in "then", or remove it.`, { rule: s.id });
      const read = new Set<string>();
      valuesRead(r, read);
      if (r.when.type === 'value' || r.when.type === 'line') read.add(r.when.name);
      for (const name of read) {
        if (name !== '' && !knownValues.has(name)) say(`قانون «${title}» مقدار «${name}» را از اشیا می‌خواند، ولی هیچ شیئی در این صحنه چنین مقداری ندارد. شاید نامش اشتباه نوشته شده.`, `Rule "${r.id}" (when ${r.when.type}) reads the object value "${name}", but no object in this scene has such a value; maybe the name is misspelt.${namesHint("The values objects of the scene have", name, knownValues)} Fix: give the objects "values": {"${name}": 0}, or use one of these.`, where);
      }
      const w = r.when;
      const refs: Ref[] = w.type === 'touch' || w.type === 'near' || w.type === 'hit' ? [w.a, w.b] : 'target' in w && w.target ? [w.target] : [];
      for (const ref of refs) {
        if (refMissing(ref)) say(`قانون «${title}» با ${describeRef(scene, ref)} کار می‌کند، ولی هیچ شیئی در آن گروه نیست.`, `Rule "${r.id}" (when ${r.when.type}) works with the group "${ref.by === 'tag' ? ref.tag : ''}", but no object is in that group.${namesHint("The scene's groups", ref.by === 'tag' ? ref.tag : '', tags)} Fix: give some objects that tag, or use one of these.`, where);
      }
      if (w.type === 'touch' && JSON.stringify(w.a) === JSON.stringify(w.b) && w.a.by === 'id') say('قانون برخورد: «اولی» و «دومی» یک شیء هستند، پس هیچ‌وقت رخ نمی‌دهد.', `Rule "${r.id}": its touch has "a" and "b" the same object, so it never happens. Fix: make "b" another object or a group.`, where);
      // A custom behavior's rules (item 3) send messages to the scene too.
      const senders = [...scene.rules, ...(project.customBehaviors ?? []).flatMap((x) => x.rules)];
      if (w.type === 'message' && !behaviorMessages(scene).includes(w.name) && !senders.some((x) => ruleActions(x).some((a) => a.type === 'send' && a.name === w.name))) {
        say(`قانون «${title}» منتظر پیامی است که هیچ قانونی در این صحنه آن را نمی‌فرستد. در قانونی کار «فرستادن پیام» را با همین نام بگذار.`, `Rule "${r.id}" waits for the message "${w.name}", which no rule of this scene sends. Fix: add the action {"type": "send", "name": "${w.name}"} to a rule.`, where);
      }
      for (const a of ruleActions(r)) {
        if (a.type === 'send' && !scene.rules.some((x) => x.when.type === 'message' && x.when.name === a.name)) {
          say(`قانون «${title}» پیام «${a.name}» را می‌فرستد، ولی هیچ قانونی منتظرش نیست. یک قانون تازه با اتفاق «پیامی می‌رسد» بساز.`, `Rule "${r.id}" sends the message "${a.name}", which no rule waits for. Fix: add a rule {"when": {"type": "message", "name": "${a.name}"}, ...}.`, where);
        }
      }
      if ((w.type === 'hit' || w.type === 'thrown' || w.type === 'rest' || w.type === 'snap') && !all.some((o) => o.behaviors.some((b) => b.type === 'physics'))) say(`قانون «${title}» فقط برای اشیای «فیزیک واقعی» کار می‌کند، ولی هیچ شیئی آن را ندارد.`, `Rule "${r.id}" (when ${w.type}) works only for objects with real physics, but no object has it. Fix: give the objects the behavior physics.`, where);
      for (const a of ruleActions(r) as Action[]) {
        if (a.type === 'blast' && !all.some((o) => o.behaviors.some((b) => b.type === 'physics'))) say(`در قانون «${title}» انفجار هست، ولی هیچ شیئی «فیزیک واقعی» ندارد که پرت شود.`, `Rule "${r.id}" has a blast, but no object has real physics to be thrown. Fix: give the objects the behavior physics.`, where);
        if ('target' in a && refMissing(a.target)) say(`در قانون «${title}» کاری با گروهی سروکار دارد که هیچ شیئی در آن نیست.`, `Rule "${r.id}": its action ${a.type} works with a group that no object is in. Fix: give some objects that tag, or name another group.`, where);
        if (a.type === 'goToScene') reached.add(a.scene);
        if (a.type === 'nextScene') {
          const at = project.scenes.findIndex((s) => s.id === scene.id);
          reached.add(project.scenes[(at + 1) % project.scenes.length].id);
        }
        if (a.type === 'showAd' || a.type === 'showRewardedAd') showsAd = true;
        if (a.type === 'showRewardedAd' && !scene.rules.some((x) => x.when.type === 'reward')) {
          say('تبلیغ جایزه‌ای پیشنهاد می‌شود، ولی قانونی برای «بازیکن تبلیغ را تا آخر دید» نیست؛ بازیکن جایزه‌ای نمی‌گیرد.', `Rule "${r.id}" offers a rewarded ad, but no rule has the trigger reward, so the player gets nothing. Fix: add a rule {"when": {"type": "reward"}, ...} that gives the reward.`, where);
        }
      }
    }
  }

  for (const scene of project.scenes) {
    if (!reached.has(scene.id)) issues.push({ sceneId: scene.id, text: `هیچ قانونی بازی را به صحنه‌ی «${scene.name}» نمی‌برد.`, en: `No rule takes the game to scene "${scene.id}" ("${scene.name}"). Fix: add the action goToScene with "scene": "${scene.id}" (or nextScene) to a rule, or remove the scene.` });
  }
  if (showsAd && !project.ads.enabled) {
    issues.push({ sceneId: project.startScene, text: 'قانونی تبلیغ نشان می‌دهد، ولی تبلیغات در برگه‌ی «بازی» خاموش است.', en: 'A rule shows an ad, but ads are off (project.ads.enabled is false). Fix: turn ads on, or remove the ad action.' });
  }
  return issues;
}

/** The scene an issue belongs to, for showing where it is. */
export function sceneName(project: GameProject, issue: Issue): string {
  return (project.scenes.find((s) => s.id === issue.sceneId) as Scene | undefined)?.name ?? '';
}
