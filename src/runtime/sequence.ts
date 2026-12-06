// Sequences (milestone 2, increment C1): named lists of steps that run over game time, one after another.
//
// Design (docs/milestones/onboarding-c-report.md §3): a sequence orchestrates the engine's own blocks. A `do` step
// runs actions through the same code as a rule (Game.doActions); a `when` step waits for a trigger block, asked
// exactly as a rule asks it, under an id of its own ("seq:<id>:<step>") whose memory is cleared when the step starts
// and when it ends; a `condition` step asks the same conditions rules ask. Nothing here interprets an event language
// of its own.
//
// Ideas taken (independent TypeScript; nothing copied): Godot's Tween (scene/animation/tween.cpp @5ba7e0a) carries
// the time left over when a step ends into the next one, and refuses a loop that uses no time; Phaser's Timeline
// (src/time/Timeline.js @b7a2fd6) runs every event that is due in one update, in order; HaxeFlixel's FlxTimer
// (flixel/util/FlxTimer.hx @8438eb1) subtracts the period instead of zeroing; Bevy's state-scoped entities
// (crates/bevy_state/src/state_scoped.rs @f346067) belong to a state and go with it. Here: waits are anchored to when
// the last one was due (no drift at any frame rate), immediate steps are bounded per moment, and every run, timer,
// subscription and held input belongs to the scene and is let go when the scene ends.

import type { Action, Amount, Condition, InputKind, Rule, Sequence, SequenceStep, Trigger } from '../format/types';
import type { TriggerStep } from '../blocks/types';
import { SEQUENCE_LIMITS } from '../format/limits';
import type { Context } from './Game';

/** Limits, each checked by the validator (statically) and kept by the runtime (scripts/sequence.smoke.mjs). */
export { SEQUENCE_LIMITS };

/** How a run ended: all its steps done, stopped (by the action, its parent, or the scene ending), or gave up waiting. */
export type SequenceEnd = 'finished' | 'stopped' | 'timedOut';

/** What a step is waiting for, for the lab (C6): a timer, an event (trigger), a condition, other sequences. */
export type WaitKind = 'timer' | 'event' | 'condition' | 'together' | null;

/** What the director needs of the game: the same blocks the rules use. Game implements it. */
export interface SequenceHost {
  readonly time: number;
  readonly paused: boolean;
  amount(amount: Amount, context?: Context): number;
  doActions(actions: Action[], context: Context): void;
  triggerFired(rule: Rule, step: TriggerStep): Context[];
  holdsCondition(condition: Condition, context: Context): boolean;
  forgetRule(id: string): void;
  setGate(owner: string, kinds: readonly InputKind[], allow?: null): void;
  releaseGate(owner: string): void;
  /** Whether the scene is about to change this moment (an action asked for another scene). */
  leaving(): boolean;
}

/**
 * Waiting for a trigger, a condition, a time or a timeout: shared by sequence steps and tutorial steps. The trigger
 * is asked as a rule with its own id; it starts listening the moment after the step began, so the tap that ended
 * the step before never also ends this one.
 */
export class Waiter {
  readonly rule: Rule | null;
  /** Game time at which a `wait` is due (anchored), and at which a timeout falls. */
  wakeAt: number | null = null;
  deadline: number | null = null;
  /** The pass from which the trigger is listened to. */
  private readonly listenFrom: number;
  /** The context of the event that ended the wait (its first and second objects). */
  context: Context | null = null;

  constructor(
    private readonly host: SequenceHost,
    readonly id: string,
    when: Trigger | undefined,
    readonly condition: Condition | undefined,
    pass: number,
  ) {
    this.rule = when ? { id, when, condition: null, then: [] } : null;
    this.listenFrom = pass + 1;
    host.forgetRule(id);
  }

  /** What the trigger saw, asked alongside the scene's rules (observe), for the pass it was asked for. */
  private seen: { pass: number; contexts: Context[] } | null = null;

  /**
   * Asks the trigger at the moment the scene's rules are asked, before any of their actions: so an event a rule
   * answers by changing the world (the coin touched is destroyed, the enemy tapped dies) is seen by the step too,
   * exactly as by a rule. `pass` is the pass that will read it (met).
   */
  observe(step: TriggerStep, pass: number): void {
    if (!this.rule || pass < this.listenFrom) return;
    this.seen = { pass, contexts: this.host.triggerFired(this.rule, step) };
  }

