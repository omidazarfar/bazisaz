import assert from 'node:assert/strict';
import {loadEngine} from './catalogue/build.mjs';
const engine=await loadEngine();
try{
 const {artProblems}=await engine.load('/src/format/art.ts');
 const {assetBytes,headerMetadata}=await engine.load('/src/editor/assetIntelligence.ts');
 const art={width:64,height:64,shapes:[{kind:'ellipse',x:3,y:3,width:58,height:58,fill:'#68e5ed'}]};assert.deepEqual(artProblems(art),[]);
 const rejects=[{...art,width:Infinity},{...art,width:4096},{...art,shapes:[{...art.shapes[0],onclick:'run'}]},{...art,shapes:[{kind:'svg',src:'<svg onload="x"/>'}]},{...art,shapes:[{...art.shapes[0],fill:'url(https://evil)'}]},{...art,shapes:Array(97).fill(art.shapes[0])},{...art,shapes:[{kind:'polygon',points:[0,0,1,1,NaN,4],fill:'#000000'}]}];
 for(const a of rejects)assert(artProblems(a).length,JSON.stringify(a));
 let deep={};deep.deep=deep;assert(artProblems(deep).length);
 assert(artProblems({identity:'Harbor',palette:['#000000','#ffcc00']},'direction').length===0);
 assert(artProblems({identity:'Harbor',palette:['red']},'direction').length);
 for(const src of ['https://evil/a.png','file:///etc/passwd','../a.png','data:image/svg+xml;base64,PHN2Zy8+','data:image/png;base64,@@','data:image/png;base64,a'])assert.throws(()=>assetBytes(src));
 assert.throws(()=>headerMetadata(new Uint8Array(50),'image/png'));
 const png=new Uint8Array(33);png.set([137,80,78,71,13,10,26,10]);new DataView(png.buffer).setUint32(8,13);png.set([73,72,68,82],12);const d=new DataView(png.buffer);d.setUint32(16,8192);d.setUint32(20,8192);assert.throws(()=>headerMetadata(png,'image/png'),/4096/);
 const bmp=new Uint8Array(70),b=new DataView(bmp.buffer);bmp.set([66,77]);b.setUint32(2,70,true);b.setUint32(10,54,true);b.setUint32(14,40,true);b.setInt32(18,2,true);b.setInt32(22,2,true);b.setUint16(26,1,true);b.setUint16(28,32,true);assert.equal(headerMetadata(bmp,'image/bmp').width,2);assert.equal(assetBytes('data:image/bmp;base64,'+Buffer.from(bmp).toString('base64')).mime,'image/bmp');b.setUint32(30,1,true);assert.throws(()=>headerMetadata(bmp,'image/bmp'));
 const wav=new Uint8Array(48),v=new DataView(wav.buffer);const put=(p,s)=>wav.set([...s].map(c=>c.charCodeAt(0)),p);put(0,'RIFF');v.setUint32(4,40,true);put(8,'WAVE');put(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);put(36,'data');v.setUint32(40,4,true);
 assert.equal(headerMetadata(wav,'audio/wav').duration,.0005);v.setUint32(28,0,true);assert.throws(()=>headerMetadata(wav,'audio/wav'));
 console.log('M3 assets unit: safe art fields/bounds/finite inputs, cycle/SVG/URL rejection, decode dimensions and WAV metadata passed.');
}finally{await engine.close();}
