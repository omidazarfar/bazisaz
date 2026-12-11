// Reuse the official persistent Lab for a matched input trace; no state injection, solver or second screenshot pipeline.
import{readFileSync,writeFileSync,mkdirSync}from'node:fs';import{resolve}from'node:path';import assert from'node:assert/strict';import{Engine}from'../gametools.mjs';
const[beforeFile,afterFile,out]=process.argv.slice(2);if(!beforeFile||!afterFile||!out)throw Error('Usage: compare-pulse.mjs <before.json> <after.json> <evidence folder>');mkdirSync(out,{recursive:true});
const recording=JSON.parse(readFileSync(new URL('../../docs/milestones/evidence/f/pilot/bazisaz-author-lab-recording.json',import.meta.url)));
const keys=['frame','type','code','frames','x','y','version','pointerId','space','toX','toY','points','release'];
const inputs=recording.inputs.filter(e=>e.dispatched).map(e=>Object.fromEntries(keys.filter(k=>e[k]!==undefined).map(k=>[k,e[k]])));
const frames=[0,...recording.observations.map(o=>o.frame)],shots=new Set([0,94,792]),results=[];
const engine=new Engine();try{
 for(const[label,file]of[['original',beforeFile],['visual',afterFile]]){
  const p=JSON.parse(readFileSync(file)),start=await engine.startPlaytest(p,{layout:'design',fps:60,profiling:false});const session=start.session,rows=[],images=[];let frame=0;
  try{for(const next of frames){if(next>frame){await engine.playtest('advance',{session,frames:next-frame,inputs:inputs.filter(e=>e.frame>=frame&&e.frame<next)});frame=next;}
    const r=await engine.playtest('observe',{session,mode:shots.has(frame)?'screenshot':'state',limit:32,variables:['hp','sparks','ready','aiming'],fields:['definition','x','y','width','height','vx','vy','visible','health','values'],diagnostics:[]}),o=r.observation;
    rows.push({frame:o.frame,scene:o.scene,sceneTime:o.sceneTime,variables:o.variables,entities:o.entities.map(({instance,unavailable,...e})=>e).sort((a,b)=>a.definition.localeCompare(b.definition))});
    if(r.png){const name=`${label}-${frame}.png`;writeFileSync(resolve(out,name),r.png);images.push({file:name,frame:o.frame,run:o.run,projectRevision:o.projectRevision,camera:o.camera,view:o.view,image:o.image});}
   }
   assert.equal(rows.find(r=>r.frame===694).scene,'won');assert.equal(rows.find(r=>r.frame===2362).scene,'lost');assert.equal(rows.at(-1).scene,'level-1');assert.equal(rows.at(-1).variables.hp,3);assert.equal(rows.find(r=>r.frame===792).variables.aiming,1);
   results.push({label,rows,images});
  }finally{await engine.playtest('close',{session});}
 }
 assert.deepEqual(results[0].rows,results[1].rows,'same official inputs produce same positions/health/values/scene transitions; render fields excluded');
 const result={equal:true,framesAdvancedPerBuild:2402,inputsPerBuild:inputs.length,stateSamplesPerBuild:frames.length,screenshotCountPerBuild:shots.size,source:'Unchanged F recorded official inputs; version/run metadata stripped before rescheduling',verification:'Sequential official Lab, manual clock, no state injection; declared gameplay comparison separate',environment:'Headless Chromium synthetic input; not a physical phone, GPU timing or human enjoyment test',results};writeFileSync(resolve(out,'comparison.json'),JSON.stringify(result,null,2));console.log('Matched Pulse Harbor:263 inputs/2402 frames per build, all sampled mechanical state/win/loss/retries equal;6 associated official PNGs.');
}finally{await engine.close();}
