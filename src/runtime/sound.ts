import { seededRandom } from './random';

import { isBuiltinMusic, SOUND_NAMES, type AudioMix, type GameProject, type LoopPoints, type SoundName } from '../format/types';
import { builtinMusic, builtinStems, limit } from './music';

const audioRandom = seededRandom(crypto.getRandomValues(new Uint32Array(1))[0]);

/**
 * Built-in sound effects, synthesised on the spot so a game needs no audio
 * files. Each is a few layers played together, the way game sounds are made:
 * notes (a coin's "ding-ding", a win's rising chord), pitch sweeps, and bursts
 * of filtered noise for the body of a hit or an explosion. They all go
 * through one compressor, so many at once stay clean instead of clipping.
 */
interface Layer {
  wave: OscillatorType | 'noise';
  /** Pitch at the start and, if it slides, at the end (Hz). For noise: the filter's cut-off. */
  from: number;
  to?: number;
  /** When it starts after the sound does, and how long it lasts (s). */
  at?: number;
  seconds: number;
  gain?: number;
  /** A low-pass filter on a tone, softening it (Hz). */
  soften?: number;
}

const note = (wave: OscillatorType, hz: number, at: number, seconds: number, gain = 1): Layer => ({ wave, from: hz, at, seconds, gain });

const SOUNDS: Record<SoundName, Layer[]> = {
  jump: [{ wave: 'square', from: 280, to: 720, seconds: 0.16, gain: 0.5, soften: 2600 }, { wave: 'sine', from: 140, to: 360, seconds: 0.14, gain: 0.7 }],
  coin: [note('square', 988, 0, 0.08, 0.35), note('square', 1319, 0.07, 0.28, 0.35), { wave: 'sine', from: 2638, at: 0.07, seconds: 0.22, gain: 0.25 }],
  hit: [{ wave: 'noise', from: 1400, to: 300, seconds: 0.12, gain: 0.9 }, { wave: 'triangle', from: 190, to: 70, seconds: 0.16, gain: 0.8 }],
  win: [523, 659, 784].map((hz, i) => note('triangle', hz, i * 0.1, 0.18, 0.8))
    .concat([note('triangle', 1047, 0.3, 0.5, 0.9), note('sine', 2093, 0.3, 0.45, 0.25), note('square', 523, 0.3, 0.45, 0.12)]),
  lose: [392, 330, 262].map((hz, i) => ({ ...note('triangle', hz, i * 0.16, 0.2, 0.8), soften: 1800 }))
    .concat([{ wave: 'sawtooth', from: 196, to: 98, at: 0.48, seconds: 0.55, gain: 0.35, soften: 900 }]),
  click: [note('sine', 1500, 0, 0.035, 0.6), { wave: 'noise', from: 6000, seconds: 0.02, gain: 0.25 }],
  pop: [{ wave: 'sine', from: 380, to: 1300, seconds: 0.07, gain: 0.9 }, { wave: 'noise', from: 3000, seconds: 0.03, gain: 0.2 }],
  laser: [{ wave: 'square', from: 1800, to: 180, seconds: 0.2, gain: 0.35, soften: 3500 }, { wave: 'sawtooth', from: 1810, to: 190, seconds: 0.2, gain: 0.15, soften: 2500 }],
  boom: [{ wave: 'noise', from: 900, to: 80, seconds: 0.7, gain: 1 }, { wave: 'sine', from: 110, to: 35, seconds: 0.55, gain: 1 }],
  powerup: [523, 659, 784, 1047, 1319].map((hz, i) => note('square', hz, i * 0.055, 0.12, 0.3))
    .concat([{ wave: 'triangle', from: 600, to: 2400, seconds: 0.35, gain: 0.35 }]),
  bounce: [{ wave: 'sine', from: 180, to: 520, seconds: 0.12, gain: 0.9 }, { wave: 'triangle', from: 360, to: 1040, seconds: 0.08, gain: 0.25 }],
  tick: [note('sine', 1900, 0, 0.025, 0.5), { wave: 'noise', from: 8000, seconds: 0.012, gain: 0.15 }],
  // Materials being hit: hollow wood, a heavy stone, ringing metal, breaking glass, squeaky rubber.
  knock: [{ wave: 'triangle', from: 420, to: 260, seconds: 0.09, gain: 0.9 }, { wave: 'noise', from: 2200, to: 600, seconds: 0.05, gain: 0.45 }],
  clang: [note('square', 820, 0, 0.35, 0.18), note('sine', 1230, 0, 0.5, 0.35), note('sine', 2050, 0, 0.3, 0.2), { wave: 'noise', from: 5000, seconds: 0.03, gain: 0.4 }],
  thud: [{ wave: 'sine', from: 120, to: 50, seconds: 0.2, gain: 1 }, { wave: 'noise', from: 500, to: 120, seconds: 0.12, gain: 0.7 }],
  shatter: [{ wave: 'noise', from: 9000, to: 2500, seconds: 0.35, gain: 0.8 }, ...[2600, 3400, 4100, 3000].map((hz, i) => note('sine', hz, i * 0.035, 0.12, 0.25))],
  squeak: [{ wave: 'sine', from: 700, to: 1300, seconds: 0.1, gain: 0.5 }, { wave: 'triangle', from: 300, to: 160, seconds: 0.1, gain: 0.5 }],
  // A blade (2026-12-01): a sharp hiss cut short, a thin ring; a swish through the air; a soft cloud bursting.
  slash: [{ wave: 'noise', from: 7000, to: 1800, seconds: 0.13, gain: 0.85 }, note('sine', 3100, 0.01, 0.22, 0.12), { wave: 'triangle', from: 160, to: 60, at: 0.05, seconds: 0.14, gain: 0.6 }],
  whoosh: [{ wave: 'noise', from: 600, to: 2600, seconds: 0.22, gain: 0.5 }, { wave: 'noise', from: 2600, to: 500, at: 0.18, seconds: 0.16, gain: 0.35 }],
  puff: [{ wave: 'noise', from: 1500, to: 200, seconds: 0.45, gain: 0.7 }, { wave: 'sine', from: 160, to: 70, seconds: 0.25, gain: 0.5 }],
  // M4.A presentation sounds: new timbres so games need not all share the coin/jump/hit/click set.
  splash: [{ wave: 'noise', from: 3200, to: 700, seconds: 0.32, gain: 0.7 }, { wave: 'noise', from: 6500, to: 1800, at: 0.04, seconds: 0.18, gain: 0.35 }, { wave: 'sine', from: 240, to: 110, seconds: 0.22, gain: 0.55 }],
  ripple: [{ wave: 'sine', from: 520, to: 780, seconds: 0.09, gain: 0.32 }, { wave: 'sine', from: 660, to: 990, at: 0.07, seconds: 0.1, gain: 0.24 }, { wave: 'noise', from: 2400, to: 900, seconds: 0.12, gain: 0.12 }],
  drip: [{ wave: 'sine', from: 1500, to: 520, seconds: 0.07, gain: 0.55 }, { wave: 'sine', from: 2300, to: 900, at: 0.05, seconds: 0.09, gain: 0.2 }],
  bubble: [{ wave: 'sine', from: 330, to: 980, seconds: 0.09, gain: 0.55 }, { wave: 'sine', from: 540, to: 1500, at: 0.06, seconds: 0.07, gain: 0.3 }, { wave: 'noise', from: 5000, seconds: 0.02, gain: 0.1 }],
  chime: [note('sine', 1319, 0, 0.7, 0.45), note('sine', 1976, 0, 0.55, 0.22), note('sine', 2637, 0.01, 0.4, 0.14), note('sine', 3951, 0.01, 0.25, 0.07)],
  sparkle: [1568, 1976, 2349, 3136].map((hz, i) => note('sine', hz, i * 0.045, 0.22, 0.32)).concat([{ wave: 'noise', from: 9000, at: 0.02, seconds: 0.15, gain: 0.06 }]),
  bell: [note('sine', 880, 0, 0.9, 0.4), note('sine', 1397, 0, 0.7, 0.22), note('sine', 2214, 0, 0.5, 0.12), note('triangle', 440, 0, 0.5, 0.18)],
  tap: [{ wave: 'sine', from: 820, to: 560, seconds: 0.05, gain: 0.7, soften: 3000 }, { wave: 'noise', from: 2500, seconds: 0.012, gain: 0.12 }],
  pluck: [{ wave: 'triangle', from: 440, to: 436, seconds: 0.28, gain: 0.55, soften: 2200 }, note('sine', 880, 0, 0.18, 0.18), { wave: 'noise', from: 3000, seconds: 0.01, gain: 0.15 }],
  bonk: [{ wave: 'sine', from: 300, to: 130, seconds: 0.14, gain: 0.95 }, { wave: 'triangle', from: 600, to: 220, seconds: 0.09, gain: 0.3 }],
  servo: [{ wave: 'sawtooth', from: 150, to: 360, seconds: 0.18, gain: 0.22, soften: 1400 }, { wave: 'square', from: 900, to: 1500, seconds: 0.08, gain: 0.1, soften: 3000 }],
  beep: [note('square', 1200, 0, 0.06, 0.28), note('square', 1600, 0.08, 0.08, 0.28)],
  zap: [{ wave: 'sawtooth', from: 2400, to: 300, seconds: 0.16, gain: 0.3, soften: 4000 }, { wave: 'noise', from: 7000, to: 1500, seconds: 0.1, gain: 0.3 }],
  rustle: [{ wave: 'noise', from: 4200, to: 2400, seconds: 0.28, gain: 0.3 }, { wave: 'noise', from: 3000, to: 1800, at: 0.12, seconds: 0.22, gain: 0.2 }],
  crunch: [{ wave: 'noise', from: 2200, to: 500, seconds: 0.16, gain: 0.85 }, { wave: 'noise', from: 3500, to: 900, at: 0.06, seconds: 0.1, gain: 0.5 }, { wave: 'sine', from: 140, to: 70, seconds: 0.14, gain: 0.7 }],
  magic: [{ wave: 'sine', from: 600, to: 2600, seconds: 0.45, gain: 0.3 }, ...[1319, 1760, 2093, 2637].map((hz, i) => note('sine', hz, 0.08 + i * 0.07, 0.4, 0.2)), { wave: 'noise', from: 9000, at: 0.1, seconds: 0.3, gain: 0.05 }],
};


