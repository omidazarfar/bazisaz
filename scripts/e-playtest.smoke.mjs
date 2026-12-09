// E3 small strict-valid fixture; all gestures use the official persistent Lab lifecycle.
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {launch,openPage,root} from './browser.mjs';
import {loadEngine} from './catalogue/build.mjs';
import {PlaytestLab,normalizeInputs,LAB_LIMITS} from './playtest.mjs';
import {runPlaytestScript,validateScript} from './playtest-script.mjs';
import {box,project} from './benchmarks/encounter-fixtures.mjs';
const id=id=>({by:'id',id}),set=(name,amount,op='add')=>({type:'setVariable',name,amount,op}),rule=(id,when,then,more={})=>({id,when,condition:null,then,...more});
const p=project('E Lab fixture',{width:720,height:1280,objects:[box('player',100,400,40,40,{tags:['hero'],health:10}),box('drag',300,200,80,80,{behaviors:[{type:'draggable'}]}),box('charge',500,200,80,80,{touch:{padding:8}}),box('enemy',160,400,20,20,{tags:['enemy','foe'],health:3})],rules:[rule('down',{type:'pointer',phase:'down',target:id('charge')},[set('down',1)]),rule('release',{type:'pointer',phase:'up',target:id('charge')},[set('released',1),set('duration',{pointer:'duration'},'set')]),rule('cancel',{type:'pointer',phase:'cancel',target:id('charge')},[set('cancelled',1)]),rule('swipe',{type:'swipe',direction:'right'},[set('swipes',1)]),rule('blocked-condition',{type:'tap'},[set('wrong',1)],{condition:{name:'wrong',op:'>',value:100},otherwise:[set('otherwise',1)]}),rule('value',{type:'start'},[{type:'setValue',target:id('enemy'),name:'charges',amount:2,op:'set'}])]},['down','released','cancelled','duration','swipes','wrong','otherwise']);
const engine=await loadEngine();assert.deepEqual(engine.validate.validateProject(p,{strict:true}),[]);await engine.close();
const browser=await launch();const lab=new PlaytestLab(async project=>{const ctx=await browser.createBrowserContext();const played=await openPage(ctx,pathToFileURL(resolve(root,'dist/index.html')).href,{project,manual:true,freshStorage:true,viewport:{width:360,height:640}});await played.page.waitForFunction(()=>window.__game);return{...played,dispose:()=>ctx.close()};},async()=>({fixture:true}));
let passed=0;const check=(name,value)=>{assert.ok(value,name);console.log('PASS '+name);passed++;};
try{
 const {session}=await lab.start(p);const adv=args=>lab.advance({session,...args}),obs=args=>lab.observe({session,mode:'state',...args});
 await adv({frames:30});
 const a=await obs({fields:['health','values.charges','values.missing'],entityIds:['enemy'],diagnostics:[]});
 check('state preflight returns health/custom values without PNG',!a.png&&a.observation.entities[0].health===3&&a.observation.entities[0]['values.charges']===2&&a.observation.entities[0].unavailable.includes('values.missing'));
 const legacyState=(await obs({diagnostics:[]})).observation;check('legacy default optional guard/attack/nav fields remain omitted',legacyState.entities.every(e=>e.guard===undefined&&e.attack===undefined&&e.nav===undefined));
 const missingHealth=(await obs({entityIds:['drag'],fields:['health'],diagnostics:[]})).observation;check('undeclared selected health is unavailable rather than a false zero',missingHealth.entities[0].health===null&&missingHealth.entities[0].unavailable.includes('health'));
 const density=(await obs({diagnostics:['gameplay']})).observation;check('hero/foe aliases are observable and dual enemy tags deduplicate',density.gameplay.playerObserved&&density.gameplay.density.enemies===1);
 if(process.env.PREFLIGHT==='1') {console.log('E Lab preflight passed');await lab.close({session});}
 else {
 let frame=lab.active.frame;
 await adv({frames:1,inputs:[{frame,type:'pointerDown',pointerId:7,x:540,y:240}]});
 check('pointerDown stays held across operations',lab.summary(lab.active).heldPointers[0].pointerId===7);
 const wait=await obs();await new Promise(r=>setTimeout(r,80));const still=await obs();check('state inspection/model waiting does not advance manual clock',wait.observation.frame===still.observation.frame&&wait.observation.sceneTime===still.observation.sceneTime);
 frame=lab.active.frame;await adv({frames:7,inputs:[{frame:frame+5,type:'pointerUp',pointerId:7,x:700,y:800}]});
 let o=(await obs()).observation;check('up outside target preserves captured charge ownership/duration '+JSON.stringify(o.variables),o.variables.released===1&&o.variables.duration>.05&&o.heldPointers.length===0);
 frame=lab.active.frame;await adv({frames:8,inputs:[{frame,type:'hold',pointerId:8,x:540,y:240,frames:6,release:'cancel'}]});o=(await obs()).observation;check('hold cancellation is not a completed release',o.variables.cancelled===1&&o.variables.released===1);
 frame=lab.active.frame;await adv({frames:14,inputs:[{frame,type:'drag',pointerId:4,x:340,y:240,toX:440,toY:340,frames:12}]});o=(await obs({entityIds:['drag'],fields:['x','y']})).observation;check('drag is one lifecycle and moves the actual draggable object',Math.abs(o.entities[0].x-400)<1&&Math.abs(o.entities[0].y-300)<1);
 frame=lab.active.frame;await adv({frames:10,inputs:[{frame,type:'swipe',pointerId:9,x:100,y:700,toX:350,toY:700,frames:8}]});o=(await obs()).observation;check('swipe dispatches ordinary right gesture',o.variables.swipes===1);
 frame=lab.active.frame;await adv({frames:11,inputs:[{frame,type:'hold',pointerId:2,x:540,y:240,frames:10},{frame:frame+2,type:'hold',pointerId:3,x:100,y:700,frames:4}]});o=(await obs()).observation;check('concurrent pointers hold one control while using another',o.variables.released===2&&o.heldPointers.length===0);
 frame=lab.active.frame;await assert.rejects(adv({frames:1,inputs:[{frame,type:'pointerMove',pointerId:99,x:0,y:0}]}),/needs pointerDown/);check('invalid schedule rejected atomically',lab.active.frame===frame);
 await assert.rejects(adv({frames:0,inputs:[{frame,type:'drag',x:0,y:0,frames:20,points:[{at:10,x:1,y:1}]}]}),/Last path/);
 const shot=await lab.observe({session,mode:'screenshot',entityIds:['enemy']});check('screenshot/state association and separate capture counters',Boolean(shot.png)&&shot.observation.image.frame===shot.observation.frame&&lab.active.screenshotCount===1);
 const selected=(await obs({instances:[shot.observation.entities[0].instance],fields:['health'],variables:[],diagnostics:[]})).observation;check('runtime instance query and selected variables remain distinct',selected.entities.length===1&&Object.keys(selected.variables).length===0);
 await lab.active.page.evaluate(()=>{const g=window.__game;g.doActions([{type:'damage',target:{by:'id',id:'player'},amount:1}],{first:g.entities.find(e=>e.def.id==='enemy')});g.entities.find(e=>e.def.id==='enemy').alive=false;});await adv({frames:1});
 o=(await obs({entityIds:['enemy'],instances:[shot.observation.entities[0].instance]})).observation;check('destroyed object/instance is explicitly absent',o.absent.includes('enemy')&&o.absentInstances.length===1&&o.entities.length===0);check('player damage source/density/idle diagnostics are bounded',o.gameplay.playerDamageEvents===1&&o.gameplay.recent.some(e=>e.kind==='damage'&&e.source)&&o.gameplay.sampledSeconds>0);
 o=(await obs()).observation;const r=o.rules.rules.find(r=>r.rule==='blocked-condition');check('evaluated trigger/condition/otherwise/actions distinctions',r?.evaluated>0&&r.conditionFailed>0&&r.otherwiseExecuted>0&&r.actionsExecuted===0&&o.debug.recentRules.some(r=>r.rule==='blocked-condition'&&!r.ran&&r.otherwiseExecuted&&r.actionsExecuted));
 const record=lab.recording({session});check('version2 recordings retain old tap-compatible metadata and normalized lifecycle',record.contract==='bazisaz-playtest/2'&&record.inputs.some(e=>e.type==='pointerMove'&&e.version===2)&&record.inputs.every(e=>e.dispatched));
 await lab.restart({session});check('restart clears held pointers and returns frame zero',lab.active.frame===0&&lab.active.pointers.size===0);
 // Bounds can be tested at the boundary without generating thousands of expensive observations.
 lab.active.screenshotCount=LAB_LIMITS.screenshots;await assert.rejects(lab.observe({session}),/Screenshot observation budget/);check('state remains available after screenshot budget',Boolean((await obs()).observation));
 for(let i=0;i<LAB_LIMITS.history+2;i++)await obs({entityIds:[],variables:[],diagnostics:[]});check('state history is bounded independently of total observation count',lab.active.observations.length===256&&lab.recording({session}).observationsOmitted>0);
 lab.active.observationCount=LAB_LIMITS.observations;await assert.rejects(obs(),/State observation budget/);check('finite state limit has actionable diagnostics',true);
 await lab.close({session});check('teardown releases page and every pointer',lab.active===null&&lab.last.page.isClosed());
 const fakeEngine={startPlaytest:(p,o)=>lab.start(p,o),playtest:async(op,args)=>op==='recording'?lab.recording(args):lab[op==='cancel'?'close':op]({...args,...(op==='cancel'?{cancel:true}:{})})};
 const script={version:1,steps:[{operation:'advance',frames:12},{operation:'observe',mode:'state',entityIds:['enemy'],fields:['health'],diagnostics:[]},{operation:'assert',path:'entities.0.health',op:'eq',value:3},{operation:'restart'},{operation:'close'}]};
 const result=await runPlaytestScript(fakeEngine,p,script);check('noninteractive script reuses official Lab/assertions/restart/teardown',result.ok&&result.assertions[0].pass&&lab.active===null);
 assert.throws(()=>validateScript({version:1,steps:[{operation:'assert',path:'__proto__.x',op:'eq',value:1}]}));check('script has no executable expressions or prototype access',true);
 }
}finally{await lab.close({cancel:true}).catch(()=>{});await browser.close();}
assert.throws(()=>normalizeInputs([{frame:0,type:'pointerDown',x:Infinity,y:0}],0,p.meta));
assert.throws(()=>normalizeInputs(Array.from({length:3},()=>({frame:0,type:'drag',x:0,y:0,toX:100,toY:0,frames:2000})),0,p.meta),/Normalized input batch/);
console.log(`E Playtest: ${passed} checks passed`);
