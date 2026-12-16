import { artBudgetProblems, originalArtUsage } from '../format/art';
import {inspectAssets,authorArtPack} from './assetIntelligence';
import {applyPresentation} from './presentation';
import {composeEnvironment} from './environment';
import {dress} from './dress';
import {castProject} from '../format/presentation/cast';
import {inspectPresentation} from './presentationReview';
import {diagnoseProject} from './diagnostics';
import { reviewDesign } from './designReview';
import {applyBatch} from './batch';
import { restyle, type GameStyle } from './restyle';
/**
 * What an agent (through scripts/game.mjs) can ask of the editor without clicking: an empty game, the checks,
 * the picture library and the ready-made parts, and the level maker. Each takes a project and gives one back;
 * nothing here touches the game open in the editor. See AGENTS-GAMES.md.
 */
import type { GameProject, Visual } from '../format/types';
import { validateProject } from '../format/validate';
import { animatedVisual, importAtlas, type Animations } from './atlas';
import { placeTiled } from './tiled';
import { migrate } from '../format/migrate';
import { blank } from '../templates';
import { character } from './games';
import { findIssues, sceneName } from './issues';
import { DEFAULT_LEVEL_OPTIONS, generateLevels } from './levelgen';
import { groupPartRules, RECIPES } from './recipes';
import { SPRITES } from './sprites';
import { packAnimation, packCharacter, packSound, packTrimmed, SOUNDS as PACK_SOUNDS, type PackSound } from './packs/kenney';
import { PACK_PICTURES, searchPack, type PackEntry } from './packs/library';
import { applyAudioProfile, librarySound, type ProfileResult } from './packs/arcade';
import { audioProbe, type ProbeResult, type ProbeScenario } from './audioProbe';
import { applyEncounterProfile, ENCOUNTER_PROFILES, type EncounterResult } from './encounterProfiles';
import { effectNamed, VFX_PART_KINDS, VFX_PRESET_INFO, VFX_PRESET_NAMES, VFX_PRESETS, VFX_STYLES, vfxCost, vfxSeconds, type VfxStyle } from '../format/vfx';
import { provenance, type AssetOrigin } from './provenance';
import { qualityNotes, type QualityNote } from './quality';
import { canExportWeb, webFileName, webPage, zip } from './webExport';

export interface AgentApi {
  blank: () => GameProject;
  inspectAssets: typeof inspectAssets;
  authorArtPack: typeof authorArtPack;
  applyPresentation: typeof applyPresentation;
  composeEnvironment: typeof composeEnvironment;
  dress: typeof dress;
  /** Who is who in a game (behaviours, rules, size first; names second): the input of every look tool. */
  cast: (project: GameProject) => ReturnType<typeof castProject>;
  inspectPresentation: typeof inspectPresentation;
  /** One atomic JSON transaction; shared by MCP and CLI. */
  batch: typeof applyBatch;
  diagnose: typeof diagnoseProject;
  /** M3.B advisory design review (never a score, never a refusal). */
  designReview: (project: GameProject, plan?: unknown) => ReturnType<typeof reviewDesign>;
  /**
   * What would stop the game from running (problems: the strict checks, which also refuse a field a block does not
   * have, a missing one it needs, a word not among its choices), and what the editor warns about. Each says where,
   * what is wrong and how to fix it, in English; a warning has the owner's Persian words too (`fa`).
   */
  check: (project: GameProject) => { problems: string[]; warnings: { scene: string; text: string; fa: string }[]; quality: QualityNote[] };
  /** The pictures (with their size and whether they are animated) and the ready-made parts. */
  library: () => {
    pictures: { id: string; name: string; category: string; width: number; height: number; animated: boolean }[];
    parts: { id: string; title: string; about: string }[];
    /** Kenney's CC0 platformer pack, with families, search words and the states each picture pairs with. */
    pack: Pick<PackEntry, 'id' | 'kind' | 'family' | 'words' | 'states' | 'about'>[];
  };
  /** Where each picture and sound of a game comes from: the library, Kenney's pack, or elsewhere (restricted mode). */
  provenance: (project: GameProject) => Promise<AssetOrigin[]>;
  /** Pictures for what is wanted ("a gate", "danger", "pressure plate"): Kenney's pack ids, best first. */
  searchPictures: (query: string) => string[];
  /** Stores a library picture in the project; the visual to give an object (animated, and mirrored when walking left, for characters). */
  picture: (project: GameProject, id: string) => Promise<{ project: GameProject; visual: Visual; width: number; height: number }>;
  /** Stores a Kenney sound ("kenney:coin") in the game; its key is what playSound plays. */
  /** Stores a Kenney recording (kenney:<name>) or a curated library sound (arcade:<id>, with its variants). */
  useSound: (project: GameProject, id: string) => Promise<{ project: GameProject; key: string }>;
  /** Puts an audio profile (src/format/audio-profiles.json) on a game: mix, moment sounds and the rest of its set. */
  audioProfile: (project: GameProject, id: string, overrides?: Record<string, string>, withMusic?: boolean) => Promise<ProfileResult>;
  /** Puts an encounter profile (gentle, fair, intense) on a group of enemies: spacing, spawning rules, attack turns, warning times (milestone 2, B5). */
  encounterProfile: (project: GameProject, id: string, enemyTag: string, playerTag: string, sceneId?: string) => EncounterResult;
  /** The encounter profiles, with what each does. */
  encounterProfiles: () => { id: string; about: string }[];
  /** The visual-effects library (milestone 2, D): presets with use, look, seconds, cost, intensity, limits; styles; part kinds. With `name`: that preset (or game effect) in full, in a style. */
  vfxLibrary: (project: GameProject | null, name?: string, style?: string) => unknown;
  /** Renders a scenario through the engine's real audio, offline, and measures the signal (src/editor/audioProbe.ts). */
  audioProbe: (scenario: ProbeScenario) => Promise<ProbeResult>;
  /** Adds a ready-made part (score, hearts, pause menu, on-screen buttons, ...) to a scene, around a point. */
  part: (project: GameProject, sceneId: string, id: string, at?: { x: number; y: number }) => Promise<{ project: GameProject; note: string }>;
  importTiled: (project: GameProject, sceneId: string, text: string, images?: Record<string, string>) => Promise<{ project: GameProject; maps: number; things: number }>;
  importAtlas: (project: GameProject, sheetSrc: string, atlasText: string, prefix: string) => Promise<{ project: GameProject; keys: Record<string, string>; animations: Animations; visual: Visual }>;
  /** `count` harder levels made after a scene, as the editor's level maker makes them. */
  levels: (project: GameProject, sceneId: string, count: number, seed?: number) => { project: GameProject; changes: string[] };
  /** The web export (the editor's «ساختن فایل zip برای وب»): its file name and the .zip, in base64. */
  web: (project: GameProject) => { name: string; base64: string };
  /** The whole game in another style (the editor's style switch): "minimal" or "classic". */
  restyle: (project: GameProject, style: GameStyle) => Promise<{ project: GameProject; changes: string[] }>;
}

