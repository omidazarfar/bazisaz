import type {ArtDirection, AssetProof} from './art';
import type {DesignPlan} from './design';
import type { SweepSettings, HitField } from './spatial';
import type { PointerField, TouchSettings } from './input';
/**
 * The game data format, version 2.
 *
 * A game is plain data: the editor writes it, the runtime plays it, and the
 * export server packages it. Nothing in a project is code.
 *
 * Version 2 is a general engine rather than one kind of game. A game is a set
 * of scenes. A scene holds objects; objects get ready-made behaviors (fall,
 * jump, follow the finger, ...) and belong to groups; and rules of the form
 * "when this happens, do that" tie everything together. Numbers the game
 * keeps track of (score, lives) are variables.
 *
 * Units are design pixels; the runtime scales the design size to the screen.
 * The origin is the top-left corner and y grows downward.
 */

import type { EffectPlace, VisualEffect } from './effects';
import type { EffectProfile, VfxColorCurve, VfxCurve, VfxStyle } from './vfx';
export type { EffectKind, EffectPlace, VisualEffect } from './effects';

/** 3: `lists` (Phase 4). See src/format/migrate.ts for how older projects are brought up to date. */
export const FORMAT_VERSION = 3;

/** A whole game, one JSON file: its settings, its pictures and sounds, its values, its scenes and the scene it opens with. */
export interface GameProject {
  /** Always 3 (FORMAT_VERSION) for a new game; a file of an older format is brought up to date when it is opened. */
  formatVersion: typeof FORMAT_VERSION;
  /** Its name, screen shape and size, background colour and font. */
  meta: GameMeta;
  /** What Android needs to know: the package id and versions. */
  app: AppSettings;
  /** AdMob settings; leave ads off unless asked. */
  ads: AdSettings;
  /** Whether the built-in sound effects play. */
  sound: boolean;
  /** Images and sounds used by the game, keyed by asset id. */
  assets: Record<string, Asset>;
  /** The game's number values (score, lives…), shared by every scene. */
  variables: Variable[];
  /** Named text shared by scenes; shown with {name}, like a score. */
  textVariables?: { name: string; initial: string; saved: boolean }[];
  /** Lists of numbers or of text, such as the cards still in the deck or the names of the levels won (format 3). */
  lists: ListVariable[];
  /** Behaviors the user made from rules (item 3 of the 2026-11-27 roadmap), usable on objects of any scene. */
  customBehaviors?: CustomBehavior[];
  /**
   * The game's own named visual effects (milestone 2, D), used by the `vfx` action by id: a library `preset` (in a
   * `style`, recoloured, resized), its own `parts`, or both. Any scene can use them. See src/format/vfx.ts.
   * @example
   * [{"id":"enemyHit","preset":"hit","color":"#ff5a5f","parts":[{"kind":"sound","sound":"hit"}]}]
   */
  effects?: EffectProfile[];
  /** Levels and screens, in order (nextScene goes from one to the next). */
  scenes: Scene[];
  /** Id of the scene the game opens with. */
  startScene: string;
}

/** The game's name, screen shape (portrait or landscape), design size, background colour and font. */
export interface GameMeta {
  /** Compact authoring direction; advisory, not a runtime palette restriction. */
  artDirection?: ArtDirection;
  /** M4.A: which presentation theme/palette/seed was applied (authoring record; the runtime never reads it). */
  presentation?: { theme: string; palette: string; seed: number; version: number; /** "abstract": a deliberately plain shape-based game; presentation diagnostics stay quiet */ intent?: 'abstract' };
  /** M3.B compact game-design plan (format/design.ts); authoring intent only, never read by the runtime. */
  design?: DesignPlan;
  /** Name shown to the player and used as the app name on export. */
  name: string;
  orientation: 'portrait' | 'landscape';
  /** Design size. The runtime letterboxes this to fit any screen. */
  width: number;
  height: number;
  /** Background color, as a CSS hex string such as "#8fd3f4". */
  background: string;
  fontFamily: string;
  /** How one scene gives way to the next: a quick fade through black (the default) or an instant cut. */
  transition?: 'fade' | 'none';
  /**
   * The look of the library's pictures in this game (2026-11-30): "classic" (the default: drawn, glossy, outlined) or
   * "minimal" (dark silhouettes lit at the rim, things to collect as lights, see-through buttons). Changed for a whole
   * game at once by the editor's style switch, which draws its pictures again.
   */
  style?: 'classic' | 'minimal';
  /**
   * How strongly the game answers what happens (2026-12-04): its own moments (jump, landing, dash, damage, death)
   * automatically, and the `feedback` action's moments from rules. "minimal", "subtle", "responsive", "arcade" or
   * "heavy". Left out (every game made before): no automatic answers, exactly as before; a game made now gets
   * "responsive". For full control leave it out and use the effect blocks (shake, burst, flash...) yourself.
   */
  feedback?: 'minimal' | 'subtle' | 'responsive' | 'arcade' | 'heavy';
  /** Keep motion small for players who need it: no shake, camera punch, flashes or hit-stop from feedback. */
  reducedMotion?: boolean;
  /**
   * The game's visual-effects style (milestone 2, D): the default style of `vfx` actions, and, when set, the
   * engine's moments (and `feedback` actions) also play the library's effect for them in it: hit → hit,
   * damage → damage, destroy and death → defeat, dash → dash, collect → reward, attack → slash, land → dust,
   * victory → powerUp. "clean" is the library as made. Absent: the moments play no library effects (as before).
   */
  vfx?: VfxStyle;
  /**
   * The game's sound mix (2026-12-04). Left out (every game made before): sounds and music as loud as they always
   * were. Present: music, effects and interface sounds each have their own level; music crossfades and gets quieter
   * under big moments (duck); repeats of a sound vary a little and do not pile up. A game made now gets it.
   */
  audio?: AudioMix;
}

/** Levels are 0 to 100. */
export interface AudioMix {
  music?: number;
  effects?: number;
  /** Clicks and other interface sounds (playSound with "channel": "ui"). */
  ui?: number;
  /** Music gets quieter for a moment under death, victory, explosions and sounds played with "duck". Default on. */
  duck?: boolean;
  /** How much repeats of the same sound differ in pitch and loudness, 0 to 100 (default 8): "machine-gun" repeats sound mechanical. */
  vary?: number;
  /** Seconds one music crossfades into the next (default 0.8). */
  crossfade?: number;
  /** The audio profile the sounds came from (set_audio_style), for people reading the game: "retro-arcade". */
  profile?: string;
  /**
   * The sound for each of the game's moments, answered by the engine (dash, jump, a button, an achievement) and by
   * the feedback action and feedback profile (attack, hit, damage...): a built-in sound or a sound asset's id, and
   * how loud (0–100). A moment left out keeps the engine's own sound.
   */
  sounds?: Partial<Record<AudioEvent, { sound: string; volume?: number }>>;
}

/** The moments meta.audio.sounds can give a sound to. */
export const AUDIO_EVENTS = ['jump', 'land', 'dash', 'attack', 'hit', 'damage', 'collect', 'interact', 'destroy', 'death', 'victory', 'button', 'achievement'] as const;
export type AudioEvent = (typeof AUDIO_EVENTS)[number];

/** What Android needs to know about the game as an app. */
export interface AppSettings {
  /** Unique package name, such as "com.example.mygame". Cannot change after publishing. */
  appId: string;
  /** Must go up by one for every upload to Google Play. */
  versionCode: number;
  versionName: string;
  /** A square PNG as a data: URL, or null to keep the default icon. */
  icon: string | null;
}

export interface AdSettings {
  enabled: boolean;
  /** Shows Google's sample ads. Must stay on until the game uses its own ids. */
  testMode: boolean;
  /** AdMob app id (ca-app-pub-...~...). */
  appId: string;
  /** Whether a banner strip is shown along the bottom of the screen. */
  banner: boolean;
  /** Ad unit id for the banner. */
  bannerId: string;
  /** Ad unit id for full-screen ads shown by the "show ad" action. */
  interstitialId: string;
  /** Ad unit id for ads the player chooses to watch for a reward. */
  rewardedId: string;
}

export interface AssetSource {method:'editor-import'|'editor-paint'|'atlas-import'|'tile-import';source:string;license:'unknown'|'LicenseRef-Project-Owner'|'CC0-1.0'|'CC-BY-4.0';author?:string;attribution?:string;sourceRevision?:string;hash?:string}

export type Asset = ImageAsset | SoundAsset;

/** A picture the game uses, kept under its asset id in `assets`. */
export interface ImageAsset {
  type: 'image';
  sourceInfo?: AssetSource;
  /** Original safe vector declaration, rights and generated PNG hash. Unknown legacy provenance stays unknown. */
  provenance?: AssetProof;
  /** A URL or a data: URL. */
  src: string;
  /** Drawn in the editor's pixel painter on a grid of this many cells a side; drawn with hard edges, and can be painted again. */
  pixel?: number;
  /** The picture as it was before the game's style changed it (a picture not from the library, such as Kenney's): kept so the classic style can have it back. */
  original?: string;
}

/** A sound effect or a piece of music the user added. */
export interface SoundAsset {
  type: 'sound';
  sourceInfo?: AssetSource;
  src: string;
  /** The file's name, shown in the editor's pick lists. */
  name: string;
  /** Other takes of the same sound: each play picks one of src and these, never the same one twice in a row. */
  variants?: string[];
  /** How loud it plays, 0 to 100 (a curated sound's recommended level). 100 when left out. */
  volume?: number;
  /** For music: its loop, in seconds of the original sound (`length` long), and the MP3 encoder's `delay`, which a
   * browser that ignores the file's gapless header leaves at the start (the loop then moves by it). */
  loop?: LoopPoints;
}

export interface LoopPoints {
  start: number;
  end: number;
  length?: number;
  delay?: number;
}

/** Fonts a game's texts can be drawn in. All are bundled with the player. */
export const FONTS = ['Fredoka', 'Bangers', 'Press Start 2P', 'Kenney Future', 'DM Sans'] as const;

/**
 * A behavior the user made from rules (item 3 of the 2026-11-27 roadmap). An object gets it like a built-in one
 * (behavior `custom`); its rules then run for each object that has it, on their own, with "this object"
 * (ref `{ by: 'self' }`) meaning that object. Its settings are numbers each object sets for itself: they become
 * that object's own values of the same names, so the rules read and change them like any object value.
 */
export interface CustomBehavior {
  id: string;
  /** Its name in the editor, in Persian, such as «رفت و برگشت». */
  name: string;
  /** What it does, in a sentence, shown under its name. */
  about?: string;
  settings: CustomSetting[];
  /** Its rules; "this object" in them is each object that has the behavior. Groups, never single objects, by name. */
  rules: Rule[];
}

/** A number a custom behavior is set up with on each object, like a speed: an object value of this name (VALUE_NAME). */
export interface CustomSetting {
  name: string;
  /** Its name in the editor, in Persian; the name itself if absent. */
  label?: string;
  /** What an object that does not set it starts with. */
  initial: number;
}

/** A list the game keeps: numbers or text, in order. Its items are numbered from 1. */
export interface ListVariable {
  name: string;
  kind: 'number' | 'text';
  /** The items it starts with. */
  initial: (number | string)[];
}

/**
 * A name of a game value, a text value, a list or an object's own value: Latin letters, digits or _, not
 * starting with a digit; or several such parts joined by dots, for a value with named parts (item 2 of the
 * 2026-11-27 roadmap): player.stats.hp is the part hp of the part stats of player. A part after the first may be a
 * number (lvl.1, lvl.2…), which a rule can name by a number: lvl[pick]. Every value is still one
 * number (or text, or list) under its whole name; the parts only group them.
 */
export const VALUE_NAME = /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)*$/;

/** The groups a name with parts is in: "player.stats.hp" is in "player" and "player.stats". */
export const nameGroups = (name: string): string[] => name.split('.').slice(0, -1).map((_, i, parts) => parts.slice(0, i + 1).join('.'));

/** One of the game's number values, such as score or lives. {name} in a text shows it; rules read and change it. */
export interface Variable {
  /** See VALUE_NAME. */
  name: string;
  initial: number;
  /** Kept on the device between sessions, like a best score. */
  saved: boolean;
  /**
   * Makes this number a thing the player carries, such as a key or a potion:
   * the number is how many of it they have, and a bag (visual `bag`) shows it
   * with this picture. Everything that works with numbers works with it too.
   */
  item?: ItemLook;
}

export interface ItemLook {
  /** Id of the image asset the thing is shown with. */
  asset: string;
}

