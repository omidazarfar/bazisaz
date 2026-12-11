import type {GameProject} from '../format/types';
import type {QualityNote} from './quality';
import {assetBytes,headerMetadata} from './assetIntelligence';
/** Conservative declaration checks only; no image beauty/readability score or hidden simulation. */
export function visualNotes(project:GameProject):QualityNote[]{
 const notes:QualityNote[]=[],add=(id:string,en:string,fix:string,sceneId:string|null=null,object?:string,confidence:QualityNote['confidence']='medium')=>{if(notes.length<24)notes.push({id:'visual-'+id,en,fix,sceneId,object,confidence});};
 const sizes=new Map<string,string>();let assets=0;
 for(const [id,a]of Object.entries(project.assets)){
  if(++assets>256)break;
  if(a.type!=='image')continue;
  if(a.sourceInfo?.license==='unknown')add('asset-rights',`Asset "${id}" has recorded import origin but unverified rights.`,`Record the actual source/author/licence/attribution in assets.${id}.sourceInfo before publishing; do not infer rights from a code repository.`,null,undefined,'high');
  if(a.src.startsWith('data:'))try{const file=assetBytes(a.src),m=headerMetadata(file.bytes,file.mime);sizes.set(id,`${m.width}x${m.height}`);}catch{add('asset-inspection',`Asset "${id}" cannot be safely inspected within media limits.`,`Use inspect_assets for the exact bounded error; replace malformed/oversized media or document unsupported legacy format. This note does not prove a legacy renderer cannot load it.`);}
 }
 let scanned=0;
 for(const scene of project.scenes){for(const o of scene.objects){if(++scanned>8192)return notes;if(!o.visible)continue;const v=o.visual;
   if(v.kind==='image'&&v.frames?.length){const dimensions=new Set([v.asset,...v.frames].map(id=>sizes.get(id)).filter(Boolean));if(dimensions.size>1)add('animation-size',`"${o.id}" animation declares frames with different inspected dimensions.`,`Use same-size frames or intentionally document cropping/scale changes; inspect_assets fields declared/metadata.`,scene.id,o.id);}
   const important=o.tags.some(t=>['ui','hud','control','objective','player'].includes(t));
   if(v.kind==='text'&&important&&v.size<12)add('tiny-ui',`"${o.id}" essential text is ${v.size} design pixels.`,`Inspect actual screen scale; use readable text hierarchy (typically≥14) unless intentionally secondary.`,scene.id,o.id);
   if(important&&o.fixed&&(o.x+o.width<0||o.y+o.height<0||o.x>project.meta.width||o.y>project.meta.height))add('outside-design',`"${o.id}" fixed declaration lies outside the design viewport.`,`Check responsive anchors and moveTo space; inspect a representative rendered frame before moving it.`,scene.id,o.id,'low');
  }}
 return notes;
}
