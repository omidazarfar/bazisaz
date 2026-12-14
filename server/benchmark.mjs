// M3.F: benchmark trial records, aggregation and blind-evaluation helpers.
// Offline and deterministic: never calls a model, a provider or a game. It wraps the M3.0 trial manifest
// (server/trial-manifest.mjs) instead of defining a competing format. Unknown values stay null; nothing here
// estimates tokens or cost, and elapsed time or JSON bytes are never used as a substitute for provider usage.
import {trialManifest,checkTrialManifest} from './trial-manifest.mjs';
import {createHash,randomBytes} from 'node:crypto';

export const BENCHMARK_SCHEMA='bazisaz-benchmark-trial/1';
export const METHODS=['canvas','phaser','bazisaz','ludra','opengame'];
export const MANDATORY_METHODS=['canvas','phaser','bazisaz'];
export const STATUSES=['pending','completed','failed','interrupted'];
// The fifteen blind-evaluation criteria, in the order the owner sees them. `sound` may be not-applicable.
export const RATING_KEYS=['enjoyment','desire','decisions','depth','originality','variety','fairness','progression','objective','controls','graphics','feedback','sound','onboarding','smoothness'];
// Predeclared acceptance threshold (calibration). The aspirational product targets are separate and not used here.
export const ACCEPTANCE={minMeanRating:3.5,minEnjoyment:3,minDesire:3,maxCriticalDefects:0,minRatedCriteria:12};
export const ASPIRATION={costReduction:0.5,tokenReduction:0.7,functionalCompletion:0.9,criticalDefectFree:0.95,meanQuality100:80,enjoyment:4,desire:4};

const nullable=(names,value=null)=>Object.fromEntries(names.map(n=>[n,value]));
const USAGE=['provider','model','modelVersion','reasoningEffort','inputTokens','cachedInputTokens','outputTokens','reasoningTokens','totalReportedTokens','costAmount','currency','costBasis','pricingSource','pricingDate','attribution','evidence'];
const BEHAVIOR=['turns','toolCalls','toolArgumentBytes','toolResponseBytes','responseBytesDelivered','docsReadBytes','filesRead','filesWritten','screenshotsRequested','imagesDelivered','retries','failedOperations','validationFailures','repairAttempts','repeatedOperations','secondsToFirstValidProject','secondsToFirstPlayable','secondsToVerifiedCompletion'];
const INFRA=['coldStartSeconds','warmStartSeconds','buildSeconds','validateSeconds','playtestSeconds','screenshotSeconds','exportSeconds','peakRssMegabytes','browserContexts','externalNetworkRequests','assetCostAmount'];
const OUTCOME=['status','playable','functionalSatisfied','functionalTotal','winPossible','lossPossible','retryWorks','runtimeErrors','mobileUsable','criticalDefects','evaluatorPassed','evaluatorTotal','required'];
// Which of win / loss / retry the frozen brief requires (true), excludes (false) or has not declared (null).
const REQUIRED_MAP={win:'winPossible',loss:'lossPossible',retry:'retryWorks'};

export function benchmarkTrial({brief='',briefId=null,method=null,repetition=1,task='greenfield'}={}){
 const manifest=trialManifest(brief);manifest.method=method;
 return {schema:BENCHMARK_SCHEMA,trialId:null,briefId,task,repetition,method,candidateLabel:null,manifest,
  usage:{...nullable(USAGE)},
  behavior:{...nullable(BEHAVIOR),humanInterventions:[],contextSamples:[]},
  infrastructure:{...nullable(INFRA),cleanupOk:null},
  outcome:{...nullable(OUTCOME),status:'pending',required:{win:null,loss:null,retry:null}},
  human:{ratings:null,accepted:null,preferredRank:null,rawFeedback:null,device:null},
  limitations:[]};
}

