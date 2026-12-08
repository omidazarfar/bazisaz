// C final resource audit: does a tutorial card that is built and destroyed again and again keep memory?
//
//   npm run build && node scripts/benchmarks/c-memory-probe.mjs [--build <label>=<dist/index.html>]... [--out <file>]
//        [--counts 0,100,500,1000,5000] [--cases churn-render,...] [--soak <seconds>] [--idle <seconds>] [--snapshots]
//        [--soak-case cards|vfx]
//
// D (visual effects): the cases vfx-churn, vfx-scene-reload and vfx-teardown count EFFECTS started (`vfx.started`)
// instead of cards: the 20 library presets in turn, on the moving boxes, aimed at a hero that wears a ribbon
// (`streak`) and afterimages; `--soak-case vfx` soaks the same in real time (an effect every 100 ms). Builds without
// the effects system skip them.
//
// Every build gets the SAME work, through what all compared builds have (`tutorials.command`, `tap`, the scene
// loader, `destroy`): no case looks for a button one build lacks (the C2 bench's Continue/Skip case did, so its
// two builds did different work — 22 cards against 1). A case counts what was really built (`overlayBuilt`) and
// stops at the asked number of cards, so "500 cards" means 500 on every build.
//
// What it measures, at each checkpoint (garbage collected twice first):
// - JS heap (V8 used size after a forced collection). This is NOT GPU memory: WebGL buffers and textures live in the
//   GPU process and are not in this number. For them the renderer's own bookkeeping is counted (how many contexts,
//   renderables, buffers, textures it still holds), not bytes.
// - PixiJS 8.23 renderer hashes: live and emptied (null) entries of the graphics-context, graphics, text, GL buffer and
//   GL texture hashes; the GC's managed list; the text-texture table; the texture pool.
// - The engine's own ownership: cards built and destroyed, the tutorial layer's children.
// - Optionally (--snapshots): a heap snapshot at the first and last checkpoint, counted by constructor name, and the
//   retainer path of one surviving GraphicsContext / Text.
// Manual cases advance the game with the manual clock (accelerated: no wall-clock time passes for PixiJS's own
// resource GC, which runs on performance.now(), every 30 s, unloading what was unused for 60 s). The soak case runs
// the game in real time, rendering every frame, for --soak seconds of churn and --idle seconds without, so that GC
// does run; it reports frame times from the ticker.
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { startBuiltPages } from '../built-pages.mjs';
import { appendFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { launch, openPage, root } from '../lib.mjs';
import { loadEngine } from '../catalogue/build.mjs';
import { box, project } from './encounter-fixtures.mjs';

const probeSha256=createHash('sha256').update(readFileSync(fileURLToPath(import.meta.url))).digest('hex');
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const builds = [];
args.forEach((a, i) => {
  if (a !== '--build') return;
  const [label, path] = args[i + 1].includes('=') ? args[i + 1].split('=') : ['build', args[i + 1]];
  builds.push({ label, path: resolve(path), url: pathToFileURL(resolve(path)).href });
});
if (!builds.length) builds.push({ label: 'current', path: resolve(root, 'dist/index.html'), url: pathToFileURL(resolve(root, 'dist/index.html')).href });
const servers = [];
for (const b of builds) {
 b.sourceCommit = execFileSync('git',['-C',dirname(b.path),'rev-parse','HEAD'],{encoding:'utf8'}).trim();
 b.runtimeDiff = execFileSync('git',['-C',dirname(b.path),'diff','--name-only','HEAD','--','src'],{encoding:'utf8'}).trim();
 b.sha256 = createHash('sha256').update(readFileSync(b.path)).digest('hex');
 const server = await startBuiltPages({player:b.path, editor:resolve(root,'dist-editor/editor.html')});
 servers.push(server); b.url = server.player;
}
const counts = opt('--counts', '0,100,500,1000,5000').split(',').map(Number);
const out = opt('--out', null);
const progress = (record) => {
  console.log(JSON.stringify(record));
  if (out) appendFileSync(`${out}.progress.jsonl`, JSON.stringify(record) + '\n');
};
const soakSeconds = Number(opt('--soak', 0));
const idleSeconds = Number(opt('--idle', 0));
const snapshots = args.includes('--snapshots');
const dpr=Number(opt('--dpr',1));
assert.ok(dpr>0&&dpr<=2,'dpr must be >0 and <=2');
const assertReleased = args.includes('--assert-released');
const ALL = ['idle', 'persistent', 'churn-norender', 'churn-render', 'reading-practice', 'skip-replay', 'scene-reload', 'teardown', 'vfx-churn', 'vfx-scene-reload', 'vfx-teardown'];
const soakCase = opt('--soak-case', 'cards');
const wanted = opt('--cases', [...ALL,'vfx-slash','vfx-bursts','vfx-persistent','vfx-saturation','vfx-trails','vfx-afterimages'].join(',')).split(',');

// The game: a hero, 40 moving boxes, a HUD line; one lesson of two read-only steps (the same text every time, so
// text measurement and text textures are shared, as in a game) shown without stopping the world ("reading": "none"
// exists in no C-final project; it is the C-final behaviour, so both builds show the same card).
// A small canvas (360×640): the software GPU of headless Chromium draws it four times faster than 720×1280, and the
// question here is what is kept, not how fast it draws.
const movers = Array.from({ length: 40 }, (_, i) => box(`m${i}`, 20 + (i % 10) * 32, 60 + Math.floor(i / 10) * 70, 16, 16, { tags: ['m'], behaviors: [{ type: 'mover', vx: 60 + (i % 7) * 10, vy: 40, speedVariable:'', atEdge: 'wrap' }] }));
const hero = box('hero', 160, 500, 40, 40, { tags: ['hero'] });
const lesson = (extra = {}) => ({ id: 'm', reading: 'none', start: 'always', steps: [
  { id: 'a', text: 'Collect the sparks to open the door', why: 'The door needs six', target: { by: 'id', id: 'hero' }, gesture: 'tap' },
  { id: 'b', text: 'Watch out for drones', why: 'They take a life' },
], ...extra });
const game = (tutorials) => {
  const p = project('memory probe', { width: 360, height: 640, objects: [hero, ...movers, { ...box('hud', 24, 24, 0, 0), fixed: true, visual: { kind: 'text', text: 'Sparks 3/6', color: '#ffffff', size: 20, align: 'left', outline: '#000000' } }], rules: [], tutorials }, []);
  // Every case owns its definitions; focus-case edits must not mutate the no-effect or mixed fixtures.
  p.scenes[0].objects=structuredClone(p.scenes[0].objects);
  Object.assign(p.meta, { width: 360, height: 640 });
  p.app.appId = 'com.example.cmemory';
  return p;
};
// D: the hero moves (so its ribbon and afterimages are drawn) and the effects are the library presets in turn.
const PRESETS = ['hit', 'hitHeavy', 'hitCritical', 'defeat', 'damage', 'block', 'dash', 'blink', 'impact', 'ability', 'powerUp', 'reward', 'combo', 'warning', 'bigImpact', 'dust', 'slash', 'slashHeavy', 'shockwave', 'spark'];
const vfxGame = () => {
  const p = game([]);
  const h = p.scenes[0].objects.find((o) => o.id === 'hero');
  h.behaviors = [
    { type: 'mover', vx: 180, vy: 120, speedVariable:'', atEdge: 'wrap' },
    { type: 'streak', color: '#7fe7ff', endColor: '#2a6cff', width: 16, seconds: 0.25, when: 'moving' },
    { type: 'afterimage', every: 0.05, fade: 0.25, count: 5, color: '#7fe7ff', alpha: 0.4, when: 'moving' },
  ];
  return p;
};
// One effect from the library, on a box chosen in turn, aimed at the hero (in the page: window.__vfxN counts).
const PLAY_ONE = `const n = (window.__vfxN = (window.__vfxN ?? 0) + 1); const names = ${JSON.stringify(PRESETS)};
  g.doActions([{ type: 'vfx', effect: names[n % names.length], at: { by: 'id', id: 'm' + (n % 40) }, toward: { by: 'id', id: 'hero' } }], {});`;

// C2 only (the reading phase does not exist before it): a lesson read with the world stopped, then practised.
const readingLesson = { id: 'm', start: 'always', steps: [{ id: 'a', text: 'Collect the sparks to open the door', why: 'The door needs six', target: { by: 'id', id: 'hero' }, gesture: 'tap', when: { type: 'message', name: 'never' } }] };

// One "round" per case, run in the page; each returns after at least one new card was built (or one frame for the
// cases without cards). `render` draws the frame (WebGL) after the step.
const ROUND = {
  idle: 'step(); return 1;',
  persistent: 'step(); return 1;',
  // Ends the lesson by playing it (tap = next read step), then replays it: 2 cards per play.
  churn: "const t = g.tutorials; if (!t.active) { t.command('m', 'replay'); step(); step(); } else { g.tap(); step(); step(); } return 0;",
  'reading-practice': "const o = g.readOnboarding(); const tu = o?.tutorial; if (tu?.continueButton) { const b = tu.continueButton; g.tap(b.x + b.width / 2, b.y + b.height / 2); step(); step(); } else if (tu) { g.tutorials.command('m', 'skip'); step(); g.tutorials.command('m', 'replay'); step(); step(); } else { g.tutorials.command('m', 'replay'); step(); step(); } return 0;",
  'skip-replay': "const t = g.tutorials; if (t.active) { t.command('m', 'skip'); step(); } t.command('m', 'replay'); step(); step(); return 0;",
  // A scene loaded again (a restart, a level change): its lesson ("start": "always") shows again.
  'scene-reload': "g.loadScene(g.scene.id); step(); step(); return 0;",
  // D: an effect, then two frames (effects overlap: a heavy one lives up to a second).
  'vfx-churn': `${PLAY_ONE} step(); step(); return 0;`,
  // D: three effects, then the scene loaded again while they play (everything must go with the scene).
  'vfx-scene-reload': `{ ${PLAY_ONE} } { ${PLAY_ONE} } { ${PLAY_ONE} } step(); g.loadScene(g.scene.id); step(); return 0;`,
};
const CASES = {
  idle: { project: game([]), round: 'idle', unit: 'frames' },
  persistent: { project: game([lesson({ steps: [{ id: 'a', text: 'Collect the sparks to open the door', why: 'The door needs six', target: { by: 'id', id: 'hero' }, gesture: 'tap', when: { type: 'message', name: 'never' } }] })]), round: 'persistent', unit: 'frames' },
  'churn-norender': { project: game([lesson()]), round: 'churn', render: false },
  'churn-render': { project: game([lesson()]), round: 'churn', render: true },
  'reading-practice': { project: game([readingLesson]), round: 'reading-practice', render: true, needs: 'continueButton' },
  'skip-replay': { project: game([lesson()]), round: 'skip-replay', render: true },
  'scene-reload': { project: game([lesson()]), round: 'scene-reload', render: true },
  teardown: { project: game([lesson()]), round: 'churn', render: true, teardown: true },
  'vfx-churn': { project: vfxGame(), round: 'vfx-churn', render: true, unit: 'effects', needsVfx: true },
  'vfx-scene-reload': { project: vfxGame(), round: 'vfx-scene-reload', render: true, unit: 'effects', needsVfx: true },
  'vfx-teardown': { project: vfxGame(), round: 'vfx-churn', render: true, unit: 'effects', needsVfx: true, teardown: true },
};

// Focused matched workloads distinguish curves/particles, persistent drawing and continuous owner effects.
for (const [name, effect] of [['vfx-slash','slash'],['vfx-bursts','probeBurst'],['vfx-persistent','probeGlow'],['vfx-saturation','bigImpact']]) {
  const p=game([]);
  p.effects=[{id:'probeBurst',parts:[{kind:'sparks',count:64,life:.25,speed:180,spread:180,size:4,color:'#ffffff',shape:'dot'}]}, {id:'probeGlow',parts:[{kind:'glow',seconds:3,radius:30,color:'#7fe7ff',alpha:.4}]}];
  const play=PLAY_ONE.replace('names[n % names.length]', JSON.stringify(effect));
  ROUND[name]=`${play} step(); ${name==='vfx-saturation' ? '' : 'step();'} return 0;`;
  CASES[name]={project:p,round:name,render:true,unit:'effects',needsVfx:true};
}
for(const name of ['vfx-trails','vfx-afterimages']) {
 const p=vfxGame(), h=p.scenes[0].objects.find(o=>o.id==='hero');
 h.behaviors=h.behaviors.filter(b=>b.type==='mover'|| b.type===(name==='vfx-trails'?'streak':'afterimage'));
 CASES[name]={project:p,round:'idle',render:true,unit:'frames',needsVfx:true};
}

const heroTypes=name=>CASES[name].project.scenes[0].objects.find(o=>o.id==='hero').behaviors.map(b=>b.type);
assert.deepEqual(heroTypes('idle'),[],'no-effect fixture must stay free of VFX behaviors');
for(const type of ['streak','afterimage']) assert.ok(heroTypes('vfx-churn').includes(type),`mixed fixture lost ${type}`);
assert.ok(!heroTypes('vfx-trails').includes('afterimage'));
assert.ok(!heroTypes('vfx-afterimages').includes('streak'));

// In the page: what the renderer and the engine hold now.
const census = () => {
  const g = window.__game;
  const r = g?.app?.renderer;
  const hash = (h) => { if (!h) return null; let live = 0, emptied = 0; for (const k in h) (h[k] ? live++ : emptied++); return { live, emptied }; };
  const pool = (() => { try { const p = r && Object.values(r).find((v) => v?._texturePool); const tp = p?._texturePool; return tp ? Object.values(tp).reduce((s, a) => s + a.length, 0) : null; } catch { return null; } })();
  const st = g?.tutorials?.stats ?? {};
  return {
    requests: window.__vfxN ?? 0,
    renderer: r ? r.name ?? r.type : null,
    contexts: hash(r?.graphicsContext?._managedContexts?.items),
    graphics: hash(r?.renderPipes?.graphics?._managedGraphics?.items),
    texts: hash(r?.renderPipes?.text?._managedTexts?.items),
    glBuffers: hash(r?.buffer?._managedBuffers?.items),
    glTextures: hash(r?.texture?._managedTextures?.items),
    gcManaged: r?.gc?._managedResources?.length ?? null,
    textTextures: hash(r?.canvasText?._activeTextures),
    texturePool: pool,
    overlayBuilt: st.overlayBuilt ?? null,
    overlayDestroyed: st.overlayDestroyed ?? null,
    layerChildren: g?.tutorials?.view?.children?.length ?? null,
    vfx: g?.vfx?.read ? (({ effects, particles, shapes, ghosts, trails, pending, pools, started, released, dropped, warnings }) => ({ effects, particles, shapes, ghosts, trails, pending, pools, started, released, dropped, warnings }))(g.vfx.read()) : null,
  };
};

async function heapAfterGc(cdp) {
  await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('HeapProfiler.collectGarbage');
  return (await cdp.send('Runtime.getHeapUsage')).usedSize;
}

// A heap snapshot, counted by constructor name; with the retainer path of the first object of each `trace` name.
const NAMES = ['Game', 'VfxSystem', 'Graphics', 'GraphicsContext', 'Text', 'TextStyle', 'Texture', 'TextureSource', 'CanvasSource', 'Container', 'BatchableGraphics', 'BatchableText', 'GraphicsGpuData', 'GpuGraphicsContext', 'GraphicsContextRenderData', 'InstructionSet', 'Batch', 'Buffer', 'Geometry', 'Batcher', 'DefaultBatcher', 'BindGroup', 'Bounds', 'EventEmitter', 'Events'];
async function snapshot(cdp, trace = ['GraphicsContext', 'Text', 'Game', 'VfxSystem']) {
  const chunks = [];
  const onChunk = (e) => chunks.push(e.chunk);
  cdp.on('HeapProfiler.addHeapSnapshotChunk', onChunk);
  await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
  cdp.off('HeapProfiler.addHeapSnapshotChunk', onChunk);
  const snap = JSON.parse(chunks.join(''));
  const { node_fields: nf, edge_fields: ef, node_types: nt, edge_types: et } = snap.snapshot.meta;
  const N = nf.length, E = ef.length;
  const nodes = snap.nodes, edges = snap.edges, strings = snap.strings;
  const iType = nf.indexOf('type'), iName = nf.indexOf('name'), iSelf = nf.indexOf('self_size'), iEdges = nf.indexOf('edge_count');
  const eType = ef.indexOf('type'), eName = ef.indexOf('name_or_index'), eTo = ef.indexOf('to_node');
  const types = nt[0], etypes = et[0];
  const count = Object.fromEntries(NAMES.map((n) => [n, 0]));
  const all = new Map();
  const firstOf = {};
  let total = 0;
  const totalsByType={};
  const n = nodes.length / N;
  // Reverse edges, for retainer paths.
  const parent = new Int32Array(n).fill(-1), parentEdge = new Int32Array(n).fill(-1);
  const starts = new Int32Array(n);
  let e = 0;
  for (let i = 0; i < n; i++) {
    const base = i * N;
    starts[i] = e;
    total += nodes[base + iSelf];
    const t = types[nodes[base + iType]];
    const name = strings[nodes[base + iName]];
    const group=totalsByType[t]??(totalsByType[t]={n:0,bytes:0});group.n++;group.bytes+=nodes[base+iSelf];
    const canonical = name.replace(/^_/, '').replace(/(?:\$)?\d+$/, '');
    if (t === 'object' && canonical in count) count[canonical]++;
    if (['object','array','closure','string','code','hidden','native'].includes(t)) {
      const key = `${t}:${t === 'string' ? '(string)' : name}`;
      const v = all.get(key) ?? { n: 0, kb: 0 };
      v.n++; v.kb += nodes[base + iSelf] / 1024;
      all.set(key, v);
      if (firstOf[name] === undefined && t === 'object') firstOf[name] = i;
      if (firstOf[canonical] === undefined && t === 'object') firstOf[canonical] = i;
      if (firstOf[key] === undefined) firstOf[key] = i;
    }
    const ec = nodes[base + iEdges];
    for (let k = 0; k < ec; k++, e += E) {
      const et2 = etypes[edges[e + eType]];
      if (et2 === 'weak' || et2 === 'shortcut') continue;
      const to = edges[e + eTo] / N;
      // Parent selection is done below from the GC root.
    }
  }
  const queue = new Int32Array(n); let head=0, tail=1; queue[0]=0; parent[0]=0;
  while (head<tail) { const i=queue[head++]; let edge=starts[i]; const end=edge+nodes[i*N+iEdges]*E;
   for(;edge<end;edge+=E) { const t=etypes[edges[edge+eType]]; if(t==='weak') continue; const to=edges[edge+eTo]/N;
    if(parent[to]!==-1) continue; parent[to]=i;parentEdge[to]=edge;queue[tail++]=to;
   }
  }
  // Shortest root-reachable strong-edge path (including V8 internal/shortcut edges).
  const pathOf = (i) => {
    const path = [];
    for (let guard = 0; i > 0 && guard < 14; guard++) {
      const p = parent[i];
      if (p < 0) break;
      const ed = parentEdge[i];
      const edgeName = etypes[edges[ed + eType]] === 'element' || etypes[edges[ed + eType]] === 'hidden' ? `[${edges[ed + eName]}]` : strings[edges[ed + eName]];
      path.push(`${strings[nodes[p * N + iName]]}.${edgeName}`);
      i = p;
    }
    return path;
  };
  const retainers = Object.fromEntries(trace.filter((t) => firstOf[t] !== undefined).map((t) => [t, pathOf(firstOf[t])]));
  const byName = Object.fromEntries([...all].filter(([, v]) => v.n >= 20 || v.kb >= 16).map(([k, v]) => [k, { n: v.n, kb: Math.round(v.kb) }]));
  // The last-made object of a kind is a better sample of what accumulates than the first: kept for growers.
  const lastOf = {};
  for (let i = 0; i < n; i++) { const t = types[nodes[i * N + iType]]; const k = `${t}:${t === 'string' ? '(string)' : strings[nodes[i * N + iName]]}`; if (all.has(k)) lastOf[k] = i; }
  return { selfSizeTotalKB: Math.round(total / 1024), totalsByType, count, retainers, byName, pathOfLast: (k) => (lastOf[k] !== undefined ? pathOf(lastOf[k]) : null) };
}

async function runCase(browser, build, name, c) {
  const ctx = await browser.createBrowserContext();
  const { page, errors } = await openPage(ctx, build.url, { project: c.project, manual: true, freshStorage: true, viewport: { width: 360, height: 640, deviceScaleFactor:dpr } });
  await (await page.waitForFunction(() => Boolean(window.__game || document.querySelector('.load-error')), { timeout: 120000 })).dispose();
  const loadError = await page.evaluate(() => document.querySelector('.load-error')?.textContent ?? null);
  if (loadError) throw new Error(`${build.label} ${name}: ${loadError}`);
  const cdp = await page.createCDPSession();
  const has = await page.evaluate((needs) => {
    const g = window.__game;
    if (!needs) return true;
    for (let i = 0; i < 30; i++) g.stepManualFrame(1 / 60);
    return Boolean(g.readOnboarding?.()?.tutorial?.[needs]);
  }, c.needs ?? null);
  if (!has) { await ctx.close(); return { case: name, build: build.label, skipped: `this build has no ${c.needs}` }; }
  if (c.needsVfx && !(await page.evaluate(() => Boolean(window.__game.vfx?.read)))) { await ctx.close(); return { case: name, build: build.label, skipped: 'this build has no effects system (before D)' }; }
  // Warm-up: the first cards build caches (fonts, text measurement, shaders, pools); measured from after it.
  const drive = async (target) => {
    const batches=[]; const wallStart=Date.now(); let totalRounds=0, result;
    do {
      result = await page.evaluate(async ({ round, render, target, unit }) => {
        const g=window.__game, step=()=>{g.stepManualFrame(1/60);if(render)g.app.render();};
        const fn=new Function('g','step',round), times=[];
        const st=()=>unit==='frames'?g.manualSeconds*60:unit==='effects'?(window.__vfxN??0):g.tutorials.stats.overlayBuilt;
        while(st()<target && times.length<100) {
          const t0=performance.now();fn(g,step);times.push(performance.now()-t0);
          if(render && times.length%10===0) await new Promise(requestAnimationFrame);
        }
        times.sort((a,b)=>a-b);
        const q=p=>times.length?+times[Math.min(times.length-1,Math.floor(times.length*p))].toFixed(3):null;
        return {rounds:times.length,actual:st(),target,reached:st()>=target,roundMs:{p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)}};
      }, {round:ROUND[c.round],render:c.render,target,unit:c.unit??'cards'});
      assert.ok(result.rounds>0 || result.reached, `${name}: workload made no progress`);
      totalRounds+=result.rounds; batches.push(result);
      if(totalRounds%1000===0) progress({case:name,build:build.label,operation:'drive',actual:result.actual,target,rounds:totalRounds});
      assert.ok(totalRounds<200000 || result.reached, `${name}: workload guard exhausted at ${result.actual}`);
    } while(!result.reached);
    return {rounds:totalRounds,actual:result.actual,target,reached:result.reached,elapsedWallSeconds:(Date.now()-wallStart)/1000,batches};
  };
  const warm = c.unit === 'frames' ? 120 : c.unit === 'effects' ? 100 : 20;
  await drive(warm);
  const startAt = await page.evaluate((u) => (u === 'frames' ? window.__game.manualSeconds * 60 : u === 'effects' ? (window.__vfxN ?? 0) : window.__game.tutorials.stats.overlayBuilt), c.unit ?? 'cards');
  const heap0 = await heapAfterGc(cdp);
  const points = [];
  let snapFirst = null, snapLast = null;
  for (const k of counts) {
    const run = k > 0 ? await drive(startAt + k) : null;
    const heap = await heapAfterGc(cdp);
    points.push({ n: k, heapKB: +((heap - heap0) / 1024).toFixed(1), heapTotalMB: +(heap / 1048576).toFixed(2), census: await page.evaluate(census), run });
    progress({ case: name, build: build.label, checkpoint: k, ...points.at(-1) });
    if (snapshots && k === counts[0]) snapFirst = await snapshot(cdp);
  }
  if (snapshots) {
    snapLast = await snapshot(cdp);
    // What grew between the first and last checkpoint, biggest first, with who holds the newest one.
    const growers = Object.entries(snapLast.byName).map(([k, v]) => ({ kind: k, n: v.n - (snapFirst.byName[k]?.n ?? 0), kb: v.kb - (snapFirst.byName[k]?.kb ?? 0) })).filter((x) => x.n > 0).sort((a, b) => b.kb - a.kb).slice(0, 15);
    snapLast.growers = growers.map((g) => ({ ...g, heldBy: snapLast.pathOfLast(g.kind) }));
  }
  if (snapFirst) delete snapFirst.pathOfLast;
  if (snapLast) delete snapLast.pathOfLast;
  // Without drawing (the lab's manual clock), PixiJS 8.23 queues every changed object, once per frame, in
  // RenderGroup.childrenToUpdate, and only a render resets the queue. Destroyed cards stay in it too. A render walks
  // the queue and sets its index to 0 but leaves the walked entries in place (clearList nulls only the tail past the
  // index); the next render overwrites them and nulls the rest. So two frames drawn empty it.
  let afterOneRender = null;
  let afterTwoRenders = null;
  if (c.render === false) {
    await page.evaluate(() => window.__game.app.render());
    afterOneRender = { heapKB: +(((await heapAfterGc(cdp)) - heap0) / 1024).toFixed(1) };
    await page.evaluate(() => window.__game.app.render());
    afterTwoRenders = { heapKB: +(((await heapAfterGc(cdp)) - heap0) / 1024).toFixed(1) };
  }
  let afterRendererGc=null;
  if(c.round==='vfx-scene-reload') {
    await page.evaluate(()=>window.__game.app.renderer.gc.run());
    afterRendererGc={heapKB:+(((await heapAfterGc(cdp))-heap0)/1024).toFixed(1),census:await page.evaluate(census)};
    progress({case:name,build:build.label,operation:'renderer-gc',...afterRendererGc});
  }
  let teardown = null;
  let teardownReleased = null;
  if (c.teardown) {
    // The whole game destroyed (as the editor and the player page do): what is left of it.
    await page.evaluate(() => { window.__game.destroy(); window.__keptGame = window.__game; delete window.__game; });
    const heap = await heapAfterGc(cdp);
    teardown = { heapKB: +((heap - heap0) / 1024).toFixed(1), snapshot: await snapshot(cdp) };
    await page.evaluate(() => { delete window.__keptGame; });
    teardownReleased = { heapKB: +(((await heapAfterGc(cdp)) - heap0) / 1024).toFixed(1), snapshot: await snapshot(cdp) };
    progress({ case: name, build: build.label, heldGameTeardownKB: teardown.heapKB, releasedGameTeardownKB: teardownReleased.heapKB });
  }
  await ctx.close();
  if (errors.length) throw new Error(`${build.label} ${name}: ${errors.join('\n')}`);
  return { case: name, build: build.label, unit: c.unit ?? 'cards', warmUp: warm, points, afterOneRender, afterTwoRenders, snapFirst, snapLast, afterRendererGc, teardown, teardownReleased };
}

