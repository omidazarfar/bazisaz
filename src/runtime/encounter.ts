/**
 * Encounters (milestone 2, increment B): what the playtest lab measures about a crowd of enemies, so an agent can see
 * WHY a fight fails, not only that it failed. Off unless the lab (or a test) turns it on: a game played by a person
 * never pays for it.
 *
 * Measured each step and summed over the stretch since the last reading:
 * - the crowd: objects that chase something (or attack, increment B3), by group;
 * - overlap: pairs of them whose boxes overlap by more than a quarter of the smaller box, and the worst overlap;
 * - pressure: how many of them are touching (within 24 px of) what they chase;
 * - spawns placed or refused by their constraints, and why (B1);
 * - attacks in each phase, slots in use, time spent waiting for a slot, reaction windows given (B3/B4);
 * - how long a step took.
 */
import type { SpawnRules } from '../format/types';
import type { Entity } from './Game';

export type { SpawnRules };

/** A box overlapping another by more than this share of the smaller one counts as "on top of each other". */
export const OVERLAP_SHARE = 0.25;
/** Within this many pixels of what it chases, a member of the crowd counts as pressing on it. */
export const PRESS_GAP = 24;

/** Why a spawn with constraints was not made (B1). */
export type SpawnRefusal = 'full' | 'near' | 'crowded' | 'apart' | 'blocked' | 'noArea';

interface Span {
  now: number;
  max: number;
  sum: number;
}
const span = (): Span => ({ now: 0, max: 0, sum: 0 });
const add = (s: Span, value: number) => {
  s.now = value;
  s.max = Math.max(s.max, value);
  s.sum += value;
};

export interface EncounterReading {
  /** Steps measured in this stretch. */
  steps: number;
  /** Members of the crowd now, by group (their first tag), and at most at once in this stretch. */
  crowd: { now: number; max: number; byGroup: Record<string, number> };
  /** Pairs on top of each other: now, at most, and on average per step. */
  overlapping: { now: number; max: number; mean: number };
  /** The worst overlap seen in this stretch, as a share of the smaller box (0 to 1). */
  worstOverlap: number;
  /** Crowd members pressing on what they chase: now, at most, and on average per step. */
  pressing: { now: number; max: number; mean: number };
  spawns: { made: number; refused: Partial<Record<SpawnRefusal, number>>; tries: number };
  attacks: {
    /** Attackers in each phase now. */
    phases: Record<string, number>;
    /** Attack slots in use now, by slot group, with the group's limit. */
    slots: Record<string, { used: number; limit: number }>;
    /** At most attacking (telegraph or strike) at once in this stretch. */
    mostAtOnce: number;
    started: number;
    /** Attacks given up after their slot was granted: the target went, or a wall closed the line (wallTag). */
    cancelled: number;
    /** Seconds spent waiting for a slot, summed over every waiter, and the longest single wait that ended. */
    waited: number;
    longestWait: number;
    /** The shortest warning (telegraph) an attack gave in this stretch, in seconds, or null. */
    shortestWarning: number | null;
  };
  /** How fast the crowd actually moved, in px/s, averaged over members and steps (a settled crowd that still shakes
   * shows here: it pushes and is pushed back, moving without getting anywhere). */
  moving: number;
  /** Milliseconds per step: average and worst in this stretch. */
  stepMs: { mean: number; worst: number };
}

/** The attack side of the reading, filled in by the attack coordinator (B3). */
export interface AttackTally {
  phases: Record<string, number>;
  slots: Record<string, { used: number; limit: number }>;
  started: number;
  cancelled: number;
  waited: number;
  longestWait: number;
  shortestWarning: number | null;
  mostAtOnce: number;
}

export class EncounterLog {
  private steps = 0;
  private crowd = span();
  private byGroup: Record<string, number> = {};
  private overlapping = span();
  private worst = 0;
  private pressing = span();
  private stepMs = 0;
  private worstMs = 0;
  private moved = 0;
  private movedCount = 0;
  private last = new WeakMap<Entity, { x: number; y: number }>();
  spawns = { made: 0, refused: {} as Partial<Record<SpawnRefusal, number>>, tries: 0 };
  attacks: AttackTally = { phases: {}, slots: {}, started: 0, cancelled: 0, waited: 0, longestWait: 0, shortestWarning: null, mostAtOnce: 0 };

