/**
 * Words for the checks' messages (validate.ts, the blocks' own checks): when a name is wrong, the names that would
 * be right, the nearest first, so that whoever made the game (a person or an AI agent) can fix it without
 * looking anything up: «uses missing variable "scroe". Did you mean "score"? The game's number values: score, lives.»
 */

/** How many changes of one letter turn `a` into `b`. */
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let last = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const was = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1));
      last = was;
    }
  }
  return row[b.length];
}

/** The names most like a wrong one (at most three, nearest first), or none when nothing is close. */
export function closest(wrong: string, names: Iterable<string>): string[] {
  const w = wrong.toLowerCase();
  if (!w) return [];
  return [...new Set(names)]
    .map((name) => {
      const n = name.toLowerCase();
      const d = n === w ? 0 : n.includes(w) || w.includes(n) ? 1 : distance(w, n);
      return { name, d };
    })
    .filter(({ d, name }) => d <= Math.max(2, Math.floor(Math.min(w.length, name.length) / 3)))
    .sort((a, b) => a.d - b.d)
    .slice(0, 3)
    .map(({ name }) => name);
}

const quote = (s: string) => `"${s}"`;

/** A list of names to show, cut short when long. */
export function nameList(names: Iterable<string>, most = 15): string {
  const list = [...new Set(names)].filter((n) => n !== '');
  if (!list.length) return 'none yet';
  const shown = list.slice(0, most).map(quote).join(', ');
  return list.length > most ? `${shown} and ${list.length - most} more` : shown;
}

/**
 * Said after a wrong name: the nearest right ones and all of them, as « Did you mean "score"? The game's number
 * values: "score", "lives".» (`label` names the list).
 */
export function namesHint(label: string, wrong: string, names: Iterable<string>): string {
  const list = [...new Set(names)].filter((n) => n !== '');
  const near = closest(wrong, list).filter((n) => n !== wrong);
  return `${near.length ? ` Did you mean ${near.map(quote).join(' or ')}?` : ''} ${label}: ${nameList(list)}.`;
}
