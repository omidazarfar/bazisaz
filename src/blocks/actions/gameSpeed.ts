import { amountText } from '../say';
import { slider } from '../fields';
import { actionBlock } from '../types';

/** The whole game runs faster or slower until changed or a scene starts (a "2x" button). */
export const gameSpeed = actionBlock({
  type: 'gameSpeed',
  still: true,
  editor: {
    title: 'سرعت بازی',
    about: 'کل بازی چند برابر تندتر یا کندتر می‌شود تا وقتی دوباره عوض شود یا صحنه‌ی تازه‌ای شروع شود؛ برای دکمه‌ی «۲×».',
    make: () => ({ type: 'gameSpeed', speed: 2 }),
    fields: [{ ...slider('speed', 'چند برابر', 0.25, 4, 0.25), amount: true }],
  },
  sentence: (a, { who }) => `سرعت بازی را ${amountText(a.speed, who)} برابر کن`,
  check: (a, { say }) => {
    if (typeof a.speed === 'number' && !(a.speed >= 0.25 && a.speed <= 4)) say('has a game speed out of range. Fix: give "speed" from 0.25 to 4 (1 is normal, 2 twice as fast).');
  },
  run: (game, action, context) => {
    const speed = game.amount(action.speed, context);
    game.gameSpeed = Number.isFinite(speed) ? Math.min(4, Math.max(0.25, speed)) : 1;
  },
});
