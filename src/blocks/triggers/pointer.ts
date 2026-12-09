import { triggerBlock } from '../types';
import type { PointerPhase } from '../../format/input';

declare module '../../format/types' {
  interface MoreTriggers {
    /** A finger lifecycle event. target captures an eligible object on down and keeps that instance through up/cancel.
     * Without target, only fingers beginning outside controls count. pointer.x/y are world coordinates;
     * pointer.screenX/Y are design-screen coordinates. A cancellation never counts as an up or swipe.
     * @example
     * {"type":"pointer","phase":"up","target":{"by":"tag","tag":"charge"}}
     */
    pointer: { type: 'pointer'; phase: PointerPhase; target?: Ref };
  }
}

export const pointer = triggerBlock({
  type: 'pointer',
  editor: {
    title: 'انگشت لمس می‌کند یا رها می‌شود',
    short: 'فشار، حرکت، رها کردن یا لغو یک انگشت؛ مختصات و مدت در pointer است.',
    make: () => ({ type: 'pointer', phase: 'up' }),
    fields: [
      { key: 'phase', label: 'چه زمانی', kind: 'choice', options: [
        { value: 'down', label: 'شروع لمس' }, { value: 'move', label: 'حرکت انگشت' },
        { value: 'up', label: 'رها کردن' }, { value: 'cancel', label: 'لغو لمس' },
      ] },
      { key: 'target', label: 'شیء آغاز لمس (اختیاری)', kind: 'ref', advanced: true, optional: true },
    ],
  },
  sentence: w => `وقتی انگشت ${w.phase === 'down' ? 'لمس را شروع می‌کند' : w.phase === 'move' ? 'حرکت می‌کند' : w.phase === 'up' ? 'رها می‌شود' : 'لغو می‌شود'}`,
  subjects: () => ({ first: 'همان شیء که لمس از آن آغاز شد' }),
  check: (w, { checkRef, say }) => {
    if (!['down', 'move', 'up', 'cancel'].includes(w.phase)) say('pointer.phase must be down, move, up or cancel. Fix: use "up" for charge-and-release.');
    if (w.target !== undefined) {
      if (!w.target || typeof w.target !== 'object') say('pointer.target must be a Ref object. Fix: {"by":"tag","tag":"charge"}.');
      else checkRef(w.target);
    }
  },
  fired: (game, w, rule) => game.pointerContexts(w, rule.id),
});
