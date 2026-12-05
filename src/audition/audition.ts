/**
 * The audio audition page (milestone 2, increment A2): every sound and piece of the curated library, the audio
 * profiles and the engine's own sounds, played by the engine's real audio code (src/runtime/sound.ts), outside any
 * game. Built into a folder by scripts/audio-library/audition.mjs; the library files sit beside the page.
 *
 * It has: music previews (with intensity and crossfades), every sound and each of its variants, a strike played many
 * times in a row (variation), a kill rising in pitch with a combo, a scripted ten-second fight per profile, intensity
 * changes, the volume sliders and ducking.
 */
import library from '../format/audio-library.json';
import profiles from '../format/audio-profiles.json';
import { configureAudio, playEffect, setAudioClock, setMusic, setMusicIntensity, setVolumes, unlockAudio, audioState, preloadClip } from '../runtime/sound';
import type { AudioMix, GameProject, SoundAsset } from '../format/types';
import { BUILTIN_MUSIC, SOUND_NAMES } from '../format/types';

type Entry = (typeof library.entries)[number] & { loopPoints?: { start: number; end: number; length: number; delay: number } };
type Profile = (typeof profiles.profiles)[number];

const ENTRIES = library.entries as Entry[];
const PROFILES = profiles.profiles as Profile[];
const key = (id: string) => (id.startsWith('arcade:') ? `arcade-${id.slice(7)}` : id);

// A game-like project holding every library sound as an asset, by URL (the files are next to the page).
const assets: Record<string, SoundAsset> = {};
for (const e of ENTRIES) {
  const [first, ...rest] = e.files.map((f) => `sounds/${f.file}`);
  assets[`arcade-${e.id}`] = { type: 'sound', src: first, name: e.name, ...(rest.length ? { variants: rest } : {}), ...(e.kind === 'effect' && e.volume !== 100 ? { volume: e.volume } : {}), ...(e.loopPoints ? { loop: e.loopPoints } : {}) };
}
const project = { assets } as unknown as GameProject;

let mix: AudioMix = { music: 55, effects: 100, ui: 70, duck: true, vary: 10, crossfade: 0.8 };
let profile: Profile = PROFILES[0];
let effectsLevel = 1;
let musicLevel = 1;
setAudioClock(() => performance.now() / 1000);
configureAudio(mix);

const log = document.getElementById('log')!;
function say(text: string): void {
  const line = document.createElement('div');
  line.textContent = `${(performance.now() / 1000).toFixed(2)}s  ${text}`;
  log.prepend(line);
  while (log.children.length > 40) log.lastChild!.remove();
}

function play(id: string, options: { pitch?: number; vary?: number; channel?: 'effects' | 'ui'; duck?: boolean; volume?: number } = {}): void {
  unlockAudio();
  const name = key(id);
  const entry = ENTRIES.find((e) => `arcade-${e.id}` === name);
  const channel = options.channel ?? (entry?.channel === 'ui' ? 'ui' : 'effects');
  const outcome = playEffect(project, name, options.volume ?? 100, { ...options, channel });
  say(`${id}${options.pitch ? ` pitch ${options.pitch > 0 ? '+' : ''}${options.pitch}` : ''} → ${outcome.played ? `played${'variant' in outcome && outcome.variant !== undefined ? ` (variant ${outcome.variant + 1})` : ''}${outcome.duck ? ', ducks music' : ''}` : outcome.why}`);
}

/** One take of a sound with variants: the asset as if it had only that file. */
function playVariant(entry: Entry, index: number): void {
  unlockAudio();
  const single = { assets: { one: { type: 'sound', src: `sounds/${entry.files[index].file}`, name: entry.name, volume: entry.kind === 'effect' ? entry.volume : 100 } } } as unknown as GameProject;
  playEffect(single, 'one', 100, { vary: 0, channel: entry.channel === 'ui' ? 'ui' : 'effects' });
  say(`${entry.id} variant ${index + 1} (${entry.files[index].file})`);
}

