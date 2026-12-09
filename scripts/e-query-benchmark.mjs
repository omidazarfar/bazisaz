// Short headless CPU/resource evidence; never a phone/GPU performance claim.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {launch,openPage,root} from './browser.mjs';
import {box,project} from './benchmarks/encounter-fixtures.mjs';
import {loadEngine} from './catalogue/build.mjs';
const engine=await loadEngine(),browser=await launch(),ctx=await browser.createBrowserContext();let page;
try {
 const rows=[];
 for(const count of [10,100,300]) {
  const p=project('Query benchmark',{width:720,height:1280,objects:Array.from({length:count},(_,i)=>box('target'+i,30+i%15*44,100+Math.floor(i/15)*42,20,20,{tags:['enemy']})),rules:[]});
  assert.deepEqual(engine.validate.validateProject(p,{strict:true}),[]);
  if(!page){({page}=await openPage(ctx,pathToFileURL(resolve(root,'dist/index.html')).href,{project:p,manual:true,freshStorage:true}));await page.waitForFunction(()=>window.__game);}else await page.evaluate(p=>window.__game.setProject(p),p);
  rows.push(await page.evaluate(count=>{const g=window.__game,times=[];let hits=0,candidates=0;for(let i=0;i<1200;i++){const t=performance.now();for(let attack=0;attack<8;attack++){const r=g.spatial.query({kind:'sweep',x:0,y:100+(i+attack)%20*42,width:12,height:12,toX:700,toY:100+(i+attack)%20*42,tag:'enemy',limit:64});hits+=r.hits.length;candidates+=r.candidates;}if(i>=200)times.push(performance.now()-t);}times.sort((a,b)=>a-b);return{objects:count,batches:1000,queries:8000,warmQueries:1600,simultaneousQueries:8,meanBatchMs:times.reduce((a,b)=>a+b)/times.length,p95BatchMs:times[Math.floor(times.length*.95)],worstBatchMs:times.at(-1),hitsIncludingWarm:hits,candidatesIncludingWarm:candidates};},count));
 }
 const resource=await page.evaluate(()=>{const g=window.__game,samples=[];for(let batch=0;batch<8;batch++){for(let i=0;i<300;i++){for(let j=0;j<8;j++)g.spatial.query({kind:'segment',x:0,y:100+j*42,toX:700,toY:100+j*42,tag:'enemy',limit:8});g.stepManualFrame(1/60);}g.app.render();g.app.render();samples.push({frames:(batch+1)*300,entities:g.entities.length,recentSweeps:g.swept.recent.length,recentOverlap:g.overlaps.recent.length,heapBytes:performance.memory?.usedJSHeapSize??null});}return{frames:2400,queries:19200,samples};});
 const result={method:'Headless Chromium, manual clock, eight queries per batch, crowded static combat grid. CPU wall time; includes scheduling/GC noise. No phone or rendered FPS claim.',rows,resource};
 writeFileSync(process.argv[2]??'work/e-query-benchmark.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
} finally {await ctx.close();await browser.close();await engine.close();}
