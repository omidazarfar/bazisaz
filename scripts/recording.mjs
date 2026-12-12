// M3.C: recordings (bazisaz-recording/1) — untrusted-file validation, deterministic replay with checkpoint
// comparison, mark inspection and regression proposals. Data only: nothing in a recording is executed; notes are
// shown as the player's words, never followed. Format and contract: docs/agents/replay.md.
import { createHash } from 'node:crypto';

export const RECORDING_FORMAT = 'bazisaz-recording/1';
export const REGRESSION_FORMAT = 'bazisaz-regression/1';
/** Same bounds as src/runtime/replay.ts RECORDING_LIMITS, plus the import and replay-work bounds. */
export const RECORDING_LIMITS = { frames: 72000, events: 20000, marks: 64, noteChars: 200, checkEvery: 60, keyframes: 24, stateObjects: 96, storageBytes: 64 * 1024, bytes: 3 * 1024 * 1024, pointers: 10, importBytes: 8 * 1024 * 1024, depth: 12, replayFrames: 72000, chunkFrames: 600, inspectWindowFrames: 600 };
export const REPLAY_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyX', 'ShiftLeft', 'ShiftRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyE', 'KeyF', 'KeyP', 'KeyQ', 'KeyR', 'KeyM', 'Enter', 'Escape', 'Digit1', 'Digit2', 'Digit3'];
export const MARK_TYPES = ['input-problem', 'unexpected-damage', 'unfair-difficulty', 'confusing-objective', 'visual-problem', 'unclear-feedback', 'stuck', 'boring', 'enjoyable', 'other'];
const END_REASONS = ['stopped', 'limit-frames', 'limit-events', 'limit-bytes', 'page-closed', 'error'];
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

function walk(value, depth, path, errors) {
  if (depth > RECORDING_LIMITS.depth) { errors.push({ path, message: `nested deeper than ${RECORDING_LIMITS.depth} levels` }); return; }
  if (Array.isArray(value)) { value.forEach((v, i) => walk(v, depth + 1, `${path}[${i}]`, errors)); return; }
  if (value && typeof value === 'object') {
    for (const k of Object.keys(value)) {
      if (FORBIDDEN_KEYS.has(k)) errors.push({ path: `${path}.${k}`, message: 'forbidden key' });
      else walk(value[k], depth + 1, `${path}.${k}`, errors);
    }
    return;
  }
  if (typeof value === 'number' && !Number.isFinite(value)) errors.push({ path, message: 'not a finite number' });
}

const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const isObj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const only = (o, allowed, path, errors) => { for (const k of Object.keys(o)) if (!allowed.includes(k)) errors.push({ path: `${path}.${k}`, message: 'unknown field' }); };
const size = (s, path, errors) => {
  if (!isObj(s) || !isInt(s.width, 1, 20000) || !isInt(s.height, 1, 20000)) errors.push({ path, message: 'must be {width,height} whole pixels from 1 to 20000' });
  else only(s, ['width', 'height'], path, errors);
};

