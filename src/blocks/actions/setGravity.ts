import { amountText } from '../say';
import { actionBlock } from '../types';

export const setGravity = actionBlock({
  type: 'setGravity',
  editor: {
    title: 'تغییر جاذبه',
    about: 'جاذبه‌ی این صحنه را تا آخر صحنه عوض می‌کند. عدد منفی یعنی همه‌چیز به بالا می‌افتد؛ صفر یعنی بی‌وزنی. جاذبه‌ی معمولی ۲۴۰۰ است.',
    make: () => ({ type: 'setGravity', amount: -2400 }),
    fields: [{ key: 'amount', label: 'جاذبه', kind: 'number', amount: true }],
  },
  sentence: (a, { who }) => `جاذبه را ${amountText(a.amount, who)} کن`,
  run: (game, action) => {
    game.gravity = game.amount(action.amount);
  },
});
