import { amountText } from '../say';
import { triggerBlock } from '../types';

export const every = triggerBlock({
  type: 'every',
  editor: {
    title: 'هر چند ثانیه یک بار',
    short: 'پشت‌سرهم، با فاصله‌ی ثابت.',
    make: () => ({ type: 'every', seconds: 1 }),
    fields: [{ key: 'seconds', label: 'هر چند ثانیه', hint: 'می‌تواند از یک مقدار یا فرمول بیاید؛ مثل زمان آماده شدن یک سلاح که با ارتقا کم می‌شود. هر بار که می‌رسد دوباره حساب می‌شود.', kind: 'number', amount: true }],
  },
  sentence: (w) => `هر ${amountText(w.seconds)} ثانیه`,
  check: (w, { say }) => {
    if (typeof w.seconds === 'number' && !(w.seconds > 0)) say('needs a time above zero. Fix: give it "seconds" above 0, e.g. 1.');
  },
  fired: (game, w, rule, { dt }) => {
    // A time from a value or formula (gap 5) is worked out again every step, so it can change as the game goes.
    const seconds = typeof w.seconds === 'number' ? w.seconds : Math.max(0.02, game.amount(w.seconds));
    const clock = (game.ruleClock.get(rule.id) ?? 0) + dt;
    game.ruleClock.set(rule.id, clock >= seconds ? Math.min(clock - seconds, seconds) : clock);
    return clock >= seconds ? [{}] : [];
  },
});
