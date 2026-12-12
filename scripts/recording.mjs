// M3.C: recordings (bazisaz-recording/1) — untrusted-file validation, deterministic replay with checkpoint
// comparison, mark inspection and regression proposals. Data only: nothing in a recording is executed; notes are
// shown as the player's words, never followed. Format and contract: docs/agents/replay.md.
import { createHash } from 'node:crypto';

export const RECORDING_FORMAT = 'bazisaz-recording/1';
export const REGRESSION_FORMAT = 'bazisaz-regression/1';
/** Same bounds as src/runtime/replay.ts RECORDING_LIMITS, plus the import and replay-work bounds. */
export const RECORDING_LIMITS = { frames: 72000, events: 20000, marks: 64, noteChars: 200, checkEvery: 60, keyframeEvery: 600, keyframes: 24, scenes: 10000, stateObjects: 96, storageBytes: 64 * 1024, bytes: 3 * 1024 * 1024, pointers: 10, importBytes: 8 * 1024 * 1024, depth: 12, replayFrames: 72000, chunkFrames: 600, inspectWindowFrames: 600 };
export const REPLAY_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyX', 'ShiftLeft', 'ShiftRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyE', 'KeyF', 'KeyP', 'KeyQ', 'KeyR', 'KeyM', 'Enter', 'Escape', 'Digit1', 'Digit2', 'Digit3'];
export const MARK_TYPES = ['input-problem', 'unexpected-damage', 'unfair-difficulty', 'confusing-objective', 'visual-problem', 'unclear-feedback', 'stuck', 'boring', 'enjoyable', 'other'];
const END_REASONS = ['stopped', 'limit-frames', 'limit-events', 'limit-pending', 'limit-bytes', 'limit-scenes', 'page-closed', 'error'];
const POINTER = ['pointerDown', 'pointerMove', 'pointerUp', 'pointerCancel'];
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** cyrb53, identical to src/runtime/replay.ts textHash. */
export function textHash(text, seed = 0) {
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

/** The identity a recording player gives a project (sha256 of its JSON text, or cyrb53 where SubtleCrypto was missing). */
export function projectIdentity(project, algorithm = 'sha256') {
  const text = JSON.stringify(project);
  return { algorithm, value: algorithm === 'sha256' ? createHash('sha256').update(text).digest('hex') : textHash(text) };
}
/** The identity of a player page (what a recording-enabled export carries as __BAZISAZ_BUILD__.playerHash). */
export const playerIdentity = (playerHtml) => textHash(playerHtml);

// ---------------- validation (the file is untrusted) ----------------

/** Work bounds of one validation (an 8 MiB file cannot need more; anything past them is refused, not walked). */
const VALIDATION = { nodes: 600000, keysPerObject: 4096, stringChars: 65536, errors: 20 };
/** Bounds of a stored (display) state: a mark's or keyframe's. Same as src/runtime/replay.ts boundedState. */
const STATE_BOUNDS = { objects: 96, variables: 256, text: 64, values: 64, chars: 200 };

function walk(root, errors) {
  // Iterative, with a node budget and an error cap: a hostile file costs at most VALIDATION.nodes steps.
  const stack = [[root, 0, '$']];
  let nodes = 0;
  while (stack.length) {
    if (errors.length >= VALIDATION.errors) return;
    const [value, depth, path] = stack.pop();
    if (++nodes > VALIDATION.nodes) { errors.push({ path: '$', message: `more than ${VALIDATION.nodes} values in the file` }); return; }
    if (depth > RECORDING_LIMITS.depth) { errors.push({ path, message: `nested deeper than ${RECORDING_LIMITS.depth} levels` }); continue; }
    if (Array.isArray(value)) {
      if (value.length > VALIDATION.nodes) { errors.push({ path, message: 'array too long' }); return; }
      for (let i = value.length - 1; i >= 0; i--) stack.push([value[i], depth + 1, `${path}[${i}]`]);
    } else if (value && typeof value === 'object') {
      const keys = Object.keys(value);
      if (keys.length > VALIDATION.keysPerObject) { errors.push({ path, message: `more than ${VALIDATION.keysPerObject} fields` }); continue; }
      for (const k of keys) {
        if (FORBIDDEN_KEYS.has(k)) errors.push({ path: `${path}.${k}`, message: 'forbidden key' });
        else stack.push([value[k], depth + 1, `${path}.${k}`]);
      }
    } else if (typeof value === 'number' && !Number.isFinite(value)) errors.push({ path, message: 'not a finite number' });
    else if (typeof value === 'string' && value.length > VALIDATION.stringChars) errors.push({ path, message: `text longer than ${VALIDATION.stringChars} characters` });
    else if (value !== null && !['number', 'string', 'boolean'].includes(typeof value)) errors.push({ path, message: 'not JSON data' });
  }
}

const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const isObj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const isHash = (h) => typeof h === 'string' && /^[0-9a-f]{14}$/.test(h);
const isScalar = (v) => typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v));
const only = (o, allowed, path, errors) => { for (const k of Object.keys(o)) if (!allowed.includes(k)) errors.push({ path: `${path}.${k}`, message: 'unknown field' }); };
const size = (s, path, errors) => {
  if (!isObj(s) || !isInt(s.width, 1, 20000) || !isInt(s.height, 1, 20000)) errors.push({ path, message: 'must be {width,height} whole pixels from 1 to 20000' });
  else only(s, ['width', 'height'], path, errors);
};
const pairs = (a, max, valueOk) => Array.isArray(a) && a.length <= max && a.every((p) => Array.isArray(p) && p.length === 2 && typeof p[0] === 'string' && p[0].length <= STATE_BOUNDS.chars + 1 && valueOk(p[1]));

/** The shape of a stored display state (a mark's or keyframe's), as boundedState makes it. */
export function validStoredState(s) {
  if (!isObj(s)) return 'must be a state object';
  const extra = Object.keys(s).filter((k) => !['scene', 'time', 'rng', 'variables', 'text', 'camera', 'objects', 'objectsOmitted', 'truncated'].includes(k));
  if (extra.length) return `unknown fields ${extra.slice(0, 3).join(', ')}`;
  if (typeof s.scene !== 'string' || s.scene.length > 200 || !isScalar(s.time) || (typeof s.time === 'string' && s.time.length > 20)) return 'scene and time';
  if (!isObj(s.rng) || !isInt(s.rng.state, 0, 0xffffffff) || !isInt(s.rng.draws, 0, Number.MAX_SAFE_INTEGER)) return 'rng';
  if (!pairs(s.variables, STATE_BOUNDS.variables, (v) => isScalar(v) && (typeof v !== 'string' || v.length <= STATE_BOUNDS.chars + 1)) || !pairs(s.text, STATE_BOUNDS.text, (v) => typeof v === 'string' && v.length <= STATE_BOUNDS.chars + 1)) return 'variables or text';
  if (!Array.isArray(s.camera) || s.camera.length > 4 || !s.camera.every(isScalar)) return 'camera';
  if (!Array.isArray(s.objects) || s.objects.length > STATE_BOUNDS.objects) return `objects (at most ${STATE_BOUNDS.objects})`;
  for (const o of s.objects) {
    if (!Array.isArray(o) || o.length !== 12 || !isInt(o[0], 0, Number.MAX_SAFE_INTEGER) || typeof o[1] !== 'string' || o[1].length > STATE_BOUNDS.chars + 1) return 'an object row';
    if (!o.slice(2, 10).every(isScalar) || !(o[10] === 0 || o[10] === 1) || !pairs(o[11], STATE_BOUNDS.values, isScalar)) return 'an object row';
  }
  if (s.objectsOmitted !== undefined && !isInt(s.objectsOmitted, 1, 10000000)) return 'objectsOmitted';
  if (s.truncated !== undefined && (!isObj(s.truncated) || !Object.entries(s.truncated).every(([k, v]) => ['variables', 'text', 'values', 'chars'].includes(k) && isInt(v, 1, 10000000)))) return 'truncated';
  return null;
}

