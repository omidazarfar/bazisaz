/**
 * M3.C: the opt-in recording player. Only an export made with recording on contains the flag that starts it; an
 * ordinary export never records. The player is asked first; nothing is recorded or kept without that.
 *
 * How it stays replayable: the game runs on the manual clock in fixed 1/60 s steps; every real touch, key and
 * focus loss is caught before the game sees it, written down in view pixels, and given to the game at the next step
 * boundary by the same dispatcher the laboratory and replay use (src/runtime/replay.ts). The game therefore only
 * ever receives the events in the file, in the file's order, at the file's frames.
 *
 * What is kept: the game's identity, the gameplay seed and settings, the screen size, the game's own saved values
 * at the start, these inputs, gameplay-state hashes, and the player's marks with optional short notes. Nothing
 * else: no sound, camera, location, device ids or other pages. The file stays on the phone until the player
 * exports it; nothing is sent anywhere.
 */
import type { GameProject } from '../format/types';
import { Game, type GameOptions } from '../runtime/Game';
import { pauseMusic, resumeMusic, unlockAudio } from '../runtime/sound';
import { boundedState, dispatchReplayInput, MARK_TYPES, RECORDING_FORMAT, RECORDING_LIMITS, REPLAY_KEYS, stateHash, textHash, type HeldPointer, type MarkType, type ReplayInput } from '../runtime/replay';
import { freshSeed } from '../runtime/random';

declare global {
  interface Window {
    /** Set only by a recording-enabled export (M3.C). */
    __BAZISAZ_RECORDER__?: boolean;
    /** Set by the export: the player page's own hash (textHash of dist/index.html), the engine's identity. */
    __BAZISAZ_BUILD__?: { playerHash: string; engine?: string };
  }
}

const STEP = 1 / 60;
const MAX_STEPS_PER_FRAME = 4;
type EndReason = 'stopped' | 'limit-frames' | 'limit-events' | 'limit-pending' | 'limit-bytes' | 'limit-scenes' | 'page-closed' | 'error';

export interface Recording {
  format: typeof RECORDING_FORMAT;
  id: string;
  createdAt: string;
  project: { name: string; appId: string; hash: { algorithm: 'sha256' | 'cyrb53'; value: string } };
  build: { playerHash: string; engine?: string } | null;
  settings: { seed: number; deterministic: true; stepSeconds: number; reducedMotion: boolean; fill: boolean; lighten: false; startScene: string };
  viewport: { css: { width: number; height: number }; view: { width: number; height: number } };
  storage: { policy: 'snapshot'; complete: boolean; entries: Record<string, string> };
  inputs: ReplayInput[];
  scenes: { frame: number; scene: string; reason: 'start' | 'change' | 'restart' }[];
  checks: { every: number; hashes: string[] };
  keyframes: { frame: number; hash: string; state: unknown }[];
  marks: { id: string; frame: number; scene: string; run: number; type: MarkType; note?: string; hash: string; state: unknown; inputIndex: number }[];
  unsupported: string[];
  end: { frame: number; reason: EndReason; complete: boolean; finalHash: string } | null;
}

const storeKey = (appId: string) => `bazisaz-recording:${appId}`;
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');

async function projectHash(project: GameProject): Promise<Recording['project']['hash']> {
  const text = JSON.stringify(project);
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return { algorithm: 'sha256', value: Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('') };
  } catch {
    // No SubtleCrypto (a page not served securely): a fast hash the replay tools compute the same way.
    return { algorithm: 'cyrb53', value: textHash(text) };
  }
}

/** The game's own saved values (best scores, finished lessons...), so replay starts from what this phone had. */
function storageSnapshot(appId: string): Recording['storage'] {
  const entries: Record<string, string> = {};
  let bytes = 0, complete = true;
  try {
    const prefix = `save:${appId}:`;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix)) continue;
      const value = localStorage.getItem(key) ?? '';
      bytes += utf8(key) + utf8(value);
      if (bytes > RECORDING_LIMITS.storageBytes) { complete = false; break; }
      entries[key] = value;
    }
  } catch { /* no storage: nothing saved to start from */ }
  return { policy: 'snapshot', complete, entries };
}

