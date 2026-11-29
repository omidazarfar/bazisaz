import { firstRef } from '../fields';
import { amountText, describeRef } from '../say';
import { triggerBlock } from '../types';

/** Each rule's own clock for each object, when its time comes from a value or formula. */
const CLOCKS = new WeakMap<object, WeakMap<object, number>>();

export const eachEvery = triggerBlock({
  type: 'eachEvery',
  editor: {
    title: 'هر چند ثانیه، برای هر شیء جدا',
    short: 'هر شیء ساعت خودش را دارد، از وقتی پیدا شد؛ مثل هر توپ‌انداز که جدا شلیک می‌کند.',
    make: (ctx) => ({ type: 'eachEvery', target: firstRef(ctx), seconds: 2 }),
    fields: [
      { key: 'target', label: 'برای هر کدام از', kind: 'ref' },
      { key: 'seconds', label: 'هر چند ثانیه', hint: 'می‌تواند از یک مقدار یا فرمول بیاید، برای هر شیء جدا: first.cooldown یعنی مقدار cooldown ِ همان شیء.', kind: 'number', amount: true },
    ],
  },
  sentence: (w, { scene }) => `هر ${amountText(w.seconds)} ثانیه، برای هر ${describeRef(scene, w.target)} جدا`,
  subjects: () => ({ first: 'همان که ساعتش رسید' }),
  check: (w, { say }) => {
    if (typeof w.seconds === 'number' && !(w.seconds > 0)) say('needs a time above zero. Fix: give it "seconds" above 0, e.g. 1.');
  },
  fired: (game, w, rule, { dt }) => {
    const seconds = w.seconds;
    if (typeof seconds !== 'number') {
      // A time from a value or formula (gap 5), worked out for each object (first. is the object): each its own clock.
      let clocks = CLOCKS.get(rule);
      if (!clocks) CLOCKS.set(rule, (clocks = new WeakMap()));
      return game.matching(w.target).filter((e) => {
        const period = Math.max(0.02, game.amount(seconds, { first: e, self: e }));
        const clock = (clocks.get(e) ?? 0) + dt;
        clocks.set(e, clock >= period ? Math.min(clock - period, period) : clock);
        return clock >= period;
      }).map((first) => ({ first }));
    }
    // Each object's own clock is its age: the rule fires as the age passes a whole number of periods.
    if (!(seconds > 0)) return [];
    const ticks = (age: number) => Math.floor(age / seconds + 1e-9);
    return game.matching(w.target).filter((e) => ticks(e.age) > ticks(Math.max(0, e.age - dt))).map((first) => ({ first }));
  },
});