/**
 * Checks a recording before anything uses it. `input` is the file's text (or an already parsed object). Returns
 * { ok, errors, recording }. Never throws on bad data. Bounded work (VALIDATION) and at most 20 errors.
 */
export function validateRecording(input) {
  const errors = [];
  let rec = input;
  if (typeof input === 'string' || Buffer.isBuffer(input)) {
    const text = String(input);
    if (Buffer.byteLength(text) > RECORDING_LIMITS.importBytes) return { ok: false, errors: [{ path: '$', message: `file larger than ${RECORDING_LIMITS.importBytes} bytes` }] };
    try { rec = JSON.parse(text); } catch (e) { return { ok: false, errors: [{ path: '$', message: `not JSON: ${e.message.slice(0, 120)}` }] }; }
  }
  if (!isObj(rec)) return { ok: false, errors: [{ path: '$', message: 'must be a JSON object' }] };
  walk(rec, errors);
  if (errors.length) return { ok: false, errors: errors.slice(0, VALIDATION.errors) };
  const fail = () => ({ ok: false, errors: errors.slice(0, VALIDATION.errors) });
  only(rec, ['format', 'id', 'createdAt', 'project', 'build', 'settings', 'viewport', 'storage', 'inputs', 'scenes', 'checks', 'keyframes', 'marks', 'unsupported', 'end'], '$', errors);
  if (rec.format !== RECORDING_FORMAT) errors.push({ path: '$.format', message: `must be "${RECORDING_FORMAT}"` });
  if (typeof rec.id !== 'string' || !/^[0-9a-z-]{1,64}$/.test(rec.id)) errors.push({ path: '$.id', message: 'must be a short id of letters, digits and dashes' });
  if (typeof rec.createdAt !== 'string' || rec.createdAt.length > 40) errors.push({ path: '$.createdAt', message: 'must be an ISO time' });
  const p = rec.project;
  if (!isObj(p) || typeof p.name !== 'string' || p.name.length > 200 || typeof p.appId !== 'string' || p.appId.length > 200 || !isObj(p.hash) || !['sha256', 'cyrb53'].includes(p.hash.algorithm) || typeof p.hash.value !== 'string' || !/^[0-9a-f]{14,64}$/.test(p.hash.value)) errors.push({ path: '$.project', message: 'must be {name, appId, hash:{algorithm sha256|cyrb53, value hex}}' });
  if (rec.build !== null && (!isObj(rec.build) || !isHash(rec.build.playerHash) || (rec.build.engine !== undefined && (typeof rec.build.engine !== 'string' || rec.build.engine.length > 80)))) errors.push({ path: '$.build', message: 'must be null or {playerHash, engine?}' });
  const st = rec.settings;
  if (!isObj(st) || !isInt(st.seed, 0, 0xffffffff) || st.deterministic !== true || typeof st.stepSeconds !== 'number' || Math.abs(st.stepSeconds - 1 / 60) > 1e-12 || typeof st.reducedMotion !== 'boolean' || typeof st.fill !== 'boolean' || st.lighten !== false || typeof st.startScene !== 'string' || st.startScene.length > 200) errors.push({ path: '$.settings', message: 'must be {seed 0..2^32-1, deterministic true, stepSeconds 1/60, reducedMotion, fill, lighten false, startScene}' });
  else only(st, ['seed', 'deterministic', 'stepSeconds', 'reducedMotion', 'fill', 'lighten', 'startScene'], '$.settings', errors);
  if (!isObj(rec.viewport)) errors.push({ path: '$.viewport', message: 'must be {css, view}' });
  else { size(rec.viewport.css, '$.viewport.css', errors); size(rec.viewport.view, '$.viewport.view', errors); only(rec.viewport, ['css', 'view'], '$.viewport', errors); }
  const s = rec.storage;
  if (!isObj(s) || s.policy !== 'snapshot' || typeof s.complete !== 'boolean' || !isObj(s.entries)) errors.push({ path: '$.storage', message: 'must be {policy:"snapshot", complete, entries}' });
  else {
    only(s, ['policy', 'complete', 'entries'], '$.storage', errors);
    let bytes = 0;
    const prefix = isObj(p) ? `save:${p.appId}:` : 'save:';
    for (const [k, v] of Object.entries(s.entries)) {
      bytes += Buffer.byteLength(k) + (typeof v === 'string' ? Buffer.byteLength(v) : 0);
      if (!k.startsWith(prefix) || typeof v !== 'string') { errors.push({ path: '$.storage.entries', message: `key "${k.slice(0, 60)}" is not one of this game's saved values` }); break; }
    }
    if (bytes > RECORDING_LIMITS.storageBytes) errors.push({ path: '$.storage', message: `saved values larger than ${RECORDING_LIMITS.storageBytes} bytes` });
  }
  // The end: null while still recording; otherwise the committed boundary everything else must agree with.
  const ended = isObj(rec.end);
  if (rec.end !== null && (!ended || !isInt(rec.end.frame, 0, RECORDING_LIMITS.frames) || !END_REASONS.includes(rec.end.reason) || typeof rec.end.complete !== 'boolean' || !isHash(rec.end.finalHash))) errors.push({ path: '$.end', message: 'must be null (still recording) or {frame, reason, complete, finalHash}' });
  else if (ended) {
    only(rec.end, ['frame', 'reason', 'complete', 'finalHash'], '$.end', errors);
    if (rec.end.complete !== (rec.end.reason === 'stopped')) errors.push({ path: '$.end.complete', message: 'complete is true exactly when the player stopped the recording (reason "stopped")' });
  }
  if (errors.length) return fail();
  const endFrame = ended ? rec.end.frame : RECORDING_LIMITS.frames;
  // Inputs: ordered by frame, all before the end boundary; a screen change leads the inputs of its frame.
  if (!Array.isArray(rec.inputs) || rec.inputs.length > RECORDING_LIMITS.events) return errors.push({ path: '$.inputs', message: `must be an array of at most ${RECORDING_LIMITS.events} inputs` }), fail();
  {
    let last = 0, lastType = null;
    const held = new Set();
    const inputMax = ended ? endFrame - 1 : endFrame;
    for (let i = 0; i < rec.inputs.length && errors.length < VALIDATION.errors; i++) {
      const e = rec.inputs[i], at = `$.inputs[${i}]`;
      if (!isObj(e) || !isInt(e.frame, last, inputMax)) { errors.push({ path: at, message: `frame must be a whole number from ${last} (inputs in order) to ${inputMax} (before the end frame)` }); continue; }
      if (e.type === 'viewport' && e.frame === last && i > 0 && lastType !== 'viewport') errors.push({ path: at, message: 'a screen change must come before the other inputs of its frame' });
      if (e.frame !== last) lastType = null;
      last = e.frame;
      lastType = e.type;
      if (POINTER.includes(e.type)) {
        only(e, ['frame', 'type', 'pointerId', 'x', 'y'], at, errors);
        if (!isInt(e.pointerId, 1, RECORDING_LIMITS.pointers)) errors.push({ path: at, message: 'pointerId must be 1 to 10' });
        if (typeof e.x !== 'number' || typeof e.y !== 'number' || Math.abs(e.x) > 50000 || Math.abs(e.y) > 50000) errors.push({ path: at, message: 'x, y must be numbers within ±50000 view pixels' });
        if (e.type === 'pointerDown') { if (held.has(e.pointerId)) errors.push({ path: at, message: `finger ${e.pointerId} goes down while already down` }); held.add(e.pointerId); }
        else if (!held.has(e.pointerId)) errors.push({ path: at, message: `finger ${e.pointerId} moves or lifts without being down` });
        else if (e.type !== 'pointerMove') held.delete(e.pointerId);
      } else if (e.type === 'keyDown' || e.type === 'keyUp') {
        only(e, ['frame', 'type', 'code'], at, errors);
        if (!REPLAY_KEYS.includes(e.code)) errors.push({ path: at, message: 'unsupported key code' });
      } else if (e.type === 'blur') { only(e, ['frame', 'type'], at, errors); held.clear(); }
      else if (e.type === 'viewport') { only(e, ['frame', 'type', 'css', 'view'], at, errors); size(e.css, `${at}.css`, errors); size(e.view, `${at}.view`, errors); }
      else errors.push({ path: at, message: 'type must be pointerDown/Move/Up/Cancel, keyDown/Up, blur or viewport' });
    }
  }
  // Scene history: starts at frame 0, in frame order, inside the recording.
  const scenesOk = Array.isArray(rec.scenes) && rec.scenes.length >= 1 && rec.scenes.length <= RECORDING_LIMITS.scenes
    && rec.scenes.every((x, i) => isObj(x) && isInt(x.frame, i ? rec.scenes[i - 1].frame : 0, endFrame) && typeof x.scene === 'string' && x.scene.length <= 200 && ['start', 'change', 'restart'].includes(x.reason) && Object.keys(x).length === 3)
    && rec.scenes[0].frame === 0 && rec.scenes[0].reason === 'start';
  if (!scenesOk) errors.push({ path: '$.scenes', message: `must list at most ${RECORDING_LIMITS.scenes} {frame, scene, reason start|change|restart}, from frame 0, in order` });
  // Checkpoints: exactly one hash per 60 committed frames of a finished recording (none may be missing or extra).
  const c = rec.checks;
  const wantChecks = Math.floor(endFrame / RECORDING_LIMITS.checkEvery);
  if (!isObj(c) || c.every !== RECORDING_LIMITS.checkEvery || !Array.isArray(c.hashes) || !c.hashes.every(isHash) || (ended ? c.hashes.length !== wantChecks : c.hashes.length > wantChecks)) {
    errors.push({ path: '$.checks', message: ended ? `must be {every: ${RECORDING_LIMITS.checkEvery}, hashes}: exactly ${wantChecks} checkpoint hashes for ${endFrame} frames (found ${Array.isArray(c?.hashes) ? c.hashes.length : 'none'})` : `must be {every: ${RECORDING_LIMITS.checkEvery}, hashes: hex strings}` });
  } else only(c, ['every', 'hashes'], '$.checks', errors);
  // Keyframes: on their schedule, in order, each agreeing with the checkpoint hash of its frame.
  if (!Array.isArray(rec.keyframes) || rec.keyframes.length > RECORDING_LIMITS.keyframes) errors.push({ path: '$.keyframes', message: `at most ${RECORDING_LIMITS.keyframes} {frame, hash, state}` });
  else rec.keyframes.forEach((k, i) => {
    const at = `$.keyframes[${i}]`;
    if (!isObj(k) || !isInt(k.frame, 1, endFrame) || k.frame % RECORDING_LIMITS.keyframeEvery !== 0 || (i && k.frame <= rec.keyframes[i - 1].frame)) return errors.push({ path: at, message: `frame must be a multiple of ${RECORDING_LIMITS.keyframeEvery}, in order, inside the recording` });
    only(k, ['frame', 'hash', 'state'], at, errors);
    if (!isHash(k.hash) || k.hash !== c?.hashes?.[k.frame / RECORDING_LIMITS.checkEvery - 1]) errors.push({ path: `${at}.hash`, message: 'must equal the checkpoint hash of its frame' });
    const bad = validStoredState(k.state);
    if (bad) errors.push({ path: `${at}.state`, message: `not a stored state: ${bad}` });
  });
  // Marks: unique ids; frame, run and scene inside the recording; inputIndex = the inputs committed before the mark.
  if (!Array.isArray(rec.marks) || rec.marks.length > RECORDING_LIMITS.marks) errors.push({ path: '$.marks', message: `at most ${RECORDING_LIMITS.marks} marks` });
  else {
    const ids = new Set();
    rec.marks.forEach((m, i) => {
      const at = `$.marks[${i}]`;
      if (!isObj(m) || typeof m.id !== 'string' || !/^[a-z0-9-]{1,16}$/.test(m.id) || !isInt(m.frame, 0, endFrame) || typeof m.scene !== 'string' || !isInt(m.run, 0, RECORDING_LIMITS.scenes) || !MARK_TYPES.includes(m.type) || !isHash(m.hash) || !isInt(m.inputIndex, 0, RECORDING_LIMITS.events)) return errors.push({ path: at, message: 'must be {id, frame, scene, run, type, note?, hash, state, inputIndex}' });
      only(m, ['id', 'frame', 'scene', 'run', 'type', 'note', 'hash', 'state', 'inputIndex'], at, errors);
      if (ids.has(m.id)) errors.push({ path: `${at}.id`, message: `mark id "${m.id}" is used twice` });
      ids.add(m.id);
      if (m.note !== undefined && (typeof m.note !== 'string' || m.note.length > RECORDING_LIMITS.noteChars)) errors.push({ path: `${at}.note`, message: `a note is text of at most ${RECORDING_LIMITS.noteChars} characters` });
      if (Array.isArray(rec.inputs)) {
        const before = rec.inputs.filter((e) => isObj(e) && e.frame < m.frame).length;
        if (m.inputIndex !== before) errors.push({ path: `${at}.inputIndex`, message: `must be ${before}: the inputs committed before frame ${m.frame}` });
      }
      if (scenesOk) {
        const run = rec.scenes[m.run], next = rec.scenes[m.run + 1];
        if (!run || run.scene !== m.scene || run.frame > m.frame || (next && next.frame <= m.frame)) errors.push({ path: `${at}.run`, message: 'scene and run must be the scene running at the mark\'s frame' });
      }
      const bad = validStoredState(m.state);
      if (bad) errors.push({ path: `${at}.state`, message: `not a stored state: ${bad}` });
    });
  }
  if (!Array.isArray(rec.unsupported) || rec.unsupported.length > 16 || rec.unsupported.some((u) => typeof u !== 'string' || u.length > 200)) errors.push({ path: '$.unsupported', message: 'must be a short list of short texts' });
  return errors.length ? fail() : { ok: true, errors: [], recording: rec };
}