  /** A spawn decided (B1): made, or refused for a reason, after so many tries. */
  spawned(made: boolean, tries: number, why?: SpawnRefusal): void {
    if (made) this.spawns.made++;
    else if (why) this.spawns.refused[why] = (this.spawns.refused[why] ?? 0) + 1;
    this.spawns.tries += tries;
  }

  /** A warning (telegraph) that has run its course, and how long it lasted. */
  warned(seconds: number): void {
    this.attacks.shortestWarning = this.attacks.shortestWarning === null ? seconds : Math.min(this.attacks.shortestWarning, seconds);
  }

  /** One step: the crowd measured, and how long the step took. */
  sample(entities: Entity[], member: (e: Entity) => string | null, chased: (e: Entity) => Entity | null, ms: number, dt: number): void {
    this.steps++;
    this.stepMs += ms;
    this.worstMs = Math.max(this.worstMs, ms);
    const crowd: Entity[] = [];
    const byGroup: Record<string, number> = {};
    for (const e of entities) {
      if (!e.alive || !e.visible) continue;
      const group = member(e);
      if (group === null) continue;
      crowd.push(e);
      byGroup[group] = (byGroup[group] ?? 0) + 1;
    }
    add(this.crowd, crowd.length);
    this.byGroup = byGroup;
    for (const e of crowd) {
      const was = this.last.get(e);
      if (was && dt > 0) {
        this.moved += Math.hypot(e.x - was.x, e.y - was.y) / dt;
        this.movedCount++;
      }
      this.last.set(e, { x: e.x, y: e.y });
    }
    // Pairs, through a grid of cells as large as the largest member, so only neighbours are compared.
    let cell = 1;
    for (const e of crowd) cell = Math.max(cell, e.width, e.height);
    const grid = new Map<string, Entity[]>();
    const index = new Map<Entity, number>();
    crowd.forEach((e, i) => index.set(e, i));
    for (const e of crowd) {
      const key = `${Math.floor(e.x / cell)},${Math.floor(e.y / cell)}`;
      const list = grid.get(key);
      if (list) list.push(e);
      else grid.set(key, [e]);
    }
    let overlapping = 0;
    for (const e of crowd) {
      const gx = Math.floor(e.x / cell);
      const gy = Math.floor(e.y / cell);
      for (let x = gx - 1; x <= gx + 1; x++) {
        for (let y = gy - 1; y <= gy + 1; y++) {
          for (const o of grid.get(`${x},${y}`) ?? []) {
            if (index.get(o)! <= index.get(e)!) continue;
            const w = Math.min(e.x + e.width, o.x + o.width) - Math.max(e.x, o.x);
            const h = Math.min(e.y + e.height, o.y + o.height) - Math.max(e.y, o.y);
            if (w <= 0 || h <= 0) continue;
            const share = (w * h) / Math.min(e.width * e.height, o.width * o.height);
            this.worst = Math.max(this.worst, Math.min(1, share));
            if (share > OVERLAP_SHARE) overlapping++;
          }
        }
      }
    }
    add(this.overlapping, overlapping);
    let pressing = 0;
    for (const e of crowd) {
      const t = chased(e);
      if (!t) continue;
      const gx = Math.max(t.x - (e.x + e.width), e.x - (t.x + t.width), 0);
      const gy = Math.max(t.y - (e.y + e.height), e.y - (t.y + t.height), 0);
      if (Math.hypot(gx, gy) <= PRESS_GAP) pressing++;
    }
    add(this.pressing, pressing);
  }