export function checkBenchmarkTrial(value){
 const errors=[],bad=(path,message)=>errors.push({code:'benchmark.invalid',path,message});
 if(!value||typeof value!=='object'||Array.isArray(value)){bad('trial','Expected object.');return errors;}
 let bytes;try{bytes=Buffer.byteLength(JSON.stringify(value));}catch{bad('trial','Must be JSON serializable.');return errors;}
 if(bytes>131072){bad('trial','Maximum 131072 UTF-8 bytes.');return errors;}
 if(value.schema!==BENCHMARK_SCHEMA)bad('schema',`Expected ${BENCHMARK_SCHEMA}.`);
 const base=benchmarkTrial();
 for(const k of Object.keys(value))if(!Object.hasOwn(base,k))bad(k,'Unknown field.');
 for(const k of Object.keys(base))if(!Object.hasOwn(value,k))bad(k,'Missing required field; null is allowed where unknown.');
 if(errors.length)return errors;
 if(!METHODS.includes(value.method))bad('method',`Expected one of ${METHODS.join(', ')}.`);
 if(!['greenfield','edit'].includes(value.task))bad('task','Expected greenfield or edit.');
 if(!Number.isInteger(value.repetition)||value.repetition<1||value.repetition>9)bad('repetition','Expected integer 1-9.');
 for(const e of checkTrialManifest(value.manifest))bad(`manifest.${e.path}`,e.message);
 if(value.manifest&&value.manifest.method!==value.method)bad('manifest.method','Must equal the trial method.');
 const group=(name,names,extra=[])=>{const g=value[name];if(!g||typeof g!=='object'||Array.isArray(g)){bad(name,'Expected object.');return null;}
  for(const k of Object.keys(g))if(!names.includes(k)&&!extra.includes(k))bad(`${name}.${k}`,'Unknown field.');
  for(const k of [...names,...extra])if(!Object.hasOwn(g,k))bad(`${name}.${k}`,'Missing required field.');return g;};
 const num=(v,p,{int=false,min=0}={})=>{if(v!==null&&(typeof v!=='number'||!Number.isFinite(v)||v<min||(int&&!Number.isSafeInteger(v))))bad(p,`Expected null or ${int?'integer':'number'} ≥ ${min}.`);};
 const text=(v,p,max=512)=>{if(v!==null&&(typeof v!=='string'||v.length>max))bad(p,`Expected null or string ≤${max}.`);};
 const u=group('usage',USAGE);
 if(u){
  for(const k of ['provider','model','modelVersion','reasoningEffort','pricingSource','evidence'])text(u[k],`usage.${k}`);
  for(const k of ['inputTokens','cachedInputTokens','outputTokens','reasoningTokens','totalReportedTokens'])num(u[k],`usage.${k}`,{int:true});
  num(u.costAmount,'usage.costAmount');text(u.currency,'usage.currency',8);
  if(u.costBasis!==null&&!['provider-receipt','calculated-from-tokens'].includes(u.costBasis))bad('usage.costBasis','Expected provider-receipt or calculated-from-tokens.');
  if(u.attribution!==null&&!['exact-per-trial','platform-reported-total','unavailable'].includes(u.attribution))bad('usage.attribution','Expected exact-per-trial, platform-reported-total or unavailable.');
  if(u.pricingDate!==null&&!/^\d{4}-\d\d-\d\d$/.test(String(u.pricingDate)))bad('usage.pricingDate','Expected YYYY-MM-DD or null.');
  const reported=['inputTokens','cachedInputTokens','outputTokens','reasoningTokens','totalReportedTokens','costAmount'].some(k=>u[k]!==null);
  if(reported&&!u.evidence)bad('usage.evidence','Actual usage evidence (receipt, platform report) is required for any reported tokens or cost.');
  if(reported&&!u.attribution)bad('usage.attribution','State how the usage is attributed to this trial.');
  // Cached tokens are part of the input and reasoning tokens part of the output: never add them again.
  if(u.cachedInputTokens!==null&&u.inputTokens!==null&&u.cachedInputTokens>u.inputTokens)bad('usage.cachedInputTokens','Cached input tokens are included in inputTokens and cannot exceed it.');
  if(u.reasoningTokens!==null&&u.outputTokens!==null&&u.reasoningTokens>u.outputTokens)bad('usage.reasoningTokens','Reasoning tokens are included in outputTokens and cannot exceed it.');
  if(u.totalReportedTokens!==null&&u.inputTokens!==null&&u.outputTokens!==null&&u.totalReportedTokens!==u.inputTokens+u.outputTokens)bad('usage.totalReportedTokens','Must equal inputTokens + outputTokens (cached and reasoning tokens are not added again).');
  if(u.costAmount!==null){if(!u.currency)bad('usage.currency','Currency required for a monetary cost.');if(!u.costBasis)bad('usage.costBasis','Say whether the cost is a provider receipt or calculated from tokens.');
   if(u.costBasis==='calculated-from-tokens'&&(u.inputTokens===null||u.outputTokens===null||!u.pricingSource||!u.pricingDate))bad('usage.costBasis','A calculated cost needs input and output tokens, a pricing source and a pricing date.');}
 }
 const b=group('behavior',BEHAVIOR,['humanInterventions','contextSamples']);
 if(b){for(const k of BEHAVIOR)num(b[k],`behavior.${k}`);for(const k of ['turns','toolCalls','filesRead','filesWritten','screenshotsRequested','imagesDelivered','retries','failedOperations','validationFailures','repairAttempts','repeatedOperations'])num(b[k],`behavior.${k}`,{int:true});
  if(b.responseBytesDelivered!==null&&b.toolResponseBytes!==null&&b.responseBytesDelivered>b.toolResponseBytes)bad('behavior.responseBytesDelivered','Delivered bytes cannot exceed produced response bytes.');
  if(!Array.isArray(b.humanInterventions)||b.humanInterventions.length>32||b.humanInterventions.some(x=>!x||typeof x.reason!=='string'||x.reason.length>256))bad('behavior.humanInterventions','Up to 32 {reason} records.');
  if(!Array.isArray(b.contextSamples)||b.contextSamples.length>64||b.contextSamples.some(x=>!x||!Number.isFinite(x.seconds)||!Number.isSafeInteger(x.tokens)||x.tokens<0))bad('behavior.contextSamples','Up to 64 {seconds,tokens} samples.');}
 const i=group('infrastructure',INFRA,['cleanupOk']);
 if(i){for(const k of INFRA)num(i[k],`infrastructure.${k}`);if(i.cleanupOk!==null&&typeof i.cleanupOk!=='boolean')bad('infrastructure.cleanupOk','Expected boolean or null.');}
 const o=group('outcome',OUTCOME);
 if(o){if(!STATUSES.includes(o.status))bad('outcome.status',`Expected ${STATUSES.join(', ')}.`);
  for(const k of ['functionalSatisfied','functionalTotal','runtimeErrors','criticalDefects','evaluatorPassed','evaluatorTotal'])num(o[k],`outcome.${k}`,{int:true});
  for(const k of ['playable','winPossible','lossPossible','retryWorks','mobileUsable'])if(o[k]!==null&&typeof o[k]!=='boolean')bad(`outcome.${k}`,'Expected boolean or null.');
  if(o.functionalSatisfied!==null&&o.functionalTotal!==null&&o.functionalSatisfied>o.functionalTotal)bad('outcome.functionalSatisfied','Cannot exceed functionalTotal.');
  if(o.evaluatorPassed!==null&&o.evaluatorTotal!==null&&o.evaluatorPassed>o.evaluatorTotal)bad('outcome.evaluatorPassed','Cannot exceed evaluatorTotal.');
  if(o.status==='completed'&&o.playable===null)bad('outcome.playable','A completed trial must say whether it is playable.');
  const rq=o.required;
  if(!rq||typeof rq!=='object'||Array.isArray(rq))bad('outcome.required','Expected {win,loss,retry}.');
  else{for(const k of Object.keys(rq))if(!(k in REQUIRED_MAP))bad(`outcome.required.${k}`,'Unknown field.');for(const k of Object.keys(REQUIRED_MAP))if(rq[k]!==null&&typeof rq[k]!=='boolean')bad(`outcome.required.${k}`,'Expected boolean or null.');}
  if(o.functionalTotal===0)bad('outcome.functionalTotal','Zero requirements cannot establish functional completeness; record the real requirement count or null.');
  const claimsComplete=o.functionalTotal>0&&o.functionalSatisfied===o.functionalTotal;
  if(claimsComplete){
   if(o.status!=='completed')bad('outcome.status',`A trial with every requirement satisfied cannot be ${o.status}.`);
   if(o.playable===false)bad('outcome.playable','Contradiction: all requirements satisfied but the game is recorded as unplayable.');
   if(o.playable===null)bad('outcome.playable','All requirements satisfied but playability is not recorded.');
   if(rq&&typeof rq==='object')for(const [k,f] of Object.entries(REQUIRED_MAP)){
    if(rq[k]===true&&o[f]===false)bad(`outcome.${f}`,`Contradiction: all requirements satisfied but required ${k} is recorded as failing.`);
    if(rq[k]===true&&o[f]===null)bad(`outcome.${f}`,`All requirements satisfied but required ${k} was never verified; lower the satisfied count or verify it.`);}
  }
  
  if(trialHuman(value)&&o.status!=='completed'&&value.human?.ratings)bad('human.ratings',`Ratings cannot accompany a ${o.status} trial.`);
  const tech=technical(value);
  if(value.human&&value.human.accepted===true&&tech.pass===false)bad('human.accepted','Human acceptance cannot override a technical failure: '+tech.reason);}
 const h=value.human;
 if(!h||typeof h!=='object'||Array.isArray(h))bad('human','Expected object.');
 else{for(const e of checkRatings(h.ratings))bad(`human.ratings${e.path}`,e.message);
  if(h.accepted!==null&&typeof h.accepted!=='boolean')bad('human.accepted','Expected boolean or null.');text(h.rawFeedback,'human.rawFeedback',4096);text(h.device,'human.device',128);
  if(h.preferredRank!==null&&(!Number.isInteger(h.preferredRank)||h.preferredRank<1||h.preferredRank>9))bad('human.preferredRank','Expected integer 1-9 or null.');}
 if(!Array.isArray(value.limitations)||value.limitations.length>16||value.limitations.some(x=>typeof x!=='string'||x.length>512))bad('limitations','Up to 16 strings, 512 characters each.');
 return errors;
}