/** How long a sound of this name lasts, in seconds. */
export const length = (name: SoundName) => Math.max(...SOUNDS[name].map((l) => (l.at ?? 0) + l.seconds));

// ── The audio graph ─────────────────────────────────────────────────────────────────────────────────────────────
//
// Without a mix (every game made before `meta.audio`), sounds are wired exactly as they always were: built-in
// effects through one compressor at 0.32, added clips at 0.8 straight out, music at 0.6. With a mix, music, effects
// and interface sounds each go through their own level, then a gentle glue compressor and a hard safety limiter.
// The music goes under a "duck" level first. Music always plays through Web Audio: it loops without a gap,
// crossfades, and obeys its volume on iPhones, where an <audio> element's volume is ignored. A long piece of the
// game's own (over LONG_MUSIC seconds) still streams through an <audio> element routed into the same music level,
// so it is not decoded whole into memory. An <audio> element alone is used only where Web Audio is missing.

type Ctx = BaseAudioContext;
let context: Ctx | null = null;
let output: AudioNode | null = null;
let noise: AudioBuffer | null = null;
let mix: AudioMix | null = null;
let master: AudioNode | null = null;
let buses: { music: GainNode; duck: GainNode; effects: GainNode; ui: GainNode } | null = null;
let legacyMusic: GainNode | null = null;

