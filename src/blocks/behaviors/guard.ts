import type { Entity, Point } from '../../runtime/Game';
import { fa, slider } from '../fields';
import { group } from '../say';
import { behaviorBlock } from '../types';

declare module '../../format/types' {
  interface MoreBehaviors {
    /**
     * A guard's mind, whole (2026-11-30, asked for by an agent making a ninja game): it patrols, looks out in a cone
     * that walls cut short, grows suspicious of what it half sees, hunts what it is sure of, searches where it last
     * saw it, and goes back to its post. The cone is drawn on the ground, its colour telling its mood.
     * - `targetTag`: whom it looks for (the player's group); `wallTag`: what it cannot see through or walk through.
     * - `range` and `angle`: how far, and how wide (degrees), it sees; very near, it senses all round.
     * - `patrol`: "x" or "y" back and forth `distance` (each way) at `speed`, or "still" looking at `look` (degrees,
     *   0 right, 90 down), turning its head to and fro when `turns`.
     * - `notice`: seconds of being seen before it is sure (less when near); `chaseSpeed` (0: a lookout that never moves,
     *   only keeps its eye on them), `searchSeconds`.
     * - `alertMessage` (sent once as it becomes sure, with the guard as "first" and the player as "second"),
     *   `lostMessage` (sent as it gives up), `callRadius` (guards this near become sure with it).
     * - `angle` 360: it sees all round (a lamp that lights a room: stand in its light and it sees you).
     * - A takedown (2026-12-01, the owner: "like Assassin's Creed"): `takedownTag` names a button. While the player is
     *   within `takedownReach` of a guard that has not seen them (not hunting, and the player not in its cone), the
     *   buttons of that group are shown (and hidden otherwise) and a mark is drawn on the guard; a tap grabs it: the
     *   player is put at its back, time slows, and after a moment the guard falls. `takedownMessage` is sent as it is
     *   grabbed, with the guard as "first" and the player as "second" (for points, a sound).
     *   (2026-12-01, "longer, and then something clear"): it is held a moment, struggling, the ground darkens and the
     *   view closes in; then a slash (drawn across it, with a sound and a frozen instant) and it topples and fades.
     *   The message is sent at the slash.
     * - `hideTag`: things that hide the player from it (tall grass, a smoke cloud): it cannot see into or through them.
     *   One that has seen the player can be taken down too while the player is hidden.
     * - `noiseTag` and `hearing`: an object of that group appearing within `hearing` of it (a thrown stone, a
     *   whistle) is heard: unless hunting, it goes to look (mood "investigate"), searches there, then goes back.
     */
    /**
     * @example
     * {"type":"guard","targetTag":"player","wallTag":"wall","range":360,"angle":70,"patrol":"x","distance":200,"speed":110,"notice":0.6,"chaseSpeed":260,"searchSeconds":3,"alertMessage":"spotted"}
     */
    guard: {
      type: 'guard';
      targetTag: string;
      wallTag?: string;
      range: number;
      angle: number;
      patrol: 'still' | 'x' | 'y';
      distance?: number;
      speed: number;
      look?: number;
      turns?: boolean;
      notice: number;
      chaseSpeed: number;
      searchSeconds: number;
      alertMessage?: string;
      lostMessage?: string;
      callRadius?: number;
      showCone?: boolean;
      takedownTag?: string;
      takedownReach?: number;
      takedownMessage?: string;
      hideTag?: string;
      noiseTag?: string;
      hearing?: number;
    };
  }
}

type GuardBehavior = Extract<import('../../format/types').Behavior, { type: 'guard' }>;
export type GuardMood = 'patrol' | 'suspicious' | 'alert' | 'search' | 'return' | 'investigate' | 'down';

