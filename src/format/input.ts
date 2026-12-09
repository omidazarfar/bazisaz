/** E input numbers are snapshots of a particular event, never browser objects. Positions use design-world units;
 * screen fields use design-screen units. Touch sizing alone uses actual CSS pixels (independent of DPR). */
export const POINTER_FIELDS = ['id','x','y','screenX','screenY','pressX','pressY','pressScreenX','pressScreenY','dx','dy','screenDx','screenDy','duration'] as const;
export type PointerField = 'id' | 'x' | 'y' | 'screenX' | 'screenY' | 'pressX' | 'pressY' | 'pressScreenX' | 'pressScreenY' | 'dx' | 'dy' | 'screenDx' | 'screenDy' | 'duration';
export type PointerReading = Record<PointerField, number>;
export type PointerPhase = 'down' | 'move' | 'up' | 'cancel';
/** A touch-only CSS hit area; enabled only when configured. Never changes physical or navigation shapes. */
export interface TouchSettings {
  /** Extra CSS pixels on each side,0–64. Render/collision/navigation sizes do not change. */
  padding?: number;
  /** Minimum effective touch width and height in CSS pixels,0–128;44 when touch is present. */
  minSize?: number;
  /** Explicit assistance priority,−100–100; exact hits still win. */
  priority?: number;
  /** False disables this object's touch interaction, without changing its visibility or collision. */
  enabled?: boolean;
}
/** Formula pointer names are built-ins, rather than game variables. tap.x/y denote the triggering tap. */
export function pointerName(name: string): PointerField | null {
  const [prefix, field, extra] = name.split('.');
  return !extra && (prefix === 'pointer' || prefix === 'tap') && (POINTER_FIELDS as readonly string[]).includes(field) ? field as PointerField : null;
}
