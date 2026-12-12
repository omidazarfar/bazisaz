// M3.D independent implementation. Conceptual reference: Ludra37eabcbe solve/fuzz;
// no upstream code copied, no model calls, no simulated substitute or state restoration.
import { createHash } from 'node:crypto';
import { EXPLORATION_FORMAT, EXPLORATION_LIMITS, validateExploration, compileStrategy, seeded } from './exploration-contract.mjs';
import { evaluateAssertions, projectIdentity, replayRecording, validateRecording, proposeRegression } from './recording.mjs';

const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
// Compare actually dispatched prefixes, never scheduled suffixes beyond terminal success.
export function exercisedPerturbation(basePlan, variantPlan, baseRun, variantRun, actionIndex) {
 const boundary=Math.min(baseRun.frame??0,variantRun.frame??0);
 const prefix=run=>(run.recording?.inputs??[]).filter(e=>e.frame<boundary);
 const a=prefix(baseRun),b=prefix(variantRun);
 if(JSON.stringify(a)!==JSON.stringify(b))return {exercised:true,reason:'dispatched input prefixes differ',throughFrame:boundary};
 const ar=basePlan.ranges[actionIndex],br=variantPlan.ranges[actionIndex];
 if(boundary>0&&ar&&br&&ar.end!==br.end&&boundary>=Math.max(ar.end,br.end))return {exercised:true,reason:'changed action boundary reached in both runs',throughFrame:boundary};
 return {exercised:false,reason:'changed schedule was not reached before termination',throughFrame:boundary};
}

const LIMITATIONS=[
 'Finite tested action space and budgets only; exhaustion is not proof of impossibility.',
 'Beam retention is heuristic; projected gameplay hashes are never used to merge branches.',
 'Actual official player, fresh frame-zero replay per candidate; no snapshot/restore.',
 'Chromium evidence only. Successful strategies do not establish discoverability, fairness, accessibility or enjoyment.',
 'Cooperative wall/cancellation checks between <=60 candidate frames (600 during official verification); browser startup/IPC may exceed the deadline.',
];

/** Runs in the official player, using its full state. Only selected evidence leaves the page. */
function probeFrame(g, evaluate, request, frame) {
 const state=g.gameplayState();
 if(state.objectsOmitted||state.truncated||state.objects.length>2048||state.variables.length>1024)return {unsupported:'full observation exceeds supported bound (2048 objects/1024 variables)'};
 const numeric=[];
 for(const e of g.entities)if(e.alive){for(const k of ['x','y','vx','vy'])if(!Number.isFinite(e[k]))numeric.push(`${e.def.id}.${k}`);for(const [k,v]of e.values)if(typeof v==='number'&&!Number.isFinite(v))numeric.push(`${e.def.id}.values.${k}`);}
 for(const [k,v]of g.variables??[])if(typeof v==='number'&&!Number.isFinite(v))numeric.push(`variables.${k}`);
 if(numeric.length)return {defect:{code:'exploration.non-finite',fields:numeric.slice(0,8)}};
 const objective=evaluate(state,request.objective.all),failure=evaluate(state,request.failure),invariants=evaluate(state,request.invariants);
 const unknown=[...objective,...failure,...invariants].find(r=>r.outcome==='unknown');
 if(unknown)return {unsupported:`assertion evidence unknown: ${unknown.path}: ${unknown.reason}`};
 const violation=invariants.filter(r=>!r.passed);
 const diag=g.readGameplay?.();
 const telemetry=diag?{damageAttempts:diag.damageAttempts,confirmedDamage:diag.confirmedDamage,playerDamageEvents:diag.playerDamageEvents,playerDamage:diag.playerDamage,idleSeconds:diag.idleSeconds,enemies:diag.density?.enemies,densityTruncated:diag.density?.truncated,hitAttempts:diag.hitAttempts,hitCallbacks:diag.hitCallbacks,input:{...g.inputStats}}:null;
 const probes=evaluate(state,request.probes.map(path=>({path,op:'==',value:0}))).map(r=>{const available=r.outcome!=='unknown'&&!r.missing;const truncated=available&&typeof r.actual==='string'&&r.actual.length>200;return {path:r.path,value:available?(truncated?r.actual.slice(0,200)+'…':r.actual):null,available,reason:available?null:r.reason??'unavailable',...(truncated?{truncated:true,originalChars:r.actual.length}:{} )};});
 let score=0;
 for(const h of request.progress){const r=evaluate(state,[{path:h.path,op:'==',value:h.target}])[0];if(!r.missing&&r.outcome!=='unknown'&&typeof r.actual==='number'&&Number.isFinite(r.actual))score-=h.weight*Math.min(1e6,Math.abs(r.actual-h.target)/h.scale);}
 for(const row of [...objective,...failure,...invariants])if(typeof row.actual==='string'&&row.actual.length>200){row.actual=row.actual.slice(0,200)+'…';row.actualTruncated=true;}
 return {frame,scene:state.scene,time:state.time,score,telemetry,objective,success:objective.every(r=>r.passed),failed:failure.some(r=>r.passed),violation,probes};
}

