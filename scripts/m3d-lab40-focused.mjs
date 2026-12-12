// Run only the existing Lab40 block (all original assertions) with its normal automatic-clock helper.
// Trusted repository source extraction; not a public authoring interface.
import{readFileSync}from'node:fs';import{pathToFileURL}from'node:url';import{resolve}from'node:path';
import{check as reportCheck,launch,openPage,root,until,untilTime}from'./lib.mjs';
let failures=0;const check=(name,ok,detail)=>{reportCheck(name,ok,detail);if(!ok)failures++;};
const source=readFileSync('scripts/smoke.mjs','utf8'),from=source.indexOf('// ── 13g4. Lab 40:'),to=source.indexOf('// ── 13g5. Lab 41:',from);const block=source.slice(source.indexOf('\n{',from)+1,to);const browser=await launch(),url=pathToFileURL(resolve(root,'dist/index.html')).href;const loaded=page=>until(page,()=>window.__game,null,20000);
try{await Object.getPrototypeOf(async()=>{}).constructor('browser','url','loaded','openPage','check','untilTime',block)(browser,url,loaded,openPage,check,untilTime);if(failures)process.exitCode=1;}finally{await browser.close();}