function audioContext(): Ctx | null {
  if (!context) {
    const Ctor = (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
      ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  return context;
}
const live = (audio: Ctx): audio is AudioContext => 'resume' in audio && !('startRendering' in audio);
function wake(audio: Ctx): void {
  if (live(audio) && audio.state === 'suspended' && !musicPaused) void audio.resume().catch(() => {});
}

/** Everything built in goes through one gentle compressor at a modest level (no mix: as always). */
function out(audio: Ctx): AudioNode {
  if (!output) {
    const squeeze = audio.createDynamicsCompressor();
    squeeze.threshold.value = -18;
    squeeze.ratio.value = 6;
    const level = audio.createGain();
    level.gain.value = 0.32;
    level.connect(squeeze).connect(audio.destination);
    output = level;
  }
  return output;
}

const level = (value: number | undefined, fallback: number) => Math.min(100, Math.max(0, value ?? fallback)) / 100;
/** A game's mix with every level filled in. */
const MIX_DEFAULTS = { music: 60, effects: 100, ui: 80, duck: true, vary: 8, crossfade: 0.8 };

function mixBuses(audio: Ctx) {
  if (!buses) {
    if (!master) {
      // Glue: a gentle compressor that evens out many sounds at once. Then a hard limiter just under full scale, so
      // a pile of sounds can get louder only up to a point and never clips.
      const glue = audio.createDynamicsCompressor();
      glue.threshold.value = -14;
      glue.knee.value = 10;
      glue.ratio.value = 4;
      glue.attack.value = 0.003;
      glue.release.value = 0.2;
      const safety = audio.createDynamicsCompressor();
      safety.threshold.value = -3;
      safety.knee.value = 0;
      safety.ratio.value = 20;
      safety.attack.value = 0.001;
      safety.release.value = 0.1;
      const trim = audio.createGain();
      trim.gain.value = 0.89;
      glue.connect(safety).connect(trim).connect(audio.destination);
      master = glue;
    }
    const gain = (to: AudioNode) => {
      const g = audio.createGain();
      g.connect(to);
      return g;
    };
    const duck = gain(master);
    buses = { duck, music: gain(duck), effects: gain(master), ui: gain(master) };
  }
  applyLevels();
  return buses;
}

/** Where music goes: the music level of the mix, or (no mix) straight out as before. */
function musicOut(audio: Ctx): GainNode {
  if (mix) return mixBuses(audio).music;
  if (!legacyMusic) {
    legacyMusic = audio.createGain();
    legacyMusic.connect(audio.destination);
  }
  applyLevels();
  return legacyMusic;
}

/**
 * The game's volume sliders (effectsVolume, musicVolume) are applied exactly once: on the channel levels with a mix,
 * on each sound without one (as before). The music slider is always on the music level.
 */
function applyLevels(): void {
  const m = mix ? { ...MIX_DEFAULTS, ...mix } : null;
  if (buses && m) {
    // Music sits under the effects: 0.55 at full, so a level of 60 is about a third of full scale.
    buses.music.gain.value = 0.55 * level(m.music, 60) * musicVolume;
    buses.effects.gain.value = level(m.effects, 100) * effectsVolume;
    buses.ui.gain.value = level(m.ui, 80) * effectsVolume;
  }
  if (legacyMusic) legacyMusic.gain.value = 0.6 * musicVolume;
  if (fallbackMusic) fallbackMusic.volume = 0.6 * musicVolume;
}

/** The game's mix, or null for the sound of games made before it. Called when a game starts. */
export function configureAudio(settings: AudioMix | undefined | null): void {
  mix = settings ? { ...settings } : null;
  applyLevels();
  if (context) prime(context);
}

/**
 * Builds the output (mix channels and compressors, or the old compressor) ahead of the first sound. A compressor
 * starts out squeezing hard and lets go over its release time, so built at the first sound it made that sound about
 * 16 dB quieter (measured); built now, it has settled on silence by the time anything plays.
 */
function prime(audio: Ctx): void {
  if (mix) mixBuses(audio);
  else out(audio);
}

// ── Unlocking ───────────────────────────────────────────────────────────────────────────────────────────────────

let unlocked = false;

/**
 * Called inside every touch, click and key handler. Browsers (iOS Safari most strictly) let audio start only from
 * such a handler, and a finger going down does not count, only lifting it does; so this is called on both. The
 * first call also plays one silent sample, which is what iOS needs to open its audio.
 */
export function unlockAudio(): void {
  try {
    const audio = audioContext();
    if (audio && live(audio)) {
      if (audio.state !== 'running') void audio.resume().then(() => { unlocked = audio.state === 'running'; }, () => {});
      if (!unlocked) {
        const silent = audio.createBufferSource();
        silent.buffer = audio.createBuffer(1, 1, audio.sampleRate);
        silent.connect(audio.destination);
        silent.start();
      }
      unlocked ||= audio.state === 'running';
      prime(audio);
    }
    if (fallbackMusic?.paused && !musicPaused) void fallbackMusic.play().catch(() => {});
  } catch {
    // No audio here; the game plays on silently.
  }
}

/** White noise, made once per audio context and reused. */
function whiteNoise(audio: Ctx): AudioBuffer {
  if (!noise) {
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = audioRandom() * 2 - 1;
  }
  return noise;
}

/** How loud the effects and the music are, 0 to 1: a game's volume sliders set them (flagship Phase D). */
let effectsVolume = 1;
let musicVolume = 1;
export function setVolumes(effects: number, musicLevel: number): void {
  effectsVolume = Math.min(1, Math.max(0, effects));
  musicVolume = Math.min(1, Math.max(0, musicLevel));
  applyLevels();
}

// ── Effects ─────────────────────────────────────────────────────────────────────────────────────────────────────

export interface SoundOptions {
  /** Semitones up or down. */
  pitch?: number;
  /** 0 to 100: a random difference in pitch (up to ±1.5 semitones at 100) and loudness (up to −30 %) each time. */
  vary?: number;
  channel?: 'effects' | 'ui';
  /** The music dips under this sound. Also makes it important: it may take the place of an ordinary sound. */
  duck?: boolean;
}

/** What happened to a sound that was asked for, for the playtest lab and tests. */
export type SoundOutcome =
  | { played: true; pitch: number; channel: 'effects' | 'ui'; duck: boolean; replaced?: boolean; variant?: number }
  | { played: false; why: 'silent' | 'limited' | 'merged' | 'missing' | 'unavailable' };

/** A sound playing now: when it started and ends (voice clock), whether it is important, and how to cut it short. */
interface Voice {
  name: string;
  start: number;
  end: number;
  important: boolean;
  stop: () => void;
}
let voices: Voice[] = [];
/** At most this many copies of one sound at once, and all sounds together, in a game with a mix. */
const SAME_VOICES = 4;
const ALL_VOICES = 24;
/** Important sounds may go beyond ALL_VOICES by this many, never more (then they replace ordinary ones). */
const RESERVED = 4;
/** For every game, mix or not: no more sounds than this at once, whatever asks for them. */
const HARD_CAP = 48;
/** Built-in sounds that duck the music by themselves in a game with a mix: the big moments. */
const DUCKERS = new Set(['lose', 'win', 'boom']);

/**
 * The clock voices are counted by, in seconds: the game's unscaled clock (set by the game), so the playtest lab's
 * frames count as the time they stand for, and audio that has not been unlocked yet (its clock stands still) does
 * not hold voices forever.
 */
const wallClock = () => performance.now() / 1000;
let clock: () => number = wallClock;
export function setAudioClock(read: () => number): () => void {
  let currentRead = read;
  const ownedClock = () => currentRead();
  clock = ownedClock;
  // A new clock is a new timeline (a restart, another lab session): voices counted on the old one would otherwise
  // hold their places until the new clock caught up with their end times.
  voices = [];
  return () => {
    // Also releases the callback when an offline render temporarily saves this clock.
    currentRead = wallClock;
    if (clock === ownedClock) {
      clock = wallClock;
      voices = [];
    }
  };
}

type Admission = { ok: true; replaced: boolean } | { ok: false; why: 'limited' | 'merged' };

/**
 * Whether another sound may start now. Bounded for every game (HARD_CAP). With a mix: a second copy within 30 ms
 * is merged into the first; at most SAME_VOICES copies of one sound and ALL_VOICES in all. An important sound
 * (one that ducks) is never merged away by ordinary ones and may use RESERVED extra voices; past those it takes the
 * place of the oldest ordinary sound (faded out in 20 ms); if every voice is important too, it is limited.
 */
function admit(name: string, important: boolean): Admission {
  const now = clock();
  voices = voices.filter((v) => v.end > now);
  const same = voices.filter((v) => v.name === name);
  if (mix) {
    if (same.some((v) => v.start > now - 0.03 && (v.important || !important))) return { ok: false, why: 'merged' };
    if (same.length >= SAME_VOICES && !important) return { ok: false, why: 'limited' };
    if (important && same.filter((v) => v.important).length >= SAME_VOICES) return { ok: false, why: 'limited' };
  }
  const cap = mix ? ALL_VOICES + (important ? RESERVED : 0) : HARD_CAP;
  if (voices.length < cap && voices.length < HARD_CAP) return { ok: true, replaced: false };
  if (mix && important) {
    const victim = voices.filter((v) => !v.important).sort((a, b) => a.start - b.start)[0];
    if (victim) {
      victim.stop();
      voices = voices.filter((v) => v !== victim);
      return { ok: true, replaced: true };
    }
  }
  return { ok: false, why: 'limited' };
}

function duckMusic(audio: Ctx, seconds: number): void {
  if (!mix || mix.duck === false || !buses) return;
  const g = buses.duck.gain;
  const now = audio.currentTime;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(0.4, now + 0.04);
  g.setValueAtTime(0.4, now + Math.max(0.1, seconds));
  g.linearRampToValueAtTime(1, now + Math.max(0.1, seconds) + 0.5);
}

/** Rule volumes are percentages. Older projects play at full volume. */
export function playEffect(project: GameProject, name: string, volume = 100, options: SoundOptions = {}): SoundOutcome {
  // The effects slider: on the channel level with a mix (applyLevels), on the sound itself without one, as before.
  const loud = (Math.min(100, Math.max(0, volume)) / 100) * (mix ? 1 : effectsVolume);
  if (!loud || (mix && !effectsVolume)) return { played: false, why: 'silent' };
  if ((SOUND_NAMES as readonly string[]).includes(name)) return playSound(name as SoundName, loud, options);
  const asset = project.assets[name];
  if (asset?.type === 'sound') {
    // A sound with variants plays one of them, never the same one twice in a row.
    const all = [asset.src, ...(asset.variants ?? [])];
    const pick = all.length > 1 ? nextVariant(name, all.length) : 0;
    const outcome = playClip(all[pick], loud * (asset.volume === undefined ? 1 : asset.volume / 100), options, name);
    return outcome.played && all.length > 1 ? { ...outcome, variant: pick } : outcome;
  }
  return { played: false, why: 'missing' };
}

const lastVariant = new Map<string, number>();
function nextVariant(name: string, count: number): number {
  const last = lastVariant.get(name);
  let pick = Math.floor(audioRandom() * (last === undefined ? count : count - 1));
  if (last !== undefined && pick >= last) pick++;
  lastVariant.set(name, pick);
  return pick;
}

/** The pitch a play is at, in semitones, and how much quieter it is (0 to 1), with the game's variation. */
function varied(options: SoundOptions): { semitones: number; quieter: number } {
  const vary = (options.vary ?? (mix ? (mix.vary ?? MIX_DEFAULTS.vary) : 0)) / 100;
  const semitones = Math.max(-24, Math.min(24, options.pitch ?? 0)) + (audioRandom() * 2 - 1) * 1.5 * vary;
  return { semitones, quieter: audioRandom() * 0.3 * vary };
}

/** A voice's own level, into the channel; cutting it short fades it in 20 ms and stops its sources. */
function voiceGain(audio: Ctx, into: AudioNode, sources: AudioScheduledSourceNode[]): { gain: GainNode; stop: () => void } {
  const gain = audio.createGain();
  gain.connect(into);
  return {
    gain,
    stop: () => {
      const now = audio.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.02);
      for (const s of sources) {
        try {
          s.stop(now + 0.03);
        } catch {
          // Already stopped.
        }
      }
    },
  };
}

export function playSound(name: SoundName, loud = 1, options: SoundOptions = {}): SoundOutcome {
  try {
    const audio = audioContext();
    if (!audio) return { played: false, why: 'unavailable' };
    wake(audio);
    const duck = options.duck ?? (Boolean(mix) && DUCKERS.has(name));
    const admitted = admit(name, duck);
    if (!admitted.ok) return { played: false, why: admitted.why };
    const { semitones, quieter } = varied(options);
    const rate = 2 ** (semitones / 12);
    const channel = options.channel ?? 'effects';
    // With a mix, the built-in level (0.32) and compressor move onto the effects or interface level.
    const into = mix ? mixBuses(audio)[channel] : out(audio);
    const base = mix ? 0.32 : 1;
    const sources: AudioScheduledSourceNode[] = [];
    const voice = voiceGain(audio, into, sources);
    const start = audio.currentTime + 0.005;
    for (const layer of SOUNDS[name]) {
      const t = start + (layer.at ?? 0);
      const end = t + layer.seconds;
      const gain = audio.createGain();
      // A very short attack, then a smooth fall to silence: no clicks at either end.
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, (layer.gain ?? 1) * loud * base * (1 - quieter)), t + Math.min(0.006, layer.seconds / 4));
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      gain.connect(voice.gain);
      let source: AudioScheduledSourceNode;
      let node: AudioNode = gain;
      if (layer.wave === 'noise' || layer.soften) {
        const filter = audio.createBiquadFilter();
        filter.type = 'lowpass';
        const cut = (layer.wave === 'noise' ? layer.from : layer.soften!) * rate;
        filter.frequency.setValueAtTime(cut, t);
        if (layer.wave === 'noise' && layer.to) filter.frequency.exponentialRampToValueAtTime(layer.to * rate, end);
        filter.connect(gain);
        node = filter;
      }
      if (layer.wave === 'noise') {
        const buffer = audio.createBufferSource();
        buffer.buffer = whiteNoise(audio);
        source = buffer;
      } else {
        const oscillator = audio.createOscillator();
        oscillator.type = layer.wave;
        oscillator.frequency.setValueAtTime(layer.from * rate, t);
        if (layer.to) oscillator.frequency.exponentialRampToValueAtTime(layer.to * rate, end);
        source = oscillator;
      }
      source.connect(node);
      source.start(t);
      source.stop(end + 0.02);
      sources.push(source);
    }
    const now = clock();
    voices.push({ name, start: now, end: now + length(name), important: duck, stop: voice.stop });
    if (duck) duckMusic(audio, length(name));
    return { played: true, pitch: semitones, channel, duck, ...(admitted.replaced ? { replaced: true } : {}) };
  } catch {
    // No audio on this device or page; the game plays on silently.
    return { played: false, why: 'unavailable' };
  }
}

