// M3.F-Final regression: the independent-review findings (contradictory acceptance, unknown-vs-zero, duplicate aggregation, ratings import).
// Offline and deterministic. Ratings in the roundtrip are SYNTHETIC test fixtures, never owner ratings.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {benchmarkTrial,checkBenchmarkTrial,acceptance,technical,aggregate,checkSet,report,trialId,blindAssignment,importRatings,targets,RATING_KEYS,RATINGS_SCHEMA} from '../server/benchmark.mjs';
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
// ---- ratings import (synthetic fixtures) ----
const trials=['canvas','phaser','bazisaz'].map(m=>make(m,1,t=>{t.outcome.status='completed';t.outcome.playable=true;}));
const assign=blindAssignment(trials,'seed-x',{calibration:'cal-1'});
const exportFile=(over={})=>{const games={};for(const l of assign.labels)games[l]={ratings:good(4),text:{replay:'synthetic',boring:null}};
 return {schema:RATINGS_SCHEMA,calibration:'cal-1',nonce:assign.nonce,synthetic:true,games,best:assign.labels[0],worst:assign.labels[2],device:'synthetic device',...over};};
check('import roundtrip (SYNTHETIC fixtures): validates, maps by the frozen assignment, preserves nulls/comments/device, leaves originals untouched',()=>{
 const ex=exportFile();ex.games[assign.labels[1]].ratings.sound=null;ex.games[assign.labels[1]].ratings.enjoyment=null;
 const before=JSON.stringify(trials);const r=importRatings(ex,assign,trials);assert.deepEqual(r.errors,[]);assert.equal(JSON.stringify(trials),before,'inputs not mutated');
 assert.equal(r.trials.length,3);const second=r.trials.find(t=>t.candidateLabel===assign.labels[1]);
 assert.equal(second.trialId,assign.map[assign.labels[1]]);assert.equal(second.human.ratings.sound,null);assert.equal(second.human.ratings.enjoyment,null);assert.equal(second.human.device,'synthetic device');
 assert(second.human.synthetic===true);assert.equal(r.trials.find(t=>t.candidateLabel===assign.labels[0]).human.preferredRank,1);assert.equal(r.trials.find(t=>t.candidateLabel===assign.labels[2]).human.preferredRank,3);
 assert(r.trials.every(t=>checkBenchmarkTrial(t).every(e=>!e.path.startsWith('human')))); assert(report(r.trials).json.official===false,'synthetic data can never produce an official report');
});
check('import refusals: wrong schema/calibration/nonce, bad ranges, missing/extra games or criteria, same best/worst, duplicate submission, unknown fields',()=>{
 const bad=(over,expectPath)=>{const r=importRatings(over,assign,trials);assert(r.errors.length&&r.trials.length===0,expectPath);assert(r.errors.some(e=>e.path.startsWith(expectPath)),expectPath+' in '+JSON.stringify(r.errors.slice(0,3)));};
 bad(exportFile({schema:'bazisaz-blind-ratings/1'}),'schema');bad(exportFile({calibration:'other'}),'calibration');bad(exportFile({nonce:'0000'}),'nonce');
 const r6=exportFile();r6.games[assign.labels[0]].ratings.enjoyment=6;bad(r6,'games.'+assign.labels[0]+'.ratings');
 const r7=exportFile();delete r7.games[assign.labels[0]];bad(r7,'games');const r8=exportFile();r8.games['Game Z']=r8.games[assign.labels[0]];bad(r8,'games');
 const r9=exportFile();delete r9.games[assign.labels[0]].ratings.sound;bad(r9,'games.'+assign.labels[0]+'.ratings.sound');
 bad(exportFile({worst:assign.labels[0],best:assign.labels[0]}),'worst');bad(exportFile({best:'Game Q'}),'best');bad(exportFile({extra:1}),'extra');
 const ra=exportFile();ra.games[assign.labels[0]].text.evil='x';bad(ra,'games.'+assign.labels[0]+'.text.evil');
 const rb=exportFile();rb.games[assign.labels[0]].text.boring='x'.repeat(501);bad(rb,'games.'+assign.labels[0]+'.text.boring');
 assert(importRatings(null,assign,trials).errors.length);
 const evaluated=importRatings(exportFile(),assign,trials).trials;assert(importRatings(exportFile(),assign,evaluated).errors.some(e=>/duplicate/i.test(e.message)),'a second submission for already rated trials is refused');
 assert(importRatings(exportFile(),assign,trials.slice(0,2)).errors.some(e=>/not supplied/.test(e.message)));
 const proto=JSON.parse('{"schema":"'+RATINGS_SCHEMA+'","calibration":"cal-1","nonce":"'+assign.nonce+'","games":{"__proto__":{}},"best":null,"worst":null}');assert(importRatings(proto,assign,trials).errors.length);
});
check('import CLI: writes separate evaluated files, never overwrites, refuses a mismatched file',()=>{
 const tf=trials.map((t,i)=>{const f=join(dir,`t${i}.json`);writeFileSync(f,JSON.stringify(t));return f;});
 const af=join(dir,'assign.json');writeFileSync(af,JSON.stringify(assign));const rf=join(dir,'ratings.json');writeFileSync(rf,JSON.stringify(exportFile()));
 const out=join(dir,'evaluated');const r=run('import-ratings',rf,'--assignment',af,'--out-dir',out,...tf);assert.equal(r.status,0,r.stdout+r.stderr);assert.equal(readdirSync(out).length,3);
 assert.equal(JSON.parse(readFileSync(tf[0])).human.ratings,null,'original trial file untouched');
 const again=run('import-ratings',rf,'--assignment',af,'--out-dir',out,...tf);assert.notEqual(again.status,0);
 const wrong=join(dir,'wrong.json');writeFileSync(wrong,JSON.stringify(exportFile({calibration:'zzz'})));assert.equal(run('import-ratings',wrong,'--assignment',af,'--out-dir',join(dir,'o2'),...tf).status,1);
});
console.log(`M3F-Final benchmark: ${passed} checks passed.`);
