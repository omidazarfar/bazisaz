// M4.A-Final: every variant of every identity must be a different drawing, in every theme (a copy is a defect).
// Pure functions only (no browser): the presentation compiler is bundled and run in a bare VM context.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { resolve } from 'node:path';
import { build } from 'vite';
import { root } from './browser.mjs';
const built = await build({ configFile: false, logLevel: 'silent', root, build: { write: false, minify: false, lib: { entry: resolve(root, 'src/format/presentation/_dev-entry.ts'), formats: ['iife'], name: 'MDev', fileName: () => 'dev.js' } } });
const code = (Array.isArray(built) ? built[0] : built).output[0].code;
const ctx = { window: {}, console }; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(code, ctx);
const { compile, IDENTITIES, THEMES } = ctx.window.M ?? ctx.MDev ?? {};
assert(compile && IDENTITIES && THEMES, 'bundle exposes compile, IDENTITIES, THEMES');
const geometry = (art) => JSON.stringify(art.shapes.map((s) => [s.kind, s.x, s.y, s.width, s.height, s.points ?? null, s.cx ?? null, s.cy ?? null, s.rx ?? null, s.ry ?? null]));
let pairs = 0; const sameGeometry = [];
for (const th of THEMES) for (const d of IDENTITIES) {
  if (d.variants.length < 2) continue;
  const seen = new Map(), geo = new Map();
  for (const v of d.variants) {
    const c = compile({ identity: d.id, theme: th.id, variant: v });
    const key = JSON.stringify(c.art), g = geometry(c.art);
    assert(!seen.has(key), `${d.id}: variants "${seen.get(key)}" and "${v}" are the same drawing in theme ${th.id}. Fix: draw the variant differently or remove it from the variants list.`);
    seen.set(key, v); pairs++;
    if (th.id === 'candy-cartoon') { if (geo.has(g)) sameGeometry.push(`${d.id}: ${geo.get(g)} / ${v}`); geo.set(g, v); }
  }
}
console.log(`PASS  every variant of ${IDENTITIES.length} identities is a different drawing in ${THEMES.length} themes (${pairs} variants compared)`);
// A variant that differs only by colour is a palette swap, not a variant: same shapes in the same places.
assert.deepEqual(sameGeometry, [], `variants with identical geometry (palette swaps): ${sameGeometry.join('; ')}. Fix: redraw them or drop the variant.`);
console.log('PASS  no variant is only a colour change of another (geometry differs)');
