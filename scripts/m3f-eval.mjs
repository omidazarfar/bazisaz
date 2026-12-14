#!/usr/bin/env node
// Observational evaluator for delivered static games, v2. Real Chromium, 390x844 touch, real touch taps only.
// Never injects state, never skips the clock, never edits the game. Game-specific *read-only* state adapters are declared per
// candidate (--adapter canvas|phaser|bazisaz) and are reported separately from the method-neutral checks.
//   node scripts/m3f-eval.mjs <index.html> --adapter <name> [--out f.json] [--seconds 60]
import {createRequire} from 'node:module';import {writeFileSync} from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {normaliseState,classifyPixelResponse,classifyStateResponse,classifyPlay,mergeVerdicts} from '../server/eval-classify.mjs';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const args=process.argv.slice(2);const file=args.find(a=>!a.startsWith('--')&&args[args.indexOf(a)-1]?.startsWith('--')!==true);
const opt=(k,d=null)=>args.includes('--'+k)?args[args.indexOf('--'+k)+1]:d;
const adapterName=opt('adapter','none'),out=opt('out'),seconds=Math.min(120,Number(opt('seconds',90)));
if(!file){console.error('usage: m3f-eval.mjs <index.html> --adapter canvas|phaser|bazisaz|none [--out f.json] [--seconds N]');process.exit(2);}
const ADAPTERS={
 canvas:()=>{const s=window.__g.s;return {state:s.state,lives:s.lives,lane:s.lane,t:s.t,score:s.score,by:window.__g.BY,hz:window.__g.objs().filter(o=>!o.hit&&o.type!=='coin').map(o=>({l:o.l,y:o.y}))};},
 phaser:()=>{const s=window.game.scene.scenes[0];return {state:s.state,lives:s.lives,lane:s.lane,t:s.t,score:s.score,by:BY,hz:(s.items||[]).filter(i=>i.o&&i.o.type!=='coin'&&i.s&&i.s.active!==false).map(i=>({l:i.o.lane,y:i.s.y}))};},
 bazisaz:()=>{const g=window.__game.getState();const v=g.variables;return {state:g.scene,lives:v.lives,lane:v.lane,t:v.time,score:v.score,by:680,hz:g.entities.filter(e=>(e.tags||[]).includes('hazard')&&e.visible).map(e=>({l:e.x>225?1:0,y:e.y}))};},
 none:()=>null};
