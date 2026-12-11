import {authoredObject,withAuthoringDefaults} from '../format/authoring';
/** Ordered, clone-and-validate authoring transactions. No files, executable code or runtime access. */
import type {GameProject,GameObject,Rule} from '../format/types';
import {validateProject} from '../format/validate';
import {BLOCK_SHAPES,type BlockShape} from '../format/blockShapes';
import {amountProblem} from '../format/amount';
export const BATCH_LIMITS={operations:64,bytes:262144,depth:32} as const;
export interface AuthoringDiagnostic {code:string;severity:'error';index:number|null;path:string;message:string;expected?:string;suggestion:string;scene?:string;id?:string}
export interface BatchOperation {op:'addObject'|'updateObject'|'addPrefab'|'updatePrefab'|'addRule'|'updateRule'|'addBehavior'|'updateScene'|'setSequences'|'setTutorials'|'setEffects'|'addVariable';scene?:string;id?:string;value?:unknown;changes?:Record<string,unknown>;ifAbsent?:boolean}
class Invalid extends Error {constructor(readonly detail:AuthoringDiagnostic){super(detail.message);}}
const plain=(v:unknown):v is Record<string,unknown>=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
/** Full declarations remain editable JSON. Object/rule defaults match ordinary incremental authoring. */
const object=(v:Record<string,unknown>,scene:{width:number;height:number})=>{
 const w=typeof v.width==='number'?v.width:100,h=typeof v.height==='number'?v.height:100;
 const made={id:String(v.id),name:String(v.id),x:Math.round(scene.width/2-w/2),y:Math.round(scene.height/2-h/2),width:w,height:h,visual:{kind:'rect',color:'#80ccff'},visible:true,tags:[],behaviors:[],...v} as GameObject;
 return Array.isArray(made.behaviors)&&made.behaviors.every(plain)?authoredObject(made):made;
};
const applyChanges=(target:object,changes:Record<string,unknown>)=>{for(const [key,value] of Object.entries(changes)){if(value===null&&!['condition','background','music'].includes(key))delete(target as Record<string,unknown>)[key];else(target as Record<string,unknown>)[key]=value;}};
const rule=(v:Record<string,unknown>)=>({condition:null,then:[],...v}) as unknown as Rule;
export function applyBatch(project:GameProject,operations:unknown,options:{dryRun?:boolean}={}) {
 let index:number|null=null,nodes=0;
 const fail=(code:string,path:string,message:string,expected?:string):never=>{const match=/^operations\[(\d+)\]/.exec(path);throw new Invalid({code,severity:'error',index:index??(match?Number(match[1]):null),path,message,expected,suggestion:message.includes('Fix:')?message.split('Fix:').slice(1).join('Fix:').trim():'Correct only this operation and retry the transaction; the original project is unchanged.'});};
 const safe=(v:unknown,path:string,depth=0):void=>{
  if(++nodes>32768)fail('batch.nodes',path,'Batch exceeds32768 JSON nodes. Split this authoring task.');
  if(depth>BATCH_LIMITS.depth)fail('batch.depth',path,'Declaration nesting exceeds32 levels.');
  if(v===null||typeof v==='string'||typeof v==='boolean')return;
  if(typeof v==='number'){if(!Number.isFinite(v))fail('batch.json',path,'Numbers must be finite.');return;}
  if(Array.isArray(v)){v.forEach((x,i)=>safe(x,`${path}[${i}]`,depth+1));return;}
  if(!plain(v))fail('batch.json',path,'Batch values must be JSON data, not functions or undefined.');
  for(const [key,value] of Object.entries(v as Record<string,unknown>)){if(['__proto__','prototype','constructor'].includes(key))fail('batch.unsafe-key',`${path}.${key}`,'Prototype mutation keys are not permitted.');safe(value,`${path}.${key}`,depth+1);}
 };
 const shape=(v:unknown,s:BlockShape|undefined,path:string):void=>{
  if(!plain(v)||!s)fail('validation.shape',path,'Expected a declared object/block.');
  const node=v as Record<string,unknown>,schema=s!;
  for(const key of Object.keys(node))if(!schema.fields.includes(key))fail('validation.unknown-field',`${path}.${key}`,`Unknown field "${key}". Fix: use the declared schema fields.`,schema.fields.join(', '));
  for(const key of schema.required)if(node[key]===undefined)fail('validation.required',`${path}.${key}`,`Missing required field "${key}".`,key);
  for(const [key,allowed] of Object.entries(schema.choices))if(node[key]!==undefined&&!allowed.includes(String(node[key])))fail('validation.choice',`${path}.${key}`,`Invalid value for "${key}". Fix: choose ${allowed.join(', ')}.`,allowed.join(' | '));
  for(const key of schema.amounts??[])if(node[key]!==undefined){const why=amountProblem(node[key]);if(why)fail('validation.amount',`${path}.${key}`,why,'Amount');}
 };
 const block=(v:unknown,kind:'action'|'trigger'|'behavior',path:string):void=>{
  if(!plain(v))fail('validation.block',path,'Expected a block with a type.');
  const type=String((v as Record<string,unknown>).type),schema=BLOCK_SHAPES[kind][type];
  if(!schema)fail('validation.block-type',`${path}.type`,`Unknown ${kind} "${type}". Fix: retrieve its official catalogue entry.`,Object.keys(BLOCK_SHAPES[kind]).join(' | '));
  const {type:_,...fields}=v as Record<string,unknown>;shape(fields,schema,path);
  for(const key of ['a','b','target']){const ref=(v as Record<string,unknown>)[key];if(ref===undefined)continue;const valid=typeof ref==='string'&&kind==='action'&&['first','second'].includes(ref)||plain(ref)&&(ref.by==='self'||ref.by==='id'&&typeof ref.id==='string'||ref.by==='tag'&&typeof ref.tag==='string');if(!valid)fail('validation.reference',`${path}.${key}`,'Malformed reference. Fix: use {by:"id",id:"object-id"} or {by:"tag",tag:"group"}; action targets may use first/second.','Ref or Target');}
 };
 const declaration=(v:GameObject|Rule,kind:'object'|'rule',path:string):void=>{
  shape(v,BLOCK_SHAPES.structure[kind],path);
  if(kind==='object'){
   const o=v as GameObject;const visual=o.visual as unknown as Record<string,unknown>;
   if(!plain(visual)||!BLOCK_SHAPES.visual[String(visual.kind)])fail('validation.visual',`${path}.visual.kind`,'Unknown visual kind.');
   const {kind:_,...fields}=visual;shape(fields,BLOCK_SHAPES.visual[String(visual.kind)],`${path}.visual`);
   if(!Array.isArray(o.behaviors))fail('validation.array',`${path}.behaviors`,'behaviors must be an array.');
   o.behaviors.forEach((b,i)=>block(b,'behavior',`${path}.behaviors[${i}]`));
  }else{
   const r=v as Rule;block(r.when,'trigger',`${path}.when`);
   for(const name of ['then','otherwise'] as const){if(r[name]!==undefined&&!Array.isArray(r[name]))fail('validation.array',`${path}.${name}`,'Actions must be an array.');r[name]?.forEach((a,i)=>block(a,'action',`${path}.${name}[${i}]`));}
  }
 };
 try{
  if(typeof options.dryRun!=='undefined'&&typeof options.dryRun!=='boolean')fail('batch.option','dryRun','dryRun must be true or false.');
  if(!Array.isArray(operations)||!operations.length||operations.length>BATCH_LIMITS.operations)fail('batch.limit','operations','Provide1–64 operations.');
  safe(operations,'operations');if(new TextEncoder().encode(JSON.stringify(operations)).length>BATCH_LIMITS.bytes)fail('batch.bytes','operations','Batch JSON exceeds256KiB. Split this authoring task.');
  const draft=structuredClone(project),changed:{index:number;path:string;scene?:string;id?:string}[]=[];
  for(index=0;index<(operations as unknown[]).length;index++){
   const op=(operations as BatchOperation[])[index],path=`operations[${index}]`;
   if(!plain(op))fail('batch.operation',path,'Operation must be an object.');
   if(typeof op.op!=='string'||!['addObject','updateObject','addPrefab','updatePrefab','addRule','updateRule','addBehavior','updateScene','setSequences','setTutorials','setEffects','addVariable'].includes(op.op))fail('batch.op',`${path}.op`,`Unknown operation type${typeof op.op==='string'?` "${op.op.slice(0,40)}"`:''}.${op.op===undefined&&typeof (op as {type?:unknown}).type==='string'?` The kind goes in "op", not "type" (found type "${String((op as {type?:unknown}).type).slice(0,40)}").`:''} Use one of: addObject, updateObject, addPrefab, updatePrefab, addRule, updateRule, addBehavior, updateScene, setSequences, setTutorials, setEffects, addVariable.`);
   const allowed=['op',...(op.op==='setEffects'||op.op==='addVariable'?[]:['scene']),...(['addObject','addPrefab','addRule','addVariable'].includes(op.op)?['value','ifAbsent']:op.op==='addBehavior'?['id','value']:['setEffects','setSequences','setTutorials'].includes(op.op)?['value']:op.op==='updateScene'?['changes']:['id','changes'])];for(const key of Object.keys(op))if(!allowed.includes(key))fail('batch.field',`${path}.${key}`,`Unknown operation field "${key}".`,allowed.join(', '));
   if(op.ifAbsent!==undefined&&typeof op.ifAbsent!=='boolean')fail('batch.type',`${path}.ifAbsent`,'ifAbsent must be true or false.');
   if(op.op==='addVariable'){
    // A game-wide number value (score, oil, lives…), as MCP add_value: the CLI had no way to declare one (M3.B trial).
    const v=op.value as Record<string,unknown>;
    if(!plain(v)||typeof v.name!=='string'||!/^[^\s"{}]{1,64}$/u.test(v.name))fail('batch.identity',`${path}.value.name`,'A value needs a name: 1–64 characters, no spaces, quotes or braces.');
    for(const key of Object.keys(v))if(!['name','initial','saved'].includes(key))fail('batch.field',`${path}.value.${key}`,`Unknown value field "${key}". Text and list values: MCP add_value.`,'name, initial, saved');
    if(v.initial!==undefined&&(typeof v.initial!=='number'||!Number.isFinite(v.initial)))fail('batch.type',`${path}.value.initial`,'initial must be a finite number.');
    if(v.saved!==undefined&&typeof v.saved!=='boolean')fail('batch.type',`${path}.value.saved`,'saved must be true or false.');
    const value={name:v.name as string,initial:(v.initial as number|undefined)??0,saved:Boolean(v.saved)};
    const existing=draft.variables.find(x=>x.name===value.name);
    if(existing){if(op.ifAbsent&&existing.initial===value.initial&&Boolean(existing.saved)===value.saved)continue;fail('batch.duplicate',`${path}.value.name`,`There is already a value "${value.name}". Fix: use it, or choose another name.`);}
    if((draft.textVariables??[]).some(x=>x.name===value.name)||(draft.lists??[]).some(x=>x.name===value.name))fail('batch.duplicate',`${path}.value.name`,`"${value.name}" is already a text or list value.`);
    draft.variables.push(value as GameProject['variables'][number]);changed.push({index,path:`variables[${draft.variables.length-1}]`});continue;
   }
   if(op.op==='setEffects'){if(!Array.isArray(op.value))fail('batch.type',`${path}.value`,'Effects must be a declared effects array.');draft.effects=op.value as GameProject['effects'];changed.push({index,path:'effects'});continue;}
   const si=draft.scenes.findIndex(s=>s.id===op.scene);if(si<0)fail('batch.scene',`${path}.scene`,`Scene "${op.scene}" does not exist.`,draft.scenes.map(s=>s.id).join(' | '));
   const scene=draft.scenes[si],base=`scenes[${si}]`;
   if(op.op==='setSequences'||op.op==='setTutorials'){if(!Array.isArray(op.value))fail('batch.type',`${path}.value`,'Expected an array.');const key=op.op==='setSequences'?'sequences':'tutorials';(scene as unknown as Record<string,unknown>)[key]=op.value;changed.push({index,path:`${base}.${key}`,scene:scene.id});continue;}
   if(op.op==='updateScene'){
    if(!plain(op.changes))fail('batch.type',`${path}.changes`,'Expected a settings object.');
    for(const key of Object.keys(op.changes!))if(['id','objects','prefabs','rules','sequences','tutorials'].includes(key)||!BLOCK_SHAPES.structure.scene?.fields.includes(key))fail('batch.scene-field',`${path}.changes.${key}`,'Use explicit declaration operations; scene identity is stable.');
    applyChanges(scene,op.changes!);changed.push({index,path:base,scene:scene.id});continue;
   }
   const list:GameObject[]|Rule[]=op.op.includes('Prefab')?scene.prefabs:op.op.includes('Rule')?scene.rules:scene.objects;
   const listName=op.op.includes('Prefab')?'prefabs':op.op.includes('Rule')?'rules':'objects',kind=listName==='rules'?'rule':'object';
   if(['addObject','addPrefab','addRule'].includes(op.op)){
    if(!plain(op.value)||typeof op.value.id!=='string'||!op.value.id)fail('batch.identity',`${path}.value.id`,'Added declarations require an explicit stable id.');
    const value=kind==='rule'?rule(op.value as Record<string,unknown>):object(op.value as Record<string,unknown>,scene),id=value.id;
    const existing=list.find(x=>x.id===id);
    if(existing){if(op.ifAbsent&&JSON.stringify(existing)===JSON.stringify(value))continue;fail('batch.duplicate',`${path}.value.id`,`Duplicate id "${id}". Fix: update that declaration or choose a new id.`);}
    declaration(value,kind,`${path}.value`);(list as (Rule|GameObject)[]).push(value);changed.push({index,path:`${base}.${listName}[${list.length-1}]`,scene:scene.id,id});
   }else if(['updateObject','updatePrefab','updateRule','addBehavior'].includes(op.op)){
    const item=list.find(x=>x.id===op.id);if(!item)fail('batch.missing',`${path}.id`,`No ${kind} "${op.id}" in scene "${scene.id}".`,list.map(x=>x.id).join(' | '));
    if(op.op==='addBehavior'){const value=plain(op.value)?withAuthoringDefaults(op.value as unknown as GameObject['behaviors'][number]):op.value;block(value,'behavior',`${path}.value`);(item as GameObject).behaviors.push(value as GameObject['behaviors'][number]);}
    else{if(!plain(op.changes))fail('batch.type',`${path}.changes`,'Expected a shallow changes object.');if('id' in op.changes!)fail('batch.identity',`${path}.changes.id`,'Identity is stable; add a separate declaration to rename.');const before=structuredClone(item!);applyChanges(item!,op.changes!);if(kind==='object'&&Array.isArray((item as GameObject).behaviors)&&(item as GameObject).behaviors.every(plain))Object.assign(item!,authoredObject(item as GameObject,before as GameObject));}
    declaration(item!,kind,`${path}.changes`);changed.push({index,path:`${base}.${listName}[${list.indexOf(item! as never)}]`,scene:scene.id,id:op.id});
   }else fail('batch.op',`${path}.op`,`Unknown operation "${op.op}".`);
  }
  const problems=validateProject(draft,{strict:true});
  if(problems.length){
    const errors=problems.slice(0,16).map(message=>{
      const named=changed.filter(c=>c.id&&message.includes(`"${c.id}"`)&&(!c.scene||message.includes(`"${c.scene}"`)));
      const candidates=named.length?named:changed.filter(c=>!c.id&&(c.scene?message.includes(`"${c.scene}"`):c.path==='effects'&&/effect|vfx/i.test(message)));
      const relatedIndices=[...new Set(candidates.map(c=>c.index))],paths=[...new Set(candidates.map(c=>c.path))],match=candidates[0];
      return{code:'validation.project',severity:'error' as const,index:relatedIndices.length===1?relatedIndices[0]:null,relatedIndices,path:paths.length===1?paths[0]:'project',message,suggestion:message.includes('Fix:')?message.split('Fix:').slice(1).join('Fix:').trim():'Use the official schema/catalogue and repair the named declaration.',...(match?.scene?{scene:match.scene}:{}),...(match?.id?{id:match.id}:{})};
    });
    return{ok:false as const,applied:0,errors,truncated:problems.length>16};
  }
  return{ok:true as const,project:options.dryRun?project:draft,preview:options.dryRun?draft:undefined,dryRun:Boolean(options.dryRun),applied:(operations as unknown[]).length,changed:changed.map(c=>c.path),errors:[]};
 }catch(error){if(error instanceof Invalid)return{ok:false as const,applied:0,errors:[error.detail],truncated:false};throw error;}
}