/** A level or a screen of the game (title, play, game over): its world's size, look, gravity and music; its objects, its prefabs and its rules. */
export interface Scene {
  id: string;
  name: string;
  /**
   * How many enemies with the `attack` behavior may attack one target at once, by their `slot` (e.g. {"melee": 2,
   * "ranged": 1}), and `total` for all kinds together. A kind not listed is not limited. Absent: no limit.
   */
  attackSlots?: Record<string, number>;
  /**
   * Size of the scene's world. Equal to the screen for a game that fits on one
   * screen; larger for a world the camera travels through.
   */
  width: number;
  height: number;
  /** Background color of this scene, or null to use the game's. */
  background: string | null;
  /** Id of a sound asset that loops while this scene is on, or null. Carries on unbroken into a scene with the same music. */
  music: string | null;
  /** Downward pull on objects with a body, in pixels per second squared. */
  gravity: number;
  /** Side of one cell of the scene's grid, for board games; 0 or absent means no grid. */
  cell?: number;
  /** How dark the scene is, 0 (not at all) to 1 (black): only objects with the light behavior light it up. */
  darkness?: number;
  /** A colour treatment of the whole picture, like a photo filter. */
  look?: Look;
  /** Darkens the corners of the screen, drawing the eye to the middle. */
  vignette?: boolean;
  /** A painted backdrop behind the game, in layers that move with depth as the camera moves; 'none' or absent for the plain background colour. */
  sky?: Sky;
  /** Bright things (fire, lights, sparkles, the sun) give off a soft glow over what is around them. Costs a little speed on a weak phone. */
  bloom?: boolean;
  /** Weather over the whole screen: rain, a storm with lightning, snow, falling leaves, rising embers, drifting fog or blowing sand (a desert wind: streaks of sand and a warm haze). 'none' or absent for clear. */
  weather?: Weather;
  /** An old-screen look over the whole game: big pixels, a curved arcade screen with lines, or a scratched old film. */
  retro?: Retro;
  /** Seconds for a whole day and night; the scene darkens to night and lightens to day again, over and over. 0 or absent for none. */
  dayLength?: number;
  /**
   * Visual effects (item 4 of the 2026-11-27 roadmap) on everything the player sees ("all") or on one layer of it:
   * the painted sky, the world that moves with the camera, or the screen (what is fixed to it).
   */
  effects?: Partial<Record<EffectPlace, VisualEffect[]>>;
  /** Objects placed in the scene. Later objects draw on top of earlier ones. */
  objects: GameObject[];
  /** Objects that are not placed but can be created during play, by a spawner or a rule. */
  prefabs: GameObject[];
  rules: Rule[];
  /**
   * Sequences (milestone 2, C1): named lists of steps that run one after another over time — actions, waits, waits
   * for an event or a condition, and groups of other sequences run together. Started by the action `sequence` (or
   * `autoStart`); each runs at most once at a time; all stop when the scene ends. Absent: none.
   */
  sequences?: Sequence[];
  /**
   * Tutorials (milestone 2, C2): steps that teach the player, each with words, an optional highlighted object and
   * gesture hint, and what the player must do to go on. Shown once per player (remembered on the device) unless
   * replayed; a Skip button ends one safely. Absent: none. Never started in a game that does not list one. At most 16
   * in a scene (a game of many levels in one scene: one tutorial can hold several steps, each a card).
   */
  tutorials?: Tutorial[];
}

/** Kinds of input a sequence or a tutorial step can hold back while it runs (milestone 2, C4). */
export const INPUT_KINDS = ['move', 'jump', 'tap', 'swipe', 'drag', 'keys', 'pad'] as const;
export type InputKind = (typeof INPUT_KINDS)[number];

/**
 * One step of a sequence, of exactly one kind: `do` (actions, done at once), `wait` (seconds of game time),
 * `when` (wait for a trigger, optionally also `condition`), `condition` alone (wait until it holds) or `together`
 * (start other sequences and wait until all of them have ended). A waiting step may give up after `timeout` seconds.
 */
export interface SequenceStep {
  /** A name for the step, shown by the lab's diagnostics. Optional. */
  name?: string;
  /** Actions done at once, then the next step (in the same moment). "wait" and "say" are steps of their own here. */
  do?: Action[];
  /** Seconds of game time to wait (paused while the game is paused). */
  wait?: Amount;
  /** Waits until this trigger happens (a tap, a message, an object touched, …). With `condition`, it must hold too. */
  when?: Trigger;
  /** Waits until this holds (alone), or is also needed for `when`. */
  condition?: Condition;
  /** Sequences of the same scene to start together; the step ends when every one of them has ended. */
  together?: string[];
  /** Seconds after which a `when`, `condition` or `together` step gives up. */
  timeout?: Amount;
  /** When it gives up: go on with the next step (the default), or stop the sequence (it then ends "timedOut"). */
  ifTimeout?: 'next' | 'stop';
}

/** A named list of steps run over time (milestone 2, C1). See `Scene.sequences`. */
export interface Sequence {
  /** Unique among the scene's sequences; the action `sequence` and the trigger `sequenceDone` name it. */
  id: string;
  steps: SequenceStep[];
  /** Starting it while it runs: "ignore" (the default: it carries on) or "restart" (it starts again from its first step). */
  again?: 'ignore' | 'restart';
  /** Starts by itself when the scene starts. */
  autoStart?: boolean;
  /** Input held back while it runs (a cut-scene), given back when it ends however it ends. */
  block?: InputKind[];
  /**
   * Actions when it is stopped or gives up before its last step (not when it finishes, not when the scene ends): clean
   * up what it showed, e.g. hide the ghost hand a demonstration made visible. Runs once per run.
   */
  ifStopped?: Action[];
}

/** The hint drawn at a tutorial step's target: a finger tapping, holding, dragging or swiping, or an arrow. */
export const GESTURES = ['tap', 'hold', 'drag', 'swipeLeft', 'swipeRight', 'swipeUp', 'swipeDown', 'arrow'] as const;
export type Gesture = (typeof GESTURES)[number];

/**
 * One step of a tutorial: words, optionally a highlighted object and a gesture hint, and what makes it done — a
 * trigger (`when`), a condition, both, or (with none of them) a tap to go on; `wait` moves on by itself after some
 * seconds instead. While it shows, `block` holds back input it does not teach (a tap on the step's target is let
 * through). `do` runs when it starts, `done` when the player did it.
 */
export interface TutorialStep {
  /** Unique within the tutorial. */
  id: string;
  /** What the player reads: what to do now, short, in the game's language (the immediate action). */
  text: string;
  /**
   * Why, in a few words, under the action in smaller letters: what it is for in the game's goal ("Sparks open the
   * door"). Optional; the goal itself belongs on the screen (an objective line in the HUD, see the recipe "objective").
   */
  why?: string;
  /**
   * Where the words go. "auto" (the default): next to the target when there is one (above, below, left or right,
   * whichever covers least and is nearest, with a pointer to it), the panel otherwise. A side keeps them on that side
   * (still kept on screen). "panel": the panel across the screen, away from the target (the first C version's layout).
   */
  placement?: 'auto' | 'above' | 'below' | 'left' | 'right' | 'panel';
  /** The object to point out: ringed and pointed at, wherever the camera is. */
  target?: Ref;
  /** The gesture hint drawn at the target (or mid-screen without one). */
  gesture?: Gesture;
  /** Done when this trigger happens (with `condition`, when it also holds). */
  when?: Trigger;
  /** Done when this holds (alone), or also needed for `when`. */
  condition?: Condition;
  /** Done by itself after this many seconds (only without `when` and `condition`: a step to read). */
  wait?: Amount;
  /** Input held back during this step, besides the tutorial's own `block`. */
  block?: InputKind[];
  /**
   * Actions when the step starts (show the coin to collect, make an enemy). They are the game's: what they start keeps
   * running after the step (a sequence started here is not stopped by Skip). For temporary work, use `play`.
   */
  do?: Action[];
  /**
   * A sequence of the scene the step plays while it shows (a demonstration: a ghost hand, a door opening and closing),
   * owned by the step: stopped when the step ends in any way (done, skipped, timed out, target gone, replayed, the scene
   * ended), with its `ifStopped` actions cleaning up what it showed. If it is already running, the step does not take it.
   */
  play?: string;
  /** Actions when the player did it (a sound, a pop, points). */
  done?: Action[];
  /** Seconds after which the step stops waiting. */
  timeout?: Amount;
  /** When it stops waiting: go on to the next step (the default), or end the tutorial as skipped. */
  ifTimeout?: 'next' | 'skip';
  /** When the target is gone (destroyed, never made): keep waiting without the ring (the default), or go on. */
  ifGone?: 'wait' | 'next';
  /**
   * Whether the game stops while the player reads this step (C final 2). "pause" (the default for a lesson; the
   * tutorial's `reading` sets it for all its steps): the game world stands still — nothing moves, no clock runs, no
   * damage — while the words show, with a Continue button (a tap anywhere, Enter or Space also go on). A step to read
   * (no `when`, no `condition`) is then done; a step that asks the player to do something goes on to practice: the game
   * runs again and the step waits for it as usual. "none": the game keeps running while the words show (a hint always
   * does). Never a way to win: the player still has to do what the step asks once the game runs.
   */
  reading?: 'pause' | 'none';
}

/** A tutorial (milestone 2, C2). See `Scene.tutorials`. */
export interface Tutorial {
  /** Unique in the whole game: the device remembers it under this id. */
  id: string;
  steps: TutorialStep[];
  /**
   * When it starts: "firstPlay" (the default: when the scene starts, until the player has finished or skipped this
   * version of it), "always" (every time the scene starts) or "action" (only by the action `tutorial`).
   */
  start?: 'firstPlay' | 'always' | 'action';
  /** Raise it (2, 3…) after changing the tutorial, so players who saw the old one see the new one. Default 1. */
  version?: number;
  /** Whether a Skip button is shown (default true). */
  skip?: boolean;
  /**
   * "lesson" (the default): an instruction the player follows, with Skip and progress dots. "hint": an optional nudge
   * (shown after the player seems stuck, by a rule that starts it): smaller, no Skip, holds nothing back, never takes
   * a tap — its steps end by their trigger, condition or wait.
   */
  style?: 'lesson' | 'hint';
  /** Input held back for the whole tutorial (each step may hold back more). */
  block?: InputKind[];
  /**
   * Whether the game stops while the player reads (C final 2): "pause" (the default for a lesson) or "none" (the game
   * keeps running; the only choice for a hint). A step's own `reading` wins. See `TutorialStep.reading`.
   */
  reading?: 'pause' | 'none';
  /**
   * Shown only if this still holds when its turn comes (it may wait behind another lesson): a lesson about the open door
   * is dropped if the door closed again, one about PULSE if the player already used it. Checked when it would start.
   */
  condition?: Condition;
  /**
   * Actions when it ends, finished or skipped: give what the steps would have given (open the door, set "ready"),
   * so skipping never leaves the game stuck.
   */
  finish?: Action[];
}

/**
 * How a smooth move runs: smooth (slow at both ends), linear (steady), in
 * (starts slow), out (ends slow), bounce (lands and bounces), elastic
 * (overshoots and wobbles into place), back (pulls back a little first).
 */
export const EASES = ['smooth', 'linear', 'in', 'out', 'bounce', 'elastic', 'back'] as const;
export type Ease = (typeof EASES)[number];

/** The painted backdrops a scene can have. */
/** The last four are the minimal style's (2026-11-30): layered silhouettes, haze and a soft glow, behind silhouettes. */
export const SKIES = ['none', 'day', 'sunset', 'night', 'space', 'underwater', 'forest', 'desert', 'city', 'cave', 'snow', 'dusk', 'dawn', 'mist', 'twilight'] as const;
export type Sky = (typeof SKIES)[number];

export const RETROS = ['none', 'pixel', 'crt', 'film'] as const;
export type Retro = (typeof RETROS)[number];

export const WEATHERS = ['none', 'rain', 'storm', 'snow', 'leaves', 'embers', 'fog', 'sand'] as const;
export type Weather = (typeof WEATHERS)[number];

/** How the cells of a tile map are drawn: a plain colour, or a material with its own look (grass grows on cells with nothing above them). */
/** 'shade' is the minimal style's (2026-11-30): a dark silhouette lit along its open top. */
export const TILE_STYLES = ['flat', 'grass', 'dirt', 'stone', 'brick', 'wood', 'ice', 'metal', 'sand', 'snow', 'water', 'lava', 'shade'] as const;
/** Tile materials that move while the game plays: their waves and bubbles run through four frames. */
export const ANIMATED_TILE_STYLES: readonly string[] = ['water', 'lava'];
export type TileStyle = (typeof TILE_STYLES)[number];

/** Colour treatments for a scene's whole picture. */
export const LOOKS = ['none', 'warm', 'cold', 'gray', 'old', 'night', 'dream', 'vivid'] as const;
export type Look = (typeof LOOKS)[number];

/** Music that comes with the engine, made by the player itself, so a game needs no music file. */
export const BUILTIN_MUSIC = ['music:happy', 'music:adventure', 'music:calm', 'music:tense', 'music:mystery', 'music:dungeon', 'music:orbit', 'music:forest'] as const;
export const isBuiltinMusic = (id: string | null | undefined): boolean => (BUILTIN_MUSIC as readonly string[]).includes(id ?? '');