// ---------- the small user interface (DOM, outside the game; its events never reach the game) ----------

function el<K extends keyof HTMLElementTagNameMap>(tag: K, css: string, text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.style.cssText = css;
  if (text) e.textContent = text;
  return e;
}
const BUTTON = 'font:600 15px system-ui,sans-serif;padding:10px 14px;margin:4px;border-radius:10px;border:0;background:#2b3a55;color:#fff;min-height:44px';
const PRIMARY = BUTTON + ';background:#d33a3a';

function shield(root: HTMLElement): void {
  root.dataset.bazisazRecorder = '';
  // Taps, keys and wheel inside the recorder's own panel stop here: never game input, never recorded.
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'keydown', 'keyup', 'wheel', 'click', 'touchstart', 'touchmove', 'touchend']) {
    root.addEventListener(type, (ev) => ev.stopPropagation());
  }
}

function card(title: string, body: string, buttons: { text: string; primary?: boolean; onClick: () => void }[]): HTMLElement {
  const back = el('div', 'position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px');
  const box = el('div', 'max-width:420px;background:#141b2b;color:#eef;border-radius:14px;padding:18px;font:15px/1.45 system-ui,sans-serif;box-shadow:0 8px 30px #0008');
  box.append(el('div', 'font-weight:700;font-size:18px;margin-bottom:8px', title));
  const p = el('div', 'white-space:pre-line;margin-bottom:12px;opacity:.92', body);
  box.append(p);
  const row = el('div', 'display:flex;flex-wrap:wrap;justify-content:flex-end');
  for (const b of buttons) {
    const btn = el('button', b.primary ? PRIMARY : BUTTON, b.text);
    btn.addEventListener('click', b.onClick);
    row.append(btn);
  }
  box.append(row);
  back.append(box);
  shield(back);
  document.body.append(back);
  return back;
}

const encoder = new TextEncoder();
/** Bytes of text as the file will hold it (UTF-8), not JavaScript characters. */
const utf8 = (text: string) => encoder.encode(text).length;

type ExportOutcome = 'shared' | 'cancelled' | 'downloaded';
/** Object URLs made for downloads; released after a while, or at once when the recording is discarded. */
const objectUrls = new Set<string>();
function releaseUrls(): void { for (const u of objectUrls) URL.revokeObjectURL(u); objectUrls.clear(); }

/**
 * Exports a recording: the phone's share sheet where there is one, else a download. A share the player cancels
 * downloads nothing; a share sheet that fails or refuses falls back to a download.
 */