  /** Whether the wait is over now: the trigger happened (and the condition holds), or the condition holds alone. */
  met(step: TriggerStep, pass: number, context: Context): boolean {
    if (this.rule) {
      if (pass < this.listenFrom) return false;
      // Asked every moment it waits, like a rule: triggers that see a change (became true, started touching) need it.
      // Asked once a moment: with the rules (observe) when it was listening then, here otherwise.
      const fired = this.seen?.pass === pass ? this.seen.contexts : this.host.triggerFired(this.rule, step);
      this.seen = null;
      for (const c of fired) {
        const merged = { ...context, ...c };
        if (!this.condition || this.host.holdsCondition(this.condition, merged)) {
          this.context = c;
          return true;
        }
      }
      return false;
    }
    if (this.condition) return this.host.holdsCondition(this.condition, context);
    return this.wakeAt !== null && this.host.time >= this.wakeAt - 1e-9;
  }

  timedOut(): boolean {
    return this.deadline !== null && this.host.time >= this.deadline - 1e-9;
  }

  /** Lets go of what the trigger remembered (its clock, what it saw touching). */
  close(): void {
    this.host.forgetRule(this.id);
  }
}

/** One running sequence. A sequence has at most one run at a time. */
interface Run {
  sequence: Sequence;
  /** The step it is at; `entered` once that step began. */
  step: number;
  entered: boolean;
  /** When the previous step was due (a wait's wake time, or the moment it ended): the next wait counts from here. */
  anchor: number;
  /** When the current step began, for its timeout and the lab. */
  stepStarted: number;
  waiter: Waiter | null;
  waitKind: WaitKind;
  /** The objects of the rule (or event) that started it, extended by the events it waited for. */
  context: Context;
  /** Sequences it started with `together`, owned: stopped when it stops. */
  children: string[];
  parent: string | null;
  depth: number;
  /** Starts of this sequence so far in the scene (the first is 1), for the lab. */
  number: number;
  /** The pass in which it was started: a run started during a pass first moves in the next one. */
  bornIn: number;
  startedAt: number;
}

/** A sequence that ended, for the trigger `sequenceDone` and the lab. */
export interface SequenceEnded {
  id: string;
  how: SequenceEnd;
  at: number;
  step: number;
  reason: string;
}

/** What the lab shows of one run (C6). */
export interface SequenceReading {
  id: string;
  status: 'running' | 'waiting';
  step: number;
  stepName: string | null;
  steps: number;
  waitingFor: WaitKind;
  /** Seconds the current step has waited, and seconds until its timeout (null: none). */
  waited: number;
  timeoutIn: number | null;
  /** Seconds left of a `wait`. */
  wakeIn: number | null;
  parent: string | null;
  children: string[];
  number: number;
}

export class SequenceDirector {
  private readonly runs = new Map<string, Run>();
  private sequences: Sequence[] = [];
  /** Ended during this moment (read by triggers next moment), and ended in the moment before (what they read now). */
  private endedNow: SequenceEnded[] = [];
  endedLast: SequenceEnded[] = [];
  readonly history: SequenceEnded[] = [];
  private pass = 0;
  private passing = false;
  private readonly starts = new Map<string, number>();
  /** Counters for the lab and the resource checks: what was made and let go. */
  readonly stats = { started: 0, ended: 0, immediateCapped: 0, refused: 0, stepsTaken: 0 };
  /** Problems met while running (a start of a sequence that is not there, too deep), for the lab. */
  readonly notes: string[] = [];

  constructor(private readonly host: SequenceHost) {}

  /** The scene starts: every run of the scene before is let go (its timers, subscriptions and held input), not run on. */
  reset(sequences: Sequence[] | undefined, reason = 'the scene ended'): void {
    for (const id of [...this.runs.keys()]) this.stop(id, 'stopped', reason);
    this.sequences = Array.isArray(sequences) ? sequences : [];
    this.endedNow = [];
    this.endedLast = [];
    this.starts.clear();
    this.notes.length = 0;
    for (const s of this.sequences) if (s.autoStart) this.start(s.id, {}, null);
  }

