// M3.B verified repair knowledge (docs/agents/repairs.json): validation, bounded retrieval and bounded proposals.
// Pure data: records hold signatures (a bounded regular expression over a problem message, diagnostic codes, blocks,
// symptom words) and official-tool repairs as declarative templates. Nothing here applies a repair or runs code.
// Inspired by OpenGame's debug-skill protocol (Apache-2.0, c9bea37, packages/core/src/debug-skill/seed-protocol);
// unlike its debug loop (debug-loop.ts: verified when errors decrease), a repair is verified only when the specific
// reproduced failure passes and the whole project validates (`repairVerified`).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../scripts/browser.mjs';

export const REPAIR_STATUSES = ['proposed', 'experimental', 'verified', 'deprecated', 'incompatible'];
export const REPAIR_TOOLS = ['batch_edit', 'change_scene', 'change_object', 'change_rule', 'change_settings', 'author_art_pack', 'set_effect', 'add_value'];
export const REPAIR_LIMITS = { records: 64, recordBytes: 6144, pattern: 240, text: 400, list: 8, results: 5, proposals: 32 };
const ACTIVE = new Set(['verified', 'experimental']);
const lower = (v) => String(v ?? '').toLowerCase().slice(0, 400);
const FIELDS = ['id', 'status', 'title', 'signature', 'engine', 'preconditions', 'declaration', 'rootCause', 'failing', 'repair', 'expected', 'verification', 'source', 'limitations'];

export const repairBook = () => JSON.parse(readFileSync(resolve(root, 'docs/agents/repairs.json'), 'utf8'));

const isText = (v, max = REPAIR_LIMITS.text) => typeof v === 'string' && v.trim().length > 0 && v.length <= max && !/[\u0000-\u0008\u000b-\u001f]/.test(v);
const isTextList = (v) => Array.isArray(v) && v.length <= REPAIR_LIMITS.list && v.every((x) => isText(x));

/** Problems of one record (empty = valid). Verified needs every element of the M3.B verification policy. */
export function repairProblems(r) {
  const out = [];
  const say = (path, message) => { if (out.length < 24) out.push(`${path}: ${message}`); };
  if (!r || typeof r !== 'object' || Array.isArray(r)) return ['record: Expected an object.'];
  if (Buffer.byteLength(JSON.stringify(r)) > REPAIR_LIMITS.recordBytes) say('record', `Larger than ${REPAIR_LIMITS.recordBytes} bytes.`);
  for (const k of Object.keys(r)) if (!FIELDS.includes(k)) say(k, 'Unsupported field.');
  if (!/^[a-z][a-z0-9-]{2,47}$/.test(r.id ?? '')) say('id', 'Expected a stable kebab-case id, 3–48 characters.');
  if (!REPAIR_STATUSES.includes(r.status)) say('status', `Expected one of ${REPAIR_STATUSES.join(', ')}.`);
  if (!isText(r.title, 120)) say('title', 'Expected one line, ≤120 characters.');
  const s = r.signature;
  if (!s || typeof s !== 'object') say('signature', 'Expected {codes?, pattern?, path?, blocks?, symptoms?}.');
  else {
    if (s.pattern !== undefined) {
      if (!isText(s.pattern, REPAIR_LIMITS.pattern)) say('signature.pattern', `Expected a pattern of ≤${REPAIR_LIMITS.pattern} characters.`);
      else try { new RegExp(s.pattern); } catch { say('signature.pattern', 'Not a valid regular expression.'); }
      if (/\(\?(?:[=!]|<[=!])|\\[1-9]|[+*}]\)[+*{]/.test(s.pattern ?? '')) say('signature.pattern', 'No look-around, back-references or nested quantifiers.');
    }
    for (const k of ['codes', 'blocks', 'symptoms']) if (s[k] !== undefined && !isTextList(s[k])) say(`signature.${k}`, 'Expected ≤8 short strings.');
    if (!s.pattern && !(s.codes?.length && s.blocks?.length)) say('signature', 'Needs a pattern, or codes together with blocks: a signature that matches everything is refused.');
  }
  if (!r.engine || !Number.isInteger(r.engine.formatVersion)) say('engine.formatVersion', 'Expected the project format version the record was verified on.');
  if (!isTextList(r.preconditions ?? null)) say('preconditions', 'Expected a list (may be empty).');
  for (const k of ['declaration', 'rootCause', 'expected', 'source']) if (!isText(r[k])) say(k, 'Expected one short text.');
  if (!isTextList(r.limitations ?? null)) say('limitations', 'Expected a list.');
  if (!r.failing || typeof r.failing !== 'object' || !isText(r.failing.kind, 40)) say('failing', 'Expected a minimal failing example {kind, …}.');
  if (!r.repair || !REPAIR_TOOLS.includes(r.repair.tool) || !Array.isArray(r.repair.operations)) say('repair', `Expected {tool: one of ${REPAIR_TOOLS.join(', ')}, operations: [...]}: an official authoring operation, never code.`);
  if (JSON.stringify(r.repair ?? null).match(/"(script|code|eval|function|javascript|url|exec)"\s*:/i)) say('repair', 'Holds a code- or URL-like field.');
  const v = r.verification;
  if (r.status === 'verified') {
    if (!v || v.result !== 'passed' || !isText(v.fixture, 160) || v.policy !== 'specific-failure-passes') say('verification', 'A verified record needs fixture, result "passed" and policy "specific-failure-passes" (fewer errors is not enough).');
    if (!r.repair?.operations?.length) say('repair.operations', 'A verified record names its repair.');
    if (!r.engine?.reproducedOn) say('engine.reproducedOn', 'A verified record names the revision it was reproduced on.');
    if (!['validation', 'behaviour'].includes(v?.scope)) say('verification.scope', 'Say what was verified: "validation" (the project validates and the specific problem is gone) or "behaviour" (a Lab/runtime assertion also passed).');
  }
  if (r.status === 'deprecated' && !r.engine?.fixedIn && !isText(v?.policy, 40)) say('engine.fixedIn', 'A deprecated record says what replaced it.');
  return out;
}

