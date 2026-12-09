// E0 baseline characterization, intentionally expects pre-E limitations. Not an acceptance suite.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {launch,openPage,root} from '../browser.mjs';
import {loadEngine} from '../catalogue/build.mjs';
import {box,project} from '../benchmarks/encounter-fixtures.mjs';
import {normalizeInputs,LAB_LIMITS} from '../playtest.mjs';
const p=project('E0 deterministic audit',{width:720,height:1280,objects:[box('hero',20,200,12,12,{tags:['hero']}),box('wall',150,150,20,150,{tags:['wall']})],rules:[{id:'contacts',when:{type:'touch',a:{by:'id',id:'hero'},b:{by:'tag',tag:'wall'}},condition:null,then:[{type:'setVariable',name:'hits',op:'add',amount:1}]}]},['hits']);
const validator=await loadEngine();const results={source:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),planck:'1.5.1',limits:LAB_LIMITS,findings:[]};
try{
 assert.deepEqual(validator.validate.validateProject(p,{strict:true}),[]);
 const malformed=structuredClone(p);malformed.scenes[0].rules[0].when.a='hero';
 const errors=validator.validate.validateProject(malformed,{strict:true});assert.equal(errors.length,0);results.findings.push({name:'malformed touch reference accepted',errors});
}finally{await validator.close();}
assert.throws(()=>normalizeInputs([{frame:0,type:'pointerDown',pointerId:2,x:100,y:100}],0,{width:720,height:1280}));results.findings.push({name:'lab pointerDown unsupported'});
const browser=await launch();
try{
 const ctx=await browser.createBrowserContext();const {page,errors}=await openPage(ctx,pathToFileURL(resolve(root,'dist/index.html')).href,{project:p,manual:true,freshStorage:true});
 await(await page.waitForFunction(()=>Boolean(window.__game))).dispose();
 const found=await page.evaluate(()=>{
  const g=window.__game,hero=g.entities.find(e=>e.def.id==='hero'),out=[];
  for(const fps of [15,30,60,120]){
   hero.x=20;hero.y=200;g.variables.set('hits',0);g.touching.clear();
   g.doActions([{type:'glide',target:{by:'id',id:'hero'},x:600,y:200,seconds:.01,ease:'linear'}],{});
   for(let i=0;i<5;i++)g.stepManualFrame(1/fps);
   out.push({name:'unswept glide crosses thin wall',fps,x:hero.x,hits:g.variables.get('hits')});
  }
  const canvas=g.app.canvas,rect=canvas.getBoundingClientRect();const send=(type,x,y)=>canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:7,pointerType:'touch',clientX:rect.left+x/720*rect.width,clientY:rect.top+y/1280*rect.height}));
  g.swipes=[];send('pointerdown',100,100);send('pointermove',300,100);send('pointercancel',300,100);
  out.push({name:'pointer cancellation emits swipe',swipes:[...g.swipes],held:g.pointers.size});
  send('pointerdown',100,100);window.dispatchEvent(new Event('blur'));out.push({name:'blur retains held pointer',held:g.pointers.size});send('pointerup',100,100);
  g.lastTap={x:250,y:300};out.push({name:'tap position unavailable to formula',x:g.amount({formula:'tap.x'},{}),y:g.amount({formula:'tap.y'},{})});
  return out;
 });
 for(const row of found){if(row.name.startsWith('unswept')){assert.equal(row.x,600);assert.equal(row.hits,0);}if(row.swipes)assert.deepEqual(row.swipes,['right']);if(row.name.startsWith('blur'))assert.equal(row.held,1);if(row.name.startsWith('tap position'))assert.equal(row.x,0);}
 assert.deepEqual(errors,[]);results.findings.push(...found);await ctx.close();
}finally{await browser.close();}
const out=process.argv[2];if(out)writeFileSync(out,JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));
