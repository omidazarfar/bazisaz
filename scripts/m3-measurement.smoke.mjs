import assert from 'node:assert/strict';
import {trialManifest,checkTrialManifest} from '../server/trial-manifest.mjs';
const a=trialManifest('Equivalent mobile brief');assert.deepEqual(checkTrialManifest(a),[]);assert.equal(a.provider.cost,null);assert.equal(a.metrics.screenshots,null);
a.provider.outputTokens=100;assert(checkTrialManifest(a).some(x=>x.path==='provider.evidence'));a.provider.evidence='Actual provider receipt in private experiment store';assert.deepEqual(checkTrialManifest(a),[]);
a.provider.cost=.02;assert(checkTrialManifest(a).some(x=>x.path==='provider.currency'));a.provider.currency='USD';assert.deepEqual(checkTrialManifest(a),[]);
a.metrics.screenshots=-1;assert(checkTrialManifest(a).some(x=>x.path==='metrics.screenshots'));a.metrics.screenshots=null;a.metrics.toolOperations=Infinity;assert(checkTrialManifest(a).some(x=>x.path==='metrics.toolOperations'));
a.metrics.toolOperations=null;a.timestamps={authoringStart:'2026-12-11T12:00:00Z',authoringEnd:'2026-12-11T11:00:00Z'};assert(checkTrialManifest(a).some(x=>x.path==='timestamps.authoringEnd'));
assert(checkTrialManifest({...trialManifest('x'),unknown:1}).length);assert(checkTrialManifest(null).length);assert(checkTrialManifest({...trialManifest('x'),brief:'x'.repeat(40000)}).length);
console.log('M3 measurement: null/actual-only usage, structure/bounds, dates, finite counts and cost provenance passed.');
