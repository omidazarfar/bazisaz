import { amountText } from '../say';
import { firstRef, slider } from '../fields';
import { actionBlock } from '../types';
import type { Entity, Game } from '../../runtime/Game';

/** How far along its road a walker is: markers reached, plus the share of the way to the next one. */
function routeProgress(game: Game, e: Entity): number {
  const b = e.def.behaviors?.find((x) => x.type === 'route');
  const marks = b && b.type === 'route' ? game.marks.get(b.tag) : undefined;
  if (!marks?.length) return e.routeAt;
  const at = Math.min(e.routeAt, marks.length - 1), next = marks[at], prev = marks[Math.max(0, at - 1)];
  const gap = Math.hypot(next.x - prev.x, next.y - prev.y) || 1;
  return at - Math.min(1, Math.hypot(next.x - e.x - next.width / 2 + e.width / 2, next.y - e.y - next.height / 2 + e.height / 2) / gap);
}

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
      { key: 'range', label: 'برد (اختیاری)', kind: 'number', amount: true, advanced: true, showIf: (v) => v.pattern === 'aimed' },
      { key: 'aimAt', label: 'کدام هدف', kind: 'choice', fallback: 'nearest', advanced: true, showIf: (v) => v.pattern === 'aimed', options: [
        { value: 'nearest', label: 'نزدیک‌ترین' },
        { value: 'first', label: 'جلوترین در مسیر' },
        { value: 'last', label: 'عقب‌ترین در مسیر' },
      ] },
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
        let target: Entity | null | undefined;
        if (action.range === undefined && (action.aimAt ?? 'nearest') === 'nearest') target = game.nearest(from, action.aimTag);
        else {
          // A tower: only what is in range (centre to centre), and of those the nearest, or the first or last on its road.
          const range = action.range === undefined ? Infinity : game.amount(action.range, { ...context, self: from });
          const near = (e: Entity) => Math.hypot(e.x + e.width / 2 - cx, e.y + e.height / 2 - cy);
          const inRange = game.tagged(action.aimTag).filter((e) => e !== from && e.alive && e.visible && near(e) <= range);
          const along = (e: Entity) => (e.def.behaviors ?? []).some((b) => b.type === 'route') ? routeProgress(game, e) : -Infinity;
          const score = action.aimAt === 'first' ? (e: Entity) => along(e) * 1e6 - near(e) : action.aimAt === 'last' ? (e: Entity) => -along(e) * 1e6 - near(e) : (e: Entity) => -near(e);
          target = inRange.sort((a, b) => score(b) - score(a))[0];
          if (!target) continue;
        }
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