/**
 * Checks a recording before anything uses it. `input` is the file's text (or an already parsed object). Returns
 * { ok, errors, recording }. Never throws on bad data.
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
  walk(rec, 0, '$', errors);
  if (errors.length) return { ok: false, errors: errors.slice(0, 20) };
  only(rec, ['format', 'id', 'createdAt', 'project', 'build', 'settings', 'viewport', 'storage', 'inputs', 'scenes', 'checks', 'keyframes', 'marks', 'unsupported', 'end'], '$', errors);
  if (rec.format !== RECORDING_FORMAT) errors.push({ path: '$.format', message: `must be "${RECORDING_FORMAT}"` });
  if (typeof rec.id !== 'string' || !/^[0-9a-z-]{1,64}$/.test(rec.id)) errors.push({ path: '$.id', message: 'must be a short id of letters, digits and dashes' });
  if (typeof rec.createdAt !== 'string' || rec.createdAt.length > 40) errors.push({ path: '$.createdAt', message: 'must be an ISO time' });
  const p = rec.project;
  if (!isObj(p) || typeof p.name !== 'string' || p.name.length > 200 || typeof p.appId !== 'string' || p.appId.length > 200 || !isObj(p.hash) || !['sha256', 'cyrb53'].includes(p.hash.algorithm) || typeof p.hash.value !== 'string' || !/^[0-9a-f]{14,64}$/.test(p.hash.value)) errors.push({ path: '$.project', message: 'must be {name, appId, hash:{algorithm sha256|cyrb53, value hex}}' });
  if (rec.build !== null && (!isObj(rec.build) || typeof rec.build.playerHash !== 'string' || !/^[0-9a-f]{14}$/.test(rec.build.playerHash) || (rec.build.engine !== undefined && (typeof rec.build.engine !== 'string' || rec.build.engine.length > 80)))) errors.push({ path: '$.build', message: 'must be null or {playerHash, engine?}' });
  const st = rec.settings;
  if (!isObj(st) || !isInt(st.seed, 0, 0xffffffff) || st.deterministic !== true || typeof st.stepSeconds !== 'number' || Math.abs(st.stepSeconds - 1 / 60) > 1e-12 || typeof st.reducedMotion !== 'boolean' || typeof st.fill !== 'boolean' || st.lighten !== false || typeof st.startScene !== 'string' || st.startScene.length > 200) errors.push({ path: '$.settings', message: 'must be {seed 0..2^32-1, deterministic true, stepSeconds 1/60, reducedMotion, fill, lighten false, startScene}' });
  else only(st, ['seed', 'deterministic', 'stepSeconds', 'reducedMotion', 'fill', 'lighten', 'startScene'], '$.settings', errors);
  if (!isObj(rec.viewport)) errors.push({ path: '$.viewport', message: 'must be {css, view}' });
  else { size(rec.viewport.css, '$.viewport.css', errors); size(rec.viewport.view, '$.viewport.view', errors); only(rec.viewport, ['css', 'view'], '$.viewport', errors); }
  const s = rec.storage;
  if (!isObj(s) || s.policy !== 'snapshot' || typeof s.complete !== 'boolean' || !isObj(s.entries)) errors.push({ path: '$.storage', message: 'must be {policy:"snapshot", complete, entries}' });
  else {
    let bytes = 0;
    const prefix = isObj(p) ? `save:${p.appId}:` : 'save:';
    for (const [k, v] of Object.entries(s.entries)) {
      bytes += k.length + String(v).length;
      if (!k.startsWith(prefix) || typeof v !== 'string') { errors.push({ path: `$.storage.entries`, message: `key "${k.slice(0, 60)}" is not one of this game's saved values` }); break; }
    }
    if (bytes > RECORDING_LIMITS.storageBytes) errors.push({ path: '$.storage', message: `saved values larger than ${RECORDING_LIMITS.storageBytes} bytes` });
  }
  const endFrame = isObj(rec.end) && isInt(rec.end.frame, 0, RECORDING_LIMITS.frames) ? rec.end.frame : RECORDING_LIMITS.frames;
  if (rec.end !== null && (!isObj(rec.end) || !isInt(rec.end.frame, 0, RECORDING_LIMITS.frames) || !END_REASONS.includes(rec.end.reason) || typeof rec.end.complete !== 'boolean' || typeof rec.end.finalHash !== 'string' || !/^[0-9a-f]{14}$/.test(rec.end.finalHash))) errors.push({ path: '$.end', message: 'must be null (still recording) or {frame, reason, complete, finalHash}' });
  if (!Array.isArray(rec.inputs) || rec.inputs.length > RECORDING_LIMITS.events) errors.push({ path: '$.inputs', message: `must be an array of at most ${RECORDING_LIMITS.events} inputs` });
  else {
    let last = 0;
    const held = new Set();
    for (let i = 0; i < rec.inputs.length && errors.length < 20; i++) {
      const e = rec.inputs[i], at = `$.inputs[${i}]`;
      if (!isObj(e) || !isInt(e.frame, last, endFrame)) { errors.push({ path: at, message: `frame must be a whole number from ${last} (inputs in order) to ${endFrame}` }); continue; }
      last = e.frame;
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
  if (!Array.isArray(rec.scenes) || rec.scenes.length < 1 || rec.scenes.length > 10000 || rec.scenes.some((x) => !isObj(x) || !isInt(x.frame, 0, endFrame) || typeof x.scene !== 'string' || x.scene.length > 200 || !['start', 'change', 'restart'].includes(x.reason))) errors.push({ path: '$.scenes', message: 'must list {frame, scene, reason start|change|restart}' });
  const c = rec.checks;
  if (!isObj(c) || c.every !== RECORDING_LIMITS.checkEvery || !Array.isArray(c.hashes) || c.hashes.length > Math.floor(endFrame / RECORDING_LIMITS.checkEvery) + 1 || c.hashes.some((h) => typeof h !== 'string' || !/^[0-9a-f]{14}$/.test(h))) errors.push({ path: '$.checks', message: `must be {every: ${RECORDING_LIMITS.checkEvery}, hashes: hex strings, one per checkpoint}` });
  if (!Array.isArray(rec.keyframes) || rec.keyframes.length > RECORDING_LIMITS.keyframes || rec.keyframes.some((k) => !isObj(k) || !isInt(k.frame, 1, endFrame) || typeof k.hash !== 'string' || !isObj(k.state))) errors.push({ path: '$.keyframes', message: `at most ${RECORDING_LIMITS.keyframes} {frame, hash, state}` });
  if (!Array.isArray(rec.marks) || rec.marks.length > RECORDING_LIMITS.marks) errors.push({ path: '$.marks', message: `at most ${RECORDING_LIMITS.marks} marks` });
  else rec.marks.forEach((m, i) => {
    const at = `$.marks[${i}]`;
    if (!isObj(m) || typeof m.id !== 'string' || !/^[a-z0-9-]{1,16}$/.test(m.id) || !isInt(m.frame, 0, endFrame) || typeof m.scene !== 'string' || !isInt(m.run, 0, 10000) || !MARK_TYPES.includes(m.type) || typeof m.hash !== 'string' || !isObj(m.state) || !isInt(m.inputIndex, 0, RECORDING_LIMITS.events)) errors.push({ path: at, message: 'must be {id, frame, scene, run, type, note?, hash, state, inputIndex}' });
    else {
      only(m, ['id', 'frame', 'scene', 'run', 'type', 'note', 'hash', 'state', 'inputIndex'], at, errors);
      if (m.note !== undefined && (typeof m.note !== 'string' || m.note.length > RECORDING_LIMITS.noteChars)) errors.push({ path: `${at}.note`, message: `a note is text of at most ${RECORDING_LIMITS.noteChars} characters` });
    }
  });
  if (!Array.isArray(rec.unsupported) || rec.unsupported.length > 16 || rec.unsupported.some((u) => typeof u !== 'string' || u.length > 200)) errors.push({ path: '$.unsupported', message: 'must be a short list of short texts' });
  return errors.length ? { ok: false, errors: errors.slice(0, 20) } : { ok: true, errors: [], recording: rec };
}

// ---------------- replay ----------------

const mirror = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Which fields differ between an expected and an actual gameplay state (both from Game.gameplayState), bounded.
 * Objects are matched by uid.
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

/**
 * Plays a recording again, from its first frame, in a fresh player opened by `openPlayer({ project, viewport, fill,
 * playOptions, storage })` (returns { page, dispose, errors }). Modes: "exact" (same project and player build),
 * "compatible" (same project, another build: a difference may be the engine's), "experimental" (a changed project:
 * differences are expected and reported, not called divergence). `stopAt` ends at a frame (an inspected mark).
 */
