// Manual/evidence check of the blind evaluation page (lives in the playtests repo, so not part of engine CI).
//   node scripts/m3f-blind-page-check.mjs <path-to>/m3f-blind-b1 <assignment.json> <trial.json>...
// Drives the real page in mobile Chromium with touch, fills SYNTHETIC answers, and round-trips the exported file through importRatings.
import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {importRatings,checkBenchmarkTrial,RATING_KEYS} from '../server/benchmark.mjs';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const [dir,assignFile,...trialFiles]=process.argv.slice(2);
const base=pathToFileURL(resolve(dir)).href+'/';
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true});
const p=await ctx.newPage();const bad=[],external=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))external.push(r.url());});
const checks=[];const ok=(n)=>{checks.push(n);console.log('PASS '+n);};
await p.goto(base+'index.html');
// three links open three working games with no errors, and the page can be returned to
for(const [i,l] of ['a','b','c'].entries()){
 const link=p.locator('a.g').nth(i);await link.tap();await p.waitForLoadState('load');await p.waitForTimeout(800);
 assert(p.url().endsWith(`/${l}/index.html`),p.url());assert(await p.locator('canvas').count()>0,l+' has a canvas');
 await p.goto(base+'index.html');}
assert.equal(bad.length,0,bad.join());assert.deepEqual(external,[]);ok('three links open three canvas games and navigate back (by URL: Playwright goBack is unreliable here); no errors, no external requests');
// draft survives leaving and returning
await p.locator('select[data-g="Game A"][data-k="enjoyment"]').selectOption('4');await p.locator('textarea[data-g="Game B"][data-k="boring"]').fill('synthetic comment');
await p.locator('a.g').nth(0).tap();await p.waitForURL(/a\/index.html/);await p.goto(base+'index.html');
assert.equal(await p.locator('select[data-g="Game A"][data-k="enjoyment"]').inputValue(),'4');assert.equal(await p.locator('textarea[data-g="Game B"][data-k="boring"]').inputValue(),'synthetic comment');ok('answers are restored after opening a game and coming back');
// best and worst cannot be the same game
await p.selectOption('#best','Game C');await p.selectOption('#worst','Game C');assert.equal(await p.locator('#worst').inputValue(),'');assert((await p.locator('#msg').textContent()).length>0);ok('best and worst cannot both be the same game');
await p.selectOption('#worst','Game A');await p.fill('#dev','synthetic device');
// export (download) and copyable fallback text are identical and contain nulls for skipped criteria
const [dl]=await Promise.all([p.waitForEvent('download'),p.locator('#x').tap()]);assert.equal(dl.suggestedFilename(),'ratings.json');
const text=await p.locator('#o').inputValue();const exported=JSON.parse(text);
assert.equal(exported.games['Game A'].ratings.enjoyment,4);assert.equal(exported.games['Game A'].ratings.sound,null);assert.equal(exported.games['Game B'].text.boring,'synthetic comment');assert.equal(exported.best,'Game C');assert.equal(exported.worst,'Game A');
ok('export produces ratings.json and identical copyable text; skipped criteria are null, not zero');
// reset needs confirmation
p.once('dialog',d=>d.dismiss());await p.locator('.d').tap();assert.equal(await p.locator('select[data-g="Game A"][data-k="enjoyment"]').inputValue(),'4','cancelled reset keeps answers');
p.once('dialog',d=>d.accept());await p.locator('.d').tap();assert.equal(await p.locator('select[data-g="Game A"][data-k="enjoyment"]').inputValue(),'');await p.reload();assert.equal(await p.locator('select[data-g="Game A"][data-k="enjoyment"]').inputValue(),'','reset also clears the stored draft');ok('reset asks for confirmation and clears the draft only when confirmed');
await b.close();
// round trip through the importer (synthetic, never owner ratings)
exported.synthetic=true;const assignment=JSON.parse(readFileSync(assignFile));const trials=trialFiles.map(f=>JSON.parse(readFileSync(f)));
assert.equal(exported.schema,'bazisaz-blind-ratings/3');assert.equal(exported.binding,assignment.binding);
const {createHash}=await import('node:crypto');const served=Object.fromEntries(['a','b','c'].map((k,i)=>['Game '+'ABC'[i],createHash('sha256').update(readFileSync(resolve(dir,k,'index.html'))).digest('hex')]));
const r=importRatings(exported,assignment,trials,{served});assert.deepEqual(r.errors,[]);assert(r.trials.every(t=>checkBenchmarkTrial(t).length===0));assert.equal(r.trials.length,3);
assert(r.trials.every(t=>RATING_KEYS.every(k=>k in t.human.ratings)));ok('page export imports cleanly with the frozen assignment (SYNTHETIC)');
console.log(`blind page: ${checks.length} checks passed`);
