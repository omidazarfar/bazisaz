import type { Entity } from '../../runtime/Game';
import { effectNamed, VFX_PRESET_INFO, VFX_PRESET_NAMES, VFX_STYLES, type VfxStyle } from '../../format/vfx';
import { firstRef, slider } from '../fields';
import { actionBlock } from '../types';

// Visual effects (milestone 2, increment D): see src/format/vfx.ts and src/runtime/vfx.ts.
declare module '../../format/types' {
  interface MoreActions {
    /**
     * Plays a visual effect: a library preset (hit, hitHeavy, hitCritical, defeat, damage, block, dash, blink, impact, ability, powerUp, reward, combo, warning, bigImpact, dust, slash, slashHeavy, shockwave, spark) or one of the game's own `effects` by id. Layered parts (rings, slashes, sparks, glows, a beam, a ghost, plus shake, hit-stop, flash, screen tint, sound, text) start together or after their delays with each timed part lasting at most 3 s after at most 2 s delay; particle emission plus life can span 8 s. Visual only: it touches nothing, changes no value, and is no hit area.
     * - `at`: where, the object's centre (or `place` "contact": the point of its edge nearest `toward`/`from`; "top", "bottom"). Without `at`, the point `x`, `y` of the world.
     * - Direction (sparks, slashes): `toward` (from `at` toward that object; a beam ends there), else `from` (away from that object: an impact facing away from the attacker), else `angle` (degrees, 0 right, 90 down), else the way `at` is moving, else the way it faces.
     * - `color` replaces the effect's colour ("main"); `scale` sizes it (a fixed number, not a formula: 1 as made; 0.2 to 4; the editor's slider 0.25 to 3); `style` picks a variant (clean, neon, retro, minimal, fantasy, pixel; default the game's `meta.vfx`).
     * - `follow`: rings, slashes and glows stay on the object as it moves.
     * - Started by a sequence step, it belongs to that sequence and goes the moment the sequence is stopped or restarted, unless `outlive`.
     * @example
     * {"type":"vfx","effect":"slash","at":"first","toward":"second","color":"#bdf3ff"}
     */
    vfx: {
      type: 'vfx';
      /** A library preset's name ("slash") or the id of one of the game's own `effects` ("heroStrike"). */
      effect: string;
      at?: Target;
      x?: number;
      y?: number;
      place?: 'centre' | 'contact' | 'top' | 'bottom';
      toward?: Target;
      from?: Target;
      angle?: number;
      color?: string;
      scale?: number;
      style?: VfxStyle;
      follow?: boolean;
      outlive?: boolean;
    };
  }
}

const centre = (e: Entity) => ({ x: e.x + e.width / 2, y: e.y + e.height / 2 });
const clampTo = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const HEX = /^#[0-9a-fA-F]{6}$/;