/** No writes to gameplay state: open, dispatch official inputs, fixed-step, inspect, dispose. */
async function execute({project,request,plan,openPlayer,playerHash,work,stop,verification=false,stopOnSuccess=true}){
 if(stop())return {status:'interrupted',reason:stop()};
 if(work.chargedFrames+plan.frames>request.budget.frames)return {status:'budget',reason:'total-frame-budget'};
 if(work.executions>=request.budget.candidates)return {status:'budget',reason:'execution-budget'};
 work.chargedFrames+=plan.frames;work.executions++;work.contextAttempts++;
 let played,frame=0,index=0;const hashes=[],samples=[],scenes=[],events=[];let last=null;const start=performance.now();
 try{
  played=await openPlayer({project,...request.initial,playOptions:{seed:request.initial.seed,deterministic:true,reducedMotion:request.initial.reducedMotion}});
  work.contextsOpened++;work.activeContexts++;work.peakContexts=Math.max(work.peakContexts,work.activeContexts);
  const init=await played.page.evaluate(()=>({seed:window.__game.rng.seed,view:{width:window.__game.view.width,height:window.__game.view.height},scene:window.__game.scene.id}));
  if(init.seed!==request.initial.seed)return {status:'unsupported',reason:'official player did not initialize requested seed'};
  if(plan.inputs.some(e=>e.x!==undefined&&(e.x>init.view.width||e.y>init.view.height)))return {status:'unsupported',reason:'action coordinate exceeds actual fitted view; use view coordinates'};
  scenes.push({frame:0,scene:init.scene,reason:'start'});
  // Trusted evaluator source only, not a string from the request.
  await played.page.evaluate(`window.__bazisazExplorationProbe = (${probeFrame.toString()}); window.__bazisazExplorationAssertions = (${evaluateAssertions.toString()});`);
  await played.page.evaluate(()=>{window.__bazisazExplorationHeld={keys:new Set(),fingers:new Map()};});
  const interval=Math.max(1,Math.ceil(Math.max(1,plan.frames)/24));
  while(frame<=plan.frames){
   if(stop())return {status:'interrupted',reason:stop(),frame};
   const end=Math.min(plan.frames,frame+60),due=plan.inputs.filter(e=>e.frame>=frame&&e.frame<end);
   const out=await played.page.evaluate(({request,start,end,due,interval,stopOnSuccess})=>{
    const g=window.__game,api=window.__bazisazReplay,held=window.__bazisazExplorationHeld;
    const hashes=[],samples=[],events=[],scenes=[];let index=0,frame=start,last;
    const inspect=()=>{last=window.__bazisazExplorationProbe(g,window.__bazisazExplorationAssertions,request,frame);if(samples.length<64&&(frame===0||frame%interval===0||last.success||last.failed||last.violation?.length))samples.push(last);return last.unsupported||last.defect||last.violation?.length||last.failed||(stopOnSuccess&&last.success);};
    let halt=inspect();
    while(frame<end&&!halt){
     while(index<due.length&&due[index].frame===frame){const e=due[index++];
      // Recording v1 stores the actual pointer lifecycle, not the convenience tap.
      const expanded=e.type==='tap'?[{frame,type:'pointerDown',pointerId:1,x:e.x,y:e.y},{frame,type:'pointerUp',pointerId:1,x:e.x,y:e.y}]:[{...e}];
      for(const actual of expanded){delete actual.space;delete actual.version;api.dispatch(g,actual,held.fingers,held.keys);events.push(actual);}
     }
     const scene=g.scene.id;g.stepManualFrame(1/60);frame++;
     if(g.scene.id!==scene)scenes.push({frame,scene:g.scene.id,reason:'change'});
     if(frame%60===0)hashes.push(api.stateHash(g.gameplayState()));
     halt=inspect();
     // Same renderer ownership boundary as the official Lab: drain Pixi update queues at bounded intervals.
     if(frame%60===0)(g.app.render(),g.app.render());
    }
    return {frame,dispatched:index,events,hashes,samples,scenes,last,finalHash:api.stateHash(g.gameplayState()),held:{keys:held.keys.size,pointers:held.fingers.size},resources:g.readResources?.()??null};
   },{request:{objective:request.objective,failure:request.failure,invariants:request.invariants,progress:request.progress,probes:request.probes},start:frame,end,due,interval,stopOnSuccess});
   work.frames+=out.frame-frame;if(verification)work.verificationFrames+=out.frame-frame;else work.prefixFrames+=Math.min(out.frame-frame,Math.max(0,(plan.ranges.at(-1)?.start??0)-frame));
   frame=out.frame;index+=out.dispatched;events.push(...out.events);hashes.push(...out.hashes);scenes.push(...out.scenes);for(const s of out.samples)if(samples.length<32)samples.push(s);last=out.last;
   if(last.unsupported)return {status:'unsupported',reason:last.unsupported,frame};
   if(last.defect||last.violation?.length||last.failed||(stopOnSuccess&&last.success)||frame===plan.frames){
    const errors=played.pageErrors??[];
    const origin=new URL(played.page.url()).origin;
    if((played.requests??[]).some(r=>new URL(r.url).origin!==origin))return {status:'unsupported',reason:'external network requests are outside offline exploration semantics',frame};const status=errors.length?'error':last.defect||last.violation?.length?'finding':last.failed?'failed':last.success?'success':'completed';
    const recording={format:'bazisaz-recording/1',id:digest({project:projectIdentity(project),seed:request.initial.seed,events,frame,hash:out.finalHash}).slice(0,24),createdAt:new Date().toISOString(),project:{name:project.meta.name,appId:project.app.appId,hash:projectIdentity(project)},build:{playerHash},settings:{seed:request.initial.seed,deterministic:true,stepSeconds:1/60,reducedMotion:request.initial.reducedMotion,fill:request.initial.fill,lighten:false,startScene:project.startScene},viewport:{css:request.initial.viewport,view:init.view},storage:{policy:'snapshot',complete:true,entries:request.initial.storage},inputs:events,scenes,checks:{every:60,hashes},keyframes:[],marks:[],unsupported:[],end:{frame,reason:'stopped',complete:true,finalHash:out.finalHash}};
    const checked=validateRecording(recording);if(!checked.ok)return {status:'error',reason:'generated witness failed recording validation',errors:checked.errors};
    return {status,frame,index,last,samples,recording,held:out.held,resources:out.resources,error:errors.slice(0,3),wallMilliseconds:performance.now()-start};
   }
  }
 }catch(e){if(e?.contextCleanupFailed){work.cleanupErrors++;work.contextsOpened++;work.activeContexts++;work.peakContexts=Math.max(work.peakContexts,work.activeContexts);}return {status:'error',frame,reason:String(e.message??e).slice(0,300)};}
 finally{if(played){try{await played.dispose();work.contextsClosed++;}catch{work.cleanupErrors++;}finally{work.activeContexts=work.contextsOpened-work.contextsClosed;}}}
}

