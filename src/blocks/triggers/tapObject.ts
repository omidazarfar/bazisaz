import type { Context } from '../../runtime/Game';
import { TAP_GRACE } from '../../runtime/constants';
import { firstRef } from '../fields';
import { describeRef } from '../say';
import { triggerBlock } from '../types';

export const tapObject = triggerBlock({
  type: 'tapObject',
  editor: {
    title: 'روی یک شیء زده می‌شود',
    short: 'هر بار که بازیکن روی یک شیء مشخص بزند؛ مثل دکمه.',
    make: (ctx) => ({ type: 'tapObject', target: firstRef(ctx) }),
    fields: [
      { key: 'target', label: 'کدام شیء', kind: 'ref' },
      { key: 'assist', label: 'کمک انتخاب نزدیک (پیکسل واقعی صفحه)', kind: 'number', advanced: true, hint: '۰ تا ۱۲۸؛ فقط وقتی روی هدفی نزده‌اید. برخورد فیزیکی را تغییر نمی‌دهد.' },
      { key: 'key', label: 'دکمه‌ی صفحه‌کلید هم همین کار را بکند', hint: 'مثلاً P برای مکث یا Escape. روی کامپیوتر بازیکن مجبور نیست با موس بزند.', kind: 'choice', fallback: '', advanced: true, options: [
        { value: '', label: 'هیچ' }, { value: 'Escape', label: 'Escape' }, { value: 'KeyP', label: 'P' }, { value: 'Enter', label: 'Enter' },
        { value: 'Space', label: 'فاصله' }, { value: 'KeyE', label: 'E' }, { value: 'KeyR', label: 'R' }, { value: 'KeyM', label: 'M' },
        { value: 'Digit1', label: '1' }, { value: 'Digit2', label: '2' }, { value: 'Digit3', label: '3' },
        // Arrows and WASD (gap 4 of the Stone Temple trial): on-screen arrow buttons of a grid game work from the keyboard.
        { value: 'ArrowUp', label: '↑' }, { value: 'ArrowDown', label: '↓' }, { value: 'ArrowLeft', label: '←' }, { value: 'ArrowRight', label: '→' },
        { value: 'KeyW', label: 'W' }, { value: 'KeyA', label: 'A' }, { value: 'KeyS', label: 'S' }, { value: 'KeyD', label: 'D' }, { value: 'KeyZ', label: 'Z' }, { value: 'KeyU', label: 'U' },
      ] },
    ],
  },
  sentence: (w, { scene }) => `وقتی روی ${describeRef(scene, w.target)} زده می‌شود`,
  subjects: () => ({ first: 'همان که رویش زده شد' }),
  check: (w, { checkRef, say }) => {
    if (!w.target || typeof w.target !== 'object') say('tapObject.target must be a Ref object. Fix: {"by":"id","id":"button"}.');
    else checkRef(w.target);
    if (w.assist !== undefined && (!Number.isFinite(w.assist) || w.assist < 0 || w.assist > 128)) say('tapObject.assist must be a finite CSS-pixel radius from0 to128. Fix: use32.');
    if (w.assist && w.target?.by === 'tag' && w.target.pick === 'random') say('tapObject.assist cannot use a random reference. Fix: remove target.pick for stable nearest selection.');
  },
  fired: (game, w) => {
    if (game.age <= TAP_GRACE) return [];
    const hits: Context[] = [];
    for (const tap of game.taps) {
      const first = game.pickTap(w.target, tap, w.assist);
      if (first) {
        hits.push({ first, pointer: tap.pointer });
        // A tapped button gives a little under the finger, so a tap is felt to have landed.
        if (!game.tweens.some((t) => t.entity === first && t.kind === 'press')) {
          game.tweens.push({ entity: first, kind: 'press', elapsed: 0, seconds: 0.16, from: { x: 0, y: 0 }, to: { x: 0, y: 0 } });
        }
      }
    }
    // The keyboard key that does the same as tapping it: the first visible one of the target, once per press.
    if (w.key && game.pressed.has(w.key) && !hits.length) {
      const first = game.matching(w.target).find((e) => e.visible && e.tappable);
      if (first) hits.push({ first });
    }
    return hits;
  },
});
