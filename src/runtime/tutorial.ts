// Tutorials (milestone 2, increments C2–C5): steps that teach the player, drawn over the game, holding back input
// they do not teach, remembered on the device once finished or skipped.
//
// A tutorial step waits exactly as a sequence step does (sequence.ts, Waiter): the same trigger blocks and conditions
// as rules. The guidance (C3) is drawn by the engine in screen space, over the game and under the debug view: a panel
// with the words and progress dots, a pulsing ring that follows the target through the camera, an arrow at the edge
// when the target is off screen, a gesture hint, a Skip button and a tick when a step is done. It is hidden while the
// game is paused (a pause screen or words being read are never covered). Input is held back through the game's gates
// (Game.setGate), owned by "tutorial:<id>" and let go on every way out: done, skipped, timed out, scene ended.
//
// Ideas taken (independent code): Godot's Control/CanvasLayer (UI in screen space over a moving camera), Phaser's
// scene events (shutdown releases what a scene owns), Bevy's state-scoped cleanup. Persistence uses the game's own
// saved-value storage (Game.savedKey), as saved variables, achievements and best scores already do.

import { Container, Graphics, Text } from 'pixi.js';
import type { Action, Gesture, InputKind, Ref, Tutorial, TutorialStep } from '../format/types';
import type { TriggerStep } from '../blocks/types';
import type { Context, Entity } from './Game';
import { Waiter, type SequenceHost } from './sequence';
import { placeCallout, type Obstacle, type Side } from './callout';

import { TUTORIAL_LIMITS } from '../format/limits';
import { destroyTree } from './dispose';
export { TUTORIAL_LIMITS };

type Box = { x: number; y: number; width: number; height: number };

export interface TutorialHost extends SequenceHost {
  readonly view: { width: number; height: number };
  matching(ref: Ref): Entity[];
  /** An object's box on the screen, in view pixels (through the camera, or fixed to the screen). */
  screenBoxOf(e: Entity): Box;
  setGate(owner: string, kinds: readonly InputKind[], allow?: Ref | null): void;
  savedKey(name: string): string;
  /** Tools (the solver): every tutorial counts as already seen, so none covers the board. */
  readonly noTutorials?: boolean;
  font(): string[];
  reducedMotion(): boolean;
  /** View pixels per CSS pixel: buttons are at least 44 CSS px, a finger's size, on any screen. */
  viewPerCssPixel(): number;
  /** Objects the player presses on screen (control buttons): the panel keeps clear of them. */
  controlBoxes(): Box[];
  /** What is fixed to the screen (score, lives, the objective line): the words keep clear of it. */
  hudBoxes(): Box[];
  /** Holds the game world still for `owner` while a lesson is read (C final 2), and lets it go. */
  setFreeze(owner: string, reason: string): void;
  releaseFreeze(owner: string): void;
  /** Starts a sequence owned by `owner` (a step's `play`); its run's uid, or null if it was not started for the step. */
  playSequence(id: string, context: Context, owner: string): number | null;
  /** Stops that run (by uid: never another run of the same sequence), its ifStopped cleaning up unless `quiet`. */
  stopSequence(id: string, uid: number, reason: string, quiet: boolean): void;
}

/** How a step ended (§8): the player did it, its target went, it timed out, the tutorial was skipped or stopped. */
export type StepEnd = 'done' | 'gone' | 'timeout' | 'skip' | 'stopped';

export type TutorialEnd = 'completed' | 'skipped' | 'stopped';

/** Why the current step is not over yet, for the lab (C6). */
export type TutorialWait = 'input' | 'event' | 'condition' | 'timer' | 'tap to continue' | 'continue';

interface Active {
  tutorial: Tutorial;
  step: number;
  entered: boolean;
  waiter: Waiter | null;
  stepStarted: number;
  completed: string[];
  context: Context;
  /** The target as last seen: shown, off screen, hidden, gone (none alive), none (the step has no target). */
  target: 'shown' | 'offscreen' | 'hidden' | 'gone' | 'none';
  /** Why the last step ended without being done (timed out, target gone), for the lab. */
  lastNote: string | null;
  replay: boolean;
  /** The demonstration the current step plays (`play`), owned by the step. */
  playing: { id: string; uid: number } | null;
  /** How the step before ended, for the lab and checks. */
  lastStep: { id: string; how: StepEnd } | null;
  /** Why it started (§16): first play, always, an action (a rule saw the new mechanic), a replay. */
  startedBy: string;
  /**
   * C final 2: "reading" while the player reads with the world held still (until Continue), "practice" after Continue
   * while the world runs and the step waits for what it asks; null for a step that does not stop the game.
   */
  phase: 'reading' | 'practice' | null;
  /** The UI clock when reading began (the game clock does not run then). */
  readSince: number;
}

export interface TutorialEnded {
  id: string;
  how: TutorialEnd;
  at: number;
  step: number;
  reason: string;
}

const INPUT_TRIGGERS = new Set(['tap', 'tapObject', 'swipe', 'holding', 'padButton', 'interact', 'useItem', 'useItemOn', 'inputDone']);

export class TutorialRunner {
  private tutorials: Tutorial[] = [];
  private active: Active | null = null;
  /** Tutorials waiting to show, in the order they were asked for (§13: several eligible lessons show one at a time, first asked first). */
  private queue: { id: string; replay: boolean; why: string }[] = [];
  private pass = 0;
  /** Ended in this moment and in the one before (for the trigger `tutorialDone`). */
  private endedNow: TutorialEnded[] = [];
  endedLast: TutorialEnded[] = [];
  readonly history: TutorialEnded[] = [];
  /** Finished/skipped versions when the device's storage cannot be used (private browsing): kept while the page lives. */
  private readonly memory = new Map<string, number>();
  storageWorks = true;
  readonly notes: string[] = [];
  readonly stats = { started: 0, ended: 0, stepsDone: 0, overlayBuilt: 0, overlayDestroyed: 0 };

  // ── The guidance drawn over the game (C3) ──
  readonly view = new Container();
  /** The card: its background, the action, the reason (why), "Tap to continue" and the progress dots; scaled as one. */
  private card: Container | null = null;
  private panel: Graphics | null = null;
  private words: Text | null = null;
  private why: Text | null = null;
  private hint: Text | null = null;
  private skipText: Text | null = null;
  private skipBg: Graphics | null = null;
  private ring: Graphics | null = null;
  private hand: Graphics | null = null;
  /** The pointer from the card to its target (or to the arrow at the edge). */
  private leader: Graphics | null = null;
  private skipBox: Box | null = null;
  /** C final 2: Skip and Continue inside the card (their places in the card, before it is moved), and on the screen. */
  private inCard: { skip: Box | null; cont: Box | null } | null = null;
  private continueBox: Box | null = null;
  private clock = 0;
  private tickLeft = 0;
  private tick: Text | null = null;
  /** Where the tick shows: where the words of the step just done were. */
  private tickAt: { x: number; y: number } | null = null;
  /** Seconds since the step's card appeared (its entrance and accent, §11). */
  private enterAge = 99;
  /** The card's place last frame (followed smoothly) and the side chosen (kept unless another is clearly better). */
  private cardAt: { x: number; y: number } | null = null;
  private side: Side | null = null;
  /** How the words were placed this frame, for the lab (§16). */
  private placement: CalloutReading | null = null;

