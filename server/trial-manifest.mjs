// M3.0: bounded records, not estimates of tokens, cost or quality.
export const TRIAL_VERSION=1;
const metrics=['toolOperations','toolResponseBytes','validationFailures','repairIterations','playtestOperations','stateObservations','screenshots'];
export function trialManifest(brief=''){
 return {version:TRIAL_VERSION,brief,method:null,model:null,modelSettings:null,engineRevision:null,instructions:null,assetAccess:null,timeBudgetSeconds:null,timestamps:{authoringStart:null,authoringEnd:null},seconds:{setup:null,authoring:null,verification:null,elapsed:null},metrics:Object.fromEntries(metrics.map(k=>[k,null])),verification:{method:null,effort:null,completion:'pending'},provider:{inputTokens:null,cachedInputTokens:null,outputTokens:null,reasoningTokens:null,cost:null,currency:null,evidence:null},human:{device:null,rawFeedback:null,ratings:null},limitations:[]};
}
export function checkTrialManifest(value){
 const errors=[],bad=(path,message)=>errors.push({code:'measurement.invalid',path,message,suggestion:'Use trialManifest v1; leave unavailable metrics null and record their limitations.'});
 let bytes;try{bytes=Buffer.byteLength(JSON.stringify(value));}catch{bad('manifest','Must be JSON serializable.');return errors;}
 if(bytes>32768){bad('manifest','Maximum 32768 UTF-8 bytes.');return errors;}
 const base=trialManifest(),object=(v,p)=>{if(!v||typeof v!=='object'||Array.isArray(v)){bad(p,'Expected object.');return false;}return true;};
 if(!object(value,'manifest'))return errors;
 const keys=(v,expected,path)=>{for(const k of Object.keys(v))if(!Object.hasOwn(expected,k))bad(`${path}.${k}`,'Unknown field.');for(const k of Object.keys(expected))if(!Object.hasOwn(v,k))bad(`${path}.${k}`,'Missing required field; null is allowed where unknown.');};
 keys(value,base,'manifest');if(value.version!==1)bad('version','Expected version 1.');
 const text=(v,p,max=2048)=>{if(v!==null&&(typeof v!=='string'||v.length>max))bad(p,`Expected null or string ≤${max} characters.`);};
 for(const k of ['brief','method','model','engineRevision','instructions','assetAccess'])text(value[k],k,k==='brief'?4096:2048);
 if(typeof value.brief!=='string'||!value.brief.trim())bad('brief','Record a nonempty brief.');
 if(value.modelSettings!==null){if(object(value.modelSettings,'modelSettings'))for(const [k,v]of Object.entries(value.modelSettings)){if(k.length>80||!['string','number','boolean'].includes(typeof v)||typeof v==='number'&&!Number.isFinite(v))bad(`modelSettings.${k}`,'Only finite scalar settings; never credentials.');}}
 const count=(v,p,integer=false)=>{if(v!==null&&(typeof v!=='number'||!Number.isFinite(v)||v<0||(integer&&!Number.isSafeInteger(v))))bad(p,'Expected null or nonnegative finite '+(integer?'safe integer.':'number.'));};
 count(value.timeBudgetSeconds,'timeBudgetSeconds');
 for(const group of ['timestamps','seconds','metrics','verification','provider','human']){
  const v=value[group];if(!object(v,group))continue;keys(v,base[group],group);
  if(group==='timestamps')for(const [k,x]of Object.entries(v))if(x!==null&&(typeof x!=='string'||!/^\d{4}-\d\d-\d\dT/.test(x)||!Number.isFinite(Date.parse(x))))bad(`${group}.${k}`,'Expected ISO timestamp or null.');
  if(group==='seconds'||group==='metrics')for(const [k,x]of Object.entries(v))count(x,`${group}.${k}`,group==='metrics');
 }
 const p=value.provider;if(p&&typeof p==='object'){
  for(const k of ['inputTokens','cachedInputTokens','outputTokens','reasoningTokens'])count(p[k],`provider.${k}`,true);count(p.cost,'provider.cost');text(p.currency,'provider.currency',8);text(p.evidence,'provider.evidence');
  if([p.inputTokens,p.cachedInputTokens,p.outputTokens,p.reasoningTokens,p.cost].some(x=>x!==null)&&!p.evidence)bad('provider.evidence','Actual provider receipt/source required for reported usage or cost.');
  if(p.cost!==null&&!p.currency)bad('provider.currency','Currency required for actual monetary cost.');
 }
 const v=value.verification;if(v&&typeof v==='object'){text(v.method,'verification.method');text(v.effort,'verification.effort');if(!['pending','complete','partial','failed','unavailable'].includes(v.completion))bad('verification.completion','Expected pending/complete/partial/failed/unavailable.');}
 const h=value.human;if(h&&typeof h==='object'){text(h.device,'human.device',128);text(h.rawFeedback,'human.rawFeedback',4096);if(h.ratings!==null){if(object(h.ratings,'human.ratings'))for(const [k,x]of Object.entries(h.ratings))if(k.length>100||typeof x!=='number'||!Number.isFinite(x)||x<0||x>100)bad(`human.ratings.${k}`,'Record raw numerical score with its scale in the key; never infer.');}}
 if(!Array.isArray(value.limitations)||value.limitations.length>16||value.limitations.some(x=>typeof x!=='string'||x.length>512))bad('limitations','Up to16 strings,512 characters each.');
 const t=value.timestamps;if(t?.authoringStart&&t?.authoringEnd&&Date.parse(t.authoringEnd)<Date.parse(t.authoringStart))bad('timestamps.authoringEnd','End must not precede start.');
 return errors;
}