/** A guard's state of mind, kept on its object. */
export interface GuardMind {
  mood: GuardMood;
  /** 0 to 1: how sure it is that someone is there. */
  suspicion: number;
  /** Where it looks (radians). */
  facing: number;
  /** Which way it walks its patrol: 1 out, -1 back. */
  way: number;
  last: Point | null;
  searchLeft: number;
  path: Point[];
  pathIn: number;
  /** Where it was last frame, and how long it has hardly moved while hunting (a wall it cannot get round). */
  was: Point | null;
  stuck: number;
  /** The cone as drawn: the eye, then the points of its far edge. */
  cone: number[];
  /** The player could take it down now (the mark, the button). */
  ready: boolean;
  /** Taken down: seconds until it falls, and who holds it. */
  downLeft: number;
  holder: Entity | null;
  /** The slash across it as it is cut down (1 when fresh, fading to 0), and its angle. */
  slash: number;
  /** How dark the ground round a takedown is drawn (0 to 1). */
  veil: number;
  slashAngle: number;
  /** Noises already heard, so one stone is heard once. */
  heard: WeakSet<Entity>;
}

/** Within this share of its range it senses someone all round, cone or not. */
const CLOSE = 0.22;
/** Rays across the cone, to cut it short at walls: one every few degrees. */
const raysFor = (degrees: number) => Math.max(22, Math.ceil(degrees / 4));
/** A takedown, in seconds of game time: held (struggling), then the slash, then it topples and fades. */
const TAKEDOWN_SECONDS = 1.25;
const SLASH_AT = 0.55;
/** How long the slash stays drawn (real time is slower than this, the game being slowed). */
const SLASH_SECONDS = 0.4;
/** The game time of the last takedown in each game: one tap takes down one guard. */
const lastTakedown = new WeakMap<object, number>();

