// Where a tutorial's words go (C final, §10): next to what they talk about, not in a far panel the player never reads.
//
// Four candidate places around the target (above, below, left, right), each pushed inside the safe part of the screen,
// scored on: closeness to the target, covering the target, covering the game's buttons, the HUD and the Skip button,
// and how far it had to be pushed in from an edge. The best one wins, but the place used last stays unless another is
// clearly better (hysteresis), so the words do not jump as a target moves. A pure function: the lab and the tests
// call it with boxes and read why it chose what it chose.
//
// Ideas taken (independent code, nothing copied): Godot's tooltip placement (5ba7e0a, scene/main/viewport.cpp,
// Viewport::_gui_show_tooltip_at: placed beside the point, flipped to the other side when it would leave the visible
// rect, then clamped inside it), here generalised to four scored sides with hysteresis; Phaser's scroll factor 0 /
// camera ignore (b7a2fd6, src/gameobjects/components/ScrollFactor.js) for UI that stays on the screen while the world
// scrolls — Bazisaz's `fixed` objects, which the words keep clear of; Defold's GUI anchoring to screen edges (ideas
// only, licence restrictions in upstream-adoption §4a).

export type Box = { x: number; y: number; width: number; height: number };
export type Side = 'above' | 'below' | 'left' | 'right';
export const SIDES: readonly Side[] = ['below', 'above', 'right', 'left'];

export interface Obstacle {
  box: Box;
  /** What it is, for the lab: "control", "HUD", "Skip". */
  label: string;
  /** Penalty per covered pixel, relative to covering the target (1). */
  weight: number;
}

/** Global notices share C's reservations, but defer rather than cover an essential region. */
export function placeNotice(size: {width:number;height:number}, safe: Box, avoid: Obstacle[], previous?: Box | null): Box | null {
  const fits = (b:Box) => b.x>=safe.x && b.y>=safe.y && b.x+b.width<=safe.x+safe.width && b.y+b.height<=safe.y+safe.height && avoid.every(o=>overlap(b,{x:o.box.x-4,y:o.box.y-4,width:o.box.width+8,height:o.box.height+8})===0);
  if(previous && previous.width===size.width && previous.height===size.height && fits(previous))return previous;
  const x=safe.x+(safe.width-size.width)/2,y=safe.y+(safe.height-size.height)/2;
  const candidates=[{x,y:safe.y},{x,y:safe.y+safe.height-size.height},{x,y},{x:safe.x,y},{x:safe.x+safe.width-size.width,y}].map(p=>({...p,...size}));
  return candidates.find(fits)??null;
}

export interface Candidate {
  side: Side;
  box: Box;
  score: number;
  /** Pixels between the words and the target's edge. */
  distance: number;
  covers: string[];
  pushed: number;
}

export interface CalloutChoice {
  side: Side;
  box: Box;
  /** Where the pointer leaves the box, and where it ends (just short of the target). */
  from: { x: number; y: number };
  to: { x: number; y: number };
  candidates: Candidate[];
  /** Why this one: "best", "kept (hysteresis)", "forced". */
  reason: string;
}

const area = (b: Box) => Math.max(0, b.width) * Math.max(0, b.height);
const overlap = (a: Box, b: Box): number => {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
};
const gapBetween = (a: Box, b: Box): number => {
  const dx = Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.width, b.x + b.width));
  const dy = Math.max(0, Math.max(a.y, b.y) - Math.min(a.y + a.height, b.y + b.height));
  return Math.hypot(dx, dy);
};

/**
 * Chooses where a box of `size` goes next to `target`, inside `safe`, keeping clear of `avoid`. `previous`: the side
 * used last moment (hysteresis). `force`: an author's explicit side (still kept on screen).
 */
export function placeCallout(input: {
  target: Box;
  size: { width: number; height: number };
  safe: Box;
  avoid: Obstacle[];
  gap: number;
  previous?: Side | null;
  force?: Side | null;
}): CalloutChoice {
  const { target: t, size, safe, avoid, gap } = input;
  const cx = t.x + t.width / 2;
  const cy = t.y + t.height / 2;
  const scale = Math.max(1, Math.min(safe.width, safe.height));
  const candidates: Candidate[] = (input.force ? [input.force] : SIDES).map((side) => {
    let x = side === 'left' ? t.x - gap - size.width : side === 'right' ? t.x + t.width + gap : cx - size.width / 2;
    let y = side === 'above' ? t.y - gap - size.height : side === 'below' ? t.y + t.height + gap : cy - size.height / 2;
    const wantX = x;
    const wantY = y;
    // Pushed inside the safe part of the screen.
    x = Math.min(Math.max(x, safe.x), safe.x + safe.width - size.width);
    y = Math.min(Math.max(y, safe.y), safe.y + safe.height - size.height);
    const box = { x, y, width: size.width, height: size.height };
    const pushed = Math.hypot(x - wantX, y - wantY);
    const distance = gapBetween(box, t);
    const covers: string[] = [];
    // Covering the target is the worst: the player must see what the words point at.
    let score = distance / scale + (overlap(box, t) / Math.max(1, area(t))) * 4 + (pushed / scale) * 0.6;
    for (const o of avoid) {
      const hit = overlap(box, o.box);
      if (hit > 0) {
        covers.push(o.label);
        // Any cover of a reserved thing counts (a sliver over a button still hides part of it), more the more it hides.
        score += o.weight * (0.5 + hit / Math.max(1, Math.min(area(o.box), area(box))));
      }
    }
    // A small preference order (below, above, right, left) only breaks ties.
    score += SIDES.indexOf(side) * 0.002;
    return { side, box, score: +score.toFixed(4), distance: Math.round(distance), covers, pushed: Math.round(pushed) };
  });
  let best = candidates.reduce((a, b) => (b.score < a.score ? b : a));
  let reason = input.force ? 'forced' : 'best';
  const kept = input.previous ? candidates.find((c) => c.side === input.previous) : undefined;
  // Stay where it was unless another place is clearly better (a quarter of the screen's distance, or no longer covering).
  if (!input.force && kept && kept !== best && kept.score <= best.score + 0.25 && !kept.covers.length) {
    best = kept;
    reason = 'kept (hysteresis)';
  }
  const b = best.box;
  // The pointer: from the box's edge facing the target to just short of the target, along the line between centres.
  const bx = Math.min(Math.max(cx, b.x + 18), b.x + b.width - 18);
  const by = Math.min(Math.max(cy, b.y + 18), b.y + b.height - 18);
  const from =
    best.side === 'above' ? { x: bx, y: b.y + b.height } : best.side === 'below' ? { x: bx, y: b.y } : best.side === 'left' ? { x: b.x + b.width, y: by } : { x: b.x, y: by };
  const to =
    best.side === 'above' ? { x: bx, y: t.y - 4 } : best.side === 'below' ? { x: bx, y: t.y + t.height + 4 } : best.side === 'left' ? { x: t.x - 4, y: by } : { x: t.x + t.width + 4, y: by };
  return { side: best.side, box: { ...b }, from, to, candidates, reason };
}
