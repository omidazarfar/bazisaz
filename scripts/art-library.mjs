// The art library (art-library/): CC0 picture and sound packs an agent can build a game from. Lists the packs, tells
// one pack's folders, finds files by words, and draws a labelled sheet of pictures to look at. Guide:
// docs/agents/art-library.md (read_guide art-library). CLI: node scripts/game.mjs art-library …; MCP: find_art.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import { root } from './lib.mjs';

export const LIBRARY = resolve(root, 'art-library');
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));

export function catalogue() {
  return read(join(LIBRARY, 'catalogue.json')).packs;
}

export function pack(id) {
  const p = catalogue().find((x) => x.id === id);
  if (!p) return null;
  const index = read(join(LIBRARY, id, 'index.json'));
  return { ...p, folder: `art-library/${id}`, preview: `art-library/${id}/preview.png`, index };
}

const words = (text) => String(text ?? '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** One line per pack, or only the packs whose view, style, contents or genres hold every word. */
export function listPacks({ view, words: want } = {}) {
  const w = words(want);
  return catalogue().filter((p) => (!view || p.view === view || (view !== 'mixed' && p.view === 'mixed')) &&
    w.every((x) => words([p.id, p.name, p.view, p.style, p.contents, p.genres].join(' ')).some((y) => y.startsWith(x))));
}

/** A pack's folders: how many pictures and sounds each holds, and the usual size of its pictures. */
export function folders(p) {
  const out = new Map();
  const at = (path) => { const parts = path.split('/'); return parts.length > 2 ? parts.slice(0, 2).join('/') : parts.length > 1 ? parts[0] : '.'; };
  for (const im of p.index.images) {
    const f = out.get(at(im.path)) ?? { folder: at(im.path), pictures: 0, sounds: 0, sizes: [], strips: 0 };
    f.pictures++; f.sizes.push(`${im.w}x${im.h}`); if (im.frames) f.strips++;
    out.set(f.folder, f);
  }
  for (const s of p.index.sounds) {
    const f = out.get(at(s.path)) ?? { folder: at(s.path), pictures: 0, sounds: 0, sizes: [], strips: 0 };
    f.sounds++; out.set(f.folder, f);
  }
  return [...out.values()].map(({ sizes, ...f }) => {
    const count = new Map(); for (const s of sizes) count.set(s, (count.get(s) ?? 0) + 1);
    return { ...f, usual: [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([s]) => s).join(', ') };
  }).sort((a, b) => a.folder.localeCompare(b.folder));
}

/** Files whose path holds every word (a word may be the start of a name part: "slim" finds "Slime"); no words: every file (of `pack`, `kind`). */
export function findArt(want, { pack: only, view, kind, limit = 40 } = {}) {
  const w = words(want);
  const hits = [];
  for (const p of catalogue()) {
    if (only && p.id !== only) continue;
    if (view && p.view !== view && p.view !== 'mixed') continue;
    const index = read(join(LIBRARY, p.id, 'index.json'));
    const files = [...(kind === 'sound' ? [] : index.images.map((x) => ({ ...x, kind: 'picture' }))), ...(kind === 'picture' ? [] : index.sounds.map((x) => ({ ...x, kind: 'sound' })))];
    for (const f of files) {
      const parts = words(f.path);
      if (w.every((x) => parts.some((y) => y.startsWith(x)))) hits.push({ pack: p.id, ...f, file: `art-library/${p.id}/${f.path}` });
    }
  }
  return { total: hits.length, files: hits.slice(0, limit) };
}

export function describeFile(f) {
  if (f.kind === 'sound') return `${f.file}  (sound, ${f.seconds} s)`;
  return `${f.file}  (${f.w} x ${f.h}${f.frames ? `, ${f.frames} frames${f.cols ? ` in rows of ${f.cols}` : ' side by side'}, ${f.ms} ms each` : ''})`;
}

export function packText(p) {
  const lines = [
    `${p.name} (${p.id}) by ${p.by}. Licence ${p.licence}. View: ${p.view}. Style: ${p.style}. Scale: ${p.scale}.`,
    `Has: ${p.contents}.`, `For: ${p.genres}.`, `Interface pieces: ${p.ui}. Sounds: ${p.sounds}.`, ...(p.notes ? [p.notes] : []),
    `Files: ${p.folder}/ (${p.counts.images} pictures, ${p.counts.sounds} sounds, ${p.counts.mb} MB). Look first: ${p.preview}. From: ${p.source} (author's page ${p.page}).`,
    'Folders:',
    ...folders(p).map((f) => `  ${f.folder}/  ${f.pictures ? `${f.pictures} pictures (usually ${f.usual})${f.strips ? `, ${f.strips} strips` : ''}` : ''}${f.pictures && f.sounds ? ', ' : ''}${f.sounds ? `${f.sounds} sounds` : ''}`),
  ];
  return lines.join('\n');
}

export function listText(packs) {
  return packs.map((p) => `${p.id.padEnd(27)} ${p.view.padEnd(12)} ${p.style}; ${p.counts.images} pictures, ${p.counts.sounds} sounds. For: ${p.genres}.`).join('\n');
}

/** The picture files of a folder of the library (or the given files), for a sheet. */
export function sheetFiles(target, { from = 0, max = 48 } = {}) {
  const path = resolve(root, target);
  const within = relative(LIBRARY, path);
  if (within.startsWith('..')) throw new Error(`${target} is not in art-library/.`);
  if (!existsSync(path)) throw new Error(`No ${target}. Pack folders: art-library/<pack>/…; list them with "art-library".`);
  const all = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (extname(name).toLowerCase() === '.png') all.push(full);
    }
  };
  if (statSync(path).isDirectory()) walk(path); else all.push(path);
  const packId = within.split(sep)[0];
  const index = existsSync(join(LIBRARY, packId, 'index.json')) ? read(join(LIBRARY, packId, 'index.json')) : { images: [] };
  const byPath = new Map(index.images.map((x) => [x.path, x]));
  return { total: all.length, files: all.slice(from, from + max).map((full) => ({ full, path: relative(root, full).split(sep).join('/'), info: byPath.get(relative(join(LIBRARY, packId), full).split(sep).join('/')) })) };
}

