// Sequences and tutorials (milestone 2, C): N — an invalid one is refused by the checks the CLI, MCP, editor and
// player all use, saying where and how to fix it, and never passes the checks only to stop the game; Q — every game
// the project ships still passes exactly as before, and a game with none starts none (nothing silently enabled).
//
//   node scripts/onboarding-checks.smoke.mjs
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { loadEngine, sampleProject } from './catalogue/build.mjs';

const engine = await loadEngine();
let failed = 0;
let passed = 0;
function check(name, ok, detail = '') {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? `  (${detail})` : ''}`);
}

try {
  const { validateProject } = engine.validate;
  const base = () => {
    const p = sampleProject();
    p.scenes[0].sequences = [];
    p.scenes[0].tutorials = [];
    return p;
  };
  /** The problems of the sample game with these sequences and tutorials, in normal and strict checks. */
  const problems = ({ sequences = [], tutorials = [], rules = [] }, strict = false) => {
    const p = base();
    p.scenes[0].sequences = sequences;
    p.scenes[0].tutorials = tutorials;
    p.scenes[0].rules.push(...rules);
    return validateProject(p, { strict });
  };
  const said = (list, ...words) => list.some((m) => words.every((w) => m.includes(w)));
  const step = (extra) => ({ id: 's1', text: 'Do it', when: { type: 'tap' }, ...extra });
  const good = {
    sequences: [{ id: 'intro', autoStart: true, again: 'restart', block: ['move'], steps: [{ do: [{ type: 'shake', strength: 10 }] }, { wait: 0.5 }, { when: { type: 'message', name: 'go' }, timeout: 3, ifTimeout: 'next' }, { condition: { name: 'score', op: '>=', value: 3 } }, { together: ['a', 'b'] }] },
      { id: 'a', steps: [{ wait: { variable: 'lives' } }] }, { id: 'b', steps: [{ wait: { formula: 'lives / 2' } }] }],
    tutorials: [{ id: 'learn', version: 2, block: ['swipe'], finish: [{ type: 'setVariable', name: 'score', op: 'set', amount: 0 }], steps: [
      { id: 'hi', text: 'Hello' },
      { id: 'tap', text: 'Tap the coin', target: { by: 'id', id: 'coin' }, gesture: 'tap', when: { type: 'tapObject', target: { by: 'id', id: 'coin' } }, block: ['tap'], done: [{ type: 'playSound', sound: 'coin' }] },
      { id: 'reach', text: 'Reach the enemy', target: { by: 'tag', tag: 'enemy' }, gesture: 'arrow', when: { type: 'touch', a: { by: 'id', id: 'player' }, b: { by: 'tag', tag: 'enemy' } }, timeout: 20, ifTimeout: 'skip', ifGone: 'next' },
      { id: 'read', text: 'Ready!', wait: 1.5 },
    ] }],
  };
  const okNormal = problems(good);
  const okStrict = problems(good, true);
  check('N: a right sequence and tutorial pass (normal and strict)', okNormal.length === 0 && okStrict.length === 0, [...okNormal, ...okStrict].join('\n'));

  // Each wrong one: refused (normal checks, i.e. the player and editor too), with where and the fix.
  const cases = [
    ['duplicate sequence id', { sequences: [{ id: 'x', autoStart: true, steps: [{ wait: 1 }] }, { id: 'x', steps: [{ wait: 1 }] }] }, ['sequence "x"', 'used by two', 'Fix:']],
    ['a step of two kinds', { sequences: [{ id: 'x', autoStart: true, steps: [{ wait: 1, do: [] }] }] }, ['step 1', 'one kind', 'Fix:']],
    ['an empty step', { sequences: [{ id: 'x', autoStart: true, steps: [{}] }] }, ['step 1 is none', 'Fix:']],
    ['a wrong amount for a wait', { sequences: [{ id: 'x', autoStart: true, steps: [{ wait: { var: 'lives' } }] }] }, ['step 1', '"var" is not a kind of amount', 'Fix: write {"variable":"lives"}']],
    ['a negative wait', { sequences: [{ id: 'x', autoStart: true, steps: [{ wait: -1 }] }] }, ['below zero', 'Fix:']],
    ['the action wait inside do', { sequences: [{ id: 'x', autoStart: true, steps: [{ do: [{ type: 'wait', seconds: 1 }] }] }] }, ['action "wait"', 'Fix: make the wait a step of its own']],
    ['an unknown action in do', { sequences: [{ id: 'x', autoStart: true, steps: [{ do: [{ type: 'explode' }] }] }] }, ['sequence "x", step 1', 'explode']],
    ['an action naming a missing object', { sequences: [{ id: 'x', autoStart: true, steps: [{ do: [{ type: 'hide', target: { by: 'id', id: 'ghost' } }] }] }] }, ['sequence "x", step 1', 'missing object "ghost"']],
    ['a trigger that never happens while waiting', { sequences: [{ id: 'x', autoStart: true, steps: [{ when: { type: 'start' } }] }] }, ['"start"', 'never happens']],
    ['an unknown trigger', { sequences: [{ id: 'x', autoStart: true, steps: [{ when: { type: 'blink' } }] }] }, ['blink']],
    ['a condition on a missing variable', { sequences: [{ id: 'x', autoStart: true, steps: [{ condition: { name: 'nope', op: '>', value: 1 } }] }] }, ['nope']],
    ['a timeout on a wait step', { sequences: [{ id: 'x', autoStart: true, steps: [{ wait: 1, timeout: 2 }] }] }, ['timeout', 'never waits']],
    ['ifTimeout not a choice', { sequences: [{ id: 'x', autoStart: true, steps: [{ when: { type: 'tap' }, timeout: 1, ifTimeout: 'explode' }] }] }, ['ifTimeout', '"next" or "stop"']],
    ['a group naming a missing sequence', { sequences: [{ id: 'x', autoStart: true, steps: [{ together: ['nobody'] }] }] }, ['"nobody"', 'does not have']],
    ['a group with itself', { sequences: [{ id: 'x', autoStart: true, steps: [{ together: ['x'] }] }] }, ['with itself']],
    ['groups in a circle', { sequences: [{ id: 'x', autoStart: true, steps: [{ together: ['y'] }] }, { id: 'y', steps: [{ together: ['x'] }] }] }, ['circle', 'x → y → x']],
    ['groups too deep', { sequences: ['a', 'b', 'c', 'd', 'e'].map((id, i, all) => ({ id, ...(i === 0 ? { autoStart: true } : {}), steps: [all[i + 1] ? { together: [all[i + 1]] } : { wait: 1 }] })) }, ['deep', 'at most 4']],
    ['a loop that takes no time', { sequences: [{ id: 'x', autoStart: true, again: 'restart', steps: [{ do: [{ type: 'sequence', name: 'x', op: 'start' }] }] }] }, ['takes no time', 'repeat for ever']],
    ['a loop by sequenceDone that takes no time', { sequences: [{ id: 'x', autoStart: true, steps: [{ do: [{ type: 'shake', strength: 3 }] }] }], rules: [{ id: 'again', when: { type: 'sequenceDone', name: 'x', how: 'finished' }, condition: null, then: [{ type: 'sequence', name: 'x', op: 'start' }] }] }, ['takes no time', 'when it ends']],
    ['too many steps', { sequences: [{ id: 'x', autoStart: true, steps: Array.from({ length: 65 }, () => ({ wait: 0.1 })) }] }, ['65 steps', 'can have 64']],
    ['too many sequences', { sequences: Array.from({ length: 33 }, (_, i) => ({ id: `q${i}`, autoStart: true, steps: [{ wait: 1 }] })) }, ['33 sequences']],
    ['a block that is not an input kind', { sequences: [{ id: 'x', autoStart: true, block: ['attack'], steps: [{ wait: 1 }] }] }, ['"block"', '"move"', 'Fix:']],
    ['the action naming a missing sequence', { rules: [{ id: 'r', when: { type: 'tap' }, condition: null, then: [{ type: 'sequence', name: 'nope', op: 'start' }] }] }, ['sequence "nope"', 'does not have']],
    ['sequenceDone naming a missing sequence', { rules: [{ id: 'r', when: { type: 'sequenceDone', name: 'nope', how: 'any' }, condition: null, then: [] }] }, ['sequence "nope"']],
    ['a tutorial without steps', { tutorials: [{ id: 't', steps: [] }] }, ['tutorial "t" has no steps']],
    ['a tutorial step without text', { tutorials: [{ id: 't', steps: [{ id: 'a' }] }] }, ['needs an id and a text']],
    ['duplicate step ids', { tutorials: [{ id: 't', steps: [step(), step()] }] }, ['"s1" is used by two steps']],
    ['a target that is not there', { tutorials: [{ id: 't', steps: [step({ target: { by: 'id', id: 'ghost' } })] }] }, ['missing object "ghost"', 'Fix:']],
    ['a gesture Bazisaz does not draw', { tutorials: [{ id: 't', steps: [step({ gesture: 'wave' })] }] }, ['"gesture"', 'Fix:']],
    ['a wait with a when', { tutorials: [{ id: 't', steps: [step({ wait: 2 })] }] }, ['"wait" and "when"']],
    ['a timeout on a read step', { tutorials: [{ id: 't', steps: [{ id: 'a', text: 'Hi', timeout: 3 }] }] }, ['timeout but waits for nothing']],
    ['a tap step that blocks taps', { tutorials: [{ id: 't', steps: [step({ block: ['tap'] })] }] }, ['can never be done', 'holds back taps', 'Fix: remove "tap"']],
    ['tapObject on another object while taps are blocked', { tutorials: [{ id: 't', steps: [step({ when: { type: 'tapObject', target: { by: 'id', id: 'coin' } }, target: { by: 'id', id: 'enemy' }, block: ['tap'] })] }] }, ['can never be done', 'target']],
    ['a swipe step that blocks swipes (tutorial-wide)', { tutorials: [{ id: 't', block: ['swipe'], steps: [step({ when: { type: 'swipe', direction: 'left' } })] }] }, ['can never be done', 'swipe']],
    ['a long text', { tutorials: [{ id: 't', steps: [step({ text: 'x'.repeat(200) })] }] }, ['200 letters', 'at most 160']],
    ['a version that is not a whole number', { tutorials: [{ id: 't', version: 1.5, steps: [step()] }] }, ['"version"', 'whole number']],
    ['a start that is not a choice', { tutorials: [{ id: 't', start: 'sometimes', steps: [step()] }] }, ['"start"', '"firstPlay"']],
    ['a wrong amount for a timeout', { tutorials: [{ id: 't', steps: [step({ timeout: '5' })] }] }, ['"timeout"', 'without quotes: 5']],
    ['a wrong action in finish', { tutorials: [{ id: 't', finish: [{ type: 'setVariable', name: 'nope', op: 'set', amount: 1 }], steps: [step()] }] }, ['tutorial "t", finish', 'nope']],
    ['the action naming a missing tutorial', { rules: [{ id: 'r', when: { type: 'tap' }, condition: null, then: [{ type: 'tutorial', name: 'nope', op: 'replay' }] }] }, ['tutorial "nope"', 'does not have']],
  ];
  for (const [name, setup, words] of cases) {
    const list = problems(setup);
    check(`N: ${name} is refused with where and how to fix it`, said(list, ...words), list.join('\n') || 'no problem said');
  }
  // Strict only: a sequence never started, a tutorial started only by an action no one does.
  // Not refused: a sequence (or an "action" tutorial) no rule starts yet. Agents add it, then the rule that starts it,
  // one checked change at a time; refusing it made neither order possible (found by the recipes, milestone 2 C).
  check('N (strict): a sequence no rule starts yet is allowed (step-by-step authoring)', problems({ sequences: [{ id: 'lonely', steps: [{ wait: 1 }] }] }, true).length === 0);
  check('N (strict): a tutorial started by an action not written yet is allowed', problems({ tutorials: [{ id: 't', start: 'action', steps: [step()] }] }, true).length === 0);
  check('N (strict): a field a step does not have is said (typo)', said(problems({ sequences: [{ id: 'x', autoStart: true, steps: [{ wiat: 1 }] }] }, true), 'step 1 is none') && said(problems({ tutorials: [{ id: 't', steps: [step({ txet: 'x' })] }] }, true), '"txet"', 'Did you mean "text"'));
  // Tutorial ids are unique in the whole game.
  {
    const p = base();
    p.scenes[0].tutorials = [{ id: 'same', steps: [step()] }];
    p.scenes[1].tutorials = [{ id: 'same', steps: [{ id: 'a', text: 'Hi' }] }];
    check('N: the same tutorial id in two scenes is refused', said(validateProject(p), 'tutorial id "same"', 'scene "level-1"'));
  }
  // Never passes the checks and then stops the game: every refused case is refused by assertPlayable too (normal checks).
  check('N: every case above is refused by the normal checks the player runs', cases.every(([, setup]) => problems(setup).length > 0));
  // A malformed whole (not a list) is said, not thrown.
  {
    const p = base();
    p.scenes[0].sequences = 'oops';
    p.scenes[0].tutorials = { id: 'x' };
    let list = [];
    let threw = null;
    try { list = validateProject(p); } catch (e) { threw = String(e); }
    check('N: sequences/tutorials that are not lists are said, not thrown', !threw && said(list, '"sequences" must be a list'), threw ?? list.join('\n'));
  }

  // ── Q. Backward compatibility: every shipped game passes as before; none gains a tutorial ──
  const dirs = ['scripts/fixtures', 'examples', ...(process.env.ONBOARDING_GAMES ? process.env.ONBOARDING_GAMES.split(',') : [])].filter((d) => existsSync(d));
  const files = dirs.flatMap((d) => readdirSync(d, { recursive: true }).filter((f) => String(f).endsWith('.json')).map((f) => `${d}/${f}`));
  let games = 0;
  const newly = [];
  const gained = [];
  for (const f of files) {
    let p;
    try { p = JSON.parse(readFileSync(f, 'utf8')); } catch { continue; }
    if (!p || !Array.isArray(p.scenes)) continue;
    games++;
    // A game may have lessons of its own (Stone Temple, 2026-12-20): what must not happen is gaining any by migration.
    const own = (q) => q.scenes.map((s) => `${s.sequences?.length ?? 0}/${s.tutorials?.length ?? 0}`).join(',');
    const before = own(p);
    const migrated = engine.migrate.migrate(structuredClone(p));
    const said_ = validateProject(migrated).filter((m) => /sequence|tutorial/i.test(m));
    if (said_.length) newly.push(`${f}: ${said_[0]}`);
    if (own(migrated) !== before) gained.push(f);
  }
  check(`Q: the project's own games (${games}) have no sequence or tutorial problems`, games > 0 && newly.length === 0, newly.join('\n'));
  check('Q: migrating an old game adds no sequence or tutorial (never silently enabled)', gained.length === 0, gained.join(', '));
} finally {
  await engine.close();
}
console.log(`onboarding-checks.smoke: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
