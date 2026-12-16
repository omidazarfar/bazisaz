// M4.B-Final: art kits. A kit is a complete, artist-made CC0 look (assets/kits/<id>/kit.json + small PNGs) that fills the same roles
// (hero, enemy.basic, enemy.fast, enemy.shooter, enemy.heavy, boss, shot, shot.enemy, pickup, hazard, obstacle, ground, prop.*, panel,
// button, card, slot, icon.*). An agent writes {"visual":{"role":"enemy.fast"}}; the CLI and the MCP tools turn it into an ordinary
// image visual (and store the pictures in project.assets) when the game is loaded or an operation is applied, so the file format and the
// player never change. Node-side on purpose: the pictures are files, and the editor bundle stays small.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { root } from '../scripts/browser.mjs';

const KITS = resolve(root, 'assets/kits');
const cache = new Map();
export const kitIds = () => readdirSync(KITS, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(resolve(KITS, d.name, 'kit.json'))).map((d) => d.name).sort();
export function loadKit(id) {
  if (cache.has(id)) return cache.get(id);
  if (!kitIds().includes(id)) throw new Error(`Unknown kit "${id}". The kits are: ${kitIds().join(', ')}.`);
  const kit = JSON.parse(readFileSync(resolve(KITS, id, 'kit.json'), 'utf8'));
  kit.dir = resolve(KITS, id); cache.set(id, kit); return kit;
}
export const roleNames = (kit) => Object.keys(kit.roles);
const png = (kit, stem) => readFileSync(resolve(kit.dir, stem + '.png'));
const assetId = (kit, stem) => `kit-${kit.id}-${stem}`;
function asset(kit, stem) {
  const bytes = png(kit, stem);
  return { id: assetId(kit, stem), asset: { type: 'image', pixel: 16, src: 'data:image/png;base64,' + bytes.toString('base64'), sourceInfo: { method: 'editor-import', source: `${kit.source.repository} ${kit.source.pack}`, license: 'CC0-1.0', author: kit.source.author, sourceRevision: kit.source.commit, hash: createHash('sha256').update(bytes).digest('hex') } } };
}
/** The kit's visual for a role and an object's own size: the picture may be larger than the hitbox (`grow`); the box never changes. */
export function roleVisual(kit, role, object = {}) {
  const r = kit.roles[role];
  if (!r) throw new Error(`Unknown role "${role}" in kit ${kit.id}. The roles are: ${roleNames(kit).join(', ')}.`);
  const assets = {};
  const put = (stem) => { const a = asset(kit, stem); assets[a.id] = a.asset; return a.id; };
  if (r.ground) { const id = put(r.ground); return { visual: { kind: 'image', asset: id }, assets, wide: put(r.wide) }; }
  if (r.file) { const id = put(r.file); const s = r.slice; return { visual: { kind: 'image', asset: id, ...(s ? { slice: { left: s, top: s, right: s, bottom: s } } : {}) }, assets }; }
  const ids = r.frames.map(put);
  const visual = { kind: 'image', asset: ids[0], ...(ids.length > 1 ? { frames: ids, fps: r.fps ?? 6 } : {}) };
  const side = Math.max(Number(object.width) || 0, Number(object.height) || 0);
  if (side > 0 && r.picture) { const g = Math.min(3, r.picture / side); if (g > 1.05) visual.grow = Math.round(g * 100) / 100; }
  return { visual, assets };
}
/** Which kit a game wants: its own meta.kit, else by the words in its name and objects, else by what the cast looks like. */
export function pickKit(project, hint, fallback = 'ember-dungeon') {
  if (hint) return loadKit(hint);
  if (project.meta?.kit && kitIds().includes(project.meta.kit)) return loadKit(project.meta.kit);
  const bag = String(JSON.stringify([project.meta?.name, project.meta?.description, project.scenes?.map((s) => [s.id, s.objects?.map((o) => [o.id, o.visual?.text])])])).toLowerCase().match(/[a-z]+/g) ?? [];
  let best = null, n = 0;
  for (const id of kitIds()) { const k = loadKit(id); const c = k.words.filter((w) => bag.includes(w) || bag.includes(w + 's')).length; if (c > n) { n = c; best = k; } }
  return best ?? loadKit(fallback);
}
/** Every {"visual":{"role":…}} in a JSON value (a project, or the operations of a batch) becomes an image visual; returns the pictures needed. */
export function expandValue(value, kit, found = { assets: {}, count: 0, missing: [] }) {
  const walk = (v, parent) => {
    if (Array.isArray(v)) { for (const x of v) walk(x, parent); return; }
    if (!v || typeof v !== 'object') return;
    if (v.visual && typeof v.visual === 'object' && typeof v.visual.role === 'string') {
      const { visual, assets } = roleVisual(kit, v.visual.role, v);
      Object.assign(found.assets, assets); v.visual = visual; found.count++;
    }
    for (const k of Object.keys(v)) walk(v[k], v);
  };
  walk(value, null);
  return found;
}
export function expandRoles(project, kitHint) {
  if (!JSON.stringify(project.scenes ?? []).includes('"role"')) return { project, count: 0 };
  const kit = pickKit(project, kitHint);
  const copy = structuredClone(project);
  const found = expandValue(copy.scenes, kit);
  if (!found.count) return { project, count: 0 };
  copy.assets = { ...(copy.assets ?? {}), ...found.assets };
  copy.meta = { ...copy.meta, kit: kit.id };
  return { project: copy, count: found.count, kit: kit.id };
}
/** Operations of a batch: roles expanded and the pictures put into the project first. */
export function expandOps(project, operations, kitHint) {
  if (!JSON.stringify(operations ?? []).includes('"role"')) return { project, operations };
  const kit = pickKit(project, kitHint);
  const ops = structuredClone(operations);
  const found = expandValue(ops, kit);
  if (!found.count) return { project, operations };
  return { project: { ...project, assets: { ...(project.assets ?? {}), ...found.assets }, meta: { ...project.meta, kit: kit.id } }, operations: ops, count: found.count, kit: kit.id };
}
/** The few lines a new game prints: kit name, the roles and one example. */
export function kitLines(kit) {
  const r = roleNames(kit);
  return [
    `Kit: ${kit.id} (${kit.name}, ${kit.style} art, CC0). Draw nothing: give each object a role and the picture comes from the kit.`,
    `Roles: ${r.join(' ')}`,
    `Example: {"id":"zed","x":300,"y":400,"width":48,"height":48,"visual":{"role":"enemy.fast"},"tags":["enemy"],"visible":true}`,
    `Other kits: ${kitIds().filter((k) => k !== kit.id).join(', ')} (--kit <id>). The picture may be bigger than the hitbox; the hitbox is the width/height you give.`,
  ];
}
/** True when an asset is, byte for byte, a file the kit ships (so restricted mode may trust it: artist-made, CC0, credited). */
export function isKitAsset(key, a) {
  const m = /^kit-([a-z-]+?)-(.+)$/.exec(key);
  if (!m || !a || a.type !== 'image' || !String(a.src).startsWith('data:image/png;base64,')) return false;
  const id = kitIds().find((k) => key.startsWith(`kit-${k}-`)); if (!id) return false;
  try { return readFileSync(resolve(KITS, id, key.slice(`kit-${id}-`.length) + '.png')).toString('base64') === a.src.slice('data:image/png;base64,'.length); } catch { return false; }
}