// Real time: the game's own ticker, a new card every 250 ms of wall clock for `soak` s, then `idle` s with no card.
async function soak(browser, build) {
  const ctx = await browser.createBrowserContext();
  const vfx = soakCase === 'vfx';
  const { page, errors } = await openPage(ctx, build.url, { project: vfx ? vfxGame() : CASES['churn-render'].project, freshStorage: true, viewport: { width: 360, height: 640, deviceScaleFactor:dpr } });
  await (await page.waitForFunction(() => Boolean(window.__game))).dispose();
  const cdp = await page.createCDPSession();
  if (vfx) await page.evaluate((play) => {
    const g = window.__game;
    window.__frames = [];
    g.app.ticker.add((t) => window.__frames.push(t.deltaMS));
    const fn = new Function('g', play);
    window.__churn = setInterval(() => fn(g), 100);
  }, PLAY_ONE);
  else await page.evaluate(() => {
    const g = window.__game;
    window.__frames = [];
    g.app.ticker.add((t) => window.__frames.push(t.deltaMS));
    window.__churn = setInterval(() => {
      const t = g.tutorials;
      if (!t.active) t.command('m', 'replay'); else g.tap();
    }, 250);
  });
  const snapshotAtStart = snapshots ? await snapshot(cdp) : null;
  if(assertReleased) {
    assert.equal(snapshotAtStart?.count.Game,1,'Teardown assertion needs readable constructor names: use a vite --minify false build');
    assert.equal(snapshotAtStart?.count.VfxSystem,1,'VFX constructor must be visible before testing its release');
  }
  const heap0 = await heapAfterGc(cdp);
  const requestsAtStart = await page.evaluate(() => window.__vfxN ?? 0);
  const samples = [];
  const t0 = Date.now();
  const sample = async (phase) => {
    const frames = await page.evaluate(() => { const f = window.__frames; window.__frames = []; return f; });
    frames.sort((a, b) => a - b);
    const q = (p) => (frames.length ? +frames[Math.min(frames.length - 1, Math.floor(frames.length * p))].toFixed(2) : null);
    const heap = await heapAfterGc(cdp);
    samples.push({ phase, seconds: Math.round((Date.now() - t0) / 1000), heapKB: +((heap - heap0) / 1024).toFixed(1), frames: frames.length, frameMs: { p50: q(0.5), p95: q(0.95), p99: q(0.99), max: q(1) }, census: await page.evaluate(census) });
    const last = samples.at(-1);
    if (vfx && phase === 'idle') {
      const reading = last.census.vfx;
      for (const key of ['effects', 'particles', 'shapes', 'ghosts', 'trails', 'pending']) assert.equal(reading[key], 0, `true idle ${key}`);
      assert.equal(reading.warnings?.active ?? 0, 0, 'true idle warnings');
    }
    progress({ case: 'soak', build: build.label, ...last });
  };
  const every = 10;
  while (Date.now() - t0 < soakSeconds * 1000) { await new Promise((r) => setTimeout(r, every * 1000)); await sample('churn'); }
  await page.evaluate((vfx) => {
    clearInterval(window.__churn);
    const g = window.__game;
    if (!vfx) g.tutorials.command('m', 'skip');
    else for (const e of g.entities) {
      e.def = { ...e.def, behaviors: e.def.behaviors.filter((b) => b.type !== 'streak' && b.type !== 'afterimage') };
    }
  }, vfx);
  const completedChurnSeconds = (Date.now() - t0) / 1000;
  const t1 = Date.now();
  while (Date.now() - t1 < idleSeconds * 1000) { await new Promise((r) => setTimeout(r, every * 1000)); await sample('idle'); }
  const completedIdleSeconds = (Date.now() - t1) / 1000;
  const actualRequests = await page.evaluate(() => window.__vfxN ?? 0);
  const last = snapshots ? await snapshot(cdp) : null;
  if(snapshotAtStart && last) {
    last.growers=Object.entries(last.byName).map(([k,v])=>({kind:k,n:v.n-(snapshotAtStart.byName[k]?.n??0),kb:v.kb-(snapshotAtStart.byName[k]?.kb??0)})).filter(x=>x.kb>0).sort((a,b)=>b.kb-a.kb).slice(0,20).map(g=>({...g,heldBy:last.pathOfLast(g.kind)}));
    delete snapshotAtStart.pathOfLast;delete last.pathOfLast;
  }
  await page.evaluate(() => { window.__game.destroy(); delete window.__game; });
  const heap = await heapAfterGc(cdp);
  const afterTeardownSnapshot = snapshots ? await snapshot(cdp) : null;
  if(assertReleased) {
    assert.ok(afterTeardownSnapshot, '--assert-released requires --snapshots');
    for(const kind of ['Game','VfxSystem','Graphics','GraphicsContext','Text']) assert.equal(afterTeardownSnapshot.count[kind],0,`soak teardown retained ${kind}`);
  }
  await ctx.close();
  if (errors.length) throw new Error(`${build.label} soak: ${errors.join('\n')}`);
  return { case: vfx ? 'vfx soak (real time, rendered)' : 'soak (real time, rendered)', build: build.label, soakSeconds, idleSeconds, completedChurnSeconds, completedIdleSeconds, actualRequests, measuredRequests: actualRequests - requestsAtStart, ...(vfx ? { effectEveryMs: 100 } : { cardEveryMs: 250 }), samples, snapshotAtStart, snapshotAtEnd: last, afterTeardownSnapshot, afterTeardownKB: +((heap - heap0) / 1024).toFixed(1) };
}

