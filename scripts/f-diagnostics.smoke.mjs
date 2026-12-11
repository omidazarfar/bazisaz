// F2: official selective Lab observation, opt-in CPU samples and resource ownership.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {launch,openPage,root} from './browser.mjs';
import {loadEngine} from './catalogue/build.mjs';
import {PlaytestLab} from './playtest.mjs';
import {box,project} from './benchmarks/encounter-fixtures.mjs';
const p=project('F diagnostics',{width:720,height:1280,objects:[box('player',20,200,30,30,{health:3,tags:['player']}),box('enemy',50,200,30,30,{health:4,tags:['enemy'],values:{charges:2}})],rules:[{id:'overlap',when:{type:'touch',a:{by:'id',id:'player'},b:{by:'id',id:'enemy'},phase:'stay'},condition:null,then:[]}]},['score']);
const engine=await loadEngine();assert.deepEqual(engine.validate.validateProject(p,{strict:true}),[]);await engine.close();
const browser=await launch(),lab=new PlaytestLab(async(project,options)=>{const played=await openPage(browser,pathToFileURL(resolve(root,'dist/index.html')).href,{project,manual:true,freshStorage:true});await played.page.waitForFunction(()=>window.__game);return{...played,dispose:()=>played.page.close()};},async()=>({fixture:true}));
let checks=0;const check=(name,value)=>{assert.ok(value,name);checks++;console.log('PASS '+name);};
try{
 const {session}=await lab.start(p);await lab.advance({session,frames:180});
 const page=lab.active.page;
 const before=await page.evaluate(()=>{const g=window.__game;g.getState=()=>{throw new Error('selective observation must not clone full state');};return g.readProfile();});
 const a=(await lab.observe({session,mode:'state',entityIds:['enemy'],fields:['health','values.charges'],diagnostics:['profile','resources','quality']})).observation;
 check('selected health/custom values bypass full getState',a.entities[0].health===4&&a.entities[0]['values.charges']===2);
 check('bounded opt-in timing distribution',a.profile.distributions.categories['simulation step'].retained===256&&a.profile.distributions.categories['simulation step'].count===360);
 check('resource entity and overlap counters',a.resources.active.entities===2&&a.resources.active.overlap.pairs===1&&a.resources.active.collisionCallbacks===0&&a.resources.lab.pendingInputs===0);
 check('memory estimates are separate from unavailable heap/GPU bytes',a.resources.memory.measuredJSHeapBytes===null&&a.resources.memory.rendererBytes===null&&a.resources.renderer.countsOnly);
 const frame=a.frame,time=a.sceneTime;
 const b=(await lab.observe({session,mode:'summary',diagnostics:['resources','quality']})).observation;
 check('resource read is non-mutating and manual clock remains stopped',b.frame===frame&&b.sceneTime===time&&b.resources.active.entities===2);
 check('runtime quality details have stable fields',Array.isArray(b.quality.details)&&b.quality.limit===12);
 const shot=await lab.observe({session,mode:'screenshot',fields:['health'],diagnostics:['profile']});
 check('screenshot/profile are associated with same frame',shot.png&&shot.observation.image.frame===frame&&shot.observation.profile.distributions.categories['render submission'].count===1);
 check('projection timing sampled without advancing simulation',shot.observation.profile.steps===before.steps&&shot.observation.profile.distributions.categories['observation projection'].count>=3);
 await page.evaluate(()=>window.__game.stopProfile());check('stop releases CPU history',(await lab.observe({session,mode:'state',diagnostics:['profile']})).observation.profile===null);
 await page.evaluate(()=>window.__game.startProfile());check('restart begins a new profile',(await lab.observe({session,mode:'state',diagnostics:['profile']})).observation.profile.steps===0);
 const ended=await page.evaluate(()=>{const g=window.__game;g.doActions([{type:'wait',seconds:10},{type:'setVariable',name:'score',op:'add',amount:1}],{});g.destroy();return{profile:g.readProfile(),resources:g.readResources()};});check('destroy stops timing and exposes inactive canvas',ended.profile===null&&ended.resources.destroyed&&ended.resources.active.entities===0&&ended.resources.renderer.canvasDestroyed);
 check('destroy separates stopped timers from retained data',ended.resources.active.timers===0&&ended.resources.retained.timers===1);
 await lab.close({session});
 const second=await lab.start(p,{profiling:false});await lab.advance({session:second.session,frames:2});const off=(await lab.observe({session:second.session,mode:'state',diagnostics:['profile']})).observation;check('Lab profiling false disables timing/encounter sampling explicitly',off.profile===null&&off.settings.profiling===false);await lab.close({session:second.session});
 assert.throws(()=>PlaytestLab.options({profiling:'yes'}),/true or false/);
 console.log('F diagnostics: '+checks+' passed');
}finally{await lab.close({cancel:true}).catch(()=>{});await browser.close();}
