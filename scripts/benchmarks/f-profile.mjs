// Short paired CPU experiment. No concurrent simulation/rendering workloads, no phone/GPU claim.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import os from 'node:os';
import {launch,openPage} from '../browser.mjs';
import {loadEngine} from '../catalogue/build.mjs';
import {box,project} from './encounter-fixtures.mjs';
const args=process.argv.slice(2),opt=(n,d)=>args.includes(n)?args[args.indexOf(n)+1]:d;
assert.ok(opt('--before',null)&&opt('--out',null),'--before and --out required');
const content={before:readFileSync(opt('--before'), 'utf8'),after:readFileSync('dist/index.html','utf8')};
const server=createServer((req,res)=>{res.setHeader('content-type','text/html');res.end(content[req.url==='/before'?'before':'after']);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const browser=await launch(),engine=await loadEngine(),pages={},rows=[];
try{
 for(const n of [10,100,300]){
  const p=project('F profile paired '+n,{width:720,height:1280,objects:Array.from({length:n},(_,i)=>box('object'+i,20+i%10*60,50+Math.floor(i/10)*32,10,10,{tags:i===0?['player']:[],behaviors:[{type:'mover',vx:50+i%5*10,vy:0,speedVariable:'',atEdge:'wrap'}]}))});
  assert.deepEqual(engine.validate.validateProject(p,{strict:true}),[]);
  for(const version of ['before','after']){if(!pages[version]){pages[version]=await openPage(browser,url+'/'+version,{project:p,manual:true});await pages[version].page.waitForFunction(()=>window.__game);}else await pages[version].page.evaluate(p=>window.__game.setProject(p),p);}
  // Alternating order across object sizes avoids always rewarding one version's first execution.
  for(const version of n===100?['after','before']:['before','after']){
   await pages[version].page.bringToFront();
   const row=await pages[version].page.evaluate(async()=>{
    const g=window.__game;g.stopProfile?.();const frames=256,runs=[];
    for(let i=0;i<120;i++)g.stepManualFrame(1/120);
    for(let repeat=0;repeat<3;repeat++){const samples=[];for(let i=0;i<frames;i++){const t=performance.now();g.stepManualFrame(1/120);samples.push(performance.now()-t);}runs.push(samples);await new Promise(requestAnimationFrame);}
    const snapshot=()=>g.entities.map(e=>({id:e.def.id,x:e.x,y:e.y,health:e.health}));
    const final=snapshot();let enabled=null,projections=null;
    if(g.stopProfile){
      // Same number of updates from fresh initialization: instrumentation may not change gameplay.
      await g.setProject(structuredClone(g.project));g.startProfile();for(let i=0;i<120;i++)g.stepManualFrame(1/120);
      const timed=[];for(let repeat=0;repeat<3;repeat++){const samples=[];for(let i=0;i<frames;i++){const t=performance.now();g.stepManualFrame(1/120);samples.push(performance.now()-t);}timed.push(samples);await new Promise(requestAnimationFrame);}
      enabled={runs:timed,profile:g.readProfile(),sameState:JSON.stringify(snapshot())===JSON.stringify(final)};
      g.stopProfile();const a=[],b=[];let fullBytes=0,compactBytes=0;
      for(let i=0;i<100;i++){let t=performance.now();const full=JSON.stringify(g.getState());a.push(performance.now()-t);t=performance.now();const compact=JSON.stringify(g.observationState());b.push(performance.now()-t);fullBytes=full.length;compactBytes=compact.length;}
      projections={fullStateMs:a,compactStateMs:b,fullJSONCharacters:fullBytes,compactJSONCharacters:compactBytes,scope:'Internal projection+JSON serialization only, not Lab round-trip or output token counts'};
    }
    const stats=a=>{const s=[...a].sort((a,b)=>a-b);return{mean:a.reduce((x,y)=>x+y,0)/a.length,median:s[Math.floor(s.length/2)],p95:s[Math.ceil(s.length*.95)-1],worst:s.at(-1),count:s.length};};
    return {runs:runs.map(stats),summary:stats(runs.flat()),final,enabled:enabled&&{runs:enabled.runs.map(stats),summary:stats(enabled.runs.flat()),profile:enabled.profile,sameState:enabled.sameState},projections:projections&&{...projections,fullStateMs:stats(projections.fullStateMs),compactStateMs:stats(projections.compactStateMs)}};
   });
   assert.deepEqual(pages[version].errors,[]);if(row.enabled)assert.equal(row.enabled.sameState,true);
   rows.push({objects:n,version,fixtureSha256:createHash('sha256').update(JSON.stringify(p)).digest('hex'),...row});
   writeFileSync(opt('--out')+'.partial',JSON.stringify({incomplete:true,rows},null,2));console.log(n,version,row.summary,row.enabled?.summary);
  }
  assert.deepEqual(rows.find(r=>r.objects===n&&r.version==='before').final,rows.find(r=>r.objects===n&&r.version==='after').final);
 }
}finally{await engine.close();await browser.close();await new Promise(r=>server.close(r));}
const result={incomplete:false,method:'Paired sequential CPU-only simulation;120 warm+3x256 measured1/120 manual steps, no timed draw submission. Native timer granularity and scheduling outliers limit sub-2% conclusions. Full/compact character counts are internal JSON sizes, not tokens or monetary cost.',beforeSource:'0e07100 (F1)',hashes:Object.fromEntries(Object.entries(content).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')])),environment:{cpu:os.cpus()[0].model,node:process.version,browser:'headless Chromium/software GL'},rows};
writeFileSync(opt('--out'),JSON.stringify(result,null,2)+'\n');
