/**
 * The curated audio library (milestone 2, increment A2): CC0 sounds and music chosen for fast arcade games, listed
 * with their provenance and measurements in src/format/audio-library.json, and the audio profiles that put a set of
 * them on a game's moments in one step (src/format/audio-profiles.json). Stored in a game as sound assets keyed
 * `arcade-<id>`, with the library's variants, recommended loudness and (music) loop points.
 */
import type { AudioEvent, AudioMix, GameProject, SoundAsset } from '../../format/types';
import { AUDIO_EVENTS, SOUND_NAMES, isBuiltinMusic } from '../../format/types';
import library from '../../format/audio-library.json';
import profiles from '../../format/audio-profiles.json';

const FILES = import.meta.glob('./arcade-audio/*.mp3', { query: '?url', import: 'default', eager: true }) as Record<string, string>;

export interface LibraryEntry {
  id: string;
  name: string;
  kind: 'effect' | 'music';
  family: string;
  role: string;
  use: string;
  intensity: string;
  volume: number;
  channel: 'effects' | 'ui' | 'music';
  loop: boolean;
  loopPoints?: { start: number; end: number; length: number; delay: number };
  files: { file: string; sha256: string; measured: { seconds: number } }[];
}
export const LIBRARY = library.entries as LibraryEntry[];
export interface AudioProfileDef {
  id: string;
  name: string;
  about: string;
  mix: AudioMix;
  sounds: Partial<Record<AudioEvent, string>>;
  roles: Record<string, string>;
  music: Record<string, string>;
}
export const AUDIO_PROFILES = profiles.profiles as AudioProfileDef[];

/** The URL of a stored library file (bundled with the editor). */
export const libraryUrl = (file: string): string => FILES[`./arcade-audio/${file}`];
export const libraryEntry = (id: string): LibraryEntry | undefined => LIBRARY.find((e) => e.id === id.replace(/^arcade:/, ''));
/** The asset key a library sound is stored under. */
export const libraryKey = (id: string) => `arcade-${id.replace(/^arcade:/, '')}`;

async function dataUri(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob();
  return new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^;,]*/, 'data:audio/mpeg'));
    reader.readAsDataURL(blob);
  });
}

/** The asset a library sound is stored as: its first file, the others as variants, its loudness and loop. */
export async function libraryAsset(entry: LibraryEntry): Promise<SoundAsset> {
  const [src, ...variants] = await Promise.all(entry.files.map((f) => dataUri(libraryUrl(f.file))));
  return {
    type: 'sound',
    src,
    name: entry.name,
    ...(variants.length ? { variants } : {}),
    ...(entry.kind === 'effect' && entry.volume !== 100 ? { volume: entry.volume } : {}),
    ...(entry.loopPoints ? { loop: entry.loopPoints } : {}),
  };
}

/** Stores a library sound (once); returns its key for playSound / playMusic. */
export async function librarySound(project: GameProject, id: string): Promise<{ project: GameProject; key: string; entry: LibraryEntry }> {
  const entry = libraryEntry(id);
  if (!entry) throw new Error(`No library sound "${id}". There are: ${LIBRARY.map((e) => `arcade:${e.id}`).join(', ')}`);
  const key = libraryKey(entry.id);
  if (project.assets[key]?.type === 'sound') return { project, key, entry };
  return { project: { ...project, assets: { ...project.assets, [key]: await libraryAsset(entry) } }, key, entry };
}

/** A sound a profile names: a built-in sound or music as it is, a library sound stored first. */
async function resolve(project: GameProject, id: string): Promise<{ project: GameProject; key: string }> {
  if ((SOUND_NAMES as readonly string[]).includes(id) || isBuiltinMusic(id)) return { project, key: id };
  // Alternatives for one moment ("splash|bubble"): every part is a built-in sound or one of the game's sounds.
  if (id.includes('|') && id.split('|').every((one) => (SOUND_NAMES as readonly string[]).includes(one) || project.assets[one]?.type === 'sound')) return { project, key: id };
  if (id.startsWith('arcade:')) return librarySound(project, id);
  if (project.assets[id]?.type === 'sound') return { project, key: id };
  throw new Error(`"${id}" is not a built-in sound, a library sound (arcade:…) or one of the game's sounds.`);
}

export interface ProfileResult {
  project: GameProject;
  /** Moment → stored key, as written into meta.audio.sounds. */
  sounds: Partial<Record<AudioEvent, string>>;
  /** Other parts of the set (wave, boss, shot...) → stored key, for the game's rules. */
  roles: Record<string, string>;
  /** Situation → music id; stored only when `music` was asked. */
  music: Record<string, string>;
}

/**
 * Puts a profile on a game: its mix (levels, variation, crossfade) into meta.audio, its sounds on the moments
 * (meta.audio.sounds), and the rest of its set stored for rules. `overrides` replaces any moment's or role's sound
 * (a built-in name, an arcade: id or one of the game's sounds). Music is stored only when `withMusic`.
 */
export async function applyAudioProfile(project: GameProject, id: string, overrides: Record<string, string> = {}, withMusic = false): Promise<ProfileResult> {
  const profile = AUDIO_PROFILES.find((p) => p.id === id);
  if (!profile) throw new Error(`No audio profile "${id}". There are: ${AUDIO_PROFILES.map((p) => p.id).join(', ')}`);
  for (const key of Object.keys(overrides)) {
    if (!(AUDIO_EVENTS as readonly string[]).includes(key) && !(key in profile.roles)) throw new Error(`"${key}" is not a moment (${AUDIO_EVENTS.join(', ')}) or a role (${Object.keys(profile.roles).join(', ')}).`);
  }
  let p = project;
  const sounds: Partial<Record<AudioEvent, string>> = {};
  const mapped: NonNullable<AudioMix['sounds']> = {};
  for (const event of AUDIO_EVENTS) {
    const want = overrides[event] ?? profile.sounds[event];
    if (!want) continue;
    const made = await resolve(p, want);
    p = made.project;
    sounds[event] = made.key;
    mapped[event] = { sound: made.key };
  }
  const roles: Record<string, string> = {};
  for (const [role, want0] of Object.entries(profile.roles)) {
    const made = await resolve(p, overrides[role] ?? want0);
    p = made.project;
    roles[role] = made.key;
  }
  const music: Record<string, string> = {};
  for (const [situation, want] of Object.entries(profile.music)) {
    if (withMusic) {
      const made = await resolve(p, want);
      p = made.project;
      music[situation] = made.key;
    } else music[situation] = want;
  }
  const meta = { ...p.meta, audio: { ...(p.meta.audio ?? {}), ...profile.mix, profile: profile.id, sounds: mapped } };
  return { project: { ...p, meta }, sounds, roles, music };
}