/** A thing in a scene, or a prefab to copy during play: where it is, its size, how it looks (`visual`), the groups it belongs to (`tags`) and what it does by itself (`behaviors`). Its id is unique in the whole project. */
export interface GameObject {
  id: string;
  /** Label shown in the editor's object list. Never shown to players. */
  name: string;
  /** Top-left corner for shapes and images; the anchor point for text. */
  x: number;
  y: number;
  /** Ignored for text, whose size comes from its content. */
  width: number;
  height: number;
  visual: Visual;
  /** Groups the object belongs to. Rules and behaviors refer to groups by name. */
  tags: string[];
  /** False for objects that start hidden until a rule shows them. Hidden objects are not drawn and touch nothing (no touch, hit or tap), but they still exist: rules still find them by group, read and set their values (a boss's "hp" read by a bar), and their timers and `eachEvery` keep running. To take an object out of the game, destroy it. */
  visible: boolean;
  /** Shrinks the collision box on every side, to make hits feel fair. */
  hitboxInset?: number;
  /** Optional touch-only CSS hit area; never enlarges a collider. */
  touch?: TouchSettings;
  /** E spatial-query category bits,0–65535 (default1). Does not change Planck or body collision filtering. */
  queryLayer?: number;
  /** Marks an E query sensor; includeSensors:false excludes it. Does not create a physical fixture. */
  querySensor?: boolean;
  /**
   * Hits this object can take. Present only on objects that can be damaged;
   * the "damage" action lowers it and the "dead" trigger fires at zero.
   */
  health?: number;
  /**
   * A live copy of a template: the id of one of the scene's prefabs. Everything
   * but its place, size and name is the template's; the editor keeps them in
   * step, so changing one copy changes them all. The game itself ignores it.
   */
  template?: string;
  /** After losing health, this many seconds in which it cannot lose more; it blinks meanwhile. */
  invincible?: number;
  /** Shows a small health bar above it. */
  healthBar?: boolean;
  /**
   * Shows a small bar above it for one of its own values instead, such as a life kept in a value `hp` that rules
   * lower: full at `barMax`, or at the value it started with. One bar per object, so every enemy shows its own.
   * @example "hp"
   */
  barOf?: string;
  /** The value of `barOf` at which the bar is full; by default the object's starting value. */
  barMax?: number;
  /**
   * Another of its own values that holds the full point, for a life raised by rules (a stronger wave, an elite):
   * set both `hp` and `mhp` when it is made and the bar starts full. Wins over `barMax`.
   * @example "mhp"
   */
  barMaxOf?: string;
  /** Treats the object as a circle when testing what it touches. Solid walls still stop it as a box. */
  round?: boolean;
  /** Turn, in degrees clockwise. What the object touches is tested against the turned shape; solid walls still stop it as an unturned box. */
  rotation?: number;
  /** Editor only: the object cannot be picked or moved by clicking in the scene, like a background that should stay put. */
  locked?: boolean;
  /**
   * The screen over the game this object belongs to (gap 9 of Night Survivors), such as "levelup": hidden until
   * the action openScreen shows that screen, and in the editor drawn only while that screen is being edited.
   */
  screen?: string;
  /**
   * Drawing order (asked for by AI agents, 2026-11-30): an object with a higher number is drawn in front of one with
   * a lower number; the same number (0 when left out), in the order of the list, the later in front. Objects of a
   * screen over the game are drawn in front of everything else on the screen (the score, the buttons) whatever
   * their number. The action layer still brings one to the front or the back during play.
   * @example 5
   */
  z?: number;
  /**
   * Seen from above: it stands on the ground, so it is drawn in front of what stands further up the screen and behind
   * what stands lower down (by the bottom edge of its box), anew each moment. People, enemies, trees, houses; not the
   * ground itself. Only among objects of the same `z` that stand too.
   * @example true
   */
  stands?: boolean;
  /** 1 is solid, 0 invisible. */
  opacity?: number;
  /**
   * Stays in place on the screen while the camera moves, like a score or an
   * on-screen button. Its x and y are screen positions, not world positions.
   */
  fixed?: boolean;
  /**
   * For something fixed to the screen (flagship Phase D): which edge or corner it keeps its distance to when the
   * phone's screen is taller or wider than the game's design, e.g. a pause button "top-right", a menu "center".
   * Without it, it goes by which third of the screen it is in. Things inside it move with it.
   */
  anchor?: 'top-left' | 'top' | 'top-right' | 'left' | 'center' | 'right' | 'bottom-left' | 'bottom' | 'bottom-right';
  /** How it comes in when its scene starts: pops up, slides in from a side, or fades in; after `delay` seconds. */
  enter?: { kind: 'pop' | 'fade' | 'from-top' | 'from-bottom' | 'from-left' | 'from-right'; delay?: number; seconds?: number };
  /**
   * Scenery depth, for objects that are not fixed: 1 moves with the world, 0.5
   * drifts at half the camera's speed like distant hills. Looks only; what the
   * object touches is still judged from where it was placed.
   */
  parallax?: number;
  /** Numbers that belong to this object alone, by name: a card's kind, whether a switch is on. Rules read and change them. */
  values?: Record<string, number>;
  /**
   * Makes a solid object a ramp that bodies walk up and down: a right-angled
   * triangle filling the object's box. rise: low on the left, high on the right.
   * fall: high on the left, low on the right.
   */
  slope?: 'rise' | 'fall';
  /** A soft shadow under and behind the object, lifting it off the background. */
  shadow?: boolean;
  /** A glow of this colour around the object, for magic things, power-ups and lights; null or absent for none. */
  glow?: string | null;
  /** Visual effects on the object's picture (item 4), one of each kind: blur, outline, pixels, colours, … */
  effects?: VisualEffect[];
  behaviors: Behavior[];
}

/**
 * Ground drawn as a hilly surface across the object's box: `heights` are how far down the surface is at evenly spaced points.
 * @example
 * {"kind":"terrain","color":"#5d8c3a","heights":[0.3,0.2,0.4,0.25]}
 */
export interface TerrainVisual {
  kind: 'terrain';
  color: string;
  /** Surface heights measured down from the top, at equally spaced x positions, in fractions of the box. */
  heights: number[];
}
export type Visual = TerrainVisual | RectVisual | EllipseVisual | ImageVisual | TextVisual | BarVisual | TilesVisual | BagVisual | InputVisual;

/**
 * A box the player types into (item 6 of the 2026-11-27 roadmap): a name, an answer, a code. What is typed goes into
 * a text value as it is typed; Persian runs right to left on its own. The trigger "the player confirms what they
 * typed" fires on Enter (or the phone keyboard's go button).
 */
/**
 * @example
 * {"kind":"input","variable":"playerName","placeholder":"Your name","size":40,"color":"#000000","background":"#ffffff","maxLength":12}
 */
export interface InputVisual {
  kind: 'input';
  /** The text value it shows and fills. */
  variable: string;
  /** Shown faintly while it is empty, such as «اسمت را بنویس». */
  placeholder: string;
  size: number;
  color: string;
  background: string;
  /** The most letters it takes; 0 or absent for no limit. */
  maxLength?: number;
}

/**
 * The player's bag: a row of places, each showing one thing they carry (a
 * variable with `item`) with its picture and, above one, how many. Things fill
 * the places in the order they were picked up. Laid out across the object if
 * it is wider than tall, otherwise down it. Tapping a thing fires `useItem`.
 */
/**
 * @example
 * {"kind":"bag","slots":4}
 */
export interface BagVisual {
  kind: 'bag';
  /** How many places it has; things beyond them wait until one is free. */
  slots: number;
}

/**
 * A level painted on a grid, like a tilemap. Each filled cell becomes a solid
 * block during play; side-by-side cells of one kind are joined into one long
 * block so that a big level stays light on a weak phone. The object's width
 * and height are the grid's: columns × cell and rows × cell.
 */
/**
 * @example
 * {"kind":"tiles","cell":64,"rows":["....","#..#","####"],"kinds":{"#":{"name":"Ground","color":"#6d4c41","tags":["ground"],"style":"grass"}}}
 */
export interface TilesVisual {
  kind: 'tiles';
  /** Side of one cell, in pixels. */
  cell: number;
  /** One string per row, top to bottom. Each character is a key of `kinds`; "." is an empty cell. */
  rows: string[];
  /** What each character paints, keyed by that one character. */
  kinds: Record<string, TileKind>;
}

/**
 * What one character of a tile map paints. A cell stops a body only through its groups: the map object's own `tags`
 * plus the kind's `tags`, matched against the body's `solidTag`. So water or lava drawn in the map, which the hero
 * must fall into, goes in a second map object whose own groups are not the hero's solid group (and its kind's tags
 * name the danger, or an invisible box under the surface does).
 */
export interface TileKind {
  /**
   * Autotile: sixteen pictures, one for each way its neighbours can be filled, index = top 1 + right 2 +
   * bottom 4 + left 8 (a filled cell of any kind counts): 0 a block alone, 15 the middle, 5 a column, 10 a row…
   * A missing one uses `asset`. Like Kenney's terrain sets (block, top, top_left, center, …).
   */
  autotile?: string[];
  /**
   * The kinds (their keys in this map) an autotile set joins up with, as if they were its own; others give it an
   * edge, so stone set into grass shows its own border. Not said: every filled cell joins (flagship Phase E).
   */
  joins?: string[];
  /** Shown in the editor only. */
  name: string;
  color: string;
  /** A picture drawn in each cell instead of the colour. */
  asset?: string;
  /** Groups every cell of this kind belongs to, on top of the map's own groups. */
  tags: string[];
  /** Each cell stays an object of its own, for coins or bricks that are taken away one at a time. */
  separate?: boolean;
  /** Each cell is a ramp. Ramps are always separate. */
  slope?: 'rise' | 'fall';
  /** What the cells are made of, drawn with texture and light; 'flat' or absent for the plain colour. */
  style?: TileStyle;
}

/** The character that marks an empty cell of a tile map. */
export const EMPTY_TILE = '.';

/** A bar that fills in proportion to a variable, such as health or progress. The object's size is the full bar. */
/**
 * @example
 * {"kind":"bar","variable":"lives","max":3,"color":"#43a047","back":"#1b3a4b"}
 */
export interface BarVisual {
  kind: 'bar';
  variable: string;
  /** The value at which the bar is full. */
  max: number;
  /** Full at this game value instead of `max` (gap 12 of Night Survivors): a health bar full at maxHp. */
  maxVariable?: string;
  color: string;
  /** Color of the empty part. */
  back: string;
}

/**
 * A box in a colour, with round corners (`radius`), shading and an outline if wanted.
 * @example
 * {"kind":"rect","color":"#43a047","radius":12,"shade":true}
 */
export interface RectVisual {
  kind: 'rect';
  color: string;
  radius?: number;
  /** Lit from above: lighter at the top, darker at the bottom, with a soft shine, so it looks solid instead of flat. */
  shade?: boolean;
  /** A line around it in this colour; null or absent for none. */
  outline?: string | null;
}

/**
 * An ellipse in a colour (a circle in a square box).
 * @example
 * {"kind":"ellipse","color":"#ffd54a","outline":"#b8860b"}
 */
export interface EllipseVisual {
  kind: 'ellipse';
  color: string;
  shade?: boolean;
  outline?: string | null;
}

/**
 * A picture (an image asset), animated if wanted: frames in turn, and poses for moving, being in the air and being hurt.
 * @example
 * {"kind":"image","asset":"hero","flip":true}
 */
export interface ImageVisual {
  kind: 'image';
  /** Key into GameProject.assets. */
  asset: string;
  /** More images shown in turn after `asset`, making an animation. All should be the same size. */
  frames?: string[];
  /** Animation speed, in images per second. */
  fps?: number;
  /** Pictures shown instead while the object is moving sideways, such as a run cycle. */
  moveFrames?: string[];
  /** Pictures shown instead while an object with a body is off the ground, such as a jump pose. */
  airFrames?: string[];
  /** Shown briefly after damage, before movement poses. */
  hurtFrames?: string[];
  /**
   * Seen from above (no gravity): one set of pictures for each way it can face. The first of a set is it standing, the
   * whole set is it walking that way; it keeps facing the way it last went. Used instead of `frames`, `moveFrames` and
   * `flip`. Character sheets seen from above come with these four columns.
   */
  faces?: { down: string[]; up: string[]; left: string[]; right: string[] };
  /** Mirrors the picture when the object moves left, so a character drawn facing right always faces where it is going. */
  flip?: boolean;
  /**
   * Instead of animating, shows the picture whose number is this value of the object: 0 the first, 1 the next. A card shows its back at 0 and its face at 1.
   * The pictures are `asset` then `frames`: with {"asset":"back","frames":["face"]}, 0 is "back" and 1 is "face" (do not repeat `asset` in `frames`).
   */
  frameBy?: string;
  /** Plays the animation through once and holds its last picture, like an explosion. */
  once?: boolean;
  /** Shows only this part of the picture, as fractions of it (0 to 1): a piece of something broken, one picture of a sheet. */
  crop?: { x: number; y: number; w: number; h: number };
  /** Repeats the picture to fill the object instead of stretching it: sideways (fitted to the height) or downward (fitted to the width). */
  repeat?: 'x' | 'y';
  /** A decorative idle animation: with reduced motion on, only the first picture shows (presentation recipes set this). */
  calm?: boolean;
  /** Seconds over which one animation fades into the next (resting → running → jumping) instead of a hard cut. */
  blend?: number;
  /** Draws the picture this many times larger than the object, around its centre (1 to 3, default 1). Only the picture grows: the collision box, hitboxInset and every distance rule keep the object's own size. Presentation uses it so a 56-unit character still reads on a phone. */
  grow?: number;
  /**
   * Nine-slice, for panels and buttons: this many pixels of the picture on each side keep their size (the corners
   * never blur or stretch); the edges stretch one way and the middle both ways.
   */
  slice?: { left: number; top: number; right: number; bottom: number };
}

