import { hitName, overlapName } from '../format/spatial';
import { pointerName } from '../format/input';
/**
 * Formulas (gap 3 of Night Survivors, 2026-11-29): an amount worked out from values, such as
 * `(6 + 3 * up.wand) * might` or `max(1, hp / 2)`. A formula is text in the project (`{ formula: "…" }`); it is
 * read once into a small tree and kept, then worked out whenever the amount is needed.
 *
 * What a formula may hold:
 * - numbers (`12`, `0.5`) and `+ - * / %`, brackets, and comparisons (`<  <=  >  >=  ==  !=`, giving 1 or 0);
 * - names of game values, parts and all (`score`, `up.wand`);
 * - `first.<name>` and `second.<name>`: a value of the objects the rule is about (`first.hp`), or one of their
 *   own numbers: `x`, `y`, `width`, `height`, `angle` (degrees), `opacity`, `scale`;
 * - `self.<name>`, the same for the object a custom behavior runs for;
 * - `name[n]`: the part numbered n of a value with parts (gap 7): `lvl[pick]` is `lvl.3` when pick is 3;
 * - functions: `min(a, b, …)`, `max(a, b, …)`, `abs`, `round`, `floor`, `ceil`, `sqrt`, `sin(degrees)`, `cos(degrees)`, `angle(dx, dy)` (degrees, 0 right, 90 down), `dist(dx, dy)`, `random(a, b)` (a whole
 *   number from a to b, both included), `pick(a, b, …)` (one of them at random), `clamp(x, low, high)`.
 * A value the game does not have counts as 0; dividing by 0 gives 0.
 */

/** What a formula's names mean while it is worked out. */
export interface FormulaScope {
  /** A game value by its whole name (undefined: the game has none). */
  value(name: string): number | undefined;
  /** A number of the object that `who` ("first", "second", "self") stands for. */
  objectValue(who: 'first' | 'second' | 'self', name: string): number | undefined;
  /** The gameplay random stream (M3.C); omitted: Math.random, for callers outside a running game. */
  random?: () => number;
}

type Node =
  | { k: 'num'; v: number }
  | { k: 'name'; name: string }
  | { k: 'part'; name: string; index: Node }
  | { k: 'obj'; who: 'first' | 'second' | 'self'; name: string }
  | { k: 'neg'; a: Node }
  | { k: 'bin'; op: string; a: Node; b: Node }
  | { k: 'call'; fn: string; args: Node[] };

const FUNCTIONS: Record<string, { min: number; max: number; run: (args: number[], random: () => number) => number }> = {
  min: { min: 1, max: 99, run: (a) => Math.min(...a) },
  max: { min: 1, max: 99, run: (a) => Math.max(...a) },
  abs: { min: 1, max: 1, run: ([a]) => Math.abs(a) },
  round: { min: 1, max: 1, run: ([a]) => Math.round(a) },
  floor: { min: 1, max: 1, run: ([a]) => Math.floor(a) },
  ceil: { min: 1, max: 1, run: ([a]) => Math.ceil(a) },
  sqrt: { min: 1, max: 1, run: ([a]) => (a > 0 ? Math.sqrt(a) : 0) },
  // Angles in degrees, as `shoot`'s direction and an object's turn: 0 points right, 90 down (the screen's y grows downwards).
  sin: { min: 1, max: 1, run: ([a]) => Math.sin((a * Math.PI) / 180) },
  cos: { min: 1, max: 1, run: ([a]) => Math.cos((a * Math.PI) / 180) },
  /** The direction of a step (dx, dy), 0 to 360: `angle(gx - x, gy - y)` points from x,y at gx,gy. 0 for no step. */
  angle: { min: 2, max: 2, run: ([dx, dy]) => (dx === 0 && dy === 0 ? 0 : (((Math.atan2(dy, dx) * 180) / Math.PI) + 360) % 360) },
  /** The length of a step (dx, dy): the distance between two places. */
  dist: { min: 2, max: 2, run: ([dx, dy]) => Math.hypot(dx, dy) },
  clamp: { min: 3, max: 3, run: ([x, lo, hi]) => Math.min(Math.max(x, Math.min(lo, hi)), Math.max(lo, hi)) },
  random: {
    min: 2, max: 2, run: ([a, b], random) => {
      const [low, high] = [Math.ceil(Math.min(a, b)), Math.floor(Math.max(a, b))];
      return high < low ? low : low + Math.floor(random() * (high - low + 1));
    },
  },
  pick: { min: 1, max: 99, run: (a, random) => a[Math.floor(random() * a.length)] },
};