  constructor(private readonly host: TutorialHost) {
    this.view.eventMode = 'none';
  }

  /** The scene starts: a tutorial of the scene before is stopped (not remembered as seen); this scene's start. */
  reset(tutorials: Tutorial[] | undefined): void {
    if (this.active) this.end('stopped', 'the scene ended');
    this.queue = [];
    this.endedNow = [];
    this.endedLast = [];
    this.tutorials = Array.isArray(tutorials) ? tutorials : [];
    for (const t of this.tutorials) {
      const start = t.start ?? 'firstPlay';
      if (start === 'always' || (start === 'firstPlay' && !this.seen(t))) this.request(t.id, false, start === 'always' ? 'start "always": the scene started' : 'start "firstPlay": not yet seen on this device');
    }
  }

  beginStep(): void {
    this.endedLast = this.endedNow;
    this.endedNow = [];
  }

  get isActive(): boolean {
    return this.active !== null;
  }

  activeId(): string | null {
    return this.active?.tutorial.id ?? null;
  }

  // ── Persistence (C5) ──

  /** The version of this tutorial the player has finished or skipped on this device (0: none). */
  seenVersion(id: string): number {
    try {
      const raw = localStorage.getItem(this.host.savedKey(`#tutorial.${id}`));
      this.storageWorks = true;
      return raw === null ? (this.memory.get(id) ?? 0) : Number(raw) || 0;
    } catch {
      this.storageWorks = false;
      return this.memory.get(id) ?? 0;
    }
  }

  private seen(t: Tutorial): boolean {
    if (this.host.noTutorials) return true;
    return this.seenVersion(t.id) >= (t.version ?? 1);
  }

  private remember(t: Tutorial): void {
    const version = t.version ?? 1;
    this.memory.set(t.id, version);
    try {
      localStorage.setItem(this.host.savedKey(`#tutorial.${t.id}`), String(version));
      this.storageWorks = true;
    } catch {
      this.storageWorks = false;
    }
  }

  /** Forgets that the player saw it: it shows again on the next first play. */
  forget(id: string): void {
    this.memory.delete(id);
    try {
      localStorage.removeItem(this.host.savedKey(`#tutorial.${id}`));
    } catch {
      this.storageWorks = false;
    }
  }

  // ── Starting and ending ──

  /** The action `tutorial`: start (unless seen), replay (even if seen), skip (the one showing), forget. */
  command(id: string, op: 'start' | 'replay' | 'skip' | 'forget'): void {
    if (op === 'forget') return this.forget(id);
    if (op === 'skip') {
      if (this.active?.tutorial.id === id) this.skip('the action tutorial asked to skip it');
      this.queue = this.queue.filter((q) => q.id !== id);
      return;
    }
    const t = this.tutorials.find((x) => x.id === id);
    if (!t) return this.note(`no tutorial "${id}" in this scene`);
    if (op === 'start' && this.seen(t)) return;
    this.request(id, op === 'replay', op === 'replay' ? 'the action tutorial (replay)' : 'the action tutorial (start)');
  }

  private request(id: string, replay: boolean, why: string): void {
    if (this.active?.tutorial.id === id || this.queue.some((q) => q.id === id)) return;
    if (this.queue.length >= TUTORIAL_LIMITS.queue) return this.note(`"${id}" was not queued: ${TUTORIAL_LIMITS.queue} tutorials already wait`);
    this.queue.push({ id, replay, why });
  }

  /** What waits to show, first first (the lab). */
  queued(): { id: string; replay: boolean; why: string }[] {
    return this.queue.map((q) => ({ ...q }));
  }

  private begin(id: string, replay: boolean, why: string): void {
    const tutorial = this.tutorials.find((x) => x.id === id);
    if (!tutorial || !Array.isArray(tutorial.steps) || tutorial.steps.length === 0) return this.note(`tutorial "${id}" has no steps`);
    // A lesson that no longer applies when its turn comes (it waited behind another) is dropped, not shown late.
    if (tutorial.condition && !this.host.holdsCondition(tutorial.condition, {})) {
      const ended = { id, how: 'stopped' as const, at: this.host.time, step: 0, reason: 'its condition no longer held when its turn came: not shown' };
      this.endedNow.push(ended);
      this.history.push(ended);
      if (this.history.length > TUTORIAL_LIMITS.history) this.history.shift();
      return this.note(`"${id}" was not shown: its condition no longer held when its turn came`);
    }
    this.active = { tutorial, step: 0, entered: false, waiter: null, stepStarted: this.host.time, completed: [], context: {}, target: 'none', lastNote: null, replay, playing: null, lastStep: null, startedBy: why, phase: null, readSince: 0 };
    this.stats.started++;
  }

  /** Whether this step stops the game while it is read (C final 2): a lesson by default; a hint never. */
  private pauses(t: Tutorial, step: TutorialStep): boolean {
    if (t.style === 'hint') return false;
    return (step.reading ?? t.reading ?? 'pause') === 'pause';
  }

  /** For the lab: a note from the game (a freeze let go because its tutorial was gone). */
  noteFrom(text: string): void {
    this.note(text);
  }

  /** The tutorial threw while it was read: it stops (not remembered), so the game is never left frozen. */
  stopForError(message: string): void {
    this.note(`the tutorial stopped after an error: ${message.slice(0, 120)}`);
    if (this.active) this.end('stopped', `an error: ${message.slice(0, 80)}`);
  }

  /** Skip: the Skip button, the action, or a step that gave up with ifTimeout "skip". `finish` still runs. */
  skip(reason: string): void {
    if (!this.active) return;
    this.end('skipped', reason);
  }

  private end(how: TutorialEnd, reason: string): void {
    const a = this.active;
    if (!a) return;
    this.active = null;
    a.waiter?.close();
    const step = a.tutorial.steps[a.step];
    if (step && a.entered) a.lastStep = { id: step.id, how: how === 'skipped' ? 'skip' : how === 'stopped' ? 'stopped' : 'done' };
    // What the step owned goes with it (the scene ending takes the objects anyway: no clean-up actions then).
    this.release(a, `the tutorial "${a.tutorial.id}" ${how === 'skipped' ? 'was skipped' : how === 'stopped' ? 'stopped' : 'ended'}`, how === 'stopped');
    this.host.releaseGate(`tutorial:${a.tutorial.id}`);
    this.host.releaseFreeze(`tutorial:${a.tutorial.id}`);
    if (how !== 'stopped') {
      this.remember(a.tutorial);
      // Whatever the steps would have given, so skipping never leaves the game stuck.
      if (a.tutorial.finish?.length) this.host.doActions(a.tutorial.finish, a.context);
    }
    const ended = { id: a.tutorial.id, how, at: this.host.time, step: a.step + 1, reason };
    this.tickAt = this.cardAt && this.card ? { x: this.cardAt.x + this.card.width / 2, y: this.cardAt.y + this.card.height / 2 } : null;
    this.endedNow.push(ended);
    this.history.push(ended);
    if (this.history.length > TUTORIAL_LIMITS.history) this.history.shift();
    this.stats.ended++;
    this.clearOverlay();
    if (how === 'completed') this.tickLeft = this.host.reducedMotion() ? 0.4 : 0.7;
  }

