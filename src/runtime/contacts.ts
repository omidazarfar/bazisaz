import type { Ref } from '../format/types';
import type { Box, Entity } from './Game';
import { overlaps } from './geometry';

/**
 * The one place that answers "do these two touch?" and "what is near this?" (Phase 2, docs/contact-report.md).
 * Both movers (the arcade `body` and real `physics`) keep their own way of moving; every rule asks here.
 */

/** Real physics, as far as contact goes (src/runtime/physics.ts). */
interface PhysicsContacts {
  exactly(a: Entity, b: Entity): boolean;
  touches(a: Entity, b: Entity): boolean;
}

/**
 * Whether two objects touch, by one definition:
 * - hidden objects, and an object fixed to the screen against one in the world, never touch; nor does a guard being
 *   taken down (it is out of the game, only falling);
 * - an object resting on another, or pressed against it, touches it whatever its hitbox inset;
 * - two whose real physics have shapes of their own touch only where those shapes do;
 * - otherwise their collision shapes overlap (or meet edge to edge), or real physics has them pressed together.
 */
export function touching(a: Entity, b: Entity, physics: PhysicsContacts | null): boolean {
  if (a === b || !a.visible || !b.visible || Boolean(a.def.fixed) !== Boolean(b.def.fixed)) return false;
  if (a.guard?.mood === 'down' || b.guard?.mood === 'down') return false;
  if (a.ground === b || b.ground === a || a.against === b || b.against === a) return true;
  // Far apart, however they are turned: no need for the exact shapes (2 px spare for real physics' own margin).
  const ra = reach(a);
  const rb = reach(b);
  if (ra.x > rb.x + rb.width + 2 || rb.x > ra.x + ra.width + 2 || ra.y > rb.y + rb.height + 2 || rb.y > ra.y + ra.height + 2) return false;
  if (physics?.exactly(a, b)) return physics.touches(a, b);
  return overlaps(a, b) || Boolean(physics?.touches(a, b));
}

/** The box an object can reach into, however it is turned: its own box, or the square around its turning circle. */
export function reach(e: Entity): Box {
  if (Math.abs(Math.sin(e.angle)) < 0.001 && Math.abs(Math.cos(e.angle) - 1) < 0.001) return e;
  const r = Math.hypot(e.width, e.height) / 2;
  const cx = e.x + e.width / 2;
  const cy = e.y + e.height / 2;
  return { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r };
}

/**
 * A spatial hash grid: objects filed by the square cells their reach covers, so a question about one place looks
 * at the few objects filed there instead of at all of them.
 */
class Grid {
  private cells = new Map<number, Entity[]>();
  private records = new Map<Entity, { box: Box; keys: number[] | null }>();
  private oversized = new Set<Entity>();
  constructor(private readonly size: number) {}
  private key(cx: number, cy: number): number { return (cx + 524288) * 1048576 + (cy + 524288); }
  private keys(box: Box): number[] | null {
    const x0 = Math.floor(box.x / this.size), y0 = Math.floor(box.y / this.size);
    const x1 = Math.floor((box.x + box.width) / this.size), y1 = Math.floor((box.y + box.height) / this.size);
    // Oversized objects stay in one side list rather than allocating millions of cell memberships.
    if ((x1-x0+1)*(y1-y0+1) > 256) return null;
    const out: number[] = [];
    for (let x=x0;x<=x1;x++) for(let y=y0;y<=y1;y++) out.push(this.key(x,y));
    return out;
  }
  add(e: Entity): void { this.move(e, true); }
  move(e: Entity, eligible: boolean): void {
    const old = this.records.get(e), r = reach(e);
    if (eligible && old && old.box.x===r.x && old.box.y===r.y && old.box.width===r.width && old.box.height===r.height) return;
    const box = {x:r.x,y:r.y,width:r.width,height:r.height}, keys = eligible ? this.keys(box) : [];
    if (eligible && old && ((old.keys===null && keys===null) || (old.keys && keys && old.keys.length===keys.length && old.keys.every((k,i)=>k===keys[i])))) { old.box=box; return; }
    for(const k of old?.keys??[]) { const list=this.cells.get(k); if(list){ const i=list.indexOf(e);if(i>=0)list.splice(i,1);if(!list.length)this.cells.delete(k); } }
    if(!eligible){this.records.delete(e);this.oversized.delete(e);return;}
    this.records.set(e,{box,keys});
    if(keys===null)this.oversized.add(e);else this.oversized.delete(e);
    for(const k of keys??[]) {const list=this.cells.get(k);if(list)list.push(e);else this.cells.set(k,[e]);}
  }
  query(box: Box, stamp: number, out: Entity[]): void {
    const visit=(e:Entity)=>{if(e.contactStamp!==stamp){e.contactStamp=stamp;out.push(e);}};
    const overlaps=(r:Box)=>r.x<=box.x+box.width&&r.x+r.width>=box.x&&r.y<=box.y+box.height&&r.y+r.height>=box.y;
    const x0=Math.floor(box.x/this.size),y0=Math.floor(box.y/this.size),x1=Math.floor((box.x+box.width)/this.size),y1=Math.floor((box.y+box.height)/this.size);
    if((x1-x0+1)*(y1-y0+1)>4096){for(const [e,r] of this.records)if(overlaps(r.box))visit(e);return;}
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(const e of this.cells.get(this.key(x,y))??[])visit(e);
    for(const e of this.oversized){const r=this.records.get(e)!;if(overlaps(r.box))visit(e);}
  }
}

