/**
 * Kenney's platformer pack as library pictures for agents and the editor (milestone "Good by default", increment E).
 * Before, these CC0 pictures were only reachable through the Sky Quest genre game; an agent asking for "a gate" or
 * "a lever" got the generic drawings, or drew its own. Here every useful frame of the pack becomes a picture with an
 * id ("kenney:door_closed"), a family, words it is found by (intent search: "gate", "exit", "danger", "plate"), and
 * the other states it pairs with (closed/open, off/on, up/pressed), so a door can really open.
 * The list is worked out from the sheets' own frame names, not written by hand; attribution: CREDITS.md.
 */
import tilesXml from './kenney-platformer/tiles.xml?raw';
import charactersXml from './kenney-platformer/characters.xml?raw';
import enemiesXml from './kenney-platformer/enemies.xml?raw';
import type { Sheet } from './kenney';

export interface PackEntry {
  /** "kenney:<frame or base name>". */
  id: string;
  sheet: Sheet;
  /** What use_picture makes: one frame, an animation of frames, or a character with its poses. */
  kind: 'frame' | 'animation' | 'character';
  frames: string[];
  family: string;
  /** Words it is found by, beyond its name. */
  words: string[];
  /** Its other states: state name → picture id ("open" → "kenney:door_open"). */
  states?: Record<string, string>;
  about: string;
}

const names = (xml: string) => [...xml.matchAll(/name="([^"]+)"/g)].map((m) => m[1]);

/** Families of the pack's frames: the words that find them and what they are for. */
const FAMILIES: [RegExp, string, string[], string][] = [
  [/^door_/, 'door', ['door', 'gate', 'exit', 'entrance', 'portal', 'goal'], 'A door, two tiles tall (stack its _top above it); closed and open states.'],
  [/^lock_/, 'lock', ['lock', 'gate', 'barrier', 'locked block', 'keyhole'], 'A locked block; opened by the key of its colour.'],
  [/^key_/, 'key', ['key', 'pickup', 'unlock', 'collectible'], 'A key; opens the lock of its colour.'],
  [/^lever/, 'lever', ['lever', 'switch', 'toggle', 'pull'], 'A lever: left, middle and right states.'],
  [/^switch_/, 'switch', ['switch', 'button', 'pressure plate', 'plate', 'floor button', 'press'], 'A floor button: up and pressed states.'],
  [/^(spikes|block_spikes|saw|lava|bomb|fireball)/, 'hazard', ['hazard', 'danger', 'trap', 'deadly', 'damage'], 'Something that hurts the player.'],
  [/^(coin_|gem_|star|heart)/, 'collectible', ['collectible', 'pickup', 'reward', 'treasure', 'coin', 'gem'], 'Something to collect.'],
  [/^flag_/, 'flag', ['flag', 'checkpoint', 'goal', 'finish', 'save point'], 'A flag: off, and waving in a colour (animated).'],
  [/^sign/, 'sign', ['sign', 'signpost', 'arrow', 'hint', 'exit'], 'A signpost.'],
  [/^(spring)/, 'spring', ['spring', 'bounce pad', 'trampoline', 'jump pad'], 'A spring: rest and sprung states.'],
  [/^ladder/, 'ladder', ['ladder', 'climb'], 'Ladder pieces: top, middle, bottom.'],
  [/^torch/, 'torch', ['torch', 'light', 'fire'], 'A torch: off and burning (animated).'],
  [/^(block_|brick|bricks)/, 'block', ['block', 'platform', 'crate', 'wall', 'question block'], 'A solid block; some have an active state.'],
  [/^(bridge|chain|rope|rop_|weight|conveyor|ramp)/, 'structure', ['bridge', 'rope', 'chain', 'platform', 'structure'], 'A piece of level structure.'],
  [/^(water|snow)/, 'liquid', ['water', 'liquid', 'pool', 'snow'], 'Water or snow surface.'],
  [/^(bush|cactus|rock|mushroom|grass|hill|fence|window)/, 'decoration', ['decoration', 'scenery', 'plant', 'background'], 'Scenery to dress a level.'],
];

/** State pairs found from names: base frame → [state name, other frame]. */
function statesOf(name: string, all: Set<string>): Record<string, string> | undefined {
  const id = (n: string) => `kenney:${n}`;
  const pairs: Record<string, string> = {};
  const m = name.match(/^door_(closed|open)(_top)?$/);
  if (m) for (const s of ['closed', 'open']) pairs[s] = id(`door_${s}${m[2] ?? ''}`);
  if (/^lever(_left|_right)?$/.test(name)) Object.assign(pairs, { left: id('lever_left'), middle: id('lever'), right: id('lever_right') });
  const sw = name.match(/^switch_(\w+?)(_pressed)?$/);
  if (sw) Object.assign(pairs, { up: id(`switch_${sw[1]}`), pressed: id(`switch_${sw[1]}_pressed`) });
  const act = name.match(/^(block_\w+?|bomb)(_active)?$/);
  if (act && all.has(`${act[1]}_active`)) Object.assign(pairs, { idle: id(act[1]), active: id(`${act[1]}_active`) });
  if (/^spring(_out)?$/.test(name)) Object.assign(pairs, { rest: id('spring'), sprung: id('spring_out') });
  if (/^torch_/.test(name)) Object.assign(pairs, { off: id('torch_off'), on: id('torch_on') });
  if (/^flag_/.test(name)) {
    const colour = name.match(/^flag_(\w+?)_[ab]$/)?.[1];
    Object.assign(pairs, { off: id('flag_off'), ...(colour ? { waving: id(`flag_${colour}`) } : {}) });
  }
  const colour = name.match(/^(key|lock)_(\w+)$/);
  if (colour) Object.assign(pairs, { key: id(`key_${colour[2]}`), lock: id(`lock_${colour[2]}`) });
  return Object.keys(pairs).length > 1 ? pairs : undefined;
}

