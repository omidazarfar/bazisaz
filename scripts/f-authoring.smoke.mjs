// Official MCP/CLI transactions, matched authoring task and actual response-byte measurements.
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {blankGame} from './gametools.mjs';
import {root} from './browser.mjs';
const dir=mkdtempSync(resolve(tmpdir(),'bazisaz-f-batch-')),p=blankGame('F authoring');p.sound=false;p.meta.transition='none';
for(const name of ['before','after'])writeFileSync(resolve(dir,name+'.json'),JSON.stringify(p));
const transport=new StdioClientTransport({command:process.execPath,args:[resolve(root,'server/mcp.mjs'),'--games',dir],stderr:'pipe'}),client=new Client({name:'f-authoring',version:'1'});
let log='';transport.stderr?.on('data',d=>log+=d);await client.connect(transport);
const metrics=[],call=async(name,args={})=>{const t=performance.now(),r=await client.callTool({name,arguments:args},undefined,{timeout:600000});metrics.push({name,requestBytes:Buffer.byteLength(JSON.stringify({name,arguments:args})),responseBytes:Buffer.byteLength(JSON.stringify(r)),wallMs:performance.now()-t,ok:!r.isError});return r;};
const data=r=>r.structuredContent??JSON.parse(r.content.filter(x=>x.type==='text').map(x=>x.text).join('\n'));
const file=name=>readFileSync(resolve(dir,name+'.json'),'utf8'),canonical=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b))):x);
const objects=Array.from({length:3},(_,i)=>({id:'foe'+i,name:'foe'+i,x:100+i*100,y:300,width:30,height:30,visual:{kind:'rect',color:'#80ccff'},visible:true,tags:['enemy'],behaviors:[],health:3}));
const rules=objects.map(o=>({id:'tap-'+o.id,when:{type:'tapObject',target:{by:'id',id:o.id}},condition:null,then:[{type:'damage',target:'first',amount:1}]}));
const ops=[...objects.map(value=>({op:'addObject',scene:'level-1',value})),...rules.map(value=>({op:'addRule',scene:'level-1',value}))];
let before,after,exported;
try{
 assert.ok((await client.listTools()).tools.some(t=>t.name==='batch_edit'));
 await call('open_game',{name:'before'});let start=metrics.length,t=performance.now();assert.ok(!(await call('add_objects',{scene:'level-1',objects})).isError);for(const rule of rules)assert.ok(!(await call('add_rule',{scene:'level-1',rule})).isError);before={operations:metrics.slice(start),wallMs:performance.now()-t,jsonBytes:Buffer.byteLength(file('before'))};
 await call('open_game',{name:'after'});start=metrics.length;t=performance.now();assert.equal(data(await call('batch_edit',{operations:ops})).ok,true);after={operations:metrics.slice(start),wallMs:performance.now()-t,jsonBytes:Buffer.byteLength(file('after'))};
 assert.equal(canonical(JSON.parse(file('before'))),canonical(JSON.parse(file('after'))),'equivalent requested outcome');
 const prior=file('after'),dry=data(await call('batch_edit',{dryRun:true,operations:[{op:'updateObject',scene:'level-1',id:'foe0',changes:{x:12}}]}));assert.equal(dry.dryRun,true);assert.equal(file('after'),prior);
 const nullBehavior=await call('batch_edit',{operations:[{op:'addObject',scene:'level-1',value:{id:'bad-behavior',behaviors:[null]}}]});assert.equal(nullBehavior.isError,true);assert.equal(data(nullBehavior).errors[0].path,'operations[0].value.behaviors[0]');assert.equal(file('after'),prior);
 const ambiguous=await call('batch_edit',{operations:[{op:'addRule',scene:'level-1',value:{id:'needs-target',when:{type:'tapObject',target:{by:'id',id:'missing'}},then:[]}},{op:'updateRule',scene:'level-1',id:'needs-target',changes:{note:'annotation'}}]});assert.equal(ambiguous.isError,true);assert.equal(data(ambiguous).errors[0].index,null);assert.deepEqual(data(ambiguous).errors[0].relatedIndices,[0,1]);assert.equal(file('after'),prior);
 const bad={op:'addRule',scene:'level-1',value:{id:'bad',when:{type:'touch',a:true,b:{by:'tag',tag:'enemy'}},then:[]}};
 const refused=await call('batch_edit',{operations:[{op:'updateObject',scene:'level-1',id:'foe0',changes:{health:9}},bad]});assert.equal(refused.isError,true);assert.equal(data(refused).errors[0].index,1);assert.equal(data(refused).errors[0].path,'operations[1].value.when.a');assert.equal(file('after'),prior);
 bad.value.when.a={by:'id',id:'foe0'};assert.equal(data(await call('batch_edit',{operations:[bad]})).ok,true);
 const grouped=data(await call('check_game',{structured:true,limit:2}));assert.equal(grouped.valid,true);assert.ok(grouped.details.length<=2);
 const guides={};for(const topic of ['start','reference','batch','diagnostics']){const result=await call('read_guide',{topic});assert.ok(!result.isError);guides[topic]=metrics.at(-1).responseBytes;}assert.ok(guides.start<guides.reference);
 const search=await call('search_catalogue',{search:'diagnostic:runtime.collision-callback-rejected'});assert.ok(!search.isError);
 const exportedReply=await call('export_web');assert.ok(!exportedReply.isError);exported=exportedReply.content.filter(c=>c.type==='text').map(c=>c.text).join('\n');
 assert.ok(!(await call('undo')).isError);assert.ok(!(await call('undo')).isError);assert.equal(canonical(JSON.parse(file('after'))),canonical(p),'one batch is one undo; dry-run/failures add no history');
 const record={timingCaveat:'Before task includes first lazy editor startup; wall times are observed but not a fair comparative speed result. Operations, bytes and authored outcome are comparable.',task:'Three identical enemy objects and three tap rules; best existing bulk-object tool +3 rule calls vs one atomic batch',before,after,guides,metrics,intentionalNegativeCases:metrics.filter(m=>!m.ok).length,validationErrorsInRepairTask:1,repairOperations:1,dryRuns:1,tokens:'unavailable',billedCost:'unavailable',quality:'functional equivalence asserted; no human quality score',exported};mkdirSync(resolve(root,'test-output/f'),{recursive:true});writeFileSync(resolve(root,'test-output/f/authoring-productivity.json'),JSON.stringify(record,null,2));
 console.log('F official authoring: equivalent4→1 calls, dry-run, rollback, exact malformed-reference repair, structured notes, discovery and official export passed');
}finally{await client.close();await transport.close();}
// CLI goes through the same built AgentApi after the MCP browser is released.
const projectPath=resolve(dir,'before.json'),operationsPath=resolve(dir,'ops.json');writeFileSync(operationsPath,JSON.stringify([{op:'updateObject',scene:'level-1',id:'foe0',changes:{health:7}}]));
let cli=spawnSync(process.execPath,['scripts/game.mjs','batch',projectPath,operationsPath],{cwd:root,encoding:'utf8'});assert.equal(cli.status,0,cli.stderr+cli.stdout);assert.equal(JSON.parse(readFileSync(projectPath,'utf8')).scenes[0].objects.find(o=>o.id==='foe0').health,7);
const prior=readFileSync(projectPath,'utf8');writeFileSync(operationsPath,JSON.stringify([{op:'updateObject',scene:'level-1',id:'absent',changes:{health:8}}]));cli=spawnSync(process.execPath,['scripts/game.mjs','batch',projectPath,operationsPath],{cwd:root,encoding:'utf8'});assert.equal(cli.status,1);assert.equal(JSON.parse(cli.stdout).errors[0].code,'batch.missing');assert.equal(readFileSync(projectPath,'utf8'),prior);
console.log('F CLI: shared transaction and failure atomicity passed');