/** The functions a formula may call (the block catalogue lists them). */
export const FORMULA_FUNCTIONS = Object.keys(FUNCTIONS);

/** A formula that cannot be read, with what is wrong in plain words. */
export class FormulaError extends Error {}

/** Reads formula text into a tree; throws FormulaError when it cannot. */
function parse(source: string): Node {
  const tokens = source.match(/\s*(\d+\.?\d*|\.\d+|[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+)*|<=|>=|==|!=|[-+*/%(),<>[\]])/gy);
  const joined = (tokens ?? []).join('').replace(/\s/g, '');
  if (!tokens || joined !== source.replace(/\s/g, '')) {
    const at = joined.length;
    throw new FormulaError(source.trim() === '' ? 'is empty' : `has "${source.replace(/\s/g, '').slice(at, at + 8)}", which a formula cannot hold`);
  }
  const list = tokens.map((t) => t.trim());
  let i = 0;
  const peek = () => list[i];
  const take = (what?: string) => {
    const t = list[i];
    if (what !== undefined && t !== what) throw new FormulaError(t === undefined ? `ends where "${what}" was expected` : `has "${t}" where "${what}" was expected`);
    i += 1;
    return t;
  };
  const comparison = (): Node => {
    let a = sum();
    while (['<', '<=', '>', '>=', '==', '!='].includes(peek())) {
      const op = take();
      a = { k: 'bin', op, a, b: sum() };
    }
    return a;
  };
  const sum = (): Node => {
    let a = product();
    while (peek() === '+' || peek() === '-') {
      const op = take();
      a = { k: 'bin', op, a, b: product() };
    }
    return a;
  };
  const product = (): Node => {
    let a = unary();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = take();
      a = { k: 'bin', op, a, b: unary() };
    }
    return a;
  };
  const unary = (): Node => {
    if (peek() === '-') {
      take();
      return { k: 'neg', a: unary() };
    }
    if (peek() === '+') {
      take();
      return unary();
    }
    return atom();
  };
  const atom = (): Node => {
    const t = take();
    if (t === undefined) throw new FormulaError('ends too soon');
    if (t === '(') {
      const inner = comparison();
      take(')');
      return inner;
    }
    if (/^[\d.]/.test(t)) return { k: 'num', v: Number(t) };
    if (/^[A-Za-z_]/.test(t)) {
      if (peek() === '(') {
        const fn = FUNCTIONS[t];
        if (!fn) throw new FormulaError(`uses "${t}(…)", which is not one of its functions (${Object.keys(FUNCTIONS).join(', ')})`);
        take('(');
        const args: Node[] = [];
        if (peek() !== ')') {
          args.push(comparison());
          while (peek() === ',') {
            take();
            args.push(comparison());
          }
        }
        take(')');
        if (args.length < fn.min || args.length > fn.max) throw new FormulaError(`gives ${t}(…) ${args.length} number(s), where it takes ${fn.min === fn.max ? fn.min : `${fn.min} or more`}`);
        return { k: 'call', fn: t, args };
      }
      if (peek() === '[') {
        take('[');
        const index = comparison();
        take(']');
        return { k: 'part', name: t, index };
      }
      const [head, ...rest] = t.split('.');
      if ((head === 'first' || head === 'second' || head === 'self') && rest.length) return { k: 'obj', who: head, name: rest.join('.') };
      return { k: 'name', name: t };
    }
    throw new FormulaError(`has "${t}" where a number or a name was expected`);
  };
  const tree = comparison();
  if (i < list.length) throw new FormulaError(`has "${list[i]}" after its end`);
  return tree;
}

