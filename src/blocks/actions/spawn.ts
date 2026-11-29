import type { Action } from '../../format/types';
import type { Context, Game } from '../../runtime/Game';
import { firstRef, hasPrefabs } from '../fields';
import { actionBlock } from '../types';

export const spawn = actionBlock({
  type: 'spawn',
  editor: {
    title: 'ساختن یک شیء',
    short: 'یکی از «چیزهایی که حین بازی ساخته می‌شوند» را روی یک شیء می‌سازد؛ مثل شلیک تیر.',
    available: hasPrefabs,
    make: (ctx) => ({ type: 'spawn', prefab: ctx.scene.prefabs[0].id, at: firstRef(ctx) }),
    fields: [
      { key: 'prefab', label: 'چه چیزی', kind: 'prefab' },
      { key: 'at', label: 'کجا', kind: 'place' },
      { key: 'limit', label: 'حداکثر چند تا از آن با هم', hint: 'اگر این‌قدر از آن در صحنه باشد، قدیمی‌ترینش برداشته می‌شود تا جا برای تازه باز شود؛ مثل الماس‌هایی که برداشته نشده‌اند. صفر یعنی بی‌حد.', kind: 'number', fallback: 0, advanced: true },
      { key: 'count', label: 'چند تا', hint: 'هر کدام جدا، روی همان جا (یا جاهای دیگرِ یک گروه، اگر «یکی به تصادف» باشد).', kind: 'number', amount: true, fallback: 1, advanced: true },
      { key: 'ahead', label: 'جلوی آن، به طرفی که نگاه می‌کند', hint: 'برای ضربه‌ی شمشیر یا شلیک: به‌جای وسط شیء، درست جلویش ساخته می‌شود و به همان طرف نگاه می‌کند.', kind: 'bool', fallback: false, advanced: true, showIf: (v) => v.at !== 'tap' },
    ],
  },
  sentence: (a, { scene, who }) => `یک «${scene.prefabs.find((p) => p.id === a.prefab)?.name ?? '؟'}» روی ${who(a.at)} بساز`,
  check: (a, { checkRef, hasPrefab, say, hint }) => {
    checkRef(a.at);
    if (!hasPrefab(a.prefab)) say(`creates missing prefab "${a.prefab}".${hint('prefab', a.prefab)} Fix: add an object with that id to the scene's "prefabs" (not its "objects"), or use one of these.`);
  },
  run: (game, action, context) => {
    // How many (gap 2): each made on its own, so "one at random" of a group picks again for each.
    const count = action.count === undefined ? 1 : Math.max(0, Math.min(500, Math.round(game.amount(action.count, context))));
    for (let i = 0; i < count; i++) spawnOne(game, action, context);
  },
});

function spawnOne(game: Game, action: Action & { type: 'spawn' }, context: Context): void {
    const prefab = game.scene.prefabs.find((p) => p.id === action.prefab)!;
    // At most so many at once: the oldest goes to make room.
    if (action.limit && action.limit > 0) {
      const made = game.entities.filter((e) => e.alive && e.spawned && e.def.id === prefab.id);
      for (const old of made.slice(0, Math.max(0, made.length - action.limit + 1))) old.alive = false;
    }
    if (action.at === 'offscreen') {
      // Just outside what the camera sees, anywhere around it (gap 10): a point on a ring a little bigger than the view.
      const view = game.viewRect();
      const gap = 30;
      const [w, h] = [view.width + 2 * gap + prefab.width, view.height + 2 * gap + prefab.height];
      let along = Math.random() * 2 * (w + h);
      const [left, top] = [view.x - gap - prefab.width / 2, view.y - gap - prefab.height / 2];
      let [x, y] = [left, top];
      if (along < w) x += along;
      else if ((along -= w) < h) [x, y] = [left + w, top + along];
      else if ((along -= h) < w) [x, y] = [left + w - along, top + h];
      else [x, y] = [left, top + h - (along - w)];
      const entity = game.createEntity(prefab, x - prefab.width / 2, y - prefab.height / 2);
      entity.spawned = true;
      game.entities.push(entity);
      game.layerOf(entity).addChild(entity.view);
      return;
    }
    if (action.at === 'tap') {
      // Where the screen was last touched, in the space the new object lives in.
      if (!game.lastTap) return;
      const spot = game.inSpace(Boolean(prefab.fixed), game.lastTap);
      const entity = game.createEntity(prefab, spot.x - prefab.width / 2, spot.y - prefab.height / 2);
      entity.spawned = true;
      game.entities.push(entity);
      game.layerOf(entity).addChild(entity.view);
      return;
    }
    for (const at of game.targets(action.at, context)) {
      // Ahead is the way it faces; seen from above, walking up or down (or slantwise), it is that way:
      // a sword swung at a skeleton above the knight, not at the empty floor beside it.
      const way = action.ahead && at.went && at.went.y !== 0 ? at.went : null;
      const ahead = way
        ? { x: (way.x * (at.width + prefab.width)) / 2, y: (way.y * (at.height + prefab.height)) / 2 }
        : { x: action.ahead ? (at.facing * (at.width + prefab.width)) / 2 : 0, y: 0 };
      const entity = game.createEntity(prefab, at.x + (at.width - prefab.width) / 2 + ahead.x, at.y + (at.height - prefab.height) / 2 + ahead.y);
      entity.spawned = true;
      if (action.ahead) entity.facing = at.facing;
      // A picture drawn pointing right, turned to point that way (its mirror image when it faces left).
      if (way) entity.angle = at.facing < 0 ? Math.atan2(-way.y, -way.x) : Math.atan2(way.y, way.x);
      game.insertAbove(entity, at);
    }
  }