  // ── Taps the tutorial itself takes (its Skip button, "tap to continue") ──

  /**
   * Called with the moment's taps before anything else sees them (the gates come after): a tap on Skip skips; on a
   * step to read, any tap goes on. Those taps are the tutorial's and are taken out. Returns the rest.
   */
  takeTaps<T extends { x: number; y: number }>(taps: T[], keyTap: boolean, confirm = false): { taps: T[]; keyTap: boolean } {
    const a = this.active;
    if (!a || this.host.paused || a.tutorial.style === 'hint') return { taps, keyTap };
    if (a.entered && a.phase === 'reading') {
      // Reading (C final 2): every tap is the tutorial's — none reaches the game, so the tap that goes on never also
      // zaps a drone, presses the target or jumps. Skip (in the card) skips; Continue, a tap anywhere, Enter or Space go
      // on, once the card has been up a moment (a tap the player meant for the game as the card appeared does not).
      const inside = (b: Box | null) => (t: T) => Boolean(b && t.x >= b.x && t.x <= b.x + b.width && t.y >= b.y && t.y <= b.y + b.height);
      const read = this.clock - a.readSince;
      if (this.skipBox && (a.tutorial.skip ?? true) && taps.some(inside(this.skipBox)) && read > 0.25) {
        this.skip('the player pressed Skip');
      } else if ((taps.some(inside(this.continueBox)) && read > 0.3) || ((taps.length > 0 || confirm) && read > 0.6)) {
        this.acknowledge(taps.some(inside(this.continueBox)) ? 'the player pressed Continue' : confirm && !taps.length ? 'the player pressed Enter/Space' : 'the player tapped to go on');
      }
      return { taps: [], keyTap: false };
    }
    const skip = this.skipBox;
    if (skip && (a.tutorial.skip ?? true)) {
      const onSkip = taps.find((t) => t.x >= skip.x && t.x <= skip.x + skip.width && t.y >= skip.y && t.y <= skip.y + skip.height);
      if (onSkip) {
        this.skip('the player pressed Skip');
        return { taps: taps.filter((t) => t !== onSkip), keyTap: false };
      }
    }
    const step = a.tutorial.steps[a.step];
    if (a.entered && step && this.readStep(step) && (taps.length > 0 || keyTap) && this.host.time > a.stepStarted + 0.25) {
      this.complete('the player tapped to go on');
      return { taps: [], keyTap: false };
    }
    if (a.entered && step && this.readStep(step)) return { taps: [], keyTap: false };
    return { taps, keyTap };
  }

  /** A step with nothing to do but read: it goes on with a tap. */
  private readStep(step: TutorialStep): boolean {
    return !step.when && !step.condition && step.wait === undefined;
  }

  /**
   * Continue (C final 2): the world runs again. A step to read (no `when`, no `condition`) is done; a step that asks the
   * player to do something starts listening for it now (its `timeout` counts from here) — Continue never does it.
   */
  private acknowledge(why: string): void {
    const a = this.active;
    if (!a || a.phase !== 'reading') return;
    const step = a.tutorial.steps[a.step];
    a.phase = 'practice';
    this.host.releaseFreeze(`tutorial:${a.tutorial.id}`);
    if (!step) return;
    if (!step.when && !step.condition) return this.complete(why);
    a.stepStarted = this.host.time;
    const w = new Waiter(this.host, `tut:${a.tutorial.id}:${step.id}`, step.when, step.condition, this.pass);
    if (step.timeout !== undefined) w.deadline = this.host.time + Math.max(0, this.host.amount(step.timeout, a.context));
    a.waiter = w;
    // The same card, now without Continue (Skip stays): no new entrance, where it was.
    const at = this.cardAt;
    this.build(a, step);
    this.cardAt = at;
    this.enterAge = 1;
    // Its demonstration plays now that the world runs (frozen, it could not move; review of C final 2).
    this.play(a, step);
  }

  /** Called each moment the world stands still (Game.updateFrozen): a reading lesson's freeze is kept only while it reads. */
  reading(_dt: number): void {
    const a = this.active;
    if (a && a.phase !== 'reading') this.host.releaseFreeze(`tutorial:${a.tutorial.id}`);
  }

  // ── Each moment ──

  /** Asks the waiting step's trigger with the scene's rules, before their actions change the world (Waiter.observe). */
  observe(trigger: TriggerStep): void {
    const a = this.active;
    if (!a || !a.entered || this.host.paused || this.host.leaving()) return;
    a.waiter?.observe(trigger, this.pass + 1, a.context);
  }

  step(trigger: TriggerStep): void {
    if (!this.active && this.queue.length) {
      const next = this.queue.shift()!;
      this.begin(next.id, next.replay, next.why);
    }
    const a = this.active;
    if (!a || this.host.paused || this.host.leaving()) return;
    this.pass++;
    // At most a few steps a moment: each new step listens from the next moment anyway.
    for (let guard = 0; guard < 4 && this.active === a; guard++) {
      const step = a.tutorial.steps[a.step];
      if (!step) return this.end('completed', 'all its steps were done');
      if (!a.entered) this.enter(a, step);
      if (this.active !== a || this.host.paused || this.host.leaving()) return;
      a.target = this.targetState(step);
      // An event observed this moment comes first: the player tapped the drone and a rule destroyed it — done, not gone.
      const w = a.waiter;
      if (w && !this.readStep(step) && w.met(trigger, this.pass, a.context)) {
        if (w.context) a.context = { ...a.context, ...w.context };
        this.complete('done');
        continue;
      }
      if (a.target === 'gone' && step.ifGone === 'next') {
        a.lastNote = `step "${step.id}": its target is gone, went on (ifGone "next")`;
        a.lastStep = { id: step.id, how: 'gone' };
        this.next(a, false);
        continue;
      }
      if (this.readStep(step) || !w) return;
      if (a.phase === 'reading') return;
      if (w.timedOut()) {
        a.lastNote = `step "${step.id}" timed out after ${(this.host.time - a.stepStarted).toFixed(2)} s`;
        a.lastStep = { id: step.id, how: 'timeout' };
        if (step.ifTimeout === 'skip') return this.skip(a.lastNote);
        this.next(a, false);
        continue;
      }
      return;
    }
  }

