import { seededRandom } from './random';
import { Container, Graphics, GraphicsContext, Sprite, Texture, type BLEND_MODES } from 'pixi.js';
import {
  colorAt,
  curveAt,
  pick,
  resolveColor,
  resolveCurve,
  VFX_LIMITS,
  vfxSeconds,
  type VfxBlend,
  type VfxEffect,
  type VfxPart,
  type VfxPriority,
  type VfxSparksPart,
} from '../format/vfx';

/**
 * The visual-effects system (milestone 2, increment D): draws effects (format/vfx.ts), streaks and afterimages.
 *
 * Resources (the D resource policy):
 * - Every high-frequency object is pooled: particles are Sprites over a few textures made once; rings, slashes and
 *   beams are Graphics whose own context is cleared and redrawn (never a new Graphics or context per frame); trails
 *   keep a fixed ring of samples (Float32Array) and one Graphics each; ghosts are pooled Sprites or Graphics.
 * - Ghost Graphics share a context they do not own (the object's, or the system's unit square), so they are made
 *   with `new Graphics(shared)` (no owned context) and destroyed with a plain `destroy()`, never with destroyTree
 *   (which would destroy the shared context: Pixi 8.23 `Graphics.destroy({context: true})`).
 * - `clear()` detaches everything before a scene's layers are destroyed; `destroy()` frees pools and textures
 *   before the app is destroyed. Nothing here registers a listener.
 * - Budgets (counts) are fixed; when one is full, cosmetic effects give way to normal ones and both to critical
 *   ones, and every drop is counted for the lab.
 */

/** What the system asks of the game. Game implements it. */
export interface VfxHost {
  readonly light: boolean;
  readonly time: number;
  reducedMotion(): boolean;
  /** The world layer or the screen layer. */
  vfxLayer(fixed: boolean): Container;
  screenSize(): { width: number; height: number };
  shakeView(strength: number, axis: 'both' | 'side' | 'up'): void;
  hitstopFor(seconds: number): void;
  punchView(amount: number): void;
  flashObject(e: VfxEntity, color: string, seconds: number): void;
  soundFx(name: string, volume?: number): void;
  floatText(e: VfxEntity, text: string, color: string, size: number): void;
}

/** What the system reads of an object. */
export interface VfxEntity {
  x: number;
  y: number;
  width: number;
  height: number;
  view: Container;
  visible: boolean;
  alive: boolean;
  facing: 1 | -1;
  dashLeft?: number;
  def: { id: string; fixed?: boolean };
}

export interface VfxPlay {
  x: number;
  y: number;
  /** Radians: 0 right, π/2 down. */
  angle: number;
  /** The end of a beam. */
  to: { x: number; y: number } | null;
  /** The object it is on: ghosts, flashes and text need one; `follow` keeps rings and slashes on it. */
  entity: VfxEntity | null;
  follow: boolean;
  fixed: boolean;
  color: number;
  scale: number;
  owner: string | null;
  /** Sequence run identity, independent of the human-readable owner label. */
  runId?: number;
  name: string;
  /**
   * Played by the engine for one of its moments under meta.vfx (not by the game's rules). A moment's effect yields to
   * the game's admitted explicit effect of the same kind on the same object in one action execution, so
   * a rule that plays its own defeat beside a destroy shows one defeat, not two; a slash beside it still layers.
   */
  moment?: boolean;
  /** The library preset the effect is made from ("defeat" for a game effect made from it); none for parts only. */
  kind?: string;
}

export const VFX_BUDGET = {
  particles: 480,
  shapes: 48,
  ghosts: 64,
  trails: 24,
  effects: 64,
  /** Delayed parts and running emissions waiting. */
  pending: 96,
  /** Samples one trail keeps (a fixed ring). */
  samples: 48,
  /** Essential warning primitives have their own fixed reserve. */
  warnings: 32,
} as const;
/** A critical effect may go this far past a full budget rather than be dropped. */
const CRITICAL_ROOM = 1.25;
/** Pool sizes kept for reuse (beyond them, released objects are destroyed). */
const POOL = { particles: 480, shapes: 48, ghosts: 64 } as const;
const RANK: Record<VfxPriority, number> = { cosmetic: 0, normal: 1, critical: 2 };
const TEX = 32;
/** A sample of a trail further than this from the one before (px) starts a new line: a teleport draws no line. */
export const TRAIL_BREAK = 260;
/** Screen tints closer together than this (s) are skipped: never more than about three flashes a second. */
const SCREEN_GAP = 0.34;

interface EssentialWarning {
  id: number;
  at: VfxPlay;
  part: Extract<VfxPart, { kind: 'ring' | 'beam' }>;
  g: Graphics;
  born: number;
  curves: Float32Array;
  fed?: number;
  progress?: number;
}

interface Instance {
  id: number;
  name: string;
  owner: string | null;
  runId: number | undefined;
  priority: VfxPriority;
  x: number;
  y: number;
  angle: number;
  to: { x: number; y: number } | null;
  entity: VfxEntity | null;
  follow: boolean;
  fixed: boolean;
  main: number;
  scale: number;
  live: number;
  answered: boolean;
  born: number;
  moment: boolean;
  kind: string | undefined;
}

interface Piece {
  sprite: Sprite;
  inst: Instance | null;
  x: number;
  y: number;
  dx: number;
  dy: number;
  speed: number;
  gy: number;
  gravity: number;
  life: number;
  span: number;
  stretch: boolean;
  /** size 0–3, alpha 4–7, speed 8–11, spin 12–15, colour 16–19. */
  cv: Float32Array;
  dead: boolean;
  rank: number;
}

interface Shape {
  g: Graphics;
  inst: Instance | null;
  part: VfxPart | null;
  age: number;
  span: number;
  /** radius 0–3, width 4–7, alpha 8–11, colour 12–15. */
  cv: Float32Array;
  dead: boolean;
  rank: number;
}

interface Pending {
  inst: Instance;
  part: VfxPart;
  at: number;
  /** A sparks part letting pieces out over its seconds: how many so far, of how many, how long it has run. */
  emit?: { done: number; total: number; ran: number; rate: Float32Array };
}

interface Ghost {
  view: Sprite | Graphics;
  kind: 'sprite' | 'graphics';
  owner: VfxEntity | null;
  /** Whether its context is the owner's (released at once if the owner goes) or the system's unit square. */
  sharesOwner: boolean;
  age: number;
  span: number;
  alpha: number;
  inst: Instance | null;
}

export interface StreakSettings {
  color: string;
  endColor?: string;
  width: number;
  seconds: number;
  blend?: VfxBlend;
  minDistance?: number;
}

interface Trail {
  g: Graphics;
  owner: VfxEntity;
  /** x, y, time of each sample, and whether a sample starts a new line (after a teleport). */
  buf: Float32Array;
  breaks: Uint8Array;
  head: number;
  count: number;
  settings: StreakSettings;
  color: number;
  end: number;
  /** The owner is gone or the behavior stopped: it only fades now. */
  orphan: boolean;
  /** The time it was last fed (an object that stops asking stops being followed). */
  fed: number;
  fixed: boolean;
  /** Last drawing, for the lab: pieces drawn and the longest one (a teleport must never draw a long one). */
  segments: number;
  longest: number;
}

export interface VfxReading {
  warnings: { active: number; visible: number; capacity: number; admitted: number; degraded: number; unrepresented: number; coalesced: number; indicators: { source: string | null; to: { x: number; y: number } | null; progress: number | null; visible: boolean }[] };
  effects: number;
  byName: Record<string, number>;
  owners: Record<string, number>;
  particles: number;
  shapes: number;
  ghosts: number;
  trails: number;
  samples: number;
  pending: number;
  pools: { particles: number; shapes: number; ghosts: number };
  budget: typeof VFX_BUDGET & { particlesNow: number };
  dropped: { particles: number; shapes: number; ghosts: number; effects: number; screen: number; pending: number; pendingReplaced: number; criticalOverBudget: number };
  started: number;
  released: number;
  /** Engine-moment effects that gave way to the game's own effect on the same object. */
  yielded: number;
  arbitrationOverflow: number;
  screenFlash: { admitted: number; rejected: number; nextAllowedAt: number | null };
  recent: { name: string; x: number; y: number; owner: string | null; at: number }[];
  /** The first 8 trails: whose, samples kept, pieces drawn, the longest piece (px), fading only. */
  trailList: { owner: string; samples: number; segments: number; longest: number; orphan: boolean }[];
}

