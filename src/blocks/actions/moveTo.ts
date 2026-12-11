import { amountText } from '../say';
import { firstRef, TARGET } from '../fields';
import { actionBlock } from '../types';

export const POSITION_SPACE_FIELD = { key: 'space', label: 'فضای مختصات', kind: 'choice' as const, fallback: 'runtime', advanced: true, options: [{value:'runtime',label:'مختصات فعلی بازی'}, {value:'design',label:'مختصات طراحی با جای‌گذاری واکنش‌گرا'}] };

export const moveTo = actionBlock({
  type: 'moveTo',
  editor: {
    title: 'بردن شیء به یک نقطه',
    short: 'شیء را یک‌دفعه به جای مشخصی می‌برد.',
    make: (ctx) => ({ type: 'moveTo', target: firstRef(ctx), x: 0, y: 0 }),
    fields: [TARGET, POSITION_SPACE_FIELD, { key: 'x', label: 'فاصله از چپ', kind: 'number', amount: true }, { key: 'y', label: 'فاصله از بالا', kind: 'number', amount: true }],
  },
  sentence: (a, { who }) => `${who(a.target)} را به نقطه‌ی (${amountText(a.x, who)}، ${amountText(a.y, who)}) ببر`,
  run: (game, action, context) => {
    for (const e of game.targets(action.target, context)) game.place(e, game.amount(action.x, context), game.amount(action.y, context), action.space);
  },
});
