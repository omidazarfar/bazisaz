/** Bounded structured view of existing validation/quality notes; heuristics remain separate from validity. */
import type {GameProject} from '../format/types';
import {validateProject} from '../format/validate';
import {qualityNotes} from './quality';
export function diagnoseProject(project:GameProject,options:{codes?:string[];limit?:number}={}) {
 const limit=options.limit??12;if(!Number.isInteger(limit)||limit<1||limit>32)throw new Error('limit must be1–32.');
 if(options.codes&&(!Array.isArray(options.codes)||options.codes.length>16||options.codes.some(c=>typeof c!=='string'||c.length>100)))throw new Error('codes must be at most16 short diagnostic codes.');
 const errors=validateProject(project,{strict:true});
 const rows=errors.length?errors.map(message=>({code:'validation.project',severity:'error',kind:'deterministic validation',path:'project',message,suggestion:message.includes('Fix:')?message.split('Fix:').slice(1).join('Fix:').trim():'Repair the named declaration using the official schema.'})):qualityNotes(project).map(note=>{
  const si=project.scenes.findIndex(s=>s.id===note.sceneId),oi=si>=0?project.scenes[si].objects.findIndex(o=>o.id===note.object):-1;
  return{code:'quality.'+note.id,severity:'note',kind:'heuristic',scene:note.sceneId,object:note.object,path:si<0?'project':`scenes[${si}]`+(oi>=0?`.objects[${oi}]`:''),confidence:note.confidence,message:note.en,suggestion:note.fix};
 });
 const groups:Record<string,number>={};for(const r of rows)groups[r.code]=(groups[r.code]??0)+1;
 const selected=rows.filter(r=>!options.codes||options.codes.includes(r.code));
 return{valid:errors.length===0,groups,details:selected.slice(0,limit),total:selected.length,truncated:selected.length>limit,unavailableCodes:(options.codes??[]).filter(c=>!(c in groups)),scope:'Validation is deterministic; quality notes are heuristics, not proof of enjoyment or universal unreachability.'};
}
