/**
 * M3.C: what the official laboratory, the recording player and replay share, so that a recorded session and its
 * replay put exactly the same events into the game: one input dispatcher (the lab's, moved here unchanged), one
 * gameplay-state hash, and the recording format's limits and types. Data only: nothing here runs recorded text.
 */
import type { Game, GameplayState } from './Game';

/** Format of a recording file (docs/agents/replay.md). */
export const RECORDING_FORMAT = 'bazisaz-recording/1';

/** Bounds of one recording; reaching one ends recording (marked incomplete), never silently drops input. */
export const RECORDING_LIMITS = {
  /** 20 minutes at 60 steps a second. */
  frames: 72000,
  events: 20000,
  marks: 64,
  noteChars: 200,
  /** One gameplay-state hash every so many frames. */
  checkEvery: 60,
  /** Full states kept for diffing at a divergence: every `keyframeEvery` frames, at most `keyframes`. */
  keyframeEvery: 600,
  keyframes: 24,
  /** Objects kept in a full state (a mark or keyframe); more are counted, not kept. */
  stateObjects: 96,
  storageBytes: 64 * 1024,
  /** The whole file as JSON text. */
  bytes: 3 * 1024 * 1024,
  /** Fingers tracked at once (as the runtime). */
  pointers: 10,
  /** Native inputs waiting for the next step; more ends the recording (limit-pending) rather than dropping any. */
  pendingEvents: 256,
  /** Scene changes and restarts kept. */
  scenes: 10000,
  /** Bytes kept free for what ending writes (the last checkpoint hash and the end record). */
  endReserveBytes: 512,
};

/** Bounds of a stored display state (a mark's or keyframe's). The checkpoint hash is always of the full state. */
export const STORED_STATE = { objects: RECORDING_LIMITS.stateObjects, variables: 256, text: 64, values: 64, chars: 200 };

/** Keys a recording carries (the lab's keys). */
export const REPLAY_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyX', 'ShiftLeft', 'ShiftRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyE', 'KeyF', 'KeyP', 'KeyQ', 'KeyR', 'KeyM', 'Enter', 'Escape', 'Digit1', 'Digit2', 'Digit3'];

export const MARK_TYPES = ['input-problem', 'unexpected-damage', 'unfair-difficulty', 'confusing-objective', 'visual-problem', 'unclear-feedback', 'stuck', 'boring', 'enjoyable', 'other'] as const;
export type MarkType = (typeof MARK_TYPES)[number];

