// Matched F measurements on one machine. CPU submission is not GPU time or device FPS.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import os from 'node:os';
import {pathToFileURL} from 'node:url';
import {launch,openPage,root} from '../browser.mjs';
import {loadEngine} from '../catalogue/build.mjs';
import {maze} from './navigation-fixtures.mjs';
import {box,project} from './encounter-fixtures.mjs';
const args=process.argv.slice(2),opt=(n,d)=>args.includes(n)?args[args.indexOf(n)+1]:d;
const frames=Number(opt('--frames',240)),warm=Number(opt('--warm',60)),runs=Number(opt('--runs',3)),file=resolve(opt('--dist','dist'),'index.html');
for(const n of [frames,warm])assert.ok(Number.isInteger(n)&&n>=1&&n<=1800);assert.ok(runs>=1&&runs<=5);
assert.ok(opt('--out',null),'--out required');
const names=opt('--cases','nav100,navMoving100,navMoving300,navDoor100,vfxOrdinary,vfxSaturated').split(',');
const fixture=name=>{
 if(name.startsWith('nav')){
  const n=Number(name.match(/\d+/)[0]);assert.ok([10,100,300].includes(n));const p=maze(n,{moving:name.includes('Moving'),door:name.includes('Door')});
  const walls=p.scenes[0].objects.filter(o=>o.tags.includes('wall'));
  const safe=e=>walls.every(w=>e.x+e.width+24<=w.x||e.x-24>=w.x+w.width||e.y+e.height+24<=w.y||e.y-24>=w.y+w.height);
  // Explicit valid-start variant: do not accidentally benchmark agents initially embedded in pillars.
  let seed=19;const random=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
  for(const e of p.scenes[0].objects.filter(o=>o.tags.includes('foe')))if(!safe(e)){
   let found=false;for(let attempt=0;attempt<4096;attempt++){e.x=24+random()*(1952-e.width);const y0=random()<.5?24:394;e.y=y0+random()*(276-e.height-24);if(safe(e)){found=true;break;}}assert.ok(found);
  }
  assert.ok(p.scenes[0].objects.filter(o=>o.tags.includes('foe')).every(safe));return p;
 }
 assert.ok(['vfxOrdinary','vfxSaturated'].includes(name));
 const p=project('F matched VFX',{width:360,height:640,objects:[box('hero',160,500,40,40),...Array.from({length:40},(_,i)=>box('m'+i,20+i%10*32,60+Math.floor(i/10)*70,16,16,{behaviors:[{type:'mover',vx:60+i%7*10,vy:40,speedVariable:'',atEdge:'wrap'}]}))]},[]);Object.assign(p.meta,{width:360,height:640});return p;
};
const fixtures=Object.fromEntries(names.map(n=>[n,fixture(n)])),validator=await loadEngine();
try{for(const p of Object.values(fixtures))assert.deepEqual(validator.validate.validateProject(p,{strict:true}),[]);}finally{await validator.close();}
const browser=await launch(),results=[];
const provenance={revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),compiledSource:opt('--source',null),runtimeDiff:execFileSync('git',['diff','--name-only','HEAD','--','src'],{encoding:'utf8'}).trim(),playerSha256:createHash('sha256').update(readFileSync(file)).digest('hex')};
const checkpoint=()=>writeFileSync(opt('--out')+'.partial',JSON.stringify({incomplete:true,...provenance,frames,warm,runs,results},null,2)+'\n');
try{for(const name of names)for(let run=0;run<runs;run++){
 const p=fixtures[name],ctx=await browser.createBrowserContext();
 try{
  const {page,errors}=await openPage(ctx,pathToFileURL(file).href,{project:p,manual:true,freshStorage:true,viewport:{width:360,height:640},adaptiveGraphics:false});
  await(await page.waitForFunction(()=>Boolean(window.__game))).dispose();
  const row=await page.evaluate(async({name,warm,frames,fine})=>{
   const g=window.__game,nav=name.startsWith('nav'),v=g.vfx;let seed=7;v.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};
   let requested=0,aimCalls=0,drawCalls=0;const gl=g.app.renderer.gl;
   if(gl)for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])if(typeof gl[method]==='function'){const original=gl[method].bind(gl);gl[method]=(...a)=>{drawCalls++;return original(...a);};}
   const each=n=>{if(nav)return;if(name==='vfxSaturated'||n%6===0)for(const effect of name==='vfxSaturated'?['bigImpact','hitCritical']:['hit']){requested++;g.doActions([{type:'vfx',effect,at:{by:'id',id:'m'+n%40},toward:{by:'id',id:'hero'}}],{});}if(name==='vfxSaturated')v.attackWarning(g.entities[0],{x:300,y:520},.1,n%30/30,'#ff3344');};
   g.startProfile();for(let n=0;n<warm;n++){each(n);g.stepManualFrame(1/60);g.app.render();if(n%10===9)await new Promise(requestAnimationFrame);}
   const cold=nav?g.readNavigation():null;g.startProfile();requested=drawCalls=0;
   if(g.nav){const original=g.nav.aim.bind(g.nav);g.nav.aim=(...a)=>{aimCalls++;return original(...a);};}
   const detail={};
   if(fine&&g.nav)for(const method of ['beginStep','grid','classOf','field','stepOut','progress','follow','take','sweepSafe','dropFields']){const original=g.nav[method].bind(g.nav);detail[method]={calls:0,sum:0,worst:0};g.nav[method]=(...args)=>{const t=performance.now();try{return original(...args);}finally{const ms=performance.now()-t,r=detail[method];r.calls++;r.sum+=ms;r.worst=Math.max(r.worst,ms);}};}
   const before=v.read(),step=[],draw=[],active={particles:[],shapes:[],warnings:[],effects:[],ghosts:[],samples:[]},wallStart=performance.now();
   for(let n=0;n<frames;n++){
    const t=performance.now();each(n);g.stepManualFrame(1/60);const d=performance.now();g.app.render();const end=performance.now();step.push(d-t);draw.push(end-d);
    active.particles.push(v.pieces.length);active.shapes.push(v.shapes.length);active.warnings.push(v.warnings.length);active.effects.push(v.instances.length);active.ghosts.push(v.ghosts.length);let samples=0;for(const trail of v.trails.values())samples+=trail.count;active.samples.push(samples);
    if(n%10===9)await new Promise(requestAnimationFrame);
   }
   const wallMs=performance.now()-wallStart,profile=g.readProfile(),after=v.read();
   const stats=a=>{const s=[...a].sort((a,b)=>a-b);return{mean:a.reduce((x,y)=>x+y,0)/a.length,median:s[Math.floor(s.length*.5)],p95:s[Math.floor(s.length*.95)],worst:s.at(-1),count:s.length};};
   return{detail,step:stats(step),drawSubmission:stats(draw),wallMs,manualSeconds:frames/60,internalSteps:profile.steps,profile,coldNavigation:cold,navigation:nav?g.readNavigation():null,aimCalls,drawCalls,requestedEffects:requested,admittedEffects:after.started-before.started,dropped:Object.fromEntries(Object.keys(after.dropped).map(k=>[k,after.dropped[k]-before.dropped[k]])),active:Object.fromEntries(Object.entries(active).map(([k,a])=>[k,stats(a)])),finalVfx:after,entities:g.entities.length,blendModes:[...new Set([...v.pieces,...v.shapes].map(x=>(x.view??x.g??x.sprite)?.blendMode??'unknown'))]};
  },{name,warm,frames,fine:args.includes('--fine')});
  assert.deepEqual(errors,[]);assert.equal(row.step.count,frames);if(name.startsWith('nav'))assert.ok(row.aimCalls>0);
  const entry={name,run,fixtureSha256:createHash('sha256').update(JSON.stringify(p)).digest('hex'),...row};results.push(entry);checkpoint();console.log(JSON.stringify({name,run,step:row.step.mean,nav:row.navigation?.ms,draw:row.drawSubmission.mean,requested:row.requestedEffects,admitted:row.admittedEffects}));
 }finally{await ctx.close();}
}}finally{await browser.close();}
writeFileSync(opt('--out'),JSON.stringify({...provenance,incomplete:false,fine:args.includes('--fine'),method:'Sequential matched fixtures, manual1/60 frames (normally two1/120 substeps), CPU simulation/render submission excluding RAF pacing. NavMeter reports per manual frame, not internal substep. Count-only aim/GL draw wrappers present in all runs. Cosmetic VFX seed7; no gameplay RNG replacement. Not GPU time or phone FPS.',environment:{node:process.version,cpu:os.cpus()[0].model,platform:os.platform(),browser:'headless Chromium/Puppeteer/software GL'},frames,warm,runs,results},null,2)+'\n');