const blendOf = (b: VfxBlend | undefined): BLEND_MODES => (b === 'add' ? 'add' : b === 'screen' ? 'screen' : b === 'multiply' ? 'multiply' : 'normal');

export class VfxSystem {
  private readonly front = new Container();
  private readonly hudFront = new Container();
  private readonly screenTint = new Graphics();
  private textures: Record<'dot' | 'star' | 'ring', Texture> | null = null;
  /** The unit square ghosts of objects that are neither pictures nor shapes are drawn with (shared, owned here). */
  private readonly boxContext = new GraphicsContext().rect(-0.5, -0.5, 1, 1).fill(0xffffff);
  /** What a pooled ghost Graphics points at while unused, so it never holds a destroyed object's context. */
  private readonly emptyContext = new GraphicsContext();

  private readonly warnings: EssentialWarning[] = [];
  private readonly warningPool: Graphics[] = [];
  private readonly attackWarnings = new Map<VfxEntity, EssentialWarning>();
  private readonly warningStats = { admitted: 0, degraded: 0, unrepresented: 0, coalesced: 0 };
  private instances: Instance[] = [];
  private pieces: Piece[] = [];
  private shapes: Shape[] = [];
  private pending: Pending[] = [];
  private ghosts: Ghost[] = [];
  private readonly trails = new Map<VfxEntity, Trail>();
  private readonly piecePool: Piece[] = [];
  private readonly shapePool: Shape[] = [];
  private readonly spriteGhostPool: Sprite[] = [];
  private readonly graphicsGhostPool: Graphics[] = [];
  private readonly trailPool: Graphics[] = [];
  /** Afterimage clocks per object. */
  private readonly ghostClock = new WeakMap<VfxEntity, number>();
  private nextId = 1;
  private screenReservedUntil = -Infinity;
  private screenAdmissions = 0;
  private screen = { left: 0, span: 0, alpha: 0, lastAt: -Infinity };
  private readonly dropped = { particles: 0, shapes: 0, ghosts: 0, effects: 0, screen: 0, pending: 0, pendingReplaced: 0, criticalOverBudget: 0 };
  private started = 0;
  private released = 0;
  /** Moment effects that gave way to the game's own effect on the same object (see VfxPlay.moment). */
  private yielded = 0;
  /** Deferred automatic feedback and accepted explicit kinds in the current action execution. */
  private eventDepth = 0;
  private eventMoments: { effect: VfxEffect; at: VfxPlay }[] = [];
  private eventExplicit: { entity: VfxEntity; kind: string; runId: number | undefined }[] = [];
  private arbitrationOverflow = 0;
  private readonly recent: VfxReading['recent'] = [];
  /** Cosmetic randomness is isolated from gameplay. Tests may supply another repeatable source. */
  random: () => number = seededRandom(0x9e3779b9);

  constructor(private readonly host: VfxHost) {
    this.screenTint.alpha = 0;
    this.front.label = 'vfx';
    this.hudFront.label = 'vfx-hud';
    this.hudFront.addChild(this.screenTint);
  }

