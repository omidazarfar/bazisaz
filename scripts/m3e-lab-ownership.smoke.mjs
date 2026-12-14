// Deterministic mocked page barriers against the real PlaytestLab implementation, not browser timing.
import assert from 'node:assert/strict';import {PlaytestLab} from './playtest.mjs';import {discrete} from './m3d-fixtures.mjs';
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
let barrier,preflights=0;
const page={isClosed:()=>false,evaluate:async(fn,args)=>{if(String(fn).includes('getDebug().paused')&&args===undefined){preflights++;if(barrier)await barrier.promise;return false;}return {seed:7,deterministic:true,held:[],pointers:[]};}};
const lab=new PlaytestLab(async()=>({page,errors:[],dispose:async()=>{}}),async()=>({}));const start=await lab.start(discrete(),{seed:7});
barrier=deferred();const first=lab.advance({session:start.session,frames:0});let secondRejected=false;const second=lab.advance({session:start.session,frames:0}).catch(()=>{secondRejected=true;});await Promise.resolve();const admitted=preflights;barrier.resolve();await Promise.all([first,second]);console.log(JSON.stringify({mockOnly:true,preflights:admitted,secondRejected}));assert.equal(admitted,1,'only the owning advance may reach asynchronous preflight');assert(secondRejected);
await lab.close({session:start.session});console.log('PASS exclusive advance admission');

async function fixture(){let hook=null,openBarrier=null,opens=0,closes=0;const lab=new PlaytestLab(async()=>{opens++;if(openBarrier)await openBarrier.promise;let closed=false;const close=async()=>{if(!closed){closed=true;closes++;}};return {errors:[],dispose:close,page:{isClosed:()=>closed,close,evaluate:async(fn,args)=>{if(hook){const out=hook(fn,args);if(out!==undefined)return await out;}if(args===undefined&&String(fn).includes('getDebug().paused'))return false;return {seed:7,deterministic:true,held:[],pointers:[]};}}};},async()=>({}));const start=await lab.start(discrete(),{seed:7});return {lab,id:start.session,hook:f=>{hook=f;},opening:b=>{openBarrier=b;},counts:()=>({opens,closes})};}
const rejectBusy=async f=>assert.rejects(f,/running|advancing/i);
{
 const f=await fixture(),b=deferred();f.hook((fn,args)=>args===undefined&&String(fn).includes('getDebug().paused')?b.promise:undefined);
 const owner=f.lab.advance({session:f.id,frames:0});
 await rejectBusy(f.lab.advance({session:f.id,frames:0}));await rejectBusy(f.lab.observe({session:f.id,mode:'state'}));await rejectBusy(f.lab.qualityAttribution({session:f.id,targets:['button'],frame:0,run:0}));await rejectBusy(f.lab.control({session:f.id,paused:true}));await rejectBusy(f.lab.restart({session:f.id}));
 assert.equal(f.lab.qualityComparisonContext({session:f.id,target:'button',scene:'s',frame:0,run:0}).available,false);
 await assert.rejects(f.lab.close({session:f.id}),/cancel_playtest/);b.resolve(false);await owner;assert.equal(f.lab.active.busy,false);await f.lab.close({session:f.id});
}
{
 const f=await fixture();await assert.rejects(f.lab.advance({session:f.id,frames:-1}));assert.equal(f.lab.active.busy,false);
 f.hook(()=>{throw Error('preflight-failed');});await assert.rejects(f.lab.advance({session:f.id,frames:0}),/preflight-failed/);assert.equal(f.lab.active.busy,false);
 f.hook(null);await f.lab.control({session:f.id,paused:true,step:true});assert.equal(f.lab.active.frame,1);assert.equal(f.lab.active.busy,false);
 await assert.rejects(f.lab.observe({session:f.id,mode:'invalid'}));assert.equal(f.lab.active.busy,false);await assert.rejects(f.lab.control({session:f.id,paused:'bad'}));assert.equal(f.lab.active.busy,false);await f.lab.close({session:f.id});
}
{
 const f=await fixture(),b=deferred();f.hook((fn,args)=>args===undefined&&String(fn).includes('getDebug().paused')?b.promise:undefined);
 const owner=f.lab.advance({session:f.id,frames:1});const outcome=owner.then(()=>false,()=>true);let finished=false;const cancel=f.lab.close({session:f.id,cancel:true}).then(r=>{finished=true;return r;});await Promise.resolve();assert.equal(finished,false);assert(f.lab.active);
 b.resolve(false);assert(await outcome);await cancel;assert.equal(f.lab.active,null);assert.deepEqual(f.counts(),{opens:1,closes:1});
}
{
 const f=await fixture(),b=deferred();f.hook((fn,args)=>args?.codes?b.promise:undefined);const restart=f.lab.restart({session:f.id});const outcome=restart.then(()=>false,()=>true);
 await rejectBusy(f.lab.advance({session:f.id,frames:0}));await rejectBusy(f.lab.restart({session:f.id}));const cancel=f.lab.close({session:f.id,cancel:true});b.resolve();assert(await outcome);await cancel;assert.deepEqual(f.counts(),{opens:1,closes:1});assert.equal(f.lab.active,null);
}
{
 const f=await fixture(),b=deferred();f.opening(b);const restart=f.lab.restart({session:f.id});const outcome=restart.then(()=>false,()=>true);
 for(let i=0;i<8;i++)await Promise.resolve();assert.equal(f.counts().opens,2);const cancel=f.lab.close({session:f.id,cancel:true});b.resolve();assert(await outcome);await cancel;assert.deepEqual(f.counts(),{opens:2,closes:2});assert.equal(f.lab.active,null);
}
{
 const f=await fixture();f.hook((fn,args)=>args?.n?Promise.reject(Error('chunk-failed')):undefined);await assert.rejects(f.lab.advance({session:f.id,frames:1}),/chunk-failed/);assert.equal(f.lab.active.busy,false);assert(f.lab.active.interruptedChunk);assert.equal(f.lab.qualityComparisonContext({session:f.id,target:'button',scene:'s',frame:0,run:0}).available,false);assert.equal((await f.lab.qualityAttribution({session:f.id,targets:['button'],frame:0,run:0})).status,'unavailable');await f.lab.close({session:f.id,cancel:true});
}
console.log('PASS deterministic barriers: advance/control/restart exclusivity, step without nested lock, validation/error release, pending cancellation and late-context cleanup');