  private enter(a: Active, step: TutorialStep): void {
    a.entered = true;
    a.stepStarted = this.host.time;
    const kinds = [...new Set([...(a.tutorial.block ?? []), ...(step.block ?? [])])];
    if (kinds.length) this.host.setGate(`tutorial:${a.tutorial.id}`, kinds, step.target ?? null);
    else this.host.releaseGate(`tutorial:${a.tutorial.id}`);
    if (this.pauses(a.tutorial, step)) {
      // Read first, with the world still (C final 2); the step listens for what it asks only after Continue.
      a.phase = 'reading';
      a.readSince = this.clock;
      a.waiter = null;
      this.host.setFreeze(`tutorial:${a.tutorial.id}`, `the player reads step "${step.id}"`);
    } else {
      a.phase = null;
      const w = new Waiter(this.host, `tut:${a.tutorial.id}:${step.id}`, step.when, step.condition, this.pass);
      if (step.wait !== undefined && !step.when && !step.condition) w.wakeAt = this.host.time + Math.max(0, this.host.amount(step.wait, a.context));
      if (step.timeout !== undefined) w.deadline = this.host.time + Math.max(0, this.host.amount(step.timeout, a.context));
      a.waiter = w;
    }
    this.build(a, step);
    if (step.do?.length) this.host.doActions(step.do, a.context);
    // A demonstration needs the world running: it plays now, or (read with the world still) from the practice on.
    if (a.phase !== 'reading') this.play(a, step);
    else if (step.play && !step.when && !step.condition) this.note(`step "${step.id}" is read with the game standing still and ends at Continue: its demonstration "${step.play}" is not played (give the step something to do, or "reading": "none")`);
  }

  /** Starts the step's demonstration (`play`), owned by the step. */
  private play(a: Active, step: TutorialStep): void {
    if (!step.play || this.active !== a) return;
    const uid = this.host.playSequence(step.play, a.context, `tutorial:${a.tutorial.id}`);
    a.playing = uid === null ? null : { id: step.play, uid };
    if (uid === null) this.note(`step "${step.id}" did not play "${step.play}": it already runs, and the step does not own it`);
  }

  /** Stops what the step owns (its demonstration), by run: a run started again by someone else is left alone. */
  private release(a: Active, reason: string, quiet: boolean): void {
    const p = a.playing;
    a.playing = null;
    if (p) this.host.stopSequence(p.id, p.uid, reason, quiet);
  }

  /** The step was done by the player: its `done` actions, a tick, then the next step. */
  private complete(_why: string): void {
    const a = this.active;
    if (!a) return;
    const step = a.tutorial.steps[a.step];
    a.completed.push(step.id);
    a.lastNote = null;
    a.lastStep = { id: step.id, how: 'done' };
    this.stats.stepsDone++;
    // The tick shows where the words were: "done" is seen where the player was looking (§11), apart from the next step.
    this.tickAt = this.cardAt && this.panel ? { x: this.cardAt.x + this.panel.width / 2, y: this.cardAt.y + this.panel.height / 2 } : null;
    this.tickLeft = this.host.reducedMotion() ? 0.3 : 0.55;
    if (step.done?.length) this.host.doActions(step.done, a.context);
    if (this.active === a) this.next(a, true);
  }

  private next(a: Active, _done: boolean): void {
    a.waiter?.close();
    a.waiter = null;
    a.phase = null;
    this.host.releaseFreeze(`tutorial:${a.tutorial.id}`);
    this.release(a, `its step "${a.tutorial.steps[a.step]?.id}" ended`, false);
    a.step++;
    a.entered = false;
    if (a.step >= a.tutorial.steps.length) this.end('completed', 'all its steps were done');
  }

  private targetState(step: TutorialStep): Active['target'] {
    if (!step.target) return 'none';
    const found = this.host.matching(step.target).filter((e) => e.alive);
    if (!found.length) return 'gone';
    const shown = found.find((e) => e.visible);
    if (!shown) return 'hidden';
    const b = this.host.screenBoxOf(shown);
    const { width: W, height: H } = this.host.view;
    return b.x + b.width < 0 || b.y + b.height < 0 || b.x > W || b.y > H ? 'offscreen' : 'shown';
  }

  private note(text: string): void {
    this.notes.push(text);
    if (this.notes.length > 8) this.notes.shift();
  }

  // ── Drawing (C3) ──

  private clearOverlay(): void {
    if (this.panel) this.stats.overlayDestroyed++;
    for (const child of this.view.removeChildren()) {
      if (child !== this.tick) destroyTree(child);
    }
    if (this.tick) this.view.addChild(this.tick);
    this.card = this.panel = this.words = this.why = this.hint = this.skipText = this.skipBg = this.ring = this.hand = this.leader = null;
    this.skipBox = null;
    this.continueBox = null;
    this.inCard = null;
    this.placement = null;
  }

