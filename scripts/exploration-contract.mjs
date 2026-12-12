// M3.D: bounded data contract. No imported text is evaluated as code.
import { checkAssertions, REPLAY_KEYS } from './recording.mjs';
import { normalizeInputs } from './playtest.mjs';
import { validatePointerSchedule } from './playtest-input.mjs';

export const EXPLORATION_FORMAT = 'bazisaz-exploration/1';
export const EXPLORATION_LIMITS = Object.freeze({ requestBytes: 96*1024, resultBytes: 64*1024, artifactBytes: 512*1024, actions: 16, eventsPerAction: 128, events: 4096, depth: 32, beam: 16, candidates: 256, frames: 120000, pathFrames: 3600, wallSeconds: 180, runs: 32, variants: 24, probes: 16, history: 32 });
export class ExplorationError extends Error {
  constructor(path,message,code='exploration.invalid') { super(`${path}: ${message}`); this.code=code; this.path=path; this.suggestion='Read guide exploration; use a bounded declarative request and supported Lab inputs.'; }
}
const bad=(p,m,c)=>{throw new ExplorationError(p,m,c);};
export const fields=(o,keys,p)=>{if(!o||typeof o!=='object'||Array.isArray(o))bad(p,'expected an object'); for(const k of Object.keys(o))if(!keys.includes(k))bad(`${p}.${k}`,'unknown field');};
const integer=(n,a,b,p)=>{if(!Number.isInteger(n)||n<a||n>b)bad(p,`expected integer ${a}..${b}`);return n;};
const finite=(n,a,b,p)=>{if(!Number.isFinite(n)||n<a||n>b)bad(p,`expected finite number ${a}..${b}`);return n;};
function data(root){
  const stack=[[root,0,'$']];let count=0;
  while(stack.length){const [v,d,p]=stack.pop();if(++count>12000||d>12)bad(p,'data exceeds node/depth bound');
    if(v&&typeof v==='object'){if(Array.isArray(v)&&v.length>4096)bad(p,'collection exceeds4096 entries');if(Object.keys(v).length>4096)bad(p,'object exceeds4096 fields');if(Object.getPrototypeOf(v)!==(Array.isArray(v)?Array.prototype:Object.prototype)&&Object.getPrototypeOf(v)!==null)bad(p,'plain JSON only');for(const k of Object.keys(v)){if(['__proto__','prototype','constructor'].includes(k))bad(p,'forbidden key');stack.push([v[k],d+1,`${p}.${k}`]);}}
    else if(typeof v==='number'&&!Number.isFinite(v))bad(p,'non-finite number');else if(typeof v==='string'&&v.length>4096)bad(p,'text too long');else if(v!==null&&!['number','string','boolean'].includes(typeof v))bad(p,'plain JSON only');
  }
  if(Buffer.byteLength(JSON.stringify(root))>EXPLORATION_LIMITS.requestBytes)bad('$','request exceeds 96 KiB');
}
function assertions(a,p,optional=false){if(optional&&a===undefined)return [];try{return checkAssertions(a);}catch(e){bad(p,e.message);}}
const list=(v,max,p,min=0)=>{if(!Array.isArray(v)||v.length<min||v.length>max)bad(p,`expected ${min}..${max} entries`);return v;};
export function validateExploration(input){
 try{
  if(typeof input==='string'){if(Buffer.byteLength(input)>EXPLORATION_LIMITS.requestBytes)bad('$','request exceeds 96 KiB');try{input=JSON.parse(input);}catch{bad('$','invalid JSON');}}
  data(input); fields(input,['format','operation','initial','objective','failure','invariants','actions','progress','probes','budget','policies','strategy','variants','information','identity','prefix','recovery','minimize'],'$');
  if(input.format!==EXPLORATION_FORMAT)bad('$.format',`expected ${EXPLORATION_FORMAT}`);
  if(!['solve','fuzz','timing','compare','recover'].includes(input.operation))bad('$.operation','expected solve, fuzz, timing, compare or recover','exploration.unsupported');
  fields(input.initial,['seed','viewport','fill','reducedMotion','storage'],'$.initial'); const init=input.initial;
  integer(init.seed,0,0xffffffff,'$.initial.seed');fields(init.viewport,['width','height'],'$.initial.viewport');integer(init.viewport.width,64,2048,'$.initial.viewport.width');integer(init.viewport.height,64,2048,'$.initial.viewport.height');
  for(const k of ['fill','reducedMotion'])if(init[k]!==undefined&&typeof init[k]!=='boolean')bad(`$.initial.${k}`,'expected boolean');
  const storage=init.storage??{};fields(storage,Object.keys(storage),'$.initial.storage');if(Object.keys(storage).length>128||Buffer.byteLength(JSON.stringify(storage))>16384)bad('$.initial.storage','too many saved values');for(const v of Object.values(storage))if(typeof v!=='string')bad('$.initial.storage','saved entries must be strings');
  fields(input.objective,['all'],'$.objective');const objective={all:assertions(input.objective.all,'$.objective.all')};
  const failure=assertions(input.failure,'$.failure',true), invariants=assertions(input.invariants,'$.invariants',true);
  list(input.actions,16,'$.actions',1);const ids=new Set();
  const actions=input.actions.map((a,i)=>{const p=`$.actions[${i}]`;fields(a,['id','frames','inputs'],p);if(typeof a.id!=='string'||!/^[a-zA-Z0-9_-]{1,40}$/.test(a.id)||ids.has(a.id))bad(`${p}.id`,'unique short action id required');ids.add(a.id);integer(a.frames,1,360,`${p}.frames`);list(a.inputs??[],32,`${p}.inputs`);
   let events;try{events=normalizeInputs(a.inputs??[],0,{width:50000,height:50000}).sort((a,b)=>a.frame-b.frame);}catch(e){bad(`${p}.inputs`,e.message,/Unsupported|input.type/.test(e.message)?'exploration.unsupported':undefined);}
   if(events.length>128||events.some(e=>e.frame>=a.frames))bad(`${p}.inputs`,'at most 128 expanded events; all events including release must precede action.frames');
   for(const e of events){if(e.pointerId!==undefined)integer(e.pointerId,1,10,`${p}.inputs.pointerId`);if(e.space!==undefined&&e.space!=='view')bad(`${p}.inputs.space`,'v1 exploration supports view coordinates only','exploration.unsupported');if(e.x!==undefined){finite(e.x,0,50000,`${p}.inputs.x`);finite(e.y,0,50000,`${p}.inputs.y`);}}
   return {id:a.id,frames:a.frames,events};});
  const b=input.budget??{};fields(b,['candidates','frames','depth','beam','pathFrames','wallSeconds','runs'],'$.budget');
  const defaults={candidates:32,frames:12000,depth:8,beam:4,pathFrames:1200,wallSeconds:60,runs:4};const maxima={candidates:256,frames:120000,depth:32,beam:16,pathFrames:3600,wallSeconds:180,runs:32}; const budget={};
  for(const k of Object.keys(defaults))budget[k]=integer(b[k]??defaults[k],1,maxima[k],`$.budget.${k}`);
  const progress=(input.progress??[]).map((h,i)=>{fields(h,['path','target','scale','weight'],`$.progress[${i}]`);assertions([{path:h.path,op:'exists'}],'$.progress.path');return {path:h.path,target:finite(h.target,-1e9,1e9,'$.progress.target'),scale:finite(h.scale,0.000001,1e9,'$.progress.scale'),weight:finite(h.weight??1,-100,100,'$.progress.weight')};});if(progress.length>8)bad('$.progress','at most 8 heuristics');
  const probes=list(input.probes??[],16,'$.probes').map(path=>{assertions([{path,op:'exists'}],'$.probes');return path;});
  const strategy=(s,p)=>list(s,budget.depth,p).map((id,i)=>{if(!ids.has(id))bad(`${p}[${i}]`,'unknown action id');return id;});
  const policies=list(input.policies??[{id:'random',kind:'random'}],8,'$.policies',1).map((p,i)=>{fields(p,['id','kind','actions'],`$.policies[${i}]`);if(typeof p.id!=='string'||!/^[a-zA-Z0-9_-]{1,40}$/.test(p.id))bad('$.policies.id','short id required');if(!['random','cycle','inactive','sequence','guided'].includes(p.kind))bad('$.policies.kind','supported policies: random, cycle, inactive, sequence, guided','exploration.unsupported');if(p.kind==='sequence'&&!p.actions)bad('$.policies.actions','sequence requires actions');return {...p,actions:p.actions?strategy(p.actions,'$.policies.actions'):undefined};});
  if(new Set(policies.map(p=>p.id)).size!==policies.length)bad('$.policies.id','duplicate policy id');
  const variants=list(input.variants??[],24,'$.variants').map((v,i)=>{fields(v,['actionIndex','offset','duration','dx','dy','omit'],`$.variants[${i}]`);integer(v.actionIndex,0,budget.depth-1,'$.variants.actionIndex');if(v.offset!==undefined)integer(v.offset,-120,120,'$.variants.offset');if(v.duration!==undefined)integer(v.duration,-120,120,'$.variants.duration');for(const k of ['dx','dy'])if(v[k]!==undefined)finite(v[k],-200,200,`$.variants.${k}`);if(v.omit!==undefined&&typeof v.omit!=='boolean')bad('$.variants.omit','boolean required');return v;});
  if(input.operation==='timing'&&(!input.strategy||!variants.length))bad('$.strategy','timing needs a strategy and variants');
  if(input.operation==='timing')for(const [i,v] of variants.entries())if(v.actionIndex>=input.strategy.length)bad(`$.variants[${i}].actionIndex`,'must refer to an existing strategy action');
  if(input.information!==undefined&&!['diagnostic','player-observable','author-hints'].includes(input.information))bad('$.information','expected diagnostic, player-observable or author-hints');
  if(input.identity){fields(input.identity,['project','player'],'$.identity');for(const k of Object.keys(input.identity))if(typeof input.identity[k]!=='string'||!(/^[a-f0-9]{64}$/.test(input.identity[k])||k==='player'&&/^[a-f0-9]{14}$/.test(input.identity[k])))bad(`$.identity.${k}`,'expected project SHA256 or player cyrb53');}
  if(input.minimize!==undefined)integer(input.minimize,0,16,'$.minimize');
  const prefix=input.prefix?strategy(input.prefix,'$.prefix'):[];
  const recovery=(input.recovery??[]).map(s=>strategy(s,'$.recovery'));if(recovery.length>8)bad('$.recovery','at most 8 recovery strategies');
  return {ok:true,request:{format:input.format,operation:input.operation,initial:{seed:init.seed,viewport:init.viewport,storage,fill:init.fill??false,reducedMotion:init.reducedMotion??false},objective,failure,invariants,actions,progress,probes,budget,policies,strategy:input.strategy?strategy(input.strategy,'$.strategy'):null,variants,information:input.information??'diagnostic',identity:input.identity??null,prefix,recovery,minimize:input.minimize??0}};
 }catch(e){return {ok:false,status:e.code==='exploration.unsupported'?'unsupported':'invalid',errors:[{code:e.code??'exploration.invalid',path:e.path??'$',message:e.message,suggestion:e.suggestion??'Use the exploration reference.'}]};}
}
/** Finite explicit sequences; no matching projected-state hashes are merged. */
export function compileStrategy(request,ids,{variant=null}={}){
 if(variant&&(!Number.isInteger(variant.actionIndex)||variant.actionIndex<0||variant.actionIndex>=ids.length))throw new ExplorationError('$.variants.actionIndex','must refer to an existing strategy action');
 if(ids.length>request.budget.depth)throw new ExplorationError('$.strategy','combined strategy exceeds depth budget','exploration.path-budget');
 const inputs=[],ranges=[];let frame=0;const actions=new Map(request.actions.map(a=>[a.id,a]));
 ids.forEach((id,index)=>{const a=actions.get(id);if(!a)throw new ExplorationError('$.strategy','unknown action');const v=variant?.actionIndex===index?variant:null;const start=frame+(v?.offset??0),length=a.frames+(v?.duration??0);if(start<0||length<1)throw new ExplorationError('$.variants','negative start or nonpositive duration');
  const events=v?.omit?[]:a.events.map(e=>{const out={...e,frame:start+e.frame};if(v?.duration&&['keyUp','pointerUp','pointerCancel'].includes(e.type))out.frame+=v.duration;if(out.x!==undefined){out.x+=v?.dx??0;out.y+=v?.dy??0;}if(out.frame<start||out.frame>=start+length||out.x<0||out.x>50000||out.y<0||out.y>50000)throw new ExplorationError('$.variants','event outside action/coordinate bounds');return out;});
  inputs.push(...events);ranges.push({id,start,end:start+length});frame=start+length;
 });
 if(frame>request.budget.pathFrames||inputs.length>4096)throw new ExplorationError('$.strategy','path frame/event budget exceeded','exploration.path-budget');
 if(inputs.some(e=>e.frame>=frame))throw new ExplorationError('$.variants','perturbation leaves events beyond final boundary');
 inputs.sort((a,b)=>a.frame-b.frame);validatePointerSchedule(inputs,[]);return {ids:[...ids],inputs,ranges,frames:frame};
}
export function seeded(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
