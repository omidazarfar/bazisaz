#!/usr/bin/env node
// Builds the M4.A listening page: one self-contained HTML file. Sounds are rendered offline by the engine's real audio code
// (audioProbe), so what you hear is what a game plays. No network, nothing autoplays: every sound starts on a tap.
//   node scripts/m4a-audio-audition.mjs <outdir>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Engine } from './gametools.mjs';
import { root } from './browser.mjs';
const out = process.argv[2]; if (!out) { console.error('usage: m4a-audio-audition.mjs <outdir>'); process.exit(2); }
const profiles = JSON.parse(readFileSync(resolve(root, 'src/format/audio-profiles.json'), 'utf8')).profiles;
const catalogue = JSON.parse(readFileSync(resolve(root, 'src/format/sounds.json'), 'utf8'));
const NEW = ['splash', 'ripple', 'drip', 'bubble', 'chime', 'sparkle', 'bell', 'tap', 'pluck', 'bonk', 'servo', 'beep', 'zap', 'rustle', 'crunch', 'magic'];
const OLD = ['click', 'jump', 'hit', 'coin', 'win', 'lose'];
const e = new Engine();
const wav = (samples, rate) => { const b = Buffer.alloc(44 + samples.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); samples.forEach((s, i) => b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(s * 32767))), 44 + i * 2)); return 'data:audio/wav;base64,' + b.toString('base64'); };
const render = async (steps, seconds, mix = null) => { const r = await e.agent('audioProbe', { seconds, mix, steps, samplesEvery: 2 }); if (r.error) throw new Error(r.error); return { uri: wav(r.samples, Math.round(r.sampleRate / 2)), peakDb: r.peakDb, clipped: r.clipped }; };
const single = {};
for (const n of [...OLD, ...NEW]) { const c = catalogue.effects.find((x) => x.id === n); single[n] = { ...(await render([{ at: 0.05, sound: n }], Math.min(2.5, (c?.seconds ?? 0.5) + 0.3))), about: c?.about ?? '' }; }
const MOMENTS = ['button', 'jump', 'collect', 'hit', 'damage', 'victory'];
const demos = [];
for (const p of profiles.filter((x) => !Object.values(x.sounds).some((s) => String(s).includes(':')))) {
  const steps = [], rows = []; let t = 0.1;
  for (const m of MOMENTS) { const alts = String(p.sounds[m]).split('|'); rows.push({ moment: m, alternatives: alts }); for (const a of alts) { steps.push({ at: t, sound: a }); t += 0.6; } t += 0.3; }
  demos.push({ id: p.id, name: p.name, about: p.about, rows, ...(await render(steps, t + 0.8, p.mix)) });
}
const checks = { silent: Object.entries(single).filter(([, v]) => v.peakDb < -40).map(([k]) => k), clipped: Object.entries(single).filter(([, v]) => v.clipped).map(([k]) => k) };
if (checks.silent.length) { console.error('silent sounds:', checks.silent); process.exit(1); }
mkdirSync(resolve(out), { recursive: true });
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bazisaz M4.A audio audition</title>
<style>body{margin:0;font:15px/1.4 system-ui,sans-serif;background:#10131a;color:#e8ecf4;padding:14px}h1{font-size:18px}h2{font-size:16px;margin:22px 0 6px}p{color:#aab4c8;margin:4px 0}
button{font:inherit;color:#e8ecf4;background:#232a3b;border:1px solid #3a4560;border-radius:8px;padding:10px 12px;margin:3px;cursor:pointer;min-height:44px}button:active{background:#3b6cff}
.row{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.card{background:#171c28;border-radius:12px;padding:10px;margin:8px 0}small{color:#8b95ab}</style></head><body>
<h1>Bazisaz M4.A: sound identity audition</h1>
<p>Tap to listen; nothing plays by itself. Sounds are rendered by the engine's own audio code. This page is evidence of <b>difference</b>, not of quality: please listen and judge.</p>
<h2>1. The old generic set (what every earlier game reused)</h2><div class="row" id="old"></div>
<h2>2. New sound families (built in, no files)</h2><div class="row" id="new"></div><p><small>water: splash ripple drip bubble · reward: chime sparkle bell · interface: tap pluck · impact: bonk crunch · machine: servo beep zap · nature: rustle · magic: magic</small></p>
<h2>3. Sound sets: the same six moments (button, jump, collect, hit, damage, victory), different identity</h2><p>A moment with several alternatives plays them in turn in the real game (never the same one twice in a row); the demo plays every alternative.</p><div id="demos"></div>
<script>
const SINGLE=${JSON.stringify(Object.fromEntries(Object.entries(single).map(([k, v]) => [k, { uri: v.uri, about: v.about }])))};
const DEMOS=${JSON.stringify(demos.map(({ id, name, about, rows, uri }) => ({ id, name, about, rows, uri })))};
let cur=null;function play(uri){if(cur){cur.pause();}cur=new Audio(uri);cur.play();}
for(const [box,names] of [['old',${JSON.stringify(OLD)}],['new',${JSON.stringify(NEW)}]])for(const n of names){const b=document.createElement('button');b.textContent=n;b.title=SINGLE[n].about;b.onclick=()=>play(SINGLE[n].uri);document.getElementById(box).appendChild(b);}
for(const d of DEMOS){const c=document.createElement('div');c.className='card';c.innerHTML='<b>'+d.name+'</b> <small>('+d.id+')</small><p>'+d.about+'</p><p><small>'+d.rows.map(r=>r.moment+': '+r.alternatives.join(' | ')).join(' · ')+'</small></p>';const b=document.createElement('button');b.textContent='▶ play demo';b.onclick=()=>play(d.uri);c.appendChild(b);document.getElementById('demos').appendChild(c);}
</script></body></html>`;
writeFileSync(resolve(out, 'index.html'), html);
console.log(JSON.stringify({ singles: Object.keys(single).length, demos: demos.map((d) => ({ id: d.id, peakDb: d.peakDb, clipped: d.clipped })), bytes: html.length, silent: checks.silent, clippedSingles: checks.clipped }));
process.exit(0);
