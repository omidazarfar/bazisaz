// Reproducible, visual-only continuations of the published comparisons. Originals are never written.
// node scripts/vfx/final-games.mjs <playtests checkout> <output folder>
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { showcase } from './showcase.mjs';
const [repo, out] = process.argv.slice(2);
if (!repo || !out) throw Error('usage: final-games.mjs <playtests checkout> <output folder>');
mkdirSync(out, { recursive: true });
const load = name => JSON.parse(readFileSync(resolve(repo, name, 'project.json')));
const save = (name, p) => writeFileSync(resolve(out, `${name}.json`), JSON.stringify(p, null, 2) + '\n');
const original = load('blinkstrike-vfx-designed');
const designed = structuredClone(original);
designed.meta.name = 'BLINKSTRIKE — Designed Final';
const warning = (id, seconds, radius) => ({ id, warning: true, priority: 'critical', color: '#ff5269', about: 'Source warning until the existing attack fires; not a damage area', parts: [{ kind: 'ring', seconds, radius: { from: radius * 1.25, to: radius }, width: { from: 3, to: 7 }, alpha: { from: 0.65, to: 1 }, color: 'main' }] });
designed.effects = designed.effects.filter(e => e.id !== 'telegraph');
designed.effects.push(warning('armWarning', .45, 54), warning('shotWarning', .45, 48), warning('ringWarning', 1, 115), warning('fanWarning', .5, 115));
const arena = designed.scenes.find(s => s.id === 'arena');
arena.rules = arena.rules.filter(r => r.id !== 'vfx-telegraph');
for (const r of arena.rules) {
 for (const sub of [r, ...(r.sub ?? [])]) for (const a of sub.then ?? []) {
  if (a.type !== 'vfx') continue;
  if (a.effect === 'heroStrike') a.place = 'contact';
  if (a.effect === 'telegraph') { a.effect = r.id === 'gunner-fire' ? 'shotWarning' : 'armWarning'; delete a.scale; }
  if (r.id === 'elite-cycle' && a.effect === 'warning') { a.effect = 'ringWarning'; delete a.scale; }
 }
 if (r.id === 'elite-cycle') r.sub.push({ id: 'vfx-final-fan', condition: { name: 'ph', of: 'first', op: '==', value: 3 }, then: [{ type: 'vfx', effect: 'fanWarning', at: 'first', follow: true }] });
}
// Check the complete game after removing exactly the allowed visual-only edits, including empty visual rules.
function gameplay(value) {
 if (Array.isArray(value)) return value.filter(v => !(v && v.type === 'vfx')).map(gameplay).filter(v => !(v && v.when && !v.then?.length && !v.sub?.length && !v.otherwise?.length)).filter(v => !(v && v.condition && !v.when && 'then' in v && !v.then.length));
 if (!value || typeof value !== 'object') return value;
 const result = {};
 for (const [k,v] of Object.entries(value)) {
  if (k === 'effects') continue;
  result[k] = gameplay(v);
 }
 return result;
}
const oldGameplay = gameplay(original), newGameplay = gameplay(designed);
newGameplay.meta.name = oldGameplay.meta.name;
assert.deepEqual(newGameplay, oldGameplay, 'art, audio and all nonvisual game data must match');
save('blinkstrike-vfx-designed-final', designed);
const minimal = load('blinkstrike-vfx-minimal');
minimal.meta.name = 'BLINKSTRIKE — Minimal Final';
save('blinkstrike-vfx-minimal-final', minimal);
const p = showcase();
p.meta.name = 'D Final — Contact and Warning Lab';
p.meta.vfx = 'neon';
const s = p.scenes[0]; p.scenes = [s]; p.startScene = s.id;
s.objects = s.objects.filter(o => !o.id.startsWith('b-') && !o.id.startsWith('l-') && !['next','next-l'].includes(o.id));
s.objects.find(o => o.id === 'title').visual.text = 'CONTACT + WARNING LAB';
s.objects.find(o => o.id === 'title').visual.size = 37;
s.objects.find(o => o.id === 'hint').visual.text = 'Tap to compare; red line = locked lunge';
s.objects.find(o => o.id === 'hint').visual.size = 24;
s.objects.find(o => o.id === 'hero').behaviors = [];
s.rules = [];
const previous = JSON.parse(readFileSync(new URL('../../docs/milestones/evidence/d-final/previous-presets.json', import.meta.url)));
p.effects = Object.entries(previous.presets).map(([id,e]) => ({ id: `previous-${id}`, ...e, warning: false }));
p.effects.push({ id: 'quiet-heavy', preset: 'slashHeavy', parts: [] });
// Quiet alternative copies the primitive profile, excluding shake and particles. Global reduced motion is also available.
p.effects[p.effects.length - 1] = { id: 'quiet-heavy', color: '#bdf3ff', parts: [{ kind: 'slash', seconds: .3, radius: 64, arc: 170, width: { from: 22, to: 0 }, color: 'main', edge: '#ffffff', taper: .14, sweep: false }] };
const cases = [['Old slash','previous-slash'],['Final slash','slash'],['Old heavy','previous-slashHeavy'],['Final heavy','slashHeavy'],['Old warning','previous-warning'],['Final warning','warning'],['Quiet heavy','quiet-heavy'],['Clutter + warning','warning']];
for (const [i,[label,effect]] of cases.entries()) {
 const x = 30 + (i % 2)*345, y = 560 + Math.floor(i/2)*145, id = `b-${i}`;
 s.objects.push({ id, name: label, x, y, width: 315, height: 110, visual: { kind: 'rect', color: '#26304a', radius: 12 }, tags: [], visible: true, behaviors: [], fixed: true }, { id: `l-${i}`, name: label, x: x+157, y:y+40, width:0,height:0, visual:{kind:'text',text:label,size:26,color:'#ffffff',align:'center'},tags:[],visible:true,behaviors:[],fixed:true });
 const actions = [{ type:'vfx', effect, at:{by:'id',id:'dummy'}, from:{by:'id',id:'hero'}, ...(i < 4 || i === 6 ? {place:'contact'} : {}) }];
 if (i===7) actions.unshift(...Array.from({length:100},()=>({type:'vfx',effect:'spark',at:{by:'id',id:'dummy'}})));
 s.rules.push({id:`play-${i}`,when:{type:'tapObject',target:{by:'id',id}},condition:null,then:actions});
}
// The same actual .8 s telegraph/lunge can be watched continuously below the effect target.
s.objects.push({id:'lunger',name:'Locked lunge',x:470,y:450,width:32,height:32,visual:{kind:'rect',color:'#ff5269'},tags:[],visible:true,behaviors:[{type:'attack',targetTag:'target',prepare:.1,telegraph:.8,active:.25,recover:.5,cooldown:1.2,lunge:320,reach:120,indicator:'direction'}]}, {id:'aim',name:'Lunge target',x:600,y:450,width:32,height:32,visual:{kind:'rect',color:'#ffe27a'},tags:['target'],visible:true,behaviors:[]});
save('vfx-showcase-final',p);
console.log('Wrote Designed Final, Minimal Final and focused showcase; nonvisual comparison equality passed.');