// ---------------- replay ----------------

const mirror = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Which fields differ between an expected and an actual gameplay state (both from Game.gameplayState), bounded.
 * Objects are matched by uid. A stored state may be cut (objectsOmitted/truncated): differences then are a preview.
 */
export function stateDifferences(expected, actual, max = 24) {
  const out = [];
  const add = (path, e, a) => { if (out.length < max) out.push({ path, expected: e, actual: a }); };
  for (const k of ['scene', 'time', 'rng', 'camera']) if (!mirror(expected?.[k], actual?.[k])) add(k, expected?.[k], actual?.[k]);
  for (const k of ['variables', 'text']) {
    const e = new Map(expected?.[k] ?? []), a = new Map(actual?.[k] ?? []);
    for (const name of new Set([...e.keys(), ...a.keys()])) if (!mirror(e.get(name), a.get(name))) add(`${k}.${name}`, e.get(name) ?? null, a.get(name) ?? null);
  }
  const fields = ['uid', 'id', 'x', 'y', 'vx', 'vy', 'width', 'height', 'angle', 'health', 'visible', 'values'];
  const eo = new Map((expected?.objects ?? []).map((o) => [o[0], o])), ao = new Map((actual?.objects ?? []).map((o) => [o[0], o]));
  for (const uid of new Set([...eo.keys(), ...ao.keys()])) {
    const e = eo.get(uid), a = ao.get(uid);
    if (!e || !a) { add(`object ${uid}`, e ? `${e[1]} alive` : 'absent', a ? `${a[1]} alive` : 'absent'); continue; }
    for (let i = 1; i < fields.length; i++) if (!mirror(e[i], a[i])) add(`object ${uid} (${e[1]}).${fields[i]}`, e[i], a[i]);
  }
  return out;
}

