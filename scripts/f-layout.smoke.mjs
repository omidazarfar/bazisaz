// F0/F1 small responsive fixtures. BASELINE=1 records accepted-main behavior before fixes.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {launch,openPage,root} from './browser.mjs';
import {loadEngine} from './catalogue/build.mjs';
import {box,project} from './benchmarks/encounter-fixtures.mjs';
const engine=await loadEngine(),browser=await launch(),rows=[];
try{
 for(const [name,width,height] of [['design',360,640],['tall',390,844],['wide',844,390],['desktop',1280,720]]){
  const p=project('F layout '+name,{width:720,height:1280,objects:[box('button',500,1000,100,60,{fixed:true}),box('slot',600,1100,100,60,{fixed:true}),box('health',180,12,360,60,{fixed:true,tags:['hud']}),box('world',20,200,20,20)]});
  p.meta.feedback=null;assert.deepEqual(engine.validate.validateProject(p,{strict:true}),[]);
  const ctx=await browser.createBrowserContext();
  try{
   const {page,errors}=await openPage(ctx,pathToFileURL(resolve(root,'dist/index.html')).href,{project:p,manual:true,fill:true,freshStorage:true,viewport:{width,height}});
   await(await page.waitForFunction(()=>Boolean(window.__game))).dispose();
   const result=await page.evaluate(()=>{
    const g=window.__game;for(let i=0;i<60;i++)g.stepManualFrame(1/120);g.app.render();
    const e=g.entities.find(e=>e.def.id==='button'),slot=g.entities.find(e=>e.def.id==='slot'),world=g.entities.find(e=>e.def.id==='world');
    const initial={x:e.x,y:e.y},expected={x:slot.x,y:slot.y};
    g.doActions([{type:'moveTo',target:{by:'id',id:'button'},x:600,y:1100},{type:'moveTo',target:{by:'id',id:'world'},x:600,y:1100}],{});g.stepManualFrame(1/120);g.app.render();
    const b=g.screenBoxOf(e),at={x:b.x+b.width/2,y:b.y+b.height/2};
    const moved={x:e.x,y:e.y},hitAtActual=g.pickTap({by:'id',id:'button'},at)?.def.id??null;
    for(let i=0;i<40;i++)g.achieve('Baseline reward '+i);
    for(let i=0;i<60;i++)g.stepManualFrame(1/120);g.app.render();
    const toast=g.toast?.view.getBounds(),hud=g.screenBoxOf(g.entities.find(e=>e.def.id==='health'));
    const intersects=(a,b)=>a&&b&&a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
    return{view:{...g.view},initial,expected,moved,world:{x:world.x,y:world.y},hitAtActual,toast:toast?{x:toast.x,y:toast.y,width:toast.width,height:toast.height}:null,hud,obstructsHud:Boolean(intersects(toast,hud)),queued:g.toasts.length};
   });
   assert.deepEqual(result.world,{x:600,y:1100});assert.equal(result.hitAtActual,'button');assert.deepEqual(errors,[]);
   if(!process.env.BASELINE){assert.deepEqual(result.moved,result.expected);assert.equal(result.obstructsHud,false);assert.ok(result.queued<=8);}
   await page.setViewport({width:width+40,height:height+80});
   await new Promise(r=>setTimeout(r,150));
   result.resized=await page.evaluate(()=>{const g=window.__game,e=g.entities.find(e=>e.def.id==='button');return{view:{...g.view},x:e.x,y:e.y};});
   rows.push({name,viewport:{width,height},...result});console.log(name,JSON.stringify(result));
  }finally{await ctx.close();}
 }
}finally{await browser.close();await engine.close();if(process.env.OUT)writeFileSync(process.env.OUT,JSON.stringify({revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),baseline:Boolean(process.env.BASELINE),rows},null,2)+'\n');}