  /** What was measured since the last reading; starts a new stretch. */
  read(): EncounterReading {
    const n = Math.max(1, this.steps);
    const round = (x: number) => Math.round(x * 1000) / 1000;
    const reading: EncounterReading = {
      steps: this.steps,
      crowd: { now: this.crowd.now, max: this.crowd.max, byGroup: { ...this.byGroup } },
      overlapping: { now: this.overlapping.now, max: this.overlapping.max, mean: round(this.overlapping.sum / n) },
      worstOverlap: round(this.worst),
      pressing: { now: this.pressing.now, max: this.pressing.max, mean: round(this.pressing.sum / n) },
      spawns: { made: this.spawns.made, refused: { ...this.spawns.refused }, tries: this.spawns.tries },
      attacks: {
        phases: { ...this.attacks.phases },
        slots: Object.fromEntries(Object.entries(this.attacks.slots).map(([k, v]) => [k, { ...v }])),
        mostAtOnce: this.attacks.mostAtOnce,
        started: this.attacks.started,
        cancelled: this.attacks.cancelled,
        waited: round(this.attacks.waited),
        longestWait: round(this.attacks.longestWait),
        shortestWarning: this.attacks.shortestWarning === null ? null : round(this.attacks.shortestWarning),
      },
      moving: Math.round(this.moved / Math.max(1, this.movedCount)),
      stepMs: { mean: round(this.stepMs / n), worst: round(this.worstMs) },
    };
    this.moved = 0;
    this.movedCount = 0;
    this.steps = 0;
    this.crowd = { now: this.crowd.now, max: this.crowd.now, sum: 0 };
    this.overlapping = { now: this.overlapping.now, max: this.overlapping.now, sum: 0 };
    this.pressing = { now: this.pressing.now, max: this.pressing.now, sum: 0 };
    this.worst = 0;
    this.stepMs = 0;
    this.worstMs = 0;
    this.spawns = { made: 0, refused: {}, tries: 0 };
    this.attacks = { phases: this.attacks.phases, slots: this.attacks.slots, started: 0, cancelled: 0, waited: 0, longestWait: 0, shortestWarning: null, mostAtOnce: 0 };
    return reading;
  }
}

// ── Shared geometry ─────────────────────────────────────────────────────────────────────────────────────────────

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The gap between two boxes, edge to edge (0 when they touch, negative by the overlap's depth when they overlap). */
export function boxGap(a: Rect, b: Rect): number {
  const gx = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width));
  const gy = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height));
  return gx > 0 && gy > 0 ? Math.hypot(gx, gy) : Math.max(gx, gy);
}

/**
 * The objects of a crowd near each other, found through a grid of cells as large as the largest member's reach
 * (its size plus the room it keeps), so each looks only at the cells around it: hundreds of members cost little
 * (Detour Crowd's proximity grid, in two dimensions and without a navigation mesh).
 */
/**
 * A spatial hash for one step of a crowd: members by the cell of their middle, the cell as big as the reach of the
 * largest ordinary member, so the 3 × 3 cells around one hold everyone within reach. Members far larger than the
 * rest (over OUTSIZE times the median reach: a boss among a swarm) are kept aside in a short list instead, the way
 * Nez's SpatialHash enters a large collider in every cell it covers rather than growing the cell: one huge enemy no
 * longer makes every cell huge (measured: two 360 px bosses had doubled the step time of 100–200 chasers).
 */
export class CrowdGrid {
  private cells = new Map<number, Entity[]>();
  private cell = 1;
  private big: Entity[] = [];
  private isBig = new Set<Entity>();
  constructor(members: Entity[], reach: (e: Entity) => number) {
    const reaches = members.map(reach);
    const median = [...reaches].sort((a, b) => a - b)[reaches.length >> 1] ?? 1;
    members.forEach((e, i) => {
      if (members.length >= OUTSIZE_CROWD && reaches[i] > median * OUTSIZE) {
        this.big.push(e);
        this.isBig.add(e);
      } else this.cell = Math.max(this.cell, reaches[i]);
    });
    for (const e of members) {
      if (this.isBig.has(e)) continue;
      const k = this.key(Math.floor((e.x + e.width / 2) / this.cell), Math.floor((e.y + e.height / 2) / this.cell));
      const list = this.cells.get(k);
      if (list) list.push(e);
      else this.cells.set(k, [e]);
    }
  }
  private key(x: number, y: number): number {
    return (x + 50000) * 100003 + (y + 50000);
  }
  /** Every member that may be within reach of this one, except itself (each once). */
  near(e: Entity, visit: (o: Entity) => void): void {
    let [x0, x1, y0, y1] = [0, 0, 0, 0];
    if (this.isBig.has(e)) {
      // A big one: the cells its whole box covers, and one more all round.
      [x0, x1] = [Math.floor(e.x / this.cell) - 1, Math.floor((e.x + e.width) / this.cell) + 1];
      [y0, y1] = [Math.floor(e.y / this.cell) - 1, Math.floor((e.y + e.height) / this.cell) + 1];
    } else {
      const gx = Math.floor((e.x + e.width / 2) / this.cell);
      const gy = Math.floor((e.y + e.height / 2) / this.cell);
      [x0, x1, y0, y1] = [gx - 1, gx + 1, gy - 1, gy + 1];
    }
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const list = this.cells.get(this.key(x, y));
        if (list) for (const o of list) if (o !== e) visit(o);
      }
    }
    for (const o of this.big) if (o !== e) visit(o);
  }
}
/** A member whose reach is over this many times the median's is kept aside (only in crowds of OUTSIZE_CROWD or more). */
const OUTSIZE = 2.5;
const OUTSIZE_CROWD = 8;

