import type { SpawnRules } from '../format/types';
import { MAX_TRIES } from '../runtime/encounter';
import type { Field } from './fields';

/**
 * The spawning rules (milestone 2, B1) shared by the `spawn` action and the `spawner` behavior: their editor fields,
 * behind "more settings", and the checks that make a game unplayable (only numbers that cannot mean anything; a rule
 * that is merely hard to satisfy is a warning in the editor's list of issues, and the lab says when it refused).
 */
export const SPAWN_RULE_FIELDS: Field[] = [
  { key: 'maxAlive', label: 'حداکثر چند تا زنده با هم', hint: 'اگر این‌قدر از همین گروه در صحنه باشد، تازه ساخته نمی‌شود (قدیمی‌ها برداشته نمی‌شوند). خالی یعنی بی‌حد.', kind: 'number', advanced: true },
  { key: 'awayFrom', label: 'دور از گروه', hint: 'مثلاً «بازیکن»: دشمن تازه نزدیک او ظاهر نمی‌شود.', kind: 'tag', advanced: true },
  { key: 'minDistance', label: 'دست‌کم چند پیکسل دور از آن گروه', hint: 'فاصله‌ی لبه تا لبه.', kind: 'number', advanced: true, showIf: (v) => Boolean(v.awayFrom) },
  { key: 'apart', label: 'فاصله از هم‌گروه‌هایش', hint: 'چند پیکسل، لبه تا لبه، از چیزهای هم‌گروهِ خودش دور باشد تا روی هم ساخته نشوند.', kind: 'number', advanced: true },
  { key: 'maxNearby', label: 'حداکثر چند هم‌گروه در اطراف', hint: 'اگر این‌قدر هم‌گروه نزدیک آن جا باشد، جای دیگری امتحان می‌شود.', kind: 'number', advanced: true },
  { key: 'nearbyRadius', label: 'اطراف یعنی تا چند پیکسل', kind: 'number', fallback: 300, advanced: true, showIf: (v) => Number(v.maxNearby) > 0 },
  { key: 'clearOf', label: 'روی این گروه ساخته نشود', hint: 'مثلاً «دیوار». این یکی هیچ‌وقت نادیده گرفته نمی‌شود، حتی با «در بهترین جای امتحان‌شده بسازد».', kind: 'tag', advanced: true },
  { key: 'scatter', label: 'پخش کردن', hint: 'هر بار تا این‌قدر پیکسل این‌طرف و آن‌طرف‌تر امتحان می‌کند.', kind: 'number', advanced: true },
  { key: 'tries', label: 'چند جا را امتحان کند', hint: `از ۱ تا ${MAX_TRIES}. اگر هیچ جایی نشد، ساخته نمی‌شود.`, kind: 'number', fallback: 12, advanced: true },
  { key: 'ifNoRoom', label: 'اگر جایی پیدا نشد', kind: 'choice', options: [{ value: 'skip', label: 'نسازد' }, { value: 'anyway', label: 'در بهترین جای امتحان‌شده بسازد' }], hint: 'فاصله‌ها و شلوغی را کوتاه می‌آید، ولی هیچ‌وقت بیشتر از «حداکثر چند تا زنده» نمی‌سازد و روی گروه «روی این گروه ساخته نشود» نمی‌سازد.', fallback: 'skip', advanced: true },
];

/** Problems with spawning rules that no game could mean; each is said with how to fix it. */
export function checkSpawnRules(r: SpawnRules, who: string, say: (problem: string) => void): void {
  const num = (key: keyof SpawnRules, min: number, max: number, whole = false) => {
    const v = r[key];
    if (v === undefined) return;
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max || (whole && !Number.isInteger(v))) say(`${who}: "${key}" must be ${whole ? 'a whole number' : 'a number'} from ${min} to ${max} (now ${JSON.stringify(v)}).`);
  };
  num('maxAlive', 0, 10000, true);
  num('minDistance', 0, 100000);
  num('apart', 0, 100000);
  num('maxNearby', 1, 10000, true);
  num('nearbyRadius', 1, 100000);
  num('scatter', 0, 100000);
  num('tries', 1, MAX_TRIES, true);
  if (r.ifNoRoom !== undefined && r.ifNoRoom !== 'skip' && r.ifNoRoom !== 'anyway') say(`${who}: "ifNoRoom" must be "skip" or "anyway" (now ${JSON.stringify(r.ifNoRoom)}).`);
  if (r.countTags !== undefined && !(Array.isArray(r.countTags) && r.countTags.every((t) => typeof t === 'string'))) say(`${who}: "countTags" must be a list of group names, e.g. ["foe"].`);
  for (const k of ['awayFrom', 'clearOf'] as const) if (r[k] !== undefined && typeof r[k] !== 'string') say(`${who}: "${k}" must be a group name.`);
}
