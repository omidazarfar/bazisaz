import { amountText } from '../say';
import { firstRef, slider } from '../fields';
import { actionBlock } from '../types';

export const shoot = actionBlock({
  type: 'shoot',
  editor: {
    title: 'شلیک با الگو',
    about: 'از یک شیء چند نمونه از یک شیء ساختنی را با سرعت پرتاب می‌کند: یکی، بادبزنی، حلقه‌ای دور تا دور، یا رو به نزدیک‌ترین هدف. برای اسلحه و حمله‌ی غول آخر. عکس تیر رو به بالا باشد.',
    make: (ctx) => ({ type: 'shoot', from: firstRef(ctx), prefab: '', pattern: 'spread', count: 3, direction: -90, spread: 40, speed: 700, aimTag: '' }),
    fields: [
      { key: 'from', label: 'از کدام شیء', kind: 'target' },
      { key: 'prefab', label: 'چه چیزی', kind: 'prefab' },
      { key: 'pattern', label: 'الگو', kind: 'choice', options: [
        { value: 'single', label: 'یکی' },
        { value: 'spread', label: 'بادبزنی' },
        { value: 'ring', label: 'حلقه، دور تا دور' },
        { value: 'aimed', label: 'رو به نزدیک‌ترین هدف' },
      ] },
      { ...slider('count', 'چند تا', 1, 24, 1), amount: true, showIf: (v) => v.pattern !== 'single' },
      { ...slider('direction', 'به کدام طرف', -180, 180, 5, '۹۰- یعنی بالا، ۹۰ پایین، صفر راست.', 'درجه'), amount: true, showIf: (v) => v.pattern !== 'aimed' },
      { ...slider('spread', 'باز شدن بادبزن', 5, 180, 5, undefined, 'درجه'), amount: true, showIf: (v) => v.pattern === 'spread' || v.pattern === 'aimed' },
      { ...slider('speed', 'سرعت', 100, 2000, 20, undefined, 'پیکسل در ثانیه'), amount: true },
      { key: 'aimTag', label: 'هدف از این گروه', kind: 'tag', fallback: '', showIf: (v) => v.pattern === 'aimed' },
    ],
  },
  sentence: (a, { who }) => `از ${who(a.from)} ${{ single: 'یک تیر', spread: `${amountText(a.count, who)} تیر بادبزنی`, ring: `${amountText(a.count, who)} تیر دور تا دور`, aimed: `${amountText(a.count, who)} تیر رو به هدف` }[a.pattern]} شلیک کن`,
  run: (game, action, context) => {
    const prefab = game.scene.prefabs.find((p) => p.id === action.prefab);
    if (!prefab) return;
    const [direction, spread, speed] = [game.amount(action.direction, context), game.amount(action.spread, context), game.amount(action.speed, context)];
    for (const from of game.targets(action.from, context)) {
      const cx = from.x + from.width / 2;
      const cy = from.y + from.height / 2;
      const count = Math.max(1, Math.round(game.amount(action.count, context)));
      let base = (direction * Math.PI) / 180;
      if (action.pattern === 'aimed') {
        const target = game.nearest(from, action.aimTag);
        if (target) base = Math.atan2(target.y + target.height / 2 - cy, target.x + target.width / 2 - cx);
      }
      const angles = action.pattern === 'single' || count === 1 ? [base]
        : action.pattern === 'ring' ? Array.from({ length: count }, (_, i) => base + (i * 2 * Math.PI) / count)
        : Array.from({ length: count }, (_, i) => base + ((i / (count - 1) - 0.5) * spread * Math.PI) / 180);
      for (const a of angles) {
        const shot = game.createEntity(prefab, cx - prefab.width / 2, cy - prefab.height / 2);
        shot.spawned = true;
        shot.vx = Math.cos(a) * speed;
        shot.vy = Math.sin(a) * speed;
        shot.angle = a + Math.PI / 2;
        game.insertAbove(shot, from);
      }
    }
  },
});
