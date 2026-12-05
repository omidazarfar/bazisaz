import { isBuiltinMusic, SOUND_NAMES, type AudioMix, type GameProject, type SoundName } from '../format/types';
import { builtinMusic, builtinStems, limit } from './music';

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
};


/** How long a sound of this name lasts, in seconds. */
const length = (name: SoundName) => Math.max(...SOUNDS[name].map((l) => (l.at ?? 0) + l.seconds));

// ── The audio graph ─────────────────────────────────────────────────────────────────────────────────────────────
//
// Without a mix (every game made before `meta.audio`), sounds are wired exactly as they always were: built-in
// effects through one compressor at 0.32, added clips at 0.8 straight out, music at 0.6. With a mix, music, effects
// and interface sounds each go through their own level into one shared limiter, the music under a "duck" level.
// Music now always plays through Web Audio, which loops without a gap, crossfades, and obeys its volume on iPhones
// (where an <audio> element's volume is ignored); an <audio> element is used only where Web Audio is missing.

let context: AudioContext | null = null;
let output: AudioNode | null = null;
let noise: AudioBuffer | null = null;
let mix: AudioMix | null = null;
let master: AudioNode | null = null;
let buses: { music: GainNode; duck: GainNode; effects: GainNode; ui: GainNode } | null = null;

