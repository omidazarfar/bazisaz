// The sounds a game can use without a file, found by what is wanted ("kill", "explosion", "menu"): shared by the
// MCP server and the command line. The list is src/format/sounds.json; audio.smoke checks it is complete.
import { readFileSync } from 'node:fs';

export const SOUNDS = JSON.parse(readFileSync(new URL('../src/format/sounds.json', import.meta.url), 'utf8'));
const LIBRARY = JSON.parse(readFileSync(new URL('../src/format/audio-library.json', import.meta.url), 'utf8'));
export const PROFILES = JSON.parse(readFileSync(new URL('../src/format/audio-profiles.json', import.meta.url), 'utf8')).profiles;
/** The curated library (CC0 recordings and music, increment A2), as search entries. */
SOUNDS.library = LIBRARY.entries.map((e) => {
  const source = LIBRARY.archives[e.files[0].source.archive];
  return {
    id: `arcade:${e.id}`,
    kind: e.kind,
    role: e.role,
    family: e.family,
    name: e.name,
    use: e.use,
    intensity: e.intensity,
    volume: e.volume,
    channel: e.channel,
    loop: e.loop,
    seconds: e.files[0].measured.seconds,
    variants: e.files.length,
    license: LIBRARY.license,
    by: source.author,
    from: source.page,
    words: `${e.role} ${e.family} ${e.kind} ${e.name} ${e.use} ${e.intensity}`.toLowerCase(),
  };
});

/** Entries of one kind whose id or words contain every word of the search, best (most words matched in id) first. */
/** Words that say which kind is wanted, not which sound: "boss music" is boss among the music. */
const KINDS = { music: 'music', song: 'music', track: 'music', sound: null, sounds: null, sfx: 'effects', effect: 'effects', effects: 'effects', kenney: 'kenney', library: 'library', curated: 'library', arcade: 'library', recorded: 'library' };
const ALL = ['effects', 'music', 'kenney', 'library'];

export function searchSounds(search = '') {
  const all = search.toLowerCase().split(/[\s,]+/).filter(Boolean);
  const kinds = new Set(all.filter((w) => w in KINDS).map((w) => KINDS[w]).filter(Boolean));
  const words = all.filter((w) => !(w in KINDS));
  // "music" also means the library's music: it is a kind of piece, not only the built-in ones.
  const wanted = (k) => !kinds.size || kinds.has(k) || (k === 'library' && kinds.has('music'));
  if (!words.length && kinds.size) return Object.fromEntries(ALL.map((k) => [k, !wanted(k) ? [] : k === 'library' && !kinds.has('library') ? SOUNDS.library.filter((e) => e.kind === 'music') : SOUNDS[k]]));
  const pick = (list) => list
    .map((e) => ({ e, text: `${e.id} ${e.family ?? e.mood ?? ''} ${e.words}`.toLowerCase() }))
    .filter(({ text }) => words.every((w) => text.includes(w)) || (words.length > 1 && words.some((w) => text.includes(w))))
    .sort((a, b) => words.filter((w) => b.text.includes(w)).length - words.filter((w) => a.text.includes(w)).length)
    .map(({ e }) => e);
  if (!words.length) return Object.fromEntries(ALL.map((k) => [k, SOUNDS[k]]));
  const only = (k) => (!wanted(k) ? [] : pick(k === 'library' && kinds.has('music') && !kinds.has('library') ? SOUNDS.library.filter((e) => e.kind === 'music') : SOUNDS[k]));
  return { effects: only('effects'), music: only('music'), kenney: only('kenney'), library: only('library') };
}

/** The sounds as text an agent reads: what to write in playSound / playMusic, and how each is made. */
export function soundsText(search) {
  const found = searchSounds(search);
  const lines = [];
  if (found.effects.length) lines.push('EFFECTS (built in, no file; playSound "sound": id; family, seconds, how it is made):', ...found.effects.map((e) => `${e.id} — ${e.family}, ${e.seconds}s: ${e.about}${e.ducks ? ' (ducks the music under a mix)' : ''}`), '');
  if (found.music.length) lines.push('MUSIC (built in; scene "music" or playMusic "music": id; plays in three parts, so musicIntensity 0–100 can calm it or bring it to full):', ...found.music.map((e) => `${e.id} — ${e.mood}, ${e.bpm} bpm: ${e.about}`), '');
  if (found.library.length) lines.push('CURATED LIBRARY (CC0 recordings and music chosen for fast arcade games; use_sound stores one with its variants, its recommended loudness and, for music, its loop; then playSound / playMusic by the key it gives):', ...found.library.map((e) => `${e.id} — ${e.kind === 'music' ? 'music, loops, ' : ''}${e.role} (${e.family}), ${e.seconds}s${e.variants > 1 ? `, ${e.variants} variants` : ''}, intensity ${e.intensity}, volume ${e.volume}${e.channel === 'ui' ? ', interface channel' : ''}: ${e.use} By ${e.by}, ${e.license}.`), '');
  if (found.kenney.length) lines.push('KENNEY RECORDINGS (CC0; use_sound stores one and gives the key for playSound):', ...found.kenney.map((e) => `${e.id} — ${e.words}`), '');
  if (!lines.length && /profile/i.test(search)) return profilesText();
  if (!lines.length) return `No sound matches "${search}". Families: ${[...new Set(SOUNDS.effects.map((e) => e.family))].join(', ')}; moods: ${SOUNDS.music.map((e) => e.mood).join(', ')}.`;
  if (!search || /profile|set|style/i.test(search)) lines.push(profilesText(), '');
  lines.push('Variety: "pitch" (semitones, a formula too, e.g. a kill rising with the combo), "vary" 0–100. A game with meta.audio (every new game) varies repeats, limits pile-ups and ducks the music by itself. None of these has been rated by a person listening yet.');
  return lines.join('\n');
}

/** The audio profiles as text: what each is, its mix, and which sound answers which moment. */
export function profilesText() {
  return ['AUDIO PROFILES (set_audio_profile puts one on the game: mix, a sound for each moment, the rest of the set stored for rules, music suggested):',
    ...PROFILES.map((p) => `${p.id} — ${p.name}: ${p.about} Moments: ${Object.entries(p.sounds).map(([k, v]) => `${k}=${v}`).join(', ')}. Also: ${Object.entries(p.roles).map(([k, v]) => `${k}=${v}`).join(', ')}. Music: ${Object.entries(p.music).map(([k, v]) => `${k}=${v}`).join(', ')}.`),
  ].join('\n');
}