// Sounds the user added are decoded once and then played straight from memory.
// Starting an <audio> element for every coin costs a noticeable delay on a phone.
const clips = new Map<string, Promise<AudioBuffer>>();
const CLIP_CACHE = 96;
/** Decodes under way: an offline rendering waits for them before its clock moves on. */
const pending = new Set<Promise<unknown>>();
function awaited<T>(promise: Promise<T>): Promise<T> {
  pending.add(promise);
  const done = () => pending.delete(promise);
  promise.then(done, done);
  return promise;
}

function decoded(src: string): Promise<AudioBuffer> {
  let clip = clips.get(src);
  if (!clip) {
    const audio = audioContext();
    if (!audio) return Promise.reject(new Error('no audio'));
    clip = awaited(fetch(src)
      .then((response) => response.arrayBuffer())
      .then((bytes) => audio.decodeAudioData(bytes)));
    clips.set(src, clip);
    // Decoded sounds are kept for quick replays, but not without end (an editor session may go through many).
    if (clips.size > CLIP_CACHE) clips.delete(clips.keys().next().value!);
    // A failed decode is not remembered, so a later try (another context) can succeed.
    clip.catch(() => clips.delete(src));
  }
  return clip;
}

/** Gets a sound ready ahead of time, so its first play is as quick as its later ones. A long piece is not. */
export function preloadClip(src: string): void {
  if (src.length > LONG_MUSIC_BYTES * 1.37) return;
  try {
    decoded(src).catch(() => {});
  } catch {
    // No audio here; it will simply not play.
  }
}

