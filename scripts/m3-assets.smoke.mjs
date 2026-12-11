import assert from 'node:assert/strict';
import {Engine,blankGame} from './gametools.mjs';
const engine=new Engine();
const request={direction:{identity:'Tidal lanterns',palette:['#0a1424','#68e5ed','#ffd978'],shapes:'Faceted luminous buoys',exceptions:'Pink hazards retain accepted damage language'},assets:[{id:'pilot-original',author:'Project author',license:'LicenseRef-Project-Owner',usage:'Player buoy; original offline vector geometry',art:{width:64,height:64,shapes:[{kind:'ellipse',x:2,y:2,width:60,height:60,fill:{from:'#123642',to:'#68e5ed',vertical:true}},{kind:'polygon',points:[32,12,52,32,32,52,12,32],fill:'#b9ffff',stroke:'#ffffff',lineWidth:2}]}}]};
try{
 const p=blankGame('M3 assets');p.sound=false;
 const made=await engine.agent('authorArtPack',p,request);assert(!made.error,JSON.stringify(made));assert.equal(Object.keys(p.assets).length,0);assert.equal(made.assets[0].width,64);assert(made.project.assets['pilot-original'].src.startsWith('data:image/png;base64,'));
 assert.equal((await engine.agent('check',made.project)).problems.length,0);
 const origins=await engine.agent('provenance',made.project);assert.equal(origins.find(x=>x.key==='pilot-original').origin,'authored');
 const metadata=await engine.agent('inspectAssets',made.project,['pilot-original'],['metadata','provenance','palette','hash']);const row=metadata.results[0];assert(!row.error,JSON.stringify(row));assert.equal(row.measured.width,64);assert.equal(row.measured.height,64);assert.equal(row.provenance.status,'verified-original-vector');assert.equal(row.hash,made.assets[0].hash);assert(row.sampled.colors.length<=8);assert(row.sampled.transparencySeen);assert(!JSON.stringify(metadata).includes('base64,'));
 const bytes=JSON.stringify(made.project);const duplicate=await engine.agent('authorArtPack',made.project,request);assert.equal(duplicate.errors[0].code,'asset.id');assert.equal(JSON.stringify(made.project),bytes);
 const bad=structuredClone(request);bad.assets.push({...request.assets[0],id:'evil',art:{width:64,height:64,shapes:[{kind:'svg',src:'<svg onload="alert(1)"/>'}]}});const failed=await engine.agent('authorArtPack',p,bad);assert(failed.errors[0].path.includes('shapes'));assert.equal(Object.keys(p.assets).length,0);
 const tampered=structuredClone(made.project);tampered.assets['pilot-original'].provenance.art.shapes[0].fill='#ff0000';assert.equal((await engine.agent('provenance',tampered))[0].origin,'foreign');
 for(const source of ['https://evil/a.png','data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9IngiLz4=','data:image/png;base64,AAAA']){const invalid=structuredClone(p);invalid.assets.bad={type:'image',src:source};const r=await engine.agent('inspectAssets',invalid,['bad']);assert(r.results[0].error);}
 assert.equal((await engine.agent('inspectAssets',p,['missing'])).results[0].error.code,'asset.missing');assert.equal((await engine.agent('inspectAssets',p,['../escape'])).errors[0].code,'asset.query');
 const page=await engine.editor();
 const churn=await page.evaluate(async({project})=>{const create=window.createImageBitmap;let active=0,opened=0;window.createImageBitmap=async(...args)=>{const b=await create(...args);opened++;active++;const close=b.close.bind(b);b.close=()=>{active--;close();};return b;};try{for(let i=0;i<20;i++)await window.__editor.agent.inspectAssets(project,['pilot-original'],['palette']);return{active,opened};}finally{window.createImageBitmap=create;}},{project:made.project});assert.deepEqual(churn,{active:0,opened:20});
 const out=await engine.agent('web',made.project);assert(out.base64?.length>1000,'official exporter includes raster assets');
 console.log('M3 official assets: original pack, selective metadata/palette/hash/provenance, invalid/SVG/URL IDs, atomic rejection, tamper detection,20 bitmap closures and exporter passed.');
}finally{await engine.close();}
