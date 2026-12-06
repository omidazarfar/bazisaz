// Usage: npm run build && node docs/milestones/demos/verify-spark-courier.mjs <project.json | exported index.html> [--out file.json] [--shots dir]
//        [--read <seconds>]   a slow reader (C final 2, §4): at each new lesson step, no input at all for that long, then
//                             go on; records lives, the nearest drone, the game clock and the step's state meanwhile.
//                             With a project file the real 3 lives are kept in this mode (a loss ends the run).
//        [--skip]             a player who skips: Skip at the first lesson card, then plays on (C final 2).
// A lesson read with the game still (C final 2) is passed with its Continue button, as a player would.
// Plays Spark Courier in the real player on a manual clock with a simple bot: the title, the tutorial (B) or the hint
// (A), every spark, the door's sequence, and the boss's entrance and fight. Lives are raised (project only) so a slow
// bot cannot lose. Reports what the onboarding observation (C6) said at each tutorial step, how each sequence and the
// tutorial ended, and page errors. (The lab's 128-observation budget is too small for a whole play, hence the page.)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const { launch, openPage, root } = await import(new URL('../../../scripts/lib.mjs', import.meta.url));
const args = process.argv.slice(2);
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
const exported = args[0].endsWith('.html');
let p = null;
const readFor = args.includes('--read') ? Number(args[args.indexOf('--read') + 1]) : 0;
const skipper = args.includes('--skip');
let skipped = false;
let lastLives = null;
if (!exported) {
  p = JSON.parse(readFileSync(args[0], 'utf8'));
  if (!readFor && !skipper) p.variables.find((v) => v.name === 'lives').initial = 99;
}
const url = exported ? pathToFileURL(resolve(args[0])).href : pathToFileURL(resolve(root, 'dist/index.html')).href;
const browser = await launch();
const ctx = await browser.createBrowserContext();
const { page, errors } = await openPage(ctx, url, { ...(p ? { project: p } : {}), manual: true, freshStorage: true, viewport: { width: 360, height: 640 } });
const requests = [];
page.on('request', (r) => requests.push(r.url()));
await page.waitForFunction(() => window.__game, { timeout: 120000 });
let frame = 0;
const run = async (frames) => {
  await page.evaluate((n) => { for (let i = 0; i < n; i++) window.__game.stepManualFrame(1 / 60); }, frames);
  frame += frames;
};
const tap = (x, y) => page.evaluate(({ x, y }) => window.__game.tap(x, y), { x, y });
const key = (code, down) => page.evaluate(({ code, down }) => document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true })), { code, down });
const look = () => page.evaluate(() => {
  const g = window.__game;
  const s = g.getState();
  const goal = g.entities.find((e) => e.alive && e.def.id === 'goal-text');
  return { scene: s.scene, variables: s.variables, onboarding: g.readOnboarding(), goal: goal ? goal.view.text ?? goal.view.children?.find?.((c) => c.text)?.text ?? null : null, entities: s.entities.filter((e) => ['player', 'dummy', 'core', 'exit'].includes(e.id) || e.tags.includes('spark') || e.tags.includes('drone')).map((e) => ({ id: e.id, tags: e.tags, x: e.x, y: e.y, width: e.width, height: e.height })) };
});
const centre = (e) => ({ x: e.x + e.width / 2, y: e.y + e.height / 2 });
const held = new Set();
const steer = async (want) => {
  for (const code of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
    if (want.has(code) && !held.has(code)) { await key(code, true); held.add(code); }
    if (!want.has(code) && held.has(code)) { await key(code, false); held.delete(code); }
  }
};
const toward = (from, to) => {
  const want = new Set();
  const dx = to.x - from.x, dy = to.y - from.y;
  if (Math.abs(dx) > 14) want.add(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
  if (Math.abs(dy) > 14) want.add(dy > 0 ? 'ArrowDown' : 'ArrowUp');
  return want;
};
const shots = args.includes('--shots') ? resolve(args[args.indexOf('--shots') + 1]) : null;
if (shots) mkdirSync(shots, { recursive: true });
const report = { build: args[0], tutorialSteps: [], tutorialEnded: null, tutorialsEnded: [], goals: [], gateOwners: [], sequencesEnded: [], scenes: [], zaps: 0, pulses: 0, coreBeaten: false };

await run(40);
await tap(360, 700);
for (let k = 0; k < 4000; k++) {
  const o = await look();
  if (report.scenes.at(-1) !== o.scene) report.scenes.push(o.scene);
  if (o.scene === 'start' && report.scenes.includes('core')) break;
  const ob = o.onboarding;
  const t = ob?.tutorial;
  if (t && (report.tutorialSteps.at(-1)?.stepId !== t.stepId || report.tutorialSteps.at(-1)?.tutorial !== t.id)) {
    // One frame later the card has been placed: read where the words went.
    await run(2);
    const t2 = (await page.evaluate(() => window.__game.readOnboarding()?.tutorial)) ?? t;
    const pl = t2.placement;
    report.tutorialSteps.push({ tutorial: t.id, stepId: t.stepId, scene: o.scene, startedBy: t2.startedBy ?? null, at: +(frame / 60).toFixed(2), text: t.text, why: t2.why ?? null, style: t2.style ?? null, waitingFor: t.waitingFor, completion: t.completion, target: t.target, blocks: t.blocks, skippable: t.skippable, placement: pl ? { mode: pl.mode, side: pl.side, distance: pl.distance, covers: pl.covers, fallback: pl.fallback } : null, overlayObjects: ob.counts.overlayObjects });
    if (readFor > 0 && t2.style !== 'hint') {
      // The slow reader: nothing pressed, nothing tapped, for `readFor` seconds; one look a second.
      await steer(new Set());
      const r = { tutorial: t.id, stepId: t.stepId, scene: o.scene, readFor, livesBefore: o.variables.lives, samples: [] };
      const gameT0 = await page.evaluate(() => window.__game.time);
      for (let s = 0; s < readFor; s++) {
        await run(60);
        const q = await look();
        const pl = q.entities.find((e) => e.id === 'player');
        const ds = q.entities.filter((e) => e.tags.includes('drone'));
        const near = pl && ds.length ? Math.round(Math.min(...ds.map((d) => Math.hypot(centre(d).x - centre(pl).x, centre(d).y - centre(pl).y)))) : null;
        const tq = q.onboarding?.tutorial;
        r.samples.push({ s: s + 1, scene: q.scene, lives: q.variables.lives, drones: ds.length, nearestDrone: near, step: tq?.stepId ?? null, phase: tq?.phase ?? null, frozen: q.onboarding?.frozen ?? null, blocks: tq?.blocks ?? [], skip: tq?.skipButton ?? null, cont: tq?.continueButton ?? null });
        if (q.scene !== o.scene || (tq?.stepId !== t.stepId)) break;
      }
      r.gameSecondsPassed = +((await page.evaluate(() => window.__game.time)) - gameT0).toFixed(2);
      r.livesAfter = r.samples.at(-1)?.lives;
      r.lostWhileReading = r.samples.some((x) => x.lives < r.livesBefore) || r.samples.some((x) => x.scene !== o.scene);
      (report.reading ??= []).push(r);
      if (r.samples.at(-1)?.scene !== o.scene && r.samples.at(-1)?.scene === 'start') { report.lostDuringTutorial = r; break; }
    }
    if (shots) {
      // After the card's entrance (0.28 s) so the picture shows it as a player reads it. Only with --shots: the bot does
      // not act during these frames, so a run with pictures is a few frames different from
      // the check run and is not the check.
      await run(20);
      // ...and the drones may hit the bot meanwhile: lives go back to 3 so the pictures run still reaches the Core.
      await page.evaluate(() => { const g = window.__game; if (g.variables.get('lives') < 3) g.variables.set('lives', 3); g.app.render(); });
      await page.screenshot({ path: resolve(shots, `${String(report.tutorialSteps.length).padStart(2, '0')}-${t.id}-${t.stepId}.png`) });
    }
  }
  if (o.variables && report.goals.at(-1) !== o.goal && o.goal) report.goals.push(o.goal);
  // When the practice drone went (a step with ifGone "next" is passed by if it is already gone when its turn comes).
  if (o.scene === 'yard' && report.dummyGone === undefined && !o.entities.some((e) => e.id === 'dummy')) report.dummyGone = { at: +(frame / 60).toFixed(2), step: t?.stepId ?? null, phase: t?.phase ?? null, sparks: o.variables.sparks };
  // Every life lost, and what was going on then (a lesson read, a sequence holding the player, plain play).
  if (typeof o.variables?.lives === 'number' && lastLives !== null && o.variables.lives < lastLives && o.scene !== 'start') (report.livesLost ??= []).push({ at: +(frame / 60).toFixed(2), scene: o.scene, lives: o.variables.lives, step: t?.stepId ?? null, phase: t?.phase ?? null, sequences: (ob?.sequences ?? []).map((q) => q.id), blocked: (ob?.inputBlocked ?? []).map((d) => d.owner) });
  if (typeof o.variables?.lives === 'number') lastLives = o.variables.lives;
  for (const e of ob?.ended?.tutorials ?? []) if (!report.tutorialsEnded.some((x) => x.id === e.id && x.at === e.at)) report.tutorialsEnded.push({ ...e, scene: o.scene });
  for (const d of ob?.inputBlocked ?? []) if (!report.gateOwners.includes(d.owner)) report.gateOwners.push(d.owner);
  for (const e of ob?.ended?.sequences ?? []) if (!report.sequencesEnded.some((x) => x.id === e.id)) report.sequencesEnded.push({ id: e.id, how: e.how, reason: e.reason, scene: o.scene, at: +(frame / 60).toFixed(2) });
  for (const e of ob?.ended?.tutorials ?? []) report.tutorialEnded ??= { ...e, seenAt: +(frame / 60).toFixed(2) };
  const v = o.variables;
  const find = (id) => o.entities.find((e) => e.id === id);
  const player = find('player');
  let want = new Set();
  if (skipper && !skipped && t && t.style !== 'hint' && t.skipButton) {
    // The skipping player: Skip, where the card shows it, as soon as it answers.
    await steer(new Set());
    await run(20);
    const b = (await page.evaluate(() => window.__game.readOnboarding()?.tutorial?.skipButton)) ?? t.skipButton;
    await tap(b.x + b.width / 2, b.y + b.height / 2);
    await run(2);
    skipped = true;
    report.skippedAt = { tutorial: t.id, stepId: t.stepId, at: +(frame / 60).toFixed(2), button: b };
    continue;
  }
  if (t?.waitingFor === 'continue' && t.continueButton) {
    await steer(new Set());
    await run(20);
    const b = (await page.evaluate(() => window.__game.readOnboarding()?.tutorial?.continueButton)) ?? t.continueButton;
    await tap(b.x + b.width / 2, b.y + b.height / 2);
    report.continues = (report.continues ?? 0) + 1;
    await run(4);
    continue;
  }
  if (t?.waitingFor === 'tap to continue') {
    await steer(want);
    await run(30);
    await tap(360, 700);
    await run(6);
    continue;
  }
  if (t?.stepId === 'zap' && find('dummy')) { await steer(want); const c = centre(find('dummy')); await tap(c.x, c.y); await run(12); continue; }
  if (t?.stepId === 'pulse') { await steer(want); await tap(605, 1185); report.pulses++; await run(12); continue; }
  const drones = o.entities.filter((e) => e.tags.includes('drone'));
  if (player && drones.length && !(t && ['move', 'collect'].includes(t.stepId))) {
    const pc = centre(player);
    const near = drones.map((d) => ({ d, dist: Math.hypot(centre(d).x - pc.x, centre(d).y - pc.y) })).sort((a, b) => a.dist - b.dist)[0];
    if (v.charge >= 3 && drones.length >= 3) { await tap(605, 1185); report.pulses++; await run(4); continue; }
    // Zap the nearest close drone, and keep moving in the same moment.
    if (near.dist < 280) { const c = centre(near.d); await tap(c.x, c.y); report.zaps++; }
  }
  if (o.scene === 'yard' && player) {
    const pc = centre(player);
    const sparks = o.entities.filter((e) => e.tags.includes('spark'));
    // A player following the tutorial goes where it points (the ringed spark).
    if (t?.stepId === 'move' && find('spark1')) want = toward(pc, centre(find('spark1')));
    else if (sparks.length) want = toward(pc, centre(sparks.map((e) => ({ e, d: Math.hypot(centre(e).x - pc.x, centre(e).y - pc.y) })).sort((a, b) => a.d - b.d)[0].e));
    else if (v.open === 1) want = toward(pc, centre(find('exit')));
  }
  if (o.scene === 'core') {
    const core = find('core');
    if (v.fight === 1 && core) { await steer(new Set()); const c = centre(core); await tap(c.x, c.y); await run(10); if (v.corehp <= 1) report.coreBeaten = true; continue; }
  }
  await steer(want);
  await run(6);
}
await steer(new Set());
const last = await look();
report.frames = frame;
report.seconds = +(frame / 60).toFixed(1);
report.lastScene = last.scene;
report.best = last.variables.best;
report.livesAtEnd = last.variables.lives;
report.pageErrors = errors;
// After the play: every gate let go, nothing left running, and the requests the page made (no outside requests).
const after = await page.evaluate(() => ({ gates: window.__game.readOnboarding()?.inputBlocked?.length ?? 0, sequences: window.__game.readOnboarding()?.sequences?.length ?? 0, pointers: window.__game.pointers.size }));
report.afterPlay = after;
report.outsideRequests = requests.filter((u) => !u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:') && !u.startsWith('http://127.0.0.1') && !u.startsWith('http://localhost'));
await browser.close();
console.log(JSON.stringify(report, null, 1));
if (out) writeFileSync(out, JSON.stringify(report, null, 1) + '\n');
process.exit(0);