const url=pathToFileURL(resolve(file)).href;
const deadline=Date.now()+(seconds*5+120)*1000; // hard bound for the whole evaluation (5 sequential strategies)
const b=await chromium.launch();
const killer=setTimeout(()=>{console.error('evaluator deadline exceeded');b.close().finally(()=>process.exit(3));},(seconds*5+150)*1000);
const result={schema:'bazisaz-m3f-eval/2',file,viewport:'390x844 touch',adapter:adapterName,evidence:{}};
try{
 const open=async()=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await ctx.newPage();p.__errors=[];p.__external=[];
  p.on('pageerror',e=>p.__errors.push(String(e.message).slice(0,200)));p.on('console',m=>{if(m.type()==='error')p.__errors.push('console: '+m.text().slice(0,160));});
  p.on('request',r=>{const u=r.url();if(!/^(file|data|blob):/.test(u))p.__external.push(u.slice(0,120));});
  await p.goto(url,{waitUntil:'load'});await p.waitForTimeout(1200);return p;};
 const read=async(p)=>{if(adapterName==='none')return null;try{const v=await p.evaluate(`(${ADAPTERS[adapterName].toString()})()`);return v?{...v,state:normaliseState(v.state)}:null;}catch{return null;}};
 // Screenshots are decoded to a 39x84 grayscale grid in a helper page (PNG bytes are compressed, so they cannot be compared directly).
 const helper=await (await b.newContext()).newPage();
 const shot=async(p)=>{const png=await p.screenshot({type:'png',clip:{x:0,y:0,width:390,height:844}});
  return helper.evaluate(async(b64)=>{const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode();const c=document.createElement('canvas');c.width=39;c.height=84;const x=c.getContext('2d');x.drawImage(img,0,0,39,84);const d=x.getImageData(0,0,39,84).data;const g=[];for(let i=0;i<d.length;i+=4)g.push((d[i]+d[i+1]+d[i+2])/3);return g;},png.toString('base64'));};
 const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>12)n++;return n/a.length;};
 // 1. method-neutral facts
 const p0=await open();
 const dim=await p0.evaluate(()=>({sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,canvases:document.querySelectorAll('canvas').length}));
 result.evidence.neutral={rendersCanvas:dim.canvases>0,fitsWidth:dim.sw<=392,noVerticalScroll:dim.sh<=846};
 // 2. input response with a no-input control (alternating matched 700 ms intervals, taps only once the game is in play)
 const tapAt=async(p)=>{await p.touchscreen.tap(195,500);};
 if(adapterName!=='none'){
  for(let i=0;i<6;i++){const s=await read(p0);if(s?.state==='play')break;await tapAt(p0);await p0.waitForTimeout(500);}
 }
 const pixControl=[],pixTap=[],stControl=[],stTap=[];
 for(let i=0;i<4;i++){
  for(const kind of ['control','tap']){
   const s0=await read(p0);if(adapterName!=='none'&&s0?.state!=='play'){await tapAt(p0);await p0.waitForTimeout(600);continue;}
   const a=await shot(p0);if(kind==='tap')await tapAt(p0);await p0.waitForTimeout(700);const b2=await shot(p0);const s1=await read(p0);
   (kind==='tap'?pixTap:pixControl).push(diff(a,b2));
   if(adapterName!=='none'&&s1?.state==='play')(kind==='tap'?stTap:stControl).push({before:s0?.lane,after:s1?.lane});
  }}
 result.evidence.inputResponse={
  pixel:{...classifyPixelResponse(pixControl,pixTap),note:'screenshot difference with a no-input control; animated games are usually inconclusive',control:pixControl.map(x=>+x.toFixed(4)),tap:pixTap.map(x=>+x.toFixed(4))},
  state:adapterName==='none'?{verdict:'unknown',reason:'no read-only adapter'}:{...classifyStateResponse(stControl,stTap),note:'read-only lane value before/after real taps vs matched no-input intervals'}};
 result.errors=[...new Set(p0.__errors)].slice(0,8);result.externalRequests=[...new Set(p0.__external)].slice(0,8);
 await p0.context().close();
 // 3. bounded real-input strategies, one at a time (parallel pages slow software-rendered games and distort them). Each only taps; loss/win/restart are read from the game.
 const strategies=[{name:'start-then-idle',every:null},{name:'tap-500ms',every:500},{name:'tap-800ms',every:800},{name:'tap-1200ms',every:1200},{name:'reactive-dodge',every:null,reactive:true}];
 const runs=[];for(const st of strategies){{
  const p=await open();const samples=[];const t0=Date.now();let lastTap=0,restartTried=false,taps=0,restarts=0;
  while(Date.now()-t0<seconds*1000&&Date.now()<deadline){
   const s=await read(p);if(s){const {hz,by,...rest}=s;samples.push({...rest,at:Date.now()-t0});}
   const now=Date.now();
   if(st.reactive&&s?.state==='win')break;
   if(!s||s.state==='title'||(s.state==='play'&&samples.length<3)){if(now-lastTap>700){await tapAt(p);lastTap=now;}}
   else if(s.state==='play'&&st.every&&now-lastTap>=st.every){await tapAt(p);lastTap=now;}
   else if(s.state==='play'&&st.reactive&&now-lastTap>=260){const by=s.by??680,band=h=>h.y>by-260&&h.y<by-30,mine=(s.hz||[]).some(h=>h.l===s.lane&&band(h)),other=(s.hz||[]).some(h=>h.l!==s.lane&&band(h));if(mine&&!other){await tapAt(p);lastTap=now;taps++;}}
   else if((s.state==='lose'||s.state==='win')&&(st.reactive?restarts<3:!restartTried)&&now-lastTap>900){await tapAt(p);lastTap=now;restartTried=true;restarts++;}
   else if(!st.reactive&&restartTried&&s.state==='play'&&samples.filter(x=>x.state==='play').length>1&&samples.some(x=>x.state==='lose'||x.state==='win')&&samples.at(-1).state==='play'&&samples.length>5&&Date.now()-lastTap>1500)break;
   await p.waitForTimeout(120);}
  const r={strategy:st.name,...classifyPlay(samples),samples:samples.length,finalState:samples.at(-1)?.state??null,reactiveTaps:st.reactive?taps:undefined,restartsAttempted:restarts,errors:[...new Set(p.__errors)].slice(0,4)};
  await p.context().close();runs.push(r);}}
 result.evidence.play={adapterNote:adapterName==='none'?'no read-only adapter: outcomes cannot be classified':'states read from the game, inputs were real touch taps only',runs,merged:mergeVerdicts(runs)};
}finally{clearTimeout(killer);await b.close();}
result.notes='Verified = observed through legitimate touch input. Unknown = not observed within the bounded strategies; never evidence of impossibility. Not evidence of fun.';
const text=JSON.stringify(result,null,1);if(out)writeFileSync(out,text+'\n');console.log(text);