export async function replayRecording({ recording, project, playerHash = null, openPlayer, mode = 'exact', stopAt = null, collect = null, maxFrames = RECORDING_LIMITS.replayFrames }) {
  const checked = validateRecording(recording);
  if (!checked.ok) return { status: 'invalid', errors: checked.errors };
  const rec = checked.recording;
  if (!['exact', 'compatible', 'experimental'].includes(mode)) throw new Error('mode must be exact, compatible or experimental.');
  const actualProject = projectIdentity(project, rec.project.hash.algorithm);
  const identity = {
    project: { recorded: rec.project.hash, actual: actualProject, match: actualProject.value === rec.project.hash.value },
    build: { recorded: rec.build?.playerHash ?? null, actual: playerHash, match: rec.build && playerHash ? rec.build.playerHash === playerHash : null },
  };
  const base = { format: 'bazisaz-replay-result/1', recording: rec.id, mode, identity, unsupported: rec.unsupported };
  if (mode !== 'experimental' && !identity.project.match) return { ...base, status: 'incompatible', reason: 'the project differs from the recorded one (use mode "experimental" to play the recording against a changed game on purpose)' };
  if (mode === 'exact' && identity.build.match === false) return { ...base, status: 'incompatible', reason: 'the player build differs from the recorded one (use mode "compatible")' };
  if (rec.unsupported.length && mode !== 'experimental') return { ...base, status: 'unsupported', reason: `the recording used what replay cannot reproduce: ${rec.unsupported.join('; ')}` };
  const lastFrame = Math.min(rec.end?.frame ?? (rec.inputs.at(-1)?.frame ?? 0), maxFrames);
  const target = stopAt === null ? lastFrame : Math.min(stopAt, lastFrame);
  if (!Number.isInteger(target) || target < 0) throw new Error('stopAt must be a frame of the recording.');

  const played = await openPlayer({ project, viewport: rec.viewport.css, fill: rec.settings.fill, storage: rec.storage.entries, playOptions: { seed: rec.settings.seed, deterministic: true, reducedMotion: rec.settings.reducedMotion } });
  const started = performance.now();
  try {
    const { page } = played;
    const view = await page.evaluate(() => ({ width: window.__game.view.width, height: window.__game.view.height, seed: window.__game.rng.seed }));
    if (view.seed !== rec.settings.seed) return { ...base, status: 'unsupported', reason: 'the player did not take the recorded seed (a player older than M3.C?)' };
    if (view.width !== rec.viewport.view.width || view.height !== rec.viewport.view.height) return { ...base, status: 'incompatible', reason: `the game fitted to ${view.width}×${view.height} view pixels here, not the recorded ${rec.viewport.view.width}×${rec.viewport.view.height}; taps would land elsewhere` };
    const every = rec.checks.every;
    let frame = 0, index = 0, compared = 0, matched = 0, lastMatching = 0, divergence = null;
    let held = { keys: [], fingers: [] };
    const actualHashes = [];
    const actualStates = new Map();
    const wantStates = new Set([...rec.keyframes.map((k) => k.frame), ...(collect ?? [])]);
    while (frame < target) {
      // A screen change is applied outside the page (as the phone did), then the game fits as its observer would.
      while (index < rec.inputs.length && rec.inputs[index].frame === frame && rec.inputs[index].type === 'viewport') {
        const v = rec.inputs[index++];
        await page.setViewport({ width: v.css.width, height: v.css.height, deviceScaleFactor: 1 });
        const now = await page.evaluate(() => { window.__game.refit(); return { width: window.__game.view.width, height: window.__game.view.height }; });
        if (now.width !== v.view.width || now.height !== v.view.height) return { ...base, status: 'incompatible', reason: `after the screen change at frame ${frame} the game is ${now.width}×${now.height}, recorded ${v.view.width}×${v.view.height}` };
      }
      const nextViewport = rec.inputs.findIndex((e, i) => i >= index && e.type === 'viewport' && e.frame > frame);
      const chunkEnd = Math.min(target, frame + RECORDING_LIMITS.chunkFrames, nextViewport >= 0 ? rec.inputs[nextViewport].frame : Infinity);
      const due = [];
      while (index < rec.inputs.length && rec.inputs[index].frame < chunkEnd && rec.inputs[index].type !== 'viewport') due.push(rec.inputs[index++]);
      const out = await page.evaluate(({ start, end, due, held, every, wantStates, step }) => {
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
        return { hashes, states, held: { keys: [...keys], fingers: [...fingers.values()] } };
      }, { start: frame, end: chunkEnd, due, held, every, wantStates: [...wantStates].filter((f) => f > frame && f <= chunkEnd), step: rec.settings.stepSeconds });
      held = out.held;
      for (const [f, s] of out.states) actualStates.set(f, s);
      for (const [f, h] of out.hashes) {
        actualHashes.push([f, h]);
        const expected = rec.checks.hashes[f / every - 1];
        if (expected === undefined) continue;
        compared++;
        if (expected === h) { matched++; if (!divergence) lastMatching = f; }
        else if (!divergence) divergence = { checkpointFrame: f, lastMatchingFrame: lastMatching, expectedHash: expected, actualHash: h };
      }
      frame = chunkEnd;
      // Once diverged, an exact replay stops at the next stored full state (or right away): the rest says nothing new.
      if (divergence && mode !== 'experimental' && stopAt === null) {
        const k = rec.keyframes.find((x) => x.frame >= divergence.checkpointFrame);
        if (!k || frame >= k.frame) break;
      }
    }
    const final = await page.evaluate(() => { const g = window.__game; return { hash: window.__bazisazReplay.stateHash(g.gameplayState()), scene: g.scene.id }; });
    const result = { ...base, frames: frame, wallSeconds: Math.round(performance.now() - started) / 1000, checkpoints: { compared, matched } };
    if (divergence) {
      const k = rec.keyframes.find((x) => x.frame >= divergence.checkpointFrame && actualStates.has(x.frame));
      divergence.scene = rec.scenes.filter((x) => x.frame <= divergence.checkpointFrame).at(-1)?.scene ?? null;
      divergence.run = rec.scenes.filter((x) => x.frame <= divergence.checkpointFrame).length - 1;
      divergence.inputsAround = rec.inputs.filter((e) => e.frame > divergence.lastMatchingFrame - 30 && e.frame <= divergence.checkpointFrame).slice(0, 40);
      divergence.note = 'the first checkpoint found different; the exact first different step lies after lastMatchingFrame and at or before checkpointFrame';
      if (k) divergence.changedFields = { atFrame: k.frame, fields: stateDifferences(k.state, actualStates.get(k.frame)) };
    }
    const reachedEnd = stopAt === null && frame >= lastFrame && lastFrame === rec.end?.frame;
    if (reachedEnd && rec.end) result.finalHash = { recorded: rec.end.finalHash, actual: final.hash, match: rec.end.finalHash === final.hash };
    result.divergence = divergence;
    result.actualStates = Object.fromEntries(actualStates);
    if (mode === 'experimental') result.status = identity.project.match && !divergence && (result.finalHash?.match ?? true) ? 'matched' : 'unverified';
    else if (divergence || result.finalHash?.match === false) result.status = 'diverged';
    else if (!rec.end || !rec.end.complete) result.status = 'incomplete';
    else if (identity.build.match !== true && mode === 'exact') result.status = 'unverified';
    else result.status = 'matched';
    if (result.status === 'unverified' && mode === 'exact') result.reason = 'gameplay matched, but the recording carries no player build identity to confirm the same engine';
    if (!rec.end || !rec.end.complete) result.incomplete = rec.end ? `recording ended early: ${rec.end.reason}` : 'recording was never finished (no end)';
    result.playerErrors = played.errors?.slice(-8) ?? [];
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
    inputsBefore: rec.inputs.filter((e) => e.frame >= m.frame - w && e.frame <= m.frame).slice(-60),
    inputsAfter: rec.inputs.filter((e) => e.frame > m.frame && e.frame <= m.frame + Math.min(w, 60)).slice(0, 20),
    recordedHash: m.hash,
    recordedState: m.state,
  };
}

