// Isolated deterministic injection into the actual Engine source; no browser processes launched.
import assert from 'node:assert/strict';
import {readFile,writeFile,rm} from 'node:fs/promises';
const base=`.m3d-owner-${process.pid}`;
const files=[`scripts/${base}-engine.mjs`,`scripts/${base}-browser.mjs`,`scripts/${base}-pages.mjs`,`scripts/${base}-exploration.mjs`];
try {
 const source=(await readFile('scripts/gametools.mjs','utf8')).replace("from './browser.mjs'",`from './${base}-browser.mjs'`).replace("from './built-pages.mjs'",`from './${base}-pages.mjs'`).replace("from './exploration.mjs'",`from './${base}-exploration.mjs'`);
 await writeFile(files[0],source);
 await writeFile(files[1],`export const root=process.cwd();export const sleep=async()=>{};export const openPage=async()=>({});export let launches=0,closes=0;export let fail=true;export const recover=()=>fail=false;export const failAgain=()=>fail=true;export const launch=async()=>{launches++;return {connected:true,close:async()=>{closes++;if(fail)throw Error('injected close failure')}}};`);
 await writeFile(files[2],`export const startBuiltPages=async()=>({player:'x',editor:'x',close:async()=>{}});`);
 await writeFile(files[3],`export const exploreGame=async()=>({summary:{status:'error',work:{cleanupErrors:1}},artifacts:{failure:{finding:'retained'}}});`);
 const {Engine}=await import(`./${base}-engine.mjs`),m=await import(`./${base}-browser.mjs`),engine=new Engine();
 await engine.replay(async()=>{});assert.equal(m.launches,1);
 await assert.rejects(engine.close(),/injected close failure/);assert.equal(m.closes,1);
 await assert.rejects(engine.replay(async()=>{}),/ownership unresolved/);assert.equal(m.launches,1);
 m.recover();await engine.close();assert.equal(m.closes,2);
 await engine.replay(async()=>{});assert.equal(m.launches,2);await engine.close();assert.equal(m.closes,3);
 m.failAgain();const {config,discrete}=await import('./m3d-fixtures.mjs');const second=new Engine();second.agent=async()=>({problems:[]});const result=await second.explore(discrete(),config());assert.equal(result.work.browserCleanup,'failed');assert.equal(second.inspectExploration('failure').finding,'retained');const launched=m.launches;await assert.rejects(second.replay(async()=>{}),/ownership unresolved/);assert.equal(m.launches,launched);m.recover();await second.close();await second.replay(async()=>{});assert.equal(m.launches,launched+1);await second.close();
 console.log('PASS failed shutdown retains ownership, blocks admission, preserves evidence and permits explicit recovery');
} finally {await Promise.all(files.map(f=>rm(f,{force:true})));}
