// Independent analytic AABB queries over the existing Contacts grid. No upstream source copied.
import type { Box, Entity } from "./Game";
import type { Contacts } from "./contacts";
export const QUERY_LIMITS = {
  results: 64,
  distance: 8192,
  radius: 4096,
  coordinate: 1_000_000,
} as const;
export interface SpatialRequest {
  kind: "point" | "radius" | "aabb" | "segment" | "ray" | "sweep";
  x: number;
  y: number;
  width?: number;
  height?: number;
  toX?: number;
  toY?: number;
  radius?: number;
  directionX?: number;
  directionY?: number;
  length?: number;
  tag?: string;
  excludeTags?: string[];
  mask?: number;
  includeSensors?: boolean;
  limit?: number;
  initial?: "hit" | "ignore";
}
export interface SpatialHit {
  entity: Entity;
  x: number;
  y: number;
  normalX: number;
  normalY: number;
  fraction: number;
  distance: number;
  initialOverlap: boolean;
}
export interface SpatialResult {
  hits: SpatialHit[];
  truncated: boolean;
  candidates: number;
  conservative: true;
}
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
/** Conservative collision bounds, ignoring visual scale/punch/glow. Rotated/round/terrain are not exact shape casts. */
export function collisionBox(e: Entity): Box {
  const inset = Math.max(
    0,
    Math.min(e.def.hitboxInset ?? 0, Math.min(e.width, e.height) / 2),
  );
  let w = Math.max(0, e.width - 2 * inset),
    h = Math.max(0, e.height - 2 * inset);
  if (e.def.round) w = h = Math.min(w, h);
  else {
    const c = Math.abs(Math.cos(e.angle)),
      s = Math.abs(Math.sin(e.angle));
    [w, h] = [c * w + s * h, s * w + c * h];
  }
  return {
    x: e.x + e.width / 2 - w / 2,
    y: e.y + e.height / 2 - h / 2,
    width: w,
    height: h,
  };
}
/** Slab cast of an axis-aligned box. Boundary contact moving away/parallel is not a new impact. */
export function castAabb(
  a: Box,
  dx: number,
  dy: number,
  b: Box,
  initial: "hit" | "ignore" = "hit",
): Omit<SpatialHit, "entity" | "distance"> | null {
  const overlap =
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y;
  if (overlap)
    return initial === "ignore"
      ? null
      : {
          x: clamp(a.x + a.width / 2, b.x, b.x + b.width),
          y: clamp(a.y + a.height / 2, b.y, b.y + b.height),
          normalX: 0,
          normalY: 0,
          fraction: 0,
          initialOverlap: true,
        };
  let enter = -Infinity,
    exit = Infinity,
    nx = 0,
    ny = 0;
  for (const [p, d, lo, hi, xAxis] of [
    [a.x, dx, b.x - a.width, b.x + b.width, true],
    [a.y, dy, b.y - a.height, b.y + b.height, false],
  ] as const) {
    if (Math.abs(d) < 1e-12) {
      if (
        p < lo ||
        p > hi ||
        ((xAxis ? a.width : a.height) > 0 &&
          (Math.abs(p - lo) < 1e-12 || Math.abs(p - hi) < 1e-12))
      )
        return null;
      continue;
    }
    const u = (lo - p) / d,
      v = (hi - p) / d,
      near = Math.min(u, v),
      far = Math.max(u, v);
    if (near > enter) {
      enter = near;
      nx = xAxis ? (d > 0 ? -1 : 1) : 0;
      ny = xAxis ? 0 : d > 0 ? -1 : 1;
    }
    exit = Math.min(exit, far);
    if (enter > exit + 1e-12) return null;
  }
  if (
    enter < -1e-12 ||
    enter > 1 + 1e-12 ||
    exit < 0 ||
    !Number.isFinite(enter)
  )
    return null;
  const fraction = clamp(enter, 0, 1),
    cx = a.x + dx * fraction + a.width / 2,
    cy = a.y + dy * fraction + a.height / 2;
  return {
    x: clamp(cx, b.x, b.x + b.width),
    y: clamp(cy, b.y, b.y + b.height),
    normalX: nx,
    normalY: ny,
    fraction,
    initialOverlap: false,
  };
}
export function spatialProblem(q: SpatialRequest): string | null {
  if (!q || typeof q !== "object") return "query must be an object.";
  const shapes: Record<string, string[]> = {
    point: [],
    radius: ["radius"],
    aabb: ["width", "height"],
    segment: ["toX", "toY"],
    ray: ["directionX", "directionY", "length"],
    sweep: ["width", "height", "toX", "toY"],
  };
  const own = shapes[q.kind];
  if (!own)
    return "query.kind must be point, radius, aabb, segment, ray or sweep.";
  const allowed = [
    "kind",
    "x",
    "y",
    "tag",
    "excludeTags",
    "mask",
    "includeSensors",
    "limit",
    "initial",
    ...own,
  ];
  for (const key of Object.keys(q))
    if (!allowed.includes(key))
      return `query.${key} is unsupported for ${q.kind}. Fix: use ${allowed.join(", ")}.`;
  for (const k of ["x", "y", ...own]) {
    const n = (q as unknown as Record<string, unknown>)[k];
    if (
      typeof n !== "number" ||
      !Number.isFinite(n) ||
      Math.abs(n) > QUERY_LIMITS.coordinate
    )
      return `query.${k} must be a finite number within ±${QUERY_LIMITS.coordinate}.`;
  }
  if (
    (q.width ?? 0) < 0 ||
    (q.height ?? 0) < 0 ||
    (q.width ?? 0) > 8192 ||
    (q.height ?? 0) > 8192
  )
    return "query.width/height must be0–8192.";
  if (q.kind === "radius" && (q.radius! < 0 || q.radius! > QUERY_LIMITS.radius))
    return "query.radius must be0–4096.";
  if (
    q.kind === "ray" &&
    (!(q.length! >= 0) ||
      q.length! > 8192 ||
      Math.hypot(q.directionX!, q.directionY!) < 1e-12)
  )
    return "query ray needs a nonzero direction and length0–8192.";
  if (
    q.toX !== undefined &&
    Math.hypot(q.toX - q.x, q.toY! - q.y) > QUERY_LIMITS.distance
  )
    return "query segment/sweep distance exceeds8192. Split the path.";
  if (
    q.mask !== undefined &&
    (!Number.isInteger(q.mask) || q.mask < 0 || q.mask > 65535)
  )
    return "query.mask must be an integer0–65535.";
  if (
    q.limit !== undefined &&
    (!Number.isInteger(q.limit) || q.limit < 1 || q.limit > 64)
  )
    return "query.limit must be an integer1–64.";
  if (q.tag !== undefined && (typeof q.tag !== "string" || q.tag.length > 120))
    return "query.tag must be a short group name.";
  if (
    q.excludeTags !== undefined &&
    (!Array.isArray(q.excludeTags) ||
      q.excludeTags.length > 16 ||
      q.excludeTags.some((t) => typeof t !== "string" || t.length > 120))
  )
    return "query.excludeTags must have at most16 short group names.";
  if (q.initial !== undefined && !["segment", "ray", "sweep"].includes(q.kind))
    return "query.initial only applies to segment/ray/sweep.";
  if (q.initial !== undefined && !["hit", "ignore"].includes(q.initial))
    return "query.initial must be hit or ignore.";
  if (q.includeSensors !== undefined && typeof q.includeSensors !== "boolean")
    return "query.includeSensors must be true or false.";
  return null;
}
export class SpatialQueries {
  constructor(
    private entities: () => readonly Entity[],
    private contacts: Contacts,
    private tagged: (tag: string) => readonly Entity[],
    private uid: (e: Entity) => number,
  ) {}
  query(q: SpatialRequest, fixed = false, except?: Entity): SpatialResult {
    const problem = spatialProblem(q);
    if (problem) throw new Error(problem);
    let dx = 0,
      dy = 0;
    if (q.kind === "ray") {
      const n = Math.hypot(q.directionX!, q.directionY!);
      dx = (q.directionX! / n) * q.length!;
      dy = (q.directionY! / n) * q.length!;
    } else if (q.toX !== undefined) {
      dx = q.toX - q.x;
      dy = q.toY! - q.y;
    }
    const moving = ["segment", "ray", "sweep"].includes(q.kind),
      w = q.width ?? 0,
      h = q.height ?? 0;
    const from = { x: q.x, y: q.y, width: w, height: h },
      radius = q.radius ?? 0;
    const area = moving
      ? {
          x: Math.min(q.x, q.x + dx),
          y: Math.min(q.y, q.y + dy),
          width: w + Math.abs(dx),
          height: h + Math.abs(dy),
        }
      : {
          x: q.x - radius,
          y: q.y - radius,
          width: w + 2 * radius,
          height: h + 2 * radius,
        };
    const entities = this.entities(),
      candidates = q.tag
        ? this.contacts.aroundIn(
            entities,
            q.tag,
            () => this.tagged(q.tag!),
            fixed,
            area,
            0,
          )
        : this.contacts.around(entities, fixed, area, 0);
    const hits: SpatialHit[] = [],
      limit = q.limit ?? 32;
    let total = 0;
    for (const e of candidates) {
      if (
        e === except ||
        !e.alive ||
        !e.visible ||
        e.guard?.mood === "down" ||
        ((e.def.queryLayer ?? 1) & (q.mask ?? 65535)) === 0 ||
        (!q.includeSensors &&
          q.includeSensors !== undefined &&
          e.def.querySensor) ||
        q.excludeTags?.some((t) => e.def.tags.includes(t))
      )
        continue;
      const b = collisionBox(e);
      let hit: Omit<SpatialHit, "entity" | "distance"> | null = null,
        distance = 0;
      if (moving) {
        hit = castAabb(from, dx, dy, b, q.initial);
        if (hit) distance = Math.hypot(dx, dy) * hit.fraction;
      } else {
        const x = clamp(q.x, b.x, b.x + b.width),
          y = clamp(q.y, b.y, b.y + b.height);
        distance = Math.hypot(x - q.x, y - q.y);
        const yes =
          q.kind === "radius"
            ? distance <= radius
            : q.kind === "aabb"
              ? q.x <= b.x + b.width &&
                q.x + w >= b.x &&
                q.y <= b.y + b.height &&
                q.y + h >= b.y
              : q.x >= b.x &&
                q.x <= b.x + b.width &&
                q.y >= b.y &&
                q.y <= b.y + b.height;
        if (yes)
          hit = {
            x,
            y,
            normalX: 0,
            normalY: 0,
            fraction: 0,
            initialOverlap: true,
          };
      }
      if (!hit) continue;
      total++;
      const row = { ...hit, entity: e, distance };
      let i = 0;
      for (; i < hits.length; i++) {
        const d =
          Math.round((moving ? row.fraction : row.distance) * 1e9) -
          Math.round((moving ? hits[i].fraction : hits[i].distance) * 1e9);
        if (d < 0 || (d === 0 && this.uid(e) < this.uid(hits[i].entity))) break;
      }
      if (i < limit) {
        hits.splice(i, 0, row);
        if (hits.length > limit) hits.pop();
      }
    }
    return {
      hits,
      truncated: total > limit,
      candidates: candidates.length,
      conservative: true,
    };
  }
}