// ── B2: a crowd that keeps its room ─────────────────────────────────────────────────────────────────────────────

/** What a chaser needs from its chase behavior for keeping room (`space`) and stopping short (`stopAt`). */
export interface CrowdSettings {
  speed: number;
  space?: number;
  stopAt?: number;
}

/** How an attack holds a chaser this step (B3): still, stopped at a distance, or moving on its own (a lunge). */
export interface AttackHold {
  still?: boolean;
  stopAt?: number;
  lunging?: boolean;
}

/** How quickly a chaser with `space` turns its speed toward the one it wants: about a tenth of a second (no jitter). */
const STEER_RATE = 10;

/**
 * The speed a chaser with room to keep (`space`) wants this step: toward its aim, slowing to arrive (and stopping at
 * `stopAt` from its target), plus a push away from each neighbour closer than the room both keep, measured edge to
 * edge so a big object keeps as much room as a small one. The sum never exceeds the chaser's speed (the old `spread`
 * allowed 1.5 times), and the speed turns toward it smoothly, so a settled crowd does not shake.
 */
export function steerInCrowd(e: Entity, b: CrowdSettings, aim: { x: number; y: number } | null, target: Entity | null, hold: AttackHold | null, near: (visit: (o: Entity) => void) => void, room: (o: Entity) => number, dt: number): void {
  if (hold?.lunging) return;
  const cx = e.x + e.width / 2;
  const cy = e.y + e.height / 2;
  let [wx, wy] = [0, 0];
  if (aim && !hold?.still) {
    const dx = aim.x - cx;
    const dy = aim.y - cy;
    const d = Math.hypot(dx, dy);
    let speed = d > 1 ? Math.min(b.speed, d / Math.max(dt, 1e-3)) : 0;
    const stop = Math.max(b.stopAt ?? 0, hold?.stopAt ?? 0);
    if (stop > 0 && target) {
      const gap = boxGap(e, target);
      // Held at `stop`: coming in slows to nothing there; much too close backs off gently.
      if (gap <= stop) speed = gap < stop * 0.7 ? -b.speed * 0.4 : 0;
      else speed = Math.min(speed, (gap - stop) * 4);
    }
    if (d > 1) [wx, wy] = [(dx / d) * speed, (dy / d) * speed];
  }
  const space = b.space ?? 0;
  if (space > 0) {
    let [px, py] = [0, 0];
    near((o) => {
      const want = Math.max(space, room(o));
      const gap = boxGap(e, o);
      if (gap >= want) return;
      const ox = cx - (o.x + o.width / 2);
      const oy = cy - (o.y + o.height / 2);
      const d = Math.hypot(ox, oy);
      // From not at all at `want` to fully at touching, and more when they overlap.
      const push = Math.min(2, (want - gap) / want);
      if (d > 0.01) {
        px += (ox / d) * push;
        py += (oy / d) * push;
      } else {
        // Exactly on top of each other: each parts its own way (by where it is in the list, so it is the same each run).
        const a = (e.homeX * 7.1 + e.homeY * 3.7) % (Math.PI * 2);
        px += Math.cos(a) * push;
        py += Math.sin(a) * push;
      }
    });
    wx += px * b.speed;
    wy += py * b.speed;
  }
  const fast = Math.hypot(wx, wy);
  if (fast > b.speed) {
    wx *= b.speed / fast;
    wy *= b.speed / fast;
  }
  const k = Math.min(1, dt * STEER_RATE);
  e.vx += (wx - e.vx) * k;
  e.vy += (wy - e.vy) * k;
}

/**
 * After everything has moved: members of a crowd (`space`) that still overlap are pushed apart, each by half, along
 * the shorter way out, in two rounds (Detour Crowd resolves collisions the same way, iteratively). One that would be
 * pushed into a wall of its body's solid group stays, and the other moves the whole way. Steering keeps the room;
 * this only guarantees they never end a step on top of each other.
 */