/** Plays a sound the user added. The same clip can overlap itself (up to the limits). */
export function playClip(src: string, loud = 1, options: SoundOptions = {}, name = src): SoundOutcome {
  try {
    const audio = audioContext();
    if (!audio) return { played: false, why: 'unavailable' };
    const duck = options.duck ?? false;
    const admitted = admit(name, duck);
    if (!admitted.ok) return { played: false, why: admitted.why };
    const { semitones, quieter } = varied(options);
    const channel = options.channel ?? 'effects';
    const rate = 2 ** (semitones / 12);
    // Counted as half a second until it is decoded; then its real length.
    const now = clock();
    const sources: AudioScheduledSourceNode[] = [];
    const voice = voiceGain(audio, mix ? mixBuses(audio)[channel] : audio.destination, sources);
    const entry: Voice = { name, start: now, end: now + 0.5, important: duck, stop: voice.stop };
    voices.push(entry);
    let cut = false;
    const stop = entry.stop;
    entry.stop = () => {
      cut = true;
      stop();
    };
    decoded(src).then(
      (buffer) => {
        if (cut) return;
        wake(audio);
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = rate;
        sources.push(source);
        // With a mix a clip sits with the built-in effects (0.4) instead of well above them (0.8, straight out).
        voice.gain.gain.value = (mix ? 0.4 : 0.8) * loud * (1 - quieter);
        source.connect(voice.gain);
        source.start();
        entry.end = entry.start + buffer.duration / rate;
        if (duck) duckMusic(audio, buffer.duration / rate);
      },
      // A file the browser cannot decode this way may still play as an ordinary audio element.
      () => {
        if (!live(audio)) return;
        const element = new Audio(src);
        element.volume = Math.min(1, loud);
        void element.play().catch(() => {});
      },
    );
    return { played: true, pitch: semitones, channel, duck, ...(admitted.replaced ? { replaced: true } : {}) };
  } catch {
    // No audio here; carry on silently.
    return { played: false, why: 'unavailable' };
  }
}

