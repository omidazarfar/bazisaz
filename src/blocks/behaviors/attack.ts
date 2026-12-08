import { sweepProblem, type SweepSettings } from '../../format/spatial';
import type { Game, Entity } from '../../runtime/Game';
import { boxGap, type AttackHold } from '../../runtime/encounter';
import { fa, slider } from '../fields';
import { group } from '../say';
import { behaviorBlock } from '../types';

// Coordinated, readable attacks (milestone 2, increment B3/B4). An enemy that comes within reach of its target asks
// for one of the target's attack slots; the scene's `attackSlots` says how many of each kind may attack one target at
// once. With a slot it goes through prepare → telegraph (its warning) → active (it strikes) → recover, gives the slot
// back, and rests (cooldown). Without one it waits a little way off (`waitAt`) until a slot is free; the one that has
// waited longest (higher `priority` first) gets the next. The phases fire the trigger `attackPhase`, so rules add
// whatever the game needs (a shot, a sound, a picture); the object's own value `attacking` is 1 while it strikes and
// `warning` is 1 while it warns, so a rule can hurt the player only during the strike.
declare module '../../format/types' {
  interface MoreBehaviors {
    /**
     * Attacks the nearest object of `targetTag` in turns, with a warning first. Within `reach` px (edge to edge) it asks for one of the target's attack slots (the scene's `attackSlots[slot]`, unlimited if absent; `attackSlots.total` caps all kinds together). With a slot: `prepare` s, `telegraph` s (it flashes `warnColor`; its aim is fixed now, so the player can still dodge), `active` s (value `attacking` is 1; with `lunge` it dashes at the fixed aim at that speed), `recover` s, then the slot is free and it rests `cooldown` s. Without a slot it waits `waitAt` px away. Each phase fires the trigger `attackPhase`. With `wallTag` it asks for a slot, and fixes its aim, only with a clear straight line (centre to centre) to the target, and at the moment of striking it checks the line to the fixed aim again: blocked, it cancels the strike (`ifBlocked` "cancel", default) or strikes anyway ("strike"). The aim never follows the target during the warning. If the target is destroyed or hidden during an attack, the attack is cancelled and its slot freed. wallTag checks visibility; opt in to sweep.blockTag to stop a non-Planck lunge at a wall. It does not change projectile collision. A telegraph under 0.25 s is hard for a person to react to.
     * @example
     * {"type":"attack","targetTag":"player","reach":40,"slot":"melee","prepare":0.15,"telegraph":0.6,"active":0.25,"recover":0.4,"cooldown":1.2,"lunge":320,"waitAt":180,"warnColor":"#ff3b30"}
     */
    attack: {
      type: 'attack';
      targetTag: string;
      /** Distance (edge to edge, px) from which it starts an attack. */
      reach: number;
      /** Which of the scene's `attackSlots` it takes (e.g. "melee", "ranged"); "" or absent: "attack". */
      slot?: string;
      prepare?: number;
      telegraph: number;
      /** Direction and progress from the locked aim. Auto enables it with meta.vfx. None keeps the authored flash alone. */
      indicator?: 'auto' | 'direction' | 'none';
      active: number;
      recover?: number;
      cooldown: number;
      /** Speed (px/s) of its dash at the aim during `active`; 0 or absent: it stays where it is. */
      lunge?: number;
      /** Opt-in continuous conservative AABB path, distinct from the warning visual. */
      sweep?: SweepSettings;
      /** While it waits for a slot, it keeps this far from the target (edge to edge, px); 0 or absent: just outside `reach`. */
      waitAt?: number;
      /** The warning's colour; "" for no flashing (rules can warn their own way, on attackPhase "telegraph"). */
      warnColor?: string;
      /** When several wait, a higher priority gets a slot first; equal ones by who waited longest. */
      priority?: number;
      /** It attacks only with a clear line to the target: no object of this group (walls) in between. ""/absent: walls do not matter. */
      wallTag?: string;
      /** With `wallTag`: when, at the moment of striking, a wall lies between it and the fixed aim: "cancel" (default: no strike; it rests) or "strike" (it strikes anyway; whatever it fires meets the wall by your rules). */
      ifBlocked?: 'cancel' | 'strike';
    };
  }
}