const validator=await loadEngine();
try { for(const name of wanted.filter(w=>CASES[w])) assert.deepEqual(validator.validate.validateProject(CASES[name].project,{strict:true}),[],`invalid benchmark fixture ${name}`);
 if(soakSeconds) assert.deepEqual(validator.validate.validateProject(soakCase==='vfx'?vfxGame():CASES['churn-render'].project,{strict:true}),[],'invalid soak fixture');
} finally { await validator.close(); }
const browser = await launch();
const results = [];
try {
  for (const name of wanted.filter((w) => CASES[w])) {
    for (const build of builds) {
      const r = await runCase(browser, build, name, CASES[name]);
      results.push(r);
      if(out) writeFileSync(out, JSON.stringify({partial:true,probeSha256,dpr,counts,builds,results},null,2)+'\n');
      const last = r.points?.at(-1);
      console.log(JSON.stringify({ case: name, build: build.label, skipped: r.skipped, heapKB: r.points?.map((p) => p.heapKB), contexts: last?.census.contexts, built: last?.census.overlayBuilt, vfx: last?.census.vfx && { started: last.census.vfx.started, live: last.census.vfx.effects, pools: last.census.vfx.pools }, afterOneRenderKB: r.afterOneRender?.heapKB, afterTwoRendersKB: r.afterTwoRenders?.heapKB, teardownKB: r.teardown?.heapKB }));
    }
  }
  if (soakSeconds) for (const build of builds) {
    const r = await soak(browser, build);
    results.push(r);
      if(out) writeFileSync(out, JSON.stringify({partial:true,probeSha256,dpr,counts,builds,results},null,2)+'\n');
    console.log(JSON.stringify({ case: r.case, build: build.label, heapKB: r.samples.map((s) => s.heapKB), contexts: r.samples.map((s) => s.census.contexts?.live), effects: r.samples.map((s) => s.census.vfx?.started), afterTeardownKB: r.afterTeardownKB }));
  }
} finally {
  await browser.close();
  await Promise.all(servers.map(s=>s.close()));
}
if (out) writeFileSync(out, JSON.stringify({ machine: 'headless Chromium, this container (not a phone; JS heap only, not GPU memory)', pixi: '8.23.0', probeSha256, dpr, counts, builds, results }, null, 2) + '\n');
