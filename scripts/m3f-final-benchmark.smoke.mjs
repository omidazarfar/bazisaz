// M3.F-Final regression: the independent-review findings (contradictory acceptance, unknown-vs-zero, duplicate aggregation, ratings import).
// Offline and deterministic. Ratings in the roundtrip are SYNTHETIC test fixtures, never owner ratings.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {benchmarkTrial,checkBenchmarkTrial,acceptance,technical,aggregate,checkSet,report,trialId,blindAssignment,importRatings,targets,RATING_KEYS,RATINGS_SCHEMA,assignmentBinding,checkAssignment} from '../server/benchmark.mjs';
let passed=0;const check=(n,f)=>{f();passed++;console.log('PASS '+n);};
const paths=(e)=>e.map(x=>x.path);
const make=(method='bazisaz',rep=1,patch=null)=>{const t=benchmarkTrial({brief:'B sha256:00',briefId:'b1',method,repetition:rep});t.trialId=trialId(t);patch?.(t);return t;};
const good=(r)=>Object.fromEntries(RATING_KEYS.map(k=>[k,r]));
const ok=(t,o={})=>{Object.assign(t.outcome,{status:'completed',playable:true,functionalSatisfied:5,functionalTotal:5,criticalDefects:0,winPossible:true,lossPossible:true,retryWorks:true,required:{win:true,loss:true,retry:true},...o});t.human.ratings=good(5);return t;};

