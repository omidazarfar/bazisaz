// F0/F1 small responsive fixtures. BASELINE=1 records accepted-main behavior before fixes.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {launch,openPage,root} from './browser.mjs';
import {loadEngine} from './catalogue/build.mjs';
import {box,project} from './benchmarks/encounter-fixtures.mjs';
const engine=await loadEngine(),browser=await launch(),rows=[];let shared;
try{
 for(const [name,width,height] of [['design',360,640],['tall',390,844],['wide',844,390],['desktop',1280,720],['landscape',844,390]]){
  const p=project('F layout '+name,{width:720,height:1280,objects:[box('button',500,1000,100,60,{fixed:true}),box('slot',600,1100,100,60,{fixed:true}),box('health',180,12,360,60,{fixed:true,tags:['hud']}),box('world',20,200,20,20),box('wall',120,200,20,40,{tags:['wall']})]},['pressed']);
  p.app.appId+='.'+name;
  if(name==='landscape'){p.scenes[0].objects.filter(o=>['button','slot'].includes(o.id)).forEach(o=>o.y/=2);Object.assign(p.meta,{width:1280,height:720,orientation:'landscape'});Object.assign(p.scenes[0],{width:1280,height:720});}
  p.scenes[0].rules.push({id:'position',when:{type:'called',name:'position',in1:''},condition:null,then:[{type:'moveTo',target:{by:'id',id:'button'},x:600,y:name==='landscape'?550:1100,...(!process.env.BASELINE?{space:'design'}:{})},{type:'moveTo',target:{by:'id',id:'world'},x:600,y:1100}]});
  p.scenes[0].tutorials=[{id:'learn',start:'action',steps:[{id:'tap',text:'Tap the button',target:{by:'id',id:'button'},when:{type:'tapObject',target:{by:'id',id:'button'}}}]},{id:'practice',start:'action',style:'hint',reading:'none',steps:[{id:'aim',text:'Try aiming at the button',target:{by:'id',id:'button'},wait:5}]}];
  p.scenes[0].rules.push({id:'extra',when:{type:'called',name:'extra',in1:''},condition:null,then:[{type:'glide',target:{by:'id',id:'button'},x:600,y:name==='landscape'?550:1100,seconds:.1,ease:'linear',space:'design'},{type:'tutorial',name:'learn',op:'replay'}]});
  p.scenes[0].rules.push({id:'native-tap',when:{type:'tapObject',target:{by:'id',id:'button'}},condition:null,then:[{type:'setVariable',name:'pressed',op:'add',amount:1}]});
  p.meta.feedback=null;assert.deepEqual(engine.validate.validateProject(p,{strict:true}),[]);
  {
   if(shared){await shared.page.setViewport({width,height});await shared.page.evaluate(p=>window.__game.setProject(p),p);}
   else shared=await openPage(browser,pathToFileURL(resolve(root,'dist/index.html')).href,{project:p,manual:true,fill:true,freshStorage:true,viewport:{width,height}});
   const {page,errors}=shared;
   await page.evaluate(async()=>{await new Promise(requestAnimationFrame);window.__game.fitToMount();});
   await(await page.waitForFunction(()=>Boolean(window.__game))).dispose();
   const result=await page.evaluate(()=>{
    const g=window.__game;for(let i=0;i<60;i++)g.stepManualFrame(1/120);g.app.render();
    const e=g.entities.find(e=>e.def.id==='button'),slot=g.entities.find(e=>e.def.id==='slot'),world=g.entities.find(e=>e.def.id==='world');
    const goal=g.scene.rules[0].then[0],initial={x:e.x,y:e.y},expected=g.designPoint?g.designPoint(e,goal.x,goal.y):{x:slot.x,y:slot.y};
    g.doActions(g.scene.rules[0].then,{});g.stepManualFrame(1/120);g.app.render();
    const b=g.screenBoxOf(e),at={x:b.x+b.width/2,y:b.y+b.height/2};
    const moved={x:e.x,y:e.y},hitAtActual=g.pickTap({by:'id',id:'button'},at)?.def.id??null;
    for(let i=0;i<40;i++)g.achieve('Baseline reward '+i);
    for(let i=0;i<60;i++)g.stepManualFrame(1/120);g.app.render();
    const toast=g.toast?.view.getBounds(),hud=g.screenBoxOf(g.entities.find(e=>e.def.id==='health'));
    const intersects=(a,b)=>a&&b&&a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
    return{view:{...g.view},initial,expected,moved,world:{x:world.x,y:world.y},hitAtActual,toast:toast?{x:toast.x,y:toast.y,width:toast.width,height:toast.height}:null,hud,obstructsHud:Boolean(intersects(toast,hud)),queued:g.toasts.length};
   });
   assert.deepEqual(result.view,{width:name==='landscape'?1558:['wide','desktop'].includes(name)?1152:720,height:name==='landscape'?720:name==='tall'?1558:1280});assert.deepEqual(result.world,{x:600,y:1100});assert.equal(result.hitAtActual,'button');assert.deepEqual(errors,[]);
   if(!process.env.BASELINE){assert.deepEqual(result.moved,result.expected);assert.equal(result.obstructsHud,false);assert.ok(result.queued<=8);}
   const point=await page.evaluate(()=>{const g=window.__game,b=g.screenBoxOf(g.entities.find(e=>e.def.id==='button')),r=g.app.canvas.getBoundingClientRect();return{x:r.x+(b.x+b.width/2)*r.width/g.view.width,y:r.y+(b.y+b.height/2)*r.height/g.view.height};});
   await page.mouse.click(point.x,point.y);result.nativeTap=await page.evaluate(()=>{const g=window.__game;g.stepManualFrame(1/120);return g.variables.get('pressed');});assert.equal(result.nativeTap,1,name+' native pointer hits moved HUD');
   await page.setViewport({width:width+40,height:height+80});
   await page.evaluate(async()=>{await new Promise(requestAnimationFrame);window.__game.fitToMount();});
   result.resized=await page.evaluate(()=>{const g=window.__game,e=g.entities.find(e=>e.def.id==='button');g.stepManualFrame(1/60);g.app.render();return{view:{...g.view},x:e.x,y:e.y,expected:g.designPoint?.(e,g.scene.rules[0].then[0].x,g.scene.rules[0].then[0].y),notifications:g.readNotifications?.()};});
   assert.deepEqual(result.resized.view,{width:name==='landscape'?1354:['wide','desktop'].includes(name)?1152:720,height:name==='landscape'?720:name==='tall'?1547:1280},name+' actual resized viewport');
   if(!process.env.BASELINE){
    assert.deepEqual({x:result.resized.x,y:result.resized.y},result.resized.expected);
    const extra=await page.evaluate(async()=>{
     const g=window.__game,find=id=>g.entities.find(e=>e.def.id===id),e=find('button'),checks=[];
     const goal=g.scene.rules[0].then[0];const equal=(a,b)=>Math.abs(a.x-b.x)<.001&&Math.abs(a.y-b.y)<.001;
     g.doActions(g.scene.rules[0].then,{});g.doActions(g.scene.rules[0].then,{});checks.push(['repeat design has no drift',equal(e,g.designPoint(e,goal.x,goal.y))]);
     g.place(e,80,90);g.placeOnScreen(g.entities);checks.push(['legacy runtime survives layout',e.x===80&&e.y===90]);
     g.place(e,e.def.x,e.def.y,'design');const oldY=e.y;g.placeAxis(e,'x',88);g.placeOnScreen(g.entities);checks.push(['one axis tween preserves other anchor',e.x===88&&e.y===oldY]);
     g.doActions([g.scene.rules[1].then[0]],{});for(let n=0;n<20;n++)g.stepManualFrame(1/120);checks.push(['design glide reaches mapped endpoint',equal(e,g.designPoint(e,goal.x,goal.y))]);
     g.place(find('world'),20,200);g.doActions([{type:'glide',target:{by:'id',id:'world'},x:600,y:200,seconds:.1,ease:'linear',space:'design',sweep:{blockTag:'wall'}}],{});for(let n=0;n<20;n++)g.stepManualFrame(1/120);checks.push(['design swept glide respects wall',find('world').x<101]);
     const notice=g.readNotifications();checks.push(['bounded notifications',notice.queued<=8&&notice.overflow>=31&&notice.retained<=1]);
     const before=g.toast?.view;const invalid=structuredClone(g.project);invalid.startScene='absent';let refused=false;try{await g.setProject(invalid);}catch{refused=true;}checks.push(['invalid project preserves active notice',refused&&g.toast?.view===before]);g.clearToasts();checks.push(['notification teardown',!g.toast&&g.toasts.length===0&&(!before||before.destroyed)]);
     g.achieve('A very long achievement label '.repeat(30));for(let n=0;n<10;n++)g.stepManualFrame(1/60);g.app.render();
     checks.push(['long label remains bounded',Boolean(g.toast)&&g.toast.view.children[1].height<=64,{height:g.toast?.view.children[1].height,text:g.toast?.view.children[1].text}]);
     g.project.meta.reducedMotion=true;g.stepManualFrame(1/60);checks.push(['reduced motion is opaque and stationary',!g.toast||g.toast.view.alpha===1]);
     g.doActions([g.scene.rules[1].then[1]],{});g.stepManualFrame(1/60);checks.push(['reading freeze hides notification',g.frozen&&(!g.toast||!g.toast.view.visible)]);
     g.tutorials.command('learn','skip');g.tutorials.command('practice','replay');for(let n=0;n<10;n++)g.stepManualFrame(1/120);g.app.render();
     const card=g.tutorials.read()?.placement?.box,intersects=(a,b)=>a&&b&&a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
     checks.push(['active tutorial card exists without reading freeze',Boolean(card)&&!g.frozen]);
     checks.push(['notice avoids active tutorial',!g.toast?.view.visible||!intersects(g.toast.view.getBounds(),card)]);
     const oldBox=g.toast?.box;if(oldBox){const world=find('world'),point=g.inSpaceOf(world,{x:oldBox.x+oldBox.width/2,y:oldBox.y+oldBox.height/2});g.place(world,point.x-world.width/2,point.y-world.height/2);g.vfx.attackWarning(world,{x:world.x+100,y:world.y},1,.5,'#ff3344');g.app.render();const warnings=g.vfx.reservedBoxes();checks.push(['warning fixture overlaps prior notice',warnings.some(w=>intersects(w,oldBox))]);g.stepToast(0);g.app.render();checks.push(['notice relocates or defers around essential warning',!g.toast?.view.visible||warnings.every(w=>!intersects(w,g.toast.view.getBounds()))]);}
     g.loadScene(g.scene.id);const fresh=find('button');checks.push(['scene restart resets declared layout',equal(fresh,g.designPoint(fresh,fresh.def.x,fresh.def.y))]);
     return checks;
    });for(const [label,pass] of extra)assert.ok(pass,name+': '+label+' '+JSON.stringify(extra));
    result.checks=extra;
   }
   rows.push({name,viewport:{width,height},...result});console.log(name,JSON.stringify(result));
  }
 }
}finally{await browser.close();await engine.close();if(process.env.OUT)writeFileSync(process.env.OUT,JSON.stringify({revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),baseline:Boolean(process.env.BASELINE),rows},null,2)+'\n');}