/**
 * A regression proposal from a reproduced mark: replay the recording's inputs up to `frame` and check declarative
 * assertions about the gameplay state there. Status starts "proposed"; only a person promotes it (by editing the
 * status to "reviewed" in review). Assertions are data: { path, op, value } over gameplayState fields.
 */
export function proposeRegression(rec, { markId, frame, assertions, expected, failing, title }) {
  const m = rec.marks.find((x) => x.id === markId) ?? null;
  const at = frame ?? m?.frame;
  if (!Number.isInteger(at) || at < 0 || at > (rec.end?.frame ?? RECORDING_LIMITS.frames)) throw new Error('frame must be a frame of the recording.');
  const list = checkAssertions(assertions);
  return {
    format: REGRESSION_FORMAT,
    status: 'proposed',
    title: String(title ?? `${m?.type ?? 'moment'} at frame ${at}`).slice(0, 160),
    source: { recording: rec.id, mark: m?.id ?? null, markType: m?.type ?? null, project: rec.project.hash, build: rec.build, scene: m?.scene ?? null, run: m?.run ?? null },
    reproduction: { replayFrom: 0, untilFrame: at, inputs: rec.inputs.filter((e) => e.frame < at).length, seed: rec.settings.seed },
    expectedBehavior: String(expected ?? '').slice(0, 400),
    failingBehavior: String(failing ?? '').slice(0, 400),
    assertions: list,
    limitations: ['replays from frame 0 (no snapshot restore)', 'valid for the recorded project hash in mode exact/compatible; against a changed project only the assertions decide'],
  };
}

