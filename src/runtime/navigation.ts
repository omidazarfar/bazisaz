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
//
// Ownership (B2 hardening): the NavSystem owns everything. It keeps at most MAX_GRIDS grids (one per wall group,
// least recently used dropped with its fields); a grid owns its size classes and its point connectivity; a field
// belongs to one class and is dropped with it (class evicted, grid rebuilt or dropped), so no field ever keeps a
// class or grid alive. Agents hold no class or grid: only the key of their class, the grid version and their own
// route (at most MAX_ROUTE cells), and an agent not seen for AGENT_IDLE_STEPS steps is forgotten. The classes of a
// replaced grid are kept only as `history` (their walkable cells, to rebuild near a change) for HISTORY_STEPS steps.
// `read().memory` adds up all of it.

export const NAV_CELL = 16;
/** The walls' own grid: 4 px, or coarser so it stays within MAX_FINE_CELLS. */
export const FINE = 4;
export const MAX_FINE_CELLS = 250000;
export const MAX_CELLS = 40000;
export const MAX_FIELDS = 16;
export const MAX_CLASSES = 12;
/**
 * Wall groups whose grids are kept at once; past it the least recently used is dropped (made again when needed). A soft
 * limit: a grid used in the last GRID_BUSY_STEPS steps is never dropped (dropping it would rebuild it the next step,
 * over and over), so a game navigating against more groups than this at the same time keeps one grid per such group;
 * `read().gridsOver` says by how many, and the memory reading counts them.
 */
export const MAX_GRIDS = 8;
/** A grid used within this many steps is in use and is not dropped to make room. */
export const GRID_BUSY_STEPS = 30;
/** A grid not used for this many steps is dropped (its wall group no longer navigated against). */
export const GRID_IDLE_STEPS = 1200;
/** How far (px, beyond its own size) an object looks for a way out of a tight spot, and the most places it tries. */
export const ESCAPE_NODES = 1500;
/** Cells of its route an agent keeps (it takes the next stretch from the field when it gets near the end). */
export const MAX_ROUTE = 512;
/** An agent not navigating for this many steps is forgotten (its route released; it plans afresh if it comes back). */
export const AGENT_IDLE_STEPS = 600;
/** The walkable cells of a replaced grid's classes are kept this many steps to rebuild near a change, then dropped. */
export const HISTORY_STEPS = 120;
/** Ways out tried when an object stands where its size cannot be anywhere (each a swept-box test). */
export const RECOVERY_TRIES = 32;
/** A failed look for a way out is not repeated for this many steps unless the object moved or the walls changed. */
export const RECOVERY_RETRY_STEPS = 15;
/** Route cells tried, at most, for a straight move out of a tight spot onto its route. */
export const PAST_TRIES = 4;
/** Up to this many walls in a group, a move the 4 px wall grid is unsure of (within one of its cells of a wall) is
 * checked against the walls themselves; with more, the grid's conservative answer stands. */
export const EXACT_WALLS = 400;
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
  | 'no safe way out' // clear where it stands, but every way to a place its size fits crosses a wall
  | 'checking why' // no way for it; the exact reason is worked out when the step's budget allows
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
  /** Called with a size class dropped from the cache (its fields go with it). */
  onEvict: ((k: NavClass) => void) | null = null;
  /**
   * The walkable cells of the replaced grid's classes, by class key, and where its walls changed: a class made again
   * copies them and works out again only near the change. Dropped entry by entry as classes are made, and all of it
   * after HISTORY_STEPS steps (NavSystem).
   */
  history: { walks: Map<string, Uint8Array>; dirty: NavBox; until: number } | null = null;
  /** Connected parts for a point-sized object (diagnostics: "too big for the way" or "walled off"). Built on demand. */
  private pointComp: Int32Array | null = null;
  /**
   * `prev`: the grid this one replaces, and the box (px) where its walls changed. Its wall mask and sums are copied and
   * only the changed box is marked again; its classes' walkable cells are kept as `history`. Nothing else of it is
   * kept, so it is released.
   */
  constructor(readonly tag: string, readonly cell: number, readonly width: number, readonly height: number, walls: NavBox[], readonly version: number, prev: { grid: NavGrid; dirty: NavBox; until: number } | null = null) {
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
    if (prev && prev.grid.cols === this.cols && prev.grid.rows === this.rows) {
      const walks = new Map<string, Uint8Array>();
      for (const [key, k] of prev.grid.classes) walks.set(key, k.walk);
      if (walks.size) this.history = { walks, dirty: prev.dirty, until: prev.until };
    }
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

  /**
   * Whether a box of half size (hw, hh) moved in a straight line from a to b touches no wall: the union of the boxes
   * at consecutive points at most one fine cell apart covers the swept area, and each union is one O(1) test.
   */
  sweepClear(ax: number, ay: number, bx: number, by: number, hw: number, hh: number): boolean {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / this.fine));
    let [px, py] = [ax, ay];
    for (let i = 1; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n;
      const y = ay + ((by - ay) * i) / n;
      if (this.boxBlocked(Math.min(px, x) - hw, Math.min(py, y) - hh, Math.max(px, x) + hw, Math.max(py, y) + hh)) return false;
      [px, py] = [x, y];
    }
    return true;
  }

  /** Whether a size can be served without making a size class (one kept, or a bigger one when the cache is full). */
  hasClass(hw: number, hh: number): boolean {
    const [rx, ry] = [Math.ceil(hw / 4) * 4, Math.ceil(hh / 4) * 4];
    if (this.classes.has(`${rx},${ry}`)) return true;
    if (this.classes.size < MAX_CLASSES) return false;
    for (const c of this.classes.values()) if (c.rx >= rx && c.ry >= ry) return true;
    return false;
  }

  /** The replaced grid's walkable cells are no longer kept (HISTORY_STEPS passed). */
  dropHistory(): void {
    this.history = null;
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
      const oldest = this.classes.keys().next().value as string;
      const gone = this.classes.get(oldest)!;
      this.classes.delete(oldest);
      this.onEvict?.(gone);
    }
    const old = this.history?.walks.get(key);
    k = new NavClass(this, rx, ry, old && this.history ? { walk: old, dirty: this.history.dirty } : null);
    if (old) this.history!.walks.delete(key);
    this.made++;
    this.classes.set(key, k);
    return k;
  }

  /** Whether the connected parts for a point-sized object are worked out (a pass over the grid if not). */
  hasPointParts(): boolean {
    return this.pointComp !== null;
  }

  /**
   * Connected parts for a point-sized object: a cell is open when its own box is clear. Kept apart from the size
   * classes, so a diagnostic never pushes a real class out of the cache.
   */
  pointParts(): Int32Array {
    if (this.pointComp) return this.pointComp;
    const { cols, rows, cell } = this;
    const open = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) open[r * cols + c] = this.boxBlocked(c * cell, r * cell, (c + 1) * cell, (r + 1) * cell) ? 0 : 1;
    return (this.pointComp = label(open, cols));
  }

  /** The open cell for a point nearest a cell, within `limit` rings, or -1. */
  pointNear(i: number, limit: number): number {
    const comp = this.pointParts();
    return nearestIn(i, limit, this.cols, this.rows, (j) => comp[j] >= 0);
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

  /** Memory it holds, by part (typed arrays exactly, plus a small fixed estimate per object). */
  bytes(): { grid: number; classes: number; components: number; history: number } {
    let classes = 0;
    let components = this.pointComp?.byteLength ?? 0;
    for (const k of this.classes.values()) {
      classes += k.walk.byteLength + OBJECT_BYTES;
      components += k.componentBytes();
    }
    let history = 0;
    if (this.history) for (const w of this.history.walks.values()) history += w.byteLength + OBJECT_BYTES;
    return { grid: this.sat.byteLength + (this.blocked?.byteLength ?? 0) + OBJECT_BYTES, classes, components, history };
  }
}

