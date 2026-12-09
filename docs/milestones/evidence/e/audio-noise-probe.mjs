import {Engine} from '../../../../scripts/gametools.mjs';
import {writeFileSync} from 'node:fs';
const e=new Engine(),rows=[];
const ui=async v=>(await e.agent('audioProbe',{seconds:.3,mix:{music:60,effects:100,ui:80,duck:true,vary:0,crossfade:.8},volumes:[v,1],steps:[{at:.02,sound:'click',channel:'ui'}]})).rmsDb;
try {for(let i=0;i<24;i++){const full=await ui(1),half=await ui(.5); rows.push({full,half,delta:full-half,pass:Math.abs(full-half-6.02)<=.3});}writeFileSync(process.argv[2] ?? '/tmp/e-audio-noise-probe.json',JSON.stringify({rows},null,2));console.log(JSON.stringify(rows));}finally{await e.close();}
