// M4.A: node-side, browser-free helpers over docs/agents/presentation.json (the catalogue is generated from the TypeScript source of truth).
import {readFileSync} from 'node:fs';import {resolve} from 'node:path';import {root} from '../scripts/browser.mjs';
export const PRESENTATION=JSON.parse(readFileSync(resolve(root,'docs/agents/presentation.json'),'utf8'));
const SYNONYMS={boat:'ship raft canoe kayak sailboat speedboat vessel river sea water paddle ferry yacht',car:'vehicle racer racing truck drive driving road taxi',spaceship:'ship rocket fighter shuttle ufo saucer space starship',drone:'quadcopter copter flying machine',
 hero:'player character human adventurer explorer person man woman boy girl avatar knight',robot:'android bot machine mech',slime:'blob jelly goo monster squishy',bird:'flying creature bat wings songbird flyer owl',enemy:'monster villain foe baddie ghost spiky',boss:'big monster demon golem final',
 tree:'forest palm pine wood jungle',rock:'stone boulder pebble crystal obstacle',bush:'shrub plant hedge flowers',cloud:'sky weather',island:'land tropical beach',building:'house tower city town skyscraper',platform:'ground floor ledge grass tile',water:'river sea ocean lake wave',
 coin:'money gold token currency collectible pickup',gem:'diamond emerald jewel crystal treasure',heart:'life health hp love',key:'unlock lock',chest:'treasure box loot',door:'exit gate entrance',portal:'teleport warp gateway',shield:'protect armor defence powerup',star:'bonus reward powerup',crate:'box block obstacle barrel',spikes:'hazard trap danger thorn'};
const stem=(w)=>w.length>4&&w.endsWith('ies')?w.slice(0,-3)+'y':w.length>4&&/(ches|shes|sses|xes)$/.test(w)?w.slice(0,-2):w.length>3&&w.endsWith('s')&&!w.endsWith('ss')?w.slice(0,-1):w;
const STOP=new Set(['a','an','the','of','and','or','with','in','on','to','for','my','game','top','down','topdown','view','side','style','like','that','some','all','from','each','every','waves','wave','survival','survive']);
const words=(s)=>(String(s).toLowerCase().match(/[a-z0-9]+/g)??[]).map(stem);
const NEW_SYNONYMS={ranger:'gunner shooter survivor hero player topdown arena character pilot soldier',grunt:'zombie ghoul enemy minion mob walker monster foe',swarmer:'bug insect fast beetle wasp swarm enemy small',brute:'tank heavy ogre golem big enemy giant',spitter:'ranged toad cultist shooter archer enemy caster',shot:'bullet projectile bolt spit orb missile fireball arrow',panel:'card dialog menu window box',button:'play retry start tap press',icon:'upgrade damage speed health ability perk powerup badge'};
export function suggestVisuals(need,{limit=6}={}){
 const q=new Set(words(need).filter((w)=>!STOP.has(w)));if(!q.size)return {error:'Say what you need, for example "player boat on a river" or "collectible and obstacle".'};
 const scored=PRESENTATION.identities.map((d)=>{const syn=words((SYNONYMS[d.id]??'')+' '+(NEW_SYNONYMS[d.id]??'')),bag=new Set([...words(d.id),...d.variants.flatMap(words),...syn]);let score=0;for(const w of q)if(bag.has(w))score+=words(d.id).includes(w)?3:syn.includes(w)?2:1;return {d,score};}).filter((x)=>x.score>0).sort((a,b)=>b.score-a.score||a.d.id.localeCompare(b.d.id)).slice(0,limit);
 const themes=PRESENTATION.themes.map((t)=>({t,score:[...q].filter((w)=>t.keywords.includes(w)||words(t.about).includes(w)).length})).sort((a,b)=>b.score-a.score);
 return {identities:scored.map(({d})=>({identity:d.id,family:d.family,variants:d.variants,suggestedSize:d.suggested,animation:d.animation,request:{id:'<your object id>',identity:d.id,variant:d.variants[0]}})),
  themes:themes.slice(0,2).map(({t})=>({theme:t.id,about:t.name,palettes:t.palettes})),
  next:'Simplest: dress_game (CLI: dress game.json) casts and dresses the whole game for you. Or apply_presentation {theme, objects:[{id, identity}]}: presentation only restyles existing objects; size, hitbox and rules stay as you declared them.'};
}
export function previewTheme(id){
 const t=PRESENTATION.themes.find((x)=>x.id===id);if(!t)return {error:`Unknown theme "${id}". Themes: ${PRESENTATION.themes.map((x)=>x.id).join(', ')}.`};
 return {theme:t.id,name:t.name,about:t.about,palettes:t.palettes,defaultPalette:t.defaultPalette,font:t.font,sky:t.sky,background:t.background,ui:t.ui,audioProfile:t.audio,motion:t.motion,identities:PRESENTATION.identities.length,
  hint:'apply_presentation sets font, background and sky (look:true) and any objects you list; audio is separate: set_audio_style {profile:"'+t.audio+'"}.'};
}
export function themeCompactList(){return PRESENTATION.themes.map((t)=>({id:t.id,about:t.about,palettes:t.palettes,font:t.font,audio:t.audio}));}
