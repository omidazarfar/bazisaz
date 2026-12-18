// M4.B-Final: `dress` with an art kit. The engine casts the game (who is player, enemy, shot, pickup, button, card, ground: by behaviour,
// rules and size first, names second); this gives each one the kit's picture for that role. Rules, behaviours, hitboxes and
// difficulty are never touched: only visuals, scenery visibility, drawing order of the player, fonts and colours of texts, and scene
// weather change.
import { loadKit, roleVisual, roleNames } from './kits.mjs';

const ENEMY_ROLES = ['enemy.basic', 'enemy.fast', 'enemy.shooter', 'enemy.heavy'];
const IDENTITY_ROLE = { grunt: 'enemy.basic', swarmer: 'enemy.fast', spitter: 'enemy.shooter', brute: 'enemy.heavy' };
const grey = (hex) => { const m = /^#?([0-9a-f]{6})/i.exec(hex ?? ''); if (!m) return false; const n = parseInt(m[1], 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; return Math.max(...c) - Math.min(...c) < 40; };
const lum = (hex) => { const m = /^#?([0-9a-f]{6})/i.exec(hex ?? ''); if (!m) return 0.5; const n = parseInt(m[1], 16); return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
/** Roles for enemy entries: the cast's archetype first; two enemy kinds in one game never share a role while spare roles remain. */
function enemyRoles(entries) {
  const used = new Set(), out = new Map();
  for (const e of entries) { const r = IDENTITY_ROLE[e.identity] ?? (e.trait === 'fast' ? 'enemy.fast' : e.trait === 'heavy' ? 'enemy.heavy' : e.trait === 'shooter' ? 'enemy.shooter' : null); if (r && !used.has(r)) { out.set(e, r); used.add(r); } }
  for (const e of entries) if (!out.has(e)) { const r = ENEMY_ROLES.find((x) => !used.has(x)) ?? ENEMY_ROLES[0]; out.set(e, r); used.add(r); }
  return out;
}
const LOOK_ROLE = { ranger: 'hero', shot: 'shot', gem: 'pickup', coin: 'pickup', heart: 'pickup.heart', ...IDENTITY_ROLE };
const roleFor = (e, enemies) => e.role === 'lookalike' ? (LOOK_ROLE[e.identity] ?? null) : e.role === 'player' ? 'hero' : e.role === 'enemy' ? enemies.get(e) : e.role === 'projectile' ? (e.trait === 'hostile' ? 'shot.enemy' : 'shot') : e.role === 'pickup' ? 'pickup' : e.role === 'button' ? 'button' : e.role === 'card' ? 'card' : null;

export function kitDress(project, cast, kitId, { dryRun = false } = {}) {
  const kit = loadKit(kitId);
  const work = structuredClone(project);
  const summary = { dressed: false, kit: kit.id, changed: {}, hiddenScenery: [], leftAlone: cast.left.map((l) => `${l.scene}/${l.id}: ${l.reason}`), hitboxesUnchanged: true, assets: 0 };
  if (project.meta?.presentation?.intent === 'abstract') return { project, summary: { ...summary, note: 'Marked abstract (meta.presentation.intent): left exactly as it is.' } };
  const assets = {};
  const find = (e) => { const sc = work.scenes.find((s) => s.id === e.scene); return sc && [...sc.objects, ...sc.prefabs].find((o) => o.id === e.id); };
  const enemies = enemyRoles(cast.entries.filter((e) => e.role === 'enemy' && e.identity !== 'lookalike'));
  const boxes = new Map(); // scene → panel boxes, to give text over them readable colours
  for (const e of cast.entries) {
    const role = roleFor(e, enemies); if (!role) continue;
    const o = find(e); if (!o || o.visual.kind === 'image') continue;
    const r = roleVisual(kit, role, o); Object.assign(assets, r.assets); o.visual = r.visual;
    if (e.role === 'player' && o.z === undefined) o.z = 20;
    (summary.changed[role] ??= []).push(e.id);
    if (role === 'button' || role === 'card') (boxes.get(e.scene) ?? boxes.set(e.scene, []).get(e.scene)).push(o);
  }
  // ground (and, on menu screens, the kit's room behind the words) — only where the world is about one screen big
  const MOVES = new Set(['body', 'steer', 'walker', 'chase', 'launch', 'spawner', 'attack', 'patrol', 'follow', 'orbit']);
  const kindOf = (sid) => {
    const sc = work.scenes.find((x) => x.id === sid);
    if (sc && [...sc.objects, ...sc.prefabs].some((o) => (o.behaviors ?? []).some((b) => MOVES.has(b.type)))) return 'play';
    return cast.scenes.find((x) => x.id === sid)?.kind;
  };
  const meta = work.meta, view = { w: meta.width, h: meta.height };
  const groundScenes = new Set(cast.entries.filter((e) => e.role === 'ground').map((e) => e.scene));
  for (const s of cast.scenes) if (kindOf(s.id) === 'menu') groundScenes.add(s.id);
  // a scene made with roles but no ground object of its own, and no sky, still gets the kit's floor
  for (const sc of work.scenes) {
    const sky = sc.sky && sc.sky !== 'none';
    if (!sky && !groundScenes.has(sc.id) && !sc.objects.some((o) => o.id === 'kit-ground')) groundScenes.add(sc.id);
  }
  for (const sid of groundScenes) {
    const sc = work.scenes.find((x) => x.id === sid); if (!sc) continue;
    if (sc.width > view.w * 1.5 || sc.height > view.h * 1.5) { summary.leftAlone.push(`${sid}: world much bigger than the screen; no kit ground added`); continue; }
    for (const g of cast.entries.filter((e) => e.scene === sid && e.role === 'ground' && !e.id.startsWith('kit-'))) { const o = find(g); if (o) { o.visible = false; summary.hiddenScenery.push(`${sid}/${g.id}`); } }
    const r = roleVisual(kit, 'ground', {}); Object.assign(assets, r.assets);
    const portrait = sc.height >= sc.width, kind = r.visual.asset;
    const ground = portrait
      ? { w: sc.width, h: Math.round(sc.width * 528 / 240) }
      : { w: Math.round(sc.height * 528 / 240), h: sc.height };
    const wideVisual = portrait ? r.visual : { kind: 'image', asset: r.wide };
    const wideAsset = roleVisual(kit, 'ground', {}).assets; Object.assign(assets, wideAsset);
    if (!sc.objects.some((o) => o.id === 'kit-ground')) (summary.changed.ground ??= []).push(sid);
    sc.objects = sc.objects.filter((o) => o.id !== 'kit-ground');
    sc.objects.unshift({ id: 'kit-ground', name: 'Ground', x: portrait ? 0 : -Math.round((ground.w - sc.width) / 2), y: portrait ? -Math.round((ground.h - sc.height) / 2) : 0, width: ground.w, height: ground.h, visual: wideVisual, tags: [], behaviors: [], visible: true, z: -50 });
    if (kindOf(sid) === 'menu') sc.objects.splice(1, 0, { id: 'kit-scrim', name: 'Scrim', x: wideVisual && !portrait ? -Math.round((ground.w - sc.width) / 2) : 0, y: portrait ? -Math.round((ground.h - sc.height) / 2) : 0, width: ground.w, height: ground.h, visual: { kind: 'rect', color: kit.look.background }, tags: [], behaviors: [], visible: true, z: -49, opacity: 0.55 });
    void kind;
  }
  for (const sc of work.scenes) {
    const menu = kindOf(sc.id) === 'menu';
    if (menu) { if (kit.look.vignetteMenus) sc.vignette = true; } else if (kit.look.weather && !sc.weather) sc.weather = kit.look.weather;
    // texts: the kit's fonts and readable colours (title text is wide in a pixel font, so it is made smaller)
    for (const o of [...sc.objects, ...sc.prefabs]) {
      const v = o.visual; if (v.kind !== 'text') continue;
      if (v.size >= 56 && !v.font) { v.font = kit.look.fonts.title; v.size = Math.round(v.size * 0.62); }
      if (lum(v.color) < 0.55 || (grey(v.color) && lum(v.color) < 0.85)) v.color = kit.look.text.light;
      v.outline = kit.look.text.dark; if (v.shadow !== undefined) v.shadow = false;
    }
  }
  work.meta.fontFamily = kit.look.fonts.body; work.meta.background = kit.look.background; work.meta.kit = kit.id;
  // only the pictures a scene really uses travel with the game (the wide ground is dropped in a portrait game, and the other way round)
  const used = JSON.stringify(work.scenes);
  for (const id of Object.keys(assets)) if (!used.includes(`"${id}"`)) delete assets[id];
  work.assets = { ...(work.assets ?? {}), ...assets };
  summary.assets = Object.keys(assets).length; summary.dressed = Object.keys(summary.changed).length > 0 || summary.hiddenScenery.length > 0;
  summary.changed = Object.entries(summary.changed).map(([k, v]) => `${k}: ${v.join(', ')}`);
  summary.audio = kit.look.audio;
  if (!summary.dressed) return { project, summary: { ...summary, note: 'Nothing to dress: no plain shapes with a clear role (already dressed, or not sure what anything is).' } };
  return { project: dryRun ? project : work, summary };
}
export { roleNames };
