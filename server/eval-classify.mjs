// Pure classification helpers for scripts/m3f-eval.mjs. No browser here, so every rule is unit-testable.
// Vocabulary: verified (observed through legitimate input) · observed (seen but not enough to verify) · failed · unknown.
export const VERDICTS=['verified','observed','failed','unknown'];

/** Normalise a game's own state name to title | play | win | lose | other. Unknown names stay "other", never guessed. */
export function normaliseState(name){
 const s=String(name??'').toLowerCase();
 if(/^(title|start|menu|intro)/.test(s))return 'title';
 if(/(game ?over|lose|lost|defeat|dead|fail)/.test(s))return 'lose';
 if(/(win|victory|won|complete|cleared)/.test(s))return 'win';
 if(/^(play|game|run|level|main)/.test(s))return 'play';
 return 'other';
}

const finite=(v)=>typeof v==='number'&&Number.isFinite(v);
const mean=(a)=>a.reduce((x,y)=>x+y,0)/a.length;

/** Screenshot-difference response test with a no-input control. Animated games change anyway, so a tap only counts when its
 *  interval differs clearly from every matched control interval; otherwise the result is inconclusive, never "unresponsive". */
export function classifyPixelResponse(control,tap,{minIntervals=3,factor=1.5,floor=0.002}={}){
 if(![...control,...tap].every(finite))return {verdict:'unknown',reason:'non-finite difference values'};
 if(control.length<minIntervals||tap.length<minIntervals)return {verdict:'unknown',reason:`need ≥${minIntervals} control and tap intervals`};
 const cMax=Math.max(...control),tMean=mean(tap);
 if(cMax<=floor&&tMean>floor)return {verdict:'observed',reason:'static without input, changed after taps',controlMax:cMax,tapMean:tMean};
 if(tMean>cMax*factor&&tMean>floor)return {verdict:'observed',reason:'tap intervals differ more than every control interval',controlMax:cMax,tapMean:tMean};
 return {verdict:'unknown',reason:'inconclusive: the game changes without input about as much as with taps',controlMax:cMax,tapMean:tMean};
}

/** State-based response test: a verified response needs the observed input-related value (e.g. lane) to change after most taps and
 *  stay unchanged across no-input control intervals. intervals: [{before,after}] while the game was in play. */
export function classifyStateResponse(control,tap,{minIntervals=3,minShare=0.8}={}){
 const ok=(i)=>i&&i.before!==undefined&&i.after!==undefined&&i.before!==null&&i.after!==null;
 const c=control.filter(ok),t=tap.filter(ok);
 if(c.length<minIntervals||t.length<minIntervals)return {verdict:'unknown',reason:'too few valid intervals (game not in play or value unreadable)'};
 const controlChanged=c.filter(i=>i.before!==i.after).length,tapChanged=t.filter(i=>i.before!==i.after).length;
 if(controlChanged>0)return {verdict:'unknown',reason:'the value changed without input; no clean control',controlChanged,tapChanged};
 if(tapChanged/t.length>=minShare)return {verdict:'verified',reason:'value changed after taps and not during no-input controls',controlChanged,tapChanged,taps:t.length};
 return {verdict:'failed',reason:`value changed after only ${tapChanged} of ${t.length} taps with a clean control`,controlChanged,tapChanged,taps:t.length};
}

/** Classify a run's state samples [{state,lives,t}] gathered while only real touch input was sent. */
export function classifyPlay(samples,{startLives=3}={}){
 const s=samples.filter(x=>x&&typeof x.state==='string');
 const seen=new Set(s.map(x=>x.state));
 const out={startedByInput:seen.has('play'),lossObserved:seen.has('lose'),winObserved:seen.has('win'),restartObserved:false};
 const li=s.findIndex(x=>x.state==='lose'||x.state==='win');
 if(li>=0){const after=s.slice(li+1).findIndex(x=>x.state==='play');if(after>=0){const p=s[li+1+after];out.restartObserved=p.lives===undefined||p.lives===null||p.lives>=startLives;}}
 const nums=(k)=>s.map(x=>x[k]).filter(v=>typeof v==='number'&&Number.isFinite(v));
 const mx=(k)=>{const a=nums(k);return a.length?Math.max(...a):null;};
 out.maxProgress={gameTime:mx('t'),score:mx('score'),samples:s.length,note:'largest values observed in samples; not a success measure'};
 return {...out,verdicts:{
  start:out.startedByInput?'verified':'unknown',
  loss:out.lossObserved?'verified':'unknown',
  victory:out.winObserved?'verified':'unknown',
  restart:out.restartObserved?'verified':'unknown'},
  note:'unknown means not observed by the bounded strategies; it is not evidence that the path is impossible'};
}

/** Merge several strategy runs: a path is verified if any run verified it. */
export function mergeVerdicts(runs){
 const keys=['start','loss','victory','restart'],out={};
 for(const k of keys){const vs=runs.map(r=>r.verdicts?.[k]);out[k]=vs.includes('verified')?'verified':vs.includes('failed')?'failed':'unknown';}
 return out;
}
