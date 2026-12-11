import type { Context, Entity, Game } from "./Game";
import type { HitReading, SweepSettings } from "../format/spatial";
import { collisionBox, type SpatialHit, type SpatialRequest } from "./spatial";
export interface MotionRun {
  seen: Set<number>;
  stopped: boolean;
  pointer?: Context["pointer"];
}
export const motionRun = (context: Context = {}): MotionRun => ({
  seen: new Set(),
  stopped: false,
  pointer: context.pointer,
});
/** State belongs to a motion or live actor, not an unbounded historical pair map. */
export class SweptMotion {
  private generation = 0;
  private actors = new WeakMap<
    Entity,
    Map<string, { serial: number; run: MotionRun }>
  >();
  private calls: {
    name: string;
    kind: "hit"|"block";
    source: Entity;
    target: Entity;
    hit: HitReading;
    pointer?: Context["pointer"];
  }[] = [];
  readonly recent: Record<string, number | string | boolean>[] = [];
  readonly stats = {
    queries: 0,
    attempts: 0,
    callbacks: 0,
    hitCallbacks:0,blockCallbacks:0,skippedCallbacks:0,
    admittedCallbacks:0,rejectedCallbacks:0,
    stops: 0,
    truncated: 0,
    deduplicated: 0,
    overflow: 0,
    unsupported: 0,
  };
  constructor(private game: Game) {}
  clear(): void {
    this.generation++;
    for (const c of this.calls) this.dropped(c, 'reset');
    this.actors = new WeakMap();
    this.calls = [];
    this.recent.length = 0;
  }
  pendingCallbacks():number {return this.calls.length;}
  owner(e: Entity, key: string, serial = 0): MotionRun {
    let owners = this.actors.get(e);
    if (!owners) {
      owners = new Map();
      this.actors.set(e, owners);
    }
    let st = owners.get(key);
    if (!st || st.serial !== serial) {
      st = { serial, run: motionRun() };
      owners.set(key, st);
    }
    return st.run;
  }
  release(e: Entity, key: string): void {
    this.actors.get(e)?.delete(key);
  }
  remove(e: Entity): void {
    this.actors.delete(e);
    this.calls = this.calls.filter((c) => {
      if(c.source!==e && c.target!==e)return true;
      this.dropped(c,'removed');return false;
    });
  }
  private note(row: Record<string, number | string | boolean>): void {
    this.recent.push(row);
    if (this.recent.length > 32) this.recent.shift();
  }
  private dropped(c: {source:Entity;target:Entity;kind:string}, reason:string): void {
    this.stats.skippedCallbacks++;
    this.note({kind:'callback-dropped',callback:c.kind,source:this.game.uids.get(c.source)!,target:this.game.uids.get(c.target)!,reason});
  }
  private enqueue(
    name: string | undefined,
    source: Entity,
    h: SpatialHit,
    run: MotionRun,
    kind:"hit"|"block",
  ): boolean {
    if (!name) return true; // No gameplay callback requested: geometric hit-once remains meaningful.
    if (
      !this.game.scene.rules.some(
        (r) => r.when.type === "called" && r.when.name === name,
      )
    ) {
      this.stats.unsupported++;
      this.stats.rejectedCallbacks++;
      this.note({
        kind: "missing-function",
        name,
        source: this.game.uids.get(source)!,
      });
      return false;
    }
    if (this.calls.length >= 128) {
      this.stats.overflow++;
      this.stats.rejectedCallbacks++;
      this.note({kind:'callback-rejected',callback:kind,reason:'queue-full',source:this.game.uids.get(source)!,target:this.game.uids.get(h.entity)!});
      return false;
    }
    const hit: HitReading = {
      x: h.x,
      y: h.y,
      normalX: h.normalX,
      normalY: h.normalY,
      fraction: h.fraction,
      distance: h.distance,
      initialOverlap: h.initialOverlap ? 1 : 0,
      instance: this.game.uids.get(h.entity)!,
    };
    this.calls.push({
      name,
      kind,
      source,
      target: h.entity,
      hit,
      pointer: run.pointer,
    });
    this.stats.admittedCallbacks++;
    return true;
  }
  /** Callbacks are drained once before ordinary rules. Casts/glides made after that point dispatch next substep. */
  dispatch(): void {
    const batch = this.calls;
    const generation = this.generation;
    this.calls = [];
    for (const c of batch) {
      if(generation!==this.generation){this.dropped(c,'reset');continue;}
      if (
        c.source.alive &&
        c.source.visible &&
        c.target.alive &&
        c.target.visible
      ) {
        this.stats.callbacks++;
        this.stats[c.kind==='hit'?'hitCallbacks':'blockCallbacks']++;
        this.note({kind:'callback-executed',callback:c.kind,source:this.game.uids.get(c.source)!,target:this.game.uids.get(c.target)!});
        this.game.callFunction(c.name, [], {
          first: c.source,
          second: c.target,
          hit: c.hit,
          pointer: c.pointer,
        });
      } else {
        this.dropped(c,!c.source.alive||!c.target.alive?'removed':'hidden');
      }
    }
  }
  cast(
    e: Entity,
    toX: number,
    toY: number,
    s: SweepSettings,
    run: MotionRun,
    shape: "point" | "box" = "box",
  ): { fraction: number; stopped: boolean; hit: SpatialHit | null } {
    if (run.stopped) return { fraction: 0, stopped: true, hit: null };
    const b = collisionBox(e),
      from =
        shape === "box"
          ? b
          : {
              x: e.x + e.width / 2,
              y: e.y + e.height / 2,
              width: 0,
              height: 0,
            };
    const dx = toX - e.x,
      dy = toY - e.y;
    const q: SpatialRequest = {
      kind: "sweep",
      x: from.x,
      y: from.y,
      width: from.width,
      height: from.height,
      toX: from.x + dx,
      toY: from.y + dy,
      mask: s.mask,
      excludeTags: s.ignoreTags,
      initial: s.initial,
      includeSensors: s.includeSensors,
    };
    // Undefined optional fields are removed: query's strict field/shape validation remains authoritative.

    const ask = (tag: string, limit: number, blocking = false) => {
      this.stats.queries++;
      const r = this.game.spatial.query(
        { ...q, tag, limit, includeSensors: s.includeSensors ?? !blocking },
        Boolean(e.def.fixed),
        e,
      );
      if (r.truncated) this.stats.truncated++;
      return r;
    };
    try {
      const wall = s.blockTag
        ? (ask(s.blockTag, 1, true).hits[0] ?? null)
        : null;
      const targets = s.hitTag ? ask(s.hitTag, s.maxHits ?? 64).hits : [];
      const stop =
        wall &&
        (!targets[0] || s.pierce || wall.fraction <= targets[0].fraction + 1e-9)
          ? wall
          : !s.pierce
            ? (targets[0] ?? wall)
            : wall;
      const fraction = stop?.fraction ?? 1;
      for (const h of targets) {
        if (
          h.fraction > fraction + 1e-9 ||
          (wall && h.fraction >= wall.fraction - 1e-9) ||
          (!s.pierce && h !== targets[0])
        )
          break;
        this.stats.attempts++;
        const id = this.game.uids.get(h.entity)!;
        if (s.once !== false && run.seen.has(id)) {
          this.stats.deduplicated++;
          this.note({kind:'deduplicated',source:this.game.uids.get(e)!,target:id});
          continue;
        }
        if (s.once !== false && run.seen.size >= 64) {
          this.stats.overflow++;
          if(s.onHit)this.stats.rejectedCallbacks++;
          this.note({kind:'callback-rejected',reason:'hit-once-budget',source:this.game.uids.get(e)!,target:id});
          continue;
        }
        const accepted=this.enqueue(s.onHit, e, h, run, 'hit');
        if (accepted && s.once !== false) run.seen.add(id);
        this.note({
          kind: "hit",
          callback: !s.onHit?'none':accepted?'admitted':'rejected',
          source: this.game.uids.get(e)!,
          target: id,
          x: h.x,
          y: h.y,
          fraction: h.fraction,
          initialOverlap: h.initialOverlap,
        });
      }
      if (stop) {
        run.stopped = true;
        this.stats.stops++;
        this.enqueue(s.onBlock, e, stop, run, 'block');
        this.note({
          kind: "stop",
          source: this.game.uids.get(e)!,
          target: this.game.uids.get(stop.entity)!,
          x: stop.x,
          y: stop.y,
          fraction: stop.fraction,
          initialOverlap: stop.initialOverlap,
        });
      }
      return { fraction, stopped: Boolean(stop), hit: stop };
    } catch (error) {
      run.stopped = true;
      this.stats.unsupported++;
      this.note({
        kind: "rejected",
        source: this.game.uids.get(e)!,
        reason: String(error).slice(0, 180),
      });
      return { fraction: 0, stopped: true, hit: null };
    }
  }
  warningEnd(
    e: Entity,
    end: { x: number; y: number },
    s: SweepSettings,
  ): { x: number; y: number } {
    if (!s.blockTag) return end;
    const b = collisionBox(e),
      cx = e.x + e.width / 2,
      cy = e.y + e.height / 2,
      dx = end.x - cx,
      dy = end.y - cy;
    try {
      this.stats.queries++;
      const hit = this.game.spatial.query(
        {
          kind: "sweep",
          x: b.x,
          y: b.y,
          width: b.width,
          height: b.height,
          toX: b.x + dx,
          toY: b.y + dy,
          tag: s.blockTag,
          mask: s.mask,
          excludeTags: s.ignoreTags,
          initial: s.initial,
          includeSensors: s.includeSensors ?? false,
          limit: 1,
        },
        Boolean(e.def.fixed),
        e,
      ).hits[0];
      const length = Math.hypot(dx, dy),
        f = hit
          ? Math.max(
              0,
              hit.fraction - (length > 0 ? (s.skin ?? 0.25) / length : 0),
            )
          : 1;
      return { x: cx + dx * f, y: cy + dy * f };
    } catch {
      this.stats.unsupported++;
      return { x: cx, y: cy };
    }
  }
  move(
    e: Entity,
    x: number,
    y: number,
    s: SweepSettings,
    run: MotionRun,
  ): { stopped: boolean; fraction: number } {
    if (e.def.behaviors.some((b) => b.type === "physics")) {
      this.stats.unsupported++;
      this.note({
        kind: "rejected",
        source: this.game.uids.get(e)!,
        reason:
          "Swept movement is for non-Planck/arcade actors; use physics.bullet or an explicit cast query.",
      });
      return { stopped: true, fraction: 0 };
    }
    const dx = x - e.x,
      dy = y - e.y,
      r = this.cast(e, x, y, s, run),
      length = Math.hypot(dx, dy);
    const fraction =
      r.stopped && length > 0
        ? Math.max(0, r.fraction - (s.skin ?? 0.25) / length)
        : r.fraction;
    e.x += dx * fraction;
    e.y += dy * fraction;
    this.game.contacts.moved(e);
    if (r.stopped) e.vx = e.vy = 0;
    return { stopped: r.stopped, fraction: r.fraction };
  }
}
