/**
 * Encounter profiles (milestone 2, increment B5): the spacing, spawning rules, attack turns and warning times of a
 * group of enemies, put on a game in one step. A profile only sets the general settings the engine already has
 * (chase `space`, the spawning rules of `spawn` and `spawner`, the scene's `attackSlots`, attack `telegraph`); it adds
 * no behavior and no rule, so what an enemy does and what hurts the player stay the game's own design.
 */
import type { Action, Behavior, GameObject, GameProject, Rule, Scene, SpawnRules } from '../format/types';
import { ruleActions } from '../format/types';

export interface EncounterProfile {
  id: string;
  about: string;
  /** Chase `space`: px kept between enemies, edge to edge. */
  space: number;
  /** Spawning rules for spawns placed by the engine (inView, inScene, offscreen, spawners). */
  placed: Pick<SpawnRules, 'minDistance' | 'apart' | 'maxNearby' | 'nearbyRadius' | 'tries' | 'ifNoRoom'>;
  /** Spawning rules for spawns on an object (a portal): only kept apart, shifted a little, made anyway. */
  onObject: Pick<SpawnRules, 'apart' | 'scatter' | 'tries' | 'ifNoRoom'>;
  attackSlots: Record<string, number>;
  /** Attack warnings shorter than this are lengthened to it (seconds). */
  minTelegraph: number;
}

export const ENCOUNTER_PROFILES: EncounterProfile[] = [
  {
    id: 'gentle', about: 'Roomy and forgiving: wide spacing, spawns far from the player, one attacker of each kind at a time, long warnings.',
    space: 24, placed: { minDistance: 260, apart: 32, maxNearby: 3, nearbyRadius: 320, tries: 16, ifNoRoom: 'skip' }, onObject: { apart: 32, scatter: 70, tries: 10, ifNoRoom: 'anyway' },
    attackSlots: { melee: 1, ranged: 1, attack: 1, total: 2 }, minTelegraph: 0.8,
  },
  {
    id: 'fair', about: 'The default for action games: enemies never overlap, never appear on top of the player, two melee and one ranged attacker at a time, warnings a person can react to.',
    space: 16, placed: { minDistance: 200, apart: 24, maxNearby: 4, nearbyRadius: 300, tries: 12, ifNoRoom: 'skip' }, onObject: { apart: 24, scatter: 60, tries: 10, ifNoRoom: 'anyway' },
    attackSlots: { melee: 2, ranged: 1, attack: 2, total: 3 }, minTelegraph: 0.6,
  },
  {
    id: 'intense', about: 'Crowded and fast: tighter spacing, spawns closer, more attackers at once, shorter (still readable) warnings.',
    space: 10, placed: { minDistance: 150, apart: 16, maxNearby: 6, nearbyRadius: 280, tries: 12, ifNoRoom: 'skip' }, onObject: { apart: 16, scatter: 50, tries: 8, ifNoRoom: 'anyway' },
    attackSlots: { melee: 3, ranged: 2, attack: 3, total: 4 }, minTelegraph: 0.4,
  },
];

export interface EncounterResult {
  project: GameProject;
  changes: string[];
}

/**
 * Puts a profile on the enemies of group `enemyTag` that chase or attack the group `playerTag`, in every scene (or
 * one). Returns the changed game and one line per change; an unknown profile, or no such enemies, is an error.
 */
export function applyEncounterProfile(project: GameProject, id: string, enemyTag: string, playerTag: string, sceneId?: string): EncounterResult {
  const profile = ENCOUNTER_PROFILES.find((p) => p.id === id);
  if (!profile) throw new Error(`No encounter profile "${id}". There are: ${ENCOUNTER_PROFILES.map((p) => p.id).join(', ')}`);
  const p: GameProject = structuredClone(project);
  const changes: string[] = [];
  const scenes = sceneId ? p.scenes.filter((s) => s.id === sceneId) : p.scenes;
  if (sceneId && !scenes.length) throw new Error(`No scene "${sceneId}".`);
  const isEnemy = (o: GameObject) => o.tags.includes(enemyTag);
  for (const scene of scenes) {
    const enemies = [...scene.objects, ...scene.prefabs].filter(isEnemy);
    const enemyPrefabs = new Set(scene.prefabs.filter(isEnemy).map((o) => o.id));
    let attacks = false;
    for (const o of enemies) {
      for (const b of o.behaviors as Behavior[]) {
        if (b.type === 'chase' && b.targetTag === playerTag && !b.away) {
          b.space = profile.space;
          changes.push(`${scene.id}/${o.id}: chase space ${profile.space}`);
        }
        if (b.type === 'attack') {
          attacks = true;
          if (b.telegraph < profile.minTelegraph) {
            changes.push(`${scene.id}/${o.id}: attack telegraph ${b.telegraph} → ${profile.minTelegraph} s`);
            b.telegraph = profile.minTelegraph;
          }
        }
      }
    }
    // Spawns of the enemies: by spawners, and by rules of the scene and of custom behaviors (a portal).
    const place = (a: SpawnRules, onObject: boolean, who: string) => {
      const rules: SpawnRules = onObject ? { ...profile.onObject } : { ...profile.placed, awayFrom: playerTag };
      Object.assign(a, rules);
      changes.push(`${who}: spawn rules ${JSON.stringify(rules)}`);
    };
    for (const o of [...scene.objects, ...scene.prefabs]) {
      for (const b of o.behaviors) if (b.type === 'spawner' && b.prefabs.some((id) => enemyPrefabs.has(id))) place(b, false, `${scene.id}/${o.id} spawner`);
    }
    const spawnsIn = (rules: Rule[], who: string) => {
      for (const r of rules) for (const a of ruleActions(r) as Action[]) if (a.type === 'spawn' && enemyPrefabs.has(a.prefab)) place(a, typeof a.at === 'object' || a.at === 'first' || a.at === 'second' || a.at === 'tap', `${who} rule ${r.id}`);
    };
    spawnsIn(scene.rules, scene.id);
    if (enemies.length) for (const c of p.customBehaviors ?? []) spawnsIn(c.rules, `behavior ${c.id}`);
    if (enemies.length && (attacks || !scene.attackSlots)) setSlots(scene, profile, attacks, changes);
  }
  if (!changes.length) throw new Error(`No objects of the group "${enemyTag}" chase or attack "${playerTag}", and none are spawned. Check the groups (game_summary).`);
  return { project: p, changes: [...new Set(changes)] };
}

function setSlots(scene: Scene, profile: EncounterProfile, attacks: boolean, changes: string[]): void {
  if (!attacks) return;
  scene.attackSlots = { ...profile.attackSlots };
  changes.push(`${scene.id}: attackSlots ${JSON.stringify(scene.attackSlots)}`);
}
