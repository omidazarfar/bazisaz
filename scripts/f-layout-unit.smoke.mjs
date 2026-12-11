// Reservation policy: deterministic, finite candidates, defer if essential UI fills all space.
import assert from 'node:assert/strict';
import {loadEngine} from './catalogue/build.mjs';
const engine=await loadEngine();
try{
 const {placeNotice}=await engine.load('/src/runtime/callout.ts');
 const safe={x:12,y:12,width:336,height:616},size={width:300,height:104};
 const top=placeNotice(size,safe,[]);assert.deepEqual(top,{x:30,y:12,...size});
 const avoid=[{box:{x:0,y:0,width:360,height:80},label:'HUD',weight:2}];
 const bottom=placeNotice(size,safe,avoid);assert.equal(bottom.y,524);
 assert.deepEqual(placeNotice(size,safe,[],bottom),bottom,'keep a valid placement stable');
 assert.equal(placeNotice(size,safe,[{box:safe,label:'tutorial',weight:3}]),null);
 assert.equal(placeNotice({width:400,height:104},safe,[]),null);
 assert.equal(placeNotice(size,{x:12,y:12,width:336,height:60},[]),null);
 const p=(await import('./catalogue/build.mjs')).sampleProject();
 for(const type of ['moveTo','glide']){
  const a={type,target:{by:'id',id:'player'},x:600,y:100,space:'design',...(type==='glide'?{seconds:.1}:{})};
  p.scenes[0].rules[0].then=[a];assert.deepEqual(engine.validate.validateProject(p,{strict:true}),[]);
  a.space='css';assert.ok(engine.validate.validateProject(p,{strict:true}).some(x=>JSON.stringify(x).includes('space')));
 }
 console.log('F layout units: 10 passed');
}finally{await engine.close();}