let nowPlaying: string | null = null;
function music(id: string | null, fade = mix.crossfade ?? 0.8): void {
  unlockAudio();
  nowPlaying = id;
  if (!id) {
    setMusic(null, null, fade);
    say('music stopped');
  } else if (id.startsWith('music:')) {
    setMusic(id, id, fade);
    say(`music ${id} (built in)`);
  } else {
    const a = assets[key(id)];
    setMusic(a.src, key(id), fade, { loop: a.loop, volume: a.volume });
    say(`music ${id}${fade ? `, crossfade ${fade}s` : ''}`);
  }
  status();
}

function status(): void {
  const s = audioState();
  document.getElementById('state')!.textContent = `audio ${s.context}, music ${nowPlaying ?? 'none'}, intensity ${s.intensity}, voices ${s.voices}, profile ${profile.id}`;
}
setInterval(status, 500);

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sound = (role: string) => (profile.sounds as Record<string, string>)[role] ?? (profile.roles as Record<string, string>)[role];

async function strikes(times: number, gap: number): Promise<void> {
  for (let i = 0; i < times; i++) {
    play(sound('attack'));
    await wait(gap);
  }
}
async function combo(): Promise<void> {
  for (let c = 0; c <= 12; c += 1) {
    play(sound('hit'), { pitch: Math.min(12, c) });
    await wait(180);
    if (c === 5 || c === 10) {
      play(sound('milestone'));
      await wait(250);
    }
  }
}
/** Ten seconds of a fight, the same script for every profile, so the profiles can be compared. */
async function fight(): Promise<void> {
  const m = profile.music as Record<string, string>;
  music(m.play, 0.5);
  setMusicIntensity(30, 0);
  await wait(900);
  for (let wave = 0; wave < 3; wave++) {
    setMusicIntensity(40 + wave * 25, 1.5);
    say(`intensity → ${40 + wave * 25}`);
    for (let k = 0; k < 4; k++) {
      play(sound('dash'));
      await wait(110);
      play(sound('attack'));
      await wait(60);
      play(sound('hit'), { pitch: wave * 4 + k });
      await wait(90);
      if (k % 2) play(sound('destroy'));
      await wait(220);
      if (k === 2) play(sound('collect'));
      await wait(120);
    }
    if (wave === 1) {
      play(sound('damage'));
      await wait(500);
    }
    play(sound('milestone'));
    await wait(300);
    play(sound('wave'), { duck: true });
    await wait(900);
  }
  play(sound('boss'), { duck: true });
  music(m.boss, 1.2);
  await wait(1500);
  for (let k = 0; k < 3; k++) {
    play(sound('attack'));
    await wait(80);
    play(sound('heavy'));
    await wait(450);
  }
  play(sound('explosion'), { duck: true });
  await wait(900);
  play(sound('victory'), { duck: true });
  await wait(600);
  music(m.calm, 1.5);
}

// ── The page ────────────────────────────────────────────────────────────────────────────────────────────────────
function button(label: string, onClick: () => void, title = ''): HTMLButtonElement {
  const b = document.createElement('button');
  b.textContent = label;
  b.title = title;
  b.onclick = () => {
    unlockAudio();
    onClick();
  };
  return b;
}
function section(id: string): HTMLElement {
  return document.getElementById(id)!;
}

// Profiles
const pick = section('profiles');
for (const p of PROFILES) {
  const b = button(p.name, () => {
    profile = p;
    mix = { ...p.mix } as AudioMix;
    configureAudio(mix);
    setVolumes(effectsLevel, musicLevel);
    for (const x of pick.querySelectorAll('button')) x.classList.toggle('on', x === b);
    document.getElementById('about')!.textContent = p.about;
    say(`profile ${p.id}`);
    status();
  }, p.about);
  pick.append(b);
}
(pick.firstChild as HTMLButtonElement).classList.add('on');
document.getElementById('about')!.textContent = PROFILES[0].about;