const ASSERT_OPS = ['==', '!=', '<', '<=', '>', '>=', 'exists', 'absent'];
export function checkAssertions(assertions) {
  if (!Array.isArray(assertions) || assertions.length < 1 || assertions.length > 16) throw new Error('assertions must be 1 to 16 {path, op, value}.');
  return assertions.map((a, i) => {
    if (!isObj(a)) throw new Error(`assertion ${i} must be an object.`);
    const extra = Object.keys(a).filter((k) => !['path', 'op', 'value'].includes(k));
    if (extra.length) throw new Error(`assertion ${i}: unknown fields ${extra.join(', ')}.`);
    if (typeof a.path !== 'string' || !/^(scene|time|variables\.[^\s]{1,80}|text\.[^\s]{1,80}|count\.[^\s]{1,80}|object\.[^\s.]{1,80}\.(x|y|vx|vy|health|visible|values\.[^\s]{1,80}))$/.test(a.path)) throw new Error(`assertion ${i}: path must be scene, time, variables.<name>, text.<name>, count.<object id>, or object.<object id>.<x|y|vx|vy|health|visible|values.<name>>.`);
    if (!ASSERT_OPS.includes(a.op)) throw new Error(`assertion ${i}: op must be ${ASSERT_OPS.join(' ')}.`);
    if (!['exists', 'absent'].includes(a.op) && !['number', 'string', 'boolean'].includes(typeof a.value)) throw new Error(`assertion ${i}: value must be a number, text or true/false.`);
    return { path: a.path, op: a.op, ...(a.value === undefined ? {} : { value: a.value }) };
  });
}

