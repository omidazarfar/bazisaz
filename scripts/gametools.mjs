// What the agents' tools do with a game, shared by the command line (scripts/game.mjs) and the MCP server
// (server/mcp.mjs): the built editor's agent calls (src/editor/agentApi.ts), a genre game made as the editor makes
// it, a headless play that says what happened, and pictures of scenes. One engine: the built player and editor,
// in headless Chrome. Nothing here reads or writes a file other than the built pages.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { startBuiltPages } from './built-pages.mjs';
import { launch, openPage, root, sleep } from './browser.mjs';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { PlaytestLab, sha256 } from './playtest.mjs';
import { playerIdentity, replayRecording } from './recording.mjs';
import { exploreGame } from './exploration.mjs';
import { qualityFromLab, compareQualitySnapshots, summarizeQualityDesign, summarizeQualityStatic, compareQualityWindow, renderedQualityFindings } from './quality-evidence.mjs';
import {randomUUID} from 'node:crypto';
import { validateExploration } from './exploration-contract.mjs';

export const GENRES = ['platform', 'adventure', 'shooter', 'puzzle', 'physics', 'rescue', 'tower', 'bricks', 'runner', 'hopper'];
export const PLAYER = resolve(root, 'dist/index.html');
export const EDITOR = resolve(root, 'dist-editor/editor.html');
export const isBuilt = () => existsSync(PLAYER) && existsSync(EDITOR);
export const NOT_BUILT = 'The player or editor is not built yet: run `npm run build` in the engine folder first.';

/** The smallest game that runs: one empty scene with gravity, a score, and its sizes. Objects and rules are the agent's. */
export function blankGame(name) {
  return {
    formatVersion: 3,
    lists: [],
    meta: { name, orientation: 'portrait', width: 720, height: 1280, background: '#8fd3f4', fontFamily: 'Fredoka', transition: 'fade', feedback: 'responsive', audio: { music: 60, effects: 100, ui: 80, duck: true, vary: 8, crossfade: 0.8 } },
    app: { appId: `com.example.${name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'game'}`, versionCode: 1, versionName: '1.0', icon: null },
    ads: { enabled: false, testMode: true, banner: false, appId: '', bannerId: '', interstitialId: '', rewardedId: '' },
    sound: true,
    assets: {},
    variables: [{ name: 'score', initial: 0, saved: false }],
    scenes: [{ id: 'level-1', name: 'Level 1', width: 720, height: 1280, background: null, music: 'music:happy', gravity: 2400, sky: 'day', objects: [], prefabs: [], rules: [] }],
    startScene: 'level-1',
  };
}

export const sceneOf = (project, which) => project.scenes.find((s) => s.id === which || s.name === which);

/**
 * Waits until the game's clock has passed `seconds`, tapping through the words a character says (unless `talk` is
 * false: then a speech box stays, to be seen in the picture). Stops early when the clock stands still for two
 * seconds, as it does while the game is paused (a screen over it with `pause`, the pause menu): says "paused" then.
 */
async function settle(page, seconds, { talk = true } = {}) {
  let last = -1;
  let stillSince = Date.now();
  for (let i = 0; i < 400; i++) {
    const [talking, time] = await page.evaluate((talk) => {
      const g = window.__game;
      if (talk && g.dialogue) g.tap();
      return [Boolean(g.dialogue), g.getState().time];
    }, talk);
    if ((!talking || !talk) && time >= seconds) return 'ok';
    if (time !== last) {
      last = time;
      stillSince = Date.now();
    } else if (Date.now() - stillSince > 2000) return talking ? 'talking' : 'paused';
    await sleep(150);
  }
  return 'slow';
}