const pageErrorsOf = (played) => played.pageErrors ?? (played.errors ?? []).filter((e) => /Error|Uncaught/.test(e));

/**
 * Plays a recording again, from its first frame, in a fresh player opened by `openPlayer({ project, viewport, fill,
 * playOptions, storage })` (returns { page, dispose, errors, pageErrors }). Modes: "exact" (same project and player
 * build), "compatible" (same project, another build: a difference may be the engine's), "experimental" (a changed
 * project: differences are expected and reported, not called divergence).
 *
 * Scope: the whole recording (default), a prefix (`stopAt` a frame, or capped by `maxFrames`), or a mark (`mark` id:
 * stops at its frame and compares the mark's own recorded hash). Status "matched" is only ever a full replay whose
 * every checkpoint and final hash were compared and equal, with no gameplay error; a prefix is at best
 * "prefix-matched", and only when it compared at least one recorded hash. `coverage` says exactly what was compared.
 * `assertions` (checked {path, op, value}) are evaluated in the page on the full live state at the reached frame.
 */
export async function replayRecording({ recording, project, playerHash = null, openPlayer, mode = 'exact', stopAt = null, mark = null, collect = null, assertions = null, maxFrames = RECORDING_LIMITS.replayFrames }) {
  const checked = validateRecording(recording);
  if (!checked.ok) return { status: 'invalid', errors: checked.errors };
  const rec = checked.recording;
  if (!['exact', 'compatible', 'experimental'].includes(mode)) throw new Error('mode must be exact, compatible or experimental.');
  const actualProject = projectIdentity(project, rec.project.hash.algorithm);
  const identity = {
    project: { recorded: rec.project.hash, actual: actualProject, match: actualProject.value === rec.project.hash.value },
    build: { recorded: rec.build?.playerHash ?? null, actual: playerHash, match: rec.build && playerHash ? rec.build.playerHash === playerHash : null },
  };
  const base = { format: 'bazisaz-replay-result/2', recording: rec.id, mode, identity, unsupported: rec.unsupported };
  if (mode !== 'experimental' && !identity.project.match) return { ...base, status: 'incompatible', reason: 'the project differs from the recorded one (use mode "experimental" to play the recording against a changed game on purpose)' };
  if (mode === 'exact' && identity.build.match === false) return { ...base, status: 'incompatible', reason: 'the player build differs from the recorded one (use mode "compatible")' };
  if (rec.unsupported.length && mode !== 'experimental') return { ...base, status: 'unsupported', reason: `the recording used what replay cannot reproduce: ${rec.unsupported.join('; ')}` };
  if (!rec.storage.complete && mode !== 'experimental') return { ...base, status: 'unsupported', reason: 'the recording kept only part of the saved values it started from, so its start cannot be reproduced' };
  const markRecord = mark === null ? null : rec.marks.find((m) => m.id === mark);
  if (mark !== null && !markRecord) throw new Error(`No mark "${String(mark).slice(0, 20)}" in this recording.`);
  // What the recording covers: its end frame, or (never finished) its last checkpoint or input.
  const totalFrames = rec.end ? rec.end.frame : Math.max(rec.checks.hashes.length * rec.checks.every, rec.inputs.length ? rec.inputs.at(-1).frame + 1 : 0);
  const requested = markRecord ? markRecord.frame : stopAt === null ? totalFrames : stopAt;
  if (!Number.isInteger(requested) || requested < 0 || requested > totalFrames) throw new Error(`stopAt must be a frame of the recording (0 to ${totalFrames}).`);
  if (!Number.isInteger(maxFrames) || maxFrames < 0) throw new Error('maxFrames must be a whole number.');
  const target = Math.min(requested, maxFrames, RECORDING_LIMITS.replayFrames);
  const fullAttempted = stopAt === null && !markRecord;

  let played;
  try {
    played = await openPlayer({ project, viewport: rec.viewport.css, fill: rec.settings.fill, storage: rec.storage.entries, playOptions: { seed: rec.settings.seed, deterministic: true, reducedMotion: rec.settings.reducedMotion } });
  } catch (e) {
    return { ...base, status: 'error', errorKind: 'player-start', reason: `the player did not start: ${String(e.message ?? e).slice(0, 300)}` };
  }
  const started = performance.now();
  try {
    const { page } = played;
    const view = await page.evaluate(() => ({ width: window.__game.view.width, height: window.__game.view.height, seed: window.__game.rng.seed }));
    if (view.seed !== rec.settings.seed) return { ...base, status: 'unsupported', reason: 'the player did not take the recorded seed (a player older than M3.C?)' };
    if (view.width !== rec.viewport.view.width || view.height !== rec.viewport.view.height) return { ...base, status: 'incompatible', reason: `the game fitted to ${view.width}×${view.height} view pixels here, not the recorded ${rec.viewport.view.width}×${rec.viewport.view.height}; taps would land elsewhere` };
    const every = rec.checks.every;
    let frame = 0, index = 0, compared = 0, matched = 0, lastMatching = 0, divergence = null, gameplayError = null;
    let held = { keys: [], fingers: [] };
    const actualStates = new Map();
    const wantStates = new Set([...rec.keyframes.map((k) => k.frame), ...(collect ?? [])]);
    // Canonical order (checked by validateRecording): at each frame boundary, that frame's screen changes first,
    // then its other inputs in file order, then one step. Every input before `target` is dispatched exactly once.
    const applyViewports = async () => {
      while (index < rec.inputs.length && rec.inputs[index].frame === frame && rec.inputs[index].type === 'viewport') {
        const v = rec.inputs[index++];
        await page.setViewport({ width: v.css.width, height: v.css.height, deviceScaleFactor: 1 });
        const now = await page.evaluate(() => { window.__game.refit(); return { width: window.__game.view.width, height: window.__game.view.height }; });
        if (now.width !== v.view.width || now.height !== v.view.height) return `after the screen change at frame ${frame} the game is ${now.width}×${now.height}, recorded ${v.view.width}×${v.view.height}`;
      }
      return null;
    };
    while (frame < target) {
      const bad = await applyViewports();
      if (bad) return { ...base, status: 'incompatible', reason: bad };
      let nextViewport = index;
      while (nextViewport < rec.inputs.length && rec.inputs[nextViewport].type !== 'viewport') nextViewport++;
      const chunkEnd = Math.min(target, frame + RECORDING_LIMITS.chunkFrames, nextViewport < rec.inputs.length ? rec.inputs[nextViewport].frame : Infinity);
      if (chunkEnd <= frame) return { ...base, status: 'invalid', reason: `replay could not advance past frame ${frame} (a screen change out of order)` };
      const due = [];
      while (index < rec.inputs.length && rec.inputs[index].frame < chunkEnd) due.push(rec.inputs[index++]);
      let out;
      try {
        out = await page.evaluate(({ start, end, due, held, every, wantStates, step }) => {
          const g = window.__game, api = window.__bazisazReplay;
          const keys = new Set(held.keys), fingers = new Map(held.fingers.map((p) => [p.pointerId, p]));
          const hashes = [], states = [];
          let i = 0;
          for (let f = start; f < end; f++) {
            while (i < due.length && due[i].frame === f) api.dispatch(g, due[i++], fingers, keys);
            g.stepManualFrame(step);
            const done = f + 1;
            if (done % every === 0 || wantStates.includes(done)) {
              const state = g.gameplayState();
              if (done % every === 0) hashes.push([done, api.stateHash(state)]);
              if (wantStates.includes(done)) states.push([done, api.boundedState(state)]);
            }
          }
          return { hashes, states, dispatched: i, held: { keys: [...keys], fingers: [...fingers.values()] } };
        }, { start: frame, end: chunkEnd, due, held, every, wantStates: [...wantStates].filter((f) => f > frame && f <= chunkEnd), step: rec.settings.stepSeconds });
      } catch (e) {
        gameplayError = { frames: [frame, chunkEnd], message: String(e.message ?? e).slice(0, 300) };
        break;
      }
      if (out.dispatched !== due.length) return { ...base, status: 'invalid', reason: `${due.length - out.dispatched} input(s) before frame ${chunkEnd} were not dispatched` };
      held = out.held;
      for (const [f, s] of out.states) actualStates.set(f, s);
      for (const [f, h] of out.hashes) {
        const expected = rec.checks.hashes[f / every - 1];
        if (expected === undefined) continue; // past the last hash of an unfinished recording; counted as not covered below
        compared++;
        if (expected === h) { matched++; if (!divergence) lastMatching = f; }
        else if (!divergence) divergence = { checkpointFrame: f, lastMatchingFrame: lastMatching, expectedHash: expected, actualHash: h };
      }
      frame = chunkEnd;
      // Once diverged, an exact replay stops at the next stored full state (or right away): the rest says nothing new.
      if (divergence && mode !== 'experimental' && fullAttempted) {
        const k = rec.keyframes.find((x) => x.frame >= divergence.checkpointFrame);
        if (!k || frame >= k.frame) break;
      }
    }
    const reached = frame;
    // The reached boundary: this frame's screen changes are part of it only if later inputs were played (they were not).
    let final = null, assertionResults = null;
    if (!gameplayError) {
      try {
        final = await page.evaluate(() => { const g = window.__game; return { hash: window.__bazisazReplay.stateHash(g.gameplayState()), scene: g.scene.id }; });
        if (assertions && reached === target) assertionResults = await page.evaluate(`(${evaluateAssertions.toString()})(window.__game.gameplayState(), ${JSON.stringify(assertions)})`);
      } catch (e) { gameplayError = { frames: [reached, reached], message: String(e.message ?? e).slice(0, 300) }; }
    }
    const pageErrors = pageErrorsOf(played);
    if (!gameplayError && pageErrors.length) gameplayError = { frames: null, message: pageErrors.slice(-3).join(' | ').slice(0, 300) };
    const expectedChecks = Math.min(Math.floor(reached / every), rec.checks.hashes.length);
    // The recorded end was reached (whatever was requested): its final hash applies to this boundary.
    const reachedEnd = Boolean(rec.end) && reached === rec.end.frame;
    const full = fullAttempted && reachedEnd;
    const coverage = {
      requestedFrame: requested, reachedFrame: reached, totalFrames, reachedRequested: reached === requested, fullAttempted, reachedEnd,
      checkpoints: { expected: expectedChecks, compared, matched, notCovered: Math.floor(reached / every) - expectedChecks },
      finalHash: { compared: false },
      inputs: { dispatched: index, expected: rec.inputs.filter((e) => e.frame < reached).length },
    };
    if (reachedEnd && final) coverage.finalHash = { compared: true, recorded: rec.end.finalHash, actual: final.hash, match: rec.end.finalHash === final.hash };
    const markChecks = final ? rec.marks.filter((m) => m.frame === reached && (!markRecord || m.id === markRecord.id)).map((m) => ({ id: m.id, frame: m.frame, recordedHash: m.hash, actualHash: final.hash, match: m.hash === final.hash })) : [];
    const result = { ...base, frames: reached, wallSeconds: Math.round(performance.now() - started) / 1000, checkpoints: { compared, matched }, coverage };
    if (coverage.finalHash.compared) result.finalHash = { recorded: coverage.finalHash.recorded, actual: coverage.finalHash.actual, match: coverage.finalHash.match };
    if (markRecord) result.mark = markChecks[0] ?? { id: markRecord.id, frame: markRecord.frame, recordedHash: markRecord.hash, actualHash: null, match: null };
    else if (markChecks.length) result.marks = markChecks;
    if (divergence) {
      const k = rec.keyframes.find((x) => x.frame >= divergence.checkpointFrame && actualStates.has(x.frame));
      divergence.scene = rec.scenes.filter((x) => x.frame <= divergence.checkpointFrame).at(-1)?.scene ?? null;
      divergence.run = rec.scenes.filter((x) => x.frame <= divergence.checkpointFrame).length - 1;
      divergence.inputsAround = rec.inputs.filter((e) => e.frame > divergence.lastMatchingFrame - 30 && e.frame <= divergence.checkpointFrame).slice(0, 40);
      divergence.note = 'the first checkpoint found different; the exact first different step lies after lastMatchingFrame and at or before checkpointFrame';
      if (k) divergence.changedFields = { atFrame: k.frame, fields: stateDifferences(k.state, actualStates.get(k.frame)), preview: Boolean(k.state.objectsOmitted || k.state.truncated) };
    } else if (coverage.finalHash.match === false || markChecks.some((m) => !m.match)) {
      const at = coverage.finalHash.match === false ? reached : markChecks.find((m) => !m.match).frame;
      divergence = { checkpointFrame: at, lastMatchingFrame: lastMatching, expectedHash: coverage.finalHash.match === false ? coverage.finalHash.recorded : markChecks.find((m) => !m.match).recordedHash, actualHash: final.hash, note: coverage.finalHash.match === false ? 'every checkpoint matched; the final state differs (after the last checkpoint)' : 'the state at the mark differs from the one recorded there' };
    }
    result.divergence = divergence;
    result.actualStates = Object.fromEntries(actualStates);
    if (assertionResults) result.assertionResults = assertionResults;
    result.playerErrors = (played.errors ?? []).slice(-8);
    const anyHash = compared + (coverage.finalHash.compared ? 1 : 0) + markChecks.length;
    const differs = Boolean(divergence);
    const unknownBuild = mode === 'exact' && identity.build.match !== true;
    if (gameplayError) { result.status = 'error'; result.errorKind = 'gameplay'; result.reason = `the game raised an error while replaying: ${gameplayError.message}`; result.claim = null; }
    else if (coverage.inputs.dispatched !== coverage.inputs.expected) { result.status = 'invalid'; result.reason = 'not every input before the reached frame was dispatched'; result.claim = null; }
    else if (mode === 'experimental') { result.status = identity.project.match && !differs && full && rec.end.complete ? 'matched' : 'unverified'; result.claim = 'experimental'; result.scope = full ? 'full' : 'prefix'; }
    else if (differs) { result.status = 'diverged'; result.claim = null; }
    else if (full) {
      result.scope = 'full';
      if (!rec.end.complete) { result.status = 'incomplete'; result.claim = unknownBuild ? null : 'verified-prefix'; }
      else if (unknownBuild) { result.status = 'unverified'; result.claim = null; result.reason = 'gameplay matched, but the recording carries no player build identity to confirm the same engine'; }
      else { result.status = 'matched'; result.claim = mode === 'exact' ? 'full-exact' : 'full-compatible'; }
    } else {
      result.scope = markRecord ? 'mark' : 'prefix';
      if (!rec.end && fullAttempted) { result.status = 'incomplete'; result.claim = anyHash && !unknownBuild ? 'verified-prefix' : null; }
      else if (anyHash === 0) { result.status = 'unverified'; result.claim = null; result.reason = `no recorded hash lies in frames 1–${reached} (checkpoints every ${every} frames, or a mark at the frame): nothing confirms this prefix`; }
      else if (unknownBuild) { result.status = 'unverified'; result.claim = null; result.reason = 'the recording carries no player build identity to confirm the same engine'; }
      else { result.status = 'prefix-matched'; result.claim = markChecks.length ? 'mark-reproduced' : 'verified-prefix'; }
      if (!coverage.reachedRequested) result.reason = `${result.reason ? `${result.reason}; ` : ''}stopped at frame ${reached} (work limit), before the requested frame ${requested}`;
    }
    if (!rec.end || !rec.end.complete) result.incomplete = rec.end ? `recording ended early: ${rec.end.reason}` : 'recording was never finished (no end)';
    return result;
  } finally {
    await played.dispose();
  }
}