/**
 * Words on the screen; {name} in them shows a value as the game runs. The object's x is the start, middle or end of the letters by `align`; its y their top. Its width and height are 0.
 * @example
 * {"kind":"text","text":"Score {score}","color":"#ffffff","size":48,"align":"center","outline":"#000000"}
 */
export interface TextVisual {
  kind: 'text';
  /**
   * May contain {variable} names, replaced with their values while the game runs (a text value's text too). Formats:
   * {name:time} shows a number of seconds as a clock, minutes and seconds (65 → "1:05", 180 → "3:00");
   * {name:int} drops what follows the decimal point. A name of the object's own value comes first.
   * A line break: \n in the JSON string ("TWO\nLINES"); each line keeps to `align`, and the text grows down from its y.
   */
  text: string;
  color: string;
  size: number;
  weight?: 'normal' | 'bold';
  /** One of FONTS instead of the game's own font, e.g. a title in Kenney Future. */
  font?: (typeof FONTS)[number];
  /** Which point of the text sits at the object's x: its start, middle or end. */
  align?: 'left' | 'center' | 'right';
  /** Color of a line drawn around the letters, so text stays readable over any background; null for none. */
  outline?: string | null;
  /** A soft shadow under the letters. */
  shadow?: boolean;
}

// ── Behaviors ──────────────────────────────────────────────────────────────

/**
 * States: an object's own value `state` (0 unless something sets it) says
 * which of its behaviors are on. A behavior with `onlyIn` works only while
 * `state` is one of those numbers; one without it always works. An enemy can
 * patrol in state 0 and chase in state 1, and a rule moves it between them.
 * (Real physics, joints and bodies ignore it: they are what the object is.)
 */
export interface StateGate {
  /** Works only while the object's own value `state` is one of these numbers; absent: always. */
  onlyIn?: number[];
}

/**
 * Blocks whose data is described in their own file in src/blocks/ rather than in the lists here. A new block's file
 * adds itself, keyed by its type:
 *
 *   declare module '../../format/types' {
 *     interface MoreActions { wobble: { type: 'wobble'; target: Target; seconds: number } }
 *   }
 *
 * The blocks already here keep their description here.
 */
export interface MoreBehaviors {}
export interface MoreTriggers {}
export interface MoreActions {}

export type Behavior = StateGate & (
  | BodyBehavior
  | JumperBehavior
  | WalkerBehavior
  | FollowFingerBehavior
  | MoverBehavior
  | PatrolBehavior
  | ChaseBehavior
  | RotateBehavior
  | DraggableBehavior
  | LifetimeBehavior
  | SpawnerBehavior
  | CameraBehavior
  | LaunchBehavior
  | WaveBehavior
  | AttachBehavior
  | SignpostBehavior
  | BlinkBehavior
  | ScrollImageBehavior
  | PulseBehavior
  | TrailBehavior
  | SteerBehavior
  | MovesBehavior
  | HomingBehavior
  | AnimateBehavior
  | RouteBehavior
  | PhysicsBehavior
  | JointBehavior
  | ParticlesBehavior
  | LightBehavior
  | FieldBehavior
  | InteractableBehavior
  | MoreBehaviors[keyof MoreBehaviors]
);

/**
 * Something the player can use when close (2026-12-04): a door, a lever, a chest, a sign, a person. When an object of
 * the `by` group (the player) is within `distance` of it, and it is the nearest such thing, a small prompt shows above
 * it ("E  Open" with a keyboard, a tappable "Open" on a phone). Pressing the key (E or Enter by default), tapping the
 * prompt or tapping the object fires the `interact` trigger for it, with the player as "second". `once`: it can be
 * used one time only. What it does (open, give, talk) is the rules' work, so any state change is possible.
 */
export interface InteractableBehavior {
  type: 'interactable';
  /** The word on the prompt, in the game's language: "Open", "Pull", "Talk". */
  prompt: string;
  /** How near (centre to centre, pixels) the player must be. */
  distance: number;
  /** The group whose objects can use it (the player). */
  by: string;
  /** The key that uses it (a KeyboardEvent code); E and Enter when left out. */
  key?: string;
  /** Usable one time only; the prompt is not shown after. */
  once?: boolean;
}

/**
 * A steady stream of small particles coming from the object: fire and smoke
 * rise from it, rain and snow fall from across its whole width, sparkles
 * twinkle over it, bubbles drift up, confetti bursts out. Looks only: nothing
 * can touch them.
 */
export interface ParticlesBehavior {
  type: 'particles';
  preset: ParticlePreset;
  /** Emit during play only while travelling across a supporting surface. */
  onGroundMove?: boolean;
  color: string;
  /** Particles per second. */
  rate: number;
  /** Size of one particle, in pixels. */
  size: number;
  /** 1 is the stream's own speed, 2 twice as fast. */
  speed: number;
  /**
   * Lifetime curves (milestone 2, D1): each replaces the preset's own change of that property over a particle's
   * life. `size`: a multiple of `size` (from 1 to 0: shrinks away); `alpha`: 0 to 1; `speed`: a multiple of its
   * starting speed (from 1 to 0.2: slows down); `spin`: degrees a second; `color`: from one colour to another. Each is
   * a number, or {"from", "to", "mid"?, "ease"?} with eases linear, in, out, inOut, back; any point may be a random
   * [low, high] range, picked once per particle. No code: plain numbers only.
   * @example
   * {"size":{"from":1,"to":0,"ease":"in"},"alpha":{"from":1,"mid":0.8,"to":0},"color":{"from":"#ffffff","to":"#ff5a00"}}
   */
  curves?: { size?: VfxCurve; alpha?: VfxCurve; speed?: VfxCurve; spin?: VfxCurve; color?: VfxColorCurve };
}

export const PARTICLE_PRESETS = [
  'fire', 'smoke', 'rain', 'snow', 'sparkle', 'bubbles', 'confetti',
  'embers', 'leaves', 'dust', 'magic', 'hearts', 'steam', 'electric', 'portal', 'waterfall', 'fireflies', 'stars', 'drip',
  'sparks', 'petals', 'feathers', 'poison', 'frost', 'glitter', 'coins', 'ash', 'rainbow', 'splash', 'sand',
] as const;
export type ParticlePreset = (typeof PARTICLE_PRESETS)[number];

/** Lights up a circle around the object when the scene is dark (`Scene.darkness`), optionally in a colour and flickering like a flame. */
export interface LightBehavior {
  type: 'light';
  /** How far the light reaches, in pixels. */
  radius: number;
  color: string;
  flicker: boolean;
  /** Objects of this group (walls, pillars) block the light and cast shadows behind them; their own faces toward it are lit. Empty for none. */
  shadowTag?: string;
  /** How far behind a wall its shadow reaches, in pixels; past it the light goes on (item 5). 0 or absent: as far as the light. */
  shadowLength?: number;
  /** How soft the edges of the shadows are, in pixels of blur (item 5). 0 or absent: sharp. */
  shadowSoftness?: number;
}

/**
 * Real physics, worked out by a rigid-body engine: the object falls, tumbles,
 * rolls, stacks on others and knocks them over, and is met by its true shape
 * (a box, a circle, a ramp's triangle, turned however it is turned). Every
 * object with physics meets every other; objects without it are met only if
 * they are in `solidTag`, and then they stand firm like walls.
 */
export interface PhysicsBehavior {
  /** Horizontal acceleration (px/s²) from the player's throttle while floating in water. */
  propeller?: number;
  type: 'physics';
  /** Native Planck continuous-body flag; does not reinterpret external teleports. */
  bullet?: boolean;
  /** moving: gravity and knocks move it. still: it never moves by itself (a floor, a wall, a spinning bar); rules and other behaviors may still move it, and it shoves what it meets. */
  kind: 'moving' | 'still';
  /** Also meets the objects of this group that have no physics of their own, such as the ground or a tile map. Empty for none. */
  solidTag: string;
  /** 0 lands dead, 1 bounces back as high as it came from. */
  bounce: number;
  /** 0 slides like ice, 1 grips like rubber. */
  friction: number;
  /** How heavy it is for its size: 1 is ordinary, more pushes others harder and is harder to push. */
  weight: number;
  /** Whether it may tip over and turn. Off keeps it upright, for a character. */
  rotates: boolean;
  /** Whether the scene's gravity pulls on it. Off is space, or a table seen from above. */
  gravity?: boolean;
  /** How quickly it slows down by itself in the air (or on a table seen from above), 0 to 1. */
  slowdown?: number;
  /** The edges of the world are walls to it. */
  edges?: boolean;
  /**
   * What a finger can do to it. grab: pick it up and carry it, as if on a
   * string. sling: pull it back and let go to throw it, the further the
   * pull the harder the throw; it can be thrown again once it has stopped.
   */
  drag?: 'none' | 'grab' | 'sling';
  /** With `sling`: how hard a full pull throws it. */
  power?: number;
  /**
   * With `sling`: it waits in the air where it was placed until thrown, and
   * comes back there to be thrown again once it has stopped or left the world.
   * Off, it falls where it was put and can be pulled again wherever it stops.
   */
  reload?: boolean;
  /** A still object only: what rests on it is carried along its top at this speed, like a conveyor belt; negative is to the left. Pixels per second. */
  surfaceSpeed?: number;
  /** A still object only: moving things pass up through it from below and land on it from above, like a jump-through platform. */
  oneWay?: boolean;
  /**
   * What it is made of. Anything but "custom" sets its grip, bounce and weight
   * the way that material really is (ice slides, rubber bounces, metal is
   * heavy) and gives it the sound of that material when it hits something.
   */
  material?: Material;
  /** Shatters into pieces when it is hit at least this hard (pixels per second). 0 never breaks. */
  breaks?: number;
  /** Passes through the objects of this group without meeting them: a player's own shots, enemies that walk through each other. Empty for none. */
  passTag?: string;
  /**
   * The shape it meets others with. auto: a circle if it is round, a ramp's
   * triangle, otherwise its box. outline: the outline of its picture, so a
   * rock or a creature touches where it is drawn and not at the corners of
   * its box. capsule: a box with round ends, for a character or a log that
   * should not catch on edges. triangle (pointing up) and hexagon are cut to the box.
   */
  shape?: BodyShape;
}

export type BodyShape = 'auto' | 'outline' | 'capsule' | 'triangle' | 'hexagon';

/**
 * Pushes objects with real physics while they are inside this object's area.
 * wind: in one direction, like wind or a fan. water: holds them up, so light
 * things float and heavy ones sink, and slows them down. magnet: pulls them
 * toward its middle (a negative strength pushes them away).
 */
export interface FieldBehavior {
  type: 'field';
  /** gravity: inside it the scene's gravity is replaced by this one (direction and strength); 0 strength floats, -90 falls upward. */
  kind: 'wind' | 'water' | 'magnet' | 'planet' | 'gravity';
  /** Wind and gravity: the way it pulls, in degrees: 0 right, 90 down, -90 up, 180 left. */
  direction: number;
  /** Wind and magnet: how hard, in pixels per second squared. Water: how strongly it holds things up; 1 floats things of ordinary weight. */
  strength: number;
}

/**
 * Joins an object with physics to the nearest object of a group, which is
 * given physics of its own (as a still one) if it has none.
 * hinge: they share one point and each can turn about it, like a wheel or a door.
 * rope: they can come together but never get further apart than they started.
 * spring: they are pulled back to the distance they started at, with a bounce.
 * weld: they stay stuck together as one.
 */
/**
 * @example
 * {"type":"joint","kind":"hinge","targetTag":"anchor","at":"self","motor":0}
 */
export interface JointBehavior {
  type: 'joint';
  /**
   * Besides the four above: slider: it slides along a straight line through
   * its middle and nothing else, like a lift or a piston. wheel: a wheel on a
   * springy axle, which turns freely and gives a little over bumps.
   */
  /**
   * gear: this object's own hinge and the target's hinge (or slider) turn
   * together, like teeth that mesh: the bigger one turns slower, and in the
   * other direction (the same direction with `belt`, like a bicycle chain).
   * A gear meshed with a slider pushes it along, like a rack.
   */
  kind: 'hinge' | 'rope' | 'spring' | 'weld' | 'slider' | 'wheel' | 'gear';
  targetTag: string;
  /** Where a hinge's or weld's pin is: the middle of this object (a wheel), of the other (a pendulum on a nail), or halfway between (the links of a chain or a bridge). */
  at: 'self' | 'other' | 'between';
  /** Hinge and wheel: turns this object by itself, in degrees per second. Slider: moves it along its line, in pixels per second. 0 for none. */
  motor?: number;
  /** Hinge only: how far it may turn each way from where it started, in degrees, like a door that opens only so far. 0 for no limit. */
  limit?: number;
  /** Slider only: the direction of its line, in degrees: 0 left and right, 90 up and down. */
  axis?: number;
  /** Slider only: how far it may go each way, in pixels; with a motor it goes back and forth between the two ends. 0 for no limit. */
  range?: number;
  /** How much it can hold before it snaps, in times this object's own weight; 0 never snaps. */
  strength?: number;
  /**
   * Hinge and wheel: who runs the motor. always: it never stops. player: only
   * while the player holds the right of the screen or the right arrow (forward),
   * or the left (backward), like a car's pedal; let go and it rolls freely.
   */
  drive?: 'always' | 'player';
  /** Gear only: the two turn the same way, as if joined by a belt or chain, instead of the other way like meshed teeth. */
  belt?: boolean;
}