{
 const b=deferred();let opens=0;const l=new PlaytestLab(async()=>{opens++;throw Error('must not open after cancelled initialization');},()=>b.promise);
 const start=l.start(discrete(),{seed:7});const outcome=start.then(()=>false,()=>true);assert(l.active.busy);const cancel=l.close({session:l.active.id,cancel:true});b.resolve({});assert(await outcome);await cancel;assert.equal(opens,0);assert.equal(l.active,null);
}
console.log('PASS cancellation drains startup preflight without opening a context');
{
 const f=await fixture(),b=deferred();f.hook((fn,args)=>Array.isArray(args)?b.promise:undefined);
 const owner=f.lab.qualityAttribution({session:f.id,targets:['button'],frame:0,run:0});await rejectBusy(f.lab.advance({session:f.id,frames:0}));assert.equal(f.lab.qualityComparisonContext({session:f.id,target:'button',scene:'s',frame:0,run:0}).available,false);b.resolve({status:'partial',rows:[]});await owner;assert.equal(f.lab.active.busy,false);await f.lab.close({session:f.id});
}
{
 const f=await fixture(),b=deferred();f.hook(()=>b.promise.then(()=>{throw Error('observation-failed');}));const owner=f.lab.observe({session:f.id,mode:'state'});const outcome=owner.then(()=>false,e=>e.message==='observation-failed');await rejectBusy(f.lab.advance({session:f.id,frames:0}));b.resolve();assert(await outcome);assert.equal(f.lab.active.busy,false);f.hook(null);await f.lab.close({session:f.id});
}
{
 const f=await fixture(),b=deferred();f.hook((fn,args)=>args?.paused===true?b.promise:undefined);const owner=f.lab.control({session:f.id,paused:true});await rejectBusy(f.lab.advance({session:f.id,frames:0}));b.resolve();await owner;assert.equal(f.lab.active.busy,false);await f.lab.close({session:f.id});
}
console.log('PASS reverse admission: attribution, observation and control block advance');
{
 const f=await fixture(),b=deferred();f.hook((fn,args)=>args===undefined&&String(fn).includes('getDebug().paused')?b.promise:undefined);const original=f.lab.active.disposePlayer;let failed=true;f.lab.active.disposePlayer=async()=>{if(failed)throw Error('dispose failed');await original();};
 const owner=f.lab.advance({session:f.id,frames:0});const outcome=owner.then(()=>false,()=>true);await assert.rejects(f.lab.close({session:f.id,cancel:true}),/ownership retained/);assert.equal(f.lab.active.status,'cleanup-failed');await assert.rejects(f.lab.start(discrete(),{seed:7}),/one playtest at a time/i);b.resolve(false);assert(await outcome);failed=false;await f.lab.close({session:f.id,cancel:true});assert.equal(f.lab.active,null);assert.deepEqual(f.counts(),{opens:1,closes:1});
}
console.log('PASS failed pending cleanup retains ownership until explicit successful recovery');