section('demos').append(
  button('▶ Ten-second fight', () => void fight(), 'dash, strike, hits rising with the combo, kills, a pickup, damage, waves, the boss arriving with its music, a victory'),
  button('Strike ×8', () => void strikes(8, 140), 'the same strike eight times: variants and small pitch differences keep it from sounding mechanical'),
  button('Strike ×20, fast', () => void strikes(20, 45), 'faster than the voice limits: repeats merge instead of piling up'),
  button('Combo 0 → 12', () => void combo(), 'the hit rising a semitone per combo step, with milestone sounds at 5 and 10'),
  button('Old engine sounds: same fight', () => {
    profile = PROFILES.find((p) => p.id === 'minimal-electronic')!;
    configureAudio(profile.mix as AudioMix);
    void fight();
  }, 'the engine\'s own synthesised sounds and music, for comparison'),
);

// Music
const musicRow = section('music');
for (const e of ENTRIES.filter((x) => x.kind === 'music')) musicRow.append(button(`${e.role}`, () => music(`arcade:${e.id}`), `${e.name}: ${e.use} ${e.files[0].measured.seconds}s, loops`));
for (const id of BUILTIN_MUSIC) musicRow.append(button(id.replace('music:', 'built-in '), () => music(id), 'the engine\'s own piece'));
musicRow.append(button('■ stop', () => music(null)));
const intensity = document.getElementById('intensity') as HTMLInputElement;
intensity.oninput = () => {
  setMusicIntensity(Number(intensity.value), 0.6);
  document.getElementById('intensityValue')!.textContent = intensity.value;
};
section('ramps').append(
  button('Intensity 0 → 100 over 6 s', () => {
    setMusicIntensity(0, 0.3);
    setTimeout(() => setMusicIntensity(100, 6), 600);
    say('intensity 0 → 100 over 6 s');
  }),
  button('100 → 20 over 3 s', () => {
    setMusicIntensity(20, 3);
    say('intensity → 20 over 3 s');
  }),
);

// Volumes and ducking
const fx = document.getElementById('fx') as HTMLInputElement;
const mu = document.getElementById('mu') as HTMLInputElement;
const vol = () => {
  effectsLevel = Number(fx.value) / 100;
  musicLevel = Number(mu.value) / 100;
  setVolumes(effectsLevel, musicLevel);
};
fx.oninput = vol;
mu.oninput = vol;
section('duck').append(
  button('Explosion over the music (ducks)', () => play(sound('explosion'), { duck: true })),
  button('Same, ducking off', () => {
    configureAudio({ ...mix, duck: false });
    play(sound('explosion'), { duck: true });
    setTimeout(() => configureAudio(mix), 2000);
  }),
  button('Victory jingle (ducks)', () => play(sound('victory'), { duck: true })),
);

// Every sound
const table = section('sounds');
const families = [...new Set(ENTRIES.filter((e) => e.kind === 'effect').map((e) => e.family))];
for (const family of families) {
  const h = document.createElement('h3');
  h.textContent = family === 'cue' ? 'cues (shared)' : `${family} family`;
  table.append(h);
  for (const e of ENTRIES.filter((x) => x.kind === 'effect' && x.family === family)) {
    const row = document.createElement('div');
    row.className = 'row';
    const label = document.createElement('span');
    label.textContent = `${e.role}`;
    label.title = `${e.name}: ${e.use} ${e.files[0].measured.seconds}s, intensity ${e.intensity}, volume ${e.volume}, ${library.archives[e.files[0].source.archive as keyof typeof library.archives].author}, CC0`;
    row.append(label, button('▶', () => play(`arcade:${e.id}`), e.use));
    if (e.files.length > 1) e.files.forEach((_, i) => row.append(button(`${i + 1}`, () => playVariant(e, i), `variant ${i + 1}`)));
    table.append(row);
  }
}
const h = document.createElement('h3');
h.textContent = 'engine built-in sounds';
table.append(h);
const builtins = document.createElement('div');
builtins.className = 'row wrap';
for (const n of SOUND_NAMES) builtins.append(button(n, () => play(n)));
table.append(builtins);

for (const a of Object.values(assets)) if (!a.loop) preloadClip(a.src);
status();
