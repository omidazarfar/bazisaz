// The sounds a game can use without a file, found by what is wanted ("kill", "explosion", "menu"): shared by the
// MCP server and the command line. The list is src/format/sounds.json; audio.smoke checks it is complete.
import { readFileSync } from 'node:fs';

export const SOUNDS = JSON.parse(readFileSync(new URL('../src/format/sounds.json', import.meta.url), 'utf8'));

/** Entries of one kind whose id or words contain every word of the search, best (most words matched in id) first. */
/** Words that say which kind is wanted, not which sound: "boss music" is boss among the music. */
const KINDS = { music: 'music', song: 'music', track: 'music', sound: null, sounds: null, sfx: 'effects', effect: 'effects', effects: 'effects', kenney: 'kenney' };

export function searchSounds(search = '') {
  const all = search.toLowerCase().split(/[\s,]+/).filter(Boolean);
  const kinds = new Set(all.filter((w) => w in KINDS).map((w) => KINDS[w]).filter(Boolean));
  const words = all.filter((w) => !(w in KINDS));
  if (!words.length && kinds.size) return Object.fromEntries(['effects', 'music', 'kenney'].map((k) => [k, kinds.has(k) ? SOUNDS[k] : []]));
  const pick = (list) => list
    .map((e) => ({ e, text: `${e.id} ${e.family ?? e.mood ?? ''} ${e.words}`.toLowerCase() }))
    .filter(({ text }) => words.every((w) => text.includes(w)) || (words.length > 1 && words.some((w) => text.includes(w))))
    .sort((a, b) => words.filter((w) => b.text.includes(w)).length - words.filter((w) => a.text.includes(w)).length)
    .map(({ e }) => e);
  if (!words.length) return SOUNDS;
  const only = (k) => (kinds.size && !kinds.has(k) ? [] : pick(SOUNDS[k]));
  return { effects: only('effects'), music: only('music'), kenney: only('kenney') };
}

/** The sounds as text an agent reads: what to write in playSound / playMusic, and how each is made. */
export function soundsText(search) {
  const found = searchSounds(search);
  const lines = [];
  if (found.effects.length) lines.push('EFFECTS (built in, no file; playSound "sound": id; family, seconds, how it is made):', ...found.effects.map((e) => `${e.id} — ${e.family}, ${e.seconds}s: ${e.about}${e.ducks ? ' (ducks the music under a mix)' : ''}`), '');
  if (found.music.length) lines.push('MUSIC (built in; scene "music" or playMusic "music": id; plays in three parts, so musicIntensity 0–100 can calm it or bring it to full):', ...found.music.map((e) => `${e.id} — ${e.mood}, ${e.bpm} bpm: ${e.about}`), '');
  if (found.kenney.length) lines.push('KENNEY RECORDINGS (CC0; use_sound stores one and gives the key for playSound):', ...found.kenney.map((e) => `${e.id} — ${e.words}`), '');
  if (!lines.length) return `No sound matches "${search}". Families: ${[...new Set(SOUNDS.effects.map((e) => e.family))].join(', ')}; moods: ${SOUNDS.music.map((e) => e.mood).join(', ')}.`;
  lines.push('Variety: "pitch" (semitones, a formula too, e.g. a kill rising with the combo), "vary" 0–100. A game with meta.audio (every new game) varies repeats, limits pile-ups and ducks the music by itself. None of these has been rated by a person listening yet.');
  return lines.join('\n');
}