const centre = (e: Entity): Point => ({ x: e.x + e.width / 2, y: e.y + e.height / 2 });
/** The angle from a to b, between -π and π, as the shortest turn. */
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export const guard = behaviorBlock({
  type: 'guard',
  editor: {
    title: 'نگهبان',
    about: 'یک نگهبان کامل: گشت می‌زند، در مخروط دیدش نگاه می‌کند (دیوار جلوی دیدش را می‌گیرد)، اگر بازیکن را کمی ببیند مشکوک می‌شود، اگر مطمئن شود دنبالش می‌کند، جایی که آخرین بار دیدش را می‌گردد و بعد سر پستش برمی‌گردد. مخروط دیدش روی زمین کشیده می‌شود و رنگش حالش را نشان می‌دهد.',
    make: () => ({ type: 'guard', targetTag: '', wallTag: '', range: 360, angle: 70, patrol: 'x', distance: 200, speed: 110, notice: 0.6, chaseSpeed: 260, searchSeconds: 3, alertMessage: 'دیده شد', showCone: true }),
    fields: [
      { key: 'targetTag', label: 'دنبال این گروه بگردد', hint: 'گروه بازیکن.', kind: 'tag' },
      { key: 'wallTag', label: 'دیوارها', hint: 'از پشت این گروه نمی‌بیند و از آن رد نمی‌شود؛ دورش را می‌زند.', kind: 'tag', fallback: '' },
      slider('range', 'تا کجا می‌بیند', 60, 1200, 10, 'فاصله‌ی دید، به پیکسل.', 'پیکسل'),
      slider('angle', 'پهنای دید', 20, 360, 5, 'زاویه‌ی مخروط دید. ۳۶۰ یعنی همه طرف، مثل چراغی که اتاق را روشن می‌کند. خیلی نزدیک، از هر طرف کم‌کم حس می‌کند.', 'درجه'),
      { key: 'patrol', label: 'گشت', kind: 'choice', options: [
        { value: 'x', label: 'چپ و راست' },
        { value: 'y', label: 'بالا و پایین' },
        { value: 'still', label: 'سر جایش می‌ایستد' },
      ] },
      { ...slider('distance', 'مسافت گشت', 20, 1200, 10, 'از جایش تا هر طرف.'), fallback: 200, showIf: (v) => v.patrol !== 'still' },
      slider('speed', 'سرعت گشت', 20, 600, 10),
      { ...slider('look', 'به کدام طرف نگاه کند', 0, 350, 10, '۰ راست، ۹۰ پایین، ۱۸۰ چپ، ۲۷۰ بالا.', 'درجه'), fallback: 0, showIf: (v) => v.patrol === 'still' },
      { key: 'turns', label: 'سرش را به چپ و راست بچرخاند', kind: 'bool', fallback: false, showIf: (v) => v.patrol === 'still' },
      slider('notice', 'چقدر طول بکشد تا مطمئن شود', 0, 3, 0.1, 'ثانیه‌هایی که باید بازیکن را ببیند. نزدیک‌تر، زودتر.', 'ثانیه'),
      slider('chaseSpeed', 'سرعت تعقیب', 0, 900, 10, 'صفر یعنی از جایش تکان نمی‌خورد (مثل دیده‌بان یا دوربین): فقط نگاهش را رویت نگه می‌دارد و پیامش را می‌فرستد.'),
      slider('searchSeconds', 'چقدر بگردد', 0, 10, 0.5, 'بعد از گم کردن بازیکن، این‌قدر آن‌جا می‌گردد و بعد برمی‌گردد.', 'ثانیه'),
      { key: 'alertMessage', label: 'وقتی مطمئن شد، این پیام را بفرستد', hint: 'مثلاً «دیده شد»؛ یک قانون با «پیامی می‌رسد» بگوید چه شود (صدا، هشدار، باخت…).', kind: 'message', fallback: '' },
      { key: 'lostMessage', label: 'وقتی بی‌خیال شد، این پیام را بفرستد', kind: 'message', fallback: '', advanced: true },
      { ...slider('callRadius', 'نگهبان‌های نزدیک را خبر کند', 0, 1200, 20, 'نگهبان‌هایی که از این فاصله نزدیک‌ترند با او مطمئن می‌شوند. صفر یعنی نه.', 'پیکسل'), fallback: 0, advanced: true },
      { key: 'showCone', label: 'مخروط دید دیده شود', kind: 'bool', fallback: true, advanced: true },
      { key: 'takedownTag', label: 'دکمه‌ی از پشت گرفتن', hint: 'وقتی بازیکن بی‌صدا به نگهبانی که او را ندیده نزدیک شود، دکمه‌های این گروه پیدا می‌شوند. با زدنش بازیکن نگهبان را از پشت می‌گیرد و از پا درمی‌آورد (مثل بازی‌های اساسین). خالی یعنی نه.', kind: 'tag', fallback: '' },
      { ...slider('takedownReach', 'از چه فاصله‌ای بشود گرفت', 40, 300, 10, '', 'پیکسل'), fallback: 120, showIf: (v) => Boolean(v.takedownTag) },
      { key: 'takedownMessage', label: 'وقتی از پا درآمد، این پیام را بفرستد', hint: 'مثلاً برای امتیاز.', kind: 'message', fallback: '', showIf: (v) => Boolean(v.takedownTag) },
      { key: 'hideTag', label: 'جاهایی که بازیکن در آن پنهان است', hint: 'مثلاً علف بلند یا ابر دود: نگهبان داخلش یا از پشتش را نمی‌بیند.', kind: 'tag', fallback: '' },
      { key: 'noiseTag', label: 'صداهایی که می‌شنود', hint: 'اشیای این گروه (مثلاً سنگی که پرت می‌شود) وقتی نزدیکش پیدا شوند، نگهبان می‌رود ببیند چه بود.', kind: 'tag', fallback: '' },
      { ...slider('hearing', 'تا کجا می‌شنود', 50, 1500, 25, '', 'پیکسل'), fallback: 450, showIf: (v) => Boolean(v.noiseTag) },
    ],
  },
  sentence: (b) => `نگهبان: ${b.patrol === 'still' ? 'سر جایش می‌ایستد' : 'گشت می‌زند'} و دنبال ${group(b.targetTag)} می‌گردد، تا ${fa(b.range)} پیکسل${b.wallTag ? `، و از پشت ${group(b.wallTag)} نمی‌بیند` : ''}`,
  step: (game, e, b, frame) => stepGuard(game, e, b, frame.dt),
});

function mindOf(e: Entity, b: GuardBehavior): GuardMind {
  if (!e.guard) {
    const look = b.patrol === 'still' ? ((b.look ?? 0) * Math.PI) / 180 : b.patrol === 'y' ? Math.PI / 2 : 0;
    e.guard = { mood: 'patrol', suspicion: 0, facing: look, way: 1, last: null, searchLeft: 0, path: [], pathIn: 0, was: null, stuck: 0, cone: [], ready: false, downLeft: 0, holder: null, slash: 0, slashAngle: 0, veil: 0, heard: new WeakSet() };
  }
  return e.guard;
}

