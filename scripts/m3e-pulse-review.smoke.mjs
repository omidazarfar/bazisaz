// Actual official player, existing Pulse Harbor project; no automatic subjective evaluation.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {Engine} from './gametools.mjs';
const project=JSON.parse(readFileSync('examples/m3a-pulse-harbor.json','utf8'));
const engine=new Engine();let session;
try {
 const start=await engine.startPlaytest(project,{layout:'phone-portrait',seed:7,deterministic:true,profiling:false,reducedMotion:false});session=start.session;
 await engine.playtest('advance',{session,frames:2});
 const t0=performance.now();const state=await engine.playtest('quality',{session,mode:'state'});const stateMs=performance.now()-t0;
 const t1=performance.now();const result=await engine.playtest('quality',{session,mode:'screenshot',targets:['player','hint'],includeAttribution:true,includePixels:true,includeDesign:true,includeSignals:true});const fullMs=performance.now()-t1;
 const r=result.review;assert.equal(r.source.frame,2);assert.equal(r.coverage.visual,'sampled-not-perceptually-reviewed');assert.equal(r.renderedSample.status,'sampled');assert.equal(r.design.status,'advisory');assert(r.selectedTargets.some(x=>x.definition==='player'));assert.equal(r.source.image.sha256,r.renderedSample.imageSha256);
 const dir='test-output/m3e/pulse';mkdirSync(dir,{recursive:true});writeFileSync(dir+'/frame.png',result.png);writeFileSync(dir+'/review.json',JSON.stringify(r,null,2));
 console.log(JSON.stringify({ok:true,project:r.source.projectRevision,player:r.source.player,frame:r.source.frame,view:r.source.view,image:r.source.image,bytes:Buffer.byteLength(JSON.stringify(r)),stateBytes:Buffer.byteLength(JSON.stringify(state)),stateMs,fullMs,selected:r.selectedTargets,findings:r.findings.map(f=>({code:f.code,evidenceStrength:f.evidenceStrength})),design:r.design,attribution:r.attribution,renderedSample:r.renderedSample,limitation:'Screenshot sample and static design questions are not evidence of human perception or enjoyment.'}));
} finally {if(session)await engine.playtest('close',{session});await engine.close();}
