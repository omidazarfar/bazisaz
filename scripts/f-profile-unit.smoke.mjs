import assert from 'node:assert/strict';
import {loadEngine} from './catalogue/build.mjs';
const engine=await loadEngine();
try{
 const {ProfileSamples,PROFILE_LIMITS}=await engine.load('/src/runtime/profiling.ts');const p=new ProfileSamples();
 assert.deepEqual(p.read().categories,{});
 for(let n=1;n<=300;n++)p.add('step',n);
 const a=p.read().categories.step;assert.equal(a.count,300);assert.equal(a.retained,256);assert.equal(a.mean,150.5);assert.equal(a.median,172.5);assert.equal(a.p95,288);assert.equal(a.worst,300);assert.equal(a.windowMean,172.5);
 const copy=p.read();copy.categories.step.mean=0;assert.equal(p.read().categories.step.mean,150.5);
 assert.deepEqual(p.read(['absent']).categories,{});
 for(let n=0;n<40;n++)p.add('phase'+n,1);
 assert.equal(Object.keys(p.read().categories).length,PROFILE_LIMITS.categories);assert.equal(p.rejected,9);
 p.add('step',NaN);p.add('step',Infinity);p.add('step',-1);assert.equal(p.rejected,12);
 console.log('F profile: bounded distributions, isolation, selection and finite validation passed');
}finally{await engine.close();}