function build(): PackEntry[] {
  const out: PackEntry[] = [];
  const tiles = names(tilesXml);
  const all = new Set(tiles);
  const animated = new Set<string>();
  // Two-frame animations in the tiles sheet: flags waving, a burning torch.
  for (const n of tiles) {
    const a = n.match(/^(flag_\w+|torch_on)_a$/);
    if (a && all.has(`${a[1]}_b`)) {
      animated.add(n).add(`${a[1]}_b`);
      const fam = FAMILIES.find(([re]) => re.test(n))!;
      out.push({ id: `kenney:${a[1]}`, sheet: 'tiles', kind: 'animation', frames: [n, `${a[1]}_b`], family: fam[1], words: fam[2], states: statesOf(n, all), about: `${fam[3]} (animated)` });
    }
  }
  for (const n of tiles) {
    if (animated.has(n) || /^(terrain_|hud_)/.test(n)) continue;
    const fam = FAMILIES.find(([re]) => re.test(n));
    if (!fam) continue;
    out.push({ id: `kenney:${n}`, sheet: 'tiles', kind: 'frame', frames: [n], family: fam[1], words: fam[2], states: statesOf(n, all), about: fam[3] });
  }
  for (const base of new Set(names(charactersXml).map((n) => n.match(/^(character_\w+?)_/)?.[1]).filter(Boolean) as string[])) {
    out.push({ id: `kenney:${base}`, sheet: 'characters', kind: 'character', frames: [base], family: 'character', words: ['character', 'hero', 'player', 'person', base.split('_')[1]], about: 'A hero with idle, walk, jump and hurt poses (mirrored when walking left).' });
  }
  // Enemies: each creature's moving frames as one animation (walk/swim/fly a and b), named by the creature.
  const enemyNames = names(enemiesXml);
  const creatures = new Map<string, string[]>();
  for (const n of enemyNames) {
    const m = n.match(/^(.+?)_(walk|swim|move|attack)?_?([ab])$/) ?? n.match(/^(.+?)_([ab])$/);
    if (m) creatures.set(m[1], [...(creatures.get(m[1]) ?? []), n]);
  }
  for (const [creature, frames] of creatures) {
    const words = ['enemy', 'monster', 'creature', creature.split('_')[0]];
    if (/saw/.test(creature)) words.push('hazard', 'trap');
    if (/fly|bee|ladybug/.test(creature)) words.push('flying');
    if (/fish/.test(creature)) words.push('water', 'swimming');
    out.push({ id: `kenney:${creature}`, sheet: 'enemies', kind: 'animation', frames: frames.slice(0, 2), family: 'enemy', words, about: 'An animated creature for an enemy (pair with patrol or chase).' });
  }
  return out;
}

export const PACK_PICTURES: PackEntry[] = build();

/** Words that mean the same in a request: "gate" finds doors and locks, "checkpoint" flags… */
const SYNONYMS: Record<string, string[]> = {
  gate: ['door', 'lock'], exit: ['door', 'flag', 'sign_exit'], goal: ['flag', 'door'], finish: ['flag'],
  danger: ['hazard'], trap: ['hazard'], obstacle: ['hazard', 'block'], plate: ['switch'], button: ['switch'],
  pickup: ['collectible'], treasure: ['collectible', 'gem'], hero: ['character'], player: ['character'],
  enemy: ['enemy'], monster: ['enemy'], bounce: ['spring'], trampoline: ['spring'], climb: ['ladder'],
};

/** Library pictures matching what is asked, best first: by id, family and words (and their synonyms). */
export function searchPack(query: string): PackEntry[] {
  const words = query.toLowerCase().split(/[\s,]+/).filter(Boolean);
  const wanted = words.flatMap((w) => [w, ...(SYNONYMS[w] ?? [])]);
  const scored = PACK_PICTURES.map((e) => {
    const hay = [e.id, e.family, ...e.words].join(' ').toLowerCase();
    let score = 0;
    for (const w of wanted) if (hay.includes(w)) score += e.family === w || e.id.includes(w) ? 3 : 1;
    if (query.toLowerCase().includes(e.family)) score += 2;
    return { e, score };
  }).filter((s) => s.score > 0);
  return scored.sort((a, b) => b.score - a.score).map((s) => s.e);
}
