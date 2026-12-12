// Decision/coverage negatives on an explicit MOCK page. Real-runtime evidence is m3d.smoke only.
import assert from 'node:assert/strict';
import {createContext,runInContext} from 'node:vm';
import {exploreGame} from './exploration.mjs';
import {textHash} from './recording.mjs';
import {config,discrete} from './m3d-fixtures.mjs';
let tests=0;
const check=async(name,fn)=>{await fn();tests++;console.log('PASS '+name);};
function opener(options={}){let opens=0,closes=0;return {counts:()=>({opens,closes}),open:async ({playOptions,viewport})=>{
 opens++;const ordinal=opens;let frame=0;const state=()=>({scene:'s',time:frame/60,rng:{state:7,draws:0},variables:[['score',options.coincidence?0:options.diverge&&ordinal>1?0:2]],text:options.longText?[['story','x'.repeat(10000)]]:[],camera:[0,0],objects:options.ambiguous?[ [1,'mob',0,0,0,0,10,10,0,3,1,[]],[2,'mob',0,0,0,0,10,10,0,8,1,[]] ]:[]});
 const g={rng:{seed:options.seed??playOptions.seed},view:{width:720,height:1280},scene:{id:'s'},entities:[],gameplayState:state,readResources:()=>({}),stepManualFrame:()=>{frame++;if(options.throwStep)throw new Error('injected execution failure');},app:{render:()=>{}}};
 const context=createContext({window:{__game:g,__bazisazReplay:{stateHash:s=>textHash(JSON.stringify(s)),dispatch:()=>{},boundedState:s=>s}},URL,Map,Set});
 const page={url:()=> 'http://127.0.0.1:1234/',evaluate:async(fn,arg)=>{if(typeof fn==='string')return runInContext(fn,context);context.__arg=structuredClone(arg);return structuredClone(runInContext(`(${fn.toString()})(__arg)`,context));},setViewport:async()=>{}};
 return {page,pageErrors:options.pageError?['injected page error']:[],errors:[],requests:[],dispose:async()=>{closes++;if(options.disposeError)throw new Error('injected cleanup failure');}};
 }};}
const run=async(c,options={},extras={})=>{const o=opener(options);const r=await exploreGame({project:discrete(),config:c,playerHash:'a'.repeat(14),openPlayer:o.open,...extras});assert.equal(o.counts().opens,o.counts().closes);return r;};
await check('wrong initialized seed is unsupported',async()=>assert.equal((await run(config(),{seed:99})).summary.status,'unsupported'));
await check('independent final hash divergence prevents solved',async()=>{const r=await run(config(),{diverge:true});assert.equal(r.summary.status,'unverified');assert.equal(r.artifacts.witness.verification.status,'diverged');});
await check('matching heuristic cannot substitute for objective',async()=>{const c=config();c.progress=[{path:'variables.score',target:0,scale:1}];c.budget.candidates=2;const r=await run(c,{coincidence:true});assert.equal(r.summary.status,'exhausted');assert(!r.summary.verifiedWitness);});
await check('execution exception is error and reserved work stays bounded',async()=>{const c=config();const r=await run(c,{throwStep:true,coincidence:true});assert.equal(r.summary.status,'error');assert(r.summary.work.chargedFrames<=c.budget.frames);assert(!r.summary.verifiedWitness);});
await check('page errors prevent success',async()=>assert.equal((await run(config(),{pageError:true})).summary.status,'error'));
await check('incorrect player identity is invalid',async()=>{const c=config();c.identity={player:'f'.repeat(14)};assert.equal((await run(c)).summary.status,'invalid');});
await check('foreign storage identity is invalid',async()=>{const c=config();c.initial.storage={'save:another:score':'10'};assert.equal((await run(c)).summary.status,'invalid');});
await check('cancellation before witness verification cannot report solved',async()=>{const c=config();const o=opener();let n=0;const signal={get aborted(){return ++n>2;}};const r=await exploreGame({project:discrete(),config:c,playerHash:'a'.repeat(14),openPlayer:o.open,signal});assert.equal(r.summary.status,'unverified');assert(!r.summary.verifiedWitness);assert.equal(o.counts().opens,o.counts().closes);});
await check('unsupported external controls are explicit',async()=>{const p=discrete();p.scenes[0].objects[0].behaviors.push({type:'tilt'});const o=opener();const r=await exploreGame({project:p,config:config(),openPlayer:o.open,playerHash:'a'.repeat(14)});assert.equal(r.summary.status,'unsupported');assert.equal(o.counts().opens,0);});
await check('seeded random fuzz input sequence and work repeat (mock)',async()=>{const c=config('fuzz');c.budget.runs=2;c.policies=[{id:'random',kind:'random'}];const a=await run(c,{coincidence:true}),b=await run(c,{coincidence:true});assert.deepEqual(a.artifacts.runs.map(r=>r.actions),b.artifacts.runs.map(r=>r.actions));assert.equal(a.summary.work.frames,b.summary.work.frames);assert(a.artifacts.runs.every(r=>!r.verification?.verified));});
await check('context cleanup failure invalidates successful claim',async()=>{const r=await run(config(),{disposeError:true});assert.equal(r.summary.status,'error');assert(r.summary.work.cleanupErrors>0);assert(!r.summary.verifiedWitness);});
await check('an entirely invalid declared policy is invalid, not completed',async()=>{const c=config('compare');c.actions=[{id:'release',frames:1,inputs:[{frame:0,type:'pointerUp',pointerId:1,x:0,y:0}]}];c.policies=[{id:'bad',kind:'sequence',actions:['release']}];const r=await run(c);assert.equal(r.summary.status,'invalid');assert(r.summary.pathRejections.length>0);});
await check('ambiguous selected object values are unavailable, never first-instance facts',async()=>{const c=config('compare');c.objective.all[0].value=100;c.probes=['object.mob.health'];c.policies=[{id:'one',kind:'sequence',actions:['wait']}];const r=await run(c,{ambiguous:true});const probe=r.artifacts.runs[0].probes[0];assert.equal(probe.available,false,JSON.stringify(probe));assert.equal(probe.value,null);});
await check('long selected text is a bounded explicit preview',async()=>{const c=config('compare');c.objective.all[0].value=100;c.probes=['text.story'];c.policies=[{id:'one',kind:'sequence',actions:['wait']}];const r=await run(c,{longText:true});const probe=r.artifacts.runs[0].probes[0];assert(probe.value.length<=201,`unbounded selected text length ${probe.value.length}`);assert.equal(probe.truncated,true);});
console.log(`${tests}/${tests} M3D negative decisions passed`);