/** The book's problems: each record, unique ids, bounded size. */
export function bookProblems(book = repairBook()) {
  const out = [];
  if (!Array.isArray(book?.records)) return ['records: Expected a list.'];
  if (book.records.length > REPAIR_LIMITS.records) out.push(`records: At most ${REPAIR_LIMITS.records}.`);
  const seen = new Set();
  for (const r of book.records) {
    for (const p of repairProblems(r)) out.push(`${r?.id ?? '?'}: ${p}`);
    if (seen.has(r?.id)) out.push(`${r.id}: duplicate id.`);
    seen.add(r?.id);
  }
  return out;
}

/**
 * The one matching contract, shared by retrieval and verification. A problem is a message string (check_game) or a
 * structured error {code, message, block?} (batch, art packs). With a pattern, the message must match it and, when
 * the problem carries a code and the record lists codes, the code must be one of them. Without a pattern (codes plus
 * blocks only), only a structured problem whose code AND block are both listed matches: a plain message never does.
 * A record with neither never matches anything.
 */
export function signatureMatch(signature, problem) {
  const s = signature ?? {};
  const message = typeof problem === 'string' ? problem : String(problem?.message ?? '');
  const code = typeof problem === 'string' ? null : problem?.code ?? null;
  const block = typeof problem === 'string' ? null : problem?.block ?? null;
  if (s.pattern) {
    const m = new RegExp(s.pattern).exec(message.slice(0, 4000));
    if (!m) return null;
    if (code !== null && s.codes?.length && !s.codes.includes(code)) return null;
    return { groups: m.groups ?? {} };
  }
  if (s.codes?.length && s.blocks?.length && code !== null && block !== null && s.codes.includes(code) && s.blocks.map(lower).includes(lower(block))) return { groups: {} };
  return null;
}

/** Compatibility of a record with a project format version: compatible, incompatible, or unknown (no version). */
export function compatibility(record, formatVersion) {
  if (!Number.isInteger(formatVersion)) return 'unknown';
  return record?.engine?.formatVersion === formatVersion ? 'compatible' : 'incompatible';
}

/**
 * The M3.B verification policy for one record: the intended failure was reproduced (some `before` problem matches
 * the signature), no `after` problem matches it, and the project has no problem at all after (not merely fewer).
 * An empty `before`, an unrelated failure, a partial repair or a record for another format version is not verified.
 * This checks the authoring/validation evidence only; a record whose `verification.scope` is "behaviour" must also
 * name a Lab or runtime assertion in its fixture.
 */
export function repairVerified(record, before, after, options = {}) {
  const reproduced = Array.isArray(before) && before.some((p) => signatureMatch(record.signature, p));
  const specificPasses = Array.isArray(after) && !after.some((p) => signatureMatch(record.signature, p));
  const clean = Array.isArray(after) && after.length === 0;
  const compat = compatibility(record, options.formatVersion);
  return { reproduced, specificPasses, clean, compatibility: compat, verified: reproduced && specificPasses && clean && compat !== 'incompatible' };
}

/** Capture groups of a matching problem fill the repair's <placeholders>; only plain strings are substituted. */
function filled(value, groups) {
  if (typeof value === 'string') return value.replace(/<([a-z]{1,16})>/g, (m, k) => (groups?.[k] !== undefined ? groups[k] : m));
  if (Array.isArray(value)) return value.map((x) => filled(x, groups));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, x]) => [filled(k, groups), filled(x, groups)]));
  return value;
}

/**
 * Known repairs for a problem: by message (the strongest), diagnostic code, declaration path, block, symptom words or
 * id. Normal retrieval returns only applicable records: active (verified/experimental) and not for another format
 * version. `includeInactive` adds deprecated/proposed records (labelled, never applicable) but still never another
 * format version; `history` (explicit inspection) also shows incompatible records, labelled. Every result says its
 * `compatibility` (compatible, or unknown when no project version was given) and whether it is `applicable`.
 * A match needs the pattern, or (without a message) a code/block together with a symptom, so a vague query does not
 * return the library. At most 5 compact results; `id` with expand:true gives the whole record.
 */