/** A labelled sheet of pictures (each scaled to fit a cell, pixels kept sharp, on a checker for transparency). */
export async function drawSheet(browser, files, out, { title = '' } = {}) {
  const cells = files.map((f) => {
    const data = readFileSync(f.full).toString('base64');
    const info = f.info ? `${f.info.w}×${f.info.h}${f.info.frames ? ` · ${f.info.frames}f` : ''}` : '';
    const name = f.path.split('/').slice(-2).join('/');
    return `<figure><div class="pic"><img src="data:image/png;base64,${data}"></div><figcaption>${name.replace(/&/g, '&amp;').replace(/</g, '&lt;')}<br><b>${info}</b></figcaption></figure>`;
  }).join('');
  const html = `<!DOCTYPE html><html><head><style>
    body{margin:0;padding:12px;background:#1d2128;color:#e8e8e8;font:12px/1.25 system-ui,sans-serif;width:1176px}
    h1{font-size:15px;margin:0 0 10px}
    .grid{display:grid;grid-template-columns:repeat(6,184px);gap:8px}
    figure{margin:0;background:#2a2f38;border-radius:6px;padding:6px}
    .pic{height:150px;display:flex;align-items:center;justify-content:center;background:repeating-conic-gradient(#3a404b 0 25%,#323741 0 50%) 0 0/16px 16px;border-radius:4px}
    img{max-width:172px;max-height:146px;image-rendering:pixelated;object-fit:contain}
    figcaption{margin-top:4px;word-break:break-all;color:#cfd3da}b{color:#ffd36b;font-weight:600}
  </style></head><body><h1>${title.replace(/</g, '&lt;')}</h1><div class="grid">${cells}</div></body></html>`;
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  try {
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
    // Small pictures are drawn bigger (up to 8×) so 16 px pixel art can be read; big ones shrink to the cell.
    await page.evaluate(() => { for (const i of document.images) { const k = Math.min(8, Math.max(1, Math.floor(Math.min(172 / i.naturalWidth, 146 / i.naturalHeight)))); i.style.width = `${i.naturalWidth * k}px`; } });
    await page.screenshot({ path: out, fullPage: true });
  } finally {
    await page.close();
  }
}
