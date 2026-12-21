// Persistent official gameplay sessions. Only input events and the runtime's clock/debug controls mutate play.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import {pointerInputs,validatePointerSchedule,INPUT_TYPES} from './playtest-input.mjs';

export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
export const LAB_LIMITS = { framesPerCall: 1800, totalFrames: 36000, inputs: 4096, observations: 2048, history: 256, screenshots: 128, screenshotBytes: 32*1024*1024, payloadBytes: 64*1024, recordingBytes: 8*1024*1024, entities: 32, variables: 32 };
/** Lab presentation: the design shape (default) or a phone filled edge to edge, as the exported game shows it. */
export const LAB_LAYOUTS = ['design', 'phone-landscape', 'phone-portrait'];
/** Frame times a lab run may imitate: 60, 30, 20 and 15 frames a second (below 30 the runtime slows, as on a device). */
export const LAB_FRAME_TIMES = [1 / 60, 1 / 30, 1 / 20, 1 / 15];
export const LAB_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyX', 'ShiftLeft', 'ShiftRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyE', 'KeyF', 'KeyP', 'KeyQ', 'KeyR', 'KeyM', 'Enter', 'Escape', 'Digit1', 'Digit2', 'Digit3'];
/** The known name nearest to a mistyped one (edit distance at most a third of its length), or null. */
function closest(word, names) {
  let best = null, bestCost = Math.max(2, Math.ceil(word.length / 3)) + 1;
  for (const name of names) {
    const d = Array.from({ length: name.length + 1 }, (_, j) => j);
    for (let i = 1; i <= word.length; i++) {
      let prev = d[0]; d[0] = i;
      for (let j = 1; j <= name.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (word[i - 1] === name[j - 1] ? 0 : 1)); prev = t; }
    }
    if (d[name.length] < bestCost) { bestCost = d[name.length]; best = name; }
  }
  return best;
}
const integer = (n, low, high, name) => {
  if (!Number.isInteger(n) || n < low || n > high) throw new Error(`${name} must be an integer from ${low} to ${high}.`);
  return n;
};
const fields = (o, allowed, name) => {
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error(`${name} must be an object.`);
  const extra = Object.keys(o).filter((k) => !allowed.includes(k));
  if (extra.length) throw new Error(`${name}: unknown fields ${extra.join(', ')}.`);
};

/** Expand holds without changing the order of simultaneous events; reject the whole batch before queuing it. */
export function normalizeInputs(inputs, frame, size) {
  if (!Array.isArray(inputs) || inputs.length > LAB_LIMITS.inputs) throw new Error('inputs must be an array of at most 4096 events.');
  const normalized=[];
  for(const e of inputs){
    const part=(()=>{
    fields(e, ['frame', 'type', 'code', 'frames', 'x', 'y', 'version', 'pointerId', 'space', 'toX', 'toY', 'points', 'release'], 'input');
    integer(e.frame, frame, LAB_LIMITS.totalFrames, 'input.frame');
    if (!INPUT_TYPES.includes(e.type)) throw new Error('input.type must be '+INPUT_TYPES.join(', ')+'.');
    if (e.type.startsWith('pointer') || ['drag','swipe'].includes(e.type) || (e.type==='hold'&&!e.code)) return pointerInputs(e,size,LAB_LIMITS.totalFrames);
    if (['keyDown', 'keyUp', 'hold'].includes(e.type)) {
      fields(e,['frame','type','code','frames'],'key input');
      if (!LAB_KEYS.includes(e.code)) throw new Error(`Unsupported key code. Use ${LAB_KEYS.join(', ')}.`);
      if ('x' in e || 'y' in e || (e.type !== 'hold' && 'frames' in e)) throw new Error('Key inputs take code; only hold takes frames.');
      if (e.type === 'hold') {
        integer(e.frames, 1, LAB_LIMITS.totalFrames - e.frame, 'hold.frames');
        return [{ frame: e.frame, type: 'keyDown', code: e.code }, { frame: e.frame + e.frames, type: 'keyUp', code: e.code }];
      }
      return [{ frame: e.frame, type: e.type, code: e.code }];
    }
    fields(e,['frame','type','x','y'],'tap');
    if ('code' in e || 'frames' in e || !Number.isFinite(e.x) || !Number.isFinite(e.y) || e.x < 0 || e.y < 0 || e.x > size.width || e.y > size.height) throw new Error(`tap takes finite x/y in view pixels, inside the view (0–${Math.round(size.width)} x 0–${Math.round(size.height)} in this layout).`);
    return [{ frame: e.frame, type: 'tap', x: e.x, y: e.y }];
    })();
    if(normalized.length+part.length>LAB_LIMITS.inputs)throw new Error('Normalized input batch exceeds4096 events. Shorten gestures or split sessions.');
    normalized.push(...part);
  }
  return normalized;
}

export class PlaytestLab {
  constructor(openPlayer, buildIdentity) {
    this.openPlayer = openPlayer;
    this.buildIdentity = buildIdentity;
    this.active = null;
    this.last = null;
  }

  require(id, live = true) {
    const s = this.active?.id === id ? this.active : !live && this.last?.id === id ? this.last : null;
    if (!s || (live && s.status !== 'active')) throw new Error('No matching active playtest. Start one, or use its returned session id.');
    return s;
  }

