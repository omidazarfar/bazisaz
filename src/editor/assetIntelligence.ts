import type {GameProject,ImageAsset} from '../format/types';
import {ART_LIMITS,artBudgetProblems,artProblems,originalArtUsage,type ArtDirection,type AssetProof,type VectorArt} from '../format/art';
export const ASSET_LIMITS={bytes:4194304,side:4096,pixels:4194304,query:16,output:24576} as const;
export class AssetError extends Error {
 code:string;path:string;suggestion:string;
 constructor(code:string,path:string,message:string){super(message);this.code=code;this.path=path;this.suggestion='Inspect approved embedded asset IDs; use visual-assets guide and bounded declarative art. No URLs, SVG or executable content.';}
}
function fail(code:string,path:string,message:string):never{throw new AssetError(code,path,message);}
const idOK=(id:unknown):id is string=>typeof id==='string'&&/^[\p{L}\p{N}_:. -]{1,128}$/u.test(id)&&!id.includes('..')&&!['__proto__','constructor','prototype'].includes(id);
export function assetBytes(src:unknown):{bytes:Uint8Array;mime:string}{
 if(typeof src!=='string'||src.length>Math.ceil(ASSET_LIMITS.bytes*4/3)+128)fail('asset.bytes','asset.src','Asset exceeds4MiB or is not embedded.');
 const match=/^data:(image\/(?:png|jpeg|gif|webp|bmp|x-ms-bmp)|audio\/(?:wav|wave|x-wav|mpeg|ogg));base64,([A-Za-z0-9+/]*={0,2})$/.exec(src);
 if(!match||match[2].length%4)fail('asset.source','asset.src','Only bounded embedded PNG/JPEG/GIF/WebP/BMP/WAV/MP3/Ogg bytes; SVG/external references are unsupported.');
 let decoded:string;try{decoded=atob(match[2]);}catch{return fail('asset.encoding','asset.src','Malformed base64.');}
 if(decoded.length>ASSET_LIMITS.bytes)fail('asset.bytes','asset.src','Maximum4MiB.');
 return{bytes:Uint8Array.from(decoded,c=>c.charCodeAt(0)),mime:match[1]};
}
export function headerMetadata(bytes:Uint8Array,mime:string):Record<string,unknown>{
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),text=(p:number,n:number)=>String.fromCharCode(...bytes.slice(p,p+n));
 let width=0,height=0,format='';
 if(mime==='image/png'&&bytes.length>=33&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)&&text(12,4)==='IHDR'&&d.getUint32(8)===13){width=d.getUint32(16);height=d.getUint32(20);format='png';}
 else if(mime==='image/gif'&&bytes.length>=14&&/^GIF8[79]a$/.test(text(0,6))){width=d.getUint16(6,true);height=d.getUint16(8,true);format='gif';}
 else if(mime==='image/jpeg'&&bytes.length>=4&&bytes[0]===255&&bytes[1]===216){
  for(let p=2;p+4<=bytes.length;){if(bytes[p++]!==255)break;let marker=bytes[p++];while(marker===255&&p<bytes.length)marker=bytes[p++];if(marker===217||marker===218)break;const size=d.getUint16(p);if(size<2||p+size>bytes.length)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&size>=8){height=d.getUint16(p+3);width=d.getUint16(p+5);format='jpeg';break;}p+=size;}
 }else if(mime==='image/webp'&&bytes.length>=30&&text(0,4)==='RIFF'&&text(8,4)==='WEBP'){
  const kind=text(12,4);if(kind==='VP8X'){width=1+bytes[24]+bytes[25]*256+bytes[26]*65536;height=1+bytes[27]+bytes[28]*256+bytes[29]*65536;format='webp';}
  else if(kind==='VP8 '&&bytes[23]===157&&bytes[24]===1&&bytes[25]===42){width=d.getUint16(26,true)&16383;height=d.getUint16(28,true)&16383;format='webp';}
  else if(kind==='VP8L'&&bytes[20]===47){const bits=d.getUint32(21,true);width=(bits&16383)+1;height=((bits>>>14)&16383)+1;format='webp';}
 }
 if(['image/bmp','image/x-ms-bmp'].includes(mime)&&bytes.length>=54&&text(0,2)==='BM'){
  const dib=d.getUint32(14,true),w=d.getInt32(18,true),h=Math.abs(d.getInt32(22,true)),bits=d.getUint16(28,true),offset=d.getUint32(10,true);
  if(dib<40||dib>124||14+dib>bytes.length||d.getUint16(26,true)!==1||![24,32].includes(bits)||d.getUint32(30,true)!==0||w<1||w>ASSET_LIMITS.side||h<1||h>ASSET_LIMITS.side||w*h>ASSET_LIMITS.pixels||offset<14+dib||d.getUint32(2,true)>bytes.length||offset+Math.ceil(w*bits/32)*4*h>bytes.length)fail('asset.header','asset.src','Unsupported/compressed/truncated or oversized BMP.');
  width=w;height=h;format='bmp';
 }
 if(mime.startsWith('image/')){
  if(!width||!height||!format)fail('asset.header','asset.src','Unrecognized/truncated image header or MIME mismatch.');
  if(width>ASSET_LIMITS.side||height>ASSET_LIMITS.side||width*height>ASSET_LIMITS.pixels)fail('asset.dimensions','asset.src','Image exceeds4096px side or4M decoded pixels.');
  return{format,bytes:bytes.length,width,height,aspectRatio:width/height,method:'header',animation:'not inferred from header'};
 }
 if(['audio/wav','audio/wave','audio/x-wav'].includes(mime)&&bytes.length>=44&&text(0,4)==='RIFF'&&text(8,4)==='WAVE'){
  let channels:number|undefined,sampleRate:number|undefined,rate=0,data=0;
  if(d.getUint32(4,true)+8>bytes.length)fail('asset.header','asset.src','Truncated WAV container.');
  for(let p=12,parts=0;p+8<=bytes.length&&parts++<256;){const n=d.getUint32(p+4,true);if(p+8+n>bytes.length)fail('asset.header','asset.src','Truncated WAV chunk.');const k=text(p,4);if(k==='fmt '&&n>=16){const encoding=d.getUint16(p+8,true),bits=d.getUint16(p+22,true);channels=d.getUint16(p+10,true);sampleRate=d.getUint32(p+12,true);rate=d.getUint32(p+16,true);const align=d.getUint16(p+20,true);if(![1,3].includes(encoding)||channels<1||channels>8||sampleRate<1000||sampleRate>192000||![8,16,24,32].includes(bits)||align!==channels*bits/8||rate!==sampleRate*align)fail('asset.header','asset.src','Unsupported/inconsistent WAV format.');}if(k==='data')data+=n;p+=8+n+(n%2);}
  if(!channels||!sampleRate||!rate||!data)fail('asset.header','asset.src','WAV needs valid fmt/data chunks.');
  return{format:'wav',bytes:bytes.length,channels,sampleRate,duration:data/rate,method:'header'};
 }
 if(mime==='audio/mpeg'&&bytes.length>=3&&(text(0,3)==='ID3'||bytes[0]===255&&(bytes[1]&224)===224))return{format:'mp3',bytes:bytes.length,duration:null,channels:null,sampleRate:null,method:'signature only'};
 if(mime==='audio/ogg'&&bytes.length>=27&&text(0,4)==='OggS')return{format:'ogg',bytes:bytes.length,duration:null,channels:null,sampleRate:null,method:'signature only'};
 return fail('asset.header','asset.src','Unsupported/malformed media; no decode or network attempted.');
}
/** After a real decode: the decoder's own size must be finite, positive, inside ASSET_LIMITS and (when a header was read)
 *  agree with it, either way round (EXIF orientation may swap sides). The header check before decoding stays necessary:
 *  this cannot undo an allocation the decoder already made, it only stops the result from being used. */
