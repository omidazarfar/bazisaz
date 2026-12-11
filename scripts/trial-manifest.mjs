// Offline measurement record helper. Never invokes a model, game or external service.
import {readFileSync,writeFileSync} from 'node:fs';
import {trialManifest,checkTrialManifest} from '../server/trial-manifest.mjs';
const [command,file,...brief]=process.argv.slice(2);
if(command==='new'&&file){writeFileSync(file,JSON.stringify(trialManifest(brief.join(' ')),null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({created:file,version:1}));}
else if(command==='check'&&file){let value;try{value=JSON.parse(readFileSync(file,'utf8'));}catch{console.log(JSON.stringify({valid:false,errors:[{code:'measurement.json',path:'manifest',message:'Unreadable JSON.'}]}));process.exit(1);}const errors=checkTrialManifest(value);console.log(JSON.stringify({valid:errors.length===0,errors}));process.exitCode=errors.length?1:0;}
else{console.error('Usage: node scripts/trial-manifest.mjs new <record.json> <brief> | check <record.json>');process.exitCode=1;}