export const vfx = actionBlock({
  type: 'vfx',
  still: true,
  editor: {
    title: 'جلوه‌ی ضربه و حرکت',
    about: 'یک جلوه‌ی آماده (ضربه، ضربه‌ی سنگین، شکست دشمن، آسیب، شمشیر، موج، جایزه…) روی یک شیء، رو به یک جهت. فقط دیدنی است: به چیزی نمی‌خورد و چیزی را عوض نمی‌کند.',
    make: (ctx) => ({ type: 'vfx', effect: 'hit', at: firstRef(ctx) }),
    fields: [
      {
        key: 'effect',
        label: 'کدام جلوه',
        kind: 'choice',
        options: VFX_PRESET_NAMES.map((name) => ({ value: name, label: `${name} — ${VFX_PRESET_INFO[name].use}` })),
      },
      { key: 'at', label: 'روی کدام شیء', kind: 'target' },
      { key: 'toward', label: 'رو به کدام شیء', kind: 'target', fallback: undefined, advanced: true },
      { key: 'color', label: 'رنگ', kind: 'color', fallback: '', advanced: true },
      { ...slider('scale', 'بزرگی', 0.25, 3, 0.25, '۱ یعنی همان اندازه‌ی جلوه.'), fallback: 1, advanced: true },
      { key: 'style', label: 'سبک', kind: 'choice', fallback: '', options: [{ value: '', label: 'سبک بازی' }, ...VFX_STYLES.map((s) => ({ value: s, label: s }))], advanced: true },
      { key: 'follow', label: 'همراه شیء حرکت کند', kind: 'bool', fallback: false, advanced: true },
    ],
  },
  check: (a, { project, say, checkRef, hint }) => {
    if (typeof a.effect !== 'string' || !effectNamed(a.effect, project.effects, undefined)) {
      const ids = [...VFX_PRESET_NAMES, ...(project.effects ?? []).map((e) => e?.id).filter((id): id is string => typeof id === 'string')];
      say(`plays effect "${String(a.effect)}", which is neither a library preset nor one of the game's effects.${hint('effect', String(a.effect))} Fix: use a preset (${ids.slice(0, 8).join(', ')}…) or add {"id": "${String(a.effect)}", "preset": "hit"} to the game's "effects".`);
    }
    if (a.at === undefined && !(Number.isFinite(a.x) && Number.isFinite(a.y))) say('needs "at" (an object) or both "x" and "y" (a point of the world). Fix: "at": "first".');
    for (const key of ['at', 'toward', 'from'] as const) {
      const t = a[key];
      if (t && typeof t === 'object') checkRef(t);
    }
    if (a.style !== undefined && !(VFX_STYLES as readonly string[]).includes(a.style)) say(`style "${String(a.style)}" is not one of ${VFX_STYLES.join(', ')}.`);
    if (a.scale !== undefined && !(Number.isFinite(a.scale) && a.scale >= 0.2 && a.scale <= 4)) say(typeof a.scale === 'object' ? 'scale must be a plain number from 0.2 to 4: it takes no amount or formula. Fix: one rule per size (for a combo, one rule for each milestone).' : `scale ${String(a.scale)} must be a number from 0.2 to 4.`);
    if (a.angle !== undefined && !Number.isFinite(a.angle)) say(`angle ${String(a.angle)} must be a number of degrees.`);
    if (a.color !== undefined && a.color !== '' && !HEX.test(a.color)) say(`color "${a.color}" must be "#rrggbb" (or "" for the effect's own).`);
    if (a.place !== undefined && !['centre', 'contact', 'top', 'bottom'].includes(a.place)) say(`place "${String(a.place)}" must be centre, contact, top or bottom.`);
    if (a.place === 'contact' && !a.toward && !a.from) say('place "contact" needs "toward" or "from" (the other object of the contact).');
    for (const key of ['x', 'y'] as const) if (a[key] !== undefined && !Number.isFinite(a[key])) say(`${key} must be a number.`);
  },
  sentence: (a, { who }) => (a.at ? `روی ${who(a.at)} جلوه‌ی ${a.effect} را نشان بده` : `جلوه‌ی ${a.effect} را نشان بده`),
  run: (game, action, context) => {
    const meta = game.project.meta;
    const style = action.style ?? meta.vfx;
    const effect = effectNamed(action.effect, game.project.effects, style);
    if (!effect) return;
    const toward = action.toward ? game.targets(action.toward, context)[0] : undefined;
    const from = action.from ? game.targets(action.from, context)[0] : undefined;
    const ats: (Entity | null)[] = action.at ? game.targets(action.at, context) : [null];
    const owner = action.outlive ? null : game.actingOwner;
    const scale = clampTo(Number.isFinite(action.scale) ? action.scale! : 1, 0.2, 4) * effect.scale;
    const main = HEX.test(action.color ?? '') ? action.color! : (effect.color ?? '#ffffff');
    // Its kind (the preset it is made from): an engine moment of the same kind on the same object gives way to it.
    const kind = game.project.effects?.find((p) => p.id === action.effect)?.preset ?? (effect.warning ? 'warning' : (VFX_PRESET_NAMES as readonly string[]).includes(action.effect) ? action.effect : undefined);
    for (const e of ats) {
      if (e && !e.alive) continue;
      let { x, y } = e ? centre(e) : { x: action.x ?? 0, y: action.y ?? 0 };
      const other = toward ?? from;
      if (e && action.place === 'contact' && other) {
        const o = centre(other);
        x = clampTo(o.x, e.x, e.x + e.width);
        y = clampTo(o.y, e.y, e.y + e.height);
      } else if (e && action.place === 'top') y = e.y;
      else if (e && action.place === 'bottom') y = e.y + e.height;
      const directionOwner = from ?? e;
      let fallback = directionOwner && directionOwner.facing < 0 ? Math.PI : 0;
      if (directionOwner && Math.hypot(directionOwner.vx, directionOwner.vy) > 20) fallback = Math.atan2(directionOwner.vy, directionOwner.vx);
      else if (directionOwner && Math.hypot(directionOwner.x - directionOwner.lastX, directionOwner.y - directionOwner.lastY) > 0.001) fallback = Math.atan2(directionOwner.y - directionOwner.lastY, directionOwner.x - directionOwner.lastX);
      let angle: number;
      if (toward && toward !== e) {
        const dx = centre(toward).x - x;
        const dy = centre(toward).y - y;
        angle = Math.hypot(dx, dy) > 0.001 ? Math.atan2(dy, dx) : fallback;
      } else if (from && from !== e) {
        const dx = x - centre(from).x;
        const dy = y - centre(from).y;
        angle = Math.hypot(dx, dy) > 0.001 ? Math.atan2(dy, dx) : fallback;
      } else if (Number.isFinite(action.angle)) angle = (action.angle! * Math.PI) / 180;
      else angle = fallback;
      game.vfx.play(effect, {
        x,
        y,
        angle,
        to: toward ? centre(toward) : null,
        entity: e,
        follow: !!action.follow && !!e,
        fixed: !!e?.def.fixed,
        color: parseInt(main.slice(1), 16),
        scale,
        owner,
        runId: game.actingRun,
        name: action.effect,
        kind,
      });
    }
  },
});
