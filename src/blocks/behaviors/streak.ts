import type { Entity } from '../../runtime/Game';
import { trailProblems, VFX_LIMITS, type VfxBlend } from '../../format/vfx';
import { slider } from '../fields';
import { behaviorBlock } from '../types';

// Streaks and afterimages (milestone 2, increment D: D2, D3). Drawing and resources: src/runtime/vfx.ts.
declare module '../../format/types' {
  interface MoreBehaviors {
    /**
     * A ribbon of light following the object (a dash, a thrown blade, a comet): wide at the object, narrowing and fading over `seconds`. `when`: "always", "moving" (faster than 20 px/s), "fast" (faster than `speed` px/s) or "dashing" (during a `dash`). The same look at any frame rate (a sample every `minDistance` px). A jump further than 260 px in one step (a teleport) starts a new ribbon instead of drawing a line across the screen. When the object is hidden or stops, no new ribbon is drawn and the old one fades; when it is destroyed, the ribbon fades and is let go. Visual only: nothing touches it.
     * @example
     * {"type":"streak","color":"#7fe7ff","endColor":"#2a6cff","width":18,"seconds":0.25,"when":"moving","blend":"add"}
     */
    streak: {
      type: 'streak';
      color: string;
      /** The colour it fades to at its tail; absent: `color`. */
      endColor?: string;
      /** Width at the object, px (up to 200). */
      width: number;
      /** How long a point of it lasts (its length in time), 0.05 to 2. */
      seconds: number;
      when?: 'always' | 'moving' | 'fast' | 'dashing';
      /** For "fast": the speed, px/s. */
      speed?: number;
      blend?: VfxBlend;
      /** Px between samples (default 6). */
      minDistance?: number;
    };
    /**
     * Afterimages: copies of the object left behind it as it moves, each fading over `fade` seconds; one every `every` seconds while `when` holds (as streak: "always", "moving", "fast", "dashing"), at most `count` at once. A picture's copies show the frame it had (its animation); a shape's copy is its shape; anything else, a plain box. `color` tints them ("" keeps the object's colours); `alpha` is how strong each starts. Drawn behind the object. Visual only: never an object of the game, nothing touches them, no rule sees them.
     * @example
     * {"type":"afterimage","every":0.04,"fade":0.25,"count":6,"color":"#7fe7ff","alpha":0.5,"when":"dashing"}
     */
    afterimage: {
      type: 'afterimage';
      every: number;
      fade: number;
      count: number;
      color?: string;
      alpha?: number;
      when?: 'always' | 'moving' | 'fast' | 'dashing';
      speed?: number;
    };
  }
}

type When = 'always' | 'moving' | 'fast' | 'dashing';

/** The object's speed, px/s, from where it was the frame before (whatever moved it: a body, a glide, a rule). */
const last = new WeakMap<Entity, { x: number; y: number; v: number; at: number }>();
function speedOf(e: Entity, dt: number, now: number): number {
  const was = last.get(e);
  const x = e.x;
  const y = e.y;
  if (!was) {
    last.set(e, { x, y, v: 0, at: now });
    return 0;
  }
  // Asked twice in one step (a streak and afterimages on one object): the same answer.
  if (was.at === now) return was.v;
  was.at = now;
  const v = dt > 0 ? Math.hypot(x - was.x, y - was.y) / dt : was.v;
  was.x = x;
  was.y = y;
  // A little smoothing, so one still frame in a run does not cut the ribbon.
  was.v = was.v * 0.4 + v * 0.6;
  return was.v;
}

export function applies(e: Entity, when: When | undefined, speed: number | undefined, dt: number, now: number): boolean {
  const v = speedOf(e, dt, now);
  switch (when ?? 'moving') {
    case 'always': return true;
    case 'dashing': return (e.dashLeft ?? 0) > 0;
    case 'fast': return v > (speed ?? 400);
    default: return v > 20;
  }
}

const WHEN_OPTIONS = [
  { value: 'moving', label: 'وقتی حرکت می‌کند' },
  { value: 'fast', label: 'وقتی تند می‌رود' },
  { value: 'dashing', label: 'وقتی خیز برمی‌دارد' },
  { value: 'always', label: 'همیشه' },
];