  /** Builds the step's card once (its text is laid out here, never per frame). */
  private build(a: Active, step: TutorialStep): void {
    this.clearOverlay();
    this.stats.overlayBuilt++;
    const { width: W, height: H } = this.host.view;
    const hintStyle = a.tutorial.style === 'hint';
    // C final 2: a step that stops the game carries its own buttons in the card — Continue while it is read, Skip while
    // the tutorial may be skipped — where the player is already looking (the owner did not see Skip in its corner).
    const buttons = this.pauses(a.tutorial, step);
    const reading = buttons && a.phase === 'reading';
    const canSkip = (a.tutorial.skip ?? true) && !hintStyle;
    // ...and words a player can read on a small screen: at least 16 CSS px (a portrait game shown on a landscape
    // phone is drawn small, so its view pixels are not the page's).
    const css = buttons ? this.host.viewPerCssPixel() : 0;
    const size = Math.round(Math.max(20, Math.min(W, H) * (hintStyle ? 0.034 : 0.042), 16 * css));
    const font = this.host.font();
    // Next to a target the card is narrower, so it fits beside it; across the screen without one.
    const near = Boolean(step.target) && (step.placement ?? 'auto') !== 'panel';
    const wrap = Math.round(near ? Math.min(W * (buttons ? 0.8 : 0.66), Math.max(260, W * 0.5)) : W * 0.78);
    this.ring = new Graphics();
    this.hand = new Graphics();
    this.leader = new Graphics();
    this.card = new Container();
    this.panel = new Graphics();
    this.words = new Text({ text: step.text.slice(0, TUTORIAL_LIMITS.text), style: { fontFamily: font, fontSize: size, fill: '#ffffff', fontWeight: 'bold', wordWrap: true, wordWrapWidth: wrap, align: 'center', padding: 6 } });
    this.words.anchor.set(0.5, 0);
    this.why = new Text({ text: (step.why ?? '').slice(0, TUTORIAL_LIMITS.why), style: { fontFamily: font, fontSize: Math.round(Math.max(size * 0.66, 13 * css)), fill: '#b8c4ff', wordWrap: true, wordWrapWidth: wrap, align: 'center', padding: 4 } });
    this.why.anchor.set(0.5, 0);
    this.hint = new Text({ text: this.readStep(step) && !hintStyle && !buttons ? 'Tap to continue' : '', style: { fontFamily: font, fontSize: Math.round(size * 0.62), fill: '#ffd23f', padding: 4 } });
    this.hint.anchor.set(0.5, 0);
    this.card.addChild(this.panel, this.words, this.why, this.hint);
    this.view.addChild(this.ring, this.hand, this.leader, this.card);
    // Measured in practice too (not shown then): the row keeps its layout, so Skip stays where the player saw it.
    const contText = buttons && (reading || canSkip) ? new Text({ text: 'Continue  ›', style: { fontFamily: font, fontSize: Math.round(Math.max(size * 0.72, 15 * css)), fill: '#0d1330', fontWeight: 'bold', padding: 4 } }) : null;
    const skipInCard = buttons && canSkip ? new Text({ text: 'Skip', style: { fontFamily: font, fontSize: Math.round(Math.max(size * (reading ? 0.66 : 0.6), 14 * css)), fill: '#ffffff', fontWeight: 'bold', padding: 4 } }) : null;
    if (!buttons && canSkip) {
      this.skipBg = new Graphics();
      this.skipText = new Text({ text: 'Skip  ›', style: { fontFamily: font, fontSize: Math.round(size * 0.7), fill: '#ffffff', fontWeight: 'bold', padding: 4 } });
      this.view.addChild(this.skipBg, this.skipText);
    }
    // The card's size and look are fixed for the step: drawn once, moved and scaled per frame.
    const dots = a.tutorial.steps.length > 1 && !hintStyle ? 18 : 0;
    // The buttons' row: big enough for a finger (≥ 44 px high), Continue the brighter one.
    const finger = 44 * this.host.viewPerCssPixel();
    const bh = Math.round(Math.max(finger, size * 1.6));
    const contW = contText ? Math.max(finger * 1.6, contText.width + 40) : 0;
    const skipW = skipInCard ? Math.max(finger * 1.4, skipInCard.width + 36) : 0;
    const rowW = contW + skipW + (contW && skipW ? 16 : 0);
    const textW = Math.max(this.words.width, this.why.text ? this.why.width : 0, this.hint.text ? this.hint.width : 0, rowW);
    const panelW = Math.min(W * (near ? 0.9 : 0.88), textW + 48);
    let y = 14;
    this.words.position.set(panelW / 2, y);
    y += this.words.height;
    if (this.why.text) {
      this.why.position.set(panelW / 2, y + 2);
      y += this.why.height + 2;
    }
    if (this.hint.text) {
      this.hint.position.set(panelW / 2, y + 4);
      y += this.hint.height + 4;
    }
    const rowY = y + 12;
    if (rowW) y = rowY + bh;
    const panelH = y + dots + 16;
    this.panel.roundRect(0, 0, panelW, panelH, hintStyle ? 18 : 24).fill({ color: '#0d1330', alpha: hintStyle ? 0.78 : 0.9 });
    this.inCard = null;
    if (rowW) {
      // Continue on the right (where a thumb is), Skip on the left; centred as a pair; drawn once with the card.
      let x = (panelW - rowW) / 2;
      const skip = skipInCard ? { x, y: rowY, width: skipW, height: bh } : null;
      if (skip && skipInCard) {
        this.panel.roundRect(skip.x, skip.y, skip.width, skip.height, bh / 2).fill({ color: '#000000', alpha: 0.35 }).stroke({ width: 3, color: '#ffffff', alpha: 0.9 });
        skipInCard.anchor.set(0.5);
        skipInCard.position.set(skip.x + skip.width / 2, skip.y + bh / 2);
        this.card.addChild(skipInCard);
        x += skipW + 16;
      }
      const cont = contText ? { x, y: rowY, width: contW, height: bh } : null;
      if (cont && contText && !reading) {
        // Practice: where Continue was, the words "Your turn!" (no button): the player now does what the card says.
        contText.text = 'Your turn!';
        contText.style.fill = '#ffd23f';
        contText.anchor.set(0.5);
        contText.position.set(cont.x + cont.width / 2, cont.y + bh / 2);
        this.card.addChild(contText);
      }
      if (cont && contText && reading) {
        this.panel.roundRect(cont.x, cont.y, cont.width, cont.height, bh / 2).fill({ color: '#ffd23f' }).stroke({ width: 3, color: '#ffffff' });
        contText.anchor.set(0.5);
        contText.position.set(cont.x + cont.width / 2, cont.y + bh / 2);
        this.card.addChild(contText);
      }
      this.inCard = { skip, cont: reading ? cont : null };
    }
    if (dots) {
      const n = a.tutorial.steps.length;
      for (let i = 0; i < n; i++) {
        const dx = panelW / 2 + (i - (n - 1) / 2) * 20;
        this.panel.circle(dx, panelH - 18, 5).fill({ color: i < a.step ? '#ffd23f' : '#ffffff', alpha: i <= a.step ? 1 : 0.3 });
      }
    }
    this.card.pivot.set(panelW / 2, panelH / 2);
    // A new step: its entrance and accent (§11). The place is chosen afresh; the side last used is kept as a hint.
    this.enterAge = 0;
    this.cardAt = null;
  }