check('the exact independent-review contradiction is now rejected (unplayable, no win/retry, all requirements "satisfied", all ratings 5)',()=>{
 const t=make();ok(t,{playable:false,winPossible:false,retryWorks:false});
 const e=checkBenchmarkTrial(t);assert(paths(e).includes('outcome.playable'),'playable contradiction reported');assert(paths(e).includes('outcome.winPossible'));assert(paths(e).includes('outcome.retryWorks'));
 assert.equal(acceptance(t).accepted,false,'never accepted');assert.equal(technical(t).pass,false);
});
check('permutations: every explicit failure blocks acceptance; ratings of 5 never override',()=>{
 for(const patch of [{playable:false},{winPossible:false},{lossPossible:false},{retryWorks:false},{criticalDefects:1},{functionalSatisfied:4}]){
  const t=make();ok(t,patch);assert.equal(acceptance(t).accepted,false,JSON.stringify(patch));}
 assert.equal(acceptance(ok(make())).accepted,true,'the all-clear case still accepts');
});
check('unverified required functionality stays unknown, and a complete claim over an unverified requirement is contradictory',()=>{
 for(const f of ['winPossible','lossPossible','retryWorks']){const t=make();ok(t,{[f]:null});assert.equal(acceptance(t).accepted,null,f);assert(paths(checkBenchmarkTrial(t)).includes('outcome.'+f),f+' flagged');}
 const t=make();ok(t,{functionalSatisfied:4,winPossible:null});assert.deepEqual(checkBenchmarkTrial(t),[],'an honest partial record is valid');assert.equal(acceptance(t).accepted,false,'a known missing requirement is a rejection, not unknown');
});
check('brief-specific requirements: a brief with no loss condition does not need lossPossible',()=>{
 const t=make();ok(t,{lossPossible:null,required:{win:true,loss:false,retry:true}});assert.deepEqual(checkBenchmarkTrial(t),[]);assert.equal(acceptance(t).accepted,true);
 const u=make();ok(u,{lossPossible:false,required:{win:true,loss:false,retry:true}});assert.equal(acceptance(u).accepted,true,'an excluded requirement failing is irrelevant');
 const v=make();ok(v,{required:{win:true,loss:true,retry:'yes'}});assert(paths(checkBenchmarkTrial(v)).includes('outcome.required.retry'));
});
check('impossible counts, zero requirements and status combinations are rejected',()=>{
 let t=make();ok(t,{functionalSatisfied:0,functionalTotal:0});assert(paths(checkBenchmarkTrial(t)).includes('outcome.functionalTotal'));assert.equal(acceptance(t).accepted,false);
 for(const status of ['failed','interrupted','pending']){t=make();ok(t,{status});assert(paths(checkBenchmarkTrial(t)).includes('outcome.status'),status+' with every requirement satisfied');}
 t=make();ok(t,{status:'failed'});t.outcome.functionalSatisfied=1;assert(paths(checkBenchmarkTrial(t)).includes('human.ratings'),'ratings cannot accompany a failed trial');
 t=make();ok(t);t.human.accepted=true;t.outcome.criticalDefects=2;assert(paths(checkBenchmarkTrial(t)).includes('human.accepted'),'human acceptance cannot override a technical failure');
 t=make();ok(t,{functionalSatisfied:6,functionalTotal:5});assert(paths(checkBenchmarkTrial(t)).includes('outcome.functionalSatisfied'));
});
check('unknown is not zero: nothing evaluated gives null rates, never 0',()=>{
 const t=[make('bazisaz',1),make('bazisaz',2)];const g=aggregate(t).bazisaz;
 for(const k of ['playable','functionalComplete','criticalDefectFree','accepted']){assert.equal(g.coverage[k].evaluated,0);assert.equal(g.coverage[k].unknown,2);assert.equal(g.coverage[k].rateEvaluated,null,k);assert.equal(g.rates[k],null,k);}
 assert.equal(g.accepted,0);assert.equal(g.acceptanceUnknown,2);assert(/no known accepted games.*incomplete/.test(g.cost.perAccepted.reason),'unknown acceptance is not "zero accepted"');
 const x=targets(aggregate(t));assert.equal(x.functionalCompletion.met,null);assert.equal(x.criticalDefectFree.met,null);assert.equal(x.costReduction.met,null);assert.equal(x.humanQuality.met,null);
});
check('coverage separates evaluated, passed, failed, unknown, rate and confirmed lower bound',()=>{
 const a=make('canvas',1);ok(a);const b=make('canvas',2);ok(b,{playable:false});const c=make('canvas',3);
 const g=aggregate([a,b,c]).canvas.coverage.accepted;
 assert.deepEqual([g.total,g.evaluated,g.passed,g.failed,g.unknown],[3,2,1,1,1]);assert.equal(g.rateEvaluated,0.5);assert.equal(g.lowerBound,rate(1,3));
 function rate(n,d){return Math.round(1e6*n/d)/1e6;}
 assert.equal(targets(aggregate([a,b,c]),{baselineMethod:'canvas'}).functionalCompletion.met,null,'a partly evaluated sample cannot be "unmet"');
});
check('cost per accepted: complete zero-accepted differs from unknown; measured zero cost is a value; accepted with unknown peers is a lower bound',()=>{
 const withCost=(t,c)=>{Object.assign(t.usage,{inputTokens:1,outputTokens:1,totalReportedTokens:2,attribution:'exact-per-trial',evidence:'r',costAmount:c,currency:'USD',costBasis:'provider-receipt'});return t;};
 const rej=ok(make(),{playable:false});withCost(rej,1);assert(/zero accepted games after complete evaluation/.test(aggregate([rej]).bazisaz.cost.perAccepted.reason));
 const acc=withCost(ok(make('canvas',1)),0);assert.equal(aggregate([acc]).canvas.cost.perAccepted.value,0,'a genuine measured zero is a value');
 const unk=withCost(make('canvas',2),1);const g=aggregate([acc,unk]).canvas;assert.equal(g.cost.perAccepted.value,null);assert(/lower bound/.test(g.cost.perAccepted.reason));
 const noCost=ok(make('phaser',1));assert(/cost evidence incomplete/.test(aggregate([noCost]).phaser.cost.perAccepted.reason));
 const m=withCost(ok(make('phaser',1)),1);assert(/model usage only/.test(aggregate([m]).phaser.cost.perAccepted.scope),'asset cost silently missing is labelled');
});
check('set validation: duplicate trials, repetition, differing/unrecorded configuration all block an official report',()=>{
 const a=make('canvas',1),b=make('canvas',1);assert(checkSet([a,b]).some(e=>/Duplicate/.test(e.message)));
 const cfg=(t,patch={})=>{t.usage.provider='p';t.usage.model='m';t.usage.modelVersion='1';Object.assign(t.manifest,{modelSettings:'s',timeBudgetSeconds:900,engineRevision:'r1',brief:'B sha256:00',assetAccess:'none',...patch});return t;};
 assert.deepEqual(checkSet([cfg(make('canvas')),cfg(make('phaser'))]),[]);
 assert(checkSet([cfg(make('canvas')),cfg(make('phaser'),{engineRevision:'r2'})]).some(e=>e.path==='manifest.engineRevision'&&e.code==='benchmark.set'));
 assert(checkSet([cfg(make('canvas')),cfg(make('phaser'),{brief:'B sha256:11'})]).some(e=>e.path==='manifest.brief'));
 assert(checkSet([cfg(make('canvas')),cfg(make('phaser'),{modelSettings:'t'})]).some(e=>e.path==='manifest.modelSettings'));
 assert(checkSet([cfg(make('canvas')),cfg(make('phaser'),{timeBudgetSeconds:600})]).some(e=>e.path==='manifest.timeBudgetSeconds'));
 assert(checkSet([cfg(make('canvas')),make('phaser')]).some(e=>e.code==='benchmark.incomplete'&&e.path==='manifest.engineRevision'),'recorded for one trial only');
 const syn=cfg(make('canvas'));syn.human.synthetic=true;assert(checkSet([syn]).some(e=>e.path==='human.synthetic'));
 assert(report([a,b]).json.official===false);
});
const dir=mkdtempSync(join(tmpdir(),'m3ff-'));
const run=(...a)=>spawnSync('node',['scripts/m3f-benchmark.mjs',...a],{encoding:'utf8',cwd:process.cwd()});
check('CLI exit codes: duplicate file and invalid sets exit 1 without aggregate output; --descriptive exits 0 and says so',()=>{
 const f=join(dir,'canvas.json');const mk=run('new',f,'--brief','b1','--method','canvas');assert.equal(mk.status,0);
 const dup=run('report',f,f);assert.equal(dup.status,1);assert(/official/.test(dup.stdout)&&!/\| canvas \|/.test(dup.stdout),'no aggregate table is printed');
 assert.equal(run('report',f,f,'--md',join(dir,'x.md')).status,1);assert.equal(readdirSync(dir).includes('x.md'),false,'no output file for a refused official report');
 const f2=join(dir,'phaser.json');run('new',f2,'--brief','b1','--method','phaser');const single=run('report',f,f2);assert.equal(single.status,1,'unrecorded configuration: not official');assert(/incomplete/.test(single.stdout));
 const d=run('report',f,f2,'--descriptive');assert.equal(d.status,0);assert(/DESCRIPTIVE ONLY/.test(d.stdout));
 const d2=run('report',f,f,'--descriptive');assert(/DESCRIPTIVE ONLY/.test(d2.stdout)&&/Duplicate/.test(d2.stdout),'duplicate evidence is visible even when descriptive');
 writeFileSync(join(dir,'bad.json'),'{');assert.equal(run('report',join(dir,'bad.json')).status,1);
});
// ---- ratings import (SYNTHETIC fixtures) ----
const trials=['canvas','phaser','bazisaz'].map(m=>make(m,1,t=>{t.outcome.status='completed';t.outcome.playable=true;}));
const sha=(c)=>c.repeat(64);
const assign=blindAssignment(trials,'seed-x',{calibration:'cal-1',candidates:{'Game A':sha('a'),'Game B':sha('b'),'Game C':sha('c')},salt:'0'.repeat(32)});
const clone=(x)=>JSON.parse(JSON.stringify(x));
const exportFile=(over={})=>{const games={};for(const l of assign.labels)games[l]={ratings:good(4),text:{replay:'synthetic',boring:null}};
 return {schema:RATINGS_SCHEMA,calibration:'cal-1',binding:assign.binding,synthetic:true,games,best:assign.labels[0],worst:assign.labels[2],device:'synthetic device',...over};};