export function findRepairs(query = {}, book = repairBook()) {
  const q = { message: String(query.message ?? '').slice(0, 2000), code: lower(query.code), path: String(query.path ?? '').slice(0, 200), block: lower(query.block), symptom: lower(query.symptom), id: lower(query.id) };
  const version = Number.isInteger(query.formatVersion) ? query.formatVersion : null;
  const history = Boolean(query.history);
  const statusOk = (r) => ACTIVE.has(r.status) || query.includeInactive || history;
  const versionOk = (r) => compatibility(r, version) !== 'incompatible' || history;
  const label = (r) => ({ compatibility: compatibility(r, version), applicable: ACTIVE.has(r.status) && compatibility(r, version) !== 'incompatible' });
  if (q.id) {
    const r = book.records.find((x) => x.id === q.id);
    if (!r) return { matches: [], note: `No record "${q.id}".` };
    if (!statusOk(r)) return { matches: [], note: `"${r.id}" is ${r.status}, not an applicable repair: ${r.expected} (includeInactive or history to inspect it).` };
    if (!versionOk(r)) return { matches: [], note: `"${r.id}" was verified on format version ${r.engine.formatVersion}; this project is version ${version}. Not applicable (history:true to inspect it).` };
    return { matches: [{ ...(query.expand ? r : compact(r, ['id'], null)), ...label(r) }], ...(version === null ? { compatibilityNote: 'No project format version given: compatibility unknown.' } : {}) };
  }
  const words = q.symptom.split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  const scored = [];
  for (const r of book.records) {
    if (!statusOk(r) || !versionOk(r)) continue;
    const s = r.signature, why = [];
    let groups = null, strong = false;
    if (q.message) {
      const m = signatureMatch(s, query.code ? { message: q.message, code: query.code, block: query.block ?? null } : q.message);
      if (!m) continue;
      groups = m.groups; why.push('message matches the signature'); strong = true;
    }
    if (q.code && s.codes?.map(lower).includes(q.code)) why.push(`code ${q.code}`);
    else if (q.code && s.codes?.length) continue;
    if (q.path && s.path && q.path.includes(s.path)) why.push('declaration path');
    if (q.block && s.blocks?.map(lower).includes(q.block)) why.push(`block ${q.block}`);
    const hits = words.filter((w) => s.symptoms?.some((x) => lower(x) === w));
    if (hits.length) why.push(`symptom ${hits.join(', ')}`);
    // Without a message, two independent signals (code/block/path + a symptom, or two symptom words) are needed.
    if (!strong && !(why.length >= 2 && (hits.length || q.block)) && hits.length < 2) continue;
    scored.push({ r, why, groups, score: (strong ? 10 : 0) + why.length + (label(r).applicable ? 1 : 0) });
  }
  scored.sort((a, b) => b.score - a.score || a.r.id.localeCompare(b.r.id));
  const matches = scored.slice(0, REPAIR_LIMITS.results).map(({ r, why, groups }) => ({ ...compact(r, why, groups), ...label(r) }));
  return { matches, ...(scored.length > matches.length ? { more: scored.length - matches.length } : {}), ...(version === null ? { compatibilityNote: 'No project format version given: compatibility unknown.' } : {}), note: 'Suggestions only: apply with an explicit authoring call (batch_edit dryRun first), then check_game and the step in `verify`. A result with applicable:false is shown for inspection only.' };
}
function compact(r, why, groups) {
  return { id: r.id, status: r.status, title: r.title, why, preconditions: r.preconditions, change: { tool: r.repair.tool, operations: filled(r.repair.operations, groups) }, verify: r.expected, scope: r.verification?.scope ?? 'validation', limits: r.limitations.slice(0, 2), formatVersion: r.engine.formatVersion };
}

/** Problem lines (check_game) to the ids of known repairs, for a one-line hint; bounded. */
export function repairHints(problems, book = repairBook(), formatVersion = null) {
  const ids = new Set();
  for (const p of problems.slice(0, 32)) for (const m of findRepairs({ message: typeof p === 'string' ? p : p.message, formatVersion }, book).matches) if (m.applicable) ids.add(m.id);
  return [...ids].slice(0, REPAIR_LIMITS.results);
}

/**
 * A proposed record written by an agent after a session: always stored as "proposed" in the games folder, never in
 * the book; bounded in number and size; checked for form only. Promotion is a reviewed pull request with a fixture.
 */
export function proposalFrom(input, context = {}) {
  const r = { ...input, status: 'proposed' };
  r.verification = { fixture: 'none yet', result: 'unverified', policy: 'proposed' };
  r.engine = { formatVersion: Number.isInteger(input?.engine?.formatVersion) ? input.engine.formatVersion : 3, ...(context.revision ? { reproducedOn: String(context.revision).slice(0, 40) } : {}) };
  for (const k of ['preconditions', 'limitations']) r[k] ??= [];
  r.failing ??= { kind: 'described' };
  r.repair ??= { tool: 'batch_edit', operations: [] };
  const problems = repairProblems(r).filter((p) => !p.startsWith('verification'));
  return { record: r, problems };
}
