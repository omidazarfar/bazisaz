import { slider } from '../fields';
import { behaviorBlock } from '../types';

/** Keys a player can use things with (KeyboardEvent codes); the default is E, and Enter too. */
const KEYS = [
  { value: '', label: 'E یا Enter' },
  { value: 'KeyF', label: 'F' },
  { value: 'KeyX', label: 'X' },
  { value: 'ArrowUp', label: 'جهت بالا' },
  { value: 'Space', label: 'فاصله' },
];

/**
 * A door, lever, chest, sign or person the player uses when close (milestone "Good by default", 2026-12-04). The
 * nearest one in reach shows a prompt; its key, a tap on the prompt or on it fires the `interact` trigger. The
 * proximity, the prompt and the input are worked out by the core (Game.stepInteractions) so only one shows at a time.
 */
export const interactable = behaviorBlock({
  type: 'interactable',
  editor: {
    title: 'قابل استفاده از نزدیک (در، اهرم، صندوق)',
    about: 'وقتی قهرمان نزدیکش می‌شود، یک راهنمای کوچک بالایش ظاهر می‌شود (مثلاً «E Open»). با دکمه‌ی E، یا زدن روی راهنما یا خودش روی گوشی، قانون «وقتی از چیزی استفاده می‌شود» اجرا می‌شود.',
    make: () => ({ type: 'interactable', prompt: 'Open', distance: 140, by: 'player' }),
    fields: [
      { key: 'prompt', label: 'نوشته‌ی راهنما (انگلیسی)', hint: 'یک کلمه: Open، Pull، Talk، Read.', kind: 'text' },
      slider('distance', 'از چه فاصله‌ای', 40, 400, 10, 'از وسط قهرمان تا وسط این شیء، به پیکسل.', 'پیکسل'),
      { key: 'by', label: 'چه کسی می‌تواند (گروه)', kind: 'tag' },
      { key: 'key', label: 'دکمه‌ی صفحه‌کلید', kind: 'choice', options: KEYS, fallback: '', advanced: true },
      { key: 'once', label: 'فقط یک بار', kind: 'bool', fallback: false, advanced: true },
    ],
  },
  sentence: (b) => `از نزدیک قابل استفاده است («${b.prompt}»)`,
});