const cache = new Map<string, Node | FormulaError>();
function tree(source: string): Node {
  let t = cache.get(source);
  if (!t) {
    try {
      t = parse(source);
    } catch (error) {
      t = error instanceof FormulaError ? error : new FormulaError(String(error));
    }
    if (cache.size > 2000) cache.clear();
    cache.set(source, t);
  }
  if (t instanceof FormulaError) throw t;
  return t;
}

/** What is wrong with a formula, in a few words, or null when it reads. */
export function formulaProblem(source: string): string | null {
  try {
    tree(source);
    return null;
  } catch (error) {
    return error instanceof FormulaError ? error.message : String(error);
  }
}

/** The groups a formula takes numbered parts of (`lvl` in `lvl[pick]`). */
export function formulaGroups(source: string): string[] {
  const parts = new Set<string>();
  collect(source, new Set(), parts);
  return [...parts];
}

/** The game values a formula names (not first./second./self.), for checks and for "is this value used". */
export function formulaNames(source: string): string[] {
  const names = new Set<string>();
  collect(source, names, new Set());
  return [...names].filter((name) => !pointerName(name) && !hitName(name) && !overlapName(name));
}

function collect(source: string, names: Set<string>, parts: Set<string>): void {
  let t: Node;
  try {
    t = tree(source);
  } catch {
    return;
  }
  const walk = (n: Node): void => {
    if (n.k === 'name') names.add(n.name);
    else if (n.k === 'part') {
      parts.add(n.name);
      walk(n.index);
    }
    else if (n.k === 'neg') walk(n.a);
    else if (n.k === 'bin') {
      walk(n.a);
      walk(n.b);
    } else if (n.k === 'call') n.args.forEach(walk);
  };
  walk(t);
}

/**
 * A name with a numbered part worked out (gap 7): `lvl[pick]` is `lvl.3` when pick is 3. `index` works out the
 * formula between the brackets. A name without brackets comes back as it is.
 */
export function resolveName(name: string, index: (formula: string) => number): string {
  return name.includes('[') ? name.replace(/\[([^\]]+)\]/g, (_, inner: string) => `.${Math.round(index(inner))}`) : name;
}

/** Works a formula out; a formula that cannot be read gives 0 (the checks say what is wrong with it). */
export function evaluate(source: string, scope: FormulaScope): number {
  let t: Node;
  try {
    t = tree(source);
  } catch {
    return 0;
  }
  const run = (n: Node): number => {
    switch (n.k) {
      case 'num':
        return n.v;
      case 'name':
        return scope.value(n.name) ?? 0;
      case 'part':
        return scope.value(`${n.name}.${Math.round(run(n.index))}`) ?? 0;
      case 'obj':
        return scope.objectValue(n.who, n.name) ?? 0;
      case 'neg':
        return -run(n.a);
      case 'call':
        return FUNCTIONS[n.fn].run(n.args.map(run), scope.random ?? Math.random);
      case 'bin': {
        const [a, b] = [run(n.a), run(n.b)];
        switch (n.op) {
          case '+': return a + b;
          case '-': return a - b;
          case '*': return a * b;
          case '/': return b === 0 ? 0 : a / b;
          case '%': return b === 0 ? 0 : a % b;
          case '<': return a < b ? 1 : 0;
          case '<=': return a <= b ? 1 : 0;
          case '>': return a > b ? 1 : 0;
          case '>=': return a >= b ? 1 : 0;
          case '==': return a === b ? 1 : 0;
          default: return a !== b ? 1 : 0;
        }
      }
    }
  };
  const value = run(t);
  return Number.isFinite(value) ? value : 0;
}
