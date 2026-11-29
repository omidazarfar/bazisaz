import { amountText } from '../say';
import { actionBlock } from '../types';

export const wait = actionBlock({
  type: 'wait',
  editor: {
    title: 'کمی صبر کن',
    about: 'کارهای بعدی همین قانون بعد از این مدت انجام می‌شوند.',
    make: () => ({ type: 'wait', seconds: 1 }),
    fields: [{ key: 'seconds', label: 'چند ثانیه', kind: 'number', amount: true }],
  },
  sentence: (a, { who }) => `${amountText(a.seconds, who)} ثانیه صبر کن`,
  check: (a, { say }) => {
    if (typeof a.seconds === 'number' && !(a.seconds > 0)) say('waits for no time. Fix: give it "seconds" above 0, e.g. 1.');
  },
  // The rest of the rule's actions run after the wait.
  takesRest: true,
  run: (game, action, context, rest) => {
    game.waiting.push({ at: game.time + Math.max(0, game.amount(action.seconds, context)), actions: rest, context });
  },
});
