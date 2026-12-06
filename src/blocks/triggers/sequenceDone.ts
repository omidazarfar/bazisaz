import { triggerBlock } from '../types';

// When a sequence or a tutorial ends (milestone 2, C1–C2). Like a message, it is seen the moment after it happened,
// once, so a rule that starts the sequence again cannot loop within one moment.
declare module '../../format/types' {
  interface MoreTriggers {
    /**
     * A sequence of the scene ended: all its steps done ("finished"), stopped, or gave up waiting ("timedOut"); "any" for each.
     * @example
     * {"type":"sequenceDone","name":"boss-intro","how":"finished"}
     */
    sequenceDone: { type: 'sequenceDone'; name: string; how: 'any' | 'finished' | 'stopped' | 'timedOut' };
    /**
     * A tutorial ended: the player did every step ("completed"), skipped it, or "any" (not when the scene just ended).
     * @example
     * {"type":"tutorialDone","name":"basics","how":"any"}
     */
    tutorialDone: { type: 'tutorialDone'; name: string; how: 'any' | 'completed' | 'skipped' };
  }
}

export const sequenceDone = triggerBlock({
  type: 'sequenceDone',
  editor: {
    title: 'یک دنباله تمام می‌شود',
    short: 'وقتی همه‌ی قدم‌های یک دنباله انجام شد، یا متوقف شد، یا از انتظار دست کشید.',
    make: ({ scene }) => ({ type: 'sequenceDone', name: scene.sequences?.[0]?.id ?? '', how: 'finished' }),
    fields: [
      { key: 'name', label: 'کدام دنباله', kind: 'sequence' },
      { key: 'how', label: 'چطور', kind: 'choice', options: [{ value: 'finished', label: 'همه‌ی قدم‌ها انجام شد' }, { value: 'stopped', label: 'متوقف شد' }, { value: 'timedOut', label: 'وقتش تمام شد' }, { value: 'any', label: 'هر طور' }] },
    ],
  },
  sentence: (w) => `وقتی دنباله‌ی «${w.name || '؟'}» ${w.how === 'stopped' ? 'متوقف می‌شود' : w.how === 'timedOut' ? 'از انتظار دست می‌کشد' : 'تمام می‌شود'}`,
  check: (w, { scene, say, hint }) => {
    if (!(scene.sequences ?? []).some((q) => q?.id === w.name)) say(`waits for sequence "${w.name}", which the scene does not have.${hint('sequence', w.name)} Fix: name one of these.`);
  },
  fired: (game, w) => game.sequences.endedLast.filter((e) => e.id === w.name && (w.how === 'any' || e.how === w.how)).map(() => ({})),
});

export const tutorialDone = triggerBlock({
  type: 'tutorialDone',
  editor: {
    title: 'یک آموزش تمام می‌شود',
    short: 'وقتی بازیکن همه‌ی قدم‌های یک آموزش را انجام داد یا آن را رد کرد؛ مثلاً حالا دشمن‌ها بیایند.',
    make: ({ scene }) => ({ type: 'tutorialDone', name: scene.tutorials?.[0]?.id ?? '', how: 'any' }),
    fields: [
      { key: 'name', label: 'کدام آموزش', kind: 'tutorial' },
      { key: 'how', label: 'چطور', kind: 'choice', options: [{ value: 'any', label: 'انجام شد یا رد شد' }, { value: 'completed', label: 'همه‌اش انجام شد' }, { value: 'skipped', label: 'رد شد' }] },
    ],
  },
  sentence: (w) => `وقتی آموزش «${w.name || '؟'}» ${w.how === 'skipped' ? 'رد می‌شود' : w.how === 'completed' ? 'کامل انجام می‌شود' : 'تمام می‌شود'}`,
  check: (w, { scene, say, hint }) => {
    if (!(scene.tutorials ?? []).some((t) => t?.id === w.name)) say(`waits for tutorial "${w.name}", which the scene does not have.${hint('tutorial', w.name)} Fix: name one of these.`);
  },
  fired: (game, w) => game.tutorials.endedLast.filter((e) => e.id === w.name && e.how !== 'stopped' && (w.how === 'any' || e.how === w.how)).map(() => ({})),
});