{
 const f=await fixture();f.hook((fn,args)=>args?.paused===true?Promise.reject(Error('control interrupted')):undefined);await assert.rejects(f.lab.control({session:f.id,paused:true}),/control interrupted/);assert.equal(f.lab.active.busy,false);assert.equal(f.lab.active.qualityTraceTruncated,true);assert.equal(f.lab.qualityComparisonContext({session:f.id,target:'button',scene:'s',frame:0,run:0}).available,false);f.hook(null);await f.lab.close({session:f.id});
}
console.log('PASS interrupted control cannot produce comparison proof');

// CI run 49287493566: playtest.smoke awaited close({cancel}) while startup still waited for the build identity.
// Cancelling a startup that owns no context must settle by itself (no deadlock) and must never open a player later.
{
 const b=deferred();let opens=0;const l=new PlaytestLab(async()=>{opens++;throw Error('must not open after cancelled startup');},()=>b.promise);
 const start=l.start(discrete(),{seed:7});const outcome=start.then(()=>false,()=>true);
 const settled=await Promise.race([l.close({session:l.active.id,cancel:true}).then(()=>'closed'),new Promise(r=>setTimeout(()=>r('deadlock'),500))]);
 assert.equal(settled,'closed');assert.equal(l.active,null);assert.equal(l.last.status,'cancelled');
 b.resolve({});assert(await outcome);assert.equal(opens,0);
}
console.log('PASS awaited cancel of an identity-blocked startup settles without deadlock and never opens a player');
{
 // Once a context is being created, cancel must still drain it: close may not finish before the late context is closed.
 const b=deferred();let opens=0,closes=0,closeDone=false;
 const l=new PlaytestLab(async()=>{opens++;await b.promise;let closed=false;const close=async()=>{if(!closed){closed=true;closes++;}};return {errors:[],dispose:close,page:{isClosed:()=>closed,close,evaluate:async()=>({seed:7,deterministic:true})}};},async()=>({}));
 const start=l.start(discrete(),{seed:7});const outcome=start.then(()=>false,()=>true);
 for(let i=0;i<8;i++)await Promise.resolve();assert.equal(opens,1);
 const cancel=l.close({session:l.active.id,cancel:true}).then(r=>{closeDone=true;return r;});await Promise.resolve();assert.equal(closeDone,false);
 b.resolve();assert(await outcome);await cancel;assert.equal(closes,1);assert.equal(l.active,null);
}
console.log('PASS cancel during context creation still waits for and closes the late context');

// Final late-context check: a context created after cancellation whose own disposal fails must stay owned.
for(const path of ['startup','restart']){
 const state={fail:false,closes:0,opens:0},gate=deferred();let gated=false;
 const make=()=>{let closed=false;const close=async()=>{if(state.fail)throw Error('dispose failed');if(closed)throw Error('No target with given id found');closed=true;state.closes++;};return {errors:[],dispose:close,page:{isClosed:()=>closed,close,evaluate:async()=>({seed:7,deterministic:true,held:[],pointers:[]})}};};
 const l=new PlaytestLab(async()=>{state.opens++;if(gated)await gate.promise;return make();},async()=>({}));
 let pending,id;
 if(path==='startup'){gated=true;pending=l.start(discrete(),{seed:7});}else{const st=await l.start(discrete(),{seed:7});id=st.session;gated=true;pending=l.restart({session:id});}
 const outcome=pending.then(()=>false,()=>true);
 for(let i=0;i<10;i++)await Promise.resolve();assert.equal(state.opens,path==='startup'?1:2);
 const session=l.active;state.fail=true;
 let closeDone=false;const cancel=l.close({session:session.id,cancel:true}).then(()=>{closeDone=true;return null;},e=>e);
 await Promise.resolve();assert.equal(closeDone,false);
 gate.resolve();assert(await outcome);const error=await cancel;
 assert(error&&/ownership retained/.test(error.message),path+': cancellation must not report successful cleanup');
 assert.equal(l.active,session);assert.equal(session.status,'cleanup-failed');assert(session.disposePlayer,path+': the unresolved context stays owned');
 await assert.rejects(l.start(discrete(),{seed:7}),/one playtest at a time/i);
 state.fail=false;await l.close({session:session.id,cancel:true});
 assert.equal(l.active,null);assert.equal(session.disposePlayer,null);assert.equal(state.closes,path==='startup'?1:2);
 const next=await l.start(discrete(),{seed:7});assert.equal(next.status,'active');await l.close({session:next.session});
}
console.log('PASS late context whose disposal fails stays owned (startup and restart): cancel not reported clean, new session refused, explicit retry releases');