/** Gives the object weight and makes it stop at objects of one group. */
/**
 * @example
 * {"type":"body","gravity":true,"solidTag":"ground","bounce":0,"edges":"none","oneWay":false}
 */
export interface BodyBehavior {
  type: 'body';
  /** Whether the scene's gravity pulls it down. */
  gravity: boolean;
  /** The group it cannot pass through; empty for none. */
  solidTag: string;
  /** 0 stops dead on impact, 1 bounces back at full speed. */
  bounce: number;
  /** What the edges of the world do: nothing, act as walls, bounce it back like a ball, or let it out one side and in the other. */
  edges: 'none' | 'stop' | 'bounce' | 'wrap';
  /** Passes up through its solid group from below and only lands on it from above, like a jump-through platform. */
  oneWay: boolean;
  /**
   * How quickly it slows down by itself, 0 to 1: on the ground for an object
   * with gravity, always for one without (seen from above). Not felt while the
   * player is steering it.
   */
  friction?: number;
  /** Others with a body that cannot pass through it push it along, like a crate, if there is room behind it. */
  pushable?: boolean;
  /** Turns as it moves sideways, like a rolling ball. Best with "round". */
  roll?: boolean;
  /**
   * Bumps into objects of this group instead of passing through them: the two
   * are pushed apart, each by its share (half each when both have a body, all of
   * it when the other has none), and never into a wall. Crowds of enemies
   * that do not pile up, a player that monsters cannot walk through. Empty for none.
   */
  bumpTag?: string;
}

/** Jumps. Needs a body, or it would never come down. */
/**
 * @example
 * {"type":"jumper","jumpSpeed":1100,"maxJumps":2,"on":"tap","buttonTag":"","variable":true}
 */
export interface JumperBehavior {
  type: 'jumper';
  jumpSpeed: number;
  /** 1 for a single jump, 2 to allow a double jump. */
  maxJumps: number;
  /** tap: any touch on the screen. button: a touch on an object of `buttonTag`. none: only a rule makes it jump. */
  on: 'tap' | 'button' | 'none';
  buttonTag: string;
  /** Letting go early cuts the jump short, so a quick touch is a hop and a held one a full jump. */
  variable?: boolean;
  /**
   * How the jump's arc feels (2026-11-30). "classic" (or left out): one pull all the way. "pro", as in the best
   * platform games: it hangs for a moment at the top (half the pull near the peak), falls faster than it rose, and
   * never falls faster than a top speed; a jump is easier to aim and feels lighter and surer.
   */
  feel?: 'classic' | 'pro';
  /** Seconds after walking off an edge in which a jump still works ("coyote time"). Absent: 0.1. */
  coyote?: number;
  /** Seconds a jump press is remembered before landing, so an early press still jumps ("jump buffer"). Absent: 0.12. */
  buffer?: number;
  /** With `variable`: the share of upward speed kept when the press ends early (0.3 short hop … 0.8 barely cut). Absent: 0.45. */
  cut?: number;
}

/** Moves left and right. */
/**
 * @example
 * {"type":"walker","speed":320,"control":"buttons","leftTag":"leftButton","rightTag":"rightButton","ease":0}
 */
export interface WalkerBehavior {
  type: 'walker';
  speed: number;
  /** halves: hold the left or right half of the screen. buttons: hold objects of the two groups. auto: always moves right. */
  control: 'halves' | 'buttons' | 'auto';
  leftTag: string;
  rightTag: string;
  /** Seconds to reach full speed and to stop; 0 or absent is instant. Used when `accel`/`decel` are absent. */
  ease?: number;
  /** Seconds from standing to full speed (overrides `ease` for starting). */
  accel?: number;
  /** Seconds from full speed to a stop when no direction is held (overrides `ease` for stopping). */
  decel?: number;
  /** Seconds to swing from full speed one way to full speed the other (a quick turnaround feels responsive). Absent: accel + decel. */
  turn?: number;
  /** Air control: the share of the ground acceleration available while airborne, 0 (none) to 1 (as on the ground). Absent: 1. */
  air?: number;
}

/** Moves toward wherever the player's finger is. */
export interface FollowFingerBehavior {
  type: 'followFinger';
  speed: number;
  axis: 'both' | 'x' | 'y';
}

/** Moves at a steady speed, like a bullet, a falling item or scrolling scenery. */
/**
 * @example
 * {"type":"mover","vx":0,"vy":400,"speedVariable":"","atEdge":"remove"}
 */
export interface MoverBehavior {
  type: 'mover';
  /** Pixels per second; negative is left or up. */
  vx: number;
  vy: number;
  /** Name of a variable to multiply the speed by, or empty. Lets a whole game speed up together. */
  speedVariable: string;
  /** What happens when it has left the screen. */
  atEdge: 'nothing' | 'remove' | 'wrap';
  /** Optional explicit continuous AABB collision/hit policy. */
  sweep?: SweepSettings;
}

/** Moves back and forth from where it was placed to `distance` further along its axis (right or down) and back; it does not go to the other side. */
export interface PatrolBehavior {
  type: 'patrol';
  axis: 'x' | 'y';
  distance: number;
  speed: number;
}

/** Moves toward the nearest object of a group. */
/**
 * @example
 * {"type":"chase","targetTag":"player","speed":150,"spread":40}
 */
export interface ChaseBehavior {
  type: 'chase';
  /**
   * Kept this far from the others of its kind (same groups) that chase too (gap 11), centre to centre, so they do not
   * stack on one point; 0 or absent: no. Right for a few allies hunting the same foes (clones, pets): it keeps them
   * apart from each other only, so they still reach their targets. Objects wider than `spread` may still overlap.
   */
  spread?: number;
  /**
   * Room kept from every other chaser with `space` (of any group: enemies and allies alike), edge to edge, in px
   * (milestone 2, B2): size-aware and smooth, for a crowd of enemies. Not for allies that chase enemies with `space`:
   * they would keep their distance from the very foes they hunt. 0 or absent: no.
   */
  space?: number;
  /** Stops this far from its target, edge to edge, in px (and backs off a little if closer): a shooter keeping its distance. 0 or absent: goes all the way. */
  stopAt?: number;
  targetTag: string;
  speed: number;
  /** Follows in both directions, or only sideways, or only up and down (like the other bat in a tennis game). */
  axis?: 'both' | 'x' | 'y';
  /** Only notices the target within this distance, in pixels; 0 or absent is any distance. */
  range?: number;
  /** Runs away from the target instead of toward it. */
  away?: boolean;
  /** Finds a way around the objects of this group (walls) instead of heading straight at the target; empty for straight. */
  avoidTag?: string;
  /**
   * Size-aware navigation (milestone 2, B2), with `avoidTag`: only ways its own width and height fit through, shared
   * by every chaser of its size, straightened where safe, and it never steers its box into a wall. Big enemies go
   * round by wide passages, small ones take the narrow. A door opened or closed is seen within a step. Off or absent:
   * the old path finding (a grid of cells its own size).
   * @example {"type":"chase","targetTag":"player","speed":120,"avoidTag":"wall","fit":true}
   */
  fit?: boolean;
  /**
   * With `fit`, when no way its size fits leads to the target: "closest" (default) goes to the reachable place nearest
   * the target and waits there; "wait" stays where it is. Either way it never presses into a wall, and it moves on as
   * soon as a way opens. The lab says why (`nav.reason`).
   */
  ifNoWay?: 'closest' | 'wait';
  /**
   * Only notices the target while it can see it: nothing of the wall group
   * (`avoidTag`, or else the group its body cannot pass through) lies on the
   * straight line between them. Out of sight, it goes to where it last saw the
   * target, looks there for two seconds, and gives up.
   */
  sight?: boolean;
}

/** Moves in any direction under the player's control, for games seen from above. With a body, walls stop it. */
/**
 * @example
 * {"type":"steer","speed":320,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":true}
 */
export interface SteerBehavior {
  type: 'steer';
  speed: number;
  /**
   * stick: a finger dragged anywhere steers, with a joystick drawn on screen where it lands (nothing else to add).
   * buttons: holding objects of the four groups. swipe: a swipe sets the way, and it keeps going that way.
   * tilt: tilting the phone (item 6), more for a steeper tilt.
   * With every control, the arrow keys steer too (a test play holds ArrowLeft, ArrowUp...).
   */
  control: 'stick' | 'buttons' | 'swipe' | 'tilt';
  upTag: string;
  downTag: string;
  leftTag: string;
  rightTag: string;
  /** Turns the object to point the way it is going. */
  face: boolean;
  /** A dodge roll: a quick dash the way it is going, during which nothing can hurt it. On a button of `rollTag`, or Shift or X. */
  roll?: boolean;
  rollTag?: string;
  /**
   * Seconds to get up to speed and to stop (2026-12-01): a smooth start and stop instead of jumping to full speed at
   * once. Left out or 0: at once (games made before). New ones: 0.08.
   */
  ease?: number;
}

/**
 * A platform hero's special moves, on top of walking and jumping.
 * wallJump: pressed against a wall in the air it slides down slowly, and a jump kicks it off the wall.
 * dash: a quick burst the way it faces, on a button of `dashTag` (or Shift or X).
 * climbTag: climbs objects of this group (ladders, vines) with up and down (the jump button and `poundTag`'s button, or the arrows).
 * pound: in the air, a button of `poundTag` (or the down arrow) drives it straight down hard; the landing shakes the ground.
 */
/**
 * @example
 * {"type":"moves","wallJump":true,"dash":true,"dashTag":"dashButton","climbTag":"ladder","pound":false,"poundTag":""}
 */
export interface MovesBehavior {
  type: 'moves';
  /** On the ground, holding down (the down button or arrow) it crouches: lower, slower, and under low gaps. */
  crouch?: boolean;
  wallJump: boolean;
  dash: boolean;
  dashTag: string;
  climbTag: string;
  pound: boolean;
  poundTag: string;
}

/** One key of an animation: at `t` seconds, the offset from where the object is (pixels), its turn (degrees), size (1 is its own) and opacity (0 to 1). */
export interface AnimKey {
  t: number;
  x: number;
  y: number;
  angle: number;
  scale: number;
  opacity: number;
}

/**
 * An animation made of keys on a timeline: between one key and the next the
 * object moves, turns, grows and fades smoothly. loop: starts over; bounce:
 * plays forward and back; once: stops on the last key. It adds to wherever
 * the object is, so it can walk and bob at once. Not for objects with real physics.
 */
export interface AnimateBehavior {
  type: 'animate';
  keys: AnimKey[];
  /** The point it turns and grows about, as shares of its box (0.5, 0.5 is its middle; 0.5, 0 the middle of its top, like a shoulder). For cut-out characters. */
  pivot?: { x: number; y: number };
  repeat: 'loop' | 'bounce' | 'once';
  ease: 'linear' | 'smooth';
}

/** Turns toward the nearest object of a group as it flies, like a homing missile, keeping its speed. Picture pointing up. */
/**
 * @example
 * {"type":"homing","targetTag":"enemy","turn":180}
 */
export interface HomingBehavior {
  type: 'homing';
  targetTag: string;
  /** How fast it can turn, in degrees per second. */
  turn: number;
}

/** Travels from one marker object to the next: every object of a group, in the order of their names. */
/**
 * @example
 * {"type":"route","tag":"waypoint","speed":200,"end":"loop"}
 */
export interface RouteBehavior {
  type: 'route';
  tag: string;
  speed: number;
  /** At the last marker: start again from the first, go back the way it came, or stay there. */
  end: 'loop' | 'back' | 'stop';
  /**
   * Where a walker begins: at the first marker (the default), or `nearest`: on the stretch of road nearest to where
   * it is, heading for the marker after it (a monster made in the middle of the road, such as a boss's child, walks
   * on instead of going back to the start). Only when it starts; a route changed later keeps its progress.
   */
  start?: 'first' | 'nearest';
}

/** Spins around its center. Looks only; the collision box does not turn. */
export interface RotateBehavior {
  type: 'rotate';
  /** Degrees per second. */
  speed: number;
}

/** Can be dragged around with a finger. */
export interface DraggableBehavior {
  type: 'draggable';
}

/** Disappears on its own after a while. */
export interface LifetimeBehavior {
  type: 'lifetime';
  seconds: number;
}

/**
 * Creates prefabs at random intervals. A new object's left edge is at the
 * spawner's x and its bottom edge at the spawner's y, each shifted by a
 * random amount up to `spreadX` and `spreadY`.
 */