/** The most the end-of-step resolution moves one member in one step: this many px, or this share of its size if more. */
export const RESOLVE_BUDGET = 8;
export const RESOLVE_SHARE = 0.2;

export function resolveCrowd(members: Entity[], blocked: (e: Entity, dx: number, dy: number) => boolean): number {
  if (members.length < 2) return 0;
  let moves = 0;
  // Each member moves at most max(RESOLVE_BUDGET px, RESOLVE_SHARE of its size) a step here: small overlaps go at once, a deep pile (objects made on
  // one spot) opens over a few frames instead of bursting apart in one.
  const used = new Map<Entity, number>();
  const room = (e: Entity) => Math.max(0, Math.max(RESOLVE_BUDGET, RESOLVE_SHARE * Math.max(e.width, e.height)) - (used.get(e) ?? 0));
  for (let round = 0; round < 2; round++) {
    const grid = new CrowdGrid(members, (e) => Math.max(e.width, e.height));
    const index = new Map<Entity, number>();
    members.forEach((e, i) => index.set(e, i));
    let moved = false;
    for (const e of members) {
      grid.near(e, (o) => {
        if (index.get(o)! <= index.get(e)!) return;
        const overlapX = Math.min(e.x + e.width, o.x + o.width) - Math.max(e.x, o.x);
        const overlapY = Math.min(e.y + e.height, o.y + o.height) - Math.max(e.y, o.y);
        if (overlapX <= 0.5 || overlapY <= 0.5) return;
        const alongX = overlapX < overlapY;
        const depth = (alongX ? overlapX : overlapY) - 0.25;
        const sign = alongX ? (e.x + e.width / 2 < o.x + o.width / 2 ? -1 : 1) : (e.y + e.height / 2 < o.y + o.height / 2 ? -1 : 1);
        const step = (n: number): [number, number] => (alongX ? [sign * n, 0] : [0, sign * n]);
        let [mine, theirs] = [depth / 2, depth / 2];
        if (blocked(e, ...step(mine))) [mine, theirs] = [0, depth];
        if (blocked(o, ...step(-theirs))) [mine, theirs] = [blocked(e, ...step(depth)) ? 0 : depth, 0];
        [mine, theirs] = [Math.min(mine, room(e)), Math.min(theirs, room(o))];
        if (mine < 0.01 && theirs < 0.01) return;
        used.set(e, (used.get(e) ?? 0) + mine);
        used.set(o, (used.get(o) ?? 0) + theirs);
        const [ex, ey] = step(mine);
        const [ox, oy] = step(-theirs);
        e.x += ex;
        e.y += ey;
        o.x += ox;
        o.y += oy;
        moved = true;
        moves++;
      });
    }
    if (!moved) break;
  }
  return moves;
}

// ── B1: spawning with constraints ───────────────────────────────────────────────────────────────────────────────

export const SPAWN_RULE_KEYS = ['maxAlive', 'countTags', 'awayFrom', 'minDistance', 'apart', 'maxNearby', 'nearbyRadius', 'clearOf', 'tries', 'ifNoRoom', 'scatter'] as const;
export const hasSpawnRules = (r: SpawnRules): boolean => SPAWN_RULE_KEYS.some((k) => r[k] !== undefined && r[k] !== '' && !(Array.isArray(r[k]) && !(r[k] as string[]).length));
export const DEFAULT_TRIES = 12;
export const MAX_TRIES = 50;

/**
 * What placing needs from the game, kept small so it can be tested on its own. Every list holds the objects that
 * count now: alive and shown, **including those made earlier in this same frame and not yet in the scene's list**
 * (a spawner's new objects join the scene at the end of the behavior step; before that they still count, so several
 * spawners deciding in one frame see each other's results, as Phaser's Group and Defold's factory count an instance
 * the moment it is created).
 */
export interface SpawnWorld {
  /** The objects of a group. */
  group: (tag: string) => Entity[];
  /** The objects made from a prefab (or placed with that id). */
  made: (id: string) => Entity[];
  log: EncounterLog | null;
}