export function checkDecoded(width:unknown,height:unknown,header?:{width?:unknown;height?:unknown}):void{
 const w=Number(width),h=Number(height);
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1||!Number.isInteger(w)||!Number.isInteger(h))fail('asset.decode','asset.src',`Decoder reported ${String(width)}x${String(height)}; expected finite positive whole sides. Re-save the image as PNG.`);
 if(w>ASSET_LIMITS.side||h>ASSET_LIMITS.side||w*h>ASSET_LIMITS.pixels)fail('asset.decode','asset.src',`Decoded image ${w}x${h} exceeds the ${ASSET_LIMITS.side}px side or ${ASSET_LIMITS.pixels}-pixel limit. Resize it before importing.`);
 if(header){const hw=Number(header.width),hh=Number(header.height);if(!(w===hw&&h===hh)&&!(w===hh&&h===hw))fail('asset.decode','asset.src',`Header says ${hw}x${hh} but the decoder produced ${w}x${h}; the file is inconsistent. Re-save it as PNG.`);}
}
export function embeddedImage(src:string){const file=assetBytes(src);if(!file.mime.startsWith('image/'))fail('asset.type','asset.src','Expected embedded image.');return headerMetadata(file.bytes,file.mime);}
export async function contentHash(bytes:Uint8Array):Promise<string>{const copy=new Uint8Array(bytes);return [...new Uint8Array(await crypto.subtle.digest('SHA-256',copy))].map(x=>x.toString(16).padStart(2,'0')).join('');}
export function rasterArt(art:VectorArt):string{
 const problems=artProblems(art);if(problems.length)fail(problems[0].code,problems[0].path,problems[0].message);
 const canvas=document.createElement('canvas');canvas.width=art.width;canvas.height=art.height;const c=canvas.getContext('2d')!;
 try{for(const s of art.shapes){c.globalAlpha=s.opacity??1;c.beginPath();if(s.kind==='rect')c.roundRect(s.x!,s.y!,s.width!,s.height!,Math.min(s.radius??0,s.width!/2,s.height!/2));else if(s.kind==='ellipse')c.ellipse(s.x!+s.width!/2,s.y!+s.height!/2,s.width!/2,s.height!/2,0,0,Math.PI*2);else{const p=s.points!;c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);if(s.kind==='polygon')c.closePath();}
   if(s.fill){if(typeof s.fill==='string')c.fillStyle=s.fill;else{const g=c.createLinearGradient(0,0,s.fill.vertical?0:art.width,s.fill.vertical?art.height:0);g.addColorStop(0,s.fill.from);g.addColorStop(1,s.fill.to);c.fillStyle=g;}c.fill();}if(s.stroke){c.strokeStyle=s.stroke;c.lineWidth=s.lineWidth??1;c.lineJoin='round';c.lineCap='round';c.stroke();}}
  return canvas.toDataURL('image/png');
 }finally{canvas.width=canvas.height=1;}
}
export interface ArtPackRequest {direction?:ArtDirection;assets:{id:string;art:VectorArt;author:string;license:AssetProof['license'];attribution?:string;sourceRevision?:string;usage?:string;modifiedFrom?:string}[];replace?:boolean}
export async function authorArtPack(project:GameProject,request:ArtPackRequest):Promise<{project:GameProject;assets:{id:string;visual:{kind:'image';asset:string};width:number;height:number;hash:string}[]}>{
 if(!request||typeof request!=='object'||Object.keys(request).some(k=>!['direction','assets','replace'].includes(k))||request.replace!==undefined&&typeof request.replace!=='boolean')fail('asset.request','request','Expected direction?, assets, replace? only.');
 if(!Array.isArray(request.assets)||request.assets.length<1||request.assets.length>ART_LIMITS.pack)fail('asset.pack-limit','assets','Use1–16 art assets.');
 if(request.direction!==undefined){const p=artProblems(request.direction,'direction');if(p.length)fail(p[0].code,p[0].path,p[0].message);}
 const ids=new Set<string>();let pixels=0;
 for(const [i,a]of request.assets.entries()){
  const path=`assets[${i}]`;if(!a||typeof a!=='object'||Object.keys(a).some(k=>!['id','art','author','license','attribution','sourceRevision','usage','modifiedFrom'].includes(k)))fail('asset.request',path,'Unsupported asset declaration.');
  if(!idOK(a.id)||ids.has(a.id)||Object.hasOwn(project.assets,a.id)&&!request.replace)fail('asset.id',`${path}.id`,'Use unique approved ID; replacing requires replace:true.');ids.add(a.id);
  const proof={...a,method:'vector-v1',hash:'0'.repeat(64)};delete (proof as Partial<typeof a>).id;
  const p=artProblems(proof,'proof',path);if(p.length)fail(p[0].code,p[0].path,p[0].message);
  pixels+=a.art.width*a.art.height;if(pixels>ART_LIMITS.packPixels)fail('asset.pack-limit',path,'At most4M pixels per pack.');
 }
 let scannedAssets=0;
 for(const [id,a]of Object.entries(project.assets)){if(++scannedAssets>4096)fail('asset.project-limit','assets','Too many project assets to safely author; remove unused declarations first.');if(ids.has(id)||a.type!=='image'||a.provenance?.method!=='vector-v1')continue;if(artProblems(a.provenance,'proof').length)fail('asset.project-limit',`assets.${id}.provenance`,'Repair invalid existing original-art proof first.');}
 // Shared project budget (format/art.ts): the same arithmetic validateProject applies, here before any rasterizing.
 const owned=originalArtUsage(project.assets,ids);owned.assets+=request.assets.length;owned.pixels+=pixels;
 const over=()=>{const p=artBudgetProblems(owned);if(p.length)fail(p[0].code,p[0].path,`${p[0].message} ${p[0].suggestion}`);};over();
 const assets:Record<string,ImageAsset>={},result=[];
 for(const a of request.assets){const src=rasterArt(a.art),hash=await contentHash(assetBytes(src).bytes);owned.chars+=src.length;over();const {id,...declared}=a;assets[id]={type:'image',src,provenance:{...structuredClone(declared),method:'vector-v1',hash}};result.push({id,visual:{kind:'image' as const,asset:id},width:a.art.width,height:a.art.height,hash});}
 return{project:{...project,meta:{...project.meta,...(request.direction?{artDirection:structuredClone(request.direction)}:{})},assets:{...project.assets,...assets}},assets:result};
}
export async function verifyArt(asset:ImageAsset):Promise<boolean>{
 try{if(!asset.provenance||artProblems(asset.provenance,'proof').length)return false;const {bytes,mime}=assetBytes(asset.src);if(mime!=='image/png')return false;return await contentHash(bytes)===asset.provenance.hash&&rasterArt(asset.provenance.art)===asset.src;}catch{return false;}
}
export async function inspectAssets(project:GameProject,ids:string[],fields:string[]=['metadata','provenance','declared']):Promise<unknown>{
 if(!Array.isArray(ids)||ids.length<1||ids.length>ASSET_LIMITS.query||ids.some(x=>!idOK(x))||new Set(ids).size!==ids.length)fail('asset.query','ids','Use1–16 unique project asset IDs.');
 const allowed=['metadata','provenance','declared','palette','hash'];if(!Array.isArray(fields)||fields.length>5||fields.some(x=>!allowed.includes(x)))fail('asset.query','fields','Select metadata/provenance/declared/palette/hash.');
 const uses=new Map<string,unknown[]>();let scanned=0,scanTruncated=false;
 if(fields.includes('declared'))outer:for(const scene of project.scenes){for(const o of [...scene.objects,...scene.prefabs]){if(++scanned>8192){scanTruncated=true;break outer;}const v=o.visual;if(v.kind!=='image')continue;for(const id of ids){const roles=[];if(v.asset===id)roles.push('base');for(const role of ['frames','moveFrames','airFrames','hurtFrames'] as const)if(v[role]?.includes(id))roles.push(role);if(v.faces&&Object.values(v.faces).some((set)=>set.includes(id)))roles.push('faces');if(roles.length){const rows=uses.get(id)??[];if(rows.length<8)rows.push({scene:scene.id.slice(0,128),object:o.id.slice(0,128),roles,fps:v.fps??null,declaredFrameCount:1+(v.frames?.length??0),once:v.once??false});uses.set(id,rows);}}}}
 const results=[];
 for(const id of ids){
  if(!Object.hasOwn(project.assets,id)){results.push({id,error:{code:'asset.missing',path:`assets.${id}`,message:'No declared asset with this ID.'}});continue;}
  const a=project.assets[id],row:Record<string,unknown>={id,type:a.type};let bitmap:ImageBitmap|undefined;
  try{const{bytes,mime}=assetBytes(a.src);if((a.type==='image')!==mime.startsWith('image/'))fail('asset.type','asset.src','Asset type and media MIME disagree.');const metadata=headerMetadata(bytes,mime);
   if(a.type==='image'&&(fields.includes('metadata')||fields.includes('palette'))){bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:mime}));checkDecoded(bitmap.width,bitmap.height,metadata);metadata.decodeVerified=true;metadata.decodedWidth=bitmap.width;metadata.decodedHeight=bitmap.height;}
   if(fields.includes('metadata'))row.measured=metadata;
   if(fields.includes('hash'))row.hash=await contentHash(bytes);
   if(fields.includes('provenance')){const proof=a.type==='image'?a.provenance:undefined;row.provenance=proof?{status:await verifyArt(a as ImageAsset)?'verified-original-vector':'invalid-proof',author:proof.author,license:proof.license,attribution:proof.attribution??null,sourceRevision:proof.sourceRevision??null,method:proof.method,modifiedFrom:proof.modifiedFrom??null,contentHash:await contentHash(bytes)}:{status:'unknown',sourceInfo:a.sourceInfo&&artProblems(a.sourceInfo,'source').length===0?a.sourceInfo:null,note:'Legacy or imported asset. Use existing provenance checker for stock-library origin; no rights inferred.'};}
   if(fields.includes('provenance')&&!(a.type==='image'&&a.provenance)&&!a.sourceInfo){
    if(a.type==='sound'&&a.variants){if(!Array.isArray(a.variants)||a.variants.length>8)fail('asset.variants','asset.src','At most8 embedded sound variants for provenance inspection.');let total=bytes.length;for(const src of a.variants){const variant=assetBytes(src);if(!variant.mime.startsWith('audio/'))fail('asset.type','asset.src','Sound variants require embedded audio.');total+=variant.bytes.length;if(total>ASSET_LIMITS.bytes)fail('asset.bytes','asset.src','Primary plus sound variants exceed4MiB inspection budget.');}}
    const {provenance}=await import('./provenance');const origin=(await provenance({...project,assets:{[id]:a}}))[0];
    if(origin&&origin.origin!=='foreign'&&origin.origin!=='changed')row.provenance={status:origin.origin==='pack-trimmed'?'legacy-pack-name-check':'verified-stock-content',origin:origin.origin,note:origin.note.slice(0,256),license:origin.origin==='pack'||origin.origin==='pack-trimmed'?'CC0-1.0':null,rightsReference:'CREDITS.md / AUDIO-CREDITS.md; stock content identity and legal provenance are different checks',contentHash:await contentHash(bytes)};
   }
   if(fields.includes('declared'))row.declared={usage:a.type==='image'?a.provenance?.usage??null:a.name.slice(0,256),uses:uses.get(id)??[],limits:'8 uses/asset,8192 scanned objects; declared animation metadata, not media-frame decoding',scanTruncated,...(a.type==='sound'?{variants:a.variants?.length??0,loop:a.loop??null}:{})};
   if(fields.includes('palette')&&a.type==='image'){
    const canvas=document.createElement('canvas');try{canvas.width=canvas.height=32;const c=canvas.getContext('2d')!;c.drawImage(bitmap!,0,0,32,32);const pixels=c.getImageData(0,0,32,32).data,map=new Map<string,number>();let alpha=false;for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]<255)alpha=true;if(pixels[i+3]<128)continue;const hex='#'+[pixels[i],pixels[i+1],pixels[i+2]].map(n=>Math.round(n/17).toString(16).repeat(2)).join('');map.set(hex,(map.get(hex)??0)+1);}row.sampled={method:'32x32 downsample;quantized RGB;heuristic',colors:[...map].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,8).map(([color,samples])=>({color,samples})),transparencySeen:alpha};}finally{canvas.width=canvas.height=1;}
   }
  }catch(e){const x=e as AssetError;row.error={code:x.code??'asset.decode',path:x.path==='asset.src'?`assets.${id}.src`:`assets.${id}`,message:x.message.slice(0,256),suggestion:x.suggestion??'Replace malformed media with an approved original asset.'};}finally{bitmap?.close();}
  results.push(row);
 }
 const output={results,limits:ASSET_LIMITS};if(new TextEncoder().encode(JSON.stringify(output)).byteLength>ASSET_LIMITS.output)fail('asset.output','fields','Select fewer IDs/fields; maximum24KiB metadata.');return output;
}