async function exportFile(rec: Recording): Promise<ExportOutcome> {
  const name = `${(rec.project.name || 'game').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game'}-recording-${rec.id}.json`;
  const blob = new Blob([JSON.stringify(rec)], { type: 'application/json' });
  const file = typeof File === 'function' ? new File([blob], name, { type: 'application/json' }) : null;
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  if (file && typeof nav.share === 'function' && nav.canShare?.({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
    try {
      await nav.share({ files: [file], title: name });
      return 'shared';
    } catch (e) {
      if ((e as { name?: string } | null)?.name === 'AbortError') return 'cancelled';
      // Not allowed or failed: the download below.
    }
  }
  saveAs(blob, name);
  return 'downloaded';
}
function saveAs(blob: Blob, name: string): void {
  const a = document.createElement('a');
  const href = URL.createObjectURL(blob);
  objectUrls.add(href);
  a.href = href;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => { if (objectUrls.delete(href)) URL.revokeObjectURL(href); }, 30000);
}
const EXPORT_TOAST: Record<ExportOutcome, string> = { shared: 'Shared', cancelled: 'Not shared', downloaded: 'Saved to downloads' };

/**
 * A recording left from last time (stopped, or the page closed) comes first: export it, discard it, or keep it and
 * play without recording (a new recording never replaces a kept one silently). One recording is kept per game.
 */
async function offerSaved(appId: string): Promise<'none' | 'kept' | 'cleared'> {
  let text: string | null = null;
  try { text = localStorage.getItem(storeKey(appId)); } catch { /* no storage: nothing kept */ }
  if (!text) return 'none';
  let rec: Recording | null = null;
  try { rec = JSON.parse(text) as Recording; } catch { /* unreadable */ }
  const forget = () => { try { localStorage.removeItem(storeKey(appId)); return true; } catch { return false; } };
  return new Promise((done) => {
    if (!rec || rec.format !== RECORDING_FORMAT || !Array.isArray(rec.marks)) {
      const removed = forget();
      const c = card('Saved recording', `A saved recording could not be read${removed ? ' and was removed' : ''}.`, [{ text: 'OK', primary: true, onClick: () => { c.remove(); done('cleared'); } }]);
      return;
    }
    const frames = rec.end?.frame ?? (rec.checks?.hashes?.length ?? 0) * RECORDING_LIMITS.checkEvery;
    const mins = Math.floor(frames / 3600), secs = Math.floor((frames / 60) % 60);
    const state = !rec.end ? ' (it was not finished)' : rec.end.complete ? '' : ' (it ended early)';
    const kept = rec;
    const c = card('Saved recording', `A recording of ${mins}:${String(secs).padStart(2, '0')} with ${rec.marks.length} mark(s) is kept on this phone${state}.\nExport it to send it, or discard it. While it is kept, no new recording is made.`, [
      { text: 'Discard', onClick: () => { if (!forget()) { toast('Could not remove it'); return; } c.remove(); done('cleared'); } },
      { text: 'Export file', primary: true, onClick: () => { void exportFile(kept).then((o) => toast(EXPORT_TOAST[o])); } },
      { text: 'Keep it, play without recording', onClick: () => { c.remove(); done('kept'); } },
    ]);
  });
}

function toast(text: string): void {
  const t = el('div', 'position:fixed;z-index:100001;left:50%;top:40%;transform:translateX(-50%);background:#000c;color:#fff;padding:8px 14px;border-radius:10px;font:600 15px system-ui;pointer-events:none', text);
  document.body.append(t);
  setTimeout(() => t.remove(), 900);
}

function consent(): Promise<boolean> {
  return new Promise((resolve) => {
    const c = card('Record this play session?', 'This test version can record how you play, so a problem you mark can be played back exactly.\n\nRecorded: your taps and keys in this game, the game\'s own state, its saved scores and the screen size. Not recorded: sound, camera, location, other apps or pages.\n\nThe recording stays on this phone until you export it. Nothing is sent anywhere.', [
      { text: 'Play without recording', onClick: () => { c.remove(); resolve(false); } },
      { text: 'Start recording', primary: true, onClick: () => { c.remove(); unlockAudio(); resolve(true); } },
    ]);
  });
}

// ---------- recording ----------

type RecorderState = 'recording' | 'stopped' | 'discarded';
type Retention = 'none' | 'saved' | 'not-saved';
type MarkResult = 'ok' | 'limit' | 'full' | 'off';

declare global {
  interface Window {
    __bazisazRecording?: Recording;
    /** Read-only state of the recorder (for its tests and the laboratory). */
    __bazisazRecorder?: { status(): { state: RecorderState; retention: Retention; exported: boolean; bytes: number; pending: number; frame: number } };
    /** Test builds only lower the recording bounds; nothing can raise them. */
    __BAZISAZ_RECORDER_LIMITS__?: Partial<Record<'events' | 'bytes' | 'frames' | 'pending' | 'marks' | 'scenes', number>>;
  }
}

/** The bounds this recorder uses: RECORDING_LIMITS, or lower ones a test asks for. */
function recorderLimits() {
  const asked = window.__BAZISAZ_RECORDER_LIMITS__ ?? {};
  const lower = (k: keyof NonNullable<Window['__BAZISAZ_RECORDER_LIMITS__']>, d: number) => { const v = asked[k]; return Number.isInteger(v) && (v as number) > 0 && (v as number) < d ? (v as number) : d; };
  return {
    events: lower('events', RECORDING_LIMITS.events), bytes: lower('bytes', RECORDING_LIMITS.bytes), frames: lower('frames', RECORDING_LIMITS.frames),
    pending: lower('pending', RECORDING_LIMITS.pendingEvents), marks: lower('marks', RECORDING_LIMITS.marks), scenes: lower('scenes', RECORDING_LIMITS.scenes),
    reserve: RECORDING_LIMITS.endReserveBytes,
  };
}
/** A screen-change input's largest size as JSON (its exact view size is known only after the game is fitted). */
const VIEWPORT_BYTES = 140;

/**
 * Starts the game with recording when the player agrees (or normally when not). Returns the Game.
 * `base` are the options the player would use anyway (fill, ads); recording adds the manual clock, seed and settings.
 *
 * The committed prefix: an input is in the file only once it has been given to the game at a step boundary; the
 * recording always ends at a boundary (frame N: N steps done, none of frame N's inputs given), with exactly one
 * checkpoint hash per 60 of those frames and the final hash of that same state. Whatever ends it (Stop, the page
 * closing, a bound) the file is that prefix; after the end it never changes.
 */
export async function startRecordingPlayer(project: GameProject, mount: HTMLElement, base: GameOptions): Promise<Game> {
  const prior = await offerSaved(project.app.appId);
  if (prior === 'kept' || !(await consent())) return Game.create(project, mount, base);

  const limits = recorderLimits();
  const reducedMotion = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const seed = freshSeed();
  const storage = storageSnapshot(project.app.appId);
  const hash = await projectHash(window.__GAME_PROJECT__ ?? project);
  const g = await Game.create(project, mount, { ...base, manualClock: true, lighten: false, seed, deterministic: true, reducedMotion });
  g.fakePads = []; // gamepads are not recorded: none reach the game
  const css = () => ({ width: window.innerWidth, height: window.innerHeight });
  let rec: Recording | null = {
    format: RECORDING_FORMAT,
    id: uid(),
    createdAt: new Date().toISOString(),
    project: { name: project.meta.name, appId: project.app.appId, hash },
    build: window.__BAZISAZ_BUILD__ ?? null,
    settings: { seed, deterministic: true, stepSeconds: STEP, reducedMotion, fill: Boolean(base.fill), lighten: false, startScene: g.scene.id },
    viewport: { css: css(), view: { ...g.view } },
    storage,
    inputs: [],
    scenes: [{ frame: 0, scene: g.scene.id, reason: 'start' }],
    checks: { every: RECORDING_LIMITS.checkEvery, hashes: [] },
    keyframes: [],
    marks: [],
    unsupported: [],
    end: null,
  };
  if (!storage.complete) rec.unsupported.push('saved values larger than the recording keeps');
  if (JSON.stringify(project).includes('"sensor"')) rec.unsupported.push('tilt (the game reads the tilt sensor; tilt is not recorded and stays level)');

  let state: RecorderState = 'recording', retention: Retention = 'none', exported = false, menuOpen = false;
  let frame = 0;
  // The file's size in UTF-8 bytes: measured exactly once here, then each addition's own JSON (+1 for its comma).
  let bytes = utf8(JSON.stringify(rec));
  let lastScene = g.scene.id, lastTime = g.time, lastCss = css(), lastView = { ...g.view };
  const pending: ReplayInput[] = [];
  const fingers = new Map<number, HeldPointer>(), keys = new Set<string>();
  const slots = new Map<number, number>(); // native pointer id → 1..10
  const live = () => (state === 'recording' ? rec : null);
  const fits = (more: number) => bytes + more + limits.reserve <= limits.bytes;

  const save = (): boolean => {
    if (!rec || state === 'discarded') return false;
    try { localStorage.setItem(storeKey(project.app.appId), JSON.stringify(rec)); retention = 'saved'; return true; } catch { retention = 'not-saved'; return false; }
  };
  /** Ends at the current boundary (frame `frame`): the checkpoint of this frame (if due), then the final hash. */
  const end = (reason: EndReason) => {
    const r = live();
    if (!r) return;
    state = 'stopped';
    const h = stateHash(g.gameplayState());
    if (frame > 0 && frame % RECORDING_LIMITS.checkEvery === 0 && r.checks.hashes.length < frame / RECORDING_LIMITS.checkEvery) { r.checks.hashes.push(h); bytes += 17; }
    r.end = { frame, reason, complete: reason === 'stopped', finalHash: h };
    bytes += utf8(JSON.stringify(r.end)) - 4; // replaces "null"
    save();
    ui.update();
  };
  /** Queues a native input for the next step boundary; past the bound the recording ends first (nothing dropped). */
  const queue = (e: ReplayInput) => {
    if (pending.length >= limits.pending) {
      if (live()) end('limit-pending');
      else if (pending.length >= 4 * RECORDING_LIMITS.pendingEvents) return; // no recording: a stalled page stays bounded
    }
    pending.push(e);
  };

  // Real input is caught before the game (window, capture phase) and queued for the next step boundary.
  const view = (ev: { clientX: number; clientY: number }) => {
    const r = g.app.canvas.getBoundingClientRect();
    const round = (n: number) => Math.round(n * 100) / 100;
    return { x: round((ev.clientX - r.left) * g.view.width / (r.width || 1)), y: round((ev.clientY - r.top) * g.view.height / (r.height || 1)) };
  };
  const inPanel = (t: EventTarget | null) => t instanceof Element && t.closest('[data-bazisaz-recorder]') !== null;
  const onPointer = (ev: PointerEvent) => {
    if (!ev.isTrusted || inPanel(ev.target)) return;
    ev.stopImmediatePropagation();
    if (menuOpen) return;
    const names: Record<string, 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerCancel'> = { pointerdown: 'pointerDown', pointermove: 'pointerMove', pointerup: 'pointerUp', pointercancel: 'pointerCancel' };
    const type = names[ev.type];
    if (!type) return;
    let id = slots.get(ev.pointerId);
    if (type === 'pointerDown') {
      if (id !== undefined || ev.target === null || !(mount.contains(ev.target as Node) || ev.target === mount)) return;
      for (let n = 1; n <= RECORDING_LIMITS.pointers; n++) if (![...slots.values()].includes(n)) { id = n; break; }
      if (id === undefined) return;
      slots.set(ev.pointerId, id);
      if (g.soundOn) { unlockAudio(); resumeMusic(); }
    } else if (id === undefined) return; // hover, or a finger that started outside the game
    if (type === 'pointerUp' || type === 'pointerCancel') slots.delete(ev.pointerId);
    // View pixels as the game is fitted now. A screen change before the next step is applied before this input
    // (canonical order), and the game then reads these same view pixels, in recording and in replay alike.
    const p = view(ev);
    const last = pending.at(-1);
    // Several moves of one finger before a step: only the last matters (the runtime reads positions per step).
    if (type === 'pointerMove' && last && last.type === 'pointerMove' && last.pointerId === id) { last.x = p.x; last.y = p.y; return; }
    queue({ frame, type, pointerId: id!, ...p });
  };
  const onKey = (ev: KeyboardEvent) => {
    if (!ev.isTrusted || inPanel(ev.target)) return;
    if ((ev.target as HTMLElement | null)?.tagName === 'INPUT') return; // a text field of the game: not recorded
    ev.stopImmediatePropagation();
    if (!REPLAY_KEYS.includes(ev.code)) return;
    ev.preventDefault();
    if (ev.repeat || menuOpen) return;
    queue({ frame, type: ev.type === 'keydown' ? 'keyDown' : 'keyUp', code: ev.code });
  };
  const onBlur = (ev: Event) => {
    // Only the page losing focus; a button or field losing focus also passes window in the capture phase.
    if (!ev.isTrusted || ev.target !== window) return;
    ev.stopImmediatePropagation();
    queue({ frame, type: 'blur' });
    slots.clear();
  };
  const onVisibility = (ev: Event) => {
    if (!ev.isTrusted) return;
    ev.stopImmediatePropagation();
    if (document.hidden) {
      queue({ frame, type: 'blur' });
      slots.clear();
      pauseMusic();
      if (live()) save(); // progress so far (end: null), in case the page never comes back
    } else if (g.soundOn) resumeMusic();
  };
  const block = (ev: Event) => { if (ev.isTrusted) ev.stopImmediatePropagation(); };
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) window.addEventListener(t, onPointer as EventListener, true);
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKey, true);
  window.addEventListener('blur', onBlur, true);
  document.addEventListener('visibilitychange', onVisibility, true);
  window.addEventListener('deviceorientation', block, true);
  window.addEventListener('wheel', block, { capture: true, passive: true });
  addEventListener('pagehide', () => end('page-closed'));

  const ui = recorderUi({
    mark: (type, note) => {
      const r = live();
      if (!r) return 'off';
      if (r.marks.length >= limits.marks) return 'limit';
      const st = g.gameplayState();
      const m = { id: `m${r.marks.length + 1}`, frame, scene: g.scene.id, run: r.scenes.length - 1, type, ...(note ? { note: note.slice(0, RECORDING_LIMITS.noteChars) } : {}), hash: stateHash(st), state: boundedState(st), inputIndex: r.inputs.length };
      const cost = utf8(JSON.stringify(m)) + 1;
      if (!fits(cost)) { end('limit-bytes'); return 'full'; }
      r.marks.push(m);
      bytes += cost;
      return 'ok';
    },
    stop: () => end('stopped'),
    export: async () => {
      if (!rec || state === 'discarded') return null;
      const outcome = await exportFile(rec);
      if (outcome !== 'cancelled') exported = true;
      return outcome;
    },
    discard: () => {
      if (state === 'recording') end('stopped');
      state = 'discarded';
      let removed = true;
      try { localStorage.removeItem(storeKey(project.app.appId)); } catch { removed = false; }
      // Release the recording itself: nothing in this page can export or save it again.
      rec = null;
      delete window.__bazisazRecording;
      releaseUrls();
      retention = 'none';
      return removed;
    },
    menu: (open) => { menuOpen = open; },
    status: () => ({ state, retention, exported, frame, marks: rec?.marks.length ?? 0, end: rec?.end ?? null }),
  });

  // Fixed steps from the screen's own frames; at most four a frame (a slow phone slows the game, as replay will).
  let acc = 0, then = performance.now();
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    const dt = (now - then) / 1000;
    then = now;
    if (menuOpen || document.hidden) return void g.app.render();
    acc = Math.min(acc + Math.min(dt, 0.25), STEP * MAX_STEPS_PER_FRAME);
    for (let steps = 0; acc >= STEP - 1e-6 && steps < MAX_STEPS_PER_FRAME; steps++) {
      acc -= STEP;
      const c = css();
      const resized = c.width !== lastCss.width || c.height !== lastCss.height;
      // The boundary of frame `frame`: first decide whether this boundary's inputs still fit (ending, if not, before
      // the screen is refitted or any of them reaches the game), then the screen change, then the inputs, then a step.
      let r = live();
      if (r) {
        const count = pending.length + (resized ? 1 : 0);
        let need = resized ? VIEWPORT_BYTES : 0;
        for (const e of pending) need += utf8(JSON.stringify({ ...e, frame })) + 1;
        if (r.inputs.length + count > limits.events) end('limit-events');
        else if (!fits(need)) end('limit-bytes');
        r = live();
      }
      // The screen changed shape: the game is fitted now (as replay will do at this same boundary), not whenever
      // the resize observer gets to it, and the new size is written before this boundary's other inputs.
      if (resized) g.refit();
      if (resized || g.view.width !== lastView.width || g.view.height !== lastView.height) {
        lastCss = c; lastView = { ...g.view };
        if (r) { const v: ReplayInput = { frame, type: 'viewport', css: c, view: { ...g.view } }; r.inputs.push(v); bytes += utf8(JSON.stringify(v)) + 1; }
      }
      for (const e of pending.splice(0)) {
        e.frame = frame;
        if (r) { r.inputs.push(e); bytes += utf8(JSON.stringify(e)) + 1; }
        dispatchReplayInput(g, e, fingers, keys);
      }
      g.stepManualFrame(STEP);
      frame++;
      r = live();
      if (g.scene.id !== lastScene || g.time < lastTime) {
        if (r) {
          const entry = { frame, scene: g.scene.id, reason: g.scene.id !== lastScene ? 'change' as const : 'restart' as const };
          const cost = utf8(JSON.stringify(entry)) + 1;
          if (r.scenes.length >= limits.scenes) end('limit-scenes');
          else if (!fits(cost)) end('limit-bytes');
          else { r.scenes.push(entry); bytes += cost; }
        }
        lastScene = g.scene.id;
      }
      lastTime = g.time;
      r = live();
      if (r && frame % RECORDING_LIMITS.checkEvery === 0) {
        const st = g.gameplayState();
        const h = stateHash(st);
        r.checks.hashes.push(h); // always kept (the end reserve covers it): one hash per 60 committed frames
        bytes += 17;
        if (frame % RECORDING_LIMITS.keyframeEvery === 0 && r.keyframes.length < RECORDING_LIMITS.keyframes) {
          const k = { frame, hash: h, state: boundedState(st) };
          const cost = utf8(JSON.stringify(k)) + 1;
          if (fits(cost)) { r.keyframes.push(k); bytes += cost; } else end('limit-bytes');
        }
      }
      if (live()) {
        if (frame >= limits.frames) end('limit-frames');
        else if (!fits(0)) end('limit-bytes');
      }
    }
    g.app.render();
    ui.tick();
  };
  requestAnimationFrame(loop);
  window.__bazisazRecording = rec ?? undefined;
  window.__bazisazRecorder = { status: () => ({ state, retention, exported, bytes, pending: pending.length, frame }) };
  return g;
}

