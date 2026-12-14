// M3.F benchmark infrastructure: offline, deterministic, no model or browser. Mocked data only; no result here is a measurement.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {benchmarkTrial,checkBenchmarkTrial,checkRatings,acceptance,aggregate,checkSet,report,trialId,blindAssignment,shuffle,disclosureClues,targets,RATING_KEYS,ACCEPTANCE} from '../server/benchmark.mjs';
let passed=0;const check=(name,fn)=>{fn();passed++;console.log('PASS '+name);};
const paths=(errors)=>errors.map(e=>e.path);
const make=(method='bazisaz',rep=1,patch=null)=>{const t=benchmarkTrial({brief:'Original brief',briefId:'b1',method,repetition:rep});t.trialId=trialId(t);patch?.(t);return t;};
const good=(rating)=>Object.fromEntries(RATING_KEYS.map(k=>[k,rating]));
const usage=(t,i,c,o,r,total,cost)=>{Object.assign(t.usage,{provider:'p',model:'m',modelVersion:'1',attribution:'exact-per-trial',evidence:'receipt R-1',inputTokens:i,cachedInputTokens:c,outputTokens:o,reasoningTokens:r,totalReportedTokens:total,costAmount:cost??null,currency:cost==null?null:'USD',costBasis:cost==null?null:'provider-receipt'});};
const done=(t,{sat=5,total=5,defects=0,ratings=null,playable=true}={})=>{Object.assign(t.outcome,{status:'completed',playable,functionalSatisfied:sat,functionalTotal:total,criticalDefects:defects});t.human.ratings=ratings;};