const distinct=()=>{const e=exportFile();assign.labels.forEach((l,i)=>{e.games[l].ratings=good(i+1);});return e;};
check('assignment is frozen and self-consistent; any edit to it is detected',()=>{
 assert.deepEqual(checkAssignment(assign),[]);assert.equal(assign.binding,assignmentBinding(assign));assert(!JSON.stringify(assign.binding).match(/canvas|phaser|bazisaz/i),'the digest alone reveals no method');
 for(const mut of [(a)=>{[a.map['Game A'],a.map['Game B']]=[a.map['Game B'],a.map['Game A']];},(a)=>{a.calibration='other';},(a)=>{a.salt='1'.repeat(32);},(a)=>{a.candidates['Game A']=sha('f');},(a)=>{a.labels=['Game B','Game A','Game C'];},(a)=>{delete a.map['Game C'];},(a)=>{a.map['Game C']=a.map['Game A'];},(a)=>{a.trials[a.map['Game A']].repetition=2;},(a)=>{a.schema='x';}]){
  const a=clone(assign);mut(a);assert(checkAssignment(a).length>0,String(mut));}
 assert.notEqual(blindAssignment(trials,'seed-x',{calibration:'cal-1',candidates:assign.candidates,salt:'1'.repeat(32)}).binding,assign.binding,'a different salt gives a different digest');
 assert.deepEqual(blindAssignment(trials,'seed-x',{calibration:'cal-1',candidates:assign.candidates,salt:'0'.repeat(32)}).map,assign.map,'the label order is deterministic from the seed');
});
check('THE INDEPENDENT REPRODUCTION: swapping two map entries while keeping seed, calibration and binding is refused, so no candidate receives another\'s ratings',()=>{
 const ratings=distinct();
 const good1=importRatings(ratings,assign,trials);assert.deepEqual(good1.errors,[]);
 const swapped=clone(assign);[swapped.map['Game A'],swapped.map['Game B']]=[swapped.map['Game B'],swapped.map['Game A']];
 const r=importRatings(ratings,swapped,trials);assert(r.errors.length>0&&r.trials.length===0,'swapped map must not import');assert(r.errors.some(e=>e.path==='binding'));
 // an attacker who also recomputes the assignment digest still fails: the ratings carry the digest of the genuine assignment
 const forged=clone(swapped);forged.binding=assignmentBinding(forged);const r2=importRatings(ratings,forged,trials);assert(r2.errors.some(e=>e.path==='binding'&&/not bound/.test(e.message)),JSON.stringify(r2.errors));
 const byLabel=Object.fromEntries(good1.trials.map(t=>[t.candidateLabel,t]));assert.equal(byLabel['Game A'].trialId,assign.map['Game A']);assert.equal(byLabel['Game A'].human.ratings.enjoyment,1,'Game A keeps its own ratings');
 assert(report(good1.trials).json.official===false,'synthetic data is never official');
});
check('import roundtrip: maps by the frozen assignment, preserves nulls/comments/device, leaves inputs untouched',()=>{
 const ex=exportFile();ex.games[assign.labels[1]].ratings.sound=null;ex.games[assign.labels[1]].ratings.enjoyment=null;
 const before=JSON.stringify(trials);const r=importRatings(ex,assign,trials);assert.deepEqual(r.errors,[]);assert.equal(JSON.stringify(trials),before,'inputs not mutated');
 const second=r.trials.find(t=>t.candidateLabel===assign.labels[1]);assert.equal(second.trialId,assign.map[assign.labels[1]]);assert.equal(second.human.ratings.sound,null);assert.equal(second.human.ratings.enjoyment,null);assert.equal(second.human.device,'synthetic device');
 assert(second.human.synthetic===true);assert.equal(r.trials.find(t=>t.candidateLabel===assign.labels[0]).human.preferredRank,1);assert.equal(r.trials.find(t=>t.candidateLabel===assign.labels[2]).human.preferredRank,3);
 assert(r.trials.every(t=>checkBenchmarkTrial(t).every(e=>!e.path.startsWith('human'))));
});
check('trials must be an exact bijection with the assignment with consistent identities',()=>{
 const imp=(ts,r=exportFile())=>importRatings(r,assign,ts);
 assert(imp(trials.slice(0,2)).errors.some(e=>/do not match the frozen assignment/.test(e.message)),'missing');
 assert(imp([...trials,make('ludra',1)]).errors.some(e=>/do not match/.test(e.message)),'extra');
 assert(imp([trials[0],trials[0],trials[1]]).errors.some(e=>/Duplicate trial/.test(e.message)),'duplicate');
 const sub=clone(trials);sub[2]=make('opengame',1);assert(imp(sub).errors.some(e=>/do not match/.test(e.message)),'substituted');
 const fake=clone(trials);fake[0].method='phaser';assert(imp(fake).errors.some(e=>/trialId does not match/.test(e.message)),'identity edited without its id');
 const rep=clone(trials);rep[0].repetition=2;rep[0].trialId=trialId(rep[0]);assert(imp(rep).errors.length>0,'a re-identified trial is not the frozen one');
 assert(imp('x').errors.length&&imp([null,1,'a']).errors.length&&imp([{}]).errors.length,'malformed trial lists do not throw');
 const rated=clone(trials);rated[0].human.ratings=good(3);assert(imp(rated).errors.some(e=>/already has ratings/.test(e.message)),'duplicate submission');
 const evaluated=importRatings(exportFile(),assign,trials).trials;assert(imp(evaluated).errors.some(e=>/already has ratings/.test(e.message)));
});
check('malformed ratings and assignments never throw and are always refused',()=>{
 const bad=(over,path)=>{const r=importRatings(over,assign,trials);assert(r.errors.length&&r.trials.length===0,path);if(path)assert(r.errors.some(e=>e.path.startsWith(path)),path+' in '+JSON.stringify(r.errors.slice(0,3)));};
 bad(exportFile({schema:'bazisaz-blind-ratings/2'}),'schema');bad(exportFile({calibration:'other'}),'calibration');bad(exportFile({binding:'0'.repeat(32)}),'binding');bad(exportFile({binding:undefined}),'binding');
 for(const g of [null,undefined,5,'x',[]]){const r=exportFile();r.games['Game A']=g;if(g===undefined)delete r.games['Game A'];bad(r,'games');}
 for(const g of [null,5,[],'x']){const r=exportFile();r.games['Game A'].ratings=g;bad(r,'games.Game A.ratings');}
 const r1=exportFile();r1.games['Game A'].ratings.enjoyment=6;bad(r1,'games.Game A.ratings');const r2=exportFile();delete r2.games['Game A'].ratings.sound;bad(r2,'games.Game A.ratings.sound');
 const r3=exportFile();r3.games['Game Z']=r3.games['Game A'];bad(r3,'games');const r4=exportFile();r4.games['Game A'].text={evil:'x'};bad(r4,'games.Game A.text.evil');
 const r5=exportFile();r5.games['Game A'].text={boring:'x'.repeat(501)};bad(r5,'games.Game A.text.boring');const r6=exportFile();r6.games['Game A'].text=[];bad(r6,'games.Game A.text');
 bad(exportFile({worst:'Game A',best:'Game A'}),'worst');bad(exportFile({best:'Game Q'}),'best');bad(exportFile({extra:1}),'extra');bad(exportFile({device:5}),'device');
 for(const v of [null,undefined,5,'x',[]])assert(importRatings(v,assign,trials).errors.length>0);
 for(const a of [null,undefined,5,[],{},{...assign,labels:'x'},{...assign,map:null},{...assign,candidates:null},{...assign,trials:null}])assert(importRatings(exportFile(),a,trials).errors.length>0);
 const proto=JSON.parse('{"schema":"'+RATINGS_SCHEMA+'","calibration":"cal-1","binding":"'+assign.binding+'","games":{"__proto__":{}},"best":null,"worst":null}');assert(importRatings(proto,assign,trials).errors.length>0);
});
check('served artifacts must match the frozen candidate identities',()=>{
 const ok={'Game A':sha('a'),'Game B':sha('b'),'Game C':sha('c')};assert.deepEqual(importRatings(exportFile(),assign,trials,{served:ok}).errors,[]);
 const bad=importRatings(exportFile(),assign,trials,{served:{...ok,'Game B':sha('9')}});assert(bad.errors.some(e=>e.path==='candidates.Game B'));
});
check('import CLI: freezes with candidate hashes, writes separate evaluated files, never overwrites, refuses a swapped assignment',()=>{
 const cd=join(dir,'cand');for(const l of ['a','b','c']){mkdirSync(join(cd,l),{recursive:true});writeFileSync(join(cd,l,'index.html'),'<!doctype html>'+l);}
 const tf=trials.map((t,i)=>{const f=join(dir,`t${i}.json`);writeFileSync(f,JSON.stringify(t));return f;});
 const fr=run('blind','seed-y',...tf,'--calibration','cal-2','--candidates-dir',cd);assert.equal(fr.status,0,fr.stderr);const frozen=JSON.parse(fr.stdout);assert.deepEqual(checkAssignment(frozen),[]);
 const af=join(dir,'assign.json');writeFileSync(af,fr.stdout);
 const games={};for(const l of frozen.labels)games[l]={ratings:good(5),text:{}};const rf=join(dir,'ratings.json');writeFileSync(rf,JSON.stringify({schema:RATINGS_SCHEMA,calibration:'cal-2',binding:frozen.binding,synthetic:true,games,best:null,worst:null,device:null}));
 const out=join(dir,'evaluated');const r=run('import-ratings',rf,'--assignment',af,'--out-dir',out,'--served-dir',cd,...tf);assert.equal(r.status,0,r.stdout+r.stderr);assert.equal(readdirSync(out).length,3);
 assert.equal(JSON.parse(readFileSync(tf[0])).human.ratings,null,'original trial file untouched');
 assert.notEqual(run('import-ratings',rf,'--assignment',af,'--out-dir',out,...tf).status,0,'refuses to overwrite evaluated files');
 const sw=clone(frozen);[sw.map['Game A'],sw.map['Game B']]=[sw.map['Game B'],sw.map['Game A']];const swf=join(dir,'swapped.json');writeFileSync(swf,JSON.stringify(sw));
 const sr=run('import-ratings',rf,'--assignment',swf,'--out-dir',join(dir,'o2'),...tf);assert.equal(sr.status,1);assert(/binding/.test(sr.stdout));
 writeFileSync(join(cd,'b','index.html'),'tampered');assert.equal(run('import-ratings',rf,'--assignment',af,'--out-dir',join(dir,'o3'),'--served-dir',cd,...tf).status,1,'a changed served file is refused');
});
console.log(`M3F-Final benchmark: ${passed} checks passed.`);
