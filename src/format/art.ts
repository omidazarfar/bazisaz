/** Declarative authoring data only. Rasterized to PNG; never interpreted as runtime code or SVG. */
export interface ArtDirection {
  identity: string;
  palette: string[];
  background?: string;
  typography?: string;
  shapes?: string;
  characters?: string;
  environment?: string;
  ui?: string;
  animation?: string;
  exceptions?: string;
}
export type ArtPaint = string | {from:string;to:string;vertical?:boolean};
export interface ArtShape {
  kind:'rect'|'ellipse'|'polygon'|'line';
  x?:number;y?:number;width?:number;height?:number;radius?:number;
  points?:number[];
  fill?:ArtPaint;stroke?:string;lineWidth?:number;opacity?:number;
}
export interface VectorArt {width:number;height:number;shapes:ArtShape[]}
export interface AssetProof {
  method:'vector-v1';author:string;license:'LicenseRef-Project-Owner'|'CC0-1.0'|'CC-BY-4.0';
  attribution?:string;sourceRevision?:string;usage?:string;modifiedFrom?:string;
  hash:string;art:VectorArt;
}
export const ART_LIMITS={side:1024,pixels:1048576,shapes:96,points:64,pack:16,packPixels:4194304,projectAssets:128,projectPixels:16777216,projectBytes:16777216,bytes:131072} as const;
export interface ArtProblem {code:string;path:string;message:string;suggestion:string}
const hex=/^#[0-9a-f]{6}$/i;
/** Project-wide original-art budget (vector-v1 image proofs only; stock, legacy-imported and unproved images are outside it).
 *  Plain arithmetic over declarations: nothing is decoded or rasterized. Pixels are the declared proof size; source is the embedded src length. */
