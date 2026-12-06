// Amounts (B2 review): a wrong amount such as {"var": "score"} must be refused by the checks the CLI, MCP, editor and
// player all use (validateProject, strict or not), with a message that says how to fix it; every right amount must still
// pass; nothing is rewritten. Also: the runtime says a wrong amount plainly instead of "e.random is not iterable".
//
//   node scripts/amounts.smoke.mjs
import { loadEngine, sampleProject } from './catalogue/build.mjs';

const engine = await loadEngine();
let failed = 0;
let passed = 0;
function check(name, ok, detail = '') {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
}

try {
  const { amountProblem } = await engine.load('/src/format/amount.ts');
  const { validateProject } = engine.validate;
  const rule = (then, more = {}) => ({ id: 'r-amount', when: { type: 'tap' }, condition: null, then, ...more });
  /** The problems of the sample game with one rule added, in normal and in strict checks. */
  const problemsWith = (r) => {
    const p = sampleProject();
    p.scenes[0].rules.push(r);
    const before = JSON.stringify(p);
    const out = { normal: validateProject(p), strict: validateProject(p, { strict: true }) };
    out.unchanged = JSON.stringify(p) === before;
    return out;
  };
  const amountSaid = (list) => list.filter((m) => /has "\w+" that (is|it)/.test(m));

  // 1. Every right kind of amount passes, in every place an amount goes.
  const good = [5, 0, -2.5, { variable: 'score' }, { variable: 'lvl[pick]' }, { random: [1, 6] }, { random: [6, 1] }, { count: 'coin' }, { count: 'coin', where: { name: 'hp', op: '>', value: 0 } }, { value: 'hp', of: 'first' }, { sensor: 'tiltX' }, { formula: 'score * 2 + lives' }];
  const wrongGood = good.filter((a) => amountProblem(a) !== null);
  check('every right kind of amount is accepted', wrongGood.length === 0, JSON.stringify(wrongGood));
  const goodGame = problemsWith(rule([
    { type: 'setVariable', name: 'score', op: 'add', amount: { variable: 'lives' } },
    { type: 'setVariable', name: 'score', op: 'set', amount: { random: [1, 6] } },
    { type: 'wait', seconds: { formula: 'lives / 2' } },
  ]));
  check('a game with right amounts has no amount problems (normal and strict)', amountSaid(goodGame.normal).length === 0 && amountSaid(goodGame.strict).length === 0, [...goodGame.normal, ...goodGame.strict].join('\n'));

  // 2. The defect: {"var": "score"} was accepted, then stopped the game. Now refused, saying the fix.
  const varGame = problemsWith(rule([{ type: 'setVariable', name: 'score', op: 'add', amount: { var: 'score' } }]));
  const varSaid = varGame.normal.find((m) => m.includes('"var" is not a kind of amount'));
  check('{"var":"score"} is refused by the normal checks (player, editor)', Boolean(varSaid), varGame.normal.join('\n'));
  check('… and by the strict checks (CLI check, MCP)', varGame.strict.some((m) => m.includes('"var" is not a kind of amount')));
  check('… saying where and how to fix it', Boolean(varSaid) && varSaid.includes('rule "r-amount", then[0]') && varSaid.includes('action setVariable has "amount"') && varSaid.includes('Fix: write {"variable":"score"}'), varSaid);
  check('… and the game is not rewritten', varGame.unchanged);

  // 3. Common malformed amounts, each with its own fix.
  const bad = [
    [{ var: 'score' }, '{"variable":"score"}'],
    [{ Variable: 'score' }, 'none of the kinds'],
    [{ name: 'score' }, '{"variable":"score"}'],
    ['score', '{"variable":"score"}'],
    ['5', 'without quotes: 5'],
    [null, 'not an amount'],
    [true, 'not an amount'],
    [[1, 6], '{"random":[1,6]}'],
    [{ random: [1] }, 'two numbers'],
    [{ random: ['a', 'b'] }, 'random(low, high)'],
    [{ random: 6 }, 'two numbers'],
    [{ range: [1, 6] }, '{"random":[1,6]}'],
    [{ expr: 'score + 1' }, '{"formula":"score + 1"}'],
    [{ formula: 3 }, 'must be text'],
    [{ formula: '' }, 'must be text'],
    [{ variable: 'score', random: [1, 2] }, '2 kinds of amount at once'],
    [{ variable: 'score', of: 'first' }, 'has no "of"'],
    [{ variable: { variable: 'score' } }, 'not another amount'],
    [{ variable: '' }, 'must be the name'],
    [{ value: 'hp' }, 'add "of"'],
    [{ count: 'coin', where: 3 }, '"where" must be a check'],
    [{ sensor: 'tiltZ' }, '"tiltX" or "tiltY"'],
    [{}, 'none of the kinds'],
  ];
  const missed = bad.filter(([a, words]) => !(amountProblem(a) ?? '').includes(words));
  check(`${bad.length} malformed amounts each refused with its fix`, missed.length === 0, missed.map(([a]) => `${JSON.stringify(a)} → ${amountProblem(a)}`).join('\n'));
  check('every message says "Fix:"', bad.every(([a]) => (amountProblem(a) ?? '').includes('Fix:')));

  // 4. Nested places: a trigger, a condition, an also, a sub-rule, an otherwise, a list action, a function's argument.
  const nested = problemsWith({
    id: 'r-nested', when: { type: 'every', seconds: { var: 'lives' } },
    condition: { name: 'score', op: '>', value: { expr: 'lives' } },
    also: [{ name: 'lives', op: '>', value: 'score' }],
    then: [{ type: 'call', name: 'f', a1: { random: [1] } }],
    otherwise: [{ type: 'wait', seconds: [1, 2] }],
    sub: [{ id: 's1', condition: null, then: [{ type: 'listAdd', list: 'deck', value: { count: 3 }, text: '' }] }],
  });
  const places = ['its trigger (every) has "seconds"', 'condition: the condition has "value"', 'also[0]: the condition has "value"', 'action call has "a1"', 'otherwise[0]: action wait has "seconds"', 'sub-rule "s1", then[0]: action listAdd has "value"'];
  const notSaid = places.filter((w) => !nested.normal.some((m) => m.includes(w)));
  check('amounts deep in a rule are checked where they are (trigger, condition, also, call, otherwise, sub-rule)', notSaid.length === 0, `missing: ${notSaid.join(' | ')}\n${nested.normal.join('\n')}`);

  // 5. Every game the project ships still passes (no right amount newly refused).
  const { readdirSync, readFileSync, existsSync } = await import('node:fs');
  const dirs = ['scripts/fixtures', 'examples', ...(process.env.AMOUNT_GAMES ? process.env.AMOUNT_GAMES.split(',') : [])].filter((d) => existsSync(d));
  const files = dirs.flatMap((d) => readdirSync(d, { recursive: true }).filter((f) => String(f).endsWith('.json')).map((f) => `${d}/${f}`));
  const newly = [];
  let games = 0;
  for (const f of files) {
    let p;
    try {
      p = JSON.parse(readFileSync(f, 'utf8'));
    } catch {
      continue;
    }
    if (!p || !Array.isArray(p.scenes)) continue;
    games++;
    const said = amountSaid(validateProject(engine.migrate.migrate(p)));
    if (said.length) newly.push(`${f}: ${said[0]}`);
  }
  check(`the project's own games (${games}) have no amount problems`, newly.length === 0 && games > 0, newly.join('\n'));
} finally {
  await engine.close();
}
console.log(`amounts.smoke: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