/** Single bounded request; detailed artifacts returned separately from the compact summary. */
export async function exploreGame({project,config,openPlayer,playerHash,signal=null,onProgress=null}){
 const checked=validateExploration(config);if(!checked.ok)return {summary:checked,artifacts:{}};
 const request=checked.request,started=performance.now(),identity={project:projectIdentity(project),player:playerHash};
 const base={run:digest({project:projectIdentity(project),config}).slice(0,24),format:'bazisaz-exploration-result/1',operation:request.operation,identity,seed:request.initial.seed,information:{declared:request.information,actual:'diagnostic',note:'Objectives/progress/probes use internal runtime evidence; no human discoverability claim.'},objective:request.objective,method:'fresh-prefix-replay',search:{algorithm:request.operation==='solve'?'heuristic-beam':'bounded-policy-execution',complete:false,projectedHashPruning:false},limitations:[...LIMITATIONS]};
 if(!playerHash)return {summary:{...base,status:'unsupported',reason:'player identity unavailable'},artifacts:{}};
 if(request.identity&&(request.identity.project&&request.identity.project!==identity.project.value||request.identity.player&&request.identity.player!==playerHash))return {summary:{...base,status:'invalid',reason:'requested project/player identity does not match'},artifacts:{}};
 for(const key of Object.keys(request.initial.storage))if(!key.startsWith(`save:${project.app.appId}:`))return {summary:{...base,status:'invalid',reason:'initial storage contains another game key'},artifacts:{}};
 const unsupported=[];const scanStack=[project.scenes];let scanned=0;while(scanStack.length){const value=scanStack.pop();if(!value||typeof value!=='object')continue;if(++scanned>50000){unsupported.push('project structural scan exceeds50000 nodes');break;}if(['tilt','padButton','padAxis'].includes(value.type))unsupported.push(value.type);for(const v of Object.values(value))if(v&&typeof v==='object')scanStack.push(v);}
 if(unsupported.length)return {summary:{...base,status:'unsupported',reason:`unsupported external input semantics: ${[...new Set(unsupported)].join(', ')}`},artifacts:{}};
 const work={frames:0,chargedFrames:0,executions:0,expanded:0,prefixFrames:0,verificationFrames:0,cleanupErrors:0,contextAttempts:0,contextsOpened:0,contextsClosed:0,activeContexts:0,peakContexts:0,peakRetained:0,rejectedPaths:0,verificationRuns:0};
 const stop=()=>signal?.aborted?'cancelled':performance.now()-started>=request.budget.wallSeconds*1000?'wall-clock-budget':null;
 const artifacts={config:structuredClone(config),episodes:[]},runs=[],findings=[],pathRejections=[];let best=null,witness=null,termination=null,status='exhausted',fatal=null;
 const admission=()=>fatal??(work.cleanupErrors?'player-context-cleanup-failed':null);
 const run=async(plan,opts={})=>{if(admission())return {status:'error',reason:admission()};if(work.executions>=request.budget.candidates){termination='execution-budget';runs.push({status:'budget',reason:termination,actions:plan.ids,frame:0});return {status:'budget',reason:termination};}const r=await execute({project,request,plan,openPlayer,playerHash,work,stop,...opts});if(work.cleanupErrors){r.status='error';r.reason='player-context-cleanup-failed';}if(r.status==='error')fatal=r.reason??'unrecoverable-execution-error';runs.push({id:r.recording?.id??null,actions:plan.ids,frame:r.frame??0,status:r.status,score:r.last?.score??null,probes:r.last?.probes??[],samples:r.samples??[],wallMilliseconds:r.wallMilliseconds??null,telemetry:r.last?.telemetry??null,reason:r.reason??null});if(r.last&&(!best||r.last.score>best.score))best={score:r.last.score,actions:plan.ids,frame:r.frame};if(r.status==='unsupported'||r.status==='error')termination=r.reason??r.error?.[0]??r.status;if(r.status==='budget'||r.status==='interrupted')termination=r.reason;onProgress?.({executions:work.executions,frames:work.frames,best});return r;};
 const verify=async(r,assertions=request.objective.all)=>{
  if(admission())return {verified:false,status:'error',reason:admission()};
  if(!r.recording)return {verified:false,status:'unverified',reason:'no valid recording'};
  const frames=r.recording.end.frame;
  if(stop()||work.chargedFrames+frames>request.budget.frames||work.executions>=request.budget.candidates)return {verified:false,status:'unverified',reason:stop()??'verification budget unavailable'};
  work.chargedFrames+=frames;work.executions++;work.verificationRuns++;work.contextAttempts++;
  let replay;
  const countedOpen=async options=>{let p;try{p=await openPlayer(options);}catch(e){if(e?.contextCleanupFailed){work.cleanupErrors++;work.contextsOpened++;work.activeContexts++;work.peakContexts=Math.max(work.peakContexts,work.activeContexts);}throw e;}work.contextsOpened++;work.activeContexts++;work.peakContexts=Math.max(work.peakContexts,work.activeContexts);return {...p,dispose:async()=>{try{await p.dispose();work.contextsClosed++;}catch{work.cleanupErrors++;}finally{work.activeContexts=work.contextsOpened-work.contextsClosed;}}};};
  replay=await replayRecording({recording:r.recording,project,playerHash,openPlayer:countedOpen,assertions});
  const used=replay.frames??0;work.frames+=used;work.verificationFrames+=used;
  if(work.cleanupErrors){fatal='player-context-cleanup-failed';termination=fatal;}else if(replay.status==='error'){fatal=replay.reason??'unrecoverable-replay-error';termination=fatal;}
  const verified=work.cleanupErrors===0&&!stop()&&replay.status==='matched'&&replay.coverage?.inputs.dispatched===r.recording.inputs.length&&replay.assertionResults?.every(a=>a.passed)===true;
  return {verified,status:replay.status,coverage:replay.coverage??null,identity:replay.identity??null,assertions:replay.assertionResults?.map(r=>typeof r.actual==='string'&&r.actual.length>200?{...r,actual:r.actual.slice(0,200)+'…',actualTruncated:true}:r)??null,divergence:replay.divergence??null,reason:stop()??replay.reason??null};
 };
 const accept=async(r,plan)=>{
  const v=await verify(r);artifacts.witness={recording:r.recording,actions:plan.ids,verification:v};
  if(v.verified){status='solved';witness=r.recording.id;}else{status='unverified';termination=v.reason??v.status;}
 };
 const investigate=async(r,plan)=>{
  if(r.status!=='finding')return;
  const assertions=r.last.violation?.length?r.last.violation.map(({path,op,value})=>({path,op,...(value===undefined?{}:{value})})):null;
  // A non-finite runtime finding has no legal scalar assertion yet: retain as suspected, never claim reproduced.
  if(!assertions){findings.push({classification:'suspected',code:r.last.defect?.code,frame:r.frame,reason:'requires explicit reproducible assertion'});return;}
  const opposite=assertions.map(a=>({...a,op:({'==':'!=','!=':'==','<':'>=','<=':'>','>':'<=','>=':'<',exists:'absent',absent:'exists'})[a.op]}));
  // A single failing invariant is enough; verify its negation at the exact witnessed frame.
  const v=await verify(r,[opposite[0]]);const finding={classification:v.verified?'reproduced-assertion-violation':'suspected',frame:r.frame,assertion:assertions[0],verification:v,recording:r.recording.id};
  findings.push(finding);if(!v.verified&&!artifacts.suspectedFailure)artifacts.suspectedFailure={recording:r.recording,actions:plan.ids,finding};if(v.verified&&!artifacts.failure){artifacts.failure={recording:r.recording,actions:plan.ids,finding};artifacts.regression=proposeRegression(r.recording,{frame:r.frame,assertions:[assertions[0]],expected:'Declared invariant must hold.',failing:'Independently replayed invariant violation.',title:'Exploration invariant violation'});artifacts.regression.exploration={run:base.run,classification:finding.classification,originalWitness:r.recording.id,review:'required; no repair knowledge promoted'};}
 };
 const compile=(ids,options)=>{try{return compileStrategy(request,ids,options);}catch(e){work.rejectedPaths++;if(pathRejections.length<8)pathRejections.push({code:e.code??'exploration.invalid-path',path:e.path??'$.actions',message:String(e.message).slice(0,200)});return null;}};
 try{
 if(request.operation==='solve'){
  let frontier=[[]];
  for(let depth=0;depth<=request.budget.depth&&frontier.length&&!termination;depth++){
   const next=[];
   for(const prefix of frontier){
    const idsList=depth===0?[[]]:request.actions.map(a=>[...prefix,a.id]);
    for(const ids of idsList){
     const plan=compile(ids);if(!plan)continue;
     const r=await run(plan);work.expanded++;
     if(r.status==='success'){await accept(r,plan);termination='witness';break;}
     if(r.status==='finding')await investigate(r,plan);
     if(['budget','interrupted','error','unsupported'].includes(r.status))break;
     if(r.status==='completed'&&depth<request.budget.depth)next.push({ids,score:r.last.score,order:work.expanded});
    }
    if(termination||status!=='exhausted')break;
   }
   work.peakRetained=Math.max(work.peakRetained,next.length);
   next.sort((a,b)=>b.score-a.score||a.order-b.order);frontier=next.slice(0,request.budget.beam).map(x=>x.ids);
  }
 }else if(request.operation==='timing'){
  const plan=compile(request.strategy);if(!plan)termination='invalid baseline strategy';else{
   const r=await run(plan),baseline=r;if(r.status!=='success')termination='baseline did not achieve objective';else{await accept(r,plan);if(status==='solved'){
    status='completed';for(const variant of request.variants){const p=compile(request.strategy,{variant});if(!p){runs.push({variant,status:'invalid',reason:'perturbation violates input lifecycle/bounds'});continue;}const changed=p.frames!==plan.frames||JSON.stringify(p.inputs)!==JSON.stringify(plan.inputs);if(!changed){runs.push({variant,status:'no-op',changed:false,reason:'effective input schedule and elapsed frames unchanged'});continue;}const r=await run(p),exercise=exercisedPerturbation(plan,p,baseline,r,variant.actionIndex),v=r.status==='success'?await verify(r):null;runs.at(-1).variant=variant;runs.at(-1).changed=true;runs.at(-1).frameDelta=p.frames-plan.frames;runs.at(-1).exercise=exercise;runs.at(-1).verification=v;if(termination&&['budget','interrupted','error','unsupported'].includes(r.status))break;}
   }}
  }
 }else if(request.operation==='recover'){
  const plan=compile(request.prefix);if(!plan)termination='invalid prefix';else{
   const before=await run(plan);if(before.status==='success'){await accept(before,plan);status=status==='solved'?'recovered':status;}else if(before.status==='completed'){
    status='recovery-exploration';artifacts.softlock={classification:'recovery-exploration',prefix:request.prefix,recoveryAttempts:[],note:'Incomplete objective alone does not establish a suspected softlock; finite recovery cannot prove impossibility.'};
    for(const recovery of request.recovery){const p=compile([...request.prefix,...recovery]);if(!p)continue;const r=await run(p),v=r.status==='success'?await verify(r):null;artifacts.softlock.recoveryAttempts.push({actions:recovery,status:r.status,verification:v});if(v?.verified){status='recovered';artifacts.softlock.classification='recovered';artifacts.witness={recording:r.recording,actions:p.ids,verification:v};witness=r.recording.id;break;}if(termination)break;}
   }
  }
 }else{
  const random=seeded(request.initial.seed);status='completed';
  for(const policy of request.policies){for(let trial=0;trial<request.budget.runs;trial++){
   let ids=[];
   if(policy.kind==='guided') {
    // One-step lookahead on real prefixes. Resource/health/distance priorities come from declared progress,
    // never from hidden future RNG or state writes. Candidate/replay work shares the global budget.
    let chosen=null;
    for(let depth=0;depth<request.budget.depth&&!termination;depth++) {
     let ranked=null;
     for(const action of request.actions) {
      const p=compile([...ids,action.id]);if(!p)continue;
      const r=await run(p);runs.at(-1).policyCandidate=policy.id;
      if(r.status==='finding')await investigate(r,p);
      if(r.status==='success'){const v=await verify(r);if(v.verified){chosen={p,r,v};break;}}
      if(r.status==='completed'&&(!ranked||r.last.score>ranked.r.last.score))ranked={p,r};
      if(termination)break;
     }
     if(chosen)break;
     if(!ranked)break;
     ids=ranked.p.ids;chosen=depth===request.budget.depth-1?ranked:null;
    }
    if(chosen){runs.push({id:chosen.r.recording?.id??null,policy:policy.id,trial,actions:chosen.p.ids,frame:chosen.r.frame,status:chosen.r.status,verification:chosen.v??null,probes:chosen.r.last?.probes??[],samples:[],episode:true});if(chosen.v?.verified&&!artifacts.witness){artifacts.witness={recording:chosen.r.recording,actions:chosen.p.ids,verification:chosen.v};witness=chosen.r.recording.id;}}
    if(termination)break;continue;
   }
   // Each episode is executed continuously once; random generator is independent of gameplay RNG.
   if(policy.kind==='sequence')ids=policy.actions;
   else if(policy.kind==='inactive'){const wait=request.actions.find(a=>!a.events.length);if(!wait){status='unsupported';termination='inactive policy requires an explicit no-input action';break;}ids=Array(request.budget.depth).fill(wait.id);}
   else for(let d=0;d<request.budget.depth;d++)ids.push(request.actions[policy.kind==='cycle'?d%request.actions.length:Math.floor(random()*request.actions.length)].id);
   const plan=compile(ids);if(!plan)continue;const r=await run(plan);runs.at(-1).policy=policy.id;runs.at(-1).trial=trial;
   if(r.status==='success'){const v=await verify(r);runs.at(-1).verification=v;if(v.verified&&!artifacts.witness){artifacts.witness={recording:r.recording,actions:ids,verification:v};witness=r.recording.id;}}
   if(r.status==='finding')await investigate(r,plan);
   if(r.recording&&artifacts.episodes.length<4)artifacts.episodes.push({policy:policy.id,trial,actions:ids,recording:r.recording,claim:'observed episode; use official replay for independent reproduction'});
   if(termination)break;
  }if(termination)break;}
 }
 // Bounded deletion minimization: preserve original; re-execute and independently replay every accepted shrink.
 if(artifacts.failure?.finding?.verification?.verified&&request.minimize&&!admission()&&!stop()&&(!termination||termination==='witness')){let ids=[...artifacts.failure.actions];for(let i=0,attempt=0;i<ids.length&&attempt<request.minimize&&!stop()&&!admission();attempt++,i++){
  const smaller=ids.filter((_,j)=>j!==i),plan=compile(smaller);if(!plan)continue;const r=await run(plan);if(r.status!=='finding')continue;const a=artifacts.failure.finding.assertion;if(!r.last?.violation?.some(x=>x.path===a.path&&x.op===a.op&&JSON.stringify(x.value)===JSON.stringify(a.value)))continue;const op=({'==':'!=','!=':'==','<':'>=','<=':'>','>':'<=','>=':'<',exists:'absent',absent:'exists'})[a.op];const v=await verify(r,[{...a,op}]);if(v.verified){ids=smaller;artifacts.minimized={recording:r.recording,actions:ids,verification:v};i=-1;}
 }}
 }catch(e){status='error';termination=String(e.message??e).slice(0,300);}
 if(stop()&&!['solved','recovered','unverified','error'].includes(status)){status='interrupted';termination=stop();}
 else if(termination&&['execution-budget','total-frame-budget'].includes(termination)&&!['solved','recovered','unverified'].includes(status))status='exhausted';
 else if(termination&&runs.at(-1)?.status==='unsupported')status='unsupported';
 else if(termination&&runs.at(-1)?.status==='error')status='error';
 if(work.executions===0&&work.rejectedPaths>0){status='invalid';termination='no-valid-executable-strategy';}
 if(fatal||work.cleanupErrors){status='error';termination=fatal??'player-context-cleanup-failed';}
 const qualityNotes=runs.filter(r=>r.status==='completed'&&r.frame>=120&&r.samples?.length>1&&request.progress.length>0&&r.samples.every(s=>s.score===r.samples[0].score)).slice(0,8).map(r=>({code:'exploration.no-progress',classification:'suspected-no-progress',actions:r.actions,frame:r.frame,observedScore:r.samples[0].score,next:'Investigate with recover: waits/regeneration, alternate actions, retry and an established successful baseline. No softlock proof.'}));
 const policyResults=request.policies.map(p=>{const rr=runs.filter(r=>r.policy===p.id);return {policy:p.id,kind:p.kind,runs:rr.length,verifiedSuccesses:rr.filter(r=>r.verification?.verified).length,observedSuccesses:rr.filter(r=>r.status==='success').length,findings:rr.filter(r=>r.status==='finding').length,finalProbes:rr.slice(0,4).map(r=>r.probes)};});
 artifacts.runs=runs.slice(0,EXPLORATION_LIMITS.candidates);artifacts.findings=findings.slice(0,8);
 const summary={...base,status,termination:termination??(status==='exhausted'?'depth-or-beam-exhausted':'requested-runs-completed'),work:{...work,wallSeconds:(performance.now()-started)/1000},budget:request.budget,progress:request.progress,witness,verifiedWitness:!fatal&&work.cleanupErrors===0&&Boolean(artifacts.witness?.verification?.verified),qualityNotes,pathRejections,findings:findings.slice(0,8).map(({classification,frame,assertion,code})=>({classification,frame,assertion,code})),best,policies:policyResults,variants:request.operation==='timing'?runs.filter(r=>r.variant).map(r=>({variant:r.variant,status:r.status,changed:r.changed??false,frameDelta:r.frameDelta??0,reason:r.reason??null,exercised:r.exercise?.exercised??false,exerciseReason:r.exercise?.reason??null,throughFrame:r.exercise?.throughFrame??null,independentlyVerified:Boolean(r.exercise?.exercised&&r.verification?.verified),replayVerified:r.verification?.verified??false,frame:r.frame})):undefined,nextInspection:artifacts.failure?'failure and proposed regression':witness?'witness':request.operation==='recover'?'recovery exploration':'runs (selected samples; heuristic evidence only)'};
 summary.outputBytes=0;for(let i=0;i<4;i++)summary.outputBytes=Buffer.byteLength(JSON.stringify(summary));
 if(summary.outputBytes>EXPLORATION_LIMITS.resultBytes)return {summary:{...base,status:'error',reason:'compact result bound exceeded',work},artifacts:{}};
 // Never silently truncate a witness. Drop optional samples before applying the artifact cap.
 if(Buffer.byteLength(JSON.stringify(artifacts))>EXPLORATION_LIMITS.artifactBytes){for(const r of artifacts.runs)r.samples=[];artifacts.samplesOmitted=true;}
 if(Buffer.byteLength(JSON.stringify(artifacts))>EXPLORATION_LIMITS.artifactBytes)return {summary:{...base,status:'error',reason:'artifact bound exceeded (no partial witness published)',work},artifacts:{}};
 return {summary,artifacts};
}