  /** Redraws the guidance for this frame (after the game moved), following the target through the camera. */
  draw(elapsed: number): void {
    this.clock += elapsed;
    this.drawTick(elapsed);
    const a = this.active;
    const visible = Boolean(a && a.entered && !this.host.paused);
    for (const child of this.view.children) if (child !== this.tick) child.visible = visible;
    if (!a || !visible || !this.card || !this.panel || !this.ring || !this.hand || !this.leader) {
      if (!visible) this.skipBox = a ? this.skipBox : null;
      return;
    }
    this.enterAge += elapsed;
    const step = a.tutorial.steps[a.step];
    const { width: W, height: H } = this.host.view;
    const calm = this.host.reducedMotion();
    const pulse = calm ? 0.5 : 0.5 + 0.5 * Math.sin(this.clock * 5);
    const pad = Math.round(Math.max(10, Math.min(W, H) * 0.02));
    // Skip, top right, always in the same place (reserved: the words keep clear of it).
    if (this.skipText && this.skipBg) {
      const sw = this.skipText.width + 28;
      const sh = this.skipText.height + 14;
      const sx = W - sw - pad;
      const sy = pad;
      this.skipBg.clear().roundRect(sx, sy, sw, sh, sh / 2).fill({ color: '#000000', alpha: 0.5 }).stroke({ width: 2, color: '#ffffff', alpha: 0.6 });
      this.skipText.position.set(sx + 14, sy + 7);
      // A finger is wider than the words: the button counts a little beyond its edge.
      this.skipBox = { x: sx - 12, y: sy - 12, width: sw + 24, height: sh + 24 };
    }
    // The target, on the screen.
    const found = step.target ? this.host.matching(step.target).find((e) => e.alive && e.visible) : undefined;
    const box = found ? this.host.screenBoxOf(found) : null;
    const centre = box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : null;
    const onScreen = Boolean(box && centre && centre.x >= 0 && centre.x <= W && centre.y >= 0 && centre.y <= H);
    const size = { width: this.panel.width, height: this.panel.height };
    const controls = this.host.controlBoxes();
    const avoid: Obstacle[] = [
      ...controls.map((b) => ({ box: b, label: 'control', weight: 3 })),
      ...this.host.hudBoxes().filter((b) => !box || !sameBox(b, box)).map((b) => ({ box: b, label: 'HUD', weight: 1.5 })),
      ...(this.skipBox && !this.inCard ? [{ box: this.skipBox, label: 'Skip', weight: 3 }] : []),
    ];
    const safe = { x: pad, y: pad, width: W - pad * 2, height: H - pad * 2 };
    const mode = step.placement ?? 'auto';
    // The edge arrow when the target is off screen: the words go with it.
    let edge: { x: number; y: number; angle: number } | null = null;
    if (box && centre && !onScreen) {
      const ex = Math.min(W - 44, Math.max(44, centre.x));
      const ey = Math.min(H - 44, Math.max(44, centre.y));
      edge = { x: ex, y: ey, angle: Math.atan2(centre.y - ey || centre.y - H / 2, centre.x - ex || centre.x - W / 2) };
    }
    let want: { x: number; y: number };
    let pointer: { from: { x: number; y: number }; to: { x: number; y: number } } | null = null;
    if (mode !== 'panel' && (box && onScreen || edge)) {
      const anchor = edge ? { x: edge.x - 26, y: edge.y - 26, width: 52, height: 52 } : box!;
      const choice = placeCallout({ target: anchor, size, safe, avoid, gap: Math.round(pad * 1.2) + 10, previous: this.side, force: mode === 'auto' ? null : mode });
      this.side = choice.side;
      want = { x: choice.box.x, y: choice.box.y };
      pointer = { from: choice.from, to: choice.to };
      const best = choice.candidates.find((c) => c.side === choice.side)!;
      this.placement = { mode: edge ? 'edge' : 'callout', side: choice.side, reason: choice.reason, box: round(choice.box), target: round(anchor), distance: best.distance, covers: best.covers, fallback: null, candidates: choice.candidates.map((c) => ({ side: c.side, score: c.score, distance: c.distance, covers: c.covers })) };
    } else {
      // The panel across the screen (no target, the target gone or hidden, or asked for): the half away from the target.
      want = this.panelPlace(centre, size, controls, pad);
      const fallback = mode === 'panel' ? null : step.target ? (a.target === 'hidden' ? 'the target is hidden' : 'the target is gone') : null;
      this.placement = { mode: fallback ? 'fallback' : 'panel', side: null, reason: mode === 'panel' ? 'asked for (placement "panel")' : fallback ?? 'no target', box: round({ ...want, ...size }), target: box ? round(box) : null, distance: null, covers: avoid.filter((o) => overlaps({ ...want, ...size }, o.box)).map((o) => o.label), fallback, candidates: [] };
    }
    // Followed smoothly (no jumps as the target moves), placed at once when the step begins.
    if (!this.cardAt || calm) this.cardAt = { ...want };
    else {
      const k = 1 - Math.exp(-elapsed * 14);
      this.cardAt = { x: this.cardAt.x + (want.x - this.cardAt.x) * k, y: this.cardAt.y + (want.y - this.cardAt.y) * k };
    }
    // Entrance and accent of a new step (§11): it fades and grows in, its border flashes; with reduced motion only the
    // fade and a steady bright border (no movement). Only a new step does this, never a moving target.
    const e = Math.min(1, this.enterAge / 0.28);
    const ease = 1 - (1 - e) * (1 - e);
    const accent = Math.max(0, 1 - this.enterAge / 0.9);
    this.card.alpha = ease;
    this.card.scale.set(calm ? 1 : 0.86 + 0.14 * ease + 0.04 * Math.sin(Math.min(1, this.enterAge / 0.5) * Math.PI));
    this.card.position.set(this.cardAt.x + size.width / 2, this.cardAt.y + size.height / 2);
    // Buttons in the card (C final 2): where they are on the screen this frame (a finger gets a little margin).
    if (this.inCard) {
      const sc = this.card.scale.x;
      const toScreen = (b: Box): Box => {
        const cx = this.cardAt ? this.cardAt.x : 0;
        const cy = this.cardAt ? this.cardAt.y : 0;
        const w = this.panel!.width;
        const h = this.panel!.height;
        // The card is scaled about its centre during its entrance.
        const x = cx + w / 2 + (b.x - w / 2) * sc;
        const yy = cy + h / 2 + (b.y - h / 2) * sc;
        return { x: x - 8, y: yy - 8, width: b.width * sc + 16, height: b.height * sc + 16 };
      };
      this.skipBox = this.inCard.skip ? toScreen(this.inCard.skip) : null;
      this.continueBox = this.inCard.cont ? toScreen(this.inCard.cont) : null;
    } else this.continueBox = null;
    this.leader.clear();
    const border = a.tutorial.style === 'hint' ? '#9fb3ff' : '#ffd23f';
    this.leader
      .roundRect(this.cardAt.x - 2, this.cardAt.y - 2, size.width + 4, size.height + 4, 26)
      .stroke({ width: 3 + (calm ? 2 : 6) * accent, color: accent > 0 ? '#ffffff' : border, alpha: (0.85 + 0.15 * accent) * ease });
    if (accent > 0 && !calm) this.leader.roundRect(this.cardAt.x - 10 * accent - 6, this.cardAt.y - 10 * accent - 6, size.width + 20 * accent + 12, size.height + 20 * accent + 12, 32).stroke({ width: 3, color: border, alpha: 0.6 * accent });
    if (pointer) {
      // The pointer follows the card's smoothed place: shift its base with the card.
      const dx = this.cardAt.x - want.x;
      const dy = this.cardAt.y - want.y;
      const f = { x: pointer.from.x + dx, y: pointer.from.y + dy };
      const t = pointer.to;
      const ang = Math.atan2(t.y - f.y, t.x - f.x);
      const nx = -Math.sin(ang) * 12;
      const ny = Math.cos(ang) * 12;
      const len = Math.hypot(t.x - f.x, t.y - f.y);
      const tip = len > 4 ? t : { x: f.x + Math.cos(ang) * 14, y: f.y + Math.sin(ang) * 14 };
      this.leader.poly([f.x + nx, f.y + ny, tip.x, tip.y, f.x - nx, f.y - ny]).fill({ color: '#0d1330', alpha: 0.9 * ease }).stroke({ width: 3, color: border, alpha: 0.85 * ease });
    }
    // The ring round the target, or an arrow at the edge pointing to where it is.
    this.ring.clear();
    this.hand.clear();
    if (box && centre && onScreen && Math.max(box.width, box.height) > 1.6 * Math.min(box.width, box.height)) {
      // A wide or tall target (a HUD line, a bar): a rounded frame round it, not a huge circle.
      const m = 10 + (calm ? 0 : 4 * pulse);
      this.ring.roundRect(box.x - m, box.y - m, box.width + m * 2, box.height + m * 2, 14).stroke({ width: 5, color: '#ffd23f', alpha: 0.55 + 0.45 * pulse });
    } else if (box && centre && onScreen) {
      const r = Math.max(box.width, box.height) / 2 + 16 + (calm ? 0 : 6 * pulse);
      this.ring.circle(centre.x, centre.y, r).stroke({ width: 6, color: '#ffd23f', alpha: 0.55 + 0.45 * pulse });
      this.ring.circle(centre.x, centre.y, r + 10).stroke({ width: 3, color: '#ffffff', alpha: 0.25 * pulse });
    } else if (edge) {
      this.arrow(this.ring, edge.x, edge.y, edge.angle, 34, pulse);
    }
    const at = box && centre && onScreen ? centre : { x: W / 2, y: this.cardAt.y > H / 2 ? H * 0.4 : H * 0.62 };
    if (step.gesture) this.gesture(step.gesture, at, box && onScreen ? box : null, pulse, calm);
  }