export const agentApi: AgentApi = {
  blank,
  inspectAssets,authorArtPack,applyPresentation,composeEnvironment,dress,inspectPresentation,cast:(project)=>castProject(migrate(project)),
  batch: (project,operations,options) => applyBatch(migrate(project),operations,options),
  diagnose: (project,options) => diagnoseProject(migrate(project),options),
  designReview: (project, plan) => reviewDesign(migrate(project), plan),
  check: (given) => {
    // A project of an older format is checked as the editor would open it: made current first.
    const project = migrate(given);
    const problems = validateProject(project, { strict: true });
    // The warnings need a game that runs; they are not looked for while it would not.
    const warnings = problems.length ? [] : findIssues(project).map((i) => ({ scene: sceneName(project, i), text: i.en, fa: i.text }));
    // Quality notes: how it will likely feel, apart from whether it runs (src/editor/quality.ts).
    const quality = problems.length ? [] : qualityNotes(project);
    return { problems, warnings, quality };
  },
  /** A Tiled level put into a scene (the editor's "+ مرحله از Tiled"); `images`: tileset pictures by file name. */
  importTiled: async (project, sceneId, text, images = {}) => placeTiled(project, sceneId, text, new Map(Object.entries(images))),
  /** A sprite sheet's pictures and animations put into a project (the editor's "+ ورق عکس"). */
  importAtlas: async (project, sheetSrc, atlasText, prefix) => {
    const made = await importAtlas(project, sheetSrc, atlasText, prefix);
    return { project: made.project, keys: Object.fromEntries(made.keys), animations: made.animations, visual: animatedVisual(made.animations, made.keys.values().next().value ?? '') };
  },
  library: () => ({
    pictures: SPRITES.map((s) => ({ id: s.id, name: s.name, category: s.category, width: s.width, height: s.height, animated: Boolean(s.frames?.length || s.move?.length) })),
    parts: RECIPES.map((r) => ({ id: r.id, title: r.title, about: r.about })),
    pack: PACK_PICTURES.map(({ id, kind, family, words, states, about }) => ({ id, kind, family, words, states, about })),
  }),
  provenance: (project) => provenance(project),
  searchPictures: (query) => searchPack(query).map((e) => e.id),
  useSound: async (project, id) => {
    if (id.startsWith('arcade:')) {
      const made = await librarySound(project, id);
      return { project: made.project, key: made.key };
    }
    const name = id.replace(/^kenney:/, '');
    if (!(name in PACK_SOUNDS)) throw new Error(`No Kenney sound "${id}". There are: ${Object.keys(PACK_SOUNDS).map((n) => `kenney:${n}`).join(', ')}`);
    return packSound(project, name as PackSound);
  },
  audioProfile: (project, id, overrides, withMusic) => applyAudioProfile(project, id, overrides, withMusic),
  audioProbe,
  encounterProfile: (project, id, enemyTag, playerTag, sceneId) => applyEncounterProfile(project, id, enemyTag, playerTag, sceneId),
  encounterProfiles: () => ENCOUNTER_PROFILES.map((p) => ({ id: p.id, about: p.about })),
  vfxLibrary: (project, name, style) => {
    const st = (VFX_STYLES as readonly string[]).includes(style ?? '') ? (style as VfxStyle) : undefined;
    if (name) {
      const effect = effectNamed(name, project?.effects, st ?? project?.meta.vfx);
      if (!effect) return { error: `No effect "${name}". Presets: ${VFX_PRESET_NAMES.join(', ')}${project?.effects?.length ? `; the game's: ${project.effects.map((e) => e.id).join(', ')}` : ''}.` };
      const info = name in VFX_PRESETS ? VFX_PRESET_INFO[name as keyof typeof VFX_PRESETS] : null;
      return { name, style: st ?? project?.meta.vfx ?? 'clean', info, effect, cost: vfxCost(effect), seconds: Math.round(vfxSeconds(effect) * 100) / 100 };
    }
    return {
      presets: VFX_PRESET_NAMES.map((n) => ({ name: n, ...VFX_PRESET_INFO[n], priority: VFX_PRESETS[n].priority, pieces: vfxCost(VFX_PRESETS[n]) })),
      styles: VFX_STYLES,
      partKinds: VFX_PART_KINDS,
      gameEffects: (project?.effects ?? []).map((e) => ({ id: e.id, preset: e.preset ?? null, parts: e.parts?.length ?? 0, about: e.about ?? '' })),
      gameStyle: project?.meta.vfx ?? null,
    };
  },
  picture: async (project, id) => {
    const entry = PACK_PICTURES.find((e) => e.id === id);
    if (entry) {
      if (entry.kind === 'character') {
        const made = await packCharacter(project, entry.sheet, entry.frames[0]);
        return { project: made.project, visual: made.visual, width: made.width, height: made.height };
      }
      if (entry.kind === 'animation') {
        const made = await packAnimation(project, entry.sheet, entry.frames, 6);
        return { project: made.project, visual: made.visual, width: made.width, height: made.height };
      }
      const made = await packTrimmed(project, entry.sheet, entry.frames);
      return { project: made.project, visual: { kind: 'image', asset: made.keys[0] }, width: made.width, height: made.height };
    }
    const sprite = SPRITES.find((s) => s.id === id);
    if (!sprite) throw new Error(`No library picture "${id}"`);
    const made = await character(project, id);
    return { project: made.project, visual: made.visual, width: sprite.width, height: sprite.height };
  },
  part: async (project, sceneId, id, at) => {
    const recipe = RECIPES.find((r) => r.id === id);
    if (!recipe) throw new Error(`No part "${id}"`);
    const scene = project.scenes.find((s) => s.id === sceneId);
    if (!scene) throw new Error(`No scene "${sceneId}"`);
    const made = await recipe.apply(project, sceneId, at ?? { x: project.meta.width / 2, y: project.meta.height / 2 });
    return { project: groupPartRules(project, made.project, recipe.title), note: made.note ?? '' };
  },
  levels: (project, sceneId, count, seed = 7) => {
    const made = generateLevels(project, sceneId, { ...DEFAULT_LEVEL_OPTIONS, count, seed });
    return { project: made.project, changes: made.changes };
  },
  restyle: (project, style) => restyle(project, style),
  web: (project, options?: { recording?: boolean }) => {
    if (!canExportWeb()) throw new Error('This editor was built without the player: run `npm run build` in the engine folder');
    // The shared original-art budget (format/art.ts) is checked before anything is encoded: the player would refuse it anyway.
    const over = artBudgetProblems(originalArtUsage(project?.assets));
    if (over.length) throw new Error(over.map((e) => `${e.path}: ${e.message} Fix: ${e.suggestion}`).join('\n'));
    const bytes = zip([{ name: 'index.html', data: new TextEncoder().encode(webPage(project, { recording: options?.recording === true })) }]);
    let text = '';
    for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { name: options?.recording ? webFileName(project).replace(/-web\.zip$/, '-recording-web.zip') : webFileName(project), base64: btoa(text) };
  },
};
