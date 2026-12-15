#!/usr/bin/env node
// Writes docs/agents/presentation.json from the TypeScript source of truth. `--check` fails if the committed file differs.
import {createRequire} from 'node:module';import {readFileSync,writeFileSync} from 'node:fs';import {dirname,resolve} from 'node:path';import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const {build}=await import('vite');
const built=await build({configFile:false,logLevel:'silent',root,build:{write:false,minify:false,target:'node20',lib:{entry:resolve(root,'src/format/presentation/catalogue.ts'),formats:['cjs'],fileName:'c'},rollupOptions:{output:{exports:'named'}}}});
const code=(Array.isArray(built)?built[0]:built).output[0].code;const m={exports:{}};new Function('module','exports','require',code)(m,m.exports,require);
const text=JSON.stringify(m.exports.presentationCatalogue(),null,1)+'\n';const file=resolve(root,'docs/agents/presentation.json');
if(process.argv.includes('--check')){let cur='';try{cur=readFileSync(file,'utf8');}catch{}if(cur!==text){console.error('docs/agents/presentation.json is out of date: run node scripts/m4a-catalogue.mjs');process.exit(1);}console.log('presentation catalogue is in sync');}
else{writeFileSync(file,text);console.log('wrote',file,text.length,'bytes');}
