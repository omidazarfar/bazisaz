import type { Action } from '../../format/types';
import type { Context, Entity, Game } from '../../runtime/Game';
import { hasSpawnRules, placeSpawn, pointIn } from '../../runtime/encounter';
import { firstRef, hasPrefabs } from '../fields';
import { SPAWN_RULE_FIELDS, checkSpawnRules } from '../spawnRules';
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
      { key: 'ahead', label: 'جلوی آن، به طرفی که نگاه می‌کند', hint: 'برای ضربه‌ی شمشیر یا شلیک: به‌جای وسط شیء، درست جلویش ساخته می‌شود و به همان طرف نگاه می‌کند.', kind: 'bool', fallback: false, advanced: true, showIf: (v) => v.at !== 'tap' && v.at !== 'inView' && v.at !== 'inScene' && v.at !== 'offscreen' },
      { key: 'margin', label: 'فاصله از لبه‌ها', hint: 'وقتی «یک جای تصادفی در صفحه/صحنه» است: این‌قدر پیکسل دور از لبه‌ها.', kind: 'number', fallback: 0, advanced: true, showIf: (v) => v.at === 'inView' || v.at === 'inScene' },
      ...SPAWN_RULE_FIELDS,
    ],
  },
  sentence: (a, { scene, who }) => `یک «${scene.prefabs.find((p) => p.id === a.prefab)?.name ?? '؟'}» روی ${who(a.at)} بساز`,
  check: (a, { checkRef, hasPrefab, say, hint }) => {
    checkRef(a.at);
    checkSpawnRules(a, `spawn of "${a.prefab}"`, say);
    if (a.margin !== undefined && !(Number.isFinite(a.margin) && a.margin >= 0)) say(`spawn of "${a.prefab}": "margin" must be 0 or more px (now ${JSON.stringify(a.margin)}).`);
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
    // With spawning rules, or a place inside the view or the scene, the new path (milestone 2, B1). Without them,
    // exactly the code below, untouched, so old games spawn as they always did.
    if (hasSpawnRules(action) || action.at === 'inView' || action.at === 'inScene') return spawnWithRules(game, action, context);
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
      let along = game.random() * 2 * (w + h);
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

/** A spot `scatter` px around a point, at random (no scatter: the point itself). */
const around = (random: () => number, x: number, y: number, scatter: number) => (scatter > 0 ? { x: x + (random() * 2 - 1) * scatter, y: y + (random() * 2 - 1) * scatter } : { x, y });

/** Spawning that follows the rules (B1): every place tried is checked, and nothing is made where none passes. */
function spawnWithRules(game: Game, action: Action & { type: 'spawn' }, context: Context): void {
  const prefab = game.scene.prefabs.find((p) => p.id === action.prefab)!;
  const [w, h] = [prefab.width, prefab.height];
  const scatter = Math.max(0, action.scatter ?? 0);
  if (action.limit && action.limit > 0) {
    const made = game.entities.filter((e) => e.alive && e.spawned && e.def.id === prefab.id);
    for (const old of made.slice(0, Math.max(0, made.length - action.limit + 1))) old.alive = false;
  }
  const world = game.spawnWorld();
  const make = (p: { x: number; y: number }, above: Entity | null) => {
    const entity = game.createEntity(prefab, p.x, p.y);
    entity.spawned = true;
    if (above) game.insertAbove(entity, above);
    else {
      game.entities.push(entity);
      game.layerOf(entity).addChild(entity.view);
    }
    return entity;
  };
  const at = action.at;
  if (at === 'inView' || at === 'inScene') {
    const area = at === 'inView' ? game.viewRect() : { x: 0, y: 0, width: game.scene.width, height: game.scene.height };
    const p = placeSpawn(world, w, h, prefab.tags, prefab.id, action, () => pointIn(area, w, h, Math.max(0, action.margin ?? 0), () => game.random()));
    if (p) make(p, null);
    return;
  }
  if (at === 'offscreen') {
    const p = placeSpawn(world, w, h, prefab.tags, prefab.id, action, () => {
      const view = game.viewRect();
      const gap = 30;
      const [rw, rh] = [view.width + 2 * gap + w, view.height + 2 * gap + h];
      let along = game.random() * 2 * (rw + rh);
      const [left, top] = [view.x - gap - w / 2, view.y - gap - h / 2];
      let [x, y] = [left, top];
      if (along < rw) x += along;
      else if ((along -= rw) < rh) [x, y] = [left + rw, top + along];
      else if ((along -= rh) < rw) [x, y] = [left + rw - along, top + rh];
      else [x, y] = [left, top + rh - (along - rw)];
      return { x: x - w / 2, y: y - h / 2 };
    });
    if (p) make(p, null);
    return;
  }
  if (at === 'tap') {
    if (!game.lastTap) return;
    const spot = game.inSpace(Boolean(prefab.fixed), game.lastTap);
    const p = placeSpawn(world, w, h, prefab.tags, prefab.id, action, () => around(() => game.random(), spot.x - w / 2, spot.y - h / 2, scatter));
    if (p) make(p, null);
    return;
  }
  for (const target of game.targets(at, context)) {
    const way = action.ahead && target.went && target.went.y !== 0 ? target.went : null;
    const ahead = way ? { x: (way.x * (target.width + w)) / 2, y: (way.y * (target.height + h)) / 2 } : { x: action.ahead ? (target.facing * (target.width + w)) / 2 : 0, y: 0 };
    const [x, y] = [target.x + (target.width - w) / 2 + ahead.x, target.y + (target.height - h) / 2 + ahead.y];
    const p = placeSpawn(world, w, h, prefab.tags, prefab.id, action, () => around(() => game.random(), x, y, scatter));
    if (!p) continue;
    const entity = make(p, target);
    if (action.ahead) entity.facing = target.facing;
    if (way) entity.angle = target.facing < 0 ? Math.atan2(-way.y, -way.x) : Math.atan2(way.y, way.x);
  }
}
