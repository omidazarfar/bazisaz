import { actionBlock } from '../types';

// Undo for puzzles (gap 3 of the Stone Temple trial, 2026-12-20): a move is remembered before it is made, and `undo`
// puts the game back as it was. What is kept: every value, text value and list not kept on the device, and the
// objects of the groups named here (place, shown or hidden, own values, picture frame).
declare module '../../format/types' {
  interface MoreActions {
    /**
     * Remembers the game as it is now, as one step `undo` can go back to: do it just before a move changes anything.
     * Kept: every value, text value and list that is not saved on the device (a best score stays), and, of the objects
     * in `groups`, each one's place, shown or hidden, own values and frame. A new scene starts with nothing remembered.
     * @example
     * {"type":"remember","groups":["stone","key"],"count":"undos"}
     */
    remember: {
      type: 'remember';
      /** Groups of objects whose place, visibility, own values and frame are kept too (stones, keys…). An object of them made later is removed by `undo`; one destroyed meanwhile cannot come back, so hide what a move takes away. */
      groups?: string[];
      /** At most this many steps are kept (the oldest go first). Default 500. */
      keep?: number;
      /** A value set to the number of steps that can be undone (to grey out an UNDO button at 0). */
      count?: string;
    };
    /**
     * Goes back one step remembered by `remember` (nothing if there is none), or with `clear` forgets them all (a
     * restart). The values, lists and objects are put back in that moment; the moves counter is a value too, so it
     * goes back with them.
     * @example
     * {"type":"undo","count":"undos"}
     */
    undo: {
      type: 'undo';
      /** Forget every remembered step instead (a room starts again). */
      clear?: boolean;
      /** A value set to the number of steps left that can be undone. */
      count?: string;
    };
  }
}

const DEFAULT_KEEP = 500;

export const remember = actionBlock({
  type: 'remember',
  editor: {
    title: 'به خاطر سپردن برای برگشت',
    short: 'وضع فعلی بازی را یک قدم به خاطر می‌سپارد تا «برگرد» بتواند به آن برگردد؛ درست قبل از هر حرکت.',
    make: () => ({ type: 'remember' }),
    fields: [{ key: 'count', label: 'تعداد قدم‌ها در این مقدار', kind: 'variable', optional: true }],
  },
  sentence: () => 'وضع فعلی را برای برگشت به خاطر بسپار',
  check: (a, { say }) => {
    if (a.keep !== undefined && (!Number.isInteger(a.keep) || a.keep < 1 || a.keep > 5000)) say('keeps a number of steps that is not a whole number from 1 to 5000. Fix: "keep": 500.');
    if (a.groups !== undefined && (!Array.isArray(a.groups) || a.groups.some((g) => typeof g !== 'string'))) say('has "groups" that is not a list of group names. Fix: "groups": ["stone"].');
  },
  run: (game, a) => {
    game.undoSteps.push(game.takeSnapshot(a.groups ?? []));
    while (game.undoSteps.length > (a.keep ?? DEFAULT_KEEP)) game.undoSteps.shift();
    if (a.count) game.variables.set(a.count, game.undoSteps.length);
  },
});

export const undo = actionBlock({
  type: 'undo',
  editor: {
    title: 'برگشت یک قدم',
    short: 'بازی را به آخرین وضعی که به خاطر سپرده شده برمی‌گرداند (اگر چیزی نمانده، کاری نمی‌کند).',
    make: () => ({ type: 'undo' }),
    fields: [
      { key: 'clear', label: 'همه را فراموش کن', kind: 'bool' },
      { key: 'count', label: 'تعداد قدم‌ها در این مقدار', kind: 'variable', optional: true },
    ],
  },
  sentence: (a) => (a.clear ? 'همه‌ی قدم‌های به خاطر سپرده را فراموش کن' : 'یک قدم برگرد'),
  run: (game, a) => {
    if (a.clear) game.undoSteps.length = 0;
    else {
      const step = game.undoSteps.pop();
      if (step) game.restoreSnapshot(step);
    }
    // After the put-back: the count is not one of the remembered values' old numbers.
    if (a.count) game.variables.set(a.count, game.undoSteps.length);
  },
});
