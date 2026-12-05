import { setMusicIntensity } from '../../runtime/sound';
import { fa } from '../fields';
import { actionBlock } from '../types';

/** Adaptive music (2026-12-04): the music grows with the action and calms down after it, without starting again. */
export const musicIntensity = actionBlock({
  type: 'musicIntensity',
  still: true,
  editor: {
    title: 'شدت موسیقی',
    about: 'موسیقی را بدون اینکه از اول شروع شود آرام‌تر یا پرشورتر می‌کند: در موسیقی‌های آماده، باس و آکوردها همیشه هست، طبل از ۳۴ و ملودی از ۶۷ می‌آید. برای موسیقی خودت، کم یعنی صدای خفه‌تر. می‌تواند فرمول باشد، مثل «wave * 20».',
    make: () => ({ type: 'musicIntensity', level: 100, seconds: 1 }),
    fields: [
      { key: 'level', label: 'شدت (۰ تا ۱۰۰)', kind: 'amount' },
      { key: 'seconds', kind: 'slider', label: 'در چند ثانیه', min: 0, max: 8, step: 0.1, fallback: 1, advanced: true },
    ],
  },
  sentence: (a) => `شدت موسیقی را ${typeof a.level === 'number' ? fa(a.level) : 'به اندازه‌ی فرمول'} کن`,
  check: (a, { say }) => {
    if (typeof a.level === 'number' && !(a.level >= 0 && a.level <= 100)) say('needs "level" between 0 and 100. Fix: e.g. "level": 40 for calm, 100 for the whole piece, or a formula.');
    if (a.seconds !== undefined && !(Number.isFinite(a.seconds) && a.seconds >= 0 && a.seconds <= 30)) say('needs "seconds" between 0 and 30. Fix: e.g. "seconds": 1.');
  },
  run: (game, action, context) => {
    const level = game.amount(action.level, context);
    if (Number.isFinite(level)) setMusicIntensity(level, action.seconds ?? 1);
  },
});