/** Walks toward a point (around the walls when there are any), at a speed; true when there. */
function walkTo(game: GuardGame, e: Entity, mind: GuardMind, goal: Point, speed: number, dt: number, walls: string): boolean {
  const me = centre(e);
  let aim = goal;
  if (walls && !game.bodyOf(e)?.gravity) {
    mind.pathIn -= dt;
    if (mind.pathIn <= 0) {
      mind.pathIn = 0.3;
      mind.path = game.findPath(e, goal, walls);
    }
    // Points already reached, or already passed on the way to the next, are dropped.
    const close = Math.max(3, speed * dt);
    while (mind.path.length) {
      const [p, q] = mind.path;
      if (Math.hypot(p.x - me.x, p.y - me.y) <= close) mind.path.shift();
      else if (q && Math.hypot(q.x - me.x, q.y - me.y) < Math.hypot(q.x - p.x, q.y - p.y)) mind.path.shift();
      else break;
    }
    aim = mind.path[0] ?? goal;
  }
  const dx = aim.x - me.x;
  const dy = aim.y - me.y;
  const d = Math.hypot(dx, dy);
  if (Math.hypot(goal.x - me.x, goal.y - me.y) <= Math.max(4, speed * dt)) {
    e.vx = 0;
    if (!game.bodyOf(e)?.gravity) e.vy = 0;
    return true;
  }
  const v = Math.min(speed, d / Math.max(dt, 1e-3));
  // Seen from the side (with weight), it walks; it does not fly up to what it hunts.
  if (game.bodyOf(e)?.gravity) {
    e.vx = Math.abs(dx) > 2 ? Math.sign(dx) * Math.min(speed, Math.abs(dx) / Math.max(dt, 1e-3)) : 0;
    mind.facing += turn(mind.facing, dx >= 0 ? 0 : Math.PI) * Math.min(1, dt * 8);
    return Math.abs(goal.x - me.x) <= Math.max(4, speed * dt);
  }
  e.vx = (dx / Math.max(d, 1e-6)) * v;
  e.vy = (dy / Math.max(d, 1e-6)) * v;
  mind.facing += turn(mind.facing, Math.atan2(dy, dx)) * Math.min(1, dt * 8);
  return false;
}

/** Stops where it is; true. */
function stand(game: GuardGame, e: Entity): boolean {
  e.vx = 0;
  if (!game.bodyOf(e)?.gravity) e.vy = 0;
  return true;
}

/** What of the game a guard needs (the engine's own helpers). */
type GuardGame = Parameters<NonNullable<Parameters<typeof behaviorBlock>[0]['step']>>[0];