  /** The start of a moment: what ended in the moment before is what `sequenceDone` sees now. */
  beginStep(): void {
    this.endedLast = this.endedNow;
    this.endedNow = [];
  }

  get running(): number {
    return this.runs.size;
  }

  isRunning(id: string): boolean {
    return this.runs.has(id);
  }

  /** Starts a sequence (the action `sequence`, `autoStart`, a `together` step). Returns whether it is running now. */
  start(id: string, context: Context, parent: string | null): boolean {
    const sequence = this.sequences.find((s) => s.id === id);
    if (!sequence) return this.note(`no sequence "${id}" in this scene`);
    const depth = parent ? (this.runs.get(parent)?.depth ?? 0) + 1 : 0;
    if (depth >= SEQUENCE_LIMITS.depth) return this.note(`"${id}" was not started: sequences started inside each other more than ${SEQUENCE_LIMITS.depth} deep`);
    const running = this.runs.get(id);
    if (running) {
      if (parent && running.parent === null) {
        // Already running on its own: the group waits for it and now owns it.
        running.parent = parent;
        running.depth = depth;
        return true;
      }
      if ((sequence.again ?? 'ignore') === 'ignore') return true;
      this.stop(id, 'stopped', 'started again (again: "restart")');
    }
    const number = (this.starts.get(id) ?? 0) + 1;
    this.starts.set(id, number);
    this.runs.set(id, {
      sequence, step: 0, entered: false, anchor: this.host.time, stepStarted: this.host.time, waiter: null, waitKind: null,
      context: { ...context }, children: [], parent, depth, number, bornIn: this.passing ? this.pass : -1, startedAt: this.host.time,
    });
    this.stats.started++;
    if (sequence.block?.length) this.host.setGate(`sequence:${id}`, sequence.block);
    return true;
  }

  /** Stops a run and everything it owns: its children, its trigger's memory, its held input. */
  stop(id: string, how: SequenceEnd, reason: string): void {
    const run = this.runs.get(id);
    if (!run) return;
    this.runs.delete(id);
    run.waiter?.close();
    run.waiter = null;
    for (const child of run.children) this.stop(child, 'stopped', `its group "${id}" ended`);
    this.host.releaseGate(`sequence:${id}`);
    const ended: SequenceEnded = { id, how, at: this.host.time, step: run.step, reason };
    this.endedNow.push(ended);
    this.history.push(ended);
    if (this.history.length > SEQUENCE_LIMITS.history) this.history.shift();
    this.stats.ended++;
  }

  /** Asks the waiting steps' triggers with the scene's rules, before their actions change the world (Waiter.observe). */
  observe(trigger: TriggerStep): void {
    if (this.runs.size === 0 || this.host.paused) return;
    for (const run of this.runs.values()) run.waiter?.observe(trigger, this.pass + 1);
  }

  /** Moves every run on as far as it can this moment. Called once per game step, after the rules. */
  step(trigger: TriggerStep): void {
    if (this.runs.size === 0) return;
    this.pass++;
    this.passing = true;
    try {
      // In the order the scene lists them, so two runs ready in the same moment always act in the same order.
      for (const sequence of this.sequences) {
        const run = this.runs.get(sequence.id);
        if (!run || run.bornIn === this.pass) continue;
        this.advance(run, trigger);
        if (this.host.leaving()) return;
      }
    } finally {
      this.passing = false;
    }
  }

  private advance(run: Run, trigger: TriggerStep): void {
    const id = run.sequence.id;
    const steps = run.sequence.steps;
    for (let taken = 0; ; taken++) {
      // Still this run? (A step may have stopped or restarted it.) Has the scene been asked to change, or the game paused?
      if (this.runs.get(id) !== run || this.host.leaving() || this.host.paused) return;
      if (run.step >= steps.length) return this.stop(id, 'finished', 'all its steps were done');
      if (taken >= SEQUENCE_LIMITS.immediate) {
        // A long run of immediate steps carries on next moment instead of holding up the game (bounded work per moment).
        this.stats.immediateCapped++;
        return;
      }
      const step = steps[run.step];
      if (!run.entered) this.enter(run, step);
      if (this.runs.get(id) !== run) return;
      const outcome = this.check(run, step, trigger);
      if (outcome === 'wait') return;
      if (outcome === 'timeout' && step.ifTimeout === 'stop') return this.stop(id, 'timedOut', `step ${run.step + 1} waited ${this.fmt(this.host.time - run.stepStarted)} s, its timeout`);
      this.leave(run, step, outcome);
    }
  }

