import {verifyArt} from './assetIntelligence';
import {artBudgetProblems,originalArtUsage} from '../format/art';
/**
 * Where a game's pictures and sounds come from (milestone "Good by default", increment E: restricted authoring).
 *
 * An autonomous agent working through MCP cannot add a picture except through `use_picture` (the library or Kenney's
 * pack); a game file it writes by hand can hold anything. This check tells them apart, for `check_game` and
 * `game.mjs check --restricted`: each asset is regenerated from the library and compared byte for byte where that is
 * exact (library drawings, Kenney frames, Kenney UI pictures and sounds). A Kenney frame cut to its content ("-trim")
 * is cut together with its animation's other frames, so it is checked by name and size against the sheet instead.
 * Anything else ("foreign": an SVG, a picture from the web, another data URI) is named. The editor's own import is
 * not limited: a person can still add their own pictures; only the agent workflow treats them as a problem.
 */
import type { GameProject } from '../format/types';
import { UI } from './flagship';
import { packPictures, SHEETS, SOUNDS, type Sheet } from './packs/kenney';
import { parseAtlas } from './atlas';
import { SPRITES, useSprite } from './sprites';
import { libraryEntry, libraryUrl } from './packs/arcade';

export interface AssetOrigin {
  key: string;
  origin: 'library' | 'pack' | 'pack-trimmed' | 'changed' | 'foreign' | 'authored';
  note: string;
}

const sheetOf = (name: string): Sheet | null => {
  for (const sheet of Object.keys(SHEETS) as Sheet[]) if (parseAtlas(SHEETS[sheet].xml).frames.some((f) => f.name === name)) return sheet;
  return null;
};

async function sameAs(url: string, src: string): Promise<boolean> {
  if (url === src) return true;
  // A bundled file may be a URL in development and a data URI in the built editor: compare the bytes.
  try {
    const [a, b] = await Promise.all([url, src].map(async (u) => new Uint8Array(await (await fetch(u)).arrayBuffer())));
    return a.length === b.length && a.every((v, i) => v === b[i]);
  } catch {
    return false;
  }
}

export async function provenance(project: GameProject): Promise<AssetOrigin[]> {
  const out: AssetOrigin[] = [];
  // Over the shared original-art budget: no proof is re-rasterized; every declared proof is refused with the reason.
  const over = artBudgetProblems(originalArtUsage(project.assets)).map((e) => e.message).join(' ');
  for (const [key, asset] of Object.entries(project.assets)) {
    if(asset.type==='image'&&asset.provenance&&over){out.push({key,origin:'foreign',note:`Not verified: ${over}`});continue;}
    if(asset.type==='image'&&asset.provenance){const ok=await verifyArt(asset);out.push({key,origin:ok?'authored':'foreign',note:ok?`Original declarative vector artwork; ${asset.provenance.license}; ${asset.provenance.author}`:'Invalid declared original-art proof; image bytes or bounded vector declaration differ'});continue;}
    const art = key.match(/^art-(.+?)(-f\d+|-m\d+|-jump|-hurt)?$/);
    const sprite = art && SPRITES.find((s) => s.id === art[1]);
    if (sprite) {
      let ok = false;
      for (const style of ['classic', 'minimal'] as const) {
        const made = await useSprite({ ...project, meta: { ...project.meta, style }, assets: {} }, sprite.id);
        if ((made.project.assets[key] as { src?: string } | undefined)?.src === asset.src) ok = true;
        if (ok) break;
      }
      out.push({ key, origin: ok ? 'library' : 'changed', note: ok ? `library picture ${sprite.id}` : `named like library picture ${sprite.id} but its image differs` });
      continue;
    }
    const ui = key.match(/^kenney-ui-(\w+)$/);
    if (ui && ui[1] in UI) {
      const ok = await sameAs(UI[ui[1] as keyof typeof UI], asset.src);
      out.push({ key, origin: ok ? 'pack' : 'changed', note: `Kenney UI pack ${ui[1]}` });
      continue;
    }
    const sfx = key.match(/^kenney-sfx-([\w-]+)$/);
    if (sfx && sfx[1] in SOUNDS) {
      // A variant added by hand would be a file of unknown origin: a pack sound has none.
      const ok = (await sameAs(SOUNDS[sfx[1] as keyof typeof SOUNDS], asset.src)) && !(asset.type === 'sound' && asset.variants?.length);
      out.push({ key, origin: ok ? 'pack' : 'changed', note: `Kenney sound ${sfx[1]}` });
      continue;
    }
    const curated = key.match(/^arcade-([\w-]+)$/);
    const entry = curated ? libraryEntry(curated[1]) : undefined;
    if (curated && entry && asset.type === 'sound') {
      // The stored file and each variant are the library's files, byte for byte, in the library's order.
      const stored = [asset.src, ...(asset.variants ?? [])];
      const same = stored.length === entry.files.length && (await Promise.all(stored.map((src, i) => sameAs(libraryUrl(entry.files[i].file), src)))).every(Boolean);
      out.push({ key, origin: same ? 'pack' : 'changed', note: `curated library sound ${entry.id} (CC0, AUDIO-CREDITS.md)` });
      continue;
    }
    const frame = key.match(/^kenney-([\w-]+?)(-trim)?$/);
    const name = frame?.[1].replace(/-/g, '_');
    const sheet = name ? sheetOf(name) : null;
    if (frame && name && sheet) {
      if (!frame[2]) {
        const made = await packPictures({ ...project, assets: {} }, sheet, [name]);
        const ok = (made.project.assets[key] as { src?: string } | undefined)?.src === asset.src;
        out.push({ key, origin: ok ? 'pack' : 'changed', note: `Kenney ${sheet} ${name}` });
      } else {
        const ok = asset.type === 'image' && asset.src.startsWith('data:image/png;base64,');
        out.push({ key, origin: ok ? 'pack-trimmed' : 'changed', note: `Kenney ${sheet} ${name}, cut to its content (checked by name)` });
      }
      continue;
    }
    const what = asset.src.startsWith('data:image/svg') ? 'an SVG drawing' : asset.src.startsWith('data:') ? 'an embedded file' : `a file from ${asset.src.slice(0, 60)}`;
    out.push({ key, origin: 'foreign', note: `${what}, not from the library or Kenney's pack` });
  }
  return out;
}