/** A human rating set: null means "not evaluated" overall; per criterion null means the owner skipped it. Never inferred. */
export function checkRatings(ratings){
 const errors=[],bad=(path,message)=>errors.push({path:path?`.${path}`:'',message});
 if(ratings===null)return errors;
 if(typeof ratings!=='object'||Array.isArray(ratings)){bad('','Expected object or null.');return errors;}
 for(const [k,v] of Object.entries(ratings)){
  if(!RATING_KEYS.includes(k)){bad(k,'Unknown criterion.');continue;}
  if(v!==null&&(!Number.isInteger(v)||v<1||v>5))bad(k,'Expected integer 1-5 or null (not evaluated).');
 }
 return errors;
}

/** Predeclared acceptance. Missing evidence never accepts: the result is `unknown` rather than false when ratings are absent. */
const trialHuman=(t)=>t&&t.human&&typeof t.human==='object';

/** Technical gate: pass true/false/null (unknown) with a reason. An explicit failure always wins over missing evidence. */
export function technical(trial){
 const o=trial.outcome;
 if(o.status==='failed'||o.status==='interrupted')return {pass:false,reason:`status is ${o.status}`};
 if(o.status==='pending')return {pass:null,reason:'trial not completed'};
 if(o.playable===false)return {pass:false,reason:'game is not playable'};
 if(o.functionalTotal===0)return {pass:false,reason:'zero requirements recorded'};
 if(o.functionalTotal!==null&&o.functionalSatisfied!==null&&o.functionalSatisfied<o.functionalTotal)return {pass:false,reason:'functional requirements not all satisfied'};
 if(o.criticalDefects!==null&&o.criticalDefects>ACCEPTANCE.maxCriticalDefects)return {pass:false,reason:'critical defects present'};
 const rq=o.required||{};
 for(const [k,f] of Object.entries(REQUIRED_MAP))if(rq[k]===true&&o[f]===false)return {pass:false,reason:`required ${k} fails`};
 if(o.playable===null)return {pass:null,reason:'playability not evaluated'};
 if(o.functionalTotal===null||o.functionalSatisfied===null)return {pass:null,reason:'functional completeness not evaluated'};
 for(const [k,f] of Object.entries(REQUIRED_MAP))if(rq[k]===true&&o[f]===null)return {pass:null,reason:`required ${k} not verified`};
 if(o.criticalDefects===null)return {pass:null,reason:'critical defects not evaluated'};
 return {pass:true,reason:'technical gate met'};
}

