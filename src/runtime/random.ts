/** Independent deterministic random streams, using the existing tile/backdrop xorshift algorithm. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

/**
 * M3.C: the game's own random stream for everything that changes gameplay (spawns, random amounts,
 * picks, shuffles). Seeded, so a recorded session can be played again; its state is one 32-bit number
 * that a replay checkpoint can compare. Effects keep their own streams (particles, weather, sound).
 * Algorithm: mulberry32.
 */
export class GameplayRandom {
  readonly seed: number;
  private s: number;
  /** How many numbers have been drawn: a cheap check that two runs used the stream alike. */
  draws = 0;
  constructor(seed: number) {
    this.seed = seed >>> 0;
    this.s = this.seed;
  }
  next(): number {
    this.draws++;
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  get state(): number {
    return this.s;
  }
}

/** A fresh seed when the caller gives none: unpredictable, as gameplay was before M3.C. */
export function freshSeed(): number {
  const c = globalThis.crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0] >>> 0;
  return Math.floor(Math.random() * 4294967296) >>> 0;
}
