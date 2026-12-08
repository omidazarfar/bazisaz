import { HIT_FIELDS } from './spatial';
import { POINTER_FIELDS } from './input';
// What is wrong with an amount, said so it can be fixed (the B2 review found {"var": "score"} accepted by the checks and
// stopping the game when worked out). Only the amount's own shape: the names it uses (a variable the game has, a group,
// a formula's words) are checked where they always were, in validate.ts. Nothing is rewritten: a wrong amount is said.

/** The kinds of amount there are, besides a plain number (src/format/types.ts, Amount). */
export const AMOUNT_KINDS = ['variable', 'random', 'count', 'value', 'sensor', 'pointer', 'hit', 'formula'] as const;

/** Keys an amount may have besides its kind's own: `where` with count, `of` with value. */
const EXTRA: Record<string, string[]> = { count: ['where'], value: ['of'] };

/** Words people write for a kind of amount, and the right one. */
const MEANT: Record<string, string> = {
  var: 'variable', variables: 'variable', vars: 'variable', variableName: 'variable', name: 'variable', number: 'variable',
  rand: 'random', range: 'random', between: 'random', randomBetween: 'random',
  expr: 'formula', expression: 'formula', math: 'formula', calc: 'formula', equation: 'formula',
  tag: 'count', countOf: 'count', group: 'count',
  tilt: 'sensor',
};

const show = (v: unknown) => {
  const text = JSON.stringify(v);
  return text === undefined ? String(v) : text.length > 60 ? `${text.slice(0, 57)}…` : text;
};

const FORMS = '5, {"variable":"score"}, {"random":[1,6]}, {"count":"enemy"}, {"value":"hp","of":"first"}, {"sensor":"tiltX"} or {"formula":"score * 2"}';

/** Why `amount` is not an amount the game can work out, or null if it is one. */
export function amountProblem(amount: unknown): string | null {
  if (typeof amount === 'number') return Number.isFinite(amount) ? null : `is ${show(amount)}, not a number the game can use. Fix: write a number such as 5.`;
  if (typeof amount === 'string') {
    const n = Number(amount);
    if (amount.trim() !== '' && Number.isFinite(n)) return `is the text ${show(amount)}, not a number. Fix: write it without quotes: ${n}.`;
    return `is the text ${show(amount)}, not an amount. Fix: for a variable's value write {"variable":${show(amount)}}; for a sum write {"formula":${show(amount)}}.`;
  }
  if (amount === null || amount === undefined || typeof amount !== 'object') return `is ${show(amount)}, not an amount. Fix: write one of ${FORMS}.`;
  if (Array.isArray(amount)) {
    return amount.length === 2 && amount.every((n) => typeof n === 'number')
      ? `is ${show(amount)}, a bare pair. Fix: for a random whole number between them write {"random":${show(amount)}}.`
      : `is a list, ${show(amount)}, not an amount. Fix: write one of ${FORMS}.`;
  }
  const entry = amount as Record<string, unknown>;
  const keys = Object.keys(entry);
  const kinds = keys.filter((k) => (AMOUNT_KINDS as readonly string[]).includes(k));
  if (kinds.length === 0) {
    const meant = keys.map((k) => MEANT[k] ?? MEANT[k.toLowerCase()]).find(Boolean);
    const first = keys[0];
    if (meant && first !== undefined) {
      const wrong = keys.find((k) => (MEANT[k] ?? MEANT[k.toLowerCase()]) === meant)!;
      return `is ${show(amount)}: "${wrong}" is not a kind of amount. Fix: write {"${meant}":${show(entry[wrong])}} (the kinds: ${AMOUNT_KINDS.join(', ')}).`;
    }
    return `is ${show(amount)}, which is none of the kinds of amount${keys.length ? ` ("${keys.join('", "')}" ${keys.length === 1 ? 'is' : 'are'} not one)` : ''}. Fix: write one of ${FORMS}.`;
  }
  if (kinds.length > 1) return `is ${show(amount)}, which is ${kinds.length} kinds of amount at once (${kinds.join(', ')}). Fix: keep one of them; for a sum of values write a formula, e.g. {"formula":"score + 2"}.`;
  const kind = kinds[0];
  const stray = keys.filter((k) => k !== kind && !(EXTRA[kind] ?? []).includes(k));
  if (stray.length) return `is ${show(amount)}: a ${kind} amount has no "${stray.join('", "')}". Fix: remove ${stray.length === 1 ? 'it' : 'them'}${EXTRA[kind] ? ` (it may have "${EXTRA[kind].join('", "')}")` : ''}.`;
  const v = entry[kind];
  switch (kind) {
    case 'variable':
    case 'count':
    case 'value':
      if (typeof v !== 'string' || v === '') {
        const inner = v !== null && typeof v === 'object' && !Array.isArray(v) ? amountProblem(v) === null : false;
        return `is ${show(amount)}: "${kind}" must be the name of ${kind === 'count' ? 'a group' : 'a value'}, as text${inner ? ', not another amount' : ''}. Fix: write e.g. {"${kind}":"${kind === 'count' ? 'enemy' : 'score'}"}${inner ? '; to work something out, write {"formula":"…"}' : ''}.`;
      }
      if (kind === 'value' && entry.of === undefined) return `is ${show(amount)}: a value amount says whose value it is. Fix: add "of", e.g. {"value":${show(v)},"of":"first"}.`;
      if (kind === 'count' && entry.where !== undefined && (entry.where === null || typeof entry.where !== 'object' || Array.isArray(entry.where))) return `is ${show(amount)}: "where" must be a check like {"name":"hp","op":">","value":0}. Fix: write it so, or remove it.`;
      return null;
    case 'random':
      if (!Array.isArray(v) || v.length !== 2 || !v.every((n) => typeof n === 'number' && Number.isFinite(n))) {
        return `is ${show(amount)}: "random" must be two numbers, the lowest and the highest. Fix: write e.g. {"random":[1,6]}${Array.isArray(v) && v.some((n) => typeof n !== 'number') ? ' (for values, use {"formula":"random(low, high)"})' : ''}.`;
      }
      return null;
    case 'sensor':
      return v === 'tiltX' || v === 'tiltY' ? null : `is ${show(amount)}: "sensor" is "tiltX" or "tiltY". Fix: use one of these.`;
    case 'hit':
      return (HIT_FIELDS as readonly unknown[]).includes(v) ? null : `has unsupported hit field ${show(v)}. Fix: use one of ${HIT_FIELDS.join(', ')}.`;
    case 'pointer':
      return (POINTER_FIELDS as readonly unknown[]).includes(v) ? null : `has unsupported pointer field ${show(v)}. Fix: use one of ${POINTER_FIELDS.join(', ')}.`;
    case 'formula':
      return typeof v === 'string' && v.trim() !== '' ? null : `is ${show(amount)}: "formula" must be text, e.g. "score * 2". Fix: write it so.`;
  }
  return null;
}