export function acceptance(trial){
 const h=trial.human,t=technical(trial);
 if(t.pass===false)return {accepted:false,reason:t.reason};
 if(t.pass===null)return {accepted:null,reason:t.reason};
 if(!h.ratings)return {accepted:null,reason:'no human ratings'};
 const given=Object.entries(h.ratings).filter(([,v])=>v!==null);
 if(given.length<ACCEPTANCE.minRatedCriteria)return {accepted:null,reason:`only ${given.length} criteria rated (need ${ACCEPTANCE.minRatedCriteria})`};
 const mean=given.reduce((a,[,v])=>a+v,0)/given.length,r=h.ratings;
 if(mean<ACCEPTANCE.minMeanRating)return {accepted:false,reason:`mean rating ${mean.toFixed(2)} below ${ACCEPTANCE.minMeanRating}`,mean};
 if(r.enjoyment==null||r.desire==null)return {accepted:null,reason:'enjoyment or desire not rated',mean};
 if(r.enjoyment<ACCEPTANCE.minEnjoyment||r.desire<ACCEPTANCE.minDesire)return {accepted:false,reason:'enjoyment or desire below threshold',mean};
 return {accepted:true,reason:'predeclared threshold met',mean};
}

const sum=(vals)=>{const known=vals.filter(v=>v!==null&&v!==undefined);return {value:known.length?known.reduce((a,b)=>a+b,0):null,known:known.length,of:vals.length,complete:known.length===vals.length&&vals.length>0};};
const rate=(n,d)=>d===0?null:Math.round(1e6*n/d)/1e6;

/** Evaluation coverage for one metric: fn(trial) -> true | false | null (unknown). Unknown is never counted as failed. */
function cover(list,fn){
 const total=list.length;let passed=0,failed=0,unknown=0;
 for(const t of list){const v=fn(t);if(v===true)passed++;else if(v===false)failed++;else unknown++;}
 const evaluated=passed+failed;
 return {total,evaluated,passed,failed,unknown,rateEvaluated:rate(passed,evaluated),lowerBound:rate(passed,total)};
}

