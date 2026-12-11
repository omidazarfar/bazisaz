// Reproduce accepted-main unclosed bitmap using a deterministic ownership spy; not a heap/leak measurement.
import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{stripTypeScriptTypes}from'node:module';import{loadEngine}from'./catalogue/build.mjs';
const original=readFileSync(new URL('./fixtures/m3a/images-before.ts.txt',import.meta.url),'utf8'),js=stripTypeScriptTypes(original);
assert.equal(createHash('sha256').update(original).digest('hex'),'9f145d7304c40a3ad71780d8656c2e7195a5cefdc80f765de8f9962de047f33d','exact accepted-main source fixture');
const png=new Uint8Array(33);png.set([137,80,78,71,13,10,26,10]);new DataView(png.buffer).setUint32(8,13);png.set([73,72,68,82],12);new DataView(png.buffer).setUint32(16,1);new DataView(png.buffer).setUint32(20,1);const src='data:image/png;base64,'+Buffer.from(png).toString('base64');
const oldDocument=globalThis.document,oldBitmap=globalThis.createImageBitmap;let created=0,closed=0;
globalThis.createImageBitmap=async()=>{created++;return{width:1,height:1,close(){closed++;}}};globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>({drawImage(){}}),toDataURL:()=>src})};
let engine;try{
 const accepted=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));const file={size:33,type:'image/png',name:'local.png',arrayBuffer:async()=>png.buffer};await accepted.readImage(file,512);assert.equal(created,1);assert.equal(closed,0,'accepted implementation omitted close');
 engine=await loadEngine();const current=await engine.load('/src/editor/images.ts');created=closed=0;const image=await current.readImage(file,512);assert.equal(created,1);assert.equal(closed,1);assert.equal(image.sourceInfo.license,'unknown');assert.equal(image.sourceInfo.hash.length,64);
 await assert.rejects(current.readImage({...file,size:4194305},512),/4MiB/);await assert.rejects(current.readImage({...file,type:'image/svg+xml'},512));assert.equal(created,1,'unsafe/large input rejected before bitmap creation');
 console.log('M3 import: accepted-main missing bitmap close reproduced; corrected closure/source hash/unknown rights and pre-decode SVG/size rejection passed. No heap/phone claim.');
}finally{await engine?.close();globalThis.document=oldDocument;globalThis.createImageBitmap=oldBitmap;}
