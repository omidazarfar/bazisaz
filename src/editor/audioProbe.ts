/**
 * Measures what the engine's audio actually outputs (milestone 2, increment A2): a scenario of sounds, music and
 * intensity changes is rendered by the real runtime (src/runtime/sound.ts) on an OfflineAudioContext, and the samples
 * are measured: loudness over time, peaks, clipped samples, and the strongest frequency in chosen spans. This is a
 * measurement of the signal, not listening: it shows that a sound is there, how loud, at what pitch and whether it
 * clips; whether it sounds good still needs a person.
 */
import type { AudioMix, GameProject } from '../format/types';
import { playEffect, renderOffline, setMusic, setMusicIntensity, type SoundOptions, type SoundOutcome } from '../runtime/sound';

export interface ProbeStep extends SoundOptions {
  at: number;
  /** A sound to play: built-in name or one of the project's sound assets. */
  sound?: string;
  volume?: number;
  /** Music to start (built-in id or asset id), or null to stop it. */
  music?: string | null;
  fade?: number;
  /** Music intensity 0–100, reached over `seconds`. */
  intensity?: number;
  seconds?: number;
}

export interface ProbeScenario {
  seconds: number;
  /** The game's mix, or null for a game without one (the old sound). */
  mix?: AudioMix | null;
  /** The game's volume sliders, 0 to 1: effects, music. */
  volumes?: [number, number];
  /** For sound assets: the game they belong to. */
  project?: GameProject;
  steps: ProbeStep[];
  /** Length of each loudness window, in seconds (default 0.05). */
  window?: number;
  /** Spans in which to find the strongest frequency (Hz). */
  pitchIn?: { from: number; to: number }[];
  /** Return the raw samples too (mono, every `samplesEvery`th), for a plot or a closer test. */
  samplesEvery?: number;
}

export interface ProbeResult {
  sampleRate: number;
  seconds: number;
  peak: number;
  peakDb: number;
  rmsDb: number;
  /** Samples at or over full scale (|x| ≥ 0.999). */
  clipped: number;
  /** Per window: loudness, peak, and brightness (RMS of the sample-to-sample change: high frequencies count more,
   * so drums, hats and a tune raise it far more than a bass line does). */
  windows: { at: number; rmsDb: number; peakDb: number; brightDb: number }[];
  pitches: { from: number; to: number; hz: number }[];
  outcomes: { at: number; what: string; outcome?: SoundOutcome }[];
  samples?: number[];
}

/** Decibels; silence is -200 (JSON has no -Infinity). */
const db = (x: number) => (x > 0 ? Math.max(-200, Math.round(20 * Math.log10(x) * 100) / 100) : -200);

/** The strongest frequency in a stretch of samples: a Hann window, zero-padded FFT, parabolic peak (50 Hz – 8 kHz). */
export function strongestFrequency(x: Float32Array, rate: number): number {
  let n = 1;
  while (n < x.length * 4) n *= 2;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < x.length; i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (x.length - 1)));
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k++) {
        const wr = Math.cos(ang * k);
        const wi = Math.sin(ang * k);
        const ar = re[i + k + len / 2] * wr - im[i + k + len / 2] * wi;
        const ai = re[i + k + len / 2] * wi + im[i + k + len / 2] * wr;
        re[i + k + len / 2] = re[i + k] - ar;
        im[i + k + len / 2] = im[i + k] - ai;
        re[i + k] += ar;
        im[i + k] += ai;
      }
    }
  }
  const lo = Math.floor((50 * n) / rate);
  const hi = Math.min(n / 2 - 1, Math.ceil((8000 * n) / rate));
  let best = lo;
  const mag = (k: number) => Math.hypot(re[k], im[k]);
  for (let k = lo; k <= hi; k++) if (mag(k) > mag(best)) best = k;
  const a = mag(best - 1);
  const b = mag(best);
  const c = mag(best + 1);
  const shift = a - 2 * b + c === 0 ? 0 : (0.5 * (a - c)) / (a - 2 * b + c);
  return ((best + shift) * rate) / n;
}

export async function audioProbe(scenario: ProbeScenario): Promise<ProbeResult> {
  const project = scenario.project ?? ({ assets: {} } as unknown as GameProject);
  const outcomes: ProbeResult['outcomes'] = [];
  const steps = scenario.steps.map((s) => ({
    at: s.at,
    run: () => {
      if (s.sound !== undefined) {
        const outcome = playEffect(project, s.sound, s.volume ?? 100, { pitch: s.pitch, vary: s.vary ?? 0, channel: s.channel, duck: s.duck });
        outcomes.push({ at: s.at, what: `sound ${s.sound}`, outcome });
      }
      if (s.music !== undefined) {
        const asset = s.music ? project.assets[s.music] : undefined;
        const src = s.music && asset?.type === 'sound' ? asset.src : s.music;
        setMusic(src, s.music, s.fade ?? 0, asset?.type === 'sound' ? { loop: asset.loop, volume: asset.volume } : {});
        outcomes.push({ at: s.at, what: `music ${s.music}` });
      }
      if (s.intensity !== undefined) {
        setMusicIntensity(s.intensity, s.seconds ?? 0);
        outcomes.push({ at: s.at, what: `intensity ${s.intensity}` });
      }
    },
  }));
  const buffer = await renderOffline(scenario.seconds, steps, { mix: scenario.mix ?? null, volumes: scenario.volumes });
  const rate = buffer.sampleRate;
  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
  const mono = new Float32Array(left.length);
  let peak = 0;
  let sum = 0;
  let clipped = 0;
  for (let i = 0; i < left.length; i++) {
    const a = Math.abs(left[i]);
    const b = Math.abs(right[i]);
    peak = Math.max(peak, a, b);
    if (a >= 0.999 || b >= 0.999) clipped++;
    mono[i] = (left[i] + right[i]) / 2;
    sum += mono[i] * mono[i];
  }
  const step = Math.max(1, Math.round((scenario.window ?? 0.05) * rate));
  const windows: ProbeResult['windows'] = [];
  for (let i = 0; i < mono.length; i += step) {
    let s = 0;
    let p = 0;
    let d = 0;
    const end = Math.min(mono.length, i + step);
    for (let j = i; j < end; j++) {
      s += mono[j] * mono[j];
      p = Math.max(p, Math.abs(mono[j]));
      if (j) d += (mono[j] - mono[j - 1]) ** 2;
    }
    windows.push({ at: Math.round((i / rate) * 1000) / 1000, rmsDb: db(Math.sqrt(s / (end - i))), peakDb: db(p), brightDb: db(Math.sqrt(d / (end - i))) });
  }
  const pitches = (scenario.pitchIn ?? []).map(({ from, to }) => ({ from, to, hz: Math.round(strongestFrequency(mono.subarray(Math.floor(from * rate), Math.floor(to * rate)), rate) * 100) / 100 }));
  const result: ProbeResult = { sampleRate: rate, seconds: buffer.duration, peak, peakDb: db(peak), rmsDb: db(Math.sqrt(sum / mono.length)), clipped, windows, pitches, outcomes };
  if (scenario.samplesEvery) result.samples = Array.from(mono.filter((_, i) => i % scenario.samplesEvery! === 0));
  return result;
}
