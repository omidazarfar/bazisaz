// E-Final: small reviewer reproductions. BASELINE=1 records failures without changing assertions.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {launch,openPage,root} from './browser.mjs';
import {loadEngine} from './catalogue/build.mjs';
import {box,project} from './benchmarks/encounter-fixtures.mjs';
const id=id=>({by:'id',id}),tag=tag=>({by:'tag',tag});
const rows=[];const group=process.env.GROUP;
async function test(name,fn){try{await fn();rows.push({name,result:'pass'});console.log('PASS',name);}catch(e){rows.push({name,result:'fail',error:e.message});console.log('FAIL',name,e.message);if(!process.env.BASELINE)throw e;}}
const engine=await loadEngine();let browser,ctx,page,errors;
try{
 if(!group||group==='callbacks'){
  const {SweptMotion,motionRun}=await engine.load('/src/runtime/swept.ts');
  const {Contacts}=await engine.load('/src/runtime/contacts.ts');
  const {SpatialQueries}=await engine.load('/src/runtime/spatial.ts');
  const setup=(count=1)=>{
   const entity=(uid,x,tags)=>({x,y:0,width:10,height:10,alive:true,visible:true,angle:0,def:{id:String(uid),tags,behaviors:[]}});
   const source=entity(1,0,['source']),targets=Array.from({length:count},(_,i)=>entity(i+2,30+i,['enemy']));
   const entities=[source,...targets],uids=new Map(entities.map((e,i)=>[e,i+1])),contacts=new Contacts(),calls=[];
   const game={entities,uids,contacts,scene:{rules:[{when:{type:'called',name:'hit'}},{when:{type:'called',name:'block'}}]},callFunction(name,args,c){calls.push({name,target:c.second});game.effect?.(name,c);}};
   game.spatial=new SpatialQueries(()=>entities,contacts,t=>entities.filter(e=>e.def.tags.includes(t)),e=>uids.get(e));
   const swept=new SweptMotion(game);game.swept=swept;
   const cast=(run=motionRun(),settings={})=>swept.cast(source,200,0,{hitTag:'enemy',pierce:true,onHit:'hit',...settings},run);
   return{source,targets,game,calls,swept,cast,motionRun};
  };
  await test('callbacks: queue rejection does not consume hit-once admission',()=>{const f=setup();for(let i=0;i<128;i++)f.cast();const run=f.motionRun();f.cast(run);assert.equal(run.seen.size,0);f.swept.dispatch();f.cast(run);f.swept.dispatch();assert.equal(f.calls.length,129);assert.equal(f.swept.stats.overflow,1);});
  await test('callbacks: scene/restart reset inside callback cancels remaining batch',()=>{for(const kind of ['scene','restart']){const f=setup(2);f.game.effect=()=>f.swept.clear();f.cast();f.swept.dispatch();assert.equal(f.calls.length,1,kind);}});
  await test('callbacks: removed and hidden participants never execute',()=>{for(const who of ['source','target'])for(const state of ['removed','hidden']){const f=setup(),e=who==='source'?f.source:f.targets[0];f.cast();if(state==='removed'){e.alive=false;f.swept.remove(e);}else e.visible=false;f.swept.dispatch();assert.equal(f.calls.length,0);assert.equal(f.swept.stats.skippedCallbacks,1,`${who}/${state} drop is observable`);}});
  await test('callbacks: earlier callback can destroy a later target; admitted cancellation stays consumed',()=>{const f=setup(2),run=f.motionRun();f.game.effect=()=>{f.targets[1].alive=false;};f.cast(run);f.swept.dispatch();assert.equal(f.calls.length,1);assert.equal(f.swept.stats.skippedCallbacks,1);assert.equal(run.seen.size,2);});
  await test('callbacks: generated casts wait for next dispatch; independent attacks hit again',()=>{const f=setup();let generated=false;f.game.effect=()=>{if(!generated){generated=true;f.cast();}};f.cast();f.swept.dispatch();assert.equal(f.calls.length,1);f.swept.dispatch();assert.equal(f.calls.length,2);f.cast(f.swept.owner(f.source,'attack',1));f.cast(f.swept.owner(f.source,'attack',2));f.swept.dispatch();assert.equal(f.calls.length,4);});
  await test('callbacks: hit precedes block and geometry remains independent of callbacks',()=>{const f=setup(2);f.targets[1].x=100;f.targets[1].def.tags=['wall'];f.cast(undefined,{blockTag:'wall',onBlock:'block'});f.swept.dispatch();assert.deepEqual(f.calls.map(x=>x.name),['hit','block']);assert.equal(f.swept.stats.stops,1);});
  await test('callbacks: results and ownership remain capped at64',()=>{const f=setup(100),run=f.motionRun();f.cast(run);f.swept.dispatch();assert.equal(f.calls.length,64);assert.equal(run.seen.size,64);assert.equal(f.swept.stats.truncated,1);f.cast(run);f.swept.dispatch();assert.equal(f.calls.length,64);assert.equal(f.swept.stats.deduplicated,64);});
 }
 if(!group||group!=='callbacks'){
  browser=await launch();ctx=await browser.createBrowserContext();
  const base=()=>project('E-Final focused',{width:720,height:1280,objects:[box('a',100,300,20,20,{tags:['enemy']}),box('b',160,300,20,20,{tags:['enemy']}),box('hud',500,100,60,60,{fixed:true,tags:['hud']})],rules:[{id:'hud',when:{type:'tapObject',target:id('hud')},condition:null,then:[]}]});
  const play=async(p=base(),warm=60)=>{p.meta.feedback=null;assert.deepEqual(engine.validate.validateProject(p,{strict:true}),[]);if(!page){({page,errors}=await openPage(ctx,pathToFileURL(resolve(root,'dist/index.html')).href,{project:p,manual:true,freshStorage:true,viewport:{width:360,height:640}}));await(await page.waitForFunction(()=>Boolean(window.__game))).dispose();}else await page.evaluate(async p=>window.__game.setProject(p),p);await page.evaluate(warm=>{const g=window.__game;for(let i=0;i<warm;i++)g.stepManualFrame(1/120);window.send=(type,id,x,y)=>{const r=g.app.canvas.getBoundingClientRect();g.app.canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:id,clientX:r.left+x/g.view.width*r.width,clientY:r.top+y/g.view.height*r.height}));};},warm);};
  if(!group||group==='input'){
   await test('input: geometric exact beats later padding',async()=>{await play();assert.equal(await page.evaluate(()=>{const g=window.__game;g.entities[1].def.touch={padding:40};return g.pickTap({by:'tag',tag:'enemy'},{x:110,y:310})?.def.id;}),'a');});
   await test('input: exact overlap keeps visual order regardless of priority; legacy unchanged',async()=>{await play();assert.equal(await page.evaluate(()=>{const g=window.__game;g.entities[1].x=100;g.entities[0].def.touch={priority:100};return g.pickTap({by:'tag',tag:'enemy'},{x:110,y:310})?.def.id;}),'b');});
   await test('input: padded overlaps use priority, distance, visual order',async()=>{await play();const v=await page.evaluate(()=>{const g=window.__game,[a,b]=g.entities;a.def.touch={padding:40};b.def.touch={padding:40};const pick=()=>g.pickTap({by:'tag',tag:'enemy'},{x:140,y:310})?.def.id;const tie=pick();a.def.touch.priority=1;const priority=pick();a.def.touch.priority=0;b.x=170;return[tie,priority,pick()];});assert.deepEqual(v,['b','a','a']);});
   await test('input: assisted ties stable, ineligible exact cannot steal padding, HUD and gate preserved',async()=>{await play();const v=await page.evaluate(()=>{const g=window.__game,[a,b,h]=g.entities;const equal=g.pickTap({by:'tag',tag:'enemy'},{x:140,y:310},20)?.def.id;a.def.touch={enabled:false};b.def.touch={padding:40};const eligible=g.pickTap({by:'tag',tag:'enemy'},{x:110,y:310})?.def.id;h.x=125;h.y=300;b.def.touch=undefined;const hud=g.pickTap({by:'tag',tag:'enemy'},{x:140,y:310},64)?.def.id??null;const gated=g.pickTap({by:'tag',tag:'enemy'},{x:170,y:310,only:[a]},64)?.def.id??null;return[equal,eligible,hud,gated];});assert.deepEqual(v,['b','b',null,null]);});
   for(const terminal of ['pointerup','pointercancel'])for(const second of ['miss','b'])await test(`input: reused ID ${terminal}/${second} in one batch`,async()=>{await play();const actual=await page.evaluate(({terminal,second})=>{const g=window.__game;send('pointerdown',7,110,310);send(terminal,7,110,310);send('pointerdown',7,second==='b'?170:400,310);send('pointermove',7,450,400);send('pointerup',7,450,400);return g.pointerContexts({phase:'up',target:{by:'tag',tag:'enemy'}},'same-batch').map(c=>c.first.def.id);},{terminal,second});assert.deepEqual(actual,[...(terminal==='pointerup'?['a']:[]),...(second==='b'?['b']:[])]);});
   await test('input: independent capture, release outside, native lost capture after up',async()=>{await play();const v=await page.evaluate(()=>{const g=window.__game;send('pointerdown',1,110,310);send('pointerdown',2,170,310);send('pointermove',1,400,700);send('pointerup',1,400,700);send('lostpointercapture',1,400,700);send('pointerup',2,170,310);const ids=g.pointerContexts({phase:'up',target:{by:'tag',tag:'enemy'}},'capture').map(c=>c.first.def.id);return[ids,g.pointers.size];});assert.deepEqual(v,[['a','b'],0]);});
  }
  if(!group||group==='motion'){
   for(const attack of [false,true])await test(`motion: ${attack?'lunge':'mover'} samples only final clipped pose`,async()=>{
    const p=project('E-Final wall',{width:720,height:1280,objects:[box('hero',20,200,12,12,{tags:['hero']}),box('wall',150,150,20,150,{tags:['wall']}),box('enemy',220,200,20,20,{tags:['enemy']})],rules:[{id:'block',when:{type:'called',name:'block'},condition:null,then:[{type:'setVariable',name:'contact',op:'set',amount:{hit:'x'}}]}]},['contact']);
    p.scenes[0].objects[0].behaviors=[attack?{type:'attack',targetTag:'enemy',reach:400,slot:'melee',prepare:0,telegraph:.05,active:.2,recover:.1,cooldown:10,lunge:24000,waitAt:0,warnColor:'#ff0000',sweep:{blockTag:'wall',onBlock:'block'}}:{type:'mover',vx:24000,vy:0,speedVariable:'',atEdge:'nothing',sweep:{blockTag:'wall',onBlock:'block'}},{type:'streak',color:'#ffffff',width:8,seconds:.2,when:'always'},{type:'afterimage',every:.02,fade:.2,count:4,when:'always'}];
    await play(p,0);const v=await page.evaluate(()=>{const g=window.__game,e=g.entities[0],samples=[];for(const name of ['streak','afterimage']){const original=g.vfx[name].bind(g.vfx);g.vfx[name]=(...args)=>{if(args[0]===e)samples.push({kind:name,x:e.x});return original(...args);};}for(let i=0;i<30;i++)g.stepManualFrame(1/120);const warning=g.swept.warningEnd(e,{x:500,y:206},e.def.behaviors[0].sweep);return{x:e.x,lastX:e.lastX,samples,contact:g.variables.get('contact'),warning};});assert.ok(v.x<=138,v);assert.ok(v.samples.every(s=>s.x<=138),JSON.stringify(v.samples));assert.equal(v.lastX,v.x);assert.equal(v.contact,150);assert.ok(v.warning.x<=144);assert.deepEqual(errors,[]);
   });
  }
 }
}finally{if(ctx)await ctx.close();if(browser)await browser.close();await engine.close();if(process.env.OUT)writeFileSync(process.env.OUT,JSON.stringify({revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),baseline:Boolean(process.env.BASELINE),rows},null,2)+'\n');}
console.log(`E-Final: ${rows.filter(r=>r.result==='pass').length}/${rows.length} passed`);