export interface ArtUsage {assets:number;pixels:number;chars:number}
const finiteSide=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>0?Math.min(v,ART_LIMITS.side+1):0;
export function originalArtUsage(assets:Record<string,unknown>|null|undefined,skip?:ReadonlySet<string>):ArtUsage{
 const u={assets:0,pixels:0,chars:0};if(!assets||typeof assets!=='object')return u;
 for(const [id,raw]of Object.entries(assets)){if(skip?.has(id))continue;const a=raw as {type?:unknown;src?:unknown;provenance?:{method?:unknown;art?:{width?:unknown;height?:unknown}}}|null;
  if(!a||typeof a!=='object'||a.type!=='image'||!a.provenance||typeof a.provenance!=='object'||a.provenance.method!=='vector-v1')continue;
  u.assets++;const art=a.provenance.art;if(art&&typeof art==='object')u.pixels+=finiteSide(art.width)*finiteSide(art.height);if(typeof a.src==='string')u.chars+=a.src.length;}
 return u;
}
export function artBudgetProblems(u:ArtUsage,path='assets'):ArtProblem[]{
 const out:ArtProblem[]=[],fix='Reuse one original asset in several places, replace or remove unused vector-v1 assets, or author smaller art; stock and imported images do not count.';
 if(u.assets>ART_LIMITS.projectAssets)out.push({code:'asset.project-limit',path,message:`Original-art asset count ${u.assets} exceeds the project maximum ${ART_LIMITS.projectAssets}.`,suggestion:fix});
 if(u.pixels>ART_LIMITS.projectPixels)out.push({code:'asset.project-limit',path,message:`Original-art declared pixels ${u.pixels} exceed the project maximum ${ART_LIMITS.projectPixels}.`,suggestion:fix});
 if(u.chars>ART_LIMITS.projectBytes)out.push({code:'asset.project-limit',path,message:`Original-art embedded source ${u.chars} characters exceeds the project maximum ${ART_LIMITS.projectBytes}.`,suggestion:fix});
 return out;
}
export function artProblems(value:unknown,kind:'art'|'direction'|'proof'|'source'='art',path:string=kind):ArtProblem[]{
 const out:ArtProblem[]=[],bad=(p:string,m:string)=>out.length<32&&out.push({code:'asset.declaration',path:p,message:m,suggestion:'Use the visual-assets guide and supported finite fields; no SVG, scripts, URLs or custom properties.'});
 let nodes=0;const safe=(v:unknown,depth=0):boolean=>{if(++nodes>4096||depth>12)return false;if(typeof v==='string')return v.length<=4096;if(v&&typeof v==='object'){if(![Object.prototype,Array.prototype,null].includes(Object.getPrototypeOf(v)))return false;for(const k of Object.keys(v)){if(k.length>128||!safe((v as Record<string,unknown>)[k],depth+1))return false;}}return typeof v!=='function'&&typeof v!=='symbol'&&typeof v!=='bigint';};
 if(!safe(value)){bad(path,'Bounded JSON required:4096 nodes,depth12,4096-character strings.');return out;}
 const obj=(v:unknown,p:string,keys:string[]):v is Record<string,unknown>=>{if(!v||typeof v!=='object'||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v))){bad(p,'Expected plain object.');return false;}for(const k of Object.keys(v))if(!keys.includes(k))bad(`${p}.${k}`,'Unsupported field.');return true;};
 const num=(v:unknown,p:string,min:number,max:number,optional=false)=>{if(v===undefined&&optional)return;if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)bad(p,`Expected finite number ${min}–${max}.`);};
 const color=(v:unknown,p:string)=>{if(typeof v!=='string'||!hex.test(v))bad(p,'Expected #RRGGBB color.');};
 const text=(v:unknown,p:string,max=256,required=false)=>{if(v===undefined&&!required)return;if(typeof v!=='string'||!v.trim()||v.length>max||/[\u0000-\u001f]/.test(v))bad(p,`Expected nonempty text ≤${max} characters.`);};
 if(kind==='direction'){
  if(!obj(value,path,['identity','palette','background','typography','shapes','characters','environment','ui','animation','exceptions']))return out;
  text(value.identity,`${path}.identity`,128,true);
  if(!Array.isArray(value.palette)||value.palette.length<2||value.palette.length>12)bad(`${path}.palette`,'Use2–12 colors.');else value.palette.forEach((v,i)=>color(v,`${path}.palette[${i}]`));
  for(const k of ['background','typography','shapes','characters','environment','ui','animation','exceptions'])text(value[k],`${path}.${k}`);
  return out;
 }
 if(kind==='source'){
  if(!obj(value,path,['method','source','license','hash','author','attribution','sourceRevision']))return out;
  if(!['editor-import','editor-paint','atlas-import','tile-import'].includes(String(value.method)))bad(`${path}.method`,'Unknown source-record method.');
  text(value.source,`${path}.source`,128,true);if(!['unknown','LicenseRef-Project-Owner','CC0-1.0','CC-BY-4.0'].includes(String(value.license)))bad(`${path}.license`,'Declare known rights or unknown; a declaration is not a licence verification.');
  for(const k of ['author','attribution','sourceRevision'])text(value[k],`${path}.${k}`,256);if(value.license==='CC-BY-4.0'&&!value.attribution)bad(`${path}.attribution`,'CC-BY attribution required.');
  if(value.hash!==undefined&&(typeof value.hash!=='string'||!/^[a-f0-9]{64}$/.test(value.hash)))bad(`${path}.hash`,'Expected SHA256 hex.');return out;
 }
 if(kind==='proof'){
  if(!obj(value,path,['method','author','license','attribution','sourceRevision','usage','modifiedFrom','hash','art']))return out;
  if(value.method!=='vector-v1')bad(`${path}.method`,'Expected vector-v1.');text(value.author,`${path}.author`,128,true);
  if(!['LicenseRef-Project-Owner','CC0-1.0','CC-BY-4.0'].includes(String(value.license)))bad(`${path}.license`,'Declare original artwork rights explicitly.');
  if(value.license==='CC-BY-4.0'&&!value.attribution)bad(`${path}.attribution`,'CC-BY attribution required.');
  for(const k of ['attribution','sourceRevision','usage','modifiedFrom'])text(value[k],`${path}.${k}`);
  if(typeof value.hash!=='string'||!/^[a-f0-9]{64}$/.test(value.hash))bad(`${path}.hash`,'Expected SHA256 of PNG bytes.');
  return out.concat(artProblems(value.art,'art',`${path}.art`));
 }
 if(!obj(value,path,['width','height','shapes']))return out;
 num(value.width,`${path}.width`,1,ART_LIMITS.side);num(value.height,`${path}.height`,1,ART_LIMITS.side);
 if(!Number.isInteger(value.width)||!Number.isInteger(value.height))bad(path,'Integer canvas dimensions required.');
 if(!Array.isArray(value.shapes)||!value.shapes.length||value.shapes.length>ART_LIMITS.shapes){bad(`${path}.shapes`,'Use1–96 shapes.');return out;}
 value.shapes.forEach((s:unknown,i:number)=>{
  const p=`${path}.shapes[${i}]`;if(!obj(s,p,['kind','x','y','width','height','radius','points','fill','stroke','lineWidth','opacity']))return;
  if(!['rect','ellipse','polygon','line'].includes(String(s.kind)))bad(`${p}.kind`,'Use rect/ellipse/polygon/line.');
  if(s.kind==='rect'||s.kind==='ellipse'){
   for(const k of ['x','y'])num(s[k],`${p}.${k}`,-ART_LIMITS.side,ART_LIMITS.side*2);
   for(const k of ['width','height'])num(s[k],`${p}.${k}`,0.1,ART_LIMITS.side*2);
   if(s.points!==undefined)bad(`${p}.points`,'Only polygon/line have points.');
  }else if(s.kind==='polygon'||s.kind==='line'){
   if(!Array.isArray(s.points)||s.points.length<(s.kind==='line'?4:6)||s.points.length%2||s.points.length>ART_LIMITS.points*2)bad(`${p}.points`,'Use2–64 point pairs (polygon at least3).');
   else s.points.forEach((n,j)=>num(n,`${p}.points[${j}]`,-ART_LIMITS.side,ART_LIMITS.side*2));
   for(const k of ['x','y','width','height','radius'])if(s[k]!==undefined)bad(`${p}.${k}`,'Only rect/ellipse have geometry fields.');
  }
  if(s.kind==='ellipse'&&s.radius!==undefined)bad(`${p}.radius`,'Ellipse has no radius field.');
  if(s.kind==='line'&&(s.stroke===undefined||s.fill!==undefined))bad(p,'Line requires stroke and no fill.');
  num(s.radius,`${p}.radius`,0,ART_LIMITS.side,true);num(s.lineWidth,`${p}.lineWidth`,0.1,64,true);num(s.opacity,`${p}.opacity`,0,1,true);
  if(s.stroke!==undefined)color(s.stroke,`${p}.stroke`);
  if(s.fill!==undefined){if(typeof s.fill==='string')color(s.fill,`${p}.fill`);else if(obj(s.fill,`${p}.fill`,['from','to','vertical'])){color(s.fill.from,`${p}.fill.from`);color(s.fill.to,`${p}.fill.to`);if(s.fill.vertical!==undefined&&typeof s.fill.vertical!=='boolean')bad(`${p}.fill.vertical`,'Expected boolean.');}}
  if(s.fill===undefined&&s.stroke===undefined)bad(p,'Declare fill or stroke.');
 });
 return out;
}