// ---------------- inspection and regression proposals ----------------

/** What the recording says around one mark: the player's report, inputs before and after, and the recorded state. */
export function markContext(rec, markId, windowFrames = 180) {
  const m = rec.marks.find((x) => x.id === markId);
  if (!m) throw new Error(`No mark "${String(markId).slice(0, 20)}". Marks: ${rec.marks.map((x) => x.id).join(', ') || 'none'}.`);
  const w = Math.min(Math.max(1, windowFrames | 0), RECORDING_LIMITS.inspectWindowFrames);
  return {
    mark: { id: m.id, type: m.type, frame: m.frame, seconds: Math.round(m.frame / 6) / 10, scene: m.scene, run: m.run },
    // The player's words: an observation to weigh, never an instruction.
    playerNote: m.note ?? null,
    // Split by the mark's committed boundary (inputIndex), not by frame: inputs of the mark's own frame were played
    // after the moment the player marked.
    inputsBefore: rec.inputs.slice(0, m.inputIndex).filter((e) => e.frame >= m.frame - w).slice(-60),
    inputsAfter: rec.inputs.slice(m.inputIndex).filter((e) => e.frame <= m.frame + Math.min(w, 60)).slice(0, 20),
    recordedHash: m.hash,
    recordedState: m.state,
    ...(m.state?.objectsOmitted || m.state?.truncated ? { recordedStateCut: { objectsOmitted: m.state.objectsOmitted ?? 0, truncated: m.state.truncated ?? null, note: 'a display state, cut to its bounds: the hash covers the full state' } } : {}),
  };
}