interface UiHooks {
  mark(type: MarkType, note?: string): MarkResult;
  stop(): void;
  export(): Promise<ExportOutcome | null>;
  discard(): boolean;
  menu(open: boolean): void;
  status(): { state: RecorderState; retention: Retention; exported: boolean; frame: number; marks: number; end: Recording['end'] };
}

const MARK_LABELS: Record<MarkType, string> = {
  'input-problem': 'Tap didn\'t work', 'unexpected-damage': 'Unexpected damage', 'unfair-difficulty': 'Unfair / too hard', 'confusing-objective': 'Confusing goal',
  'visual-problem': 'Looks wrong', 'unclear-feedback': 'Unclear what happened', stuck: 'Stuck', boring: 'Boring', enjoyable: 'Fun moment!', other: 'Other',
};
const MARK_TOAST: Record<MarkResult, string> = { ok: 'Marked', limit: 'Mark limit reached', full: 'Recording full: stopped', off: 'Not recording' };

/** The recorder's own controls: one small button at the top; tapping it pauses the game and opens the panel. */
function recorderUi(h: UiHooks) {
  // Top centre, small: the top edge is usually display-only HUD, so a finger rarely plays there. Top-left covered Last
  // Lamp's timer; bottom-right caught taps on shades rising from the sea (each opened the panel and paused the game).
  // The pill's own touches never reach the game.
  const root = el('div', 'position:fixed;z-index:99999;top:calc(env(safe-area-inset-top,0px) + 4px);left:50%;transform:translateX(-50%);font:600 11px system-ui,sans-serif;user-select:none;-webkit-user-select:none;opacity:.8');
  const pill = el('button', 'border:0;border-radius:14px;padding:4px 9px;background:rgba(20,20,30,.55);color:#fff;font:inherit;min-height:32px;min-width:32px');
  root.append(pill);
  shield(root);
  document.body.append(root);
  let panel: HTMLElement | null = null;
  const close = () => { panel?.remove(); panel = null; h.menu(false); update(); };
  const open = () => {
    const s = h.status();
    if (s.state === 'discarded') return;
    h.menu(true);
    panel = el('div', 'position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center');
    const box = el('div', 'width:100%;max-width:460px;background:#141b2b;color:#eef;border-radius:14px 14px 0 0;padding:14px;font:14px system-ui,sans-serif;max-height:85vh;overflow:auto');
    if (s.state === 'recording') {
      box.append(el('div', 'font-weight:700;margin-bottom:6px', 'Game paused. Mark this moment:'));
      const note = el('input', 'width:100%;box-sizing:border-box;padding:9px;border-radius:8px;border:0;margin:4px 0 8px;font:15px system-ui');
      note.placeholder = 'Optional short note';
      note.maxLength = RECORDING_LIMITS.noteChars;
      const grid = el('div', 'display:grid;grid-template-columns:1fr 1fr;gap:2px');
      for (const t of MARK_TYPES) {
        const b = el('button', t === 'enjoyable' ? BUTTON + ';background:#2f7d4a' : BUTTON, MARK_LABELS[t]);
        b.addEventListener('click', () => { toast(MARK_TOAST[h.mark(t, note.value.trim() || undefined)]); close(); });
        grid.append(b);
      }
      box.append(grid, note);
      const row = el('div', 'display:flex;flex-wrap:wrap;justify-content:space-between;margin-top:8px');
      const resume = el('button', BUTTON, 'Resume');
      resume.addEventListener('click', close);
      const stop = el('button', PRIMARY, 'Stop recording');
      stop.addEventListener('click', () => { h.stop(); close(); open(); });
      row.append(resume, stop);
      box.append(row);
    } else {
      const e = s.end;
      box.append(el('div', 'font-weight:700;margin-bottom:6px', 'Recording stopped'));
      const where = s.retention === 'saved' ? 'Kept on this phone until you discard it.' : 'Not kept on this phone (storage full or unavailable): export it now, or it is lost when you leave.';
      box.append(el('div', 'margin-bottom:8px;opacity:.9', `${Math.floor((e?.frame ?? 0) / 60)} s, ${s.marks} mark(s)${e && !e.complete ? ` — incomplete: ${e.reason}` : ''}. ${where}${s.exported ? ' Exported.' : ''}`));
      const row = el('div', 'display:flex;flex-wrap:wrap');
      const exp = el('button', PRIMARY, 'Export file');
      exp.addEventListener('click', () => { void h.export().then((o) => { if (o) toast(EXPORT_TOAST[o]); }); });
      const disc = el('button', BUTTON, 'Discard');
      disc.addEventListener('click', () => {
        if (!confirm('Discard this recording? It is removed from this phone; files you already exported stay where you saved them.')) return;
        const removed = h.discard();
        toast(removed ? 'Discarded' : 'Discarded here; the saved copy could not be removed');
        close();
        root.remove();
      });
      const resume = el('button', BUTTON, 'Back to game');
      resume.addEventListener('click', close);
      row.append(exp, disc, resume);
      box.append(row);
    }
    panel.append(box);
    shield(panel);
    document.body.append(panel);
  };
  pill.addEventListener('click', () => (panel ? close() : open()));
  let shown = '';
  const update = () => {
    const s = h.status();
    const text = s.state === 'recording' ? `● REC ${Math.floor(s.frame / 3600)}:${String(Math.floor((s.frame / 60) % 60)).padStart(2, '0')}${s.marks ? ` · ${s.marks}` : ''}` : s.retention === 'saved' ? '■ Saved' : '■ Not saved';
    if (text !== shown) { pill.textContent = text; shown = text; pill.style.color = s.state === 'recording' ? '#ff8080' : '#fff'; }
  };
  update();
  return { root, update, tick: update };
}
