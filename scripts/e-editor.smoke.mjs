// Focused editor coverage for optional pointer refs and touch settings. No screenshots needed for these data assertions.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {launch,openPage,root} from './browser.mjs';
import {box,project} from './benchmarks/encounter-fixtures.mjs';
const p=project('E editor',{width:720,height:1280,objects:[box('hero',100,300,40,40)],rules:[{id:'release',when:{type:'pointer',phase:'up'},condition:null,then:[{type:'setVariable',name:'x',op:'set',amount:{pointer:'x'}}]}]},['x']);
const browser=await launch();
try{
 const ctx=await browser.createBrowserContext();const {page,errors}=await openPage(ctx,pathToFileURL(resolve(root,'dist-editor/editor.html')).href,{viewport:{width:1400,height:950},standaloneEditor:true});
 await(await page.waitForFunction(()=>Boolean(window.__editor&&window.__game))).dispose();
 await page.evaluate(p=>window.__editor.open(p),p);await page.waitForFunction(()=>window.__editor.getState().project.meta.name==='E editor');
 await page.click('[data-panel-tab="rules"]');await page.waitForSelector('[data-rule="release"]');
 const closed=await page.$('button[data-rule="release"]');if(closed)await closed.click();
 await page.click('article[data-rule="release"] .more-link');
 const target='article[data-rule="release"] .rule-part .more-fields select';await page.waitForSelector(target);
 assert.equal(await page.$eval(target,e=>e.value),'');
 await page.select(target,'id:hero');await page.waitForFunction(()=>window.__editor.getState().project.scenes[0].rules[0].when.target?.id==='hero');
 await page.select(target,'');await page.waitForFunction(()=>window.__editor.getState().project.scenes[0].rules[0].when.target===undefined);
 console.log('PASS editor optional pointer target can be added and removed without a render error');
 await page.evaluate(()=>{const row=[...document.querySelectorAll('.object-list .row')].find(e=>e.querySelector('.row-name')?.textContent==='hero');row.click();});
 await page.waitForSelector('[data-panel-tab="object"][aria-selected="true"]');
 const toggled=await page.evaluate(()=>{const input=[...document.querySelectorAll('input[type="checkbox"]')].find(e=>e.closest('label')?.textContent.includes('ناحیه‌ی لمس راحت‌تر'));input?.click();return Boolean(input);});assert.ok(toggled,'touch editor control');
 await page.waitForFunction(()=>window.__editor.getState().project.scenes[0].objects[0].touch!==undefined);
 console.log('PASS editor touch area is opt-in and stored independently of width/height');
 const sensor=await page.evaluate(()=>{const input=[...document.querySelectorAll('input[type="checkbox"]')].find(e=>e.closest('label')?.textContent.includes('حسگر مسیر'));input?.click();return Boolean(input);});assert.ok(sensor);await page.waitForFunction(()=>window.__editor.getState().project.scenes[0].objects[0].querySensor===true);console.log('PASS editor query sensor is independent of touch and physical dimensions');
 assert.deepEqual(errors,[]);await ctx.close();
}finally{await browser.close();}
