// Bounded non-TTY orchestration of the SAME official Lab, with data-only assertions.
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
export const OBSERVE_FIELDS = [
  "mode",
  "entityIds",
  "instances",
  "tags",
  "variables",
  "fields",
  "diagnostics",
  "ruleIds",
  "limit",
];
export const OP_FIELDS = {
  quality: ["mode", "targets", "includeExploration", "includeReplay", "includeSignals", "includeDesign", "includeStatic", "includePixels", "includeAttribution", "comparisonField", "comparison"],
  qualityCompare: ["before", "after", "mode"],
  qualityInspect: ["reviewId", "findingId"],
  advance: ["frames", "seconds", "inputs"],
  observe: OBSERVE_FIELDS,
  control: ["paused", "step"],
  restart: [],
  recording: [],
  close: [],
  cancel: [],
};
const ASSERT_OPS = ["eq", "ne", "lt", "lte", "gt", "gte", "exists", "includes"];
const pathParts = (path) => {
  if (
    typeof path !== "string" ||
    path.length > 240 ||
    !path ||
    path
      .split(".")
      .some((p) => !p || ["__proto__", "prototype", "constructor"].includes(p))
  )
    throw new Error(
      "assert.path must be a short dot path into the last observation.",
    );
  return path.split(".");
};
export function validateScript(script) {
  if (
    !script ||
    typeof script !== "object" ||
    script.version !== 1 ||
    !Array.isArray(script.steps) ||
    script.steps.length > 256 ||
    Object.keys(script).some((k) => !["version", "steps"].includes(k))
  )
    throw new Error(
      "Script must be {version:1,steps:[...]} with at most256 operations.",
    );
  if (Buffer.byteLength(JSON.stringify(script)) > 256 * 1024)
    throw new Error("Script exceeds256KiB.");
  for (const [i, step] of script.steps.entries()) {
    if (!step || typeof step !== "object" || Array.isArray(step))
      throw new Error(`steps.${i} must be an operation object.`);
    const { operation, ...args } = step;
    if (operation === "assert") {
      if (
        Object.keys(args).some((k) => !["path", "op", "value"].includes(k)) ||
        !ASSERT_OPS.includes(args.op)
      )
        throw new Error(
          `steps.${i}: assert needs path,op (${ASSERT_OPS}),value.`,
        );
      pathParts(args.path);
    } else if (
      !Object.hasOwn(OP_FIELDS, operation) ||
      Object.keys(args).some((k) => !OP_FIELDS[operation].includes(k))
    )
      throw new Error(`steps.${i}: unknown operation or argument.`);
    if (
      ["close", "cancel"].includes(operation) &&
      i !== script.steps.length - 1
    )
      throw new Error("close/cancel must be the last script step.");
  }
  return script;
}
export function evaluateAssertion(observation, { path, op, value }) {
  // A key may itself hold dots (a value named "lvl.19"): at each level the longest key that exists is taken, so
  // "variables.lvl.19" reads variables["lvl.19"].
  let actual = observation;
  const parts = pathParts(path);
  for (let i = 0; i < parts.length; ) {
    let next = -1;
    if (actual && typeof actual === "object")
      for (let j = parts.length; j > i; j--)
        if (Object.hasOwn(actual, parts.slice(i, j).join("."))) {
          next = j;
          break;
        }
    if (next < 0) {
      actual = undefined;
      break;
    }
    actual = actual[parts.slice(i, next).join(".")];
    i = next;
  }
  const pass =
    op === "exists"
      ? actual !== undefined && actual !== null
      : op === "eq"
        ? JSON.stringify(actual) === JSON.stringify(value)
        : op === "ne"
          ? JSON.stringify(actual) !== JSON.stringify(value)
          : op === "includes"
            ? (typeof actual === "string" || Array.isArray(actual)) &&
              actual.includes(value)
            : typeof actual === "number" &&
              typeof value === "number" &&
              ({
                lt: () => actual < value,
                lte: () => actual <= value,
                gt: () => actual > value,
                gte: () => actual >= value,
              }[op]?.() ??
                false);
  return { path, op, expected: value, actual: actual ?? null, pass };
}
export async function runPlaytestScript(
  engine,
  project,
  script,
  { directory, options = {} } = {},
) {
  validateScript(script);
  const out = directory ? resolve(directory) : null;
  if (out) mkdirSync(out, { recursive: true });
  const results = [],
    artifacts = [],
    assertions = [];
  let session, lastObservation, record, error;
  const save = (name, data) => {
    if (!out) return null;
    const path = resolve(out, name);
    writeFileSync(path, data);
    artifacts.push(path);
    return path;
  };
  try {
    const start = await engine.startPlaytest(project, options);
    session = start.session;
    results.push({ operation: "open", result: start });
    for (const [index, step] of script.steps.entries()) {
      const { operation, ...args } = step;
      if (operation === "assert") {
        const assertion = evaluateAssertion(lastObservation, args);
        assertions.push({ ...assertion, step: index });
        results.push({ operation, step: index, result: assertion });
        if (!assertion.pass)
          throw new Error(
            `Assertion failed at steps.${index}: ${args.path} ${args.op}.`,
          );
        continue;
      }
      if (["close", "cancel"].includes(operation))
        lastObservation = (
          await engine.playtest("observe", {
            session,
            mode: "summary",
            diagnostics: [],
          })
        ).observation;
      let result = await engine.playtest(operation, { session, ...args });
      if (operation === "observe") {
        lastObservation = result.observation;
        if (result.png)
          save(
            `run-${lastObservation.run}-frame-${lastObservation.frame}-observation-${lastObservation.observation}.png`,
            result.png,
          );
        result = lastObservation;
      }
      if (operation === "qualityCompare" || operation === "qualityInspect") lastObservation = result;
      if (operation === "quality") {
        if (result.png) { const review=result.review; save(`run-${review.source.run}-frame-${review.source.frame}-quality.png`, result.png); result=review; }
        lastObservation = result;
      }
      results.push({
        step: index,
        operation,
        result:
          operation === "recording"
            ? { frame: result.frame, run: result.run }
            : ["close", "cancel"].includes(operation)
              ? { ...result, recording: undefined }
              : result,
      });
    }
  } catch (e) {
    error = String(e.message ?? e);
  } finally {
    if (session) {
      await engine.playtest("cancel", { session }).catch(() => {});
      record = await engine
        .playtest("recording", { session })
        .catch(() => null);
      if (record) save("recording.json", JSON.stringify(record, null, 2));
    }
  }
  const result = {
    version: 1,
    ok: !error,
    error: error ?? null,
    session,
    framesAdvanced: record?.inputs
      ? record.runs.reduce((n, r) => n + (r.lastFrame ?? 0), 0)
      : 0,
    inputsDispatched: record?.inputs.filter((e) => e.dispatched).length ?? 0,
    assertions,
    operations: results,
    finalState: lastObservation ?? null,
    finalRun: record?.run,
    finalFrame: record?.frame,
    artifacts,
  };
  save("result.json", JSON.stringify(result, null, 2));
  return result;
}
