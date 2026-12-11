import { Engine, blankGame } from '/home/user/bazisaz/scripts/gametools.mjs';
const engine = new Engine();
function game(endings) {
  const p = blankGame('R'); p.sound = false; const s = p.scenes[0]; s.sky = 'none';
  s.objects.push({ id: 'hero', name: 'hero', x: 100, y: 100, width: 50, height: 50, visible: true, visual: { kind: 'rect', color: '#fff' }, tags: ['player'], behaviors: [] });
  s.rules.push({ id: 'to-win', when: { type: 'variable', name: 'score', op: '>=', value: 3 }, condition: null, then: [{ type: 'goToScene', scene: 'win' }] });
  s.rules.push({ id: 'to-lost', when: { type: 'variable', name: 'score', op: '<', value: 0 }, condition: null, then: [{ type: 'goToScene', scene: 'lost' }] });
  for (const [id, then] of Object.entries(endings)) p.scenes.push({ id, name: id, width: 720, height: 1280, background: '#000000', music: null, gravity: 0, sky: 'none', objects: [], prefabs: [], rules: [{ id: `${id}-tap`, when: { type: 'tap' }, condition: null, then }] });
  return p;
}
const back = [{ type: 'goToScene', scene: 'level-1' }], self = [{ type: 'restartScene' }];
const cases = { bothReturn: { win: back, lost: back }, lostRestartsItself: { win: back, lost: self }, bothRestartThemselves: { win: self, lost: self } };
const out = {};
for (const [k, e] of Object.entries(cases)) { const g = game(e); const c = await engine.agent('check', g); const r = await engine.agent('designReview', g); out[k] = { problems: c.problems.length, retryFromEveryEnding: r.facts.retryFromEveryEnding, endingRetry: r.facts.endingRetry, noRetryConcern: r.concerns.some((x) => x.id === 'no-retry') }; }
console.log(JSON.stringify(out, null, 1)); await engine.close();