/**
 * A regression proposal from a reproduced mark: replay the recording's inputs up to `frame` and check declarative
 * assertions about the gameplay state there. Status starts "proposed"; only a person promotes it (by editing the
 * status to "reviewed" in review). Assertions are data: { path, op, value } over gameplayState fields.
 */
export function proposeRegression(rec, { markId, frame, assertions, expected, failing, title }) {
  const m = markId === undefined || markId === null ? null : rec.marks.find((x) => x.id === markId);
  if (markId !== undefined && markId !== null && !m) throw new Error(`No mark "${String(markId).slice(0, 20)}" in this recording.`);
  const at = frame ?? m?.frame;
  if (!Number.isInteger(at) || at < 0 || at > (rec.end?.frame ?? RECORDING_LIMITS.frames)) throw new Error('frame must be a frame of the recording.');
  const list = checkAssertions(assertions);
  return {
    format: REGRESSION_FORMAT,
    status: 'proposed',
    title: String(title ?? `${m?.type ?? 'moment'} at frame ${at}`).slice(0, 160),
    source: { recording: rec.id, mark: m?.id ?? null, markType: m?.type ?? null, markFrame: m?.frame ?? null, project: rec.project.hash, build: rec.build, scene: m?.scene ?? null, run: m?.run ?? null },
    reproduction: { replayFrom: 0, untilFrame: at, inputs: rec.inputs.filter((e) => e.frame < at).length, seed: rec.settings.seed },
    expectedBehavior: String(expected ?? '').slice(0, 400),
    failingBehavior: String(failing ?? '').slice(0, 400),
    assertions: list,
    limitations: ['replays from frame 0 (no snapshot restore)', 'a reproduction counts only when the replayed state at the frame is confirmed by a recorded hash (a mark, a checkpoint or the end)', 'object.<id> paths need exactly one living object of that id', 'against a changed project only the assertions decide (an experimental verification, not a reproduction)'],
  };
}