  // Acquire synchronously, before any async preflight. The completion latch lets cancellation drain its owner.
  own(s, work) {
    if(s.busy)throw new Error('A playtest operation is already running.');
    s.busy=true;s.operationTouched=false;
    let done;const latch=new Promise(resolve=>{done=resolve;});s.operation=latch;
    return (async()=>{try{const result=await work();if(s.status!=='active')throw new Error('Playtest cancelled or interrupted.');return result;}catch(error){if(s.operationTouched||s.inFlight)s.qualityTraceTruncated=true;if(s.inFlight){s.interruptedChunk={...s.inFlight,outcome:'operation failed; partial delivery unknown'};}throw error;}finally{s.busy=false;if(s.operation===latch)s.operation=null;done();}})();
  }
  async advance(args, explicitStep=false){const s=this.require(args.session);return this.own(s,()=>this.#advanceOwned(args,explicitStep));}
  async observe(args){const s=this.require(args.session);return this.own(s,()=>this.#observeOwned(args));}
  async control(args){const s=this.require(args.session);return this.own(s,()=>this.#controlOwned(args));}
  async restart(args){const s=this.require(args.session);return this.own(s,()=>this.#restartOwned(args));}
  async qualityAttribution(args){const s=this.require(args.session);return this.own(s,()=>this.#attributionOwned(args));}

  /** Checks start options; unknown ones are refused, not ignored. */
  static options({ layout = 'design', fps = 60, adaptiveGraphics = false, profiling = true, seed, deterministic = false, reducedMotion, scene, values, pictureScale, ...extra } = {}) {
    if (Object.keys(extra).length) throw new Error(`Unknown playtest option(s) ${Object.keys(extra).join(', ')}. Use layout, fps, adaptiveGraphics, profiling, seed, deterministic, reducedMotion, scene, values, pictureScale.`);
    if (pictureScale !== undefined && ![1, 2, 3].includes(pictureScale)) throw new Error('pictureScale must be 1, 2 or 3 (pictures at that many pixels per design pixel of the layout).');
    if (scene !== undefined && (typeof scene !== 'string' || !scene)) throw new Error('scene must be a scene id or name.');
    if (values !== undefined && (typeof values !== 'object' || values === null || Array.isArray(values) || Object.values(values).some((v) => typeof v !== 'number' && typeof v !== 'string'))) throw new Error('values must be an object of value names to numbers (or texts for text values), e.g. {"level":20}.');
    if (seed !== undefined && (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)) throw new Error('seed must be an integer from 0 to 4294967295.');
    if (typeof deterministic !== 'boolean') throw new Error('deterministic must be true or false.');
    if (reducedMotion !== undefined && typeof reducedMotion !== 'boolean') throw new Error('reducedMotion must be true or false.');
    if (!LAB_LAYOUTS.includes(layout)) throw new Error(`layout must be one of ${LAB_LAYOUTS.join(', ')}.`);
    const frameTime = LAB_FRAME_TIMES.find((t) => Math.round(1 / t) === fps);
    if (!frameTime) throw new Error('fps must be 60, 30, 20 or 15.');
    if (typeof adaptiveGraphics !== 'boolean') throw new Error('adaptiveGraphics must be true or false.');
    if(typeof profiling!=='boolean')throw new Error('profiling must be true or false.');
    // A seed is always chosen, and recorded, so any lab run can be played again (M3.C).
    return { layout, fps, frameTime, adaptiveGraphics, profiling, seed: seed ?? randomBytes(4).readUInt32LE(0), deterministic, ...(reducedMotion === undefined ? {} : { reducedMotion }), ...(scene === undefined ? {} : { scene }), ...(values === undefined ? {} : { values }), ...(pictureScale === undefined ? {} : { pictureScale }) };
  }

  /**
   * A chosen start (a scene, start values) for a close look at a late part of a game: applied to the pinned copy, and
   * recorded as a fixture start, so a recording never passes for a playthrough from the game's own start.
   */
  static fixtureStart(snapshot, { scene, values }) {
    if (scene === undefined && values === undefined) return null;
    const source = sha256(JSON.stringify(snapshot));
    if (scene !== undefined) {
      const found = snapshot.scenes.find((x) => x.id === scene || x.name === scene);
      if (!found) throw new Error(`scene "${scene}" is not in the game. Its scenes: ${snapshot.scenes.map((x) => x.id).join(', ')}.`);
      snapshot.startScene = found.id;
    }
    for (const [name, value] of Object.entries(values ?? {})) {
      const v = (typeof value === 'number' ? snapshot.variables : snapshot.textVariables ?? []).find((x) => x.name === name);
      if (!v) throw new Error(`values: the game has no ${typeof value === 'number' ? '' : 'text '}value "${name}".`);
      v.initial = value;
    }
    return { scene: snapshot.startScene, values: values ?? {}, sourceRevision: source, note: 'a fixture start (chosen scene and/or start values), not a playthrough from the game\'s own start' };
  }

  async start(project, options = {}) {
    if (this.active) throw new Error('One playtest at a time: close or cancel the current session first.');
    const settings = PlaytestLab.options(options);
    const snapshot = structuredClone(project);
    const fixture = PlaytestLab.fixtureStart(snapshot, settings);
    const s = { id: randomUUID(), status: 'starting', project: snapshot, settings, page: null, frame: 0, run: 0, totalFrames: 0, sequence: 0, pending: [], held: new Set(), pointers: new Map(), observationCount:0, screenshotCount:0, screenshotBytes:0, recordingBytes:0, errors: [], observations: [], inputs: [], runs: [], realStart: performance.now(), busy: false };
    this.active = s;
    return this.own(s,async()=>{
    try {
      const projectText=JSON.stringify(snapshot);
      s.manifest = { contract: 'bazisaz-playtest/2', inputVersions:[1,2], limits:{...LAB_LIMITS}, session: s.id, projectRevision: sha256(projectText), projectBytes:Buffer.byteLength(projectText), engine: null, initialization: { startScene: snapshot.startScene, ...(fixture ? { fixtureStart: fixture } : {}), storage: 'isolated browser context per run; fresh on start and explicit lab restart; retained during normal gameplay retries', layout: settings.layout, viewport: settings.layout === 'design' ? 'design aspect, 360 CSS pixels on shorter side' : `${settings.layout}: 844x390 or 390x844 CSS pixels, game filled to the edges as exported`, fill: settings.layout !== 'design', adaptiveGraphics: settings.adaptiveGraphics, profiling:settings.profiling, manualClock: true, firstFrame: 0, fps: settings.fps, frameSeconds: settings.frameTime, inputCoordinates: 'view pixels (observe reports view.width/height), top-left origin; in the design layout these are the design pixels; camera applied by runtime', timing: 'events at N precede advancement N to N+1, array/call order breaks ties', randomness: 'seeded gameplay random stream (seed below; effects keep their own); same seed, project, build, layout and inputs replay the same gameplay in the same browser engine (docs/agents/replay.md)', seed: null, deterministic: settings.deterministic }, createdAt: new Date().toISOString() };
      s.manifest.engine = await this.buildIdentity();
      if (s.status !== 'starting') throw new Error('Playtest cancelled during startup.');
      await this.openRun(s);
      return this.summary(s);
    } catch (e) {
      await this.dispose(s);
      if (this.active === s) this.active = null;
      throw e;
    }
    });
  }

  async openRun(s) {
    s.opening = true;
    let played;
    try { played = await this.openPlayer(s.project, s.settings); } finally { s.opening = false; }
    s.page = played.page;
    s.disposePlayer = played.dispose;
    if (s.status === 'cancelled' || s.status === 'closed') { await this.dispose(s); throw new Error('Playtest cancelled during startup.'); }
    s.errors = played.errors;
    s.frame = 0; s.inFlight=null; s.interruptedChunk=null;
    s.qualityAdvances = []; s.qualityTraceTruncated = false;
    s.pending = [];
    s.held.clear();
    s.pointers.clear();
    s.runs.push({ run: s.run, reason: s.run ? 'explicit lab restart (fresh initialization)' : 'start', firstFrame: 0 });
    await s.page.evaluate(profiling => { if(profiling){window.__game.startProfile();window.__game.startEncounterLog?.();}else window.__game.stopProfile?.(); },s.settings.profiling);
    // The seed the game really uses (a player opened without the lab's options picks its own): recorded, not assumed.
    const seeded = await s.page.evaluate(() => ({ seed: window.__game.rng?.seed ?? null, deterministic: Boolean(window.__game.options?.deterministic), view: { width: window.__game.view.width, height: window.__game.view.height } }));
    // A tall phone's view is taller than the design (720 x 1558, not 1280): taps may go anywhere in it from the start.
    s.view = seeded.view;
    s.manifest.initialization.seed = seeded.seed;
    s.manifest.initialization.deterministic = seeded.deterministic;
    if(s.status==='cancelled'||s.status==='closed'||s.status==='cleanup-failed')throw new Error('Playtest cancelled during initialization.');
    s.runs.at(-1).seed = seeded.seed;
    s.status = 'active';
  }

  summary(s) {
    return { session: s.id, status: s.status, run: s.run, frame: s.frame, labSeconds: s.frame * s.settings.frameTime, settings: { layout: s.settings.layout, fps: s.settings.fps, adaptiveGraphics: s.settings.adaptiveGraphics, profiling:s.settings.profiling, seed: s.manifest?.initialization?.seed ?? s.settings.seed, deterministic: s.settings.deterministic }, realElapsedSeconds: (performance.now() - s.realStart) / 1000, projectRevision: s.manifest.projectRevision, ...(s.manifest.initialization.fixtureStart ? { fixtureStart: s.manifest.initialization.fixtureStart } : {}), heldKeys: [...s.held], heldPointers:[...s.pointers.values()], observations:s.observationCount, screenshots:s.screenshotCount, screenshotBytes:s.screenshotBytes, pendingInputs: s.pending.length, errors: s.errors.slice(-12) };
  }

  async #advanceOwned({ session, frames, seconds, inputs = [] }, explicitStep = false) {
    const s = this.require(session);
    if (frames !== undefined && seconds !== undefined) throw new Error('Give frames or seconds, not both.');
    if (seconds !== undefined && (!Number.isFinite(seconds) || seconds < 0 || seconds > 30)) throw new Error('seconds must be between 0 and 30.');
    const count = integer(frames ?? (seconds === undefined ? 1 : Math.ceil(seconds * s.settings.fps)), 0, LAB_LIMITS.framesPerCall, 'frames');
    if (s.totalFrames + count > LAB_LIMITS.totalFrames) throw new Error('Session frame budget exhausted; close it and start another.');
    const normalized = normalizeInputs(inputs, s.frame, s.view ?? s.project.meta);
    if (s.inputs.length + normalized.length > LAB_LIMITS.inputs) throw new Error('Session input budget exhausted.');
    if (!explicitStep && await s.page.evaluate(() => window.__game.getDebug().paused)) throw new Error('Debug-frozen: use control_playtest to resume or explicitly step one frame. No inputs queued.');
    if(s.status!=='active')throw new Error('Playtest cancelled during preflight.');
    const scheduled=[...s.pending,...normalized.map((e,i)=>({...e,sequence:s.sequence+i}))].sort((a,b)=>a.frame-b.frame||a.sequence-b.sequence);
    validatePointerSchedule(scheduled,s.pointers.keys());
    const added = normalized.map((e) => ({ ...e, sequence: s.sequence++, run: s.run, dispatched: false }));
    s.inputs.push(...added);
    s.pending.push(...added);
    s.pending.sort((a, b) => a.frame - b.frame || a.sequence - b.sequence);
      const tapReceipts = [];
      for (let done = 0; done < count; ) {
        if (s.status !== 'active') throw new Error('Playtest cancelled.');
        const n = Math.min(30, count - done);
        const due = s.pending.filter((e) => e.frame < s.frame + n);
        s.inFlight = { firstFrame: s.frame, frames: n };
        const end = await s.page.evaluate(({ start, n, due, held, pointers, explicitStep, frameTime }) => {
          const g = window.__game;
          const keys = new Set(held);
          const fingers=new Map(pointers.map(p=>[p.pointerId,p]));
          // One dispatcher for the lab, the recording player and replay (src/runtime/replay.ts, M3.C).
          const dispatch = window.__bazisazReplay.dispatch;
          // M4.B tap receipts: what a tap did, worked out BEFORE it is delivered and without changing anything. Input handling is untouched.
          const receipts = [];
          const receipt = (e) => {
            const r = { frame: e.frame, input: e.type, at: [Math.round(e.x), Math.round(e.y)] };
            try {
              const rect = g.app.canvas.getBoundingClientRect();
              const p = e.space === 'world' ? g.worldToScreen(e) : e.space === 'css' ? { x: e.x / rect.width * g.view.width, y: e.y / rect.height * g.view.height } : { x: e.x, y: e.y };
              r.view = [Math.round(p.x), Math.round(p.y)];
              const rules = (g.scene?.rules ?? []).filter((q) => q.when?.type === 'tapObject');
              const tappable = [...new Set(rules.flatMap((q) => g.matching(q.when.target)))].filter((x) => x.alive && x.visible);
              let hit = tappable.filter((x) => g.touchHit(x, p));
              // A button over the game (fixed, or of an open screen) takes the tap from the world under it (tapObject).
              if (hit.some((x) => x.def.fixed || x.def.screen)) hit = hit.filter((x) => x.def.fixed || x.def.screen);
              const gate = g.frozen ? 'the game is frozen (reading or pause)' : g.blocked?.('tap') ? 'an input gate blocks taps' : null;
              if (g.age <= 0.35) { r.result = 'ignored'; r.why = `the scene opened ${g.age.toFixed(2)} s ago; taps in its first 0.35 s are ignored`; }
              else if (gate) { r.result = 'ignored'; r.why = gate; }
              else if (hit.length) { r.result = 'accepted'; r.hit = hit.map((x) => x.def.id).slice(0, 4); }
              else if (rules.length === 0 && (g.scene?.rules ?? []).some((q) => q.when?.type === 'tap')) { r.result = 'accepted'; r.why = 'a tap-anywhere rule is waiting'; }
              else {
                r.result = 'hit nothing';
                let best = null;
                for (const x of tappable) { const b = g.boxOf(x), c = x.def.fixed ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : g.worldToScreen({ x: b.x + b.width / 2, y: b.y + b.height / 2 }), d = Math.hypot(c.x - p.x, c.y - p.y); if (!best || d < best.d) best = { id: x.def.id, at: [Math.round(c.x), Math.round(c.y)], d: Math.round(d) }; }
                if (best) r.nearest = { id: best.id, centre: best.at, distance: best.d };
                else r.why = 'nothing in this scene reacts to taps on an object';
              }
            } catch (err) { r.result = 'unknown'; r.why = 'could not inspect: ' + String(err && err.message || err).slice(0, 80); }
            return r;
          };
          for (let frame = start; frame < start + n; frame++) {
            for (const e of due.filter((e) => e.frame === frame)) { if ((e.type === 'tap' || e.type === 'pointerDown') && receipts.length < 16) receipts.push(receipt(e)); dispatch(g, e, fingers, keys); }
            if (explicitStep) g.stepFrame();
            g.stepManualFrame(frameTime);
          }
          const state = g.getState();
          return { held: [...keys], pointers:[...fingers.values()], scene: state.scene, sceneTime: state.time, gamePaused: state.paused, debugPaused: g.getDebug().paused, receipts };
        }, { start: s.frame, n, due, held: [...s.held], pointers:[...s.pointers.values()], explicitStep, frameTime: s.settings.frameTime });
        if (s.status !== 'active') throw new Error('Playtest cancelled.');
        s.inFlight = null;
        for (const e of due) e.dispatched = true;
        s.pending = s.pending.filter((e) => !e.dispatched);
        s.frame += n; s.totalFrames += n; done += n;
        s.held = new Set(end.held);
        s.pointers=new Map(end.pointers.map(p=>[p.pointerId,p]));
        s.end = end;
        if (end.receipts?.length) tapReceipts.push(...end.receipts.slice(0, 16 - tapReceipts.length));
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      // The lab's manual clock draws nothing, and PixiJS 8 keeps every object changed since the last drawn frame in
      // its update queue (destroyed ones too) until a render resets it; the walked entries are released by the render
      // after that. Two renders per call keep a long session's memory bounded by one call (C final resource audit).
      if (count > 0) await s.page.evaluate(() => { const g = window.__game; g.app.render(); g.app.render(); });
      // Bounded Lab-only trace: comparison must not equate different render/advance schedules.
      if(s.qualityAdvances.length<256)s.qualityAdvances.push({start:s.frame-count,frames:count,explicitStep});
      else s.qualityTraceTruncated=true;
      const { receipts: _kept, ...endState } = s.end ?? {};
      // A fixture start's values hold over the first scene's start rules: once, say which ones a rule had changed.
      let keptNote = null;
      if (s.manifest.initialization.fixtureStart && !s.manifest.initialization.fixtureStart.kept && s.frame > 0) {
        const kept = await s.page.evaluate(() => window.__game.startValuesKept);
        if (kept) {
          s.manifest.initialization.fixtureStart.kept = kept.map(([name, ruleSet]) => ({ name, ruleSet }));
          if (kept.length) keptNote = `The scene's start rules changed ${kept.map(([n, v]) => `${n} (to ${JSON.stringify(v)})`).join(', ')}; your start values were put back after them.`;
        }
      }
      return { ...this.summary(s), ...endState, ...(tapReceipts.length ? { taps: tapReceipts } : {}), ...(keptNote ? { note: keptNote } : {}) };
  }

  async #observeOwned({ session, mode='screenshot', entityIds, instances, tags, variables, fields:requestedFields, diagnostics, ruleIds, limit = 12 }) {
    const s = this.require(session);
    if(!['state','screenshot','summary'].includes(mode))throw new Error('mode must be state, screenshot or summary.');
    integer(limit, 1, LAB_LIMITS.entities, 'limit');
    for (const [name,list,max] of [['ruleIds',ruleIds,32],['entityIds',entityIds,32],['tags',tags,16],['variables',variables,32],['fields',requestedFields,32],['diagnostics',diagnostics,12]])if(list!==undefined&&(!Array.isArray(list)||list.length>max||list.some(v=>typeof v!=='string'||v.length>120)))throw new Error(`${name} must contain at most${max} short names.`);
    const builtin=['definition','tags','x','y','width','height','vx','vy','health','grounded','visible','screenBox','spawned','ground','against','guard','attack','nav','values'];
    if(requestedFields?.some(k=>!builtin.includes(k)&&!/^values\.[^.[\]]{1,100}$/.test(k)))throw new Error('fields must be declared object fields or values.<name>; unrestricted internals are unavailable.');
    if(instances!==undefined&&(!Array.isArray(instances)||instances.length>32||instances.some(n=>!Number.isInteger(n)||n<1)))throw new Error('instances must contain at most32 positive runtime IDs.');
    const diagnosticNames=['input','collision','rules','gameplay','feedback','onboarding','navigation','vfx','profile','resources','quality'];
    if(diagnostics?.some(k=>!diagnosticNames.includes(k)))throw new Error('diagnostics must use '+diagnosticNames.join(', ')+'.');
    if(s.observationCount>=LAB_LIMITS.observations)throw new Error('State observation budget exhausted (2048); save recording and start another session.');
    if(mode==='screenshot'&&s.screenshotCount>=LAB_LIMITS.screenshots)throw new Error('Screenshot observation budget exhausted (128); use mode:state or save recording and close.');
    // An id or a value name that does not exist is a mistake to report, not a filter that silently matches nothing.
    const known = await s.page.evaluate(() => {
      const g = window.__game;
      return { ids: [...new Set(g.entities.filter((e) => e.alive).map((e) => e.def.id))], defined: [...new Set([...g.scene.objects, ...g.scene.prefabs].map((o) => o.id))], variables: [...g.variables.keys(),...g.textVariables.keys()] };
    });
    // Defined in the scene but with no copy alive now (not spawned yet, destroyed): reported as `absent`, not an error.
    const absent = (entityIds ?? []).filter((id) => !known.ids.includes(id) && known.defined.includes(id));
    const unknown = (entityIds ?? []).filter((id) => !known.ids.includes(id) && !known.defined.includes(id));
    const missingVars = (variables ?? []).filter((v) => !known.variables.includes(v));
    if (unknown.length || missingVars.length) {
      const why = (id) => `"${id}" is not an object or prefab of the current scene${closest(id, known.defined) ? ` (did you mean "${closest(id, known.defined)}"?)` : ''}`;
      const parts = unknown.map(why);
      if (missingVars.length) parts.push(`no game value ${missingVars.map((v) => `"${v}"`).join(', ')}${closest(missingVars[0], known.variables) ? ` (did you mean "${closest(missingVars[0], known.variables)}"?)` : ''}`);
      throw new Error(`Nothing was observed: ${parts.join('; ')}. Objects and prefabs of this scene: ${known.defined.slice(0, 40).join(', ') || 'none'}. Values: ${known.variables.slice(0, 40).join(', ') || 'none'}.`);
    }
    const state=await s.page.evaluate(({mode,entityIds,instances,tags,variables,requestedFields,diagnostics,ruleIds,limit,labResources})=>{
      const g=window.__game;
      if(mode==='screenshot'){const t=performance.now();g.app.render();g.recordProfile?.('render submission',performance.now()-t);}
      const started=performance.now(),state=g.observationState?.()??g.getState(),debug=g.getDebug();
      const selected=g.entities.filter(e=>e.alive&&(!entityIds||entityIds.includes(e.def.id))&&(!instances||instances.includes(g.uids.get(e)))&&(!tags||tags.some(t=>e.def.tags.includes(t))));
      const ordered=entityIds||instances?selected:[...selected.filter(e=>e.def.tags.includes('player')||e.def.tags.includes('بازیکن')),...selected.filter(e=>!e.def.tags.includes('player')&&!e.def.tags.includes('بازیکن'))];
      const entries=Object.entries(state.variables).filter(([k])=>!variables||variables.includes(k));
      const entities=mode==='summary'?[]:ordered.slice(0,limit).map(e=>{
        const values=Object.fromEntries([...e.values].slice(0,32));
        const all={instance:g.uids.get(e),definition:e.def.id,tags:e.def.tags.slice(0,12),x:e.x,y:e.y,width:e.width,height:e.height,vx:e.vx,vy:e.vy,health:e.health,grounded:e.grounded,visible:e.visible,spawned:requestedFields?.includes('spawned')?e.spawned:undefined,screenBox:requestedFields?.includes('screenBox')?g.screenBoxOf(e):undefined,ground:e.ground?g.uids.get(e.ground):null,against:e.against?g.uids.get(e.against):null,guard:e.guard?{mood:e.guard.mood,suspicion:e.guard.suspicion,pathPoints:e.guard.path.length}:undefined,attack:g.attackOf?.(e)??undefined,nav:g.navOf?.(e)??undefined,values,valuesTruncated:e.values.size>32};
        if(!requestedFields)return all;
        const row={instance:all.instance,definition:all.definition,unavailable:[]};
        for(const field of requestedFields){if(field.startsWith('values.')){const name=field.slice(7);row[field]=e.values.has(name)?e.values.get(name):null;if(!e.values.has(name))row.unavailable.push(field);}else{const value=field==='health'&&e.def.health===undefined?undefined:all[field];row[field]=value??null;if(value===undefined)row.unavailable.push(field);}}
        return row;
      });
      const wanted=diagnostics??(mode==='screenshot'?['input','collision','rules','gameplay','feedback','onboarding','navigation','vfx']:['input','collision','rules','gameplay']);
      const out={scene:state.scene,sceneTime:state.time,gamePaused:state.paused,debugPaused:debug.paused,camera:state.camera,view:{width:g.view.width,height:g.view.height},graphicsLightened:Boolean(g.light),variables:Object.fromEntries(entries.slice(0,32).map(([k,v])=>[k,typeof v==='string'?v.slice(0,160):v])),variablesTruncated:entries.length>32,entities,entityCount:selected.length,entitiesTruncated:mode==='summary'?selected.length>0:selected.length>limit,absentInstances:(instances??[]).filter(n=>!g.entities.some(e=>e.alive&&g.uids.get(e)===n)),debug:{recentRules:wanted.includes('rules')?debug.log.slice(-12):[],dialogue:state.dialogue?{speaker:state.dialogue.speaker.slice(0,120),text:state.dialogue.text.slice(0,320),textLength:state.dialogue.text.length,shown:state.dialogue.shown,truncated:state.dialogue.text.length>320}:null}};
      if(requestedFields?.includes('screenBox')) {
        const affine=(layer)=>{const a=layer.toGlobal({x:0,y:0}),b=layer.toGlobal({x:1,y:0}),c=layer.toGlobal({x:0,y:1});return [a.x,a.y,b.x-a.x,b.y-a.y,c.x-a.x,c.y-a.y];};
        out.transforms={world:affine(g.world),hud:affine(g.hud)};
      }
      if(wanted.includes('input'))out.input={...g.inputStats,activePointers:g.pointers?.size??0};
      if(wanted.includes('collision'))out.collision={swept:{...g.swept.stats},recent:g.swept.recent.slice(-8),overlap:{...g.overlaps.stats},recentOverlap:g.overlaps.recent.slice(-8)};
      if(wanted.includes('rules'))out.rules=g.readRules?.(ruleIds?32:16,ruleIds)??null;
      if(wanted.includes('gameplay'))out.gameplay=g.readGameplay?.()??null;
      if(wanted.includes('feedback'))out.feedback={profile:g.project.meta.feedback??null,reducedMotion:g.reducedMotion(),recent:(g.feelLog??[]).slice(-8)};
      if(wanted.includes('onboarding'))out.onboarding=g.readOnboarding?.()??null;
      if(wanted.includes('navigation'))out.navigation=g.readNavigation?.()??null;
      if(wanted.includes('vfx'))out.vfx={style:g.project.meta.vfx??null,...g.vfx.read()};
      if(wanted.includes('resources'))out.resources={...g.readResources?.(),lab:labResources};
      if(wanted.includes('quality'))out.quality=g.readQualityDiagnostics?.()??null;
      g.recordProfile?.('observation projection',performance.now()-started);
      if(wanted.includes('profile'))out.profile=g.readProfile();
      if(mode==='screenshot'){out.audio=g.audio?.()??null;out.encounter=g.readEncounter?.()??null;out.debug.profile=g.readProfile();}
      return out;
    },{mode,entityIds,instances,tags,variables,requestedFields,diagnostics,ruleIds,limit,labResources:{pendingInputs:s.pending.length,activeObservations:1,pendingObservations:0,retainedObservationHistory:s.observations.length,screenshots:s.screenshotCount,screenshotBytes:s.screenshotBytes}});
    s.view=state.view;
    const observation={...this.summary(s),mode,observation:s.observationCount,...state,absent};
    let payloadBytes=Buffer.byteLength(JSON.stringify(observation));
    if(payloadBytes>LAB_LIMITS.payloadBytes)throw new Error('Observation payload exceeds64KiB. Use fields, diagnostics:[], fewer entities or mode:summary.');
    let png;
    if(mode==='screenshot'){
      const canvas=await s.page.$('canvas');png=Buffer.from(await canvas.screenshot());
      if(s.screenshotBytes+png.length>LAB_LIMITS.screenshotBytes)throw new Error('Screenshot byte budget exhausted (32MiB); use mode:state.');
      observation.image={sha256:sha256(png),mimeType:'image/png',frame:s.frame,run:s.run,bytes:png.length};
      s.screenshotCount++;s.screenshotBytes+=png.length;
    }
    s.observationCount++;
    observation.observations=s.observationCount;observation.screenshots=s.screenshotCount;observation.screenshotBytes=s.screenshotBytes;
    observation.payloadBytes=0;
    for(let i=0;i<3;i++)observation.payloadBytes=Buffer.byteLength(JSON.stringify(observation));
    s.observations.push(observation);s.recordingBytes+=observation.payloadBytes;
    while(s.observations.length>LAB_LIMITS.history||s.recordingBytes>LAB_LIMITS.recordingBytes)s.recordingBytes-=s.observations.shift().payloadBytes;
    return {observation,...(png?{png}:{})};
  }

  async #controlOwned({ session, paused, step = false }) {
    const s = this.require(session);
    if (paused !== undefined && typeof paused !== 'boolean') throw new Error('paused must be boolean.');
    if ((s.runs.at(-1).controls?.length ?? 0) >= 4096) throw new Error('Control operation budget exhausted.');
    if (typeof step !== 'boolean' || (step && paused === false)) throw new Error('step requires a frozen session.');
    if (step && s.totalFrames >= LAB_LIMITS.totalFrames) throw new Error('Session frame budget exhausted.');
    s.operationTouched=true;
    await s.page.evaluate(({ paused, step }) => {
      const g = window.__game;
      if (paused !== undefined) g.setDebug({ paused });
      if (step && !g.getDebug().paused) throw new Error('Freeze the session before stepping.');
    }, { paused, step });
    if(s.status!=='active')throw new Error('Playtest cancelled during control.');
    if (step) await this.#advanceOwned({ session, frames: 1 }, true);
    s.runs.at(-1).controls ??= [];
    s.runs.at(-1).controls.push({ frame: s.frame, paused, step });
    return this.summary(s);
  }

  async #restartOwned({ session }) {
    const s = this.require(session);
    if (s.run >= 15) throw new Error('Restart budget exhausted; start another session.');
    await this.release(s);
    if(s.status!=='active')throw new Error('Playtest cancelled during restart.');
    await this.dispose(s);
    if(s.status!=='active')throw new Error('Playtest cancelled during restart.');
    if (s.runs.length) Object.assign(s.runs.at(-1), { lastFrame: s.frame, errors: s.errors.slice(-24) });
    s.run++;
    try { await this.openRun(s); } catch (error) { if(s.status==='active')s.status='failed'; throw error; }
    return this.summary(s);
  }

  async dispose(s) {
    const dispose=s.disposePlayer,page=s.page,target=dispose??page;
    if(s.disposal?.target===target)return s.disposal.promise;
    const record={target,promise:null};
    record.promise=(async()=>{try{await(dispose?dispose():page?.close());if(s.disposePlayer===dispose&&s.page===page)s.disposePlayer=null;}catch(error){s.status='cleanup-failed';throw new Error(`Playtest cleanup failed; ownership retained for explicit retry: ${String(error.message??error).slice(0,200)}`,{cause:error});}})();
    s.disposal=record;
    try{return await record.promise;}finally{if(s.disposal===record)s.disposal=null;}
  }

  async release(s) {
    const held = [...s.held],pointers=[...s.pointers.keys()];
    s.pointers.clear();
    s.held.clear();
    if (!s.page || s.page.isClosed()) return;
    await s.page.evaluate(({codes,pointers}) => {
      for (const code of codes) document.body.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
      for(const pointerId of pointers)window.dispatchEvent(new PointerEvent('pointercancel', { pointerId, pointerType: 'touch', bubbles: true }));
    }, {codes:held,pointers}).catch(() => {});
  }

  identity({ session }) {
    const s = this.require(session, false);
    return { playerSha256: s.manifest.engine?.playerSha256 ?? null, playerCyrb53: s.manifest.engine?.playerCyrb53 ?? null };
  }

  // Sample an already captured official PNG, never a caller-provided image or a second game render.
  async qualityPixelSummary({session, png, image, regions=[], view}) {
    const s = this.require(session);
    if (!Buffer.isBuffer(png) || png.length < 24 || png.length > 4 * 1024 * 1024 ||
        png.subarray(0,8).toString('hex') !== '89504e470d0a1a0a' || sha256(png) !== image?.sha256 ||
        image.frame !== s.frame || image.run !== s.run) return {status:'unavailable',reason:'Screenshot identity or size invalid.'};
    const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
    if(!width || !height || width * height > 2_000_000) return {status:'unavailable',reason:'Screenshot exceeds decoded pixel bound.'};
    try {
      const safeRegions=Array.isArray(regions)&&regions.length<=8&&view&&Number.isFinite(view.width)&&Number.isFinite(view.height)&&view.width>0&&view.height>0?regions.filter(r=>r&&[r.x,r.y,r.width,r.height].every(Number.isFinite)&&r.width>0&&r.height>0).slice(0,8):[];
      const sample=await s.page.evaluate(async ({encoded,regions,view}) => {
        const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
        const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
        try {
          const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
          const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0,64,64);
          const pixels=ctx.getImageData(0,0,64,64).data;let min=255,max=0,sum=0;
          for(let i=0;i<pixels.length;i+=4){const y=Math.round(.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2]);min=Math.min(min,y);max=Math.max(max,y);sum+=y;}
          const local=[];
          for(const r of regions){const x=Math.max(0,Math.floor(r.x/ view.width*bitmap.width)),y=Math.max(0,Math.floor(r.y/view.height*bitmap.height));const right=Math.min(bitmap.width,Math.ceil((r.x+r.width)/view.width*bitmap.width)),bottom=Math.min(bitmap.height,Math.ceil((r.y+r.height)/view.height*bitmap.height));
            if(right<=x||bottom<=y){local.push({target:r.target,instance:r.instance,status:'outside'});continue;}
            const rc=document.createElement('canvas');rc.width=32;rc.height=32;const cx=rc.getContext('2d',{willReadFrequently:true});cx.drawImage(bitmap,x,y,right-x,bottom-y,0,0,32,32);const data=cx.getImageData(0,0,32,32).data;let lo=255,hi=0,total=0;for(let i=0;i<data.length;i+=4){const l=Math.round(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2]);lo=Math.min(lo,l);hi=Math.max(hi,l);total+=l;}local.push({target:r.target,instance:r.instance,status:'sampled',minLuma:lo,maxLuma:hi,meanLuma:Math.round(total/1024),pixels:[x,y,right-x,bottom-y]});}
          return {sampleWidth:64,sampleHeight:64,minLuma:min,maxLuma:max,meanLuma:Math.round(sum/4096),regions:local};
        } finally { bitmap.close(); }
      },{encoded:png.toString('base64'),regions:safeRegions,view});
      return {status:'sampled',width,height,...sample,imageSha256:image.sha256,frame:image.frame,run:image.run,
        limitations:['64x64 resampling is a coarse screenshot measurement, not text contrast, object visibility, perceptual readability or quality.']};
    } catch { return {status:'unavailable',reason:'Screenshot sampling failed.'}; }
  }

  qualityWindowInputs({session,run,fromFrame,toFrame}) {
    const s=this.require(session);
    if(s.busy||s.run!==run||!Number.isInteger(fromFrame)||!Number.isInteger(toFrame)||fromFrame<0||toFrame<=fromFrame||toFrame>s.frame||toFrame-fromFrame>600)return {available:false};
    const events=s.inputs.filter(e=>e.run===run&&e.dispatched&&e.frame>=fromFrame&&e.frame<toFrame);
    if(events.length>32)return {available:false,reason:'Window input count exceeds 32.'};
    return {available:true,total:events.length,events:events.map(({frame,type,pointerId,code,x,y})=>({frame,type,pointerId,code,x,y}))};
  }

  // Lab-only synchronous renderer attribution. Never steps gameplay or changes entity visibility state.
  async #attributionOwned({session,targets,frame,run}) {
    const s=this.require(session);
    if(!Array.isArray(targets)||targets.length<1||targets.length>2||targets.some(t=>typeof t!=='string'||t.length>120))throw new Error('Attribution requires one or two short target IDs.');
    if(s.inFlight||s.interruptedChunk||frame!==s.frame||run!==s.run)return {status:'unavailable',reason:'Observation frame/run changed before attribution; take a new review.'};
    if((s.qualityAttributionCount??0)>=16)return {status:'unavailable',reason:'Attribution budget exhausted (16 calls per session).'};
    s.qualityAttributionCount=(s.qualityAttributionCount??0)+1;
    return await s.page.evaluate((targets)=>{
      const g=window.__game,screen=g.app.screen;
      if(screen.width*screen.height>1_000_000)return {status:'unsupported',reason:'Attribution pixel budget exceeded.'};
      const before=JSON.stringify(g.gameplayState()),rows=[];
      const capture=()=>g.app.renderer.extract.pixels({target:g.app.stage,frame:screen,resolution:1});
      for(const id of targets){
        const found=g.entities.filter(e=>e.alive&&e.def.id===id);
        if(found.length!==1){rows.push({target:id,status:'unavailable',reason:'Missing or ambiguous target.'});continue;}
        const e=found[0],view=e.view;
        if(!e.visible||!view.visible){rows.push({target:id,status:'intentionally-hidden-or-unavailable'});continue;}
        const original=view.renderable;let baseline,without,restored;
        try {baseline=capture();view.renderable=false;without=capture();}
        finally {view.renderable=original;restored=capture();g.app.render();}
        if(JSON.stringify(g.gameplayState())!==before)return {status:'invalid',reason:'Projected gameplay state changed during diagnostic render.'};
        if(baseline.width!==without.width||baseline.height!==without.height||baseline.pixels.length!==restored.pixels.length)return {status:'unverified',reason:'Render dimensions changed.'};
        let changed=0,repeat=0,total=0,opaqueComparedPixels=0,maxCompositeContrast=1,minX=Infinity,minY=Infinity,maxX=-1,maxY=-1;
        const luminance=(p,i)=>{const channel=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};return .2126*channel(p[i])+.7152*channel(p[i+1])+.0722*channel(p[i+2]);};
        for(let i=0;i<baseline.pixels.length;i+=4){let d=0;for(let c=0;c<4;c++){d+=Math.abs(baseline.pixels[i+c]-without.pixels[i+c]);if(baseline.pixels[i+c]!==restored.pixels[i+c])repeat++;}if(d){changed++;const pixel=i/4,px=pixel%baseline.width,py=Math.floor(pixel/baseline.width);minX=Math.min(minX,px);minY=Math.min(minY,py);maxX=Math.max(maxX,px);maxY=Math.max(maxY,py);if(baseline.pixels[i+3]===255&&without.pixels[i+3]===255){opaqueComparedPixels++;const a=luminance(baseline.pixels,i),b=luminance(without.pixels,i);maxCompositeContrast=Math.max(maxCompositeContrast,(Math.max(a,b)+.05)/(Math.min(a,b)+.05));}}total+=d;}
        rows.push({target:id,instance:g.uids.get(e),status:repeat?'unverified':'measured',changedPixels:changed,contributionBounds:changed?{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1}:null,touchesViewEdge:changed>0&&(minX===0||minY===0||maxX===baseline.width-1||maxY===baseline.height-1),absoluteChannelDifference:total,opaqueComparedPixels,maxCompositeContrast:opaqueComparedPixels?maxCompositeContrast:null,restoredPixelMismatches:repeat,width:baseline.width,height:baseline.height});
      }
      return {status:'partial',rows,limitations:['Contribution is measured by reversible renderable suppression in the official renderer. Zero contribution can mean occlusion, same-colored content, masking, transparency or offscreen placement. It does not prove a player perceived the target. Projected gameplay state equality is not full simulator state equivalence.']};
    },targets);
  }

  // Only the Lab-owned immutable project snapshot may feed an optional static design review.
  qualityDesignProject({ session }) {
    const s = this.require(session);
    if (s.manifest.projectBytes > 2 * 1024 * 1024) return null;
    return structuredClone(s.project);
  }

  // Conservative, opt-in proof material for a single declared object's x-only edit.
  qualityComparisonContext({session,target,scene,field='x',frame,run}) {
    const current=this.require(session);if(current.busy||frame!==current.frame||run!==current.run)return {available:false,reason:'Observation frame/run changed before comparison context.'};
    const s=this.require(session),matches=s.project.scenes.filter(x=>x.id===scene).flatMap(x=>x.objects.filter(o=>o.id===target));
    if(matches.length!==1||s.run!==0||s.pending.length||s.inFlight||s.qualityTraceTruncated||s.runs.at(-1)?.controls?.length||!s.settings.deterministic||s.settings.adaptiveGraphics||typeof s.settings.reducedMotion!=='boolean')return {available:false,reason:'Requires one placed object, run zero, no pending input/control, deterministic seed and fixed graphics.'};
    if(s.manifest.projectBytes>2*1024*1024)return {available:false,reason:'Project exceeds 2 MiB comparison bound.'};
    const canonical=JSON.parse(JSON.stringify(s.project));const chosen=canonical.scenes.find(s=>s.id===scene).objects.find(o=>o.id===target);if(field==='color'){if(typeof chosen.visual?.color!=='string')return {available:false,reason:'Target needs declared visual color.'};const masked=JSON.stringify(canonical,function(key,value){return this===chosen.visual&&key==='color'?'__m3e_color__':value;});const inputs=s.inputs.filter(e=>e.run===s.run&&e.dispatched).map(({sequence,run,dispatched,...event})=>event);return {available:true,field,target,projectExceptX:sha256(masked),inputDigest:sha256(JSON.stringify({inputs,advances:s.qualityAdvances})),reducedMotion:s.settings.reducedMotion,profiling:s.settings.profiling};}
    if(field!=='x')return {available:false,reason:'Unsupported comparison field.'};
    if(!Object.hasOwn(chosen,'x')||typeof chosen.x!=='number'||!Number.isFinite(chosen.x))return {available:false,reason:'Target needs a declared finite x coordinate.'};
    const masked=JSON.stringify(canonical,function(key,value){return this===chosen&&key==='x'?'__m3e_declared_x__':value;});
    const inputs=s.inputs.filter(e=>e.run===s.run&&e.dispatched).map(({sequence,run,dispatched,...event})=>event);
    return {available:true,target,projectExceptX:sha256(masked),inputDigest:sha256(JSON.stringify({inputs,advances:s.qualityAdvances})),inputCount:inputs.length,reducedMotion:s.settings.reducedMotion,profiling:s.settings.profiling};
  }

  recording({ session }) {
    const s = this.require(session, false);
    return { ...s.manifest, ...this.summary(s), interruptedChunk: s.interruptedChunk, runs: structuredClone(s.runs), inputs: structuredClone(s.inputs), observations: structuredClone(s.observations), observationsOmitted:s.observationCount-s.observations.length, observationHistoryBytes:s.recordingBytes, terminalErrors: s.errors.slice(-24), replay: 'Restart creates fresh storage and frame zero. Re-submit the recorded normalized inputs per run. Native randomness is uncontrolled; no deterministic replay guarantee.' };
  }

  async close({session,cancel=false}={}) {
    const s=this.active;
    if(session&&(!s||s.id!==session))throw new Error('No matching active playtest to close.');
    if(!s)return {status:'closed'};
    if(s.closing)return s.closing;
    if(s.busy&&!cancel)throw new Error('Advance is in progress; use cancel_playtest to interrupt it.');
    const closing=this.#closeOwned(s,cancel);s.closing=closing;
    try{return await closing;}finally{if(s.closing===closing)s.closing=null;}
  }
  async #closeOwned(s,cancel) {
    // Drain the owner only when a browser context exists or is being created. A startup still waiting for the build
    // identity owns nothing to release; it re-checks the cancelled status before it ever opens a player.
    const owner=(s.opening||s.page||s.disposePlayer)?s.operation:null;
    if(s.inFlight)s.interruptedChunk={...s.inFlight,outcome:'page interrupted; partial delivery beyond last acknowledged frame is unknown'};
    s.status=cancel?'cancelled':'closed';
    // After the owner drains, dispose again only if a context is still unresolved (a closed real page cannot be closed twice): a context created late (startup/restart) may have failed its own cleanup, and
    // then ownership must stay with the Lab (this throws) instead of being reported closed with the context unresolved.
    if(owner){await this.dispose(s);await owner;if(s.disposePlayer)await this.dispose(s);await this.release(s);}
    else{await this.release(s);await this.dispose(s);}
    if(s.runs.length)Object.assign(s.runs.at(-1),{lastFrame:s.frame,errors:s.errors.slice(-24)});
    if(this.active===s)this.active=null;this.last=s;
    return {...this.summary(s),recording:this.recording({session:s.id})};
  }
}
