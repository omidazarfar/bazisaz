import { Graphics } from 'pixi.js';
import type { ParticlesBehavior } from '../format/types';
import { colorAt, curveAt, resolveColor, resolveCurve } from '../format/vfx';
import { shadeOf } from './color';
import { particle } from './particles';

/** One piece of a burst, a trail dot, or one particle of a stream: flying, falling or rising, and fading. */
export interface Particle {
  view: Graphics;
  vx: number;
  vy: number;
  life: number;
  span: number;
  /** Downward pull: burst pieces fall, trail dots hang where they were left. */
  gravity: number;
  /** Streams only: size at the end as a share of the start, turning speed, side-to-side drift. */
  grow?: number;
  spin?: number;
  wobble?: number;
  phase?: number;
  /** Strongest opacity; a stream particle keeps it until the last part of its life. */
  alpha?: number;
  /**
   * Lifetime curves (D1), resolved at birth: size (a multiple of its size) 0–3, alpha 4–7, speed (a multiple of its
   * starting speed) 8–11, spin (degrees a second) 12–15, colour 16–19. Absent: the preset's own changes.
   */
  cv?: Float32Array;
  /** Its curves: which of them were given. */
  curves?: number;
  vx0?: number;
  vy0?: number;
}

const C_SIZE = 1;
const C_ALPHA = 2;
const C_SPEED = 4;
const C_SPIN = 8;
const C_COLOR = 16;

/**
 * One particle of a stream. `reuse`: a pooled view (cleared, reset), so a stream allocates nothing per particle once
 * its pool is warm (D resource policy).
 */
export function spawnParticle(b: ParticlesBehavior, box: { x: number; y: number; width: number; height: number }, reuse?: Graphics, curveRandom: () => number = Math.random): Particle & { behind: boolean } {
  const spec = particle(b);
  const { width: w, height: h } = spec;
  const g = reuse ?? new Graphics();
  const curves = b.curves;
  // With a colour curve the piece is drawn white and tinted along its life.
  if (curves?.color !== undefined) spec.color = '#ffffff';
  switch (spec.shape) {
    case 'dot': g.circle(0, 0, w / 2).fill(spec.color); break;
    case 'ring': g.circle(0, 0, w / 2).stroke({ width: Math.max(1.5, w / 8), color: spec.color }); break;
    case 'star': g.poly([0, -h / 2, w * 0.14, -h * 0.14, w / 2, 0, w * 0.14, h * 0.14, 0, h / 2, -w * 0.14, h * 0.14, -w / 2, 0, -w * 0.14, -h * 0.14]).fill(spec.color); break;
    case 'heart':
      g.moveTo(0, h * 0.42).bezierCurveTo(-w * 0.62, -h * 0.02, -w * 0.32, -h * 0.62, 0, -h * 0.22).bezierCurveTo(w * 0.32, -h * 0.62, w * 0.62, -h * 0.02, 0, h * 0.42).fill(spec.color);
      break;
    case 'leaf': g.ellipse(0, 0, w / 2, h / 2).fill(spec.color).moveTo(-w / 2, 0).lineTo(w / 2, 0).stroke({ width: Math.max(1, h / 8), color: shadeOf(spec.color, -0.3) }); break;
    default: g.rect(-w / 2, -h / 2, w, h).fill(spec.color);
  }
  if (spec.glow) g.blendMode = 'add';
  if (spec.shape === 'streak') g.rotation = Math.atan2(spec.vy, spec.vx) - Math.PI / 2;
  g.position.set(box.x + box.width * spec.at.x, box.y + box.height * spec.at.y);
  g.alpha = 0;
  const p: Particle & { behind: boolean } = { behind: spec.behind, view: g, vx: spec.vx, vy: spec.vy, life: spec.life, span: spec.life, gravity: spec.gravity, grow: spec.grow, spin: spec.spin, wobble: spec.wobble, phase: Math.random() * 6, alpha: spec.alpha };
  if (curves) {
    const cv = new Float32Array(20);
    let mask = 0;
    if (curves.size !== undefined) mask |= C_SIZE;
    if (curves.alpha !== undefined) mask |= C_ALPHA;
    if (curves.speed !== undefined) mask |= C_SPEED;
    if (curves.spin !== undefined) mask |= C_SPIN;
    if (curves.color !== undefined) mask |= C_COLOR;
    resolveCurve(curves.size, 1, curveRandom, cv, 0);
    resolveCurve(curves.alpha, 1, curveRandom, cv, 4);
    resolveCurve(curves.speed, 1, curveRandom, cv, 8);
    resolveCurve(curves.spin, 0, curveRandom, cv, 12, Math.PI / 180);
    resolveColor(curves.color, parseInt(b.color.slice(1), 16) || 0xffffff, cv, 16);
    p.cv = cv;
    p.curves = mask;
    p.vx0 = spec.vx;
    p.vy0 = spec.vy;
    if (mask & C_COLOR) g.tint = colorAt(cv, 16, 0);
  }
  return p;
}

