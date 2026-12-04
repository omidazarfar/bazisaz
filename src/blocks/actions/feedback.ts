import { FEEDBACK_PROFILES, type FeedbackProfile } from '../../runtime/feedback';
import { firstRef, slider } from '../fields';
import { actionBlock } from '../types';

/**
 * One block for a moment of play (milestone "Good by default", 2026-12-04): sound, particles, shake, flash, camera
 * punch, hit-stop and vibration together, in proportion, under the game's feedback profile. Replaces hand-tuning five
 * effect blocks; the same moment on the same object is answered once even if two rules ask.
 */
export const feedback = actionBlock({
  type: 'feedback',
  still: true,
  editor: {
    title: 'حس لحظه (همه‌ی جلوه‌ها با هم)',
    about: 'صدا، جرقه، لرزش، برق و مکث کوتاه، با هم و به اندازه، برای یک لحظه‌ی بازی: گرفتن سکه، ضربه، باز کردن در، برد. شدتش از «حس بازی» در برگه‌ی بازی می‌آید.',
    make: (ctx) => ({ type: 'feedback', event: 'collect', target: firstRef(ctx) }),
    fields: [
      { key: 'event', label: 'چه لحظه‌ای', kind: 'choice', options: [
        { value: 'collect', label: 'گرفتن چیزی' },
        { value: 'interact', label: 'کار کردن با چیزی (در، اهرم)' },
        { value: 'hit', label: 'خوردن ضربه به دشمن یا چیزی' },
        { value: 'damage', label: 'آسیب دیدن قهرمان' },
        { value: 'destroy', label: 'نابود شدن چیزی' },
        { value: 'attack', label: 'ضربه زدن' },
        { value: 'death', label: 'مردن قهرمان' },
        { value: 'victory', label: 'بردن' },
        { value: 'jump', label: 'پریدن' },
        { value: 'land', label: 'فرود آمدن' },
        { value: 'dash', label: 'خیز برداشتن' },
      ] },
      { key: 'target', label: 'روی کدام شیء', kind: 'target' },
      { ...slider('strength', 'شدت', 0.25, 2, 0.25, '۱ یعنی همان که حس بازی می‌گوید.'), fallback: 1, advanced: true },
      { key: 'color', label: 'رنگ جرقه‌ها', kind: 'color', fallback: '', advanced: true },
    ],
  },
  sentence: (a, { who }) => `برای ${who(a.target)} حس لحظه را نشان بده`,
  run: (game, action, context) => {
    const meta = game.project.meta;
    const profile = ((FEEDBACK_PROFILES as readonly string[]).includes(meta.feedback ?? '') ? meta.feedback : 'responsive') as FeedbackProfile;
    const targets = game.targets(action.target, context);
    // Nothing there any more (a coin already taken): the moment is still answered, without particles.
    if (!targets.length) game.feel(action.event, null, action.strength ?? 1, profile, action.color || undefined);
    for (const e of targets) game.feel(action.event, e, action.strength ?? 1, profile, action.color || undefined);
  },
});
