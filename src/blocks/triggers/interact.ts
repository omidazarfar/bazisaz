import { firstRef } from '../fields';
import { describeRef } from '../say';
import { triggerBlock } from '../types';

/** The player used an `interactable` object: its key, its prompt or a tap on it (Game.stepInteractions). */
export const interact = triggerBlock({
  type: 'interact',
  editor: {
    title: 'از چیزی استفاده می‌شود (در، اهرم، صندوق)',
    short: 'وقتی قهرمان کنار شیئی که رفتار «قابل استفاده از نزدیک» دارد دکمه‌اش را می‌زند یا رویش می‌زند.',
    make: (ctx) => ({ type: 'interact', target: firstRef(ctx) }),
    fields: [{ key: 'target', label: 'کدام شیء', kind: 'ref' }],
  },
  sentence: (w, { scene }) => `وقتی از ${describeRef(scene, w.target)} استفاده می‌شود`,
  subjects: () => ({ first: 'همان که از آن استفاده شد', second: 'همان که استفاده کرد (قهرمان)' }),
  fired: (game, w) => {
    if (!game.interacted.length) return [];
    const wanted = new Set(game.matching(w.target));
    return game.interacted.filter((c) => c.first && wanted.has(c.first));
  },
});
