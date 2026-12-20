import { POSITION_SPACE_FIELD } from './moveTo';
import { motionRun } from '../../runtime/swept';
import { sweepProblem } from '../../format/spatial';
import { amountText } from '../say';
import { firstRef, slider, TARGET } from '../fields';
import { actionBlock } from '../types';

/** The easing curves, in words (shared with the tween of any number). */
export const EASE_OPTIONS = [
  { value: 'smooth', label: 'نرم: آرام شروع و آرام تمام' },
  { value: 'linear', label: 'یکنواخت' },
  { value: 'in', label: 'آرام شروع، تند تمام' },
  { value: 'out', label: 'تند شروع، آرام تمام' },
  { value: 'bounce', label: 'فرود با جهیدن، مثل توپ' },
  { value: 'elastic', label: 'کشسان، مثل فنر' },
  { value: 'back', label: 'اول کمی عقب، بعد جلو' },
];

export const glide = actionBlock({
  type: 'glide',
  editor: {
    title: 'حرکت نرم به یک نقطه',
    short: 'شیء را آرام و روان به جای مشخصی می‌برد.',
    make: (ctx) => ({ type: 'glide', target: firstRef(ctx), x: 0, y: 0, seconds: 0.5 }),
    fields: [
      TARGET, POSITION_SPACE_FIELD,
      {key:'sweep',label:'برخورد پیوسته (اختیاری)',kind:'sweep',advanced:true},
      { key: 'x', label: 'فاصله از چپ', kind: 'number', amount: true },
      { key: 'y', label: 'فاصله از بالا', kind: 'number', amount: true },
      { ...slider('seconds', 'چقدر طول بکشد', 0.1, 5, 0.1, undefined, 'ثانیه'), amount: true },
      { key: 'ease', label: 'چطور حرکت کند', kind: 'choice', fallback: 'smooth', options: EASE_OPTIONS },
    ],
  },
  sentence: (a, { who }) => `${who(a.target)} را نرم به نقطه‌ی (${amountText(a.x, who)}، ${amountText(a.y, who)}) ببر`,
  check: (a, { say }) => {
    if (a.sweep !== undefined) { const problem = sweepProblem(a.sweep); if (problem) say(problem); }
    // A number, or a value or formula (a slide's time can follow its length: {"formula":"0.06 * cells"}).
    if (typeof a.seconds === 'number' && !(a.seconds > 0)) say('has a glide that takes no time. Fix: give it "seconds" above 0, e.g. 0.5 (or use moveTo to move at once).');
  },
  run: (game, action, context) => {
    for (const e of game.targets(action.target, context)) {
      // Opting in starts a fresh owned path. An old action may supersede an earlier swept path too.
      game.tweens = game.tweens.filter(t => t.entity !== e || t.kind !== 'glide' || (!action.sweep && !t.sweep));
      game.tweens.push({ space: action.space, sweep: action.sweep, motion: action.sweep ? motionRun(context) : undefined, entity: e, kind: 'glide', elapsed: 0, seconds: Math.max(0.01, game.amount(action.seconds, { ...context, self: e })), from: { x: e.x, y: e.y }, to: { x: game.amount(action.x, context), y: game.amount(action.y, context) }, ease: action.ease });
    }
  },
});
