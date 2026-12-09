// Audio foundations (milestone "Professional gameplay", increment A): the mix, built-in music from rules,
// crossfades, intensity layers, pitch from a formula, variation, voice limits, ducking, and old games unchanged.
// Increment A2 adds checks of the signal itself: scenarios rendered by the real engine on an OfflineAudioContext and
// measured (loudness, peaks, clipping, pitch, loop seams, crossfades, intensity, ducking), the curated CC0 library,
// variants, voice priority and the audio profiles. Measuring a signal is not listening: how it sounds still needs a
// person on a phone.
// Needs `npm run build` and Chrome.
import { blankGame, Engine } from './gametools.mjs';
import { check, finish, root } from './lib.mjs';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SOUNDS, searchSounds } from '../server/sounds.mjs';

const engine = new Engine();

const rule = (id, when, then, condition = null) => ({ id, when, condition, then });
const after = (seconds) => ({ type: 'after', seconds });

/** A one-scene game; `meta` is merged into its meta (audio: undefined makes an old game's sound). */
function game(meta, rules, variables = []) {
  const p = blankGame('Audio');
  Object.assign(p.meta, meta);
  for (const key of Object.keys(meta)) if (meta[key] === undefined) delete p.meta[key];
  p.variables.push(...variables);
  p.scenes[0].music = 'music:calm';
  p.scenes[0].rules = rules;
  return p;
}

/** Plays a game in the lab and returns its audio observation after `frames`, with a tap first (unlocks audio). */
async function listen(project, frames = 60) {
  const { session } = await engine.startPlaytest(project);
  await engine.playtest('advance', { session, frames: 2, inputs: [{ frame: 1, type: 'tap', x: 20, y: 20 }] });
  await engine.playtest('advance', { session, frames });
  const o = (await engine.playtest('observe', { session })).observation;
  await engine.playtest('close', { session });
  return o.audio;
}

const MIX = { music: 60, effects: 100, ui: 80, duck: true, vary: 8, crossfade: 0.8 };
const STILL = { ...MIX, vary: 0 };
const probe = async (scenario) => {
  const r = await engine.agent('audioProbe', scenario);
  if (r.error) throw new Error(r.error);
  return r;
};
/** Windowed RMS (dB) between two times. */
const span = (r, from, to, what = 'rmsDb') => r.windows.filter((w) => w.at >= from - 1e-9 && w.at < to - 1e-9).map((w) => w[what]);
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const near = (a, b, tol) => Math.abs(a - b) <= tol;