const CELL = 192;

/**
 * The broadphase for rules. Grids are made when first asked for, from the objects as they are, and kept until
 * something moves, appears or goes (`stale`): one for every visible object (by space: the screen and the world
 * never meet), and one per group, so that forty rules about coins share one grid of the coins.
 */
export class Contacts {
  private fresh = false;
  private all: { world: Grid; screen: Grid } | null = null;
  private groups = new Map<string, { world: Grid; screen: Grid }>();
  /** Where each object is in the game's list, for putting answers in that order. */
  private readonly order = new Map<Entity, number>();
  private stamp = 0;
  /** How many times the objects were gathered again (for the performance budget, Phase 5). */
  builds = 0;

  /** Drop ownership immediately on scene/destroy, including an unused stale cache. */
  clear(): void { this.fresh=false;this.all=null;this.groups.clear();this.order.clear(); }
  removed(e: Entity): void {
    this.all?.world.move(e,false);this.all?.screen.move(e,false);
    for(const g of this.groups.values()){g.world.move(e,false);g.screen.move(e,false);}
    this.order.delete(e);
  }

  /** The grids no longer match the objects (something moved, appeared or went). */
  stale(): void {
    this.fresh = false;
  }

  private ensure(entities: readonly Entity[]): void {
    if (this.fresh) return;
    this.all = null;
    this.groups.clear();
    this.order.clear();
    entities.forEach((e, i) => this.order.set(e, i));
    this.fresh = true;
    this.builds += 1;
  }

  /** E queries can run between movers. Update already-built grids without a full scene rebuild per cast. */
  moved(e: Entity): void {
    if(!this.fresh)return;
    const eligible=e.alive&&e.visible;
    if(this.all){this.all.world.move(e,eligible&&!e.def.fixed);this.all.screen.move(e,eligible&&Boolean(e.def.fixed));}
    for(const [tag,g] of this.groups){const member=eligible&&e.def.tags.includes(tag);g.world.move(e,member&&!e.def.fixed);g.screen.move(e,member&&Boolean(e.def.fixed));}
  }

  /** The place of an object in the game's list (for sorting answers the way a search of the whole list gives them). */
  orderOf(e: Entity): number {
    return this.order.get(e) ?? 0;
  }

  private grids(members: readonly Entity[]): { world: Grid; screen: Grid } {
    const grids = { world: new Grid(CELL), screen: new Grid(CELL) };
    for (const e of members) if (e.alive && e.visible) (e.def.fixed ? grids.screen : grids.world).add(e);
    return grids;
  }

  /** Visible objects of the same space whose reach comes within `pad` of a box. Hidden objects are never near. */
  around(entities: readonly Entity[], fixed: boolean, box: Box, pad: number): Entity[] {
    this.ensure(entities);
    this.all ??= this.grids(entities);
    return this.ask(fixed ? this.all.screen : this.all.world, box, pad);
  }

  /**
   * Visible, living objects of a group, in the same space, whose reach comes within `pad` of a box. `tagged` gives
   * the group's objects (Game.tagged).
   */
  aroundIn(entities: readonly Entity[], tag: string, members: () => readonly Entity[], fixed: boolean, box: Box, pad: number): Entity[] {
    this.ensure(entities);
    let grids = this.groups.get(tag);
    if (!grids) {
      grids = this.grids(members());
      this.groups.set(tag, grids);
    }
    return this.ask(fixed ? grids.screen : grids.world, box, pad);
  }

  private ask(grid: Grid, box: Box, pad: number): Entity[] {
    const out: Entity[] = [];
    this.stamp += 1;
    grid.query({ x: box.x - pad, y: box.y - pad, width: box.width + 2 * pad, height: box.height + 2 * pad }, this.stamp, out);
    return out;
  }

  /** The objects of `ref` that might touch `e`: near enough to it in its own space. Unsorted. */
  candidates(entities: readonly Entity[], ref: Ref, members: (tag: string) => readonly Entity[], e: Entity, wanted: () => Set<Entity>): Entity[] {
    if (isPlainGroup(ref)) return this.aroundIn(entities, ref.tag, () => members(ref.tag), Boolean(e.def.fixed), reach(e), 2);
    const set = wanted();
    // One object, or a few: looked at one by one.
    if (set.size <= 8) return [...set];
    return this.around(entities, Boolean(e.def.fixed), reach(e), 2).filter((o) => set.has(o));
  }
}

/** A group with nothing narrowing it (no value test, no spot, not one picked at random): its grid answers for it. */
export function isPlainGroup(ref: Ref): ref is Extract<Ref, { by: 'tag' }> {
  return ref.by === 'tag' && !ref.where && !ref.spot && ref.pick !== 'random';
}
