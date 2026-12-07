import { actionBlock } from '../types';

// Sequences and tutorials (milestone 2, C1–C5): the actions that start, stop, replay and skip them. Their steps live in
// the scene (Scene.sequences, Scene.tutorials) and are run by src/runtime/sequence.ts and src/runtime/tutorial.ts.
declare module '../../format/types' {
  interface MoreActions {
    /**
     * Starts, restarts or stops one of the scene's sequences. Starting one that runs does what its `again` says
     * (default: nothing). Its steps act on the objects of the rule that started it ("first", "second").
     * @example
     * {"type":"sequence","name":"boss-intro","op":"start"}
     */
    sequence: { type: 'sequence'; name: string; op: 'start' | 'restart' | 'stop' };
    /**
     * Starts a tutorial of the scene (not if this player already finished or skipped it), replays it even so,
     * skips it while it shows (its `finish` still runs), or forgets that it was seen (it shows again on the next play).
     * @example
     * {"type":"tutorial","name":"basics","op":"replay"}
     */
    tutorial: { type: 'tutorial'; name: string; op: 'start' | 'replay' | 'skip' | 'forget' };
  }
}

export const sequence = actionBlock({
  type: 'sequence',
  still: true,
  editor: {
    title: 'شروع یا توقف یک دنباله',
    short: 'یک «دنباله» از کارهای پشت‌سرهم صحنه را شروع می‌کند، از اول شروع می‌کند یا می‌ایستاند؛ مثل معرفی غول آخر.',
    available: ({ scene }) => (scene.sequences ?? []).length > 0,
    make: ({ scene }) => ({ type: 'sequence', name: scene.sequences?.[0]?.id ?? '', op: 'start' }),
    fields: [
      { key: 'name', label: 'کدام دنباله', kind: 'sequence' },
      { key: 'op', label: 'چه کار', kind: 'choice', options: [{ value: 'start', label: 'شروع کن' }, { value: 'restart', label: 'از اول شروع کن' }, { value: 'stop', label: 'متوقف کن' }] },
    ],
  },
  sentence: (a) => `دنباله‌ی «${a.name || '؟'}» را ${a.op === 'stop' ? 'متوقف کن' : a.op === 'restart' ? 'از اول شروع کن' : 'شروع کن'}`,
  check: (a, { scene, say, hint }) => {
    if (!(scene.sequences ?? []).some((q) => q?.id === a.name)) say(`names sequence "${a.name}", which the scene does not have.${hint('sequence', a.name)} Fix: add {"id": "${a.name}", "steps": [...]} to the scene's "sequences", or name one of these.`);
  },
  run: (game, a, context) => {
    if (a.op === 'stop') return game.sequences.stop(a.name, 'stopped', 'the action sequence stopped it');
    if (a.op === 'restart') game.sequences.stop(a.name, 'stopped', 'the action sequence restarted it');
    game.sequences.start(a.name, context, null);
  },
});

export const tutorial = actionBlock({
  type: 'tutorial',
  still: true,
  editor: {
    title: 'آموزش: شروع، دوباره، رد کردن',
    short: 'یک «آموزش» صحنه را شروع می‌کند (اگر بازیکن قبلاً ندیده)، دوباره نشان می‌دهد، رد می‌کند یا فراموش می‌کند که دیده شده.',
    available: ({ scene }) => (scene.tutorials ?? []).length > 0,
    make: ({ scene }) => ({ type: 'tutorial', name: scene.tutorials?.[0]?.id ?? '', op: 'replay' }),
    fields: [
      { key: 'name', label: 'کدام آموزش', kind: 'tutorial' },
      { key: 'op', label: 'چه کار', kind: 'choice', options: [{ value: 'start', label: 'شروع کن (اگر ندیده)' }, { value: 'replay', label: 'دوباره نشان بده' }, { value: 'skip', label: 'رد کن' }, { value: 'forget', label: 'فراموش کن که دیده' }] },
    ],
  },
  sentence: (a) => `آموزش «${a.name || '؟'}» را ${({ start: 'شروع کن', replay: 'دوباره نشان بده', skip: 'رد کن', forget: 'فراموش کن' } as const)[a.op] ?? '؟'}`,
  check: (a, { project, scene, say, hint }) => {
    // Forgetting a tutorial of another scene is allowed: the device remembers tutorials by id across the game.
    if (a.op === 'forget' && project.scenes.some((s) => (s.tutorials ?? []).some((t) => t?.id === a.name))) return;
    if (!(scene.tutorials ?? []).some((t) => t?.id === a.name)) say(`names tutorial "${a.name}", which the scene does not have.${hint('tutorial', a.name)} Fix: add {"id": "${a.name}", "steps": [...]} to the scene's "tutorials", or name one of these.`);
  },
  run: (game, a) => game.tutorials.command(a.name, a.op),
});