function stepGuard(game: GuardGame, e: Entity, b: GuardBehavior, dt: number): void {
  const mind = mindOf(e, b);
  const walls = b.wallTag ?? '';
  const me = centre(e);
  if (mind.mood === 'down') {
    stepDown(game, e, b, mind, dt);
    return;
  }
  const half = ((b.angle ?? 70) * Math.PI) / 360;
  const target = b.targetTag ? game.nearest(e, b.targetTag) : undefined;

  // ── Looking: in range, in the cone (or very near), and no wall between ──
  let seen = false;
  let inCone = false;
  let distance = Infinity;
  if (target) {
    const at = centre(target);
    distance = Math.hypot(at.x - me.x, at.y - me.y);
    inCone = half >= Math.PI || Math.abs(turn(mind.facing, Math.atan2(at.y - me.y, at.x - me.x))) <= half;
    if (distance <= b.range && (inCone || distance <= b.range * CLOSE)) seen = (!walls || !game.blocksView(me, at, walls, e, target)) && (!b.hideTag || !game.blocksView(me, at, b.hideTag, e, target));
    if (seen) mind.last = { x: at.x, y: at.y };
  }

  // ── Growing sure, or doubting ──
  if (seen) {
    // Sensed only (near, but behind it): it grows sure three times slower, so one can creep up on it.
    const nearer = (1 + 2 * (1 - distance / b.range)) / (inCone ? 1 : 3);
    mind.suspicion = b.notice <= 0 ? 1 : Math.min(1, mind.suspicion + (dt / b.notice) * nearer);
  } else mind.suspicion = Math.max(0, mind.suspicion - dt * (mind.mood === 'alert' ? 0 : 0.5));

  const sure = (why: 'saw' | 'called') => {
    if (mind.mood === 'alert') return;
    mind.mood = 'alert';
    mind.suspicion = 1;
    game.floatText(e, '!', '#ff5a6e', 54);
    if (b.alertMessage) game.outbox.push({ name: b.alertMessage, context: { first: e, second: target } });
    // Others near are told, and become sure with it.
    if (why === 'saw' && b.callRadius) {
      for (const o of game.entities) {
        if (o === e || !o.alive || !o.guard || o.guard.mood === 'alert') continue;
        const other = o.def.behaviors.find((x): x is GuardBehavior => x.type === 'guard');
        if (!other || Math.hypot(centre(o).x - me.x, centre(o).y - me.y) > b.callRadius) continue;
        o.guard.last = mind.last;
        o.guard.mood = 'alert';
        o.guard.suspicion = 1;
        game.floatText(o, '!', '#ff5a6e', 54);
      }
    }
  };

  // ── Hearing: a noise near (a stone, a whistle) is gone to and looked into, unless it is hunting ──
  if (b.noiseTag && mind.mood !== 'alert' && mind.mood !== 'suspicious') {
    const hearing = b.hearing ?? 450;
    for (const n of game.tagged(b.noiseTag)) {
      if (!n.alive || mind.heard.has(n)) continue;
      const at = centre(n);
      if (Math.hypot(at.x - me.x, at.y - me.y) > hearing) continue;
      mind.heard.add(n);
      mind.last = at;
      mind.path = [];
      mind.pathIn = 0;
      if (mind.mood !== 'investigate') game.floatText(e, '?', '#ffd166', 46);
      mind.mood = 'investigate';
    }
  }

  switch (mind.mood) {
    case 'investigate': {
      if (seen) {
        mind.mood = 'suspicious';
        e.vx = 0;
        if (!game.bodyOf(e)?.gravity) e.vy = 0;
        break;
      }
      // Gone to look; there it looks about, as when it searches.
      const goal = mind.last ?? { x: e.homeX + e.width / 2, y: e.homeY + e.height / 2 };
      const moved = mind.was ? Math.hypot(me.x - mind.was.x, me.y - mind.was.y) : Infinity;
      mind.stuck = moved < b.speed * dt * 0.25 ? mind.stuck + dt : 0;
      if (walkTo(game, e, mind, goal, b.speed * 1.3, dt, walls) || mind.stuck > 0.8) {
        mind.stuck = 0;
        mind.mood = 'search';
        mind.searchLeft = Math.max(1.5, b.searchSeconds);
      }
      break;
    }
    case 'patrol':
    case 'return': {
      if (seen) {
        mind.mood = 'suspicious';
        game.floatText(e, '?', '#ffd166', 46);
        e.vx = 0;
        if (!game.bodyOf(e)?.gravity) e.vy = 0;
        break;
      }
      if (mind.mood === 'return') {
        if (walkTo(game, e, mind, { x: e.homeX + e.width / 2, y: e.homeY + e.height / 2 }, b.speed, dt, walls)) mind.mood = 'patrol';
        break;
      }
      if (b.patrol === 'still') {
        e.vx = 0;
        if (!game.bodyOf(e)?.gravity) e.vy = 0;
        const look = ((b.look ?? 0) * Math.PI) / 180;
        mind.facing = b.turns ? look + Math.sin(e.age * 0.9) * 0.8 : look;
      } else {
        const out = b.distance ?? 200;
        const home = b.patrol === 'x' ? e.homeX : e.homeY;
        const now = b.patrol === 'x' ? e.x : e.y;
        if (now >= home + out) mind.way = -1;
        if (now <= home - out) mind.way = 1;
        const goal = b.patrol === 'x' ? { x: home + mind.way * out + e.width / 2, y: e.homeY + e.height / 2 } : { x: e.homeX + e.width / 2, y: home + mind.way * out + e.height / 2 };
        if (walkTo(game, e, mind, goal, b.speed, dt, '')) mind.way = -mind.way;
      }
      break;
    }
    case 'suspicious': {
      e.vx = 0;
      if (!game.bodyOf(e)?.gravity) e.vy = 0;
      if (mind.last) mind.facing += turn(mind.facing, Math.atan2(mind.last.y - me.y, mind.last.x - me.x)) * Math.min(1, dt * 5);
      if (mind.suspicion >= 1) sure('saw');
      else if (mind.suspicion <= 0) mind.mood = 'return';
      break;
    }
    case 'alert': {
      if (!mind.last) {
        mind.mood = 'return';
        break;
      }
      // One that cannot move (a lookout, a camera) only keeps its eye on them, then searches.
      const there = b.chaseSpeed <= 0 ? !seen && stand(game, e) : walkTo(game, e, mind, mind.last, b.chaseSpeed, dt, walls);
      if (b.chaseSpeed <= 0 && seen) mind.facing += turn(mind.facing, Math.atan2(mind.last.y - me.y, mind.last.x - me.x)) * Math.min(1, dt * 5);
      // Hardly moving for a while, with them out of sight: there is no way there, so it searches where it is.
      const moved = mind.was ? Math.hypot(me.x - mind.was.x, me.y - mind.was.y) : Infinity;
      mind.stuck = !seen && b.chaseSpeed > 0 && moved < b.chaseSpeed * dt * 0.25 ? mind.stuck + dt : 0;
      // Reached where it last saw them (or stuck), and they are not in sight: it searches.
      if ((there || mind.stuck > 0.8) && !seen) {
        mind.stuck = 0;
        mind.mood = 'search';
        mind.searchLeft = b.searchSeconds;
        game.floatText(e, '?', '#ffd166', 46);
      }
      break;
    }
    case 'search': {
      e.vx = 0;
      if (!game.bodyOf(e)?.gravity) e.vy = 0;
      mind.facing += dt * 2.2;
      mind.searchLeft -= dt;
      if (seen) {
        mind.mood = 'alert';
        mind.suspicion = 1;
      } else if (mind.searchLeft <= 0) {
        mind.mood = 'return';
        mind.suspicion = 0;
        if (b.lostMessage) game.outbox.push({ name: b.lostMessage, context: { first: e } });
      }
      break;
    }
  }
  if (mind.mood !== 'alert' && mind.suspicion >= 1 && seen) sure('saw');
  mind.was = me;

  // ── A takedown: close behind one that has not seen them ──
  // Not while it is looking at them; and not while it hunts them, unless they are hidden from it (in smoke).
  mind.ready = Boolean(b.takedownTag && target && !(inCone && seen) && (mind.mood !== 'alert' || !seen) && distance <= (b.takedownReach ?? 120));
  if (mind.ready && target && game.asked([], b.takedownTag ?? '') && lastTakedown.get(game) !== game.time) {
    lastTakedown.set(game, game.time);
    mind.mood = 'down';
    mind.ready = false;
    mind.downLeft = TAKEDOWN_SECONDS;
    mind.holder = target;
    mind.cone = [];
    e.vx = 0;
    e.vy = 0;
    // The grab: time slows, the view closes in, a swish.
    game.slowScale = 0.45;
    game.slowLeft = 0.5;
    game.punch = { amount: 1.14, left: 1.1, span: 1.1 };
    game.shakeLeft = 0.12;
    game.shakeStrength = 5;
    game.shakeAxis = 'both';
    game.sound('whoosh');
    stepDown(game, e, b, mind, 0);
    return;
  }
  if (e.vx) e.facing = e.vx > 0 ? 1 : -1;

  // ── The cone as it is drawn: rays across it, each stopped by the first wall ──
  mind.cone = [];
  if (b.showCone === false) return;
  const reach = b.range;
  const boxes = walls ? game.entities.filter((w) => w.alive && w.visible && w !== e && w.def.tags.includes(walls) && Math.abs(w.x + w.width / 2 - me.x) < reach + w.width && Math.abs(w.y + w.height / 2 - me.y) < reach + w.height) : [];
  mind.cone.push(me.x, me.y);
  const rays = raysFor(b.angle ?? 70);
  for (let i = 0; i <= rays; i++) {
    const a = mind.facing - half + (2 * half * i) / rays;
    const length = rayLength(me.x, me.y, Math.cos(a), Math.sin(a), reach, boxes);
    mind.cone.push(me.x + Math.cos(a) * length, me.y + Math.sin(a) * length);
  }
}

