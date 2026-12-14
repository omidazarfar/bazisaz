// M3.F: benchmark trial records, aggregation and blind-evaluation helpers.
// Offline and deterministic: never calls a model, a provider or a game. It wraps the M3.0 trial manifest
// (server/trial-manifest.mjs) instead of defining a competing format. Unknown values stay null; nothing here
// estimates tokens or cost, and elapsed time or JSON bytes are never used as a substitute for provider usage.
import {trialManifest,checkTrialManifest} from './trial-manifest.mjs';
import {createHash} from 'node:crypto';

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
const OUTCOME=['status','playable','functionalSatisfied','functionalTotal','winPossible','lossPossible','retryWorks','runtimeErrors','mobileUsable','criticalDefects','evaluatorPassed','evaluatorTotal'];

export function benchmarkTrial({brief='',briefId=null,method=null,repetition=1,task='greenfield'}={}){
 const manifest=trialManifest(brief);manifest.method=method;
 return {schema:BENCHMARK_SCHEMA,trialId:null,briefId,task,repetition,method,candidateLabel:null,manifest,
  usage:{...nullable(USAGE)},
  behavior:{...nullable(BEHAVIOR),humanInterventions:[],contextSamples:[]},
  infrastructure:{...nullable(INFRA),cleanupOk:null},
  outcome:{...nullable(OUTCOME),status:'pending'},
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
  if(o.status==='completed'&&o.playable===null)bad('outcome.playable','A completed trial must say whether it is playable.');}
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
export function acceptance(trial){
 const o=trial.outcome,h=trial.human;
 if(o.status!=='completed')return {accepted:false,reason:`status is ${o.status}`};
 if(o.functionalTotal===null||o.functionalSatisfied===null)return {accepted:null,reason:'functional completeness not evaluated'};
 if(o.functionalSatisfied<o.functionalTotal)return {accepted:false,reason:'functional requirements not all satisfied'};
 if(o.criticalDefects===null)return {accepted:null,reason:'critical defects not evaluated'};
 if(o.criticalDefects>ACCEPTANCE.maxCriticalDefects)return {accepted:false,reason:'critical defects present'};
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

/** Per-method aggregate. Failed and interrupted attempts stay in every denominator and in total cost. */
export function aggregate(trials){
 const by={};
 for(const t of trials){(by[t.method]??=[]).push(t);}
 const out={};
 for(const method of Object.keys(by).sort()){
  const list=by[method].slice().sort((a,b)=>String(a.trialId).localeCompare(String(b.trialId))),n=list.length;
  const acc=list.map(acceptance),accepted=acc.filter(a=>a.accepted===true).length,unknown=acc.filter(a=>a.accepted===null).length;
  const cost=sum(list.map(t=>t.usage.costAmount)),tokens=sum(list.map(t=>t.usage.totalReportedTokens));
  const currencies=[...new Set(list.map(t=>t.usage.currency).filter(Boolean))];
  const completed=list.filter(t=>t.outcome.status==='completed'),playable=list.filter(t=>t.outcome.playable===true);
  const functionalComplete=list.filter(t=>t.outcome.functionalTotal!==null&&t.outcome.functionalSatisfied===t.outcome.functionalTotal&&t.outcome.status==='completed');
  const defectFree=list.filter(t=>t.outcome.criticalDefects===0&&t.outcome.status==='completed');
  const interventions=list.reduce((a,t)=>a+t.behavior.humanInterventions.length,0);
  const perAccepted=(s)=>accepted>0&&s.complete?s.value/accepted:null;
  const cur=currencies.length===1?currencies[0]:null;
  out[method]={attempts:n,completed:completed.length,failedOrInterrupted:list.filter(t=>t.outcome.status==='failed'||t.outcome.status==='interrupted').length,playable:playable.length,functionalComplete:functionalComplete.length,criticalDefectFree:defectFree.length,accepted,acceptanceUnknown:unknown,
   rates:{playable:rate(playable.length,n),functionalComplete:rate(functionalComplete.length,n),criticalDefectFree:rate(defectFree.length,n),accepted:rate(accepted,n),humanIntervention:rate(interventions,n)},
   cost:{total:cost,currency:cur,mixedCurrencies:currencies.length>1,perAttempt:cost.complete&&cur?cost.value/n:null,perAccepted:accepted===0?{value:null,reason:'no accepted games: cost per accepted game is undefined (unbounded)'}:!cost.complete||!cur?{value:null,reason:`cost evidence incomplete (${cost.known}/${cost.of} attempts)`}:{value:perAccepted(cost),currency:cur}},
   tokens:{total:tokens,perAccepted:accepted===0?{value:null,reason:'no accepted games'}:tokens.complete?{value:tokens.value/accepted}:{value:null,reason:`token evidence incomplete (${tokens.known}/${tokens.of} attempts)`}},
   seconds:{authoring:sum(list.map(t=>t.manifest.seconds.authoring)),firstPlayable:sum(list.map(t=>t.behavior.secondsToFirstPlayable)),verifiedCompletion:sum(list.map(t=>t.behavior.secondsToVerifiedCompletion))},
   behavior:{toolCalls:sum(list.map(t=>t.behavior.toolCalls)),toolResponseBytes:sum(list.map(t=>t.behavior.toolResponseBytes)),failedOperations:sum(list.map(t=>t.behavior.failedOperations)),repairAttempts:sum(list.map(t=>t.behavior.repairAttempts))},
   caveat:'Descriptive only. No significance is implied by these counts; n per method is the number of attempts listed.'};
 }
 return out;
}

/** The product-target check, kept apart from acceptance: it reports which aspirations a sample meets, never "wins". */
export function targets(agg,{baselineMethod='bazisaz'}={}){
 const m=agg[baselineMethod];if(!m)return null;
 return {method:baselineMethod,attempts:m.attempts,functionalCompletion:{value:m.rates.functionalComplete,target:ASPIRATION.functionalCompletion,met:m.rates.functionalComplete===null?null:m.rates.functionalComplete>=ASPIRATION.functionalCompletion},
  criticalDefectFree:{value:m.rates.criticalDefectFree,target:ASPIRATION.criticalDefectFree,met:m.rates.criticalDefectFree===null?null:m.rates.criticalDefectFree>=ASPIRATION.criticalDefectFree},
  note:'Cost and token reduction targets need measured baselines on both sides; unmet or unmeasured is reported as such, not as a result.'};
}

export function trialId(t){return createHash('sha256').update(JSON.stringify([t.briefId,t.method,t.repetition,t.task])).digest('hex').slice(0,12);}

/** Consistency over a set of trials: duplicates, differing configuration, and brief/task mixing. */
export function checkSet(trials){
 const errors=[],bad=(path,message)=>errors.push({code:'benchmark.set',path,message});
 const seen=new Set(),briefs=new Set(),tasks=new Set(),models=new Set(),budgets=new Set();
 trials.forEach((t,i)=>{
  const key=`${t.briefId}|${t.method}|${t.repetition}|${t.task}`;
  if(seen.has(key))bad(`trials[${i}]`,`Duplicate candidate ${key}.`);seen.add(key);
  briefs.add(t.briefId);tasks.add(t.task);
  if(t.usage.model)models.add(`${t.usage.provider}/${t.usage.model}/${t.usage.modelVersion}`);
  if(t.manifest.timeBudgetSeconds!==null)budgets.add(t.manifest.timeBudgetSeconds);
 });
 if(briefs.size>1)bad('briefId','A comparison set mixes briefs; compare different briefs separately.');
 if(tasks.size>1)bad('task','A comparison set mixes greenfield and edit tasks.');
 if(models.size>1)bad('usage.model',`Methods used different models: ${[...models].join(', ')}.`);
 if(budgets.size>1)bad('manifest.timeBudgetSeconds','Methods had different time budgets.');
 const labels=trials.map(t=>t.candidateLabel).filter(Boolean);
 if(new Set(labels).size!==labels.length)bad('candidateLabel','Candidate labels are not unique.');
 return errors;
}

// ---- Blind evaluation -------------------------------------------------------------------------------------------
function rng(seed){let s=createHash('sha256').update(String(seed)).digest().readUInt32LE(0)>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
export function shuffle(list,seed){const a=list.slice(),r=rng(seed);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

/** Anonymous labels ("Game A"…) in a seeded random order. The map back to methods is a separate file, kept from the evaluator. */
export function blindAssignment(trials,seed){
 const order=shuffle(trials.map(t=>t.trialId),seed);
 const labels=order.map((_,i)=>`Game ${String.fromCharCode(65+i)}`);
 const map=Object.fromEntries(order.map((id,i)=>[labels[i],id]));
 return {seed:String(seed),labels,map,presentationOrder:labels.slice()};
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

/** Deterministic Markdown + JSON report: sorted keys, no clock, same input always yields the same bytes. */
export function report(trials,{title='M3.F benchmark'}={}){
 const sorted=trials.slice().sort((a,b)=>String(a.trialId).localeCompare(String(b.trialId)));
 const agg=aggregate(sorted),errors=checkSet(sorted);
 const f=(v)=>v===null||v===undefined?'unavailable':typeof v==='number'?String(Math.round(v*1000)/1000):String(v);
 const lines=[`# ${title}`,'',`Trials: ${sorted.length}. Descriptive counts only; not a statistical comparison.`,''];
 if(errors.length){lines.push('## Set problems','',...errors.map(e=>`- ${e.path}: ${e.message}`),'');}
 lines.push('| Method | Attempts | Completed | Playable | Functional | Defect-free | Accepted | Cost per accepted | Tokens | Authoring s |','|---|---|---|---|---|---|---|---|---|---|');
 for(const [m,a] of Object.entries(agg))lines.push(`| ${m} | ${a.attempts} | ${a.completed} | ${a.playable} | ${a.functionalComplete} | ${a.criticalDefectFree} | ${a.accepted} (${a.acceptanceUnknown} unknown) | ${a.cost.perAccepted.value!==null?f(a.cost.perAccepted.value)+' '+(a.cost.perAccepted.currency??''):a.cost.perAccepted.reason} | ${a.tokens.total.value!==null?f(a.tokens.total.value)+(a.tokens.total.complete?'':` (${a.tokens.total.known}/${a.tokens.total.of} known)`):'unavailable'} | ${f(a.seconds.authoring.value)}${a.seconds.authoring.complete?'':` (${a.seconds.authoring.known}/${a.seconds.authoring.of} known)`} |`);
 lines.push('','Unavailable means the value was not measured; it is never estimated here.','');
 return {markdown:lines.join('\n'),json:{schema:'bazisaz-benchmark-report/1',trials:sorted.length,setProblems:errors,aggregate:agg}};
}
