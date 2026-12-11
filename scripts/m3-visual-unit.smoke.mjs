import assert from'node:assert/strict';import{loadEngine}from'./catalogue/build.mjs';import{box,project}from'./benchmarks/encounter-fixtures.mjs';
const engine=await loadEngine();try{
 const{visualNotes}=await engine.load('/src/editor/visualNotes.ts');const{validateProject}=engine.validate;
 const p=project('Visual notes',{width:360,height:640,objects:[box('label',500,100,10,10,{fixed:true,tags:['hud'],visual:{kind:'text',text:'Score',color:'#ffffff',size:8}})]});
 p.meta.width=360;p.meta.height=640;const notes=visualNotes(p);assert(notes.some(n=>n.id==='visual-tiny-ui'));assert(notes.some(n=>n.id==='visual-outside-design'));assert(notes.every(n=>n.confidence!=='high'),'layout notes remain heuristic');
 p.scenes[0].objects[0].visual.size=16;p.scenes[0].objects[0].x=100;assert(!visualNotes(p).length);
 p.meta.artDirection={identity:'Distinct',palette:['#000000','#ffd978'],exceptions:'Enemy pink is intentional'};assert(!validateProject(p,{strict:true}).length);p.meta.artDirection.palette=['red'];assert(validateProject(p,{strict:true}).some(x=>x.includes('meta.artDirection.palette')));
 p.meta.artDirection=undefined;p.assets.bad={type:'image',src:'data:image/png;base64,AAAA',sourceInfo:{method:'editor-import',source:'unknown.png',license:'unknown'}};const assetNotes=visualNotes(p);assert(assetNotes.some(n=>n.id==='visual-asset-rights'));assert(assetNotes.some(n=>n.id==='visual-asset-inspection'));
 for(let i=0;i<100;i++)p.scenes[0].objects.push({...p.scenes[0].objects[0],id:'tiny'+i,x:500,visual:{kind:'text',text:'tiny',color:'#fff',size:2}});assert.equal(visualNotes(p).length,24);
 console.log('M3 visual notes: bounded actionable rights/media/tiny/offscreen notes, advisory art direction and exact error path passed; no beauty score.');
}finally{await engine.close();}
