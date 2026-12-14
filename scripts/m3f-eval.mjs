#!/usr/bin/env node
// Method-neutral evaluator: opens a delivered static page in headless Chromium at 390x844 with touch,
// reports only what real browser execution shows. It never judges fun. Usage: node scripts/m3f-eval.mjs <index.html> [--out file.json]
import {createRequire} from 'node:module';import {writeFileSync} from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const file=process.argv[2];const out=process.argv.includes('--out')?process.argv[process.argv.indexOf('--out')+1]:null;
if(!file){console.error('usage: m3f-eval.mjs <index.html> [--out f.json]');process.exit(2);}
const url=pathToFileURL(resolve(file)).href;
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
const p=await ctx.newPage();const errors=[],external=[];
p.on('pageerror',e=>errors.push(String(e.message).slice(0,200)));
p.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text().slice(0,200));});
p.on('request',r=>{const u=r.url();if(!u.startsWith('file:')&&!u.startsWith('data:')&&!u.startsWith('blob:'))external.push(u.slice(0,120));});
const r={schema:'bazisaz-m3f-eval/1',file,viewport:'390x844 touch',checks:{}};
const snap=async()=>p.screenshot({type:'png'});
const hash=async()=>{const buf=await snap();let h=0;for(const x of buf)h=(h*31+x)|0;return {h,bytes:buf.length};};
await p.goto(url,{waitUntil:'load'}).catch(e=>errors.push('load: '+e.message));
await p.waitForTimeout(1500);
const dim=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,canv:[...document.querySelectorAll('canvas')].map(c=>({w:c.getBoundingClientRect().width,h:c.getBoundingClientRect().height}))}));
r.checks.rendersCanvas=dim.canv.length>0;r.checks.fitsWidth=dim.sw<=392;r.checks.noScrollOverflow=dim.sh<=846;
const a=await hash();await p.waitForTimeout(1200);const a2=await hash();r.checks.animatesWithoutInput=a.h!==a2.h;
const blank=await p.evaluate(()=>{const c=document.querySelector('canvas');if(!c)return null;try{const t=document.createElement('canvas');t.width=32;t.height=32;t.getContext('2d').drawImage(c,0,0,32,32);const d=t.getContext('2d').getImageData(0,0,32,32).data;const s=new Set();for(let i=0;i<d.length;i+=4)s.add(d[i]+','+d[i+1]+','+d[i+2]);return s.size;}catch(e){return -1;}});
r.checks.distinctColoursSample=blank;
// real touch taps at several places; compare frames before/after.
let responded=0;for(const [x,y] of [[195,400],[100,600],[300,300],[195,700]]){const before=await hash();await p.touchscreen.tap(x,y);await p.waitForTimeout(300);const after=await hash();if(before.h!==after.h)responded++;}
r.checks.tapChangedFrame=responded;
// idle 25s then tap, looking for any state change (loss / end) — only observable, never injected.
const frames=[];for(let i=0;i<6;i++){await p.waitForTimeout(4000);frames.push((await hash()).h);await p.touchscreen.tap(195,500).catch(()=>{});}
r.checks.distinctFramesDuring24sPlay=new Set(frames).size;
const text=await p.evaluate(()=>document.body.innerText.slice(0,600));r.visibleText=text;
r.errors=[...new Set(errors)].slice(0,10);r.externalRequests=[...new Set(external)].slice(0,10);
r.checks.noRuntimeErrors=errors.length===0;r.checks.noExternalRequests=external.length===0;
r.notes='Observation only: rendering, touch response, errors, offline. Not evidence of fun, fairness, win/loss/restart; those need the brief checklist and human evaluation.';
await b.close();const s=JSON.stringify(r,null,1);if(out)writeFileSync(out,s+'\n');console.log(s);
