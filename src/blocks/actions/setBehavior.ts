import type { Field } from '../fields';
import { firstRef, TARGET } from '../fields';
import { amountText } from '../say';
import { actionBlock } from '../types';
import { namesHint } from '../../format/hints';
// The behaviors' own descriptions: read only inside functions, once every block is loaded (the registry imports this file too).
import { behaviorBlocks } from '../registry';

// Changing a behavior's setting during play (gap 1 of Night Survivors, 2026-11-29): a hero's speed, a magnet's range,
// where a stuck-on thing sits. The object gets its own copy of its behaviors, so its kin made from the same
// template keep theirs.
declare module '../../format/types' {
  interface MoreActions {
    /** Changes a number (or yes/no) setting of one of an object's behaviors during play, such as a hero's `steer` speed after an upgrade. Only those objects change: they get their own copy of their behaviors. */
    setBehavior: {
      type: 'setBehavior';
      target: Target;
      /** The behavior's type, e.g. "steer". The object's first behavior of that type is changed. */
      behavior: string;
      /** One of its number (or yes/no, as 1 and 0) settings, e.g. "speed". */
      setting: string;
      op: 'set' | 'add' | 'multiply';
      amount: Amount;
      /**
       * For a group setting (such as chase's `targetTag`): the group to use from now on, with `op` "set"; `amount`
       * is then not used. An enemy can go after a shrine and, once it falls, after the player.
       * @example {"type":"setBehavior","target":{"by":"tag","tag":"raider"},"behavior":"chase","setting":"targetTag","op":"set","amount":0,"group":"player"}
       */
      group?: string;
    };
  }
}

/** The settings of a behavior that a number can be: numbers, sliders, and yes/no as 1 and 0. */
export function behaviorNumberSettings(type: string): Field[] {
  return (behaviorBlocks.get(type as never)?.editor.fields ?? []).filter((f) => f.kind === 'number' || f.kind === 'slider' || f.kind === 'bool');
}

/** The settings of a behavior that name a group (`targetTag`, `avoidTag`, …): `setBehavior` with `group` changes them. */
export function behaviorGroupSettings(type: string): Field[] {
  return (behaviorBlocks.get(type as never)?.editor.fields ?? []).filter((f) => f.kind === 'tag');
}

const title = (type: string) => behaviorBlocks.get(type as never)?.editor.title ?? type;

export const setBehavior = actionBlock({
  type: 'setBehavior',
  editor: {
    title: 'تغییر تنظیم یک رفتار',
    short: 'یکی از عددهای یک رفتارِ شیء را حین بازی عوض می‌کند؛ مثل سرعت حرکت با دسته بعد از ارتقا، یا فاصله‌ای که آهنربا از آن می‌کشد. فقط همان شیء عوض می‌شود، نه بقیه‌ی هم‌شکل‌هایش.',
    make: (ctx) => ({ type: 'setBehavior', target: firstRef(ctx), behavior: 'steer', setting: 'speed', op: 'multiply', amount: 1.1 }),
    fields: [
      TARGET,
      { key: 'behavior', label: 'کدام رفتار', kind: 'behaviorType' },
      { key: 'setting', label: 'کدام تنظیمش', kind: 'behaviorSetting' },
      { key: 'op', label: 'چه کار', kind: 'choice', options: [
        { value: 'set', label: 'بگذار برابر' },
        { value: 'add', label: 'اضافه کن' },
        { value: 'multiply', label: 'ضرب کن در' },
      ] },
      { key: 'amount', label: 'چقدر', kind: 'amount' },
    ],
  },
  sentence: (a, { who }) => {
    const setting = behaviorNumberSettings(a.behavior).find((f) => f.key === a.setting)?.label ?? a.setting;
    const what = `«${setting}» ِ رفتار «${title(a.behavior)}» ِ ${who(a.target)}`;
    const n = amountText(a.amount, who);
    return a.op === 'set' ? `${what} را برابر ${n} بگذار` : a.op === 'add' ? `${what} را ${n} تا زیاد کن` : `${what} را در ${n} ضرب کن`;
  },
  check: (a, { say, hint }) => {
    if (!behaviorBlocks.has(a.behavior as never)) say(`changes behavior "${a.behavior}", which there is no such behavior.${hint('behavior', a.behavior)} Fix: use one of these types.`);
    else if (behaviorGroupSettings(a.behavior).some((f) => f.key === a.setting)) {
      if (typeof a.group !== 'string') say(`changes "${a.setting}" of behavior "${a.behavior}", a group setting, without "group". Fix: add "group": the group's name.`);
    } else if (!behaviorNumberSettings(a.behavior).some((f) => f.key === a.setting)) say(`changes "${a.setting}" of behavior "${a.behavior}", which is not one of its number settings.${namesHint('Its number settings', a.setting, behaviorNumberSettings(a.behavior).map((f) => f.key))} Fix: use one of these.`);
  },
  run: (game, a, context) => {
    if (typeof a.group === 'string' && behaviorGroupSettings(a.behavior).some((f) => f.key === a.setting)) {
      for (const e of game.targets(a.target, context)) {
        const index = e.def.behaviors.findIndex((b) => b.type === a.behavior);
        if (index < 0) continue;
        e.def = { ...e.def, behaviors: e.def.behaviors.map((b, i) => (i === index ? { ...b, [a.setting]: a.group } : b)) as typeof e.def.behaviors };
      }
      return;
    }
    const field = behaviorNumberSettings(a.behavior).find((f) => f.key === a.setting);
    if (!field) return;
    for (const e of game.targets(a.target, context)) {
      const index = e.def.behaviors.findIndex((b) => b.type === a.behavior);
      if (index < 0) continue;
      const old = e.def.behaviors[index] as unknown as Record<string, unknown>;
      const was = Number(old[a.setting] ?? field.fallback ?? 0);
      const by = game.amount(a.amount, { ...context, self: e });
      const next = a.op === 'set' ? by : a.op === 'add' ? was + by : was * by;
      const value = field.kind === 'bool' ? next !== 0 : next;
      // Its own copy: the object was sharing its description with the template it was made from, or with the scene.
      const behaviors = e.def.behaviors.map((b, i) => (i === index ? { ...b, [a.setting]: value } : b));
      e.def = { ...e.def, behaviors: behaviors as typeof e.def.behaviors };
    }
  },
});