/** Opens the player with a game; `refused` is the player's own reason when the game does not start. */
async function startPlayer(browser, url, project, viewport, fill = false) {
  const { page, errors } = await openPage(browser, url, { project, fill, freshStorage: true, networkDiagnostics: true, viewport: { ...viewport, deviceScaleFactor: 1 } });
  try {
    const started = await page.waitForFunction(() => window.__game || document.querySelector('.load-error'), { timeout: 240000 }).then(() => true, () => false);
    const refused = await page.evaluate(() => document.querySelector('.load-error')?.textContent ?? null);
    return { page, errors, ok: started && !refused, refused: refused ?? (started ? null : `it did not start within 4 minutes at ${url} (the computer may be very busy: call again; if it happens again, the game may be too big or stuck at its start)`) };
  } catch (error) {
    await page.close().catch(() => {});
    throw new Error(`Player readiness failed at ${url}: ${error.message}`, { cause: error });
  }
}

/**
 * Headless Chrome with the built editor open, started at the first call and kept for the next ones (the MCP
 * server keeps one for its whole life; the command line one per command). `close()` ends it.
 */
export class Engine {
  #browser = null;
  #cleanupPending = false;
  #editor = null;
  #pages = null;
  #lab = new PlaytestLab(async (project, settings = { layout: 'design', adaptiveGraphics: false }) => {
    const browser = await this.#start();
    const portrait = project.meta.height >= project.meta.width;
    // design: the game's own shape, as the tests see it. phone-*: a typical phone, filled edge to edge as an export shows it.
    const viewport = settings.layout === 'phone-landscape' ? { width: 844, height: 390 }
      : settings.layout === 'phone-portrait' ? { width: 390, height: 844 }
        : portrait ? { width: 360, height: Math.round(360 * project.meta.height / project.meta.width) } : { width: Math.round(360 * project.meta.width / project.meta.height), height: 360 };
    // Pictures at 2x or 3x for a close look at small pixel art: the same layout, drawn and captured at more pixels.
    viewport.deviceScaleFactor = settings.pictureScale ?? 1;
    const context = await browser.createBrowserContext();
    try {
      const played = await openPage(context, this.#pages.player, { project, viewport, fill: settings.layout !== 'design', adaptiveGraphics: settings.adaptiveGraphics, freshStorage: true, manual: true, watermark: false, networkDiagnostics: true, playOptions: { seed: settings.seed, deterministic: settings.deterministic, ...(settings.reducedMotion === undefined ? {} : { reducedMotion: settings.reducedMotion }), ...(settings.values ? { startValues: settings.values } : {}) } });
      await played.page.waitForFunction(() => window.__game || document.querySelector('.load-error'), { timeout: 240000 });
      const error = await played.page.evaluate(() => document.querySelector('.load-error')?.textContent);
      if (error) throw new Error(error);
      await played.page.evaluate(() => document.fonts.ready);
      return { ...played, dispose: () => context.close() };
    } catch (error) { try { await context.close(); } catch { this.#cleanupPending = true; error.contextCleanupFailed = true; } throw error; }
  }, async () => {
    let gitHead = null;
    try { gitHead = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(); } catch { /* release without Git */ }
    const player = await readFile(PLAYER);
    return { gitHead, playerSha256: sha256(player), playerCyrb53: playerIdentity(player.toString('utf8')), editorSha256: sha256(await readFile(EDITOR)) };
  });

  /** Shared persistent lab used by MCP and the JSON-lines CLI. Project edits never change an active snapshot. */
  async startPlaytest(project, options = {}) {
    PlaytestLab.options(options);
    const checked = await this.agent('check', project);
    if (checked.error || checked.problems?.length) throw new Error(checked.error ?? checked.problems.join('\n'));
    return this.#lab.start(project, options);
  }

  #replaying = false;
  /**
   * M3.C: a fresh player for replaying one recording (own browser context, fresh storage plus the recorded saved
   * values, the recorded seed and screen). One replay at a time; `run(openPlayer, playerHash)` does the work.
   */
  async replay(run) {
    if (this.#replaying) throw new Error('One replay at a time: wait for the current one.');
    this.#replaying = true;
    try {
      const browser = await this.#start();
      const playerHash = playerIdentity(await readFile(PLAYER, 'utf8'));
      const openPlayer = async ({ project, viewport, fill, storage, playOptions }) => {
        const context = await browser.createBrowserContext();
        try {
          const played = await openPage(context, this.#pages.player, { project, viewport: { ...viewport, deviceScaleFactor: 1 }, fill, storage, playOptions, freshStorage: true, manual: true, watermark: false, networkDiagnostics: true });
          await played.page.waitForFunction(() => window.__game || document.querySelector('.load-error'), { timeout: 240000 });
          const error = await played.page.evaluate(() => document.querySelector('.load-error')?.textContent);
          if (error) throw new Error(error);
          return { ...played, dispose: () => context.close() };
        } catch (error) { try { await context.close(); } catch { error.contextCleanupFailed = true; } throw error; }
      };
      return await run(openPlayer, playerHash);
    } finally {
      this.#replaying = false;
    }
  }

  #lastQualityReplay = null;
  /** Official replay only; retain bounded result metadata, never recording contents or notes. */
  async replayOfficial(recording, project, mode='exact') {
    this.#lastQualityReplay = null;
    const result=await this.replay((openPlayer,playerHash)=>replayRecording({recording,project,playerHash,openPlayer,mode}));
    const c=result.coverage;
    this.#lastQualityReplay={status:result.status,claim:result.claim??null,mode,identity:result.identity??null,coverage:c?{fullAttempted:c.fullAttempted,reachedEnd:c.reachedEnd,reachedFrame:c.reachedFrame,checkpoints:c.checkpoints?{expected:c.checkpoints.expected,compared:c.checkpoints.compared,matched:c.checkpoints.matched}:null,finalHash:c.finalHash?{compared:c.finalHash.compared,match:c.finalHash.match}:null,inputs:c.inputs?{dispatched:c.inputs.dispatched,expected:c.inputs.expected}:null}:null};
    return result;
  }

  #explorationAbort = null;
  #lastExploration = null;
  /** Model-free exploration uses the same isolated official player opener as replay. */
  async explore(project, config, options = {}) {
    const request = validateExploration(config);
    if (!request.ok) { this.#lastExploration={summary:request,artifacts:{}}; return request; }
    if (this.#explorationAbort) throw new Error('One exploration at a time.');
    if (this.#lab.active) throw new Error('Close the active Playtest Lab before exploration.');
    const controller = new AbortController(); this.#explorationAbort = controller;
    try {
      const checked = await this.agent('check', project);
      if (checked.error || checked.problems?.length) throw new Error(checked.error ?? checked.problems.join('\n'));
      // Validation's headless editor has a live renderer. Release it before sequential exploration players.
      if (this.#editor) { await this.#editor.page.close(); this.#editor = null; }
      const result = await this.replay((openPlayer, playerHash) => exploreGame({project,config,openPlayer,playerHash,signal:controller.signal,...options}));
      // A failed context disposal forbids more candidates and escalates to the owned browser teardown.
      if(result.summary.work?.cleanupErrors) {
        try { await this.close(); result.summary.work.browserCleanup = 'completed'; }
        catch (error) { result.summary.work.browserCleanup = 'failed'; result.summary.work.browserCleanupReason = String(error.message ?? error).slice(0,200); }
      }
      this.#lastExploration = result;
      return result.summary;
    } finally { this.#explorationAbort = null; }
  }
  inspectExploration(section = 'summary') {
    if (section === 'cancel') { this.#explorationAbort?.abort(); return {cancelRequested:Boolean(this.#explorationAbort)}; }
    if (!this.#lastExploration) throw new Error('No retained exploration. Run explore_game first; only the latest bounded result is kept.');
    if (section === 'summary') return this.#lastExploration.summary;
    if (!['config','runs','witness','failure','suspectedFailure','minimized','regression','softlock','findings','episodes'].includes(section)) throw new Error('Unknown exploration section.');
    return this.#lastExploration.artifacts[section] ?? null;
  }

  #qualitySnapshots = new Map();
  compareQuality(args={}) {
    if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!['before','after','session','mode'].includes(k)))throw new Error('quality comparison accepts only retained review IDs');
    const {before,after}=args;
    if(typeof before!=='string'||typeof after!=='string'||before.length>64||after.length>64)throw new Error('quality comparison requires two retained review IDs');
    if(args.mode!==undefined&&!['geometry','window'].includes(args.mode))throw new Error('comparison mode must be geometry or window');
    if(args.mode==='window') {
      const a=this.#qualitySnapshots.get(before)?.review,b=this.#qualitySnapshots.get(after)?.review;
      let inputs={available:false};
      if(a&&b&&a.source.session===b.source.session)try{inputs=this.#lab.qualityWindowInputs({session:a.source.session,run:a.source.run,fromFrame:a.source.frame,toFrame:b.source.frame});}catch{}
      return compareQualityWindow(a,b,inputs);
    }
    return compareQualitySnapshots(this.#qualitySnapshots.get(before),this.#qualitySnapshots.get(after));
  }
  inspectQuality(args={}) {
    if(!args || typeof args!=='object' || Array.isArray(args) || Object.keys(args).some(k=>!['reviewId','findingId','session'].includes(k)) ||
       typeof args.reviewId!=='string' || args.reviewId.length>64 || typeof args.findingId!=='string' || args.findingId.length>64)
      throw new Error('quality inspection requires a retained reviewId and findingId');
    const snapshot=this.#qualitySnapshots.get(args.reviewId);
    if(!snapshot)return {status:'unavailable',reason:'Review is absent or expired; at most four are retained.'};
    const finding=snapshot.review.findings.find(f=>f.id===args.findingId);
    return finding?{status:'found',finding:structuredClone(finding)}:{status:'unavailable',reason:'Finding is absent from this retained review.'};
  }
  async playtest(operation, args) {
    if(operation==='qualityCompare')return this.compareQuality(args);
    if(operation==='qualityInspect')return this.inspectQuality(args);
    if (operation === 'quality') {
      if (!args || Object.keys(args).some(k => !['session','mode','targets','includeExploration','includeReplay','includeSignals','includeDesign','includeStatic','includePixels','includeAttribution','comparison','comparisonField'].includes(k)) || (args.mode!==undefined&&!['state','screenshot'].includes(args.mode))) throw new Error('quality requires an active Lab session, mode state or screenshot, and up to 8 target ids');
      if(args.comparison!==undefined&&typeof args.comparison!=='boolean')throw new Error('comparison must be boolean');
      if(args.comparisonField!==undefined&&!['x','color'].includes(args.comparisonField))throw new Error('comparisonField must be x or color');
      if(args.includeSignals!==undefined&&typeof args.includeSignals!=='boolean')throw new Error('includeSignals must be boolean');
      if(args.includeDesign!==undefined&&typeof args.includeDesign!=='boolean')throw new Error('includeDesign must be boolean');
      if(args.includeStatic!==undefined&&typeof args.includeStatic!=='boolean')throw new Error('includeStatic must be boolean');
      if(args.includePixels!==undefined&&typeof args.includePixels!=='boolean')throw new Error('includePixels must be boolean');
      if(args.includePixels&&args.mode!=='screenshot')throw new Error('includePixels requires mode screenshot');
      if(args.includeAttribution!==undefined&&typeof args.includeAttribution!=='boolean')throw new Error('includeAttribution must be boolean');
      if(args.includeAttribution&&(!args.targets?.length||args.targets.length>2))throw new Error('Attribution requires one or two targets');
      if(args.includeReplay!==undefined&&typeof args.includeReplay!=='boolean')throw new Error('includeReplay must be boolean');
      if(args.includeExploration!==undefined&&typeof args.includeExploration!=='boolean')throw new Error('includeExploration must be boolean');
      if(args.targets!==undefined&&(!Array.isArray(args.targets)||args.targets.length>8||args.targets.some(x=>typeof x!=='string'||x.length>120)))throw new Error('quality targets must be at most 8 short object ids');
      const { observation, png } = await this.#lab.observe({session: args.session, mode:args.mode==='screenshot'?'screenshot':args.targets?.length?'state':'summary', diagnostics:args.includeSignals?['quality','input','gameplay','feedback']:['quality'],...(args.targets?.length?{entityIds:args.targets,fields:['visible','screenBox','spawned'],limit:16}:{})});
      const identity=this.#lab.identity({session:args.session});
      const review=qualityFromLab(observation,identity.playerSha256,png??null,args.targets??[],args.includeExploration?this.#lastExploration?.summary??null:null,identity.playerCyrb53,args.includeExploration===true,args.includeReplay?this.#lastQualityReplay:null,args.includeReplay===true,args.includeSignals===true);
      if (args.includePixels) {
        review.renderedSample = await this.#lab.qualityPixelSummary({session:args.session,png,image:observation.image,regions:review.selectedTargets.filter(t=>t.visible&&t.screenBox).map(t=>({target:t.definition,instance:t.instance,...t.screenBox})),view:review.source.view});
        review.coverage.visual = review.renderedSample.status === 'sampled' ? 'sampled-not-perceptually-reviewed' : 'captured-unreviewed';
      }
      if (args.includeStatic) {
        const project=this.#lab.qualityDesignProject({session:args.session});
        review.staticDiagnostics=project?summarizeQualityStatic(await this.agent('diagnose',project,{limit:8})):{status:'unavailable',reason:'Project exceeds the 2 MiB static review bound.'};
        review.coverage.staticDiagnostics=review.staticDiagnostics.status;
      } else review.coverage.staticDiagnostics='not-evaluated';
      if (args.includeDesign) {
        const project = this.#lab.qualityDesignProject({session:args.session});
        if (!project) review.design = {status:'unavailable',reason:'Project exceeds the 2 MiB design-review bound.'};
        else {
          const design = await this.agent('designReview', project);
          review.design = summarizeQualityDesign(design);
        }
        review.coverage.design = review.design.status;
      } else review.coverage.design = 'not-evaluated';
      if(args.includeAttribution){review.attribution=await this.#lab.qualityAttribution({session:args.session,targets:args.targets,frame:observation.frame,run:observation.run});const visual=renderedQualityFindings(review);review.findings.push(...visual);if(review.findings.length>12){review.findings=review.findings.slice(0,12);review.coverage.truncated=true;}}
      const id=randomUUID();review.reviewId=id;
      const context=args.comparison?(args.targets?.length===1?this.#lab.qualityComparisonContext({session:args.session,target:args.targets[0],scene:observation.scene,field:args.comparisonField,frame:observation.frame,run:observation.run}):{available:false,reason:'Select exactly one declared object target.'}):null;
      if(args.comparison)review.comparison={id,available:context.available,reason:context.reason??null};
      this.#qualitySnapshots.set(id,{review:structuredClone(review),context});
      while(this.#qualitySnapshots.size>4)this.#qualitySnapshots.delete(this.#qualitySnapshots.keys().next().value);
      return png?{review,png}:review;
    }
    const methods = { advance: 'advance', observe: 'observe', control: 'control', restart: 'restart', recording: 'recording', close: 'close', cancel: 'close' };
    if (!Object.hasOwn(methods, operation)) throw new Error('Unknown playtest operation.');
    return this.#lab[methods[operation]]({ ...args, ...(operation === 'cancel' ? { cancel: true } : {}) });
  }

  async #start() {
    if (this.#cleanupPending) throw new Error('Browser ownership unresolved after failed shutdown; retry close before starting another browser.');
    if (!isBuilt()) throw new Error(NOT_BUILT);
    if (!this.#browser || !this.#browser.connected) {
      this.#pages ??= await startBuiltPages({ editor: EDITOR, player: PLAYER });
      this.#editor = null;
      try {
        this.#browser = await launch();
      } catch (error) {
        const pages = this.#pages;
        this.#pages = null;
        this.#browser = null;
        await pages.close().catch(() => {});
        throw error;
      }
    }
    return this.#browser;
  }

  async #openEditor() {
    const browser = await this.#start();
    const url = this.#pages.editor;
    const { page, errors, requests } = await openPage(browser, url, { standaloneEditor: true, networkDiagnostics: true, viewport: { width: 1440, height: 900 } });
    try {
      await page.waitForFunction(() => window.__game && window.__editor?.agent?.check, { timeout: 240000 });
      return { page, errors, requests };
    } catch (error) {
      await page.close().catch(() => {});
      throw new Error(`Editor readiness failed at ${url}: ${error.message}`, { cause: error });
    }
  }

  /** Verify both built pages and real engine readiness using only a blank project in memory. */
  async preflight() {
    const browser = await this.#start();
    const { editor, player, transport } = this.#pages;
    const project = blankGame('Preflight');
    const probe = async (url, job) => {
      try {
        await job();
        return { url, ok: true };
      } catch (error) {
        return { url, ok: false, error: String(error?.message ?? error) };
      }
    };
    const editorResult = await probe(editor, async () => {
      const { page, errors, requests } = await this.#openEditor();
      try {
        // React effects must not contact the live server from this standalone HTTP editor. openPage records every
        // request from before navigation, so start-up requests are seen too (a listener added now would miss them).
        const validation = await page.evaluate(async (p) => window.__editor.agent.check(p), project);
        if (!Array.isArray(validation?.problems)) throw new Error('Editor check did not return a problems array.');
        if (validation.problems.length) throw new Error(validation.problems.join(' | '));
        // Let startup effects run before declaring the editor ready.
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const api = transport === 'http' ? requests.filter((r) => r.url.startsWith(new URL('/api/', editor).href)) : [];
        if (api.length) throw new Error(`Standalone editor unexpectedly contacted the live API: ${api.map((r) => `${r.method} ${r.url}`).join(' | ')}`);
        if (errors.length) throw new Error(errors.join(' | '));
      } finally {
        await page.close().catch(() => {});
      }
    });
    const playerResult = await probe(player, async () => {
      const played = await startPlayer(browser, player, project, { width: 360, height: 640 });
      try {
        if (!played.ok) throw new Error(played.refused);
        await played.page.evaluate((scene) => {
          const g = window.__game;
          if (!document.querySelector('canvas')) throw new Error('Player canvas is missing.');
          g.app.ticker.stop();
          g.advance(1 / 60);
          if (g.getState().scene !== scene) throw new Error('Player did not start the expected scene.');
        }, project.startScene);
        if (played.errors.length) throw new Error(played.errors.join(' | '));
      } finally {
        await played.page.close().catch(() => {});
      }
    });
    return { transport, editor: editorResult, player: playerResult };
  }

  /** The editor, headless, with nothing open: for its checks and its agent calls. */
  async editor() {
    if (!this.#editor || this.#editor.page.isClosed() || !this.#browser?.connected) this.#editor = await this.#openEditor();
    return this.#editor.page;
  }

  /** One of the editor's agent calls (src/editor/agentApi.ts); one that throws (an unknown id) gives `{ error }`. */
  async agent(name, ...input) {
    const page = await this.editor();
    return page.evaluate(async ({ name, input }) => {
      try {
        return await window.__editor.agent[name](...input);
      } catch (error) {
        return { error: String(error?.message ?? error), ...(typeof error?.code==='string'&&error.code.startsWith('asset.')?{errors:[{code:error.code,path:error.path,message:String(error.message),suggestion:error.suggestion}]}:{}) };
      }
    }, { name, input });
  }

  /** A finished game of a genre, made by the editor's own genre helper in a fresh editor. */
  async genre(kind) {
    if (!GENRES.includes(kind)) throw new Error(`No such genre "${kind}". The genres are: ${GENRES.join(', ')} (or "blank").`);
    const { page } = await this.#openEditor();
    try {
      const click = (t) => page.evaluate((t) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === t || b.textContent.includes(t))?.click(), t);
      await click('بازی جدید');
      await sleep(150);
      await click('بله، بازی خالی');
      await sleep(300);
      await page.click('[data-library="objects"]');
      await page.click('[data-library-tab="genre"]');
      await page.click(`[data-genre="${kind}"]`);
      await page.waitForFunction(() => !document.querySelector('.modal'), { timeout: 240000 });
      return await page.evaluate(() => window.__editor.getState().project);
    } finally {
      await page.close();
    }
  }

  /**
   * Plays a game without a screen, sixty steps a second on the game's own clock (the same result however slow the
   * computer is), and says what happened: `{ refused }` if it does not start, else `{ log, end, errors }`.
   * plan: { seconds, scene?, hold: key codes held all along, tap: [x, y] | null, tapEvery: seconds (0: none) }.
   */
  // The ready-made player (autoplay.mjs, guide autoplay) and the puzzle solver (solve.mjs, guide solve), on this
  // engine's browser: the same reports as `game.mjs autoplay` and `game.mjs solve`.
  async autoplay(project, plan) {
    const { autoplay } = await import('./autoplay.mjs');
    return autoplay(project, plan, { browser: await this.#start() });
  }

  async route(project, plan) {
    const { route } = await import('./route.mjs');
    return route(project, plan, { browser: await this.#start() });
  }

  async solve(project, plan) {
    const { solve } = await import('./solve.mjs');
    return solve(project, plan, { browser: await this.#start() });
  }

  async run(project, plan) {
    const browser = await this.#start();
    const scene = plan.scene ? sceneOf(project, plan.scene) : null;
    const played = await startPlayer(browser, this.#pages.player, scene ? { ...project, startScene: scene.id } : project, { width: 360, height: 640 });
    try {
      if (!played.ok) return { refused: played.refused };
      const report = await played.page.evaluate((plan) => {
        const g = window.__game;
        g.app.ticker.stop();
        const sceneName = (id) => g.project.scenes.find((s) => s.id === id)?.name ?? id;
        const key = (code, down) => document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
        const log = [];
        let last = g.getState();
        log.push(`0.0 s  starts in "${sceneName(last.scene)}"  ${JSON.stringify(last.variables)}`);
        for (const k of plan.hold) key(k, true);
        let nextTap = plan.tapEvery || Infinity;
        for (let step = 0; step < plan.seconds * 60; step++) {
          const time = step / 60;
          // Words are tapped through, one line at a time. A tap counts only 150 ms of real time after the words
          // appear (so a tap meant for the game does not skip them); this play runs faster than real time, so the
          // words are made old enough first.
          if (g.dialogue && step % 20 === 0) {
            g.dialogue.since = -1e9;
            g.tap();
          }
          // A lesson card read with the game standing still (C final 2) is passed with its Continue button, as a
          // reader would, once it has been up a moment; the log says so, and where its Skip button is.
          if (step % 10 === 0) {
            const t = g.readOnboarding?.()?.tutorial;
            if (t?.phase === 'reading' && t.readingFor >= 0.7 && t.continueButton) {
              const b = t.continueButton;
              const k = t.skipButton;
              log.push(`${time.toFixed(1)} s  lesson "${t.id}", card "${t.stepId}": read with the game still, Continue pressed${k ? ` (its Skip is at ${Math.round(k.x + k.width / 2)}, ${Math.round(k.y + k.height / 2)})` : ''}`);
              g.tap(b.x + b.width / 2, b.y + b.height / 2);
            }
          }
          if (plan.tapEvery && time >= nextTap) {
            nextTap += plan.tapEvery;
            if (plan.tap) g.tap(plan.tap[0], plan.tap[1]);
            else g.tap();
          }
          g.advance(1 / 60);
          const now = g.getState();
          if (now.scene !== last.scene) log.push(`${time.toFixed(1)} s  goes to "${sceneName(now.scene)}"`);
          for (const [name, value] of Object.entries(now.variables)) {
            if (last.variables[name] !== value) log.push(`${time.toFixed(1)} s  ${name}: ${last.variables[name]} -> ${value}`);
          }
          last = now;
        }
        for (const k of plan.hold) key(k, false);
        // How many of each group are left, and where the players are (by the group the genre games give them).
        const alive = g.entities.filter((e) => e.alive);
        const groups = {};
        for (const e of alive) for (const t of e.def.tags) groups[t] = (groups[t] ?? 0) + 1;
        const players = alive.filter((e) => e.def.tags.includes('بازیکن')).map((e) => ({ name: e.def.name, x: Math.round(e.x), y: Math.round(e.y) }));
        return { log, end: { scene: sceneName(last.scene), sceneTime: +last.time.toFixed(2), variables: last.variables, groups, players } };
      }, { seconds: plan.seconds, hold: plan.hold ?? [], tap: plan.tap ?? null, tapEvery: plan.tapEvery ?? 0 });
      return { ...report, errors: played.errors };
    } finally {
      await played.page.close();
    }
  }

  /**
   * Pictures of scenes (every scene, or the ids given), on a phone of the design's shape and on a tall phone, after
   * `seconds` of play: [{ scene, name, shape, png (a Buffer) | null, refused?, errors }].
   */
  async shots(project, { scenes = null, seconds = 2, shapes = ['design', 'tall'], talk = true } = {}) {
    const browser = await this.#start();
    const portrait = project.meta.height >= project.meta.width;
    const sizes = {
      design: [portrait ? { width: 360, height: Math.round((360 * project.meta.height) / project.meta.width) } : { width: Math.round((360 * project.meta.width) / project.meta.height), height: 360 }, false],
      tall: [portrait ? { width: 390, height: 844 } : { width: 844, height: 390 }, true],
    };
    const out = [];
    for (const [index, scene] of project.scenes.entries()) {
      if (scenes && !scenes.includes(scene.id)) continue;
      for (const shape of shapes) {
        const played = await startPlayer(browser, this.#pages.player, { ...project, startScene: scene.id }, ...sizes[shape]);
        try {
          if (!played.ok) {
            out.push({ index, scene: scene.id, name: scene.name, shape, png: null, refused: played.refused, errors: played.errors });
            break;
          }
          const state = await settle(played.page, seconds, { talk });
          const note = state === 'paused' ? 'the game was paused (a screen over it, or the pause menu), so the picture shows that moment' : state === 'talking' ? 'a character is speaking' : null;
          out.push({ index, scene: scene.id, name: scene.name, shape, png: Buffer.from(await played.page.screenshot()), errors: played.errors, note });
        } finally {
          await played.page.close();
        }
      }
    }
    return out;
  }

  /** One picture with the given pngs side by side (a contact sheet for `check`). */
  async sheet(pngs, { height = 844, gap = 12 } = {}) {
    const browser = await this.#start();
    const context = await browser.createBrowserContext();
    try {
      const page = await context.newPage();
      const imgs = pngs.map((p) => `<img style="height:${height}px;margin-right:${gap}px;vertical-align:top" src="data:image/png;base64,${p.toString('base64')}">`).join('');
      await page.setViewport({ width: Math.max(400, pngs.length * (Math.round(height * 0.5) + gap)), height: height + 8 });
      await page.setContent(`<body style="margin:0;background:#222;white-space:nowrap;overflow:hidden">${imgs}</body>`);
      await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
      const w = await page.evaluate(() => document.body.scrollWidth);
      await page.setViewport({ width: w, height: height + 8 });
      return Buffer.from(await page.screenshot());
    } finally { await context.close(); }
  }

  async close() {
    this.#explorationAbort?.abort();
    this.#cleanupPending = true;
    await this.#lab.close({ cancel: true });
    // Retain ownership until each close resolves. A rejected close is not evidence the process exited.
    if (this.#browser) { await this.#browser.close(); this.#browser = null; this.#editor = null; }
    if (this.#pages) { await this.#pages.close(); this.#pages = null; }
    this.#cleanupPending = false;
  }
}