/** One input as the simulation receives it, at the boundary before frame `frame` is stepped. View pixels. */
export type ReplayInput =
  | { frame: number; type: 'tap'; x: number; y: number }
  | { frame: number; type: 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerCancel'; pointerId: number; x: number; y: number; space?: 'view' | 'world' | 'css' }
  | { frame: number; type: 'keyDown' | 'keyUp'; code: string }
  | { frame: number; type: 'blur' }
  | { frame: number; type: 'viewport'; css: { width: number; height: number }; view: { width: number; height: number } };

export interface HeldPointer { pointerId: number; x: number; y: number; space?: string }

/**
 * Puts one input into the game, exactly as the laboratory always has (synthetic pointer events through the canvas
 * rectangle; keys on the body). `fingers` and `keys` are the held state, updated in place. A viewport input is not
 * dispatched here (the caller resizes the page, then calls Game.refit).
 */
export function dispatchReplayInput(g: Game, e: ReplayInput, fingers: Map<number, HeldPointer>, keys: Set<string>): void {
  const mount = document.getElementById('game')!;
  if (e.type === 'tap') {
    const rect = g.app.canvas.getBoundingClientRect();
    const clientX = rect.left + e.x * rect.width / g.view.width;
    const clientY = rect.top + e.y * rect.height / g.view.height;
    const init = { pointerId: 1, pointerType: 'touch', isPrimary: true, clientX, clientY, button: 0, bubbles: true, cancelable: true };
    mount.dispatchEvent(new PointerEvent('pointerdown', { ...init, buttons: 1 }));
    window.dispatchEvent(new PointerEvent('pointerup', { ...init, buttons: 0 }));
  } else if (e.type === 'pointerDown' || e.type === 'pointerMove' || e.type === 'pointerUp' || e.type === 'pointerCancel') {
    const rect = g.app.canvas.getBoundingClientRect();
    const p = e.space === 'world' ? g.worldToScreen(e) : e;
    const clientX = rect.left + (e.space === 'css' ? e.x : p.x * rect.width / g.view.width);
    const clientY = rect.top + (e.space === 'css' ? e.y : p.y * rect.height / g.view.height);
    const down = e.type === 'pointerDown', ending = e.type === 'pointerUp' || e.type === 'pointerCancel';
    const target = down ? mount : window;
    const type = { pointerDown: 'pointerdown', pointerMove: 'pointermove', pointerUp: 'pointerup', pointerCancel: 'pointercancel' }[e.type];
    target.dispatchEvent(new PointerEvent(type, { pointerId: e.pointerId, pointerType: 'touch', isPrimary: fingers.size === 0 || fingers.keys().next().value === e.pointerId, clientX, clientY, button: 0, buttons: ending ? 0 : 1, bubbles: true, cancelable: true }));
    if (ending) fingers.delete(e.pointerId);
    else fingers.set(e.pointerId, { pointerId: e.pointerId, x: e.x, y: e.y, space: e.space });
  } else if (e.type === 'keyDown' || e.type === 'keyUp') {
    const down = e.type === 'keyDown';
    const repeat = down && keys.has(e.code);
    document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: e.code, key: e.code === 'Space' ? ' ' : e.code, repeat, bubbles: true, cancelable: true }));
    if (down) keys.add(e.code);
    else keys.delete(e.code);
  } else if (e.type === 'blur') {
    // Focus lost (another app, a notification): the runtime lets go of every finger and key, as on a phone.
    window.dispatchEvent(new Event('blur'));
    fingers.clear();
    keys.clear();
  }
}

/** cyrb53: a fast 53-bit string hash, as hex. Equal text gives an equal hash in every browser and in Node. */
export function textHash(text: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

/** The hash a checkpoint carries: of the canonical gameplay state's JSON text. */
export function stateHash(state: GameplayState): string {
  return textHash(JSON.stringify(state));
}

/**
 * A state cut to a bounded size for a mark or keyframe: at most STORED_STATE objects, variables, texts, values per
 * object and characters per text. What was cut is counted (objectsOmitted, truncated), never silently dropped. A state
 * within the bounds is returned as it is. For display and diffs only: hashes are of the full state.
 */
export function boundedState(state: GameplayState): GameplayState & { objectsOmitted?: number; truncated?: Record<string, number> } {
  const B = STORED_STATE;
  const long = (v: unknown) => typeof v === 'string' && v.length > B.chars;
  const fits = state.objects.length <= B.objects && state.variables.length <= B.variables && state.text.length <= B.text
    && !state.variables.some(([, v]) => long(v)) && !state.text.some(([, v]) => long(v))
    && state.objects.every((o) => !long(o[1]) && (o[11] as unknown[][]).length <= B.values && !(o[11] as unknown[][]).some(([, v]) => long(v)));
  if (fits) return state;
  const cut: Record<string, number> = {};
  const count = (k: string, n: number) => { if (n > 0) cut[k] = (cut[k] ?? 0) + n; };
  const str = <V>(v: V): V => (long(v) ? (count('chars', 1), `${(v as string).slice(0, B.chars)}…` as V) : v);
  const pairs = <V>(list: [string, V][], max: number, key: string): [string, V][] => { count(key, list.length - max); return list.slice(0, max).map(([k, v]) => [str(k), str(v)]); };
  const n = state.objects.length;
  const objects = state.objects.slice(0, B.objects).map((o) => [...o.slice(0, 1), str(o[1]), ...o.slice(2, 11), pairs(o[11] as [string, unknown][], B.values, 'values')]);
  const out: GameplayState & { objectsOmitted?: number; truncated?: Record<string, number> } = {
    ...state, variables: pairs(state.variables, B.variables, 'variables'), text: pairs(state.text, B.text, 'text'), objects,
  };
  if (n > B.objects) out.objectsOmitted = n - B.objects;
  if (Object.keys(cut).length) out.truncated = cut;
  return out;
}