// ── Music ───────────────────────────────────────────────────────────────────────────────────────────────────────

interface Track {
  id: string;
  gain: GainNode;
  /** The parts: a built-in piece's bed, drums and tune, or one part for a piece of one's own. */
  parts: { source: AudioBufferSourceNode | null; gain: GainNode }[];
  /** A piece of one's own is filtered softer at low intensity. */
  filter: BiquadFilterNode | null;
  /** A long piece of one's own, streamed through an <audio> element into the graph. */
  element?: HTMLAudioElement;
}

let track: Track | null = null;
let intensity = 100;
let musicPaused = false;
/** Only where Web Audio is missing: the music as an <audio> element, as it always was. */
let fallbackMusic: HTMLAudioElement | null = null;
const stemBuffers = new Map<string, Promise<AudioBuffer[]>>();
/** A piece of one's own longer than this many seconds' worth of file streams instead of being decoded whole. */
const LONG_MUSIC_BYTES = 4_000_000;

/** A curve that applies the same soft limit the music writer gives a whole piece, to its parts added together. */
let limitCurve: Float32Array | null = null;
function limiter(audio: Ctx): WaveShaperNode {
  if (!limitCurve) {
    // Input is scaled to a quarter so a loud moment (up to 4) stays within the curve's −1…1.
    limitCurve = new Float32Array(8193);
    for (let i = 0; i < limitCurve.length; i++) limitCurve[i] = limit(((i / 8192) * 2 - 1) * 4);
  }
  const shaper = audio.createWaveShaper();
  shaper.curve = limitCurve as Float32Array<ArrayBuffer>;
  return shaper;
}

function builtinBuffers(audio: Ctx, id: string): Promise<AudioBuffer[]> {
  let made = stemBuffers.get(id);
  if (!made) {
    made = new Promise((resolve, reject) => {
      const stems = builtinStems(id);
      if (!stems) return reject(new Error(`no music ${id}`));
      resolve([stems.bed, stems.drums, stems.lead].map((samples) => {
        const buffer = audio.createBuffer(1, samples.length, stems.rate);
        // A quarter, undone by the limit curve.
        const data = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) data[i] = samples[i] / 4;
        return buffer;
      }));
    });
    stemBuffers.set(id, made);
  }
  return made;
}

/** The level of each part at an intensity: bed always, drums growing in from 34, the tune from 67 (built-in pieces). */
function partLevels(at: number, parts: number): number[] {
  if (parts === 1) return [1];
  const ramp = (from: number) => Math.min(1, Math.max(0, (at - from) / 33));
  return [1, ramp(34), ramp(67)];
}
/** A piece of one's own, filtered: full at 100, muffled (600 Hz) at 0. */
const cutoff = (at: number) => 600 * (20000 / 600) ** (at / 100);