  private tex(): Record<'dot' | 'star' | 'ring', Texture> {
    if (this.textures) return this.textures;
    const make = (draw: (g: CanvasRenderingContext2D) => void) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = TEX;
      draw(canvas.getContext('2d')!);
      return Texture.from(canvas);
    };
    const h = TEX / 2;
    this.textures = {
      dot: make((g) => {
        const grad = g.createRadialGradient(h, h, 0, h, h, h);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, TEX, TEX);
      }),
      star: make((g) => {
        g.fillStyle = '#fff';
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 ? h * 0.32 : h * 0.98;
          const a = (i * Math.PI) / 4 - Math.PI / 2;
          g.lineTo(h + Math.cos(a) * r, h + Math.sin(a) * r);
        }
        g.closePath();
        g.fill();
      }),
      ring: make((g) => {
        g.strokeStyle = '#fff';
        g.lineWidth = TEX * 0.14;
        g.beginPath();
        g.arc(h, h, h * 0.8, 0, Math.PI * 2);
        g.stroke();
      }),
    };
    return this.textures;
  }

  // ── Starting effects ─────────────────────────────────────────────────────────────────────────────────────────

  /** Starts an effect. Returns its id, or 0 when the budget turned it away (counted in `dropped.effects`). */
  play(effect: VfxEffect, at: VfxPlay): number {
    const priority = effect.priority ?? 'normal';
    if (this.eventDepth > 0 && at.moment) {
      if (this.eventMoments.length >= VFX_BUDGET.pending) {
        this.dropped.effects++;
        const part = this.essentialPart(effect, at);
        if (!part) return 0;
        const id = this.reserveWarning(part, at);
        if (id) this.warningStats.degraded++;
        return id;
      }
      this.eventMoments.push({ effect, at: { ...at } });
      return this.nextId++;
    }
    const warningPart = this.essentialPart(effect, at);
    const warningId = warningPart ? this.reserveWarning(warningPart, at) : 0;
    if (this.instances.length >= VFX_BUDGET.effects) {
      // Room is made by letting go of the oldest effect of a lower priority; failing that it is not started.
      const victim = this.instances.find((i) => RANK[i.priority] < RANK[priority]);
      if (victim) this.releaseInstance(victim);
      else if (priority !== 'critical' || this.instances.length >= VFX_BUDGET.effects * CRITICAL_ROOM) {
        this.dropped.effects++;
        if (priority === 'critical') this.dropped.criticalOverBudget++;
        if (warningId) this.warningStats.degraded++;
        return warningId;
      }
    }
    const inst: Instance = {
      id: this.nextId++,
      name: at.name,
      owner: at.owner,
      runId: at.runId,
      priority,
      x: at.x,
      y: at.y,
      angle: at.angle,
      to: at.to,
      entity: at.entity,
      follow: at.follow,
      fixed: at.fixed,
      main: at.color,
      scale: at.scale,
      live: 0,
      answered: false,
      born: this.host.time,
      moment: !!at.moment,
      kind: at.kind,
    };
    this.instances.push(inst);
    this.started++;
    this.recent.push({ name: at.name, x: Math.round(at.x), y: Math.round(at.y), owner: at.owner, at: Math.round(this.host.time * 100) / 100 });
    if (this.recent.length > 8) this.recent.shift();
    const droppedBefore = this.dropped.particles + this.dropped.shapes + this.dropped.ghosts + this.dropped.pending + this.dropped.screen;
    for (const part of effect.parts.slice(0, VFX_LIMITS.parts)) {
      if (part === warningPart) continue;
      const delay = Math.min(VFX_LIMITS.delay, Math.max(0, part.delay ?? 0));
      if (delay > 0 || (part.kind === 'sparks' && (part.seconds ?? 0) > 0)) this.queue(inst, part, this.host.time + delay);
      else this.start(inst, part);
    }
    if (inst.live === 0) this.finish(inst);
    if (!inst.answered && !warningId) this.dropped.effects++;
    const droppedAfter = this.dropped.particles + this.dropped.shapes + this.dropped.ghosts + this.dropped.pending + this.dropped.screen;
    if (warningId && (droppedAfter > droppedBefore || !effect.parts.includes(warningPart!))) this.warningStats.degraded++;
    if ((inst.answered || warningId) && this.eventDepth > 0 && !at.moment && at.entity && at.kind) {
      const recorded = this.eventExplicit.some((entry) => entry.entity === at.entity && entry.kind === at.kind && entry.runId === at.runId);
      if (!recorded && this.eventExplicit.length < VFX_BUDGET.pending) this.eventExplicit.push({ entity: at.entity, kind: at.kind, runId: at.runId });
      else if (!recorded) this.arbitrationOverflow++;
    }
    return inst.answered ? inst.id : warningId;
  }

  /** Shared admission for D tints and legacy object flashes covering the viewport. */
  admitScreenFlash(seconds: number): boolean {
    if (this.host.time < this.screenReservedUntil) {
      this.dropped.screen++;
      return false;
    }
    this.screenReservedUntil = this.host.time + Math.max(SCREEN_GAP, seconds);
    this.screenAdmissions++;
    return true;
  }

  /** A synchronous rule/action execution is one feedback event. Nested actions share it. */
  beginEvent(): void {
    this.eventDepth++;
  }

  endEvent(): void {
    if (this.eventDepth === 0 || --this.eventDepth > 0) return;
    const moments = this.eventMoments;
    const explicit = this.eventExplicit;
    this.eventMoments = [];
    this.eventExplicit = [];
    for (const { effect, at } of moments) {
      if (at.entity && at.kind && explicit.some((entry) => entry.entity === at.entity && entry.kind === at.kind && entry.runId === at.runId)) this.yielded++;
      else this.play(effect, at);
    }
  }

  /** Refreshes one bounded indicator from an encounter's actual locked aim and remaining phase time. */
  attackWarning(entity: VfxEntity, to: { x: number; y: number }, remaining: number, progress: number, color: string): void {
    let warning = this.attackWarnings.get(entity);
    if (!warning) {
      const part: EssentialWarning['part'] = { kind: 'beam', seconds: Math.max(0.01, remaining), width: 3, color: 'main', alpha: 1 };
      const id = this.reserveWarning(part, {
        x: entity.x + entity.width / 2, y: entity.y + entity.height / 2, angle: 0, to: { ...to },
        entity, follow: true, fixed: !!entity.def.fixed, color: parseInt(color.slice(1), 16), scale: 1,
        owner: null, name: 'attack warning', kind: 'warning',
      });
      if (!id) return;
      warning = this.warnings[this.warnings.length - 1];
      this.attackWarnings.set(entity, warning);
    } else this.warningStats.coalesced++;
    warning.at.to!.x = to.x;
    warning.at.to!.y = to.y;
    warning.part.seconds = Math.max(0.01, remaining);
    warning.born = this.host.time;
    warning.fed = this.host.time;
    warning.progress = Math.max(0, Math.min(1, progress));
  }

  cancelAttackWarning(entity: VfxEntity): void {
    const warning = this.attackWarnings.get(entity);
    if (warning) this.releaseWarning(warning);
  }

  private essentialPart(effect: VfxEffect, at: VfxPlay): EssentialWarning['part'] | undefined {
    if (effect.warning === false || (effect.warning !== true && at.kind !== 'warning')) return undefined;
    const geometry = effect.parts.find((p): p is EssentialWarning['part'] => p.kind === 'ring' || p.kind === 'beam');
    if (geometry) return geometry;
    // A warning composed only of particles/ghosts still identifies its threatening source.
    // This outline communicates source identity, without claiming an authored attack area.
    const duration = Math.max(0.1, vfxSeconds(effect));
    return { kind: 'ring', seconds: Math.min(VFX_LIMITS.delay + VFX_LIMITS.seconds * 2, duration), radius: Math.max(8, Math.max(at.entity?.width ?? 16, at.entity?.height ?? 16) / 2), width: 3, color: 'main', alpha: 1 };
  }

  /** One essential primitive per warning, independent of decorative instances, parts and particles. */
  private reserveWarning(part: EssentialWarning['part'], at: VfxPlay): number {
    if (this.warnings.length >= VFX_BUDGET.warnings || (part.kind === 'beam' && !at.to)) {
      this.warningStats.unrepresented++;
      return 0;
    }
    const curves = new Float32Array(16);
    resolveCurve(part.kind === 'ring' ? part.radius : 0, 20, this.random, curves, 0, at.scale);
    resolveCurve(part.width, 3, this.random, curves, 4, at.scale);
    resolveCurve(part.alpha, 1, this.random, curves, 8);
    resolveColor(part.color, at.color, curves, 12);
    const warning = { id: this.nextId++, at: { ...at }, part, g: this.warningPool.pop() ?? new Graphics(), born: this.host.time, curves };
    this.warnings.push(warning);
    this.warningStats.admitted++;
    this.drawWarning(warning);
    return warning.id;
  }

  private drawWarning(w: EssentialWarning): void {
    const age = this.host.time - w.born - (w.part.delay ?? 0);
    w.g.clear();
    if (age < 0) return;
    const t = Math.min(1, age / w.part.seconds);
    const e = w.at.entity;
    const x = w.at.follow && e?.alive ? e.x + e.width / 2 : w.at.x;
    const y = w.at.follow && e?.alive ? e.y + e.height / 2 : w.at.y;
    const color = colorAt(w.curves, 12, t);
    const width = Math.max(2, curveAt(w.curves, 4, t));
    const alpha = Math.max(0.35, Math.min(1, curveAt(w.curves, 8, t)));
    const path = () => {
      if (w.part.kind === 'ring') w.g.circle(x, y, Math.max(1, curveAt(w.curves, 0, t)));
      else if (w.at.to) {
        w.g.moveTo(x, y).lineTo(w.at.to.x, w.at.to.y);
        if (w.progress !== undefined) {
          const angle = Math.atan2(w.at.to.y - y, w.at.to.x - x);
          const head = Math.min(12, Math.hypot(w.at.to.x - x, w.at.to.y - y) / 3);
          w.g.moveTo(w.at.to.x - Math.cos(angle - 0.5) * head, w.at.to.y - Math.sin(angle - 0.5) * head)
            .lineTo(w.at.to.x, w.at.to.y)
            .lineTo(w.at.to.x - Math.cos(angle + 0.5) * head, w.at.to.y - Math.sin(angle + 0.5) * head);
        }
      }
    };
    path();
    w.g.stroke({ width: width + 3, color: 0x111111, alpha });
    path();
    w.g.stroke({ width, color, alpha });
    if (w.progress !== undefined) {
      const radius = Math.max(10, Math.min(90, Math.max(e?.width ?? 16, e?.height ?? 16) / 2 + 6));
      w.g.circle(x, y, radius).stroke({ width: 3, color: 0xffffff, alpha: 0.35 });
      if (w.progress > 0) w.g.moveTo(x, y - radius).arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * w.progress).stroke({ width: 4, color, alpha: 1 });
    }
    (w.at.fixed ? this.hudFront : this.front).addChild(w.g);
    this.attach(w.at.fixed);
  }

  private releaseWarning(w: EssentialWarning): void {
    this.warnings.splice(this.warnings.indexOf(w), 1);
    if (w.at.entity && this.attackWarnings.get(w.at.entity) === w) this.attackWarnings.delete(w.at.entity);
    w.g.removeFromParent();
    w.g.clear();
    this.warningPool.push(w.g);
    w.at.entity = null;
  }

  private queue(inst: Instance, part: VfxPart, at: number): void {
    if (this.pending.length >= VFX_BUDGET.pending) {
      const victim = this.pending.findIndex((q) => RANK[q.inst.priority] < RANK[inst.priority]);
      if (victim < 0) {
        this.dropped.pending++;
        this.dropped.criticalOverBudget += inst.priority === 'critical' ? 1 : 0;
        return;
      }
      this.dropped.pendingReplaced++;
      const [removed] = this.pending.splice(victim, 1);
      this.done(removed.inst);
    }
    let emit: Pending['emit'];
    if (part.kind === 'sparks' && (part.seconds ?? 0) > 0) {
      const rate = new Float32Array(4);
      resolveCurve(part.rate, 1, this.random, rate, 0);
      emit = { done: 0, total: this.countOf(part), ran: 0, rate };
    }
    this.pending.push({ inst, part, at, emit });
    inst.answered = true;
    inst.live++;
  }

  private countOf(part: VfxSparksPart): number {
    let n = Math.round(pick(part.count, this.random, 1));
    if (this.host.light) n = Math.ceil(n / 2);
    return Math.max(0, Math.min(VFX_LIMITS.sparks, n));
  }

  /** One part, now. */
  private start(inst: Instance, part: VfxPart): void {
    const reduced = this.host.reducedMotion();
    const e = inst.entity && inst.entity.alive ? inst.entity : null;
    switch (part.kind) {
      case 'sparks': {
        const n = this.countOf(part);
        for (let i = 0; i < n; i++) this.spark(inst, part);
        break;
      }
      case 'glow': {
        const p = this.takePiece(inst);
        if (!p) break;
        const s = inst.scale;
        p.sprite.texture = this.tex().dot;
        p.sprite.blendMode = blendOf(part.blend ?? 'add');
        p.x = inst.x;
        p.y = inst.y;
        p.dx = p.dy = p.speed = p.gy = p.gravity = 0;
        p.life = p.span = Math.max(0.01, part.seconds);
        p.stretch = false;
        resolveCurve(part.radius, 20, this.random, p.cv, 0, 2 * s);
        resolveCurve(part.alpha, 1, this.random, p.cv, 4);
        resolveCurve(0, 0, this.random, p.cv, 8);
        resolveCurve(0, 0, this.random, p.cv, 12);
        resolveColor(part.color, inst.main, p.cv, 16);
        this.drawPiece(p);
        break;
      }
      case 'ring':
      case 'slash':
      case 'beam': {
        if (part.kind === 'beam' && !inst.to) break;
        const sh = this.takeShape(inst, part);
        if (!sh) break;
        const s = inst.scale;
        sh.span = Math.max(0.01, part.seconds);
        if (part.kind === 'ring' || part.kind === 'slash') resolveCurve(part.radius, 20, this.random, sh.cv, 0, s);
        resolveCurve(part.width, 4, this.random, sh.cv, 4, s);
        resolveCurve(part.alpha, 1, this.random, sh.cv, 8);
        resolveColor(part.color, inst.main, sh.cv, 12);
        sh.g.blendMode = blendOf(part.blend);
        this.drawShape(sh);
        break;
      }
      case 'ghost':
        if (e && e.visible) this.ghostOf(e, part.seconds, part.color, part.alpha ?? 0.6, inst);
        break;
      case 'shake':
        if (!reduced) {
          inst.answered = true;
          this.host.shakeView(Math.min(VFX_LIMITS.shake, part.strength * Math.min(2, inst.scale)), part.axis ?? 'both');
        }
        break;
      case 'hitstop':
        if (!reduced) {
          inst.answered = true;
          this.host.hitstopFor(Math.min(VFX_LIMITS.hitstop, part.seconds));
        }
        break;
      case 'punch':
        if (!reduced) {
          inst.answered = true;
          this.host.punchView(Math.min(VFX_LIMITS.punch, part.amount));
        }
        break;
      case 'flash':
        if (e) {
          inst.answered = true;
          this.host.flashObject(e, part.color === 'main' ? hex(inst.main) : part.color, Math.min(VFX_LIMITS.seconds, part.seconds));
        }
        break;
      case 'screen': {
        // Never more than about three flashes a second, never past half opacity; a soft tint under reduced motion.
        const now = this.host.time;
        if (!this.admitScreenFlash(part.seconds)) break;
        inst.answered = true;
        this.screen = { left: part.seconds, span: part.seconds, alpha: Math.min(reduced ? 0.06 : VFX_LIMITS.screenAlpha, part.alpha), lastAt: now };
        const { width, height } = this.host.screenSize();
        this.screenTint.clear().rect(-40, -40, width + 80, height + 80).fill(part.color === 'main' ? inst.main : part.color);
        this.screenTint.alpha = this.screen.alpha;
        this.attach(true);
        break;
      }
      case 'sound':
        inst.answered = true;
        this.host.soundFx(part.sound, part.volume);
        break;
      case 'text':
        if (e) {
          inst.answered = true;
          this.host.floatText(e, part.text, part.color === 'main' ? hex(inst.main) : part.color, part.size);
        }
        break;
    }
  }

  private spark(inst: Instance, part: VfxSparksPart): void {
    const p = this.takePiece(inst);
    if (!p) return;
    const r = this.random;
    const s = inst.scale;
    const spread = (Math.min(180, Math.max(0, part.spread)) * Math.PI) / 180;
    const a = inst.angle + (r() * 2 - 1) * spread;
    p.dx = Math.cos(a);
    p.dy = Math.sin(a);
    const off = (part.offset ?? 0) * s;
    p.x = inst.x + p.dx * off;
    p.y = inst.y + p.dy * off;
    p.speed = pick(part.speed, r, 100) * s;
    p.gy = 0;
    p.gravity = (part.gravity ?? 0) * s;
    p.life = p.span = Math.max(0.01, Math.min(VFX_LIMITS.seconds, pick(part.life, r, 0.3)));
    p.stretch = part.shape === 'spark';
    p.sprite.texture = part.shape === 'square' ? Texture.WHITE : part.shape === 'star' ? this.tex().star : part.shape === 'ring' ? this.tex().ring : this.tex().dot;
    p.sprite.blendMode = blendOf(part.blend);
    p.sprite.rotation = part.shape === 'square' || part.shape === 'star' ? r() * Math.PI : 0;
    resolveCurve(part.size, 4, r, p.cv, 0, s);
    resolveCurve(part.alpha, 1, r, p.cv, 4);
    resolveCurve(part.speedCurve, 1, r, p.cv, 8);
    resolveCurve(part.spin, 0, r, p.cv, 12, Math.PI / 180);
    resolveColor(part.color, inst.main, p.cv, 16);
    this.drawPiece(p);
  }

  // ── Budgets and pools ────────────────────────────────────────────────────────────────────────────────────────

  private particleCap(): number {
    return this.host.light ? VFX_BUDGET.particles / 2 : VFX_BUDGET.particles;
  }

  /** A pooled particle for an effect (or null when the budget is full and nothing of lower priority can give way). */
  private takePiece(inst: Instance | null): Piece | null {
    const rank = RANK[inst?.priority ?? 'cosmetic'];
    const cap = this.particleCap();
    if (this.pieces.length >= cap) this.collectDead();
    if (this.pieces.length >= cap) {
      const victim = this.pieces.find((p) => !p.dead && p.rank < rank);
      if (victim) {
        this.killPiece(victim);
        this.collectDead();
      }
      else if (rank < 2 || this.pieces.length >= cap * CRITICAL_ROOM) {
        this.dropped.particles++;
        if (rank === 2) this.dropped.criticalOverBudget++;
        return null;
      }
    }
    const p = this.piecePool.pop() ?? { sprite: new Sprite(Texture.WHITE), inst: null, x: 0, y: 0, dx: 0, dy: 0, speed: 0, gy: 0, gravity: 0, life: 0, span: 1, stretch: false, cv: new Float32Array(20), dead: false, rank: 0 };
    p.sprite.anchor.set(0.5);
    p.sprite.rotation = 0;
    p.sprite.visible = true;
    p.dead = false;
    p.inst = inst;
    p.rank = rank;
    if (inst) {
      inst.live++;
      inst.answered = true;
    }
    this.pieces.push(p);
    (inst?.fixed ? this.hudFront : this.front).addChild(p.sprite);
    this.attach(!!inst?.fixed);
    return p;
  }

  private takeShape(inst: Instance, part: VfxPart): Shape | null {
    const rank = RANK[inst.priority];
    if (this.shapes.length >= VFX_BUDGET.shapes) this.collectDead();
    if (this.shapes.length >= VFX_BUDGET.shapes) {
      const victim = this.shapes.find((s) => !s.dead && s.rank < rank);
      if (victim) {
        this.killShape(victim);
        this.collectDead();
      }
      else if (rank < 2 || this.shapes.length >= VFX_BUDGET.shapes * CRITICAL_ROOM) {
        this.dropped.shapes++;
        if (rank === 2) this.dropped.criticalOverBudget++;
        return null;
      }
    }
    const sh = this.shapePool.pop() ?? { g: new Graphics(), inst, part, age: 0, span: 1, cv: new Float32Array(16), dead: false, rank };
    sh.g.visible = true;
    sh.g.alpha = 1;
    sh.inst = inst;
    sh.part = part;
    sh.age = 0;
    sh.dead = false;
    sh.rank = rank;
    const g = sh.g;
    inst.live++;
    inst.answered = true;
    this.shapes.push(sh);
    (inst.fixed ? this.hudFront : this.front).addChild(g);
    this.attach(inst.fixed);
    return sh;
  }

  private killPiece(p: Piece): void {
    if (p.dead) return;
    p.dead = true;
    p.sprite.removeFromParent();
    if (p.inst) this.done(p.inst);
    p.inst = null;
  }

  private killShape(s: Shape): void {
    if (s.dead) return;
    s.dead = true;
    s.g.removeFromParent();
    s.g.clear();
    if (s.inst) this.done(s.inst);
    s.inst = null;
    s.part = null;
  }

  /** Admission also collects dead entries, since many requests can arrive before the next update. */
  private collectDead(): void {
    let live = 0;
    for (const p of this.pieces) {
      if (!p.dead) this.pieces[live++] = p;
      else if (this.piecePool.length < POOL.particles) this.piecePool.push(p);
      else p.sprite.destroy();
    }
    this.pieces.length = live;
    live = 0;
    for (const s of this.shapes) {
      if (!s.dead) this.shapes[live++] = s;
      else if (this.shapePool.length < POOL.shapes) this.shapePool.push(s);
      else s.g.destroy();
    }
    this.shapes.length = live;
  }

  private done(inst: Instance): void {
    if (--inst.live <= 0) this.finish(inst);
  }

  private finish(inst: Instance): void {
    const i = this.instances.indexOf(inst);
    if (i >= 0) {
      this.instances.splice(i, 1);
      this.released++;
    }
  }

  /** Keeps the effect layers on top of the world and the screen layer (objects are added after them). */
  private attach(fixed: boolean): void {
    const layer = this.host.vfxLayer(fixed);
    const c = fixed ? this.hudFront : this.front;
    if (c.parent !== layer || layer.children[layer.children.length - 1] !== c) layer.addChild(c);
  }

  // ── Drawing ──────────────────────────────────────────────────────────────────────────────────────────────────

  private drawPiece(p: Piece): void {
    const t = 1 - p.life / p.span;
    const sp = p.sprite;
    const size = Math.max(0, curveAt(p.cv, 0, t));
    const k = size / TEX;
    sp.position.set(p.x, p.y);
    sp.alpha = Math.max(0, Math.min(1, curveAt(p.cv, 4, t)));
    sp.tint = colorAt(p.cv, 16, t);
    if (p.stretch) {
      // A spark is drawn long along the way it flies, longer the faster it goes.
      const v = p.speed * curveAt(p.cv, 8, t);
      sp.rotation = Math.atan2(p.dy * v + p.gy, p.dx * v) + Math.PI / 2;
      sp.scale.set(k, k * (1.5 + Math.min(4, Math.abs(v) / 160)));
    } else if (sp.texture === Texture.WHITE) sp.scale.set(size);
    else sp.scale.set(k);
  }

  private drawShape(sh: Shape): void {
    const { g, inst, part } = sh;
    if (!inst || !part) return;
    const t = Math.min(1, sh.age / sh.span);
    const alpha = Math.max(0, Math.min(1, curveAt(sh.cv, 8, t)));
    const color = colorAt(sh.cv, 12, t);
    const width = Math.max(0, curveAt(sh.cv, 4, t));
    const radius = Math.max(0, curveAt(sh.cv, 0, t));
    g.clear();
    if (inst.follow && inst.entity?.alive) {
      inst.x = inst.entity.x + inst.entity.width / 2;
      inst.y = inst.entity.y + inst.entity.height / 2;
    }
    if (part.kind === 'ring') {
      const sides = part.sides ?? 0;
      if (sides >= 3) {
        const pts: number[] = [];
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
          pts.push(inst.x + Math.cos(a) * radius, inst.y + Math.sin(a) * radius);
        }
        g.poly(pts);
      } else g.circle(inst.x, inst.y, radius);
      if (part.fill || width <= 0) g.fill({ color, alpha });
      else g.stroke({ width, color, alpha });
    } else if (part.kind === 'slash') {
      this.drawSlash(g, sh, part, t, radius, width, alpha, color);
    } else if (part.kind === 'beam' && inst.to) {
      const dx = inst.to.x - inst.x;
      const dy = inst.to.y - inst.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * width * 0.5;
      const ny = (dx / len) * width * 0.5;
      // A wide soft band and a bright narrow core.
      g.poly([inst.x, inst.y, inst.to.x + nx, inst.to.y + ny, inst.to.x - nx, inst.to.y - ny]).fill({ color, alpha: alpha * 0.45 });
      g.poly([inst.x, inst.y, inst.to.x + nx * 0.35, inst.to.y + ny * 0.35, inst.to.x - nx * 0.35, inst.to.y - ny * 0.35]).fill({ color: 0xffffff, alpha });
    }
  }

  /**
   * A slash: a crescent of `arc` degrees around the origin, centred on the effect's direction. It sweeps from its
   * start to its end over the first 40% of its life; it is thin at its tail and full width at its head. Drawn as
   * three fills (the body, a brighter core along the leading half, the edge line), so there are no seams.
   */
  private drawSlash(g: Graphics, sh: Shape, part: Extract<VfxPart, { kind: 'slash' }>, t: number, radius: number, width: number, alpha: number, color: number): void {
    const inst = sh.inst;
    if (!inst) return;
    const arc = (Math.min(360, Math.max(10, part.arc)) * Math.PI) / 180;
    const dir = inst.angle + ((part.turn ?? 0) * Math.PI) / 180;
    const sign = part.flip ? -1 : 1;
    const start = dir - (sign * arc) / 2;
    let swept = Math.min(1, t / 0.4);
    if (part.sweep === false || this.host.reducedMotion()) swept = 1;
    else if (part.sweepSeconds !== undefined) {
      const entrance = Math.min(1 / 120, part.sweepSeconds * 0.2);
      swept = Math.min(1, (sh.age + entrance) / part.sweepSeconds);
    }
    if (swept <= 0 || width <= 0 || alpha <= 0) return;
    const STEPS = 18;
    const widthAt = (u: number, k: number) => {
      const base = width * k * Math.pow(u, 0.8);
      if (part.taper === undefined) return base * (u > 0.92 ? Math.sqrt((1 - u) / 0.08) * 0.6 + 0.4 : 1);
      if (part.taper === 0) return base;
      return base * Math.sin(Math.min(1, Math.max(0, (1 - u) / part.taper)) * Math.PI / 2);
    };
    const crescent = (from: number, k: number) => {
      // Outer edge forward, inner edge back: one closed polygon.
      const pts: number[] = [];
      const back: number[] = [];
      for (let i = 0; i <= STEPS; i++) {
        const u = from + ((1 - from) * i) / STEPS;
        const a = start + sign * arc * swept * u;
        // Thin at the tail, full at the head, rounded off at the very tip.
        const w = widthAt(u, k);
        const cx = Math.cos(a);
        const cy = Math.sin(a);
        pts.push(inst.x + cx * (radius + w / 2), inst.y + cy * (radius + w / 2));
        back.push(inst.x + cx * (radius - w / 2), inst.y + cy * (radius - w / 2));
      }
      for (let i = back.length - 2; i >= 0; i -= 2) pts.push(back[i], back[i + 1]);
      return pts;
    };
    g.poly(crescent(0, 1)).fill({ color, alpha: alpha * 0.6 });
    g.poly(crescent(0.45, 0.55)).fill({ color: mixPacked(color, 0xffffff, 0.6), alpha });
    if (part.edge) {
      const edge = parseInt(part.edge.slice(1), 16);
      const outerRadius = (u: number) => radius + (part.taper === undefined ? width : widthAt(u, 1)) / 2;
      const from = 0.35;
      const r = outerRadius(from);
      g.moveTo(inst.x + Math.cos(start + sign * arc * swept * from) * r, inst.y + Math.sin(start + sign * arc * swept * from) * r);
      for (let i = 1; i <= 10; i++) {
        const u = from + ((1 - from) * i) / 10;
        const a = start + sign * arc * swept * u;
        const edgeRadius = outerRadius(u);
        g.lineTo(inst.x + Math.cos(a) * edgeRadius, inst.y + Math.sin(a) * edgeRadius);
      }
      g.stroke({ width: Math.max(1, width * 0.14), color: Number.isFinite(edge) ? edge : 0xffffff, alpha });
    }
  }

  // ── Afterimages ──────────────────────────────────────────────────────────────────────────────────────────────

  /**
   * One ghost of an object, behind it, fading over `seconds`. A picture's ghost shows its current frame (the same
   * texture, shared, never destroyed); a shape's shares its drawing (released at once if the shape goes); anything
   * else is a plain silhouette of its box. Never a gameplay object: nothing touches it, no rule sees it.
   */
  ghostOf(e: VfxEntity, seconds: number, color: string | undefined, alpha: number, inst: Instance | null = null, maxPerOwner: number = VFX_LIMITS.afterimageCount): boolean {
    const view = e.view;
    if (!view || !this.resourceAlive(view) || !view.parent) return false;
    // At most this many of one object at once: the oldest goes.
    const rank = RANK[inst?.priority ?? 'cosmetic'];
    let mine = 0;
    let oldest: Ghost | null = null;
    for (const g of this.ghosts) {
      if (g.owner !== e) continue;
      mine++;
      if (RANK[g.inst?.priority ?? 'cosmetic'] <= rank && (!oldest || g.age > oldest.age)) oldest = g;
    }
    if (mine >= maxPerOwner) {
      if (!oldest) {
        this.dropped.ghosts++;
        return false;
      }
      this.releaseGhost(oldest);
    }
    if (this.ghosts.length >= VFX_BUDGET.ghosts) {
      const victim = this.ghosts.find((g) => RANK[g.inst?.priority ?? 'cosmetic'] < rank);
      if (victim) this.releaseGhost(victim);
      else {
        this.dropped.ghosts++;
        return false;
      }
    }
    let ghost: Ghost;
    if (view instanceof Sprite && !(view.texture as Texture | null)?.destroyed) {
      const s = this.spriteGhostPool.pop() ?? new Sprite();
      s.texture = view.texture;
      s.anchor.copyFrom(view.anchor);
      s.tint = color ? parseInt(color.slice(1), 16) : view.tint;
      ghost = { view: s, kind: 'sprite', owner: e, sharesOwner: false, age: 0, span: seconds, alpha, inst };
    } else {
      const g = this.graphicsGhostPool.pop() ?? new Graphics(this.emptyContext);
      const own = view instanceof Graphics && !view.context.destroyed;
      g.context = own ? (view as Graphics).context : this.boxContext;
      g.tint = color ? parseInt(color.slice(1), 16) : own ? (view as Graphics).tint : 0xffffff;
      ghost = { view: g, kind: 'graphics', owner: e, sharesOwner: own, age: 0, span: seconds, alpha, inst };
    }
    const v = ghost.view;
    v.position.copyFrom(view.position);
    v.rotation = view.rotation;
    v.skew.copyFrom(view.skew);
    v.blendMode = 'normal';
    if (ghost.kind === 'graphics' && !ghost.sharesOwner) {
      // The box silhouette: a unit square scaled to the object.
      v.pivot.set(0, 0);
      v.scale.set(e.width, e.height);
      v.position.set(e.x + e.width / 2, e.y + e.height / 2);
    } else {
      v.pivot.copyFrom(view.pivot);
      v.scale.copyFrom(view.scale);
    }
    v.alpha = alpha;
    v.visible = true;
    const layer = view.parent!;
    layer.addChildAt(v, layer.getChildIndex(view));
    this.ghosts.push(ghost);
    if (inst) {
      inst.live++;
      inst.answered = true;
    }
    return true;
  }

  /** An afterimage behavior's turn: a ghost every `every` seconds while it applies. */
  afterimage(e: VfxEntity, every: number, seconds: number, count: number, color: string | undefined, alpha: number, dt: number, on: boolean): void {
    const left = (this.ghostClock.get(e) ?? 0) - dt;
    if (!on || !e.visible) {
      this.ghostClock.set(e, 0);
      return;
    }
    if (left > 0) {
      this.ghostClock.set(e, left);
      return;
    }
    this.ghostClock.set(e, Math.max(0.02, every));
    this.ghostOf(e, Math.max(0.05, seconds), color || undefined, alpha, null, Math.max(1, Math.min(VFX_LIMITS.afterimageCount, count)));
  }

  private resourceAlive(view: Container): boolean {
    if (view.destroyed) return false;
    if (view instanceof Sprite) return !view.texture.destroyed && !view.texture.source.destroyed;
    return !(view instanceof Graphics) || !view.context.destroyed;
  }

  private releaseGhost(g: Ghost): void {
    const i = this.ghosts.indexOf(g);
    if (i < 0) return;
    this.ghosts.splice(i, 1);
    this.returnGhost(g);
  }

  private returnGhost(g: Ghost): void {
    g.view.removeFromParent();
    if (g.inst) this.done(g.inst);
    g.inst = null;
    g.owner = null;
    if (g.view.destroyed) return;
    if (g.kind === 'sprite') {
      const s = g.view as Sprite;
      s.texture = Texture.EMPTY;
      if (this.spriteGhostPool.length + this.graphicsGhostPool.length < POOL.ghosts) this.spriteGhostPool.push(s);
      else s.destroy();
    } else {
      const gr = g.view as Graphics;
      // Never keeps another object's drawing while unused; destroyed plainly (its context is not its own).
      gr.context = this.emptyContext;
      if (this.spriteGhostPool.length + this.graphicsGhostPool.length < POOL.ghosts) this.graphicsGhostPool.push(gr);
      else gr.destroy();
    }
  }

  // ── Trails ───────────────────────────────────────────────────────────────────────────────────────────────────

  /**
   * A streak behavior's turn: the object is followed while `on`. A sample is kept when it has moved `minDistance`
   * since the last (so a trail looks the same at 30 and at 120 frames a second); a jump further than TRAIL_BREAK
   * starts a new line instead of drawing one across the screen. Samples older than `seconds` are not drawn.
   */
  streak(e: VfxEntity, settings: StreakSettings, on: boolean): void {
    let trail = this.trails.get(e);
    if (!trail) {
      if (!on || !e.visible) return;
      if (this.trails.size >= VFX_BUDGET.trails) {
        this.dropped.shapes++;
        return;
      }
      const g = this.trailPool.pop() ?? new Graphics();
      g.visible = true;
      trail = {
        g,
        owner: e,
        buf: new Float32Array(VFX_BUDGET.samples * 3),
        breaks: new Uint8Array(VFX_BUDGET.samples),
        head: 0,
        count: 0,
        settings,
        color: 0,
        end: 0,
        orphan: false,
        fed: this.host.time,
        fixed: !!e.def.fixed,
        segments: 0,
        longest: 0,
      };
      this.trails.set(e, trail);
    }
    trail.settings = settings;
    trail.color = parseInt((settings.color || '#ffffff').slice(1), 16);
    trail.end = settings.endColor ? parseInt(settings.endColor.slice(1), 16) : trail.color;
    trail.fed = this.host.time;
    if (!on || !e.visible) {
      trail.orphan = true;
      return;
    }
    if (trail.orphan) {
      // A new activation starts a separate ribbon, even if the previous samples are still fading.
      trail.count = 0;
      trail.head = 0;
    }
    trail.orphan = false;
    const x = e.x + e.width / 2;
    const y = e.y + e.height / 2;
    const n = VFX_BUDGET.samples;
    const last = (trail.head - 1 + n) % n;
    const lx = trail.buf[last * 3];
    const ly = trail.buf[last * 3 + 1];
    const far = trail.count > 0 ? Math.hypot(x - lx, y - ly) : Infinity;
    const min = Math.max(1, settings.minDistance ?? 6);
    if (trail.count > 0 && far < min) return;
    trail.buf[trail.head * 3] = x;
    trail.buf[trail.head * 3 + 1] = y;
    trail.buf[trail.head * 3 + 2] = this.host.time;
    trail.breaks[trail.head] = trail.count === 0 || far > TRAIL_BREAK ? 1 : 0;
    trail.head = (trail.head + 1) % n;
    trail.count = Math.min(n, trail.count + 1);
  }

  private drawTrail(tr: Trail): void {
    const g = tr.g;
    g.clear();
    const life = Math.max(0.02, Math.min(VFX_LIMITS.streakSeconds, tr.settings.seconds));
    const now = this.host.time;
    const n = VFX_BUDGET.samples;
    const width = Math.min(VFX_LIMITS.streakWidth, tr.settings.width);
    // Newest first: the object itself is the head while it is there and visible.
    let px = NaN;
    let py = NaN;
    let pa = 0;
    let pw = 0;
    if (!tr.orphan && tr.owner.alive && tr.owner.visible) {
      px = tr.owner.x + tr.owner.width / 2;
      py = tr.owner.y + tr.owner.height / 2;
      pa = 1;
      pw = width;
    }
    let drawn = 0;
    let longest = 0;
    let headBreak = false;
    for (let k = 0; k < tr.count; k++) {
      const i = (tr.head - 1 - k + n * 2) % n;
      const age = now - tr.buf[i * 3 + 2];
      if (age >= life) break;
      const x = tr.buf[i * 3];
      const y = tr.buf[i * 3 + 1];
      const u = 1 - age / life;
      const w = width * u;
      if (px === px && !headBreak && Math.hypot(px - x, py - y) <= TRAIL_BREAK) {
        const dx = x - px;
        const dy = y - py;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const color = u >= 0.999 ? tr.color : mixPacked(tr.end, tr.color, u);
        g.poly([px + nx * pw * 0.5, py + ny * pw * 0.5, x + nx * w * 0.5, y + ny * w * 0.5, x - nx * w * 0.5, y - ny * w * 0.5, px - nx * pw * 0.5, py - ny * pw * 0.5]).fill({ color, alpha: Math.max(0, Math.min(1, (pa + u) / 2)) });
        drawn++;
        if (len > longest) longest = len;
      }
      // A sample that started a line joins nothing older.
      headBreak = tr.breaks[i] === 1;
      px = x;
      py = y;
      pa = u;
      pw = w;
    }
    tr.segments = drawn;
    tr.longest = Math.round(longest);
    g.blendMode = blendOf(tr.settings.blend);
    if (drawn > 0 && !g.parent) {
      const owner = tr.owner.view;
      const layer = this.host.vfxLayer(tr.fixed);
      if (owner.parent === layer && !tr.orphan) layer.addChildAt(g, layer.getChildIndex(owner));
      else layer.addChild(g);
    }
  }

  // ── Each frame ───────────────────────────────────────────────────────────────────────────────────────────────

  /** Moves everything by `dt` of game time: nothing moves while the game is paused, frozen for reading, or stopped. */
  step(dt: number): void {
    const now = this.host.time;
    // Delayed parts and emissions over time.
    if (this.pending.length) {
      let w = 0;
      for (let i = 0; i < this.pending.length; i++) {
        const q = this.pending[i];
        let keep = true;
        if (now >= q.at) {
          if (q.emit && q.part.kind === 'sparks') {
            const seconds = Math.max(0.01, q.part.seconds ?? 0);
            q.emit.ran += dt;
            const due = Math.min(q.emit.total, Math.round(q.emit.total * cumulative(q.emit.rate, Math.min(1, q.emit.ran / seconds))));
            for (; q.emit.done < due; q.emit.done++) this.spark(q.inst, q.part);
            keep = q.emit.done < q.emit.total && q.emit.ran < seconds + 1;
          } else {
            this.start(q.inst, q.part);
            keep = false;
          }
          if (!keep) this.done(q.inst);
        }
        if (keep) this.pending[w++] = q;
      }
      this.pending.length = w;
    }
    // Particles.
    let w = 0;
    for (let i = 0; i < this.pieces.length; i++) {
      const p = this.pieces[i];
      if (!p.dead) {
        p.life -= dt;
        if (p.life <= 0) this.killPiece(p);
        else {
          const t = 1 - p.life / p.span;
          const v = p.speed * curveAt(p.cv, 8, t);
          p.gy += p.gravity * dt;
          p.x += p.dx * v * dt;
          p.y += (p.dy * v + p.gy) * dt;
          if (!p.stretch) p.sprite.rotation += curveAt(p.cv, 12, t) * dt;
          this.drawPiece(p);
        }
      }
      if (p.dead) {
        if (this.piecePool.length < POOL.particles) this.piecePool.push(p);
        else p.sprite.destroy();
      } else this.pieces[w++] = p;
    }
    this.pieces.length = w;
    // Rings, slashes, beams.
    w = 0;
    for (let i = 0; i < this.shapes.length; i++) {
      const s = this.shapes[i];
      if (!s.dead) {
        s.age += dt;
        if (s.age >= s.span) this.killShape(s);
        else this.drawShape(s);
      }
      if (s.dead) {
        if (this.shapePool.length < POOL.shapes) this.shapePool.push(s);
        else s.g.destroy();
      } else this.shapes[w++] = s;
    }
    this.shapes.length = w;
    // Ghosts fade.
    w = 0;
    for (let i = 0; i < this.ghosts.length; i++) {
      const g = this.ghosts[i];
      g.age += dt;
      if (g.age >= g.span || !this.resourceAlive(g.view)) {
        this.returnGhost(g);
        continue;
      }
      g.view.alpha = g.alpha * (1 - g.age / g.span);
      this.ghosts[w++] = g;
    }
    this.ghosts.length = w;
    // Trails: an object that stopped asking (its behavior gone, the object gone) only fades, then is let go.
    for (const [owner, tr] of this.trails) {
      if (!tr.orphan && (!owner.alive || !owner.visible || tr.fed !== now)) tr.orphan = true;
      const newest = tr.count ? tr.buf[((tr.head - 1 + VFX_BUDGET.samples) % VFX_BUDGET.samples) * 3 + 2] : -Infinity;
      if (tr.orphan && now - newest >= tr.settings.seconds) {
        this.releaseTrail(owner, tr);
        continue;
      }
      this.drawTrail(tr);
    }
    for (const w of [...this.warnings]) {
      if (now - w.born >= (w.part.delay ?? 0) + w.part.seconds || (w.fed !== undefined && w.fed !== now) || (w.at.entity && (!w.at.entity.alive || !w.at.entity.visible))) this.releaseWarning(w);
      else this.drawWarning(w);
    }
    // The screen tint.
    if (this.screen.left > 0) {
      this.screen.left -= dt;
      this.screenTint.alpha = Math.max(0, this.screen.alpha * (this.screen.left / this.screen.span));
      if (this.screen.left <= 0) this.screenTint.clear();
    }
    if (this.pieces.length || this.shapes.length) this.attach(false);
  }

  private releaseTrail(owner: VfxEntity, tr: Trail): void {
    this.trails.delete(owner);
    tr.g.removeFromParent();
    tr.g.clear();
    if (this.trailPool.length < VFX_BUDGET.trails) this.trailPool.push(tr.g);
    else tr.g.destroy();
  }

  private releaseInstance(inst: Instance): void {
    for (const p of this.pieces) if (p.inst === inst) this.killPiece(p);
    for (const s of this.shapes) if (s.inst === inst) this.killShape(s);
    for (const g of [...this.ghosts]) if (g.inst === inst) this.releaseGhost(g);
    const before = this.pending.length;
    this.pending = this.pending.filter((q) => q.inst !== inst);
    inst.live -= before - this.pending.length;
    this.finish(inst);
  }

  // ── Ownership ────────────────────────────────────────────────────────────────────────────────────────────────

  /** Lets go at once of every effect an owner started (a sequence stopped or restarted: "sequence:<id>"). */
  releaseOwner(owner: string, runId?: number): number {
    const matches = (at: { owner: string | null; runId?: number }) => at.owner === owner && (runId === undefined || at.runId === runId);
    this.eventMoments = this.eventMoments.filter(({ at }) => !matches(at));
    for (const w of [...this.warnings]) if (matches(w.at)) this.releaseWarning(w);
    const mine = this.instances.filter(matches);
    for (const inst of mine) this.releaseInstance(inst);
    return mine.length;
  }

  /**
   * An object is about to be destroyed or redrawn: ghosts that share its drawing go now (the drawing is about to be
   * destroyed); picture ghosts may finish fading (their texture is shared and stays); its trail only fades from now;
   * effects following it stop following.
   */
  forget(e: VfxEntity): void {
    if (!e.alive || !e.visible) for (const w of [...this.warnings]) if (w.at.entity === e) this.releaseWarning(w);
    for (const g of [...this.ghosts]) {
      if (g.owner !== e) continue;
      if (g.sharesOwner) this.releaseGhost(g);
      else g.owner = null;
    }
    const tr = this.trails.get(e);
    if (tr) tr.orphan = true;
    for (const inst of this.instances) {
      if (inst.entity === e) {
        inst.entity = null;
        inst.follow = false;
      }
    }
    this.ghostClock.delete(e);
  }

  /** The scene is ending: everything is let go and detached (the scene's layers are about to be destroyed). */
  clear(): void {
    this.eventMoments = [];
    this.eventExplicit = [];
    for (const w of [...this.warnings]) this.releaseWarning(w);
    for (const p of this.pieces) if (!p.dead) this.killPiece(p);
    for (const p of this.pieces) if (this.piecePool.length < POOL.particles) this.piecePool.push(p);
    else p.sprite.destroy();
    this.pieces = [];
    for (const s of this.shapes) {
      if (!s.dead) this.killShape(s);
      if (this.shapePool.length < POOL.shapes) this.shapePool.push(s);
      else s.g.destroy();
    }
    this.shapes = [];
    for (const g of this.ghosts) this.returnGhost(g);
    this.ghosts = [];
    for (const [owner, tr] of [...this.trails]) this.releaseTrail(owner, tr);
    this.released += this.instances.length;
    this.instances = [];
    this.pending = [];
    this.screen.left = 0;
    this.screenReservedUntil = -Infinity;
    this.screenTint.alpha = 0;
    this.screenTint.clear();
    this.front.removeFromParent();
    this.hudFront.removeFromParent();
  }

  /** The game is ending: pools, layers and the textures made here are destroyed. */
  destroy(): void {
    this.clear();
    for (const g of this.warningPool.splice(0)) g.destroy();
    for (const p of this.piecePool.splice(0)) p.sprite.destroy();
    for (const s of this.shapePool.splice(0)) s.g.destroy();
    for (const g of this.trailPool.splice(0)) g.destroy();
    for (const s of this.spriteGhostPool.splice(0)) s.destroy();
    // Plain destroy: their context is the system's (destroyed just below), never their own.
    for (const g of this.graphicsGhostPool.splice(0)) g.destroy();
    this.screenTint.destroy();
    this.front.destroy();
    this.hudFront.destroy();
    this.boxContext.destroy();
    this.emptyContext.destroy();
    if (this.textures) for (const t of Object.values(this.textures)) t.destroy(true);
    this.textures = null;
  }

  // ── The lab ──────────────────────────────────────────────────────────────────────────────────────────────────

  /** Essential warning extents for bounded UI placement; counts are not GPU-memory bytes. */
  reservedBoxes(): {x:number;y:number;width:number;height:number}[] {
    return this.warnings.filter(w=>w.g.visible && w.g.parent).map(w=>{const b=w.g.getBounds();return{x:b.x,y:b.y,width:b.width,height:b.height};});
  }

  read(): VfxReading {
    const byName: Record<string, number> = {};
    const owners: Record<string, number> = {};
    for (const i of this.instances) {
      byName[i.name] = (byName[i.name] ?? 0) + 1;
      const o = i.owner ?? 'scene';
      owners[o] = (owners[o] ?? 0) + 1;
    }
    let samples = 0;
    for (const tr of this.trails.values()) samples += tr.count;
    return {
      warnings: {
        active: this.warnings.length,
        visible: this.warnings.filter((w) => w.g.parent && w.g.context.instructions.length > 0).length,
        capacity: VFX_BUDGET.warnings,
        ...this.warningStats,
        indicators: this.warnings.slice(0, 8).map((w) => ({
          source: w.at.entity?.def.id ?? null,
          to: w.at.to ? { ...w.at.to } : null,
          progress: w.progress ?? null,
          visible: Boolean(w.g.parent && w.g.context.instructions.length > 0),
        })),
      },
      effects: this.instances.length,
      byName,
      owners,
      particles: this.pieces.length,
      shapes: this.shapes.length,
      ghosts: this.ghosts.length,
      trails: this.trails.size,
      samples,
      pending: this.pending.length,
      pools: { particles: this.piecePool.length, shapes: this.shapePool.length, ghosts: this.spriteGhostPool.length + this.graphicsGhostPool.length },
      budget: { ...VFX_BUDGET, particlesNow: this.particleCap() },
      dropped: { ...this.dropped },
      started: this.started,
      released: this.released,
      yielded: this.yielded,
      arbitrationOverflow: this.arbitrationOverflow,
      screenFlash: { admitted: this.screenAdmissions, rejected: this.dropped.screen, nextAllowedAt: this.screenReservedUntil > this.host.time ? this.screenReservedUntil : null },
      recent: this.recent.map((r) => ({ ...r })),
      trailList: [...this.trails.values()].slice(0, 8).map((t) => ({ owner: t.owner.def.id, samples: t.count, segments: t.segments, longest: t.longest, orphan: t.orphan })),
    };
  }
}

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

function mixPacked(a: number, b: number, u: number): number {
  const ch = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * u);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** The share of an emission let out by `u` (0 to 1) of its time, under a rate curve (8-step trapezoid). */
function cumulative(rate: Float32Array, u: number): number {
  const N = 8;
  let total = 0;
  let upto = 0;
  for (let i = 0; i < N; i++) {
    const lo = i / N;
    const hi = (i + 1) / N;
    const v = Math.max(0, curveAt(rate, 0, (i + 0.5) / N));
    total += v;
    if (hi <= u) upto += v;
    else if (lo < u) upto += v * (u - lo) * N;
  }
  return total > 0 ? Math.min(1, upto / total) : u;
}