function audioContext(): AudioContext | null {
  if (!context) {
    const Ctor = (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
      ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  return context;
}

/** Everything built in goes through one gentle compressor at a modest level (no mix: as always). */
function out(audio: AudioContext): AudioNode {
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

function mixBuses(audio: AudioContext) {
  if (!buses) {
    if (!master) {
      const limiter = audio.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.knee.value = 10;
      limiter.ratio.value = 4;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.2;
      limiter.connect(audio.destination);
      master = limiter;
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
function musicOut(audio: AudioContext): GainNode {
  if (mix) return mixBuses(audio).music;
  if (!legacyMusic) {
    legacyMusic = audio.createGain();
    legacyMusic.connect(audio.destination);
  }
  applyLevels();
  return legacyMusic;
}
let legacyMusic: GainNode | null = null;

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
    if (audio) {
      if (audio.state !== 'running') void audio.resume().then(() => { unlocked = audio.state === 'running'; }, () => {});
      if (!unlocked) {
        const silent = audio.createBufferSource();
        silent.buffer = audio.createBuffer(1, 1, audio.sampleRate);
        silent.connect(audio.destination);
        silent.start();
      }
      unlocked ||= audio.state === 'running';
    }
    if (fallbackMusic?.paused && !musicPaused) void fallbackMusic.play().catch(() => {});
  } catch {
    // No audio here; the game plays on silently.
  }
}

/** White noise, made once and reused. */
function whiteNoise(audio: AudioContext): AudioBuffer {
  if (!noise) {
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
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
  /** The music dips under this sound. */
  duck?: boolean;
}

/** What happened to a sound that was asked for, for the playtest lab and tests. */
export type SoundOutcome = { played: true; pitch: number; channel: 'effects' | 'ui'; duck: boolean } | { played: false; why: 'silent' | 'limited' | 'merged' | 'missing' | 'unavailable' };

/** Sounds playing now, by name: when each started and when it ends, in the audio clock. */
const voices = new Map<string, number[]>();
/** At most this many copies of one sound at once, and all sounds together, in a game with a mix. */
const SAME_VOICES = 4;
const ALL_VOICES = 24;
/** Built-in sounds that duck the music by themselves in a game with a mix: the big moments. */
const DUCKERS = new Set(['lose', 'win', 'boom']);

/**
 * The clock voices are counted by, in seconds: the game's unscaled clock (set by the game), so the playtest lab's
 * frames count as the time they stand for, and audio that has not been unlocked yet (its clock stands still) does
 * not hold voices forever.
 */
let clock: () => number = () => performance.now() / 1000;
export function setAudioClock(read: () => number): void {
  clock = read;
}

/** Whether another copy of `name` may start now; it is counted if so. Only a game with a mix limits. */
function admit(name: string, seconds: number, important: boolean): 'ok' | 'limited' | 'merged' {
  const now = clock();
  let total = 0;
  for (const [key, ends] of voices) {
    const live = ends.filter((end) => end > now);
    if (live.length) voices.set(key, live);
    else voices.delete(key);
    total += live.length;
  }
  const same = voices.get(name) ?? [];
  if (mix && !important) {
    // Two copies started within 30 ms are heard as one louder, harsher sound: the second is merged into the first.
    if (same.some((end) => end - seconds > now - 0.03)) return 'merged';
    if (same.length >= SAME_VOICES || total >= ALL_VOICES) return 'limited';
  }
  voices.set(name, [...same, now + seconds]);
  return 'ok';
}

function duckMusic(audio: AudioContext, seconds: number): void {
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
  const loud = (Math.min(100, Math.max(0, volume)) / 100) * effectsVolume;
  if (!loud) return { played: false, why: 'silent' };
  if ((SOUND_NAMES as readonly string[]).includes(name)) return playSound(name as SoundName, loud, options);
  const asset = project.assets[name];
  if (asset?.type === 'sound') return playClip(asset.src, loud, options, name);
  return { played: false, why: 'missing' };
}

/** The pitch a play is at, in semitones, and how much quieter it is (0 to 1), with the game's variation. */
function varied(options: SoundOptions): { semitones: number; quieter: number } {
  const vary = (options.vary ?? (mix ? (mix.vary ?? MIX_DEFAULTS.vary) : 0)) / 100;
  const semitones = Math.max(-24, Math.min(24, options.pitch ?? 0)) + (Math.random() * 2 - 1) * 1.5 * vary;
  return { semitones, quieter: Math.random() * 0.3 * vary };
}

export function playSound(name: SoundName, loud = 1, options: SoundOptions = {}): SoundOutcome {
  try {
    const audio = audioContext();
    if (!audio) return { played: false, why: 'unavailable' };
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
    const duck = options.duck ?? (Boolean(mix) && DUCKERS.has(name));
    const admitted = admit(name, length(name), duck);
    if (admitted !== 'ok') return { played: false, why: admitted };
    const { semitones, quieter } = varied(options);
    const rate = 2 ** (semitones / 12);
    const channel = options.channel ?? 'effects';
    // With a mix, the built-in level (0.32) and compressor move onto the effects or interface level.
    const into = mix ? mixBuses(audio)[channel] : out(audio);
    const base = mix ? 0.32 : 1;
    const start = audio.currentTime + 0.005;
    for (const layer of SOUNDS[name]) {
      const t = start + (layer.at ?? 0);
      const end = t + layer.seconds;
      const gain = audio.createGain();
      // A very short attack, then a smooth fall to silence: no clicks at either end.
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, (layer.gain ?? 1) * loud * base * (1 - quieter)), t + Math.min(0.006, layer.seconds / 4));
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      gain.connect(into);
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
    }
    if (duck) duckMusic(audio, length(name));
    return { played: true, pitch: semitones, channel, duck };
  } catch {
    // No audio on this device or page; the game plays on silently.
    return { played: false, why: 'unavailable' };
  }
}

// Sounds the user added are decoded once and then played straight from memory.
// Starting an <audio> element for every coin costs a noticeable delay on a phone.
const clips = new Map<string, Promise<AudioBuffer>>();

function decoded(src: string): Promise<AudioBuffer> {
  let clip = clips.get(src);
  if (!clip) {
    const audio = audioContext();
    if (!audio) return Promise.reject(new Error('no audio'));
    clip = fetch(src)
      .then((response) => response.arrayBuffer())
      .then((bytes) => audio.decodeAudioData(bytes));
    clips.set(src, clip);
  }
  return clip;
}

/** Gets a sound ready ahead of time, so its first play is as quick as its later ones. */
export function preloadClip(src: string): void {
  try {
    decoded(src).catch(() => {});
  } catch {
    // No audio here; it will simply not play.
  }
}

/** Plays a sound the user added. The same clip can overlap itself (up to the mix's limits). */
export function playClip(src: string, loud = 1, options: SoundOptions = {}, name = src): SoundOutcome {
  try {
    const audio = audioContext();
    if (!audio) return { played: false, why: 'unavailable' };
    const duck = options.duck ?? false;
    // Its length is not known before it is decoded: counted as half a second.
    const admitted = admit(name, 0.5, duck);
    if (admitted !== 'ok') return { played: false, why: admitted };
    const { semitones, quieter } = varied(options);
    const channel = options.channel ?? 'effects';
    decoded(src).then(
      (buffer) => {
        if (audio.state === 'suspended') void audio.resume().catch(() => {});
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = 2 ** (semitones / 12);
        const gain = audio.createGain();
        // With a mix a clip sits with the built-in effects (0.4) instead of well above them (0.8, straight out).
        gain.gain.value = (mix ? 0.4 : 0.8) * loud * (1 - quieter);
        source.connect(gain).connect(mix ? mixBuses(audio)[channel] : audio.destination);
        source.start();
        if (duck) duckMusic(audio, buffer.duration);
      },
      // A file the browser cannot decode this way may still play as an ordinary audio element.
      () => {
        const element = new Audio(src);
        element.volume = Math.min(1, loud);
        void element.play().catch(() => {});
      },
    );
    return { played: true, pitch: semitones, channel, duck };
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
}

let track: Track | null = null;
let intensity = 100;
let musicPaused = false;
/** Only where Web Audio is missing: the music as an <audio> element, as it always was. */
let fallbackMusic: HTMLAudioElement | null = null;
const stemBuffers = new Map<string, Promise<AudioBuffer[]>>();

/** A curve that applies the same soft limit the music writer gives a whole piece, to its parts added together. */
let limitCurve: Float32Array | null = null;
function limiter(audio: AudioContext): WaveShaperNode {
  if (!limitCurve) {
    // Input is scaled to a quarter so a loud moment (up to 4) stays within the curve's −1…1.
    limitCurve = new Float32Array(8193);
    for (let i = 0; i < limitCurve.length; i++) limitCurve[i] = limit(((i / 8192) * 2 - 1) * 4);
  }
  const shaper = audio.createWaveShaper();
  shaper.curve = limitCurve as Float32Array<ArrayBuffer>;
  return shaper;
}

function builtinBuffers(audio: AudioContext, id: string): Promise<AudioBuffer[]> {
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

function applyIntensity(audio: AudioContext, seconds: number): void {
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

/**
 * Starts looping music, stops it (null), or leaves it alone if the same piece is already playing. `id` is a
 * built-in piece or a sound asset's id; `src` its file (for an asset). `fade` seconds of crossfade.
 */
export function setMusic(src: string | null, id: string | null = src, fade = defaultFade()): void {
  const key = id ?? src;
  if ((track && track.id === key) || (fallbackMusic && key && fallbackMusic.dataset.id === key)) return;
  const audio = audioContext();
  stopTrack(audio, fade);
  if (!key || !src) return;
  if (!audio) return playFallback(src, key);
  try {
    const gain = audio.createGain();
    const now = audio.currentTime;
    gain.gain.setValueAtTime(fade > 0 ? 0.0001 : 1, now);
    if (fade > 0) gain.gain.exponentialRampToValueAtTime(1, now + fade);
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
    const ready = builtin ? builtinBuffers(audio, key) : decoded(src).then((b) => [b]);
    ready.then(
      (buffers) => {
        if (track !== mine) return;
        const levels = partLevels(intensity, buffers.length);
        // All parts start on the same sample, so they stay in time as they loop.
        const at = audio.currentTime + 0.02;
        mine.parts = buffers.map((buffer, i) => {
          const part = audio.createGain();
          part.gain.value = levels[i];
          const source = audio.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          source.connect(part).connect(into);
          source.start(at);
          return { source, gain: part };
        });
      },
      () => {
        if (track === mine) {
          track = null;
          playFallback(src, key);
        }
      },
    );
  } catch {
    playFallback(src, key);
  }
}

function stopTrack(audio: AudioContext | null, fade: number): void {
  const old = track;
  track = null;
  if (fallbackMusic) {
    fallbackMusic.pause();
    fallbackMusic = null;
  }
  if (!old || !audio) return;
  const now = audio.currentTime;
  const g = old.gain.gain;
  g.cancelScheduledValues(now);
  g.setValueAtTime(Math.max(0.0001, g.value), now);
  g.exponentialRampToValueAtTime(0.0001, now + Math.max(0.02, fade));
  for (const part of old.parts) part.source?.stop(now + Math.max(0.02, fade) + 0.05);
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
  if (context && context.state === 'running') void context.suspend().catch(() => {});
}

/** Browsers refuse to start audio before the first touch; this is called again on every touch until it sticks. */
export function resumeMusic(): void {
  musicPaused = false;
  if (context && context.state === 'suspended') void context.resume().catch(() => {});
  if (fallbackMusic?.paused) void fallbackMusic.play().catch(() => {});
}

/** What the audio is doing, for the playtest lab and tests. */
export function audioState(): { available: boolean; context: string; unlocked: boolean; mix: boolean; music: string | null; intensity: number; parts: number[]; playing: number; voices: number } {
  const now = clock();
  let live = 0;
  for (const ends of voices.values()) live += ends.filter((end) => end > now).length;
  return {
    available: Boolean(context) || Boolean(fallbackMusic),
    context: context?.state ?? 'none',
    unlocked,
    mix: Boolean(mix),
    music: track?.id ?? fallbackMusic?.dataset.id ?? null,
    intensity,
    parts: track ? partLevels(intensity, Math.max(1, track.parts.length || (isBuiltinMusic(track.id) ? 3 : 1))) : [],
    /** Parts of the music actually started (decoded and looping), 0 while it is still being made. */
    playing: track?.parts.filter((p) => p.source).length ?? 0,
    voices: live,
  };
}
