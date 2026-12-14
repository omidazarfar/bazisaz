// M3.E foundation: summarize only the official Lab's bounded quality projection.
// This adapter is not a validator of imported evidence and makes no visual/perceptual claim.
import {createHash} from 'node:crypto';
const MAX=12, short=(v,n=360)=>typeof v==='string'?v.slice(0,n):null;
const codes=new Set(['runtime.collision-callback-rejected','runtime.collision-result-truncated','runtime.overlap-capacity','runtime.essential-warning-unrepresented','runtime.decorative-budget','runtime.input-gate-conflict','runtime.hud-notice-deferred','runtime.onboarding-note']);
export function qualityFromLab(observation,playerSha256=null,png=null,targets=[],exploration=null,playerCyrb53=null,explorationRequested=false,replay=null,replayRequested=false,signalsRequested=false){
 if(!Array.isArray(targets)||targets.length>8||targets.some(t=>typeof t!=='string'||t.length>120))throw new Error('quality.invalid-targets: expected at most 8 short ids');
 if(playerCyrb53!==null&&(typeof playerCyrb53!=='string'||!/^[a-f0-9]{14}$/.test(playerCyrb53)))throw new Error('quality.invalid-player: expected replay player identity or null');
 if(playerSha256!==null&&(typeof playerSha256!=='string'||!/^[a-f0-9]{64}$/.test(playerSha256)))throw new Error('quality.invalid-player: expected player SHA256 or null');
 if(!observation||typeof observation!=='object'||!Number.isInteger(observation.frame)||observation.frame<0||!Number.isInteger(observation.run)||observation.run<0||typeof observation.projectRevision!=='string'||!/^[a-f0-9]{64}$/.test(observation.projectRevision))throw new Error('quality.invalid-observation: expected official Lab frame, run and project SHA256');
 let image=null;
 if(png!==null){if(!Buffer.isBuffer(png)||png.length>32*1024*1024||observation.image?.frame!==observation.frame||observation.image?.run!==observation.run||observation.image?.bytes!==png.length||observation.image?.sha256!==createHash('sha256').update(png).digest('hex'))throw new Error('quality.invalid-image: screenshot identity/frame mismatch');image={sha256:observation.image.sha256,bytes:png.length,mimeType:'image/png',frame:observation.frame,run:observation.run};}
 const q=observation.quality,details=Array.isArray(q?.details)?q.details:[];
 const source={sceneTime:Number.isFinite(observation.sceneTime)?observation.sceneTime:null,gamePaused:typeof observation.gamePaused==='boolean'?observation.gamePaused:null,projectRevision:observation.projectRevision,session:short(observation.session,80),run:observation.run,frame:observation.frame,scene:short(observation.scene,120),view:observation.view&&Number.isFinite(observation.view.width)&&Number.isFinite(observation.view.height)?{width:observation.view.width,height:observation.view.height}:null,camera:observation.camera&&Number.isFinite(observation.camera.x)&&Number.isFinite(observation.camera.y)?{x:observation.camera.x,y:observation.camera.y}:null,transforms:observation.transforms&&['world','hud'].every(k=>Array.isArray(observation.transforms[k])&&observation.transforms[k].length===6&&observation.transforms[k].every(Number.isFinite))?{world:[...observation.transforms.world],hud:[...observation.transforms.hud]}:null,player:playerSha256,playerReplay:playerCyrb53,seed:Number.isInteger(observation.settings?.seed)?observation.settings.seed:null,layout:short(observation.settings?.layout,40),fps:Number.isFinite(observation.settings?.fps)?observation.settings.fps:null,deterministic:observation.settings?.deterministic===true,image,observation:observation.observation??null};
 const findings=[],seen=new Set();
 for(const row of details.slice(0,MAX)){
  if(!codes.has(row?.code)||seen.has(row.code))continue;
  seen.add(row.code);
  const id=createHash('sha256').update(JSON.stringify([row.code,source.scene,row.path])).digest('hex').slice(0,16);
  findings.push({id,code:row.code,category:'runtime-diagnostic',severity:row.severity==='warning'?'warning':'note',evidenceStrength:['runtime.input-gate-conflict','runtime.onboarding-note','runtime.decorative-budget'].includes(row.code)?'heuristic':'runtime-observation',source,field:short(row.path,160),observed:typeof row.observed==='number'&&Number.isFinite(row.observed)?row.observed:short(row.observed),expected:short(row.expected),suggestion:short(row.suggestion),verification:'Repeat the same selected diagnostic at a matched frame and inspect the relevant event details.',limitations:['A runtime counter or emitted event does not establish visibility, human perception, fairness or enjoyment.']});
 }
 const selectedTargets=targets.length&&Array.isArray(observation.entities)?observation.entities.slice(0,16).map(e=>({definition:short(e.definition,120),instance:Number.isSafeInteger(e.instance)?e.instance:null,visible:e.visible===true,spawned:typeof e.spawned==='boolean'?e.spawned:null,screenBox:e.screenBox&&[e.screenBox.x,e.screenBox.y,e.screenBox.width,e.screenBox.height].every(Number.isFinite)?{x:e.screenBox.x,y:e.screenBox.y,width:e.screenBox.width,height:e.screenBox.height}:null})):[];
 const numeric=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
 let signals=null;
 if(signalsRequested){
  const input=observation.input??{},g=observation.gameplay??{},feedback=observation.feedback;
  signals={input:{rejectedTargets:numeric(input.rejectedTargets),eventsDropped:numeric(input.eventsDropped),rejectedPointers:numeric(input.rejectedPointers)},gameplay:{playerDamageEvents:numeric(g.playerDamageEvents),playerDamage:numeric(g.playerDamage),hitAttempts:numeric(g.hitAttempts),hitCallbacks:numeric(g.hitCallbacks)},feedback:{recentEmissionCount:Array.isArray(feedback?.recent)?Math.min(feedback.recent.length,8):null},scope:'Cumulative counters and bounded recent feedback emissions; not per-action attribution or player perception.'};
  if(signals.input.rejectedTargets>0){const id=createHash('sha256').update(JSON.stringify(['quality.input-target-rejected',source.scene])).digest('hex').slice(0,16);findings.push({id,code:'quality.input-target-rejected',category:'input-candidate',severity:'note',evidenceStrength:'heuristic',source,observed:signals.input.rejectedTargets,possibleExplanation:'A tap missed or target eligibility/gates rejected it; this can be intentional.',playerConsequence:'If an intended target was missed, the player may not understand why the action did not occur.',suggestion:'Inspect input and gameplay recent target records at the relevant frame.',verification:'Replay the specific input and inspect target eligibility and rendered feedback.',limitations:['Cumulative rejections do not establish an ignored intended input, a bug or perceived feedback.']});}
 }
 // Explicitly selected targets only. Projected entity boxes are not rendered-pixel bounds.
 if(targets.length&&source.view&&Array.isArray(observation.entities))for(const e of observation.entities.slice(0,16)){
  const b=e?.screenBox;if(e?.visible!==true||!b||![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.width<0||b.height<0)continue;
  if(b.x+b.width<=0||b.y+b.height<=0||b.x>=source.view.width||b.y>=source.view.height){
   const id=createHash('sha256').update(JSON.stringify(['quality.projected-box-outside',source.scene,e.definition,e.instance])).digest('hex').slice(0,16);
   findings.push({id,code:'quality.projected-box-outside',category:'geometry-candidate',severity:'note',evidenceStrength:'heuristic',source,object:{definition:short(e.definition,120),instance:e.instance},observed:{x:b.x,y:b.y,width:b.width,height:b.height},suggestion:'Inspect the same-frame screenshot and intended camera/object placement.',verification:'Reproduce at the same frame and inspect rendered pixels, masks, effects and camera before changing the game.',limitations:['Projected entity box is not a rendered-pixel bound; effects, animation, masks and sprite transforms can extend beyond it.','This does not establish that the object is invisible or inaccessible.']});
  }
 }
 // The only public integration supplies the Engine's retained exploration; external reports are not trusted here.
 let explorationEvidence=null;
 if(explorationRequested){
  const identity=exploration?.identity,project=identity?.project?.value,player=identity?.player;
  const matched=Boolean(project===source.projectRevision&&playerCyrb53&&player===playerCyrb53);
  const validStatuses=['solved','exhausted','unsupported','invalid','error','interrupted','unverified','completed','recovered','recovery-exploration'];
  if(!exploration)explorationEvidence={status:'unavailable',reason:'No retained exploration result.'};
  else if(!matched)explorationEvidence={status:'identity-mismatch-or-unknown',reason:'Project or player identity did not match; no gameplay claim carried forward.'};
  else {const variants=Array.isArray(exploration.variants)?exploration.variants.slice(0,24):[];explorationEvidence={status:validStatuses.includes(exploration.status)?exploration.status:'unknown',separatelyVerifiedWitness:exploration.status==='solved'&&exploration.verifiedWitness===true,seed:Number.isInteger(exploration.seed)?exploration.seed:null,seedMatches:source.seed===null||!Number.isInteger(exploration.seed)?null:source.seed===exploration.seed,exercisedTimingVariants:variants.filter(v=>v.exercised===true).length,verifiedExercisedTimingVariants:variants.filter(v=>v.exercised===true&&v.independentlyVerified===true).length,scope:'Different exploration run; not an observation of this Lab frame.',limitations:['A verified witness does not establish fun, fairness or human discoverability.','Exhaustion does not prove impossibility; unexercised timing variants are not robustness evidence.']};}
 }
 let replayEvidence=null;
 if(replayRequested){
  const same=replay?.identity?.project?.actual?.algorithm==='sha256'&&replay.identity.project.actual.value===source.projectRevision&&playerCyrb53&&replay.identity.build?.actual===playerCyrb53;
  if(!replay)replayEvidence={status:'unavailable',reason:'No retained official replay.'};
  else if(!same)replayEvidence={status:'identity-mismatch-or-unknown',reason:'Project or player identity did not match; no replay claim carried forward.'};
  else {const c=replay.coverage,counts=[c?.checkpoints?.expected,c?.checkpoints?.compared,c?.checkpoints?.matched,c?.inputs?.expected,c?.inputs?.dispatched],full=replay.status==='matched'&&['full-exact','full-compatible'].includes(replay.claim)&&['exact','compatible'].includes(replay.mode)&&replay.identity.project.match===true&&c?.fullAttempted===true&&c.reachedEnd===true&&c.finalHash?.compared===true&&c.finalHash.match===true&&counts.every(n=>Number.isSafeInteger(n)&&n>=0)&&counts[0]===counts[1]&&counts[1]===counts[2]&&counts[3]===counts[4];replayEvidence={status:replay.mode==='experimental'?'experimental':typeof replay.status==='string'?replay.status.slice(0,40):'unknown',claim:full?'full-matched':null,mode:replay.mode,coverage:c,scope:'Different replay run; not an observation of this Lab frame.',limitations:['Matching projected gameplay hashes are not full simulator state and do not establish human perception or enjoyment.']};}
 }
 return {format:'bazisaz-quality-review/1',status:q?'partial':'unavailable',scope:'single official Lab observation; optional retained exploration and replay are separate runs; no perceptual review',source,signals,selectedTargets,absentTargets:targets.length&&Array.isArray(observation.absent)?observation.absent.slice(0,8).map(x=>short(x,120)):[],exploration:explorationEvidence,replay:replayEvidence,findings:findings.slice(0,MAX),coverage:{qualityDiagnostics:q?'observed':'unavailable',gameplaySignals:signalsRequested?'sampled-not-attributed':'not-evaluated',visual:image?'captured-unreviewed':'not-evaluated',replay:replayRequested?(replayEvidence?.status??'unavailable'):'not-evaluated',exploration:explorationRequested?(explorationEvidence?.status??'unavailable'):'not-evaluated',truncated:Boolean(q?.truncated)||details.length>MAX||findings.length>MAX||Boolean(observation.entitiesTruncated&&targets.length)},limitations:['A missing finding is not a passing quality assessment.','No perceptual review or human judgment was evaluated; replay evidence, when requested, is from a separate run.','Player SHA256 is recorded at Lab start, not independently measured from the loaded page.']};
}

// Only Engine-owned retained reports may reach this through public tools; never accept uploaded reports as proof.
export function compareQualitySnapshots(before,after){
 if(!before||!after)return {status:'unavailable',reason:'Both retained review IDs are required.'};
 const a=before.review,b=after.review,x=before.context,y=after.context,why=[];
 if(!x?.available||!y?.available)why.push('comparison context unavailable');
 const eq=(name,v,w)=>{if(v===null||v===undefined||w===null||w===undefined||JSON.stringify(v)!==JSON.stringify(w))why.push(name+' differs or is unavailable');};
 eq('target',x?.target,y?.target);eq('reduced motion',x?.reducedMotion,y?.reducedMotion);eq('profiling',x?.profiling,y?.profiling);eq('scene time',a.source.sceneTime,b.source.sceneTime);eq('game pause',a.source.gamePaused,b.source.gamePaused);eq('player SHA256',a.source.player,b.source.player);eq('seed',a.source.seed,b.source.seed);eq('fps',a.source.fps,b.source.fps);eq('layout',a.source.layout,b.source.layout);eq('scene',a.source.scene,b.source.scene);eq('frame',a.source.frame,b.source.frame);eq('view',a.source.view,b.source.view);eq('camera',a.source.camera,b.source.camera);eq('world and HUD transforms',a.source.transforms,b.source.transforms);eq('input digest',x?.inputDigest,y?.inputDigest);eq('project except target x',x?.projectExceptX,y?.projectExceptX);
 if((x?.field??'x')!==(y?.field??'x'))why.push('comparison fields differ');
 if(!a.source.deterministic||!b.source.deterministic)why.push('both runs must use deterministic settings');
 if(!a.source.image||!b.source.image)why.push('both same-frame screenshots required');
 if(a.coverage.truncated||b.coverage.truncated)why.push('observation was truncated');
 if(a.source.projectRevision===b.source.projectRevision)why.push('no distinct project revision');
 const pick=(r,t)=>r.selectedTargets.filter(e=>e.definition===t);const aa=pick(a,x?.target),bb=pick(b,y?.target);
 if(aa.length!==1||bb.length!==1||!aa[0]?.visible||!bb[0]?.visible||aa[0]?.spawned!==false||bb[0]?.spawned!==false||!aa[0]?.screenBox||!bb[0]?.screenBox||aa[0]?.instance!==bb[0]?.instance||aa[0]?.screenBox?.width<=0||aa[0]?.screenBox?.height<=0||bb[0]?.screenBox?.width<=0||bb[0]?.screenBox?.height<=0)why.push('same unique visible instance and positive projected boxes required');
 if(why.length)return {status:'incomparable',reasons:why.slice(0,16),limitations:['No repair or visual-quality conclusion.']};
 if(x.field==='color'){
  const pick=r=>r.attribution?.rows?.filter(t=>t.target===x.target&&t.status==='measured'&&t.restoredPixelMismatches===0&&t.opaqueComparedPixels>0&&Number.isFinite(t.maxCompositeContrast));const ar=pick(a),br=pick(b);
  if(ar?.length!==1||br?.length!==1)return {status:'insufficient-evidence',reason:'Matched measured opaque attribution required for both target colors.'};
  const av=ar[0].maxCompositeContrast,bv=br[0].maxCompositeContrast;
  return {status:av<3&&bv>=3?'observed-condition-resolved':av<3&&bv<3&&bv>av?'improved-still-present':'no-verified-improvement',condition:'maximum selected composite contrast below advisory 3:1',target:x.target,before:av,after:bv,source:{before:a.source,after:b.source},limitations:['Only the measured composite threshold condition is compared. This is not a WCAG or human readability verdict and does not prove absence of gameplay regressions.']};
 }
 const outside=(box,v)=>box.x+box.width<=0||box.y+box.height<=0||box.x>=v.width||box.y>=v.height;
 const was=outside(aa[0].screenBox,a.source.view),now=outside(bb[0].screenBox,b.source.view);
 return {status:was&&!now?'observed-condition-resolved':'no-resolution-evidence',condition:'selected projected entity box outside view',target:x.target,before:{project:a.source.projectRevision,frame:a.source.frame,box:aa[0].screenBox,image:a.source.image},after:{project:b.source.projectRevision,frame:b.source.frame,box:bb[0].screenBox,image:b.source.image},controls:{samePlayer:true,sameSeed:true,sameFrame:true,sameViewCameraAndWorldHudTransforms:true,sameInputAndAdvanceDigest:true,sameProjectExceptDeclaredX:true},limitations:['Projected entity box is not a rendered-pixel bound; screenshots remain unreviewed.','Object-local transforms, masks, and rendered-pixel bounds are not assessed. No claim of visibility, perceived improvement, fun, fairness or absence of other regressions.']};
}

// Design review is static, advisory and produced by the official editor from the Lab-owned snapshot.
// Do not return author-supplied plan text or treat a concern as an observed gameplay defect.
export function summarizeQualityDesign(design) {
 if (!design || typeof design !== 'object' || design.error || !Array.isArray(design.concerns))
  return {status:'unavailable',reason:'Official design review did not return usable concerns.'};
 const clean = (v, max=200) => typeof v === 'string' ? v.slice(0,max) : null;
 const concerns=design.concerns.slice(0,8).map(c=>({
  id:clean(c?.id,80), evidenceStrength:'heuristic', confidence:['low','medium'].includes(c?.confidence)?c.confidence:'unknown',
  question:clean(c?.question), declarationEvidence:clean(c?.evidence), explained:c?.explained===true,
  suggestedInvestigation:clean(c?.consider,240)
 }));
 return {status:'advisory',scope:'Static declarations and stated design intent of the Lab project; not runtime observation.',
  intentPresent:design.intent?.present===true, concerns, truncated:design.concerns.length>8,
  limitations:['An explanation is an author statement, not verified behavior. Absence of concerns does not establish quality, enjoyment or fairness.']};
}

// Existing editor diagnostics are declarations only, never evidence of what a player perceived.
export function summarizeQualityStatic(result) {
 if(!result || typeof result!=='object' || result.error || !Array.isArray(result.details))return {status:'unavailable',reason:'Official static diagnostics did not return usable details.'};
 const clean=(v,n=160)=>typeof v==='string'?v.slice(0,n):null;
 const findings=result.details.slice(0,8).map(d=>({code:clean(d?.code,100),kind:d?.kind==='deterministic validation'?'deterministic-validation':'heuristic',scene:clean(d?.scene,100),object:clean(d?.object,100),path:clean(d?.path),suggestion:clean(d?.suggestion,240)}));
 return {status:'static-only',schemaValid:typeof result.valid==='boolean'?result.valid:null,findings,truncated:result.truncated===true||result.details.length>8,limitations:['Static quality notes are hypotheses; no player perception, gameplay outcome or overall quality was established.']};
}

export function compareQualityWindow(a,b,inputs) {
 if(!a||!b)return {status:'insufficient-evidence',reason:'Both retained reviews required.'};
 const x=a.source,y=b.source;
 if(!x||!y||!['session','run','projectRevision','player','seed','scene','layout','fps'].every(k=>x[k]!==null&&x[k]!==undefined&&JSON.stringify(x[k])===JSON.stringify(y[k]))||JSON.stringify(x.view)!==JSON.stringify(y.view)||!Number.isInteger(x.frame)||!Number.isInteger(y.frame)||y.frame<=x.frame||y.frame-x.frame>600)return {status:'incomparable',reason:'Requires the same run and identities, unchanged scene/layout and a forward window of at most 600 frames.'};
 if(!inputs?.available||!a.signals||!b.signals)return {status:'insufficient-evidence',reason:'Official window inputs and selected signal observations required.'};
 const delta={};for(const group of ['input','gameplay'])for(const [key,value] of Object.entries(a.signals[group]??{})){const end=b.signals[group]?.[key];delta[group+'.'+key]=Number.isFinite(value)&&Number.isFinite(end)&&end>=value?end-value:null;}
 return {status:'observed-window',fromFrame:x.frame,toFrame:y.frame,source:{project:x.projectRevision,player:x.player,session:x.session,run:x.run,scene:x.scene},inputs:inputs.events,inputCount:inputs.total,delta,feedback:{status:'unverified',reason:'Emission counts are not action attribution or perceived feedback.'},limitations:['Window association is temporal, not proof that a particular input caused each consequence. Intentional rejection, resource constraints and input gates require investigation. No human perception or overall quality claim.']};
}

// Selected targets are author-selected inspection subjects. Thresholds are advisory, not accessibility certification.
export function renderedQualityFindings(review) {
 const rows=review.attribution?.rows;if(!Array.isArray(rows))return [];
 const findings=[];
 for(const row of rows.slice(0,2)){
  if(row.status!=='measured'||row.restoredPixelMismatches!==0)continue;
  const absent=row.changedPixels===0,low=Number.isFinite(row.maxCompositeContrast)&&row.maxCompositeContrast<3&&row.opaqueComparedPixels>0;
  const edge=row.touchesViewEdge===true;if(!absent&&!low&&!edge)continue;
  const code=absent?'quality.rendered-contribution-absent':low?'quality.low-composite-contrast':'quality.rendered-edge-contact';
  findings.push({id:createHash('sha256').update(JSON.stringify([code,review.source.scene,row.target,row.instance])).digest('hex').slice(0,16),code,category:'rendered-candidate',severity:'note',evidenceStrength:'heuristic-with-rendered-measurement',source:review.source,object:{definition:row.target,instance:row.instance},observed:absent?{changedPixels:0}:edge&&!low?{contributionBounds:row.contributionBounds}:{maximumCompositeContrast:row.maxCompositeContrast,opaqueComparedPixels:row.opaqueComparedPixels},possibleExplanation:absent?'The selected view contributes no changed pixels under current compositing: check cover, masks, alpha, same colors and offscreen placement.':low?'Every compared changed opaque pixel is below the advisory 3:1 composite contrast threshold.':'Measured contribution touches the rendered view edge; inspect for unintended clipping or intentional edge composition.',playerConsequence:'An important selected target may be difficult to identify; inspect the associated frame and design intent.',suggestion:'Inspect the same-frame screenshot and selected region before deciding whether presentation needs a change.',verification:'Repeat the same selected renderer measurement with matched seed, frame, viewport, camera and inputs. Verify any edit through official authoring and inspect the new screenshot.',limitations:['Measurement is runtime evidence; the interpretation is a perceptual hypothesis. Intentional hidden/decorative content and text anti-aliasing require review. No human perception, WCAG compliance or overall quality claim.']});
 }
 return findings;
}
