import {ProfileSamples} from './profiling';
import {placeNotice,type Box as CalloutBox} from './callout';
import {RuleIntelligence,GameplayIntelligence} from './intelligence';
import { OverlapTracker } from './overlap';
import { SpatialQueries } from './spatial';
import { SweptMotion, type MotionRun } from './swept';
import { hitName, overlapName, type OverlapReading, type HitReading, type SweepSettings } from '../format/spatial';
import { pointerName, type PointerReading, type PointerField, type PointerPhase } from '../format/input';
import { Application, BlurFilter, ColorMatrixFilter, Container, CullerPlugin, extensions, FillGradient, Graphics, Matrix, NineSliceSprite, Rectangle, RenderTexture, Sprite, Text, TextStyle, Texture, TilingSprite, type Filter } from 'pixi.js';
import { AdvancedBloomFilter, CRTFilter, DropShadowFilter, GlowFilter, OldFilmFilter, PixelateFilter, ShockwaveFilter } from 'pixi-filters';
import type {
  Action,
  Amount,
  BodyBehavior,
  ChaseBehavior,
  Comparison,
  Condition,
  Ease,
  GameObject,
  GameProject,
  AnimateBehavior,
  AttachBehavior,
  HomingBehavior,
  JointBehavior,
  InteractableBehavior,
  JumperBehavior,
  Look,
  MoverBehavior,
  MovesBehavior,
  SteerBehavior,
  WalkerBehavior,
  ParticlesBehavior,
  PhysicsBehavior,
  Ref,
  Rule,
  SubRule,
  InputKind,
  Scene,
  Target,
  TileKind,
  TilesVisual,
  InputVisual,
  TileStyle,
} from '../format/types';
import { ANIMATED_TILE_STYLES, EMPTY_TILE, isBuiltinMusic, MATERIALS, ruleActions, type AudioEvent } from '../format/types';
import { bagSlots, drawBag, slotAt } from './bag';
import { CrowdGrid, EncounterLog, resolveCrowd, type EncounterReading, type SpawnWorld } from './encounter';
import { advanceParticle, resetParticleView, spawnParticle, type Particle } from './particleView';
import { shadeOf } from './color';
import { SkyView } from './sky';
import { animateEffect, isHeavy, makeEffect, remadeFor, setEffectValue, type LiveEffect } from './effects';
import { EFFECT_PLACES, type EffectKind, type EffectPlace, type VisualEffect } from '../format/effects';
import { tileTexture, type OpenSides } from './tiles';
import { amountProblem } from '../format/amount';
import { validateProject } from '../format/validate';
import { FALLBACK_FONT } from './fonts';
import { feel, Physics } from './physics';
import { traceOutline } from './outline';
import { lightBeyond, lightPolygon } from './shadows';
import { localTime, poseAt, type Pose } from './animate';
import { WeatherView } from './weather';
import { audioState, configureAudio, setAudioClock, pauseMusic, playEffect, preloadClip, resumeMusic, setMusic, setMusicIntensity, unlockAudio, type SoundOptions, type SoundOutcome } from './sound';
import { applyDirection, fillTemplate } from './text';
import { clamp } from './math';
import { contains, cornersOf, terrainTop, test } from './geometry';
import { Contacts } from './contacts';
import { stepTweens, type PropTween } from './tweens';
import { evaluate, resolveName } from './formula';
import { GameplayRandom, freshSeed } from './random';
import { destroyTree } from './dispose';
import { VfxSystem, type VfxEntity, type VfxReading } from './vfx';
import { effectNamed, type VfxPresetName, type VfxStyle } from '../format/vfx';

/** The library effect each engine moment plays under meta.vfx (D). */
const MOMENT_EFFECTS: Partial<Record<FeedbackEvent, VfxPresetName>> = { hit: 'hit', damage: 'damage', destroy: 'defeat', death: 'defeat', dash: 'dash', collect: 'reward', attack: 'slash', land: 'dust', victory: 'powerUp' };
import { SHAKE_SECONDS, STICK_REACH, TAP_GRACE } from './constants';
import { feedbackProfileOf, feedbackRecipe, type FeedbackEvent, type FeedbackProfile } from './feedback';
import { actionBlocks, behaviorBlocks, triggerBlocks } from '../blocks/registry';
import type { BehaviorStep, TriggerStep } from '../blocks/types';
import { attackSummary, attackMotion } from '../blocks/behaviors/attack';
import { SequenceDirector, type SequenceEnded, type SequenceReading } from './sequence';
import { TutorialRunner, type OnboardingTutorialReading, type TutorialEnded } from './tutorial';
import { NavMeter, NavSystem, type NavAgentReading, type NavReading } from './navigation';

// Objects far outside the view are not drawn at all, which keeps a big level light on a weak phone.
extensions.add(CullerPlugin);

/**
 * play: the real game.
 * edit: a frozen picture of one scene, for the editor. Nothing moves; a click
 * selects an object, a drag moves it, its corner handles resize it, and a
 * drag over empty space selects everything it covers. The view can be zoomed
 * out to see a whole world and slid around with the wheel or the hand tool.
 */
export type GameMode = { kind: 'play'; scene?: string } | { kind: 'edit'; scene: string };

/** How the frozen scene is being looked at and handled in edit mode. */
export interface EditView {
  /** 1 shows the scene at the size the player sees it; less shows more of the world. */
  zoom: number;
  /** What a drag on empty space does: select what it covers, or slide the view. paint: paints the cells of the selected tile map. */
  tool: 'select' | 'hand' | 'paint';
  /** Objects snap to multiples of this many pixels; 0 snaps to other objects instead. */
  grid: number;
  /** With the paint tool, the kind of cell painted: a key of the map's kinds, or "." to rub cells out. */
  brush?: string;
  /** The screen over the game being edited (gap 9): only its objects are drawn and picked; "" is the game itself. */
  screen?: string;
}

/** M3.C: see Game.gameplayState. */
export interface GameplayState {
  scene: string;
  time: number | string;
  rng: { state: number; draws: number };
  variables: [string, number | string][];
  text: [string, string][];
  camera: (number | string)[];
  /** uid, object id, x, y, vx, vy, width, height, angle, health, visible, own values. */
  objects: unknown[][];
}

export interface GameOptions {
  /** Official playtest laboratory: no automatic ticker, including after visibility changes. */
  manualClock?: boolean;
  mode?: GameMode;
  /** Edit mode: called with the id of the clicked object, or null for empty space. `add` means Shift was held: add it to, or take it out of, the selection. */
  onPick?: (id: string | null, add: boolean) => void;
  /** Edit mode: called when a drag over empty space ends, with everything it covered. */
  onPickMany?: (ids: string[], add: boolean) => void;
  /** Edit mode: called when a drag or resize ends, with each moved object's new place and size. */
  onChange?: (changes: { id: string; box: Box }[]) => void;
  /** Edit mode: called when the zoom changes from inside the game (the mouse wheel). */
  onView?: (view: EditView) => void;
  /** Edit mode: called when a stroke of the paint tool ends, with the tile map's new rows. */
  onTiles?: (id: string, rows: string[]) => void;
  /**
   * On a phone too slow for them, drop the costly effects (bloom, soft shadows,
   * glows) once the game has run below 28 frames a second for three seconds.
   * For the player on a phone; the editor's try-out always shows everything.
   */
  lighten?: boolean;
  /**
   * Fill the whole screen of a phone taller (or wider) than the game: the view grows along that side,
   * showing more of the world, and what is fixed to the screen keeps to its edge (top things at the top,
   * the buttons at the bottom, menus in the middle). For the player; the editor shows the design's shape.
   */
  fill?: boolean;
  /**
   * M3.C: the seed of the gameplay random stream (spawns, random amounts, picks). Omitted: a fresh,
   * unpredictable seed, as before. The same seed, project, inputs and settings play the same game.
   */
  seed?: number;
  /**
   * M3.C: work that would depend on how fast the machine is follows fixed counts instead (path-field builds
   * are budgeted per step, not per millisecond). Set by recording and replay; costs only a little more
   * navigation work on a frame that would have deferred it.
   */
  deterministic?: boolean;
  /** M3.C: what prefers-reduced-motion says, fixed (a replay reproduces the recorded setting). */
  reducedMotion?: boolean;
  /**
   * Laboratory and autoplay only: start values (a mid-game hero) that hold over the first scene's own start rules.
   * They are the values' first values too; after the first frame's rules (a stage's "start" that resets its clock, or
   * resets everything), any of them a rule changed is put back, and `startValuesKept` says which, and what the rule
   * had set. Later frames are the game's own.
   */
  startValues?: Record<string, number | string>;
  /** Tools only (the solver, an autoplay that asks for it): no tutorial is shown, as if each had been seen. */
  noTutorials?: boolean;
  /** Called by the "show ad" action. */
  onShowAd?: () => void;
  /** Called by the "show rewarded ad" action. Resolves true if the player watched it through. */
  onShowRewardedAd?: () => Promise<boolean>;
}

/** What `remember` keeps and `undo` puts back (Game.takeSnapshot). */
export interface GameSnapshot {
  values: [string, number][];
  texts: [string, string][];
  lists: [string, (number | string)[]][];
  groups: string[];
  objects: { e: Entity; x: number; y: number; visible: boolean; values: Map<string, number>; frame: number }[];
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What the editor's try-out tools can see of a running game. */
export interface DebugInfo {
  variables: Record<string, number | string>;
  /** Rules whose trigger happened lately, newest last: whether their conditions let the actions run, and how many times in a row. */
  log: { scene: string; rule: string; time: number; ran: boolean; count: number; status?: string; triggerMatched?: boolean; conditionPassed?: boolean; actionsExecuted?: boolean; otherwiseExecuted?: boolean; reason?:string }[];
  time: number;
  fps: number;
  objects: number;
  paused: boolean;
  speed: number;
  shapes: boolean;
}

/** How the editor's try-out tools are set: frozen, slowed down, the shapes that touch drawn over the game. */
export interface DebugSettings {
  paused: boolean;
  speed: number;
  shapes: boolean;
}

export interface Point {
  x: number;
  y: number;
}

/** A tap of one step; `only` when an input gate let it through for these objects alone (see Game.taps). */
export interface Tap extends Point {
  pointer?: PointerReading;
  only?: Entity[];
}

/** A live object in the running scene. Several entities can share one definition when it is spawned repeatedly. */
/** A live object in a running scene (exported for the blocks, src/blocks/). */
export interface Entity extends Box {
  def: GameObject;
  view: Container;
  /** What it chased this step (chase behavior), for the encounter measurements; null when nothing. */
  chasing?: Entity | null;
  /** Speed in pixels per second, set by walking, following, chasing, jumping or a push. */
  vx: number;
  vy: number;
  jumpsLeft: number;
  visible: boolean;
  alive: boolean;
  /** Has been on screen since it last left; "left the screen" only fires for objects that were seen. */
  seen: boolean;
  /** Where it was placed, the line a patrol moves along. */
  homeX: number;
  /** How far its patrol has gone in all (pixels), so a new speed goes on from where it is. */
  patrolRun?: number;
  homeY: number;
  /** Where "respawn" puts it back: the place of its last checkpoint, if it reached one. */
  checkpoint?: Point;
  /** Until when (game time) it cannot lose health after a hit. */
  hurtUntil?: number;
  /** For an object with states: its full definition, and the state its `def` was last cut down for. */
  base?: GameObject;
  stateShown?: number;
  /** Seconds since it was created. */
  age: number;
  spawnIn: number;
  /** Turn in radians. */
  angle: number;
  /** How far the wave behavior has currently pushed it, so the push can be undone next frame. */
  sway: number;
  /** 0 to 1, from the blink behavior. */
  fade: number;
  /** The images of an animated object at rest, in order; null for anything that is not animated. */
  frames: Texture[] | null;
  /** Images shown instead while moving sideways, and while off the ground. */
  moveFrames: Texture[] | null;
  airFrames: Texture[] | null;
  hurtFrames: Texture[] | null;
  /** Seen from above: the walking pictures of each way it can face (`faces`), and the way it faces now. */
  faces: Record<'down' | 'up' | 'left' | 'right', Texture[]> | null;
  faceWay: 'down' | 'up' | 'left' | 'right';
  hurtPoseUntil?: number;
  /** Which set is showing, for tests. */
  anim: 'idle' | 'move' | 'air' | 'hurt';
  /** Standing on something, as of the last step of its body. */
  grounded: boolean;
  /** Size multiplier from pulse and the pop, grow and shrink effects. */
  scale: number;
  /** Hits left, for objects that have health. */
  health: number;
  /** Created during play rather than placed; these are tidied away once far out of view. */
  spawned: boolean;
  /** Which of `frames` is showing. */
  frame: number;
  /** -1 while a picture that flips with its direction is facing left. */
  facing: 1 | -1;
  /** Where it was on the previous frame, to tell which way it is moving. */
  lastX: number;
  lastY: number;
  /** When it last moved: the walking pictures go on a moment longer, so a stop-and-go step does not flicker. */
  movedAt?: number;
  /** When it last turned round: a picture turned at every wobble of a finger flickers. */
  turnedAt?: number;
  /** Seen from above, the way it last went (one of eight): what it makes "ahead" of it goes that way. */
  went?: Point;
  /** Where it was at the end of the previous step, so that what stands on it can be carried along. */
  prevX: number;
  prevY: number;
  /** The solid object it is standing on, if any. */
  ground: Entity | null;
  /** The solid object it walked into this step, if any (it counts as touching it, Phase 2). */
  against: Entity | null;
  /** Marks it as already given in a contact question (src/runtime/contacts.ts). */
  contactStamp: number;
  /** The animation showing at the end of the last step, to notice a change (blend). */
  animShown?: Entity['anim'];
  /** The picture it had before its animation changed, fading out over the new one (ImageVisual.blend). */
  fading?: { sprite: Sprite; left: number; span: number } | null;
  /** Seconds since it last stood on something. */
  airTime: number;
  /** A jump was asked for this long ago and has not happened yet; it still happens if the ground arrives in time. */
  jumpAsked: number;
  /** Going up from a jump that letting go can still cut short. */
  rising: boolean;
  /** Special moves: the side of a wall it pressed against last step (1 right, -1 left, 0 none); a kick off a wall; a dash; climbing; a ground pound. */
  wallSide?: number;
  /** The pose an animation added last step, taken back before anything else moves it. */
  animApplied?: Pose | null;
  /** Crouching: its standing height, to stand up to again (0 when standing). */
  crouchFrom?: number;
  kick?: { vx: number; left: number } | null;
  dashLeft?: number;
  dashCool?: number;
  dashDir?: number;
  climbing?: boolean;
  pounding?: boolean;
  /** A dodge roll under way, its way, the wait before the next, and until when nothing can hurt it. */
  rollLeft?: number;
  rollCool?: number;
  rollDir?: Point;
  safeUntil?: number;
  /** A homing object has taken over its own speed. */
  homing?: boolean;
  /** Seconds until the trail behavior drops its next dot. */
  trailIn: number;
  /**
   * Could be seen when the current step began. A touch counts only on what was
   * on show when it landed, so a rule that swaps one button for another does not
   * also press the button it has just revealed.
   */
  tappable: boolean;
  /** The way a swipe last sent it, for the steer behavior's "keeps going" control. */
  heading: Point | null;
  /** Which marker of its route it is making for, and whether it is going forward (1) or back (-1). */
  routeAt: number;
  /** Whether its route has taken its first step (where it begins is settled then: route `start`). */
  routeBegun?: boolean;
  routeWay: 1 | -1;
  /** Its own values, by name. */
  values: Map<string, number>;
  /**
   * A move on the board happens at once as far as the rules are concerned; the
   * picture catches up over a moment. This is how far behind it still is.
   */
  slide: { x: number; y: number; left: number; span: number } | null;
  /** Looks a rule has given it in place of its definition's: a colour, a picture, a text. Null keeps the definition's. */
  color: string | null;
  image: string | null;
  text: string | null;
  /** 1 is solid; starts as the definition's opacity. */
  opacity: number;
  /** A glow from the "flash" action, fading over `span` seconds. */
  flash: { color: string; left: number; span: number; filter: ColorMatrixFilter } | null;
  /** The way around walls a chaser is following, as points to pass in turn, and when it next looks again. */
  path: Point[];
  pathIn: number;
  /** A guard's state of mind (the guard behavior). */
  guard?: import('../blocks/behaviors/guard').GuardMind;
  /** A chaser that needs to see: where it last saw its target, and when. */
  lastSeen?: { x: number; y: number; at: number; arrivedAt?: number } | null;
  /** Seconds until the particles behavior lets out its next particle. */
  emitIn: number;
  /** Its own lasting effects: a soft shadow, a glow. A flash goes on top of these while it lasts. */
  fx: Filter[];
  /** The visual effects the user put on it (item 4), drawn after `fx`; rules change their settings. */
  effects: LiveEffect[];
  /** A character's squash or stretch, from a jump or a landing, springing back to normal over `span` seconds. */
  squash: { x: number; y: number; left: number; span: number } | null;
}

/** What a body needs to know about a ramp: how high its surface is at any point across it. */
function surfaceAt(r: Box & { def: GameObject }, x: number): number | null {
  if (x < r.x || x > r.x + r.width) return null;
  const along = (x - r.x) / r.width;
  return r.def.slope === 'rise' ? r.y + r.height * (1 - along) : r.y + r.height * along;
}

/** A short change in progress on one object: an effect or a glide. */
interface Tween {
  entity: Entity;
  /** press: the quick squeeze of something tapped, like a button giving under a finger. */
  kind: 'pop' | 'grow' | 'shrink' | 'fadeIn' | 'fadeOut' | 'dissolve' | 'glide' | 'press';
  elapsed: number;
  seconds: number;
  from: Point;
  to: Point;
  ease?: Ease;
  sweep?: SweepSettings;
  motion?: MotionRun;
  space?: 'runtime' | 'design';
}

/** How far along a smooth move is, for a share `t` of its time, by the chosen kind of easing. */
export function eased(kind: Ease | undefined, t: number): number {
  switch (kind ?? 'smooth') {
    case 'linear': return t;
    case 'in': return t * t * t;
    case 'out': return 1 - (1 - t) ** 3;
    case 'back': return 2.70158 * t * t * t - 1.70158 * t * t;
    case 'elastic': return t <= 0 || t >= 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
    case 'bounce': {
      const n = 7.5625;
      const d = 2.75;
      if (t < 1 / d) return n * t * t;
      if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
      if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
      return n * (t -= 2.625 / d) * t + 0.984375;
    }
    default: return t * t * (3 - 2 * t);
  }
}

/** The colour matrix of each look, applied to the whole picture. */
function lookMatrix(look: Look): number[] | null {
  const m = (r: number[], g: number[], b: number[]) => [...r, ...g, ...b, 0, 0, 0, 1, 0];
  switch (look) {
    case 'warm': return m([1.12, 0, 0, 0, 0.03], [0, 1.03, 0, 0, 0.01], [0, 0, 0.85, 0, 0]);
    case 'cold': return m([0.88, 0, 0, 0, 0], [0, 1, 0, 0, 0.01], [0, 0, 1.15, 0, 0.04]);
    case 'gray': return m([0.3, 0.59, 0.11, 0, 0], [0.3, 0.59, 0.11, 0, 0], [0.3, 0.59, 0.11, 0, 0]);
    case 'old': return m([0.39, 0.77, 0.19, 0, 0.02], [0.35, 0.69, 0.17, 0, 0.01], [0.27, 0.53, 0.13, 0, -0.02]);
    case 'night': return m([0.45, 0.1, 0.05, 0, 0], [0.08, 0.55, 0.1, 0, 0], [0.1, 0.15, 0.85, 0, 0.06]);
    case 'dream': return m([0.82, 0.06, 0.06, 0, 0.12], [0.06, 0.8, 0.06, 0, 0.1], [0.08, 0.06, 0.88, 0, 0.14]);
    case 'vivid': return m([1.45, -0.35, -0.1, 0, 0], [-0.15, 1.35, -0.2, 0, 0], [-0.1, -0.35, 1.45, 0, 0]);
    default: return null;
  }
}

/** A soft round spot, white in the middle and clear at the edge: the shape of a light, and of the vignette's inside. */
function softSpot(size: number, inner: string, outer: string, from = 0): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d')!;
  const gradient = g.createRadialGradient(size / 2, size / 2, (size / 2) * from, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(1, outer);
  g.fillStyle = gradient;
  g.fillRect(0, 0, size, size);
  return Texture.from(canvas);
}

interface Pointer extends Point {
  /** Whether this finger began on an interactive control; stable until release. */
  control?:boolean;
  /** This finger was found on the open screen once: it steers until it is lifted, whatever walks or pops up there. */
  open?: boolean;
  pressWorld?: Point;
  startX: number;
  startY: number;
  startedAt: number;
  /** The draggable object this finger picked up, with where on it the finger landed. `held`: an object with physics, grabbed or pulled back in a sling; the physics moves it. */
  drag: { entity: Entity; dx: number; dy: number; held?: boolean } | null;
}

/** The objects a trigger was about, which "first" and "second" in an action refer to. */
/** The lab's reading of sequences, tutorials and held-back input (C6); null when the scene has none and none ran. */
export type OnboardingReading = {
  tutorial: OnboardingTutorialReading | null;
  tutorials: { id: string; version: number; seen: number; start: string }[];
  /** Tutorials waiting to show, first first, and why each was asked for. */
  tutorialQueue: { id: string; replay: boolean; why: string }[];
  sequences: SequenceReading[];
  inputBlocked: { owner: string; blocks: InputKind[]; allow: Ref | null }[];
  /** Who holds the game world still now (a lesson being read), why and for how long (s); null when it runs (C final 2). */
  frozen: { owners: { owner: string; reason: string; for: number }[]; worldClock: 'stopped' } | null;
  /** Seconds the world stood still for readers since the game started. */
  frozenSeconds: number;
  /** Owners that hold back the same input with different exceptions: a tap gets through only where all of them allow it. */
  inputConflicts: string[];
  /** The last taps a gate decided on: let through (and for which objects) or held back, and by which owner (§16). */
  inputDecisions: { at: number; x: number; y: number; result: string }[];
  storage: string;
  ended: { tutorials: TutorialEnded[]; sequences: SequenceEnded[] };
  notes: string[];
  counts: Record<string, unknown>;
} | null;

export interface Context {
  /** Diagnostic provenance only, never executable author source. */
  ruleId?:string;
  ruleBranch?:'then'|'otherwise';
  overlap?: OverlapReading;
  hit?: HitReading;
  /** Immutable numeric snapshot: safe across waits and later pointer events. */
  pointer?: PointerReading;
  first?: Entity;
  second?: Entity;
  /** In a custom behavior's rules (item 3): the object whose turn it is, "this object". */
  self?: Entity;
}

type EditDrag =
  /** The first item is the one under the pointer; it snaps, and the rest keep their distance from it. `single` is set when the press was on one of several selected objects: without a move, only that one stays selected. */
  | { kind: 'move'; items: { entity: Entity; dx: number; dy: number }[]; moved: boolean; single: string | null }
  /** `anchor` is the corner opposite the handle being dragged; it stays put. `ratio` is the width over the height when the drag began. */
  | { kind: 'resize'; entity: Entity; anchor: Point; ratio: number; moved: boolean }
  | { kind: 'pan'; from: Point; camera: Point }
  /** A box being drawn over empty space, in screen pixels. */
  | { kind: 'marquee'; from: Point; to: Point; add: boolean }
  /** Cells of a tile map being painted; the map's rows as they are now, sent to the editor when the stroke ends. */
  | { kind: 'paint'; entity: Entity; rows: string[]; changed: boolean };

/** What the performance budget measures (Game.startProfile / readProfile). */
export interface Profile {
  steps: number;
  frames: number;
  /** All the steps' time together, and the slowest one, in milliseconds. */
  stepMs: number;
  worst: number;
  /** Milliseconds per part, summed over the steps (or frames, for "frame: …"). */
  ms: Record<string, number>;
  distributions?: ReturnType<ProfileSamples['read']>;
}

/** A place in a level where a player lost a life, got stuck or left (flagship Phase G). */
export interface PlaytestMark {
  scene: string;
  kind: 'hurt' | 'stuck' | 'quit';
  x: number;
  y: number;
  /** Seconds into the scene. */
  t: number;
}

export interface GameState {
  mode: GameMode['kind'];
  scene: string;
  /** Seconds since the current scene started. */
  time: number;
  variables: Record<string, number | string>;
  /** The game's lists, item by item (Phase 4). */
  lists: Record<string, (number | string)[]>;
  selection: string | null;
  /** Everything selected in edit mode; `selection` is the last of these. */
  selected: string[];
  zoom: number;
  /** How close the camera is in play: 1 normally, more after a "zoom" in. */
  playZoom: number;
  /** The music playing now: a sound asset id, or null. */
  music: string | null;
  camera: Point;
  /** How many burst pieces are in the air, and whether the screen is shaking. */
  particles: number;
  /** The colour treatment of the picture now, and how dark the scene is. */
  look: Look;
  darkness: number;
  /** The painted backdrop on show, if any. */
  sky: string | null;
  shaking: boolean;
  paused: boolean;
  soundOn: boolean;
  /** A scene change is fading through black. */
  fading: boolean;
  /** The costly effects were dropped for a slow phone. */
  light: boolean;
  /** The things in the player's bag, in the order of their places; and how many are flying into it. */
  bag: string[];
  flights: number;
  /** The old-screen look in use ('none' when a slow phone dropped it), ripples running, and how far the view is punched in (1 for not). */
  retro: string;
  waves: number;
  /** Visual effects now (milestone 2, D): counts, pools, budget, drops, the last effects started. */
  vfx: VfxReading;
  /** The frame water and lava cells show now; -1 when there are none. */
  liquidFrame: number;
  /** What the camera is visiting for a while, if anything. */
  focus: string | null;
  /** A character speaking, and how many letters show so far. */
  dialogue: { speaker: string; text: string; shown: number } | null;
  /** Achievements unlocked on this device, the banner showing now, and the best scores. */
  achievements: string[];
  toast: string | null;
  top: number[];
  punch: number;
  /** Where the shake has moved the screen to right now. */
  shakeAt: { x: number; y: number };
  /** The scene's weather: what is falling, and lightning. */
  weather: ReturnType<WeatherView['state']>;
  /** Lights that walls are in the way of: the outline of where each reaches, in world points (x, y, x, y, …). */
  lit: { id: string; points: number[]; beyond: number[][] }[];
  /** Words floating up from objects ("+30"). */
  floats: { text: string; x: number; y: number; alpha: number }[];
  entities: ({
    id: string; tags: string[]; visible: boolean; opacity: number; frame: number; flipped: boolean;
    anim: Entity['anim']; scale: number; health: number; grounded: boolean; vx: number; vy: number; angle: number;
    values: Record<string, number>;
    /** What a text object is showing right now. */
    text?: string;
    /** A colour or picture a rule gave it, if any; and whether it is glowing from a flash. */
    color: string | null;
    image: string | null;
    flashing: boolean;
    /** How many points are left on its way around walls. */
    path: number;
    /** How tall it is drawn now for a jump's stretch or a landing's squash: 1 is its own shape. */
    stretch: number;
    /** How many lasting effects (shadow, glow) it is drawn with. */
    effects: number;
  } & Box)[];
}

/**
 * Longest step the simulation will take. A frame is cut into steps no longer
 * than this, so fast things cannot pass through thin ones between two frames
 * and the game behaves the same on a slow phone as on a fast one.
 */
/** A gamepad's buttons in the browser's standard layout, by their place in its list (item 6), and the cross and stick. */
export const PAD_BUTTONS = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'back', 'start', 'lstick', 'rstick', 'up', 'down', 'left', 'right'] as const;
export type PadButton = (typeof PAD_BUTTONS)[number];
/** The key each gamepad button stands for, so it works like the keyboard without any setup. */
const PAD_KEYS: Partial<Record<PadButton, string>> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', a: 'Space', b: 'KeyX', x: 'ShiftLeft' };

const MAX_STEP = 1 / 120;
/** Longest stretch of time one frame may cover; below 30 frames a second the game slows down rather than skipping ahead. */
const MAX_FRAME = 1 / 30;
/** A jump still works this long after walking off an edge, and a press this long before landing still jumps. */
const COYOTE = 0.1;
const FADE_OUT = 0.14;
const FADE_IN = 0.2;
const MAX_PARTICLES = 400;
/** An object that wandered this far beyond the view without ever being seen is removed. */
const LOST_DISTANCE = 2000;
/** The size of a cell of the grid that keeps a crowd of chasers apart. */
const CROWD_CELL = 100;
/** A cell of that grid as one number (cells from -50000 to 50000 each way). */
const crowdKey = (x: number, y: number) => (x + 50000) * 100003 + (y + 50000);
/** The group an object counts in when the encounter measurements count the crowd (its first tag), or null: not crowd. */
const crowdGroup = (e: Entity): string | null =>
  e.def.behaviors.some((b) => b.type === 'chase' && !b.away) ? e.def.tags[0] ?? e.def.id : null;
const HIDDEN_ALPHA_IN_EDITOR = 0.35;
/** A finger must travel this far, this quickly, to count as a swipe rather than a tap. */
const SWIPE_DISTANCE = 60;
const SWIPE_SECONDS = 0.6;
/** Half the side of a resize handle, in design pixels. */
const HANDLE = 14;
const MIN_SIZE = 10;
const MIN_ZOOM = 0.08;
const MAX_ZOOM = 4;
/** Edit mode: how far past the world's edge the view may slide, to reach things placed just outside it. */
const EDIT_MARGIN = 300;
/** Edit mode: a dragged object's edge or middle jumps to a line this close, in screen pixels. */
const SNAP = 10;
/** More pieces than this in one burst adds nothing to see and costs frames on a slow phone. */
const MAX_BURST = 60;

/** The "pro" jump (JumperBehavior.feel): slower than this up or down near the top, the pull is halved... */
const PRO_HANG_SPEED = 150;
/** ...falling, it is this much stronger... */
const PRO_FALL_PULL = 1.55;
/** ...and it never falls faster than this. */
const PRO_FALL_TOP = 2300;

/** An object's place in the drawing order: its z, and a screen over the game in front of everything else. */
export const drawingZ = (def: GameObject): number => (def.z ?? 0) + (def.screen ? 100000 : 0);
/** Objects in drawing order: by z, and in the order of the list where z is the same. */
export function byDrawingOrder(objects: GameObject[]): GameObject[] {
  if (!objects.some((o) => o.z || o.screen)) return objects;
  return objects.map((o, i) => [o, i] as const).sort((a, b) => drawingZ(a[0]) - drawingZ(b[0]) || a[1] - b[1]).map(([o]) => o);
}

export class Game {
  readonly app: Application;
  private readonly mount: HTMLElement;
  readonly options: GameOptions;
  /** The screen in game pixels: the design's size, or taller or wider when filling a phone's screen. */
  view = { width: 0, height: 0 };
  /** Where each screen-fixed object was designed to be, before keeping it to its edge of a larger screen. */
  private readonly hudBase = new WeakMap<Entity, Box & { spaceX?: 'runtime' | 'design'; spaceY?: 'runtime' | 'design' }>();
  /** Objects in the world, shifted as the camera moves. */
  private readonly world = new Container();
  /** Objects fixed to the screen, drawn over the world. */
  private readonly hud = new Container();
  /** A black sheet over the game, clear except while one scene fades into the next. */
  private readonly curtain = new Graphics();
  /** The joystick drawn under a finger that is steering. */
  private readonly stick = new Graphics();
  private hasStick = false;
  // Text views already fitted to the screen for the words they show.
  private readonly fitted = new WeakSet<Text>();
  /** Real physics for the scene being played, if any of its objects asks for it. */
  physics: Physics<Entity> | null = null;
  /** Where objects are, for the questions rules ask about contact (src/runtime/contacts.ts). */
  readonly contacts = new Contacts();
  readonly spatial = new SpatialQueries(() => this.entities, this.contacts, tag => this.tagged(tag), e => this.uids.get(e)!);
  readonly swept = new SweptMotion(this);
  readonly ruleIntelligence=new RuleIntelligence();
  readonly gameplayIntelligence=new GameplayIntelligence();
  readRules(limit=16,ids?:string[]) {return this.ruleIntelligence.read(Math.max(1,Math.min(32,limit)),ids);}
  readGameplay() {return{playerObserved:this.entities.some(e=>e.alive&&e.visible&&(e.def.tags.includes('player')||e.def.tags.includes('hero')||e.def.tags.includes('بازیکن'))),...this.gameplayIntelligence.totals,density:{...this.gameplayIntelligence.density},recent:this.gameplayIntelligence.recent.slice(-12),hitAttempts:this.swept.stats.attempts,hitCallbacks:this.swept.stats.hitCallbacks,stopCallbacks:this.swept.stats.blockCallbacks,scope:"Declared damage actions, swept hits, player movement and enemy-tag density; not a fun/quality score."};}
  readonly overlaps = new OverlapTracker();
  /** Ropes, springs and a sling's band and aim, drawn over the world. */
  private readonly physicsView = new Graphics();
  private physicsDrawn = false;
  /** The editor's try-out tools. */
  private debug: DebugSettings = { paused: false, speed: 1, shapes: false };
  /** Frames still to be played one at a time while frozen. */
  private debugSteps = 0;
  private readonly debugView = new Graphics();
  private ruleLog: DebugInfo['log'] = [];
  private fps = 60;
  /** The costly effects were dropped for a slow phone; and how long the game has been slow so far. */
  light = false;
  private slowFor = 0;
  /** Everything the player sees of the scene, under one roof so a look (a colour treatment) can be laid over all of it. */
  private readonly scenery = new Container();
  /** The scene's background colour as a sheet inside the scenery, so a look tints it along with everything else. */
  private readonly backdrop = new Graphics();
  private readonly lookFilter = new ColorMatrixFilter();
  look: Look = 'none';
  /** How dark the scene is now, and a change of it under way. */
  darkness = 0;
  darknessGlide: { from: number; to: number; elapsed: number; seconds: number } | null = null;
  /** The dark sheet with the lights cut out of it, drawn once a frame into a texture of its own. */
  private readonly shade = new Sprite();
  private readonly shadeLayer = new Container();
  /** The blur that softens the edges of shadows, when a light asks for it (item 5). */
  private shadeBlur: BlurFilter | null = null;
  private shadeTexture: RenderTexture | null = null;
  /** The coloured glow of lights that have a colour, over the dark sheet. */
  private readonly glow = new Container();
  private readonly vignette = new Sprite();
  private lightTexture: Texture | null = null;
  /** Edit mode: whether anything gives off particles, which then stream even while editing. */
  private emitters = false;
  /** The scene's painted backdrop, if it has one, and the bloom over everything when asked for. */
  private skyView: SkyView | null = null;
  private bloomFilter: AdvancedBloomFilter | null = null;
  /** The blocks of tile maps made of a material, with how each of their cells is drawn. */
  /** A block of a tile map whose kind has an autotile set: the picture of each of its cells, chosen by its neighbours. */
  private readonly tilePictures = new WeakMap<GameObject, { cell: number; assets: string[] }>();
  private readonly tileLooks = new WeakMap<GameObject, { style: Exclude<TileStyle, 'flat'>; cell: number; cells: OpenSides[]; variant: number }>();
  /** The scene's gravity, which a rule can change while the scene runs. */
  gravity = 0;
  /** Route markers by group, found once per step. */
  readonly marks = new Map<string, Entity[]>();
  private readonly overlay = new Graphics();
  /** Loaded images by asset id, with the src they came from so a changed image is reloaded. */
  private readonly textures = new Map<string, { src: string; texture: Texture }>();
  private readonly cleanup: (() => void)[] = [];

  project: GameProject;
  scene: Scene;
  private mode: GameMode;
  private selection: string | null = null;
  private selected: string[] = [];
  private zoom = 1;
  private tool: EditView['tool'] = 'select';
  private grid = 0;
  private brush = EMPTY_TILE;
  /** Play: how close the camera is, and a smooth change of it under way. */
  playZoom = 1;
  zoomGlide: { from: number; to: number; elapsed: number; seconds: number } | null = null;
  /** Music a rule started in place of the scene's: an asset id, "" for silence, or null for the scene's own. */
  musicOverride: string | null = null;
  /** For chasers that go around walls: which cells of the world are blocked, by wall group and cell size, found once per step. */
  private readonly blockedCells = new Map<string, { cols: number; rows: number; cell: number; blocked: Uint8Array }>();
  /** Size-aware navigation of this scene (`chase.fit`, milestone 2, B2): made on first use, dropped with the scene. */
  private nav: NavSystem | null = null;
  /** Navigation time per step, old and new, while the lab measures (startProfile). */
  private navMeter: NavMeter | null = null;
  /** Lines a dragged object is currently snapped to, in the space of that object. */
  private guides: { fixed: boolean; x: number[]; y: number[] } | null = null;
  private spaceHeld = false;
  /** Where the view was when editing was last left, to come back to the same place. */
  private editView: { scene: string; x: number; y: number } | null = null;

  entities: Entity[] = [];
  /** Objects taken away at the end of the last frame (see goneMatching). */
  gone: Entity[] = [];
  readonly textVariables = new Map<string, string>();
  /** The game's lists of numbers or text (Phase 4); they start again with the game, never kept on the device. */
  readonly lists = new Map<string, (number | string)[]>();
  /** The middle the camera aims at (inside its dead zone), and how far it looks ahead now (flagship Phase F). */
  private cameraAim: Point | null = null;
  private lookAhead = 0;
  /**
   * Playtest marks (flagship Phase G): where, in which scene, the player lost a life, got stuck (no headway for
   * eight seconds) or left the game. Kept while playing; the player saves them on the phone and sends them to the
   * computer when testing on a phone; the editor shows them on the level.
   */
  readonly playtest: PlaytestMark[] = [];
  private stuck: { x: number; y: number; since: number; marked: boolean; scene: string } | null = null;
  /** Where the player stood at the end of the last step, and where it was when last sent back to a checkpoint. */
  private heroSpot: { x: number; y: number; scene: string } | null = null;
  private sentBack: { x: number; y: number; scene: string; time: number } | null = null;
  private markView: Graphics | null = null;
  /** What is being measured, when the performance budget asks (Phase 5). */
  private profile: Profile | null = null;
  private profileSamples: ProfileSamples | null = null;
  private destroyed = false;
  /** The encounter measurements (milestone 2, B), on only when the playtest lab or a test asks for them. */
  private encounterLog: EncounterLog | null = null;
  /** How deep functions and questions are calling each other now; a call past 32 deep is not made. */
  private callDepth = 0;
  /**
   * The object whose custom behavior's rules are being looked at or run (item 3), which "this object" means; set
   * while its triggers are asked and while its actions run, and none otherwise.
   */
  self: Entity | undefined;
  /** Each rule of a custom behavior as it is for one object, by that object's number: its own id, so its own clocks. */
  private ownRules = new WeakMap<Rule, Map<number, Rule>>();
  readonly variables = new Map<string, number>();
  readonly camera: Point = { x: 0, y: 0 };
  time = 0;
  started = false;
  /** Start values the first scene's start rules had changed and that were put back: [name, what the rule set]. */
  startValuesKept: [string, number | string][] | null = null;
  nextScene: string | null = null;
  private shownValues = '';
  private particles: Particle[] = [];
  /** Particle views let go, kept for the next particle (D resource policy: no new Graphics per particle). */
  private readonly particlePool: Graphics[] = [];
  /** Visual effects, streaks and afterimages (milestone 2, D): runtime/vfx.ts. */
  readonly vfx: VfxSystem = new VfxSystem(this);
  /** Who the actions being run now belong to ("sequence:<id>"), so effects they start go when it stops. */
  actingOwner: string | null = null;
  actingRun: number | undefined;
  private releaseAudioClock: (() => void) | null = null;
  /** Words floating up from objects, and how long each has left. */
  private floats: { view: Text; life: number; span: number; from: number }[] = [];
  private readonly floatPool: Text[] = [];
  private readonly floatStyles = new Map<string, TextStyle>();
  /** The weather over the screen. */
  private readonly weather = new WeatherView(() => (this.lightTexture ??= softSpot(256, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)', 0.25)));
  /** The scene's old-screen look, and the ripples of explosions running over the picture. */
  private retroFilter: PixelateFilter | CRTFilter | OldFilmFilter | null = null;
  waves: { filter: ShockwaveFilter; left: number }[] = [];
  /** A quick jump of the view closer and back: how far, and how long it has left of how long. */
  punch: { amount: number; left: number; span: number } | null = null;
  /** Which way the screen shakes now. */
  shakeAxis: 'both' | 'side' | 'up' = 'both';
  /** A character speaking: the words, who says them, when they began, and what to do once the player has read them. */
  private dialogue: { speaker: string; text: string; color: string; since: number; rest: Action[]; context: Context; view: Container } | null = null;
  /** Achievement banners waiting to be shown, and the one showing. */
  private toasts: {text:string;expires:number}[] = [];
  readonly notificationStats = {shown:0,overflow:0,expired:0,deferred:0,truncated:0,relayouts:0};
  private toast: { view: Container; left: number; expires: number; box: CalloutBox | null; label:string; width:number } | null = null;
  /** The outline of each light that walls block, as last drawn. */
  private lit: { id: string; points: number[]; beyond: number[][] }[] = [];
  tweens: Tween[] = [];
  /** Tweens of any number (item 1, tweens.ts), and those that ended last step, for "a tween finished". */
  propTweens: PropTween[] = [];
  tweenEnds: { entity: Entity | null; label: string }[] = [];
  /** Attacks that entered a phase this step (the attack behavior, B3), for the trigger attackPhase. */
  attackEvents: { entity: Entity; phase: string }[] = [];
  paused = false;
  /**
   * Seconds since the scene started, counting the time it was paused (`time` stops then). The tap that started a
   * scene is let go by this (TAP_GRACE): a scene paused at once (a screen over it from the start) still takes taps.
   */
  age = 0;
  /** The screen over the game being edited (gap 9); "" is the game itself. */
  editScreen = '';
  /** Screens over the game that are open now (gap 9), and whether each paused the game. */
  openScreens = new Map<string, boolean>();

  /** Edit mode: whether an object belongs to the screen being edited. */
  private onEditScreen(e: Entity): boolean {
    return (e.def.screen ?? '') === this.editScreen;
  }

  /** Shows a screen over the game (gap 9): every object of it, made visible; the game paused if asked. */
  openScreen(name: string, pause: boolean): void {
    const already = this.openScreens.has(name);
    for (const e of this.entities) {
      if (!e.alive || e.def.screen !== name || !e.def.visible) continue;
      e.visible = true;
      // Its entrance plays as the screen opens; it plays on while the screen pauses the game (updatePaused).
      if (!already && this.mode.kind === 'play') this.enter(e);
    }
    this.openScreens.set(name, pause || (this.openScreens.get(name) ?? false));
    if (pause) this.paused = true;
  }

  /** Hides a screen over the game again; if it paused the game and no other open screen does, the game goes on. */
  closeScreen(name: string): void {
    for (const e of this.entities) if (e.def.screen === name) e.visible = false;
    const paused = this.openScreens.get(name);
    this.openScreens.delete(name);
    if (paused && ![...this.openScreens.values()].some(Boolean)) this.paused = false;
  }
  soundOn = true;
  private fade: { phase: 'out' | 'in'; left: number } | null = null;
  /** Bodies that came down onto something during this step, for the "land" trigger. */
  landings: { entity: Entity; on: Entity | null }[] = [];
  /** Where the screen was last touched, for things launched toward the touch. */
  lastTap: Point | null = null;
  /** Objects whose health reached zero since the rules last ran, and rewarded ads watched through. */
  died: Entity[] = [];
  diedLastFrame: Entity[] = [];
  rewards = 0;
  /** How far the camera moved during the last frame, for spawners that work by distance. */
  cameraTravel = 0;
  shakeLeft = 0;
  shakeStrength = 0;
  private readonly shakeOffset = { x: 0, y: 0 };
  private readonly flashAt = new WeakMap<Entity, number>();
  /** Slow motion: how fast time runs, and for how many more real seconds. */
  slowScale = 1;
  slowLeft = 0;
  /** How many times as fast the whole game runs (action gameSpeed): 1 is normal; back to 1 when a scene starts. */
  gameSpeed = 1;
  /** When each object last made its material's sound, so a rattling pile does not buzz. */
  private lastKnock = new WeakMap<Entity, number>();
  private knocksThisStep = 0;
  /** Actions held back by a "wait", with the moment they are due. */
  waiting: { at: number; actions: Action[]; context: Context }[] = [];
  /** Messages sent by rules: those on their way, and those the rules are reading this step. */
  outbox: { name: string; context: Context }[] = [];
  inbox: { name: string; context: Context }[] = [];
  /** The player's bag: when each thing they carry was picked up (by order), so things keep their places. */
  private readonly bagGot = new Map<string, number>();
  private bagSeq = 0;
  /** The pictures drawn in each bag, by thing; when each last popped; and things still flying into the bag. */
  private readonly bagIcons = new WeakMap<Entity, Map<string, Container>>();
  readonly bagPops = new Map<string, number>();
  private flights: { view: Sprite; item: string; from: Point; to: Point; fromSize: number; toSize: number; t: number; hides: boolean }[] = [];
  /** A thing being dragged out of the bag by a finger, and things let go of since the last step, with where. */
  private bagDrag: { pointer: number; item: string; view: Sprite; start: Point; slot: Point; size: number } | null = null;
  drops: { item: string; at: Point }[] = [];
  /** Health bars over objects, made anew with each scene's world. */
  private healthBars: Graphics | null = null;
  /** The guards' cones of sight (the guard behavior), drawn each frame; and the slashes of takedowns, over everything. */
  private sightCones: Graphics | null = null;
  private slashes: Graphics | null = null;
  /** Set by going through a door: in the next scene, the objects of group `bring` appear at the first object of group `at`. */
  arrival: { at: string; bring: string } | null = null;

  // Input since the last frame, and what is being held right now. All in screen coordinates.
  pointers = new Map<number, Pointer>();
  private lastPointer: PointerReading | null = null;
  private tapPointer: PointerReading | null = null;
  private pointerEvents: { phase: PointerPhase; pointer: PointerReading }[] = [];
  private readonly pointerBindings = new Map<string, Map<number, number>>();
  private pointerControls:Rule[]=[];
  readonly inputStats = { rejectedPointers: 0, eventsDropped: 0, assisted: 0, exact: 0, padded: 0, rejectedTargets: 0 };

  // Fingers already on the screen when a new scene began: a paddle or a ship that follows the finger
  // keeps following them into the next level. Nothing else sees them (no taps, no jumps, no buttons).
  readonly heldOver = new Map<number, Point>();
  /**
   * Taps of this step. `only`: a tap a gate let through for these objects alone (the tutorial's target): it reaches
   * them and nothing else — not an object underneath, not "tap anywhere" (§5).
   */
  taps: Tap[] = [];
  swipes: string[] = [];
  keyTap = false;
  /** Keys pressed down since the last step (not held from before). */
  /** Keys newly pressed since the last step (KeyboardEvent codes). */
  readonly pressed = new Set<string>();
  keys = new Set<string>();
  /** The keys held on the keyboard, and the ones a gamepad holds for it (item 6); `keys` is both together. */
  private readonly keyboard = new Set<string>();
  private padKeys = new Set<string>();
  /** The gamepad buttons held at the last look, by name, and the ones newly pressed since the rules last ran. */
  private padHeld = new Set<string>();
  padPressed: PadButton[] = [];
  /**
   * How far the phone is tilted (item 6), each from -1 to 1 (a tilt of 30 degrees or more is 1): x to the left and
   * right, y toward the player and away, from how it was held at the first reading. Turned with the screen.
   */
  tilt = { x: 0, y: 0 };
  private tiltBase: number | null = null;
  /** For tests, and a computer without a tilt sensor: sets the tilt as the phone would. */
  setTilt(x: number, y: number): void {
    this.tilt.x = clamp(x, -1, 1);
    this.tilt.y = clamp(y, -1, 1);
  }
  /** For tests: gamepads to use instead of the browser's. */
  fakePads: { buttons: boolean[]; axes: number[] }[] | null = null;
  /** Groups used as on-screen buttons; a touch on one of them is not a tap on the screen. */
  private controlTags = new Set<string>();
  /** The kind of input each on-screen button gives (C4): walking buttons move, a jump button jumps. */
  private controlKind = new Map<string, InputKind>();
  /** Input held back, by owner ("tutorial:<id>", "sequence:<id>"); the kinds held back now are their union (C4). */
  private readonly gates = new Map<string, { kinds: Set<InputKind>; allow: Ref | null }>();
  /**
   * Who holds the game world still (C final 2: a lesson being read), and since when (game age, s). While any owner
   * does, nothing in the world moves and no game clock runs, but the screen is drawn and the tutorial's card, its
   * Continue and Skip work. Not the ordinary pause (which hides the tutorial and answers only tap rules): both may be
   * on at once, and each is let go by its own owner only.
   */
  private readonly freezes = new Map<string, { reason: string; since: number }>();
  /** Game time skipped by freezes so far (the world's clock did not run then), for the lab. */
  private frozenSeconds = 0;
  private gateKinds = new Set<InputKind>();
  /** Counts scene starts: restoreGates knows from it, not from an empty map, that a scene began during the step (§6). */
  private sceneSerial = 0;
  /** The last few taps a gate decided on, for the lab. */
  private readonly inputDecisions: { at: number; x: number; y: number; result: string }[] = [];
  /** Sequences (C1) and tutorials (C2–C5) of the scene being played. */
  readonly sequences: SequenceDirector = new SequenceDirector(this);
  readonly tutorials: TutorialRunner = new TutorialRunner(this);

  // What each rule remembers between frames.
  readonly ruleClock = new Map<string, number>();
  readonly ruleDone = new Set<string>();
  private readonly ruleTruth = new Map<string, boolean>();
  /** For rules that fire once per object: the objects the rule's test held for when it was last looked at. */
  private readonly ruleHeld = new Map<string, Set<Entity>>();
  /** An object's own value changed, so texts that show one must be written again. */
  valuesChanged = false;
  readonly touching = new Map<string, Set<string>>();
  readonly uids = new WeakMap<Entity, number>();
  private uidCounter = 0;
  /** M3.C: the seeded stream every gameplay chance draws from (see GameOptions.seed). */
  readonly rng: GameplayRandom;

  private editDrag: EditDrag | null = null;

  private constructor(project: GameProject, mount: HTMLElement, options: GameOptions) {
    this.app = new Application();
    this.project = project;
    this.mount = mount;
    this.options = options;
    this.mode = options.mode ?? { kind: 'play' };
    this.scene = this.sceneFor(this.mode);
    this.rng = new GameplayRandom(options.seed ?? freshSeed());
  }

  /**
   * M3.C: the authoritative gameplay state in a canonical form, for replay checkpoints. Only what the
   * simulation owns and reads back (scene, time, values, the random stream, living objects with their
   * place, motion, size, health and own values, the camera); never views, textures, sounds or effects.
   * Numbers are rounded to 1/1000 so the text is stable; the order is the game's own creation order.
   */
  gameplayState(): GameplayState {
    const r = (n: number) => (Number.isFinite(n) ? Math.round(n * 1000) / 1000 : String(n));
    const sorted = <V>(m: Map<string, V>) => [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    return {
      scene: this.scene.id,
      time: r(this.time),
      rng: { state: this.rng.state, draws: this.rng.draws },
      variables: sorted(this.variables).map(([k, v]) => [k, r(v)]),
      text: sorted(this.textVariables),
      camera: [r(this.camera.x), r(this.camera.y)],
      objects: this.entities.filter((e) => e.alive).map((e) => [
        this.uids.get(e) ?? 0, e.def.id, r(e.x), r(e.y), r(e.vx), r(e.vy), r(e.width), r(e.height), r(e.angle),
        r(e.health), e.visible ? 1 : 0, sorted(e.values).map(([k, v]) => [k, r(v)]),
      ]),
    };
  }

  /** A gameplay random number in [0, 1), from the seeded stream (M3.C). Effects use their own streams. */
  random(): number {
    return this.rng.next();
  }

  /** Validates the project, loads its images and starts it inside `mount`. */
  static async create(project: GameProject, mount: HTMLElement, options: GameOptions = {}): Promise<Game> {
    assertPlayable(project);
    const game = new Game(project, mount, options);
    await game.start();
    return game;
  }

  private async start(): Promise<void> {
    const { meta } = this.project;
    this.view = { width: meta.width, height: meta.height };
    await this.app.init({
      autoStart: !this.options.manualClock,
      width: meta.width,
      height: meta.height,
      background: meta.background,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });
    await this.loadImages(this.project);

    this.mount.appendChild(this.app.canvas);
    this.scenery.addChild(this.backdrop, this.world, this.physicsView, this.weather.view, this.shade, this.glow, this.weather.flash, this.vignette, this.hud, this.debugView);
    this.weather.onThunder = () => this.sound('boom', 30);
    this.app.stage.addChild(this.scenery, this.stick, this.tutorials.view, this.curtain, this.overlay);
    this.vignette.texture = softSpot(512, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.65)', 0.45);
    this.resetVariables(true);
    this.fitToMount(false);
    this.loadScene(this.scene.id);
    this.listen();
    this.app.ticker.add((ticker) => {
      this.advance(ticker.deltaMS / 1000);
      this.placeInputs();
    });
    if (this.options.manualClock) this.app.render();
  }

  private manualSeconds = 0;
  /** Unscaled input/dialogue clock; ordinary games retain their existing wall clock. */
  private inputNow(): number {
    return this.options.manualClock ? this.manualSeconds * 1000 : performance.now();
  }

  /** Advance the authoritative runtime once. Only an explicitly manual player permits this. */
  stepManualFrame(seconds = 1 / 60): void {
    if (!this.options.manualClock) throw new Error('This game does not use a manual clock.');
    // A lab frame may stand for a slower device (1/30, 1/20 s): advance() then caps and slows it exactly as on that device.
    const dt = Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds, 0.25) : 1 / 60;
    if (!this.debug.paused || this.debugSteps > 0) this.manualSeconds += dt;
    this.advance(dt);
    this.placeInputs();
  }

  /** Moves the game on by the time one frame took, in as many short steps as that needs. */
  private advance(elapsed: number): void {
    if (this.mode.kind !== 'play') {
      // While editing nothing moves, but particles stream and lights glow, so they can be judged as they are made.
      if (this.emitters) this.animateParticles(Math.min(elapsed, MAX_FRAME));
      this.skyView?.update(this.camera, this.z, this.scene.height, Math.min(elapsed, MAX_FRAME));
      this.weather.update(Math.min(elapsed, MAX_FRAME), this.camera, this.z);
      this.animateRetro(Math.min(elapsed, MAX_FRAME));
      this.drawShade();
      return;
    }
    if (elapsed > 0) this.fps += (Math.min(240, 1 / elapsed) - this.fps) * 0.1;
    this.pollPads();
    if (this.options.lighten && !this.light && !this.debug.paused) {
      this.slowFor = this.fps < 28 ? this.slowFor + elapsed : 0;
      if (this.slowFor > 3) this.lighten();
    }
    let total = Math.min(elapsed, MAX_FRAME) * this.debug.speed;
    if (this.debug.paused) {
      // Frozen by the try-out tools: nothing moves, except one frame at a time when asked.
      if (this.debugSteps <= 0) {
        this.skyView?.update(this.camera, this.z, this.scene.height, 0);
        return this.drawDebug();
      }
      this.debugSteps -= 1;
      total = 1 / 60;
    }
    if (this.fade) this.stepFade(total);
    // A screen over the game (paused) keeps real time: its buttons and entrances are not hurried by a "2x".
    const real = total;
    if (this.gameSpeed !== 1 && !this.paused) total *= this.gameSpeed;
    if (this.slowLeft > 0 && !this.paused && !this.freezes.size) {
      // Counted in real time, so a freeze (0) still ends.
      const slowed = Math.min(elapsed, this.slowLeft);
      this.slowLeft -= slowed;
      if (elapsed > 0) total *= 1 - (1 - this.slowScale) * slowed / elapsed;
      if (this.slowLeft <= 0) this.slowScale = 1;
      if (total <= 0) {
        this.drawShade();
        return this.drawDebug();
      }
    }
    const steps = Math.max(1, Math.ceil(total / MAX_STEP));
    const profile = this.profile;
    // Navigation time is counted per frame (a frame may take more than one step).
    this.navMeter?.begin();
    for (let i = 0; i < steps; i++) {
      if (!profile && !this.encounterLog) {
        this.update(total / steps);
        continue;
      }
      const start = performance.now();
      this.update(total / steps);
      const took = performance.now() - start;
      if (this.encounterLog && this.mode.kind === 'play' && !this.paused) this.encounterLog.sample(this.entities, crowdGroup, (e) => (e.chasing?.alive ? e.chasing : null), took, total / steps);
      if (!profile) continue;
      profile.steps += 1;
      profile.stepMs += took;
      profile.worst = Math.max(profile.worst, took);
      this.profileSamples?.add('simulation step', took);
    }
    let t = profile ? performance.now() : 0;
    if (this.physics) this.drawPhysics();
    this.drawHealthBars();
    this.drawSightCones();
    if (profile) t = this.lap('frame: joints and health bars', t);
    const still = this.paused || this.freezes.size > 0;
    this.skyView?.update(this.camera, this.z, this.scene.height, still ? 0 : total);
    this.weather.update(still ? 0 : total, this.camera, this.z);
    if (profile) t = this.lap('frame: sky and weather', t);
    this.drawShade();
    if (profile) t = this.lap('frame: darkness and lights', t);
    this.tutorials.draw(Math.min(elapsed, MAX_FRAME));
    if(this.paused || this.frozen){if(this.toast)this.toast.view.visible=false;}else this.stepToast(Math.min(total, real));
    this.drawDebug();
    if (profile) profile.frames += 1;
  }

  /**
   * Starts measuring how long each part of a step takes (the performance budget, Phase 5; scripts/stress.smoke.mjs).
   * Measuring costs a little time itself, so it is off unless asked for.
   */
  startProfile(): void {
    this.profile = { steps: 0, frames: 0, stepMs: 0, worst: 0, ms: {} };
    this.profileSamples = new ProfileSamples();
    this.navMeter = new NavMeter();
    if (this.nav) this.nav.meter = this.navMeter;
  }

  /** Stops optional timing and releases its finite sample history. Encounter logging is a separate opt-in. */
  stopProfile(): void {this.profile=null;this.profileSamples=null;this.navMeter=null;if(this.nav)this.nav.meter=null;}

  /** A CPU-only operation timed outside update, e.g. explicit lab render/serialization. */
  recordProfile(name: 'render submission' | 'observation projection', ms:number):void {this.profileSamples?.add(name,ms);}

  /** Starts the encounter measurements (src/runtime/encounter.ts): crowd, overlap, pressure, spawns, attacks. */
  startEncounterLog(): void {
    this.encounterLog = new EncounterLog();
  }

  /** One object's attack as the lab shows it (phase, slot held, turns had), or null if it has none (milestone 2, B). */
  attackOf(e: Entity): ReturnType<typeof attackSummary> {
    return attackSummary(e);
  }

  /** The encounter measurements since the last reading (null when they are off); each reading starts a new stretch. */
  readEncounter(): EncounterReading | null {
    return this.encounterLog?.read() ?? null;
  }

  /** The encounter measurements being collected, for the parts of the engine that report into them. */
  get encounters(): EncounterLog | null {
    return this.encounterLog;
  }

  /** What was measured since startProfile: milliseconds per part (summed), and per step on average and at worst. */
  readProfile(): Profile | null {
    return this.profile && { ...this.profile, ms: { ...this.profile.ms }, distributions:this.profileSamples?.read() };
  }

  private lap(part: string, since: number): number {
    const now = performance.now();
    this.profile!.ms[part] = (this.profile!.ms[part] ?? 0) + (now - since);
    this.profileSamples?.add(part,now-since);
    return now;
  }

  /** Edit mode: lets every particle stream run, and moves the particles along. */
  private animateParticles(dt: number): void {
    for (const e of this.entities) {
      for (const b of e.def.behaviors) if (b.type === 'particles') this.stream(e, b, dt);
    }
    this.stepParticles(dt);
  }

  /** Lets out as many particles as a stream has due. */
  stream(e: Entity, b: ParticlesBehavior, dt: number): void {
    e.emitIn -= dt;
    for (let n = 0; e.emitIn <= 0 && n < 8; n++) {
      e.emitIn += 1 / Math.max(0.2, b.rate);
      this.emit(e, b);
    }
    if (e.emitIn < 0) e.emitIn = 0;
  }

  /** One particle of a stream, drawn as its kind looks. */
  private emit(e: Entity, b: ParticlesBehavior): void {
    if (this.particles.length >= MAX_PARTICLES) return;
    const p = spawnParticle(b, this.boxOf(e), this.particlePool.pop(), this.vfx.random);
    const layer = this.layerOf(e);
    if (p.behind && e.view.parent === layer) layer.addChildAt(p.view, layer.getChildIndex(e.view));
    else layer.addChild(p.view);
    this.particles.push(p);
  }

  /** Moves particles along: they fly, fall or rise, drift, turn, change size and fade away. */
  private stepParticles(dt: number): void {
    // Finished particles give their view back to the pool (D): no Graphics is made or destroyed per particle once
    // the pool is warm. The list is compacted in place.
    let w = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      advanceParticle(p, dt);
      if (p.life > 0) this.particles[w++] = p;
      else this.releaseParticleView(p.view);
    }
    this.particles.length = w;
    for (const f of this.floats) {
      f.life -= dt;
      const age = f.span - f.life;
      // Pops up bigger than its size and settles, rises fast then slower, and fades at the end.
      f.view.scale.set(age < 0.12 ? 0.4 + (age / 0.12) * 0.9 : age < 0.24 ? 1.3 - ((age - 0.12) / 0.12) * 0.3 : 1);
      f.view.y = f.from - 110 * (1 - (1 - Math.min(1, age / f.span)) ** 2);
      f.view.alpha = Math.min(1, (f.life / f.span) * 2.5);
      if (f.life <= 0) {
        f.view.removeFromParent();
        if (this.floatPool.length < 24) this.floatPool.push(f.view);
        else f.view.destroy();
      }
    }
    this.floats = this.floats.filter((f) => f.life > 0);
  }

  private releaseParticleView(g: Graphics): void {
    if (g.destroyed) return;
    if (this.particlePool.length < MAX_PARTICLES) {
      resetParticleView(g);
      this.particlePool.push(g);
    } else g.destroy();
  }

  /** Words that pop up over an object and float away. */
  floatText(e: Entity, text: string, color: string, size: number): void {
    // One style per look, kept (at most 32), and pooled views (D resource policy: combat text makes no new style or
    // Text per number once warm).
    const font = this.project.meta.fontFamily;
    const key = `${font}|${color}|${size}`;
    let style = this.floatStyles.get(key);
    if (!style) {
      if (this.floatStyles.size >= 32) {
        const [oldest, old] = this.floatStyles.entries().next().value!;
        this.floatStyles.delete(oldest);
        // A style still used by a floating text is left to it (it is small); only the cache lets go.
        if (!this.floats.some((f) => f.view.style === old) && !this.floatPool.some((v) => v.style === old)) old.destroy();
      }
      style = new TextStyle({
        fontFamily: [font, FALLBACK_FONT, 'sans-serif'],
        fontSize: size,
        fontWeight: 'bold',
        fill: color,
        stroke: { color: shadeOf(color, -0.6), width: Math.max(3, Math.round(size / 8)), join: 'round' },
        dropShadow: { color: '#000000', alpha: 0.4, blur: 2, distance: Math.max(2, size / 16), angle: Math.PI / 2 },
        padding: Math.ceil(size * 0.4),
      });
      this.floatStyles.set(key, style);
    }
    const view = this.floatPool.pop() ?? new Text({ text: '', style });
    view.style = style;
    view.text = text;
    view.alpha = 1;
    view.anchor.set(0.5, 1);
    const box = this.boxOf(e);
    view.position.set(box.x + box.width / 2, box.y);
    view.scale.set(0.4);
    this.layerOf(e).addChild(view);
    this.floats.push({ view, life: 1, span: 1, from: box.y });
  }


  /** Puts the scene's colour treatment and vignette in place. */
  applyLook(): void {
    const matrix = lookMatrix(this.look);
    const filters: Filter[] = [];
    if (matrix) {
      this.lookFilter.matrix = matrix as typeof this.lookFilter.matrix;
      filters.push(this.lookFilter);
    }
    // Bloom: bright parts spill a soft glow over their surroundings.
    if (this.scene.bloom && !this.light) {
      // Only the brightest parts glow, and gently, so a bright sky is not washed out.
      this.bloomFilter ??= new AdvancedBloomFilter({ threshold: 0.84, bloomScale: 0.55, brightness: 1, blur: 5, quality: 5 });
      filters.push(this.bloomFilter);
    }
    // An old screen: big pixels always (they cost nothing); the arcade screen and old film not on a slow phone.
    const retro = this.scene.retro ?? 'none';
    const wanted = retro === 'pixel' ? PixelateFilter : retro === 'crt' && !this.light ? CRTFilter : retro === 'film' && !this.light ? OldFilmFilter : null;
    if (!wanted) this.retroFilter = null;
    else if (!(this.retroFilter instanceof wanted)) {
      this.retroFilter = retro === 'pixel' ? new PixelateFilter(6)
        : retro === 'crt' ? new CRTFilter({ curvature: 1, lineWidth: 2, lineContrast: 0.2, noise: 0.06, vignetting: 0 })
        : new OldFilmFilter({ sepia: 0.45, noise: 0.18, scratch: 0.4, scratchDensity: 0.3, vignetting: 0.3 });
    }
    if (this.retroFilter) filters.push(this.retroFilter);
    filters.push(...this.waves.map((w) => w.filter));
    // The user's effects on everything the player sees (item 4), after the look.
    filters.push(...this.placeEffects.all.map((x) => x.filter));
    this.scenery.filters = filters;
    const { width, height } = this.view;
    this.vignette.visible = Boolean(this.scene.vignette);
    this.vignette.width = width;
    this.vignette.height = height;
  }

  /**
   * Draws the scene's darkness: a dark sheet over the world with a soft hole
   * cut out around every object that gives light, and a glow in the light's
   * colour. While editing it is shown at half strength, so the scene can still be worked on.
   */
  private drawShade(): void {
    const dark = this.mode.kind === 'edit' ? this.darkness * 0.5 : this.darkness;
    this.glow.removeChildren().forEach((c) => c.destroy());
    if (dark <= 0.001) {
      this.shade.visible = false;
      return;
    }
    const { width: W, height: H } = this.view;
    if (!this.shadeTexture || this.shadeTexture.width !== W || this.shadeTexture.height !== H) {
      this.shadeTexture?.destroy(true);
      this.shadeTexture = RenderTexture.create({ width: W, height: H });
    }
    this.lightTexture ??= softSpot(256, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)', 0.25);
    const layer = this.shadeLayer;
    // The dark sheet stays; the lights cut into it are made afresh each frame.
    if (layer.children.length > 1) layer.removeChildren(1).forEach((c) => c.destroy());
    if (layer.children.length === 0) layer.addChild(new Graphics());
    // Past the screen's edges by a margin, so blurring soft shadows never lightens the edges.
    (layer.children[0] as Graphics).clear().rect(-48, -48, W + 96, H + 96).fill({ color: '#05081a', alpha: dark });
    const z = this.z;
    const origin = this.hudOrigin();
    this.lit = [];
    /** The softest edge asked for by a light whose shadows are drawn this frame (item 5). */
    let soft = 0;
    for (const e of this.entities) {
      if (!e.alive || (!e.visible && this.mode.kind === 'play')) continue;
      for (const b of e.def.behaviors) {
        if (b.type !== 'light') continue;
        const fixed = Boolean(e.def.fixed);
        const centre = { x: e.x + e.width / 2, y: e.y + e.height / 2 };
        const at = fixed ? { x: origin.x + centre.x * this.hudZ, y: origin.y + centre.y * this.hudZ } : { x: (centre.x - this.camera.x) * z, y: (centre.y - this.camera.y) * z };
        const flicker = b.flicker ? 1 + 0.07 * Math.sin(this.time * 13 + e.homeX) + 0.04 * Math.sin(this.time * 7.3 + e.homeY) : 1;
        const size = b.radius * 2 * (fixed ? this.hudZ : z) * flicker;
        // Walls in the way: the light reaches only as far as it can see, and what is behind them stays dark.
        const walls = b.shadowTag && !fixed && !this.light
          ? this.entities.filter((o) => o !== e && o.alive && o.visible && !o.def.fixed && o.def.tags.includes(b.shadowTag!))
          : [];
        const points = walls.length ? lightPolygon(centre.x, centre.y, b.radius * flicker, walls) : null;
        // Shadows only so long (item 5): the light reaches on past their ends.
        const beyond = points && b.shadowLength ? lightBeyond(centre.x, centre.y, b.radius * flicker, walls, b.shadowLength) : [];
        if (points) this.lit.push({ id: e.def.id, points, beyond });
        // (Pieces lit again meet the rest along hairlines: a touch of blur, at least, hides them.)
        if (points) soft = Math.max(soft, b.shadowSoftness ?? 0, beyond.length ? 1.5 : 0);
        const spot = (scale: number) => {
          if (!points) {
            const s = new Sprite(this.lightTexture!);
            s.anchor.set(0.5);
            s.position.set(at.x, at.y);
            s.width = s.height = size * scale;
            return s;
          }
          // The light's soft circle, painted only inside what it can see.
          const side = size * scale;
          const texture = this.lightTexture!;
          const onScreen = (list: number[]) => list.map((v, i) => (i % 2 === 0 ? (v - this.camera.x) * z : (v - this.camera.y) * z));
          const fill = { texture, textureSpace: 'global' as const, matrix: new Matrix().scale(side / texture.width, side / texture.height).translate(at.x - side / 2, at.y - side / 2) };
          const g = new Graphics().poly(onScreen(points)).fill(fill);
          for (const piece of beyond) g.poly(onScreen(piece)).fill(fill);
          return g;
        };
        const hole = spot(1);
        hole.blendMode = 'erase';
        layer.addChild(hole);
        if (b.color.toLowerCase() !== '#ffffff') {
          const tint = spot(0.8);
          tint.tint = b.color;
          tint.alpha = 0.2 * dark;
          tint.blendMode = 'add';
          this.glow.addChild(tint);
        }
      }
    }
    // Soft shadows (item 5): the dark sheet with its lit holes, blurred, so a shadow darkens gradually.
    if (soft > 0) {
      this.shadeBlur ??= new BlurFilter({ strength: 8, quality: 3 });
      this.shadeBlur.strength = soft * z;
      layer.filters = [this.shadeBlur];
    } else layer.filters = [];
    this.app.renderer.render({ container: layer, target: this.shadeTexture, clear: true });
    this.shade.texture = this.shadeTexture;
    this.shade.position.set(0, 0);
    this.shade.visible = true;
  }

  /** The editor's try-out tools: freeze, slow down, show the shapes that touch. */
  setDebug(settings: Partial<DebugSettings>): void {
    this.debug = { ...this.debug, ...settings };
    if (this.debug.speed <= 0) this.debug.speed = 1;
    this.drawDebug();
  }

  /** While frozen, plays exactly one frame (a sixtieth of a second). */
  stepFrame(): void {
    if (this.debug.paused) this.debugSteps += 1;
  }

  getDebug(): DebugInfo {
    return {
      variables: Object.fromEntries([...this.variables, ...this.textVariables]),
      log: this.ruleLog.map((entry) => ({ ...entry })),
      time: this.time,
      fps: Math.round(this.fps),
      objects: this.entities.filter((e) => e.alive).length,
      ...this.debug,
    };
  }

  /** Outlines the shape of every object as it counts for touching: green for real physics, orange for what it stands on, blue for simple bodies. */
  private drawDebug(): void {
    const g = this.debugView.clear();
    if (!this.debug.shapes || this.mode.kind !== 'play') return;
    const z = this.z;
    const origin = this.hudOrigin();
    for (const e of this.entities) {
      if (!e.alive || !e.visible) continue;
      const fixed = Boolean(e.def.fixed);
      const at = (p: Point) => (fixed ? { x: origin.x + p.x * this.hudZ, y: origin.y + p.y * this.hudZ } : { x: (p.x - this.camera.x) * z, y: (p.y - this.camera.y) * z });
      const scale = fixed ? this.hudZ : z;
      const kinds = e.def.behaviors.map((b) => b.type);
      const color = this.physics?.moves(e) ? '#00e676' : kinds.includes('physics') || this.physics?.firm(e) ? '#ff9100' : kinds.includes('body') ? '#40c4ff' : '#ffffff';
      const box = this.boxOf(e);
      const inset = e.def.hitboxInset ?? 0;
      if (e.def.round) {
        const c = at({ x: e.x + e.width / 2, y: e.y + e.height / 2 });
        g.circle(c.x, c.y, Math.max(1, (Math.min(e.width, e.height) / 2 - inset) * scale));
      } else if (e.def.visual.kind !== 'text' && Math.abs(Math.sin(e.angle)) > 0.001) {
        const corners = cornersOf(e, inset).map(at);
        g.poly(corners.flatMap((p) => [p.x, p.y]));
      } else {
        const p = at({ x: box.x + inset, y: box.y + inset });
        g.rect(p.x, p.y, Math.max(1, (box.width - inset * 2) * scale), Math.max(1, (box.height - inset * 2) * scale));
      }
      g.stroke({ width: 2, color, alpha: color === '#ffffff' ? 0.5 : 0.95 });
    }
  }

  /** One scene fades out, the next is loaded behind the black, and it fades in. */
  private stepFade(dt: number): void {
    const fade = this.fade!;
    fade.left -= dt;
    if (fade.phase === 'out') {
      this.curtain.alpha = 1 - Math.max(0, fade.left) / FADE_OUT;
      if (fade.left > 0) return;
      if (this.nextScene !== null) this.loadScene(this.nextScene);
      this.fade = { phase: 'in', left: FADE_IN };
    } else {
      this.curtain.alpha = Math.max(0, fade.left) / FADE_IN;
      if (fade.left <= 0) this.fade = null;
    }
  }

  /** Goes to the scene a rule asked for, if one did: at once, or by starting the fade. */
  private changeScene(): void {
    if (this.nextScene === null) return;
    if (this.project.meta.transition === 'none') this.loadScene(this.nextScene);
    else if (!this.fade) this.fade = { phase: 'out', left: FADE_OUT };
  }

  private endFade(): void {
    this.fade = null;
    this.curtain.alpha = 0;
  }

  /** Stops the game and removes it from the page. */
  destroy(): void {
    this.destroyed=true;
    this.stopProfile();
    this.clearToasts();
    this.contacts.clear();
    this.swept.clear();
    this.overlaps.clear();
    this.ownRules=new WeakMap();
    this.cancelInputs(false);
    this.pointerBindings.clear();
    this.lastPointer = this.tapPointer = null;
    setMusic(null);
    for (const field of this.inputs.values()) field.remove();
    this.inputs.clear();
    this.cleanup.forEach((fn) => fn());
    this.releaseAudioClock?.();
    this.releaseAudioClock = null;
    this.vfx.destroy();
    for (const g of this.particlePool.splice(0)) g.destroy();
    for (const t of this.floatPool.splice(0)) t.destroy();
    this.app.destroy({ removeView: true }, { children: true, context: true });
    // After the texts that used them are gone.
    for (const style of this.floatStyles.values()) style.destroy();
    this.floatStyles.clear();
  }

  /**
   * Replaces the game being shown, keeping the same canvas. The editor calls
   * this after every change. Throws, and keeps the previous game, if the new
   * project is not playable.
   */
  async setProject(project: GameProject): Promise<void> {
    assertPlayable(project);
    await this.loadImages(project);
    this.clearToasts();

    const sizeChanged =
      project.meta.width !== this.project.meta.width || project.meta.height !== this.project.meta.height;
    this.project = project;
    this.endFade();
    if (sizeChanged) {
      this.view = { width: project.meta.width, height: project.meta.height };
      this.app.renderer.resize(project.meta.width, project.meta.height);
      this.fitToMount(false);
    }
    this.resetVariables(true);
    // While editing, the view stays where the user left it instead of jumping back.
    this.loadScene(this.sceneFor(this.mode).id, this.mode.kind === 'edit');
  }

  setMode(mode: GameMode): void {
    const was = this.mode;
    if (was.kind === 'edit') this.editView = { scene: this.scene.id, x: this.camera.x, y: this.camera.y };
    const sameScene = mode.kind === 'edit' && was.kind === 'edit' && mode.scene === was.scene;
    this.mode = mode;
    // Every try-out starts running at normal speed, with a fresh list of the rules that ran.
    this.debug = { paused: false, speed: 1, shapes: false };
    this.debugSteps = 0;
    this.ruleLog = [];
    this.ruleIntelligence.clear();
    this.gameplayIntelligence.clear();
    this.debugView.clear();
    this.endFade();
    this.soundOn = true;
    this.resetVariables(true);
    this.loadScene(this.sceneFor(mode).id, sameScene);
    // Back from a try-out: show the place that was being worked on, not the start of the scene.
    if (mode.kind === 'edit' && was.kind === 'play' && this.editView?.scene === this.scene.id) {
      this.setCamera(this.editView.x, this.editView.y);
      this.drawOverlay();
    }
  }

  /** Outlines objects in edit mode. Pass null to clear the outline. */
  setSelection(selection: string | string[] | null): void {
    const ids = selection === null ? [] : typeof selection === 'string' ? [selection] : selection;
    if (ids.length === this.selected.length && ids.every((id, i) => id === this.selected[i])) return;
    const id = ids.at(-1) ?? null;
    const isPrefab = (x: string | null) => this.scene.prefabs.some((p) => p.id === x);
    // A selected prefab is not in the scene, so a sample of it is shown; that needs a rebuild.
    const rebuild = this.mode.kind === 'edit' && (isPrefab(this.selection) || isPrefab(id));
    this.selected = ids;
    this.selection = id;
    if (rebuild) {
      // A drag may have begun with the same click that changed the selection; carry it over.
      const drag = this.editDrag;
      this.loadScene(this.scene.id, true);
      const again = (old: Entity) => this.entities.find((e) => e.def === old.def);
      if (drag?.kind === 'move') {
        const items = drag.items.flatMap((item) => {
          const entity = again(item.entity);
          return entity ? [{ ...item, entity }] : [];
        });
        this.editDrag = items.length > 0 ? { ...drag, items } : null;
      } else if (drag?.kind === 'resize') {
        const entity = again(drag.entity);
        this.editDrag = entity ? { ...drag, entity } : null;
      } else {
        this.editDrag = drag;
      }
    }
    if (this.mode.kind === 'edit' && !this.editDrag && ids.length === 1) this.bringSelectionIntoView();
    this.drawOverlay();
  }

  getView(): EditView {
    return { zoom: this.zoom, tool: this.tool, grid: this.grid, brush: this.brush };
  }

  /** Edit mode: changes the zoom, the tool or the grid. Zooming keeps the middle of the view where it is. */
  setView(view: Partial<EditView>): void {
    if (view.screen !== undefined && view.screen !== this.editScreen) {
      this.editScreen = view.screen;
      for (const e of this.entities) this.syncView(e);
    }
    if (view.tool) this.tool = view.tool;
    if (view.grid !== undefined) this.grid = view.grid;
    if (view.brush !== undefined) this.brush = view.brush;
    if (view.zoom !== undefined && view.zoom !== this.zoom) this.zoomTo(view.zoom);
    else this.drawOverlay();
  }

  /** Edit mode: zooms out until the whole world, and a little around it, can be seen. */
  fitWorld(): void {
    const { width, height } = this.view;
    this.zoom = clamp(Math.min(width / (this.scene.width * 1.12), height / (this.scene.height * 1.12)), MIN_ZOOM, MAX_ZOOM);
    this.setCamera((this.scene.width - width / this.zoom) / 2, (this.scene.height - height / this.zoom) / 2);
    this.drawOverlay();
    this.options.onView?.(this.getView());
  }

  /** The middle of what is on view, in world pixels: where a newly added object should appear. */
  viewCentre(): Point {
    const { width, height } = this.view;
    return { x: Math.round(this.camera.x + width / this.z / 2), y: Math.round(this.camera.y + height / this.z / 2) };
  }

  /** The zoom of the world in force: the editor's while editing, the camera's while playing. */
  get z(): number {
    return this.mode.kind === 'edit' ? this.zoom : this.playZoom;
  }

  /** The zoom of things fixed to the screen: the editor's while editing; while playing they never zoom. */
  private get hudZ(): number {
    return this.mode.kind === 'edit' ? this.zoom : 1;
  }

  /** Changes the zoom, keeping the world point under `anchor` (a point on the screen) where it is. */
  private zoomTo(zoom: number, anchor?: Point): void {
    const { width, height } = this.view;
    const at = anchor ?? { x: width / 2, y: height / 2 };
    const next = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
    const world = { x: at.x / this.zoom + this.camera.x, y: at.y / this.zoom + this.camera.y };
    this.zoom = next;
    this.setCamera(world.x - at.x / next, world.y - at.y / next);
    this.drawOverlay();
    this.options.onView?.(this.getView());
  }

  /** Edit mode: where the phone-sized frame that holds screen-fixed objects sits on the canvas. At zoom 1 it is the canvas. */
  private hudOrigin(): Point {
    const { width, height } = this.view;
    return { x: (width - width * this.hudZ) / 2, y: (height - height * this.hudZ) / 2 };
  }

  /** Runtime facts/heuristics only; no claim that a game is unwinnable or unfun. */
  readQualityDiagnostics() {
    const rows:{code:string;severity:'warning'|'note';scene:string;path:string;observed:string|number;expected:string;suggestion:string}[]=[];
    const add=(code:string,path:string,observed:string|number,expected:string,suggestion:string,severity:'warning'|'note'='warning')=>rows.push({code,severity,scene:this.scene.id,path,observed,expected,suggestion});
    if(this.swept.stats.rejectedCallbacks)add('runtime.collision-callback-rejected','collision.callbacks',this.swept.stats.rejectedCallbacks,'requested callbacks admitted within finite limits','Inspect collision.recent reasons; reduce simultaneous casts or fix called-rule names. Rejected callbacks do not reserve hit-once state.');
    if(this.swept.stats.truncated)add('runtime.collision-result-truncated','collision.results',this.swept.stats.truncated,'bounded query results cover the intended attack','Narrow hitTag/mask or split the intended region; keep max64 results.');
    if(this.overlaps.stats.overflow)add('runtime.overlap-capacity','collision.overlap',this.overlaps.stats.overflow,'at most1024 pairs per state','Narrow overlap groups or use a less crowded hit region.');
    const v=this.vfx.read();
    if(v.warnings.unrepresented)add('runtime.essential-warning-unrepresented','vfx.warnings',v.warnings.unrepresented,'every gameplay-critical warning represented','Reduce simultaneous attacking sources or make critical warning geometry simpler; preserve warning reserve.');
    if(v.dropped.effects)add('runtime.decorative-budget','vfx.effects',v.dropped.effects,'decorative admission within finite effect budget','Inspect requested/admitted counts and visual clutter before reducing decorative bursts. This is not a quality score.','note');
    const conflicts=this.inputConflicts();if(conflicts.length)add('runtime.input-gate-conflict','onboarding.inputGates',conflicts.slice(0,3).join('; ').slice(0,360),'tutorial/sequence gate intersection leaves intended controls available','Inspect onboarding.inputBlocked and owner-specific allow references.');
    if(this.notificationStats.deferred)add('runtime.hud-notice-deferred','notifications.placement',this.notificationStats.deferred,'notification fits without obscuring essential UI','Inspect reserved HUD/tutorial/warning geometry or issue fewer notifications. Deferral is intentional.','note');
    const onboarding=this.readOnboarding();if(onboarding?.notes.length)add('runtime.onboarding-note','onboarding.notes',onboarding.notes.slice(-3).join('; ').slice(0,360),'bounded sequence/tutorial lifecycle completes as declared','Inspect selected onboarding notes and ended reason before editing the lesson.','note');
    return {kind:'runtime facts and heuristic notes',limit:12,details:rows.slice(0,12),groups:Object.fromEntries(rows.map(r=>[r.code,1])),truncated:rows.length>12};
  }

  /** Small JSON projection for the official lab; getState remains compatible for editor callers. */
  observationState() {
    return {scene:this.scene.id,time:this.time,paused:this.paused,camera:{...this.camera},variables:Object.fromEntries([...this.variables,...this.textVariables]),dialogue:this.dialogue?{speaker:this.dialogue.speaker,text:this.dialogue.text,shown:this.dialogueShown()}:null};
  }

  /** Snapshot counters only: no retained internal objects, no profiler/nav-meter reset. */
  readResources() {
    const live=this.entities.filter(e=>e.alive),vfx=this.vfx.read(),nav=this.nav?.resources()??null;
    const overlap=this.overlaps.resources([...this.scene.rules,...(this.project.customBehaviors??[]).flatMap(b=>b.rules)],live);
    const running=(n:number)=>this.destroyed?0:n;
    return {
      destroyed:this.destroyed,
      active:{entities:running(live.length),spawned:running(live.filter(e=>e.spawned).length),pendingSpawns:running(this.pendingSpawns.length),timers:running(this.waiting.length),sequences:running(this.sequences.running),tutorials:running(this.tutorials.isActive?1:0),inputGates:running(this.gates.size),freezes:running(this.freezes.size),pointers:running(this.pointers.size),collisionCallbacks:running(this.swept.pendingCallbacks()),overlap:this.destroyed?{...overlap,states:0,pairs:0}:overlap,particles:running(this.particles.length),audioVoices:audioState().voices},
      pooled:{particles:this.particlePool.length,floatTexts:this.floatPool.length,vfx:{...vfx.pools}},
      cached:{textures:this.textures.size,floatStyles:this.floatStyles.size,navigation:nav},
      retained:{entities:this.entities.length,timers:this.waiting.length,sequences:this.sequences.running,tutorials:this.tutorials.isActive?1:0,inputGates:this.gates.size,freezes:this.freezes.size,overlap:{states:overlap.states,pairs:overlap.pairs},particles:this.particles.length,tweens:this.tweens.length+this.propTweens.length,pointerBindings:[...this.pointerBindings.values()].reduce((n,m)=>n+m.size,0)},
      notifications:this.readNotifications(),
      vfx:{particles:vfx.particles,shapes:vfx.shapes,ghosts:vfx.ghosts,trails:vfx.trails,samples:vfx.samples,effects:vfx.effects,pending:vfx.pending,essentialWarnings:vfx.warnings.active,unrepresentedWarnings:vfx.warnings.unrepresented},
      renderer:{canvasDestroyed:this.destroyed,countsOnly:true,stageChildren:this.destroyed?0:this.app.stage.children.length,entityViews:live.filter(e=>!e.view.destroyed).length},
      memory:{navigationEstimatedKB:nav?.memoryKB??0,measuredJSHeapBytes:null,heapStatus:'not collected by runtime; use a separate CDP memory experiment when justified',rendererBytes:null},
      ownership:'Game-owned active counters stop at destroy; retained data may persist while a caller retains the Game. audioVoices is module-global, not Game-owned. Counts are not GPU memory.'
    };
  }

  getState(): GameState {
    return {
      mode: this.mode.kind,
      scene: this.scene.id,
      time: this.time,
      variables: Object.fromEntries([...this.variables, ...this.textVariables]),
      lists: Object.fromEntries([...this.lists].map(([name, items]) => [name, [...items]])),
      selection: this.selection,
      selected: [...this.selected],
      zoom: this.zoom,
      playZoom: this.playZoom,
      music: this.musicNow(),
      camera: { ...this.camera },
      particles: this.particles.length,
      look: this.look,
      darkness: this.darkness,
      sky: this.skyView ? (this.scene.sky ?? null) : null,
      shaking: this.shakeLeft > 0,
      paused: this.paused,
      soundOn: this.soundOn,
      fading: this.fade !== null,
      light: this.light,
      bag: this.carried(),
      flights: this.flights.length,
      weather: this.weather.state(),
      retro: this.retroFilter ? (this.scene.retro ?? 'none') : 'none',
      waves: this.waves.length,
      vfx: this.vfx.read(),
      liquidFrame: this.liquidTiles.length ? this.liquidFrame : -1,
      focus: this.focus ? this.focus.entity.def.id : null,
      dialogue: this.dialogue ? { speaker: this.dialogue.speaker, text: this.dialogue.text, shown: this.dialogueShown() } : null,
      achievements: this.achievements(),
      toast: this.toast ? (this.toast.view.getChildAt(1) as Text).text : null,
      top: this.topScores(),
      punch: this.scenery.scale.x,
      shakeAt: { ...this.shakeOffset },
      lit: this.lit.map((l) => ({ id: l.id, points: [...l.points], beyond: l.beyond.map((p) => [...p]) })),
      floats: this.floats.map((f) => ({ text: f.view.text, x: f.view.x, y: f.view.y, alpha: f.view.alpha })),
      entities: this.entities.map((e) => ({
        id: e.def.id,
        tags: e.def.tags,
        visible: e.visible,
        opacity: e.opacity * e.fade,
        frame: e.frame,
        flipped: e.facing < 0,
        anim: e.anim,
        scale: e.scale,
        health: e.health,
        grounded: e.grounded,
        vx: e.vx,
        vy: e.vy,
        angle: e.angle,
        values: Object.fromEntries(e.values),
        ...(e.def.visual.kind === 'text' ? { text: (e.view as Text).text } : {}),
        color: e.color,
        image: e.image,
        flashing: e.flash !== null,
        path: e.path.length,
        stretch: e.squash ? 1 + (e.squash.y - 1) * (e.squash.left / e.squash.span) : 1,
        effects: e.fx.length,
        ...this.boxOf(e),
      })),
    };
  }

  /** A touch at a point on the screen, in design pixels (the middle if omitted). For tests and keyboards. */
  tap(x = this.view.width / 2, y = this.view.height / 2): void {
    if (this.mode.kind !== 'play') return;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const pointer = this.readPointer(0, { x, y, startX: x, startY: y, startedAt: this.inputNow(), drag: null });
    this.tapPointer = this.lastPointer = pointer;
    this.taps.push({ x, y, pointer });
    this.lastTap = { x, y };
  }

  // ── Setup ────────────────────────────────────────────────────────────────

  private sceneFor(mode: GameMode): Scene {
    const id = mode.scene ?? this.project.startScene;
    return this.project.scenes.find((s) => s.id === id) ?? this.project.scenes[0];
  }

  /** The outline of an object's picture (or the part of it a crop shows), worked out once per picture. */
  private readonly outlines = new Map<string, { x: number; y: number }[] | null>();
  private outlineOf(e: Entity): { x: number; y: number }[] | null {
    const v = e.def.visual;
    if (v.kind !== 'image') return null;
    const asset = e.image ?? v.asset;
    const crop = v.crop;
    const key = crop ? `${asset}:${crop.x}:${crop.y}:${crop.w}:${crop.h}` : asset;
    if (!this.outlines.has(key)) {
      const resource = this.textures.get(asset)?.texture.source.resource as CanvasImageSource | undefined;
      this.outlines.set(key, resource ? traceOutline(resource, crop) : null);
    }
    return this.outlines.get(key)!;
  }

  private async loadImages(project: GameProject): Promise<void> {
    await Promise.all(
      Object.entries(project.assets).map(async ([id, asset]) => {
        if (asset.type === 'sound') return [asset.src, ...(asset.variants ?? [])].forEach(preloadClip);
        if (asset.type !== 'image' || this.textures.get(id)?.src === asset.src) return;
        const img = new Image();
        img.src = asset.src;
        await img.decode();
        const texture = Texture.from(img);
        // Pixel art keeps its hard edges however much it is scaled.
        if (asset.pixel) texture.source.scaleMode = 'nearest';
        this.textures.set(id, { src: asset.src, texture });
      }),
    );
  }

  /** Puts variables back to their starting values. Saved ones keep what is stored on the device unless `includeSaved`. */
  resetVariables(includeSaved: boolean): void {
    if (includeSaved) {
      this.variables.clear();
      this.textVariables.clear();
    }
    for (const l of this.project.lists ?? []) this.lists.set(l.name, [...l.initial]);
    for (const v of this.project.textVariables ?? []) {
      if (v.saved && !includeSaved) continue;
      let text = v.initial;
      if (v.saved) {
        try { text = localStorage.getItem(this.savedKey('#text.' + v.name)) ?? text; } catch { /* Storage unavailable. */ }
      }
      this.textVariables.set(v.name, text);
    }
    this.valuesChanged = true;
    for (const v of this.project.variables) {
      if (v.saved && !includeSaved) continue;
      this.variables.set(v.name, v.saved ? this.readSaved(v.name, v.initial) : v.initial);
    }
  }

  private loadScene(id: string, keepView = false): void {
    this.contacts.clear();
    this.swept.clear();
    this.overlaps.clear();
    this.ownRules=new WeakMap();
    this.ruleIntelligence.clear();
    this.scene = this.project.scenes.find((s) => s.id === id) ?? this.project.scenes[0];
    this.pointerControls=this.scene.rules.filter(r=>r.when.type==='pointer'&&r.when.target);
    this.nav = null;
    this.heroSeen = undefined;
    const backdrop = this.scene.background ?? this.project.meta.background;
    this.app.renderer.background.color = backdrop;
    // A little larger than the screen, so a shake never shows its edge.
    this.backdrop.clear().rect(-60, -60, this.view.width + 120, this.view.height + 120).fill(backdrop);
    // On a phone taller or wider than the game, the strips beside it take the scene's colour instead of standing out.
    this.mount.style.background = backdrop;
    // Effects first: their ghosts share drawings they do not own, so they are detached, not destroyed with the layers.
    this.vfx.clear();
    for (const layer of [this.world, this.hud]) {
      layer.removeChildren().forEach((child) => destroyTree(child));
    }
    // While playing, a painted tile map turns into the blocks it is made of; while editing it stays one object.
    const play = this.mode.kind === 'play';
    // Drawn in the order of their z (the same z: in the order of the list); see GameObject.z.
    this.entities = byDrawingOrder(this.scene.objects).flatMap((def) =>
      play && def.visual.kind === 'tiles' ? this.tileEntities(def, def.visual) : [this.createEntity(def, def.x, def.y)],
    );
    this.listChanged();
    this.entities.forEach((e) => this.layerOf(e).addChild(e.view));
    this.placeOnScreen(this.entities);
    this.healthBars = new Graphics();
    this.world.addChild(this.healthBars);
    this.prompt = null;
    this.useKeySet = null;
    this.interactFocus = null;
    this.interacted = [];
    // Guards' cones of sight, on the ground: over the floor and walls (what does nothing), under every one that acts.
    this.sightCones = new Graphics();
    const actors = this.entities.filter((e) => e.def.behaviors.length > 0 && e.view.parent === this.world).map((e) => this.world.getChildIndex(e.view));
    this.world.addChildAt(this.sightCones, actors.length ? Math.min(...actors) : this.world.children.length);
    this.slashes = new Graphics();
    this.world.addChild(this.slashes);
    // Coming through a door: whoever came is put at the door they arrive by, standing on its bottom edge.
    const arrival = this.arrival;
    this.arrival = null;
    const door = arrival && play ? this.entities.find((e) => e.def.tags.includes(arrival.at)) : undefined;
    if (arrival && door) {
      for (const e of this.entities) {
        if (e !== door && e.def.tags.includes(arrival.bring)) this.place(e, door.x + (door.width - e.width) / 2, door.y + door.height - e.height);
      }
    }
    this.playZoom = 1;
    this.zoomGlide = null;
    this.musicOverride = null;
    this.curtain.clear().rect(0, 0, this.view.width, this.view.height).fill('#000000');
    if (!this.fade) this.curtain.alpha = 0;
    this.landings = [];
    this.gravity = this.scene.gravity;
    // A scene with no physics in it pays nothing for the physics engine.
    const physical = [...this.scene.objects, ...this.scene.prefabs].flatMap((o) =>
      o.behaviors.filter((b): b is PhysicsBehavior | JointBehavior => b.type === 'physics' || b.type === 'joint'),
    );
    this.physics = play && physical.length > 0 ? new Physics<Entity>(this.scene.width, this.scene.height, physical) : null;
    if (this.physics) this.physics.outlineOf = (e) => this.outlineOf(e);
    this.physicsView.clear();
    this.physicsDrawn = false;
    // The painted backdrop goes behind the world, over the plain background colour.
    this.skyView?.destroy();
    this.skyView = null;
    if (this.scene.sky && this.scene.sky !== 'none') {
      this.skyView = new SkyView(this.scene.sky, this.view.width, this.view.height);
      this.scenery.addChildAt(this.skyView.container, 1);
    }
    this.darkness = clamp(this.scene.darkness ?? 0, 0, 1);
    this.weather.set(this.scene.weather ?? 'none', this.view.width, this.view.height);
    for (const f of this.floats.splice(0)) f.view.destroy();
    this.darknessGlide = null;
    this.look = this.scene.look ?? 'none';
    for (const place of EFFECT_PLACES) for (const x of this.placeEffects[place]) x.filter.destroy();
    this.placeEffects = { all: [], sky: [], world: [], screen: [] };
    for (const place of EFFECT_PLACES) this.placeEffects[place] = (this.scene.effects?.[place] ?? []).map((v) => this.liveEffect(v));
    this.effectGlides = [];
    this.applyLook();
    this.applyPlaceEffects();
    this.emitters = [...this.scene.objects, ...this.scene.prefabs].some((o) => o.behaviors.some((b) => b.type === 'particles'));
    this.stick.clear();
    this.hasStick = [...this.scene.objects, ...this.scene.prefabs].some((o) => o.behaviors.some((b) => b.type === 'steer' && b.control === 'stick'));

    // Burst pieces, and things flying into the bag, were children of the layers and went with them.
    this.particles = [];
    this.flights = [];
    this.bagDrag = null;
    this.tweens = [];
    this.openScreens.clear();
    this.propTweens = [];
    this.tweenEnds = [];
    this.attackEvents = [];
    for (const block of behaviorBlocks.values()) block.sceneStart?.(this);
    // Entrances (pop, slide, fade) start now that the old scene's tweens are gone.
    if (this.mode.kind === 'play') this.enterAll();
    this.died = [];
    this.rewards = 0;
    this.paused = false;
    this.cameraTravel = 0;
    this.shakeLeft = 0;
    this.slowLeft = 0;
    for (const w of this.waves.splice(0)) w.filter.destroy();
    if (this.dialogue) destroyTree(this.dialogue.view);
    this.dialogue = null;
    this.showTop(this.topScores());
    this.punch = null;
    this.focus = null;
    this.scenery.scale.set(1);
    this.shakeOffset.x = this.shakeOffset.y = 0;
    this.scenery.pivot.set(this.view.width / 2, this.view.height / 2);
    this.scenery.position.copyFrom(this.scenery.pivot);
    this.slowScale = 1;
    this.gameSpeed = 1;
    this.app.stage.position.set(0, 0);
    // The game's own mix (none for games made before it), and intensity back to the whole piece.
    configureAudio(this.project.meta.audio);
    this.releaseAudioClock?.();
    this.releaseAudioClock = setAudioClock(() => this.inputNow() / 1000);
    setMusicIntensity(100, 0);
    this.soundLog = [];
    // Music belongs to the game being played, never to the frozen picture in the editor.
    this.playMusic();

    this.time = 0;
    this.age = 0;
    this.started = false;
    this.nextScene = null;
    this.waiting = [];
    this.outbox = [];
    this.inbox = [];
    this.flushPointerEvents();
    this.taps = [];
    this.drops = [];
    this.swipes = [];
    this.keyTap = false;
    this.pressed.clear();
    this.padPressed = [];
    this.heldOver.clear();
    for (const [id, p] of this.pointers) this.heldOver.set(id, { x: p.x, y: p.y });
    this.pointers.clear();
    // While a gate filters this step's input, the fingers above were the filtered view: restoreGates sees this count
    // change and carries the rest over too (explicit, rather than guessing from an empty map).
    this.pointerBindings.clear();
    this.lastPointer = this.tapPointer = null;
    this.sceneSerial++;
    this.ruleClock.clear();
    this.ruleDone.clear();
    this.ruleTruth.clear();
    this.ruleHeld.clear();
    this.gone = [];
    this.undoSteps.length = 0;
    this.touching.clear();
    this.editDrag = null;

    this.controlTags = new Set();
    this.controlKind = new Map();
    for (const def of [...this.scene.objects, ...this.scene.prefabs]) {
      for (const b of def.behaviors) {
        if (b.type === 'jumper' && b.on === 'button') this.controlTags.add(b.buttonTag);
        if (b.type === 'walker' && b.control === 'buttons') this.controlTags.add(b.leftTag).add(b.rightTag);
        if (b.type === 'steer' && b.roll && b.rollTag) this.controlTags.add(b.rollTag);
        if (b.type === 'guard' && b.takedownTag) this.controlTags.add(b.takedownTag);
        // What kind of input each on-screen button is, for the gates (C4).
        if (b.type === 'jumper' && b.on === 'button') this.controlKind.set(b.buttonTag, 'jump');
        if (b.type === 'walker' && b.control === 'buttons') this.controlKind.set(b.leftTag, 'move').set(b.rightTag, 'move');
        if (b.type === 'steer') for (const tag of [b.leftTag, b.rightTag, b.upTag, b.downTag, b.roll ? b.rollTag : '']) if (tag) this.controlKind.set(tag, 'move');
        if (b.type === 'guard' && b.takedownTag) this.controlKind.set(b.takedownTag, 'tap');
      }
    }
    // Sequences and tutorials (C1–C5) belong to the scene: what ran in the scene before is let go here.
    this.gates.clear();
    this.gateKinds = new Set();
    // A reading freeze belongs to the scene's tutorial: a new scene (or a restart) never starts frozen.
    this.freezes.clear();
    if (this.mode.kind === 'play') {
      this.sequences.reset(this.scene.sequences);
      this.tutorials.reset(this.scene.tutorials);
    } else {
      this.sequences.reset(undefined);
      this.tutorials.reset(undefined);
    }

    if (this.mode.kind === 'edit') this.addSelectedPrefabSample();
    if (!keepView) {
      this.camera.x = this.camera.y = 0;
      this.followCameraTarget(true);
    }
    this.setCamera(this.camera.x, this.camera.y);
    this.entities.forEach((e) => this.syncView(e));
    this.refreshTexts(true);
    this.drawOverlay();
  }

  /** The music that should be playing: what a rule started, else the scene's own. */
  private musicNow(): string | null {
    const id = this.musicOverride ?? this.scene.music;
    return this.mode.kind === 'play' && id ? id : null;
  }

  /** Starts the music that belongs now, or stops whatever was playing if there is none or sound is off. */
  playMusic(fade?: number): void {
    const on = this.mode.kind === 'play' && this.project.sound && this.soundOn;
    const id = this.musicNow();
    if (!on || !id) return setMusic(null);
    // Music that comes with the engine is played from its parts (made the first time it is wanted).
    const asset = this.project.assets[id];
    const src = isBuiltinMusic(id) ? id : asset?.type === 'sound' ? asset.src : null;
    setMusic(src, src && id, fade, asset?.type === 'sound' ? { loop: asset.loop, volume: asset.volume } : {});
  }

  /**
   * The blocks a tile map is made of. Side-by-side cells of one kind in a row
   * become one long block, unless the kind is kept separate. Each block is an
   * object of its own that shares the map's id, so a rule about the map is about all of them.
   */
  private tileEntities(def: GameObject, tiles: TilesVisual): Entity[] {
    const made: Entity[] = [];
    const cell = Math.max(1, tiles.cell);
    tiles.rows.forEach((row, r) => {
      for (let c = 0; c < row.length; ) {
        const key = row[c];
        const kind = tiles.kinds[key];
        if (key === EMPTY_TILE || !kind) {
          c += 1;
          continue;
        }
        let run = 1;
        if (!kind.separate && !kind.slope) while (row[c + run] === key) run += 1;
        const block: GameObject = {
          id: def.id,
          name: def.name,
          x: def.x + c * cell,
          y: def.y + r * cell,
          width: run * cell,
          height: cell,
          visual: kind.autotile && !kind.slope
            ? { kind: 'rect', color: kind.color }
            : kind.asset && this.textures.has(kind.asset)
              ? { kind: 'image', asset: kind.asset, ...(run > 1 ? { repeat: 'x' as const } : {}) }
              : { kind: 'rect', color: kind.color },
          tags: [...new Set([...def.tags, ...kind.tags])],
          visible: def.visible,
          behaviors: [],
          ...(def.opacity !== undefined ? { opacity: def.opacity } : {}),
          ...(def.parallax !== undefined ? { parallax: def.parallax } : {}),
          ...(kind.slope ? { slope: kind.slope } : {}),
        };
        // An autotile set: each cell shows the picture for the neighbours it has (drawn in viewOf).
        if (kind.autotile && !kind.slope) {
          this.tilePictures.set(block, { cell, assets: Array.from({ length: run }, (_, i) => autotileAsset(kind, joinSides(tiles, r, c + i)) ?? '') });
        }
        // A material (and no picture of the user's own) is drawn cell by cell, each knowing which of its sides are open.
        if (kind.style && kind.style !== 'flat' && !(kind.asset && this.textures.has(kind.asset)) && !kind.slope) {
          const cells = Array.from({ length: run }, (_, i) => tileSides(tiles, r, c + i));
          this.tileLooks.set(block, { style: kind.style, cell, cells, variant: c + r * 3 });
        }
        made.push(this.createEntity(block, block.x, block.y));
        c += run;
      }
    });
    return made;
  }

  /** Edit mode: a selected prefab is drawn in the middle of the view so it can be seen and styled. */
  private addSelectedPrefabSample(): void {
    const prefab = this.scene.prefabs.find((p) => p.id === this.selection);
    if (!prefab) return;
    const { width, height } = this.view;
    const centre = prefab.fixed ? { x: width / 2, y: height / 2 } : this.viewCentre();
    const entity = this.createEntity(prefab, centre.x - prefab.width / 2, centre.y - prefab.height / 2);
    this.entities.push(entity);
    this.listChanged();
    this.layerOf(entity).addChild(entity.view);
  }

  createEntity(def: GameObject, x: number, y: number): Entity {
    const jumper = def.behaviors.find((b): b is JumperBehavior => b.type === 'jumper');
    const spawner = def.behaviors.find((b) => b.type === 'spawner');
    const launch = def.behaviors.find((b) => b.type === 'launch');
    const v = def.visual;
    const textures = (ids?: string[]) =>
      ids?.length ? ids.map((id) => this.textures.get(id)?.texture ?? Texture.EMPTY) : null;
    const animated = v.kind === 'image' && Boolean(v.frames?.length || v.moveFrames?.length || v.airFrames?.length || v.hurtFrames?.length || v.faces);
    const byValue = v.kind === 'image' ? v.frameBy : undefined;
    const view = this.createView(def);
    // A repeated picture cannot also be an animation.
    const frames = v.kind === 'image' && animated && !(view instanceof TilingSprite) && !(view instanceof NineSliceSprite) ? textures([v.asset, ...(v.frames ?? [])]) : null;
    const faces = frames && !byValue && v.kind === 'image' && v.faces ? v.faces : null;
    let [vx, vy] = launch?.type === 'launch' ? [launch.vx, launch.vy] : [0, 0];
    if (launch?.type === 'launch' && launch.toward && launch.toward !== 'fixed') {
      // Aimed: toward where the screen was last touched, or toward the nearest object of a group.
      const from = { x: x + def.width / 2, y: y + def.height / 2 };
      let to: Point | null = null;
      if (launch.toward === 'tap') to = this.lastTap && this.inSpace(Boolean(def.fixed), this.lastTap);
      else {
        let best = Infinity;
        for (const other of this.entities) {
          if (!other.alive || !other.def.tags.includes(launch.targetTag ?? '')) continue;
          const centre = { x: other.x + other.width / 2, y: other.y + other.height / 2 };
          const distance = Math.hypot(centre.x - from.x, centre.y - from.y);
          if (distance < best) [best, to] = [distance, centre];
        }
      }
      const speed = launch.speed ?? 600;
      const distance = to ? Math.hypot(to.x - from.x, to.y - from.y) : 0;
      // With nothing to aim at it flies straight up, rather than not at all.
      [vx, vy] = to && distance > 0 ? [((to.x - from.x) / distance) * speed, ((to.y - from.y) / distance) * speed] : [0, -speed];
    }
    const facing = launch?.type === 'launch' && launch.face && (vx !== 0 || vy !== 0);
    const entity: Entity = {
      def,
      view,
      x,
      y,
      width: def.width,
      height: def.height,
      vx,
      vy,
      jumpsLeft: jumper?.maxJumps ?? 0,
      // An object of a screen over the game (gap 9) waits hidden until that screen opens.
      visible: def.visible && !def.screen,
      alive: true,
      seen: false,
      homeX: x,
      homeY: y,
      age: 0,
      spawnIn: spawner?.type !== 'spawner' ? 0 : spawner.everyDistance > 0 ? spawner.everyDistance : spawner.minInterval,
      angle: facing ? Math.atan2(vy, vx) : ((def.rotation ?? 0) * Math.PI) / 180,
      sway: 0,
      fade: 1,
      frames,
      moveFrames: frames && !byValue && v.kind === 'image' ? textures(v.moveFrames) : null,
      airFrames: frames && !byValue && v.kind === 'image' ? textures(v.airFrames) : null,
      hurtFrames: frames && !byValue && v.kind === 'image' ? textures(v.hurtFrames) : null,
      faces: faces && { down: textures(faces.down) ?? frames!, up: textures(faces.up) ?? frames!, left: textures(faces.left) ?? frames!, right: textures(faces.right) ?? frames! },
      faceWay: 'down',
      anim: 'idle',
      grounded: false,
      scale: 1,
      health: def.health ?? 0,
      spawned: false,
      frame: 0,
      facing: 1,
      lastX: x,
      lastY: y,
      prevX: x,
      prevY: y,
      ground: null,
      against: null,
      contactStamp: 0,
      airTime: 0,
      jumpAsked: 0,
      rising: false,
      trailIn: 0,
      tappable: false,
      heading: null,
      routeAt: 0,
      routeWay: 1,
      values: new Map([...this.settingsOf(def), ...Object.entries(def.values ?? {})]),
      slide: null,
      color: null,
      image: null,
      text: null,
      opacity: def.opacity ?? 1,
      flash: null,
      path: [],
      pathIn: 0,
      emitIn: 0,
      fx: this.effectsOf(def),
      effects: (def.effects ?? []).map((v) => this.liveEffect(v)),
      squash: null,
    };
    this.applyFilters(entity);
    if (this.mode.kind === 'play' && !def.fixed) view.cullable = true;
    this.uids.set(entity, ++this.uidCounter);
    return entity;
  }

  /** The lasting effects an object asks for: a soft shadow behind it, a glow around it. */
  /**
   * Drops the costly effects for the rest of the session, so a slow phone
   * plays smoothly: no bloom, no soft shadows, no glows. The game is otherwise
   * the same. Public so that it can be tried.
   */
  lighten(): void {
    if (this.light) return;
    this.light = true;
    this.applyLook();
    // Half the rain and snow, and lights shine through walls again: both cost time every frame.
    this.weather.thin();
    for (const e of this.entities) {
      for (const f of e.fx) f.destroy();
      e.fx = [];
      // The user's costly effects (blurs, bloom, rays, old screens) are turned off too.
      for (const x of e.effects) if (isHeavy(x.kind)) x.filter.enabled = false;
      this.applyFilters(e);
    }
    for (const place of EFFECT_PLACES) for (const x of this.placeEffects[place]) if (isHeavy(x.kind)) x.filter.enabled = false;
  }

  private effectsOf(def: GameObject): Filter[] {
    const fx: Filter[] = [];
    if (this.light) return fx;
    if (def.shadow) fx.push(new DropShadowFilter({ offset: { x: 5, y: 9 }, blur: 4, alpha: 0.35, quality: 3 }));
    if (def.glow) fx.push(new GlowFilter({ color: def.glow, distance: 18, outerStrength: 2.4, innerStrength: 0, quality: 0.25 }));
    return fx;
  }

  /** Puts an object's effects on its picture: its own lasting ones, and a flash while it lasts. */
  applyFilters(e: Entity): void {
    const own = [...e.fx, ...e.effects.map((x) => x.filter)];
    const list = e.flash ? [e.flash.filter, ...own] : own;
    e.view.filters = list.length > 0 ? list : [];
  }

  // ── Text input (item 6 of the 2026-11-27 roadmap) ────────────────────────

  /** The page's text fields laid over the game's text-input boxes while playing, by their objects. */
  private readonly inputs = new Map<Entity, HTMLInputElement>();
  /** The text-input boxes whose text the player confirmed (Enter) since the rules last ran. */
  inputDone: Entity[] = [];

  /**
   * Keeps a real text field of the page over each text-input box while playing: the phone's own keyboard then opens,
   * with Persian and right-to-left writing. What is typed goes into the box's text value at once. Once a frame.
   */
  private placeInputs(): void {
    const play = this.mode.kind === 'play';
    for (const [e, field] of this.inputs) {
      if (play && e.alive && this.entities.includes(e)) continue;
      field.remove();
      this.inputs.delete(e);
    }
    if (!play) return;
    const canvas = this.app.canvas.getBoundingClientRect();
    const scale = canvas.width / (this.app.screen.width || 1);
    for (const e of this.entities) {
      const v = e.def.visual;
      if (v.kind !== 'input' || !e.alive) continue;
      let field = this.inputs.get(e);
      if (!field) {
        field = this.makeInput(e, v);
        this.inputs.set(e, field);
      }
      const box = e.view.getBounds();
      const style = field.style;
      style.left = `${canvas.left + box.x * scale}px`;
      style.top = `${canvas.top + box.y * scale}px`;
      style.width = `${box.width * scale}px`;
      style.height = `${box.height * scale}px`;
      style.fontSize = `${v.size * (box.height / (e.def.height || 1)) * scale}px`;
      style.display = e.visible && !this.fade ? 'block' : 'none';
      // A rule may have changed the value: shown, unless the player is typing in it.
      if (document.activeElement !== field) field.value = this.textVariables.get(v.variable) ?? '';
    }
  }

  private makeInput(e: Entity, v: InputVisual): HTMLInputElement {
    const field = document.createElement('input');
    field.type = 'text';
    field.dir = 'auto';
    field.placeholder = v.placeholder;
    field.className = 'game-input';
    if (v.maxLength) field.maxLength = v.maxLength;
    field.dataset.input = e.def.id;
    Object.assign(field.style, {
      position: 'fixed', zIndex: '5', margin: '0', padding: '0 0.4em', border: 'none', outline: 'none', background: 'transparent',
      color: v.color, textAlign: 'center', boxSizing: 'border-box', fontFamily: `${this.project.meta.fontFamily}, ${FALLBACK_FONT}, sans-serif`,
    });
    field.value = this.textVariables.get(v.variable) ?? '';
    field.addEventListener('input', () => this.setTextVariable(v.variable, field.value));
    field.addEventListener('keydown', (ev) => {
      ev.stopPropagation();
      if (ev.key !== 'Enter') return;
      ev.preventDefault();
      this.setTextVariable(v.variable, field.value);
      field.blur();
      this.inputDone.push(e);
    });
    // A press on the field is typing, not a tap on the game.
    field.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    document.body.appendChild(field);
    return field;
  }

  // ── Gamepad (item 6 of the 2026-11-27 roadmap) ──────────────────────────

  /**
   * Looks at the gamepads once a frame. A gamepad works like the keyboard without any setup: its stick and cross
   * are the arrow keys, A is Space (jump, and a tap), B and X are the dash or roll keys; and every button newly pressed
   * is there for the trigger "a gamepad button is pressed". The standard layout of the browser's Gamepad API.
   */
  private pollPads(): void {
    const pads = this.fakePads ?? (typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].filter((p): p is Gamepad => Boolean(p)).map((p) => ({ buttons: p.buttons.map((b) => b.pressed), axes: [...p.axes] })) : []);
    if (pads.length === 0 && this.padHeld.size === 0) return;
    const held = new Set<PadButton>();
    for (const pad of pads) {
      PAD_BUTTONS.forEach((name, i) => {
        if (pad.buttons[i]) held.add(name);
      });
      const [x = 0, y = 0] = pad.axes;
      if (x < -0.4) held.add('left');
      if (x > 0.4) held.add('right');
      if (y < -0.5) held.add('up');
      if (y > 0.5) held.add('down');
    }
    const keys = new Set<string>();
    for (const name of held) {
      const key = PAD_KEYS[name];
      if (key) keys.add(key);
      if (this.padHeld.has(name)) continue;
      // Newly pressed: for the trigger, and as a key press (a jump, a dash).
      this.padPressed.push(name);
      if (key) this.pressed.add(key);
      if (key === 'Space') this.keyTap = true;
    }
    for (const key of this.padKeys) if (!keys.has(key) && !this.keyboard.has(key)) this.keys.delete(key);
    for (const key of keys) this.keys.add(key);
    this.padKeys = keys;
    this.padHeld = held;
  }

  // ── Visual effects on anything (item 4 of the 2026-11-27 roadmap) ───────

  /** A visual effect, made; one that costs a lot starts off on a game lightened for a slow phone. */
  private liveEffect(effect: VisualEffect): LiveEffect {
    const live = makeEffect(effect);
    if (this.light && isHeavy(effect.kind)) live.filter.enabled = false;
    return live;
  }

  /** The scene's effects on everything ("all") and on each of its layers, made when the scene loads. */
  private placeEffects: Record<EffectPlace, LiveEffect[]> = { all: [], sky: [], world: [], screen: [] };

  /** Puts the scene's effects on its layers: the painted sky, the world, and the screen. ("all" goes with the look.) */
  private applyPlaceEffects(): void {
    const filters = (place: EffectPlace) => this.placeEffects[place].map((x) => x.filter);
    this.world.filters = filters('world');
    this.hud.filters = filters('screen');
    if (this.skyView) this.skyView.container.filters = filters('sky');
  }

  /**
   * Changes a setting of an effect of an object or of a place in the scene, now or over `seconds` (numbers only),
   * putting the effect there first if it is not (with its kind's settings). For a rule's "change an effect".
   */
  setEffect(on: Entity | EffectPlace, kind: EffectKind, key: string, value: number | string, seconds = 0): void {
    const list = typeof on === 'string' ? this.placeEffects[on] : on.effects;
    let live = list.find((x) => x.kind === kind);
    if (!live) {
      live = this.liveEffect({ kind });
      list.push(live);
    }
    this.effectGlides = this.effectGlides.filter((g) => !(g.live === live && g.key === key));
    const from = live.values[key];
    if (seconds > 0 && typeof value === 'number' && typeof from === 'number' && key !== 'on') {
      this.effectGlides.push({ live, owner: on, key, from, to: value, elapsed: 0, seconds });
    } else this.putEffectValue(live, on, key, value);
    if (typeof on === 'string') {
      if (on === 'all') this.applyLook();
      else this.applyPlaceEffects();
    } else this.applyFilters(on);
  }

  /** Smooth changes of effects' settings under way. */
  private effectGlides: { live: LiveEffect; owner: Entity | EffectPlace; key: string; from: number; to: number; elapsed: number; seconds: number }[] = [];

  /** One setting put on an effect; a glow's width makes the glow again, in its place among the filters. */
  private putEffectValue(live: LiveEffect, owner: Entity | EffectPlace, key: string, value: number | string): void {
    if (!remadeFor(live.kind, key)) return setEffectValue(live, key, value);
    const remade = makeEffect({ kind: live.kind, settings: { ...live.values, [key]: value } });
    remade.filter.enabled = live.filter.enabled;
    live.filter.destroy();
    Object.assign(live, { filter: remade.filter, values: remade.values });
    if (typeof owner === 'string') {
      if (owner === 'all') this.applyLook();
      else this.applyPlaceEffects();
    } else this.applyFilters(owner);
  }

  /** Effects that move by themselves move on, and smooth changes of their settings go on. */
  private stepVisualEffects(dt: number): void {
    for (const e of this.entities) for (const x of e.effects) animateEffect(x, dt);
    for (const place of EFFECT_PLACES) for (const x of this.placeEffects[place]) animateEffect(x, dt);
    if (this.effectGlides.length === 0) return;
    for (const g of this.effectGlides) {
      g.elapsed = Math.min(g.seconds, g.elapsed + dt);
      this.putEffectValue(g.live, g.owner, g.key, g.from + (g.to - g.from) * (g.elapsed / g.seconds));
    }
    this.effectGlides = this.effectGlides.filter((g) => g.elapsed < g.seconds);
  }

  /** Draws an object anew after a rule changed its colour or picture, in the same place among the others. */
  redraw(e: Entity): void {
    this.vfx.forget(e);
    const old = e.view;
    const layer = old.parent;
    e.view = this.createView(e.def, e);
    if (e.image) {
      // A new picture replaces the animation, which was made of the old ones.
      e.frames = e.moveFrames = e.airFrames = e.hurtFrames = e.faces = null;
    }
    if (this.mode.kind === 'play' && !e.def.fixed) e.view.cullable = true;
    if (layer) layer.addChildAt(e.view, layer.getChildIndex(old));
    destroyTree(old);
    this.applyFilters(e);
    this.syncView(e);
    this.refreshTexts(true);
  }

  /** A shape, picture, text or bar as Pixi draws it. `look` carries a colour or picture a rule gave the object. */
  private createView(def: GameObject, look?: { color: string | null; image: string | null }): Container {
    const v = def.visual;
    const color = look?.color ?? ('color' in v ? v.color : '#888888');
    // A rule's picture shows on any shape; a text or a bar keeps its own kind of look.
    if (look?.image && v.kind !== 'text' && v.kind !== 'bar' && v.kind !== 'tiles') {
      const texture = this.textures.get(look.image)?.texture ?? Texture.EMPTY;
      const sprite = new Sprite(texture);
      sprite.pivot.set(texture.width / 2, texture.height / 2);
      if (look.color) sprite.tint = look.color;
      return sprite;
    }
    if (v.kind === 'terrain') {
      const ridge = v.heights.flatMap((y, i) => [i * def.width / (v.heights.length - 1), y * def.height]);
      const g = new Graphics().poly([...ridge, def.width, def.height, 0, def.height]).fill(look?.color ?? v.color);
      const reverse = v.heights.map((y, i) => [ridge[i * 2], Math.min(def.height, y * def.height + 9)]).reverse().flat();
      g.poly([...ridge, ...reverse]).fill({ color: 0xffffff, alpha: 0.28 });
      return centred(g, def);
    }
    if (def.slope && v.kind !== 'text' && v.kind !== 'tiles' && v.kind !== 'image') {
      // A ramp is drawn as the triangle it is.
      const points = def.slope === 'rise'
        ? [0, def.height, def.width, def.height, def.width, 0]
        : [0, 0, 0, def.height, def.width, def.height];
      return centred(new Graphics().poly(points).fill(color), def);
    }
    // A block of a tile map with an autotile set: its cells side by side, each the picture for its neighbours.
    const pictures = this.tilePictures.get(def);
    if (pictures && !look?.color) {
      const box = new Container();
      pictures.assets.forEach((asset, i) => {
        const sprite = new Sprite(this.textures.get(asset)?.texture ?? Texture.EMPTY);
        sprite.position.set(i * pictures.cell, 0);
        sprite.width = sprite.height = pictures.cell;
        box.addChild(sprite);
      });
      return centred(box, def);
    }
    // A block of a tile map made of a material: its cells side by side, each drawn for the sides of it that are open.
    const material = this.tileLooks.get(def);
    if (material && !look?.color) {
      const box = new Container();
      material.cells.forEach((open, i) => {
        const sprite = new Sprite(tileTexture(material.style, material.cell, open, material.variant + i));
        if (ANIMATED_TILE_STYLES.includes(material.style)) this.liquidTiles.push({ sprite, style: material.style, cell: material.cell, open, variant: material.variant + i });
        sprite.position.set(i * material.cell, 0);
        sprite.width = sprite.height = material.cell;
        box.addChild(sprite);
      });
      return centred(box, def);
    }
    switch (v.kind) {
      case 'bar':
        // Drawn by refreshTexts, whenever the variable it shows changes.
        return centred(new Graphics(), def);
      case 'bag':
        // Drawn by refreshTexts too, whenever what the player carries changes.
        return centred(new Container(), def);
      case 'input': {
        // The box; while playing, a real text field of the page lies over it (placeInputs), for the phone's keyboard.
        const box = new Container();
        box.addChild(new Graphics().roundRect(0, 0, def.width, def.height, Math.min(18, def.height / 3)).fill(v.background).stroke({ color: v.color, width: 3, alpha: 0.6 }));
        if (this.mode.kind !== 'play') {
          const text = new Text({ text: v.placeholder || 'متن…', style: { fontFamily: [this.project.meta.fontFamily, FALLBACK_FONT, 'sans-serif'], fontSize: v.size, fill: v.color, padding: Math.ceil(v.size * 0.4) } });
          text.alpha = 0.55;
          text.anchor.set(0.5);
          text.position.set(def.width / 2, def.height / 2);
          box.addChild(text);
        }
        return centred(box, def);
      }
      case 'rect':
      case 'ellipse': {
        const g = new Graphics();
        const [w, h] = [def.width, def.height];
        const outline = v.outline ? { width: Math.max(3, Math.min(w, h) * 0.06), color: v.outline, alignment: 1 } : null;
        // A shape drawn as the shape its physics meets others with: a capsule, a triangle, a hexagon.
        const shape = v.kind === 'rect' ? def.behaviors.find((b): b is PhysicsBehavior => b.type === 'physics')?.shape : undefined;
        const hexagon = [0, 1, 2, 3, 4, 5].flatMap((i) => [w / 2 + (w / 2) * Math.cos((i * Math.PI) / 3), h / 2 + (h / 2) * Math.sin((i * Math.PI) / 3)]);
        const draw = () =>
          v.kind === 'ellipse' ? g.ellipse(w / 2, h / 2, w / 2, h / 2)
          : shape === 'capsule' ? g.roundRect(0, 0, w, h, Math.min(w, h) / 2)
          : shape === 'triangle' ? g.poly([0, h, w, h, w / 2, 0])
          : shape === 'hexagon' ? g.poly(hexagon)
          : g.roundRect(0, 0, w, h, v.radius ?? 0);
        if (v.shade) {
          // Lit from above: a lighter top, the colour itself, a deeper bottom; and a soft shine near the top.
          draw().fill(new FillGradient({
            type: 'linear', start: { x: 0, y: 0 }, end: { x: 0, y: 1 }, textureSpace: 'local',
            colorStops: [{ offset: 0, color: shadeOf(color, 0.32) }, { offset: 0.5, color }, { offset: 1, color: shadeOf(color, -0.28) }],
          }));
          const inset = Math.min(w, h) * 0.12;
          if (v.kind === 'rect' && shape !== 'triangle' && shape !== 'hexagon') g.roundRect(inset, inset * 0.6, w - inset * 2, Math.max(2, h * 0.22), Math.max(0, (shape === 'capsule' ? Math.min(w, h) / 2 : v.radius ?? 0) - inset)).fill({ color: '#ffffff', alpha: 0.28 });
          else g.ellipse(w / 2, h * 0.28, w * 0.3, h * 0.13).fill({ color: '#ffffff', alpha: 0.3 });
        } else draw().fill(color);
        if (outline) draw().stroke(outline);
        return centred(g, def);
      }
      case 'tiles':
        return centred(this.drawTiles(v), def);
      case 'image': {
        const texture = this.textures.get(v.asset)?.texture ?? Texture.EMPTY;
        // A scrolling picture repeats to fill the object instead of stretching over it.
        if (v.repeat || def.behaviors.some((b) => b.type === 'scrollImage')) {
          const tiling = centred(new TilingSprite({ texture, width: def.width, height: def.height }), def);
          if (look?.color) tiling.tint = look.color;
          return tiling;
        }
        // Nine-slice: the corners keep their size, the edges and middle stretch (panels, buttons).
        if (v.slice && texture !== Texture.EMPTY) {
          const s = v.slice;
          const nine = new NineSliceSprite({ texture, leftWidth: s.left, topHeight: s.top, rightWidth: s.right, bottomHeight: s.bottom, width: def.width, height: def.height });
          nine.pivot.set(def.width / 2, def.height / 2);
          if (look?.color) nine.tint = look.color;
          return nine;
        }
        const shown = v.crop && texture !== Texture.EMPTY ? cropped(texture, v.crop) : texture;
        const sprite = new Sprite(shown);
        // Pivot is in the texture's own pixels, before the sprite is scaled to the object's size.
        sprite.pivot.set(shown.width / 2, shown.height / 2);
        if (look?.color) sprite.tint = look.color;
        return sprite;
      }
      case 'text': {
        const text = new Text({
          text: '',
          style: {
            fontFamily: [v.font ?? this.project.meta.fontFamily, FALLBACK_FONT, 'sans-serif'],
            fontSize: v.size,
            fontWeight: v.weight ?? 'normal',
            fill: color,
            // Several lines ("\n" in the text) each keep to the object's align, as one line does.
            align: v.align === 'left' ? 'left' : v.align === 'right' ? 'right' : 'center',
            // A line thick enough to read white letters over a bright sky or a light.
            stroke: v.outline ? { color: v.outline, width: Math.max(3, Math.round(v.size / 7)), join: 'round' } : undefined,
            dropShadow: v.shadow ? { color: '#000000', alpha: 0.45, blur: Math.max(2, v.size / 14), distance: Math.max(2, v.size / 14), angle: Math.PI / 2 } : undefined,
            // Marks above and below the measured line box get clipped without padding.
            padding: Math.ceil(v.size * 0.4),
          },
        });
        text.anchor.set(v.align === 'left' ? 0 : v.align === 'right' ? 1 : 0.5, 0);
        return text;
      }
    }
  }

  /** Edit mode: a whole tile map as one picture. Coloured cells share one drawing; pictured cells are a picture each. */
  private drawTiles(v: TilesVisual): Container {
    const box = new Container();
    const shapes = new Graphics();
    box.addChild(shapes);
    const cell = Math.max(1, v.cell);
    v.rows.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        const kind = v.kinds[row[c]];
        if (row[c] === EMPTY_TILE || !kind) continue;
        const [x, y] = [c * cell, r * cell];
        const picture = kind.autotile && !kind.slope ? autotileAsset(kind, joinSides(v, r, c)) : kind.asset;
        const texture = picture ? this.textures.get(picture)?.texture : undefined;
        const material = kind.style && kind.style !== 'flat' && !kind.slope ? kind.style : null;
        if ((texture || material) && !kind.slope) {
          const sprite = new Sprite(texture ?? tileTexture(material!, cell, tileSides(v, r, c), Math.round(c + r * 3)));
          sprite.position.set(x, y);
          sprite.width = cell;
          sprite.height = cell;
          box.addChild(sprite);
        } else if (kind.slope === 'rise') shapes.poly([x, y + cell, x + cell, y + cell, x + cell, y]).fill(kind.color);
        else if (kind.slope === 'fall') shapes.poly([x, y, x, y + cell, x + cell, y + cell]).fill(kind.color);
        else shapes.rect(x, y, cell, cell).fill(kind.color);
      }
    });
    return box;
  }

  layerOf(e: Entity): Container {
    return e.def.fixed ? this.hud : this.world;
  }

  private syncView(e: Entity): void {
    const view = e.view;
    // Distant scenery lags behind the camera. While editing, everything is shown where it was placed.
    const depth = this.mode.kind === 'play' && !e.def.fixed ? 1 - (e.def.parallax ?? 1) : 0;
    const behind = e.slide ? e.slide.left / e.slide.span : 0;
    const x = e.x + this.camera.x * depth + (e.slide?.x ?? 0) * behind;
    const y = e.y + this.camera.y * depth + (e.slide?.y ?? 0) * behind;
    if (e.def.visual.kind === 'text') {
      view.position.set(x, y);
      view.scale.set(e.scale);
    } else {
      // Shapes and images turn around their centre, so their view sits at the centre.
      view.position.set(x + e.width / 2, y + e.height / 2);
      // The entity's size can differ from the definition's while a resize handle is being dragged.
      if (view instanceof NineSliceSprite) {
        view.width = e.width;
        view.height = e.height;
        view.pivot.set(e.width / 2, e.height / 2);
        view.scale.set(e.scale);
      } else if (view instanceof TilingSprite) {
        view.width = e.width;
        view.height = e.height;
        view.pivot.set(e.width / 2, e.height / 2);
        const repeat = e.def.visual.kind === 'image' ? e.def.visual.repeat : undefined;
        // One copy of the picture is as tall as the object (or as wide, when it repeats downward).
        if (repeat) view.tileScale.set(repeat === 'x' ? e.height / view.texture.height : e.width / view.texture.width);
      } else if (view instanceof Sprite) {
        // grow (M4.B): the picture only is larger than the object; its box, and so every collision and distance, is unchanged.
        const grow = e.def.visual.kind === 'image' && Number.isFinite(e.def.visual.grow) ? Math.min(3, Math.max(1, e.def.visual.grow as number)) : 1;
        view.width = e.width * grow;
        view.height = e.height * grow;
        // Setting the width keeps the mirror the picture had, so the way it faces is set afresh, not turned
        // again: turned again each time, a hero facing left changed sides at every drawing (the blinking).
        view.scale.set(Math.abs(view.scale.x) * e.scale * e.facing, Math.abs(view.scale.y) * e.scale);
      } else {
        view.scale.set((e.width / e.def.width) * e.scale, (e.height / e.def.height) * e.scale);
      }
    }
    if (e.squash && e.def.visual.kind !== 'text') {
      // Squashed or stretched about its feet, easing back to its own shape.
      const k = e.squash.left / e.squash.span;
      const [sx, sy] = [1 + (e.squash.x - 1) * k, 1 + (e.squash.y - 1) * k];
      view.scale.set(view.scale.x * sx, view.scale.y * sy);
      view.position.y += (e.height * (1 - sy)) / 2;
    }
    view.rotation = e.angle;
    const opacity = e.opacity * e.fade;
    if (this.mode.kind === 'edit') {
      // Only the objects of the screen being edited (gap 9); a screen's own objects look as they will when it opens.
      view.visible = this.onEditScreen(e);
      view.alpha = e.visible || (e.def.screen && e.def.visible) ? opacity : HIDDEN_ALPHA_IN_EDITOR;
    } else {
      view.visible = e.visible;
      // Blinks while it cannot be hurt again.
      view.alpha = this.time < (e.hurtUntil ?? 0) && Math.floor(this.time * 14) % 2 ? opacity * 0.25 : opacity;
    }
    // The old animation's picture, fading out just under the new one, follows it exactly.
    const ghost = e.fading?.sprite;
    if (ghost) {
      ghost.position.copyFrom(view.position);
      ghost.scale.copyFrom(view.scale);
      ghost.pivot.set(ghost.texture.width / 2, ghost.texture.height / 2);
      ghost.rotation = view.rotation;
      ghost.visible = view.visible;
      ghost.alpha = view.alpha * (e.fading!.left / e.fading!.span);
    }
  }

  /** Things with an entrance come in as their scene starts: pop, fade, or slide in from an edge (flagship Phase D). */
  private enterAll(): void {
    // Rows and columns are laid out first, so that what slides in slides to its place in them.
    for (const e of this.entities) for (const b of e.def.behaviors) if (b.type === 'layout') behaviorBlocks.get('layout')?.step?.(this, e, b as never, {} as BehaviorStep);
    // Objects of a screen over the game come in when their screen opens (openScreen), not with the scene.
    for (const e of this.entities) if (!e.def.screen) this.enter(e);
  }

  /** Starts an object's entrance (pop, fade, or a slide in from an edge), if it has one. */
  private enter(e: Entity): void {
    const { width: W, height: H } = this.view;
    {
      const enter = e.def.enter;
      if (!enter) return;
      const seconds = Math.max(0.05, enter.seconds ?? 0.45);
      // Waiting its turn: the tween starts this far back, and holds its first pose until then.
      const elapsed = -Math.max(0, enter.delay ?? 0);
      if (enter.kind === 'pop') {
        e.scale = 0;
        this.tweens.push({ entity: e, kind: 'grow', elapsed, seconds, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, ease: 'back' });
      } else if (enter.kind === 'fade') {
        e.fade = 0;
        this.tweens.push({ entity: e, kind: 'fadeIn', elapsed, seconds, from: { x: 0, y: 0 }, to: { x: 0, y: 0 } });
      } else {
        const to = { x: e.x, y: e.y };
        // From just beyond that edge of the screen (or of the view, for things in the world).
        const far = { 'from-top': { x: to.x, y: -e.height - 20 }, 'from-bottom': { x: to.x, y: H + 20 }, 'from-left': { x: -e.width - 20, y: to.y }, 'from-right': { x: W + 20, y: to.y } }[enter.kind];
        const from = e.def.fixed ? far : { x: far.x + this.camera.x, y: far.y + this.camera.y };
        this.place(e, from.x, from.y);
        this.tweens.push({ entity: e, kind: 'glide', elapsed, seconds, from, to, ease: 'back' });
      }
    }
  }

  /** The thing the camera follows: in a level, the player (looked for again only when the last one is gone). */
  private heroSeen: Entity | undefined;
  private hero(): Entity | undefined {
    // (Forgotten when a scene loads.)
    const seen = this.heroSeen;
    if (seen?.alive) return seen;
    this.heroSeen = this.entities.find((e) => e.alive && !e.def.fixed && e.def.behaviors.some((b) => b.type === 'camera'));
    return this.heroSeen;
  }

  /** Notes a playtest mark where the player is now (only while playing, only in a scene with a player). */
  markPlaytest(kind: PlaytestMark['kind']): void {
    const hero = this.mode.kind === 'play' ? this.hero() : undefined;
    if (!hero) return;
    let [x, y] = [hero.x + hero.width / 2, hero.y + hero.height];
    // Losing a life: where it happened, though the same rule may have sent the player back already (a fall into
    // a pit: "respawn" now, the life a step later), or moved it this step.
    const back = this.sentBack;
    const was = this.heroSpot;
    if (kind === 'hurt' && back && back.scene === this.scene.id && this.time - back.time < 0.5) [x, y] = [back.x, back.y];
    else if (kind === 'hurt' && was && was.scene === this.scene.id) [x, y] = [was.x, was.y];
    this.playtest.push({ scene: this.scene.id, kind, x: Math.round(x), y: Math.round(y), t: Math.round(this.time * 10) / 10 });
    if (this.playtest.length > 300) this.playtest.shift();
  }

  /** "respawn" is about to send something back: if it is the player, where it was is kept for a playtest mark. */
  sendingBack(e: Entity): void {
    if (e.def.behaviors.some((b) => b.type === 'camera') && e === this.hero()) this.sentBack = { x: e.x + e.width / 2, y: e.y + e.height, scene: this.scene.id, time: this.time };
  }

  /** Stuck: no more than 100 px of headway in eight seconds of a level marks the spot, once. */
  private watchStuck(): void {
    const hero = this.hero();
    if (!hero) return;
    const [x, y] = [hero.x + hero.width / 2, hero.y + hero.height];
    this.heroSpot = { x, y, scene: this.scene.id };
    const s = this.stuck;
    if (!s || s.scene !== this.scene.id || Math.hypot(x - s.x, y - s.y) > 100) {
      this.stuck = { x, y, since: this.time, marked: false, scene: this.scene.id };
      return;
    }
    if (!s.marked && this.time - s.since > 8) {
      s.marked = true;
      this.markPlaytest('stuck');
    }
  }

  /** Editor: shows playtest marks on the scene being edited: red where lives were lost, orange stuck, grey left. */
  showMarks(marks: PlaytestMark[]): void {
    this.markView?.destroy();
    this.markView = null;
    const here = marks.filter((m) => m.scene === this.scene.id);
    if (!here.length) return;
    const g = new Graphics();
    for (const m of here) {
      const [x, y] = [m.x, m.y - 30];
      if (m.kind === 'hurt') {
        g.circle(x, y, 22).fill({ color: '#ff3b47', alpha: 0.85 }).stroke({ width: 4, color: '#ffffff' });
        g.moveTo(x - 9, y - 9).lineTo(x + 9, y + 9).moveTo(x + 9, y - 9).lineTo(x - 9, y + 9).stroke({ width: 5, color: '#ffffff' });
      } else if (m.kind === 'stuck') {
        g.circle(x, y, 22).fill({ color: '#ff9f1c', alpha: 0.85 }).stroke({ width: 4, color: '#ffffff' });
        g.rect(x - 3, y - 12, 6, 14).fill('#ffffff').circle(x, y + 9, 3.5).fill('#ffffff');
      } else {
        g.roundRect(x - 20, y - 20, 40, 40, 8).fill({ color: '#5c6b7a', alpha: 0.85 }).stroke({ width: 4, color: '#ffffff' });
        g.moveTo(x - 8, y).lineTo(x + 10, y).stroke({ width: 5, color: '#ffffff' });
      }
    }
    this.world.addChild(g);
    this.markView = g;
  }

  /** Keeps the picture an object shows now, to fade out under the new animation that replaces it (ImageVisual.blend). */
  private fadeFrom(e: Entity, seconds: number): void {
    const view = e.view;
    if (!(view instanceof Sprite)) return;
    const ghost = e.fading?.sprite ?? new Sprite();
    ghost.texture = view.texture;
    if (!e.fading) {
      const layer = this.layerOf(e);
      layer.addChildAt(ghost, Math.max(0, layer.getChildIndex(view)));
    }
    e.fading = { sprite: ghost, left: seconds, span: seconds };
  }

  /** Small health bars over the objects that show one, drawn in the world above everything in it. */
  /** Each guard's cone of sight, its colour telling its mood: calm, wary, sure, searching. */
  private drawSightCones(): void {
    const g = this.sightCones;
    const cuts = this.slashes;
    if (!g || !cuts) return;
    g.clear();
    cuts.clear();
    if (this.mode.kind !== 'play') return;
    const colours = { patrol: ['#fff4dc', 0.1], return: ['#fff4dc', 0.08], suspicious: ['#ffd166', 0.24], search: ['#ffd166', 0.2], alert: ['#ff5a6e', 0.3], investigate: ['#ffd166', 0.16], down: ['#ffffff', 0] } as const;
    // A takedown under way: the ground darkens round it (those who act stay lit), the slash is drawn across it.
    const takedowns = this.entities.filter((e) => e.alive && e.guard?.mood === 'down');
    if (takedowns.length) {
      const deepest = Math.max(...takedowns.map((e) => e.guard?.veil ?? 0));
      g.rect(-4000, -4000, this.scene.width + 8000, this.scene.height + 8000).fill({ color: '#05040a', alpha: 0.5 * deepest });
    }
    // Takedown buttons are shown only while some guard can be taken down.
    const buttons = new Map<string, boolean>();
    for (const e of this.entities) {
      const mind = e.guard;
      if (!mind) continue;
      const guard = e.def.behaviors.find((b) => b.type === 'guard');
      const tag = guard?.type === 'guard' ? guard.takedownTag ?? '' : '';
      if (tag) buttons.set(tag, (buttons.get(tag) ?? false) || (e.alive && mind.ready));
      if (!e.alive) continue;
      if (mind.ready) {
        // The mark on one that can be taken down: a ring at its feet and a dagger-red dot over it, beating.
        const beat = 1 + Math.sin(this.time * 10) * 0.08;
        const [x, y] = [e.x + e.width / 2, e.y + e.height / 2];
        g.circle(x, y, Math.max(e.width, e.height) * 0.62 * beat).stroke({ color: '#ff3b47', width: 4, alpha: 0.9 });
        g.circle(x, e.y - 18, 9 * beat).fill({ color: '#ff3b47', alpha: 0.95 });
      }
      if (mind.slash > 0) {
        // A long, bright cut across it, thinning as it fades, with a red glow.
        const k = mind.slash;
        const [x, y] = [e.x + e.width / 2, e.y + e.height / 2];
        const half = Math.max(e.width, e.height) * (0.75 + (1 - k) * 0.35);
        const [dx, dy] = [Math.cos(mind.slashAngle) * half, Math.sin(mind.slashAngle) * half];
        cuts.moveTo(x - dx, y - dy).lineTo(x + dx, y + dy).stroke({ color: '#ff3b47', width: 26 * k + 6, alpha: 0.5 * k, cap: 'round' });
        cuts.moveTo(x - dx, y - dy).lineTo(x + dx, y + dy).stroke({ color: '#ffffff', width: 9 * k + 2, alpha: Math.min(1, k * 1.6), cap: 'round' });
      }
      if (mind.cone.length < 6) continue;
      const [colour, alpha] = colours[mind.mood];
      // Bolder as it grows sure.
      g.poly(mind.cone).fill({ color: colour, alpha: alpha + mind.suspicion * 0.12 });
    }
    for (const [tag, ready] of buttons) for (const b of this.tagged(tag)) b.visible = ready;
  }

  private drawHealthBars(): void {
    const g = this.healthBars;
    if (!g || g.destroyed) return;
    g.clear();
    if (this.mode.kind !== 'play') return;
    for (const e of this.entities) {
      const own = e.def.barOf;
      const full = own ? ((e.def.barMaxOf ? e.values.get(e.def.barMaxOf) : undefined) || e.def.barMax || e.def.values?.[own] || 0) : e.def.health;
      if ((!e.def.healthBar && !own) || !full || !e.alive || !e.visible || e.def.fixed) continue;
      const share = clamp((own ? (e.values.get(own) ?? 0) : e.health) / full, 0, 1);
      const w = Math.max(40, e.width);
      const [x, y] = [e.x + (e.width - w) / 2, e.y - 18];
      g.roundRect(x - 2, y - 2, w + 4, 14, 7).fill({ color: '#0d1330', alpha: 0.85 });
      if (share > 0) g.roundRect(x, y, Math.max(10, w * share), 10, 5).fill(share > 0.5 ? '#34d17e' : share > 0.25 ? '#ffd23f' : '#ff5a6e');
      g.roundRect(x + 2, y + 1, Math.max(6, (w - 4) * share), 3, 1.5).fill({ color: '#ffffff', alpha: 0.35 });
    }
  }

  // ── Camera ───────────────────────────────────────────────────────────────

  private setCamera(x: number, y: number): void {
    const { width, height } = this.view;
    const z = this.z;
    const margin = this.mode.kind === 'edit' ? EDIT_MARGIN / z : 0;
    // A world that fits in the view with room to spare sits in its middle; a larger one is slid over.
    const fit = (at: number, world: number, view: number, low = false) =>
      world + margin * 2 <= view ? (low ? world - view : (world - view) / 2) : clamp(at, -margin, world - view + margin);
    this.camera.x = fit(x, this.scene.width, width / z);
    this.camera.y = fit(y, this.scene.height, height / z, this.mode.kind === 'play' && this.scene.gravity > 0);
    this.world.scale.set(z);
    this.world.position.set(-this.camera.x * z, -this.camera.y * z);
    const origin = this.hudOrigin();
    this.hud.scale.set(this.hudZ);
    this.hud.position.set(origin.x, origin.y);
  }

  /** Puts the object with the camera behavior in the middle. `fresh` places the view anew, ignoring any one-way lock. */
  private followCameraTarget(fresh = false, dt = 0): void {
    // A "focus" holds the camera on something else for a while, gliding there and back.
    const focus = this.focus && this.focus.left > 0 && this.focus.entity.alive ? this.focus.entity : null;
    if (this.focus) {
      this.focus.left -= dt;
      if (!focus) this.focus = null;
    }
    const target = focus ?? this.entities.find((e) => e.alive && !e.def.fixed && e.def.behaviors.some((b) => b.type === 'camera'));
    if (!target) return;
    const { width, height } = this.view;
    const camera = focus ? undefined : target.def.behaviors.find((b) => b.type === 'camera');
    const lock = camera?.type === 'camera' && !fresh ? camera.lock : 'free';
    const smooth = focus ? 0.35 : camera?.type === 'camera' && !fresh ? (camera.smooth ?? 0) : 0;
    // A soft camera closes a share of the gap each moment instead of all of it.
    const share = smooth > 0 ? 1 - Math.exp(-dt / (smooth * 0.4)) : 1;
    const [vw, vh] = [width / this.z, height / this.z];
    let wantX = target.x + target.width / 2 - vw / 2;
    let wantY = target.y + target.height / 2 - vh / 2;
    // Game feel (flagship Phase F): a dead zone, looking ahead, and up and down only when standing.
    if (camera?.type === 'camera' && !focus && !fresh) {
      const [tx, ty] = [target.x + target.width / 2, target.y + target.height / 2];
      const dead = Math.max(0, camera.deadZone ?? 0);
      // The middle the camera aims at stays put while the thing is within the dead zone of it.
      const aim = this.cameraAim ?? { x: tx, y: ty };
      aim.x = clamp(aim.x, tx - dead, tx + dead);
      const vertical = !camera.settle || target.grounded || Math.abs(ty - aim.y) > Math.max(dead, vh * 0.3);
      if (vertical) aim.y = camera.settle && target.grounded ? ty : clamp(aim.y, ty - dead, ty + dead);
      this.cameraAim = aim;
      // Ahead of the way it is going, gliding there over about half a second as it turns.
      const going = Math.abs(target.vx) > 20 ? Math.sign(target.vx) : 0;
      const ahead = (camera.lookAhead ?? 0) * (going || (this.lookAhead === 0 ? 0 : Math.sign(this.lookAhead)));
      this.lookAhead += (ahead - this.lookAhead) * (1 - Math.exp(-dt / 0.35));
      wantX = aim.x + this.lookAhead - vw / 2;
      wantY = aim.y - vh / 2;
    } else if (fresh) {
      this.cameraAim = null;
      this.lookAhead = 0;
    }
    // In a room, the view keeps within its walls; a room smaller than the view sits in its middle.
    const roomTag = camera?.type === 'camera' ? camera.roomTag : undefined;
    if (roomTag) {
      const middle = { x: target.x + target.width / 2, y: target.y + target.height / 2 };
      const room = this.entities.find((e) => e.alive && e.def.tags.includes(roomTag) && contains({ x: e.x, y: e.y, width: e.width, height: e.height }, middle));
      if (room) {
        wantX = room.width <= vw ? room.x + (room.width - vw) / 2 : clamp(wantX, room.x, room.x + room.width - vw);
        wantY = room.height <= vh ? room.y + (room.height - vh) / 2 : clamp(wantY, room.y, room.y + room.height - vh);
      }
    }
    const x = this.camera.x + (wantX - this.camera.x) * share;
    const y = this.camera.y + (wantY - this.camera.y) * share;
    // A locked view never goes back: up means y only shrinks, right means x only grows.
    this.setCamera(lock === 'right' ? Math.max(this.camera.x, x) : x, lock === 'up' ? Math.min(this.camera.y, y) : y);
  }

  /** Edit mode: slides the view so that a newly selected object far away can be seen. */
  private bringSelectionIntoView(): void {
    const e = this.entities.find((x) => x.def.id === this.selection);
    if (!e || e.def.fixed) return;
    const [width, height] = [this.view.width / this.z, this.view.height / this.z];
    const box = this.boxOf(e);
    const inView =
      box.x + box.width > this.camera.x && box.x < this.camera.x + width &&
      box.y + box.height > this.camera.y && box.y < this.camera.y + height;
    if (!inView) this.setCamera(box.x + box.width / 2 - width / 2, box.y + box.height / 2 - height / 2);
  }

  /** A point on the screen, in the coordinates an object lives in: the screen for fixed objects, the world for the rest. */
  /** Official lab/input transform, including camera punch and shake. */
  worldToScreen(point: Point): Point {return this.world.toGlobal(point);}

  inSpaceOf(e: Entity, screen: Point): Point {
    return this.inSpace(Boolean(e.def.fixed), screen);
  }

  inSpace(fixed: boolean, screen: Point): Point {
    return (fixed ? this.hud : this.world).toLocal(screen);
  }

  // ── Simulation ───────────────────────────────────────────────────────────

  private update(dt: number): void {
    if (this.mode.kind !== 'play') return;
    this.age += dt;
    if (this.paused) return this.updatePaused(dt);
    if (this.freezes.size) return this.updateFrozen(dt);
    this.time += dt;
    // The tutorial's own taps first (its Skip button, a tap to go on), then the gates (C4): for this step only, the
    // input held back is taken out of what the game reads; what is held (keys, fingers) is given back after the step.
    if (this.tutorials.isActive) ({ taps: this.taps, keyTap: this.keyTap } = this.tutorials.takeTaps(this.taps, this.keyTap));
    const held = this.gateKinds.size ? this.applyGates() : null;
    try {
      this.updatePlaying(dt);
    } finally {
      // Always given back, even if the step threw: a held key or finger is never lost to a gate.
      if (held) this.restoreGates(held);
    }
  }

  /** Movement-derived pictures use the clipped pose for opted-in swept actors. */
  private stepMovementVisuals(e: Entity, body: BodyBehavior | null, dt: number): void {
    // Looks: which animation image is showing, and which way the picture faces.
    const visual = e.def.visual;
    if (e.frames) {
      // In the air beats moving, which beats standing still.
      // (Seen from above, with no gravity, walking up and down is moving too; a picture that only bobs is not walking.)
      const fromAbove = body ? !body.gravity : !this.physics?.moves(e) && e.def.behaviors.some((b) => b.type === 'steer' || b.type === 'chase');
      if (Math.abs(e.x - e.lastX) > 0.01 || (fromAbove && Math.abs(e.y - e.lastY) > 0.01)) e.movedAt = this.time;
      const moving = this.time - (e.movedAt ?? -1) < 0.12;
      e.anim = e.airFrames && (body?.gravity || this.physics?.moves(e)) && !e.grounded ? 'air' : e.moveFrames && moving ? 'move' : 'idle';
      if (e.hurtFrames && this.time < (e.hurtPoseUntil ?? 0)) e.anim = 'hurt';
      if (e.faces) {
        // It faces the way it mostly goes; a path close to a diagonal keeps the way it faces, so it does not flicker.
        const [dx, dy] = [Math.abs(e.x - e.lastX), Math.abs(e.y - e.lastY)];
        const along = e.faceWay === 'left' || e.faceWay === 'right';
        if (Math.max(dx, dy) > 12 * dt) {
          const sideways = along ? dx > dy * 0.75 : dx > dy * 1.35;
          const way = sideways ? (e.x < e.lastX ? 'left' : 'right') : e.y < e.lastY ? 'up' : 'down';
          if (way !== e.faceWay && this.time - (e.turnedAt ?? -1) > 0.1) [e.faceWay, e.turnedAt] = [way, this.time];
        }
        if (e.anim !== 'hurt') e.anim = moving ? 'move' : 'idle';
      }
      const set = e.faces && e.anim !== 'hurt' ? e.faces[e.faceWay] : e.anim === 'hurt' ? e.hurtFrames! : e.anim === 'air' ? e.airFrames! : e.anim === 'move' ? e.moveFrames! : e.frames;
      // A new animation fades in over the old one, rather than a hard cut (flagship Phase C).
      const blend = visual.kind === 'image' ? visual.blend ?? 0 : 0;
      if (blend > 0 && e.animShown !== undefined && e.animShown !== e.anim) this.fadeFrom(e, blend);
      e.animShown = e.anim;
      const shown = visual.kind === 'image' && visual.calm && this.reducedMotion() ? 0 : Math.floor(e.age * ((visual.kind === 'image' && visual.fps) || 8));
      // A picture chosen by one of the object's values does not animate: the value says which one shows.
      const chosen = visual.kind === 'image' && visual.frameBy ? clamp(Math.round(e.values.get(visual.frameBy) ?? 0), 0, set.length - 1) : null;
      e.frame = e.faces && e.anim === 'idle' ? 0 : chosen ?? (visual.kind === 'image' && visual.once ? Math.min(shown, set.length - 1) : shown % set.length);
      const sprite = e.view as Sprite;
      if (sprite.texture !== set[e.frame]) {
        sprite.texture = set[e.frame];
        sprite.pivot.set(sprite.texture.width / 2, sprite.texture.height / 2);
      }
    }
    if (!(body?.gravity || this.physics?.moves(e)) && Math.hypot(e.x - e.lastX, e.y - e.lastY) >= 30 * dt) {
      const turn = Math.round(Math.atan2(e.y - e.lastY, e.x - e.lastX) / (Math.PI / 4)) * (Math.PI / 4);
      e.went = { x: Math.round(Math.cos(turn) * 1000) / 1000, y: Math.round(Math.sin(turn) * 1000) / 1000 };
    }
    if (visual.kind === 'image' && visual.flip) {
      // It turns to the way it goes sideways. Going (nearly) up or down without gravity keeps the way it faces:
      // a finger on the stick never goes quite straight, and turning round at every wobble looked like blinking.
      const [dx, dy] = [e.x - e.lastX, e.y - e.lastY];
      // (Nor does a creep along a wall it is pushed against, slower than 30 pixels a second.)
      const sideways = body?.gravity || this.physics?.moves(e) ? Math.abs(dx) > 0.01 : Math.abs(dx) >= Math.max(30 * dt, Math.abs(dy) * 0.35);
      const way = dx < 0 ? -1 : 1;
      if (sideways && way !== e.facing && this.time - (e.turnedAt ?? -1) > 0.15) {
        e.facing = way;
        e.turnedAt = this.time;
      }
    }
  }

  /** One step of play (see update). */
  private updatePlaying(dt: number): void {
    this.listChanged();
    let t = this.profile ? performance.now() : 0;
    const { width: W, height: H } = this.view;
    // A tap a gate let through for its target alone is not a tap "anywhere on the screen".
    const tapsOnScreen = this.age > TAP_GRACE ? this.taps.filter((t) => !t.only && !this.onControl(t)) : [];
    const screenTapped = this.age > TAP_GRACE && (tapsOnScreen.length > 0 || this.keyTap);
    const spawned: { entity: Entity; above: Entity }[] = [];
    // Made this step, not yet in the list: still counted by spawning rules (B1), so spawners in one frame see each other.
    this.pendingSpawns = spawned;
    // What the behaviors of one object share during its step (src/blocks/behaviors/); the same each object, reset for it.
    const frame: BehaviorStep = { dt, W, H, screenTapped, spawned, body: null, steered: false, attached: false };
    this.landings = [];
    this.marks.clear();
    this.blockedCells.clear();
    this.nav?.beginStep(this.time);

    // Things that move by themselves go first, then bodies (which may be standing on them),
    // then things attached to others, so nothing trails a step behind what it rides on.
    // Attached parts after what they are attached to, however deep (shoulder, upper arm, forearm: flagship Phase C).
    const depths = new Map<string, number>();
    const attachOf = (e: Entity) => e.def.behaviors.find((b): b is AttachBehavior => b.type === 'attach');
    const depthOf = (tag: string, hops = 0): number => {
      if (hops > 8) return 0;
      let depth = depths.get(tag);
      if (depth === undefined) {
        depth = 0;
        for (const o of this.tagged(tag)) {
          const a = attachOf(o);
          if (a) depth = Math.max(depth, 1 + depthOf(a.targetTag, hops + 1));
        }
        depths.set(tag, depth);
      }
      return depth;
    };
    const turn = (e: Entity) => {
      const a = attachOf(e);
      return a ? 2 + depthOf(a.targetTag) : e.def.behaviors.some((b) => b.type === 'body') ? 1 : 0;
    };
    const order = this.entities.map((e) => ({ e, turn: turn(e) })).sort((a, b) => a.turn - b.turn);
    this.attackEvents = [];
    const sweptMoves: {e:Entity;x:number;y:number;settings:SweepSettings;run:MotionRun;attack:boolean}[] = [];
    const finalVisuals: {e: Entity; body: BodyBehavior | null; steered: boolean; attached: boolean}[] = [];
    this.stepCount++;
    for (const { e } of order) {
      if (!e.alive) continue;
      const motionX=e.x,motionY=e.y;
      const deferMotionVisuals=e.def.behaviors.some(b=>(b.type==='mover'||b.type==='attack')&&b.sweep);
      e.age += dt;
      this.applyState(e);
      frame.body = null;
      frame.steered = false;
      frame.attached = false;
      if (e.animApplied) {
        e.x -= e.animApplied.x;
        e.y -= e.animApplied.y;
        e.angle -= (e.animApplied.angle * Math.PI) / 180;
        e.animApplied = null;
      }
      // The wave's push from last frame is taken back before anything else moves the object.
      if (e.sway !== 0) {
        const wave = e.def.behaviors.find((b) => b.type === 'wave');
        if (wave?.type === 'wave' && wave.axis === 'x') e.x -= e.sway;
        else e.y -= e.sway;
        e.sway = 0;
      }

      // Every behavior is a block in its own file (src/blocks/behaviors/); some leave their work to the core below.
      for (const b of e.def.behaviors) {
        if (deferMotionVisuals && (b.type === 'streak' || b.type === 'afterimage')) continue;
        behaviorBlocks.get(b.type)?.step?.(this, e, b as never, frame);
      }
      // Read back what the behaviors left (as BehaviorStep: TypeScript would otherwise still see the reset values above).
      const { body, steered, attached } = frame as BehaviorStep;

      const dragging = [...this.pointers.values()].find((p) => p.drag?.entity === e && !p.drag.held);
      if (dragging?.drag) {
        const finger = this.inSpaceOf(e, dragging);
        e.x = finger.x - dragging.drag.dx;
        e.y = finger.y - dragging.drag.dy;
        e.vx = 0;
        e.vy = 0;
      } else if (attached) {
        e.vx = 0;
        e.vy = 0;
      } else if (body) {
        const moves = e.def.behaviors.find((m): m is MovesBehavior => m.type === 'moves');
        if (moves) this.stepMoves(e, moves, body, dt);
        this.moveBody(e, body, dt, steered);
        if (moves && e.pounding && e.grounded) this.poundLanded(e);
      } else if (this.physics?.moves(e)) {
        // The physics world moves it, after everything else has had its say.
      } else {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      }
      // Whatever the player steers stays inside the world.
      if (steered) {
        const limit = e.def.fixed ? { width: W, height: H } : this.scene;
        if (body?.edges !== 'wrap') e.x = clamp(e.x, 0, limit.width - e.width);
        if (!body?.gravity) e.y = clamp(e.y, 0, limit.height - e.height);
      }

      const wave = e.def.behaviors.find((b) => b.type === 'wave');
      if (wave?.type === 'wave') {
        e.sway = wave.distance * Math.sin((2 * Math.PI * e.age) / wave.seconds);
        if (wave.axis === 'x') e.x += e.sway;
        else e.y += e.sway;
      }
      // An animation on a timeline: added on top of wherever everything else has put it.
      const anim = e.def.behaviors.find((b): b is AnimateBehavior => b.type === 'animate');
      if (anim && !this.physics?.moves(e)) {
        const pose = { ...poseAt(anim, localTime(anim, e.age)) };
        if (anim.pivot) {
          // Turned about a joint, not its middle: its middle swings round the joint (a cut-out limb).
          const rad = (pose.angle * Math.PI) / 180;
          const cx = (0.5 - anim.pivot.x) * e.width;
          const cy = (0.5 - anim.pivot.y) * e.height;
          pose.x += cx * Math.cos(rad) - cy * Math.sin(rad) - cx;
          pose.y += cx * Math.sin(rad) + cy * Math.cos(rad) - cy;
        }
        e.x += pose.x;
        e.y += pose.y;
        e.angle += (pose.angle * Math.PI) / 180;
        // A pulse sets its own size each step; the animation's size goes on top of it.
        e.scale = (e.def.behaviors.some((b) => b.type === 'pulse') ? e.scale : 1) * pose.scale;
        e.opacity = (e.def.opacity ?? 1) * pose.opacity;
        e.animApplied = pose;
      }

      // An old animation's picture fades out over its blend time.
      if (e.fading && (e.fading.left -= dt) <= 0) {
        e.fading.sprite.destroy();
        e.fading = null;
      }
      if (!deferMotionVisuals) this.stepMovementVisuals(e, body, dt);
      const attacking=attackMotion(e),moving=e.def.behaviors.find(b=>b.type==='mover'&&b.sweep);
      if(!moving)this.swept.release(e,'mover');
      if(attacking)sweptMoves.push({e,x:motionX,y:motionY,settings:attacking.settings,run:this.swept.owner(e,'attack',attacking.serial),attack:true});
      else if(moving?.type==='mover'&&moving.sweep)sweptMoves.push({e,x:motionX,y:motionY,settings:moving.sweep,run:this.swept.owner(e,'mover'),attack:false});
      this.contacts.moved(e);
      if (deferMotionVisuals) finalVisuals.push({e,body,steered,attached});
      else { e.lastX = e.x; e.lastY = e.y; }
    }

    if (this.profile) t = this.lap('behaviors and bodies', t);
    for (const block of behaviorBlocks.values()) block.afterSteps?.(this, dt);
    // A crowd that keeps its room (chase `space`) never ends a step on top of each other.
    const crowd = this.spaceMembers();
    if (crowd.length > 1) resolveCrowd(crowd, (e, dx, dy) => this.blockedAt(e, dx, dy));
    if (this.profile) t = this.lap('encounters', t);
    this.separateBodies();
    // New objects draw just above the spawner that made them.
    for (const { entity, above } of spawned) this.insertAbove(entity, above);
    this.pendingSpawns = [];
    if (this.profile) t = this.lap('bump separation', t);
    if (this.physics) this.stepPhysics(dt);
    if(sweptMoves.length){
      this.contacts.stale();
      for(const m of sweptMoves)if(m.e.alive){
        const x=m.e.x,y=m.e.y;m.e.x=m.x;m.e.y=m.y;
        const settings=m.attack&&!attackMotion(m.e)?{...m.settings,hitTag:undefined,onHit:undefined,onBlock:undefined}:m.settings;
        this.swept.move(m.e,x,y,settings,m.run);
      }
    }
    // Only opt-in swept movers/attacks defer these consumers. Legacy behavior timing stays intact.
    for (const item of finalVisuals) if (item.e.alive) {
      const e=item.e;
      this.stepMovementVisuals(e,item.body,dt);
      for (const b of e.def.behaviors) if (b.type==='streak'||b.type==='afterimage')
        behaviorBlocks.get(b.type)?.step?.(this,e,b as never,{...frame,body:item.body,steered:item.steered,attached:item.attached});
      e.lastX=e.x; e.lastY=e.y;
    }
    if (this.profile) t = this.lap('real physics', t);
    const cameraBefore = { ...this.camera };
    this.followCameraTarget(false, dt);
    this.cameraTravel = Math.hypot(this.camera.x - cameraBefore.x, this.camera.y - cameraBefore.y);

    // Which objects have just left the view.
    const left: Entity[] = [];
    for (const e of this.entities) {
      if (!e.alive) continue;
      const x = e.def.fixed ? e.x : e.x - this.camera.x;
      const y = e.def.fixed ? e.y : e.y - this.camera.y;
      // A zoomed camera sees less (or more) of the world than the screen's own size.
      const [viewW, viewH] = e.def.fixed ? [W, H] : [W / this.z, H / this.z];
      const inside = x < viewW && x + e.width > 0 && y < viewH && y + e.height > 0;
      if (inside) e.seen = true;
      else if (e.seen) {
        e.seen = false;
        left.push(e);
      } else if (e.spawned && (x < -LOST_DISTANCE || x > W + LOST_DISTANCE || y < -LOST_DISTANCE || y > H + LOST_DISTANCE)) {
        // Only things created during play are tidied away; what the user placed stays, however far off.
        e.alive = false;
      }
    }

    if (this.profile) t = this.lap('camera and leaving the view', t);
    this.stepInteractions();
    this.swept.dispatch();
    const diagnosticPlayer=this.entities.find(e=>e.alive&&e.visible&&(e.def.tags.includes('player')||e.def.tags.includes('hero')||e.def.tags.includes('بازیکن')));
    if(diagnosticPlayer){
      const p=diagnosticPlayer;
      let density:{count:number;truncated:boolean}|undefined;
      if(this.gameplayIntelligence.needsDensity(this.time)){
        const ids=new Set<number>();let truncated=false;
        for(const tag of ['enemy','foe']){const result=this.spatial.query({kind:'radius',x:p.x+p.width/2,y:p.y+p.height/2,radius:160,tag,limit:64});for(const h of result.hits)ids.add(this.uids.get(h.entity)!);truncated ||= result.truncated;}
        density={count:Math.min(64,ids.size),truncated:truncated||ids.size>64};
      }
      this.gameplayIntelligence.sample(this.time,dt,Math.hypot(p.x-p.prevX,p.y-p.prevY)<dt*4,density);
    }
    this.runRules(dt, screenTapped, left);
    this.physics?.endStep();
    const due = this.waiting.filter((w) => w.at <= this.time);
    this.waiting = this.waiting.filter((w) => w.at > this.time);
    for (const w of due) this.runActions(w.actions, w.context);
    // Sequences and tutorials move after the rules, in the order the scene lists them (C1, C2).
    this.sequences.step({ dt, screenTapped, left });
    this.tutorials.step({ dt, screenTapped, left });
    if (this.profile) t = this.lap('rules', t);
    this.stepEffects(dt);
    if (this.profile) t = this.lap('effects and particles', t);

    for (const e of left) {
      const mover = e.def.behaviors.find((b) => b.type === 'mover');
      if (mover?.type !== 'mover' || !e.alive) continue;
      if (mover.atEdge === 'remove') e.alive = false;
      else if (mover.atEdge === 'wrap') {
        const x = e.x - this.camera.x;
        const y = e.y - this.camera.y;
        if (x + e.width <= 0) e.x += W + e.width;
        else if (x >= W) e.x -= W + e.width;
        if (y + e.height <= 0) e.y += H + e.height;
        else if (y >= H) e.y -= H + e.height;
      }
    }

    for (const e of this.entities) {
      if (e.alive) {
        e.prevX = e.x;
        e.prevY = e.y;
        e.tappable = e.visible;
        if (e.slide && (e.slide.left -= dt) <= 0) e.slide = null;
        this.syncView(e);
      } else {
        this.contacts.removed(e);
        this.swept.remove(e);
        this.forgetOwner(e);
        e.fading?.sprite.destroy();
        this.vfx.forget(e);
        destroyTree(e.view);
      }
    }
    this.gone = this.entities.filter((e) => !e.alive);
    this.entities = this.entities.filter((e) => e.alive);
    this.listChanged();
    this.sortStanding();
    this.refreshTexts(spawned.length > 0 || this.valuesChanged);
    this.valuesChanged = false;
    if (this.profile) t = this.lap('pictures and texts', t);
    this.watchStuck();

    if (this.hasStick) {
      const finger = [...this.pointers.values()].find((p) => this.steers(p));
      this.stick.clear();
      if (finger) {
        const pull = Math.hypot(finger.x - finger.startX, finger.y - finger.startY);
        const reach = Math.min(pull, STICK_REACH) / (pull || 1);
        this.stick
          .circle(finger.startX, finger.startY, STICK_REACH).fill({ color: '#ffffff', alpha: 0.18 }).stroke({ width: 4, color: '#ffffff', alpha: 0.5 })
          .circle(finger.startX + (finger.x - finger.startX) * reach, finger.startY + (finger.y - finger.startY) * reach, 34).fill({ color: '#ffffff', alpha: 0.6 });
      } else if (this.mode.kind === 'play') {
        // No finger down: a faint stick resting in the lower left says how to move (a finger anywhere works).
        const { height: H } = this.view;
        const [x, y] = [40 + STICK_REACH, H - 60 - STICK_REACH];
        this.stick
          .circle(x, y, STICK_REACH).fill({ color: '#ffffff', alpha: 0.1 }).stroke({ width: 4, color: '#ffffff', alpha: 0.3 })
          .circle(x, y, 34).fill({ color: '#ffffff', alpha: 0.35 });
      }
    }

    this.flushPointerEvents();
    this.taps = [];
    this.drops = [];
    this.swipes = [];
    this.keyTap = false;
    this.pressed.clear();
    this.padPressed = [];
    this.inputDone = [];
    if (!this.started && this.options.startValues && !this.startValuesKept) this.keepStartValues(this.options.startValues);
    this.started = true;
    this.changeScene();
  }

  /**
   * While a lesson is read (C final 2): the world stands still — no game clock (so no `wait`, `every`, timer, sequence,
   * spawn or tween is due later because of the reading), no behaviors, physics, contacts or damage — and no input
   * reaches the game. Only the tutorial acts (Continue, Skip) and the game's own pause button still pauses. Held keys
   * and fingers stay held (they act again when the world runs); presses and taps of this moment are dropped, so nothing
   * done while reading is played back afterwards. If the tutorial throws, its freeze goes with it: the game never stays
   * frozen.
   */
  private updateFrozen(dt: number): void {
    this.frozenSeconds += dt;
    try {
      // A freeze whose owner is no longer there (a tutorial that ended in an unusual way) is let go.
      for (const owner of [...this.freezes.keys()]) {
        if (owner.startsWith('tutorial:') && owner !== `tutorial:${this.tutorials.activeId()}`) {
          this.freezes.delete(owner);
          this.tutorials.noteFrom(`the freeze of ${owner} was let go: that tutorial no longer shows`);
        }
      }
      // The game's own pause button keeps working while reading (essential navigation, as with the gates): its taps
      // are set aside before the tutorial takes the rest.
      const pauseTaps = this.taps.filter((t) => this.essentialAt(t));
      const confirm = this.pressed.has('Enter') || this.pressed.has('NumpadEnter') || this.pressed.has('Space');
      this.tutorials.takeTaps(this.taps.filter((t) => !pauseTaps.includes(t)), this.keyTap, confirm);
      if (pauseTaps.length && !this.paused) {
        this.taps = pauseTaps;
        for (const rule of this.scene.rules) {
          if (rule.when.type !== 'tapObject' || !ruleActions(rule).some((a) => a?.type === 'pause')) continue;
          for (const context of this.fired(rule, { dt: 0, screenTapped: true, left: [] })) this.runRule(rule, context);
        }
      }
      this.tutorials.reading(dt);
    } catch (error) {
      for (const owner of [...this.freezes.keys()]) if (owner.startsWith('tutorial:')) this.freezes.delete(owner);
      this.tutorials.stopForError(error instanceof Error ? error.message : String(error));
    } finally {
      this.flushPointerEvents();
    this.taps = [];
      this.drops = [];
      this.swipes = [];
      this.keyTap = false;
      this.pressed.clear();
      this.padPressed = [];
    }
    for (const e of this.entities) this.syncView(e);
    this.changeScene();
  }

  /** While paused no animation runs, yet a picture chosen by a value (`frameBy`) follows it: the icons of the upgrade cards just dealt. */
  private showChosenPicture(e: Entity): void {
    const visual = e.def.visual;
    if (!e.frames || visual.kind !== 'image' || !visual.frameBy) return;
    const texture = e.frames[clamp(Math.round(e.values.get(visual.frameBy) ?? 0), 0, e.frames.length - 1)];
    const sprite = e.view as Sprite;
    if (!texture || sprite.texture === texture) return;
    sprite.texture = texture;
    sprite.pivot.set(texture.width / 2, texture.height / 2);
  }

  /**
   * Objects that stand on the ground (`stands`) swap places among themselves, so that the lower one on the screen is
   * drawn in front. Everything else keeps its place in the drawing order; nothing is moved when the order is right.
   */
  private sortStanding(): void {
    const standing = this.entities.filter((e) => e.alive && e.def.stands && !e.def.fixed && e.view.parent === this.world);
    if (standing.length < 2) return;
    const children = this.world.children;
    const placeOf = new Map(children.map((c, i) => [c as Container, i]));
    const groups = new Map<number, Entity[]>();
    for (const e of standing) {
      const z = drawingZ(e.def);
      const group = groups.get(z);
      if (group) group.push(e);
      else groups.set(z, [e]);
    }
    let moved = false;
    for (const group of groups.values()) {
      const places = group.map((e) => placeOf.get(e.view)!).sort((a, b) => a - b);
      // The same height: the one drawn first stays behind.
      group.sort((a, b) => a.y + a.height - (b.y + b.height) || placeOf.get(a.view)! - placeOf.get(b.view)!);
      group.forEach((e, i) => {
        if (children[places[i]] !== e.view) [children[places[i]], moved] = [e.view, true];
      });
    }
    const group = this.world.renderGroup ?? this.world.parentRenderGroup;
    if (moved && group) group.structureDidChange = true;
  }

  /** While paused nothing moves and no clock runs; only rules about taps act, so that one of them can resume the game. */
  private updatePaused(dt: number): void {
    // A screen over the paused game is alive: its objects' entrances, and the give of a tapped button, play on.
    this.stepEffectTweens(dt, (t) => Boolean(t.entity.def.screen && this.openScreens.has(t.entity.def.screen)));
    const tapped = this.taps.length > 0 || this.keyTap;
    if (this.dialogue) {
      this.stepDialogue(tapped);
      this.flushPointerEvents();
    this.taps = [];
      this.drops = [];
      this.swipes = [];
      this.keyTap = false;
      this.pressed.clear();
      this.padPressed = [];
      return;
    }
    for (const rule of this.scene.rules) {
      if (rule.when.type !== 'tap' && rule.when.type !== 'tapObject') continue;
      for (const context of this.fired(rule, { dt: 0, screenTapped: tapped, left: [] })) {
        this.runRule(rule, context);
      }
    }
    this.runBehaviorRules({ dt: 0, screenTapped: tapped, left: [] }, (rule) => rule.when.type === 'tap' || rule.when.type === 'tapObject');
    for (const e of this.entities) {
      e.tappable = e.visible;
      this.showChosenPicture(e);
      this.syncView(e);
    }
    this.flushPointerEvents();
    this.taps = [];
    this.drops = [];
    this.swipes = [];
    this.keyTap = false;
    this.pressed.clear();
    this.padPressed = [];
    this.changeScene();
  }

  /**
   * Bodies that bump into a group (`bumpTag`) are pushed out of whatever of that group they overlap,
   * along the shorter way out. When the other has a body too, each gives way by half; nothing is pushed
   * into a wall of its own solid group, so the other gives way by all of it instead. Speed into the other is
   * dropped, so neither keeps pressing and jittering. A few rounds settle a crowd.
   */
  private separateBodies(): void {
    const bumpers = this.entities.filter((e) => e.alive && e.visible && this.bodyOf(e)?.bumpTag);
    if (!bumpers.length) return;
    const free = (e: Entity, dx: number, dy: number) => {
      const solid = this.bodyOf(e)?.solidTag;
      if (!solid) return true;
      const [x, y] = [e.x + dx, e.y + dy];
      return !this.tagged(solid).some((s) => s !== e && s.alive && s.visible && !s.def.slope &&
        x < s.x + s.width - 0.01 && x + e.width > s.x + 0.01 && y < s.y + s.height - 0.01 && y + e.height > s.y + 0.01);
    };
    for (let round = 0; round < 3; round++) {
      let moved = false;
      for (const e of bumpers) {
        const tag = this.bodyOf(e)!.bumpTag!;
        for (const o of this.tagged(tag)) {
          if (o === e || !o.alive || !o.visible) continue;
          // Measured on the collision boxes (inside any hitbox inset), so that once apart they still just touch.
          const ie = e.def.hitboxInset ?? 0;
          const io = o.def.hitboxInset ?? 0;
          const overlapX = Math.min(e.x + e.width - ie, o.x + o.width - io) - Math.max(e.x + ie, o.x + io);
          const overlapY = Math.min(e.y + e.height - ie, o.y + o.height - io) - Math.max(e.y + ie, o.y + io);
          if (overlapX <= 0.01 || overlapY <= 0.01) continue;
          const alongX = overlapX < overlapY;
          const sign = alongX ? (e.x + e.width / 2 < o.x + o.width / 2 ? -1 : 1) : (e.y + e.height / 2 < o.y + o.height / 2 ? -1 : 1);
          const depth = alongX ? overlapX : overlapY;
          const otherMoves = !!this.bodyOf(o) && !o.def.fixed;
          let mine = otherMoves ? depth / 2 : depth;
          let theirs = depth - mine;
          const step = (n: number) => (alongX ? [sign * n, 0] : [0, sign * n]) as [number, number];
          if (!free(e, ...step(mine))) [mine, theirs] = [0, otherMoves ? depth : 0];
          else if (theirs && !free(o, ...step(-theirs))) [mine, theirs] = [depth, 0];
          if (mine && !free(e, ...step(mine))) mine = 0;
          if (theirs && !free(o, ...step(-theirs))) theirs = 0;
          if (!mine && !theirs) continue;
          const [ex, ey] = step(mine);
          const [ox, oy] = step(-theirs);
          e.x += ex; e.y += ey;
          o.x += ox; o.y += oy;
          // Stop pressing into each other.
          if (alongX) {
            if (Math.sign(e.vx) === -sign) e.vx = 0;
            if (otherMoves && Math.sign(o.vx) === sign) o.vx = 0;
          } else {
            if (Math.sign(e.vy) === -sign) e.vy = 0;
            if (otherMoves && Math.sign(o.vy) === sign) o.vy = 0;
          }
          moved = true;
        }
      }
      if (!moved) break;
    }
  }

  /** The objects of each group, in the game's order; gathered when first asked for in a step, and again after the list changes. */
  private byTag = new Map<string, Entity[]>();

  /** Objects a spawner made in the current step, joining the list at the end of the behavior step. */
  private pendingSpawns: { entity: Entity }[] = [];
  private spawnWorldCache: SpawnWorld | null = null;

  /**
   * What spawning rules count (B1): alive, shown objects of a group or a prefab, including those made earlier this
   * frame that have not joined the list yet. A group is read through the group index, not the whole list.
   */
  spawnWorld(): SpawnWorld {
    const live = (e: Entity) => e.alive && e.visible;
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const game = this;
    return (this.spawnWorldCache ??= {
      group: (tag) => {
        const list = this.tagged(tag).filter(live);
        for (const { entity } of this.pendingSpawns) if (live(entity) && entity.def.tags.includes(tag)) list.push(entity);
        return list;
      },
      made: (id) => {
        const list = this.entities.filter((e) => live(e) && e.def.id === id);
        for (const { entity } of this.pendingSpawns) if (live(entity) && entity.def.id === id) list.push(entity);
        return list;
      },
      get log() {
        return game.encounters;
      },
    } as SpawnWorld);
  }

  /** The objects of a group (alive or not, seen or not: callers check), without looking through every object. */
  tagged(tag: string): Entity[] {
    let list = this.byTag.get(tag);
    if (!list) {
      list = this.entities.filter((e) => e.def.tags.includes(tag));
      this.byTag.set(tag, list);
    }
    return list;
  }

  /** The list of objects changed: the groups are gathered again, and contact questions look again. */
  private listChanged(): void {
    this.byTag.clear();
    this.contacts.stale();
  }

  bodyOf(e: Entity): BodyBehavior | undefined {
    return e.def.behaviors.find((b): b is BodyBehavior => b.type === 'body');
  }

  /** Whether an object jumps with the "pro" feel (JumperBehavior.feel). */
  private proJump(e: Entity): boolean {
    return e.def.behaviors.some((b) => b.type === 'jumper' && (b as JumperBehavior).feel === 'pro');
  }

  /**
   * The scene's pull on an object this step. With the "pro" jump: half near the top of a jump (a moment of hang time,
   * to aim), more when falling (a fall surer and quicker than the rise), as in the best platform games.
   */
  private pullOf(e: Entity): number {
    if (!this.proJump(e) || e.grounded) return this.gravity;
    if (Math.abs(e.vy) < PRO_HANG_SPEED) return this.gravity * 0.5;
    return e.vy > 0 ? this.gravity * PRO_FALL_PULL : this.gravity;
  }

  /**
   * Moves an object with a body one step. Seen from above (no weight), it meets walls by its hitbox (the picture less
   * `hitboxInset` all round), so a character with room round its drawing does not stop a hand's width from a wall.
   */
  private moveBody(e: Entity, body: BodyBehavior, dt: number, steered = false): void {
    const inset = body.gravity ? 0 : Math.max(0, Math.min(e.def.hitboxInset ?? 0, e.width / 2 - 1, e.height / 2 - 1));
    if (!inset) return this.moveBox(e, body, dt, steered);
    e.x += inset;
    e.y += inset;
    e.width -= inset * 2;
    e.height -= inset * 2;
    try {
      this.moveBox(e, body, dt, steered);
    } finally {
      e.x -= inset;
      e.y -= inset;
      e.width += inset * 2;
      e.height += inset * 2;
    }
  }

  /** Moves an object with a body one step, stopping it at objects of its solid group and, if asked, at the world's edges. */
  private moveBox(e: Entity, body: BodyBehavior, dt: number, steered = false): void {
    // Whatever it stands on carries it along: a moving platform, a lift.
    if (e.ground?.alive) {
      e.x += e.ground.x - e.ground.prevX;
      e.y += e.ground.y - e.ground.prevY;
    }
    e.ground = null;
    e.against = null;
    const wasGrounded = e.grounded;
    e.wallSide = 0;
    if (body.gravity) {
      e.vy += this.pullOf(e) * dt;
      if (this.proJump(e)) e.vy = Math.min(e.vy, PRO_FALL_TOP);
    }
    const fallSpeed = e.vy;
    // Friction slows what is not being steered: on the ground when it has weight, all the time when seen from above.
    if (body.friction && body.friction > 0 && !steered && (!body.gravity || wasGrounded)) {
      const keep = Math.exp(-body.friction * 12 * dt);
      e.vx *= keep;
      if (!body.gravity) e.vy *= keep;
      if (Math.abs(e.vx) < 2) e.vx = 0;
      if (!body.gravity && Math.abs(e.vy) < 2) e.vy = 0;
    }
    const all = body.solidTag
      ? this.tagged(body.solidTag).filter((s) => s !== e && s.alive && s.visible)
      : [];
    // Ramps are met by their sloping surface, not as boxes.
    const solids = all.filter((s) => !s.def.slope && s.def.visual.kind !== 'terrain');
    const ramps = all.filter((s) => s.def.slope || s.def.visual.kind === 'terrain');
    const startX = e.x;
    const startBottom = e.y + e.height;
    const startTop = e.y;
    const blocked = (s: Entity) =>
      e.x < s.x + s.width && e.x + e.width > s.x && e.y < s.y + s.height && e.y + e.height > s.y;
    // A bounce too small to see is treated as stopping, or the object would jitter forever.
    const rebound = (speed: number, factor: number) => (Math.abs(speed * factor) < 40 ? 0 : -speed * factor);
    e.grounded = false;
    const jumper = e.def.behaviors.find((b): b is JumperBehavior => b.type === 'jumper');
    const land = (on: Entity | null) => {
      e.grounded = true;
      e.ground = on;
      if (jumper) e.jumpsLeft = jumper.maxJumps;
    };
    const limit = e.def.fixed ? this.project.meta : this.scene;
    const edgeFactor = body.edges === 'bounce' ? 1 : 0;

    // Seen from above and steered: blocked by the end of a wall, it slips along it toward the opening (corner
    // forgiveness), so the player need not line up to the pixel to go through a gap.
    const free = (x: number, y: number) => !solids.some((s) => x < s.x + s.width && x + e.width > s.x && y < s.y + s.height && y + e.height > s.y);
    const rounds = steered && !body.gravity && !body.oneWay;
    const round = (wall: Entity, along: 'x' | 'y', way: number, push: number, cross: number) => {
      const [at, size, start, span] = along === 'y' ? [e.y, e.height, wall.y, wall.height] : [e.x, e.width, wall.x, wall.width];
      const before = at + size - start; // slip back (up / left) by this to clear the wall
      const after = start + span - at; // or on (down / right) by this
      const [need, dir] = before <= after ? [before, -1] : [after, 1];
      // Only near the end of the wall, and not against the way the player is steering.
      if (need <= 0 || need > size * 0.45 || cross * dir < 0) return;
      const [nx, ny] = along === 'y' ? [e.x + way, at + dir * need] : [at + dir * need, e.y + way];
      if (!free(nx, ny)) return;
      const step = dir * Math.min(need, push);
      if (along === 'y') e.y += step;
      else e.x += step;
    };
    const wantX = e.vx;

    // One axis at a time, so sliding along a wall or floor works.
    e.x += e.vx * dt;
    // Faster than half its own width in a step, it is swept: whatever lies between where it was and where it got
    // to stops it, so it cannot pass through a thin wall (Phase 2). Slower, it is tested where it got to.
    const sweptX = Math.abs(e.x - startX) > e.width / 2;
    const rightward = e.x > startX;
    const blockedX = (s: Entity) => sweptX
      ? Math.min(startX, e.x) < s.x + s.width && Math.max(startX, e.x) + e.width > s.x && e.y < s.y + s.height && e.y + e.height > s.y
      : blocked(s);
    // Jump-through platforms have no sides: only their tops stop anything.
    for (const s of body.oneWay ? [] : solids) {
      if (!blockedX(s)) continue;
      // Standing still and pushed by a moving wall, it gives way to the side it is already on.
      const fromLeft = sweptX ? rightward : e.vx !== 0 ? e.vx > 0 : e.x + e.width / 2 < s.x + s.width / 2;
      // Something that can be pushed goes ahead of it, if there is room.
      if (e.vx !== 0 && this.shove(s, fromLeft ? e.x + e.width - s.x : e.x - (s.x + s.width))) continue;
      e.x = fromLeft ? s.x - e.width : s.x + s.width;
      if (e.vx !== 0) {
        e.wallSide = fromLeft ? 1 : -1;
        e.against = s;
      }
      e.vx = rebound(e.vx, body.bounce);
      if (rounds && wantX !== 0) round(s, 'y', Math.sign(wantX), Math.abs(wantX) * dt, e.vy);
    }
    // A ramp's steep side is a wall to whatever comes at it from beyond that side.
    for (const r of body.oneWay ? [] : ramps) {
      if (!blocked(r) || startBottom <= r.y + 1) continue;
      if (r.def.visual.kind === 'terrain') {
        const heights = r.def.visual.heights;
        if (startX >= r.x + r.width - 0.5 && startBottom > r.y + r.height * heights[heights.length - 1]) {
          e.x = r.x + r.width;
          e.vx = rebound(e.vx, body.bounce);
        } else if (startX + e.width <= r.x + 0.5 && startBottom > r.y + r.height * heights[0]) {
          e.x = r.x - e.width;
          e.vx = rebound(e.vx, body.bounce);
        }
      } else if (r.def.slope === 'rise' && startX >= r.x + r.width - 0.5) {
        e.x = r.x + r.width;
        e.vx = rebound(e.vx, body.bounce);
      } else if (r.def.slope === 'fall' && startX + e.width <= r.x + 0.5) {
        e.x = r.x - e.width;
        e.vx = rebound(e.vx, body.bounce);
      }
    }
    if (body.edges === 'wrap') {
      // Out one side, in the other. Top and bottom are left open.
      if (e.x + e.width < 0) e.x = limit.width;
      else if (e.x > limit.width) e.x = -e.width;
    } else if (body.edges !== 'none' && (e.x < 0 || e.x + e.width > limit.width)) {
      e.x = clamp(e.x, 0, limit.width - e.width);
      e.vx = rebound(e.vx, edgeFactor);
    }

    const bottomBefore = e.y + e.height;
    const wantY = e.vy;
    e.y += e.vy * dt;
    // Swept too when it falls or rises more than half its height in a step.
    const topBefore = bottomBefore - e.height;
    const sweptY = Math.abs(e.y - topBefore) > e.height / 2;
    const downward = e.y > topBefore;
    const blockedY = (s: Entity) => sweptY
      ? e.x < s.x + s.width && e.x + e.width > s.x && Math.min(topBefore, e.y) < s.y + s.height && Math.max(topBefore, e.y) + e.height > s.y
      : blocked(s);
    for (const s of solids) {
      if (!blockedY(s)) continue;
      const falling = sweptY ? downward : e.vy > 0;
      // From below or from inside, a jump-through platform is not there.
      if (body.oneWay && !(falling && bottomBefore <= s.y + 1)) continue;
      if (falling) {
        e.y = s.y - e.height;
        land(s);
      } else {
        e.y = s.y + s.height;
      }
      e.vy = rebound(e.vy, body.bounce);
      if (rounds && wantY !== 0) round(s, 'x', Math.sign(wantY), Math.abs(wantY) * dt, wantX);
    }
    // Ramps: whatever was on or above the surface stands on it, walking up as the surface rises.
    // Coming down a ramp it stays on the surface rather than hopping off it at every step.
    // A box stands on a slope by its corner on the high side: the highest point of the surface under it.
    const foot = (r: Entity, left: number) => clamp(r.def.slope === 'rise' ? Math.min(left + e.width, r.x + r.width) : Math.max(left, r.x), r.x, r.x + r.width);
    const travelled = Math.abs(e.x - startX);
    for (const r of ramps) {
      if (e.x >= r.x + r.width || e.x + e.width <= r.x) continue;
      const v = r.def.visual;
      const support = (x: number) => v.kind === 'terrain' ? terrainTop(r, v.heights, x, x + e.width) : surfaceAt(r, foot(r, x))!;
      const surface = support(e.x);
      const before = support(startX);
      const bottom = e.y + e.height;
      const steepness = r.height / Math.max(1, r.width);
      const reach = (v.kind === 'terrain' ? Math.abs(surface - before) : travelled * steepness) + 4;
      const wasOnOrAbove = startBottom <= before + reach;
      const sticks = wasGrounded && e.vy >= 0 && !e.rising && bottom < surface && surface - bottom <= reach;
      if ((bottom > surface && wasOnOrAbove && e.vy >= 0) || sticks) {
        e.y = surface - e.height;
        e.vy = 0;
        land(r);
      } else if (!body.oneWay && e.vy < 0 && blocked(r) && startTop >= r.y + r.height - 1) {
        e.y = r.y + r.height;
        e.vy = rebound(e.vy, body.bounce);
      }
    }

    if (body.edges !== 'none' && body.edges !== 'wrap' && (e.y < 0 || e.y + e.height > limit.height)) {
      if (e.y > 0) land(null);
      e.y = clamp(e.y, 0, limit.height - e.height);
      e.vy = rebound(e.vy, edgeFactor);
    }

    // A rolling ball turns by as much as it travelled around its edge.
    if (body.roll) e.angle += (e.x - startX) / Math.max(1, Math.min(e.width, e.height) / 2);

    if (e.grounded) {
      e.airTime = 0;
      if (!wasGrounded) {
        this.landings.push({ entity: e, on: e.ground });
        if (jumper) this.landingJuice(e, fallSpeed);
      }
    } else {
      e.airTime += dt;
      // Walking off an edge leaves a moment in which the jump from the ground still works; after that it is gone.
      if (jumper && e.airTime > (jumper.coyote ?? COYOTE) && e.jumpsLeft === jumper.maxJumps) e.jumpsLeft = jumper.maxJumps - 1;
    }
  }

  /**
   * Tries to push an object that can be pushed sideways by `dx`. It moves only
   * if nothing it cannot pass through is in the way, so a crate against a wall
   * (or against another crate) stays put. Says whether it moved.
   */
  private shove(s: Entity, dx: number): boolean {
    const body = s.def.behaviors.find((b): b is BodyBehavior => b.type === 'body');
    if (!body?.pushable || Math.abs(dx) < 1e-6) return false;
    // How far it can go that way: all of dx, or up to whatever is in the way, so it ends flush against a wall.
    let room = dx;
    const limit = s.def.fixed ? this.project.meta : this.scene;
    if (body.edges !== 'none' && body.edges !== 'wrap') room = dx > 0 ? Math.min(room, limit.width - (s.x + s.width)) : Math.max(room, -s.x);
    if (body.solidTag) {
      for (const o of this.tagged(body.solidTag)) {
        if (o === s || !o.alive || !o.visible || o.def.slope) continue;
        if (!(s.y < o.y + o.height && s.y + s.height > o.y)) continue;
        if (dx > 0 && o.x >= s.x + s.width - 0.5) room = Math.min(room, o.x - (s.x + s.width));
        else if (dx < 0 && o.x + o.width <= s.x + 0.5) room = Math.max(room, o.x + o.width - s.x);
      }
    }
    if (dx > 0 ? room <= 0 : room >= 0) return false;
    s.x += room;
    // Moved only part of the way: it is now against something, and whatever pushed it stops there too.
    return room === dx;
  }

  /**
   * One step of real physics. Fingers holding objects tell the physics where
   * they are; afterwards, what each moving object stands on is read back, for
   * jumping and the "land" trigger.
   */
  private stepPhysics(dt: number): void {
    const physics = this.physics!;
    for (const p of this.pointers.values()) {
      if (p.drag?.held) physics.aim(p.drag.entity, this.inSpaceOf(p.drag.entity, p));
    }
    // The pedal of anything the player drives: the right arrow or a touch on the right half of the screen is forward, the left backward.
    let pedal = (this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('ArrowLeft') ? 1 : 0);
    for (const p of this.pointers.values()) if (this.steers(p)) pedal += p.x > this.view.width / 2 ? 1 : -1;
    physics.throttle = Math.sign(pedal);
    const falling = new Map(this.entities.map((e) => [e, e.vy]));
    physics.step(this.entities, dt, this.gravity);
    this.impacts(physics.hits);
    for (const e of this.entities) {
      const standing = physics.standing(e);
      if (standing === undefined) continue;
      const was = e.grounded;
      const jumper = e.def.behaviors.find((b): b is JumperBehavior => b.type === 'jumper');
      e.grounded = standing !== null;
      e.ground = standing?.on ?? null;
      if (e.grounded) {
        e.airTime = 0;
        if (jumper && e.vy >= -1) e.jumpsLeft = jumper.maxJumps;
        if (!was) {
          this.landings.push({ entity: e, on: e.ground });
          if (jumper) this.landingJuice(e, falling.get(e) ?? 0);
        }
      } else {
        e.airTime += dt;
        if (jumper && e.airTime > (jumper.coyote ?? COYOTE) && e.jumpsLeft === jumper.maxJumps) e.jumpsLeft = jumper.maxJumps - 1;
      }
    }
  }

  /**
   * What hits do by themselves: an object of a material makes its sound, as loud as the hit was hard,
   * and something breakable hit hard enough shatters.
   */
  private impacts(hits: { a: Entity; b: Entity; speed: number }[]): void {
    this.knocksThisStep = 0;
    for (const hit of hits) {
      for (const e of [hit.a, hit.b]) {
        const p = e.def.behaviors.find((b): b is PhysicsBehavior => b.type === 'physics');
        if (!p || !e.alive) continue;
        if (p.breaks && p.breaks > 0 && hit.speed >= p.breaks) {
          this.shatter(e, p);
          continue;
        }
        if (!p.material || p.material === 'custom' || hit.speed < 140 || this.knocksThisStep >= 3) continue;
        if (this.time - (this.lastKnock.get(e) ?? -1) < 0.12) continue;
        this.lastKnock.set(e, this.time);
        this.knocksThisStep += 1;
        this.sound(MATERIALS[p.material].sound, Math.min(100, 15 + hit.speed / 14));
      }
    }
  }

  /**
   * Breaks an object into four pieces (six if it is long), each showing its part of the picture, flying
   * apart with the speed it had. The pieces are plain physics, fade out and are gone in a few seconds;
   * they belong to no group, so they never count as the object.
   */
  private shatter(e: Entity, p: PhysicsBehavior): void {
    e.alive = false;
    const v = e.def.visual;
    const long = e.width > e.height * 1.6 ? [3, 2] : e.height > e.width * 1.6 ? [2, 3] : [2, 2];
    const [cols, rows] = long;
    const [w, h] = [e.width / cols, e.height / rows];
    const centre = { x: e.x + e.width / 2, y: e.y + e.height / 2 };
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const crop = v.kind === 'image' && v.crop ? v.crop : { x: 0, y: 0, w: 1, h: 1 };
        const visual: GameObject['visual'] = v.kind === 'image'
          ? { kind: 'image', asset: e.image ?? v.asset, crop: { x: crop.x + c * crop.w / cols, y: crop.y + r * crop.h / rows, w: crop.w / cols, h: crop.h / rows } }
          : v.kind === 'rect' || v.kind === 'ellipse' ? { ...v, kind: 'rect', radius: 0 } : { kind: 'rect', color: '#9e9e9e' };
        const piece: GameObject = {
          ...e.def, id: `${e.def.id}~${r}${c}`, name: e.def.name, tags: [], width: w, height: h, rotation: 0, round: false,
          health: undefined, healthBar: false, glow: undefined, visual, rules: undefined,
          behaviors: [
            { ...p, kind: 'moving', breaks: 0, drag: 'none', rotates: true, weight: feel(p).weight * 0.6, material: p.material, passTag: '' },
            { type: 'lifetime', seconds: 2.5 + this.random() },
          ],
        } as GameObject;
        const dx = (c + 0.5) * w - e.width / 2, dy = (r + 0.5) * h - e.height / 2;
        const away = { x: Math.cos(e.angle) * dx - Math.sin(e.angle) * dy, y: Math.sin(e.angle) * dx + Math.cos(e.angle) * dy };
        const piece_ = this.createEntity(piece, centre.x + away.x - w / 2, centre.y + away.y - h / 2);
        const reach = Math.hypot(away.x, away.y) || 1;
        piece_.vx = e.vx + (away.x / reach) * (120 + this.random() * 160);
        piece_.vy = e.vy + (away.y / reach) * (120 + this.random() * 160) - 120;
        piece_.angle = e.angle;
        piece_.spawned = true;
        this.insertAbove(piece_, e);
      }
    }
    const color = v.kind === 'rect' || v.kind === 'ellipse' ? v.color : '#d8c8a8';
    this.burst(e, color, 14);
    this.sound(p.material === 'glass' || p.material === 'ice' ? 'shatter' : p.material === 'metal' ? 'clang' : 'boom', p.material === 'glass' ? 80 : 45);
  }

  /**
   * A character coming down hard squashes for a moment and kicks up a little
   * dust at its feet, so a landing is felt.
   */
  private landingJuice(e: Entity, speed: number): void {
    if (speed < 350) return;
    const hard = Math.min(1, (speed - 350) / 1200);
    e.squash = { x: 1.12 + hard * 0.16, y: 0.88 - hard * 0.14, left: 0.2, span: 0.2 };
    this.dust(e);
    // Only from a fall long enough to matter (a hop on flat ground is answered by its squash alone).
    if (hard > 0.15) this.feel('land', e, hard);
  }

  /** A little dust at an object's feet. */
  private dust(e: Entity): void {
    const layer = this.layerOf(e);
    const feet = { x: e.x + e.width / 2, y: e.y + e.height };
    for (let i = 0; i < 6 && this.particles.length < MAX_PARTICLES; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const size = 8 + Math.random() * 10;
      const view = (this.particlePool.pop() ?? new Graphics()).circle(0, 0, size / 2).fill('#f2ede4');
      view.position.set(feet.x + side * e.width * 0.25, feet.y - 4);
      layer.addChild(view);
      const span = 0.35 + Math.random() * 0.2;
      this.particles.push({ view, vx: side * (60 + Math.random() * 120), vy: -20 - Math.random() * 50, life: span, span, gravity: 0, grow: 2.2, alpha: 0.75 });
    }
  }

  /** When each object last answered each moment (feedback), so the same moment is not answered twice. */
  private lastFeel = new Map<string, number>();
  /** Interactable objects used this step (first: the object, second: who used it), for the `interact` trigger. */
  interacted: Context[] = [];
  /** The interactable object whose prompt shows now (the nearest in reach), and the prompt itself. */
  interactFocus: Entity | null = null;
  private prompt: Container | null = null;
  private promptText: Text | null = null;
  private promptBack: Graphics | null = null;
  private readonly usedOnce = new WeakSet<Entity>();
  /** Whether the player has used a keyboard: prompts then name the key, otherwise they say "Tap". */
  private keyboardUsed = false;
  private useKeySet: Set<string> | null = null;
  /** E and Enter, and every key the game names for an interactable thing or for a button (tapObject's key). */
  private useKeys(): Set<string> {
    if (this.useKeySet) return this.useKeySet;
    const keys = new Set(['KeyE', 'Enter', 'NumpadEnter']);
    const walk = (rules: Rule[] | undefined) => rules?.forEach((r) => {
      if (r.when.type === 'tapObject' && r.when.key) keys.add(r.when.key);
    });
    for (const scene of this.project.scenes) {
      walk(scene.rules);
      for (const o of [...scene.objects, ...scene.prefabs]) {
        for (const b of o.behaviors) if (b.type === 'interactable' && b.key) keys.add(b.key);
      }
    }
    return (this.useKeySet = keys);
  }
  /** The moments answered lately, newest last (for the playtest lab and the debug panel): at most 32. */
  feelLog: { event: FeedbackEvent; time: number; id: string | null; shake: number; hitstop: number }[] = [];
  /**
   * Answers a moment of play (a jump, a hit, a coin) under the game's feedback profile (runtime/feedback.ts).
   * `fromRule` is a `feedback` action: it answers even when the game has no profile ("responsive" then). An engine
   * moment is answered only when the game names a profile, so games made before stay exactly as they were.
   */
  feel(event: FeedbackEvent, e: Entity | null, strength = 1, fromRule: FeedbackProfile | null = null, color?: string): void {
    const profile = fromRule ?? feedbackProfileOf(this.project.meta);
    const style = this.project.meta.vfx;
    if (!profile && !style) return;
    if (style && e && e.alive) this.momentEffect(event, e, strength, style, color, !!profile);
    const key = `${event}:${e ? (this.uids.get(e) ?? e.def.id) : '-'}`;
    const last = this.lastFeel.get(key);
    if (last !== undefined && this.time - last < 0.1 && this.time >= last) return;
    this.lastFeel.set(key, this.time);
    // The game's effects style (meta.vfx, D): the library's effect for this moment, as well as the feedback.
    if (!profile) return;
    const r = feedbackRecipe(profile, event, strength, this.reducedMotion());
    this.feelLog.push({ event, time: this.time, id: e?.def.id ?? null, shake: r.shake ?? 0, hitstop: r.hitstop ?? 0 });
    if (this.feelLog.length > 32) this.feelLog.shift();
    // The game's own sound for this moment (meta.audio.sounds) answers it in place of the profile's.
    const mine = this.project.meta.audio?.sounds?.[event];
    // (An engine dash or jump already played it through momentSound; the feedback action's has not.)
    if (mine && (fromRule || (event !== 'dash' && event !== 'jump'))) this.sound(mine.sound, mine.volume);
    else if (r.sound) this.sound(r.sound);
    if (r.shake && r.shake > (this.shakeLeft > 0 ? this.shakeStrength : 0)) {
      this.shakeLeft = SHAKE_SECONDS;
      this.shakeStrength = r.shake;
      this.shakeAxis = event === 'land' ? 'up' : 'both';
    }
    if (r.punch && !this.punch) this.punch = { amount: 1 + r.punch, left: 0.15, span: 0.15 };
    if (r.hitstop && this.slowLeft <= 0) {
      this.slowScale = 0;
      this.slowLeft = r.hitstop;
    }
    if (e && e.alive) {
      if (r.burst) this.burst(e, color ?? r.color ?? '#ffffff', r.burst);
      if (r.dust) this.dust(e);
      if (r.flash) this.flashObject(e, event === 'damage' || event === 'death' ? '#ff5252' : '#ffffff', r.flash);
    }
    if (r.vibrate) {
      try {
        navigator.vibrate?.(r.vibrate);
      } catch {
        // No vibration on this device.
      }
    }
  }

  /**
   * meta.vfx (D): an engine moment also plays the library effect for it, in the game's style. With a feedback
   * profile as well, the effect's own shake, hit-stop and punch are left to the profile (never both). A rule's own
   * matching explicit VFX in the same synchronous action execution replaces the deferred automatic VFX.
   */
  private momentEffect(event: FeedbackEvent, e: Entity, strength: number, style: VfxStyle, color: string | undefined, profiled: boolean): void {
    const name = MOMENT_EFFECTS[event];
    if (!name) return;
    const effect = effectNamed(name, this.project.effects, style);
    if (!effect) return;
    const parts = profiled ? effect.parts.filter((p) => p.kind !== 'shake' && p.kind !== 'hitstop' && p.kind !== 'punch' && p.kind !== 'flash') : effect.parts;
    const moving = Math.hypot(e.vx, e.vy) > 20;
    const main = color && /^#[0-9a-fA-F]{6}$/.test(color) ? color : event === 'destroy' || event === 'hit' ? this.colourOf(e) : (effect.color ?? '#ffffff');
    this.vfx.play({ ...effect, parts }, {
      x: e.x + e.width / 2,
      y: event === 'land' ? e.y + e.height : e.y + e.height / 2,
      angle: event === 'land' ? -Math.PI / 2 : moving ? Math.atan2(e.vy, e.vx) + (event === 'dash' ? Math.PI : 0) : e.facing < 0 ? Math.PI : 0,
      to: null,
      entity: e,
      follow: false,
      fixed: !!e.def.fixed,
      color: /^#[0-9a-fA-F]{6}$/.test(main) ? parseInt(main.slice(1), 16) : 0xffffff,
      scale: clamp(strength, 0.5, 2),
      owner: this.actingOwner,
      runId: this.actingRun,
      name: `${name} (${event})`,
      moment: true,
      kind: name,
    });
  }

  /**
   * Things the player uses when close (the `interactable` behavior): the nearest one in reach of its user shows a
   * prompt; its key (E or Enter by default), a tap on the prompt, or a tap on it, uses it. Only one shows at a time,
   * so a door beside a lever is never opened by the lever's key.
   */
  private stepInteractions(): void {
    this.interacted = [];
    let best: { e: Entity; by: Entity; b: InteractableBehavior; d: number } | null = null;
    if (this.mode.kind === 'play') {
      for (const e of this.entities) {
        if (!e.alive || !e.visible || this.usedOnce.has(e)) continue;
        const b = e.def.behaviors.find((x): x is InteractableBehavior => x.type === 'interactable');
        if (!b) continue;
        const [cx, cy] = [e.x + e.width / 2, e.y + e.height / 2];
        for (const by of this.tagged(b.by || 'player')) {
          if (!by.alive || !by.visible || by === e) continue;
          const d = Math.hypot(by.x + by.width / 2 - cx, by.y + by.height / 2 - cy);
          if (d <= (b.distance || 140) && (!best || d < best.d)) best = { e, by, b, d };
        }
      }
    }
    this.interactFocus = best?.e ?? null;
    if (best) {
      const { e, by, b } = best;
      const keys = b.key ? [b.key] : ['KeyE', 'Enter', 'NumpadEnter'];
      const promptBox = this.prompt?.visible ? this.prompt.getBounds() : null;
      const tapped = this.age > TAP_GRACE && this.taps.some((t) => {
        if (t.only) return t.only.includes(e) && contains(this.boxOf(e), this.inSpaceOf(e, t));
        if (promptBox && t.x >= promptBox.x && t.x <= promptBox.x + promptBox.width && t.y >= promptBox.y && t.y <= promptBox.y + promptBox.height) return true;
        return contains(this.boxOf(e), this.inSpaceOf(e, t));
      });
      if (keys.some((k) => this.pressed.has(k)) || tapped) {
        this.interacted.push({ first: e, second: by });
        if (b.once) this.usedOnce.add(e);
      }
    }
    this.drawPrompt(best?.e ?? null, best?.b ?? null);
  }

  /** The small prompt above the thing in reach: "E  Open" where a keyboard is used, "Open" to tap on a phone. */
  private drawPrompt(e: Entity | null, b: InteractableBehavior | null): void {
    if (!e || !b || this.usedOnce.has(e)) {
      if (this.prompt) this.prompt.visible = false;
      return;
    }
    if (!this.prompt || this.prompt.destroyed) {
      this.prompt = new Container();
      this.promptBack = new Graphics();
      this.promptText = new Text({ text: '', style: { fontFamily: [this.project.meta.fontFamily, FALLBACK_FONT, 'sans-serif'], fontSize: 26, fill: '#ffffff', fontWeight: 'bold' } });
      this.prompt.addChild(this.promptBack, this.promptText);
      this.world.addChild(this.prompt);
    }
    const keyName = b.key ? b.key.replace(/^Key|^Digit/, '').replace('Arrow', '') : 'E';
    const touch = !this.keyboardUsed && Boolean(globalThis.matchMedia?.('(pointer: coarse)').matches);
    const label = touch ? `Tap   ${b.prompt || 'Use'}` : `${keyName}   ${b.prompt || 'Use'}`;
    const text = this.promptText!;
    if (text.text !== label) text.text = label;
    const [w, h] = [text.width + 28, 44];
    const back = this.promptBack!;
    back.clear().roundRect(0, 0, w, h, 14).fill({ color: '#0d1330', alpha: 0.82 }).stroke({ width: 2, color: '#ffffff', alpha: 0.7 });
    // The key in its own little cap, so it reads as a key to press.
    if (!touch) back.roundRect(7, 7, 14 + keyName.length * 15, 30, 8).fill({ color: '#ffffff', alpha: 0.2 });
    text.position.set(14, (h - text.height) / 2);
    // Gently bobbing above the object, in the world (it moves with the camera like the object).
    const bob = Math.sin(this.time * 4) * 3;
    this.prompt.position.set(e.x + e.width / 2 - w / 2, e.y - h - 14 + bob);
    this.prompt.visible = true;
    // Always on top of the world.
    if (this.prompt.parent === this.world && this.world.children[this.world.children.length - 1] !== this.prompt) this.world.addChild(this.prompt);
  }

  /** How many view pixels one CSS pixel of the page is (the canvas is scaled to fit): a finger-sized button is 44 CSS
   *  px whatever the screen (C final 2). 1 when the canvas is not on a page yet. */
  viewPerCssPixel(): number {
    try {
      const w = this.app?.canvas?.getBoundingClientRect?.().width;
      return w ? this.view.width / w : 1;
    } catch {
      return 1;
    }
  }

  /** Motion kept small: the game asks for it, or the device's own setting does. */
  reducedMotion(): boolean {
    if (this.project.meta.reducedMotion) return true;
    if (this.options.reducedMotion !== undefined) return this.options.reducedMotion;
    try {
      return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    } catch {
      return false;
    }
  }

  /** Draws ropes and springs, and a sling being pulled: its band, and dots along where it would fly. */
  private drawPhysics(): void {
    const physics = this.physics!;
    const lines = physics.lines();
    const pulls = physics.pulls();
    if (lines.length === 0 && pulls.length === 0 && !this.physicsDrawn) return;
    const g = this.physicsView.clear();
    this.physicsDrawn = lines.length > 0 || pulls.length > 0;
    const z = this.z;
    const at = (p: Point) => ({ x: (p.x - this.camera.x) * z, y: (p.y - this.camera.y) * z });
    for (const line of lines) {
      const [from, to] = [at(line.from), at(line.to)];
      const [dx, dy] = [to.x - from.x, to.y - from.y];
      const length = Math.hypot(dx, dy) || 1;
      const [nx, ny] = [-dy / length, dx / length];
      if (line.kind === 'rope') {
        // A twisted rope: a dark edge, a lighter body, and slanted strands along it.
        const w = Math.max(3, 6 * z);
        g.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width: w + 2.5 * z, color: '#3e2415', cap: 'round' });
        g.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width: w, color: '#b98a52', cap: 'round' });
        const step = 9 * z;
        for (let d = step / 2; d < length; d += step) {
          const [cx, cy] = [from.x + (dx * d) / length, from.y + (dy * d) / length];
          const [ux, uy] = [dx / length, dy / length];
          g.moveTo(cx - nx * w * 0.45 - ux * w * 0.35, cy - ny * w * 0.45 - uy * w * 0.35).lineTo(cx + nx * w * 0.45 + ux * w * 0.35, cy + ny * w * 0.45 + uy * w * 0.35);
        }
        g.stroke({ width: Math.max(1, 1.6 * z), color: '#6b4524' });
        continue;
      }
      // A spring is a metal coil, squeezed or stretched with the distance it spans.
      const coil = () => {
        g.moveTo(from.x, from.y);
        const turns = 12;
        for (let i = 1; i < turns; i++) {
          const side = (i % 2 === 0 ? -1 : 1) * 10 * z;
          g.lineTo(from.x + (dx * i) / turns + nx * side, from.y + (dy * i) / turns + ny * side);
        }
        g.lineTo(to.x, to.y);
      };
      coil();
      g.stroke({ width: Math.max(3, 6 * z), color: '#37424f', join: 'round', cap: 'round' });
      coil();
      g.stroke({ width: Math.max(1.5, 3 * z), color: '#c9d4df', join: 'round', cap: 'round' });
    }
    for (const pull of pulls) {
      const [anchor, centre] = [at(pull.anchor), at(pull.centre)];
      // Two rubber bands from either side of the rest point to the stone, a little apart.
      const [dx, dy] = [centre.x - anchor.x, centre.y - anchor.y];
      const length = Math.hypot(dx, dy) || 1;
      const [nx, ny] = [(-dy / length) * 16 * z, (dx / length) * 16 * z];
      for (const side of [-1, 1]) {
        g.moveTo(anchor.x + nx * side, anchor.y + ny * side).lineTo(centre.x, centre.y).stroke({ width: Math.max(4, 9 * z), color: '#5a1f12', cap: 'round' });
        g.moveTo(anchor.x + nx * side, anchor.y + ny * side).lineTo(centre.x, centre.y).stroke({ width: Math.max(2, 4 * z), color: '#c8452a', cap: 'round' });
      }
      if (pull.throwSpeed.x === 0 && pull.throwSpeed.y === 0) continue;
      const gravity = pull.gravity ? this.gravity : 0;
      // About a second of flight, the dots thinning out as they go.
      for (let i = 1; i <= 18; i++) {
        const t = i * 0.06;
        const dot = at({ x: pull.centre.x + pull.throwSpeed.x * t, y: pull.centre.y + pull.throwSpeed.y * t + 0.5 * gravity * t * t });
        const r = Math.max(2, (7 - i * 0.25) * z);
        const alpha = Math.max(0.2, 0.95 - i * 0.04);
        g.circle(dot.x, dot.y + 1.5 * z, r).fill({ color: '#000000', alpha: alpha * 0.3 });
        g.circle(dot.x, dot.y, r).fill({ color: '#ffffff', alpha });
      }
    }
  }

  insertAbove(entity: Entity, below: Entity): void {
    // A copy with another drawing order than what made it goes where its z puts it among the rest.
    if (drawingZ(entity.def) !== drawingZ(below.def)) return this.placeByZ(entity);
    this.entities.splice(this.entities.indexOf(below) + 1, 0, entity);
    this.listChanged();
    const layer = this.layerOf(entity);
    // In another layer there is no "just above"; it goes on top of that layer.
    if (layer === this.layerOf(below)) layer.addChildAt(entity.view, layer.getChildIndex(below.view) + 1);
    else layer.addChild(entity.view);
  }

  /** Puts a new object in front of everything of its layer with the same or a lower z, behind any with a higher one. */
  private placeByZ(entity: Entity): void {
    const layer = this.layerOf(entity);
    const z = drawingZ(entity.def);
    const before = this.entities.find((e) => e.alive && this.layerOf(e) === layer && e.view.parent === layer && drawingZ(e.def) > z);
    if (before) {
      this.entities.splice(this.entities.indexOf(before), 0, entity);
      layer.addChildAt(entity.view, layer.getChildIndex(before.view));
    } else {
      this.entities.push(entity);
      layer.addChild(entity.view);
    }
    this.listChanged();
  }

  // ── Rules ────────────────────────────────────────────────────────────────

  private runRules(dt: number, screenTapped: boolean, left: Entity[]): void {
    // Deaths are handed to the rules one frame later, so every rule sees them whatever its place in the list.
    this.diedLastFrame = this.died;
    this.died = [];
    // Messages sent since the rules last ran arrive now; ones sent now arrive next step, so a message can never loop forever within one step.
    this.inbox = this.outbox;
    this.outbox = [];
    // The same for sequences and tutorials that ended: their triggers see them now, once.
    this.sequences.beginStep();
    this.tutorials.beginStep();
    // Everything moved since the rules last asked where things are.
    this.contacts.stale();
    const step: TriggerStep = { dt, screenTapped, left };
    // Steps of sequences and tutorials that wait for a trigger ask it now, with the rules, before any rule acts.
    this.sequences.observe(step);
    this.tutorials.observe(step);
    for (const rule of this.scene.rules) {
      for (const context of this.fired(rule, step)) {
        this.runRule(rule, context);
      }
    }
    this.runBehaviorRules(step);
  }

  /**
   * A rule whose trigger happened, on one occasion: its actions if every condition holds, then its sub-rules in
   * order, each the same way and about the same objects; its "otherwise" if not (and no sub-rule).
   */
  private runRule(rule: Rule | SubRule, context: Context): void {
    const sub=!('when' in rule);
    this.ruleIntelligence.record(rule.id,sub?'subEvaluated':'matched',this.time);
    const before = this.self;
    if (context.self) this.self = context.self;
    try {
      const ran = [rule.condition, ...(rule.also ?? [])].every((c) => !c || this.holds(c, context));
      this.ruleIntelligence.record(rule.id,ran?'conditionPassed':'conditionFailed',this.time);
      this.logRule(rule.id, ran,ran?'then':'otherwise',Boolean(rule.otherwise?.length),sub);
      if (ran) {
        this.runActions(rule.then, {...context,ruleId:rule.id,ruleBranch:'then'});
        for (const sub of rule.sub ?? []) this.runRule(sub, context);
      } else if (rule.otherwise?.length) this.runActions(rule.otherwise, {...context,ruleId:rule.id,ruleBranch:'otherwise'});
    } finally {
      this.self = before;
    }
  }

  // ── Custom behaviors (item 3 of the 2026-11-27 roadmap) ─────────────────

  /** The settings of an object's custom behaviors, as its own values: what it sets, or the behavior's own. */
  private settingsOf(def: GameObject): [string, number][] {
    const out: [string, number][] = [];
    for (const b of def.behaviors) {
      if (b.type !== 'custom') continue;
      const made = this.project.customBehaviors?.find((d) => d.id === b.behavior);
      for (const s of made?.settings ?? []) out.push([s.name, b.settings?.[s.name] ?? s.initial]);
    }
    return out;
  }

  /**
   * The rules of every custom behavior, for each object that has it, one object at a time: "this object" is that
   * object, and each rule keeps its own clocks and memories for each object (a rule "every 2 seconds" counts for each
   * one from when it appeared). "When the scene starts" is, for an object, when it first takes part: at the start for
   * the objects placed in the scene, when made for the ones made during play. `only` limits the rules looked at.
   */
  private runBehaviorRules(step: TriggerStep, only?: (rule: Rule) => boolean): void {
    const made = this.project.customBehaviors;
    if (!made?.length) return;
    for (const behavior of made) {
      if (behavior.rules.length === 0) continue;
      const owners = this.entities.filter((e) => e.alive && e.def.behaviors.some((b) => b.type === 'custom' && b.behavior === behavior.id));
      for (const owner of owners) {
        const number = this.uids.get(owner) ?? 0;
        for (const rule of behavior.rules) {
          if (only && !only(rule)) continue;
          if (!owner.alive) break;
          const own = this.ownRule(rule, number);
          let contexts: Context[];
          this.self = owner;
          try {
            if (rule.when.type === 'start') {
              contexts = this.ruleDone.has(own.id) ? [] : [{}];
              this.ruleDone.add(own.id);
            } else contexts = this.fired(own, step);
          } finally {
            this.self = undefined;
          }
          for (const context of contexts) this.runRule(own, { ...context, self: owner });
        }
      }
    }
  }

  /** Release the custom trigger cache when its actor ends, including E overlap owner metadata. */
  private forgetOwner(e:Entity):void {
    const number=this.uids.get(e);if(number===undefined)return;
    for(const [key,owners] of this.pointerBindings){for(const [id,uid] of owners)if(uid===number)owners.delete(id);if(!owners.size)this.pointerBindings.delete(key);}
    for(const b of (e.base??e.def).behaviors){
      if(b.type!=='custom')continue;
      const definition=this.project.customBehaviors?.find(d=>d.id===b.behavior);
      for(const rule of definition?.rules??[]){
        const cache=this.ownRules.get(rule),owned=cache?.get(number);
        if(owned){this.forgetRule(owned.id);this.pointerBindings.delete(`${owned.id}|${number}`);this.overlaps.forget(owned);cache!.delete(number);}
      }
    }
  }

  /** A custom behavior's rule as it is for one object: the same rule under an id of its own (id#object number). */
  private ownRule(rule: Rule, number: number): Rule {
    let forRule = this.ownRules.get(rule);
    if (!forRule) this.ownRules.set(rule, (forRule = new Map()));
    let own = forRule.get(number);
    if (!own) forRule.set(number, (own = { ...rule, id: `${rule.id}#${number}` }));
    return own;
  }

  /** Notes for the try-out tools that a rule's trigger happened; the same rule again straight after is counted, not listed twice. */
  logRule(rule: string, ran: boolean,branch='question',otherwise=false,sub=false): void {
    if (this.mode.kind !== 'play') return;
    const last = this.ruleLog.at(-1);
    if (last && last.rule === rule && last.ran === ran && last.reason === branch && last.scene === this.scene.id) {
      last.count += 1;
      last.time = this.time;
      return;
    }
    this.ruleLog.push({ scene: this.scene.id, rule, time: this.time, ran, count: 1, status:branch==='question'?'question-evaluated':sub?'sub-rule-evaluated':ran?'condition-passed':otherwise?'otherwise-executed':'condition-failed',triggerMatched:branch==='question'?undefined:!sub,conditionPassed:ran,actionsExecuted:false,otherwiseExecuted:false,reason:branch });
    if (this.ruleLog.length > 40) this.ruleLog.shift();
  }

  /** Performs actions in order. A "wait" sets the rest aside until its time has passed. */
  private runActions(actions: Action[], context: Context): void {
    this.vfx.beginEvent();
    try {
      this.executeActions(actions, context);
    } finally {
      this.vfx.endEvent();
    }
  }

  private executeActions(actions: Action[], context: Context): void {
    // An action of a custom behavior, even one that waited: "this object" is the one it was about.
    if (context.self && this.self !== context.self) {
      const before = this.self;
      this.self = context.self;
      try {
        return this.runActions(actions, context);
      } finally {
        this.self = before;
      }
    }
    // An action may move, make, remove or reorder objects: the groups and the next contact question look again.
    // Not after actions that never touch an object ("still": a value, a sound, a message), the most common ones.
    for (const action of actions) {
      if (actionBlocks.get(action.type)?.still) continue;
      this.listChanged();
      break;
    }
    for (let i = 0; i < actions.length; i++) {
      const action = actions[i];
      // A wait, or words to read: the rest of the rule runs later.
      if (context.ruleId)this.noteRuleAction(context);
      if (actionBlocks.get(action.type)?.takesRest) return actionBlocks.get(action.type)!.run(this, action as never, context, actions.slice(i + 1));
      this.perform(action, context);
    }
  }

  private noteRuleAction(context:Context):void {
    this.ruleIntelligence.record(context.ruleId!,context.ruleBranch==='otherwise'?'otherwiseExecuted':'actionsExecuted',this.time);
    const last=[...this.ruleLog].reverse().find(r=>r.rule===context.ruleId);
    if(last){last.actionsExecuted=true;last.status=context.ruleBranch==='otherwise'?'otherwise-executed':'actions-executed';if(context.ruleBranch==='otherwise')last.otherwiseExecuted=true;}
  }

  /** The occasions, this frame, on which a rule's trigger happened. Every trigger is a block in its own file (src/blocks/triggers/). */
  private fired(rule: Rule, step: TriggerStep): Context[] {
    this.ruleIntelligence.record(rule.id,'evaluated',this.time);
    const result=triggerBlocks.get(rule.when.type)!.fired(this, rule.when as never, rule, step);
    if(!result.length){const input=['tap','tapObject','pointer','swipe','holding'].includes(rule.when.type);const blocked=input&&(this.frozen||this.blocked('tap'));this.ruleIntelligence.record(rule.id,blocked?'blocked':'skipped',this.time,blocked?'input gate/reading freeze (target exceptions may apply)':'trigger did not match');}
    return result;
  }

  /** True on the frame a rule's test turns from false to true. `initial` is what it is taken to have been before the first frame. */
  becameTrue(ruleId: string, truth: boolean, initial: boolean): boolean {
    const was = this.ruleTruth.get(ruleId) ?? initial;
    this.ruleTruth.set(ruleId, truth);
    return truth && !was;
  }

  /** Every action is a block in its own file (src/blocks/actions/), listed in src/blocks/registry.ts. */
  private perform(action: Action, context: Context): void {
    actionBlocks.get(action.type)?.run(this, action as never, context, []);
  }

  /** Throws small squares out from the middle of an object. They are decoration only: nothing can touch them. */
  burst(from: Entity, color: string, count: number): void {
    const box = this.boxOf(from);
    for (let i = 0; i < Math.min(count, MAX_BURST); i++) {
      const size = 6 + Math.random() * 10;
      const angle = Math.random() * Math.PI * 2;
      const speed = 150 + Math.random() * 400;
      const view = (this.particlePool.pop() ?? new Graphics()).rect(-size / 2, -size / 2, size, size).fill(color);
      view.position.set(box.x + box.width / 2, box.y + box.height / 2);
      this.layerOf(from).addChild(view);
      const span = 0.4 + Math.random() * 0.4;
      this.particles.push({ view, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: span, span, gravity: 900 });
    }
  }

  /** Leaves one dot of a trail where an object is, drawn behind it. */
  puff(from: Entity, color: string, size: number): void {
    if (this.particles.length >= MAX_PARTICLES) return;
    const view = (this.particlePool.pop() ?? new Graphics()).circle(0, 0, size / 2).fill(color);
    view.position.set(from.x + from.width / 2, from.y + from.height / 2);
    const layer = this.layerOf(from);
    layer.addChildAt(view, Math.max(0, layer.getChildIndex(from.view)));
    const span = 0.45;
    this.particles.push({ view, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: span, span, gravity: 0 });
  }

  /** Moves effects, glides, burst pieces and the screen shake along by one frame. */
  private stepEffects(dt: number): void {
    stepTweens(this, dt);
    this.stepVisualEffects(dt);
    this.stepEffectTweens(dt);
    for (const e of this.entities) {
      if (e.squash && (e.squash.left -= dt) <= 0) e.squash = null;
    }
    this.stepEffectsRest(dt);
  }

  /** Moves pops, entrances, fades and glides along; `only`: just these (the objects of a screen, while paused). */
  private stepEffectTweens(dt: number, only?: (t: Tween) => boolean): void {
    for (const t of this.tweens) {
      if (only && !only(t)) continue;
      const e = t.entity;
      t.elapsed = Math.min(t.seconds, t.elapsed + dt);
      const part = Math.max(0, t.elapsed) / t.seconds;
      const done = part >= 1;
      switch (t.kind) {
        case 'pop':
          e.scale = 1 + 0.35 * Math.sin(Math.PI * part);
          break;
        case 'grow':
          e.scale = part;
          break;
        case 'shrink':
          e.scale = 1 - part;
          if (done) e.alive = false;
          break;
        case 'fadeIn':
          e.fade = part;
          break;
        case 'fadeOut':
          e.fade = 1 - part;
          if (done) {
            e.visible = false;
            e.fade = 1;
          }
          break;
        case 'dissolve':
          // Fades while specks of it break away and drift off; gone at the end.
          e.fade = (1 - part) ** 1.5;
          if (Math.random() < 0.8) this.puff(e, this.colourOf(e), Math.max(4, Math.min(e.width, e.height) * 0.12));
          if (done) {
            e.visible = false;
            e.fade = 1;
          }
          break;
        case 'glide': {
          // Slow at both ends and quick in the middle, unless another easing was chosen.
          const along = eased(t.ease, part);
          const to = t.space === 'design' ? this.designPoint(e, t.to.x, t.to.y) : t.to;
          const x = t.from.x + (to.x - t.from.x) * along, y = t.from.y + (to.y - t.from.y) * along;
          let blocked = false;
          if (t.sweep && t.motion) { blocked = this.swept.move(e, x, y, t.sweep, t.motion).stopped; if (blocked) t.elapsed = t.seconds; this.place(e,e.x,e.y); }
          else this.place(e, x, y);
          if (done && !blocked && t.space === 'design') this.place(e, t.to.x, t.to.y, 'design');
          break;
        }
        case 'press':
          e.scale = 1 - 0.12 * Math.sin(Math.PI * part);
          break;
      }
    }
    this.tweens = this.tweens.filter((t) => t.elapsed < t.seconds && t.entity.alive);
  }

  private stepEffectsRest(dt: number): void {

    for (const e of this.entities) {
      if (!e.flash) continue;
      e.flash.left -= dt;
      if (e.flash.left > 0) this.paintFlash(e);
      else {
        const done = e.flash.filter;
        e.flash = null;
        this.applyFilters(e);
        done.destroy();
      }
    }
    if (this.zoomGlide) this.stepZoom(dt);
    if (this.darknessGlide) {
      const glide = this.darknessGlide;
      glide.elapsed = Math.min(glide.seconds, glide.elapsed + dt);
      const part = glide.seconds > 0 ? glide.elapsed / glide.seconds : 1;
      this.darkness = glide.from + (glide.to - glide.from) * part;
      if (part >= 1) this.darknessGlide = null;
    }

    this.stepParticles(dt);
    this.vfx.step(dt);
    this.stepBag(dt);

    this.shakeOffset.x = this.shakeOffset.y = 0;
    if (this.shakeLeft > 0) {
      this.shakeLeft -= dt;
      // The shake dies away rather than stopping dead.
      const reach = this.shakeStrength * Math.max(0, this.shakeLeft / SHAKE_SECONDS);
      // Along one line when asked, swinging from side to side rather than jittering.
      const swing = Math.sin(this.shakeLeft * 70) * reach;
      if (this.shakeAxis === 'side') this.shakeOffset.x = swing;
      else if (this.shakeAxis === 'up') this.shakeOffset.y = swing;
      else {
        this.shakeOffset.x = (this.vfx.random() * 2 - 1) * reach;
        this.shakeOffset.y = (this.vfx.random() * 2 - 1) * reach;
      }
    }
    this.stepScreenEffects(dt);
    this.stepDayNight();
    this.stepLiquids();
  }

  // ── What the effects system asks of the game (runtime/vfx.ts VfxHost) ──────────────────────────────

  vfxLayer(fixed: boolean): Container {
    return fixed ? this.hud : this.world;
  }

  screenSize(): { width: number; height: number } {
    return this.view;
  }

  shakeView(strength: number, axis: 'both' | 'side' | 'up'): void {
    if (this.reducedMotion()) return;
    if (strength <= (this.shakeLeft > 0 ? this.shakeStrength : 0)) return;
    this.shakeLeft = SHAKE_SECONDS;
    this.shakeStrength = strength;
    this.shakeAxis = axis;
  }

  hitstopFor(seconds: number): void {
    if (this.reducedMotion()) return;
    if (this.slowLeft > 0) return;
    this.slowScale = 0;
    this.slowLeft = seconds;
  }

  punchView(amount: number): void {
    if (this.reducedMotion()) return;
    if (!this.punch) this.punch = { amount: 1 + amount, left: 0.15, span: 0.15 };
  }

  flashObject(e: VfxEntity, color: string, seconds: number): void {
    const ent = e as Entity;
    if (!ent.alive) return;
    const fullScreen = ent.width >= this.view.width * 0.9 && ent.height >= this.view.height * 0.9;
    if (fullScreen && !this.vfx.admitScreenFlash(seconds)) return;
    const previous = this.flashAt.get(ent);
    if (!fullScreen && this.reducedMotion() && previous !== undefined && this.time >= previous && this.time - previous < 0.34) {
      if (ent.flash) ent.flash.left = Math.max(ent.flash.left, Math.max(0.05, seconds));
      return;
    }
    this.flashAt.set(ent, this.time);
    const filter = ent.flash?.filter ?? new ColorMatrixFilter();
    ent.flash = { color, left: Math.max(0.05, seconds), span: Math.max(0.05, seconds), filter };
    this.applyFilters(ent);
    this.paintFlash(ent);
  }

  soundFx(name: string, volume?: number): void {
    this.sound(name, volume === undefined ? undefined : volume * 100);
  }

  /** Mixes the flash colour into the object's own, strongly at first and fading to nothing. */
  paintFlash(e: Entity): void {
    if (!e.flash) return;
    const fullScreen = e.width >= this.view.width * 0.9 && e.height >= this.view.height * 0.9;
    const intensity = this.reducedMotion() ? (fullScreen ? 0.06 : 0.25) : 1;
    const k = clamp(e.flash.left / e.flash.span, 0, 1) * intensity;
    const hex = e.flash.color.replace('#', '');
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255 || 0);
    const keep = 1 - k;
    e.flash.filter.matrix = [keep, 0, 0, 0, r * k, 0, keep, 0, 0, g * k, 0, 0, keep, 0, b * k, 0, 0, 0, 1, 0];
  }

  /** Moves a camera zoom along, easing in and out, and keeps the followed object in the middle as it goes. */
  /** A character starts to speak: the game waits, the box shows, and the words appear letter by letter. */
  speak(action: Extract<Action, { type: 'say' }>, rest: Action[], context: Context): void {
    if (this.dialogue) destroyTree(this.dialogue.view);
    const { width: W, height: H } = this.view;
    const font = [this.project.meta.fontFamily, FALLBACK_FONT, 'sans-serif'];
    const view = new Container();
    const box = new Graphics().roundRect(24, H - 330, W - 48, 290, 28).fill({ color: '#141a2e', alpha: 0.94 }).stroke({ width: 5, color: action.color });
    const name = new Text({ text: action.speaker, style: { fontFamily: font, fontSize: 38, fontWeight: 'bold', fill: action.color, padding: 12 } });
    name.position.set(56, H - 312);
    const words = new Text({ text: '', style: { fontFamily: font, fontSize: 36, fill: '#ffffff', wordWrap: true, wordWrapWidth: W - 120, lineHeight: 48, padding: 12 } });
    words.position.set(56, H - 254);
    const more = new Text({ text: '▼', style: { fontFamily: font, fontSize: 30, fill: action.color } });
    more.position.set(W - 90, H - 92);
    view.addChild(box, name, words, more);
    this.app.stage.addChild(view);
    const text = fillTemplate(action.speaker === '' ? action.text : action.text, this.variables, new Map(), this.textVariables);
    this.dialogue = { speaker: action.speaker, text, color: action.color, since: this.inputNow(), rest, context, view };
    this.paused = true;
    this.momentSound('button', 'click', 40, { channel: 'ui' });
    this.drawDialogue();
  }

  /** How many letters of the words show: about forty a second. */
  private dialogueShown(): number {
    const d = this.dialogue;
    return d ? Math.min(d.text.length, Math.floor(((this.inputNow() - d.since) / 1000) * 40)) : 0;
  }

  private drawDialogue(): void {
    const d = this.dialogue;
    if (!d) return;
    const shown = this.dialogueShown();
    (d.view.getChildAt(2) as Text).text = d.text.slice(0, shown);
    // The arrow that says "tap for more" blinks once all the words are there.
    d.view.getChildAt(3).visible = shown >= d.text.length && Math.floor(this.inputNow() / 400) % 2 === 0;
  }

  /** A tap shows all the words at once, or, once they are all there, closes the box and goes on. */
  private stepDialogue(tapped: boolean): void {
    const d = this.dialogue!;
    if (tapped && this.inputNow() - d.since > 150) {
      if (this.dialogueShown() < d.text.length) d.since = -1e9;
      else {
        destroyTree(d.view);
        this.dialogue = null;
        this.paused = false;
        this.runActions(d.rest, d.context);
        return;
      }
    }
    this.drawDialogue();
  }

  private achievements(): string[] {
    try {
      return JSON.parse(localStorage.getItem(this.savedKey('#achievements')) ?? '[]');
    } catch {
      return [];
    }
  }

  /** The first time only: kept on the device, and a gold banner slides in to say so. */
  achieve(name: string): void {
    const got = this.achievements();
    if (got.includes(name)) return;
    try {
      localStorage.setItem(this.savedKey('#achievements'), JSON.stringify([...got, name]));
    } catch { /* Storage unavailable: shown, not kept. */ }
    if(this.toasts.length>=8){this.notificationStats.overflow++;return;}
    const text=Array.from(name).slice(0,160).join('');if(text!==name)this.notificationStats.truncated++;
    this.toasts.push({text,expires:this.age+10});
  }

  private clearToasts(): void {
    if(this.toast){destroyTree(this.toast.view);this.toast=null;}this.toasts=[];
  }

  readNotifications() {
    return {active:this.toast?.view.visible?1:0,retained:this.toast?1:0,queued:this.toasts.length,queueCapacity:8,...this.notificationStats,placement:this.toast?.box?{...this.toast.box}:null};
  }

  private makeToastView(label:string,width:number):Container {
    const view=new Container(),font=[this.project.meta.fontFamily,FALLBACK_FONT,'sans-serif'];
    view.addChild(new Graphics().roundRect(0,0,width,104,18).fill({color:'#2a1f05',alpha:.95}).stroke({width:2,color:'#ffd23f'}));
    const text=new Text({text:label,style:{fontFamily:font,fontSize:28,lineHeight:32,fontWeight:'bold',fill:'#ffe066',wordWrap:true,breakWords:true,wordWrapWidth:Math.max(1,width-84),padding:4}});
    if(text.height>64){
      const letters=Array.from(label);let low=0,high=letters.length,best='…';
      for(let n=0;low<=high&&n<8;n++){const middle=Math.floor((low+high)/2);text.text=letters.slice(0,middle).join('')+'…';if(text.height<=64){best=text.text;low=middle+1;}else high=middle-1;}
      text.text=best;
    }
    if(text.text!==label)this.notificationStats.truncated++;
    text.position.set(72,36);view.addChild(text);
    const heading=new Text({text:'Achievement',style:{fontFamily:font,fontSize:18,fontWeight:'bold',fill:'#ffd23f',padding:4}});heading.position.set(72,8);heading.visible=width>=220;view.addChild(heading);
    const cup=new Text({text:'🏆',style:{fontSize:36,padding:4}});cup.position.set(18,24);view.addChild(cup);
    return view;
  }

  private stepToast(dt: number): void {
    if(!this.toast && !this.toasts.length)return;
    while(this.toasts[0] && this.toasts[0].expires<=this.age){this.toasts.shift();this.notificationStats.expired++;}
    const W=this.view.width,H=this.view.height,width=Math.min(560,Math.max(1,W-24)),height=104;
    if(this.toast && this.toast.width!==width){
      const view=this.makeToastView(this.toast.label,width);destroyTree(this.toast.view);this.app.stage.addChild(view);
      this.toast.view=view;this.toast.width=width;this.toast.box=null;this.notificationStats.relayouts++;
    }
    const tutorial=this.tutorials.read();
    const avoid=[...this.controlBoxes().map(box=>({box,label:'control',weight:3})),...this.hudBoxes().map(box=>({box,label:'HUD',weight:2})),...this.vfx.reservedBoxes().map(box=>({box,label:'essential warning',weight:3}))];
    if(tutorial?.placement?.box)avoid.push({box:tutorial.placement.box,label:'tutorial',weight:3});
    for(const box of [tutorial?.skipButton,tutorial?.continueButton])if(box)avoid.push({box,label:'tutorial control',weight:3});
    const box=placeNotice({width,height},{x:12,y:12,width:W-24,height:H-24},avoid,this.toast?.box);
    if(!this.toast){
      if(!this.toasts.length)return;
      if(!box){this.notificationStats.deferred++;return;}
      const item=this.toasts.shift()!,view=this.makeToastView(item.text,width);
      this.app.stage.addChild(view);this.toast={view,left:2.6,expires:item.expires,box,label:item.text,width};this.notificationStats.shown++;
      this.momentSound('achievement','powerup',60,{channel:'ui'});
    }
    const toast=this.toast;
    if(toast.expires<=this.age || toast.left<=0){if(toast.expires<=this.age)this.notificationStats.expired++;destroyTree(toast.view);this.toast=null;return;}
    toast.view.visible=Boolean(box);
    if(!box){this.notificationStats.deferred++;return;}
    toast.box=box;toast.view.position.set(box.x,box.y);toast.left-=dt;
    toast.view.alpha=this.reducedMotion()?1:Math.min(1,(2.6-toast.left)/.15,toast.left/.15);
  }

  private topScores(): number[] {
    try {
      const list = JSON.parse(localStorage.getItem(this.savedKey('#top')) ?? '[]');
      return Array.isArray(list) ? list.filter((n) => typeof n === 'number') : [];
    } catch {
      return [];
    }
  }

  recordScore(value: number): void {
    const list = [...this.topScores(), value].sort((a, b) => b - a).slice(0, 5);
    try {
      localStorage.setItem(this.savedKey('#top'), JSON.stringify(list));
    } catch { /* Storage unavailable. */ }
    this.showTop(list);
  }

  /** The variables top1, top2, top3 (when the game has them) show the best scores. */
  private showTop(list: number[]): void {
    for (let i = 1; i <= 5; i++) if (this.variables.has('top' + i)) this.variables.set('top' + i, list[i - 1] ?? 0);
  }

  /** Whether any of these keys went down since the last step, or a button of the group was touched. */
  asked(keys: string[], tag: string): boolean {
    return keys.some((k) => this.pressed.has(k)) || (tag !== '' && this.taps.some((t) => this.hitsTag(t, tag)));
  }

  /** A platform hero's special moves, worked out just before its body moves. */
  private stepMoves(e: Entity, m: MovesBehavior, body: BodyBehavior, dt: number): void {
    const jumper = e.def.behaviors.find((b): b is JumperBehavior => b.type === 'jumper');
    const walker = e.def.behaviors.find((b): b is WalkerBehavior => b.type === 'walker');
    // The scene's pull this step, taken back by moves that float (a dash, hanging on a ladder).
    const pull = body.gravity ? this.pullOf(e) * dt : 0;
    if (e.kick && e.kick.left > 0) {
      e.vx = e.kick.vx;
      e.kick.left -= dt;
    }
    e.dashCool = Math.max(0, (e.dashCool ?? 0) - dt);
    if (m.dash && e.dashCool <= 0 && !e.pounding && this.asked(['ShiftLeft', 'ShiftRight', 'KeyX'], m.dashTag)) {
      e.dashLeft = 0.18;
      e.dashCool = 0.7;
      e.dashDir = e.facing || 1;
      e.squash = { x: 1.3, y: 0.78, left: 0.2, span: 0.2 };
      this.momentSound('dash', 'jump', 35);
      this.feel('dash', e);
    }
    if ((e.dashLeft ?? 0) > 0) {
      e.dashLeft! -= dt;
      e.vx = (e.dashDir ?? 1) * Math.max(900, (walker?.speed ?? 320) * 3);
      e.vy = -pull;
      this.puff(e, '#ffffff', Math.min(e.width, e.height) * 0.4);
    }
    if (m.wallJump && !e.grounded && e.wallSide && e.vy > 160 - pull) e.vy = 160 - pull;
    if (m.climbTag) {
      const ladder = this.entities.find((o) => o !== e && o.alive && o.visible && o.def.tags.includes(m.climbTag) &&
        e.x < o.x + o.width && e.x + e.width > o.x && e.y < o.y + o.height && e.y + e.height > o.y);
      const up = (['ArrowUp', 'KeyW'].some((k) => this.keys.has(k)) || (!this.blocked('jump') && this.keys.has('Space'))) || Boolean(jumper?.on === 'button' && this.held(jumper.buttonTag));
      const down = ['ArrowDown', 'KeyS'].some((k) => this.keys.has(k)) || (m.poundTag !== '' && this.held(m.poundTag));
      if (!ladder || e.rising) e.climbing = false;
      else if (up || down || e.climbing) {
        // On the ladder: up and down by the buttons, and it hangs there when they are let go.
        e.climbing = true;
        e.pounding = false;
        e.vy = ((down ? 1 : 0) - (up ? 1 : 0)) * 260 - pull;
        if (jumper) e.jumpsLeft = jumper.maxJumps;
        // Not stepping off sideways: it slides to the middle of the ladder, so it climbs clear of the edges of the hole.
        if (Math.abs(e.vx) < 1) e.x += (ladder.x + ladder.width / 2 - (e.x + e.width / 2)) * Math.min(1, dt * 12);
      }
    }
    if (m.crouch) this.crouch(e, m, body);
    if (m.pound && !e.grounded && !e.climbing && !e.pounding && this.asked(['ArrowDown', 'KeyS'], m.poundTag)) {
      e.pounding = true;
      e.rising = false;
      e.dashLeft = 0;
    }
    if (e.pounding) {
      e.vx = 0;
      e.vy = Math.max(e.vy, 1500);
    }
  }

  /**
   * Crouching: on the ground with down held, it drops to six tenths of its height (its feet stay where they are) and
   * creeps; let go, it stands up again, unless something solid is right above it.
   */
  private crouch(e: Entity, m: MovesBehavior, body: BodyBehavior): void {
    const down = ['ArrowDown', 'KeyS'].some((k) => this.keys.has(k)) || (m.poundTag !== '' && this.held(m.poundTag));
    if (!e.crouchFrom && down && e.grounded && !e.climbing) {
      const low = Math.round(e.height * 0.6);
      e.crouchFrom = e.height;
      e.y += e.height - low;
      e.height = low;
    } else if (e.crouchFrom && (!down || !e.grounded)) {
      const rise = e.crouchFrom - e.height;
      const blocked = body.solidTag !== '' && this.tagged(body.solidTag).some((s) => s !== e && s.alive && s.visible &&
        e.x < s.x + s.width && e.x + e.width > s.x && e.y - rise < s.y + s.height && e.y > s.y);
      if (!blocked) {
        e.y -= rise;
        e.height = e.crouchFrom;
        e.crouchFrom = 0;
      }
    }
    if (e.crouchFrom) e.vx *= 0.35;
  }

  /** A ground pound hits the ground: a thud, dust, a jolt up and down, and it squashes flat for a moment. */
  private poundLanded(e: Entity): void {
    e.pounding = false;
    e.squash = { x: 1.35, y: 0.7, left: 0.25, span: 0.25 };
    this.burst(e, '#d7c4a3', 18);
    this.sound('thud', 80);
    this.shakeLeft = SHAKE_SECONDS;
    this.shakeStrength = 10;
    this.shakeAxis = 'up';
  }

  /** Cells of water and lava, which move through their frames as the game plays. */
  private liquidTiles: { sprite: Sprite; style: Exclude<TileStyle, 'flat'>; cell: number; open: OpenSides; variant: number }[] = [];
  private liquidFrame = 0;

  /** Water and lava cells show their next frame a few times a second. */
  private stepLiquids(): void {
    const frame = Math.floor(this.time / 0.18) % 4;
    if (frame === this.liquidFrame || this.liquidTiles.length === 0) return;
    this.liquidFrame = frame;
    this.liquidTiles = this.liquidTiles.filter((t) => !t.sprite.destroyed);
    for (const t of this.liquidTiles) t.sprite.texture = tileTexture(t.style, t.cell, t.open, t.variant, frame);
  }

  /** The camera's visit to something else, and how long it has left there. */
  focus: { entity: Entity; left: number } | null = null;

  /** A dodge roll: a quick dash the way it is going (or facing), safe from harm while it lasts. */
  roll(e: Entity, b: SteerBehavior, way: Point | null, dt: number): void {
    e.rollCool = Math.max(0, (e.rollCool ?? 0) - dt);
    if (e.rollCool <= 0 && this.asked(['ShiftLeft', 'ShiftRight', 'KeyX'], b.rollTag ?? '')) {
      e.rollLeft = 0.3;
      e.rollCool = 0.8;
      e.rollDir = way ?? { x: e.facing || 1, y: 0 };
      e.safeUntil = this.time + 0.4;
      e.squash = { x: 1.25, y: 0.8, left: 0.3, span: 0.3 };
      this.momentSound('dash', 'jump', 35);
    }
    if ((e.rollLeft ?? 0) > 0) {
      e.rollLeft! -= dt;
      const d = e.rollDir ?? { x: 1, y: 0 };
      e.vx = d.x * b.speed * 2.6;
      e.vy = d.y * b.speed * 2.6;
      this.puff(e, '#ffffff', Math.min(e.width, e.height) * 0.35);
    }
  }

  /** The colour an object is mostly, for specks of it: its own colour, or a light grey for a picture. */
  private colourOf(e: Entity): string {
    const v = e.def.visual;
    return e.color ?? (v.kind === 'rect' || v.kind === 'ellipse' || v.kind === 'text' ? v.color : '#e8e2d6');
  }

  /** A homing object turns toward the nearest of its group, no faster than its turn, keeping its speed. */
  home(e: Entity, b: HomingBehavior, dt: number): void {
    if (!e.homing) {
      // It sets off with the speed it was given: by a shot, or its mover.
      const mover = e.def.behaviors.find((m): m is MoverBehavior => m.type === 'mover');
      if (mover && e.vx === 0 && e.vy === 0) [e.vx, e.vy] = [mover.vx, mover.vy];
      e.homing = true;
    }
    const speed = Math.hypot(e.vx, e.vy);
    const target = this.nearest(e, b.targetTag);
    if (!target || speed < 1) return;
    const want = Math.atan2(target.y + target.height / 2 - (e.y + e.height / 2), target.x + target.width / 2 - (e.x + e.width / 2));
    const now = Math.atan2(e.vy, e.vx);
    let turn = want - now;
    while (turn > Math.PI) turn -= 2 * Math.PI;
    while (turn < -Math.PI) turn += 2 * Math.PI;
    const most = (b.turn * Math.PI / 180) * dt;
    const angle = now + clamp(turn, -most, most);
    e.vx = Math.cos(angle) * speed;
    e.vy = Math.sin(angle) * speed;
    e.angle = angle + Math.PI / 2;
  }

  /** Ripples spreading and dying away, the view's punch closer and back, and the old screen's flicker. */
  private stepScreenEffects(dt: number): void {
    if (this.waves.length) {
      for (const w of this.waves) {
        w.filter.time += dt;
        w.left -= dt;
      }
      const done = this.waves.filter((w) => w.left <= 0);
      if (done.length) {
        this.waves = this.waves.filter((w) => w.left > 0);
        this.applyLook();
        for (const w of done) w.filter.destroy();
      }
    }
    const { width, height } = this.view;
    let scale = 1;
    if (this.punch) {
      this.punch.left -= dt;
      const p = clamp(1 - this.punch.left / this.punch.span, 0, 1);
      // In fast, out slow.
      const k = p < 0.2 ? p / 0.2 : 1 - ((p - 0.2) / 0.8) ** 0.6;
      scale = 1 + (this.punch.amount - 1) * k;
      if (this.punch.left <= 0) this.punch = null;
    }
    this.scenery.pivot.set(width / 2, height / 2);
    this.scenery.position.set(width / 2 + this.shakeOffset.x, height / 2 + this.shakeOffset.y);
    this.scenery.scale.set(scale);
    this.animateRetro(dt);
  }

  /** The arcade screen's lines roll and its noise changes; the old film flickers and gets new scratches. */
  private animateRetro(dt: number): void {
    const r = this.retroFilter;
    if (r instanceof CRTFilter) {
      r.time += dt * 2;
      r.seed = Math.random();
    } else if (r instanceof OldFilmFilter) r.seed = Math.random();
  }

  /** A scene with a day length darkens to night and lightens to day again, unless a rule is changing the darkness. */
  private stepDayNight(): void {
    const length = this.scene.dayLength ?? 0;
    if (length <= 0 || this.darknessGlide) return;
    const day = clamp(this.scene.darkness ?? 0, 0, 1);
    const night = Math.max(day, 0.82);
    // It starts at midday, is darkest halfway through, and is day again at the end.
    const dusk = 0.5 - 0.5 * Math.cos((2 * Math.PI * this.time) / length);
    this.darkness = day + (night - day) * dusk;
  }

  stepZoom(dt: number): void {
    const glide = this.zoomGlide!;
    glide.elapsed = Math.min(glide.seconds, glide.elapsed + dt);
    const part = glide.seconds > 0 ? glide.elapsed / glide.seconds : 1;
    const eased = part * part * (3 - 2 * part);
    // Zoom about the middle of the view, so the scene does not slide off to one side.
    const { width, height } = this.view;
    const middle = { x: this.camera.x + width / this.z / 2, y: this.camera.y + height / this.z / 2 };
    this.playZoom = glide.from + (glide.to - glide.from) * eased;
    this.setCamera(middle.x - width / this.z / 2, middle.y - height / this.z / 2);
    if (part >= 1) this.zoomGlide = null;
  }

  /** Runtime coordinates remain the compatible default; fixed design points explicitly opt into layout. */
  place(e: Entity, x: number, y: number, space: 'runtime' | 'design' = 'runtime'): void {
    if (e.def.fixed && this.mode.kind === 'play') {
      const base = this.hudBase.get(e) ?? { x: e.x, y: e.y, width: e.width, height: e.height };
      Object.assign(base, { x, y, spaceX: space, spaceY: space });
      this.hudBase.set(e, base);
      if (space === 'design') { const offset = this.hudOffset(e, base); x += offset.x; y += offset.y; }
    }
    e.x = e.homeX = x;
    e.y = e.homeY = y;
    e.age = 0;
    e.sway = 0;
    e.animApplied = null;
    this.contacts.moved(e);
  }

  /** A position tween changes only its own axis; the untouched axis keeps its responsive anchor. */
  placeAxis(e: Entity, axis: 'x' | 'y', value: number): void {
    const base = this.hudBase.get(e), other = axis === 'x' ? 'y' : 'x';
    const saved = base && { value: base[other], space: other === 'x' ? base.spaceX : base.spaceY };
    this.place(e, axis === 'x' ? value : e.x, axis === 'y' ? value : e.y);
    if (base && saved) { base[other] = saved.value; if (other === 'x') base.spaceX = saved.space; else base.spaceY = saved.space; }
  }

  /** Resolve a design-space HUD endpoint without mutating it (glides may recompute after a resize). */
  designPoint(e: Entity, x: number, y: number): Point {
    if (!e.def.fixed) return { x, y };
    const original = this.hudBase.get(e) ?? e;
    const offset = this.hudOffset(e, { x, y, width: original.width, height: original.height });
    return { x: x + offset.x, y: y + offset.y };
  }

  /** A value's name with any numbered part worked out (gap 7): `lvl[pick]` is `lvl.3` when pick is 3. */
  nameOf(name: string, context: Context = {}): string {
    return resolveName(name, (formula) => this.amount({ formula }, context));
  }

  amount(amount: Amount, context: Context = {}): number {
    if (typeof amount === 'number') return amount;
    if (amount === null || typeof amount !== 'object') throw new Error(`An amount ${amountProblem(amount)}`);
    if ('variable' in amount) return this.variables.get(this.nameOf(amount.variable, context)) ?? 0;
    if ('count' in amount) return this.matching({ by: 'tag', tag: amount.count, where: amount.where }).length;
    if ('value' in amount) return this.targets(amount.of, context)[0]?.values.get(amount.value) ?? 0;
    if ('hit' in amount) return context.hit?.[amount.hit] ?? 0;
    if ('pointer' in amount) return this.pointerValue(amount.pointer, context);
    if ('sensor' in amount) return Math.round((amount.sensor === 'tiltX' ? this.tilt.x : this.tilt.y) * 100) / 100;
    if ('formula' in amount) {
      return evaluate(amount.formula, {
        random: () => this.random(),
        value: (name) => { const field = pointerName(name), hit = hitName(name), overlap=overlapName(name); return this.variables.has(name) ? this.variables.get(name) : field ? this.pointerValue(field, context, name.startsWith('tap.')) : hit ? context.hit?.[hit] ?? 0 : overlap ? context.overlap?.[overlap] ?? 0 : undefined; },
        objectValue: (who, name) => {
          const e = context[who];
          if (!e) return undefined;
          switch (name) {
            case 'x': return e.x;
            case 'y': return e.y;
            case 'width': return e.width;
            case 'height': return e.height;
            case 'angle': return (e.angle * 180) / Math.PI;
            case 'opacity': return e.opacity;
            case 'scale': return e.scale;
            default: return e.values.get(name);
          }
        },
      });
    }
    // The checks refuse a game with a wrong amount (src/format/amount.ts); one made while it runs is said plainly.
    const problem = amountProblem(amount);
    if (problem) throw new Error(`An amount ${problem}`);
    const [low, high] = [Math.min(...amount.random), Math.max(...amount.random)];
    return Math.floor(low + this.random() * (high - low + 1));
  }

  // ── Functions, questions and lists (Phase 4) ─────────────────────────────

  /** The rules of this scene that are functions (trigger "called") or questions ("asked") of this name. */
  private named(type: 'called' | 'asked', name: string): Rule[] {
    return this.scene.rules.filter((r) => (r.when.type === 'called' || r.when.type === 'asked') && r.when.type === type && r.when.name === name);
  }

  /** A function's or question's inputs are game values, filled from what the caller gives, worked out in its context. */
  private fillInputs(rule: Rule, given: (Amount | undefined)[], context: Context): void {
    const when = rule.when as { in1?: string; in2?: string; in3?: string };
    const names = [when.in1, when.in2, when.in3];
    // Every amount first, then every value: an input may be given another input's old value.
    const values = given.map((a) => (a === undefined ? undefined : this.amount(a, context)));
    names.forEach((name, i) => {
      if (name && values[i] !== undefined) this.setValueOf(name, values[i]!);
    });
  }

  /** Runs every function of this name in the scene, now, about the same objects as the rule that calls it. */
  callFunction(name: string, given: (Amount | undefined)[], context: Context): void {
    if (this.callDepth >= 32) return;
    this.callDepth += 1;
    try {
      for (const rule of this.named('called', name)) {
        this.fillInputs(rule, given, context);
        this.runRule(rule, context);
      }
    } finally {
      this.callDepth -= 1;
    }
  }

  /** A question's answer: yes when the first rule asked so has all its conditions holding (no such rule: no). */
  private ask(condition: Condition, context: Context): boolean {
    const rule = this.named('asked', condition.check ?? '')[0];
    if (!rule || this.callDepth >= 32) return false;
    this.callDepth += 1;
    try {
      this.fillInputs(rule, [condition.a1, condition.a2, condition.a3], context);
      const yes = [rule.condition, ...(rule.also ?? [])].every((c) => !c || this.holds(c, context));
      this.ruleIntelligence.record(rule.id,'evaluated',this.time,'asked question (no actions)');
      this.ruleIntelligence.record(rule.id,yes?'conditionPassed':'conditionFailed',this.time);
      this.logRule(rule.id, yes);
      return yes;
    } finally {
      this.callDepth -= 1;
    }
  }

  /** A list's items (the list itself, to change); an empty one for a name the game has no list of. */
  list(name: string): (number | string)[] {
    let items = this.lists.get(name);
    if (!items) {
      items = [];
      this.lists.set(name, items);
    }
    return items;
  }

  /** Whether a list holds text rather than numbers. */
  listIsText(name: string): boolean {
    return this.project.lists?.find((l) => l.name === name)?.kind === 'text';
  }

  /** Puts an item into a value: a number into a game value, text into a text value. */
  putItem(into: string, item: number | string | undefined, text: boolean): void {
    if (text) this.setTextVariable(into, item === undefined ? '' : String(item));
    else this.setValueOf(into, typeof item === 'number' ? item : Number(item) || 0);
    this.valuesChanged = true;
  }

  compare(name: string, op: Comparison, value: number): boolean {
    return test(this.variables.get(name) ?? 0, op, value);
  }

  /** Whether a rule's condition holds, for the objects this firing of the rule is about. */
  private holds(condition: Condition, context: Context): boolean {
    if (condition.check !== undefined) return this.ask(condition, context) === (condition.answer ?? true);
    if (condition.touching !== undefined) {
      // Touching now (gap 8): any of the objects named overlaps one of the group.
      const tag = condition.touching;
      const touching = this.targets(condition.of ?? 'first', context).some((e) => e.alive && e.visible && this.occupants(tag, e, e).some((o) => o.visible));
      return touching === (condition.answer ?? true);
    }
    const than = this.amount(condition.value, context);
    if (condition.of === undefined) return this.compare(this.nameOf(condition.name, context), condition.op, than);
    const subject = this.targets(condition.of, context)[0];
    return subject !== undefined && test(subject.values.get(condition.name) ?? 0, condition.op, than);
  }

  /** The number a group's `where` compares with: a number, or game values worked out now (no object's own values). */
  private whereValue(where: { value: Amount }): number {
    return typeof where.value === 'number' ? where.value : this.amount(where.value, {});
  }

  matching(ref: Ref): Entity[] {
    if (ref.by === 'id') return this.entities.filter((e) => e.alive && e.def.id === ref.id);
    // "This object", in a custom behavior's rules: the object whose turn it is (item 3).
    if (ref.by === 'self') return this.self?.alive ? [this.self] : [];
    const where = ref.where;
    const spot = ref.spot;
    const inSpot = (e: Entity) => {
      if (!spot) return true;
      if (spot.is === 'home' || spot.is === 'away') return (Math.abs(e.x - e.homeX) < 1 && Math.abs(e.y - e.homeY) < 1) === (spot.is === 'home');
      return this.occupants(spot.tag ?? '', { x: e.x, y: e.y, width: e.width, height: e.height }, e).length > 0 === (spot.is === 'on');
    };
    const than = where ? this.whereValue(where) : 0;
    const found = this.tagged(ref.tag).filter((e) => e.alive && (!where || test(e.values.get(where.name) ?? 0, where.op, than)) && inSpot(e));
    return ref.pick === 'random' && found.length > 1 ? [found[Math.floor(this.random() * found.length)]] : found;
  }

  /** Moves an object to a new place at once, and lets its picture travel there over `seconds`. */
  slideTo(e: Entity, x: number, y: number, seconds: number): void {
    // If it was still catching up from an earlier move, it goes on from where its picture is.
    const behind = e.slide ? e.slide.left / e.slide.span : 0;
    const from = { x: e.x + (e.slide?.x ?? 0) * behind, y: e.y + (e.slide?.y ?? 0) * behind };
    e.x = x;
    e.y = y;
    e.slide = seconds > 0 ? { x: from.x - x, y: from.y - y, left: seconds, span: seconds } : null;
  }

  /** Objects of a group overlapping a box, other than `except`. Boxes that only share an edge do not count. */
  occupants(tag: string, box: Box, except: Entity): Entity[] {
    if (tag === '') return [];
    return this.entities.filter(
      (e) => e.alive && e !== except && e.def.tags.includes(tag) && e.x < box.x + box.width - 1 && e.x + e.width > box.x + 1 && e.y < box.y + box.height - 1 && e.y + e.height > box.y + 1,
    );
  }

  /**
   * The objects of a group that stand in a straight line of `length` or more,
   * side by side on the scene's grid, sharing the same value of `name`.
   */
  inLines(group: Entity[], name: string, length: number, diagonal: boolean): Set<Entity> {
    const found = new Set<Entity>();
    if (group.length < length) return found;
    const cell = this.scene.cell || group[0].width || 1;
    const key = (col: number, row: number) => `${col},${row}`;
    const at = new Map<string, Entity>();
    const place = (e: Entity) => [Math.floor((e.x + e.width / 2) / cell), Math.floor((e.y + e.height / 2) / cell)] as const;
    // With no value named, every member counts as the same; a value of 0 means "nothing here yet".
    const kind = (e: Entity) => (name === '' ? 1 : (e.values.get(name) ?? 0));
    for (const e of group) at.set(key(...place(e)), e);
    const ways: [number, number][] = diagonal ? [[1, 0], [0, 1], [1, 1], [1, -1]] : [[1, 0], [0, 1]];
    for (const e of group) {
      const mine = kind(e);
      if (mine === 0) continue;
      const [col, row] = place(e);
      for (const [dx, dy] of ways) {
        const before = at.get(key(col - dx, row - dy));
        if (before && kind(before) === mine) continue; // Not the start of its run.
        const run = [e];
        for (let i = 1; ; i++) {
          const next = at.get(key(col + dx * i, row + dy * i));
          if (!next || kind(next) !== mine) break;
          run.push(next);
        }
        if (run.length >= length) run.forEach((member) => found.add(member));
      }
    }
    return found;
  }

  /**
   * The objects of a group that were taken away in the last frame, with their last values. A `value` trigger looks
   * at them too: an enemy whose life a shot took to 0 is counted even when another rule removed it in the same frame,
   * so the order of the rules does not decide whether "when its life reaches 0" happens.
   */
  /**
   * The state a puzzle move changes, for the actions `remember`/`undo` and for the solver: every value and text value
   * not kept on the device, every list, and, of the objects in `groups`, each one's place, shown or hidden, own values
   * and picture frame. Taken and put back in a moment (no frame passes).
   */
  takeSnapshot(groups: string[] = []): GameSnapshot {
    const saved = new Set([...this.project.variables, ...(this.project.textVariables ?? [])].filter((v) => v.saved).map((v) => v.name));
    const objects: GameSnapshot['objects'] = [];
    if (groups.length) for (const e of this.entities) if (e.alive && groups.some((t) => e.def.tags.includes(t))) objects.push({ e, x: e.x, y: e.y, visible: e.visible, values: new Map(e.values), frame: e.frame });
    return {
      values: [...this.variables].filter(([k]) => !saved.has(k)),
      texts: [...this.textVariables].filter(([k]) => !saved.has(k)),
      lists: [...this.lists].map(([k, items]) => [k, [...items]] as [string, (number | string)[]]),
      groups: [...groups],
      objects,
    };
  }

  /**
   * Puts a snapshot back. Objects of its groups made after it are removed; one destroyed since cannot come back (so a
   * puzzle hides what it takes away). Says how many could not come back.
   */
  restoreSnapshot(snap: GameSnapshot): { lost: number } {
    for (const [k, v] of snap.values) this.variables.set(k, v);
    for (const [k, v] of snap.texts) this.textVariables.set(k, v);
    for (const [k, items] of snap.lists) this.lists.set(k, [...items]);
    let lost = 0;
    if (snap.groups.length) {
      const kept = new Set(snap.objects.map((o) => o.e));
      for (const e of this.entities) if (e.alive && !kept.has(e) && snap.groups.some((t) => e.def.tags.includes(t))) e.alive = false;
      for (const o of snap.objects) {
        if (!o.e.alive) { lost++; continue; }
        o.e.x = o.x; o.e.y = o.y; o.e.visible = o.visible;
        o.e.values.clear();
        for (const [k, v] of o.values) o.e.values.set(k, v);
        o.e.frame = o.frame;
      }
    }
    return { lost };
  }

  /** The steps `undo` can take back (the action `remember` puts one on; a new scene starts empty). */
  readonly undoSteps: GameSnapshot[] = [];

  get noTutorials(): boolean {
    return this.options.noTutorials === true;
  }

  /** Puts back the start values (GameOptions.startValues) that the first frame's rules changed, once. */
  private keepStartValues(values: Record<string, number | string>): void {
    const kept: [string, number | string][] = [];
    for (const [name, value] of Object.entries(values)) {
      if (typeof value === 'number') {
        if (!this.variables.has(name)) continue;
        const now = this.variables.get(name)!;
        if (now !== value) { kept.push([name, now]); this.variables.set(name, value); }
      } else if (this.textVariables.has(name)) {
        const now = this.textVariables.get(name)!;
        if (now !== value) { kept.push([name, now]); this.textVariables.set(name, value); }
      }
    }
    this.startValuesKept = kept;
  }

  goneMatching(ref: Ref): Entity[] {
    if (ref.by === 'self' || (ref.by !== 'id' && ref.spot)) return [];
    if (ref.by === 'id') return this.gone.filter((e) => e.def.id === ref.id);
    const where = ref.where;
    const than = where ? this.whereValue(where) : 0;
    return this.gone.filter((e) => e.def.tags.includes(ref.tag) && (!where || test(e.values.get(where.name) ?? 0, where.op, than)));
  }

  /** The objects a per-object test holds for now but did not hold for when the rule was last looked at. */
  newlyHeld(ruleId: string, now: Set<Entity>): Entity[] {
    const before = this.ruleHeld.get(ruleId) ?? new Set<Entity>();
    this.ruleHeld.set(ruleId, now);
    return [...now].filter((e) => !before.has(e));
  }

  /**
   * Turns an object's behaviors on and off for its `state` value: its
   * definition is swapped for one with only the behaviors of that state. The
   * things it is made of (body, physics, joints) are never switched off.
   */
  private applyState(e: Entity): void {
    const base = e.base ?? e.def;
    if (!base.behaviors.some((b) => b.onlyIn)) return;
    const state = e.values.get('state') ?? 0;
    if (e.base && e.stateShown === state) return;
    const always = new Set(['body', 'physics', 'joint']);
    e.base = base;
    e.stateShown = state;
    e.def = { ...base, behaviors: base.behaviors.filter((b) => always.has(b.type) || !b.onlyIn || b.onlyIn.includes(state)) };
  }

  // ── The player's bag ─────────────────────────────────────────────────────

  /** Sets a game variable, keeping it on the device if it is a saved one. */
  setTextVariable(name: string, value: string): void {
    this.textVariables.set(name, value);
    this.valuesChanged = true;
    if (this.project.textVariables?.find(v => v.name === name)?.saved) this.writeSaved('#text.' + name, value);
  }

  setValueOf(name: string, value: number): void {
    // A life lost: where it happened, for the playtest marks (every genre game counts lives in "lives").
    if (name === 'lives' && value < (this.variables.get(name) ?? 0)) {
      this.markPlaytest('hurt');
      this.feel('damage', this.entities.find((x) => x.alive && (x.def.tags.includes('player') || x.def.tags.includes('بازیکن'))) ?? null);
    }
    this.variables.set(name, value);
    if (this.project.variables.find((v) => v.name === name)?.saved) this.writeSaved(name, value);
  }

  /**
   * The things the player carries, in the order of the bag's places: by when
   * they were picked up. While editing, every thing the game has, to show how
   * the bag will look.
   */
  private carried(): string[] {
    const items = this.project.variables.filter((v) => v.item);
    if (this.mode.kind === 'edit') return items.map((v) => v.name);
    for (const v of items) {
      const has = (this.variables.get(v.name) ?? 0) > 0;
      if (has && !this.bagGot.has(v.name)) this.bagGot.set(v.name, this.bagSeq++);
      if (!has) this.bagGot.delete(v.name);
    }
    return [...this.bagGot.entries()].sort((a, b) => a[1] - b[1]).map(([name]) => name);
  }

  /** A point of an object (in its own space, from its corner) as a point on the screen. */
  private onScreen(e: Entity, at: Point): Point {
    const [x, y] = [e.x + at.x, e.y + at.y];
    return e.def.fixed ? { x, y } : { x: (x - this.camera.x) * this.z, y: (y - this.camera.y) * this.z };
  }

  /** The bag on show, if there is one. */
  private bagOnShow(): Entity | undefined {
    return this.entities.find((e) => e.alive && e.visible && e.def.visual.kind === 'bag');
  }

  /** Which thing in a bag a touch landed on, if any. */
  bagHit(screen: Point): { bag: Entity; item: string } | null {
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (!e.alive || !e.visible || e.def.visual.kind !== 'bag') continue;
      const p = this.inSpaceOf(e, screen);
      const index = slotAt(bagSlots(e.def.width, e.def.height, e.def.visual.slots), p.x - e.x, p.y - e.y);
      const item = index >= 0 ? this.carried()[index] : undefined;
      if (item) return { bag: e, item };
    }
    return null;
  }

  /** The picture of a thing flies from an object into its place in the bag, and pops there when it lands. */
  flyToBag(item: string, from: Entity, isNew: boolean): void {
    const asset = this.project.variables.find((v) => v.name === item)?.item?.asset;
    const texture = asset ? this.textures.get(asset)?.texture : undefined;
    const bag = this.bagOnShow();
    if (!texture || !bag || bag.def.visual.kind !== 'bag') return;
    const slots = bagSlots(bag.def.width, bag.def.height, bag.def.visual.slots);
    const slot = slots[this.carried().indexOf(item)] ?? slots[slots.length - 1];
    const view = new Sprite(texture);
    view.anchor.set(0.5);
    this.hud.addChild(view);
    this.flights.push({
      view,
      item,
      from: this.onScreen(from, { x: from.width / 2, y: from.height / 2 }),
      to: this.onScreen(bag, slot),
      fromSize: Math.max(24, Math.min(from.width, from.height) * this.z),
      toSize: slot.size * 0.7,
      t: 0,
      hides: isNew,
    });
    this.stepBag(0);
  }

  /** The object of a group a thing was let go over, if any: the one drawn on top. */
  droppedOn(at: Point, target: Ref): Entity | undefined {
    return this.matching(target).reverse().find((e) => e.visible && e.def.visual.kind !== 'bag' && contains(this.boxOf(e), this.inSpaceOf(e, at)));
  }

  /** Picks a thing up out of the bag under a finger, if a rule wants it dragged onto something. */
  private startBagDrag(pointer: number, screen: Point): boolean {
    const hit = this.bagHit(screen);
    if (!hit || hit.bag.def.visual.kind !== 'bag') return false;
    const item = hit.item;
    if (!this.scene.rules.some((r) => r.when.type === 'useItemOn' && r.when.item === item)) return false;
    const asset = this.project.variables.find((v) => v.name === item)?.item?.asset;
    const texture = asset ? this.textures.get(asset)?.texture : undefined;
    if (!texture) return false;
    const slots = bagSlots(hit.bag.def.width, hit.bag.def.height, hit.bag.def.visual.slots);
    const slot = slots[this.carried().indexOf(item)];
    const size = slot.size * 0.95;
    const view = new Sprite(texture);
    view.anchor.set(0.5);
    view.scale.set(size / Math.max(texture.width, texture.height, 1));
    view.alpha = 0.92;
    view.position.set(screen.x, screen.y - size * 0.4);
    this.hud.addChild(view);
    this.bagDrag = { pointer, item, view, start: screen, slot: this.onScreen(hit.bag, slot), size };
    this.pointers.set(pointer, { ...screen, startX: screen.x, startY: screen.y, startedAt: this.inputNow(), drag: null });
    this.bagPops.set(item, this.time);
    return true;
  }

  /**
   * Lets go of a thing taken out of the bag. A short press without moving is
   * a tap, which uses it; let go over something a rule waits for, it is used
   * on that; anywhere else it flies back into its place.
   */
  private endBagDrag(screen: Point): void {
    const drag = this.bagDrag!;
    this.bagDrag = null;
    const at = { x: screen.x, y: screen.y - drag.size * 0.4 };
    const moved = Math.hypot(screen.x - drag.start.x, screen.y - drag.start.y) >= 20;
    const used = moved && this.scene.rules.some((r) => r.when.type === 'useItemOn' && r.when.item === drag.item && this.droppedOn(at, r.when.target));
    if (!moved) this.taps.push(drag.start);
    else if (used) this.drops.push({ item: drag.item, at });
    if (used || !moved) {
      drag.view.destroy();
      return;
    }
    this.flights.push({ view: drag.view, item: drag.item, from: at, to: drag.slot, fromSize: drag.size, toSize: drag.size * 0.76, t: 0, hides: false });
  }

  /** Moves things flying into the bag, and lets the pictures in the bag pop. */
  private stepBag(dt: number): void {
    const FLIGHT = 0.6;
    const POP = 0.35;
    for (const f of this.flights) {
      f.t += dt;
      const k = Math.min(1, f.t / FLIGHT);
      // Off quickly, up in an arc, and settling into its place.
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const size = f.fromSize + (f.toSize - f.fromSize) * e;
      f.view.position.set(f.from.x + (f.to.x - f.from.x) * e, f.from.y + (f.to.y - f.from.y) * e - Math.sin(k * Math.PI) * 140);
      f.view.scale.set(size / Math.max(f.view.texture.width, f.view.texture.height, 1));
      f.view.rotation = Math.sin(k * Math.PI) * 0.5;
      if (k >= 1) {
        f.view.destroy();
        this.bagPops.set(f.item, this.time);
      }
    }
    this.flights = this.flights.filter((f) => f.t < FLIGHT);
    const hidden = new Set(this.flights.filter((f) => f.hides).map((f) => f.item));
    for (const e of this.entities) {
      const icons = e.def.visual.kind === 'bag' ? this.bagIcons.get(e) : undefined;
      if (!icons) continue;
      for (const [name, icon] of icons) {
        const age = this.time - (this.bagPops.get(name) ?? -1);
        icon.scale.set(age >= 0 && age < POP ? 1 + 0.4 * Math.sin((age / POP) * Math.PI) : 1);
        // A thing that is new to the bag appears in its place only when its picture lands there.
        icon.alpha = hidden.has(name) ? 0 : 1;
      }
    }
  }

  targets(target: Target, context: Context): Entity[] {
    if (target === 'first') return context.first?.alive ? [context.first] : [];
    if (target === 'second') return context.second?.alive ? [context.second] : [];
    if (target.by === 'self') {
      const self = context.self ?? this.self;
      return self?.alive ? [self] : [];
    }
    return this.matching(target);
  }

  nearest(from: Entity, tag: string): Entity | undefined {
    let best: Entity | undefined;
    let bestDistance = Infinity;
    for (const e of this.entities) {
      if (e === from || !e.alive || !e.visible || !e.def.tags.includes(tag)) continue;
      const distance = Math.hypot(e.x - from.x, e.y - from.y);
      if (distance < bestDistance) [best, bestDistance] = [e, distance];
    }
    return best;
  }

  /**
   * The point a chaser heads for this step, or null to stand still: the middle
   * of its target, or, when it goes around walls, the next point on its way
   * there. A target out of range is not noticed.
   */
  /**
   * `reached`: how near a point of its path counts as reached (px). A crowd that keeps its room (`space`, milestone 2,
   * B2) cannot always get within a step of a point another member stands on, so it passes points within its own
   * half size; 0 (the old chase) keeps the old rule, a step's travel.
   */
  chaseAim(e: Entity, b: ChaseBehavior, dt: number, reached = 0, still = false): Point | null {
    const target = this.nearest(e, b.targetTag);
    e.chasing = b.away ? null : target;
    if (!target) return null;
    const goal = { x: target.x + target.width / 2, y: target.y + target.height / 2 };
    const me = { x: e.x + e.width / 2, y: e.y + e.height / 2 };
    if (b.range && b.range > 0 && Math.hypot(goal.x - me.x, goal.y - me.y) > b.range) {
      e.path = [];
      return null;
    }
    if (b.sight) {
      const walls = b.avoidTag || this.bodyOf(e)?.solidTag || '';
      if (walls && this.blocksView(me, goal, walls, e, target)) {
        // Out of sight: on to where it was last seen, a short look round there, then nothing.
        const last = e.lastSeen;
        if (last && last.arrivedAt === undefined && Math.hypot(last.x - me.x, last.y - me.y) <= Math.max(4, b.speed * dt)) last.arrivedAt = this.time;
        // Give up two seconds after arriving. Bound an unreachable search even if the route was sealed.
        const searchLimit = 2 + 2 * Math.hypot(this.scene.width, this.scene.height) / Math.max(1, b.speed);
        if (!last || (last.arrivedAt !== undefined ? this.time - last.arrivedAt > 2 : this.time - last.at > searchLimit)) {
          e.lastSeen = null;
          e.path = [];
          return null;
        }
        goal.x = last.x;
        goal.y = last.y;
      } else e.lastSeen = { x: goal.x, y: goal.y, at: this.time };
    }
    // Running away, or with no walls named, it goes straight.
    if (!b.avoidTag || b.away) return goal;
    // Size-aware navigation (B2), opt-in. Standing still for an attack, it plans nothing.
    if (b.fit) {
      if (still) return goal;
      const seen = target && goal.x === target.x + target.width / 2 && goal.y === target.y + target.height / 2;
      return this.navigation().aim(e, {
        x: me.x, y: me.y, hw: e.width / 2, hh: e.height / 2, goal,
        goalKey: seen ? `e:${this.uids.get(target) ?? 0}` : `p:${Math.round(goal.x)},${Math.round(goal.y)}`,
        tag: b.avoidTag, ifNoWay: b.ifNoWay === 'wait' ? 'wait' : 'closest',
      });
    }
    e.pathIn -= dt;
    if (e.pathIn <= 0) {
      // Looked for again a few times a second: often enough to follow a target that moves.
      e.pathIn = 0.3;
      if (this.navMeter) {
        const t0 = performance.now();
        e.path = this.findPath(e, goal, b.avoidTag);
        this.navMeter.add(performance.now() - t0);
        this.navMeter.legacyQueries++;
      } else e.path = this.findPath(e, goal, b.avoidTag);
    }
    // Points already reached, or already passed on the way to the next, are dropped.
    const close = Math.max(2, b.speed * dt, reached);
    while (e.path.length > 0) {
      const [p, q] = e.path;
      if (Math.hypot(p.x - me.x, p.y - me.y) <= close) e.path.shift();
      else if (q && Math.hypot(q.x - me.x, q.y - me.y) < Math.hypot(q.x - p.x, q.y - p.y)) e.path.shift();
      else break;
    }
    return e.path[0] ?? goal;
  }

  /** The scene's size-aware navigation, made on first use. */
  private navigation(): NavSystem {
    if (!this.nav) {
      this.nav = new NavSystem({
        width: this.scene.width,
        height: this.scene.height,
        walls: (tag) =>
          this.tagged(tag)
            .filter((w) => w.alive && w.visible && !w.def.fixed)
            .map((w) => ({ key: this.uids.get(w) ?? 0, x: w.x, y: w.y, width: w.width, height: w.height })),
        deterministic: Boolean(this.options.deterministic),
      });
      this.nav.meter = this.navMeter;
    }
    return this.nav;
  }

  /** Navigation for the lab: time per step (old path finding and new), what is kept, objects by status. Null before any. */
  readNavigation(): NavReading | null {
    if (this.nav) return this.nav.read();
    if (!this.navMeter) return null;
    const m = this.navMeter.read();
    return m.ms.frames ? { ...m, fields: 0, grids: 0, classes: 0, memoryKB: 0, agents: {}, cellPx: [] } : null;
  }

  /** One object's navigation as the lab shows it, or null if it does not use `chase.fit`. */
  navOf(e: Entity): NavAgentReading | null {
    return this.nav?.agentOf(e) ?? null;
  }

  /** Whether anything of a group (other than the two looking at each other) lies across the straight line between two points. */
  blocksView(from: Point, to: Point, tag: string, ...except: Entity[]): boolean {
    return this.tagged(tag).some((w) => {
      if (!w.alive || !w.visible || except.includes(w)) return false;
      // The line against the box, by clipping the line's span to the box on each axis in turn.
      let [t0, t1] = [0, 1];
      const d = { x: to.x - from.x, y: to.y - from.y };
      for (const [p, dp, lo, hi] of [[from.x, d.x, w.x, w.x + w.width], [from.y, d.y, w.y, w.y + w.height]] as const) {
        if (Math.abs(dp) < 1e-9) {
          if (p < lo || p > hi) return false;
          continue;
        }
        let [a, b] = [(lo - p) / dp, (hi - p) / dp];
        if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a);
        t1 = Math.min(t1, b);
        if (t0 > t1) return false;
      }
      return true;
    });
  }

  /**
   * A way through the world from a chaser to a point, around the objects of
   * the wall group, as the middles of the grid cells to pass. The grid is the
   * scene's own when its cells are big enough for the chaser, else cells the
   * chaser's size. Empty when there is no way, or the world is too big to search.
   */
  findPath(e: Entity, goal: Point, wallTag: string): Point[] {
    const cell = Math.max(this.scene.cell ?? 0, Math.ceil(Math.max(e.width, e.height)));
    if (cell <= 0) return [];
    const key = `${wallTag}|${cell}`;
    let grid = this.blockedCells.get(key);
    if (!grid) {
      const cols = Math.ceil(this.scene.width / cell);
      const rows = Math.ceil(this.scene.height / cell);
      if (cols * rows > 60000) return [];
      const blocked = new Uint8Array(cols * rows);
      for (const w of this.entities) {
        if (!w.alive || !w.visible || w.def.fixed || !w.def.tags.includes(wallTag)) continue;
        // A cell that a wall reaches into at all is closed; a hair's overlap at the edge does not count.
        const c0 = Math.max(0, Math.floor((w.x + 1) / cell));
        const c1 = Math.min(cols - 1, Math.floor((w.x + w.width - 1) / cell));
        const r0 = Math.max(0, Math.floor((w.y + 1) / cell));
        const r1 = Math.min(rows - 1, Math.floor((w.y + w.height - 1) / cell));
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) blocked[r * cols + c] = 1;
      }
      grid = { cols, rows, cell, blocked };
      this.blockedCells.set(key, grid);
    }
    const { cols, rows, blocked } = grid;
    const at = (p: Point) => [clamp(Math.floor(p.x / cell), 0, cols - 1), clamp(Math.floor(p.y / cell), 0, rows - 1)] as const;
    const [sc, sr] = at({ x: e.x + e.width / 2, y: e.y + e.height / 2 });
    const [gc, gr] = at(goal);
    const start = sr * cols + sc;
    const end = gr * cols + gc;
    if (start === end) return [goal];
    // Breadth-first: the first time the goal's cell is reached is by a shortest way.
    const from = new Int32Array(cols * rows).fill(-1);
    from[start] = start;
    const queue = [start];
    for (let head = 0; head < queue.length && from[end] === -1; head++) {
      const now = queue[head];
      const c = now % cols;
      const r = (now - c) / cols;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        const next = nr * cols + nc;
        // The goal's own cell may hold a wall's edge: the target can stand against one.
        if (from[next] !== -1 || (blocked[next] && next !== end)) continue;
        from[next] = now;
        queue.push(next);
      }
    }
    if (from[end] === -1) return [];
    const way: Point[] = [];
    for (let now = end; now !== start; now = from[now]) {
      const c = now % cols;
      way.push({ x: c * cell + cell / 2, y: ((now - c) / cols) * cell + cell / 2 });
    }
    way.push({ x: sc * cell + cell / 2, y: sr * cell + cell / 2 });
    way.reverse();
    // The last stretch goes to the target itself, not to the middle of its cell.
    way[way.length - 1] = goal;
    return way;
  }

  /** The last sounds asked for, newest last, with what became of each (the playtest lab reads it). */
  soundLog: ({ name: string; time: number } & SoundOutcome)[] = [];

  /** Plays a built-in effect by name, or a sound the user added by its asset id. */
  /**
   * A moment the engine answers with a sound of its own (a dash, a button, an achievement): the game's sound for it
   * (meta.audio.sounds) if it has one, at its own loudness, or the engine's as before. The ui channel is kept.
   */
  momentSound(event: AudioEvent, fallback: string, volume?: number, options?: SoundOptions): void {
    const mine = this.project.meta.audio?.sounds?.[event];
    if (mine) this.sound(mine.sound, mine.volume, options);
    else this.sound(fallback, volume, options);
  }

    sound(name0: string, volume?: number, options?: SoundOptions): void {
    if (!this.project.sound || !this.soundOn) return;
    const name = this.pickAlternative(name0);
    const outcome = playEffect(this.project, name, volume, options);
    this.soundLog.push({ name, time: this.time, ...outcome });
    if (this.soundLog.length > 24) this.soundLog.shift();
  }

  private altLast = new Map<string, number>();
  /** "a|b|c": one of several sounds for the same moment, chosen by cosmetic randomness and never the one played last. */
  private pickAlternative(name: string): string {
    if (!name.includes('|')) return name;
    const list = name.split('|');
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === this.altLast.get(name)) i = (i + 1) % list.length;
    this.altLast.set(name, i);
    return list[i];
  }

  /** What the audio is doing now and the last sounds, for the playtest lab and tests. */
  audio() {
    return { ...audioState(), recent: this.soundLog.slice(-12) };
  }

  private pointerValue(field: PointerField, context: Context, tap = false): number {
    if (!context.pointer && (this.frozen || this.blocked('tap'))) return 0;
    return (context.pointer ?? (tap ? this.tapPointer : this.lastPointer))?.[field] ?? 0;
  }

  private readPointer(id: number, p: Pointer): PointerReading {
    const world = this.inSpace(false, p);
    const press = p.pressWorld ?? this.inSpace(false, { x: p.startX, y: p.startY });
    return { id, x: world.x, y: world.y, screenX: p.x, screenY: p.y, pressX: press.x, pressY: press.y, pressScreenX: p.startX, pressScreenY: p.startY, dx: world.x - press.x, dy: world.y - press.y, screenDx: p.x - p.startX, screenDy: p.y - p.startY, duration: Math.max(0, (this.inputNow() - p.startedAt) / 1000) };
  }

  private recordPointer(phase: PointerPhase, id: number, p: Pointer): void {
    const pointer = this.readPointer(id, p);
    this.lastPointer = pointer;
    if (this.pointerEvents.length >= 128) { this.pointerEvents.shift(); this.inputStats.eventsDropped++; }
    this.pointerEvents.push({ phase, pointer });
  }

  private flushPointerEvents(): void {
    this.pointerEvents = [];
    for (const [key, owners] of this.pointerBindings) {
      for (const id of owners.keys()) if (!this.pointers.has(id)) owners.delete(id);
      if (!owners.size) this.pointerBindings.delete(key);
    }
  }

  private cancelPointer(id: number, report = true): void {
    const p = this.pointers.get(id);
    // Native capture is lost AFTER a normal up too. It must not retract that completed tap.
    if (!p) { this.heldOver.delete(id); return; }
    if (report) this.recordPointer('cancel', id, p);
    if (p?.drag?.held) this.physics?.cancelHold(p.drag.entity);
    if (this.bagDrag?.pointer === id) { this.bagDrag.view.destroy(); this.bagDrag = null; }
    this.pointers.delete(id);
    try { if (this.mount.hasPointerCapture(id)) this.mount.releasePointerCapture(id); } catch { /* Already released by the browser. */ }
    this.heldOver.delete(id);
    this.taps = this.taps.filter(t => t.pointer?.id !== id);
  }

  private cancelInputs(report = true): void {
    for (const id of this.pointers.keys()) this.cancelPointer(id, report);
    this.heldOver.clear();
    this.keys.clear(); this.keyboard.clear(); this.padKeys.clear(); this.pressed.clear(); this.padPressed = [];
    this.keyTap = false; this.swipes = []; this.drops = [];
    if (!report) this.flushPointerEvents();
  }

  /** A CSS-sized input box, entirely independent of rendering, contact and navigation. */
  touchHit(e: Entity, screen: Point, extra = 0): boolean {
    if (!e.alive || !e.visible || !e.tappable || e.def.touch?.enabled === false) return false;
    if (!e.def.touch && !extra) return contains(this.boxOf(e), this.inSpaceOf(e, screen));
    const b = this.screenBoxOf(e), r = this.app.canvas.getBoundingClientRect();
    const sx = this.view.width / (r.width || this.view.width), sy = this.view.height / (r.height || this.view.height);
    const padding = e.def.touch?.padding ?? 0, min = e.def.touch ? e.def.touch.minSize ?? 44 : 0;
    const px = Math.max(padding * sx, (min * sx - b.width) / 2, 0) + extra * sx;
    const py = Math.max(padding * sy, (min * sy - b.height) / 2, 0) + extra * sy;
    return contains({ x: b.x - px, y: b.y - py, width: b.width + px * 2, height: b.height + py * 2 }, screen);
  }

  /** Geometric hits first (legacy visual order), then padding and bounded CSS-pixel assistance. */
  pickTap(target: Ref, tap: Tap, assist = 0, record = true): Entity | undefined {
    // A button over the game (fixed on the screen, or part of an open screen: openScreen) that a tapObject rule names
    // takes the tap: nothing of the world under it gets it too (a build card over a map pad does not also select the
    // pad: gap 4 of the Shrine Guard trial). Without one, every tier is open to the world.
    const over = (e: Entity) => Boolean(e.def.fixed || e.def.screen);
    const hud = this.scene.rules.some(r => r.when.type === 'tapObject' && this.matching(r.when.target).some(e => over(e) && e.alive && e.visible && e.tappable && e.def.touch?.enabled !== false && (!tap.only || tap.only.includes(e)) && this.touchHit(e, tap)));
    const candidates = this.matching(target).filter(e => e.alive && e.visible && e.tappable && e.def.touch?.enabled !== false && (!tap.only || tap.only.includes(e)) && (!hud || over(e)));
    const exact = [...candidates].reverse().find(e => contains(this.boxOf(e), this.inSpaceOf(e, tap)));
    if (exact) { if (record) {this.inputStats.exact++;this.gameplayIntelligence.note({kind:'target',policy:'exact',target:this.uids.get(exact)!,time:this.time});} return exact; }
    const rejected=(reason:string)=>{if(record){this.inputStats.rejectedTargets++;this.gameplayIntelligence.note({kind:'target',policy:'rejected',reason,time:this.time});}return undefined;};
    const r = this.app.canvas.getBoundingClientRect(), sx = (r.width || this.view.width) / this.view.width, sy = (r.height || this.view.height) / this.view.height;
    const distance = (e: Entity) => { const b = this.screenBoxOf(e); return Math.hypot(Math.max(b.x - tap.x, 0, tap.x - b.x - b.width) * sx, Math.max(b.y - tap.y, 0, tap.y - b.y - b.height) * sy); };
    const ranked = candidates.map((e, order) => ({ e, order, d: distance(e) }));
    ranked.sort((a,b) => (b.e.def.touch?.priority ?? 0) - (a.e.def.touch?.priority ?? 0) || a.d - b.d || b.order - a.order);
    const padded = ranked.find(x => this.touchHit(x.e, tap));
    if (padded) { if(record){this.inputStats.padded++;this.gameplayIntelligence.note({kind:'target',policy:'padded',target:this.uids.get(padded.e)!,distance:padded.d,time:this.time});}return padded.e; }
    if (!(assist > 0) || assist > 128 || !Number.isFinite(assist) || tap.only) return rejected(tap.only?'input gate target restriction':'no exact/padded eligible hit');
    const near = ranked.filter(x => x.d <= assist);
    if (record) { if (near[0]) this.inputStats.assisted++; else this.inputStats.rejectedTargets++;this.gameplayIntelligence.note({kind:'target',policy:near[0]?'nearest':'rejected',target:near[0]?this.uids.get(near[0].e)!:null,distance:near[0]?.d??null,time:this.time}); }
    return near[0]?.e;
  }

  pointerContexts(when: { phase: PointerPhase; target?: Ref }, ruleId: string): Context[] {
    if (this.age <= TAP_GRACE || this.frozen) return [];
    const key = `${ruleId}|${this.self ? this.uids.get(this.self) : 0}`;
    let owners = this.pointerBindings.get(key);
    const out: Context[] = [];
    for (const event of this.pointerEvents) {
      const p = event.pointer, at = { x: p.screenX, y: p.screenY };
      // Capture belongs to one down→up/cancel lifecycle, including several lifecycles in one batch.
      const captured = owners?.get(p.id);
      if (event.phase === 'down' || event.phase === 'up' || event.phase === 'cancel') owners?.delete(p.id);
      const only = this.blocked('tap') ? this.tapThrough(at) : undefined;
      if (only === null || (event.phase === 'move' && (this.blocked('drag') || (!when.target && this.blocked('move'))))) continue;
      let first: Entity | undefined;
      if (when.target) {
        if (event.phase === 'down') {
          first = this.pickTap(when.target, { ...at, only });
          if (first) {
            if (!owners) { if (this.pointerBindings.size >= 512) { this.inputStats.eventsDropped++; continue; } owners = new Map(); this.pointerBindings.set(key, owners); }
            owners.set(p.id, this.uids.get(first)!);
          }
        } else {
          const uid = captured, eligible = new Set(this.matching(when.target));
          first = this.entities.find(e => this.uids.get(e) === uid && eligible.has(e) && e.alive && e.visible && e.tappable && e.def.touch?.enabled !== false && (!only || only.includes(e)));
        }
        if (!first) continue;
      } else if (this.onControl({ x: p.pressScreenX, y: p.pressScreenY })) continue;
      if (event.phase === when.phase) out.push({ first, pointer: p });
    }
    return out;
  }

  // ── Input ────────────────────────────────────────────────────────────────

  hitsTag(screen: Point | Tap, tag: string): boolean {
    const only = (screen as Tap).only;
    return this.entities.some(
      (e) => e.alive && e.visible && e.def.tags.includes(tag) && (!only || only.includes(e)) && this.touchHit(e, screen),
    );
  }

  // ── Sequences, tutorials and the input they hold back (milestone 2, C1–C6) ──────────────────────────

  /** Runs actions as a rule would (a sequence's `do`, a tutorial's `do`, `done` and `finish`). */
  doActions(actions: Action[], context: Context, owner: string | null = null, runId?: number): void {
    const previousRun = this.actingRun;
    this.actingRun = runId ?? previousRun;
    const before = this.actingOwner;
    this.actingOwner = owner ?? before;
    try {
      this.runActions(actions, context);
    } finally {
      this.actingOwner = before;
      this.actingRun = previousRun;
    }
  }

  /** A tutorial step's demonstration (`play`): started owned by the step, unless it already runs (then not taken). */
  playSequence(id: string, context: Context, owner: string): number | null {
    if (this.sequences.isRunning(id)) return null;
    if (!this.sequences.start(id, context, null, owner)) return null;
    return this.sequences.runOf(id)?.uid ?? null;
  }

  stopSequence(id: string, uid: number, reason: string, quiet: boolean): void {
    this.sequences.stop(id, 'stopped', reason, quiet, uid);
  }

  /** The occasions, this step, on which a trigger happened, asked as a rule with this id would ask it. */
  triggerFired(rule: Rule, step: TriggerStep): Context[] {
    return this.fired(rule, step);
  }

  holdsCondition(condition: Condition, context: Context): boolean {
    return this.holds(condition, context);
  }

  /** Lets go of what triggers remembered under a rule id (clocks, truths, objects held or touching). */
  forgetRule(id: string): void {
    this.ruleClock.delete(id);
    this.ruleDone.delete(id);
    this.ruleTruth.delete(id);
    this.ruleHeld.delete(id);
    this.touching.delete(id);
  }

  /** Whether the scene changes at the end of this step (an action asked for another scene): nothing more should start. */
  leaving(): boolean {
    return this.nextScene !== null;
  }

  /**
   * Holds back input of these kinds for an owner until it lets go (`allow`: taps on this object still count, as far as
   * this owner is concerned). Several owners hold back together (§5): input of a kind gets through only where every
   * owner holding that kind back allows it — one owner's exception never opens another owner's block, and letting one
   * owner go keeps every other owner's gate as it was.
   */
  setGate(owner: string, kinds: readonly InputKind[], allow: Ref | null = null): void {
    this.gates.set(owner, { kinds: new Set(kinds), allow });
    this.gateKinds = new Set([...this.gates.values()].flatMap((g) => [...g.kinds]));
  }

  releaseGate(owner: string, runId?: number): void {
    // A stopped sequence lets go of its effects too (D7): the director calls this for every run it stops.
    this.vfx.releaseOwner(owner, runId);
    if (!this.gates.delete(owner)) return;
    this.gateKinds = new Set([...this.gates.values()].flatMap((g) => [...g.kinds]));
  }

  /** Holds the game world still for an owner (a lesson being read) until that owner lets go (C final 2). */
  setFreeze(owner: string, reason: string): void {
    if (!this.freezes.has(owner)) this.freezes.set(owner, { reason, since: this.age });
  }

  releaseFreeze(owner: string): void {
    this.freezes.delete(owner);
  }

  /** Whether the game world stands still for a reader (not the ordinary pause). */
  get frozen(): boolean {
    return this.freezes.size > 0;
  }

  /** Whether input of this kind is held back now (C4). Behaviors that read input themselves ask this. */
  blocked(kind: InputKind): boolean {
    return this.gateKinds.has(kind);
  }

  /** An on-screen button gets through only if every owner holding its kind back names its group as the exception. */
  private allowedButton(tag: string): boolean {
    const kind = this.controlKind.get(tag);
    let any = false;
    for (const g of this.gates.values()) {
      if (kind && !g.kinds.has(kind)) continue;
      if (!(g.allow?.by === 'tag' && g.allow.tag === tag)) return false;
      any = true;
    }
    return any;
  }

  /**
   * Essential navigation (§5): the game's pause button — an object a "tapped" rule answers with the action `pause` —
   * is never held back, so a player can always stop the game. Skip is the tutorial's own and is taken before gates.
   */
  private essentialAt(screen: Point): Entity | null {
    for (const rule of this.scene.rules) {
      if (rule.when.type !== 'tapObject' || !ruleActions(rule).some((a) => a?.type === 'pause')) continue;
      const hit = this.matching(rule.when.target).find((e) => e.visible && e.tappable && this.touchHit(e, screen));
      if (hit) return hit;
    }
    return null;
  }

  /**
   * What a tap at this point may reach while taps are held back: the objects every owner holding taps back allows
   * there (the intersection), or the essential pause button; null when it is held back. The decision is remembered
   * for the lab.
   */
  private tapThrough(screen: Point): Entity[] | null {
    const essential = this.essentialAt(screen);
    let allowed: Entity[] | null = null;
    let by = '';
    for (const [owner, g] of this.gates) {
      if (!g.kinds.has('tap')) continue;
      const here = g.allow ? this.matching(g.allow).filter((e) => e.alive && e.visible && this.touchHit(e, screen)) : [];
      allowed = allowed === null ? here : allowed.filter((e) => here.includes(e));
      if (!allowed.length) {
        by = owner;
        break;
      }
    }
    const result = essential ? [essential] : allowed && allowed.length ? allowed : null;
    this.decide(screen, result ? `let through for ${result.map((e) => `"${e.def.id}"`).join(', ')}${essential ? ' (essential: pause)' : ''}` : `held back by ${by}`);
    return result;
  }

  private decide(screen: Point, result: string): void {
    this.inputDecisions.push({ at: +this.time.toFixed(3), x: Math.round(screen.x), y: Math.round(screen.y), result });
    if (this.inputDecisions.length > 8) this.inputDecisions.shift();
  }

  /** Owners whose exceptions cannot all hold at once: one allows taps on an object another holds back (§16). */
  private inputConflicts(): string[] {
    const out: string[] = [];
    const tapGates = [...this.gates].filter(([, g]) => g.kinds.has('tap'));
    for (const [owner, g] of tapGates) {
      if (!g.allow) continue;
      for (const [other, h] of tapGates) {
        if (other === owner || (h.allow && JSON.stringify(h.allow) === JSON.stringify(g.allow))) continue;
        const what = g.allow.by === 'id' ? `"${g.allow.id}"` : g.allow.by === 'tag' ? `group "${g.allow.tag}"` : 'its target';
        out.push(`${owner} lets taps on ${what} through, but ${other} holds back ${h.allow ? 'taps elsewhere' : 'every tap'}: the tap is held back until ${other} lets go`);
      }
    }
    return out.slice(0, 8);
  }

  /**
   * For one step, takes the input held back out of what the game reads. Events of the step (taps, swipes, drops,
   * key presses, pad buttons) are simply dropped: a held-back tap is not kept for later. What is held (keys down,
   * fingers on the screen, the tilt) is replaced by a filtered view for the step and given back by restoreGates, so
   * nothing is ever stuck when the gate opens: a key still held then counts again, a key let go is not held.
   */
  private applyGates(): { keys: Set<string>; pointers: Map<number, Pointer>; tilt: { x: number; y: number }; scene: number } {
    const k = this.gateKinds;
    const raw = { keys: this.keys, pointers: this.pointers, tilt: this.tilt, scene: this.sceneSerial };
    if (k.has('tap')) {
      const through: Tap[] = [];
      for (const t of this.taps) {
        const only = this.tapThrough(t);
        if (only) through.push({ ...t, only });
      }
      this.taps = through;
      this.keyTap = false;
    }
    if (k.has('swipe')) this.swipes = [];
    if (k.has('drag')) this.drops = [];
    if (k.has('pad')) this.padPressed = [];
    const moveKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'];
    const jumpKeys = ['Space'];
    if (k.has('keys')) for (const code of [...this.pressed]) if (!moveKeys.includes(code) && !jumpKeys.includes(code)) this.pressed.delete(code);
    if (k.has('move') || k.has('keys')) {
      this.keys = new Set([...raw.keys].filter((code) => (moveKeys.includes(code) ? !k.has('move') : jumpKeys.includes(code) ? true : !k.has('keys'))));
    }
    if (k.has('move') || k.has('drag')) {
      // A free finger (not on a button, not dragging) steers (stick, halves, follow-finger): "move". A drag: "drag".
      this.pointers = new Map([...raw.pointers].filter(([, p]) => (p.drag ? !k.has('drag') : !this.steers(p) || !k.has('move'))));
    }
    if (k.has('move')) this.tilt = { x: 0, y: 0 };
    return raw;
  }

  /**
   * Gives back what applyGates filtered (§6). The fingers are the browser's: a finger lifted during the step was taken
   * out of the held map by its pointerup (it is not resurrected); one still down counts again. A scene that began
   * during the step (told by the scene counter, not guessed from an empty map) carried its fingers over as held-over
   * fingers: the held map is emptied the same way.
   */
  private restoreGates(raw: { keys: Set<string>; pointers: Map<number, Pointer>; tilt: { x: number; y: number }; scene: number }): void {
    if (this.sceneSerial !== raw.scene) {
      for (const [id, p] of raw.pointers) if (!this.heldOver.has(id)) this.heldOver.set(id, { x: p.x, y: p.y });
      raw.pointers.clear();
    }
    this.keys = raw.keys;
    this.pointers = raw.pointers;
    this.tilt = raw.tilt;
  }

  /** An object's box on the screen, in view pixels: through the camera, or on the screen for a fixed one. */
  screenBoxOf(e: Entity): { x: number; y: number; width: number; height: number } {
    const box = this.boxOf(e);
    const layer = e.def.fixed ? this.hud : this.world;
    const top = layer.toGlobal({ x: box.x, y: box.y });
    const bottom = layer.toGlobal({ x: box.x + box.width, y: box.y + box.height });
    return { x: top.x, y: top.y, width: bottom.x - top.x, height: bottom.y - top.y };
  }

  font(): string[] {
    return [this.project.meta.fontFamily, FALLBACK_FONT, 'sans-serif'];
  }

  /** The on-screen buttons the player presses, on the screen: the tutorial's panel keeps clear of them. */
  controlBoxes(): { x: number; y: number; width: number; height: number }[] {
    const tags = new Set([...this.controlTags, ...this.controlKind.keys()]);
    const out = tags.size ? this.entities.filter((e) => e.alive && e.visible && e.def.tags.some((t) => tags.has(t))).map((e) => this.screenBoxOf(e)) : [];
    // The resting stick in the lower left (drawn by the engine for stick steering) is a control too.
    if (this.hasStick) {
      const H = this.view.height;
      out.push({ x: 40, y: H - 60 - STICK_REACH * 2, width: STICK_REACH * 2, height: STICK_REACH * 2 });
    }
    return out;
  }

  /**
   * What is drawn fixed to the screen (the HUD: score, lives, an objective line), on the screen, so the tutorial's words
   * keep clear of it. Large fixed pictures (a frame, a dimmer) are not counted: they would leave no room at all.
   */
  hudBoxes(): { x: number; y: number; width: number; height: number }[] {
    const { width: W, height: H } = this.view;
    const tags = new Set([...this.controlTags, ...this.controlKind.keys()]);
    const out = [];
    for (const e of this.entities) {
      if (!e.alive || !e.visible || !e.def.fixed || e.def.tags.some((t) => tags.has(t))) continue;
      const b = this.screenBoxOf(e);
      if (b.width * b.height > 0 && b.width * b.height < W * H * 0.2) out.push(b);
      if (out.length >= 24) break;
    }
    return out;
  }

  /** What the lab shows of sequences, tutorials and held-back input (C6). */
  readOnboarding(): OnboardingReading {
    const gates = [...this.gates].map(([owner, g]) => ({ owner, blocks: [...g.kinds], allow: g.allow }));
    const t = this.tutorials.read();
    const s = this.sequences.read();
    if (!t && !s.length && !gates.length && !this.tutorials.history.length && !this.sequences.history.length && !(this.scene.tutorials?.length) && !(this.scene.sequences?.length)) return null;
    return {
      tutorial: t,
      tutorialQueue: this.tutorials.queued(),
      tutorials: this.tutorials.known(),
      sequences: s,
      inputBlocked: gates,
      frozen: this.freezes.size ? { owners: [...this.freezes].map(([owner, f]) => ({ owner, reason: f.reason, for: +(this.age - f.since).toFixed(2) })), worldClock: 'stopped' } : null,
      frozenSeconds: +this.frozenSeconds.toFixed(2),
      inputConflicts: this.inputConflicts(),
      inputDecisions: [...this.inputDecisions],
      storage: this.tutorials.storageWorks ? 'device' : 'memory only (storage unavailable)',
      ended: { tutorials: this.tutorials.history.slice(-6), sequences: this.sequences.history.slice(-8) },
      notes: [...this.tutorials.notes, ...this.sequences.notes].slice(-8),
      counts: { sequences: { ...this.sequences.stats, running: this.sequences.running }, tutorials: { ...this.tutorials.stats }, overlayObjects: this.tutorials.view.children.length },
    };
  }

  /** Whether some finger is on an object of this group right now. */
  held(tag: string): boolean {
    if (this.gateKinds.size) {
      const kind = this.controlKind.get(tag);
      if (kind && this.gateKinds.has(kind) && !this.allowedButton(tag)) return false;
    }
    return [...this.pointers.values()].some((p) => this.hitsTag(p, tag));
  }

  /**
   * Whether a touch landed on a button rather than on the screen at large: an
   * on-screen control, or any visible object that a "tapped on an object" rule
   * is waiting for. Such a touch does not also make the player jump.
   */
  private pointerControl(screen:Point):boolean {return this.pointerControls.some(rule=>rule.when.type==='pointer'&&rule.when.target&&this.matching(rule.when.target).some(e=>this.touchHit(e,screen)));}

  /**
   * Whether a finger steers (stick, pedals): it landed on the open screen, not on a button. Asked once per finger: a
   * button that pops up, or a tappable object that walks, under where the thumb landed does not take the steering away.
   * A finger that landed on a button starts to steer when that button is gone.
   */
  steers(p: Pointer): boolean {
    if (p.drag || p.control) return false;
    return (p.open ||= !this.onControl({ x: p.startX, y: p.startY }));
  }

  onControl(screen: Point): boolean {
    if ([...this.controlTags].some((tag) => this.hitsTag(screen, tag))) return true;
    // A thing in the bag that a rule lets the player use is a button too.
    if (this.scene.rules.some((rule) => rule.when.type === 'useItem' || rule.when.type === 'useItemOn') && this.bagHit(screen)) return true;
    if(this.pointerControl(screen))return true;
    return this.scene.rules.some(
      (rule) =>
        (rule.when.type === 'tapObject' &&
        (rule.when.assist ? Boolean(this.pickTap(rule.when.target, screen, rule.when.assist, false)) : this.matching(rule.when.target).some((e) => e.visible && this.touchHit(e, screen)))),
    );
  }

  /** A position on the page, as a point on the game's screen in design pixels. */
  private toScreen(clientX: number, clientY: number): Point {
    const rect = this.app.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * this.view.width,
      y: ((clientY - rect.top) / rect.height) * this.view.height,
    };
  }

  private topmostTouch(screen: Point, accept: (e: Entity) => boolean): Entity | undefined {
    for (const fixed of [true, false]) for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (Boolean(e.def.fixed) === fixed && accept(e) && this.touchHit(e, screen)) return e;
    }
    return undefined;
  }

  private topmostAt(screen: Point, accept: (e: Entity) => boolean): Entity | undefined {
    // Fixed objects are drawn over the world, so they are looked through first.
    for (const fixed of [true, false]) {
      for (let i = this.entities.length - 1; i >= 0; i--) {
        const e = this.entities[i];
        if (Boolean(e.def.fixed) === fixed && e.alive && accept(e) && contains(this.boxOf(e), this.inSpaceOf(e, screen))) return e;
      }
    }
    return undefined;
  }

  private listen(): void {
    const onDown = (ev: PointerEvent) => {
      ev.preventDefault();
      const screen = this.toScreen(ev.clientX, ev.clientY);
      if (this.mode.kind === 'edit') return this.editDown(screen, ev);
      if (this.soundOn) {
        unlockAudio();
        resumeMusic();
      }

      if (!Number.isFinite(screen.x) || !Number.isFinite(screen.y) || !Number.isInteger(ev.pointerId) || ev.pointerId < 0 || this.pointers.size >= 10) { this.inputStats.rejectedPointers++; return; }
      if (this.pointers.has(ev.pointerId)) this.cancelPointer(ev.pointerId, false);
      try { this.mount.setPointerCapture(ev.pointerId); } catch { /* Synthetic official input has no native capture. */ }
      const pointer: Pointer = { ...screen, control:this.pointerControl(screen), startX: screen.x, startY: screen.y, startedAt: this.inputNow(), pressWorld: this.inSpace(false, screen), drag: null };
      this.recordPointer('down', ev.pointerId, pointer);
      const mayDrag = !this.frozen && !this.paused && !this.blocked('drag');
      // A finger on an object with physics that can be grabbed or slung takes hold of it; that is not a tap.
      const physics = this.physics;
      const holdable = mayDrag && physics && this.age > TAP_GRACE ? this.topmostTouch(screen, (e) => e.visible && e.def.touch?.enabled !== false && physics.canHold(e) && ![...this.pointers.values()].some(p => p.drag?.entity === e)) : undefined;
      if (physics && holdable) {
        physics.hold(holdable, this.inSpaceOf(holdable, screen));
        this.pointers.set(ev.pointerId, { ...pointer, drag: { entity: holdable, dx: 0, dy: 0, held: true } });
        return;
      }

      // A finger on a thing in the bag that some rule wants dragged onto something picks it up.
      if (mayDrag && this.age > TAP_GRACE && !this.bagDrag && this.startBagDrag(ev.pointerId, screen)) return;

      const draggable = mayDrag ? this.topmostTouch(screen, (e) => e.visible && e.def.touch?.enabled !== false && e.def.behaviors.some((b) => b.type === 'draggable') && ![...this.pointers.values()].some(p => p.drag?.entity === e)) : undefined;
      const grip = draggable && this.inSpaceOf(draggable, screen);
      this.pointers.set(ev.pointerId, {
        ...pointer,
        drag: draggable && grip ? { entity: draggable, dx: grip.x - draggable.x, dy: grip.y - draggable.y } : null,
      });
      const reading = this.readPointer(ev.pointerId, pointer);
      this.tapPointer = reading;
      this.taps.push({ ...screen, pointer: reading });
      this.lastTap = screen;
    };
    const onMove = (ev: PointerEvent) => {
      const screen = this.toScreen(ev.clientX, ev.clientY);
      if (this.editDrag) return this.editMove(screen, ev);
      const pointer = this.pointers.get(ev.pointerId) ?? this.heldOver.get(ev.pointerId);
      if (!Number.isFinite(screen.x) || !Number.isFinite(screen.y)) return;
      if (pointer) Object.assign(pointer, screen);
      const active = this.pointers.get(ev.pointerId);
      if (active) this.recordPointer('move', ev.pointerId, active);
      // The thing taken out of the bag follows the finger, held a little above it so it can be seen.
      if (this.bagDrag?.pointer === ev.pointerId) this.bagDrag.view.position.set(screen.x, screen.y - this.bagDrag.size * 0.4);
    };
    const onUp = (ev: PointerEvent) => {
      // Lifting a finger is what lets audio start on phones (a finger going down does not).
      if (this.mode.kind === 'play' && this.soundOn) unlockAudio();
      if (this.bagDrag?.pointer === ev.pointerId) this.endBagDrag(this.toScreen(ev.clientX, ev.clientY));
      const pointer = this.pointers.get(ev.pointerId);
      const screen = this.toScreen(ev.clientX, ev.clientY);
      if (pointer && Number.isFinite(screen.x) && Number.isFinite(screen.y)) Object.assign(pointer, screen);
      if(pointer?.drag&&!pointer.drag.held&&pointer.drag.entity.alive&&pointer.drag.entity.visible&&!this.paused&&!this.frozen&&!this.blocked('drag')) {
        // Move+up can arrive between two simulation frames. Preserve the final drag position.
        const e=pointer.drag.entity,finger=this.inSpaceOf(e,pointer);
        e.x=finger.x-pointer.drag.dx;e.y=finger.y-pointer.drag.dy;e.vx=e.vy=0;this.contacts.moved(e);
      }
      if (pointer) this.recordPointer('up', ev.pointerId, pointer);
      this.pointers.delete(ev.pointerId);
      this.heldOver.delete(ev.pointerId);
      if (pointer?.drag?.held && this.mode.kind === 'play') {
        // Where the finger was last is where the pull ended.
        this.physics?.aim(pointer.drag.entity, this.inSpaceOf(pointer.drag.entity, pointer));
        this.physics?.letGo(pointer.drag.entity);
      }
      if (pointer && !pointer.drag && !pointer.control && (this.inputNow() - pointer.startedAt) / 1000 < SWIPE_SECONDS) {
        const dx = pointer.x - pointer.startX;
        const dy = pointer.y - pointer.startY;
        if (Math.hypot(dx, dy) >= SWIPE_DISTANCE) {
          this.swipes.push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
        }
      }
      this.editUp();
    };
    const onCancel = (ev: PointerEvent) => { if (this.mode.kind === 'play') this.cancelPointer(ev.pointerId); else this.editUp(); };
    const onBlur = () => this.cancelInputs();
    const onWheel = (ev: WheelEvent) => {
      if (this.mode.kind !== 'edit') return;
      ev.preventDefault();
      if (ev.ctrlKey || ev.metaKey) return this.zoomTo(this.zoom * Math.exp(-ev.deltaY * 0.002), this.toScreen(ev.clientX, ev.clientY));
      // The wheel reports page pixels; the view moves in the game's own.
      const scale = this.view.width / (this.app.canvas.getBoundingClientRect().width || 1) / this.z;
      const [dx, dy] = ev.shiftKey ? [ev.deltaY, 0] : [ev.deltaX, ev.deltaY];
      this.setCamera(this.camera.x + dx * scale, this.camera.y + dy * scale);
      this.drawOverlay();
    };
    const onKey = (ev: KeyboardEvent) => {
      const down = ev.type === 'keydown';
      if (down && this.mode.kind === 'play' && this.soundOn) unlockAudio();
      const jumpKey = ev.code === 'Space' || ev.code === 'ArrowUp';
      const moveKey = ev.code === 'ArrowLeft' || ev.code === 'ArrowRight' || ev.code === 'ArrowDown' || ev.code === 'KeyX' || ev.code === 'ShiftLeft' || ev.code === 'ShiftRight' || ev.code === 'KeyW' || ev.code === 'KeyS';
      // Keys to use things (E, Enter) and any key the game gives an interactable thing or an on-screen button.
      if (!jumpKey && !moveKey && !this.useKeys().has(ev.code)) return;
      if (down) this.keyboardUsed = true;
      if (!down) {
        if (ev.code === 'Space') this.spaceHeld = false;
        this.keyboard.delete(ev.code);
        // A key the gamepad also holds stays held.
        if (!this.padKeys.has(ev.code)) this.keys.delete(ev.code);
        return;
      }
      // Inside an editor the same keys are needed for typing and for sliders.
      const target = ev.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, button, [contenteditable]')) return;
      if (this.mode.kind !== 'play') {
        // While editing, holding Space turns a drag into sliding the view.
        if (ev.code === 'Space') {
          this.spaceHeld = true;
          ev.preventDefault();
        }
        return;
      }
      ev.preventDefault();
      this.keys.add(ev.code);
      this.keyboard.add(ev.code);
      if (jumpKey && !ev.repeat) this.keyTap = true;
      if (!ev.repeat) this.pressed.add(ev.code);
    };
    // Out of sight (another app, another tab) the game and its music stand still.
    const onVisibility = () => {
      if (document.hidden) {
        this.cancelInputs();
        this.app.ticker.stop();
        pauseMusic();
      } else {
        if (!this.options.manualClock) this.app.ticker.start();
        if (this.soundOn) resumeMusic();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    // The right button rubs out tile map cells while editing, so the page's own menu stays away.
    const onMenu = (ev: MouseEvent) => {
      if (this.mode.kind === 'edit') ev.preventDefault();
    };
    this.mount.addEventListener('contextmenu', onMenu);
    this.cleanup.push(() => this.mount.removeEventListener('contextmenu', onMenu));
    const resizeObserver = new ResizeObserver(() => this.fitToMount());
    resizeObserver.observe(this.mount);

    // The whole mount listens, not just the canvas, so a tap on the bars
    // beside a letterboxed game still counts on a phone.
    this.mount.addEventListener('pointerdown', onDown);
    this.mount.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    this.mount.addEventListener('lostpointercapture', onCancel);
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    // Tilting the phone (item 6). Its readings are turned with the screen, so "right" is always to the player's right.
    const onTilt = (ev: DeviceOrientationEvent) => {
      if (ev.gamma === null || ev.beta === null) return;
      const turn = ((screen.orientation?.angle ?? 0) + 360) % 360;
      const [side, toward] = turn === 90 ? [ev.beta, -ev.gamma] : turn === 270 ? [-ev.beta, ev.gamma] : turn === 180 ? [-ev.gamma, -ev.beta] : [ev.gamma, ev.beta];
      this.tiltBase ??= toward;
      this.setTilt(side / 30, (toward - this.tiltBase) / 30);
    };
    window.addEventListener('deviceorientation', onTilt);
    // On an iPhone the tilt is read only after the player allows it, which can be asked only on a tap: asked on the first.
    const askTilt = () => {
      const ask = (globalThis.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined)?.requestPermission;
      if (this.mode.kind !== 'play') return;
      if (ask && /"(tiltX|tiltY|tilt)"/.test(JSON.stringify(this.project))) void ask().catch(() => undefined);
      window.removeEventListener('pointerdown', askTilt);
    };
    window.addEventListener('pointerdown', askTilt);
    this.cleanup.push(
      () => window.removeEventListener('deviceorientation', onTilt),
      () => window.removeEventListener('pointerdown', askTilt),
    );
    this.cleanup.push(
      () => this.mount.removeEventListener('pointerdown', onDown),
      () => document.removeEventListener('visibilitychange', onVisibility),
      () => this.mount.removeEventListener('wheel', onWheel),
      () => window.removeEventListener('pointermove', onMove),
      () => window.removeEventListener('pointerup', onUp),
      () => window.removeEventListener('pointercancel', onCancel),
      () => this.mount.removeEventListener('lostpointercapture', onCancel),
      () => window.removeEventListener('blur', onBlur),
      () => window.removeEventListener('keydown', onKey),
      () => window.removeEventListener('keyup', onKey),
      () => resizeObserver.disconnect(),
    );
  }

  // ── Editing ──────────────────────────────────────────────────────────────

  /** The selected object, if it is one that can be moved and resized (placed in the scene, not a prefab's sample). */
  private selectedPlaced(): Entity | undefined {
    return this.entities.find((e) => e.def.id === this.selection && this.scene.objects.includes(e.def));
  }

  private corners(e: Entity): Point[] {
    return [
      { x: e.x, y: e.y },
      { x: e.x + e.width, y: e.y },
      { x: e.x, y: e.y + e.height },
      { x: e.x + e.width, y: e.y + e.height },
    ];
  }

  private editDown(screen: Point, ev: PointerEvent): void {
    if (this.tool === 'hand' || this.spaceHeld || ev.button === 1) {
      this.editDrag = { kind: 'pan', from: screen, camera: { ...this.camera } };
      return;
    }
    // A resize handle of the selected object wins over whatever lies under it.
    const selected = this.selected.length === 1 ? this.selectedPlaced() : undefined;
    if (this.tool === 'paint' && selected?.def.visual.kind === 'tiles') {
      // Painting: each cell the pointer passes over takes the brush; the right button rubs out.
      this.editDrag = { kind: 'paint', entity: selected, rows: [...selected.def.visual.rows], changed: false };
      this.paintAt(screen, ev.button === 2 ? EMPTY_TILE : this.brush);
      return;
    }
    if (selected && selected.def.visual.kind !== 'text' && selected.def.visual.kind !== 'tiles' && !selected.def.locked) {
      const point = this.inSpaceOf(selected, screen);
      const reach = HANDLE / this.z;
      const corners = this.corners(selected);
      const grabbed = corners.findIndex((c) => Math.abs(c.x - point.x) <= reach && Math.abs(c.y - point.y) <= reach);
      if (grabbed >= 0) {
        this.editDrag = { kind: 'resize', entity: selected, anchor: corners[3 - grabbed], ratio: selected.width / selected.height, moved: false };
        return;
      }
    }

    // A locked object is looked through, so a background never gets in the way.
    const entity = this.topmostAt(screen, (e) => !e.def.locked && this.onEditScreen(e));
    if (!entity) {
      this.editDrag = { kind: 'marquee', from: screen, to: screen, add: ev.shiftKey };
      return;
    }
    if (ev.shiftKey) return void this.options.onPick?.(entity.def.id, true);

    const inGroup = this.selected.length > 1 && this.selected.includes(entity.def.id);
    if (!inGroup) this.options.onPick?.(entity.def.id, false);
    const movable = (e: Entity) => this.scene.objects.includes(e.def) && !e.def.locked;
    const others = inGroup ? this.entities.filter((e) => e !== entity && this.selected.includes(e.def.id)) : [];
    const items = [entity, ...others].filter(movable).map((e) => {
      const point = this.inSpaceOf(e, screen);
      return { entity: e, dx: point.x - e.x, dy: point.y - e.y };
    });
    if (items.length > 0) this.editDrag = { kind: 'move', items, moved: false, single: inGroup ? entity.def.id : null };
  }

  /** Paints the cell of the tile map being painted that lies under a point on the screen. */
  private paintAt(screen: Point, brush: string): void {
    const d = this.editDrag;
    if (d?.kind !== 'paint') return;
    const e = d.entity;
    const v = e.def.visual as TilesVisual;
    const point = this.inSpaceOf(e, screen);
    const cell = Math.max(1, v.cell);
    const col = Math.floor((point.x - e.x) / cell);
    const row = Math.floor((point.y - e.y) / cell);
    if (row < 0 || row >= d.rows.length || col < 0 || col >= d.rows[row].length) return;
    const key = brush === EMPTY_TILE || v.kinds[brush] ? brush : EMPTY_TILE;
    if (d.rows[row][col] === key) return;
    d.rows[row] = d.rows[row].slice(0, col) + key + d.rows[row].slice(col + 1);
    d.changed = true;
    // The map is drawn again at once from the painted rows; the editor hears of them when the stroke ends.
    this.vfx.forget(e);
    const old = e.view;
    e.view = centred(this.drawTiles({ ...v, rows: d.rows }), e.def);
    old.parent?.addChildAt(e.view, old.parent.getChildIndex(old));
    destroyTree(old);
    this.syncView(e);
  }

  private editMove(screen: Point, ev: PointerEvent): void {
    const d = this.editDrag!;
    if (d.kind === 'paint') {
      this.paintAt(screen, ev.buttons === 2 ? EMPTY_TILE : this.brush);
      return;
    }
    if (d.kind === 'pan') {
      this.setCamera(d.camera.x - (screen.x - d.from.x) / this.z, d.camera.y - (screen.y - d.from.y) / this.z);
    } else if (d.kind === 'marquee') {
      d.to = screen;
    } else if (d.kind === 'move') {
      const lead = d.items[0];
      const point = this.inSpaceOf(lead.entity, screen);
      const wanted: Point = { x: Math.round(point.x - lead.dx), y: Math.round(point.y - lead.dy) };
      // Alt lets the object go exactly where the pointer is.
      const to = ev.altKey ? wanted : this.snap(lead.entity, wanted, d.items.map((i) => i.entity));
      if (ev.altKey) this.guides = null;
      const dx = to.x - lead.entity.x;
      const dy = to.y - lead.entity.y;
      for (const { entity } of d.items) {
        entity.x += dx;
        entity.y += dy;
        this.syncView(entity);
      }
      if (dx !== 0 || dy !== 0) d.moved = true;
    } else {
      const e = d.entity;
      const point = this.inSpaceOf(e, screen);
      let width = Math.max(MIN_SIZE, Math.abs(point.x - d.anchor.x));
      let height = Math.max(MIN_SIZE, Math.abs(point.y - d.anchor.y));
      // A picture keeps its shape unless Shift is held; a plain shape keeps it only while Shift is held.
      if ((e.def.visual.kind === 'image') !== ev.shiftKey) {
        if (width / height > d.ratio) height = width / d.ratio;
        else width = height * d.ratio;
      } else if (this.grid > 0) {
        width = Math.max(this.grid, Math.round(width / this.grid) * this.grid);
        height = Math.max(this.grid, Math.round(height / this.grid) * this.grid);
      }
      // The box spans from the fixed corner toward the pointer, never smaller than the minimum.
      e.width = Math.round(width);
      e.height = Math.round(height);
      e.x = Math.round(point.x < d.anchor.x ? d.anchor.x - e.width : d.anchor.x);
      e.y = Math.round(point.y < d.anchor.y ? d.anchor.y - e.height : d.anchor.y);
      d.moved = true;
      this.syncView(e);
    }
    this.drawOverlay();
  }

  private editUp(): void {
    const d = this.editDrag;
    this.editDrag = null;
    this.guides = null;
    if (!d) return;
    const boxed = (e: Entity) => ({ id: e.def.id, box: { x: e.x, y: e.y, width: e.width, height: e.height } });
    if (d.kind === 'paint') {
      if (d.changed) this.options.onTiles?.(d.entity.def.id, d.rows);
    } else if (d.kind === 'marquee') {
      if (Math.hypot(d.to.x - d.from.x, d.to.y - d.from.y) < 6) {
        if (!d.add) this.options.onPick?.(null, false);
      } else {
        const covered = this.entities.filter((e) => {
          if (e.def.locked || !this.scene.objects.includes(e.def) || !this.onEditScreen(e)) return false;
          const a = this.inSpaceOf(e, d.from);
          const b = this.inSpaceOf(e, d.to);
          const box = this.boxOf(e);
          return box.x <= Math.max(a.x, b.x) && box.x + box.width >= Math.min(a.x, b.x) && box.y <= Math.max(a.y, b.y) && box.y + box.height >= Math.min(a.y, b.y);
        });
        this.options.onPickMany?.(covered.map((e) => e.def.id), d.add);
      }
    } else if (d.kind === 'move') {
      if (d.moved) this.options.onChange?.(d.items.map((i) => boxed(i.entity)));
      else if (d.single) this.options.onPick?.(d.single, false);
    } else if (d.kind === 'resize' && d.moved) {
      this.options.onChange?.([boxed(d.entity)]);
    }
    this.drawOverlay();
  }

  /**
   * Where a dragged object should land: on the grid if one is on, otherwise
   * pulled to the nearest edge or middle of another object, or of the screen
   * or world, when it comes close. The lines it was pulled to are kept for drawing.
   */
  private snap(e: Entity, wanted: Point, moving: Entity[]): Point {
    this.guides = null;
    if (this.grid > 0) return { x: Math.round(wanted.x / this.grid) * this.grid, y: Math.round(wanted.y / this.grid) * this.grid };
    const fixed = Boolean(e.def.fixed);
    const box = this.boxOf(e);
    // A text's box does not start at its own position; the difference stays the same as it moves.
    const left = wanted.x + (box.x - e.x);
    const top = wanted.y + (box.y - e.y);
    const { width, height } = this.view;
    const [spaceW, spaceH] = fixed ? [width, height] : [this.scene.width, this.scene.height];
    const xs = [0, spaceW / 2, spaceW];
    const ys = [0, spaceH / 2, spaceH];
    for (const other of this.entities) {
      if (moving.includes(other) || Boolean(other.def.fixed) !== fixed) continue;
      const b = this.boxOf(other);
      xs.push(b.x, b.x + b.width / 2, b.x + b.width);
      ys.push(b.y, b.y + b.height / 2, b.y + b.height);
    }
    const reach = SNAP / this.z;
    const nearest = (lines: number[], start: number, size: number) => {
      let found: { shift: number; line: number } | null = null;
      for (const line of lines) {
        for (const part of [0, size / 2, size]) {
          const shift = line - (start + part);
          if (Math.abs(shift) <= reach && (!found || Math.abs(shift) < Math.abs(found.shift))) found = { shift, line };
        }
      }
      return found;
    };
    const sx = nearest(xs, left, box.width);
    const sy = nearest(ys, top, box.height);
    this.guides = { fixed, x: sx ? [sx.line] : [], y: sy ? [sy.line] : [] };
    return { x: Math.round(wanted.x + (sx?.shift ?? 0)), y: Math.round(wanted.y + (sy?.shift ?? 0)) };
  }

  /** Edit mode: the edge of the world, the grid, the selection outlines with their resize handles, and whatever a drag is showing. */
  private drawOverlay(): void {
    const g = this.overlay.clear();
    if (this.mode.kind !== 'edit') return;
    const { width: W, height: H } = this.view;
    const z = this.z;
    const origin = this.hudOrigin();
    const onCanvas = (fixed: boolean, p: Point): Point =>
      fixed ? { x: origin.x + p.x * z, y: origin.y + p.y * z } : { x: (p.x - this.camera.x) * z, y: (p.y - this.camera.y) * z };

    // Everything outside the world is dimmed, so its edge is plain to see.
    const world = { ...onCanvas(false, { x: 0, y: 0 }), width: this.scene.width * z, height: this.scene.height * z };
    const shade = { color: '#1b3a4b', alpha: 0.3 };
    if (world.y > 0) g.rect(0, 0, W, world.y).fill(shade);
    if (world.y + world.height < H) g.rect(0, world.y + world.height, W, H - world.y - world.height).fill(shade);
    const top = Math.max(0, world.y);
    const bottom = Math.min(H, world.y + world.height);
    if (world.x > 0) g.rect(0, top, world.x, bottom - top).fill(shade);
    if (world.x + world.width < W) g.rect(world.x + world.width, top, W - world.x - world.width, bottom - top).fill(shade);

    if (this.grid > 0 && this.grid * z >= 8) {
      const first = (from: number) => Math.ceil(from / this.grid) * this.grid;
      for (let x = first(Math.max(0, this.camera.x)); x <= Math.min(this.scene.width, this.camera.x + W / z); x += this.grid) {
        g.moveTo((x - this.camera.x) * z, top).lineTo((x - this.camera.x) * z, bottom);
      }
      for (let y = first(Math.max(0, this.camera.y)); y <= Math.min(this.scene.height, this.camera.y + H / z); y += this.grid) {
        g.moveTo(Math.max(0, world.x), (y - this.camera.y) * z).lineTo(Math.min(W, world.x + world.width), (y - this.camera.y) * z);
      }
      g.stroke({ width: 1, color: '#1b3a4b', alpha: 0.16 });
    }
    if (this.scene.width > W || this.scene.height > H || z !== 1) {
      g.rect(world.x, world.y, world.width, world.height).stroke({ width: 6, color: '#1b3a4b', alpha: 0.5 });
    }
    // Zoomed out, a frame the size of the phone's screen shows how much of the world the player sees at once.
    if (z < 1) {
      g.rect(origin.x, origin.y, W * z, H * z).stroke({ width: 7, color: '#1b3a4b', alpha: 0.75 });
      g.rect(origin.x, origin.y, W * z, H * z).stroke({ width: 3, color: '#ffffff' });
    }

    const pad = 8;
    for (const entity of this.entities) {
      if (!this.selected.includes(entity.def.id)) continue;
      const fixed = Boolean(entity.def.fixed);
      const box = this.boxOf(entity);
      const at = onCanvas(fixed, box);
      const args = [at.x - pad, at.y - pad, box.width * z + pad * 2, box.height * z + pad * 2, 10] as const;
      // Two strokes, dark under light, so the outline shows on any background.
      // A sample of something made during play is outlined in blue: it is on show, not placed in the scene.
      const placed = this.scene.objects.includes(entity.def);
      g.roundRect(...args).stroke({ width: 9, color: '#1b3a4b' }).roundRect(...args).stroke({ width: 4, color: placed ? '#ffd54a' : '#4fc3f7' });

      if (this.selected.length === 1 && entity.def.visual.kind !== 'text') {
        // What cannot be seen in the picture: the shape that counts for touching, and the path of a patrol.
        const inset = entity.def.hitboxInset ?? 0;
        const mid = onCanvas(fixed, { x: entity.x + entity.width / 2, y: entity.y + entity.height / 2 });
        if (entity.def.round) g.circle(mid.x, mid.y, Math.max(1, (Math.min(entity.width, entity.height) / 2 - inset) * z)).stroke({ width: 3, color: '#00b8d4' });
        else if (inset > 0) g.rect(at.x + inset * z, at.y + inset * z, (box.width - inset * 2) * z, (box.height - inset * 2) * z).stroke({ width: 3, color: '#00b8d4' });
        const patrol = entity.def.behaviors.find((b) => b.type === 'patrol');
        if (patrol?.type === 'patrol') {
          const end = onCanvas(fixed, { x: entity.x + entity.width / 2 + (patrol.axis === 'x' ? patrol.distance : 0), y: entity.y + entity.height / 2 + (patrol.axis === 'y' ? patrol.distance : 0) });
          g.moveTo(mid.x, mid.y).lineTo(end.x, end.y).stroke({ width: 4, color: '#00b8d4' }).circle(end.x, end.y, 8).fill('#00b8d4');
        }
        // A joint shows what it will hold on to: a line to the nearest object of its group, and the pin of a hinge.
        for (const joint of entity.def.behaviors) {
          if (joint.type !== 'joint' || fixed) continue;
          const other = this.nearest(entity, joint.targetTag);
          if (!other) continue;
          const to = onCanvas(false, { x: other.x + other.width / 2, y: other.y + other.height / 2 });
          g.moveTo(mid.x, mid.y).lineTo(to.x, to.y).stroke({ width: 4, color: '#ff6d00' });
          const pin = joint.at === 'other' ? to : joint.at === 'between' ? { x: (mid.x + to.x) / 2, y: (mid.y + to.y) / 2 } : mid;
          if (joint.kind === 'hinge' || joint.kind === 'weld' || joint.kind === 'wheel') g.circle(pin.x, pin.y, 9).fill('#ffffff').circle(pin.x, pin.y, 9).stroke({ width: 4, color: '#ff6d00' });
          if (joint.kind === 'slider') {
            // The rail it slides along, as far as it may go.
            const angle = ((joint.axis ?? 0) * Math.PI) / 180;
            const reach = (joint.range || 200) * z;
            const [ux, uy] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
            g.moveTo(mid.x - ux, mid.y - uy).lineTo(mid.x + ux, mid.y + uy).stroke({ width: 6, color: '#ff6d00', alpha: 0.6 });
          }
        }
        // A wind shows which way it blows; a magnet, where it pulls to.
        for (const field of entity.def.behaviors) {
          if (field.type !== 'field' || field.kind === 'water') continue;
          const length = Math.min(entity.width, entity.height) * 0.35 * z;
          if (field.kind === 'wind') {
            const angle = (field.direction * Math.PI) / 180;
            const tip = { x: mid.x + Math.cos(angle) * length, y: mid.y + Math.sin(angle) * length };
            const back = (side: number) => ({ x: tip.x - Math.cos(angle + side) * 22, y: tip.y - Math.sin(angle + side) * 22 });
            const [l, r] = [back(0.5), back(-0.5)];
            g.moveTo(mid.x - Math.cos(angle) * length, mid.y - Math.sin(angle) * length).lineTo(tip.x, tip.y).moveTo(l.x, l.y).lineTo(tip.x, tip.y).lineTo(r.x, r.y).stroke({ width: 6, color: '#00b8d4' });
          } else {
            g.circle(mid.x, mid.y, 12).fill('#00b8d4').circle(mid.x, mid.y, length).stroke({ width: 3, color: '#00b8d4', alpha: 0.6 });
          }
        }
      }
      // A selected tile map shows its cells, so it is plain where a brush stroke will land.
      if (this.selected.length === 1 && entity.def.visual.kind === 'tiles') {
        const v = entity.def.visual;
        const cell = Math.max(1, v.cell);
        const cols = Math.max(0, ...v.rows.map((r) => r.length));
        if (cell * z >= 6) {
          for (let c = 0; c <= cols; c++) {
            const a = onCanvas(fixed, { x: entity.x + c * cell, y: entity.y });
            g.moveTo(a.x, a.y).lineTo(a.x, a.y + v.rows.length * cell * z);
          }
          for (let r = 0; r <= v.rows.length; r++) {
            const a = onCanvas(fixed, { x: entity.x, y: entity.y + r * cell });
            g.moveTo(a.x, a.y).lineTo(a.x + cols * cell * z, a.y);
          }
          g.stroke({ width: 1, color: '#1b3a4b', alpha: 0.35 });
        }
      }
      if (this.selected.length === 1 && entity === this.selectedPlaced() && entity.def.visual.kind !== 'text' && entity.def.visual.kind !== 'tiles' && !entity.def.locked) {
        for (const corner of this.corners(entity)) {
          const c = onCanvas(fixed, corner);
          g.rect(c.x - HANDLE, c.y - HANDLE, HANDLE * 2, HANDLE * 2).fill('#ffffff').stroke({ width: 4, color: '#1b3a4b' });
        }
      }
    }

    if (this.guides) {
      for (const x of this.guides.x) {
        const at = onCanvas(this.guides.fixed, { x, y: 0 }).x;
        g.moveTo(at, 0).lineTo(at, H);
      }
      for (const y of this.guides.y) {
        const at = onCanvas(this.guides.fixed, { x: 0, y }).y;
        g.moveTo(0, at).lineTo(W, at);
      }
      g.stroke({ width: 3, color: '#ff3d81' });
    }
    const d = this.editDrag;
    if (d?.kind === 'marquee') {
      const box = [Math.min(d.from.x, d.to.x), Math.min(d.from.y, d.to.y), Math.abs(d.to.x - d.from.x), Math.abs(d.to.y - d.from.y)] as const;
      g.rect(...box).fill({ color: '#ffd54a', alpha: 0.18 }).rect(...box).stroke({ width: 3, color: '#1b3a4b' });
    }
  }

  // ── Presentation ─────────────────────────────────────────────────────────

  /** Rewrites text objects when a variable they might show has changed. */
  refreshTexts(force: boolean): void {
    const key = [...this.variables.values()].join('|');
    if (!force && key === this.shownValues) return;
    this.shownValues = key;
    for (const e of this.entities) {
      const v = e.def.visual;
      if (v.kind === 'bar') {
        // While editing, a bar is shown mostly full so both of its colours can be seen.
        // Full at a value (gap 12), or at its own number.
        const max = v.maxVariable ? (this.variables.get(v.maxVariable) ?? v.max) : v.max;
        const value = this.mode.kind === 'edit' ? max * 0.7 : (this.variables.get(v.variable) ?? 0);
        const part = Math.min(1, Math.max(0, value / (max || 1)));
        const { width, height } = e.def;
        const g = (e.view as Graphics).clear().roundRect(0, 0, width, height, height / 2).fill(v.back);
        if (part > 0) g.roundRect(0, 0, Math.max(height, width * part), height, height / 2).fill(e.color ?? v.color);
      }
      if (v.kind === 'bag') {
        const things = this.carried().map((name) => {
          const asset = this.project.variables.find((x) => x.name === name)?.item?.asset;
          const count = this.mode.kind === 'edit' ? 1 : (this.variables.get(name) ?? 0);
          return { name, count, texture: asset ? (this.textures.get(asset)?.texture ?? null) : null };
        });
        const font = [this.project.meta.fontFamily, FALLBACK_FONT, 'sans-serif'];
        this.bagIcons.set(e, drawBag(e.view, bagSlots(e.def.width, e.def.height, v.slots), things, font));
      }
      if (e.def.visual.kind !== 'text') continue;
      // While editing, the text shows what was typed, placeholders included.
      const filled = this.mode.kind === 'edit' ? e.def.visual.text : fillTemplate(e.text ?? e.def.visual.text, this.variables, e.values, this.textVariables);
      const view = e.view as Text;
      const next = applyDirection(filled);
      // Measured again only when the words change (fitting changes the letters' size, which redraws them).
      if (view.text !== next || !this.fitted.has(view)) {
        view.text = next;
        this.fitText(e, view);
        this.fitted.add(view);
      }
    }
  }

  /**
   * A line of text never runs off the screen: one wider than the room it has (from where it stands to the
   * screen's edges, a small margin kept) is drawn in smaller letters. Text in a world wider than the screen
   * moves with it, so only text on the screen itself, or in a scene no wider than it, is fitted.
   */
  private fitText(e: Entity, view: Text): void {
    const v = e.def.visual;
    if (v.kind !== 'text') return;
    const W = this.project.meta.width;
    if (!e.def.fixed && this.scene.width > W) return;
    const margin = 24;
    const x = e.def.x;
    const room = v.align === 'left' ? W - margin - x : v.align === 'right' ? x - margin : 2 * Math.min(x - margin, W - margin - x);
    if (view.style.fontSize !== v.size) view.style.fontSize = v.size;
    const wide = view.width / Math.max(0.01, Math.abs(view.scale.x));
    if (room > 40 && wide > room) view.style.fontSize = Math.max(8, Math.floor((v.size * room) / wide));
  }

  /**
   * Scales the canvas to the largest size that fits the mount. Filling (see the option), a screen of
   * another shape than the design makes the view itself taller or wider (up to 1.6 times), so that no
   * strips are left; `relayout` lays out the scene on view for the new size.
   */
  /** M3.C replay: fit to the page's size now, as the resize observer would a moment later (same function). */
  refit(): void {
    this.fitToMount();
  }

  private fitToMount(relayout = true): void {
    const { width: W, height: H } = this.project.meta;
    const box = this.mount.getBoundingClientRect();
    let next = { width: W, height: H };
    if (this.options.fill && this.mode.kind === 'play' && box.width > 0 && box.height > 0) {
      const shape = box.width / box.height;
      if (shape < W / H - 0.01) next = { width: W, height: Math.round(Math.min(H * 1.6, W / shape)) };
      else if (shape > W / H + 0.01) next = { width: Math.round(Math.min(W * 1.6, H * shape)), height: H };
    }
    if (next.width !== this.view.width || next.height !== this.view.height) {
      this.view = next;
      this.app.renderer.resize(next.width, next.height);
      if (relayout) this.relayout();
    }
    const scale = Math.min(box.width / this.view.width, box.height / this.view.height) || 1;
    this.app.canvas.style.width = `${Math.floor(this.view.width * scale)}px`;
    this.app.canvas.style.height = `${Math.floor(this.view.height * scale)}px`;
  }

  /** After the screen changed shape (a phone turned round): what covers the screen is sized anew, the HUD put back to its edges. */
  private relayout(): void {
    const backdrop = this.scene.background ?? this.project.meta.background;
    this.backdrop.clear().rect(-60, -60, this.view.width + 120, this.view.height + 120).fill(backdrop);
    this.curtain.clear().rect(0, 0, this.view.width, this.view.height).fill('#000000');
    if (this.skyView && this.scene.sky && this.scene.sky !== 'none') {
      this.skyView.destroy();
      this.skyView = new SkyView(this.scene.sky, this.view.width, this.view.height);
      this.scenery.addChildAt(this.skyView.container, 1);
    }
    this.weather.set(this.scene.weather ?? 'none', this.view.width, this.view.height);
    this.applyLook();
    this.applyPlaceEffects();
    this.placeOnScreen(this.entities);
    this.setCamera(this.camera.x, this.camera.y);
    this.followCameraTarget(true);
  }

  /**
   * Screen-fixed objects on a screen larger than the design keep to their edge: those in the top third of
   * the design stay at the top, the bottom third goes to the bottom, the middle stays in the middle. Something
   * inside another (a word on a button, a button on a menu) goes with it. A cover the size of the whole
   * screen grows to the new size.
   */
  private hudOffset(e: Entity, base: Box): Point {
    const { width: W, height: H } = this.project.meta;
    const cover = (b: Box) => b.width >= W * 0.9 && b.height >= H * 0.9;
    if (cover(base)) return { x: 0, y: 0 };
    const centre = { x: base.x + base.width / 2, y: base.y + base.height / 2 };
    let outer: Entity | undefined, holder = base, largest = base.width * base.height;
    for (const o of this.entities) {
      if (o === e || !o.def.fixed) continue;
      const stored = this.hudBase.get(o); if (!stored) continue;
      // A runtime move is not a new declarative parent for other fixed objects.
      const b = { x: stored.spaceX === 'runtime' ? o.def.x : stored.x, y: stored.spaceY === 'runtime' ? o.def.y : stored.y, width: stored.width, height: stored.height };
      const area = b.width * b.height;
      if (!cover(b) && area > largest && contains(b, centre)) { outer = o; holder = b; largest = area; }
    }
    // A title, badge or tab just outside a panel belongs to it too: a panel at least four times as large, within 80 design pixels.
    if (!outer && !e.def.anchor) {
      const NEAR = 80; let best = Infinity;
      for (const o of this.entities) {
        if (o === e || !o.def.fixed || !o.visible) continue;
        const stored = this.hudBase.get(o); if (!stored) continue;
        const b = { x: stored.spaceX === 'runtime' ? o.def.x : stored.x, y: stored.spaceY === 'runtime' ? o.def.y : stored.y, width: stored.width, height: stored.height };
        const area = b.width * b.height;
        if (cover(b) || area < base.width * base.height * 4 || !contains({ x: b.x - NEAR, y: b.y - NEAR, width: b.width + NEAR * 2, height: b.height + NEAR * 2 }, centre)) continue;
        if (area < best) { best = area; outer = o; holder = b; }
      }
    }
    const anchor = (outer ?? e).def.anchor ?? e.def.anchor;
    const share = (at: number, size: number) => at < size / 3 ? 0 : at > size * 2 / 3 ? 1 : .5;
    const [sx, sy] = anchor ? ANCHORS[anchor] : [share(holder.x + holder.width / 2, W), share(holder.y + holder.height / 2, H)];
    return { x: (this.view.width - W) * sx, y: (this.view.height - H) * sy };
  }

  private placeOnScreen(entities: Entity[]): void {
    if (this.mode.kind !== 'play') return;
    const { width: W, height: H } = this.project.meta;
    const fixed = entities.filter(e => e.def.fixed);
    for (const e of fixed) if (!this.hudBase.has(e)) this.hudBase.set(e, { x: e.x, y: e.y, width: e.width, height: e.height });
    for (const e of fixed) {
      const base = this.hudBase.get(e)!, layout = {...base,x:base.spaceX==='runtime'?e.def.x:base.x,y:base.spaceY==='runtime'?e.def.y:base.y}, offset = this.hudOffset(e, layout);
      e.x = base.x + (base.spaceX === 'runtime' ? 0 : offset.x);
      e.y = base.y + (base.spaceY === 'runtime' ? 0 : offset.y);
      if (base.width >= W * .9 && base.height >= H * .9) {
        e.width = base.width + this.view.width - W;
        e.height = base.height + this.view.height - H;
      }
    }
  }

  /** The area an object covers, in its own space. Text is measured; everything else uses its own size. */
  /** What the camera sees of the world now, in world units. */
  viewRect(): Box {
    return { x: this.camera.x, y: this.camera.y, width: this.view.width / this.z, height: this.view.height / this.z };
  }

  /**
   * Calls `visit` for each of the others near an object that keep apart from their kind while chasing (gap 11):
   * chasers with a `spread`, found through a grid made once a step, so a crowd of hundreds costs little.
   */
  forCrowdNear(e: Entity, radius: number, visit: (other: Entity) => void): void {
    if (this.crowdStamp !== this.time || !this.crowdGrid) {
      this.crowdStamp = this.time;
      this.crowdGrid = new Map();
      for (const o of this.entities) {
        if (!o.alive || !o.visible) continue;
        let spreads = false;
        for (const b of o.def.behaviors) if (b.type === 'chase' && (b.spread ?? 0) > 0) spreads = true;
        if (!spreads) continue;
        const key = crowdKey(Math.floor((o.x + o.width / 2) / CROWD_CELL), Math.floor((o.y + o.height / 2) / CROWD_CELL));
        const cell = this.crowdGrid.get(key);
        if (cell) cell.push(o);
        else this.crowdGrid.set(key, [o]);
      }
    }
    const reach = Math.ceil(radius / CROWD_CELL);
    const gx = Math.floor((e.x + e.width / 2) / CROWD_CELL);
    const gy = Math.floor((e.y + e.height / 2) / CROWD_CELL);
    for (let x = gx - reach; x <= gx + reach; x++) {
      for (let y = gy - reach; y <= gy + reach; y++) {
        const cell = this.crowdGrid.get(crowdKey(x, y));
        if (cell) for (const o of cell) if (o !== e) visit(o);
      }
    }
  }
  private crowdGrid: Map<number, Entity[]> | null = null;
  private crowdStamp = -1;
  /** Steps run since the game started: a stamp for what is worked out once a step. */
  private stepCount = 0;
  private spaceStamp = -1;
  private spaceList: Entity[] = [];
  private spaceGrid: CrowdGrid | null = null;

  /** The room an object keeps from its crowd (chase `space`, B2), or 0. */
  roomOf(e: Entity): number {
    for (const b of e.def.behaviors) if (b.type === 'chase' && (b.space ?? 0) > 0) return b.space!;
    return 0;
  }

  /** The objects that keep room from each other this step (chase with `space`), alive and shown. */
  spaceMembers(): Entity[] {
    if (this.spaceStamp !== this.stepCount) {
      this.spaceStamp = this.stepCount;
      this.spaceList = this.entities.filter((e) => e.alive && e.visible && this.roomOf(e) > 0);
      this.spaceGrid = null;
    }
    return this.spaceList;
  }

  /** Calls `visit` for each member of the crowd near one (B2), through a grid made once a step. */
  forSpaceNear(e: Entity, visit: (o: Entity) => void): void {
    const members = this.spaceMembers();
    this.spaceGrid ??= new CrowdGrid(members, (o) => Math.max(o.width, o.height) + this.roomOf(o));
    this.spaceGrid.near(e, visit);
  }

  /** Whether moving an object by (dx, dy) would put it into a wall of its body's solid group. */
  blockedAt(e: Entity, dx: number, dy: number): boolean {
    const solid = this.bodyOf(e)?.solidTag;
    if (!solid) return false;
    const [x, y] = [e.x + dx, e.y + dy];
    return this.tagged(solid).some((s) => s !== e && s.alive && s.visible && !s.def.slope &&
      x < s.x + s.width - 0.01 && x + e.width > s.x + 0.01 && y < s.y + s.height - 0.01 && y + e.height > s.y + 0.01);
  }

  boxOf(e: Entity): Box {
    if (e.def.visual.kind !== 'text') return { x: e.x, y: e.y, width: e.width, height: e.height };
    const b = e.view.getLocalBounds();
    return { x: e.x + b.x, y: e.y + b.y, width: b.width, height: b.height };
  }

  // ── Saved variables ──────────────────────────────────────────────────────
  // Storage can be unavailable (private browsing, some embedded previews), and
  // a game should still play there, so every access is guarded.

  savedKey(name: string): string {
    return `save:${this.project.app.appId}:${name}`;
  }

  private readSaved(name: string, fallback: number): number {
    try {
      const raw = localStorage.getItem(this.savedKey(name));
      return raw === null || Number.isNaN(Number(raw)) ? fallback : Number(raw);
    } catch {
      return fallback;
    }
  }

  private writeSaved(name: string, value: number | string): void {
    try {
      localStorage.setItem(this.savedKey(name), String(value));
    } catch {
      // The value simply isn't remembered between sessions.
    }
  }
}

/** Which sides of a tile map's cell have no cell of the map next to them. */
/** The picture of an autotile set for a cell with these open sides (index: top 1 + right 2 + bottom 4 + left 8 for each filled neighbour). */
function autotileAsset(kind: TileKind, open: OpenSides): string | undefined {
  const mask = (open.top ? 0 : 1) | (open.right ? 0 : 2) | (open.bottom ? 0 : 4) | (open.left ? 0 : 8);
  return kind.autotile?.[mask] || kind.asset;
}

/** Where each anchor keeps a thing: the share of the screen's extra width and height it moves by. */
const ANCHORS: Record<NonNullable<GameObject['anchor']>, [number, number]> = {
  'top-left': [0, 0], top: [0.5, 0], 'top-right': [1, 0], left: [0, 0.5], center: [0.5, 0.5], right: [1, 0.5],
  'bottom-left': [0, 1], bottom: [0.5, 1], 'bottom-right': [1, 1],
};

/** Open sides for an autotile set: a neighbour closes a side if it is filled and joins this kind (TileKind.joins; any, if not said). */
function joinSides(tiles: TilesVisual, r: number, c: number): OpenSides {
  const key = tiles.rows[r]?.[c];
  const joins = key !== undefined ? tiles.kinds[key]?.joins : undefined;
  const filled = (row: number, col: number) => {
    const k = tiles.rows[row]?.[col];
    if (k === undefined || k === EMPTY_TILE || tiles.kinds[k] === undefined) return false;
    return !joins || k === key || joins.includes(k);
  };
  return { top: !filled(r - 1, c), bottom: !filled(r + 1, c), left: !filled(r, c - 1), right: !filled(r, c + 1) };
}

function tileSides(tiles: TilesVisual, r: number, c: number): OpenSides {
  const filled = (row: number, col: number) => {
    const key = tiles.rows[row]?.[col];
    return key !== undefined && key !== EMPTY_TILE && tiles.kinds[key] !== undefined;
  };
  return { top: !filled(r - 1, c), bottom: !filled(r + 1, c), left: !filled(r, c - 1), right: !filled(r, c + 1) };
}

function assertPlayable(project: GameProject): void {
  // The player and the editor make an older project current before it gets here (src/format/migrate.ts).
  const problems = validateProject(project);
  if (problems.length > 0) throw new Error(`This game cannot be played:\n- ${problems.join('\n- ')}`);
}

/** Makes a shape turn around its centre instead of its top-left corner. */
/** Part of a picture, as fractions of it. Kept per picture and part, so pieces share their textures. */
const crops = new Map<string, Texture>();
function cropped(texture: Texture, crop: { x: number; y: number; w: number; h: number }): Texture {
  const key = `${texture.uid}:${crop.x}:${crop.y}:${crop.w}:${crop.h}`;
  let made = crops.get(key);
  if (!made) {
    const f = texture.frame;
    const frame = new Rectangle(f.x + crop.x * f.width, f.y + crop.y * f.height, Math.max(1, crop.w * f.width), Math.max(1, crop.h * f.height));
    made = new Texture({ source: texture.source, frame });
    crops.set(key, made);
  }
  return made;
}

function centred<T extends Container>(view: T, def: GameObject): T {
  view.pivot.set(def.width / 2, def.height / 2);
  return view;
}
