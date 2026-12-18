import { group } from '../say';
import { behaviorBlock } from '../types';

/**
 * A sign beside the hero that shows the way to something far away (a shrine to guard, a totem to break): it stays
 * `distance` from the nearest object of `fromTag`, on the line towards the nearest object of `toTag`, and is hidden
 * while that one is within `hideWithin` (when the player can see it anyway) or when there is none.
 */
export const signpost = behaviorBlock({
  type: 'signpost',
  editor: {
    title: 'نشانه‌ی راه',
    about: 'کنار بازیکن، در جهت نزدیک‌ترین شیء یک گروه می‌ماند تا راهِ آن را نشان دهد؛ وقتی آن نزدیک است پنهان می‌شود.',
    make: () => ({ type: 'signpost', fromTag: 'player', toTag: '', distance: 230, hideWithin: 520 }),
    fields: [
      { key: 'fromTag', label: 'کنار کدام گروه', kind: 'tag' },
      { key: 'toTag', label: 'راهِ کدام گروه را نشان دهد', kind: 'tag' },
      { key: 'distance', label: 'فاصله از آن', kind: 'number' },
      { key: 'hideWithin', label: 'وقتی این‌قدر نزدیک است پنهان شود', kind: 'number' },
      { key: 'turn', label: 'به آن طرف بچرخد', hint: 'برای تصویر فلشی که به راست نگاه می‌کند.', kind: 'bool', fallback: false, advanced: true },
    ],
  },
  sentence: (b) => `کنار ${group(b.fromTag)} راهِ ${group(b.toTag)} را نشان می‌دهد`,
  step: (game, e, b, frame) => {
    const from = game.tagged(b.fromTag).find((x) => x.alive && x !== e);
    const to = from && game.nearest(from, b.toTag);
    if (!from || !to) {
      e.visible = false;
      return;
    }
    const [fx, fy] = [from.x + from.width / 2, from.y + from.height / 2];
    const [dx, dy] = [to.x + to.width / 2 - fx, to.y + to.height / 2 - fy];
    const length = Math.hypot(dx, dy) || 1;
    e.x = fx + (dx / length) * b.distance - e.width / 2;
    e.y = fy + (dy / length) * b.distance - e.height / 2;
    if (b.turn) e.angle = Math.atan2(dy, dx);
    e.visible = length > b.hideWithin;
    frame.attached = true;
  },
});