/** A spawner may also follow the spawning rules (milestone 2, B1, see SpawnRules): where its objects may appear and how many at once. */
export interface SpawnerBehavior {
  type: 'spawner';
  /** Ids of prefabs to pick from at random. */
  prefabs: string[];
  minInterval: number;
  maxInterval: number;
  spreadX: number;
  spreadY: number;
  /**
   * If above zero, a new object is created each time the camera has travelled
   * this many pixels, instead of on a timer. With the spawner fixed to the
   * screen, this fills a world endlessly as the player moves through it.
   */
  everyDistance: number;
  /** At most this many alive (and shown) at once of `countTags` (default: the prefab's groups), counting what other spawners and spawns made earlier in the same frame; more are not made (B1). */
  maxAlive?: number;
  countTags?: string[];
  /** At least `minDistance` px (edge to edge) from every object of the group `awayFrom` (the player). */
  awayFrom?: string;
  minDistance?: number;
  /** At least this far (edge to edge, px) from every object sharing a group with the prefab. */
  apart?: number;
  /** At most `maxNearby` of its own kind with their middles within `nearbyRadius` px (300) of its middle. */
  maxNearby?: number;
  nearbyRadius?: number;
  /** Never overlapping any object of this group (walls, water), even with ifNoRoom "anyway". */
  clearOf?: string;
  /** Places tried before giving up (1–50, default 12). */
  tries?: number;
  /** When no place passes: "skip" (default: nothing is made, and the lab says why) or "anyway" (the try breaking the fewest of minDistance/apart/maxNearby; never past maxAlive, never inside clearOf). */
  ifNoRoom?: 'skip' | 'anyway';
  /** Each try moves the place up to this many px from where it would be. */
  scatter?: number;
}

/** The camera keeps this object in the middle of the screen, within the scene's world. */
export interface CameraBehavior {
  type: 'camera';
  /** up: the view only ever climbs, so falling behind it means falling out of the game. right: likewise, sideways. */
  lock: 'free' | 'up' | 'right';
  /** 0 or absent keeps the object dead centre; up to 1 lets the view trail behind and catch up softly. */
  smooth?: number;
  /**
   * Rooms: the view stays inside the object of this group that the followed
   * object is in (usually hidden boxes, one per room), and moves on to the
   * next room when it goes there. Empty or absent: the whole world.
   */
  roomTag?: string;
  /**
   * A box around the middle of the view, this many pixels each way, in which the followed thing moves without the
   * camera moving: small steps and hops do not shake the view (flagship Phase F).
   */
  deadZone?: number;
  /** How far the view looks ahead of the way it is going, in pixels, gliding there as it turns. */
  lookAhead?: number;
  /** A platformer camera: up and down it follows only when the thing stands on something (or leaves the dead zone). */
  settle?: boolean;
}

/** Grows and shrinks gently, to draw the eye to a button or a prize. */
export interface PulseBehavior {
  type: 'pulse';
  /** How much bigger it gets: 0.2 is a fifth larger. */
  amount: number;
  seconds: number;
}

/** Starts moving the moment it appears, like a ball being served. Works with a body. */
export interface LaunchBehavior {
  type: 'launch';
  vx: number;
  vy: number;
  /** fixed: the speeds above. tap: toward where the screen was last touched. group: toward the nearest object of `targetTag`. */
  toward?: 'fixed' | 'tap' | 'group';
  targetTag?: string;
  /** Speed used when aiming at a touch or a group. */
  speed?: number;
  /** Turns the object to point the way it is going, like an arrow. */
  face?: boolean;
}

/** Leaves a fading trail of dots behind it, like rocket smoke. Looks only. */
export interface TrailBehavior {
  type: 'trail';
  color: string;
  /** Diameter of each dot. */
  size: number;
  /** Dots per second. */
  rate: number;
}

/** Sways smoothly from side to side (or up and down) on top of any other movement. */
export interface WaveBehavior {
  type: 'wave';
  axis: 'x' | 'y';
  /** How far it sways to each side. */
  distance: number;
  /** Time for one full sway. */
  seconds: number;
}

/** Stays stuck to the nearest object of a group, at a fixed offset: a health bar, a hat, a weapon. */
/**
 * @example
 * {"type":"attach","targetTag":"player","offsetX":0,"offsetY":-40}
 */
export interface AttachBehavior {
  type: 'attach';
  targetTag: string;
  offsetX: number;
  offsetY: number;
  /**
   * A bone (flagship Phase C): it also turns with the object it is attached to, keeping its place on it as that
   * turns, so parts nest (shoulder → upper arm → forearm), each one's own turn (its animation) on top.
   */
  followAngle?: boolean;
}

/**
 * A sign beside the player showing the way to the nearest object of a group (a goal off the screen). Hidden while that
 * object is within `hideWithin`, or when there is none.
 * @example
 * {"type":"signpost","fromTag":"player","toTag":"totem","distance":230,"hideWithin":520}
 */
export interface SignpostBehavior {
  type: 'signpost';
  fromTag: string;
  toTag: string;
  /** How far from the `fromTag` object it stays, in the direction of the goal. */
  distance: number;
  /** Hidden while the goal is at most this far away. */
  hideWithin: number;
  /** Turns towards the goal (for an arrow picture that looks right). */
  turn?: boolean;
}

/** Fades in and out. */
export interface BlinkBehavior {
  type: 'blink';
  /** Time for one fade out and back. */
  seconds: number;
}

/** The object's picture repeats to fill it and slides steadily, for moving ground or sky. Needs an image. */
export interface ScrollImageBehavior {
  type: 'scrollImage';
  vx: number;
  vy: number;
}

// ── Rules ──────────────────────────────────────────────────────────────────

/** A rule and every sub-rule in it, at every depth: the rule first, then each sub-rule followed by its own. */
export const ruleTree = (rule: Rule | SubRule): (Rule | SubRule)[] => [rule, ...(rule.sub ?? []).flatMap(ruleTree)];

/** Every action a rule can do, whether its conditions hold or not, its sub-rules' too. */
export const ruleActions = (rule: Rule | SubRule): Action[] =>
  ruleTree(rule).flatMap((r) => (r.otherwise ? [...r.then, ...r.otherwise] : r.then));

/** Every condition of a rule and of its sub-rules. */
export const ruleConditions = (rule: Rule | SubRule): Condition[] =>
  ruleTree(rule).flatMap((r) => [r.condition, ...(r.also ?? [])].filter((c): c is Condition => c !== null && c !== undefined));

/**
 * The rule with each list of actions (`then`, `otherwise`) of it and of its sub-rules, at every depth, changed
 * by `change`; an `otherwise` that was there stays there.
 */
export function mapRuleActions<R extends Rule | SubRule>(rule: R, change: (actions: Action[]) => Action[]): R {
  return {
    ...rule,
    then: change(rule.then),
    ...(rule.otherwise ? { otherwise: change(rule.otherwise) } : {}),
    ...(rule.sub ? { sub: rule.sub.map((s) => mapRuleActions(s, change)) } : {}),
  };
}

/**
 * A rule inside another (item 2 of the 2026-11-27 roadmap): it has no trigger of its own. It is looked at only
 * when its parent's trigger happened and the parent's conditions held, right after the parent's actions, about
 * the same objects ("first" and "second" are the parent's).
 */
export interface SubRule {
  id: string;
  condition: Condition | null;
  /** Further conditions; the sub-rule runs only if every one holds. */
  also?: Condition[];
  then: Action[];
  /** Done instead of `then` when a condition did not hold. */
  otherwise?: Action[];
  /** Sub-rules of this one, in order. */
  sub?: SubRule[];
}

/** "When `when` happens (and `condition` holds), do every action in `then`." */
export interface Rule {
  id: string;
  when: Trigger;
  condition: Condition | null;
  /** Further conditions; the rule runs only if every one holds. */
  also?: Condition[];
  then: Action[];
  /** Done instead of `then` when the trigger happened but a condition did not hold. */
  otherwise?: Action[];
  /** Sub-rules, in order: looked at after `then`, only when the conditions held (not with `otherwise`). */
  sub?: SubRule[];
  /** Editor only (gap 4 of Night Survivors): the group (folder) the rule is shown in, such as "Weapons". */
  group?: string;
  /** Editor only (gap 4): a note on what the rule is for, shown with it. */
  note?: string;
}

/** How a number is compared with a value: at least, at most, equal, not equal, more, less. */
export type Comparison = '>=' | '<=' | '==' | '!=' | '>' | '<';

/** A test on one of an object's own values, e.g. "open is 1". A value the object does not have counts as 0. */
export interface ValueCheck {
  name: string;
  op: Comparison;
  /**
   * A number, or a game value or formula of game values worked out when the group is looked at ({"variable":"c"}:
   * "the lock whose cell is c"). Not the object's own values: those are what is tested.
   */
  value: Amount;
}

/**
 * One object by id, or the objects of a group. A group can be narrowed to the
 * members that pass a test on their own values, and to one member picked at random.
 */
export type Ref =
  | { by: 'id'; id: string }
  | { by: 'tag'; tag: string; where?: ValueCheck; spot?: Spot; pick?: 'random' }
  /** In the rules of a custom behavior only: the object that has the behavior, whose turn it is ("this object"). */
  | { by: 'self' };

/**
 * A test on where an object is: still (or no longer) where the scene placed
 * it, or overlapping (or not) some object of the group `tag`.
 */
export interface Spot {
  is: 'home' | 'away' | 'on' | 'off';
  tag?: string;
}

export type Trigger =
  /** Fires once, the moment the scene starts. */
  | { type: 'start' }
  /**
   * Fires each time the player taps the screen, anywhere but on a button: an object that some `tapObject` rule of the
   * scene names, on the screen or in the world (a tap on a map pad that has its own tapObject rule does not fire this),
   * a joystick, or a usable thing in the bag. A panel's own background is not a button unless a tapObject rule names it.
   */
  | { type: 'tap' }
  /**
   * Fires each time the player taps an object of `target`, like a button. That object is "first". With `key` (a KeyboardEvent code such as "KeyP" or "Escape"), pressing that
   * key does the same, so an on-screen button also works from a keyboard: "ArrowUp"/"ArrowDown"/"ArrowLeft"/"ArrowRight" (or
   * WASD) on a grid game's arrow buttons move by keyboard too. (`padButton` is a gamepad's; keyboard arrows go through here.)
   * One tap goes to one object per rule (the top one), but to every rule whose target is under the finger; except that
   * an object over the game that a tapObject rule names (`fixed`, or part of a `screen` that is open) takes the tap from
   * everything of the world under it (a build card over a map pad does not also tap the pad). A button's text or icon
   * with the button's tag is safe: still one tap per rule.
   */
  | { type: 'tapObject'; target: Ref; key?: string; assist?: number }
  /** Fires when the player uses an object with the `interactable` behavior (its key, its prompt, or a tap on it). */
  | { type: 'interact'; target: Ref }
  /**
   * Fires once when an object of `a` starts touching an object of `b`. With
   * `from`, only a touch from that side counts: "above" is `a` coming down
   * onto `b`'s top (jumping on an enemy); "side" is any other touch.
   */
  /**
   * @example
   * {"type":"touch","a":{"by":"tag","tag":"player"},"b":{"by":"tag","tag":"coin"}}
   */
  | { type: 'touch'; a: Ref; b: Ref; from?: 'above' | 'side'; phase?: 'enter' | 'stay' | 'exit'; every?: number }
  /** Fires again and again, every `seconds`. An Amount, worked out again each time: a cooldown that upgrades make shorter. */
  | { type: 'every'; seconds: Amount }
  /** Fires once, `seconds` after the scene starts. */
  | { type: 'after'; seconds: number }
  /** Fires when an object that was on screen has completely left it. */
  | { type: 'offscreen'; target: Ref }
  /** Fires at the moment the comparison becomes true. */
  | { type: 'textEquals'; name: string; text: string }
  /** Fires at the moment one of the game's number values comes to pass the test, such as the score reaching 10. */
  | { type: 'variable'; name: string; op: Comparison; value: number }
  /** Fires when a finger slides across the screen in a direction. */
  | { type: 'swipe'; direction: 'left' | 'right' | 'up' | 'down' }
  /** Fires on every frame while the screen is being touched. */
  | { type: 'holding' }
  /** Fires at the moment the last object of a group is gone. */
  | { type: 'noneLeft'; target: Ref }
  /** Fires when an object's health has been brought to zero. That object is "first". */
  | { type: 'dead'; target: Ref }
  /** Fires when the player has finished watching a rewarded ad. */
  | { type: 'reward' }
  /** Fires when an object with a body comes down onto something. It is "first"; what it landed on, if that was an object, is "second". */
  | { type: 'land'; target: Ref }
  /** Fires for an object when one of its own values comes to pass the test. That object is "first". */
  | { type: 'value'; target: Ref; name: string; op: Comparison; value: number }
  /**
   * Fires when `length` or more objects of a group stand side by side in a
   * straight line with the same value of `name` (other than 0), once for each
   * object in the line; that object is "first". With an empty `name`, being
   * side by side is enough.
   */
  /**
   * @example
   * {"type":"line","target":{"by":"tag","tag":"gem"},"name":"kind","length":3,"diagonal":false}
   */
  | { type: 'line'; target: Ref; name: string; length: number; diagonal: boolean }
  /**
   * Fires once when an object of `a` comes within `distance` of an object of
   * `b`, centre to centre; with `leave`, when it goes farther away than that
   * instead. `a`'s object is "first", `b`'s "second".
   */
  /**
   * @example
   * {"type":"near","a":{"by":"tag","tag":"enemy"},"b":{"by":"tag","tag":"player"},"distance":250}
   */
  | { type: 'near'; a: Ref; b: Ref; distance: number; leave?: boolean }
  /** Every `seconds`, for each object of a group on its own clock, counted from when that object appeared. That object is "first". */
  | { type: 'eachEvery'; target: Ref; seconds: Amount }
  /**
   * Fires when an object with physics crashes into another at `speed` pixels
   * per second or more, measured head-on. A gentle touch, or resting on it,
   * does not count. `a`'s object is "first", `b`'s "second".
   */
  /**
   * @example
   * {"type":"hit","a":{"by":"tag","tag":"enemy"},"b":{"by":"tag","tag":"ground"},"speed":600}
   */
  | { type: 'hit'; a: Ref; b: Ref; speed: number }
  /**
   * Fires when a rule of the scene sends this message (action `send`), a
   * moment after it was sent. "first" and "second" are those of the rule that
   * sent it. Lets one set of actions be written once and used from many rules.
   */
  | { type: 'message'; name: string }
  /** Fires when an object is let go from a sling with some speed. That object is "first". */
  | { type: 'thrown'; target: Ref }
  /** Fires when a joint of an object snaps under too much pull, or is cut. The object with the joint is "first", what it was joined to "second". */
  | { type: 'snap'; target: Ref }
  /** Fires when an object with real physics that was moving has come to a stop. That object is "first". */
  | { type: 'rest'; target: Ref }
  /** Fires when the player taps a thing they carry in a bag, to use it. The bag is "first". */
  | { type: 'useItem'; item: string }
  /**
   * Fires when the player drags a thing out of the bag and lets go of it over
   * an object of `target`, like a key onto a door. That object is "first".
   * Let go anywhere else, the thing flies back into the bag.
   */
  | { type: 'useItemOn'; item: string; target: Ref }
  | MoreTriggers[keyof MoreTriggers];

