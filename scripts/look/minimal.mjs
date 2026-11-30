// Every library picture in the minimal style on one sheet: scripts/look/out/minimal-library.png (a category as
// the first argument: only it). Run from the engine folder.
import { createServer } from 'vite';
import { launch } from '../browser.mjs';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
const { SPRITES } = await server.ssrLoadModule('/src/editor/sprites.ts');
const { minimalOf } = await server.ssrLoadModule('/src/editor/minimal.ts');
await server.close();
const img = (s, body) => `<img title="${s.id}" src="data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.width} ${s.height}" width="${s.width}" height="${s.height}">${body}</svg>`).toString('base64')}" style="max-width:110px;max-height:110px">`;
const cells = SPRITES.filter((s) => process.argv[2] ? s.category === process.argv[2] : true).map((s) => { const m = minimalOf(s); return `<div style="display:inline-flex;flex-direction:column;align-items:center;margin:6px;width:120px;font:11px sans-serif;color:#fff">${img(m, m.body)}${s.id}</div>`; }).join('');
const b = await launch(); const p = await b.newPage(); await p.setViewport({ width: 1100, height: 800 });
await p.setContent(`<body style="margin:0;background:linear-gradient(#3a1f5a,#c9607a 60%,#ffb48a)">${cells}</body>`);
await new Promise((r) => setTimeout(r, 500));
await p.screenshot({ path: new URL('./out/minimal-library.png', import.meta.url).pathname, fullPage: true }); await b.close();