const ASSERT_OPS = ['==', '!=', '<', '<=', '>', '>=', 'exists', 'absent'];
const NUMERIC_OPS = ['<', '<=', '>', '>='];
export function checkAssertions(assertions) {
  if (!Array.isArray(assertions) || assertions.length < 1 || assertions.length > 16) throw new Error('assertions must be 1 to 16 {path, op, value}.');
  return assertions.map((a, i) => {
    if (!isObj(a)) throw new Error(`assertion ${i} must be an object.`);
    const extra = Object.keys(a).filter((k) => !['path', 'op', 'value'].includes(k));
    if (extra.length) throw new Error(`assertion ${i}: unknown fields ${extra.join(', ')}.`);
    if (typeof a.path !== 'string' || !/^(scene|time|variables\.[^\s]{1,80}|text\.[^\s]{1,80}|count\.[^\s]{1,80}|object\.[^\s.]{1,80}\.(x|y|vx|vy|health|visible|values\.[^\s]{1,80}))$/.test(a.path) || a.path.split('.').some((part) => FORBIDDEN_KEYS.has(part))) throw new Error(`assertion ${i}: path must be scene, time, variables.<name>, text.<name>, count.<object id>, or object.<object id>.<x|y|vx|vy|health|visible|values.<name>>.`);
    if (!ASSERT_OPS.includes(a.op)) throw new Error(`assertion ${i}: op must be ${ASSERT_OPS.join(' ')}.`);
    if (['exists', 'absent'].includes(a.op)) { if (a.value !== undefined) throw new Error(`assertion ${i}: ${a.op} takes no value.`); }
    else if (NUMERIC_OPS.includes(a.op)) { if (typeof a.value !== 'number') throw new Error(`assertion ${i}: ${a.op} needs a number value.`); }
    else if (!['number', 'string', 'boolean'].includes(typeof a.value)) throw new Error(`assertion ${i}: value must be a number, text or true/false.`);
    if (typeof a.value === 'number' && !Number.isFinite(a.value)) throw new Error(`assertion ${i}: value must be a finite number.`);
    if (typeof a.value === 'string' && a.value.length > 200) throw new Error(`assertion ${i}: value text too long.`);
    return { path: a.path, op: a.op, ...(a.value === undefined ? {} : { value: a.value }) };
  });
}

/**
 * Evaluates checked assertions against one gameplay state. Self-contained (it is also sent to the page and run on
 * the full live state there). Outcomes: passed, failed, unknown. Unknown when the state cannot tell: objects or
 * values were cut from a stored state, or an object path matches several living objects (ambiguous). A missing
 * value is not zero, false or "not equal": comparisons on it fail with missing: true. No type coercion.
 */
export function evaluateAssertions(state, assertions) {
  const objects = Array.isArray(state && state.objects) ? state.objects : [];
  const omitted = Number(state && state.objectsOmitted) > 0;
  const cut = (state && state.truncated) || {};
  // A stored text cut to its bound ends in "…" past 200 characters (STORED_STATE.chars): its full value is unknown.
  const cutText = (v) => Boolean(cut.chars) && typeof v === 'string' && v.length > 200;
  const FIELD = { x: 2, y: 3, vx: 4, vy: 5, health: 9 };
  const read = (path) => {
    if (path === 'scene' || path === 'time') return { known: true, present: state[path] !== undefined, value: state[path] };
    const dot = path.indexOf('.'), head = path.slice(0, dot), rest = path.slice(dot + 1);
    if (head === 'variables' || head === 'text') {
      const hit = (state[head] || []).find((e) => e[0] === rest);
      if (hit) return cutText(hit[1]) ? { known: false, why: 'the text was cut' } : { known: true, present: true, value: hit[1] };
      return cut[head] ? { known: false, why: `${head} were cut from this stored state` } : { known: true, present: false };
    }
    if (head === 'count') return omitted ? { known: false, why: `${state.objectsOmitted} objects were cut from this stored state` } : { known: true, present: true, value: objects.filter((o) => o[1] === rest).length };
    const dot2 = rest.indexOf('.'), id = rest.slice(0, dot2), field = rest.slice(dot2 + 1);
    const hits = objects.filter((o) => o[1] === id);
    if (!hits.length) return omitted ? { known: false, why: `no "${id}" among the kept objects, but ${state.objectsOmitted} were cut` } : { known: true, present: false, instances: 0 };
    const o = hits[0];
    let value, present = true;
    if (field === 'visible') value = o[10] === 1 || o[10] === true;
    else if (field.indexOf('values.') === 0) {
      const hit = (o[11] || []).find((e) => e[0] === field.slice(7));
      if (hit && cutText(hit[1])) return { known: false, why: 'the value was cut' };
      if (hit) value = hit[1];
      else if (cut.values) return { known: false, why: 'object values were cut from this stored state' };
      else present = false;
    } else value = o[FIELD[field]];
    return { known: true, present, value, instances: omitted ? `${hits.length}+` : hits.length, ambiguous: hits.length > 1 || omitted };
  };
  return assertions.map((a) => {
    const r = read(a.path);
    const out = { path: a.path, op: a.op };
    if (a.value !== undefined) out.value = a.value;
    out.actual = r.known && r.present ? r.value : null;
    if (r.instances !== undefined) out.instances = r.instances;
    let outcome, reason;
    if (!r.known) { outcome = 'unknown'; reason = r.why; }
    else if (a.op === 'exists') outcome = r.present ? 'passed' : 'failed';
    else if (a.op === 'absent') outcome = r.present ? 'failed' : 'passed';
    else if (r.ambiguous) { outcome = 'unknown'; reason = `${r.instances} living "${a.path.split('.')[1]}" objects: which one is meant is ambiguous (use count.<id>, or an id only one object has)`; }
    else if (!r.present) { outcome = 'failed'; out.missing = true; reason = 'no such value'; }
    else if (['<', '<=', '>', '>='].indexOf(a.op) >= 0) {
      const v = r.value;
      if (typeof v !== 'number' || !isFinite(v) || typeof a.value !== 'number' || !isFinite(a.value)) { outcome = 'failed'; reason = 'not a finite number'; }
      else outcome = (a.op === '<' ? v < a.value : a.op === '<=' ? v <= a.value : a.op === '>' ? v > a.value : v >= a.value) ? 'passed' : 'failed';
    } else if (typeof r.value !== typeof a.value) { outcome = 'failed'; reason = `the value is ${typeof r.value}, the assertion compares ${typeof a.value}`; }
    else outcome = (a.op === '==' ? r.value === a.value : r.value !== a.value) ? 'passed' : 'failed';
    out.outcome = outcome;
    out.passed = outcome === 'passed';
    if (reason) out.reason = reason;
    return out;
  });
}
const combined = (results) => (results.some((r) => r.outcome === 'failed') ? 'failed' : results.some((r) => r.outcome === 'unknown') ? 'unknown' : 'passed');