/**
 * A test that decides whether a rule runs: one of the game's values (`name` `op` `value`), one of an object's own values (with `of`), whether an object is touching a group (`touching`), or a yes/no question of the game's own (`check`, a rule with the trigger `asked`).
 * @example A game value
 * {"name":"lives","op":">","value":0}
 * @example An object's own value (here: the object the trigger was about)
 * {"name":"open","op":"==","value":1,"of":"first"}
 * @example Touching a group right now
 * {"name":"","op":"==","value":1,"of":{"by":"tag","tag":"player"},"touching":"enemy"}
 * @example Not touching (answer false)
 * {"name":"","op":"==","value":1,"of":{"by":"tag","tag":"player"},"touching":"ground","answer":false}
 * @example A question (a rule "asked" with that name answers it)
 * {"name":"","op":"==","value":1,"check":"alive"}
 */
export interface Condition {
  /** The value tested: one of the game's values, or with `of` one of the object's own values. Unused ("") with `check` or `touching`. */
  name: string;
  op: Comparison;
  /** A number, another variable, or a random number rolled each time. */
  value: Amount;
  /** Whose value `name` is. Absent: `name` is one of the game's variables. */
  of?: Target;
  /**
   * Asks a yes/no question the user made: a rule "when asked «check»" in the scene, whose own conditions are the
   * answer (Phase 4). `name`, `op` and `value` are then not used. Its inputs are a1–a3.
   */
  check?: string;
  /** The answer that lets the rule run: yes (the default) or no. With `touching`: touching (yes) or not (no). */
  answer?: boolean;
  /**
   * Whether `of` (one object, or any of a group) is touching (overlapping) an object of this group right now
   * (gap 8 of Night Survivors): "while an enemy touches the player". `name`, `op` and `value` are then not used.
   */
  touching?: string;
  /** The numbers given to the question's inputs (in1–in3 of its rule `asked`), with `check`. */
  a1?: Amount;
  a2?: Amount;
  a3?: Amount;
}

/**
 * Which object an action applies to. "first" and "second" are the objects
 * the trigger was about: the two that touched, or the one that was tapped or
 * left the screen (first).
 */
export type Target = 'first' | 'second' | Ref;

/** A fixed number, the current value of a variable, or a whole number picked at random between two limits. */
/** A number, a variable's value, a random whole number in a range, or how many objects of a group there are right now. */
export type Amount =
  /**
   * A fixed number.
   * @example
   * 5
   */
  | number
  /**
   * The value one of the game's number values has now.
   * @example
   * {"variable":"score"}
   */
  | { variable: string }
  /**
   * A whole number picked at random between the two limits (both may come), each time it is used.
   * @example
   * {"random":[1,6]}
   */
  | { random: [number, number] }
  /**
   * How many objects of a group there are right now; with `where`, only those whose own value passes the test.
   * @example
   * {"count":"enemy"}
   */
  | { count: string; where?: ValueCheck }
  /** One of an object's own values. */
  /**
   * @example
   * {"value":"open","of":"first"}
   */
  | { value: string; of: Target }
  /** How far the phone is tilted (item 6), from -1 to 1: to the left and right (x), or toward and away (y). */
  /**
   * @example
   * {"sensor":"tiltX"}
   */
  | { sensor: 'tiltX' | 'tiltY' }
  /**
   * Event pointer number; x/y in world units, screenX/Y in design-screen units, duration in seconds.
   * @example
   * {"pointer":"x"}
   */
  | { pointer: PointerField }
  /**
   * Numeric contact data in a sweep callback; no current hit gives0.
   * @example
   * {"hit":"fraction"}
   */
  | { hit: HitField }
  /** Worked out from values, e.g. "(6 + 3 * up.wand) * might": the names of the game's values, `first.`/`second.`/`self.` values of the rule's objects, numbers, + - * / %, comparisons (1 or 0) and functions such as min, max, round and random (src/runtime/formula.ts). */
  /**
   * @example
   * {"formula":"score * 2 + lives"}
   */
  | { formula: string };

/** Where something is created: on an object, or where the screen was last touched. */
/** `offscreen`: a random spot just outside what the camera sees, all around it (gap 10 of Night Survivors). */
/**
 * Where a new enemy may appear (the `spawn` action and the `spawner` behavior, milestone 2, B1). Every field is
 * optional; without any of them, spawning is exactly as before.
 */
export interface SpawnRules {
  /** At most this many alive (and shown) at once of `countTags` (default: the prefab's own groups), counting what other spawners and spawns made earlier in the same frame; more are not made ("full"). */
  maxAlive?: number;
  countTags?: string[];
  /** At least this far (edge to edge, px) from every object of the group `awayFrom` (the player). */
  awayFrom?: string;
  minDistance?: number;
  /** At least this far (edge to edge, px) from every object sharing a group with the prefab (its own kind). */
  apart?: number;
  /** At most `maxNearby` of its own kind with their middles within `nearbyRadius` px of its middle. */
  maxNearby?: number;
  nearbyRadius?: number;
  /** Never overlapping any object of this group (walls, water), even with ifNoRoom "anyway". */
  clearOf?: string;
  /** Places tried before giving up (1–50, default 12). */
  tries?: number;
  /** When no place passes: "skip" (default: nothing is made, and the lab says why) or "anyway" (the best place found). */
  ifNoRoom?: 'skip' | 'anyway';
  /** Each try moves the place up to this many px from where it would be (spawning on an object or a tap). */
  scatter?: number;
}

/**
 * Where a spawn puts a new object: on objects (a Target), where the screen was last touched, just outside the view,
 * or (milestone 2, B1) a random place inside what the camera sees now ("inView") or anywhere in the scene ("inScene"),
 * `margin` px in from the edges.
 */
export type Place = Target | 'tap' | 'offscreen' | 'inView' | 'inScene';