export type AttackPhase = 'approach' | 'wait' | 'engage' | 'prepare' | 'telegraph' | 'active' | 'recover' | 'cooldown';
export const ATTACK_PHASES: AttackPhase[] = ['approach', 'wait', 'engage', 'prepare', 'telegraph', 'active', 'recover', 'cooldown'];
/** Shorter than this, a warning is hard for a person to react to (a typical simple reaction time). */
export const REACTION_SECONDS = 0.25;
/** A slot held this long without reaching the target is given back, so a slot cannot be kept by an enemy stuck behind a wall. */
const ENGAGE_LIMIT = 3;

interface AttackState {
  phase: AttackPhase;
  /** Seconds left in this phase. */
  left: number;
  target: Entity | null;
  /** Where the strike goes: fixed when the warning starts. */
  aim: { x: number; y: number } | null;
  /** When it began waiting for a slot (scene time), or null. */
  waitingSince: number | null;
  /** The slot kind held, or null. */
  holding: string | null;
  /** Scene time of the last warning flash. */
  flashedAt: number;
  telegraphStart: number;
  warningFlash: Entity['flash'];
  /** Attacks begun (slots granted), for the lab: are turns shared fairly? */
  turns: number;
}

interface Coordinator {
  /** Who asked for a slot this step, with the behavior asking. */
  asking: { e: Entity; b: AttackBehavior; st: AttackState }[];
  /** Who holds a slot now. */
  holders: Set<Entity>;
  /** Everyone with an attack state in this scene, checked each step for leaving (destroyed, hidden, attack switched off). */
  known: Set<Entity>;
}
type AttackBehavior = Extract<import('../../format/types').Behavior, { type: 'attack' }>;

const states = new WeakMap<Entity, AttackState>();
const coordinators = new WeakMap<Game, Coordinator>();
const coordinator = (game: Game): Coordinator => {
  let c = coordinators.get(game);
  if (!c) coordinators.set(game, (c = { asking: [], holders: new Set(), known: new Set() }));
  return c;
};
const stateOf = (e: Entity): AttackState => {
  let st = states.get(e);
  if (!st) states.set(e, (st = { phase: 'approach', left: 0, target: null, aim: null, waitingSince: null, holding: null, flashedAt: -1, telegraphStart: 0, warningFlash: null, turns: 0 }));
  return st;
};
const slotOf = (b: AttackBehavior) => b.slot || 'attack';
/** Phases with a slot: the target is fixed for them. */
const LOCKED = new Set<AttackPhase>(['engage', 'prepare', 'telegraph', 'active', 'recover']);

/** How an attack holds its object still or at a distance this step, for its chase behavior; null when it does not. */
export function attackHold(e: Entity): AttackHold | null {
  const st = states.get(e);
  if (!st) return null;
  const b = e.def.behaviors.find((x): x is AttackBehavior => x.type === 'attack');
  if (!b) return null;
  switch (st.phase) {
    case 'wait':
      return { stopAt: b.waitAt && b.waitAt > 0 ? b.waitAt : b.reach + 40 };
    case 'prepare':
    case 'telegraph':
    case 'recover':
      return { still: true };
    case 'active':
      return b.lunge && b.lunge > 0 ? { lunging: true } : { still: true };
    case 'cooldown':
      // Resting: it keeps the distance it waits at, rather than pressing on with no attack to make.
      return { stopAt: b.waitAt && b.waitAt > 0 ? b.waitAt : b.reach + 40 };
    default:
      return null;
  }
}

/** Active lunge motion owns a hit set per actual attack turn. */
export function attackMotion(e:Entity):{settings:SweepSettings;serial:number}|null {
  const st=states.get(e),b=e.def.behaviors.find((b):b is AttackBehavior=>b.type==='attack');
  return st?.phase==='active'&&b?.sweep?{settings:b.sweep,serial:st.turns}:null;
}

/** The phase an object's attack is in (for the lab and the trigger), or null without an attack. */
export function attackPhaseOf(e: Entity): AttackPhase | null {
  return states.get(e)?.phase ?? null;
}

/** What the lab shows of one object's attack: its phase, whether it holds a slot, and how many turns it has had. */
export function attackSummary(e: Entity): { phase: AttackPhase; slot: string | null; turns: number } | null {
  const st = states.get(e);
  return st ? { phase: st.phase, slot: st.holding, turns: st.turns } : null;
}

function clearWarning(game: Game, e: Entity, st: AttackState): void {
  game.vfx.cancelAttackWarning(e);
  if (st.warningFlash && e.flash === st.warningFlash) st.warningFlash.left = 0;
  st.warningFlash = null;
}