/**
 * Finds a place for a new object of size `w`×`h` and groups `tags`, from places `next()` offers (top-left corners),
 * trying at most `tries` times. Returns the place, or null with the reason logged. Bounded: never more than
 * `tries` × (objects of the groups involved) comparisons, so an impossible rule costs one bounded search and is skipped.
 *
 * Hard limits, never relaxed: `maxAlive` (how many), `clearOf` (never inside those objects). Soft placement rules,
 * relaxed by `ifNoRoom: "anyway"` when no try passes them all: `awayFrom`+`minDistance`, `apart`, `maxNearby`. With
 * "anyway" the object goes to the try that broke the fewest soft rules (the first such try), among tries that keep
 * the hard limits; if every try broke a hard limit (or none could be offered), nothing is made.
 */
export function placeSpawn(world: SpawnWorld, w: number, h: number, tags: string[], prefabId: string, rules: SpawnRules, next: () => { x: number; y: number } | null): { x: number; y: number } | null {
  const union = (lists: Entity[][]): Entity[] => (lists.length === 1 ? lists[0] : [...new Set(lists.flat())]);
  if (rules.maxAlive !== undefined && rules.maxAlive >= 0) {
    const counted = rules.countTags?.length ? rules.countTags : tags;
    const alive = counted.length ? union(counted.map(world.group)).length : world.made(prefabId).length;
    if (alive >= rules.maxAlive) {
      world.log?.spawned(false, 0, 'full');
      return null;
    }
  }
  const tries = Math.max(1, Math.min(MAX_TRIES, Math.round(rules.tries ?? DEFAULT_TRIES)));
  const away = rules.awayFrom && (rules.minDistance ?? 0) > 0 ? world.group(rules.awayFrom) : [];
  // Its own kind: the same prefab, or anything sharing one of its groups.
  const own = (rules.apart ?? 0) > 0 || (rules.maxNearby ?? 0) > 0 ? union([world.made(prefabId), ...tags.map(world.group)]) : [];
  const walls = rules.clearOf ? world.group(rules.clearOf) : [];
  const tally: Partial<Record<SpawnRefusal, number>> = {};
  let best: { x: number; y: number } | null = null;
  let bestFails = Infinity;
  let tried = 0;
  for (let i = 0; i < tries; i++) {
    const p = next();
    tried++;
    if (!p) {
      tally.noArea = (tally.noArea ?? 0) + 1;
      continue;
    }
    const box = { x: p.x, y: p.y, width: w, height: h };
    if (walls.some((o) => boxGap(box, o) < 0)) {
      // A hard limit: this try can never be used, "anyway" or not.
      tally.blocked = (tally.blocked ?? 0) + 1;
      continue;
    }
    const fails: SpawnRefusal[] = [];
    if (away.some((o) => boxGap(box, o) < rules.minDistance!)) fails.push('near');
    if ((rules.apart ?? 0) > 0 && own.some((o) => boxGap(box, o) < rules.apart!)) fails.push('apart');
    if ((rules.maxNearby ?? 0) > 0) {
      const r = rules.nearbyRadius ?? 300;
      const [cx, cy] = [p.x + w / 2, p.y + h / 2];
      let near = 0;
      for (const o of own) if (Math.hypot(o.x + o.width / 2 - cx, o.y + o.height / 2 - cy) <= r) near++;
      if (near >= rules.maxNearby!) fails.push('crowded');
    }
    if (!fails.length) {
      world.log?.spawned(true, tried);
      return p;
    }
    for (const f of fails) tally[f] = (tally[f] ?? 0) + 1;
    if (fails.length < bestFails) [best, bestFails] = [p, fails.length];
  }
  if (rules.ifNoRoom === 'anyway' && best) {
    world.log?.spawned(true, tried);
    return best;
  }
  const why = (Object.entries(tally) as [SpawnRefusal, number][]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'noArea';
  world.log?.spawned(false, tried, why);
  return null;
}

/** A random top-left corner for a `w`×`h` object inside a box, `margin` px in from its edges; null if it cannot fit. */
export function pointIn(area: Rect, w: number, h: number, margin = 0, random: () => number = Math.random): { x: number; y: number } | null {
  const spanX = area.width - 2 * margin - w;
  const spanY = area.height - 2 * margin - h;
  if (spanX < 0 || spanY < 0) return null;
  return { x: area.x + margin + random() * spanX, y: area.y + margin + random() * spanY };
}
