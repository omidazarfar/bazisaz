import type { GameProject } from '../format/types';
import { textHash } from '../runtime/replay';

/**
 * Export for the web (item 7 of the 2026-11-27 roadmap): the game as a .zip holding one index.html that plays it, for
 * itch.io or any web server. Made in the editor itself, with no server and no Android Studio: the player page (one
 * self-contained file, dist/index.html) is built into the editor, and the game is put into it as the export server
 * does for Android (server/index.mjs playerWith). Pictures and sounds are inside the game already, as data.
 */

/** The player page, built into the editor when it was built (none in a development server before a build). */
const PLAYER = Object.values(import.meta.glob('/dist/index.html', { query: '?raw', import: 'default', eager: true }))[0] as string | undefined;

/** Whether this editor can make a web export (its build has the player in it). */
export const canExportWeb = (): boolean => typeof PLAYER === 'string' && PLAYER.includes('<script');

/** The player page with the game in it, as a script before the player's own ("<" escaped, so no text can end it). */
export function webPage(project: GameProject, { recording = false }: { recording?: boolean } = {}): string {
  if (!PLAYER) throw new Error('player page not built');
  const json = JSON.stringify(project).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const at = PLAYER.indexOf('<script');
  // M3.C: a recording-enabled test build asks the player before recording; it carries the player page's own hash
  // so a replay can tell whether it runs on the same build. An ordinary export has neither.
  const extra = recording ? `;window.__BAZISAZ_RECORDER__=true;window.__BAZISAZ_BUILD__={playerHash:${JSON.stringify(textHash(PLAYER))}}` : '';
  return `${PLAYER.slice(0, at)}<script>window.__GAME_PROJECT__=${json}${extra}</script>\n${PLAYER.slice(at)}`;
}

/** A name for the file from the game's name: Latin letters, digits and dashes, or the app id's last part. */
export function webFileName(project: GameProject): string {
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return `${slug(project.meta.name) || slug(project.app.appId.split('.').at(-1) ?? '') || 'game'}-web.zip`;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A .zip of files stored as they are (no compression: every web server and itch.io take it, and it is quick). */
export function zip(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  // A fixed date and time (1 January 2026, noon), so the same game always makes the same file.
  const time = 12 << 11;
  const date = ((2026 - 1980) << 9) | (1 << 5) | 1;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // names in UTF-8
    local.setUint16(8, 0, true); // stored
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, file.data.length, true);
    local.setUint32(22, file.data.length, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), name, file.data);
    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(10, 0, true);
    entry.setUint16(12, time, true);
    entry.setUint16(14, date, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, file.data.length, true);
    entry.setUint32(24, file.data.length, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offset, true);
    central.push(new Uint8Array(entry.buffer), name);
    offset += 30 + name.length + file.data.length;
  }
  const centralSize = central.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of all) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** The game's web export as a .zip, ready to be saved. */
export function webExport(project: GameProject): Blob {
  const page = new TextEncoder().encode(webPage(project));
  return new Blob([zip([{ name: 'index.html', data: page }]) as Uint8Array<ArrayBuffer>], { type: 'application/zip' });
}