try {
  // ── New games get the mix; old games keep their sound ──
  check('a game made now has a sound mix (meta.audio)', JSON.stringify(blankGame('x').meta.audio) === JSON.stringify(MIX), JSON.stringify(blankGame('x').meta.audio));
  const old = await listen(game({ audio: undefined }, []), 10);
  check('an old game (no meta.audio) plays without the mix', old && old.mix === false, JSON.stringify(old));
  check('the scene\'s built-in music plays, its three parts started together', old.music === 'music:calm' && old.playing === 3, JSON.stringify(old));
  check('audio is set up after the first tap', old.context !== 'none', old.context);
  console.log('headless audio context:', old.context, 'unlocked:', old.unlocked, '(a real phone needs a person to confirm)');

  // ── A1: built-in music started by a rule (it passed the check but did nothing before) ──
  for (const meta of [{ audio: undefined }, { audio: MIX }]) {
    const a = await listen(game(meta, [rule('m', after(0.2), [{ type: 'playMusic', music: 'music:dungeon', fade: 0.5 }])]), 30);
    check(`a rule's built-in music plays (${meta.audio ? 'with' : 'without'} a mix)`, a.music === 'music:dungeon', a.music);
  }
  const stop = await listen(game({ audio: MIX }, [rule('m', after(0.2), [{ type: 'playMusic', music: '' }])]), 30);
  check('"" stops the music', stop.music === null, String(stop.music));

  // ── Intensity: parts of a built-in piece ──
  const levels = async (level) => (await listen(game({ audio: MIX }, [rule('i', after(0.1), [{ type: 'musicIntensity', level, seconds: 0 }])], [{ name: 'wave', initial: 2, saved: false }]), 30));
  const calm = await levels(20);
  check('intensity 20: bass and chords only', JSON.stringify(calm.parts) === '[1,0,0]' && calm.intensity === 20, JSON.stringify(calm));
  const mid = await levels({ formula: 'wave * 25' });
  check('intensity from a formula (wave 2 → 50): drums half in, no tune yet', mid.intensity === 50 && mid.parts[1] > 0.4 && mid.parts[1] < 0.6 && mid.parts[2] === 0, JSON.stringify(mid));
  const full = await levels(100);
  check('intensity 100: the whole piece', JSON.stringify(full.parts) === '[1,1,1]', JSON.stringify(full.parts));

  // ── Pitch from a formula, channel, duck ──
  const pitched = await listen(game({ audio: MIX }, [rule('p', after(0.1), [
    { type: 'playSound', sound: 'slash', pitch: { formula: 'combo' }, vary: 0 },
    { type: 'playSound', sound: 'click', channel: 'ui', vary: 0 },
    { type: 'playSound', sound: 'coin', duck: true, vary: 0 },
  ])], [{ name: 'combo', initial: 5, saved: false }]), 20);
  const by = (n) => pitched.recent.find((r) => r.name === n);
  check('a kill sound\'s pitch follows the combo (formula combo = 5 → 5 semitones)', by('slash')?.played && Math.abs(by('slash').pitch - 5) < 1e-9, JSON.stringify(by('slash')));
  check('a button sound goes on the interface channel', by('click')?.channel === 'ui', JSON.stringify(by('click')));
  check('"duck" dips the music under a sound', by('coin')?.duck === true, JSON.stringify(by('coin')));

  // ── Variation and voice limits: ten coins in one frame ──
  const ten = (meta) => game(meta, [rule('c', after(0.1), Array.from({ length: 10 }, () => ({ type: 'playSound', sound: 'coin' })))]);
  const many = await listen(ten({ audio: MIX }), 10);
  const coins = many.recent.filter((r) => r.name === 'coin');
  check('with a mix, ten copies of a sound in one moment play once (no machine-gun stack)', coins.filter((r) => r.played).length === 1 && coins.filter((r) => r.why === 'merged').length === 9, JSON.stringify(coins.map((r) => r.played || r.why)));
  const pitches = [];
  for (let i = 0; i < 4; i++) pitches.push((await listen(game({ audio: MIX }, [rule('c', after(0.1), [{ type: 'playSound', sound: 'coin' }])]), 5)).recent.find((r) => r.name === 'coin').pitch);
  check('with a mix, repeats of a sound vary a little (within ±0.12 semitones at vary 8)', new Set(pitches).size > 1 && pitches.every((p) => Math.abs(p) <= 0.12 + 1e-9), JSON.stringify(pitches));
  const legacy = await listen(ten({ audio: undefined }), 10);
  const legacyCoins = legacy.recent.filter((r) => r.name === 'coin');
  check('an old game still plays all ten, unchanged in pitch', legacyCoins.length === 10 && legacyCoins.every((r) => r.played && r.pitch === 0), JSON.stringify(legacyCoins.map((r) => r.played && r.pitch)));
  check('an old game\'s big sounds do not duck (nothing changes without a mix)', !(await listen(game({ audio: undefined }, [rule('b', after(0.1), [{ type: 'playSound', sound: 'boom' }])]), 5)).recent.find((r) => r.name === 'boom').duck);
  check('with a mix, an explosion ducks the music by itself', (await listen(game({ audio: MIX }, [rule('b', after(0.1), [{ type: 'playSound', sound: 'boom' }])]), 5)).recent.find((r) => r.name === 'boom').duck === true);

  // ── Discovery: every sound listed, found by intent; Kenney recordings stored and played, from the pack ──
  const types = readFileSync(resolve(root, 'src/format/types.ts'), 'utf8');
  const names = (re) => JSON.parse(`[${types.match(re)[1].replace(/'/g, '"')}]`);
  const effectNames = names(/export const SOUND_NAMES = \[([^\]]+)\]/);
  const musicNames = names(/export const BUILTIN_MUSIC = \[([^\]]+)\]/);
  check('the sound list names every built-in effect and music, and nothing else', JSON.stringify(SOUNDS.effects.map((e) => e.id).sort()) === JSON.stringify([...effectNames].sort()) && JSON.stringify(SOUNDS.music.map((e) => e.id).sort()) === JSON.stringify([...musicNames].sort()));
  check('searching by intent: "kill" finds slash, "explosion" boom, "boss music" dungeon and tense, "menu" click', searchSounds('kill').effects[0]?.id === 'slash' && searchSounds('explosion').effects[0]?.id === 'boom' && ['music:dungeon', 'music:tense'].every((id) => searchSounds('boss music').music.some((m) => m.id === id)) && searchSounds('boss music').effects.length === 0 && searchSounds('menu').effects[0]?.id === 'click');
  let withSounds = game({ audio: MIX }, []);
  const stored = [];
  for (const e of SOUNDS.kenney) {
    const made = await engine.agent('useSound', withSounds, e.id);
    if (made.error) { stored.push(`${e.id}: ${made.error}`); continue; }
    withSounds = made.project;
    stored.push(made.key);
  }
  check('every listed Kenney recording can be stored by use_sound', stored.every((k) => !k.includes(':')), stored.join(', '));
  check('an unknown Kenney sound is refused with the list', ((await engine.agent('useSound', withSounds, 'kenney:laser')).error ?? '').includes('kenney:magic'));
  const origins = await engine.agent('provenance', withSounds);
  check('stored recordings pass restricted provenance (from Kenney\'s pack)', stored.every((k) => origins.find((o) => o.key === k)?.origin === 'pack'), JSON.stringify(origins.filter((o) => o.origin !== 'pack')));
  withSounds.scenes[0].rules = [rule('k', after(0.1), [{ type: 'playSound', sound: stored[0], pitch: 2, vary: 0 }])];
  const kenneyPlay = (await listen(withSounds, 20)).recent.find((r) => r.name === stored[0]);
  check('a stored recording plays, at the pitch asked (2 semitones)', kenneyPlay?.played && kenneyPlay.pitch === 2, JSON.stringify(kenneyPlay));

  // ── The checks name the fix ──
  const bad = game({ audio: MIX }, [rule('b', after(0.1), [{ type: 'playSound', sound: 'coin', pitch: 40, vary: 300, channel: 'radio' }, { type: 'musicIntensity', level: 150 }])]);
  const said = (await engine.agent('check', bad)).problems?.map((p) => p.message ?? p.en ?? p).join(' | ') ?? '';
  check('check names a pitch, variation, channel or intensity out of range', ['pitch', 'vary', 'channel', 'level'].every((w) => said.includes(`"${w}"`)), said);

  // ── A2 §3D: lifecycle: a new session (its clock starts again at 0) does not inherit the last one's voices ──
  const busy = await listen(game({ audio: MIX }, [rule('l', after(0.05), [{ type: 'playSound', sound: 'lose', duck: false }, { type: 'playSound', sound: 'win', duck: false }])]), 6);
  const fresh = await listen(game({ audio: MIX }, []), 1);
  check('a restarted game starts with no voices held from the one before', busy.voices === 2 && fresh.voices === 0, `before ${busy.voices}, after restart ${fresh.voices}`);

  // ── A2 §3A: the volume slider is applied once (it was applied twice with a mix: on the sound and on the channel) ──
  {
    const at = async (mix, v, volume = 100) => (await probe({ seconds: 0.5, mix, volumes: [v, 1], steps: [{ at: 0.05, sound: 'coin', volume }] })).rmsDb;
    const full = await at(STILL, 1);
    const half = await at(STILL, 0.5);
    const quarter = await at(STILL, 0.25);
    check('with a mix, effects slider 0.5 lowers a sound by 6.0 dB and 0.25 by 12.0 dB (before the fix: 12 and 24, applied on the sound and again on the channel)', near(full - half, 6.02, 0.1) && near(full - quarter, 12.04, 0.1), `full ${full}, 0.5 → −${(full - half).toFixed(2)} dB, 0.25 → −${(full - quarter).toFixed(2)} dB`);
    // Without a mix the slider is on the sound as it always was; the old compressor then evens levels a little, so
    // the check is that slider 0.5 sounds exactly like the sound asked at volume 50 (once), not 25 (twice).
    const legacyHalf = await at(null, 0.5);
    const legacy50 = await at(null, 1, 50);
    const legacy25 = await at(null, 1, 25);
    check('without a mix, slider 0.5 = the sound at volume 50, not 25 (applied once, as before)', near(legacyHalf, legacy50, 0.01) && !near(legacyHalf, legacy25, 1), `${legacyHalf} / ${legacy50} / ${legacy25} dBFS`);
  }
  // Compare the same deterministic waveform on the UI bus. click contains fresh random noise per
  // offline context, so comparing two independent clicks sometimes exceeds the unchanged tolerance.
  // click is still rendered by the built-in signal check below; this check isolates channel gain.
  const ui = async (v) => (await probe({ seconds: 0.3, mix: STILL, volumes: [v, 1], steps: [{ at: 0.02, sound: 'coin', channel: 'ui' }] })).rmsDb;
  const uiFull = await ui(1), uiHalf = await ui(0.5), uiQuarter = await ui(0.25);
  check('the slider lowers interface sounds once too (0.5 → −6 dB; 0.25 → −12 dB)', near(uiFull - uiHalf, 6.02, 0.3) && near(uiFull - uiQuarter, 12.04, 0.3), `full ${uiFull}, half ${uiHalf}, quarter ${uiQuarter} dBFS`);
  const silentFx = await probe({ seconds: 0.3, mix: STILL, volumes: [0, 1], steps: [{ at: 0.02, sound: 'coin' }] });
  check('effects slider at 0: nothing comes out', silentFx.peak === 0, `peak ${silentFx.peak}`);
  const musicAt = async (v) => mean(span(await probe({ seconds: 2, mix: STILL, volumes: [1, v], window: 0.25, steps: [{ at: 0, music: 'music:calm' }] }), 0.5, 2));
  const mFull = await musicAt(1);
  check('the music slider at 0.5 lowers the music by 6 dB, once', near(mFull - (await musicAt(0.5)), 6.02, 0.3), `full ${mFull.toFixed(2)} dBFS`);

  // ── §3C: non-silence, pitch, clipping ──
  const quiet = [];
  for (const name of effectNames) {
    const r = await probe({ seconds: 1.2, mix: STILL, steps: [{ at: 0.02, sound: name }] });
    if (!(r.peakDb > -40)) quiet.push(`${name} ${r.peakDb}`);
  }
  check('every built-in effect renders a real signal (peak above −40 dBFS)', quiet.length === 0, quiet.join(', '));
  const hz = async (pitch) => (await probe({ seconds: 0.2, mix: STILL, steps: [{ at: 0.01, sound: 'coin', pitch }], pitchIn: [{ from: 0.02, to: 0.07 }] })).pitches[0].hz;
  const [p0, p5, p12] = [await hz(0), await hz(5), await hz(12)];
  check('pitch is in the signal: coin\'s first note at 988 Hz, +5 semitones ×1.335, +12 ×2', near(p0, 988, 6) && near(p5 / p0, 2 ** (5 / 12), 0.01) && near(p12 / p0, 2, 0.01), `${p0} Hz, ${p5} Hz, ${p12} Hz`);
  const pileup = await probe({ seconds: 1.5, mix: STILL, steps: effectNames.flatMap((name, i) => [0, 1, 2].map((k) => ({ at: 0.05 + k * 0.04 + i * 0.002, sound: name }))) });
  check('60 sounds at once with a mix: no sample clips, the peak stays under full scale', pileup.clipped === 0 && pileup.peak < 1, `peak ${pileup.peakDb} dBFS, clipped ${pileup.clipped}`);
  const legacyPile = await probe({ seconds: 1.5, mix: null, steps: effectNames.flatMap((name, i) => [0, 1, 2].map((k) => ({ at: 0.05 + k * 0.04 + i * 0.002, sound: name }))) });
  console.log(`measured: the same pile-up without a mix (old games, unchanged): peak ${legacyPile.peakDb} dBFS, ${legacyPile.clipped} clipped samples`);

  // ── §3B: voices are bounded; important sounds have a bounded reserve, then replace the oldest ordinary sound ──
  // Six long sounds (0.34–1.03 s; the big ones asked not to duck, so they count as ordinary), four copies each, 35 ms
  // apart so none is merged: 24 voices. Then one more ordinary sound, then six important ones.
  const ordinary = [];
  for (let k = 0; k < 4; k++) ['lose', 'win', 'boom', 'clang', 'puff', 'whoosh'].forEach((name, i) => ordinary.push({ at: 0.01 + k * 0.035 + i * 0.001, sound: name, duck: false }));
  const crowd = await probe({ seconds: 0.6, mix: STILL, steps: [...ordinary, { at: 0.12, sound: 'coin' }, ...['jump', 'pop', 'knock', 'bounce', 'thud', 'hit'].map((sound, i) => ({ at: 0.125 + i * 0.003, sound, duck: true }))] });
  const played = crowd.outcomes.filter((o) => o.outcome?.played);
  const extra = crowd.outcomes.slice(ordinary.length);
  check('with a mix, 24 ordinary sounds fill the voices and a 25th ordinary one is limited', played.slice(0, 24).length === 24 && extra[0].outcome.played === false && extra[0].outcome.why === 'limited', JSON.stringify(extra[0].outcome));
  const important = extra.slice(1).map((o) => o.outcome);
  check('important sounds: 4 use the reserve, the next 2 replace the oldest ordinary sounds (never unbounded)', important.slice(0, 4).every((o) => o.played && !o.replaced) && important.slice(4).every((o) => o.played && o.replaced), JSON.stringify(important.map((o) => (o.played ? (o.replaced ? 'replaced' : 'reserve') : o.why))));
  check('the crowd does not clip either', crowd.clipped === 0, `peak ${crowd.peakDb}`);
  const flood = await probe({ seconds: 0.5, mix: null, steps: Array.from({ length: 60 }, (_, i) => ({ at: 0.01, sound: effectNames[i % effectNames.length] })) });
  check('without a mix, any game is capped at 48 sounds at once (hard cap)', flood.outcomes.filter((o) => o.outcome.played).length === 48, String(flood.outcomes.filter((o) => o.outcome.played).length));

  // ── §3C: music: loop seam, crossfade, intensity, ducking ──
  let lib = game({ audio: STILL }, []);
  for (const id of ['arcade:music-intense', 'arcade:music-menu', 'arcade:retro-slash']) lib = (await engine.agent('useSound', lib, id)).project;
  const loopLen = lib.assets['arcade-music-intense'].loop.end;
  const seam = await probe({ project: lib, seconds: loopLen + 0.8, mix: STILL, window: 0.02, steps: [{ at: 0, music: 'arcade-music-intense' }], samplesEvery: 1 });
  // A click at the seam is a sudden change of slope: the second difference there, against the piece's own largest.
  const x = seam.samples;
  const bend = (i) => Math.abs(x[i + 1] - 2 * x[i] + x[i - 1]);
  const bends = [];
  for (let i = 1; i < x.length - 1; i++) bends.push(bend(i));
  const typical = [...bends].sort((a, b) => a - b)[Math.floor(bends.length * 0.999)];
  const seamAt = Math.round((loopLen + 0.02) * seam.sampleRate);
  let worst = 0;
  for (let i = seamAt - 4; i <= seamAt + 4; i++) worst = Math.max(worst, bend(i));
  const around = span(seam, loopLen - 0.2, loopLen + 0.2);
  check('a library loop wraps with no click (the bend at the seam is within the piece\'s own 99.9th percentile)', worst <= typical, `seam ${worst.toFixed(5)}, 99.9th percentile ${typical.toFixed(5)}`);
  check('… and no gap (every 20 ms around the seam above −45 dBFS)', around.length > 0 && around.every((v) => v > -45), around.map((v) => v.toFixed(0)).join(' '));
  const fade = await probe({ project: lib, seconds: 4, mix: STILL, window: 0.1, steps: [{ at: 0, music: 'arcade-music-menu' }, { at: 1.5, music: 'arcade-music-intense', fade: 1 }] });
  const during = span(fade, 1.2, 3.0);
  check('a 1 s crossfade has no hole (no 100 ms window below −40 dBFS) and the music keeps going', during.every((v) => v > -40) && span(fade, 3, 4).every((v) => v > -40), during.map((v) => v.toFixed(0)).join(' '));
  const cut = await probe({ project: lib, seconds: 2.5, mix: STILL, window: 0.1, steps: [{ at: 0, music: 'arcade-music-menu' }, { at: 1.5, music: null, fade: 0.5 }] });
  check('stopping with a 0.5 s fade reaches silence within 0.6 s', span(cut, 2.1, 2.5).every((v) => v < -70), span(cut, 1.4, 2.5).map((v) => v.toFixed(0)).join(' '));
  // Loudness alone hardly moves (a piece's bass carries most of it); brightness shows the drums and tune coming in.
  const lvl = async (music, level) => {
    const r = await probe({ project: lib, seconds: 4, mix: STILL, window: 0.25, steps: [{ at: 0, music, intensity: level, seconds: 0 }] });
    return { loud: mean(span(r, 0.5, 4)), bright: mean(span(r, 0.5, 4, 'brightDb')) };
  };
  for (const music of ['music:tense', 'arcade-music-intense']) {
    const [i0, i50, i100] = [await lvl(music, 0), await lvl(music, 50), await lvl(music, 100)];
    check(`intensity is in the signal (${music}): brighter from 0 to 50 to 100, by at least 6 dB`, i0.bright < i50.bright && i50.bright < i100.bright && i100.bright - i0.bright > 6, `brightness ${i0.bright.toFixed(1)} → ${i50.bright.toFixed(1)} → ${i100.bright.toFixed(1)} dB; loudness ${i0.loud.toFixed(1)} → ${i100.loud.toFixed(1)} dBFS`);
  }
  const ramp = await probe({ seconds: 6, mix: STILL, window: 0.5, steps: [{ at: 0, music: 'music:tense', intensity: 0, seconds: 0 }, { at: 1, intensity: 100, seconds: 3 }] });
  const r = span(ramp, 0.5, 6, 'brightDb');
  check('a 3 s intensity change rises gradually, not at once', r[0] < r[3] && r[3] < r[5] && r[5] <= r[7] + 1 && r[8] - r[0] > 6, r.map((v) => v.toFixed(1)).join(' '));
  const base = await probe({ seconds: 3, mix: STILL, window: 0.1, steps: [{ at: 0, music: 'music:calm' }] });
  const ducked = await probe({ seconds: 3, mix: STILL, window: 0.1, steps: [{ at: 0, music: 'music:calm' }, { at: 1, sound: 'tick', volume: 1, duck: true }] });
  const dip = mean(span(base, 1.1, 1.2)) - mean(span(ducked, 1.1, 1.2));
  const back = mean(span(base, 2.2, 3)) - mean(span(ducked, 2.2, 3));
  check('ducking: the music dips about 8 dB under an important sound, then recovers fully', near(dip, 7.96, 1) && Math.abs(back) < 0.3, `dip ${dip.toFixed(2)} dB, after ${back.toFixed(2)} dB`);
  const noDuck = await probe({ seconds: 3, mix: { ...STILL, duck: false }, window: 0.1, steps: [{ at: 0, music: 'music:calm' }, { at: 1, sound: 'tick', volume: 1, duck: true }] });
  const noDip = mean(span(base, 1.1, 1.2)) - mean(span(noDuck, 1.1, 1.2));
  check('… and not at all with "duck": false', Math.abs(noDip) < 0.3, `${noDip.toFixed(2)} dB`);

  // ── §5–7: the curated library, variants, profiles ──
  const { LIBRARY } = await import('../server/sounds.mjs').then((m) => ({ LIBRARY: m.SOUNDS.library }));
  const libraryJson = JSON.parse(readFileSync(resolve(root, 'src/format/audio-library.json'), 'utf8'));
  check('every library file is CC0, with its archive, page, author and sha256 recorded', libraryJson.license === 'CC0-1.0' && Object.values(libraryJson.archives).every((a) => a.license === 'CC0-1.0' && a.page.startsWith('https://opengameart.org/content/') && /^[0-9a-f]{64}$/.test(a.sha256) && a.author) && libraryJson.entries.every((e) => e.files.every((f) => /^[0-9a-f]{64}$/.test(f.sha256) && /^[0-9a-f]{64}$/.test(f.source.sha256) && libraryJson.archives[f.source.archive])));
  const { createHash } = await import('node:crypto');
  const badFiles = libraryJson.entries.flatMap((e) => e.files).filter((f) => createHash('sha256').update(readFileSync(resolve(root, 'src/editor/packs/arcade-audio', f.file))).digest('hex') !== f.sha256);
  check('every stored library file matches the sha256 in the manifest', badFiles.length === 0, badFiles.map((f) => f.file).join(', '));
  check('the credits name every pack the library uses', Object.values(libraryJson.archives).every((a) => readFileSync(resolve(root, 'AUDIO-CREDITS.md'), 'utf8').includes(a.page)));
  check('the library covers the gameplay, interface and music roles asked for', ['dash', 'slash', 'hit', 'destroy', 'heavy', 'shot', 'explosion', 'damage', 'collect', 'powerup', 'milestone', 'wave', 'boss', 'victory', 'defeat', 'select', 'confirm', 'cancel', 'transition', 'achievement', 'menu', 'calm', 'energetic', 'intense'].every((role) => LIBRARY.some((e) => e.role === role)), '');
  let whole = game({ audio: STILL }, []);
  const silentLib = [];
  for (const e of LIBRARY) {
    const made = await engine.agent('useSound', whole, e.id);
    if (made.error) { silentLib.push(`${e.id}: ${made.error}`); continue; }
    whole = made.project;
  }
  for (const e of LIBRARY.filter((x) => x.kind === 'effect')) {
    const key = `arcade-${e.id.slice(7)}`;
    const r = await probe({ project: whole, seconds: Math.min(2.2, e.seconds + 0.4), mix: STILL, steps: [{ at: 0.15, sound: key }] });
    if (!(r.peakDb > -30) || r.clipped) silentLib.push(`${e.id} peak ${r.peakDb} clipped ${r.clipped}`);
  }
  check('every library effect can be stored and renders a real signal without clipping', silentLib.length === 0, silentLib.join('; '));
  const libOrigins = await engine.agent('provenance', whole);
  check('stored library sounds (with their variants) pass restricted provenance', libOrigins.filter((o) => o.key.startsWith('arcade-')).every((o) => o.origin === 'pack'), JSON.stringify(libOrigins.filter((o) => o.origin !== 'pack').slice(0, 3)));
  const forged = structuredClone(whole);
  forged.assets['arcade-retro-slash'].variants[0] = forged.assets['arcade-neon-hit'].src;
  check('a library sound whose variant was swapped is caught by provenance', (await engine.agent('provenance', forged)).find((o) => o.key === 'arcade-retro-slash').origin === 'changed');
  check('the library music keeps its measured loop', JSON.stringify(whole.assets['arcade-music-boss'].loop) === JSON.stringify(libraryJson.entries.find((e) => e.id === 'music-boss').loopPoints));
  const variants = game({ audio: MIX }, [rule('v', after(0.1), [{ type: 'playSound', sound: 'arcade-retro-slash' }]), rule('v2', { type: 'every', seconds: 0.2 }, [{ type: 'playSound', sound: 'arcade-retro-slash' }])]);
  variants.assets = lib.assets;
  const vs = (await listen(variants, 150)).recent.filter((r) => r.name === 'arcade-retro-slash' && r.played).map((r) => r.variant);
  check('a sound with variants picks among them and never repeats the same one twice in a row', vs.length >= 5 && new Set(vs).size === 3 && vs.every((v, i) => i === 0 || v !== vs[i - 1]), JSON.stringify(vs));

  for (const id of ['retro-arcade', 'neon-arcade', 'minimal-electronic']) {
    const made = await engine.agent('audioProfile', game({ audio: MIX }, []), id);
    if (made.error) { check(`profile ${id} applies`, false, made.error); continue; }
    const ok = (await engine.agent('check', made.project)).problems.length === 0;
    check(`profile ${id}: mix and a sound for each moment, the game still checks clean`, made.project.meta.audio.profile === id && Object.keys(made.project.meta.audio.sounds).length >= 10 && ok, Object.keys(made.project.meta.audio.sounds).join(','));
  }
  const over = await engine.agent('audioProfile', game({ audio: MIX }, []), 'retro-arcade', { hit: 'arcade:neon-hit', wave: 'win' });
  check('a profile\'s sound can be overridden per moment or role', over.project.meta.audio.sounds.hit.sound === 'arcade-neon-hit' && over.roles.wave === 'win');
  check('an unknown profile or moment is refused with the list', ((await engine.agent('audioProfile', game({}, []), 'lofi')).error ?? '').includes('retro-arcade') && ((await engine.agent('audioProfile', game({}, []), 'retro-arcade', { kill: 'coin' })).error ?? '').includes('attack'));
  const mapped = over.project;
  mapped.variables.push({ name: 'x', initial: 0, saved: false });
  mapped.scenes[0].objects.push({ id: 'dummy', name: 'dummy', x: 100, y: 100, width: 40, height: 40, visual: { kind: 'rect', color: '#fff' }, tags: [], visible: true, behaviors: [] });
  mapped.scenes[0].rules = [rule('f', after(0.1), [{ type: 'feedback', event: 'hit', target: { by: 'id', id: 'dummy' } }, { type: 'feedback', event: 'collect', target: { by: 'id', id: 'dummy' } }])];
  const heard = (await listen(mapped, 20)).recent.map((r) => r.name);
  check('the feedback action plays the profile\'s sound for the moment (hit → neon-hit override, collect → retro-collect)', heard.includes('arcade-neon-hit') && heard.includes('arcade-retro-collect') && !heard.includes('hit') && !heard.includes('coin'), heard.join(','));
  const badMap = game({ audio: { ...MIX, sounds: { kill: { sound: 'coin' }, hit: { sound: 'nope' } } } }, []);
  const saidMap = (await engine.agent('check', badMap)).problems.join(' | ');
  check('check names a wrong moment or a missing sound in meta.audio.sounds', saidMap.includes('"kill"') && saidMap.includes('"nope"'), saidMap.slice(0, 200));
  const balance = [];
  for (const [name, key] of [['slash', 'arcade-retro-slash']]) {
    const a = await probe({ seconds: 0.5, mix: STILL, steps: [{ at: 0.02, sound: name }] });
    const b = await probe({ project: lib, seconds: 0.5, mix: STILL, steps: [{ at: 0.02, sound: key }] });
    balance.push(`${name} ${a.peakDb}/${a.rmsDb} vs ${key} ${b.peakDb}/${b.rmsDb}`);
  }
  console.log(`measured (peak/RMS dBFS): ${balance.join('; ')}`);
} finally {
  await engine.close();
}
finish('audio.smoke.mjs');