/** Per-method aggregate. Failed and interrupted attempts stay in every denominator and in total cost. */
export function aggregate(trials){
 const by={};
 for(const t of trials){(by[t.method]??=[]).push(t);}
 const out={};
 for(const method of Object.keys(by).sort()){
  const list=by[method].slice().sort((a,b)=>String(a.trialId).localeCompare(String(b.trialId))),n=list.length;
  const acc=list.map(acceptance),accepted=acc.filter(a=>a.accepted===true).length,unknown=acc.filter(a=>a.accepted===null).length,rejected=acc.filter(a=>a.accepted===false).length;
  const cost=sum(list.map(t=>t.usage.costAmount)),tokens=sum(list.map(t=>t.usage.totalReportedTokens)),assets=sum(list.map(t=>t.infrastructure.assetCostAmount));
  const currencies=[...new Set(list.map(t=>t.usage.currency).filter(Boolean))];
  const failedStatus=(t)=>t.outcome.status==='failed'||t.outcome.status==='interrupted';
  const coverage={
   playable:cover(list,t=>failedStatus(t)?false:t.outcome.status==='pending'?null:t.outcome.playable),
   functionalComplete:cover(list,t=>technical(t).pass),
   criticalDefectFree:cover(list,t=>failedStatus(t)?false:t.outcome.criticalDefects===null?null:t.outcome.criticalDefects===0),
   accepted:cover(list,t=>acceptance(t).accepted)};
  const interventions=list.reduce((a,t)=>a+t.behavior.humanInterventions.length,0);
  const cur=currencies.length===1?currencies[0]:null;
  const assetScope=assets.complete?'model usage; asset cost recorded separately in cost.assets':'model usage only; asset and infrastructure cost not recorded';
  const undefinedReason=()=>accepted>0?null:unknown>0?`no known accepted games: ${unknown} of ${n} attempts have incomplete acceptance evidence (not a rejection)`:'zero accepted games after complete evaluation: cost per accepted game is undefined (unbounded)';
  const perAccepted=(s,label,okCurrency=true)=>{const r=undefinedReason();if(r)return {value:null,reason:r};if(!s.complete)return {value:null,reason:`${label} evidence incomplete (${s.known}/${s.of} attempts)`};if(!okCurrency)return {value:null,reason:'mixed or missing currency'};if(unknown>0)return {value:null,reason:`acceptance evidence incomplete for ${unknown} of ${n} attempts: the accepted count is only a lower bound`};return {value:s.value/accepted,scope:assetScope};};
  out[method]={attempts:n,completed:list.filter(t=>t.outcome.status==='completed').length,failedOrInterrupted:list.filter(failedStatus).length,
   playable:coverage.playable.passed,functionalComplete:coverage.functionalComplete.passed,criticalDefectFree:coverage.criticalDefectFree.passed,accepted,acceptanceUnknown:unknown,acceptanceRejected:rejected,
   coverage,
   rates:{playable:coverage.playable.rateEvaluated,functionalComplete:coverage.functionalComplete.rateEvaluated,criticalDefectFree:coverage.criticalDefectFree.rateEvaluated,accepted:coverage.accepted.rateEvaluated,humanIntervention:rate(interventions,n)},
   cost:{total:cost,assets,currency:cur,mixedCurrencies:currencies.length>1,perAttempt:cost.complete&&cur?cost.value/n:null,perAccepted:perAccepted(cost,'cost',currencies.length===1)},
   tokens:{total:tokens,perAccepted:perAccepted(tokens,'token')},
   seconds:{authoring:sum(list.map(t=>t.manifest.seconds.authoring)),firstPlayable:sum(list.map(t=>t.behavior.secondsToFirstPlayable)),verifiedCompletion:sum(list.map(t=>t.behavior.secondsToVerifiedCompletion))},
   behavior:{toolCalls:sum(list.map(t=>t.behavior.toolCalls)),toolResponseBytes:sum(list.map(t=>t.behavior.toolResponseBytes)),failedOperations:sum(list.map(t=>t.behavior.failedOperations)),repairAttempts:sum(list.map(t=>t.behavior.repairAttempts))},
   caveat:'Descriptive only. No significance is implied; n per method is the number of attempts listed. A rate is among evaluated attempts; null means nothing was evaluated.'};
 }
 return out;
}

/** Aspiration check, kept apart from acceptance. met is true only when the confirmed lower bound reaches the target, false only
 *  when every attempt was evaluated and the rate misses it, otherwise null (unmeasured). */
export function targets(agg,{baselineMethod='bazisaz'}={}){
 const m=agg[baselineMethod];if(!m)return null;
 const one=(key,target)=>{const c=m.coverage[key];const met=c.lowerBound!==null&&c.lowerBound>=target?true:c.evaluated===c.total&&c.total>0?c.rateEvaluated>=target:null;return {value:c.rateEvaluated,evaluated:c.evaluated,of:c.total,target,met};};
 return {method:baselineMethod,attempts:m.attempts,functionalCompletion:one('functionalComplete',ASPIRATION.functionalCompletion),criticalDefectFree:one('criticalDefectFree',ASPIRATION.criticalDefectFree),
  costReduction:{met:null,reason:'unmeasured: needs measured cost on both sides'},tokenReduction:{met:null,reason:'unmeasured: needs a measured baseline on both sides'},humanQuality:{met:null,reason:'unmeasured: needs owner ratings'},
  note:'Unmeasured or partially evaluated targets are reported as such, not as a result.'};
}

export function trialId(t){return createHash('sha256').update(JSON.stringify([t.briefId,t.method,t.repetition,t.task])).digest('hex').slice(0,12);}

/** Consistency over a set of trials. code `benchmark.set`: contradicts a fair comparison. code `benchmark.incomplete`: a configuration field is
 *  missing on some trials, so equality cannot be shown. Either blocks an official report; --descriptive may still print it, labelled. */
