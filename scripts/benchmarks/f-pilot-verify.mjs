// Parent-only native synthetic-touch checks against unchanged independent artifact bytes; sequential pages.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,extname,relative} from 'node:path';
import {launch} from '../browser.mjs';
const args=process.argv.slice(2),opt=(n,d)=>args.includes(n)?args[args.indexOf(n)+1]:d;
const root=resolve(opt('--root','/workspace/work/f-pilot')),out=resolve(opt('--out','test-output/f/pilot'));mkdirSync(out,{recursive:true});
const dirs={canvas:resolve(root,'canvas'),phaser:resolve(root,'phaser'),bazisaz:resolve(root,'bazisaz/web')};
for(const dir of Object.values(dirs))assert.ok(existsSync(resolve(dir,'index.html')),'artifact preflight');
const server=createServer((req,res)=>{try{const [method,...parts]=decodeURIComponent(new URL(req.url,'http://localhost').pathname).split('/').filter(Boolean),base=dirs[method];if(!base){res.writeHead(404).end();return;}const file=resolve(base,parts.join('/')||'index.html');if(relative(base,file).startsWith('..')){res.writeHead(403).end();return;}res.setHeader('content-type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png'})[extname(file)]??'application/octet-stream');res.end(readFileSync(file));}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await launch(),rows=opt('--resume',null)?JSON.parse(readFileSync(opt('--resume'),'utf8')).rows.filter(r=>r.checks.nativeLifecycle&&r.errors.length===0&&r.outside.length===0):[];
try{for(const method of opt('--methods','canvas,phaser,bazisaz').split(',')){
 const page=await browser.newPage(),errors=[],outside=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))outside.push(r.url());});
 try{
  await page.evaluateOnNewDocument(()=>{window.__pilotEvents=[];for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])window.addEventListener(type,e=>{if(window.__pilotEvents.length<32)window.__pilotEvents.push({type:e.type,id:e.pointerId,x:e.clientX,y:e.clientY});},{capture:true});});
  await page.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});await page.goto(origin+'/'+method+'/');await page.waitForSelector('canvas');await new Promise(r=>setTimeout(r,500));
  await page.evaluate(method=>{const c=document.querySelector('canvas');if(method==='canvas'){const ctx=c.getContext('2d'),f=ctx.fillText.bind(ctx),labels=new Map();ctx.fillText=(t,x,y,...a)=>{if(labels.size<32||labels.has(x+','+y))labels.set(x+','+y,String(t));return f(t,x,y,...a);};window.__pilotLabels=labels;}},method);
  const state=()=>page.evaluate(method=>{
   const canvas=document.querySelector('canvas'),b=canvas.getBoundingClientRect(),base={canvas:{x:b.x,y:b.y,width:b.width,height:b.height},events:window.__pilotEvents.slice()};
   if(method==='bazisaz'){const g=window.__game,p=g.entities.find(e=>e.def.id==='player'),s=g.observationState();return{...base,player:{x:p.x+p.width/2,y:p.y+p.height/2},screen:g.worldToScreen({x:p.x+p.width/2,y:p.y+p.height/2}),view:{...g.view},variables:s.variables,scene:s.scene,time:s.time};}
   if(method==='phaser'){const g=window.Phaser.GAMES?.[0],s=g?.scene?.scenes?.find(s=>s.player);return{...base,...(s?{player:{...s.player},sparks:s.collected,health:s.health,mode:s.mode}:{}),runtimeObservation:s?'Phaser runtime scene read, no mutation':'unavailable; screenshot/native event evidence only'};}
   const ctx=canvas.getContext('2d'),pixels=ctx.getImageData(0,120,360,470).data;let x=0,y=0,n=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]===130&&pixels[i+1]===244&&pixels[i+2]===219){x+=(i/4)%360;y+=Math.floor(i/4/360)+120;n++;}
   return{...base,player:n?{x:x/n,y:y/n}:null,labels:[...window.__pilotLabels.values()],runtimeObservation:'Visible player-color centroid and observed Canvas text calls; no game-state injection'};
  },method);
  const before=await state();await page.screenshot({path:resolve(out,method+'-initial.png')});
  const target=method==='canvas'?{x:64,y:535}:method==='phaser'?{x:52,y:497}:{x:63,y:498};
  const cdp=await page.createCDPSession();
  for(let attempt=0;attempt<(method==='canvas'?1:2);attempt++){
   const s=await state(),p=s.player??{x:180,y:550},screen=method==='bazisaz'?s.screen:p,view=method==='bazisaz'?s.view:{width:360,height:640};
   const point=q=>({x:s.canvas.x+q.x*s.canvas.width/view.width,y:s.canvas.y+q.y*s.canvas.height/view.height,id:1,radiusX:2,radiusY:2,force:.6});
   const targetScreen=method==='bazisaz'?await page.evaluate(p=>window.__game.worldToScreen(p),target):target;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(screen)]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point(targetScreen)]});await new Promise(r=>setTimeout(r,360));await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await new Promise(r=>setTimeout(r,350));
  }
  const after=await state();await page.screenshot({path:resolve(out,method+'-after-touch.png')});
  const row={method,viewport:{width:390,height:844},before,after,errors,outside,checks:{initialized:true,nativeLifecycle:after.events.some(e=>e.type==='pointerdown')&&after.events.some(e=>e.type==='pointerup'),movement:before.player&&after.player?Math.hypot(after.player.x-before.player.x,after.player.y-before.player.y)>20:null},limitations:'Synthetic browser touch, not physical phone. This short native probe is separate from author isolated logic/Lab tests; no human quality or cost claim.'};
  rows.push(row);writeFileSync(resolve(out,'parent-verification.partial.json'),JSON.stringify({incomplete:true,rows},null,2));assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);assert.equal(row.checks.nativeLifecycle,true);if(row.checks.movement!==null)assert.equal(row.checks.movement,true);console.log(method,JSON.stringify(row));await cdp.detach();
 }finally{await page.close();}
}}finally{await browser.close();await new Promise(r=>server.close(r));}
writeFileSync(resolve(out,'parent-verification.json'),JSON.stringify({incomplete:false,method:'Sequential unchanged artifact HTTP loads and actual CDP synthetic touch dispatch; read-only observations, no injected game state. Canvas text wrapper is test-only bounded instrumentation.',rows},null,2)+'\n');
