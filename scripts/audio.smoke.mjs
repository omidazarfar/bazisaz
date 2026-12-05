// Audio foundations (milestone "Professional gameplay", increment A): the mix, built-in music from rules,
// crossfades, intensity layers, pitch from a formula, variation, voice limits, ducking, and old games unchanged.
// What it checks is what the engine decides (what plays, at which pitch, on which channel, which music and parts);
// it cannot hear anything. How it sounds needs a person listening on a phone.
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
} finally {
  await engine.close();
}
finish('audio.smoke.mjs');