export function checkSet(trials){
 const errors=[],bad=(path,message,code='benchmark.set')=>errors.push({code,path,message});
 const seen=new Set(),ids=new Set(),briefs=new Set(),tasks=new Set();
 trials.forEach((t,i)=>{
  const key=`${t.briefId}|${t.method}|${t.repetition}|${t.task}`;
  if(seen.has(key))bad(`trials[${i}]`,`Duplicate candidate ${key}.`);seen.add(key);
  if(t.trialId){if(ids.has(t.trialId)&&!errors.some(e=>e.path===`trials[${i}]`))bad(`trials[${i}]`,`Duplicate trialId ${t.trialId}.`);ids.add(t.trialId);}
  briefs.add(t.briefId);tasks.add(t.task);
 });
 if(briefs.size>1)bad('briefId','A comparison set mixes briefs; compare different briefs separately.');
 if(tasks.size>1)bad('task','A comparison set mixes greenfield and edit tasks.');
 const same=(path,get,label)=>{const vals=trials.map(t=>{const v=get(t);return v===null||v===undefined?null:JSON.stringify(v);});const known=new Set(vals.filter(v=>v!==null));
  if(known.size>1)bad(path,`Trials differ in ${label}: ${[...known].join(' | ')}.`);
  else if(known.size===1&&vals.some(v=>v===null))bad(path,`${label} is recorded for some trials but not all.`,'benchmark.incomplete');
  else if(known.size===0&&trials.length>1)bad(path,`${label} is not recorded for any trial.`,'benchmark.incomplete');};
 same('usage.model',t=>t.usage.model?`${t.usage.provider}/${t.usage.model}/${t.usage.modelVersion}`:null,'model');
 same('manifest.modelSettings',t=>t.manifest.modelSettings,'model settings');
 same('manifest.timeBudgetSeconds',t=>t.manifest.timeBudgetSeconds,'time budget');
 same('manifest.engineRevision',t=>t.manifest.engineRevision,'frozen baseline revision');
 same('manifest.brief',t=>t.manifest.brief,'brief identity/digest');
 same('manifest.assetAccess',t=>t.manifest.assetAccess,'asset access rules');
 if(trials.some(t=>t.human&&t.human.synthetic===true))bad('human.synthetic','Synthetic (test-fixture) ratings are present; never an official result.');
 const labels=trials.map(t=>t.candidateLabel).filter(Boolean);
 if(new Set(labels).size!==labels.length)bad('candidateLabel','Candidate labels are not unique.');
 return errors;
}