  /** The first C layout: a panel across the screen, in the half away from the target and above the lowest buttons. */
  private panelPlace(centre: { x: number; y: number } | null, size: { width: number; height: number }, controls: Box[], pad: number): { x: number; y: number } {
    const { width: W, height: H } = this.host.view;
    const topFree = !controls.some((c) => c.y < H * 0.3);
    let top = !(centre && centre.y < H * 0.45) && topFree;
    if (!topFree && !(centre && centre.y > H * 0.55)) top = false;
    let y = top ? Math.round(H * 0.11) : Math.round(H * 0.6 - size.height);
    if (!top) {
      const highest = Math.min(H - pad, ...controls.filter((c) => c.y > H * 0.5).map((c) => c.y));
      y = Math.min(y, highest - size.height - pad);
    }
    return { x: (W - size.width) / 2, y: Math.max(pad, y) };
  }

  private arrow(g: Graphics, x: number, y: number, angle: number, size: number, pulse: number): void {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const tip = { x: x + c * size * 0.6, y: y + s * size * 0.6 };
    const back = (side: number) => ({ x: x - c * size * 0.5 - s * size * 0.5 * side, y: y - s * size * 0.5 + c * size * 0.5 * side });
    const l = back(1);
    const r = back(-1);
    g.poly([tip.x, tip.y, l.x, l.y, r.x, r.y]).fill({ color: '#ffd23f', alpha: 0.7 + 0.3 * pulse }).stroke({ width: 3, color: '#0d1330' });
  }

  /** The gesture hint: a fingertip that taps, holds, drags or swipes, or an arrow pointing down at the target. */
  private gesture(kind: Gesture, at: { x: number; y: number }, box: Box | null, pulse: number, calm: boolean): void {
    const g = this.hand!;
    const t = (this.clock % 1.4) / 1.4;
    const finger = (x: number, y: number, press: number) => {
      g.circle(x + 4, y + 6, 24).fill({ color: '#000000', alpha: 0.25 });
      g.circle(x, y, 22 - 4 * press).fill({ color: '#ffffff', alpha: 0.92 }).stroke({ width: 3, color: '#0d1330' });
    };
    const below = box ? box.height / 2 + 34 : 0;
    const swipe = (dx: number, dy: number) => {
      const f = calm ? 0.5 : t;
      const sx = at.x - dx * 60;
      const sy = at.y - dy * 60 + below;
      g.moveTo(sx, sy).lineTo(sx + dx * 120 * f, sy + dy * 120 * f).stroke({ width: 10, color: '#ffd23f', alpha: 0.5 });
      finger(sx + dx * 120 * f, sy + dy * 120 * f, 0);
    };
    switch (kind) {
      case 'tap': {
        const press = calm ? 0.5 : Math.max(0, Math.sin(t * Math.PI * 2));
        finger(at.x + 10, at.y + below * 0.4 + 10, press);
        g.circle(at.x + 10, at.y + below * 0.4 + 10, 26 + 22 * (calm ? 0.5 : t)).stroke({ width: 3, color: '#ffffff', alpha: 0.6 * (1 - t) });
        break;
      }
      case 'hold': {
        finger(at.x + 10, at.y + below * 0.4 + 10, 1);
        const fill = calm ? 0.6 : t;
        g.arc(at.x + 10, at.y + below * 0.4 + 10, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fill).stroke({ width: 6, color: '#ffd23f' });
        break;
      }
      case 'drag': {
        const f = calm ? 0.5 : t;
        const sx = at.x;
        const sy = at.y + below;
        g.moveTo(sx, sy).lineTo(sx + 140 * f, sy).stroke({ width: 8, color: '#ffffff', alpha: 0.4 });
        finger(sx + 140 * f, sy, 1);
        break;
      }
      case 'swipeLeft': swipe(-1, 0); break;
      case 'swipeRight': swipe(1, 0); break;
      case 'swipeUp': swipe(0, -1); break;
      case 'swipeDown': swipe(0, 1); break;
      case 'arrow': {
        const top = box ? box.y - 18 - (calm ? 0 : 10 * pulse) : at.y - 40;
        this.arrow(g, at.x, top - 20, Math.PI / 2, 40, pulse);
        break;
      }
    }
  }

  private drawTick(elapsed: number): void {
    if (this.tickLeft <= 0) {
      if (this.tick) this.tick.visible = false;
      return;
    }
    this.tickLeft -= elapsed;
    const { width: W, height: H } = this.host.view;
    if (!this.tick) {
      this.tick = new Text({ text: '✓', style: { fontFamily: this.host.font(), fontSize: Math.round(Math.min(W, H) * 0.12), fill: '#7CFC8A', fontWeight: 'bold', stroke: { color: '#0d1330', width: 8 }, padding: 10 } });
      this.tick.anchor.set(0.5);
      this.view.addChild(this.tick);
    }
    this.tick.visible = !this.host.paused;
    this.tick.position.set(this.tickAt?.x ?? W / 2, this.tickAt?.y ?? H * 0.38);
    const k = Math.max(0, this.tickLeft);
    this.tick.alpha = Math.min(1, k * 4);
    this.tick.scale.set(this.host.reducedMotion() ? 1 : 1 + 0.25 * Math.max(0, k - 0.3));
  }

  /** Lets go of everything drawn (the game is torn down). */
  destroy(): void {
    this.clearOverlay();
    this.tick?.destroy();
    this.tick = null;
    destroyTree(this.view);
  }

