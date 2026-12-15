#!/usr/bin/env node
// Renders every semantic identity in every theme to one contact-sheet PNG (visual inspection aid for M4.A).
//   node scripts/m4a-sheet.mjs [out.png] [--theme id] [--ids a,b,c]
import {createRequire} from 'node:module';import {mkdirSync,writeFileSync} from 'node:fs';import {dirname,resolve} from 'node:path';import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);const out=args.find(a=>!a.startsWith('--')&&!/^[a-z-]+(,[a-z-]+)*$/.test(a)&&args[args.indexOf(a)-1]?.startsWith('--')!==true)||'test-output/m4a/sheet.png';
const opt=k=>args.includes('--'+k)?args[args.indexOf('--'+k)+1]:null;
const {build}=await import('vite');
const built=await build({configFile:false,logLevel:'silent',root,build:{write:false,minify:false,lib:{entry:resolve(root,'src/format/presentation/_dev-entry.ts'),formats:['iife'],name:'MDev',fileName:'m'}}});
const code=(Array.isArray(built)?built[0]:built).output[0].code;
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1500,height:900}});
await p.setContent('<body style="margin:0;background:#888"><div id=o></div></body>');await p.addScriptTag({content:code});
const themes=opt('theme')?[opt('theme')]:null,ids=opt('ids')?opt('ids').split(','):null;
const info=await p.evaluate(({themes,ids,all})=>{const {compile,IDENTITIES,THEMES,rasterArt}=window.M;const o=document.getElementById('o');const rows=[];
 const TH=THEMES.filter(t=>!themes||themes.includes(t.id));
 for(const t of TH){const bg=document.createElement('div');bg.style.cssText=`display:flex;flex-wrap:wrap;gap:6px;padding:6px;background:${t.background};border-bottom:3px solid #000`;const lab=document.createElement('div');lab.style.cssText='width:100%;color:#fff;font:bold 13px sans-serif;text-shadow:0 0 3px #000';lab.textContent=t.id;bg.appendChild(lab);
  for(const d of IDENTITIES){if(ids&&!ids.includes(d.id))continue;for(const v of d.variants.slice(0,all?9:2)){try{const c=compile({identity:d.id,theme:t.id,variant:v});const img=new Image();img.src=rasterArt(c.art);const box=document.createElement('div');box.style.cssText='text-align:center;font:9px sans-serif;color:#fff;width:96px';const h=Math.min(96,c.height*0.6);img.style.cssText=`height:${h}px;max-width:94px;object-fit:contain`;box.appendChild(img);const cap=document.createElement('div');cap.textContent=d.id+(v!==d.variants[0]?'/'+v:'');box.appendChild(cap);bg.appendChild(box);rows.push({id:d.id,v,t:t.id,shapes:c.shapes,w:c.width,h:c.height});}catch(e){rows.push({id:d.id,v,t:t.id,error:String(e.message)});}}}
  o.appendChild(bg);}return rows;},{themes,ids,all:args.includes('--all')});
await p.waitForTimeout(400);mkdirSync(dirname(resolve(out)),{recursive:true});await p.screenshot({path:out,fullPage:true});await b.close();
const errs=info.filter(r=>r.error);console.log(`${info.length} renders, ${errs.length} errors, max shapes ${Math.max(...info.filter(r=>!r.error).map(r=>r.shapes))}`);errs.forEach(e=>console.log(e));
