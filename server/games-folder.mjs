// The one folder the agents' MCP tools (server/mcp.mjs) may read and write: the games folder they were given.
// Every file they touch is named by a plain file name inside it (no folders, no "..", no drive, no link to
// elsewhere); anything else is refused here, before any file is opened. scripts/mcp.smoke.mjs tests it.
import { appendFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';

/** A refusal the agent can act on: what was wrong and what to do instead. */
export class Refused extends Error {}

// Names Windows keeps for devices: a file called so cannot be made, and some would write to the device.
const DEVICES = /^(con|prn|aux|nul|com\d|lpt\d)$/i;
const NAME = /^[\p{L}\p{N}][\p{L}\p{N} _.()-]{0,79}$/u;

export class GamesFolder {
  /** `dir`: the games folder, made if it is not there yet. */
  constructor(dir) {
    mkdirSync(resolve(dir), { recursive: true });
    this.root = realpathSync(resolve(dir));
  }

  /**
   * The path of a file in the games folder, from its name (with or without `ext`). Refused: a name with a folder,
   * "..", a drive, a slash, a device name, a file that is a link to somewhere else, a folder.
   */
  path(name, ext = '.json') {
    if (typeof name !== 'string' || !name.trim()) throw new Refused('A game needs a name, such as "space-run".');
    let base = name.trim();
    if (base.toLowerCase().endsWith(ext)) base = base.slice(0, -ext.length);
    const rule = `A name is a plain file name in the games folder: letters, digits, spaces, "-", "_" and "."; no folders, no "..", no drive and no slash (such as "space-run").`;
    if (!NAME.test(base) || base.includes('..') || base.endsWith('.') || DEVICES.test(base.split('.')[0])) throw new Refused(`"${name}" cannot be used. ${rule}`);
    const path = join(this.root, base + ext);
    if (dirname(path) !== this.root || basename(path) !== base + ext) throw new Refused(`"${name}" is outside the games folder. ${rule}`);
    if (existsSync(path) || isLink(path)) {
      const link = lstatSync(path);
      if (link.isSymbolicLink()) {
        let real = '';
        try {
          real = realpathSync(path);
        } catch {}
        if (dirname(real) !== this.root) throw new Refused(`"${base + ext}" in the games folder is a link to somewhere outside it, and is not used.`);
      }
      if (statSync(path).isDirectory()) throw new Refused(`"${base + ext}" is a folder, not a file.`);
    }
    return path;
  }

  exists(name, ext = '.json') {
    return existsSync(this.path(name, ext));
  }

  read(name, ext = '.json') {
    const path = this.path(name, ext);
    if (!existsSync(path)) throw new Refused(`There is no "${basename(path)}" in the games folder.${ext === '.json' ? ' See list_games.' : ''}`);
    return readFileSync(path, 'utf8');
  }

  /** When the file was last written (0: not there). */
  modified(name, ext = '.json') {
    const path = this.path(name, ext);
    return existsSync(path) ? statSync(path).mtimeMs : 0;
  }

  write(name, data, ext = '.json') {
    const path = this.path(name, ext);
    writeFileSync(path, data);
    return path;
  }

  append(name, text, ext = '.md') {
    const path = this.path(name, ext);
    appendFileSync(path, text);
    return path;
  }

  /** The games in the folder (its .json files that are not links to elsewhere), newest first. */
  games() {
    const out = [];
    for (const file of readdirSync(this.root)) {
      if (extname(file).toLowerCase() !== '.json') continue;
      try {
        const path = this.path(file);
        const s = statSync(path);
        if (s.isFile()) out.push({ name: file.slice(0, -5), path, size: s.size, modified: s.mtimeMs });
      } catch {}
    }
    return out.sort((a, b) => b.modified - a.modified);
  }
}

function isLink(path) {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch {
    return false;
  }
}
