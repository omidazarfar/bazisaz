#!/usr/bin/env node
// Builds the M4.A visual showcase: one self-contained HTML page (no network) with every semantic identity in all four art
// directions, idle-animation frames, five environments, UI pieces and before/after pictures of Tide Hopper.
//   node scripts/m4a-showcase.mjs <outdir> [--before dir --after dir]   (dirs hold 01-Start-design.png / 02-Play-design.png)
import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), out = args[0]; if (!out) { console.error('usage: m4a-showcase.mjs <outdir> [--before d --after d]'); process.exit(2); }
const opt = (k) => (args.includes('--' + k) ? args[args.indexOf('--' + k) + 1] : null);
const { build } = await import('vite');
const built = await build({ configFile: false, logLevel: 'silent', root, build: { write: false, minify: false, lib: { entry: resolve(root, 'src/format/presentation/_dev-entry.ts'), formats: ['iife'], name: 'MDev', fileName: 'm' } } });
const code = (Array.isArray(built) ? built[0] : built).output[0].code;
const b = await chromium.launch(), p = await b.newPage();
await p.setContent('<body></body>'); await p.addScriptTag({ content: code });
const data = await p.evaluate(async () => {
  const { compile, compileParts, poseArt, ANIMATION_RECIPES, resolvePalette, IDENTITIES, THEMES, environment, ENVIRONMENT_KINDS, rasterArt } = window.M;
  const items = [], problems = [];
  // previews are downscaled (max 160 px) so the page stays small; the real assets are full size
  const small = async (src, max = 160) => { const im = new Image(); im.src = src; await im.decode(); const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/webp', 0.9); };
  for (const t of THEMES) for (const d of IDENTITIES) for (const v of d.variants) {
    try {
      const c = compile({ identity: d.id, theme: t.id, variant: v }), rec = ANIMATION_RECIPES[d.animation];
      const frames = [await small(rasterArt(c.art))];
      if (rec && v === d.variants[0]) for (const pose of rec.poses) frames.push(await small(rasterArt(poseArt(c.art, pose, rec.anchor))));
      items.push({ theme: t.id, id: d.id, family: d.family, variant: v, about: d.about, animation: rec ? d.animation : 'none', fps: rec?.fps ?? 0, order: frames.length > 1 ? rec.order : [0], frames, w: c.width, h: c.height });
    } catch (e) { problems.push(`${t.id}/${d.id}/${v}: ${e.message}`); }
  }
  const envs = [];
  for (const t of THEMES) for (const kind of ENVIRONMENT_KINDS) {
    try { const e = environment(kind, 720, 1280, 3, 0.7, []); const { palette } = resolvePalette(t, t.defaultPalette); envs.push({ theme: t.id, kind, src: await small(rasterArt(compileParts(e.art, t, palette, 3, false, 2)), 240) }); } catch (e) { problems.push(`env ${t.id}/${kind}: ${e.message}`); }
  }
  return { themes: THEMES.map((t) => ({ id: t.id, name: t.name, about: t.about, background: t.background, font: t.fontFamily, audio: t.audio })), items, envs, problems };
});
await b.close();
if (data.problems.length) { console.error(data.problems.join('\n')); process.exit(1); }
mkdirSync(resolve(out), { recursive: true });
const pics = {};
for (const [k, dir] of [['before', opt('before')], ['after', opt('after')]]) if (dir) for (const [f, w] of [['01-Start-design.png', 'start'], ['02-Play-design.png', 'play']]) if (existsSync(resolve(dir, f))) { const name = `${k}-${w}.png`; copyFileSync(resolve(dir, f), resolve(out, name)); pics[`${k}-${w}.png`] = name; }
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bazisaz M4.A visual showcase</title>
<style>
body{margin:0;font:15px/1.4 system-ui,sans-serif;background:#10131a;color:#e8ecf4}header{padding:14px 16px;border-bottom:1px solid #2a3142}
h1{font-size:18px;margin:0 0 8px}h2{font-size:16px;margin:26px 16px 8px}p{margin:4px 16px;color:#aab4c8}.tabs{display:flex;gap:6px;flex-wrap:wrap}
button{font:inherit;color:#e8ecf4;background:#232a3b;border:1px solid #3a4560;border-radius:8px;padding:8px 12px;cursor:pointer}button[aria-pressed=true]{background:#3b6cff;border-color:#8fb0ff}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(116px,1fr));gap:8px;padding:8px 16px}.card{border-radius:10px;padding:8px;text-align:center;font-size:11px;color:#223}
.card img{width:84px;height:84px;object-fit:contain;image-rendering:auto}.card b{display:block}.env{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;padding:8px 16px}
.env div{border-radius:10px;overflow:hidden;position:relative}.env img{width:100%;display:block}.env span{position:absolute;left:6px;bottom:4px;font-size:11px;background:#000a;color:#fff;padding:1px 6px;border-radius:6px}
.ba{display:flex;gap:10px;flex-wrap:wrap;padding:8px 16px}.ba figure{margin:0;flex:1 1 150px;max-width:260px}.ba img{width:100%;border-radius:10px;border:1px solid #2a3142}.ba figcaption{font-size:12px;color:#aab4c8}
.stage{margin:8px 16px;padding:14px;border-radius:12px;display:flex;gap:14px;flex-wrap:wrap;align-items:center}.stage img{height:70px}
.note{font-size:12px;color:#8b95ab;margin:14px 16px}
</style></head><body>
<header><h1>Bazisaz M4.A: high quality by default (visual showcase)</h1>
<div class="tabs" id="themes" role="group" aria-label="Art direction"></div>
<div class="tabs" id="fam" style="margin-top:6px" role="group" aria-label="Family"></div>
<label style="font-size:13px;display:block;margin-top:6px"><input type="checkbox" id="anim" checked> animate idle states (off automatically when your device asks for reduced motion)</label></header>
<p id="about"></p>
<h2>Identities</h2><div class="grid" id="grid"></div>
<h2>Environments (backdrop only; the call also places trees, bushes and rocks as separate objects)</h2><div class="env" id="env"></div>
<h2>Interface pieces</h2><div class="stage" id="ui"></div>
${pics['before-start.png'] || pics['before-play.png'] ? `<h2>Tide Hopper: before and after (same gameplay, presentation only)</h2><div class="ba">${['before-start','before-play','after-start','after-play'].filter((k)=>pics[k+'.png']).map((k)=>`<figure><img src="${pics[k+'.png']}" alt="${k}"><figcaption>${k.startsWith('before')?'Original (frozen M3.F candidate)':'Presentation-enhanced'} · ${k.endsWith('start')?'start screen':'play'}</figcaption></figure>`).join('')}</div>` : ''}
<p class="note">All art here is generated by Bazisaz's own declarative vector pipeline (vector-v1): no external files, deterministic, CC0. Showing generated pictures does not prove they are good: the owner's own judgement is the test.</p>
<script>
const DATA=${JSON.stringify(data)};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;let theme=DATA.themes[0].id,family='all';
const $=(s)=>document.querySelector(s);
const fams=['all',...new Set(DATA.items.map(i=>i.family))];
function btn(parent,label,pressed,fn){const x=document.createElement('button');x.textContent=label;x.setAttribute('aria-pressed',pressed);x.onclick=fn;parent.appendChild(x);}
function tabs(){$('#themes').innerHTML='';DATA.themes.forEach(t=>btn($('#themes'),t.name,t.id===theme,()=>{theme=t.id;draw();}));$('#fam').innerHTML='';fams.forEach(f=>btn($('#fam'),f,f===family,()=>{family=f;draw();}));}
let timers=[];const dark=(h)=>{const n=parseInt(h.slice(1),16);return ((n>>16&255)*0.3+(n>>8&255)*0.59+(n&255)*0.11)<110;};
function draw(){tabs();timers.forEach(clearInterval);timers=[];const T=DATA.themes.find(t=>t.id===theme);document.body.style.fontFamily='';
 $('#about').textContent=T.about+'  Type: '+T.font+' · sound set: '+T.audio;
 const g=$('#grid');g.innerHTML='';
 for(const it of DATA.items.filter(i=>i.theme===theme&&(family==='all'||i.family===family))){const c=document.createElement('div');c.className='card';c.style.background=T.background;c.style.color=dark(T.background)?'#dfe6f5':'#223';const im=document.createElement('img');im.src=it.frames[0];im.alt=it.id+' '+it.variant;c.appendChild(im);
  c.insertAdjacentHTML('beforeend','<b>'+it.id+'</b>'+it.variant+(it.animation!=='none'?' · '+it.animation:''));g.appendChild(c);
  if(it.frames.length>1&&!reduce&&$('#anim').checked){let k=0;timers.push(setInterval(()=>{k=(k+1)%it.order.length;im.src=it.frames[it.order[k]];},1000/it.fps));}}
 const e=$('#env');e.innerHTML='';for(const v of DATA.envs.filter(x=>x.theme===theme)){const d=document.createElement('div');d.innerHTML='<img alt="'+v.kind+' environment" src="'+v.src+'"><span>'+v.kind+'</span>';e.appendChild(d);}
 const u=$('#ui');u.style.background=T.background;u.innerHTML='';for(const id of ['panel','button','heart','coin','gem','star','key','shield'])for(const it of DATA.items.filter(i=>i.theme===theme&&i.id===id).slice(0,1)){const im=document.createElement('img');im.src=it.frames[0];im.alt=id;u.appendChild(im);}
}
$('#anim').onchange=draw;draw();
</script></body></html>`;
writeFileSync(resolve(out, 'index.html'), html);
console.log(JSON.stringify({ items: data.items.length, envs: data.envs.length, bytes: html.length, pics: Object.keys(pics) }));
