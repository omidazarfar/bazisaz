// Proportionate official Lab payload/overhead and bounded lifecycle evidence; headless, not a phone test.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {launch,openPage,root} from './browser.mjs';
import {box,project} from './benchmarks/encounter-fixtures.mjs';
import {loadEngine} from './catalogue/build.mjs';
import {PlaytestLab,sha256} from './playtest.mjs';
const p=project('E Lab benchmark',{width:720,height:1280,objects:[box('player',20,200,12,12,{tags:['player']}),...Array.from({length:30},(_,i)=>box('enemy'+i,90+i%10*50,200+Math.floor(i/10)*40,20,20,{tags:['enemy'],health:10}))],rules:[{id:'hit',when:{type:'called',name:'hit'},condition:null,then:[]}]});
p.variables=[{name:'stress',initial:0,saved:false}];
p.scenes[0].objects.push(box('stress-control',650,100,40,40));
p.scenes[0].rules.push({id:'stress-start',when:{type:'tapObject',target:{by:'id',id:'stress-control'}},condition:null,then:[{type:'setVariable',name:'stress',op:'set',amount:1}]},{id:'stress',when:{type:'every',seconds:1/60},condition:{name:'stress',op:'==',value:1},then:Array.from({length:8},()=>({type:'cast',target:{by:'id',id:'player'},x:700,y:206,sweep:{hitTag:'enemy',pierce:true,onHit:'hit'}}))});
const modules=await loadEngine();assert.deepEqual(modules.validate.validateProject(p,{strict:true}),[]);await modules.close();
const browser=await launch(),lab=new PlaytestLab(async project=>{const ctx=await browser.createBrowserContext();const played=await openPage(ctx,pathToFileURL(resolve(root,'dist/index.html')).href,{project,manual:true,freshStorage:true,viewport:{width:360,height:640}});await played.page.waitForFunction(()=>window.__game);return{...played,dispose:()=>ctx.close()};},async()=>({gitHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),playerSha256:sha256(readFileSync(resolve(root,'dist/index.html'))),labSha256:sha256(readFileSync(resolve(root,'scripts/playtest.mjs')))}));
const summarize=times=>{times.sort((a,b)=>a-b);return{meanMs:times.reduce((a,b)=>a+b)/times.length,p95Ms:times[Math.floor(times.length*.95)],worstMs:times.at(-1)};};
try {
 const {session}=await lab.start(p);await lab.advance({session,frames:30});
 // One capture preflight establishes the real fixture and image contract before measured work.
 const preflight=await lab.observe({session});assert.ok(preflight.png&&preflight.observation.entities.length>0);
 const observations=[];
 for(const [name,args,count] of [['screenshot',{mode:'screenshot'},6],['state',{mode:'state'},30],['selected',{mode:'state',entityIds:['enemy0'],fields:['health'],variables:[],diagnostics:[]},30]]){
  const times=[];let jsonBytes=0,pngBytes=0;for(let i=0;i<count;i++){const t=performance.now(),r=await lab.observe({session,...args});times.push(performance.now()-t);jsonBytes+=Buffer.byteLength(JSON.stringify(r.observation));pngBytes+=r.png?.length??0;assert.equal(r.observation.frame,30);}
  observations.push({name,count,...summarize(times),meanJsonBytes:jsonBytes/count,totalJsonBytes:jsonBytes,pngBytes});
 }
 const scheduling=[];for(let i=0;i<30;i++){const frame=lab.active.frame,t=performance.now();await lab.advance({session,frames:14,inputs:[{frame,type:'drag',pointerId:2,x:600,y:800,toX:650,toY:850,frames:12}]});scheduling.push(performance.now()-t);}
 const cdp=await lab.active.page.createCDPSession();const resource=[];
 await lab.advance({session,frames:1,inputs:[{frame:lab.active.frame,type:'tap',x:670,y:120}]});
 const baseQueries=await lab.active.page.evaluate(()=>window.__game.swept.stats.queries);
 for(let batch=0;batch<6;batch++){
  await lab.advance({session,frames:120});
  await cdp.send('HeapProfiler.collectGarbage');const heap=await cdp.send('Runtime.getHeapUsage');
  const bounds=await lab.active.page.evaluate(()=>{const g=window.__game;return{entities:g.entities.length,queries:g.swept.stats.queries,callbackQueue:g.swept.calls.length,recentSweeps:g.swept.recent.length,recentGameplay:g.gameplayIntelligence.recent.length,ruleRows:g.readRules(32).tracked,overlapRecent:g.overlaps.recent.length};});
  assert.ok(bounds.callbackQueue<=128&&bounds.recentSweeps<=32&&bounds.recentGameplay<=32&&bounds.ruleRows<=256&&bounds.entities===32);
  resource.push({simulatedFrames:(batch+1)*120,castActions:bounds.queries-baseQueries,postGcHeapBytes:heap.usedSize,...bounds});
 }
 await cdp.detach();const recording=lab.recording({session});
 const result={identity:recording.engine,method:'Sequential headless Chromium manual-clock Lab. JSON bytes measured with UTF-8 Buffer.byteLength, CPU wall times include CDP/screenshot overhead. Six short120-frame resource batches exercise eight explicit swept attacks per frame and collect post-GC heap; no phone/20-minute soak claim.',observations,scheduling:{calls:30,frames:420,normalizedGestureEvents:30*14,normalizedSessionEvents:recording.inputs.length,...summarize(scheduling)},recording:{history:recording.observations.length,bytes:Buffer.byteLength(JSON.stringify(recording)),pngCount:lab.active.screenshotCount,pngBytes:lab.active.screenshotBytes},resource};
 writeFileSync(process.argv[2]??'work/e-lab-benchmark.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
} finally {await lab.close({cancel:true}).catch(()=>{});await browser.close();}