function applyIntensity(audio: Ctx, seconds: number): void {
  if (!track) return;
  const now = audio.currentTime;
  const levels = partLevels(intensity, track.parts.length);
  track.parts.forEach((part, i) => {
    part.gain.gain.cancelScheduledValues(now);
    part.gain.gain.setValueAtTime(part.gain.gain.value, now);
    part.gain.gain.linearRampToValueAtTime(levels[i], now + Math.max(0.01, seconds));
  });
  if (track.filter) {
    track.filter.frequency.cancelScheduledValues(now);
    track.filter.frequency.setValueAtTime(track.filter.frequency.value, now);
    track.filter.frequency.exponentialRampToValueAtTime(cutoff(intensity), now + Math.max(0.01, seconds));
  }
}

/** Sets how intense the music is (0–100) over `seconds`; it stays so for the next music too. */
export function setMusicIntensity(at: number, seconds = 1): void {
  intensity = Math.min(100, Math.max(0, at));
  const audio = context;
  if (audio) applyIntensity(audio, seconds);
}

/** The crossfade a change of music gets when the rule does not say: the mix's, or a cut without a mix. */
export const defaultFade = () => (mix ? (mix.crossfade ?? MIX_DEFAULTS.crossfade) : 0);

/** A piece of one's own: where its loop starts and ends (seconds, to skip MP3 padding) and how loud it is (0–100). */
export interface MusicOptions {
  loop?: LoopPoints;
  volume?: number;
}

/** The loop points in this decoded buffer: moved by the encoder delay when the browser kept it (a longer buffer). */
export function loopIn(buffer: AudioBuffer, loop: LoopPoints | undefined): { start: number; end: number } | undefined {
  if (!loop || !(loop.end > loop.start)) return undefined;
  const shift = loop.length && buffer.duration - loop.length > 0.005 ? (loop.delay ?? 0) : 0;
  const end = Math.min(buffer.duration, loop.end + shift);
  return end > loop.start + shift ? { start: loop.start + shift, end } : undefined;
}

/**
 * Starts looping music, stops it (null), or leaves it alone if the same piece is already playing. `id` is a
 * built-in piece or a sound asset's id; `src` its file (for an asset). `fade` seconds of crossfade.
 */
export function setMusic(src: string | null, id: string | null = src, fade = defaultFade(), options: MusicOptions = {}): void {
  const key = id ?? src;
  if ((track && track.id === key) || (fallbackMusic && key && fallbackMusic.dataset.id === key)) return;
  const audio = audioContext();
  stopTrack(audio, fade);
  if (!key || !src) return;
  if (!audio) return playFallback(src, key);
  try {
    const gain = audio.createGain();
    const now = audio.currentTime;
    const full = Math.max(0.0002, (options.volume ?? 100) / 100);
    // Silent until its parts start (a piece can take a moment to decode), then faded in over `fade` from there.
    gain.gain.setValueAtTime(fade > 0 ? 0 : full, now);
    const fadeIn = (at: number) => {
      if (fade > 0) gain.gain.setValueCurveAtTime(fadeCurve(full, true), at, fade);
    };
    const builtin = isBuiltinMusic(key);
    gain.connect(musicOut(audio));
    // A built-in piece's parts meet in the same soft limit its WAV always had; a piece of one's own in a filter.
    let filter: BiquadFilterNode | null = null;
    let into: AudioNode;
    if (builtin) {
      into = limiter(audio);
      into.connect(gain);
    } else {
      filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff(intensity);
      filter.connect(gain);
      into = filter;
    }
    const mine: Track = { id: key, gain, parts: [], filter };
    track = mine;
    // A very long file of one's own streams through an element (as before), into the same level and filter.
    if (!builtin && live(audio) && src.length > LONG_MUSIC_BYTES * 1.37) {
      const element = new Audio(src);
      element.loop = true;
      audio.createMediaElementSource(element).connect(into);
      mine.element = element;
      mine.parts = [{ source: null, gain }];
      fadeIn(now);
      if (!musicPaused) void element.play().catch(() => {});
      return;
    }
    const ready = builtin ? builtinBuffers(audio, key) : decoded(src).then((b) => [b]);
    ready.then(
      (buffers) => {
        if (track !== mine) return;
        const levels = partLevels(intensity, buffers.length);
        const loop = builtin ? undefined : loopIn(buffers[0], options.loop);
        // All parts start on the same sample, so they stay in time as they loop.
        const at = audio.currentTime + 0.02;
        mine.parts = buffers.map((buffer, i) => {
          const part = audio.createGain();
          part.gain.value = levels[i];
          const source = audio.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          if (loop) {
            source.loopStart = loop.start;
            source.loopEnd = loop.end;
          }
          source.connect(part).connect(into);
          source.start(at, loop?.start ?? 0);
          return { source, gain: part };
        });
        fadeIn(at);
      },
      () => {
        if (track === mine) {
          track = null;
          if (live(audio)) playFallback(src, key);
        }
      },
    );
  } catch {
    if (audio && live(audio)) playFallback(src, key);
  }
}

/**
 * An equal-power fade, in or out, to or from `level`: the old piece follows a quarter cosine and the new one a quarter
 * sine, so together they keep the same loudness all through the crossfade. (Increment A used exponential ramps from
 * 0.0001: halfway through, both pieces were about 40 dB down, a hole in the music the signal tests found.)
 */
function fadeCurve(level: number, rising: boolean): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(65);
  for (let i = 0; i <= 64; i++) curve[i] = level * (rising ? Math.sin((i / 64) * (Math.PI / 2)) : Math.cos((i / 64) * (Math.PI / 2)));
  return curve;
}

