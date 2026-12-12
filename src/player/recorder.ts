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
type EndReason = 'stopped' | 'limit-frames' | 'limit-events' | 'limit-bytes' | 'page-closed' | 'error';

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
      bytes += key.length + value.length;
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

function download(rec: Recording): void {
  const name = `${(rec.project.name || 'game').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game'}-recording-${rec.id}.json`;
  const blob = new Blob([JSON.stringify(rec)], { type: 'application/json' });
  const file = typeof File === 'function' ? new File([blob], name, { type: 'application/json' }) : null;
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  if (file && nav.canShare?.({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
    void navigator.share({ files: [file], title: name }).catch(() => saveAs(blob, name));
  } else saveAs(blob, name);
}
function saveAs(blob: Blob, name: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

/** A recording left from last time (stopped, or the page closed): offered for export or discarding first. */
async function offerSaved(appId: string): Promise<void> {
  let text: string | null = null;
  try { text = localStorage.getItem(storeKey(appId)); } catch { /* none */ }
  if (!text) return;
  let rec: Recording | null = null;
  try { rec = JSON.parse(text) as Recording; } catch { /* broken: discarded below */ }
  await new Promise<void>((done) => {
    const forget = () => { try { localStorage.removeItem(storeKey(appId)); } catch { /* none */ } };
    if (!rec || rec.format !== RECORDING_FORMAT) { forget(); done(); return; }
    const mins = Math.floor((rec.end?.frame ?? 0) / 3600), secs = Math.floor(((rec.end?.frame ?? 0) / 60) % 60);
    const c = card('Saved recording', `A recording of ${mins}:${String(secs).padStart(2, '0')} with ${rec.marks.length} mark(s) is kept on this phone.\nExport it to send it, or discard it.`, [
      { text: 'Discard', onClick: () => { forget(); c.remove(); done(); } },
      { text: 'Export file', primary: true, onClick: () => download(rec!) },
      { text: 'Keep & continue', onClick: () => { c.remove(); done(); } },
    ]);
  });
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

/**
 * Starts the game with recording when the player agrees (or normally when not). Returns the Game.
 * `base` are the options the player would use anyway (fill, ads); recording adds the manual clock, seed and settings.
 */
export async function startRecordingPlayer(project: GameProject, mount: HTMLElement, base: GameOptions): Promise<Game> {
  await offerSaved(project.app.appId);
  if (!(await consent())) return Game.create(project, mount, base);

  const reducedMotion = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const seed = freshSeed();
  const storage = storageSnapshot(project.app.appId);
  const hash = await projectHash(window.__GAME_PROJECT__ ?? project);
  const g = await Game.create(project, mount, { ...base, manualClock: true, lighten: false, seed, deterministic: true, reducedMotion });
  g.fakePads = []; // gamepads are not recorded: none reach the game
  const css = () => ({ width: window.innerWidth, height: window.innerHeight });
  const rec: Recording = {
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

  let frame = 0, bytes = JSON.stringify(rec).length, recording = true, menuOpen = false;
  let lastScene = g.scene.id, lastTime = g.time, lastCss = css(), lastView = { ...g.view };
  const pending: ReplayInput[] = [];
  const fingers = new Map<number, HeldPointer>(), keys = new Set<string>();
  const slots = new Map<number, number>(); // native pointer id → 1..10

  const end = (reason: EndReason) => {
    if (!recording) return;
    recording = false;
    rec.end = { frame, reason, complete: reason === 'stopped' || reason === 'page-closed', finalHash: stateHash(g.gameplayState()) };
    save();
    ui.update();
  };
  const save = () => { try { localStorage.setItem(storeKey(project.app.appId), JSON.stringify(rec)); } catch { rec.unsupported.push('could not keep the recording on this phone (storage full)'); } };
  const add = (e: ReplayInput) => {
    if (!recording) return;
    if (rec.inputs.length >= RECORDING_LIMITS.events) return end('limit-events');
    bytes += JSON.stringify(e).length + 1;
    if (bytes > RECORDING_LIMITS.bytes) return end('limit-bytes');
    rec.inputs.push(e);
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
    const p = view(ev);
    const last = pending.at(-1);
    // Several moves of one finger before a step: only the last matters (the runtime reads positions per step).
    if (type === 'pointerMove' && last && last.type === 'pointerMove' && last.pointerId === id) { last.x = p.x; last.y = p.y; return; }
    pending.push({ frame, type, pointerId: id!, ...p });
  };
  const onKey = (ev: KeyboardEvent) => {
    if (!ev.isTrusted || inPanel(ev.target)) return;
    if ((ev.target as HTMLElement | null)?.tagName === 'INPUT') return; // a text field of the game: not recorded
    ev.stopImmediatePropagation();
    if (!REPLAY_KEYS.includes(ev.code)) return;
    ev.preventDefault();
    if (ev.repeat || menuOpen) return;
    pending.push({ frame, type: ev.type === 'keydown' ? 'keyDown' : 'keyUp', code: ev.code });
  };
  const onBlur = (ev: Event) => {
    // Only the page losing focus; a button or field losing focus also passes window in the capture phase.
    if (!ev.isTrusted || ev.target !== window) return;
    ev.stopImmediatePropagation();
    pending.push({ frame, type: 'blur' });
    slots.clear();
  };
  const onVisibility = (ev: Event) => {
    if (!ev.isTrusted) return;
    ev.stopImmediatePropagation();
    if (document.hidden) {
      pending.push({ frame, type: 'blur' });
      slots.clear();
      pauseMusic();
      if (recording) save();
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
  addEventListener('pagehide', () => { if (recording) end('page-closed'); });

  const ui = recorderUi({
    mark: (type, note) => {
      if (!recording || rec.marks.length >= RECORDING_LIMITS.marks) return false;
      const state = g.gameplayState();
      rec.marks.push({ id: `m${rec.marks.length + 1}`, frame, scene: g.scene.id, run: rec.scenes.length - 1, type, ...(note ? { note: note.slice(0, RECORDING_LIMITS.noteChars) } : {}), hash: stateHash(state), state: boundedState(state), inputIndex: rec.inputs.length });
      bytes += 4000;
      return true;
    },
    stop: () => end('stopped'),
    export: () => download(rec),
    discard: () => { try { localStorage.removeItem(storeKey(project.app.appId)); } catch { /* none */ } },
    menu: (open) => { menuOpen = open; },
    status: () => ({ recording, frame, marks: rec.marks.length, end: rec.end }),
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
      // The screen changed shape: the game is fitted now (as replay will do at this same boundary), not whenever
      // the resize observer gets to it, and the new size is written before this step's inputs.
      if (c.width !== lastCss.width || c.height !== lastCss.height) g.refit();
      if (c.width !== lastCss.width || c.height !== lastCss.height || g.view.width !== lastView.width || g.view.height !== lastView.height) {
        lastCss = c; lastView = { ...g.view };
        add({ frame, type: 'viewport', css: c, view: { ...g.view } });
      }
      for (const e of pending.splice(0)) {
        e.frame = frame;
        add(e);
        dispatchReplayInput(g, e, fingers, keys);
      }
      g.stepManualFrame(STEP);
      frame++;
      if (g.scene.id !== lastScene || g.time < lastTime) {
        if (recording) rec.scenes.push({ frame, scene: g.scene.id, reason: g.scene.id !== lastScene ? 'change' : 'restart' });
        lastScene = g.scene.id;
      }
      lastTime = g.time;
      if (recording && frame % RECORDING_LIMITS.checkEvery === 0) {
        const state = g.gameplayState();
        const h = stateHash(state);
        rec.checks.hashes.push(h);
        bytes += 18;
        if (frame % RECORDING_LIMITS.keyframeEvery === 0 && rec.keyframes.length < RECORDING_LIMITS.keyframes) {
          const kept = boundedState(state);
          bytes += JSON.stringify(kept).length;
          rec.keyframes.push({ frame, hash: h, state: kept });
        }
        if (frame >= RECORDING_LIMITS.frames) end('limit-frames');
        else if (bytes > RECORDING_LIMITS.bytes) end('limit-bytes');
      }
    }
    g.app.render();
    ui.tick();
  };
  requestAnimationFrame(loop);
  window.__bazisazRecording = rec;
  return g;
}

declare global {
  interface Window { __bazisazRecording?: Recording }
}

interface UiHooks {
  mark(type: MarkType, note?: string): boolean;
  stop(): void;
  export(): void;
  discard(): void;
  menu(open: boolean): void;
  status(): { recording: boolean; frame: number; marks: number; end: Recording['end'] };
}

const MARK_LABELS: Record<MarkType, string> = {
  'input-problem': 'Tap didn\'t work', 'unexpected-damage': 'Unexpected damage', 'unfair-difficulty': 'Unfair / too hard', 'confusing-objective': 'Confusing goal',
  'visual-problem': 'Looks wrong', 'unclear-feedback': 'Unclear what happened', stuck: 'Stuck', boring: 'Boring', enjoyable: 'Fun moment!', other: 'Other',
};

/** The recorder's own controls: one small button in a top corner; tapping it pauses the game and opens the panel. */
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
    h.menu(true);
    const s = h.status();
    panel = el('div', 'position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center');
    const box = el('div', 'width:100%;max-width:460px;background:#141b2b;color:#eef;border-radius:14px 14px 0 0;padding:14px;font:14px system-ui,sans-serif;max-height:85vh;overflow:auto');
    if (s.recording) {
      box.append(el('div', 'font-weight:700;margin-bottom:6px', 'Game paused. Mark this moment:'));
      const note = el('input', 'width:100%;box-sizing:border-box;padding:9px;border-radius:8px;border:0;margin:4px 0 8px;font:15px system-ui');
      note.placeholder = 'Optional short note';
      note.maxLength = RECORDING_LIMITS.noteChars;
      const grid = el('div', 'display:grid;grid-template-columns:1fr 1fr;gap:2px');
      for (const t of MARK_TYPES) {
        const b = el('button', t === 'enjoyable' ? BUTTON + ';background:#2f7d4a' : BUTTON, MARK_LABELS[t]);
        b.addEventListener('click', () => { const ok = h.mark(t, note.value.trim() || undefined); toast(ok ? 'Marked' : 'Mark limit reached'); close(); });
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
      box.append(el('div', 'margin-bottom:8px;opacity:.9', `${Math.floor((e?.frame ?? 0) / 60)} s, ${s.marks} mark(s)${e && !e.complete ? ` — incomplete: ${e.reason}` : ''}. Kept on this phone until you discard it.`));
      const row = el('div', 'display:flex;flex-wrap:wrap');
      const exp = el('button', PRIMARY, 'Export file');
      exp.addEventListener('click', () => h.export());
      const disc = el('button', BUTTON, 'Discard');
      disc.addEventListener('click', () => { if (confirm('Discard this recording?')) { h.discard(); toast('Discarded'); close(); } });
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
  const toast = (text: string) => {
    const t = el('div', 'position:fixed;z-index:100001;left:50%;top:40%;transform:translateX(-50%);background:#000c;color:#fff;padding:8px 14px;border-radius:10px;font:600 15px system-ui;pointer-events:none', text);
    document.body.append(t);
    setTimeout(() => t.remove(), 900);
  };
  let shown = '';
  const update = () => {
    const s = h.status();
    const text = s.recording ? `● REC ${Math.floor(s.frame / 3600)}:${String(Math.floor((s.frame / 60) % 60)).padStart(2, '0')}${s.marks ? ` · ${s.marks}` : ''}` : '■ Saved';
    if (text !== shown) { pill.textContent = text; shown = text; pill.style.color = s.recording ? '#ff8080' : '#fff'; }
  };
  update();
  return { root, update, tick: update };
}
