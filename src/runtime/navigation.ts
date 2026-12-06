// Size-aware navigation (milestone 2, increment B2). Opt-in through `chase.fit`; the old `findPath` is untouched.
//
// One fine grid per wall group marks every cell a wall reaches into (conservative). A summed-area table over it
// answers "is this box free of walls" in O(1), so one grid serves every size: an object of half size (hw, hh) may
// have its centre anywhere in a cell when every cell within rx = ceil(hw / cell) columns and ry = ceil(hh / cell)
// rows of it is free (its "footprint"). That is Recast's erosion of the walkable area by the agent's radius, done
// per axis for boxes instead of per radius for circles. Ideas from Recast/Detour, Godot NavigationServer2D and Nez
// (grid graphs, Dijkstra); no code copied.
//
// Agents of one size class heading for one goal share a distance field (Dijkstra with costs 5/7 on a bucket queue,
// 8 neighbours, no corner cutting), built at most every REPLAN seconds and at most FIELD_BUILDS_PER_STEP a step.
// Each agent reads its next cells from the field and aims at the farthest of the next LOOKAHEAD cells whose
// straight line is safe for its footprint (string pulling over the grid). Every cell a centre crosses is walkable
// for its size, so the whole box stays clear of the walls on the way (up to the 1 px edge tolerance of the grid).
//
// Bounded: grids are cells ≤ MAX_CELLS (the cell grows for big worlds: routes are then refused, never unsafe);
// at most MAX_FIELDS fields and MAX_CLASSES size classes per grid, least recently used dropped first; a grid is
// rebuilt only when its walls changed (position, size, shown, made, destroyed), at most once a step.

export const NAV_CELL = 16;
/** The walls' own grid: 4 px, or coarser so it stays within MAX_FINE_CELLS. */
export const FINE = 4;
export const MAX_FINE_CELLS = 250000;
export const MAX_CELLS = 40000;
export const MAX_FIELDS = 16;
export const MAX_CLASSES = 12;
export const FIELD_BUILDS_PER_STEP = 2;
export const CLASS_BUILDS_PER_STEP = 2;
/**
 * Building fields and size classes stops for the step once it has taken this long (ms); the first of each kind in a
 * step is always allowed, so everyone is served in turn. Bounds the spikes after a door opens or a scene starts.
 */
export const BUILD_BUDGET_MS = 1;
export const REPLAN = 0.25;
export const LOOKAHEAD = 12;
/** An aim along a route is worked out again every AIM_EVERY steps (sooner when the route or grid changes). */
export const AIM_EVERY = 3;
const INF = 0xffffffff;
const ORTHO = 5;
const DIAG = 7;

export interface NavBox { x: number; y: number; width: number; height: number }
export interface NavWall extends NavBox { key: number }

/** Why a navigating object is not (or not yet) on its way. Shown in the lab. */
export type NavStatus =
  | 'moving' // following a route
  | 'arrived' // at the target (or as near as its size allows)
  | 'closest' // no route: going to the reachable place nearest the target (ifNoWay "closest")
  | 'waiting' // no route and ifNoWay "wait", or a field not built yet this step
  | 'unstuck'; // its own place is too tight for it (spawned into a wall, pushed): moving to the nearest free place

export type NavReason =
  | 'too big for the way' // a smaller object would get there: every way is narrower than this one
  | 'target walled off' // nothing could get there: the target is in a closed room
  | 'no room at the target' // the target stands where this size cannot be (an alcove, a gap)
  | 'target outside the world' // the target is outside the scene: aimed at the nearest edge
  | 'no room here' // the object's own place is too tight and no free place is near
  | 'field pending'; // the step's field budget was used: it keeps its last way for now

export class NavGrid {
  readonly cols: number;
  readonly rows: number;
  /** The walls are marked on a finer grid (FINE px or a little more for big worlds), so gaps lose at most a few px. */
  readonly fine: number;
  private readonly fcols: number;
  private readonly frows: number;
  /** Prefix sums of blocked fine cells, (fcols + 1) × (frows + 1). */
  private readonly sat: Int32Array;
  /** Blocked fine cells (kept so the next grid can copy it and mark again only what changed). */
  private blocked: Uint8Array | null = null;
  readonly classes = new Map<string, NavClass>();
  /** Size classes made on this grid so far (a new one costs a pass over the grid). */
  made = 0;
  /**
   * `prev`: the grid this one replaces, and the box (px) where its walls changed; size classes are then copied from
   * it and worked out again only near the change (a door opening costs a little, not a pass over the world).
   */
  constructor(readonly tag: string, readonly cell: number, readonly width: number, readonly height: number, walls: NavBox[], readonly version: number, private prev: { grid: NavGrid; dirty: NavBox } | null = null) {
    this.cols = Math.max(1, Math.ceil(width / cell));
    this.rows = Math.max(1, Math.ceil(height / cell));
    const fine = Math.min(cell, Math.max(FINE, Math.ceil(Math.sqrt((width * height) / MAX_FINE_CELLS))));
    this.fine = fine;
    const fcols = (this.fcols = Math.max(1, Math.ceil(width / fine)));
    const frows = (this.frows = Math.max(1, Math.ceil(height / fine)));
    // A small change on a grid of the same shape: copy the old mask and sums, mark again only the changed box, and
    // add up again only the rows from its top down (rows above it are unchanged).
    const was = prev && prev.grid.fine === fine && prev.grid.fcols === fcols && prev.grid.frows === frows && prev.grid.blocked ? prev.grid : null;
    const blocked = was ? was.blocked!.slice() : new Uint8Array(fcols * frows);
    let [bc0, bc1, br0, br1] = [0, fcols - 1, 0, frows - 1];
    if (was && prev) {
      const d = prev.dirty;
      bc0 = Math.max(0, Math.floor(d.x / fine) - 1);
      bc1 = Math.min(fcols - 1, Math.floor((d.x + d.width) / fine) + 1);
      br0 = Math.max(0, Math.floor(d.y / fine) - 1);
      br1 = Math.min(frows - 1, Math.floor((d.y + d.height) / fine) + 1);
      for (let r = br0; r <= br1; r++) blocked.fill(0, r * fcols + bc0, r * fcols + bc1 + 1);
    }
    for (const w of walls) {
      // As the old grid: a cell a wall reaches into at all is closed; a hair's overlap (1 px) at its edge does not count.
      const c0 = Math.max(bc0, Math.floor((w.x + 1) / fine));
      const c1 = Math.min(bc1, Math.floor((w.x + w.width - 1) / fine));
      const r0 = Math.max(br0, Math.floor((w.y + 1) / fine));
      const r1 = Math.min(br1, Math.floor((w.y + w.height - 1) / fine));
      if (c1 < c0) continue;
      for (let r = r0; r <= r1; r++) blocked.fill(1, r * fcols + c0, r * fcols + c1 + 1);
    }
    this.blocked = blocked;
    const W = fcols + 1;
    const from = was ? br0 : 0;
    const sat = was ? was.sat.slice() : new Int32Array(W * (frows + 1));
    for (let r = from; r < frows; r++) {
      let run = 0;
      for (let c = 0; c < fcols; c++) {
        run += blocked[r * fcols + c];
        sat[(r + 1) * W + c + 1] = sat[r * W + c + 1] + run;
      }
    }
    this.sat = sat;
  }

