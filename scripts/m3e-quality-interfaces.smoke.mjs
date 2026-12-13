import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {discrete} from './m3d-fixtures.mjs';
const dir=resolve('test-output/m3e/interfaces');mkdirSync(dir,{recursive:true});writeFileSync(resolve(dir,'fixture.json'),JSON.stringify(discrete()));
const client=new Client({name:'m3e-smoke',version:'1'},{capabilities:{}}),transport=new StdioClientTransport({command:process.execPath,args:['server/mcp.mjs','--games',dir],stderr:'pipe'});
const call=(name,args)=>client.callTool({name,arguments:args});const val=r=>JSON.parse(r.content.find(c=>c.type==='text').text);
try {await client.connect(transport);const tools=(await client.listTools()).tools;assert(tools.some(t=>t.name==='review_quality_state'));assert(tools.some(t=>t.name==='compare_quality_state'));const missing=val(await call('compare_quality_state',{before:'missing',after:'missing'}));assert.equal(missing.status,'unavailable');await call('open_game',{name:'fixture'});const start=val(await call('start_playtest',{seed:7,deterministic:true}));const review=val(await call('review_quality_state',{session:start.session,includeDesign:true}));assert.equal(review.design.status,'advisory');assert.equal(review.coverage.design,'advisory');assert.equal(review.status,'partial');assert.equal(review.source.frame,0);assert.equal(review.source.projectRevision,start.projectRevision);assert.equal(review.coverage.visual,'not-evaluated');const shot=await call('review_quality_state',{session:start.session,mode:'screenshot',targets:['button'],includeReplay:true,includeExploration:true});assert(shot.content.some(c=>c.type==='image'));assert.equal(val(shot).coverage.visual,'captured-unreviewed');assert.equal(val(shot).source.frame,0);assert.equal(val(shot).replay.status,'unavailable');assert.equal(val(shot).exploration.status,'unavailable');assert(val(shot).selectedTargets.some(e=>e.definition==='button')); await call('close_playtest',{session:start.session});}
finally {await client.close();await transport.close();}
writeFileSync(resolve(dir,'script.json'),JSON.stringify({version:1,steps:[{operation:'quality',targets:['button']},{operation:'assert',path:'status',op:'eq',value:'partial'},{operation:'close'}]}));
const out=await promisify(execFile)(process.execPath,['scripts/game.mjs','playtest',resolve(dir,'fixture.json'),'--out',resolve(dir,'output'),'--script',resolve(dir,'script.json')],{timeout:180000,maxBuffer:256*1024});const result=JSON.parse(out.stdout.trim());assert.equal(result.ok,true,JSON.stringify(result));assert.equal(result.assertions[0].pass,true);console.log('PASS official MCP and scripted CLI share Lab quality projection');
