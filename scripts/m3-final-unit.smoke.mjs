// M3.A-Final review findings, mocked/arithmetic half (no media is decoded or rasterized here):
//  1. the shared original-art project budget (format/art.ts) at, just below and just over each limit, what it counts
//     and what it ignores, malformed declarations, replacement, and validateProject's actionable message;
//  2. readImage()'s post-decode check against a deterministic test-double decoder (NOT a browser exploit: the real
//     Chromium reproduction is in m3-final.smoke.mjs).
import assert from 'node:assert/strict';
import { blankGame } from './gametools.mjs';
import { loadEngine } from './catalogue/build.mjs';

const engine = await loadEngine();
const oldDocument = globalThis.document, oldBitmap = globalThis.createImageBitmap;
try {
  const { ART_LIMITS, originalArtUsage, artBudgetProblems } = await engine.load('/src/format/art.ts');
  const { validateProject } = engine.validate;
  // A synthetic original-art declaration: only what the budget reads (type, src length, proof method and declared size).
  const proof = (w, h, src = 'data:image/png;base64,AAAA') => ({ type: 'image', src, provenance: { method: 'vector-v1', author: 'Test', license: 'CC0-1.0', hash: '0'.repeat(64), art: { width: w, height: h, shapes: [] } } });
  const many = (n, make) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`a${i}`, make(i)]));
  const over = (assets) => artBudgetProblems(originalArtUsage(assets)).map((p) => p.message);

  // Count: 127 / 128 pass, 129 fails with observed and maximum.
  assert.deepEqual(over(many(127, () => proof(1, 1))), []);
  assert.deepEqual(over(many(ART_LIMITS.projectAssets, () => proof(1, 1))), []);
  assert.deepEqual(over(many(129, () => proof(1, 1))), ['Original-art asset count 129 exceeds the project maximum 128.']);
  // Pixels: 16 × 1024² is exactly 16,777,216; one pixel more fails; one less passes.
  const sixteen = many(16, () => proof(1024, 1024));
  assert.equal(originalArtUsage(sixteen).pixels, ART_LIMITS.projectPixels);
  assert.deepEqual(over(sixteen), []);
  assert.deepEqual(over({ ...many(15, () => proof(1024, 1024)), b: proof(1024, 1023) }), []);
  assert.deepEqual(over({ ...sixteen, extra: proof(1, 1) }), ['Original-art declared pixels 16777217 exceed the project maximum 16777216.']);
  // Embedded source characters: 16 × 1 MiB is exactly the budget (one shared string; nothing is allocated per asset).
  const mib = 'x'.repeat(1048576);
  const chars = many(16, () => proof(1, 1, mib));
  assert.equal(originalArtUsage(chars).chars, ART_LIMITS.projectBytes);
  assert.deepEqual(over(chars), []);
  assert.deepEqual(over({ ...chars, a0: proof(1, 1, mib.slice(1)) }), []);
  assert.deepEqual(over({ ...chars, extra: proof(1, 1, 'x') }), ['Original-art embedded source 16777217 characters exceeds the project maximum 16777216.']);
  // All three at once: three problems, each actionable.
  const all = artBudgetProblems({ assets: 200, pixels: 2 ** 25, chars: 2 ** 25 });
  assert.equal(all.length, 3);
  for (const p of all) { assert.equal(p.code, 'asset.project-limit'); assert.match(p.suggestion, /replace or remove unused vector-v1 assets/); assert.match(p.suggestion, /stock and imported images do not count/); }

  // Outside the budget: stock/library pictures, editor/atlas/tile imports, sounds and non-proof provenance.
  const unrelated = {
    ...many(300, (i) => ({ type: 'image', src: mib, sourceInfo: { method: i % 2 ? 'editor-import' : 'atlas-import', source: 'x', license: 'unknown' } })),
    stock: { type: 'image', src: mib }, sound: { type: 'sound', src: mib, provenance: { method: 'vector-v1', art: { width: 1024, height: 1024 } } },
    other: { type: 'image', src: mib, provenance: { method: 'raster-v9', art: { width: 1024, height: 1024 } } },
  };
  assert.deepEqual(originalArtUsage(unrelated), { assets: 0, pixels: 0, chars: 0 });
  assert.deepEqual(originalArtUsage({ ...unrelated, ...many(128, () => proof(1, 1)) }).assets, 128);

  // Malformed declarations never throw; the count still includes them, pixels are clamped per side, and per-proof
  // validation (artProblems) names what is wrong with each one.
  const malformed = { n: null, s: 'str', p: { type: 'image', src: 7, provenance: { method: 'vector-v1' } }, q: { type: 'image', src: 'ab', provenance: { method: 'vector-v1', art: { width: Infinity, height: NaN } } },
    r: { type: 'image', src: 'abc', provenance: { method: 'vector-v1', art: { width: -5, height: '9' } } }, t: { type: 'image', src: 'abcd', provenance: { method: 'vector-v1', art: { width: 1e12, height: 1e12 } } } };
  assert.deepEqual(originalArtUsage(malformed), { assets: 4, pixels: 1025 * 1025, chars: 9 });
  assert.deepEqual(originalArtUsage(null), { assets: 0, pixels: 0, chars: 0 });
  // Replacement: ids being replaced are skipped, so replacing in a full project stays within the budget.
  const full = many(128, () => proof(1, 1));
  assert.equal(originalArtUsage(full, new Set(['a0', 'a1'])).assets, 126);

  // validateProject (runtime, check, restricted check, MCP export and batch all call it): actionable text.
  const project = blankGame('Budget');
  project.assets = many(129, () => proof(1, 1));
  const said = validateProject(project, { strict: true }).filter((t) => /Original-art/.test(t));
  assert.deepEqual(said, ['assets: Original-art asset count 129 exceeds the project maximum 128. Fix: Reuse one original asset in several places, replace or remove unused vector-v1 assets, or author smaller art; stock and imported images do not count.']);
  project.assets = many(128, () => proof(1, 1));
  assert.equal(validateProject(project, { strict: true }).filter((t) => /Original-art/.test(t)).length, 0);
  console.log('M3A-Final unit 1: original-art budget below/at/over count, pixels and source; stock/imports/sounds excluded; malformed declarations; replacement skip; validateProject message passed (arithmetic only).');

  // ── 2. readImage() with a test-double decoder ──
  const { readImage } = await engine.load('/src/editor/images.ts');
  const { checkDecoded } = await engine.load('/src/editor/assetIntelligence.ts');
  const png = (w, h) => { const b = new Uint8Array(33), d = new DataView(b.buffer); b.set([137, 80, 78, 71, 13, 10, 26, 10]); d.setUint32(8, 13); b.set([73, 72, 68, 82], 12); d.setUint32(16, w); d.setUint32(20, h); return b; };
  const file = (bytes) => ({ size: bytes.length, type: 'image/png', name: 't.png', arrayBuffer: async () => bytes.buffer });
  const out = 'data:image/png;base64,' + Buffer.from(png(1, 1)).toString('base64');
  let created = 0, closed = 0, decoded = { width: 1, height: 1 }, decodeFails = false;
  globalThis.createImageBitmap = async () => { if (decodeFails) throw new Error('decoder failed'); created++; return { ...decoded, close() { closed++; } }; };
  globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => ({ drawImage() {} }), toDataURL: () => out }) };
  const attempt = async (header, dec) => { decoded = dec; created = closed = 0; try { await readImage(file(png(...header)), 512); return 'ok'; } catch (e) { return String(e.message); } finally { assert.equal(closed, created, 'every created bitmap is closed'); } };
  assert.equal(await attempt([64, 32], { width: 64, height: 32 }), 'ok');
  assert.equal(await attempt([64, 32], { width: 32, height: 64 }), 'ok', 'orientation may swap sides');
  assert.match(await attempt([16, 16], { width: 5000, height: 16 }), /Decoded image 5000x16 exceeds/);
  assert.match(await attempt([16, 16], { width: 2100, height: 2100 }), /4194304-pixel limit/);
  assert.match(await attempt([16, 16], { width: 32, height: 32 }), /Header says 16x16 but the decoder produced 32x32/);
  for (const [w, h] of [[0, 16], [NaN, 16], [Infinity, 16], [16, -1], [1.5, 16]]) assert.match(await attempt([16, 16], { width: w, height: h }), /expected finite positive whole sides/);
  assert.match(await attempt([8192, 8192], { width: 1, height: 1 }), /exceeds4096px/, 'oversized header is still refused before decoding');
  assert.equal(created, 0);
  decodeFails = true; created = closed = 0; await assert.rejects(readImage(file(png(4, 4)), 512), /decoder failed/); assert.equal(created, 0); assert.equal(closed, 0); decodeFails = false;
  assert.throws(() => checkDecoded(4097, 1), /exceeds/); assert.doesNotThrow(() => checkDecoded(4096, 1024));
  console.log('M3A-Final unit 2: readImage post-decode size, pixels, finiteness, header agreement (orientation swap allowed), pre-decode refusal, decoder failure and close on every path passed (test-double decoder, not a browser exploit).');
} finally { globalThis.document = oldDocument; globalThis.createImageBitmap = oldBitmap; await engine.close(); }