/**
 * Held from behind: the one who grabbed it is kept at its back while it struggles; then the slash (a frozen instant,
 * a sound, a burst, the message); then it topples and fades, and is gone.
 */
function stepDown(game: GuardGame, e: Entity, b: GuardBehavior, mind: GuardMind, dt: number): void {
  e.vx = 0;
  if (!game.bodyOf(e)?.gravity) e.vy = 0;
  mind.cone = [];
  const before = TAKEDOWN_SECONDS - mind.downLeft;
  mind.downLeft -= dt;
  const t = TAKEDOWN_SECONDS - mind.downLeft;
  mind.veil = Math.max(0, Math.min(1, t * 4, mind.downLeft * 4));
  const me = centre(e);
  const p = mind.holder;
  if (p?.alive && t < SLASH_AT + 0.2) {
    // Held close, on the side it was grabbed from, just clear of it.
    const at = centre(p);
    const side = Math.atan2(at.y - me.y, at.x - me.x);
    const [c, s] = [Math.cos(side), Math.sin(side)];
    const reach = Math.min((e.width + p.width) / 2 / Math.max(Math.abs(c), 1e-3), (e.height + p.height) / 2 / Math.max(Math.abs(s), 1e-3)) + 2;
    p.x = me.x + c * reach - p.width / 2;
    p.y = me.y + s * reach - p.height / 2;
    p.vx = 0;
    p.vy = 0;
  }
  if (t < SLASH_AT) {
    // It struggles.
    e.angle = Math.sin(t * 55) * 0.09;
    return;
  }
  if (before < SLASH_AT) {
    // The cut: a frozen instant, the slash across it, a red burst.
    mind.slash = 1;
    mind.slashAngle = p ? Math.atan2(centre(p).y - me.y, centre(p).x - me.x) + Math.PI / 2 + 0.5 : -0.6;
    game.slowScale = 0.05;
    game.slowLeft = 0.1;
    game.shakeLeft = 0.3;
    game.shakeStrength = 14;
    game.sound('slash');
    game.burst(e, '#ff3b47', 40);
    if (b.takedownMessage) game.outbox.push({ name: b.takedownMessage, context: { first: e, second: p ?? undefined } });
  }
  else mind.slash = Math.max(0, mind.slash - dt / SLASH_SECONDS);
  // It topples (away from the one who cut it) and fades.
  const fall = Math.min(1, (t - SLASH_AT) / (TAKEDOWN_SECONDS - SLASH_AT));
  const away = p && centre(p).x > me.x ? -1 : 1;
  e.angle = away * (Math.PI / 2) * Math.min(1, fall * 2.2);
  e.fade = 1 - Math.max(0, fall - 0.45) / 0.55;
  if (mind.downLeft > 0) return;
  game.sound('thud', 60);
  e.alive = false;
}

/** How far a ray goes before it meets a box, up to `reach`. */
function rayLength(x: number, y: number, dx: number, dy: number, reach: number, boxes: Entity[]): number {
  let best = reach;
  for (const w of boxes) {
    let [t0, t1] = [0, best];
    let hit = true;
    for (const [p, d, lo, hi] of [[x, dx, w.x, w.x + w.width], [y, dy, w.y, w.y + w.height]] as const) {
      if (Math.abs(d) < 1e-9) {
        if (p < lo || p > hi) hit = false;
        continue;
      }
      let [a, c] = [(lo - p) / d, (hi - p) / d];
      if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, c);
      if (t0 > t1) hit = false;
    }
    if (hit && t0 > 0 && t0 < best) best = t0;
  }
  return best;
}
