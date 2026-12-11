import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';import{resolve}from'node:path';import{spawnSync}from'node:child_process';
import{Client}from'@modelcontextprotocol/sdk/client/index.js';import{StdioClientTransport}from'@modelcontextprotocol/sdk/client/stdio.js';
import{blankGame}from'./gametools.mjs';import{root}from'./browser.mjs';
const dir=mkdtempSync(resolve(tmpdir(),'m3-art-')),p=blankGame('Original art interface');p.sound=false;writeFileSync(resolve(dir,'art.json'),JSON.stringify(p));
const transport=new StdioClientTransport({command:process.execPath,args:[resolve(root,'server/mcp.mjs'),'--games',dir],stderr:'pipe'}),client=new Client({name:'m3-art-test',version:'1'});await client.connect(transport);
const ops=[],call=async(name,args={})=>{const r=await client.callTool({name,arguments:args},undefined,{timeout:600000});ops.push({name,requestBytes:Buffer.byteLength(JSON.stringify(args)),responseBytes:Buffer.byteLength(JSON.stringify(r)),error:!!r.isError});return r;};
const pack={assets:[{id:'beacon',author:'Project author',license:'LicenseRef-Project-Owner',art:{width:32,height:32,shapes:[{kind:'polygon',points:[16,1,31,16,16,31,1,16],fill:'#ffd978',stroke:'#ffffff',lineWidth:1}]}}]},data=r=>r.structuredContent;
try{
 assert(!(await call('open_game',{name:'art'})).isError);
 const guide=await call('read_guide',{topic:'visual-assets'});assert(!guide.isError);assert(JSON.stringify(guide).includes('author_art_pack'));
 assert(JSON.stringify(await call('search_catalogue',{search:'cohesive asset palette'})).includes('visual-assets'));
 const made=await call('author_art_pack',pack);assert(!made.isError,JSON.stringify(made));assert.equal(data(made).assets[0].id,'beacon');assert(!JSON.stringify(made).includes('base64,'));
 const before=readFileSync(resolve(dir,'art.json'),'utf8');
 const bad=structuredClone(pack);bad.assets[0].id='another';bad.assets[0].art.shapes[0].onload='evil';const refused=await call('author_art_pack',bad);assert(refused.isError);assert(data(refused).errors[0].path.includes('onload'));assert.equal(readFileSync(resolve(dir,'art.json'),'utf8'),before);
 const inspected=data(await call('inspect_assets',{ids:['beacon'],fields:['metadata','provenance','hash']}));assert.equal(inspected.results[0].measured.width,32);assert.equal(inspected.results[0].provenance.status,'verified-original-vector');
 const object={id:'lantern',name:'Lantern',x:100,y:100,width:32,height:32,visible:true,tags:[],behaviors:[],visual:made.structuredContent.assets[0].visual};assert(! (await call('batch_edit',{operations:[{op:'addObject',scene:'level-1',value:object}]})).isError);
 assert(!(await call('check_game',{})).isError);
 assert(!(await call('undo')).isError);assert(!(await call('undo')).isError);assert.equal(Object.keys(JSON.parse(readFileSync(resolve(dir,'art.json'),'utf8')).assets).length,0);
 console.log('M3 MCP: progressive guide/discovery, original art, structured failure/atomicity, compact inspection, batch composition, restricted provenance and one-step undo passed.');
 mkdirSync(resolve(root,'test-output'),{recursive:true});
 writeFileSync(resolve(root,'test-output/m3a-authoring-operations.json'),JSON.stringify({operations:ops,providerTokens:null,providerCost:null,claim:'Observed payload bytes/operations; no token, cost or productivity ranking.'},null,2));
}finally{await client.close();await transport.close();}
writeFileSync(resolve(dir,'pack.json'),JSON.stringify(pack));
const run=args=>spawnSync(process.execPath,['scripts/game.mjs',...args],{cwd:root,encoding:'utf8',timeout:600000});
let r=run(['art',resolve(dir,'art.json'),resolve(dir,'pack.json')]);assert.equal(r.status,0,r.stderr+r.stdout);assert.equal(JSON.parse(r.stdout).assets[0].id,'beacon');
r=run(['assets',resolve(dir,'art.json'),'--ids','beacon','--fields','metadata,hash']);assert.equal(r.status,0,r.stderr+r.stdout);assert.equal(JSON.parse(r.stdout).results[0].measured.height,32);
console.log('M3 CLI: shared art/inspection implementation passed.');