  // ── The lab (C6) ──

  read(): OnboardingTutorialReading | null {
    const a = this.active;
    if (!a) return this.queue.length ? { id: this.queue[0].id, status: 'queued', step: 0, steps: 0, stepId: null, text: null, waitingFor: null, waited: 0, timeoutIn: null, completedSteps: [], target: 'none', blocks: [], skippable: false, completion: null, note: null, replay: this.queue[0].replay } : null;
    const step = a.tutorial.steps[a.step];
    const w = a.waiter;
    const now = this.host.time;
    let waitingFor: TutorialWait | null = null;
    let completion: string | null = null;
    if (step) {
      if (a.phase === 'reading') {
        waitingFor = 'continue';
        completion = !step.when && !step.condition ? 'Continue (the step is then done)' : 'Continue, then what the step asks (the game stands still until Continue)';
      } else if (this.readStep(step)) {
        waitingFor = 'tap to continue';
        completion = 'a tap anywhere';
      } else if (step.when) {
        waitingFor = INPUT_TRIGGERS.has(step.when.type) ? 'input' : 'event';
        completion = `trigger ${JSON.stringify(step.when)}${step.condition ? ` and condition ${JSON.stringify(step.condition)}` : ''}`;
      } else if (step.condition) {
        waitingFor = 'condition';
        completion = `condition ${JSON.stringify(step.condition)}`;
      } else {
        waitingFor = 'timer';
        completion = `${(w?.wakeAt ?? now) - now > 0 ? ((w?.wakeAt ?? now) - now).toFixed(2) : '0'} s more`;
      }
    }
    return {
      id: a.tutorial.id,
      status: a.entered ? (this.host.paused ? 'paused' : a.phase === 'reading' ? 'reading' : 'waiting') : 'starting',
      step: a.step + 1,
      steps: a.tutorial.steps.length,
      stepId: step?.id ?? null,
      text: step?.text.slice(0, 160) ?? null,
      waitingFor,
      waited: +(now - a.stepStarted).toFixed(3),
      timeoutIn: w?.deadline !== null && w?.deadline !== undefined ? +(w.deadline - now).toFixed(3) : null,
      completedSteps: [...a.completed],
      target: a.target,
      blocks: [...new Set([...(a.tutorial.block ?? []), ...(step?.block ?? [])])],
      skippable: (a.tutorial.skip ?? true) && a.tutorial.style !== 'hint',
      completion,
      skipButton: this.skipBox && (a.tutorial.skip ?? true) ? { ...this.skipBox } : null,
      phase: a.phase,
      reading: step ? (this.pauses(a.tutorial, step) ? 'pause' : 'none') : null,
      continueButton: this.continueBox ? { ...this.continueBox } : null,
      readingFor: a.phase === 'reading' ? +(this.clock - a.readSince).toFixed(2) : null,
      buttonsInCard: Boolean(this.inCard),
      overlayVisible: this.view.children.some((c) => c !== this.tick && c.visible),
      placement: this.placement ? { ...this.placement } : null,
      entrance: +Math.min(this.enterAge, 99).toFixed(3),
      style: a.tutorial.style ?? 'lesson',
      startedBy: a.startedBy,
      card: this.card ? { alpha: +this.card.alpha.toFixed(3), scale: +this.card.scale.x.toFixed(3) } : null,
      why: step?.why ?? null,
      lastStep: a.lastStep ? { ...a.lastStep } : null,
      playing: a.playing?.id ?? null,
      note: a.lastNote ?? (a.target === 'gone' ? `the target of step "${step?.id}" is gone: no ring; the step still waits (ifGone "wait")` : a.target === 'hidden' ? `the target of step "${step?.id}" is hidden` : null),
      replay: a.replay,
    };
  }

  /** Each tutorial of the scene and whether this device has seen its version. */
  known(): { id: string; version: number; seen: number; start: string }[] {
    return this.tutorials.map((t) => ({ id: t.id, version: t.version ?? 1, seen: this.seenVersion(t.id), start: t.start ?? 'firstPlay' }));
  }

  /** The tutorial's own actions, for checks: every action list it holds. */
  static actionsOf(t: Tutorial): Action[] {
    return [...(t.finish ?? []), ...t.steps.flatMap((s) => [...(s.do ?? []), ...(s.done ?? [])])];
  }
}

export interface OnboardingTutorialReading {
  id: string;
  status: 'starting' | 'waiting' | 'paused' | 'queued' | 'reading';
  step: number;
  steps: number;
  stepId: string | null;
  text: string | null;
  waitingFor: TutorialWait | null;
  waited: number;
  timeoutIn: number | null;
  completedSteps: string[];
  target: Active['target'];
  blocks: InputKind[];
  skippable: boolean;
  completion: string | null;
  /** Where the Skip button is (view pixels, with the margin a finger gets), when one shows. */
  skipButton?: Box | null;
  /** C final 2: "reading" (the world stands still until Continue), "practice" (after Continue), null (does not stop the game). */
  phase?: 'reading' | 'practice' | null;
  /** Whether this step stops the game while it is read ("pause") or not ("none"). */
  reading?: 'pause' | 'none' | null;
  /** Where Continue is (view pixels, with a finger's margin), while the step is read. */
  continueButton?: Box | null;
  /** Seconds the player has been reading this step (UI clock), while reading. */
  readingFor?: number | null;
  /** Whether Skip (and Continue) are inside the card (steps that stop the game) or Skip is in its corner. */
  buttonsInCard?: boolean;
  overlayVisible?: boolean;
  /** Where the words were put this frame and why (§16). */
  placement?: CalloutReading | null;
  /** Seconds since the step's card appeared (its entrance lasts 0.28 s, its accent 0.9 s). */
  entrance?: number;
  style?: 'lesson' | 'hint';
  why?: string | null;
  startedBy?: string;
  card?: { alpha: number; scale: number } | null;
  /** How the step before ended: done (the player did it), gone, timeout, skip, stopped. */
  lastStep?: { id: string; how: StepEnd } | null;
  /** The demonstration sequence the step owns and plays now, if any. */
  playing?: string | null;
  note: string | null;
  replay: boolean;
}

/** How a step's words were placed (§16): next to the target, at the edge arrow, or the panel (and why). */
export interface CalloutReading {
  mode: 'callout' | 'edge' | 'panel' | 'fallback';
  side: Side | null;
  reason: string;
  box: Box;
  target: Box | null;
  /** Pixels between the words and the target (null for the panel). */
  distance: number | null;
  /** What the words cover (control, HUD, Skip): ideally nothing. */
  covers: string[];
  fallback: string | null;
  candidates: { side: Side; score: number; distance: number; covers: string[] }[];
}

const round = (b: Box): Box => ({ x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height) });
const sameBox = (a: Box, b: Box) => Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1 && Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1;
const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
