// The art library (art-library/): every pack is there with a CC0 licence, its picture and an index that matches its
// files to the byte header; nothing but pictures, sounds and fonts; nothing too wide for a phone; the command and the
// MCP tool list, describe and find; a sheet is drawn. Run `npm run build` first (the sheet needs Chrome).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, openSync, readFileSync, readSync, closeSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, relative, resolve, sep } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { root } from './lib.mjs';
import { catalogue, findArt, listPacks, pack } from './art-library.mjs';

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`); if (!ok) failed++; };
const lib = resolve(root, 'art-library');
const pngSize = (file) => { const fd = openSync(file, 'r'); const b = Buffer.alloc(24); readSync(fd, b, 0, 24, 0); closeSync(fd); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const filesOf = (dir) => readdirSync(dir).flatMap((n) => statSync(join(dir, n)).isDirectory() ? filesOf(join(dir, n)) : [join(dir, n)]);

const packs = catalogue();
check('14 packs, every one CC0, with view, style, contents and where it came from', packs.length === 14 && packs.every((p) => p.licence === 'CC0' && p.view && p.style && p.contents && p.genres && /^https:\/\//.test(p.source) && p.counts?.images > 0));
const ids = new Set(packs.map((p) => p.id));
check('ninja-adventure (the base games\' pack) and at least four side-view packs', ids.has('ninja-adventure') && packs.filter((p) => p.view === 'side').length >= 4);

let total = 0, bad = [];
for (const p of packs) {
  const dir = join(lib, p.id);
  const licence = existsSync(join(dir, 'LICENSE.txt')) ? readFileSync(join(dir, 'LICENSE.txt'), 'utf8') : '';
  if (!/CC0|Creative Commons Zero/.test(licence)) bad.push(`${p.id}: licence`);
  if (!existsSync(join(dir, 'preview.png'))) bad.push(`${p.id}: preview`);
  const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
  const listed = new Set([...index.images.map((x) => x.path), ...index.sounds.map((x) => x.path), ...index.fonts]);
  const onDisk = filesOf(dir).map((f) => relative(dir, f).split(sep).join('/')).filter((f) => !['LICENSE.txt', 'preview.png', 'index.json'].includes(f) && !f.endsWith('spritesheetInfo.txt'));
  for (const f of onDisk) {
    total += statSync(join(dir, f)).size;
    if (!listed.has(f)) bad.push(`${p.id}: ${f} is not in index.json`);
    if (!['.png', '.ogg', '.ttf', '.otf'].includes(extname(f).toLowerCase())) bad.push(`${p.id}: ${f} is not a picture, sound or font`);
  }
  for (const f of listed) if (!existsSync(join(dir, f))) bad.push(`${p.id}: ${f} listed but missing`);
  for (const im of index.images) {
    const [w, h] = pngSize(join(dir, im.path));
    const cols = im.cols ?? im.frames ?? 1, rows = Math.ceil((im.frames ?? 1) / cols);
    if (w !== im.w * cols || h !== im.h * rows) bad.push(`${p.id}: ${im.path} is ${w}x${h}, index says ${im.w}x${im.h} x ${cols}x${rows}`);
    if (w > 4096 || h > 4096) bad.push(`${p.id}: ${im.path} is ${w}x${h}, wider than 4096`);
    if (im.frames && !/-\d+f\.png$/.test(im.path)) bad.push(`${p.id}: ${im.path} is a strip not named -<N>f.png`);
  }
  if (index.images.length !== p.counts.images || index.sounds.length !== p.counts.sounds) bad.push(`${p.id}: catalogue counts differ from index.json`);
}
check('every pack: a CC0 licence, its picture, and an index that lists exactly its files, sizes read from the files', bad.length === 0, bad.slice(0, 8).join(' | '));
check(`the library stays small (${(total / 1048576).toFixed(1)} MB, under 60)`, total < 60 * 1048576);

check('listPacks by view: side packs, and a mixed pack with them', listPacks({ view: 'side' }).every((p) => p.view === 'side' || p.view === 'mixed') && listPacks({ view: 'side' }).some((p) => p.id === 'prehistoric-platformer'));
const slime = findArt('slime');
check('findArt: "slime" finds Ninja Adventure\'s slimes with their sizes', slime.files.some((f) => f.pack === 'ninja-adventure' && f.w > 0 && f.file.startsWith('art-library/ninja-adventure/')));
const jump = findArt('jump', { pack: 'kenney-platformer-redux' });
check('findArt in one pack: Kenney\'s players jumping', jump.total > 0 && jump.files.every((f) => f.pack === 'kenney-platformer-redux'));
check('findArt sounds only', findArt('laser', { kind: 'sound' }).files.every((f) => f.kind === 'sound' && f.seconds > 0));
const one = pack('kenney-1bit');
check('pack(): one pack with its index and notes on its 16 px sheets', one && one.index.images.length === one.counts.images && /1 px between/.test(one.notes));

// The command line.
const game = (...a) => execFileSync(process.execPath, [resolve(root, 'scripts/game.mjs'), ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
check('art-library lists the 14 packs', game('art-library').startsWith('14 pack(s)'));
check('art-library <pack> tells its folders', /Folders:\n[\s\S]*monsters\//.test(game('art-library', 'prehistoric-platformer')));
let said = '';
try { game('art-library', 'nowhere'); } catch (e) { said = String(e.stderr); }
check('art-library <unknown> names the packs there are', said.includes('No pack "nowhere"') && said.includes('kenney-1bit'), said);
const dir = mkdtempSync(join(tmpdir(), 'art-'));
const out = game('art-library', 'sheet', 'art-library/kenney-scribble-platformer/PNG/Default', '--max', '12', '--out', join(dir, 'sheet.png'));
check('art-library sheet draws a labelled sheet', out.includes('12 of 104') && existsSync(join(dir, 'sheet.png')) && pngSize(join(dir, 'sheet.png'))[0] >= 1176, out);
try { game('art-library', 'sheet', 'docs'); said = ''; } catch (e) { said = String(e.stderr); }
check('a sheet of a folder outside the library is refused', said.includes('not in art-library'), said);

// The MCP tool.
const transport = new StdioClientTransport({ command: process.execPath, args: [resolve(root, 'server/mcp.mjs'), '--games', dir], env: process.env, stderr: 'pipe' });
const client = new Client({ name: 'art-smoke', version: '1.0.0' });
await client.connect(transport);
try {
  const call = async (args) => { const r = await client.callTool({ name: 'find_art', arguments: args }); return { ok: !r.isError, text: r.content.map((c) => c.text).join('\n') }; };
  const all = await call({});
  check('find_art with nothing: the packs', all.ok && all.text.startsWith('14 pack(s)'), all.text.slice(0, 200));
  const side = await call({ view: 'side' });
  check('find_art view side: side packs only (and the mixed one)', side.ok && !side.text.includes('ninja-adventure') && side.text.includes('prehistoric-platformer'), side.text.slice(0, 300));
  const found = await call({ words: 'tyrannosaurus' });
  check('find_art words: files with sizes', found.ok && found.text.includes('art-library/prehistoric-platformer/monsters/tyrannosaurus-1.png'), found.text.slice(0, 300));
  const none = await call({ words: 'zzzqqq' });
  check('find_art with no match is refused with a hint', !none.ok && none.text.includes('Try a shorter word'), none.text);
} finally {
  await client.close().catch(() => {});
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
