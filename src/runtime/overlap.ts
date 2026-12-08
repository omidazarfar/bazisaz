import type { Entity } from "./Game";
export interface OverlapPair {
  firstInstance: number;
  secondInstance: number;
  next: number;
}
interface State {
  pairs: Map<string, OverlapPair>;
}
/** Rule keys and custom-owner keys are weak. Pair records contain numbers, never removed Entity references. */
export class OverlapTracker {
  private rules = new WeakMap<
    object,
    { scene: State; owners: WeakMap<Entity, State> }
  >();
  readonly stats = { enter: 0, stay: 0, exit: 0, overflow: 0 };
  readonly recent: {
    phase: string;
    firstInstance: number;
    secondInstance: number;
    reason: string;
  }[] = [];
  readonly maxPairs = 1024;
  state(rule: object, owner?: Entity): State {
    let r = this.rules.get(rule);
    if (!r) {
      r = { scene: { pairs: new Map() }, owners: new WeakMap() };
      this.rules.set(rule, r);
    }
    if (!owner) return r.scene;
    let s = r.owners.get(owner);
    if (!s) {
      s = { pairs: new Map() };
      r.owners.set(owner, s);
    }
    return s;
  }
  note(
    phase: "enter" | "stay" | "exit",
    pair: OverlapPair,
    reason = "contact",
  ): void {
    this.stats[phase]++;
    this.recent.push({
      phase,
      firstInstance: pair.firstInstance,
      secondInstance: pair.secondInstance,
      reason,
    });
    if (this.recent.length > 32) this.recent.shift();
  }
  forget(rule:object):void {this.rules.delete(rule);}
  clear(): void {
    this.rules = new WeakMap();
    this.recent.length = 0;
  }
}
