// Limits of sequences and tutorials (milestone 2, C), shared by the checks (validate.ts) and the runtime
// (src/runtime/sequence.ts, tutorial.ts) without the checks loading the runtime.

export const SEQUENCE_LIMITS = {
  /** Sequences in one scene (so at most this many runs at once: one run per sequence). */
  sequences: 32,
  /** Steps in one sequence. */
  steps: 64,
  /** Steps one run may take in one moment of the game (a 1/120 s step) before it waits for the next. */
  immediate: 64,
  /** Sequences one `together` step starts. */
  together: 8,
  /** How deep `together` may nest (a sequence that starts sequences that start sequences…). */
  depth: 4,
  /** Ended runs kept for the lab's diagnostics. */
  history: 16,
} as const;

export const TUTORIAL_LIMITS = { tutorials: 16, steps: 24, text: 160, why: 100, queue: 8, history: 12 } as const;
