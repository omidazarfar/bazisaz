// Real official player/Lab; this checks association and no-advance, not visual quality.
import assert from 'node:assert/strict';
import {Engine} from './gametools.mjs';
import {discrete} from './m3d-fixtures.mjs';
const engine=new Engine();let session;
try {
 const start=await engine.startPlaytest(discrete(),{layout:'phone-portrait',seed:7,deterministic:true});session=start.session;
 await engine.playtest('advance',{session,frames:2});
 const review=await engine.playtest('quality',{session});
 assert.equal(review.status,'partial');assert.equal(review.source.frame,2);assert.equal(review.source.run,start.run);assert.equal(review.source.projectRevision,start.projectRevision);assert.equal(review.coverage.visual,'not-evaluated');
 const observed=await engine.playtest('observe',{session,mode:'state',diagnostics:[]});assert.equal(observed.observation.frame,2);assert.equal(observed.observation.screenshots,0);
 console.log(JSON.stringify({ok:true,source:review.source,bytes:Buffer.byteLength(JSON.stringify(review)),findings:review.findings.length,limitations:review.limitations}));
} finally {if(session)await engine.playtest('close',{session});await engine.close();}