/** A view back to its pool: emptied and reset, ready to be drawn again. */
export function resetParticleView(g: Graphics): void {
  g.removeFromParent();
  g.clear();
  g.blendMode = 'normal';
  g.rotation = 0;
  g.scale.set(1);
  g.alpha = 1;
  g.tint = 0xffffff;
}

export function advanceParticle(p: Particle, dt: number): void {
  p.life -= dt;
  if (p.cv && p.curves) return advanceCurved(p, dt);
  p.vy += p.gravity * dt;
  const age = p.span - p.life;
  const drift = p.wobble ? Math.sin(age * 3 + (p.phase ?? 0)) * p.wobble : 0;
  p.view.position.set(p.view.x + (p.vx + drift) * dt, p.view.y + p.vy * dt);
  const left = Math.max(0, p.life / p.span);
  // A stream's particle fades in quickly and out over the last part of its life; a burst piece fades all along.
  p.view.alpha = p.alpha === undefined ? left : p.alpha * Math.min(1, age * 12, left * 2.5);
  if (p.grow !== undefined) p.view.scale.set(Math.max(0.01, 1 + (p.grow - 1) * (1 - left)));
  if (p.spin) p.view.rotation += p.spin * dt;
}

/** A particle with lifetime curves: each given curve replaces the preset's own change of that property. */
function advanceCurved(p: Particle, dt: number): void {
  const cv = p.cv!;
  const mask = p.curves!;
  const span = p.span;
  const age = span - p.life;
  const t = Math.min(1, Math.max(0, age / span));
  const left = 1 - t;
  if (mask & C_SPEED) {
    const k = curveAt(cv, 8, t);
    // The curve scales the starting velocity; gravity is added on top of it as it builds up.
    p.vy += p.gravity * dt;
    const gravityPart = p.vy - (p.vy0 ?? 0);
    p.view.position.set(p.view.x + (p.vx0 ?? 0) * k * dt, p.view.y + ((p.vy0 ?? 0) * k + gravityPart) * dt);
  } else {
    p.vy += p.gravity * dt;
    const drift = p.wobble ? Math.sin(age * 3 + (p.phase ?? 0)) * p.wobble : 0;
    p.view.position.set(p.view.x + (p.vx + drift) * dt, p.view.y + p.vy * dt);
  }
  p.view.alpha = mask & C_ALPHA ? Math.max(0, Math.min(1, curveAt(cv, 4, t))) : p.alpha === undefined ? left : p.alpha * Math.min(1, age * 12, left * 2.5);
  if (mask & C_SIZE) p.view.scale.set(Math.max(0.01, curveAt(cv, 0, t)));
  else if (p.grow !== undefined) p.view.scale.set(Math.max(0.01, 1 + (p.grow - 1) * t));
  if (mask & C_SPIN) p.view.rotation += curveAt(cv, 12, t) * dt;
  else if (p.spin) p.view.rotation += p.spin * dt;
  if (mask & C_COLOR) p.view.tint = colorAt(cv, 16, t);
}