/** A rough allowance for one JS object and its small fields (estimates; typed arrays are counted exactly). */
const OBJECT_BYTES = 96;

/** Labels the connected parts of the open cells (4 neighbours; see NavClass.components). -1 for closed cells. */
function label(open: Uint8Array, cols: number): Int32Array {
  const n = open.length;
  const comp = new Int32Array(n).fill(-1);
  const queue = new Int32Array(n);
  let id = 0;
  for (let s = 0; s < n; s++) {
    if (!open[s] || comp[s] !== -1) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = s;
    comp[s] = id;
    while (head < tail) {
      const i = queue[head++];
      const c = i % cols;
      if (c > 0 && open[i - 1] && comp[i - 1] === -1) (comp[i - 1] = id), (queue[tail++] = i - 1);
      if (c < cols - 1 && open[i + 1] && comp[i + 1] === -1) (comp[i + 1] = id), (queue[tail++] = i + 1);
      if (i >= cols && open[i - cols] && comp[i - cols] === -1) (comp[i - cols] = id), (queue[tail++] = i - cols);
      if (i + cols < n && open[i + cols] && comp[i + cols] === -1) (comp[i + cols] = id), (queue[tail++] = i + cols);
    }
    id++;
  }
  return comp;
}

/** The cell nearest `i` (by rings, then distance) that passes `ok`, within `limit` rings; -1 if none. */
function nearestIn(i: number, limit: number, cols: number, rows: number, ok: (j: number) => boolean): number {
  if (ok(i)) return i;
  const c0 = i % cols;
  const r0 = (i - c0) / cols;
  for (let d = 1; d <= limit; d++) {
    let best = -1;
    let bestD = Infinity;
    for (let r = r0 - d; r <= r0 + d; r++) {
      if (r < 0 || r >= rows) continue;
      const edge = r === r0 - d || r === r0 + d;
      for (let c = c0 - d; c <= c0 + d; c += edge ? 1 : 2 * d) {
        if (c < 0 || c >= cols || !ok(r * cols + c)) continue;
        const dd = (c - c0) ** 2 + (r - r0) ** 2;
        if (dd < bestD) [best, bestD] = [r * cols + c, dd];
      }
    }
    if (best >= 0) return best;
  }
  return -1;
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
    return (this.comp ??= label(this.walk, this.grid.cols));
  }

  /** Whether the connected parts are worked out already (a pass over the grid if not). */
  hasComponents(): boolean {
    return this.comp !== null;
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
    return nearestIn(i, limit, this.grid.cols, this.grid.rows, (j) => this.walk[j] === 1);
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

  componentBytes(): number {
    return this.comp?.byteLength ?? 0;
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
    return this.dist.byteLength + this.seeds.length * 8 + this.closest.size * 16 + OBJECT_BYTES;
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

/** Per-object navigation state, owned by the NavSystem (forgotten AGENT_IDLE_STEPS after its last use). */
export interface NavAgent {
  status: NavStatus;
  reason?: NavReason;
  waypoint: { x: number; y: number } | null;
  replans: number;
  needs: { width: number; height: number };
  cell: number;
  /**
   * Its own copy of the next stretch of its route (cells toward the goal, at most MAX_ROUTE), taken from a shared
   * field: it keeps moving if the field is dropped. `truncated`: the route goes on past it.
   */
  path: Int32Array;
  truncated: boolean;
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
  /**
   * The last aim, the step it was worked out on, whether it was the goal itself (which moves with the target), and
   * the goal then. Reused for up to AIM_EVERY steps only while the straight line from where the object is now to the
   * aim is still safe for its size (it may have been pushed since).
   */
  aimPoint: { x: number; y: number } | null;
  aimStep: number;
  aimIsGoal: boolean;
  aimGoal: { x: number; y: number };
  /** The key of its size class on grid `gridVersion` (no reference: a class dropped from the cache is released). */
  classKey: string;
  gridVersion: number;
  size: string;
  /** The last step it navigated (to forget it when idle). */
  seen: number;
  /** Where it heads to step out of a tight spot (a point on a checked way out), and the grid it was chosen on. */
  recover: { cell: number; point: { x: number; y: number }; version: number } | null;
  /** Where and when a look for a way out last failed (not repeated at once: it is the costliest search). */
  stuck?: { x: number; y: number; version: number; step: number };
}

/** Memory navigation holds, by part, in KB (typed arrays exactly; objects by a fixed estimate). */
export interface NavMemory {
  /** Wall masks and their sums, one per kept grid. */
  gridsKB: number;
  /** Walkable cells of the kept size classes. */
  classesKB: number;
  /** Connected parts (per class when asked for "closest", and for a point, for reasons). */
  componentsKB: number;
  /** Shared distance fields. */
  fieldsKB: number;
  /** Agents' own route copies and state. */
  routesKB: number;
  /** Walkable cells of replaced grids, kept for HISTORY_STEPS steps to rebuild near a change. */
  historyKB: number;
  totalKB: number;
  agents: number;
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
  /** Fields kept now, grids kept now, size classes kept now, and the estimated total memory (KB; = memory.totalKB). */
  fields: number;
  grids: number;
  /** Grids kept beyond MAX_GRIDS because every one is in use (more wall groups navigated against at once). */
  gridsOver?: number;
  classes: number;
  memoryKB: number;
  /** The same memory by part. */
  memory?: NavMemory;
  /** Builds that waited for the per-step budget (fields, classes, connected parts). */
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
  /** M3.C: budgets follow fixed counts only, never the milliseconds spent (replayable on any machine). */
  deterministic?: boolean;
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

interface GridEntry {
  grid: NavGrid;
  /** The walls it was built from, and their places at ¼ px (compared exactly, value by value, to see a change). */
  walls: NavWall[];
  places: Float64Array;
  checked: number;
  used: number;
}

/**
 * The navigation of one scene: grids per wall group, shared fields, agents, budgets. Dropped with the scene.
 *
 * Budgets are per engine step (a rendered frame may run more than one step, so a frame may do up to that many times
 * the work): at most one grid rebuild per wall group, FIELD_BUILDS_PER_STEP fields, and CLASS_BUILDS_PER_STEP passes
 * over the grid (size classes, connected parts for "closest" and for reasons), each kind after the first only while
 * the step's navigation has taken less than BUILD_BUDGET_MS (a soft limit: one build is not interrupted).
 */
export class NavSystem {
  private readonly grids = new Map<string, GridEntry>();
  private readonly fields = new Map<string, NavField>();
  private readonly agents = new Map<object, NavAgent>();
  private step = 0;
  private time = 0;
  private builds = 0;
  private classesMade = 0;
  private stepStart = 0;
  private version = 0;
  private counts: Record<string, number> = {};
  private lastCounts: Record<string, number> = {};
  /** Work done so far (for tests and the lab): grid rebuilds, fields, classes, connected parts. */
  private work = { rebuilds: 0, fields: 0, classes: 0, components: 0 };
  meter: NavMeter | null = null;

  constructor(private readonly world: NavWorld) {}

  /** Milliseconds of this step's budget spent so far; always 0 in deterministic mode, where counts alone decide. */
  private spentMs(): number {
    return this.world.deterministic ? 0 : performance.now() - this.stepStart;
  }

  beginStep(time: number): void {
    this.step++;
    this.time = time;
    this.builds = 0;
    this.classesMade = 0;
    this.stepStart = performance.now();
    this.lastCounts = this.counts;
    this.counts = {};
    if (this.step % 60 === 0) {
      // Forget agents that stopped navigating (destroyed, chase switched off): their routes are released.
      for (const [o, a] of this.agents) if (this.step - a.seen > AGENT_IDLE_STEPS) this.agents.delete(o);
      for (const [t, e] of this.grids) {
        if (e.grid.history && this.step > e.grid.history.until) e.grid.dropHistory();
        if (this.step - e.used > GRID_IDLE_STEPS) {
          this.grids.delete(t);
          this.dropFields((f) => f.klass.grid === e.grid);
        }
      }
    }
    if (this.grids.size > MAX_GRIDS) {
      // Over the limit (groups were all in use at once): back down to it as soon as they are no longer in use.
      const quiet = [...this.grids].filter(([, e]) => this.step - e.used > GRID_BUSY_STEPS).sort((x, y) => x[1].used - y[1].used);
      for (const [t, e] of quiet) {
        if (this.grids.size <= MAX_GRIDS) break;
        this.grids.delete(t);
        this.dropFields((f) => f.klass.grid === e.grid);
      }
    }
  }

  /** Cumulative work (grid rebuilds, fields, size classes, connected parts). */
  workDone(): { rebuilds: number; fields: number; classes: number; components: number } {
    return { ...this.work };
  }

  /** The grid cell for a world: 16 px, or bigger so the grid stays within MAX_CELLS (routes are then refused, never unsafe). */
  static cellFor(width: number, height: number): number {
    let cell = Math.max(NAV_CELL, Math.ceil(Math.sqrt((width * height) / MAX_CELLS)));
    while (Math.ceil(width / cell) * Math.ceil(height / cell) > MAX_CELLS) cell++;
    return cell;
  }

  /** Whether one more pass over the grid (a size class, connected parts) fits this step's budget; counts it if so. */
  private passAllowed(): boolean {
    if (this.classesMade >= CLASS_BUILDS_PER_STEP || (this.classesMade > 0 && this.spentMs() >= BUILD_BUDGET_MS)) {
      if (this.meter) this.meter.deferred++;
      return false;
    }
    this.classesMade++;
    return true;
  }

  /** A field, a class and all fields of a class or grid are dropped together. */
  private dropFields(match: (f: NavField) => boolean): void {
    for (const [k, f] of this.fields) if (match(f)) this.fields.delete(k);
  }

  /**
   * The grid of a wall group, rebuilt when any of its walls was made, destroyed, shown, hidden, moved or resized
   * (checked once a step, wall by wall at ¼ px; a change under ⅛ px is below the grid's 1 px edge tolerance).
   */
  grid(tag: string): NavGrid {
    const kept = this.grids.get(tag);
    if (kept && kept.checked === this.step) {
      kept.used = this.step;
      return kept.grid;
    }
    const walls = this.world.walls(tag);
    const places = new Float64Array(walls.length * 5);
    walls.forEach((w, i) => places.set([w.key, Math.round(w.x * 4), Math.round(w.y * 4), Math.round(w.width * 4), Math.round(w.height * 4)], i * 5));
    if (kept && kept.places.length === places.length && kept.places.every((v, i) => v === places[i])) {
      kept.checked = kept.used = this.step;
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
    const prev = kept && x1 > x0 && dirty.width * dirty.height < (this.world.width * this.world.height) / 4 ? { grid: kept.grid, dirty, until: this.step + HISTORY_STEPS } : null;
    const grid = new NavGrid(tag, NavSystem.cellFor(this.world.width, this.world.height), this.world.width, this.world.height, walls, ++this.version, prev);
    grid.onEvict = (k) => this.dropFields((f) => f.klass === k);
    // Fields of the old grid go with it: none can lead through a wall made since. The old grid is no longer referenced.
    if (kept) this.dropFields((f) => f.klass.grid === kept.grid);
    if (!kept && this.grids.size >= MAX_GRIDS) {
      // Too many wall groups at once: the least recently used grid not in use goes, with its fields. All in use: kept.
      let oldest: string | null = null;
      for (const [t, e] of this.grids) if (this.step - e.used > GRID_BUSY_STEPS && (oldest === null || e.used < this.grids.get(oldest)!.used)) oldest = t;
      if (oldest !== null) {
        const gone = this.grids.get(oldest)!;
        this.grids.delete(oldest);
        this.dropFields((f) => f.klass.grid === gone.grid);
      }
    }
    this.grids.set(tag, { grid, walls, places, checked: this.step, used: this.step });
    this.work.rebuilds++;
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
      const spent = this.spentMs();
      const allowed = urgent ? this.builds === 0 || (this.builds < FIELD_BUILDS_PER_STEP && spent < BUILD_BUDGET_MS) : this.builds < FIELD_BUILDS_PER_STEP - 1 && spent < BUILD_BUDGET_MS / 2;
      if (!allowed) {
        if (this.meter) this.meter.deferred++;
        return null;
      }
      this.builds++;
      this.work.fields++;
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

  /** The size class an object uses on this grid: the one it had if still kept, else from the cache or made (budget). */
  private classOf(st: NavAgent | undefined, grid: NavGrid, q: NavRequest): NavClass | null {
    const size = `${q.hw},${q.hh}`;
    if (st && st.gridVersion === grid.version && st.size === size) {
      const k = grid.classes.get(st.classKey);
      if (k) return k;
    }
    if (!grid.hasClass(q.hw, q.hh) && !this.passAllowed()) return null;
    const made = grid.made;
    const tc = this.meter ? performance.now() : 0;
    const klass = grid.classFor(q.hw, q.hh);
    if (grid.made !== made) {
      this.work.classes++;
      if (this.meter) {
        const ms = performance.now() - tc;
        this.meter.classBuilds++;
        this.meter.classWorstMs = Math.max(this.meter.classWorstMs, ms);
      }
    }
    if (st) {
      st.classKey = `${klass.rx},${klass.ry}`;
      st.gridVersion = grid.version;
      st.size = size;
    }
    return klass;
  }

  private route(owner: object, q: NavRequest): { x: number; y: number } | null {
    const grid = this.grid(q.tag);
    const { cell } = grid;
    let st = this.agents.get(owner);
    if (st) st.seen = this.step;
    const klass = this.classOf(st, grid, q);
    if (!klass) {
      if (st) {
        st.status = 'waiting';
        st.reason = 'field pending';
      }
      return null;
    }
    const { rx, ry } = klass;
    if (!st) {
      st = {
        status: 'waiting', waypoint: null, replans: 0, needs: { width: 0, height: 0 }, cell, path: new Int32Array(0), truncated: false, along: 0,
        planKey: '', planGoal: -1, plannedAt: -Infinity, planStatus: 'waiting', planPoint: null, planFrom: -1,
        aimPoint: null, aimStep: -1, aimIsGoal: false, aimGoal: { x: NaN, y: NaN },
        classKey: `${rx},${ry}`, gridVersion: grid.version, size: `${q.hw},${q.hh}`, seen: this.step, recover: null,
      };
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
    // The same route, grid and aim as a step or two ago, and the straight line from where it is now (a crowd or a
    // knockback may have moved it) to that aim still safe for its size: the same aim.
    if (
      agent.aimPoint && agent.planKey === planKey && this.step - agent.aimStep < AIM_EVERY && agent.status !== 'waiting' &&
      // A moving target changes the aim only where the aim is the target itself or the route's last stretch.
      ((Math.abs(q.goal.x - agent.aimGoal.x) < 4 && Math.abs(q.goal.y - agent.aimGoal.y) < 4) || (!agent.aimIsGoal && agent.along + LOOKAHEAD < agent.path.length)) &&
      // Its size class's line test, or, where that cannot say (pressed into a cell too tight for its size class), its
      // own box swept along the line.
      (klass.clearLine(q.x, q.y, agent.aimPoint.x, agent.aimPoint.y) ||
        this.sweepSafe(grid, this.grids.get(q.tag)?.walls ?? [], q.x, q.y, agent.aimPoint.x, agent.aimPoint.y, Math.max(0, q.hw - 1), Math.max(0, q.hh - 1)))
    ) return agent.aimPoint;
    let here = grid.cellOf(q.x, q.y);
    const inside = q.x >= 0 && q.y >= 0 && q.x < this.world.width && q.y < this.world.height;
    let edge: { x: number; y: number } | null = null;
    if (!inside || !klass.walk[here]) {
      const out = this.stepOut(agent, grid, klass, here, q, inside);
      if (out.kind === 'stay') {
        agent.path = new Int32Array(0);
        agent.planKey = '';
        agent.aimPoint = null;
        set('waiting', out.reason);
        return null;
      }
      if (out.kind === 'unstuck') {
        agent.path = new Int32Array(0);
        agent.planKey = '';
        agent.aimPoint = null;
        set('unstuck', out.reason);
        return out.point;
      }
      // Clear, but where its size cannot be anywhere in its cell (a crowd pressed it there): its route goes on from a
      // cell it fits, reached by a straight move checked safe for its box.
      here = out.cell;
      edge = out.point;
    } else agent.recover = null;
    const outside = q.goal.x < 0 || q.goal.y < 0 || q.goal.x >= this.world.width || q.goal.y >= this.world.height;
    const goalPoint = { x: Math.min(this.world.width - 1, Math.max(0, q.goal.x)), y: Math.min(this.world.height - 1, Math.max(0, q.goal.y)) };
    const goal = grid.cellOf(goalPoint.x, goalPoint.y);
    // Stepping out: its progress is judged from the cell it steps out to, so its route is kept, not planned each step.
    let next = this.progress(agent, grid, klass, here, edge ? { ...q, ...grid.centre(here) } : q, planKey);
    // A route kept only in part: the next stretch is taken from the field before this one runs out.
    const shortRoute = agent.truncated && next >= 0 && next + LOOKAHEAD >= agent.path.length;
    const usable = next >= 0;
    const refresh = !usable || shortRoute || (agent.planGoal !== goal && this.time - agent.plannedAt >= REPLAN);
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
    if (agent.planReason === 'checking why') agent.planReason = this.whyNot(grid, here, goal);
    if (agent.planStatus === 'waiting') {
      set('waiting', agent.planReason);
      return null;
    }
    const target = agent.planPoint ?? goalPoint;
    let aim = edge ? this.past(grid, agent, q, edge) : this.follow(klass, agent.path, agent.along, q, target);
    if (aim === LOST) {
      // Pushed where no cell ahead on its route is in a straight safe line: a fresh route from where it is (its first
      // cell is a neighbour of its own, always in a safe line).
      aim = null;
      if (this.plan(agent, klass, here, goal, goalPoint, q, true)) {
        agent.planKey = planKey;
        agent.along = 0;
        const again = this.follow(klass, agent.path, 0, q, agent.planPoint ?? goalPoint);
        aim = again === LOST ? null : again;
      }
    }
    agent.aimPoint = aim;
    agent.aimStep = this.step;
    agent.aimIsGoal = aim === target;
    agent.aimGoal = { x: q.goal.x, y: q.goal.y };
    const status = agent.planStatus === 'closest' ? 'closest' : aim && Math.hypot(aim.x - q.x, aim.y - q.y) > 1 ? 'moving' : 'arrived';
    set(status, agent.planReason ?? (outside ? 'target outside the world' : undefined));
    return aim;
  }

  /**
   * Whether a straight move of a box of half size (hw, hh) from a to b stays clear of the walls and in the world: the
   * grid's quick, conservative test; where it says no, the walls themselves (up to EXACT_WALLS), as an object pressed
   * against a wall is within one 4 px grid cell of it and the grid cannot tell touching from overlapping.
   */
  private sweepSafe(grid: NavGrid, walls: NavBox[], ax: number, ay: number, bx: number, by: number, hw: number, hh: number): boolean {
    if (grid.sweepClear(ax, ay, bx, by, hw, hh)) return true;
    if (walls.length > EXACT_WALLS) return false;
    const inWorld = (x: number, y: number) => x - hw >= 0 && y - hh >= 0 && x + hw <= grid.width && y + hh <= grid.height;
    if (!inWorld(ax, ay) || !inWorld(bx, by)) return false;
    return !walls.some((w) => segmentHitsBox(ax, ay, bx, by, { x: w.x - hw, y: w.y - hh, width: w.width + 2 * hw, height: w.height + 2 * hh }));
  }

  /**
   * The nearest cell its size fits that a straight move of its box reaches clear of the walls (at most RECOVERY_TRIES
   * cells, ring by ring): when the way-out search found none (e.g. it is pressed against a wall in a narrow spot).
   */
  private nearestSafe(grid: NavGrid, walls: NavBox[], klass: NavClass, here: number, x: number, y: number, hw: number, hh: number): { cell: number; point: { x: number; y: number } } | null {
    const limit = Math.ceil((2 * Math.max(klass.rx, klass.ry)) / grid.cell) + 4;
    const c0 = here % grid.cols;
    const r0 = (here - c0) / grid.cols;
    let tries = 0;
    for (let d = 1; d <= limit && tries < RECOVERY_TRIES; d++) {
      const ring: number[] = [];
      for (let rr = r0 - d; rr <= r0 + d; rr++) {
        if (rr < 0 || rr >= grid.rows) continue;
        const rim = rr === r0 - d || rr === r0 + d;
        for (let c = c0 - d; c <= c0 + d; c += rim ? 1 : 2 * d) if (c >= 0 && c < grid.cols && klass.walk[rr * grid.cols + c]) ring.push(rr * grid.cols + c);
      }
      const dist = (i: number) => {
        const p = grid.centre(i);
        return (p.x - x) ** 2 + (p.y - y) ** 2;
      };
      ring.sort((a, b) => dist(a) - dist(b));
      for (const i of ring) {
        if (++tries > RECOVERY_TRIES) break;
        const p = grid.centre(i);
        if (this.sweepSafe(grid, walls, x, y, p.x, p.y, hw, hh)) return { cell: i, point: p };
      }
    }
    return null;
  }

  /**
   * Stepping out of a tight spot: the farthest cell a little way along its route that a straight move of its own box
   * reaches clear of the walls (it need not go back to the route first), or else the way out.
   */
  private past(grid: NavGrid, agent: NavAgent, q: NavRequest, edge: { x: number; y: number }): { x: number; y: number } {
    const [hw, hh] = [Math.max(0, q.hw - 1), Math.max(0, q.hh - 1)];
    // At most PAST_TRIES cells, farthest first, spread over the look-ahead.
    const end = Math.min(agent.path.length, agent.along + LOOKAHEAD) - 1;
    const stride = Math.max(1, Math.ceil((end - agent.along + 1) / PAST_TRIES));
    for (let k = end; k >= agent.along; k -= stride) {
      const p = grid.centre(agent.path[k]);
      if (this.sweepSafe(grid, this.grids.get(q.tag)?.walls ?? [], q.x, q.y, p.x, p.y, hw, hh)) return p;
    }
    return edge;
  }

  /** Where it is on its own route (the index of the cell it heads for), or -1 if it has none or was pushed off it. */
  private progress(agent: NavAgent, grid: NavGrid, klass: NavClass, here: number, q: NavRequest, planKey: string): number {
    if (agent.planKey !== planKey) return -1;
    const { cell, cols } = grid;
    const path = agent.path;
    if (agent.along >= path.length) {
      // Route done: fine while it is still near its end.
      const end = path.length ? path[path.length - 1] : agent.planFrom;
      const [ec, er, hc, hr] = [end % cols, Math.floor(end / cols), here % cols, Math.floor(here / cols)];
      return Math.max(Math.abs(ec - hc), Math.abs(er - hr)) <= 2 ? path.length : -1;
    }
    // The route cell nearest it, a little behind to well ahead: a crowd or a push may keep it off the exact cells, so
    // progress is by nearness, not by standing on them.
    let [best, bestD] = [-1, Infinity];
    for (let k = Math.max(0, agent.along - 2); k < Math.min(path.length, agent.along + 24); k++) {
      const c = path[k] % cols;
      const dx = (c + 0.5) * cell - q.x;
      const dy = ((path[k] - c) / cols + 0.5) * cell - q.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) [best, bestD] = [k, d];
    }
    // A route cell within its own half size counts as reached (a crowd can keep two from the same cell). Never one on
    // the other side of a thin wall: the nearest must be in a straight safe line.
    if (best < 0) return -1;
    const b = grid.centre(path[best]);
    if (bestD <= Math.max(1.5 * cell, Math.min(q.hw, q.hh) + cell / 2) ** 2 && klass.clearLine(q.x, q.y, b.x, b.y)) return best + 1;
    // Farther off: still fine if the cell it heads for is in a straight safe line.
    const p = grid.centre(path[agent.along]);
    return klass.clearLine(q.x, q.y, p.x, p.y) ? agent.along : -1;
  }

  /**
   * An object where its size cannot be anywhere in its cell (or outside the world).
   *
   * Clear of the walls: it looks for a way out to a cell its size fits, over points `fine` px apart around it where its
   * whole box is clear (a step between two such neighbours sweeps nothing else), breadth first, at most ESCAPE_NODES
   * points; it heads for the farthest point of that way that a straight move of its box reaches ("edge"). None within
   * reach: it stays, "no safe way out" (a crowd or the player may free it; it tries again each step).
   *
   * Already overlapping a wall (spawned or pushed into it, a wall moved onto it): the nearest cell its size fits whose
   * way does not cross any wall other than those it is in ("unstuck"); the body's own collision pushes it out of the one
   * it is in. No teleport. If every way crosses another wall, towards the nearest such cell all the same, said.
   */
  private stepOut(agent: NavAgent, grid: NavGrid, klass: NavClass, here: number, q: NavRequest, inside: boolean):
    | { kind: 'edge'; cell: number; point: { x: number; y: number } }
    | { kind: 'unstuck'; point: { x: number; y: number }; reason?: NavReason }
    | { kind: 'stay'; reason: NavReason } {
    const { cell } = grid;
    const [hw, hh] = [Math.max(0, q.hw - 1), Math.max(0, q.hh - 1)];
    const walls = this.grids.get(q.tag)?.walls ?? [];
    const touches = (w: NavBox) => w.x < q.x + hw && w.x + w.width > q.x - hw && w.y < q.y + hh && w.y + w.height > q.y - hh;
    // The world's edge counts as a wall: a box partly outside it (spawned there) gets back in as from a wall.
    const out = q.x - hw < 0 || q.y - hh < 0 || q.x + hw > this.world.width || q.y + hh > this.world.height;
    const overlapping = !inside || out || walls.some(touches);
    // The way chosen a step ago, while a straight move to it is still safe and it is not there yet.
    const r = agent.recover;
    if (r && r.version === grid.version && Math.hypot(r.point.x - q.x, r.point.y - q.y) > 1) {
      const ok = overlapping ? !walls.some((w) => !touches(w) && segmentHitsBox(q.x, q.y, r.point.x, r.point.y, w)) : this.sweepSafe(grid, walls, q.x, q.y, r.point.x, r.point.y, hw, hh);
      if (ok) return overlapping ? { kind: 'unstuck', point: r.point } : { kind: 'edge', cell: r.cell, point: r.point };
    }
    agent.recover = null;
    if (!overlapping) {
      const s = agent.stuck;
      const reason: NavReason = klass.nearestWalkable(here, Math.ceil((2 * Math.max(klass.rx, klass.ry)) / cell) + 4) < 0 ? 'no room here' : 'no safe way out';
      if (s && s.version === grid.version && this.step - s.step < RECOVERY_RETRY_STEPS && Math.abs(s.x - q.x) < 2 && Math.abs(s.y - q.y) < 2) return { kind: 'stay', reason };
      const way = this.escape(grid, walls, klass, q.x, q.y, hw, hh) ?? this.nearestSafe(grid, walls, klass, here, q.x, q.y, hw, hh);
      if (!way) {
        agent.stuck = { x: q.x, y: q.y, version: grid.version, step: this.step };
        return { kind: 'stay', reason };
      }
      agent.stuck = undefined;
      agent.recover = { cell: way.cell, point: way.point, version: grid.version };
      return { kind: 'edge', cell: way.cell, point: way.point };
    }
    const limit = Math.ceil((2 * Math.max(klass.rx, klass.ry)) / cell) + 4;
    const c0 = here % grid.cols;
    const r0 = (here - c0) / grid.cols;
    let nearest = -1;
    let tries = 0;
    for (let d = 1; d <= limit && tries < RECOVERY_TRIES; d++) {
      const ring: number[] = [];
      for (let rr = r0 - d; rr <= r0 + d; rr++) {
        if (rr < 0 || rr >= grid.rows) continue;
        const rim = rr === r0 - d || rr === r0 + d;
        for (let c = c0 - d; c <= c0 + d; c += rim ? 1 : 2 * d) if (c >= 0 && c < grid.cols && klass.walk[rr * grid.cols + c]) ring.push(rr * grid.cols + c);
      }
      const dist = (i: number) => {
        const p = grid.centre(i);
        return (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
      };
      ring.sort((a, b) => dist(a) - dist(b));
      for (const i of ring) {
        if (nearest < 0) nearest = i;
        if (++tries > RECOVERY_TRIES) break;
        const p = grid.centre(i);
        if (!walls.some((w) => !touches(w) && segmentHitsBox(q.x, q.y, p.x, p.y, w))) {
          agent.recover = { cell: i, point: p, version: grid.version };
          return { kind: 'unstuck', point: p };
        }
      }
    }
    if (nearest < 0) return { kind: 'stay', reason: 'no room here' };
    return { kind: 'unstuck', point: grid.centre(nearest), reason: 'no safe way out' };
  }

  /**
   * A way out for a clear object of half size (hw, hh) at (x, y): breadth first over points `fine` px apart where its box
   * is clear, until a point inside a cell its size fits. Returns that cell and the farthest point of the way that a
   * straight move reaches safely, or null.
   */
  private escape(grid: NavGrid, walls: NavBox[], klass: NavClass, x: number, y: number, hw: number, hh: number): { cell: number; point: { x: number; y: number } } | null {
    const reach = 2 * Math.max(klass.rx, klass.ry) + 4 * grid.cell;
    const step = Math.max(grid.fine, Math.ceil((2 * reach) / Math.sqrt(ESCAPE_NODES)));
    const n = 2 * Math.floor(reach / step) + 1;
    const mid = (n - 1) / 2;
    const from = new Int32Array(n * n).fill(-2);
    const queue = new Int32Array(n * n);
    const start = mid * n + mid;
    from[start] = -1;
    let [head, tail] = [0, 0];
    queue[tail++] = start;
    const px = (i: number) => x + ((i % n) - mid) * step;
    const py = (i: number) => y + (Math.floor(i / n) - mid) * step;
    let found = -1;
    while (head < tail) {
      const i = queue[head++];
      const cx = px(i);
      const cy = py(i);
      if (i !== start && cx >= 0 && cy >= 0 && cx < grid.width && cy < grid.height && klass.walk[grid.cellOf(cx, cy)]) {
        found = i;
        break;
      }
      const c = i % n;
      for (const j of [c > 0 ? i - 1 : -1, c < n - 1 ? i + 1 : -1, i >= n ? i - n : -1, i + n < n * n ? i + n : -1]) {
        if (j < 0 || from[j] !== -2) continue;
        const jx = px(j);
        const jy = py(j);
        // A step to a neighbour along one axis sweeps exactly the union of the two boxes.
        // From where it stands (maybe within a grid cell of a wall it touches): checked against the walls if unsure.
        if (i === start ? !this.sweepSafe(grid, walls, cx, cy, jx, jy, hw, hh) : grid.boxBlocked(Math.min(cx, jx) - hw, Math.min(cy, jy) - hh, Math.max(cx, jx) + hw, Math.max(cy, jy) + hh)) {
          from[j] = -3;
          continue;
        }
        from[j] = i;
        queue[tail++] = j;
      }
    }
    if (found < 0) return null;
    // The way back from the found point; the farthest point of it in a straight safe move from here.
    const way: number[] = [];
    for (let i = found; i >= 0; i = from[i]) way.push(i);
    way.reverse();
    let best = way[1] ?? found;
    for (let k = way.length - 1; k >= 1; k--) {
      if (this.sweepSafe(grid, walls, x, y, px(way[k]), py(way[k]), hw, hh)) {
        best = way[k];
        break;
      }
    }
    return { cell: grid.cellOf(px(found), py(found)), point: { x: px(best), y: py(best) } };
  }

  /** A new route for one object, from a shared field (built if needed and the budget allows). False if it must wait. */
  private plan(agent: NavAgent, klass: NavClass, here: number, goal: number, goalPoint: { x: number; y: number }, q: NavRequest, urgent: boolean): boolean {
    const grid = klass.grid;
    const { rx, ry } = klass;
    const f = this.field(`${q.tag}|${rx},${ry}|${q.goalKey}`, klass, goal, goalPoint, urgent);
    if (!f) return false;
    if (f.reaches(here)) {
      this.take(agent, f, here, goal);
      agent.planStatus = 'moving';
      agent.planReason = undefined;
      agent.planPoint = null;
      return true;
    }
    // No way. The reachable place nearest the target needs the connected parts of this size (a pass over the grid,
    // counted in the class budget; it waits a step if the budget is spent).
    if (q.ifNoWay !== 'wait' && !klass.hasComponents()) {
      if (!this.passAllowed()) return false;
      this.work.components++;
    }
    const reason = f.seeds.length ? this.whyNot(grid, here, goal) : 'no room at the target';
    if (q.ifNoWay === 'wait') {
      this.mark(agent, here, goal);
      agent.path = new Int32Array(0);
      agent.truncated = false;
      agent.planStatus = 'waiting';
      agent.planReason = reason;
      return true;
    }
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
    if (g.reaches(here)) this.take(agent, g, here, goal);
    else {
      this.mark(agent, here, goal);
      agent.path = new Int32Array(0);
      agent.truncated = false;
    }
    agent.planStatus = 'closest';
    agent.planReason = reason;
    agent.planPoint = near;
    return true;
  }

  private mark(agent: NavAgent, here: number, goal: number): void {
    agent.plannedAt = this.time;
    agent.planGoal = goal;
    agent.planFrom = here;
    agent.replans++;
  }

  /** Its own copy of the next stretch (at most MAX_ROUTE cells) down a field from a cell. */
  private take(agent: NavAgent, f: NavField, from: number, goal: number): void {
    this.mark(agent, from, goal);
    const path: number[] = [];
    let i = f.next(from);
    for (let guard = 0; i >= 0 && path.length < MAX_ROUTE && guard < f.dist.length; guard++) {
      path.push(i);
      i = f.next(i);
    }
    agent.path = Int32Array.from(path);
    agent.truncated = i >= 0 && path.length >= MAX_ROUTE;
  }

  /**
   * Why there is no way: "too big for the way" when a point-sized object would get there, else "target walled off".
   * That needs the point's connected parts (a pass over the grid, in the class budget): until they are made the reason
   * is "checking why", worked out again on a later step.
   */
  private whyNot(grid: NavGrid, here: number, goal: number): NavReason {
    if (!grid.hasPointParts()) {
      if (!this.passAllowed()) return 'checking why';
      this.work.components++;
    }
    const comps = grid.pointParts();
    const from = grid.pointNear(here, 2);
    const to = grid.pointNear(goal, 2);
    return from >= 0 && to >= 0 && comps[from] === comps[to] ? 'too big for the way' : 'target walled off';
  }

  /**
   * The farthest of the next cells of its route that a straight line reaches safely; the goal itself once in view.
   * LOST when none ahead is in a safe straight line (pushed off its route): the caller plans afresh.
   */
  private follow(klass: NavClass, path: Int32Array, along: number, q: NavRequest, goalPoint: { x: number; y: number }): { x: number; y: number } | null | typeof LOST {
    const grid = klass.grid;
    const chain = path.subarray(along, along + LOOKAHEAD);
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
    if (!found && chain.length) found = ok(0);
    if (found) return found;
    if (chain.length) return LOST;
    // At the end of its route (the goal's cell, or as near as its size allows): as far toward the goal as is safe.
    [lo, hi] = [0, 1];
    for (let k = 0; k < 8; k++) {
      const mid = (lo + hi) / 2;
      if (klass.clearLine(q.x, q.y, q.x + (goalPoint.x - q.x) * mid, q.y + (goalPoint.y - q.y) * mid)) lo = mid;
      else hi = mid;
    }
    return lo > 0 ? { x: q.x + (goalPoint.x - q.x) * lo, y: q.y + (goalPoint.y - q.y) * lo } : null;
  }

  /** Memory held now, by part. */
  memory(): NavMemory {
    let [grids, classes, components, history, fields, routes] = [0, 0, 0, 0, 0, 0];
    for (const { grid, walls } of this.grids.values()) {
      const b = grid.bytes();
      grids += b.grid + walls.length * 48;
      classes += b.classes;
      components += b.components;
      history += b.history;
    }
    for (const f of this.fields.values()) fields += f.bytes();
    for (const a of this.agents.values()) routes += a.path.byteLength + 2 * OBJECT_BYTES;
    const kb = (n: number) => Math.round(n / 1024);
    const total = grids + classes + components + history + fields + routes;
    return { gridsKB: kb(grids), classesKB: kb(classes), componentsKB: kb(components), fieldsKB: kb(fields), routesKB: kb(routes), historyKB: kb(history), totalKB: kb(total), agents: this.agents.size };
  }

  /** Resource view never consumes the performance meter. */
  resources() {
    let classes=0;for(const {grid} of this.grids.values())classes+=grid.classes.size;
    const memory=this.memory();return{fields:this.fields.size,grids:this.grids.size,classes,agents:this.agents.size,memoryKB:memory.totalKB,memory};
  }

  /** What the lab shows of the system. */
  read(): NavReading {
    let classes = 0;
    const cellPx: number[] = [];
    for (const { grid } of this.grids.values()) {
      classes += grid.classes.size;
      cellPx.push(grid.cell);
    }
    const memory = this.memory();
    const m = this.meter?.read() ?? { ms: { mean: 0, median: 0, p95: 0, worst: 0, frames: 0 }, rebuilds: 0, rebuildWorstMs: 0, fieldBuilds: 0, fieldWorstMs: 0, classBuilds: 0, classWorstMs: 0, deferred: 0, legacyQueries: 0 };
    return { ...m, fields: this.fields.size, grids: this.grids.size, gridsOver: Math.max(0, this.grids.size - MAX_GRIDS), classes, memoryKB: memory.totalKB, memory, agents: { ...this.lastCounts }, cellPx };
  }

  agentOf(owner: object): NavAgentReading | null {
    const st = this.agents.get(owner);
    if (!st) return null;
    return { status: st.status, ...(st.reason ? { reason: st.reason } : {}), needs: st.needs, cell: st.cell, waypoint: st.waypoint, replans: st.replans };
  }
}

/** "Pushed off its route": no cell ahead in a straight safe line. */
const LOST = Symbol('lost');

/** Whether the segment a→b passes through the inside of a box. */
function segmentHitsBox(ax: number, ay: number, bx: number, by: number, w: NavBox): boolean {
  let [t0, t1] = [0, 1];
  const dx = bx - ax;
  const dy = by - ay;
  const clip = (p: number, q: number): boolean => {
    if (p === 0) return q > 0;
    const t = q / p;
    if (p < 0) {
      if (t > t1) return false;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return false;
      if (t < t1) t1 = t;
    }
    return true;
  };
  return clip(-dx, ax - w.x) && clip(dx, w.x + w.width - ax) && clip(-dy, ay - w.y) && clip(dy, w.y + w.height - ay) && t0 < t1;
}

export function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}
