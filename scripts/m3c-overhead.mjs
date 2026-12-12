// M3.C: what recording and replay cost. Paired runs of the same seeded fixture on the manual clock (no rendering):
// plain stepping vs. stepping plus the recorder's checkpoint work (state + hash every 60 frames, a kept state every
// 600), and the cost of one state hash. Headless Chromium on this machine; says nothing about a phone's frame rate.
// usage: node scripts/m3c-overhead.mjs [out.json]
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, openPage, root } from './browser.mjs';
import { encounterFixture } from './m3c-fixtures.mjs';

const FRAMES = 3600, PAIRS = 5;
const browser = await launch();
const url = pathToFileURL(resolve(root, 'dist/index.html')).href;
const run = async (withRecording) => {
  const ctx = await browser.createBrowserContext();
  const { page } = await openPage(ctx, url, { project: encounterFixture(), viewport: { width: 390, height: 844, deviceScaleFactor: 1 }, fill: true, manual: true, freshStorage: true, watermark: false, playOptions: { seed: 1234, deterministic: true } });
  await page.waitForFunction(() => window.__game);
  const out = await page.evaluate(({ FRAMES, withRecording }) => {
    const g = window.__game, api = window.__bazisazReplay;
    let hashMs = 0, stateBytes = 0, kept = 0, hashes = 0;
    const t0 = performance.now();
    for (let f = 1; f <= FRAMES; f++) {
      // A steady stream of taps keeps the encounter busy, as play would (same in both arms).
      if (f % 30 === 0) api.dispatch(g, { frame: f, type: 'tap', x: 100 + (f % 500), y: 400 + (f % 700) }, new Map(), new Set());
      g.stepManualFrame(1 / 60);
      if (withRecording && f % 60 === 0) {
        const h0 = performance.now();
        const state = g.gameplayState();
        api.stateHash(state);
        hashes++;
        if (f % 600 === 0) { stateBytes += JSON.stringify(api.boundedState(state)).length; kept++; }
        hashMs += performance.now() - h0;
      }
    }
    const total = performance.now() - t0;
    const s = g.gameplayState();
    const h1 = performance.now();
    for (let i = 0; i < 50; i++) api.stateHash(g.gameplayState());
    const perHash = (performance.now() - h1) / 50;
    return { total, hashMs, hashes, kept, stateBytes, perHash, objects: s.objects.length, stateJson: JSON.stringify(s).length };
  }, { FRAMES, withRecording });
  await ctx.close();
  return out;
};
const pairs = [];
for (let i = 0; i < PAIRS; i++) {
  // Alternate the order so warm-up does not favour one arm.
  const [a, b] = i % 2 ? [await run(true), await run(false)] : [await run(false), await run(true)].reverse();
  pairs.push({ recording: a, plain: b });
}
const med = (xs) => xs.slice().sort((x, y) => x - y)[Math.floor(xs.length / 2)];
const result = {
  machine: 'headless Chromium, this container (not a phone)',
  frames: FRAMES, pairs: PAIRS,
  plainMsPerFrame: med(pairs.map((p) => p.plain.total / FRAMES)),
  recordingMsPerFrame: med(pairs.map((p) => p.recording.total / FRAMES)),
  checkpointMsPerCheckpoint: med(pairs.map((p) => p.recording.hashMs / p.recording.hashes)),
  checkpointMsAmortisedPerFrame: med(pairs.map((p) => p.recording.hashMs / FRAMES)),
  stateHashMs: med(pairs.map((p) => p.recording.perHash)),
  objectsAtEnd: pairs[0].recording.objects,
  stateJsonBytes: pairs[0].recording.stateJson,
  keptStateBytesPerKeyframe: Math.round(pairs[0].recording.stateBytes / Math.max(1, pairs[0].recording.kept)),
  raw: pairs,
};
console.log(JSON.stringify({ ...result, raw: undefined }, null, 1));
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(result, null, 2));
await browser.close();
