/** Explicit gameplay sweep settings. An AABB query never creates damage or visual effects on its own. */
export interface SweepSettings {
  /** Stop at the first object of this group. */
  blockTag?: string;
  /** Eligible objects passed as second to onHit; mover is first. */
  hitTag?: string;
  /** Continue through hitTag targets; blocking walls always stop. Default false. */
  pierce?: boolean;
  /** Once per target per motion/attack/projectile, default true; at most64 remembered numeric IDs. */
  once?: boolean;
  /** Scene called-rule to execute for a detected target. No damage is implicit. */
  onHit?: string;
  /** Scene called-rule to execute for the first stop. */
  onBlock?: string;
  /** Safe world-unit separation at a stop,0–8 (default.25). */
  skin?: number;
  /** Initial overlap reports fraction0/normal0 by default; ignore permits escape. */
  initial?: "hit" | "ignore";
  /** Query category mask0–65535; independent of physical body collision filters. */
  mask?: number;
  ignoreTags?: string[];
  includeSensors?: boolean;
  maxHits?: number;
}
export const HIT_FIELDS = [
  "x",
  "y",
  "normalX",
  "normalY",
  "fraction",
  "distance",
  "initialOverlap",
  "instance",
] as const;
export type HitField =
  | "x"
  | "y"
  | "normalX"
  | "normalY"
  | "fraction"
  | "distance"
  | "initialOverlap"
  | "instance";
export type HitReading = Record<HitField, number>;
export function hitName(name: string): HitField | null {
  const [prefix, field, extra] = name.split(".");
  return prefix === "hit" &&
    !extra &&
    (HIT_FIELDS as readonly string[]).includes(field)
    ? (field as HitField)
    : null;
}
/** Structural checks only, so a partially authored sweep may be stored before its functions/groups exist. */
export function sweepProblem(value: unknown): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return 'sweep must be an object. Fix: {"blockTag":"wall"}.';
  const s = value as Record<string, unknown>,
    allowed = [
      "blockTag",
      "hitTag",
      "pierce",
      "once",
      "onHit",
      "onBlock",
      "skin",
      "initial",
      "mask",
      "ignoreTags",
      "includeSensors",
      "maxHits",
    ];
  for (const key of Object.keys(s))
    if (!allowed.includes(key))
      return `sweep.${key} is unknown. Fix: use ${allowed.join(", ")}.`;
  for (const key of ["blockTag", "hitTag", "onHit", "onBlock"])
    if (
      s[key] !== undefined &&
      (typeof s[key] !== "string" || (s[key] as string).length > 120)
    )
      return `sweep.${key} must be a short name.`;
  for (const key of ["pierce", "once", "includeSensors"])
    if (s[key] !== undefined && typeof s[key] !== "boolean")
      return `sweep.${key} must be true or false.`;
  if (
    s.skin !== undefined &&
    (typeof s.skin !== "number" ||
      !Number.isFinite(s.skin) ||
      s.skin < 0 ||
      s.skin > 8)
  )
    return "sweep.skin must be a finite number0–8.";
  if (
    s.initial !== undefined &&
    !["hit", "ignore"].includes(s.initial as string)
  )
    return "sweep.initial must be hit or ignore.";
  if (
    s.mask !== undefined &&
    (!Number.isInteger(s.mask) || Number(s.mask) < 0 || Number(s.mask) > 65535)
  )
    return "sweep.mask must be an integer0–65535.";
  if (
    s.maxHits !== undefined &&
    (!Number.isInteger(s.maxHits) ||
      Number(s.maxHits) < 1 ||
      Number(s.maxHits) > 64)
  )
    return "sweep.maxHits must be an integer1–64.";
  if (
    s.ignoreTags !== undefined &&
    (!Array.isArray(s.ignoreTags) ||
      s.ignoreTags.length > 16 ||
      s.ignoreTags.some((t) => typeof t !== "string" || t.length > 120))
  )
    return "sweep.ignoreTags must contain at most16 short group names.";
  if (s.onHit && !s.hitTag)
    return "sweep.onHit requires hitTag. Fix: add the eligible target group.";
  return null;
}

/** Identity remains available on overlap exit even if one participant was removed. */
export interface OverlapReading {
  firstInstance: number;
  secondInstance: number;
  reason?: "separated" | "hidden" | "removed";
}
export function overlapName(
  name: string,
): "firstInstance" | "secondInstance" | null {
  return name === "overlap.firstInstance"
    ? "firstInstance"
    : name === "overlap.secondInstance"
      ? "secondInstance"
      : null;
}
