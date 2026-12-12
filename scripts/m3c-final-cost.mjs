// M3.C-Final: the cost of the new checks, measured in Node (validation, assertion evaluation, UTF-8 accounting).
// The recorder's in-page costs are measured by scripts/m3c-final.smoke.mjs's runs, not here. Not a phone measurement.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { validateRecording, evaluateAssertions } from './recording.mjs';
const file = process.argv[2] ?? '../bazisaz-playtests/m3c-last-lamp-recording/evidence/last-lamp-demo.recording.json';
const text = readFileSync(file, 'utf8');
const time = (n, fn) => { fn(); const t = performance.now(); for (let i = 0; i < n; i++) fn(); return (performance.now() - t) / n; };
const rec = JSON.parse(text);
const big = { scene: 's', time: 1, rng: { state: 1, draws: 1 }, variables: [['oil', 3]], text: [], camera: [0, 0], objects: Array.from({ length: 400 }, (_, i) => [i + 1, i % 2 ? 'shade' : 'brute', i, i, 0, 0, 4, 4, 0, 3, 1, [['hp', 3]]]) };
const asserts = [{ path: 'count.shade', op: '==', value: 200 }, { path: 'object.brute.health', op: '>=', value: 1 }, { path: 'variables.oil', op: '>', value: 0 }];
const enc = new TextEncoder();
const input = { frame: 1234, type: 'pointerDown', pointerId: 1, x: 123.45, y: 678.9 };
const out = {
  file, bytes: Buffer.byteLength(text), frames: rec.end.frame, inputs: rec.inputs.length,
  validateTextMs: +time(20, () => validateRecording(text)).toFixed(3),
  validateParsedMs: +time(20, () => validateRecording(rec)).toFixed(3),
  evaluate3AssertionsOn400ObjectsMs: +time(2000, () => evaluateAssertions(big, asserts)).toFixed(4),
  utf8OneInputMicroseconds: +(time(100000, () => enc.encode(JSON.stringify(input)).length) * 1000).toFixed(3),
};
mkdirSync(resolve('test-results/m3c'), { recursive: true });
writeFileSync(resolve('docs/milestones/evidence/m3c/final/cost.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out));