export const streak = behaviorBlock({
  type: 'streak',
  editor: {
    title: 'نوار نور پشت سر',
    about: 'یک نوار پیوسته‌ی نور پشت سرش که باریک و محو می‌شود؛ برای خیز، شمشیر پرتاب‌شده یا شهاب. فقط ظاهر است.',
    make: () => ({ type: 'streak', color: '#7fe7ff', width: 16, seconds: 0.25, when: 'moving', blend: 'add' }),
    fields: [
      { key: 'color', label: 'رنگ', kind: 'color' },
      { key: 'endColor', label: 'رنگ انتها', kind: 'color', fallback: '', advanced: true },
      slider('width', 'پهنا', 2, 80, 1, undefined, 'پیکسل'),
      slider('seconds', 'درازا (ثانیه)', 0.05, 1, 0.05, undefined, 'ثانیه'),
      { key: 'when', label: 'کی', kind: 'choice', fallback: 'moving', options: WHEN_OPTIONS },
      { ...slider('speed', 'از چه سرعتی', 100, 2000, 50), fallback: 400, showIf: (v) => v.when === 'fast', advanced: true },
      { key: 'blend', label: 'درخشان (روی هم روشن‌تر)', kind: 'choice', fallback: 'add', options: [{ value: 'add', label: 'درخشان' }, { value: 'normal', label: 'ساده' }], advanced: true },
    ],
  },
  sentence: () => 'پشت سرش نوار نور می‌کشد',
  check: (b, { object, say }) => {
    for (const problem of trailProblems(b as never)) say(`"${object.id}" streak: ${problem}. Fix: e.g. {"type": "streak", "color": "#7fe7ff", "width": 16, "seconds": 0.25}.`);
  },
  step: (game, e, b, frame) => {
    const on = applies(e, b.when, b.speed, frame.dt, game.time);
    game.vfx.streak(e, { color: b.color, endColor: b.endColor || undefined, width: Math.min(VFX_LIMITS.streakWidth, Math.max(1, b.width)), seconds: Math.min(VFX_LIMITS.streakSeconds, Math.max(0.05, b.seconds)), blend: b.blend ?? 'add', minDistance: b.minDistance }, on);
  },
});

export const afterimage = behaviorBlock({
  type: 'afterimage',
  editor: {
    title: 'سایه‌های پشت سر',
    about: 'کپی‌های کم‌رنگ از خودش پشت سرش می‌گذارد که محو می‌شوند؛ برای خیز، جهش یا حرکت خیلی تند. فقط ظاهر است.',
    make: () => ({ type: 'afterimage', every: 0.04, fade: 0.25, count: 6, color: '#7fe7ff', alpha: 0.5, when: 'moving' }),
    fields: [
      slider('every', 'هر چند ثانیه یکی', 0.02, 0.3, 0.01, undefined, 'ثانیه'),
      slider('fade', 'چقدر بماند', 0.05, 1, 0.05, undefined, 'ثانیه'),
      slider('count', 'حداکثر چندتا', 1, 12, 1),
      { key: 'color', label: 'رنگ (خالی: رنگ خودش)', kind: 'color', fallback: '' },
      { ...slider('alpha', 'پررنگی', 0.1, 1, 0.05), fallback: 0.5 },
      { key: 'when', label: 'کی', kind: 'choice', fallback: 'moving', options: WHEN_OPTIONS },
      { ...slider('speed', 'از چه سرعتی', 100, 2000, 50), fallback: 400, showIf: (v) => v.when === 'fast', advanced: true },
    ],
  },
  sentence: () => 'پشت سرش سایه‌های محو می‌گذارد',
  check: (b, { object, say }) => {
    for (const problem of trailProblems(b as never)) say(`"${object.id}" afterimage: ${problem}. Fix: e.g. {"type": "afterimage", "every": 0.04, "fade": 0.25, "count": 6}.`);
  },
  step: (game, e, b, frame) => {
    const on = applies(e, b.when, b.speed, frame.dt, game.time);
    game.vfx.afterimage(e, b.every, b.fade, b.count, b.color || undefined, b.alpha ?? 0.5, frame.dt, on);
  },
});