/** Evaluates declarative assertions against one gameplay state (first living object of an id for object paths). */
export function evaluateAssertions(state, assertions) {
  const fields = { x: 2, y: 3, vx: 4, vy: 5, health: 9, visible: 10 };
  const read = (path) => {
    if (path === 'scene') return state.scene;
    if (path === 'time') return state.time;
    const [head, ...rest] = path.split('.');
    if (head === 'variables' || head === 'text') { const hit = (state[head] ?? []).find(([k]) => k === rest.join('.')); return hit ? hit[1] : undefined; }
    if (head === 'count') return (state.objects ?? []).filter((o) => o[1] === rest.join('.')).length;
    const id = rest[0], field = rest.slice(1).join('.');
    const o = (state.objects ?? []).find((x) => x[1] === id);
    if (!o) return undefined;
    if (field.startsWith('values.')) { const hit = o[11].find(([k]) => k === field.slice(7)); return hit ? hit[1] : undefined; }
    return field === 'visible' ? Boolean(o[fields.visible]) : o[fields[field]];
  };
  return assertions.map((a) => {
    const actual = read(a.path);
    const ok = a.op === 'exists' ? actual !== undefined : a.op === 'absent' ? actual === undefined
      : a.op === '==' ? actual === a.value : a.op === '!=' ? actual !== a.value
        : typeof actual === 'number' && (a.op === '<' ? actual < a.value : a.op === '<=' ? actual <= a.value : a.op === '>' ? actual > a.value : actual >= a.value);
    return { ...a, actual: actual ?? null, passed: ok };
  });
}

/** Runs a regression proposal: replays to its frame (exact or experimental) and evaluates its assertions there. */
export async function runRegression({ fixture, recording, project, playerHash, openPlayer, mode }) {
  if (!isObj(fixture) || fixture.format !== REGRESSION_FORMAT) throw new Error(`fixture must be ${REGRESSION_FORMAT}.`);
  const assertions = checkAssertions(fixture.assertions);
  const at = fixture.reproduction?.untilFrame;
  const replay = await replayRecording({ recording, project, playerHash, openPlayer, mode, stopAt: at, collect: [at] });
  if (!replay.actualStates?.[at]) return { status: replay.status === 'incompatible' || replay.status === 'unsupported' || replay.status === 'invalid' ? replay.status : 'not-reached', replay: { status: replay.status, reason: replay.reason } };
  const results = evaluateAssertions(replay.actualStates[at], assertions);
  return { status: results.every((r) => r.passed) ? 'passed' : 'failed', frame: at, results, replay: { status: replay.status, mode: replay.mode, identity: replay.identity } };
}
