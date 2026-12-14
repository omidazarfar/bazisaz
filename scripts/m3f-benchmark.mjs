// Offline benchmark record tool. Never invokes a model, a game or an external service.
//   node scripts/m3f-benchmark.mjs new <trial.json> --brief <id> --method <canvas|phaser|bazisaz|ludra|opengame> [--rep N] [--task greenfield|edit] [--text "brief"]
//   node scripts/m3f-benchmark.mjs check <trial.json>...
//   node scripts/m3f-benchmark.mjs report <trial.json>... [--json out.json] [--md out.md] [--title t] [--descriptive]
//        official report: exit 1 and no output files if the set has duplicates, mismatches or unrecorded configuration; --descriptive prints a labelled report instead.
//   node scripts/m3f-benchmark.mjs blind <seed> <trial.json>... [--calibration id]   (prints the anonymous assignment; keep it away from the evaluator)
//   node scripts/m3f-benchmark.mjs import-ratings <ratings.json> --assignment <blind.json> --out-dir <dir> <trial.json>...   (writes evaluated copies; originals untouched)
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {basename,join} from 'node:path';
import {benchmarkTrial,checkBenchmarkTrial,checkSet,report,trialId,blindAssignment,importRatings} from '../server/benchmark.mjs';
const [command,...rest]=process.argv.slice(2);
const flags={},files=[];
const BOOL=new Set(['descriptive']);
for(let i=0;i<rest.length;i++){if(rest[i].startsWith('--')){const k=rest[i].slice(2);if(BOOL.has(k))flags[k]=true;else{flags[k]=rest[i+1];i++;}}else files.push(rest[i]);}
const load=(f)=>JSON.parse(readFileSync(f,'utf8'));
const fail=(obj)=>{console.log(JSON.stringify(obj,null,1));process.exitCode=1;};
if(command==='new'&&files[0]){
 const t=benchmarkTrial({brief:flags.text??`Brief ${flags.brief}`,briefId:flags.brief,method:flags.method,repetition:Number(flags.rep??1),task:flags.task??'greenfield'});
 t.trialId=trialId(t);writeFileSync(files[0],JSON.stringify(t,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({created:files[0],trialId:t.trialId}));
}else if(command==='check'&&files.length){
 const out=files.map((f)=>{let errors;try{errors=checkBenchmarkTrial(load(f));}catch{errors=[{code:'benchmark.json',path:'trial',message:'Unreadable JSON.'}];}return {file:f,valid:errors.length===0,errors};});
 console.log(JSON.stringify(out,null,1));process.exitCode=out.every(o=>o.valid)?0:1;
}else if(command==='report'&&files.length){
 let trials;try{trials=files.map(load);}catch{fail({valid:false,errors:[{code:'benchmark.json',path:'trial',message:'Unreadable JSON.'}]});trials=null;}
 if(trials){
  const bad=trials.flatMap((t,i)=>checkBenchmarkTrial(t).map(e=>({file:files[i],...e})));
  if(bad.length)fail({valid:false,errors:bad});
  else{
   const uniqueFiles=new Set(files).size!==files.length;
   const r=report(trials,{title:flags.title??'M3.F benchmark'});
   if(uniqueFiles){r.json.setProblems.push({code:'benchmark.set',path:'files',message:'The same trial file was supplied more than once.'});r.json.official=false;r.json.descriptiveOnly=true;}
   if(!r.json.official&&!flags.descriptive){fail({official:false,errors:r.json.setProblems,hint:'Fix the set, or pass --descriptive for a labelled descriptive-only report.'});}
   else{if(flags.json)writeFileSync(flags.json,JSON.stringify(r.json,null,1)+'\n');if(flags.md)writeFileSync(flags.md,r.markdown);console.log(r.markdown);}
  }
 }
}else if(command==='blind'&&files.length>1){
 const [seed,...trialFiles]=files;console.log(JSON.stringify(blindAssignment(trialFiles.map(load),seed,{calibration:flags.calibration}),null,1));
}else if(command==='import-ratings'&&files.length>1&&flags.assignment&&flags['out-dir']){
 let res;try{const [rf,...tf]=files;res=importRatings(load(rf),load(flags.assignment),tf.map(load));res.files=tf;}catch{fail({imported:false,errors:[{code:'ratings.json',path:'file',message:'Unreadable JSON.'}]});}
 if(res){if(res.errors.length)fail({imported:false,errors:res.errors});
  else{mkdirSync(flags['out-dir'],{recursive:true});const written=[];
   res.trials.forEach((t)=>{const bad=checkBenchmarkTrial(t);if(bad.length)throw new Error('evaluated record invalid: '+JSON.stringify(bad[0]));const f=join(flags['out-dir'],`${t.briefId}-${t.method}-${t.repetition}.evaluated.json`);writeFileSync(f,JSON.stringify(t,null,2)+'\n',{flag:'wx'});written.push(basename(f));});
   console.log(JSON.stringify({imported:true,written}));}}
}else{console.error('Usage: see the header of scripts/m3f-benchmark.mjs');process.exitCode=1;}