function enter(game: Game, e: Entity, st: AttackState, phase: AttackPhase, seconds: number): void {
  if (st.phase === 'active' && phase !== 'active') game.swept.release(e, 'attack');
  if (phase !== 'telegraph') clearWarning(game, e, st);
  st.phase = phase;
  st.left = Math.max(0, seconds);
  e.values.set('attacking', phase === 'active' ? 1 : 0);
  e.values.set('warning', phase === 'telegraph' ? 1 : 0);
  game.attackEvents.push({ entity: e, phase });
}

function release(game: Game, e: Entity, st: AttackState): void {
  game.swept.release(e, 'attack');
  clearWarning(game, e, st);
  if (st.holding) coordinator(game).holders.delete(e);
  st.holding = null;
}

function flash(game: Game, e: Entity, color: string, seconds = 0.12): Entity['flash'] {
  const previous = e.flash;
  game.flashObject(e, color, seconds);
  return e.flash !== previous ? e.flash : null;
}

export const attack = behaviorBlock({
  type: 'attack',
  editor: {
    title: 'حمله با نوبت و هشدار',
    about: 'دشمن وقتی به بازیکن نزدیک شد، اول هشدار می‌دهد (چشمک می‌زند)، بعد حمله می‌کند و بعد کمی استراحت می‌کند. فقط چند دشمن با هم حمله می‌کنند (تعدادش در تنظیم صحنه: «نوبت‌های حمله»)؛ بقیه کمی دورتر منتظر نوبت می‌مانند. وقتی حمله می‌کند مقدار «attacking» آن یک است؛ در قانون «وقتی بازیکن به دشمن می‌خورد» شرط بگذار که فقط آن وقت آسیب بزند.',
    make: () => ({ type: 'attack', targetTag: '', reach: 40, slot: 'melee', prepare: 0.15, telegraph: 0.6, active: 0.25, recover: 0.4, cooldown: 1.2, lunge: 0, waitAt: 0, warnColor: '#ff3b30', priority: 0 }),
    fields: [
      { key: 'targetTag', label: 'به کدام گروه حمله کند', kind: 'tag' },
      slider('reach', 'از چه فاصله‌ای حمله را شروع کند', 0, 800, 5, 'لبه تا لبه. برای حمله‌ی نزدیک حدود ۴۰، برای شلیک حدود ۳۰۰.', 'پیکسل'),
      { key: 'slot', label: 'نوع نوبت', hint: 'مثلاً melee برای نزدیک و ranged برای دور. تعداد هر نوع در تنظیم صحنه است.', kind: 'text', fallback: 'attack' },
      { key: 'indicator', label: 'نشانهٔ جهت هشدار', kind: 'choice', fallback: 'auto', options: [{ value: 'auto', label: 'خودکار با جلوه‌های بازی' }, { value: 'direction', label: 'جهت نشانه و پیشرفت' }, { value: 'none', label: 'فقط هشدار طراحی‌شده' }] },
      slider('telegraph', 'هشدار پیش از حمله', 0, 3, 0.05, 'زمانی که بازیکن فرصت دارد ببیند و جاخالی بدهد. کمتر از ۰٫۲۵ ثانیه برای آدم سخت است.', 'ثانیه'),
      slider('active', 'خود حمله', 0.05, 3, 0.05, undefined, 'ثانیه'),
      slider('cooldown', 'استراحت بعد از حمله', 0, 10, 0.1, undefined, 'ثانیه'),
      { ...slider('prepare', 'آماده شدن (پیش از هشدار)', 0, 3, 0.05, undefined, 'ثانیه'), fallback: 0, advanced: true },
      { ...slider('recover', 'بازگشت (بعد از حمله، بی‌دفاع)', 0, 3, 0.05, 'لحظه‌ای که بازیکن می‌تواند تلافی کند.', 'ثانیه'), fallback: 0, advanced: true },
      {key:'sweep',label:'برخورد پیوسته‌ی یورش (اختیاری)',kind:'sweep',advanced:true},
      { ...slider('lunge', 'یورش به سمت هدف', 0, 1500, 10, 'سرعت یورش به جایی که هنگام هشدار نشانه گرفت. صفر یعنی سر جایش می‌ماند (مثلاً برای شلیک).', 'پیکسل بر ثانیه'), fallback: 0, advanced: true },
      { ...slider('waitAt', 'فاصله‌ی انتظار نوبت', 0, 1000, 10, 'دشمنی که نوبت ندارد این‌قدر دور می‌ماند. صفر یعنی کمی بیرون از فاصله‌ی حمله.', 'پیکسل'), fallback: 0, advanced: true },
      { key: 'warnColor', label: 'رنگ چشمک هشدار', hint: 'خالی یعنی چشمک نزند (قانون‌ها می‌توانند با «مرحله‌ی حمله» هشدار خودشان را بدهند).', kind: 'color', fallback: '#ff3b30', advanced: true },
      { key: 'priority', label: 'اولویت نوبت', hint: 'بزرگ‌تر زودتر نوبت می‌گیرد.', kind: 'number', fallback: 0, advanced: true },
      { key: 'wallTag', label: 'از پشت این گروه حمله نکند', hint: 'مثلاً دیوارها: فقط وقتی نشانه می‌گیرد که دیواری بین او و هدف نباشد، و اگر لحظه‌ی زدن دیواری جلوی نشانه آمده باشد، نمی‌زند. تیرها را خودشان باید با قانون به دیوار بخورند.', kind: 'tag', fallback: '', advanced: true },
      { key: 'ifBlocked', label: 'اگر لحظه‌ی زدن دیوار جلویش بود', kind: 'choice', options: [{ value: 'cancel', label: 'نزند (پیش‌فرض)' }, { value: 'strike', label: 'بزند' }], fallback: 'cancel', advanced: true },
    ],
  },
  sentence: (b) => `به ${group(b.targetTag)} با نوبت حمله می‌کند: ${fa(b.telegraph)} ثانیه هشدار، ${fa(b.active)} ثانیه حمله، ${fa(b.cooldown)} ثانیه استراحت${b.wallTag ? `، و از پشت ${group(b.wallTag)} حمله نمی‌کند` : ''}`,
  check: (b, { object, say }) => {
    if(b.sweep!==undefined){const p=sweepProblem(b.sweep);if(p)say(p);}
    for (const key of ['reach', 'prepare', 'telegraph', 'active', 'recover', 'cooldown', 'lunge', 'waitAt', 'priority'] as const) {
      const v = b[key];
      if (v !== undefined && !(Number.isFinite(v) && (key === 'priority' || v >= 0))) say(`"${object.id}": attack "${key}" must be a number${key === 'priority' ? '' : ' 0 or more'} (now ${JSON.stringify(v)}).`);
    }
    if (b.ifBlocked !== undefined && b.ifBlocked !== 'cancel' && b.ifBlocked !== 'strike') say(`"${object.id}": attack "ifBlocked" must be "cancel" or "strike" (now ${JSON.stringify(b.ifBlocked)}).`);
    if (b.indicator !== undefined && !['auto', 'direction', 'none'].includes(b.indicator)) say(`"${object.id}": attack indicator must be auto, direction or none.`);
    if (!(b.active > 0)) say(`"${object.id}": attack "active" must be above 0 seconds, or the strike never happens. Fix: e.g. "active": 0.25.`);
  },
  step: (game, e, b, frame) => {
    const { dt } = frame;
    // Hidden, it does nothing (and anything it held was given back after the last step).
    if (!e.visible) return;
    const st = stateOf(e);
    coordinator(game).known.add(e);
    const usable = (o: Entity | null): o is Entity => Boolean(o?.alive && o.visible);
    // The target is fixed from the slot on (engage to recover): the slot and the warning are about that one. If it goes
    // (destroyed or hidden) the attack is cancelled, never moved to someone else mid-warning.
    if (LOCKED.has(st.phase)) {
      if (!usable(st.target)) {
        release(game, e, st);
        st.aim = null;
        st.target = null;
        if (game.encounters) game.encounters.attacks.cancelled++;
        enter(game, e, st, 'approach', 0);
      }
    } else st.target = game.nearest(e, b.targetTag) ?? null;
    const target = st.target;
    if (!target) {
      release(game, e, st);
      if (st.phase !== 'approach' && st.phase !== 'cooldown') enter(game, e, st, 'approach', 0);
    }
    st.left -= dt;
    const gap = target ? boxGap(e, target) : Infinity;
    const center = (o: Entity) => ({ x: o.x + o.width / 2, y: o.y + o.height / 2 });
    // A clear line to the target (milestone 2, B: line of sight, as ray casts do in Godot, Box2D and Nez), checked only near it.
    const clear = () => !b.wallTag || !target || !game.blocksView(center(e), center(target), b.wallTag, e, target);
    switch (st.phase) {
      case 'approach':
      case 'wait': {
        const waitAt = b.waitAt && b.waitAt > 0 ? b.waitAt : b.reach + 40;
        if (target && gap <= Math.max(b.reach, waitAt) + 20 && clear()) {
          if (st.waitingSince === null) st.waitingSince = game.time;
          coordinator(game).asking.push({ e, b, st });
          if (st.phase === 'approach') enter(game, e, st, 'wait', 0);
        } else if (st.phase === 'wait') {
          st.waitingSince = null;
          enter(game, e, st, 'approach', 0);
        }
        break;
      }
      case 'engage':
        // With a slot, it closes in; given up if it cannot get there.
        if (target && gap <= b.reach && clear()) {
          enter(game, e, st, 'prepare', b.prepare ?? 0);
        } else if (st.left <= -ENGAGE_LIMIT || !target) {
          release(game, e, st);
          enter(game, e, st, 'approach', 0);
        }
        break;
      case 'prepare':
        if (st.left <= 0 && target && !clear()) {
          // The line closed while it got ready: no aim, no warning; it gives the slot back and tries again later.
          release(game, e, st);
          if (game.encounters) game.encounters.attacks.cancelled++;
          enter(game, e, st, 'approach', 0);
        } else if (st.left <= 0 && target) {
          st.aim = center(target);
          st.telegraphStart = game.time;
          enter(game, e, st, 'telegraph', b.telegraph);
        }
        break;
      case 'telegraph':
        if (b.warnColor !== '') {
          if (game.reducedMotion()) {
            if (st.flashedAt < st.telegraphStart) {
              st.flashedAt = game.time;
              st.warningFlash = flash(game, e, b.warnColor ?? '#ff3b30', Math.max(0.01, st.left));
            }
          } else if (game.time - st.flashedAt >= 0.16) {
            st.flashedAt = game.time;
            st.warningFlash = flash(game, e, b.warnColor ?? '#ff3b30');
          }
        }
        if (st.left <= 0) {
          game.encounters?.warned(game.time - st.telegraphStart);
          // Striking: the line to the fixed aim (not to where the target is now) must still be clear, unless "strike".
          if (b.wallTag && b.ifBlocked !== 'strike' && st.aim && game.blocksView(center(e), st.aim, b.wallTag, e)) {
            release(game, e, st);
            st.aim = null;
            if (game.encounters) game.encounters.attacks.cancelled++;
            enter(game, e, st, 'cooldown', b.cooldown);
          } else enter(game, e, st, 'active', b.active);
        }
        break;
      case 'active':
        if (b.lunge && b.lunge > 0 && st.aim) {
          const c = center(e);
          const dx = st.aim.x - c.x;
          const dy = st.aim.y - c.y;
          const d = Math.hypot(dx, dy);
          const v = d > 1 ? Math.min(b.lunge, d / Math.max(dt, 1e-3)) / d : 0;
          e.vx = dx * v;
          e.vy = dy * v;
        } else {
          e.vx = 0;
          e.vy = 0;
        }
        if (st.left <= 0) {
          e.vx = 0;
          e.vy = 0;
          enter(game, e, st, 'recover', b.recover ?? 0);
        }
        break;
      case 'recover':
        if (st.left <= 0) {
          release(game, e, st);
          st.aim = null;
          enter(game, e, st, 'cooldown', b.cooldown);
        }
        break;
      case 'cooldown':
        if (st.left <= 0) enter(game, e, st, 'approach', 0);
        break;
    }
    const indicator = b.indicator ?? 'auto';
    const directional = indicator === 'direction' || (indicator === 'auto' && Boolean(game.project.meta.vfx));
    if (directional && st.phase === 'telegraph' && st.aim) {
      const origin = center(e);
      const dx = st.aim.x - origin.x;
      const dy = st.aim.y - origin.y;
      const distance = Math.hypot(dx, dy);
      const travel = b.lunge && b.lunge > 0 ? b.lunge * b.active : b.reach + Math.max(e.width, e.height) / 2;
      const scale = distance > 0 ? Math.min(distance, travel) / distance : 0;
      const requested = { x: origin.x + dx * scale, y: origin.y + dy * scale };
      game.vfx.attackWarning(e, b.sweep ? game.swept.warningEnd(e, requested, b.sweep) : requested, st.left, 1 - st.left / Math.max(0.01, b.telegraph), b.warnColor || '#ff3b30');
    } else game.vfx.cancelAttackWarning(e);
    if (st.phase === 'prepare' || st.phase === 'telegraph' || st.phase === 'recover') {
      e.vx = 0;
      e.vy = 0;
    }
  },
  afterSteps: (game, dt) => {
    const c = coordinators.get(game);
    if (!c) return;
    // Those that left (destroyed, hidden, or their attack switched off by a state): slot free, attack forgotten, so
    // one shown again or switched back on starts afresh rather than mid-warning.
    for (const e of c.known) {
      const has = e.def.behaviors.some((x) => x.type === 'attack');
      if (e.alive && e.visible && has) continue;
      const st = states.get(e);
      if (st) {
        clearWarning(game, e, st);
        if (LOCKED.has(st.phase) && game.encounters) game.encounters.attacks.cancelled++;
        Object.assign(st, { phase: 'approach', left: 0, target: null, aim: null, waitingSince: null, holding: null });
        e.values.set('attacking', 0);
        e.values.set('warning', 0);
      }
      c.holders.delete(e);
      c.known.delete(e);
    }
    for (const e of c.holders) {
      if (!states.get(e)?.holding) c.holders.delete(e);
    }
    const used = new Map<Entity, Map<string, number>>();
    const count = (target: Entity, kind: string) => used.get(target)?.get(kind) ?? 0;
    const take = (target: Entity, kind: string) => {
      let m = used.get(target);
      if (!m) used.set(target, (m = new Map()));
      m.set(kind, (m.get(kind) ?? 0) + 1);
      m.set('total', (m.get('total') ?? 0) + 1);
    };
    for (const e of c.holders) {
      const st = states.get(e)!;
      if (st.target) take(st.target, st.holding!);
    }
    const limits = game.scene.attackSlots ?? {};
    // Fair turns: higher priority first, then who has waited longest.
    const asking = c.asking.filter((a) => a.e.alive && a.st.target && !a.st.holding);
    asking.sort((a, b) => (b.b.priority ?? 0) - (a.b.priority ?? 0) || (a.st.waitingSince ?? 0) - (b.st.waitingSince ?? 0));
    const log = game.encounters;
    for (const { e, b, st } of asking) {
      const kind = slotOf(b);
      const target = st.target!;
      const limit = limits[kind];
      const total = limits.total;
      if ((limit !== undefined && count(target, kind) >= limit) || (total !== undefined && count(target, 'total') >= total)) {
        if (log) log.attacks.waited += dt;
        continue;
      }
      take(target, kind);
      st.holding = kind;
      st.turns++;
      c.holders.add(e);
      const waited = st.waitingSince === null ? 0 : game.time - st.waitingSince;
      st.waitingSince = null;
      if (log) {
        log.attacks.started++;
        log.attacks.longestWait = Math.max(log.attacks.longestWait, waited);
      }
      enter(game, e, st, 'engage', 0);
    }
    c.asking = [];
    if (log) {
      const phases: Record<string, number> = {};
      let striking = 0;
      for (const e of game.entities) {
        const st = e.alive ? states.get(e) : undefined;
        if (!st || !e.def.behaviors.some((x) => x.type === 'attack')) continue;
        phases[st.phase] = (phases[st.phase] ?? 0) + 1;
        if (st.phase === 'telegraph' || st.phase === 'active') striking++;
      }
      log.attacks.phases = phases;
      log.attacks.mostAtOnce = Math.max(log.attacks.mostAtOnce, striking);
      const slots: Record<string, { used: number; limit: number }> = {};
      for (const m of used.values()) {
        for (const [kind, n] of m) {
          if (kind === 'total' && limits.total === undefined) continue;
          const s = (slots[kind] ??= { used: 0, limit: limits[kind] ?? -1 });
          s.used = Math.max(s.used, n);
        }
      }
      for (const [kind, limit] of Object.entries(limits)) slots[kind] ??= { used: 0, limit };
      log.attacks.slots = slots;
    }
  },
  sceneStart: (game) => {
    coordinators.delete(game);
  },
});
