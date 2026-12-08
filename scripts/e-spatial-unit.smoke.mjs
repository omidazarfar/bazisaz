import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {loadEngine} from './catalogue/build.mjs';
const engine=await loadEngine();let passed=0;
try{
 const {Contacts}=await engine.load('/src/runtime/contacts.ts'),{SpatialQueries,castAabb,spatialProblem}=await engine.load('/src/runtime/spatial.ts');
 const rect=(id,x,y,w=20,h=20,more={})=>({id,x,y,width:w,height:h,angle:0,alive:true,visible:true,contactStamp:0,def:{id:String(id),tags:['enemy'],...more}});
 const create=(entities)=>{const contacts=new Contacts(),groups=new Map();for(const e of entities)for(const t of e.def.tags){const a=groups.get(t)??[];a.push(e);groups.set(t,a);}return{contacts,spatial:new SpatialQueries(()=>entities,contacts,t=>groups.get(t)??[],e=>e.id)};};
 const test=(name,fn)=>{fn();console.log('PASS',name);passed++;};
 test('AABB cast fractions/contact normals in four directions',()=>{
  const a={x:0,y:0,width:10,height:10},b={x:30,y:0,width:20,height:20};let h=castAabb(a,100,0,b);assert.equal(h.fraction,.2);assert.equal(h.normalX,-1);assert.equal(h.x,30);
  h=castAabb({x:100,y:0,width:10,height:10},-100,0,b);assert.equal(h.fraction,.5);assert.equal(h.normalX,1);
  h=castAabb(a,0,100,{x:0,y:30,width:20,height:20});assert.equal(h.fraction,.2);assert.equal(h.normalY,-1);
  h=castAabb({x:0,y:100,width:10,height:10},0,-100,{x:0,y:30,width:20,height:20});assert.equal(h.normalY,1);
 });
 test('diagonal narrow obstacle and starting-overlap policy',()=>{const a={x:0,y:0,width:10,height:10};assert.equal(castAabb(a,100,100,{x:50,y:50,width:2,height:2}).fraction,.4);const b={x:5,y:5,width:20,height:20};assert.equal(castAabb(a,100,0,b).initialOverlap,true);assert.equal(castAabb(a,100,0,b).normalX,0);assert.equal(castAabb(a,100,0,b,'ignore'),null);});
 test('boundary moving away or parallel is not a new block',()=>{const b={x:20,y:0,width:20,height:20};assert.equal(castAabb({x:10,y:0,width:10,height:10},-50,0,b),null);assert.equal(castAabb({x:10,y:0,width:10,height:10},0,50,b),null);assert.equal(castAabb({x:10,y:0,width:10,height:10},50,0,b).fraction,0);});
 test('all six query primitives, masks, sensors and exclusions',()=>{const es=[rect(1,100,100,20,20,{queryLayer:2}),rect(2,200,100,20,20,{queryLayer:4,querySensor:true}),rect(3,300,100,20,20,{tags:['wall']})],{spatial}=create(es);
  assert.equal(spatial.query({kind:'point',x:110,y:110}).hits[0].entity.id,1);
  assert.equal(spatial.query({kind:'radius',x:80,y:110,radius:20}).hits[0].distance,20);
  assert.equal(spatial.query({kind:'aabb',x:80,y:80,width:50,height:50}).hits.length,1);
  assert.deepEqual(spatial.query({kind:'segment',x:0,y:110,toX:400,toY:110,mask:2}).hits.map(h=>h.entity.id),[1]);
  assert.deepEqual(spatial.query({kind:'ray',x:0,y:110,directionX:1,directionY:0,length:400,includeSensors:false,excludeTags:['wall']}).hits.map(h=>h.entity.id),[1]);
  assert.equal(spatial.query({kind:'sweep',x:0,y:100,width:10,height:10,toX:400,toY:100}).hits[0].fraction,.225);
 });
 test('stable near-equal fraction order and truthful bounded results',()=>{const es=Array.from({length:100},(_,i)=>rect(100-i,100+i*1e-10,100));const {spatial}=create(es);const r=spatial.query({kind:'segment',x:0,y:110,toX:200,toY:110,limit:8});assert.deepEqual(r.hits.map(h=>h.entity.id),[1,2,3,4,5,6,7,8]);assert.equal(r.truncated,true);});
 test('incremental grid sees interleaved movement and removal',()=>{const e=rect(1,100,100),{contacts,spatial}=create([e]);assert.equal(spatial.query({kind:'point',x:110,y:110}).hits.length,1);e.x=800;contacts.moved(e);assert.equal(spatial.query({kind:'point',x:810,y:110}).hits.length,1);assert.equal(spatial.query({kind:'point',x:110,y:110}).hits.length,0);e.alive=false;contacts.moved(e);assert.equal(spatial.query({kind:'point',x:810,y:110}).hits.length,0);assert.equal(contacts.builds,1);});
 test('oversized colliders do not allocate a huge grid',()=>{const {spatial}=create([rect(1,-100000,-100000,200000,200000)]);assert.equal(spatial.query({kind:'point',x:0,y:0}).hits.length,1);});
 test('query inputs reject nonfinite/oversized/unsupported combinations',()=>{for(const q of [{kind:'point',x:NaN,y:0},{kind:'point',x:0,y:0,toX:1},{kind:'radius',x:0,y:0,radius:5000},{kind:'ray',x:0,y:0,directionX:0,directionY:0,length:100},{kind:'segment',x:0,y:0,toX:10000,toY:0}])assert.ok(spatialProblem(q));});
 test('moving-target crossing between poses is explicitly not relative-body TOI',()=>{assert.equal(castAabb({x:0,y:0,width:10,height:10},200,0,{x:100,y:100,width:10,height:10}),null);});
 if(process.argv.includes('--bench')){
  const rows=[];for(const n of [10,100,300]){const es=Array.from({length:n},(_,i)=>rect(i+1,i%20*40,Math.floor(i/20)*40)),{spatial}=create(es),times=[];let hits=0;
   for(let i=0;i<1200;i++){const q={kind:'sweep',x:0,y:i%15*40,width:12,height:12,toX:800,toY:i%15*40,limit:64};assert.equal(spatialProblem(q),null);const t=performance.now();const r=spatial.query(q);if(i>=200)times.push(performance.now()-t);hits+=r.hits.length;}
   times.sort((a,b)=>a-b);rows.push({objects:n,queries:1000,warmQueries:200,meanMs:times.reduce((a,b)=>a+b)/times.length,p95Ms:times[Math.floor(times.length*.95)],worstMs:times.at(-1),hitsIncludingWarm:hits});}
  const result={method:'Node/Vite source-module analytic queries, existing grid; no browser/GPU/phone timing',rows};const out=process.argv[process.argv.indexOf('--bench')+1];if(out)writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
 }
}finally{await engine.close();}
console.log(`E spatial unit: ${passed} passed`);