function stopTrack(audio: Ctx | null, fade: number): void {
  const old = track;
  track = null;
  if (fallbackMusic) {
    fallbackMusic.pause();
    fallbackMusic = null;
  }
  if (!old || !audio) return;
  const now = audio.currentTime;
  const g = old.gain.gain;
  const end = now + Math.max(0.02, fade);
  // Held where it is now (even halfway through its own fade-in), then faded out from there.
  const from = g.value;
  try {
    // Firefox has no cancelAndHoldAtTime: there the fade starts from the value read just before.
    const hold = (g as AudioParam & { cancelAndHoldAtTime?: (t: number) => void }).cancelAndHoldAtTime;
    if (hold) hold.call(g, now);
    else g.cancelScheduledValues(now);
    g.setValueCurveAtTime(fadeCurve(from, false), now + 0.003, end - now - 0.003);
  } catch {
    g.cancelScheduledValues(now);
    g.setValueAtTime(from, now);
    g.linearRampToValueAtTime(0, end);
  }
  for (const part of old.parts) part.source?.stop(end + 0.05);
  if (old.element) {
    const element = old.element;
    setTimeout(() => element.pause(), (end - now) * 1000 + 50);
  }
  // Parts still being made when it was replaced never start (the track is no longer current).
}

function playFallback(src: string, key: string): void {
  try {
    // A built-in piece is written out as a WAV only here, where it is needed whole.
    fallbackMusic = new Audio(isBuiltinMusic(key) ? (builtinMusic(key) ?? src) : src);
    fallbackMusic.dataset.id = key;
    fallbackMusic.loop = true;
    applyLevels();
    if (!musicPaused) void fallbackMusic.play().catch(() => {});
  } catch {
    fallbackMusic = null;
  }
}

/** Holds the music while the game is out of sight, e.g. when the player switches to another app. */
export function pauseMusic(): void {
  musicPaused = true;
  fallbackMusic?.pause();
  track?.element?.pause();
  if (context && live(context) && context.state === 'running') void context.suspend().catch(() => {});
}

/** Browsers refuse to start audio before the first touch; this is called again on every touch until it sticks. */
export function resumeMusic(): void {
  musicPaused = false;
  if (context && live(context) && context.state === 'suspended') void context.resume().catch(() => {});
  if (fallbackMusic?.paused) void fallbackMusic.play().catch(() => {});
  if (track?.element?.paused) void track.element.play().catch(() => {});
}

/** What the audio is doing, for the playtest lab and tests. */
export function audioState(): { available: boolean; context: string; unlocked: boolean; mix: boolean; music: string | null; intensity: number; parts: number[]; playing: number; voices: number } {
  const now = clock();
  return {
    available: Boolean(context) || Boolean(fallbackMusic),
    context: context ? (live(context) ? context.state : 'offline') : 'none',
    unlocked,
    mix: Boolean(mix),
    music: track?.id ?? fallbackMusic?.dataset.id ?? null,
    intensity,
    parts: track ? partLevels(intensity, Math.max(1, track.parts.length || (isBuiltinMusic(track.id) ? 3 : 1))) : [],
    /** Parts of the music actually started (decoded and looping), 0 while it is still being made. */
    playing: track?.parts.filter((p) => p.source || track?.element).length ?? 0,
    voices: voices.filter((v) => v.end > now).length,
  };
}

// ── Rendering without speakers (tests and the audition tools) ──────────────────────────────────────────────────

/** Something to do at a moment of an offline rendering, with the same functions a game uses. */
export type RenderStep = { at: number; run: () => void };

/**
 * Renders what these functions would play, into samples, with no speakers: the real graph (the mix, voices, music,
 * ducking) on an OfflineAudioContext. The live audio is put aside and given back afterwards. This is how the tests
 * check the signal itself, not only what the engine decided.
 */
export async function renderOffline(seconds: number, steps: RenderStep[], options: { mix?: AudioMix | null; sampleRate?: number; volumes?: [number, number] } = {}): Promise<AudioBuffer> {
  const rate = options.sampleRate ?? 44100;
  const saved = { context, output, noise, mix, master, buses, legacyMusic, voices, track, intensity, clock, effectsVolume, musicVolume, musicPaused, fallbackMusic };
  const offline = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
  context = offline;
  output = null;
  noise = null;
  master = null;
  buses = null;
  legacyMusic = null;
  voices = [];
  track = null;
  intensity = 100;
  musicPaused = false;
  fallbackMusic = null;
  clock = () => offline.currentTime;
  [effectsVolume, musicVolume] = options.volumes ?? [1, 1];
  mix = options.mix ? { ...options.mix } : null;
  prime(offline);
  try {
    const sorted = [...steps].sort((a, b) => a.at - b.at);
    // Decoding is asynchronous: a step's sounds and music are decoded and started before the clock moves on.
    const settle = async () => {
      while (pending.size) await Promise.allSettled([...pending]);
      await new Promise((resolve) => setTimeout(resolve, 0));
    };
    for (const step of sorted.filter((s) => s.at <= 0)) step.run();
    await settle();
    // A rendering can be stopped only once per 128-sample block: the steps of one block run together, in order.
    const blocks = new Map<number, RenderStep[]>();
    for (const step of sorted.filter((s) => s.at > 0)) {
      const block = Math.ceil((step.at * rate) / 128);
      blocks.set(block, [...(blocks.get(block) ?? []), step]);
    }
    for (const [block, group] of blocks) {
      void offline.suspend((block * 128) / rate).then(async () => {
        for (const step of group) step.run();
        await settle();
        void offline.resume();
      });
    }
    return await offline.startRendering();
  } finally {
    ({ context, output, noise, mix, master, buses, legacyMusic, voices, track, intensity, clock, effectsVolume, musicVolume, musicPaused, fallbackMusic } = saved);
  }
}