  /** Whether a box (px) touches any wall; anything reaching outside the world counts as touching. */
  boxBlocked(x0: number, y0: number, x1: number, y1: number): boolean {
    if (x0 < 0 || y0 < 0 || x1 > this.width || y1 > this.height) return true;
    const f = this.fine;
    const c0 = Math.floor(x0 / f);
    const r0 = Math.floor(y0 / f);
    const c1 = Math.min(this.fcols - 1, Math.ceil(x1 / f) - 1);
    const r1 = Math.min(this.frows - 1, Math.ceil(y1 / f) - 1);
    const W = this.fcols + 1;
    const s = this.sat;
    return s[(r1 + 1) * W + c1 + 1] - s[r0 * W + c1 + 1] - s[(r1 + 1) * W + c0] + s[r0 * W + c0] > 0;
  }

  /** Whether a size can be served without making a size class (one kept, or a bigger one when the cache is full). */
  hasClass(hw: number, hh: number): boolean {
    const [rx, ry] = [Math.ceil(hw / 4) * 4, Math.ceil(hh / 4) * 4];
    if (this.classes.has(`${rx},${ry}`)) return true;
    if (this.classes.size < MAX_CLASSES) return false;
    for (const c of this.classes.values()) if (c.rx >= rx && c.ry >= ry) return true;
    return false;
  }

  /** The grid this one replaced is no longer needed once every kept size class has been made again. */
  forgetPrevious(): void {
    this.prev = null;
  }

  /** The walkable cells for one footprint (rx, ry), shared by every field of that size; least recently used dropped. */
  classFor(hw: number, hh: number): NavClass {
    // Sizes are rounded up to 4 px, so near-equal objects share; rounding up only ever closes a way, never opens one.
    const [rx, ry] = [Math.ceil(hw / 4) * 4, Math.ceil(hh / 4) * 4];
    const key = `${rx},${ry}`;
    let k = this.classes.get(key);
    if (k) {
      this.classes.delete(key);
      this.classes.set(key, k);
      return k;
    }
    if (this.classes.size >= MAX_CLASSES) {
      // Full: the smallest kept class at least as big both ways serves (a bigger box is always safe, only stricter).
      let cover: NavClass | null = null;
      for (const c of this.classes.values()) if (c.rx >= rx && c.ry >= ry && (!cover || c.rx * c.ry < cover.rx * cover.ry)) cover = c;
      if (cover) return cover;
      this.classes.delete(this.classes.keys().next().value as string);
    }
    const old = this.prev?.grid.classes.get(key);
    k = new NavClass(this, rx, ry, old && this.prev ? { walk: old.walk, dirty: this.prev.dirty } : null);
    this.made++;
    this.classes.set(key, k);
    return k;
  }

  cellOf(x: number, y: number): number {
    const c = Math.min(this.cols - 1, Math.max(0, Math.floor(x / this.cell)));
    const r = Math.min(this.rows - 1, Math.max(0, Math.floor(y / this.cell)));
    return r * this.cols + c;
  }

  centre(i: number): { x: number; y: number } {
    const c = i % this.cols;
    return { x: (c + 0.5) * this.cell, y: ((i - c) / this.cols + 0.5) * this.cell };
  }

  bytes(): number {
    let n = this.sat.byteLength + this.fcols * this.frows;
    for (const k of this.classes.values()) n += k.bytes();
    return n;
  }
}

/**
 * One size class on one grid: the cells its centre may be anywhere in (its whole box clear of walls for every such
 * centre), and which of them connect. `rx`/`ry` are its half width and half height in px (rounded up to 2 px).
 */
