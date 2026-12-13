// M3.E foundation: summarize only the official Lab's bounded quality projection.
// This adapter is not a validator of imported evidence and makes no visual/perceptual claim.
import {createHash} from 'node:crypto';
const MAX=12, short=(v,n=360)=>typeof v==='string'?v.slice(0,n):null;
const codes=new Set(['runtime.collision-callback-rejected','runtime.collision-result-truncated','runtime.overlap-capacity','runtime.essential-warning-unrepresented','runtime.decorative-budget','runtime.input-gate-conflict','runtime.hud-notice-deferred','runtime.onboarding-note']);
export function qualityFromLab(observation,playerSha256=null,png=null){
 if(playerSha256!==null&&(typeof playerSha256!=='string'||!/^[a-f0-9]{64}$/.test(playerSha256)))throw new Error('quality.invalid-player: expected player SHA256 or null');
 if(!observation||typeof observation!=='object'||!Number.isInteger(observation.frame)||observation.frame<0||!Number.isInteger(observation.run)||observation.run<0||typeof observation.projectRevision!=='string'||!/^[a-f0-9]{64}$/.test(observation.projectRevision))throw new Error('quality.invalid-observation: expected official Lab frame, run and project SHA256');
 let image=null;
 if(png!==null){if(!Buffer.isBuffer(png)||png.length>32*1024*1024||observation.image?.frame!==observation.frame||observation.image?.run!==observation.run||observation.image?.bytes!==png.length||observation.image?.sha256!==createHash('sha256').update(png).digest('hex'))throw new Error('quality.invalid-image: screenshot identity/frame mismatch');image={sha256:observation.image.sha256,bytes:png.length,mimeType:'image/png',frame:observation.frame,run:observation.run};}
 const q=observation.quality,details=Array.isArray(q?.details)?q.details:[];
 const source={projectRevision:observation.projectRevision,session:short(observation.session,80),run:observation.run,frame:observation.frame,scene:short(observation.scene,120),view:observation.view&&Number.isFinite(observation.view.width)&&Number.isFinite(observation.view.height)?{width:observation.view.width,height:observation.view.height}:null,camera:observation.camera&&Number.isFinite(observation.camera.x)&&Number.isFinite(observation.camera.y)?{x:observation.camera.x,y:observation.camera.y}:null,player:playerSha256,image,observation:observation.observation??null};
 const findings=[],seen=new Set();
 for(const row of details.slice(0,MAX)){
  if(!codes.has(row?.code)||seen.has(row.code))continue;
  seen.add(row.code);
  const id=createHash('sha256').update(JSON.stringify([row.code,source.scene,row.path])).digest('hex').slice(0,16);
  findings.push({id,code:row.code,category:'runtime-diagnostic',severity:row.severity==='warning'?'warning':'note',evidenceStrength:['runtime.input-gate-conflict','runtime.onboarding-note','runtime.decorative-budget'].includes(row.code)?'heuristic':'runtime-observation',source,field:short(row.path,160),observed:typeof row.observed==='number'&&Number.isFinite(row.observed)?row.observed:short(row.observed),expected:short(row.expected),suggestion:short(row.suggestion),verification:'Repeat the same selected diagnostic at a matched frame and inspect the relevant event details.',limitations:['A runtime counter or emitted event does not establish visibility, human perception, fairness or enjoyment.']});
 }
 return {format:'bazisaz-quality-review/1',status:q?'partial':'unavailable',scope:'single official Lab state observation; visual review and replay/exploration evidence not evaluated',source,findings,coverage:{qualityDiagnostics:q?'observed':'unavailable',visual:image?'captured-unreviewed':'not-evaluated',replay:'not-evaluated',exploration:'not-evaluated',truncated:Boolean(q?.truncated)||details.length>MAX},limitations:['A missing finding is not a passing quality assessment.','No perceptual review, replay or human judgment was evaluated.','Player SHA256 is recorded at Lab start, not independently measured from the loaded page.']};
}
