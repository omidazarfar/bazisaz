import assert from 'node:assert/strict';
import {loadEngine,sampleProject} from './catalogue/build.mjs';
const engine=await loadEngine();
try{
 const {applyBatch,BATCH_LIMITS}=await engine.load('/src/editor/batch.ts');const p=sampleProject(),original=JSON.stringify(p),scene='level-1';
 const op=[{op:'addObject',scene,value:{id:'foe2',tags:['foe'],health:3}},{op:'addRule',scene,value:{id:'tap-foe',when:{type:'tapObject',target:{by:'id',id:'foe2'}},then:[{type:'damage',target:'first',amount:1}]}},{op:'addBehavior',scene,id:'foe2',value:{type:'mover',vx:50,vy:0,speedVariable:'',atEdge:'wrap'}},{op:'updateObject',scene,id:'foe2',changes:{touch:{padding:8}}}];
 const a=applyBatch(p,op);assert.equal(a.ok,true,JSON.stringify(a));assert.equal(a.applied,4);assert.equal(a.project.scenes[0].objects.at(-1).behaviors.length,1);assert.equal(JSON.stringify(p),original);
 assert.equal(applyBatch(p,op,{dryRun:true}).project,p);assert.ok(applyBatch(p,op,{dryRun:true}).preview.scenes[0].objects.some(o=>o.id==='foe2'));
 const broken=structuredClone(op);broken[1].value.then[0]={type:'moveTo',target:'first',x:10,y:20,space:'css'};const b=applyBatch(p,broken);assert.equal(b.ok,false);assert.equal(b.applied,0);assert.equal(b.errors[0].index,1);assert.equal(b.errors[0].path,'operations[1].value.then[0].space');assert.equal(b.errors[0].code,'validation.choice');assert.equal(JSON.stringify(p),original);
 // Forward references are validated after the complete transaction, not after each prefix.
 const staged=applyBatch(p,[op[1],op[0]]);assert.equal(staged.ok,true,JSON.stringify(staged));
 assert.equal(applyBatch(p,[{op:'updateObject',scene,id:'missing',changes:{x:1}}]).errors[0].code,'batch.missing');
 assert.equal(applyBatch(p,[{op:'addObject',scene:'absent',value:{id:'x'}}]).errors[0].path,'operations[0].scene');
 assert.equal(applyBatch(p,Array.from({length:BATCH_LIMITS.operations+1},()=>op[0])).ok,false);
 assert.equal(applyBatch(p,[{op:'addObject',scene,value:{id:'x',name:'x'.repeat(BATCH_LIMITS.bytes)}}]).errors[0].code,'batch.bytes');
 assert.equal(applyBatch(p,JSON.parse('[{"op":"updateScene","scene":"level-1","changes":{"__proto__":{"polluted":true}}}]')).ok,false);assert.equal({}.polluted,undefined);
 assert.equal(applyBatch(p,[{op:'updateObject',scene,id:'player',changes:{x:()=>1}}]).ok,false);
 assert.equal(applyBatch(p,[{op:'addObject',scene,value:{id:'enemy'}}]).errors[0].code,'batch.duplicate');
 const once=applyBatch(p,[{op:'addObject',scene,value:{id:'new'}}]);assert.equal(once.ok,true);const twice=applyBatch(once.project,[{op:'addObject',scene,value:{id:'new'},ifAbsent:true}]);assert.equal(twice.ok,true);assert.equal(twice.changed.length,0);
 assert.equal(applyBatch(p,[{op:'updateObject',scene,id:'player',changes:{x:()=>1}}]).errors[0].index,0);
 assert.equal(applyBatch(p,[{op:4}]).errors[0].code,'batch.op');
 const removed=applyBatch(p,[{op:'updateScene',scene,changes:{sky:null}}]);assert.equal(removed.ok,true);assert.equal('sky' in removed.project.scenes[0],false);
 const nullBehavior=applyBatch(p,[{op:'addObject',scene,value:{id:'null-behavior',behaviors:[null]}}]);assert.equal(nullBehavior.ok,false);assert.equal(nullBehavior.errors[0].path,'operations[0].value.behaviors[0]');
 assert.equal(applyBatch(p,[{op:'updateObject',scene,id:'player',changes:{x:1},value:{ignored:true}}]).errors[0].code,'batch.field');
 const {diagnoseProject}=await engine.load('/src/editor/diagnostics.ts');const view=diagnoseProject(p,{limit:1});assert.equal(view.valid,true);assert.ok(view.details.length<=1);const code=Object.keys(view.groups)[0];if(code)assert.ok(diagnoseProject(p,{codes:[code],limit:1}).details.every(n=>n.code===code));assert.throws(()=>diagnoseProject(p,{limit:0}));
 const ambiguous=applyBatch(p,[{op:'addRule',scene,value:{id:'needs-target',when:{type:'tapObject',target:{by:'id',id:'missing'}},then:[]}},{op:'updateRule',scene,id:'needs-target',changes:{note:'author annotation'}}]);assert.equal(ambiguous.ok,false);assert.equal(ambiguous.errors[0].index,null);assert.deepEqual(ambiguous.errors[0].relatedIndices,[0,1]);
 let deep={};for(let n=0;n<40;n++)deep={nested:deep};assert.equal(applyBatch(p,[{op:'updateObject',scene,id:'player',changes:{deep}}]).errors[0].code,'batch.depth');
 assert.equal(applyBatch(p,[{op:'setEffects',value:Array(33000).fill(0)}]).errors[0].code,'batch.nodes');
 const seq=applyBatch(p,[{op:'setSequences',scene,value:[{id:'one',steps:[{wait:1}]}]},{op:'setTutorials',scene,value:[]},{op:'setEffects',value:[]},{op:'updateScene',scene,changes:{background:'#112233'}}]);assert.equal(seq.ok,true,JSON.stringify(seq));
 console.log('F batch: transaction/rollback/paths/staging/bounds/security/idempotency/settings passed');
}finally{await engine.close();}