export class NavClass {
  readonly walk: Uint8Array;
  private comp: Int32Array | null = null;
  constructor(readonly grid: NavGrid, readonly rx: number, readonly ry: number, from: { walk: Uint8Array; dirty: NavBox } | null = null) {
    const { cols, rows, cell } = grid;
    let [c0, r0, c1, r1] = [0, 0, cols - 1, rows - 1];
    let walk: Uint8Array;
    if (from && from.walk.length === cols * rows) {
      // Only the cells whose box can reach the changed area are looked at again.
      walk = from.walk.slice();
      const d = from.dirty;
      c0 = Math.max(0, Math.floor((d.x - rx) / cell) - 1);
      r0 = Math.max(0, Math.floor((d.y - ry) / cell) - 1);
      c1 = Math.min(cols - 1, Math.floor((d.x + d.width + rx) / cell) + 1);
      r1 = Math.min(rows - 1, Math.floor((d.y + d.height + ry) / cell) + 1);
    } else walk = new Uint8Array(cols * rows);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        walk[r * cols + c] = grid.boxBlocked(c * cell - rx, r * cell - ry, (c + 1) * cell + rx, (r + 1) * cell + ry) ? 0 : 1;
      }
    }
    this.walk = walk;
  }

  /**
   * Connected parts of the walkable cells, labelled once per class. Four neighbours are enough: a diagonal move needs
   * both cells beside it free, so it never joins parts that are not already joined straight.
   */
  components(): Int32Array {
    if (this.comp) return this.comp;
    const { cols } = this.grid;
    const walk = this.walk;
    const n = walk.length;
    const comp = new Int32Array(n).fill(-1);
    const queue = new Int32Array(n);
    let id = 0;
    for (let s = 0; s < n; s++) {
      if (!walk[s] || comp[s] !== -1) continue;
      let head = 0;
      let tail = 0;
      queue[tail++] = s;
      comp[s] = id;
      while (head < tail) {
        const i = queue[head++];
        const c = i % cols;
        if (c > 0 && walk[i - 1] && comp[i - 1] === -1) (comp[i - 1] = id), (queue[tail++] = i - 1);
        if (c < cols - 1 && walk[i + 1] && comp[i + 1] === -1) (comp[i + 1] = id), (queue[tail++] = i + 1);
        if (i >= cols && walk[i - cols] && comp[i - cols] === -1) (comp[i - cols] = id), (queue[tail++] = i - cols);
        if (i + cols < n && walk[i + cols] && comp[i + cols] === -1) (comp[i + cols] = id), (queue[tail++] = i + cols);
      }
      id++;
    }
    return (this.comp = comp);
  }

  /** Walkable neighbours of a cell, with the cost of the move (5 straight, 7 diagonal; a diagonal needs both sides free). */
  neighbours(i: number, visit: (n: number, cost: number) => void): void {
    const { cols, rows } = this.grid;
    const walk = this.walk;
    const c = i % cols;
    const r = (i - c) / cols;
    const L = c > 0 && walk[i - 1] === 1;
    const R = c < cols - 1 && walk[i + 1] === 1;
    const U = r > 0 && walk[i - cols] === 1;
    const D = r < rows - 1 && walk[i + cols] === 1;
    if (L) visit(i - 1, ORTHO);
    if (R) visit(i + 1, ORTHO);
    if (U) visit(i - cols, ORTHO);
    if (D) visit(i + cols, ORTHO);
    if (L && U && walk[i - cols - 1]) visit(i - cols - 1, DIAG);
    if (R && U && walk[i - cols + 1]) visit(i - cols + 1, DIAG);
    if (L && D && walk[i + cols - 1]) visit(i + cols - 1, DIAG);
    if (R && D && walk[i + cols + 1]) visit(i + cols + 1, DIAG);
  }

  /** The walkable cell nearest a cell (by rings), within `limit` rings; -1 if none. */
  nearestWalkable(i: number, limit: number): number {
    const { cols, rows } = this.grid;
    if (this.walk[i]) return i;
    const c0 = i % cols;
    const r0 = (i - c0) / cols;
    for (let d = 1; d <= limit; d++) {
      let best = -1;
      let bestD = Infinity;
      for (let r = r0 - d; r <= r0 + d; r++) {
        if (r < 0 || r >= rows) continue;
        const edge = r === r0 - d || r === r0 + d;
        for (let c = c0 - d; c <= c0 + d; c += edge ? 1 : 2 * d) {
          if (c < 0 || c >= cols || !this.walk[r * cols + c]) continue;
          const dd = (c - c0) ** 2 + (r - r0) ** 2;
          if (dd < bestD) [best, bestD] = [r * cols + c, dd];
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  /**
   * Whether a centre can go in a straight line from a to b staying in walkable cells: every cell the segment touches
   * (corners included, so it never slips between two diagonal cells) must be walkable.
   */
  clearLine(ax: number, ay: number, bx: number, by: number): boolean {
    const { cell, cols, rows } = this.grid;
    const walk = this.walk;
    let c = Math.floor(ax / cell);
    let r = Math.floor(ay / cell);
    const ce = Math.floor(bx / cell);
    const re = Math.floor(by / cell);
    const ok = (cc: number, rr: number) => cc >= 0 && rr >= 0 && cc < cols && rr < rows && walk[rr * cols + cc] === 1;
    if (!ok(c, r)) return false;
    const dx = bx - ax;
    const dy = by - ay;
    const sx = dx > 0 ? 1 : -1;
    const sy = dy > 0 ? 1 : -1;
    const tdx = dx !== 0 ? Math.abs(cell / dx) : Infinity;
    const tdy = dy !== 0 ? Math.abs(cell / dy) : Infinity;
    let tx = dx !== 0 ? ((sx > 0 ? (c + 1) * cell - ax : ax - c * cell) / Math.abs(dx)) : Infinity;
    let ty = dy !== 0 ? ((sy > 0 ? (r + 1) * cell - ay : ay - r * cell) / Math.abs(dy)) : Infinity;
    for (let guard = 0; (c !== ce || r !== re) && guard < cols + rows + 4; guard++) {
      if (Math.min(tx, ty) > 1) break;
      if (Math.abs(tx - ty) < 1e-9) {
        // Through a corner exactly: both side cells count.
        if (!ok(c + sx, r) || !ok(c, r + sy)) return false;
        c += sx;
        r += sy;
        tx += tdx;
        ty += tdy;
      } else if (tx < ty) {
        c += sx;
        tx += tdx;
      } else {
        r += sy;
        ty += tdy;
      }
      if (!ok(c, r)) return false;
    }
    return true;
  }

  bytes(): number {
    return this.walk.byteLength + (this.comp?.byteLength ?? 0);
  }
}

/** Distances to a goal for one size class (Dijkstra, bucket queue). Cells with no way have INF. */
export class NavField {
  readonly dist: Uint32Array;
  /** The goal cells it was built from (the target's cell, or the free cells nearest it), each with its start cost. */
  readonly seeds: number[];
  builtAt: number;
  usedAt: number;
  constructor(readonly klass: NavClass, readonly goal: number, readonly goalPoint: { x: number; y: number }, time: number) {
    this.builtAt = time;
    this.usedAt = time;
    const { cols, rows } = klass.grid;
    const n = cols * rows;
    const dist = new Uint32Array(n).fill(INF);
    this.dist = dist;
    this.seeds = [];
    // The target's own cell, or, if its place is too tight for this size (against a wall), the nearest free cells.
    const reach = Math.ceil(Math.max(klass.rx, klass.ry) / klass.grid.cell) + 2;
    // Dial's algorithm: a ring of buckets wider than any pending distance spread (the largest seed cost + a diagonal),
    // so every entry in the bucket of round d was pushed with distance d exactly; stale ones are skipped.
    const B = 1 << Math.ceil(Math.log2(ORTHO * reach + DIAG + 1));
    const buckets: number[][] = Array.from({ length: B }, () => []);
    let pending = 0;
    const push = (i: number, d: number) => {
      if (d >= dist[i]) return;
      dist[i] = d;
      buckets[d & (B - 1)].push(i);
      pending++;
    };
    if (klass.walk[goal]) {
      push(goal, 0);
      this.seeds.push(goal);
    } else {
      const gc = goal % cols;
      const gr = (goal - gc) / cols;
      for (let r = Math.max(0, gr - reach); r <= Math.min(rows - 1, gr + reach); r++) {
        for (let c = Math.max(0, gc - reach); c <= Math.min(cols - 1, gc + reach); c++) {
          const i = r * cols + c;
          if (!klass.walk[i]) continue;
          push(i, ORTHO * Math.max(Math.abs(c - gc), Math.abs(r - gr)));
          this.seeds.push(i);
        }
      }
    }
    const walk = klass.walk;
    for (let d = 0; pending > 0; d++) {
      const bucket = buckets[d & (B - 1)];
      // Relaxing never adds to this bucket (5 and 7 < B), so it can be walked as it is and emptied. The neighbours are
      // written out (no callback): this loop is most of a field's cost.
      for (let k = 0; k < bucket.length; k++) {
        const i = bucket[k];
        pending--;
        if (dist[i] !== d) continue;
        const c = i % cols;
        const L = c > 0 && walk[i - 1] === 1;
        const R = c < cols - 1 && walk[i + 1] === 1;
        const U = i >= cols && walk[i - cols] === 1;
        const D = i < n - cols && walk[i + cols] === 1;
        const o = d + ORTHO;
        const g = d + DIAG;
        if (L && o < dist[i - 1]) push(i - 1, o);
        if (R && o < dist[i + 1]) push(i + 1, o);
        if (U && o < dist[i - cols]) push(i - cols, o);
        if (D && o < dist[i + cols]) push(i + cols, o);
        if (L && U && walk[i - cols - 1] && g < dist[i - cols - 1]) push(i - cols - 1, g);
        if (R && U && walk[i - cols + 1] && g < dist[i - cols + 1]) push(i - cols + 1, g);
        if (L && D && walk[i + cols - 1] && g < dist[i + cols - 1]) push(i + cols - 1, g);
        if (R && D && walk[i + cols + 1] && g < dist[i + cols + 1]) push(i + cols + 1, g);
      }
      bucket.length = 0;
    }
  }

  reaches(i: number): boolean {
    return this.dist[i] !== INF;
  }

  /** The neighbour one step nearer the goal, or -1 at a goal cell (or with no way). */
  next(i: number): number {
    const here = this.dist[i];
    if (here === INF || here === 0) return -1;
    let best = -1;
    let bestD = here;
    this.klass.neighbours(i, (n) => {
      if (this.dist[n] < bestD) [best, bestD] = [n, this.dist[n]];
    });
    return best;
  }

  /** For "closest" (no way): per connected part, its cell nearest the goal. */
  readonly closest = new Map<number, number>();

  bytes(): number {
    return this.dist.byteLength + this.seeds.length * 8;
  }
}

/** What the lab shows of one navigating object. */
export interface NavAgentReading {
  status: NavStatus;
  reason?: NavReason;
  /** Footprint it needs, in px (width, height): ways narrower than this are closed to it. */
  needs: { width: number; height: number };
  cell: number;
  waypoint: { x: number; y: number } | null;
  replans: number;
}

/** Per-object navigation state (kept by the Game in a WeakMap). */
export interface NavAgent {
  status: NavStatus;
  reason?: NavReason;
  waypoint: { x: number; y: number } | null;
  replans: number;
  needs: { width: number; height: number };
  cell: number;
  /** Its own copy of the route (cells to the goal), taken from a shared field: it keeps moving if the field is dropped. */
  path: number[];
  /** Where on `path` it is. */
  along: number;
  /** The grid, size and goal the path was made for, when, and how it ended ("closest" or "moving"). */
  planKey: string;
  planGoal: number;
  plannedAt: number;
  planStatus: NavStatus;
  planReason?: NavReason;
  planPoint: { x: number; y: number } | null;
  planFrom: number;
  /** The last aim, the step it was worked out on, and whether it was the goal itself (which moves with the target). */
  aimPoint: { x: number; y: number } | null;
  aimStep: number;
  aimIsGoal: boolean;
  aimGoal: { x: number; y: number };
  /** Its size class on the current grid, kept so it need not be looked up every step, and the size it was for. */
  klass: NavClass | null;
  size: string;
}

/** Numbers for the lab: how much navigation cost and what it keeps. */
export interface NavReading {
  /** Milliseconds of navigation per frame: mean, median, 95th percentile and worst of the frames since the last reading. */
  ms: { mean: number; median: number; p95: number; worst: number; frames: number };
  /** Of which, grid rebuilds (count and worst single rebuild, ms) and field builds (count and worst, ms). */
  rebuilds: number;
  rebuildWorstMs: number;
  fieldBuilds: number;
  fieldWorstMs: number;
  /** Size classes made (each a pass over the grid), and the worst single one (ms). */
  classBuilds: number;
  classWorstMs: number;
  /** Fields kept now, grids kept now, size classes kept now, and roughly how much memory they hold (KB). */
  fields: number;
  grids: number;
  classes: number;
  memoryKB: number;
  /** Fields that waited for the per-step budget. */
  deferred: number;
  /** Navigating objects by status. */
  agents: Record<string, number>;
  cellPx: number[];
  /** Searches of the old path finding (chase.avoidTag without fit) in the same stretch. */
  legacyQueries: number;
}

/** Navigation time per step and what was built (only while the lab measures: Game.startProfile). */
export class NavMeter {
  private samples: number[] = [];
  private current = 0;
  private active = false;
  rebuilds = 0;
  rebuildWorstMs = 0;
  fieldBuilds = 0;
  fieldWorstMs = 0;
  classBuilds = 0;
  classWorstMs = 0;
  deferred = 0;
  legacyQueries = 0;
  /** A frame begins: the last one's time is kept (from the first frame anything navigated in). */
  begin(): void {
    if (this.active) {
      this.samples.push(this.current);
      if (this.samples.length > 7200) this.samples.shift();
    }
    this.current = 0;
  }
  add(ms: number): void {
    this.active = true;
    this.current += ms;
  }
  read(): Pick<NavReading, 'ms' | 'rebuilds' | 'rebuildWorstMs' | 'fieldBuilds' | 'fieldWorstMs' | 'classBuilds' | 'classWorstMs' | 'deferred' | 'legacyQueries'> {
    const sorted = [...this.samples].sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    const r3 = (n: number) => Math.round(n * 1000) / 1000;
    const out = {
      ms: { mean: r3(sorted.length ? sum / sorted.length : 0), median: r3(percentile(sorted, 0.5)), p95: r3(percentile(sorted, 0.95)), worst: r3(sorted.at(-1) ?? 0), frames: sorted.length },
      rebuilds: this.rebuilds, rebuildWorstMs: r3(this.rebuildWorstMs), fieldBuilds: this.fieldBuilds, fieldWorstMs: r3(this.fieldWorstMs), classBuilds: this.classBuilds, classWorstMs: r3(this.classWorstMs), deferred: this.deferred, legacyQueries: this.legacyQueries,
    };
    this.samples = [];
    this.rebuilds = this.fieldBuilds = this.classBuilds = this.deferred = this.legacyQueries = 0;
    this.rebuildWorstMs = this.fieldWorstMs = this.classWorstMs = 0;
    return out;
  }
}

export interface NavWorld {
  width: number;
  height: number;
  /** The live, shown members of a wall group, each with a number that changes when it is replaced. */
  walls(tag: string): NavWall[];
}

export interface NavRequest {
  /** The object's centre and half size. */
  x: number;
  y: number;
  hw: number;
  hh: number;
  goal: { x: number; y: number };
  /** Agents with the same goal key share a field: "e:<target id>" for an object, "p:<cell>" for a point. */
  goalKey: string;
  tag: string;
  ifNoWay: 'closest' | 'wait';
}

/** The navigation of one scene: grids per wall group, shared fields, budgets. Dropped with the scene. */
export class NavSystem {
  private readonly grids = new Map<string, { grid: NavGrid; sig: number; checked: number; walls: NavWall[] }>();
  private readonly fields = new Map<string, NavField>();
  readonly agents = new WeakMap<object, NavAgent>();
  private step = 0;
  private time = 0;
  private builds = 0;
  private classesMade = 0;
  private stepStart = 0;
  private version = 0;
  private counts: Record<string, number> = {};
  private lastCounts: Record<string, number> = {};
  meter: NavMeter | null = null;

  constructor(private readonly world: NavWorld) {}

  beginStep(time: number): void {
    this.step++;
    this.time = time;
    this.builds = 0;
    this.classesMade = 0;
    this.stepStart = performance.now();
    this.lastCounts = this.counts;
    this.counts = {};
  }

  /** The grid cell for a world: 16 px, or bigger so the grid stays within MAX_CELLS (routes are then refused, never unsafe). */
  static cellFor(width: number, height: number): number {
    let cell = Math.max(NAV_CELL, Math.ceil(Math.sqrt((width * height) / MAX_CELLS)));
    while (Math.ceil(width / cell) * Math.ceil(height / cell) > MAX_CELLS) cell++;
    return cell;
  }

  /** The grid of a wall group, rebuilt when any of its walls was made, destroyed, shown, hidden, moved or resized (checked once a step). */
  grid(tag: string): NavGrid {
    const kept = this.grids.get(tag);
    if (kept && kept.checked === this.step) return kept.grid;
    const walls = this.world.walls(tag);
    let sig = walls.length;
    for (const w of walls) {
      sig = Math.imul(sig ^ w.key, 0x01000193);
      sig = Math.imul(sig ^ Math.round(w.x * 4), 0x01000193);
      sig = Math.imul(sig ^ Math.round(w.y * 4), 0x01000193);
      sig = Math.imul(sig ^ Math.round(w.width * 4), 0x01000193);
      sig = Math.imul(sig ^ Math.round(w.height * 4), 0x01000193);
    }
    if (kept && kept.sig === sig) {
      kept.checked = this.step;
      return kept.grid;
    }
    const t0 = performance.now();
    // Where the walls changed: the box around every wall made, gone, moved or resized (by its key and place).
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    const grow = (w: NavBox) => {
      x0 = Math.min(x0, w.x);
      y0 = Math.min(y0, w.y);
      x1 = Math.max(x1, w.x + w.width);
      y1 = Math.max(y1, w.y + w.height);
    };
    if (kept) {
      const before = new Map(kept.walls.map((w) => [w.key, w]));
      for (const w of walls) {
        const o = before.get(w.key);
        if (!o || o.x !== w.x || o.y !== w.y || o.width !== w.width || o.height !== w.height) {
          grow(w);
          if (o) grow(o);
        }
        before.delete(w.key);
      }
      for (const o of before.values()) grow(o);
    }
    const dirty = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
    // A change over a quarter of the world or more: everything is worked out afresh.
    const prev = kept && x1 > x0 && dirty.width * dirty.height < (this.world.width * this.world.height) / 4 ? { grid: kept.grid, dirty } : null;
    const grid = new NavGrid(tag, NavSystem.cellFor(this.world.width, this.world.height), this.world.width, this.world.height, walls, ++this.version, prev);
    // The grid before that one is never needed again.
    kept?.grid.forgetPrevious();
    // Fields of the old grid go with it: none can lead through a wall made since.
    for (const [k, f] of this.fields) if (f.klass.grid.tag === tag) this.fields.delete(k);
    this.grids.set(tag, { grid, sig, checked: this.step, walls });
    if (this.meter) {
      const ms = performance.now() - t0;
      this.meter.rebuilds++;
      this.meter.rebuildWorstMs = Math.max(this.meter.rebuildWorstMs, ms);
    }
    return grid;
  }

  /**
   * A field for a goal, from the cache, or built if this step's budget allows. `urgent` (an object with no usable route)
   * may use the whole budget; a mere refresh (the target moved) leaves one build for the urgent.
   */
  private field(key: string, klass: NavClass, goal: number, point: { x: number; y: number }, urgent: boolean): NavField | null {
    let f = this.fields.get(key);
    const stale = !f || f.klass !== klass || (f.goal !== goal && this.time - f.builtAt >= REPLAN);
    if (stale) {
      const spent = performance.now() - this.stepStart;
      const allowed = urgent ? this.builds === 0 || (this.builds < FIELD_BUILDS_PER_STEP && spent < BUILD_BUDGET_MS) : this.builds < FIELD_BUILDS_PER_STEP - 1 && spent < BUILD_BUDGET_MS / 2;
      if (!allowed) {
        if (this.meter) this.meter.deferred++;
        return null;
      }
      this.builds++;
      const t0 = performance.now();
      f = new NavField(klass, goal, point, this.time);
      if (this.meter) {
        const ms = performance.now() - t0;
        this.meter.fieldBuilds++;
        this.meter.fieldWorstMs = Math.max(this.meter.fieldWorstMs, ms);
      }
      if (this.fields.size >= MAX_FIELDS && !this.fields.has(key)) this.fields.delete(this.fields.keys().next().value as string);
    }
    // Least recently used goes first.
    this.fields.delete(key);
    this.fields.set(key, f!);
    f!.usedAt = this.time;
    return f!;
  }

  /**
   * Where an object should head now to get to its goal by a way its size fits through, or null to stay where it is.
   * `owner` keys its state (the entity).
   */
  aim(owner: object, q: NavRequest): { x: number; y: number } | null {
    const t0 = this.meter ? performance.now() : 0;
    const out = this.route(owner, q);
    if (this.meter) this.meter.add(performance.now() - t0);
    const st = this.agents.get(owner);
    if (st) st.waypoint = out && { x: Math.round(out.x), y: Math.round(out.y) };
    // (No state yet: it waits for its size class to be made, a step or two.)
    const status = st?.status ?? 'waiting';
    this.counts[status] = (this.counts[status] ?? 0) + 1;
    return out;
  }

  private route(owner: object, q: NavRequest): { x: number; y: number } | null {
    const grid = this.grid(q.tag);
    const { cell } = grid;
    let st = this.agents.get(owner);
    let klass: NavClass;
    if (st?.klass && st.klass.grid === grid && st.size === `${q.hw},${q.hh}`) klass = st.klass;
    else {
      if (!grid.hasClass(q.hw, q.hh)) {
        // A new size class costs a pass over the grid: CLASS_BUILDS_PER_STEP a step at most, within the time budget.
        if (this.classesMade >= CLASS_BUILDS_PER_STEP || (this.classesMade > 0 && performance.now() - this.stepStart >= BUILD_BUDGET_MS)) {
          if (this.meter) this.meter.deferred++;
          if (st) {
            st.status = 'waiting';
            st.reason = 'field pending';
          }
          return null;
        }
        this.classesMade++;
      }
      const made = grid.made;
      const tc = this.meter ? performance.now() : 0;
      klass = grid.classFor(q.hw, q.hh);
      if (this.meter && grid.made !== made) {
        const ms = performance.now() - tc;
        this.meter.classBuilds++;
        this.meter.classWorstMs = Math.max(this.meter.classWorstMs, ms);
      }
      if (st) {
        st.klass = klass;
        st.size = `${q.hw},${q.hh}`;
      }
    }
    const { rx, ry } = klass;
    if (!st) {
      st = { status: 'waiting', waypoint: null, replans: 0, needs: { width: 0, height: 0 }, cell, path: [], along: 0, planKey: '', planGoal: -1, plannedAt: -Infinity, planStatus: 'waiting', planPoint: null, planFrom: -1, aimPoint: null, aimStep: -1, aimIsGoal: false, aimGoal: { x: NaN, y: NaN }, klass, size: `${q.hw},${q.hh}` };
      this.agents.set(owner, st);
    }
    const agent = st;
    agent.cell = cell;
    agent.needs = { width: 2 * rx + cell, height: 2 * ry + cell };
    const set = (status: NavStatus, reason?: NavReason) => {
      agent.status = status;
      agent.reason = reason;
    };
    const planKey = `${grid.version}|${rx},${ry}|${q.goalKey}|${q.ifNoWay}`;
    // The same route, grid and aim as a step or two ago: the same aim (it was checked safe from a point on this line).
    // (Also at the end of its route, while the goal has not moved: a crowd round a target otherwise works out the same
    // last stretch every step.)
    if (
      agent.aimPoint && agent.planKey === planKey && this.step - agent.aimStep < AIM_EVERY && agent.status !== 'waiting' &&
      // A moving target changes the aim only where the aim is the target itself or the route's last stretch.
      ((Math.abs(q.goal.x - agent.aimGoal.x) < 4 && Math.abs(q.goal.y - agent.aimGoal.y) < 4) || (!agent.aimIsGoal && agent.along + LOOKAHEAD < agent.path.length))
    ) return agent.aimPoint;
    let here = grid.cellOf(q.x, q.y);
    const inside = q.x >= 0 && q.y >= 0 && q.x < this.world.width && q.y < this.world.height;
    let edge: { x: number; y: number } | null = null;
    if (!inside || !klass.walk[here]) {
      const free = klass.nearestWalkable(here, Math.ceil((2 * Math.max(rx, ry)) / cell) + 4);
      if (free < 0) {
        agent.path = [];
        agent.planKey = '';
        set('waiting', 'no room here');
        return null;
      }
      if (!inside || grid.boxBlocked(q.x - q.hw + 1, q.y - q.hh + 1, q.x + q.hw - 1, q.y + q.hh - 1)) {
        // Its box is in a wall (spawned there, pushed in): first out to the nearest place it fits, then a fresh route.
        agent.path = [];
        agent.planKey = '';
        set('unstuck');
        return grid.centre(free);
      }
      // Clear, but standing against a wall where its cell is not one it may be anywhere in (a crowd pressed it there):
      // its route goes on from the nearest such cell, and it first steps onto it.
      here = free;
      edge = grid.centre(free);
    }
    const outside = q.goal.x < 0 || q.goal.y < 0 || q.goal.x >= this.world.width || q.goal.y >= this.world.height;
    const goalPoint = { x: Math.min(this.world.width - 1, Math.max(0, q.goal.x)), y: Math.min(this.world.height - 1, Math.max(0, q.goal.y)) };
    const goal = grid.cellOf(goalPoint.x, goalPoint.y);
    // Where it is on its own route (`next`: the index of the cell it heads for); pushed far off it, it has none.
    let next = -1;
    if (agent.planKey === planKey) {
      const path = agent.path;
      if (agent.along >= path.length) {
        // Route done: fine while it is still near its end.
        const end = path.length ? path[path.length - 1] : agent.planFrom;
        const [ec, er, hc, hr] = [end % grid.cols, Math.floor(end / grid.cols), here % grid.cols, Math.floor(here / grid.cols)];
        if (Math.max(Math.abs(ec - hc), Math.abs(er - hr)) <= 2) next = path.length;
      } else {
        // The route cell nearest it, a little behind to well ahead: a crowd or a push may keep it off the exact
        // cells, so progress is by nearness, not by standing on them.
        let [best, bestD] = [-1, Infinity];
        const { cols } = grid;
        for (let k = Math.max(0, agent.along - 2); k < Math.min(path.length, agent.along + 24); k++) {
          const c = path[k] % cols;
          const dx = (c + 0.5) * cell - q.x;
          const dy = ((path[k] - c) / cols + 0.5) * cell - q.y;
          const d = dx * dx + dy * dy;
          if (d < bestD) {
            best = k;
            bestD = d;
          }
        }
        // A route cell within its own half size counts as reached (a crowd can keep two from the same cell). Never one
        // on the other side of a thin wall: the nearest must be in a straight safe line.
        const seen = best >= 0 && bestD <= Math.max(1.5 * cell, Math.min(q.hw, q.hh) + cell / 2) ** 2 && klass.clearLine(q.x, q.y, grid.centre(path[best]).x, grid.centre(path[best]).y);
        if (seen) next = best + 1;
        else if (best >= 0) {
          // Farther off: still fine if the cell it heads for is in a straight safe line.
          const p = grid.centre(path[agent.along]);
          if (klass.clearLine(q.x, q.y, p.x, p.y)) next = agent.along;
        }
      }
    }
    const usable = next >= 0;
    const refresh = !usable || (agent.planGoal !== goal && this.time - agent.plannedAt >= REPLAN);
    if (refresh) {
      if (this.plan(agent, klass, here, goal, goalPoint, q, !usable)) {
        agent.planKey = planKey;
        next = 0;
      } else if (!usable) {
        set('waiting', 'field pending');
        return null;
      }
    }
    agent.along = next;
    if (agent.planStatus === 'waiting') {
      set('waiting', agent.planReason);
      return null;
    }
    const target = agent.planPoint ?? goalPoint;
    const aim = edge ?? this.follow(klass, agent.path, agent.along, q, target);
    agent.aimPoint = aim;
    agent.aimStep = this.step;
    agent.aimIsGoal = aim === target;
    agent.aimGoal = { x: q.goal.x, y: q.goal.y };
    const status = agent.planStatus === 'closest' ? 'closest' : aim && Math.hypot(aim.x - q.x, aim.y - q.y) > 1 ? 'moving' : 'arrived';
    set(status, agent.planReason ?? (outside ? 'target outside the world' : undefined));
    return aim;
  }

  /** A new route for one object, from a shared field (built if needed and the budget allows). False if it must wait. */
  private plan(agent: NavAgent, klass: NavClass, here: number, goal: number, goalPoint: { x: number; y: number }, q: NavRequest, urgent: boolean): boolean {
    const grid = klass.grid;
    const { rx, ry } = klass;
    const f = this.field(`${q.tag}|${rx},${ry}|${q.goalKey}`, klass, goal, goalPoint, urgent);
    if (!f) return false;
    agent.plannedAt = this.time;
    agent.planGoal = goal;
    agent.planFrom = here;
    agent.replans++;
    if (f.reaches(here)) {
      agent.path = this.walk(f, here);
      agent.planStatus = 'moving';
      agent.planReason = undefined;
      agent.planPoint = null;
      return true;
    }
    const reason = this.whyNot(grid, f, here, goal);
    agent.planReason = reason;
    if (q.ifNoWay === 'wait') {
      agent.path = [];
      agent.planStatus = 'waiting';
      return true;
    }
    // The reachable place nearest the target, shared by everyone in the same connected part.
    const comps = klass.components();
    const comp = comps[here];
    let best = f.closest.get(comp);
    if (best === undefined) {
      best = here;
      let bestD = Infinity;
      const { cols, cell } = grid;
      for (let i = 0; i < comps.length; i++) {
        if (comps[i] !== comp) continue;
        const c = i % cols;
        const dx = (c + 0.5) * cell - goalPoint.x;
        const dy = ((i - c) / cols + 0.5) * cell - goalPoint.y;
        const d = dx * dx + dy * dy;
        if (d < bestD) (best = i), (bestD = d);
      }
      f.closest.set(comp, best);
    }
    const near = grid.centre(best);
    const g = this.field(`${q.tag}|${rx},${ry}|c:${best}`, klass, best, near, urgent);
    if (!g) return false;
    agent.path = g.reaches(here) ? this.walk(g, here) : [];
    agent.planStatus = 'closest';
    agent.planPoint = near;
    return true;
  }

  /** The cells from one cell down a field to its goal. */
  private walk(f: NavField, from: number): number[] {
    const path: number[] = [];
    for (let i = f.next(from), guard = 0; i >= 0 && guard < f.dist.length; i = f.next(i), guard++) path.push(i);
    return path;
  }

  private whyNot(grid: NavGrid, f: NavField, here: number, goal: number): NavReason {
    if (!f.seeds.length) return 'no room at the target';
    // Would the smallest possible object get there? Then this one is too big for every way.
    const point = grid.classFor(0, 0);
    const comps = point.components();
    const from = point.walk[here] ? here : point.nearestWalkable(here, 2);
    const to = point.walk[goal] ? goal : point.nearestWalkable(goal, 2);
    return from >= 0 && to >= 0 && comps[from] === comps[to] ? 'too big for the way' : 'target walled off';
  }

  /** The farthest of the next cells of its route that a straight line reaches safely; the goal itself once in view. */
  private follow(klass: NavClass, path: number[], along: number, q: NavRequest, goalPoint: { x: number; y: number }): { x: number; y: number } | null {
    const grid = klass.grid;
    const chain = path.slice(along, along + LOOKAHEAD);
    const atEnd = along + LOOKAHEAD >= path.length;
    if (atEnd && klass.clearLine(q.x, q.y, goalPoint.x, goalPoint.y)) return goalPoint;
    // The farthest cell in a straight safe line: the last first (open ground), else halving (visibility along a route
    // is nearly monotone; whatever is returned has been checked).
    const ok = (j: number) => {
      const p = grid.centre(chain[j]);
      return klass.clearLine(q.x, q.y, p.x, p.y) ? p : null;
    };
    const last = chain.length ? ok(chain.length - 1) : null;
    if (last) return last;
    let [lo, hi, found] = [0, chain.length - 1, null as { x: number; y: number } | null];
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const p = ok(mid);
      if (p) {
        found = p;
        lo = mid + 1;
      } else hi = mid;
    }
    if (found) return found;
    // None in a straight safe line (pushed off it): back to the last route cell it saw, which was.
    if (chain.length && along > 0) return grid.centre(path[along - 1]);
    // At the end of its route (the goal's cell, or as near as its size allows): as far toward the goal as is safe.
    [lo, hi] = [0, 1];
    for (let k = 0; k < 8; k++) {
      const mid = (lo + hi) / 2;
      if (klass.clearLine(q.x, q.y, q.x + (goalPoint.x - q.x) * mid, q.y + (goalPoint.y - q.y) * mid)) lo = mid;
      else hi = mid;
    }
    return { x: q.x + (goalPoint.x - q.x) * lo, y: q.y + (goalPoint.y - q.y) * lo };
  }

  /** What the lab shows of the system. */
  read(): NavReading {
    let memory = 0;
    let classes = 0;
    const cellPx: number[] = [];
    for (const { grid } of this.grids.values()) {
      memory += grid.bytes();
      classes += grid.classes.size;
      cellPx.push(grid.cell);
    }
    for (const f of this.fields.values()) memory += f.bytes();
    const m = this.meter?.read() ?? { ms: { mean: 0, median: 0, p95: 0, worst: 0, frames: 0 }, rebuilds: 0, rebuildWorstMs: 0, fieldBuilds: 0, fieldWorstMs: 0, classBuilds: 0, classWorstMs: 0, deferred: 0, legacyQueries: 0 };
    return { ...m, fields: this.fields.size, grids: this.grids.size, classes, memoryKB: Math.round(memory / 1024), agents: { ...this.lastCounts }, cellPx };
  }

  agentOf(owner: object): NavAgentReading | null {
    const st = this.agents.get(owner);
    if (!st) return null;
    return { status: st.status, ...(st.reason ? { reason: st.reason } : {}), needs: st.needs, cell: st.cell, waypoint: st.waypoint, replans: st.replans };
  }
}

export function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}
