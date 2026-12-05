/**
 * Professional defaults at AUTHORING time (milestone "Good by default", 2026-12-04).
 *
 * The runtime's fallbacks for absent fields never change, so an old game behaves as it always did. Instead, whenever a
 * behavior is newly authored (the editor's "add behavior", the agent tools, recipes and parts), the fields it leaves out
 * are filled from `authoring.json`, explicitly, into the project: the game then says what it does, and every value can
 * be read and overridden. Profiles are presets that write explicit values. The MCP/CLI side (server/authoring.mjs)
 * reads the same JSON; scripts/authoring.smoke.mjs checks both sides agree.
 */
import data from './authoring.json';
import type { AudioMix, Behavior, GameObject } from './types';

type Values = Record<string, unknown>;
export type ControllerProfile = keyof typeof data.controllerProfiles;
export const CONTROLLER_PROFILES = Object.keys(data.controllerProfiles) as ControllerProfile[];
export const AUTHORING_DEFAULTS = data.behaviors as Record<string, Values>;
/** The sound mix a game made now starts with (meta.audio). */
export const AUTHORED_AUDIO: AudioMix = data.game.audio;

/** The behavior with its professional defaults filled in where it leaves a field out (what it has is kept). */
export function withAuthoringDefaults<B extends Behavior>(behavior: B): B {
  const defaults = AUTHORING_DEFAULTS[behavior.type];
  if (!defaults) return behavior;
  const filled: Values = { ...behavior };
  for (const [key, value] of Object.entries(defaults)) if (filled[key] === undefined) filled[key] = value;
  return filled as B;
}

/**
 * An object as authored: behaviors it did not have before (by type, compared with `before`, or all of them for a new
 * object) get their defaults. Behaviors it already had are left exactly as they are.
 */
export function authoredObject<O extends Pick<GameObject, 'behaviors'>>(object: O, before?: Pick<GameObject, 'behaviors'>): O {
  const had = new Set(before?.behaviors.map((b) => b.type) ?? []);
  return { ...object, behaviors: object.behaviors.map((b) => (had.has(b.type) ? b : withAuthoringDefaults(b))) };
}

/** The object with a controller profile written into its walker, jumper and steer (other behaviors untouched). */
export function withControllerProfile<O extends Pick<GameObject, 'behaviors'>>(object: O, profile: ControllerProfile): O {
  const p = data.controllerProfiles[profile] as unknown as Record<string, Values | string>;
  if (!p) throw new Error(`No controller profile "${profile}". Profiles: ${CONTROLLER_PROFILES.join(', ')}.`);
  return { ...object, behaviors: object.behaviors.map((b) => (typeof p[b.type] === 'object' ? ({ ...b, ...(p[b.type] as Values) } as Behavior) : b)) };
}

export const controllerProfileAbout = (profile: ControllerProfile): string => data.controllerProfiles[profile].about;