  private enter(run: Run, step: SequenceStep): void {
    run.entered = true;
    run.stepStarted = this.host.time;
    run.waitKind = null;
    this.stats.stepsTaken++;
    const ctx = run.context;
    if (step.do) {
      this.host.doActions(step.do, ctx);
      return;
    }
    const waiter = new Waiter(this.host, `seq:${run.sequence.id}:${run.step}`, step.when, step.condition, this.pass);
    run.waiter = waiter;
    if (step.timeout !== undefined) waiter.deadline = this.host.time + Math.max(0, this.host.amount(step.timeout, ctx));
    if (step.when) run.waitKind = 'event';
    else if (step.condition) run.waitKind = 'condition';
    else if (step.together) {
      run.waitKind = 'together';
      run.children = [];
      for (const child of step.together.slice(0, SEQUENCE_LIMITS.together)) {
        if (child === run.sequence.id) {
          this.note(`"${child}" cannot run together with itself`);
          continue;
        }
        if (this.start(child, ctx, run.sequence.id)) run.children.push(child);
      }
    } else if (step.wait !== undefined) {
      run.waitKind = 'timer';
      // Anchored to when the last step was due, so waits in a row add up exactly, whatever the frame rate.
      waiter.wakeAt = Math.max(run.anchor, this.host.time - 1 / 60) + Math.max(0, this.host.amount(step.wait, ctx));
    }
  }

  private check(run: Run, step: SequenceStep, trigger: TriggerStep): 'done' | 'wait' | 'timeout' {
    if (step.do) return 'done';
    const waiter = run.waiter;
    if (!waiter) return 'done';
    if (step.together) {
      if (run.children.every((c) => this.runs.get(c)?.parent !== run.sequence.id)) return 'done';
    } else if (step.when || step.condition || step.wait !== undefined) {
      if (waiter.met(trigger, this.pass, run.context)) {
        if (waiter.context) run.context = { ...run.context, ...waiter.context };
        return 'done';
      }
    } else return 'done';
    return waiter.timedOut() ? 'timeout' : 'wait';
  }

  private leave(run: Run, step: SequenceStep, outcome: 'done' | 'timeout'): void {
    const waiter = run.waiter;
    // The next wait counts from when this one was due (a wait), or from now.
    run.anchor = step.wait !== undefined && waiter?.wakeAt !== null && waiter?.wakeAt !== undefined && outcome === 'done' ? waiter.wakeAt : this.host.time;
    waiter?.close();
    run.waiter = null;
    if (step.together) {
      // A group that gave up stops what it still owns.
      for (const child of run.children) if (this.runs.get(child)?.parent === run.sequence.id) this.stop(child, 'stopped', `its group "${run.sequence.id}" gave up waiting`);
      run.children = [];
    }
    run.step++;
    run.entered = false;
    run.waitKind = null;
  }

  private note(text: string): false {
    this.stats.refused++;
    this.notes.push(text);
    if (this.notes.length > 8) this.notes.shift();
    return false;
  }

  private fmt(n: number): string {
    return n.toFixed(2);
  }

  /** What the lab shows (C6): each run's step, what it waits for and for how long, and what ended lately. */
  read(): SequenceReading[] {
    const now = this.host.time;
    return [...this.runs.values()].map((run) => {
      const step = run.sequence.steps[run.step];
      const w = run.waiter;
      return {
        id: run.sequence.id,
        status: run.waitKind ? 'waiting' : 'running',
        step: run.step + 1,
        stepName: step?.name ?? null,
        steps: run.sequence.steps.length,
        waitingFor: run.waitKind,
        waited: +(now - run.stepStarted).toFixed(3),
        timeoutIn: w?.deadline !== null && w?.deadline !== undefined ? +(w.deadline - now).toFixed(3) : null,
        wakeIn: w?.wakeAt !== null && w?.wakeAt !== undefined ? +(w.wakeAt - now).toFixed(3) : null,
        parent: run.parent,
        children: [...run.children],
        number: run.number,
      };
    });
  }
}
