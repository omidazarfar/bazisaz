import assert from 'node:assert/strict';
import {Engine} from './gametools.mjs';import {discrete} from './m3d-fixtures.mjs';
const engine=new Engine();let session;
try {const start=await engine.startPlaytest(discrete(),{seed:7,deterministic:true,profiling:false});session=start.session;
const r=await engine.playtest('quality',{session,targets:['button'],includeAttribution:true});console.log(JSON.stringify(r.attribution));assert.equal(r.attribution.status,'partial');assert.equal(r.attribution.rows[0].status,'measured');assert(r.attribution.rows[0].changedPixels>0);assert.equal(r.attribution.rows[0].restoredPixelMismatches,0);
await engine.playtest('close',{session});session=null;
for(const [opacity,expected] of [[1,0],[0,10000]]){const p=discrete();p.scenes[0].objects.push({...structuredClone(p.scenes[0].objects[0]),id:'overlay',z:10,opacity,visual:{kind:'rect',color:'#ffffff'}});const start=await engine.startPlaytest(p,{seed:7,deterministic:true,profiling:false});session=start.session;const out=await engine.playtest('quality',{session,targets:['button'],includeAttribution:true});assert.equal(out.attribution.rows[0].status,'measured');assert.equal(out.attribution.rows[0].changedPixels,expected);assert.equal(out.attribution.rows[0].restoredPixelMismatches,0);await engine.playtest('close',{session});session=null;}
console.log('PASS actual renderer: visible target, opaque cover, transparent cover, exact restored pixels');
}finally{if(session)await engine.playtest('close',{session});await engine.close();}
