// Classification logic of the M3.F evaluator, with no browser. Fixtures are hand-made samples, not game evidence.
import assert from 'node:assert/strict';
import {normaliseState,classifyPixelResponse,classifyStateResponse,classifyPlay,mergeVerdicts} from '../server/eval-classify.mjs';
let n=0;const check=(name,f)=>{f();n++;console.log('PASS '+name);};
check('state names normalise; unknown names stay "other"',()=>{
 for(const [i,o] of [['Start','title'],['Play','play'],['Win','win'],['Game Over','lose'],['lose','lose'],['victory','win'],['Level 2','play'],['Shop','other'],[null,'other'],[7,'other']])assert.equal(normaliseState(i),o,String(i));});
check('pixel response: an animated game with matching control and tap changes is inconclusive, never "unresponsive"',()=>{
 const r=classifyPixelResponse([0.05,0.06,0.055,0.058],[0.056,0.06,0.07,0.057]);assert.equal(r.verdict,'unknown');assert(/inconclusive/.test(r.reason));});
check('pixel response: static without input but changing after taps is observed; clearly larger tap changes are observed',()=>{
 assert.equal(classifyPixelResponse([0,0,0],[0.04,0.05,0.05]).verdict,'observed');
 assert.equal(classifyPixelResponse([0.01,0.012,0.011],[0.05,0.06,0.07]).verdict,'observed');});
check('pixel response: too few or non-finite intervals are unknown',()=>{
 assert.equal(classifyPixelResponse([0],[0.1]).verdict,'unknown');assert.equal(classifyPixelResponse([0,0,0],[NaN,1,1]).verdict,'unknown');});
check('state response: verified only with a clean control and ≥80% taps changing the value',()=>{
 const c=[{before:0,after:0},{before:1,after:1},{before:0,after:0}];
 assert.equal(classifyStateResponse(c,[{before:0,after:1},{before:1,after:0},{before:0,after:1}]).verdict,'verified');
 assert.equal(classifyStateResponse(c,[{before:0,after:1},{before:1,after:1},{before:0,after:0}]).verdict,'failed');
 assert.equal(classifyStateResponse([{before:0,after:1},...c],[{before:0,after:1},{before:1,after:0},{before:0,after:1}]).verdict,'unknown','the value moved without input: no clean control');
 assert.equal(classifyStateResponse(c,[{before:null,after:1},{before:undefined,after:0},{before:0,after:1}]).verdict,'unknown','unreadable values are not counted');});
check('play classification: loss, win and restart need observed state samples; missing evidence is unknown, not failed',()=>{
 const s=(state,lives=3)=>({state,lives});
 let r=classifyPlay([s('title'),s('play'),s('play',2),s('lose',0),s('play',3)]);
 assert.deepEqual(r.verdicts,{start:'verified',loss:'verified',victory:'unknown',restart:'verified'});
 r=classifyPlay([s('title'),s('play'),s('win',1)]);assert.equal(r.verdicts.victory,'verified');assert.equal(r.verdicts.restart,'unknown');
 r=classifyPlay([s('title'),s('title')]);assert.deepEqual(Object.values(r.verdicts),['unknown','unknown','unknown','unknown']);assert(/not evidence that the path is impossible/.test(r.note));
 r=classifyPlay([s('play'),s('lose',0),s('play',1)]);assert.equal(r.verdicts.restart,'unknown','a "restart" that keeps the lost lives is not a restart');
 r=classifyPlay([{state:'play',t:3,score:1},{state:'play',t:41.5,score:7},{state:'lose',t:40}]);assert.equal(r.maxProgress.gameTime,41.5);assert.equal(r.maxProgress.score,7);assert.equal(r.verdicts.victory,'unknown','reaching 41.5 s of a 60 s course is not a win');
 r=classifyPlay([{state:'play'}]);assert.equal(r.maxProgress.gameTime,null);
 r=classifyPlay([null,{},{state:5}]);assert.equal(r.verdicts.start,'unknown');});
check('merge: any run verifying a path verifies it; absence stays unknown',()=>{
 const m=mergeVerdicts([{verdicts:{start:'verified',loss:'unknown',victory:'unknown',restart:'unknown'}},{verdicts:{start:'unknown',loss:'verified',victory:'unknown',restart:'unknown'}}]);
 assert.deepEqual(m,{start:'verified',loss:'verified',victory:'unknown',restart:'unknown'});});
console.log(`M3F evaluator classification: ${n} checks passed.`);
