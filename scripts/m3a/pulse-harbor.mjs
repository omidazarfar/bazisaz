// A4 composition through official shared authoring calls; no game-runtime scripts or rules changed.
import{readFileSync,writeFileSync,mkdirSync}from'node:fs';import{resolve}from'node:path';import assert from'node:assert/strict';import{createHash}from'node:crypto';
import{Engine}from'../gametools.mjs';
const [source,out]=process.argv.slice(2);if(!source||!out)throw Error('Usage: node scripts/m3a/pulse-harbor.mjs <accepted game.json> <output folder>');
mkdirSync(out,{recursive:true});const baseline=JSON.parse(readFileSync(source,'utf8'));
const C={deep:'#0b1725',panel:'#173448',edge:'#36596c',cyan:'#68e5ed',gold:'#ffd978',pink:'#ff647c',white:'#e5ffff'};
const rect=(x,y,width,height,fill,more={})=>({kind:'rect',x,y,width,height,fill,...more}),ellipse=(x,y,width,height,fill,more={})=>({kind:'ellipse',x,y,width,height,fill,...more}),line=(points,stroke,opacity=.3)=>({kind:'line',points,stroke,opacity,lineWidth:1});
const poly=(points,fill,more={})=>({kind:'polygon',points,fill,...more});
const pilot=(active=false)=>({width:96,height:96,shapes:[ellipse(2,2,92,92,active?'#ffffff':C.cyan,{opacity:.12}),ellipse(8,8,80,80,C.deep,{stroke:active?'#ffffff':C.cyan,lineWidth:3}),poly([48,6,79,34,72,72,48,88,24,72,17,34],{from:active?'#ffffff':'#c3ffff',to:active?'#ddffff':'#2897b5',vertical:true},{stroke:active?'#ffffff':C.cyan,lineWidth:2}),poly([48,16,63,38,48,50,33,38],C.deep),ellipse(39,31,18,18,active?'#ffffff':C.cyan),rect(35,59,26,4,'#ffffff',{radius:2,opacity:.8}),rect(42,70,12,4,active?'#ffffff':C.gold,{radius:2})]});
const sentry={width:96,height:96,shapes:[ellipse(1,1,94,94,C.pink,{opacity:.12}),ellipse(9,9,78,78,C.deep,{stroke:C.pink,lineWidth:3}),poly([48,13,80,48,48,82,16,48],{from:'#ff91aa',to:'#92264e',vertical:true},{stroke:C.pink,lineWidth:2}),ellipse(33,33,30,30,C.deep),ellipse(40,40,16,16,'#ffe8ef'),line([12,48,25,48],C.pink,.9),line([71,48,84,48],C.pink,.9)]};
const floor={width:336,height:458,shapes:[rect(0,0,336,458,{from:'#162e40',to:'#091724',vertical:true},{radius:8}),rect(7,7,322,444,C.deep,{radius:6,stroke:C.edge,lineWidth:1}),ellipse(48,200,248,248,'#173848',{opacity:.15}),ellipse(88,240,168,168,'#244858',{opacity:.12})]};
for(let x=14;x<332;x+=28)floor.shapes.push(line([x,10,x,448],'#315269',.22));
for(let y=10;y<454;y+=28)floor.shapes.push(line([10,y,326,y],'#315269',.22));
for(let y=26;y<430;y+=56)for(let x=28;x<330;x+=56)floor.shapes.push(ellipse(x,y,2,2,C.cyan,{opacity:.18}));
const pack={direction:{identity:'Tidal lanterns — a quiet luminous harbor',palette:[C.deep,C.panel,C.edge,C.cyan,C.gold,C.pink,C.white],background:'Low-contrast depth gradient, chart grid and sparse lights',typography:'DM Sans; bold title, quiet instructions and gold progress',shapes:'Faceted pilot, circular sentry rings, circular gold sparks',characters:'Tiny navigational lanterns; distinct threat silhouettes',environment:'Static chart texture; existing exact thin walls stay readable',ui:'Preserve pull marker and white active cue',animation:'Existing state selects bright pilot; existing pulse and streak unchanged',exceptions:'Accepted pink damage and mint exit colors remain'},assets:[['harbor-chart',floor,'Static arena chart'],['pilot-idle',pilot(false),'Player normal state'],['pilot-active',pilot(true),'Player white aiming state'],['harbor-sentry',sentry,'Sentry hazard']].map(([id,art,usage])=>({id,art,usage,author:'Bazisaz project author',license:'LicenseRef-Project-Owner',sourceRevision:'M3A original vector composition; no external art'}))};
writeFileSync(resolve(out,'art-pack.json'),JSON.stringify(pack,null,2));
const engine=new Engine();try{
 const made=await engine.agent('authorArtPack',baseline,pack);assert(!made.error,JSON.stringify(made));
 const operations=[];for(const scene of baseline.scenes)for(const o of scene.objects){let visual;
  if(o.id==='floor')visual={kind:'image',asset:'harbor-chart'};
  else if(o.id==='player')visual={kind:'image',asset:'pilot-idle',frames:['pilot-active'],frameBy:'state'};
  else if(o.tags.includes('sentry'))visual={kind:'image',asset:'harbor-sentry'};
  else if(o.tags.includes('spark'))visual={...o.visual,shade:true,outline:'#fff2c4'};
  else if(o.tags.includes('wall')||o.id==='exit')visual={...o.visual,shade:true,outline:o.tags.includes('wall')?'#86acbe':'#547087'};
  else if(o.visual.kind==='text'&&(/title|headline|hud/.test(o.id)))visual={...o.visual,weight:'bold'};
  if(visual)operations.push({op:'updateObject',scene:scene.id,id:o.id,changes:{visual}});
 }
 const applied=await engine.agent('batch',made.project,operations);assert(applied.ok,JSON.stringify(applied));const improved=applied.project;
 const gameplay=p=>{const q=structuredClone(p);delete q.assets;delete q.meta.artDirection;for(const s of q.scenes)for(const o of s.objects)delete o.visual;return JSON.stringify(q);};assert.equal(gameplay(baseline),gameplay(improved),'only visual/asset/direction declarations changed');
 for(const id of ['aim','aim-label'])assert.deepEqual(improved.scenes[0].objects.find(o=>o.id===id),baseline.scenes[0].objects.find(o=>o.id===id),'accepted pull cue preserved exactly');
 assert.equal((await engine.agent('check',improved)).problems.length,0);assert((await engine.agent('provenance',improved)).every(a=>a.origin==='authored'));
 writeFileSync(resolve(out,'game.json'),JSON.stringify(improved,null,2));writeFileSync(resolve(out,'composition-evidence.json'),JSON.stringify({baselineSha256:createHash('sha256').update(readFileSync(source)).digest('hex'),gameplayDeclarationSha256:createHash('sha256').update(gameplay(baseline)).digest('hex'),gameplayDeclarationsEqual:true,pullCueDeclarationsEqual:true,objectCounts:baseline.scenes.map(s=>({scene:s.id,objects:s.objects.length,rules:s.rules.length})),operations:operations.length,nonVisualChanges:[],assets:made.assets},null,2));
 console.log('Official art pack + atomic visual batch + strict provenance; gameplay declarations and pull cues identical.');
}finally{await engine.close();}
