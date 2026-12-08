// Diagnostic CPU profile of the same saturated fixture as vfx-perf; it is not a replacement performance score.
// node scripts/benchmarks/vfx-saturation-profile.mjs --dist dist-memory --out work/profile.json [--seed 7]
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { launch, openPage, root } from '../browser.mjs';
import { startBuiltPages } from '../built-pages.mjs';
import { loadEngine } from '../catalogue/build.mjs';
import { box, project } from './encounter-fixtures.mjs';
const args=process.argv.slice(2), opt=(n,d)=>args.includes(n)?args[args.indexOf(n)+1]:d;
const file=resolve(opt('--dist',resolve(root,'dist-memory')),'index.html'),out=opt('--out',null);
assert.ok(out,'--out required');
const dpr=Number(opt('--dpr',.5)),frames=Number(opt('--frames',300)),seed=args.includes('--seed')?Number(opt('--seed',1)):null;
const p=project('Saturation CPU diagnostic',{width:360,height:640,objects:[box('hero',160,500,40,40,{tags:['hero']}),...Array.from({length:40},(_,i)=>box(`m${i}`,20+i%10*32,60+Math.floor(i/10)*70,16,16,{tags:['m'],behaviors:[{type:'mover',vx:60+i%7*10,vy:40,speedVariable:'',atEdge:'wrap'}]}))],rules:[]},[]);
Object.assign(p.meta,{width:360,height:640});
const validator=await loadEngine();try{assert.deepEqual(validator.validate.validateProject(p,{strict:true}),[]);}finally{await validator.close();}
const pages=await startBuiltPages({player:file,editor:resolve(root,'dist-editor/editor.html')}),browser=await launch();
try{
 const context=await browser.createBrowserContext();
 const {page,errors}=await openPage(context,pages.player,{project:p,manual:true,freshStorage:true,viewport:{width:360,height:640,deviceScaleFactor:dpr}});
 await (await page.waitForFunction(()=>Boolean(window.__game))).dispose();
 await page.evaluate(seed=>{
  const g=window.__game;
  if(seed!==null){let value=seed|0||1;const next=()=>{value^=value<<13;value^=value>>>17;value^=value<<5;return(value>>>0)/4294967296;};Math.random=next;if(typeof g.vfx.random==='function')g.vfx.random=next;}
  window.__satFrames=async(frames)=>{for(let n=0;n<frames;n++){
   for(const effect of ['bigImpact','hitCritical'])g.doActions([{type:'vfx',effect,at:{by:'id',id:'m'+n%40},toward:{by:'id',id:'hero'}}],{});
   g.stepManualFrame(1/60);g.app.render();if(n%10===9)await new Promise(requestAnimationFrame);
  }};
 },seed);
 await page.evaluate(()=>window.__satFrames(120));
 // The light wrapper counts calls and potential array visits; it does not scan or change the collections.
 await page.evaluate(()=>{const v=window.__game.vfx,original=v.collectDead;window.__collection={available:typeof original==='function',calls:0,potentialSlots:0};if(original)v.collectDead=function countedCollectDead(){const c=window.__collection;c.calls++;c.potentialSlots+=this.pieces.length+this.shapes.length;return original.call(this);};});
 const cdp=await page.createCDPSession();await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:100});await cdp.send('Profiler.start');
 await page.evaluate(n=>window.__satFrames(n),frames);
 const {profile}=await cdp.send('Profiler.stop');
 const state=await page.evaluate(()=>({collection:window.__collection,vfx:window.__game.vfx.read(),time:window.__game.time,manualSeconds:window.__game.manualSeconds}));
 const byId=new Map(profile.nodes.map(n=>[n.id,n])),parent=new Map();for(const n of profile.nodes)for(const child of n.children??[])parent.set(child,n.id);
 const self=new Map(),inclusive=new Map();for(let i=0;i<profile.samples.length;i++){const id=profile.samples[i],us=profile.timeDeltas[i]??100;self.set(id,(self.get(id)??0)+us);for(let at=id;at!==undefined;at=parent.get(at))inclusive.set(at,(inclusive.get(at)??0)+us);}
 const functions=profile.nodes.map(n=>({function:n.callFrame.functionName||'(anonymous)',url:n.callFrame.url,line:n.callFrame.lineNumber+1,selfMs:+((self.get(n.id)??0)/1000).toFixed(2),inclusiveMs:+((inclusive.get(n.id)??0)/1000).toFixed(2)})).sort((a,b)=>b.selfMs-a.selfMs);
 const report={method:'CDP CPU diagnostic,100us sampling, readable build, collection call-counter wrapper; not timing directly comparable to unprofiled benchmark',sourceCommit:execFileSync('git',['-C',dirname(file),'rev-parse','HEAD'],{encoding:'utf8'}).trim(),runtimeDiff:execFileSync('git',['-C',dirname(file),'diff','--name-only','HEAD','--','src'],{encoding:'utf8'}).trim(),playerPath:file,playerSha256:createHash('sha256').update(readFileSync(file)).digest('hex'),dpr,seed,warmFrames:120,measuredFrames:frames,durationMs:(profile.endTime-profile.startTime)/1000,state,topSelf:functions.slice(0,40),collectionFunctions:functions.filter(f=>/collectDead|takePiece|takeShape|countedCollectDead/.test(f.function)),rawProfile:`${out}.cpuprofile`,errors};
 writeFileSync(`${out}.cpuprofile`,JSON.stringify(profile));writeFileSync(out,JSON.stringify(report,null,2)+'\n');assert.deepEqual(errors,[]);console.log(JSON.stringify({source:report.sourceCommit,collection:state.collection,collectionFunctions:report.collectionFunctions,topSelf:report.topSelf.slice(0,8)}));
 await context.close();
}finally{await browser.close();await pages.close();}