check('a fresh trial is valid, wraps the M3.0 manifest and leaves every unknown null',()=>{
 const t=make();assert.deepEqual(checkBenchmarkTrial(t),[]);assert.equal(t.manifest.version,1);assert.equal(t.usage.costAmount,null);assert.equal(t.usage.inputTokens,null);assert.equal(t.behavior.turns,null);assert.equal(t.human.ratings,null);assert.equal(t.outcome.status,'pending');
});
check('manifest rules still apply inside a trial (unknown field, bad method, mismatched method)',()=>{
 let t=make();t.manifest.extra=1;assert(paths(checkBenchmarkTrial(t)).some(p=>p.startsWith('manifest')));
 t=make();t.method='nonsense';assert(paths(checkBenchmarkTrial(t)).includes('method'));
 t=make();t.manifest.method='canvas';assert(paths(checkBenchmarkTrial(t)).includes('manifest.method'));
 t=make();t.surprise=1;assert(paths(checkBenchmarkTrial(t)).includes('surprise'));
 const m=make();delete m.usage;assert(paths(checkBenchmarkTrial(m)).includes('usage'));
});
check('usage accounting: cached is inside input, reasoning inside output, total is input+output',()=>{
 let t=make();usage(t,1000,400,300,100,1300);assert.deepEqual(checkBenchmarkTrial(t),[]);
 t=make();usage(t,1000,1200,300,100,1300);assert(paths(checkBenchmarkTrial(t)).includes('usage.cachedInputTokens'));
 t=make();usage(t,1000,400,300,350,1300);assert(paths(checkBenchmarkTrial(t)).includes('usage.reasoningTokens'));
 t=make();usage(t,1000,400,300,100,1800);assert(paths(checkBenchmarkTrial(t)).includes('usage.totalReportedTokens'),'adding cached/reasoning again is rejected');
 t=make();usage(t,null,null,null,null,217237);t.usage.attribution='platform-reported-total';assert.deepEqual(checkBenchmarkTrial(t),[],'a platform total without a split is allowed and stays a total');
});
check('reported usage or cost needs evidence, attribution, currency and a basis; a calculated cost needs pricing provenance',()=>{
 let t=make();t.usage.inputTokens=10;assert(paths(checkBenchmarkTrial(t)).includes('usage.evidence'));
 t=make();t.usage.inputTokens=10;t.usage.evidence='r';assert(paths(checkBenchmarkTrial(t)).includes('usage.attribution'));
 t=make();usage(t,10,0,10,0,20,0.5);t.usage.currency=null;assert(paths(checkBenchmarkTrial(t)).includes('usage.currency'));
 t=make();usage(t,10,0,10,0,20,0.5);t.usage.costBasis=null;assert(paths(checkBenchmarkTrial(t)).includes('usage.costBasis'));
 t=make();usage(t,10,0,10,0,20,0.5);t.usage.costBasis='calculated-from-tokens';assert(paths(checkBenchmarkTrial(t)).includes('usage.costBasis'),'calculated cost without pricing source/date');
 t.usage.pricingSource='published price list';t.usage.pricingDate='2026-12-14';assert.deepEqual(checkBenchmarkTrial(t),[]);
 t=make();usage(t,10,0,10,0,20,-1);assert(paths(checkBenchmarkTrial(t)).includes('usage.costAmount'));
 t=make();usage(t,10,0,10,0,20,Infinity);assert(paths(checkBenchmarkTrial(t)).includes('usage.costAmount'));
});
check('behavior and infrastructure bounds: negative/non-finite counts, delivered > produced, intervention and sample limits',()=>{
 let t=make();t.behavior.toolCalls=-1;assert(paths(checkBenchmarkTrial(t)).includes('behavior.toolCalls'));
 t=make();t.behavior.toolCalls=1.5;assert(paths(checkBenchmarkTrial(t)).includes('behavior.toolCalls'));
 t=make();t.behavior.toolResponseBytes=100;t.behavior.responseBytesDelivered=200;assert(paths(checkBenchmarkTrial(t)).includes('behavior.responseBytesDelivered'));
 t=make();t.behavior.humanInterventions=Array.from({length:40},()=>({reason:'x'}));assert(paths(checkBenchmarkTrial(t)).includes('behavior.humanInterventions'));
 t=make();t.behavior.contextSamples=[{seconds:1,tokens:-5}];assert(paths(checkBenchmarkTrial(t)).includes('behavior.contextSamples'));
 t=make();t.infrastructure.coldStartSeconds=NaN;assert(paths(checkBenchmarkTrial(t)).includes('infrastructure.coldStartSeconds'));
 t=make();t.infrastructure.cleanupOk='yes';assert(paths(checkBenchmarkTrial(t)).includes('infrastructure.cleanupOk'));
 t=make();t.manifest.brief='x'.repeat(200000);assert(checkBenchmarkTrial(t).length,'resource limit: an oversized record is refused');
 t=make();t.limitations=Array.from({length:20},()=>'x');assert(paths(checkBenchmarkTrial(t)).includes('limitations'));
});
check('outcome rules: completed needs a playable verdict; counts cannot exceed totals; interrupted and failed are valid records',()=>{
 let t=make();t.outcome.status='completed';assert(paths(checkBenchmarkTrial(t)).includes('outcome.playable'));
 t=make();t.outcome.functionalSatisfied=6;t.outcome.functionalTotal=5;assert(paths(checkBenchmarkTrial(t)).includes('outcome.functionalSatisfied'));
 for(const s of ['failed','interrupted']){t=make();t.outcome.status=s;assert.deepEqual(checkBenchmarkTrial(t),[]);}
 t=make();t.outcome.status='done';assert(paths(checkBenchmarkTrial(t)).includes('outcome.status'));
});
check('human ratings: 1-5 or null (not evaluated); unknown criteria, 0, 6, decimals and strings are rejected; nothing is inferred',()=>{
 assert.deepEqual(checkRatings(null),[]);assert.deepEqual(checkRatings(good(4)),[]);assert.deepEqual(checkRatings({enjoyment:null,sound:null}),[]);
 for(const bad of [0,6,3.5,'4',NaN])assert(checkRatings({enjoyment:bad}).length,`rejects ${bad}`);
 assert(checkRatings({surprise:3}).length);assert(checkRatings([]).length);assert.equal(RATING_KEYS.length,15);
 const t=make();t.human.ratings={enjoyment:9};assert(checkBenchmarkTrial(t).some(e=>e.path.startsWith('human.ratings')));
});
check('acceptance is predeclared, never inferred, and unknown when evidence is missing',()=>{
 let t=make();assert.equal(acceptance(t).accepted,null,'M3F-Final: a pending trial is unknown, not rejected (was asserted false before the unknown-vs-rejected correction)');
 t=make();done(t,{ratings:good(4)});assert.equal(acceptance(t).accepted,true);
 t=make();done(t,{ratings:null});assert.equal(acceptance(t).accepted,null,'no ratings: unknown, not false and not true');
 t=make();done(t,{sat:4,total:5,ratings:good(5)});assert.equal(acceptance(t).accepted,false,'a missing requirement cannot be rescued by ratings');
 t=make();done(t,{defects:1,ratings:good(5)});assert.equal(acceptance(t).accepted,false);
 t=make();done(t,{defects:null,ratings:good(5)});assert.equal(acceptance(t).accepted,null);
 t=make();done(t,{ratings:good(3)});assert.equal(acceptance(t).accepted,false,'mean 3.0 is below 3.5');
 t=make();done(t,{ratings:{...good(4),enjoyment:2}});assert.equal(acceptance(t).accepted,false,'low enjoyment blocks acceptance even with a high mean');
 t=make();done(t,{ratings:{...good(4),enjoyment:null}});assert.equal(acceptance(t).accepted,null,'an unrated enjoyment is unknown');
 const few=Object.fromEntries(RATING_KEYS.slice(0,ACCEPTANCE.minRatedCriteria-1).map(k=>[k,5]));t=make();done(t,{ratings:few});assert.equal(acceptance(t).accepted,null,'too few criteria rated');
 t=make();done(t,{ratings:{...good(4),sound:null}});assert.equal(acceptance(t).accepted,true,'a not-applicable criterion does not block acceptance');
});
check('aggregation: hand-computed counts, rates and sums; failed and interrupted attempts stay in denominators and cost',()=>{
 const a=make('bazisaz',1);done(a,{ratings:good(4)});usage(a,1000,0,500,0,1500,2);a.manifest.seconds.authoring=600;
 const b=make('bazisaz',2);b.outcome.status='failed';usage(b,800,0,200,0,1000,1);b.manifest.seconds.authoring=900;
 const c=make('bazisaz',3);c.outcome.status='interrupted';usage(c,100,0,50,0,150,0.5);c.manifest.seconds.authoring=300;
 const g=aggregate([c,a,b]).bazisaz;
 assert.equal(g.attempts,3);assert.equal(g.completed,1);assert.equal(g.failedOrInterrupted,2);assert.equal(g.accepted,1);
 assert.equal(g.rates.accepted,rate3(1,3));assert.equal(g.cost.total.value,3.5);assert.equal(g.cost.perAccepted.value,3.5,'all three attempts are charged to the one accepted game');
 assert.equal(g.tokens.total.value,2650);assert.equal(g.tokens.perAccepted.value,2650);assert.equal(g.seconds.authoring.value,1800);
 function rate3(n,d){return Math.round(1e6*n/d)/1e6;}
});
check('zero accepted games: cost per accepted is undefined (unbounded), never zero',()=>{
 const a=make();done(a,{ratings:good(2)});usage(a,10,0,10,0,20,1);const g=aggregate([a]).bazisaz;
 assert.equal(g.accepted,0);assert.equal(g.cost.perAccepted.value,null);assert(/undefined|unbounded/.test(g.cost.perAccepted.reason));assert.equal(g.tokens.perAccepted.value,null);
});
check('incomplete evidence: a missing cost for one attempt blocks a cost-per-accepted figure instead of understating it',()=>{
 const a=make('canvas',1);done(a,{ratings:good(4)});usage(a,10,0,10,0,20,1);const b=make('canvas',2);b.outcome.status='failed';
 const g=aggregate([a,b]).canvas;assert.equal(g.accepted,1);assert.equal(g.cost.perAccepted.value,null);assert(/incomplete \(1\/2/.test(g.cost.perAccepted.reason));assert.equal(g.cost.total.known,1);assert.equal(g.cost.total.complete,false);
 const m=make('phaser',1);done(m,{ratings:good(4)});usage(m,10,0,10,0,20,1);m.usage.currency='EUR';const n=make('phaser',2);done(n,{ratings:good(4)});usage(n,10,0,10,0,20,1);
 assert.equal(aggregate([m,n]).phaser.cost.perAccepted.value,null,'mixed currencies are never added');
});
check('unknown acceptance is reported separately from rejection',()=>{
 const a=make();done(a,{ratings:null});const g=aggregate([a]).bazisaz;assert.equal(g.accepted,0);assert.equal(g.acceptanceUnknown,1);
});
check('set consistency: duplicates, mixed briefs, mixed models, mixed budgets and duplicate labels are reported',()=>{
 const a=make('bazisaz',1),b=make('bazisaz',1);assert(paths(checkSet([a,b])).length&&checkSet([a,b]).some(e=>/Duplicate/.test(e.message)));
 const c=make('canvas',1);c.briefId='b2';assert(checkSet([a,c]).some(e=>e.path==='briefId'));
 const d=make('phaser',1);usage(a,1,0,1,0,2);usage(d,1,0,1,0,2);d.usage.model='other';assert(checkSet([a,d]).some(e=>e.path==='usage.model'));
 const e1=make('canvas',1),e2=make('phaser',1);e1.manifest.timeBudgetSeconds=900;e2.manifest.timeBudgetSeconds=600;assert(checkSet([e1,e2]).some(e=>e.path==='manifest.timeBudgetSeconds'));
 const f1=make('canvas',1),f2=make('phaser',1);f1.candidateLabel=f2.candidateLabel='Game A';assert(checkSet([f1,f2]).some(e=>e.path==='candidateLabel'));
 const full=(m)=>make(m,1,t=>{t.usage.provider='p';t.usage.model='m';t.usage.modelVersion='1';t.manifest.modelSettings='default';t.manifest.timeBudgetSeconds=900;t.manifest.engineRevision='abc1234';t.manifest.brief='B sha256:00';t.manifest.assetAccess='none';});
 assert.deepEqual(checkSet(['canvas','phaser','bazisaz'].map(full)),[],'a fully configured consistent three-method set has no problems');
 assert(checkSet([make('canvas',1),make('phaser',1)]).every(e=>e.code==='benchmark.incomplete'),'unrecorded configuration is reported as incomplete, not as consistent');
});
check('reports are reproducible: input order does not change a single byte, and unknowns print as unavailable',()=>{
 const t=[make('canvas',1),make('phaser',1),make('bazisaz',1)];done(t[2],{ratings:good(4)});
 const r1=report(t),r2=report(t.slice().reverse());assert.equal(r1.markdown,r2.markdown);assert.equal(JSON.stringify(r1.json),JSON.stringify(r2.json));
 assert(r1.markdown.includes('unavailable'));assert(/not a statistical comparison/.test(r1.markdown));assert(!/winner|best method/i.test(r1.markdown));
});
check('product targets are reported as met / unmet / unmeasured without declaring a winner',()=>{
 const t=[make('bazisaz',1),make('bazisaz',2)];done(t[0],{ratings:good(4)});done(t[1],{sat:3,total:5});
 const x=targets(aggregate(t));assert.equal(x.functionalCompletion.value,0.5);assert.equal(x.functionalCompletion.met,false);assert.equal(targets(aggregate(t),{baselineMethod:'phaser'}),null);
});
check('blind assignment: deterministic per seed, a true permutation, labels unique, map kept separate from the order shown',()=>{
 const t=['canvas','phaser','bazisaz'].map(m=>make(m,1));
 const a=blindAssignment(t,'seed-1'),b=blindAssignment(t,'seed-1'),c=blindAssignment(t,'seed-2');
 assert.deepEqual(a.map,b.map);assert.deepEqual(a.labels,b.labels);assert.notEqual(a.binding,b.binding,'a fresh private salt gives a fresh binding');
 const sa=blindAssignment(t,'seed-1',{salt:'ab'.repeat(16)}),sb=blindAssignment(t,'seed-1',{salt:'ab'.repeat(16)});assert.deepEqual(sa,sb,'same seed and salt reproduce the whole assignment');assert.equal(new Set(a.labels).size,3);assert.deepEqual(Object.values(a.map).sort(),t.map(x=>x.trialId).sort());assert(!JSON.stringify(a.presentationOrder).match(/canvas|phaser|bazisaz/i));
 assert.deepEqual(shuffle([1,2,3,4,5,6],'x').slice().sort(),[1,2,3,4,5,6]);
 const orders=new Set();for(let s=0;s<40;s++)orders.add(blindAssignment(t,'s'+s).labels.map(l=>blindAssignment(t,'s'+s).map[l]).join());assert(orders.size>1,'different seeds counterbalance the order');
 assert.notDeepEqual(a.map,c.map,'a different seed gives a different anonymous mapping (checked for these seeds)');
});
check('disclosure clues: identifying file names and content are listed, never hidden or rewritten',()=>{
 const clues=disclosureClues([{name:'phaser.min.js',text:''},{name:'index.html',text:'<script>/* built with Bazisaz */</script>'},{name:'game.js',text:'const canvas=document.querySelector("canvas")'},{name:'clean.js',text:'let x=1'}]);
 assert(clues.some(c=>c.method==='phaser'&&c.where==='file name'));assert(clues.some(c=>c.method==='bazisaz'&&c.where==='content'));assert(clues.some(c=>c.method==='canvas'));assert(!clues.some(c=>c.file==='clean.js'));
});
check('CLI: new, check, report and blind work offline and refuse invalid or overwritten files',()=>{
 const dir=mkdtempSync(join(tmpdir(),'m3f-'));const run=(...a)=>execFileSync('node',['scripts/m3f-benchmark.mjs',...a],{encoding:'utf8',cwd:process.cwd()});
 const f=['canvas','phaser','bazisaz'].map((m)=>join(dir,m+'.json'));f.forEach((p,i)=>run('new',p,'--brief','b1','--method',['canvas','phaser','bazisaz'][i]));
 assert(JSON.parse(run('check',...f)).every(x=>x.valid));
 assert.throws(()=>run('new',f[0],'--brief','b1','--method','canvas'),/EEXIST|already exists/i,'never overwrites a trial');
 const bad=JSON.parse(readFileSync(f[0],'utf8'));bad.usage.costAmount=1;writeFileSync(f[0],JSON.stringify(bad));
 assert.throws(()=>run('check',f[0]),(e)=>/usage.evidence/.test(e.stdout));
 bad.usage.costAmount=null;writeFileSync(f[0],JSON.stringify(bad));
 const md=run('report',...f,'--descriptive');assert(/DESCRIPTIVE ONLY/.test(md)&&/\| canvas \|/.test(md));assert.equal(run('report',...f,'--descriptive'),md,'the same inputs print the same report');
 assert.equal(Object.keys(JSON.parse(run('blind','seed',...f)).map).length,3);
});
console.log(`M3F benchmark: ${passed} checks passed.`);
