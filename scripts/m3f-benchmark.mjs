// Offline benchmark record tool. Never invokes a model, a game or an external service.
//   node scripts/m3f-benchmark.mjs new <trial.json> --brief <id> --method <canvas|phaser|bazisaz|ludra|opengame> [--rep N] [--task greenfield|edit] [--text "brief"]
//   node scripts/m3f-benchmark.mjs check <trial.json>...
//   node scripts/m3f-benchmark.mjs report <trial.json>... [--json out.json] [--md out.md]
//   node scripts/m3f-benchmark.mjs blind <seed> <trial.json>...   (prints the anonymous map; keep it away from the evaluator)
import {readFileSync,writeFileSync} from 'node:fs';
import {benchmarkTrial,checkBenchmarkTrial,checkSet,report,trialId,blindAssignment} from '../server/benchmark.mjs';
const [command,...rest]=process.argv.slice(2);
const flags={},files=[];
for(let i=0;i<rest.length;i++){if(rest[i].startsWith('--')){flags[rest[i].slice(2)]=rest[i+1];i++;}else files.push(rest[i]);}
const load=(f)=>JSON.parse(readFileSync(f,'utf8'));
if(command==='new'&&files[0]){
 const t=benchmarkTrial({brief:flags.text??`Brief ${flags.brief}`,briefId:flags.brief,method:flags.method,repetition:Number(flags.rep??1),task:flags.task??'greenfield'});
 t.trialId=trialId(t);writeFileSync(files[0],JSON.stringify(t,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({created:files[0],trialId:t.trialId}));
}else if(command==='check'&&files.length){
 const out=files.map((f)=>{let errors;try{errors=checkBenchmarkTrial(load(f));}catch{errors=[{code:'benchmark.json',path:'trial',message:'Unreadable JSON.'}];}return {file:f,valid:errors.length===0,errors};});
 console.log(JSON.stringify(out,null,1));process.exitCode=out.every(o=>o.valid)?0:1;
}else if(command==='report'&&files.length){
 const trials=files.map(load);const bad=trials.flatMap((t,i)=>checkBenchmarkTrial(t).map(e=>({file:files[i],...e})));
 if(bad.length){console.log(JSON.stringify({valid:false,errors:bad},null,1));process.exitCode=1;}
 else{const r=report(trials,{title:flags.title??'M3.F benchmark'});if(flags.json)writeFileSync(flags.json,JSON.stringify(r.json,null,1)+'\n');if(flags.md)writeFileSync(flags.md,r.markdown);console.log(r.markdown);}
}else if(command==='blind'&&files.length>1){
 const [seed,...trialFiles]=files;console.log(JSON.stringify(blindAssignment(trialFiles.map(load),seed),null,1));
}else{console.error('Usage: see the header of scripts/m3f-benchmark.mjs');process.exitCode=1;}
