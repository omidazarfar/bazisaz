/**
 * M3.B: a compact, optional game-design plan an agent writes before building (stored as meta.design). It records the
 * intended experience; it is never executed and never changes how the game runs. Every field is short plain text.
 * Only `action`, `objective` and `loop` are required, so a small arcade game needs a few lines; `minimal` lets an
 * author say why something (levels, upgrades, a fail state) is deliberately absent.
 */
export const DESIGN_GENRES = ['arena', 'platformer', 'one-touch', 'puzzle', 'survival', 'tower-defense', 'other'] as const;
export type DesignGenre = (typeof DESIGN_GENRES)[number];

export interface DesignDecision {
  /** What the player chooses between, e.g. "safe outer path or the thorn gap with a bonus bloom". */
  choice: string;
  /** How the outcome differs, e.g. "the gap saves 4 seconds but a touch costs a petal". */
  consequence: string;
}

export interface DesignPlan {
  genre?: DesignGenre;
  /** Who the player is and what it should feel like. */
  fantasy?: string;
  /** The verb: what the player physically does. */
  action: string;
  /** What ends a run well. */
  objective: string;
  /** What stands in the way. */
  challenge?: string;
  /** Core loop, 2–6 short steps, e.g. ["read the thorn's sweep", "choose a route", "dash", "bank the bloom"]. */
  loop: string[];
  secondaryLoop?: string[];
  /** Choices that change outcomes (0–6). */
  decisions?: DesignDecision[];
  riskReward?: string;
  progression?: string;
  difficulty?: string;
  /** Distinct situations the core action meets (0–8). */
  variety?: string[];
  feedback?: string;
  session?: string;
  win?: string;
  lose?: string;
  onboarding?: string;
  identity?: string;
  /** Why the game is intentionally small or omits something (levels, upgrades, failure…). */
  minimal?: string;
}

export const DESIGN_LIMITS = { text: 240, loop: 6, decisions: 6, variety: 8, bytes: 8192 } as const;
export interface DesignProblem { code: string; path: string; message: string; suggestion: string }

const TEXT_FIELDS = ['fantasy', 'action', 'objective', 'challenge', 'riskReward', 'progression', 'difficulty', 'feedback', 'session', 'win', 'lose', 'onboarding', 'identity', 'minimal'] as const;
const FIELDS = new Set<string>(['genre', 'loop', 'secondaryLoop', 'decisions', 'variety', ...TEXT_FIELDS]);
const plainObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v) && [Object.prototype, null].includes(Object.getPrototypeOf(v));

/** Problems with a design plan; an empty list means it is well formed. It says nothing about whether the design is good. */
export function designProblems(value: unknown, path = 'meta.design'): DesignProblem[] {
  const out: DesignProblem[] = [];
  const bad = (p: string, message: string, suggestion = 'Read topic game-design: short plain text, only the listed fields.') => { if (out.length < 24) out.push({ code: 'design.plan', path: p, message, suggestion }); };
  if (!plainObject(value)) { bad(path, 'Expected a plain object.'); return out; }
  let size = 0;
  try { size = JSON.stringify(value).length; } catch { bad(path, 'Must be plain JSON.'); return out; }
  if (size > DESIGN_LIMITS.bytes) { bad(path, `Plan is ${size} characters; keep it under ${DESIGN_LIMITS.bytes}.`, 'Shorten it: a plan states intent in a few lines; details belong in the game.'); return out; }
  for (const k of Object.keys(value)) if (!FIELDS.has(k)) bad(`${path}.${k}`, `Unsupported field "${k.slice(0, 40)}".`, `Fields: ${[...FIELDS].join(', ')}.`);
  const text = (v: unknown, p: string, required = false) => {
    if (v === undefined && !required) return;
    if (typeof v !== 'string' || !v.trim() || v.length > DESIGN_LIMITS.text || /[\u0000-\u001f]/.test(v)) bad(p, `Expected one line of text, 1–${DESIGN_LIMITS.text} characters.`);
  };
  const list = (v: unknown, p: string, min: number, max: number, required = false) => {
    if (v === undefined && !required) return;
    if (!Array.isArray(v) || v.length < min || v.length > max) { bad(p, `Expected a list of ${min}–${max} short steps.`); return; }
    v.forEach((x, i) => text(x, `${p}[${i}]`, true));
  };
  if (value.genre !== undefined && !(DESIGN_GENRES as readonly unknown[]).includes(value.genre)) bad(`${path}.genre`, `Unknown genre ${JSON.stringify(value.genre).slice(0, 40)}.`, `Use one of ${DESIGN_GENRES.join(', ')}.`);
  for (const k of TEXT_FIELDS) text(value[k], `${path}.${k}`, k === 'action' || k === 'objective');
  list(value.loop, `${path}.loop`, 2, DESIGN_LIMITS.loop, true);
  list(value.secondaryLoop, `${path}.secondaryLoop`, 2, DESIGN_LIMITS.loop);
  list(value.variety, `${path}.variety`, 1, DESIGN_LIMITS.variety);
  if (value.decisions !== undefined) {
    if (!Array.isArray(value.decisions) || value.decisions.length > DESIGN_LIMITS.decisions) bad(`${path}.decisions`, `Expected a list of 0–${DESIGN_LIMITS.decisions} {choice, consequence}.`);
    else value.decisions.forEach((d, i) => {
      const p = `${path}.decisions[${i}]`;
      if (!plainObject(d)) { bad(p, 'Expected {choice, consequence}.'); return; }
      for (const k of Object.keys(d)) if (k !== 'choice' && k !== 'consequence') bad(`${p}.${k}`, 'Only choice and consequence.');
      text(d.choice, `${p}.choice`, true);
      text(d.consequence, `${p}.consequence`, true);
    });
  }
  return out;
}
