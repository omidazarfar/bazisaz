// M4.B-Final+: the automatic quality standard. Browser-free, deterministic, run by `check` so nobody has to ask for it.
// Each item cites where the standard comes from (docs/agents/quality-standard.md has the full list and licences).
const FEEDBACK = new Set(['burst', 'flash', 'shake', 'floatText', 'playSound', 'zoomPunch', 'playEffect', 'effect', 'vfx', 'hitstop', 'slowMotion']);
const HITLIKE = /hit|hurt|damage|kill|die|death|destroy|explode|lose|win|collect|coin|pickup/i;
const walk = (x, f) => { if (Array.isArray(x)) x.forEach((y) => walk(y, f)); else if (x && typeof x === 'object') { f(x); Object.values(x).forEach((y) => walk(y, f)); } };

export function standardAudit(project, cast) {
  const items = [];
  const add = (id, source, ok, fix, detail) => items.push({ id, source, ok, fix, detail });
  const scenes = project.scenes ?? [], W = project.meta?.width || 720;
  const k = 390 / W; // design units to CSS px on a typical phone
  const objects = scenes.flatMap((s) => [...(s.objects ?? []), ...(s.prefabs ?? [])].map((o) => ({ ...o, scene: s.id })));

  // S1 game feel: every rule that reacts to a hit, a kill or a pickup gives at least two kinds of feedback (tiers, game-feel skill)
  const weak = [];
  for (const s of scenes) for (const r of s.rules ?? []) {
    const then = JSON.stringify(r.then ?? []);
    const types = new Set(); walk(r.then, (o) => { if (typeof o.type === 'string' && FEEDBACK.has(o.type)) types.add(o.type); });
    const touching = r.when?.type === 'touch' || /collision|damage|destroy/i.test(JSON.stringify(r.when ?? ''));
    if (touching && /destroy|setVariable/.test(then) && types.size < 2) weak.push(`${s.id}:${r.id}`);
  }
  add('feedback', 'game-feel: medium events need 2-3 channels (shake, flash, particles, sound)', weak.length === 0, 'give each hit/kill/pickup rule a burst or flash plus a sound or shake (apply_vfx_style / effect profiles do this in one call)', weak.slice(0, 5).join(', '));

  // S2 touch targets: buttons at least 44 CSS px on a 390 px wide phone
  const small = objects.filter((o) => (o.tags ?? []).some((t) => /^btn-/.test(t)) && o.visual?.kind !== 'text' && (o.width * k < 44 || o.height * k < 44));
  add('touch-target', 'game-ui-ux / platform touch guidance: controls >= 44 px', small.length === 0, 'make buttons at least ' + Math.ceil(44 / k) + ' design units high and wide', small.slice(0, 12).map((o) => o.id).join(', ') + (small.length > 12 ? ` and ${small.length - 12} more` : ''));

  // S3 readable text: at least 12 CSS px
  const tiny = objects.filter((o) => o.visual?.kind === 'text' && o.visual.size * k < 12);
  add('text-size', 'game-ui-ux: accessibility minimums for text', tiny.length === 0, 'raise text size to at least ' + Math.ceil(12 / k), tiny.slice(0, 12).map((o) => o.id).join(', ') + (tiny.length > 12 ? ` and ${tiny.length - 12} more` : ''));

  // S4 enemy variety: shooters/survival games need at least three kinds that behave differently
  const enemies = (cast?.entries ?? []).filter((e) => e.role === 'enemy' && e.identity !== 'lookalike');
  const kinds = new Set(enemies.map((e) => e.identity));
  if (enemies.length) add('variety', 'game design: threats that ask for different answers (>= 3 kinds)', kinds.size >= 3, `only ${kinds.size} enemy kind(s): add enemies that move or attack differently (swarmer, brute, spitter)`, [...kinds].join(', '));

  // S5 choices: an upgrade/choice moment with >= 3 options (cards)
  const cards = (cast?.entries ?? []).filter((e) => e.role === 'card');
  const hasLoop = enemies.length > 0;
  if (hasLoop) add('choice', 'game design: meaningful decisions during play (upgrade picks with a trade-off)', cards.length >= 3, 'add a pick-one-of-three moment between waves, each option with a price', `${cards.length} cards`);

  // S6 one art style: gameplay pictures come from one kit or one pixel scale
  const assets = Object.values(project.assets ?? {}).filter((a) => a.type === 'image');
  const scales = new Set(assets.map((a) => (a.pixel ? 'pixel' : 'smooth')));
  add('one-style', 'create-game-assets: keep palette, view, scale and line weight invariant across a set', scales.size <= 1, 'mix of pixel and smooth pictures: use one kit (dress --kit <id>)', [...scales].join(' + '));

  // S7 retry: a lose/win screen has a one-tap way back in
  const end = scenes.filter((s) => /over|lose|win|end/i.test(`${s.id} ${s.name}`));
  const retry = end.every((s) => (s.rules ?? []).some((r) => r.when?.type === 'tapObject' || r.when?.type === 'tap'));
  if (end.length) add('retry', 'game-loop: restart in one action', retry, 'give every end screen a button that restarts', '');

  // S8 stakes: the player can lose (a lose scene is reachable) or races a clock; S9 progression: challenge changes over time
  const targets = new Set(); walk(scenes.map((x) => x.rules), (o) => { if (o.type === 'goToScene' && o.scene) targets.add(o.scene); });
  // A lose screen over the play scene (openScreen "lose", with RETRY: gap 10 of the Shrine Guard trial) counts too.
  walk(scenes.map((x) => x.rules), (o) => { if (o.type === 'openScreen' && /over|lose|fail|dead|defeat/i.test(String(o.screen ?? ''))) targets.add('screen:' + o.screen); });
  const loseScene = scenes.some((x) => /over|lose|fail|dead/i.test(`${x.id} ${x.name}`) && targets.has(x.id)) || [...targets].some((t) => t.startsWith('screen:'));
  // A puzzle with undo (gap 8 of the Stone Temple trial): its failure is getting stuck, its retry is undo and restart.
  let undoes = false; walk(scenes.map((x) => x.rules), (o) => { if (o.type === 'undo') undoes = true; });
  add('stakes', 'game design: a goal, a way to fail and a reason to retry', loseScene || undoes, 'add a way to lose (hp, timer or hazard) that leads to a Game over scene or screen (openScreen "lose") with Retry, or, for a puzzle, undo and restart (actions remember/undo)', undoes && !loseScene ? 'a puzzle: getting stuck, with undo' : '');
  const playScenes = scenes.filter((x) => (x.objects ?? []).some((o) => (o.behaviors ?? []).some((b) => ['steer', 'walker', 'body'].includes(b.type))));
  // Levels as data in one scene count too: a value naming the level (lv, level, room, stage…) that rules change.
  const levelValue = (project.variables ?? []).map((v) => v.name).filter((n) => /^(lv|lvl|level|room|stage|wave|round|puzzle|board)s?$/i.test(n));
  let levelSet = false; walk(scenes.map((x) => x.rules), (o) => { if (o.type === 'setVariable' && levelValue.includes(o.name)) levelSet = true; });
  const varies = playScenes.length >= 2 || levelSet || JSON.stringify(scenes.map((x) => x.rules)).match(/wave|level|difficulty/i);
  add('progression', 'game design: challenge changes (waves, levels, new threats) so the second minute differs from the first', Boolean(varies), 'add waves or levels that introduce one new idea each', '');

  const failed = items.filter((i) => !i.ok);
  return { items, met: items.length - failed.length, total: items.length, failed };
}
