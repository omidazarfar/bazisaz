#!/usr/bin/env python3
"""Cuts the ember-dungeon kit out of sparklinlabs/superpowers-asset-packs (CC0, commit e8674a0, pack ninja-adventure, artist Pixel-boy).
usage: python3 -I scripts/kits/build-ember-dungeon.py <path to superpowers-asset-packs checkout> [out dir]
Every picture is cut at its native 16 px scale (the engine draws pixel assets with hard edges) and only recoloured where noted."""
import sys, random
from PIL import Image
src = sys.argv[1] + '/ninja-adventure/'
out = (sys.argv[2] if len(sys.argv) > 2 else 'assets/kits/ember-dungeon') + '/'
import os; os.makedirs(out, exist_ok=True)
def img(p): return Image.open(src + p).convert('RGBA')
def save(im, name): im.save(out + name, optimize=True)
def col(sheet, n=4, fw=16, fh=16, c=0): return [sheet.crop((c * fw, r * fh, c * fw + fw, r * fh + fh)) for r in range(n)]
def trim(im): b = im.getbbox(); return im.crop(b) if b else im
# characters: first column of each sheet, four frames downwards
for name, f in [('hero', 'characters/21.png'), ('enemy-basic', 'monsters/2.png'), ('enemy-fast', 'monsters/9.png'), ('enemy-shooter', 'monsters/17.png'), ('enemy-heavy', 'monsters/19.png'), ('boss', 'monsters/8.png')]:
    for i, fr in enumerate(col(img(f))): save(fr, f'{name}-{i}.png')
sh = img('hud/shuriken.png'); save(sh, 'shot-0.png'); save(sh.rotate(45, Image.NEAREST, expand=False), 'shot-1.png')
save(img('items/fireball.png'), 'shot-enemy-0.png')
save(img('items/gold-coin.png'), 'pickup-0.png'); save(img('items/heart.png'), 'pickup-heart.png'); save(img('items/ice-spike.png'), 'hazard-0.png')
save(img('items/little-treasure-chest.png'), 'obstacle-0.png')
for n in ['fire', 'ice', 'plant', 'rock', 'thunder']: save(img(f'items/scroll-{n}.png'), f'icon-{n}.png')
save(img('hud/faceset-box.png'), 'slot.png')
# panel / button: the dialogue bubble's frame with its light middle recoloured, 32x32, nine-slice 8
b = img('hud/dialogue-bubble.png')
def nine(b, c, W, H, fill, edge_fill=None):
    o = Image.new('RGBA', (W, H)); bw, bh = b.size
    for (sx, sy, dx, dy) in [(0, 0, 0, 0), (bw - c, 0, W - c, 0), (0, bh - c, 0, H - c), (bw - c, bh - c, W - c, H - c)]: o.paste(b.crop((sx, sy, sx + c, sy + c)), (dx, dy))
    for x in range(c, W - c): o.paste(b.crop((bw // 2, 0, bw // 2 + 1, c)), (x, 0)); o.paste(b.crop((bw // 2, bh - c, bw // 2 + 1, bh)), (x, H - c))
    for y in range(c, H - c): o.paste(b.crop((0, bh // 2, c, bh // 2 + 1)), (0, y)); o.paste(b.crop((bw - c, bh // 2, bw, bh // 2 + 1)), (W - c, y))
    mid = b.getpixel((bw // 2, bh // 2))
    for y in range(c, H - c):
        for x in range(c, W - c): o.putpixel((x, y), mid)
    return o
def recolour(im, light, to):
    px = im.load(); out = im.copy(); po = out.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, bb, a = px[x, y]
            if a and abs(r - light[0]) + abs(g - light[1]) + abs(bb - light[2]) < 40: po[x, y] = (*to, a)
    return out
p = nine(b, 8, 32, 32, None); lightc = b.getpixel((158, 30))[:3]
save(recolour(p, lightc, (43, 22, 48)), 'panel.png')            # dark plum middle, ember frame
save(recolour(p, lightc, (122, 34, 40)), 'button.png')          # ember red middle
save(recolour(p, lightc, (70, 36, 60)), 'card.png')
# ground: a purple dungeon room darkened to ash, 15x33 tiles of 16 px (48 units each in the game), tall phones included
t = img('background-elements/tileset.png'); room = t.crop((224, 480, 320, 560))
def tone(im, k, tint):
    px = im.load(); o = im.copy(); po = o.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, bb, a = px[x, y]
            if a: po[x, y] = (min(255, int(r * k * tint[0])), min(255, int(g * k * tint[1])), min(255, int(bb * k * tint[2])), a)
    return o
floor = tone(room.crop((20, 22, 44, 46)), 0.45, (1.0, 0.85, 0.95))
def build_ground(W, H, seed, name):
    g = Image.new('RGBA', (W, H))
    for y in range(0, H, 24):
        for x in range(0, W, 24): g.paste(floor, (x, y))
    wall_l = tone(room.crop((0, 16, 16, 48)), 0.55, (1.0, 0.8, 0.9)); wall_t = tone(room.crop((16, 0, 48, 16)), 0.55, (1.0, 0.8, 0.9))
    for y in range(0, H, 32): g.paste(wall_l, (0, y)); g.paste(wall_l.transpose(Image.FLIP_LEFT_RIGHT), (W - 16, y))
    for x in range(16, W - 16, 32): g.paste(wall_t, (x, 0)); g.paste(wall_t.transpose(Image.FLIP_TOP_BOTTOM), (x, H - 16))
    rnd = random.Random(seed)
    def box(x, y, w, h): return trim(t.crop((x, y, x + w, y + h)))
    props = [box(32, 272, 16, 16), box(48, 272, 16, 16), box(160, 272, 16, 16), box(0, 446, 32, 32), box(48, 432, 32, 46)]
    weights = [4, 4, 3, 0.35, 0.35]
    if seed == 7:
        for n, pr in zip(['skull', 'bone', 'coral', 'tree-a', 'tree-b'], props): save(pr, f'prop-{n}.png')
    cx, cy = W // 2, H // 2
    for _ in range(46):
        pr = rnd.choices(props, weights)[0]
        x, y = rnd.randrange(24, W - 24 - pr.width), rnd.randrange(24, H - 24 - pr.height)
        if abs(x + pr.width // 2 - cx) < 50 and abs(y + pr.height // 2 - cy) < 70 and rnd.random() < 0.8: continue   # keep the fighting area calmer
        g.alpha_composite(tone(pr, 0.8, (1.0, 0.9, 0.95)), (x, y))
    for _ in range(14):   # thin ember cracks
        x, y = rnd.randrange(20, W - 20), rnd.randrange(20, H - 20)
        for _ in range(rnd.randrange(4, 10)):
            g.putpixel((x, y), (255, 120, 40, 255)); x += rnd.choice([-1, 0, 1, 1]); y += rnd.choice([0, 1, 1, -1])
            x = max(18, min(W - 19, x)); y = max(18, min(H - 19, y))
    save(g, name)
build_ground(15 * 16, 33 * 16, 7, 'ground.png')   # 15x33 tiles: tall phones included
build_ground(33 * 16, 15 * 16, 9, 'ground-wide.png')  # landscape
print('ok', len(os.listdir(out)), 'files')
