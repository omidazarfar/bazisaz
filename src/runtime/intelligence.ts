// Bounded diagnostics: observations explain mechanics; they do not measure fun.
export type RuleStage =
  | "evaluated"
  | "matched"
  | "conditionPassed"
  | "conditionFailed"
  | "actionsExecuted"
  | "otherwiseExecuted"
  | "subEvaluated"
  | "skipped"
  | "blocked";
export interface RuleEvidence {
  rule: string;
  evaluated: number;
  matched: number;
  conditionPassed: number;
  conditionFailed: number;
  actionsExecuted: number;
  otherwiseExecuted: number;
  subEvaluated: number;
  skipped: number;
  blocked: number;
  last: string;
  time: number;
}
export class RuleIntelligence {
  private rows = new Map<string, RuleEvidence>();
  overflow = 0;
  record(
    rule: string,
    stage: RuleStage,
    time: number,
    reason: string = stage,
  ): void {
    let row = this.rows.get(rule);
    if (!row) {
      if (this.rows.size >= 256) {
        this.overflow++;
        return;
      }
      row = {
        rule,
        evaluated: 0,
        matched: 0,
        conditionPassed: 0,
        conditionFailed: 0,
        actionsExecuted: 0,
        otherwiseExecuted: 0,
        subEvaluated: 0,
        skipped: 0,
        blocked: 0,
        last: reason,
        time,
      };
      this.rows.set(rule, row);
    }
    row[stage]++;
    row.last = reason;
    row.time = time;
  }
  read(
    limit = 16,
    ids?: string[],
  ): {
    rules: RuleEvidence[];
    tracked: number;
    truncated: boolean;
    overflow: number;
  } {
    const rows = [...this.rows.values()]
      .filter((r) => !ids || ids.includes(r.rule))
      .sort((a, b) => b.time - a.time || a.rule.localeCompare(b.rule));
    return {
      rules: rows.slice(0, limit).map((r) => ({ ...r })),
      tracked: rows.length,
      truncated: rows.length > limit,
      overflow: this.overflow,
    };
  }
  clear(): void {
    this.rows.clear();
    this.overflow = 0;
  }
}
export class GameplayIntelligence {
  readonly totals = {
    damageAttempts: 0,
    confirmedDamage: 0,
    playerDamageEvents: 0,
    playerDamage: 0,
    idleSeconds: 0,
    sampledSeconds: 0,
  };
  readonly recent: Record<string, string | number | boolean | null>[] = [];
  density = { radius: 160, enemies: 0, peak: 0, time: 0, truncated: false };
  private nextDensity = 0;
  note(row: Record<string, string | number | boolean | null>): void {
    this.recent.push(row);
    if (this.recent.length > 32) this.recent.shift();
  }
  sample(
    time: number,
    dt: number,
    idle: boolean,
    density?: { count: number; truncated: boolean },
  ): void {
    this.totals.sampledSeconds += dt;
    if (idle) this.totals.idleSeconds += dt;
    if (density) {
      this.density = {
        radius: 160,
        enemies: density.count,
        peak: Math.max(this.density.peak, density.count),
        time,
        truncated: density.truncated,
      };
      this.nextDensity = time + 0.125;
    }
  }
  needsDensity(time: number): boolean {
    return time >= this.nextDensity;
  }
  clear(): void {
    this.recent.length = 0;
    for (const k of Object.keys(this.totals) as (keyof typeof this.totals)[])
      this.totals[k] = 0;
    this.nextDensity = 0;
    this.density = {
      radius: 160,
      enemies: 0,
      peak: 0,
      time: 0,
      truncated: false,
    };
  }
}