// ---- Blind evaluation -------------------------------------------------------------------------------------------
function rng(seed){let s=createHash('sha256').update(String(seed)).digest().readUInt32LE(0)>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
export function shuffle(list,seed){const a=list.slice(),r=rng(seed);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

export const ASSIGNMENT_SCHEMA='bazisaz-blind-assignment/2';
export const RATINGS_SCHEMA='bazisaz-blind-ratings/3';
const HEX=(n)=>new RegExp(`^[0-9a-f]{${n}}$`);
function canonical(v){if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';return JSON.stringify(v);}
/** Canonical digest over the whole frozen assignment: schema, calibration, ordered labels, exact label→trial map, candidate artifact
 *  identities and the (method-free) frozen trial identities. The private salt keeps the public page from revealing the mapping. */
export function assignmentBinding(a){
 const labels=a.labels,tr=(id)=>a.trials?.[id];
 return createHash('sha256').update(canonical({schema:ASSIGNMENT_SCHEMA,calibration:a.calibration,salt:a.salt,labels,map:labels.map(l=>[l,a.map[l]]),candidates:labels.map(l=>[l,a.candidates[l]]),trials:labels.map(l=>[a.map[l],tr(a.map[l])])})).digest('hex').slice(0,32);
}
const trialIdentity=(t)=>({id:t.trialId,brief:t.briefId,repetition:t.repetition,task:t.task});

/** Anonymous labels ("Game A"…) in a seeded random order, bound by a digest. The file holds the secret map and salt: keep it from the evaluator.
 *  `candidates` maps each label to the sha256 of the served artifact (verified again at import). */
export function blindAssignment(trials,seed,{calibration=null,candidates=null,salt=null}={}){
 const order=shuffle(trials.map(t=>t.trialId),seed);
 const labels=order.map((_,i)=>`Game ${String.fromCharCode(65+i)}`);
 const map=Object.fromEntries(order.map((id,i)=>[labels[i],id]));
 const byId=new Map(trials.map(t=>[t.trialId,t]));
 const a={schema:ASSIGNMENT_SCHEMA,seed:String(seed),calibration:calibration??String(seed),salt:salt??randomBytes(16).toString('hex'),labels,map,
  candidates:Object.fromEntries(labels.map(l=>[l,candidates?.[l]??null])),trials:Object.fromEntries(order.map(id=>[id,trialIdentity(byId.get(id))])),presentationOrder:labels.slice()};
 a.binding=assignmentBinding(a);return a;
}

/** Structural and integrity check of an assignment file. Never throws. */
export function checkAssignment(a){
 const errors=[],bad=(path,message)=>errors.push({code:'assignment.invalid',path,message});
 if(!a||typeof a!=='object'||Array.isArray(a)){bad('assignment','Expected object.');return errors;}
 if(a.schema!==ASSIGNMENT_SCHEMA)bad('schema',`Expected ${ASSIGNMENT_SCHEMA}.`);
 if(typeof a.calibration!=='string'||!a.calibration)bad('calibration','Expected string.');
 if(typeof a.salt!=='string'||!HEX(32).test(a.salt))bad('salt','Expected 32 hex characters.');
 if(!Array.isArray(a.labels)||a.labels.length<2||a.labels.length>9||a.labels.some(l=>typeof l!=='string')||new Set(a.labels).size!==a.labels.length){bad('labels','Expected 2-9 unique label strings.');return errors;}
 const labelsOk=a.labels.every((l,i)=>l===`Game ${String.fromCharCode(65+i)}`);if(!labelsOk)bad('labels','Labels must be Game A, Game B, … in order.');
 const obj=(v)=>v&&typeof v==='object'&&!Array.isArray(v);
 if(!obj(a.map)||Object.keys(a.map).sort().join()!==a.labels.slice().sort().join()){bad('map','Map must have exactly one entry per label.');return errors;}
 const ids=a.labels.map(l=>a.map[l]);if(ids.some(x=>typeof x!=='string'||!HEX(12).test(x))||new Set(ids).size!==ids.length)bad('map','Map values must be unique 12-hex trial identities.');
 if(!obj(a.candidates)||Object.keys(a.candidates).sort().join()!==a.labels.slice().sort().join()||a.labels.some(l=>typeof a.candidates[l]!=='string'||!HEX(64).test(a.candidates[l])))bad('candidates','Each label needs the sha256 of its served artifact.');
 if(!obj(a.trials)||Object.keys(a.trials).sort().join()!==ids.slice().sort().join())bad('trials','Frozen trial identities must match the map values exactly.');
 if(errors.length)return errors;
 if(a.binding!==assignmentBinding(a))bad('binding','The assignment was altered after it was frozen (digest mismatch).');
 return errors;
}

const TEXT_KEYS=['replay','boring','frustrating','confusing','bestMoment'];
const isObj=(v)=>v&&typeof v==='object'&&!Array.isArray(v);

/** Validates an exported ratings file against the frozen assignment and returns evaluated copies of the trials (originals untouched).
 *  Never throws on malformed input. `served` (optional) = {label: sha256} measured from the files actually served. */
export function importRatings(ratings,assignment,trials,{served=null}={}){
 const errors=[],bad=(path,message)=>errors.push({code:'ratings.invalid',path,message});
 const ae=checkAssignment(assignment);if(ae.length)return {errors:ae,trials:[]};
 if(!isObj(ratings)){bad('ratings','Expected object.');return {errors,trials:[]};}
 let size;try{size=Buffer.byteLength(JSON.stringify(ratings));}catch{bad('ratings','Not serializable.');return {errors,trials:[]};}
 if(size>65536){bad('ratings','Maximum 65536 bytes.');return {errors,trials:[]};}
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 if(ratings.schema!==RATINGS_SCHEMA)bad('schema',`Expected ${RATINGS_SCHEMA}.`);
 if(ratings.calibration!==assignment.calibration)bad('calibration','Ratings belong to a different calibration.');
 if(ratings.binding!==assignment.binding)bad('binding','Ratings are not bound to this frozen assignment.');
 const allowedTop=['schema','calibration','binding','games','best','worst','device','synthetic'];
 for(const k of Object.keys(ratings))if(!allowedTop.includes(k))bad(k,'Unknown field.');
 const games=ratings.games;
 if(!isObj(games))bad('games','Expected object.');
 else{
  const have=Object.keys(games).sort().join(','),want=assignment.labels.slice().sort().join(',');
  if(have!==want)bad('games',`Expected exactly ${want}.`);
  for(const label of assignment.labels){if(!own(games,label))continue;const g=games[label];
   if(!isObj(g)){bad(`games.${label}`,'Expected object.');continue;}
   if(!isObj(g.ratings)){bad(`games.${label}.ratings`,'Expected object with every criterion (null = not evaluated).');}
   else{for(const e of checkRatings(g.ratings))bad(`games.${label}.ratings${e.path}`,e.message);for(const k of RATING_KEYS)if(!own(g.ratings,k))bad(`games.${label}.ratings.${k}`,'Missing criterion (use null for not evaluated).');}
   const tx=g.text===undefined?{}:g.text;if(!isObj(tx))bad(`games.${label}.text`,'Expected object.');
   else for(const [k,v] of Object.entries(tx)){if(!TEXT_KEYS.includes(k))bad(`games.${label}.text.${k}`,'Unknown field.');else if(v!==null&&(typeof v!=='string'||v.length>500))bad(`games.${label}.text.${k}`,'Expected null or string ≤500.');}}
 }
 for(const k of ['best','worst'])if(ratings[k]!==null&&ratings[k]!==undefined&&!assignment.labels.includes(ratings[k]))bad(k,'Not a candidate label.');
 if(ratings.best&&ratings.best===ratings.worst)bad('worst','Best and worst cannot be the same game.');
 if(ratings.device!==null&&ratings.device!==undefined&&(typeof ratings.device!=='string'||ratings.device.length>128))bad('device','Expected null or string ≤128.');
 if(served){for(const l of assignment.labels)if(served[l]!==assignment.candidates[l])bad(`candidates.${l}`,'The served artifact differs from the frozen candidate identity.');}
 // The supplied trials must be an exact bijection with the assignment, with self-consistent identities.
 if(!Array.isArray(trials))bad('trials','Expected array.');
 else{
  const ids=trials.map(t=>isObj(t)?t.trialId:undefined);
  if(ids.some(x=>typeof x!=='string'))bad('trials','Every trial needs a trialId.');
  if(new Set(ids).size!==ids.length)bad('trials','Duplicate trial supplied.');
  const want=assignment.labels.map(l=>assignment.map[l]).sort().join(),got=ids.filter(x=>typeof x==='string').sort().join();
  if(want!==got)bad('trials','The supplied trials do not match the frozen assignment exactly (missing, extra or substituted trial).');
  for(const t of trials){if(!isObj(t)||typeof t.trialId!=='string')continue;
   if(trialId(t)!==t.trialId)bad(`trials.${t.trialId}`,'trialId does not match the trial\'s own brief/method/repetition/task.');
   const frozen=assignment.trials[t.trialId];if(frozen&&canonical(trialIdentity(t))!==canonical(frozen))bad(`trials.${t.trialId}`,'Trial differs from its frozen identity.');
   if(isObj(t.human)&&t.human.ratings!==null&&t.human.ratings!==undefined)bad(`trials.${t.trialId}`,'Trial already has ratings; duplicate or repeated submission refused.');}
 }
 if(errors.length)return {errors,trials:[]};
 const byId=new Map(trials.map(t=>[t.trialId,t]));const out=[];
 for(const label of assignment.labels){
  const t=JSON.parse(JSON.stringify(byId.get(assignment.map[label])));const g=ratings.games[label];
  t.candidateLabel=label;
  t.human={...t.human,ratings:Object.fromEntries(RATING_KEYS.map(k=>[k,g.ratings[k]])),rawFeedback:JSON.stringify(g.text??{}),device:ratings.device??null,
   preferredRank:ratings.best===label?1:ratings.worst===label?assignment.labels.length:null,source:'blind-ratings-import',synthetic:ratings.synthetic===true};
  out.push(t);}
 return {errors,trials:out};
}

const CLUES=[['phaser',/phaser/i],['canvas',/canvas/i],['bazisaz',/bazisaz/i],['ludra',/ludra/i],['opengame',/opengame/i]];
/** Lists identifying clues in file names and text so unavoidable ones can be recorded, not hidden. Content is only scanned, never changed. */
export function disclosureClues(files){
 const found=[];
 for(const f of files)for(const [method,re] of CLUES){
  if(re.test(f.name))found.push({file:f.name,method,where:'file name'});
  else if(typeof f.text==='string'&&re.test(f.text))found.push({file:f.name,method,where:'content'});
 }
 return found;
}

/** Deterministic Markdown + JSON report: sorted keys, no clock. `official` needs a clean set; `descriptive` labels incomplete or incompatible data. */
export function report(trials,{title='M3.F benchmark',descriptive=false}={}){
 const sorted=trials.slice().sort((a,b)=>String(a.trialId).localeCompare(String(b.trialId)));
 const agg=aggregate(sorted),errors=checkSet(sorted),official=errors.length===0;
 const f=(v)=>v===null||v===undefined?'unavailable':typeof v==='number'?String(Math.round(v*1000)/1000):String(v);
 const cov=(c)=>`${c.passed}/${c.evaluated} evaluated (${c.unknown} unknown of ${c.total})`;
 const lines=[`# ${title}`,'',official?`Trials: ${sorted.length}. Official set: configuration consistent. Descriptive counts only; not a statistical comparison.`:`**DESCRIPTIVE ONLY — not an official comparison.** Trials: ${sorted.length}. The set has ${errors.length} problem(s) below; no conclusion may be drawn across methods; nothing here is a statistical comparison (not a statistical comparison).`,''];
 if(errors.length){lines.push('## Set problems','',...errors.map(e=>`- ${e.code} ${e.path}: ${e.message}`),'');}
 lines.push('| Method | Attempts | Completed | Playable | Functional | Defect-free | Accepted | Cost per accepted | Tokens (platform total) | Authoring s |','|---|---|---|---|---|---|---|---|---|---|');
 for(const [m,a] of Object.entries(agg)){const pa=a.cost.perAccepted;
  lines.push(`| ${m} | ${a.attempts} | ${a.completed} | ${cov(a.coverage.playable)} | ${cov(a.coverage.functionalComplete)} | ${cov(a.coverage.criticalDefectFree)} | ${a.accepted} accepted, ${a.acceptanceRejected} rejected, ${a.acceptanceUnknown} unknown | ${pa.value!==null?f(pa.value)+' '+(a.cost.currency||'')+' ('+pa.scope+')':'unavailable: '+pa.reason} | ${f(a.tokens.total.value)} (${a.tokens.total.known}/${a.tokens.total.of} known) | ${f(a.seconds.authoring.value)} |`);}
 lines.push('','Unavailable or unknown means the value was not measured or not yet evaluated; it is never estimated, and unknown is never counted as failed.','');
 return {markdown:lines.join('\n'),json:{schema:'bazisaz-benchmark-report/2',official,descriptiveOnly:!official,trials:sorted.length,setProblems:errors,aggregate:agg}};
}