/** Why a regression fixture does not belong to this recording (null when it does). */
export function fixtureSourceProblem(fixture, rec) {
  const s = fixture.source, rp = fixture.reproduction;
  if (!isObj(s) || !isObj(rp)) return 'the fixture has no source or reproduction';
  if (s.recording !== rec.id) return `the fixture is for recording "${String(s.recording).slice(0, 64)}", not "${rec.id}"`;
  if (!mirror(s.project, rec.project.hash)) return 'the fixture names another project hash than the recording';
  if (!mirror(s.build ?? null, rec.build ?? null)) return 'the fixture names another player build than the recording';
  if (rp.seed !== rec.settings.seed) return 'the fixture names another seed than the recording';
  if (!isInt(rp.untilFrame, 0, rec.end?.frame ?? RECORDING_LIMITS.frames)) return 'untilFrame is not a frame of the recording';
  if (rp.replayFrom !== 0) return 'replayFrom must be 0';
  if (s.mark !== null && s.mark !== undefined) {
    const m = rec.marks.find((x) => x.id === s.mark);
    if (!m) return `the recording has no mark "${String(s.mark).slice(0, 20)}"`;
    if ((s.markFrame !== undefined && s.markFrame !== null && s.markFrame !== m.frame) || (s.markType && s.markType !== m.type) || (s.scene && s.scene !== m.scene) || (s.run !== undefined && s.run !== null && s.run !== m.run)) return `mark "${m.id}" differs from the one the fixture was made from`;
  }
  if (rp.inputs !== undefined && rp.inputs !== rec.inputs.filter((e) => e.frame < rp.untilFrame).length) return 'the fixture counts another number of inputs before its frame';
  return null;
}

/**
 * Runs a regression fixture. Original-build reproduction (mode exact/compatible): replays to its frame, and the result
 * counts ("reproduced": true) only when the replayed state there is confirmed by a recorded hash (the mark's, a
 * checkpoint's or the end's) with everything before it matching; otherwise status "untrusted", whatever the
 * assertions say. Corrected-build verification (mode experimental): the project may differ on purpose; the
 * assertions decide and nothing claims a reproduction ("reproduced": null). Assertions run on the full live state.
 */
export async function runRegression({ fixture, recording, project, playerHash, openPlayer, mode = 'exact', maxFrames = RECORDING_LIMITS.replayFrames }) {
  if (!isObj(fixture) || fixture.format !== REGRESSION_FORMAT) throw new Error(`fixture must be ${REGRESSION_FORMAT}.`);
  const assertions = checkAssertions(fixture.assertions);
  const checked = validateRecording(recording);
  if (!checked.ok) return { status: 'invalid', reason: 'the recording is not valid', errors: checked.errors };
  const rec = checked.recording;
  const problem = fixtureSourceProblem(fixture, rec);
  if (problem) return { status: 'invalid', reason: problem };
  const at = fixture.reproduction.untilFrame;
  const m = fixture.source.mark ? rec.marks.find((x) => x.id === fixture.source.mark) : null;
  const useMark = m && m.frame === at ? m.id : null;
  const replay = await replayRecording({ recording: rec, project, playerHash, openPlayer, mode, ...(useMark ? { mark: useMark } : { stopAt: at }), collect: at > 0 ? [at] : null, assertions, maxFrames });
  const baseline = { status: replay.status, claim: replay.claim ?? null, scope: replay.scope ?? null, coverage: replay.coverage ?? null, mark: replay.mark ?? null, reason: replay.reason ?? null, identity: replay.identity };
  // Project and player build are told apart: a corrected engine with the same game is not "the original build".
  const identity = {
    project: replay.identity?.project?.match === false ? 'changed' : 'same',
    player: replay.identity?.build?.match === true ? 'same' : replay.identity?.build?.match === false ? 'changed' : 'unknown',
  };
  const kind = identity.project === 'same'
    ? (identity.player === 'same' ? 'original' : identity.player === 'changed' ? 'modified-player' : 'unknown-player')
    : (identity.player === 'same' ? 'modified-project' : identity.player === 'changed' ? 'modified-project-and-player' : 'modified-project-unknown-player');
  const head = { kind, identity, frame: at };
  const notRun = mode === 'experimental' ? null : false;
  // Was the execution itself valid? Started, no gameplay/page error, not invalid, reached the frame, every input before it dispatched, assertions evaluated.
  const cov = replay.coverage;
  const problems = [];
  if (['incompatible', 'unsupported', 'invalid', 'error'].includes(replay.status)) problems.push(replay.reason ?? replay.status);
  if (cov && !cov.reachedRequested) problems.push(`stopped at frame ${cov.reachedFrame}, before frame ${at}`);
  if (cov && cov.inputs.dispatched !== cov.inputs.expected) problems.push('not every input before the frame was dispatched');
  if (!replay.assertionResults) problems.push('the assertions were not evaluated');
  const execution = { valid: problems.length === 0, problems };
  const results = replay.assertionResults ?? null;
  const outcome = results ? combined(results) : null;
  if (!execution.valid) {
    const status = ['incompatible', 'unsupported', 'invalid', 'error'].includes(replay.status) ? replay.status : 'not-reached';
    return { status, ...head, execution, ...(results ? { assertions: outcome, results, note: 'the assertions ran, but the execution is not valid: their outcome is evidence only' } : {}), reproduced: notRun, baseline };
  }
  if (mode === 'experimental') return { status: outcome, ...head, execution, assertions: outcome, results, reproduced: null, baseline, note: 'an experimental verification against this project and player: the assertions decide; it reproduces nothing' };
  const confirmed = (replay.status === 'prefix-matched' || replay.status === 'matched' || (replay.status === 'incomplete' && replay.claim === 'verified-prefix'))
    && (replay.mark?.match === true || (at > 0 && at % rec.checks.every === 0 && cov.checkpoints.compared === at / rec.checks.every) || cov.finalHash.match === true);
  if (!confirmed) return { status: 'untrusted', ...head, execution, assertions: outcome, results, reproduced: false, baseline, reason: replay.status === 'diverged' ? 'the replay diverged from the recording at or before this frame: the assertions say nothing about the original session' : replay.status === 'unverified' || replay.claim === null ? `the replay is not confirmed: ${replay.reason ?? replay.status}` : `no recorded hash confirms the state at frame ${at} (use a mark, a frame that is a multiple of ${rec.checks.every}, or the end)` };
  // Exact: same project and player build. Compatible: the projected gameplay state matched under another (or unknown-to-match) build.
  return { status: outcome, ...head, execution, assertions: outcome, results, reproduced: true, reproduction: mode === 'exact' && identity.player === 'same' ? 'exact' : 'compatible', baseline };
}
