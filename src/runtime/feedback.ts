/**
 * Game feel as one consistent system (milestone "Good by default", increment C, 2026-12-04).
 *
 * A game-wide profile (`meta.feedback`) says how strongly the game answers what happens: the engine's own moments
 * (jump, land, dash, damage, death) are answered automatically, and a rule answers its moments (collect, hit, interact,
 * destroy, victory...) with one `feedback` action instead of five hand-tuned blocks. Without `meta.feedback` nothing
 * here runs for engine moments, so an old game behaves exactly as before.
 *
 * Each answer is a small recipe: screen shake, particles, a white flash on the object, a camera punch, a hit-stop,
 * a vibration and a sound. Reduced motion (`meta.reducedMotion`, or the device's own setting) keeps the particles,
 * sound and vibration and drops shake, punch, flash and hit-stop. The same moment on the same object within 0.1 s is
 * answered once, and a shake never weakens one already running, so a rule's feedback and the engine's never stack.
 */
export const FEEDBACK_PROFILES = ['minimal', 'subtle', 'responsive', 'arcade', 'heavy'] as const;
export type FeedbackProfile = (typeof FEEDBACK_PROFILES)[number];
export const FEEDBACK_EVENTS = ['jump', 'land', 'dash', 'attack', 'hit', 'damage', 'collect', 'interact', 'destroy', 'death', 'victory'] as const;
export type FeedbackEvent = (typeof FEEDBACK_EVENTS)[number];

/** One answer: each part optional. shake in px, burst in pieces, flash/punch/hitstop in seconds, vibrate in ms. */
export interface FeedbackRecipe {
  shake?: number;
  burst?: number;
  color?: string;
  flash?: number;
  punch?: number;
  hitstop?: number;
  vibrate?: number;
  sound?: string;
  /** Dust at the feet (landing, dash), as the built-in landing puff. */
  dust?: boolean;
  /** A small rising word, as floatText. */
  text?: string;
}

/**
 * The base answers, at "responsive" strength. Sounds the engine already plays for its own moments (jump, dash) are
 * not repeated here. Scaled per profile by PROFILE_SCALE; "minimal" keeps only sound, small particles and vibration.
 */
const BASE: Record<FeedbackEvent, FeedbackRecipe> = {
  jump: { burst: 0, dust: true },
  // The landing's squash and dust are built in (every game); the profile adds a shake that grows with the fall.
  land: { shake: 5 },
  dash: { dust: true, punch: 0.06 },
  attack: { sound: 'slash', punch: 0.05 },
  hit: { sound: 'hit', burst: 10, color: '#ffffff', flash: 0.08, hitstop: 0.05, shake: 6, vibrate: 15 },
  damage: { sound: 'hit', flash: 0.15, shake: 12, hitstop: 0.08, vibrate: 60, color: '#ff5252', burst: 8 },
  collect: { sound: 'coin', burst: 12, color: '#ffd54a', punch: 0.03, vibrate: 8 },
  interact: { sound: 'click', burst: 8, color: '#bfe9ff', punch: 0.04, vibrate: 10 },
  destroy: { sound: 'pop', burst: 18, color: '#ffffff', shake: 6, hitstop: 0.03, vibrate: 20 },
  death: { sound: 'lose', burst: 24, color: '#ff5252', shake: 16, hitstop: 0.18, flash: 0.25, vibrate: 120 },
  victory: { sound: 'win', burst: 30, color: '#ffd54a', punch: 0.12, vibrate: 40 },
};

/** How strongly each profile answers: motion (shake, punch, hit-stop), particles, and whether flashes are used. */
const PROFILE_SCALE: Record<FeedbackProfile, { motion: number; particles: number; flash: boolean; dust: boolean }> = {
  minimal: { motion: 0, particles: 0.5, flash: false, dust: false },
  subtle: { motion: 0.5, particles: 0.6, flash: true, dust: true },
  responsive: { motion: 1, particles: 1, flash: true, dust: true },
  arcade: { motion: 1.5, particles: 1.6, flash: true, dust: true },
  heavy: { motion: 2, particles: 1.2, flash: true, dust: true },
};

/** The answer to a moment under a profile, scaled by `strength` (1 = as the profile says) and reduced motion. */
export function feedbackRecipe(profile: FeedbackProfile, event: FeedbackEvent, strength = 1, reducedMotion = false): FeedbackRecipe {
  const base = BASE[event];
  const scale = PROFILE_SCALE[profile] ?? PROFILE_SCALE.responsive;
  const motion = reducedMotion ? 0 : scale.motion * strength;
  const out: FeedbackRecipe = { sound: base.sound, color: base.color, vibrate: base.vibrate, text: base.text };
  if (base.burst) out.burst = Math.round(base.burst * scale.particles * Math.max(0.3, strength));
  if (base.dust && scale.dust) out.dust = true;
  if (base.shake && motion > 0) out.shake = base.shake * motion;
  if (base.punch && motion > 0) out.punch = base.punch * Math.min(motion, 1.6);
  if (base.hitstop && motion > 0) out.hitstop = Math.min(0.25, base.hitstop * Math.min(motion, 1.5));
  if (base.flash && scale.flash && !reducedMotion) out.flash = base.flash;
  return out;
}

/** The game's profile: what it says, or undefined (no automatic answers, as before). */
export const feedbackProfileOf = (meta: { feedback?: string }): FeedbackProfile | undefined =>
  (FEEDBACK_PROFILES as readonly string[]).includes(meta.feedback ?? '') ? (meta.feedback as FeedbackProfile) : undefined;
