// One small controlled, scripted surrogate of manual agent/Lab decision workflow, not a new independent agent.
import {writeFileSync,mkdirSync}from'node:fs';import{Engine}from'./gametools.mjs';import{discrete,config}from'./m3d-fixtures.mjs';
const p=discrete(),e=new Engine();const metrics={brief:'Reach score2 using only wait24 or tap(200,200)+24frames; seed7/design360x640/fresh storage.',providerTokens:null,monetaryCost:null,modelCalls:null,limitation:'Manual arm is a scripted, observation-driven surrogate of existing agent workflow, not measured independent model behavior. n=1; no economic superiority claim.'};
let calls=0,bytes=0,observations=0,session;
const call=async(f)=>{const r=await f();calls++;bytes+=Buffer.byteLength(JSON.stringify(r));return r;};
try{
 const t=performance.now();const initial=await call(()=>e.startPlaytest(p,{seed:7,deterministic:true,profiling:false}));session=initial.session;
 const observe=async()=>{observations++;return call(()=>e.playtest('observe',{session,mode:'state',variables:['score'],diagnostics:[]}));};
 let state=await observe();await call(()=>e.playtest('advance',{session,frames:24}));state=await observe();
 for(let i=0;i<2;i++){const f=state.observation.frame;await call(()=>e.playtest('advance',{session,frames:24,inputs:[{frame:f,type:'tap',x:200,y:200}]}));state=await observe();}
 metrics.manual={toolOperations:calls,rawResultBytes:bytes,observations,stateOnlyObservations:observations,screenshots:0,frames:state.observation.frame,score:state.observation.variables.score,wallSeconds:(performance.now()-t)/1000,intervention:'3 scripted decisions; no model token instrumentation'};
 await e.playtest('close',{session});session=null;
 const start=performance.now(),summary=await e.explore(p,config());metrics.algorithmic={toolOperations:1,rawResultBytes:Buffer.byteLength(JSON.stringify(summary)),stateOnlyObservations:0,screenshots:0,work:summary.work,status:summary.status,verifiedWitness:summary.verifiedWitness,wallSeconds:(performance.now()-start)/1000,modelCallsInSearchLoop:0};
 mkdirSync('test-output/m3d',{recursive:true});writeFileSync('test-output/m3d/efficiency.json',JSON.stringify(metrics,null,2));console.log(JSON.stringify(metrics));
}finally{if(session)await e.playtest('close',{session});await e.close();}
