import { firstRef } from '../fields';
import { describeRef } from '../say';
import { triggerBlock } from '../types';

// "An attack enters a phase" (milestone 2, increment B4): the moments of the attack behavior, for rules to answer
// with whatever the game needs (a shot when the strike starts, a sound with the warning, a picture while recovering).
declare module '../../format/types' {
  interface MoreTriggers {
    /**
     * Fires when an object of `target` with the `attack` behavior enters `phase`: "wait" (no slot free yet), "engage" (got a slot), "prepare", "telegraph" (its warning starts), "active" (it strikes), "recover", "cooldown" or "approach". That object is "first".
     * @example
     * {"type":"attackPhase","target":{"by":"tag","tag":"gunner"},"phase":"active"}
     */
    attackPhase: { type: 'attackPhase'; target: Ref; phase: 'wait' | 'engage' | 'prepare' | 'telegraph' | 'active' | 'recover' | 'cooldown' | 'approach' };
  }
}

export const attackPhase = triggerBlock({
  type: 'attackPhase',
  editor: {
    title: 'مرحله‌ی حمله‌ی یک دشمن',
    short: 'وقتی دشمنی که رفتار «حمله با نوبت و هشدار» دارد به یک مرحله می‌رسد؛ مثلاً در لحظه‌ی «حمله» تیر بزند، یا با «هشدار» صدا بدهد.',
    make: (ctx) => ({ type: 'attackPhase', target: firstRef(ctx), phase: 'active' }),
    fields: [
      { key: 'target', label: 'کدام شیء یا گروه', kind: 'ref' },
      { key: 'phase', label: 'کدام مرحله', kind: 'choice', options: [
        { value: 'telegraph', label: 'هشدار شروع شد' },
        { value: 'active', label: 'حمله شروع شد' },
        { value: 'recover', label: 'حمله تمام شد (بی‌دفاع)' },
        { value: 'cooldown', label: 'استراحت' },
        { value: 'prepare', label: 'آماده شدن' },
        { value: 'engage', label: 'نوبت گرفت' },
        { value: 'wait', label: 'منتظر نوبت ماند' },
        { value: 'approach', label: 'دوباره نزدیک می‌شود' },
      ] },
    ],
  },
  sentence: (w, { scene }) => `وقتی ${describeRef(scene, w.target)} به مرحله‌ی «${w.phase}» حمله می‌رسد`,
  subjects: () => ({ first: 'همان دشمن' }),
  fired: (game, w) => {
    if (!game.attackEvents.length) return [];
    const targets = new Set(game.matching(w.target));
    return game.attackEvents.filter((a) => a.phase === w.phase && targets.has(a.entity)).map((a) => ({ first: a.entity }));
  },
});
