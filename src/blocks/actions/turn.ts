import { amountText } from '../say';
import { firstRef, slider, TARGET } from '../fields';
import { actionBlock } from '../types';

export const turn = actionBlock({
  type: 'turn',
  editor: {
    title: 'چرخاندن شیء',
    short: 'شیء را می‌چرخاند؛ برخوردش هم با شکل چرخیده حساب می‌شود.',
    make: (ctx) => ({ type: 'turn', target: firstRef(ctx), op: 'add', degrees: 90 }),
    fields: [
      TARGET,
      { key: 'op', label: 'چه کار', kind: 'choice', options: [{ value: 'add', label: 'این‌قدر بیشتر بچرخد' }, { value: 'set', label: 'دقیقاً به این زاویه برود' }] },
      { ...slider('degrees', 'زاویه', -360, 360, 5, 'منفی یعنی خلاف جهت عقربه‌های ساعت', 'درجه'), amount: true },
    ],
  },
  sentence: (a, { who }) => a.op === 'set' ? `${who(a.target)} را به زاویه‌ی ${amountText(a.degrees, who)} درجه بچرخان` : `${who(a.target)} را ${amountText(a.degrees, who)} درجه بچرخان`,
  run: (game, action, context) => {
    for (const e of game.targets(action.target, context)) {
      const by = (game.amount(action.degrees, context) * Math.PI) / 180;
      e.angle = action.op === 'set' ? by : e.angle + by;
    }
  },
});
