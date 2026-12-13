// Mock page/context: exercises official Lab ownership decisions, not a browser leak test.
import assert from 'node:assert/strict';
import {PlaytestLab} from './playtest.mjs';import {discrete} from './m3d-fixtures.mjs';
let attempts=0,fail=true,opens=0;const page={evaluate:async()=>({seed:7,deterministic:true}),isClosed:()=>false};
const lab=new PlaytestLab(async()=>{opens++;return {page,errors:[],dispose:async()=>{attempts++;if(fail)throw Error('cleanup-failed');}}},async()=>({}));
const s=await lab.start(discrete(),{seed:7});await assert.rejects(lab.close({session:s.session}),/ownership retained/);assert.equal(attempts,1);assert.equal(lab.active.status,'cleanup-failed');await assert.rejects(lab.start(discrete(),{seed:7}),/one playtest at a time/i);assert.equal(opens,1);fail=false;const closed=await lab.close({session:s.session});assert.equal(closed.status,'closed');assert.equal(attempts,2);assert.equal(lab.active,null);console.log('PASS Lab cleanup failure retains ownership and explicit retry closes (mock)');
