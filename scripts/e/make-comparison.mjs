// Preserve the accepted A export; B differs only in opt-in mobile targeting. No historical folder edits.
import {readFileSync,writeFileSync,mkdirSync,cpSync} from 'node:fs';
import {resolve} from 'node:path';
import {sha256} from '../playtest.mjs';
const repo=resolve(process.argv[2]??'../bazisaz-playtests');
const original=resolve(repo,'blinkstrike-vfx-designed-final');
const a=resolve(repo,'e-blinkstrike-a'),b=resolve(repo,'e-blinkstrike-b');mkdirSync(a,{recursive:true});mkdirSync(b,{recursive:true});
for(const name of ['project.json','index.html','verification.json','visitor.png'])cpSync(resolve(original,name),resolve(a,name));
const p=JSON.parse(readFileSync(resolve(original,'project.json'))),changes=[];
for(const scene of p.scenes){
 for(const o of [...scene.objects,...scene.prefabs])if(o.tags.includes('foe')){o.touch={minSize:44,padding:4};changes.push({scene:scene.id,object:o.id,touch:o.touch});}
 for(const r of scene.rules)if(r.id==='blink-foe'){r.when.assist=24;changes.push({scene:scene.id,rule:r.id,assist:24});}
}
writeFileSync(resolve(b,'project.json'),JSON.stringify(p,null,2)+'\n');
const manifest={source:'blinkstrike-vfx-designed-final/project.json',acceptedSourceSha256:sha256(readFileSync(resolve(original,'project.json'))),aExportSha256:sha256(readFileSync(resolve(a,'index.html'))),a:'Accepted D-Final artifact copied byte-for-byte; historical verification retained, no new A test claimed.',b:'Same accepted game, art, sound, VFX and damage rules. Foe-only CSS touch minimum44/padding4 and opt-in24 CSSpx nearest assistance on blink-foe.',changes,collision:'No swept damage or wall policy added to this minimal comparison. Collision correctness is evaluated separately in the showcase/fixtures. Input lifecycle fixes are part of the E runtime.',difficulty:'More near-miss taps select enemies and can spend/refund charges through existing combat rules. This may change outcomes/difficulty; gameplay is not claimed identical.',selection:'Designed Final chosen for clear enemy-tap comparison; prior owner choice was arbitrary, not a confirmed comparative winner.'};
writeFileSync(resolve(repo,'e-comparison.json'),JSON.stringify(manifest,null,2)+'\n');
writeFileSync(resolve(a,'README.md'),'# A — accepted BLINKSTRIKE Designed Final\n\nExact historical accepted artifact, copied without changing original files. See ../e-comparison.json for hashes and the B targeting changes. All seven submitted D-Final ratings were4/5 on Galaxy S23 Ultra; no comparative winner was established.\n');
writeFileSync(resolve(b,'README.md'),'# B — BLINKSTRIKE with E mobile targeting\n\nSame game with foe touch padding/minimum and bounded nearest tap assistance only. No new damage rules or swept collision policy. Compare intended target selection and intrusive assistance; difficulty/outcomes may change. See ../e-comparison.json. New verified export pending.\n');
console.log(JSON.stringify({changes:changes.length,a,b}));
