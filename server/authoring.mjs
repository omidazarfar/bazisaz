/**
 * Professional defaults at AUTHORING time, MCP/CLI side (milestone "Good by default", 2026-12-04).
 * Mirrors src/format/authoring.ts exactly, from the same src/format/authoring.json; scripts/authoring.smoke.mjs
 * checks the two agree. The runtime's fallbacks never change: only behaviors newly authored get these values,
 * written explicitly into the project.
 */
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../src/format/authoring.json', import.meta.url), 'utf8'));
export const AUTHORING_DEFAULTS = data.behaviors;
export const CONTROLLER_PROFILES = Object.keys(data.controllerProfiles);

/** The behavior with its defaults filled where it leaves a field out (what it has is kept). */
export function withAuthoringDefaults(behavior) {
  const defaults = AUTHORING_DEFAULTS[behavior?.type];
  if (!defaults) return behavior;
  const filled = { ...behavior };
  for (const [key, value] of Object.entries(defaults)) if (filled[key] === undefined) filled[key] = value;
  return filled;
}

/** Behaviors the object did not have before (by type; all of them for a new object) get their defaults. */
export function authoredObject(object, before) {
  if (!Array.isArray(object?.behaviors)) return object;
  const had = new Set((before?.behaviors ?? []).map((b) => b.type));
  return { ...object, behaviors: object.behaviors.map((b) => (had.has(b.type) ? b : withAuthoringDefaults(b))) };
}

/** The object with a controller profile written into its walker, jumper and steer (other behaviors untouched). */
export function withControllerProfile(object, profile) {
  const p = data.controllerProfiles[profile];
  if (!p) throw new Error(`No controller profile "${profile}". Profiles: ${CONTROLLER_PROFILES.join(', ')}.`);
  return { ...object, behaviors: object.behaviors.map((b) => (typeof p[b.type] === 'object' ? { ...b, ...p[b.type] } : b)) };
}

export const controllerProfileAbout = (profile) => data.controllerProfiles[profile]?.about;
export const controllerProfilesText = () => CONTROLLER_PROFILES.map((name) => `- ${name}: ${data.controllerProfiles[name].about}`).join('\n');