export type Action =
  /** Changes one of the game's number values: set, add, subtract, multiply or divide; "max" keeps the larger of the old value and the amount (a best score). Dividing by zero changes nothing. */
  | { type: 'setVariable'; name: string; op: 'set' | 'add' | 'subtract' | 'max' | 'multiply' | 'divide'; amount: Amount }
  /** Paints a shape or text in another colour, or tints a picture. */
  | { type: 'setColor'; target: Target; color: string }
  /** Shows another picture: the id of an image asset. Any animation stops. */
  | { type: 'setImage'; target: Target; asset: string }
  /**
   * Sets a text value to a text, kept as written: {names} in it are NOT filled in here. To show values, put {name}
   * in the text object itself (a visual text "{mins}:{tens}{ones}" shows the three numbers as they are now).
   */
  | { type: 'setTextVariable'; name: string; text: string }
  /**
   * Changes what a text object says; {name} in it shows a value.
   * @example
   * {"type":"setText","target":{"by":"id","id":"scoreText"},"text":"Best {best}"}
   */
  | { type: 'setText'; target: Target; text: string }
  /** Changes an object's size, and so the room it takes up, keeping its middle where it is. */
  | { type: 'resize'; target: Target; width: Amount; height: Amount }
  /** Turns an object to an angle, or by an angle, in degrees clockwise. */
  | { type: 'turn'; target: Target; op: 'set' | 'add'; degrees: Amount }
  /** 1 is solid, 0 invisible (but still there). */
  | { type: 'setOpacity'; target: Target; opacity: Amount }
  /** The object glows in a colour for a moment and fades back, as when it is hit. */
  | { type: 'flash'; target: Target; color: string; seconds: number }
  /** Draws an object in front of, or behind, everything else in its layer. */
  | { type: 'layer'; target: Target; to: 'front' | 'back' }
  /** Starts a sound asset looping as music in place of the scene's own; an empty `music` stops the music. */
  /** `fade`: seconds the old music fades out while this fades in (a game with meta.audio: 0.8 when left out). */
  | { type: 'playMusic'; music: string; fade?: number }
  /**
   * How intense the music is, 0 to 100 (2026-12-04): a built-in piece keeps its bass and chords always, brings its
   * drums in from 34 and its tune from 67; music of one's own is filtered softer when low. 100 (the default) is the
   * whole piece. Changes over `seconds`.
   */
  | { type: 'musicIntensity'; level: Amount; seconds?: number }
  /** Zooms the camera smoothly: 2 shows everything twice as big, 0.5 shows twice as much of the world. */
  | { type: 'zoom'; amount: number; seconds: number }
  /** Puts every variable that is not saved back to its starting value. */
  | { type: 'resetVariables' }
  /**
   * Removes objects from the game for good: a coin picked up, a shot that hit.
   * @example
   * {"type":"destroy","target":"second"}
   */
  | { type: 'destroy'; target: Target }
  /** Creates a prefab at the position of another object: its centre on that object's centre (a prefab 88 wide made at an object 100 wide at x 2200 gets x 2206). */
  /** With `ahead`, it appears just in front of the object, on the side it faces, and faces the same way: a sword's swing, a shot. */
  | {
      type: 'spawn'; prefab: string; at: Place; ahead?: boolean; count?: Amount; limit?: number;
      /** With "inView" or "inScene": how far in from the edges (px). */
      margin?: number;
      /** At most this many alive (and shown) at once of `countTags` (default: the prefab's groups), counting what other spawners and spawns made earlier in the same frame; more are not made (B1). */
      maxAlive?: number;
      countTags?: string[];
      /** At least `minDistance` px (edge to edge) from every object of the group `awayFrom` (the player). */
      awayFrom?: string;
      minDistance?: number;
      /** At least this far (edge to edge, px) from every object sharing a group with the prefab. */
      apart?: number;
      /** At most `maxNearby` of its own kind with their middles within `nearbyRadius` px (300) of its middle. */
      maxNearby?: number;
      nearbyRadius?: number;
      /** Never overlapping any object of this group (walls, water), even with ifNoRoom "anyway". */
      clearOf?: string;
      /** Places tried before giving up (1–50, default 12). */
      tries?: number;
      /** When no place passes: "skip" (default: nothing is made, and the lab says why) or "anyway" (the try breaking the fewest of minDistance/apart/maxNearby; never past maxAlive, never inside clearOf). */
      ifNoRoom?: 'skip' | 'anyway';
      /** Each try moves the place up to this many px from where it would be. */
      scatter?: number;
    }
  /** Shows objects that were hidden; they touch things again. */
  | { type: 'show'; target: Target }
  /** Hides objects: not drawn, and touches nothing until it is shown; its values, timers and group stay (rules still read and set them). */
  | { type: 'hide'; target: Target }
  /** Puts an object at a point at once: top-left (text anchor) coordinates. Default runtime space uses world units or current HUD/view units for fixed objects; space:"design" maps a fixed endpoint through its responsive anchor/third-shift. Runtime repositioning persists on resize; scene restart restores declarations. */
  | { type: 'moveTo'; target: Target; x: Amount; y: Amount; space?: 'runtime' | 'design' }
  /** Moves an object by a distance from where it is now. */
  | { type: 'moveBy'; target: Target; dx: Amount; dy: Amount }
  /** Moves an object to a random place on the screen. */
  | { type: 'moveRandom'; target: Target }
  /**
   * Pauses this rule: the actions after it run `seconds` later. `first` and `second` still mean the same objects then (in an `eachEvery` rule, the same one of the group); if one was destroyed meanwhile, the actions on it do nothing.
   * Only the actions after it in the same list wait: the rule's sub-rules, and the rules after it, run at once.
   */
  | { type: 'wait'; seconds: Amount }
  /** Gives a push: sets the speed of an object with a body, in pixels per second. */
  | { type: 'push'; target: Target; vx: Amount; vy: Amount }
  /** Adds to an object's speed (where "push" replaces it), in pixels per second: a kick, a gust, a shove. */
  | { type: 'kick'; target: Target; vx: Amount; vy: Amount }
  /** Sets how fast an object with real physics turns, in degrees per second; negative turns the other way. */
  | { type: 'spin'; target: Target; speed: Amount }
  /** Cuts every joint of an object, as if the rope were cut or the bolt came out. */
  | { type: 'cut'; target: Target }
  /** Makes an object with real physics fall and tumble (moving) or hold firm where it is (still): a bridge giving way, a crate frozen in place. */
  | { type: 'setPhysics'; target: Target; kind: 'moving' | 'still' }
  /** Throws every object with physics within `radius` of a place away from it, harder the closer it is, like a bomb. */
  | { type: 'blast'; at: Target; strength: number; radius: number }
  /** Makes objects with the jumper behavior jump now, at their jump speed, whether on the ground or not. */
  | { type: 'jump'; target: Target }
  /**
   * With `arriveAt`, a door into a room: in the new scene, the objects of group
   * `bring` (the player, "بازیکن", if empty) are put at the first object of
   * group `arriveAt`, standing on its bottom edge.
   */
  | { type: 'goToScene'; scene: string; arriveAt?: string; bring?: string }
  /** Goes to the scene after this one in the game's list of scenes; after the last, to the first. */
  | { type: 'nextScene' }
  /** Sends a message to the rules of the scene that wait for it (trigger `message`). */
  | { type: 'send'; name: string }
  /** Starts this scene again from the beginning. The game's values keep what they have (resetVariables puts them back). */
  | { type: 'restartScene' }
  /** `sound` is one of the built-in SOUND_NAMES or the id of a sound asset. */
  /**
   * `pitch`: semitones up (+) or down (−), -24 to 24, also a formula (a kill sound rising with the combo).
   * `vary`: 0–100, how much each play differs a little in pitch and loudness (default: the game's audio.vary).
   * `channel`: "effects" (default) or "ui" (buttons, menus: their own volume). `duck`: the music dips under it.
   */
  | { type: 'playSound'; sound: string; volume?: number; pitch?: Amount; vary?: number; channel?: 'effects' | 'ui'; duck?: boolean }
  /** A puff of small pieces flying out from an object and fading. */
  | { type: 'burst'; target: Target; color: string; count: Amount }
  /** Shakes the whole screen for a moment. */
  /** `axis`: 'side' shakes only left and right (a hit from the side), 'up' only up and down (a heavy landing); absent for every way. */
  | { type: 'shake'; strength: number; axis?: 'both' | 'side' | 'up' }
  /**
   * Fires copies of a prefab from an object. single: one, toward `direction` (degrees: -90 up, 90 down, 0 right).
   * spread: `count` fanned over `spread` degrees. ring: `count` all the way round. aimed: like spread, but at the
   * nearest object of `aimTag`. The prefab's picture should point up; it is turned to fly the way it goes.
   * Aimed only, for towers: `range` (pixels between centres) fires only at an object that near, and not at all when
   * none is; `aimAt` "first" picks, of those, the one farthest along its `route` (nearest the end of the road),
   * "last" the one least far, "nearest" (default) the nearest.
   * @example
   * {"type":"shoot","from":{"by":"id","id":"tower"},"prefab":"arrow","pattern":"aimed","count":1,"direction":0,"spread":10,"speed":600,"aimTag":"foe","range":220,"aimAt":"first"}
   */
  /**
   * @example
   * {"type":"shoot","from":{"by":"id","id":"player"},"prefab":"bullet","pattern":"spread","count":3,"direction":-90,"spread":40,"speed":700,"aimTag":""}
   */
  | { type: 'shoot'; from: Target; prefab: string; pattern: 'single' | 'spread' | 'ring' | 'aimed'; count: Amount; direction: Amount; spread: Amount; speed: Amount; aimTag: string; range?: Amount; aimAt?: 'nearest' | 'first' | 'last' }
  /** The view jumps in a little closer and settles back, for the weight of a big hit. `amount` 1.1 is 10% closer. */
  | { type: 'zoomPunch'; amount: number; seconds: number }
  /** A ring that ripples out over the picture from an object, bending what is behind it, like the air after an explosion. */
  | { type: 'shockwave'; at: Target; size: number }
  /** Time runs slower for a while (real seconds): 0.3 is a third of the speed; 0 freezes the game for a moment, a "hit stop". */
  | { type: 'slowMotion'; amount: number; seconds: number }
  /**
   * The whole game runs `speed` times as fast (0.25–4) until this is done again or a scene starts: 2 for a "2x"
   * button, 1 back to normal. Everything the game counts in time speeds up: walkers and routes, timers (`every`,
   * `eachEvery`, `wait`), glides, shots, animations, particles, lifetimes. Taps, swipes, words and a scene change's fade
   * stay at real time; slow motion and hit stops work on top of it. A formula may give the speed: {"formula":"spd"}.
   */
  | { type: 'gameSpeed'; speed: Amount }
  /** Words or a number that pop up over an object and float away: "+30", "OUCH", "{score}". */
  | { type: 'floatText'; target: Target; text: string; color: string; size: number }
  /**
   * A short, smooth change of looks. pop: swells and settles. grow: appears
   * from nothing. shrink: dwindles away and is removed. fadeIn / fadeOut:
   * appears or disappears gradually.
   */
  /** dissolve: it crumbles away into specks of its own colour and is gone. */
  | { type: 'effect'; target: Target; kind: 'pop' | 'grow' | 'shrink' | 'fadeIn' | 'fadeOut' | 'dissolve'; seconds: number }
  /** The camera glides to an object and stays on it for a while, then goes back to what it follows: for a moment that matters, or a little film between levels. */
  | { type: 'focus'; target: Target; seconds: number }
  /** Moves an object smoothly to a point; `ease` is how it speeds up and slows down (smooth if absent). Coordinates default to runtime (world for world objects, current HUD/view for fixed). `space:"design"` maps fixed endpoints through responsive anchors/third-shift and preserves that layout after resize. */
  | { type: 'glide'; target: Target; x: Amount; y: Amount; seconds: Amount; ease?: Ease; sweep?: SweepSettings; space?: 'runtime' | 'design' }
  /** Changes the colour treatment of the whole picture for the rest of the scene. */
  | { type: 'setLook'; look: Look }
  /** Makes the scene darker or lighter over `seconds`, for nightfall or a light switch. */
  | { type: 'setDarkness'; amount: number; seconds: number }
  /** Takes hits off an object that has health. */
  /** With `push`, the object is also knocked away from the other object of the rule at that speed. */
  | { type: 'damage'; target: Target; amount: Amount; push?: number }
  /** Freezes the game. Only taps still act, so a rule can resume it. */
  | { type: 'pause' }
  /**
   * A character speaks: a box at the bottom of the screen with their name and
   * the words appearing letter by letter. The game waits until the player taps;
   * the actions after it run then, so several in a row are a conversation.
   */
  | { type: 'say'; speaker: string; text: string; color: string }
  /** Unlocks an achievement: a gold banner says so the first time, and it stays unlocked on the device. */
  | { type: 'achieve'; name: string }
  /** Puts a variable's value on the device's list of best scores. Variables named top1, top2 and top3 show the list. */
  | { type: 'recordScore'; variable: string }
  /** Lets the game go on after `pause`. */
  | { type: 'resume' }
  /** Offers a rewarded ad; the "reward" trigger fires if the player watches it through. */
  | { type: 'showRewardedAd' }
  /** Turns all sound and music on or off for the rest of the session. */
  | { type: 'setSound'; on: boolean }
  /** Buzzes the phone briefly. Does nothing where there is no vibration motor. */
  | { type: 'vibrate'; ms: number }
  /**
   * A moment of play answered as one: sound, particles, shake, flash, camera punch, hit-stop and vibration together,
   * in proportion, under the game's `meta.feedback` profile ("responsive" when the game has none). Asked twice for the
   * same moment on the same object within 0.1 s, it answers once.
   */
  | { type: 'feedback'; event: 'jump' | 'land' | 'dash' | 'attack' | 'hit' | 'damage' | 'collect' | 'interact' | 'destroy' | 'death' | 'victory'; target: Target; strength?: number; color?: string }
  /** Changes the pull of gravity for the rest of the scene; a negative number makes things fall upward. */
  | { type: 'setGravity'; amount: Amount }
  /** Changes one of an object's own values. */
  | { type: 'setValue'; target: Target; name: string; op: 'set' | 'add' | 'subtract' | 'multiply'; amount: Amount }
  /** Makes the objects swap places among themselves at random, like shuffling cards on a table. */
  | { type: 'shuffle'; target: Ref }
  /** Makes two objects change places. With `near`, only if they are side by side on the grid. */
  /**
   * With `match` of 2 or more, the swap happens only if it puts one of the two
   * into a line of that many objects of its group sharing the value `matchBy`;
   * otherwise both stay where they were.
   */
  | { type: 'swap'; target: Target; other: Target; near: boolean; match?: number; matchBy?: string }
  /**
   * For a board of pieces that lost some: the pieces of the group drop down
   * their columns to close the gaps, and each column is topped up with new
   * pieces made from `prefabs`, picked at random. The board is the area the
   * group's objects cover in the scene as it was built.
   */
  | { type: 'settle'; target: Ref; prefabs: string[] }
  /**
   * Every piece of a group slides as far as it can in one direction across the
   * board (the cells covered by the objects of `boardTag`). Two pieces that
   * meet with the same value of `mergeBy` become one, whose value goes up by
   * one. If anything moved, a new piece made from `prefab` appears on a free
   * cell. This is the move of the game 2048.
   */
  /**
   * @example
   * {"type":"slideAll","target":{"by":"tag","tag":"tile"},"direction":"left","boardTag":"board","mergeBy":"level","prefab":"bullet"}
   */
  | { type: 'slideAll'; target: Ref; direction: 'left' | 'right' | 'up' | 'down'; boardTag: string; mergeBy: string; prefab: string }
  /**
   * Moves an object one cell over, unless an object of `blockTag` is in the way
   * or the cell is outside the world. An object of `pushTag` in the way is
   * pushed one cell on, if the cell beyond it is free.
   */
  /**
   * @example
   * {"type":"step","target":{"by":"id","id":"player"},"direction":"right","blockTag":"ground","pushTag":"enemy"}
   */
  | { type: 'step'; target: Target; direction: 'left' | 'right' | 'up' | 'down'; blockTag: string; pushTag: string }
  /** Shows a full-screen ad, if ads are on. */
  | { type: 'showAd' }
  /**
   * Puts things into the player's bag (adds to the item's count). With `from`,
   * their picture flies from that object into its place in the bag.
   */
  | { type: 'give'; item: string; amount: number; from?: Target }
  /** Takes things out of the player's bag; never fewer than none are left. */
  | { type: 'take'; item: string; amount: number }
  /**
   * Remembers where an object is now as the place it comes back to, like touching a checkpoint flag. In a side-view
   * game the hero often jumps or falls past a flag without touching it: give the rule an invisible zone as tall as the
   * level at the flag (a `touch` with the zone, not the flag picture), and put the hero back on the ground there.
   */
  | { type: 'checkpoint'; target: Target }
  /** Puts an object back at its last checkpoint (or where the scene placed it), standing still. */
  | { type: 'respawn'; target: Target }
  /** Keeps the player's progress on the device: the scene they are in and every value. */
  | { type: 'saveGame' }
  /** Goes back to the saved progress, if there is any; otherwise goes to `scene`, as for a new game. */
  | { type: 'loadGame'; scene: string }
  | MoreActions[keyof MoreActions];

export const SOUND_NAMES = ['jump', 'coin', 'hit', 'win', 'lose', 'click', 'pop', 'laser', 'boom', 'powerup', 'bounce', 'tick', 'knock', 'clang', 'thud', 'shatter', 'squeak', 'slash', 'whoosh', 'puff', 'splash', 'ripple', 'drip', 'bubble', 'chime', 'sparkle', 'bell', 'tap', 'pluck', 'bonk', 'servo', 'beep', 'zap', 'rustle', 'crunch', 'magic'] as const;

export type Material = 'custom' | 'wood' | 'stone' | 'metal' | 'ice' | 'rubber' | 'glass';

/** How each material behaves, and the sound it makes when it is hit. */
export const MATERIALS: Record<Exclude<Material, 'custom'>, { friction: number; bounce: number; weight: number; sound: SoundName }> = {
  wood: { friction: 0.6, bounce: 0.15, weight: 0.8, sound: 'knock' },
  stone: { friction: 0.8, bounce: 0.05, weight: 2.5, sound: 'thud' },
  metal: { friction: 0.35, bounce: 0.1, weight: 4, sound: 'clang' },
  ice: { friction: 0.02, bounce: 0.05, weight: 0.9, sound: 'tick' },
  rubber: { friction: 0.95, bounce: 0.8, weight: 0.6, sound: 'squeak' },
  glass: { friction: 0.3, bounce: 0.1, weight: 1.2, sound: 'tick' },
};
export type SoundName = (typeof SOUND_NAMES)[number];
