#!/usr/bin/env python3
"""Cuts the green-village and pixel-space kits out of sparklinlabs/superpowers-asset-packs (CC0, commit e8674a0; packs ninja-adventure and
space-shooter, artist Pixel-boy). usage: python3 -I scripts/kits/build-green-village-and-pixel-space.py <checkout> [assets/kits]"""
import sys, random, os
from PIL import Image
root = sys.argv[1]; base = (sys.argv[2] if len(sys.argv) > 2 else 'assets/kits') + '/'
NA, SS = root + '/ninja-adventure/', root + '/space-shooter/'
def img(p): return Image.open(p).convert('RGBA')
def trim(im): b = im.getbbox(); return im.crop(b) if b else im
def tone(im, k, tint=(1, 1, 1)):
    o = im.copy(); px, po = im.load(), o.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a: po[x, y] = (min(255, int(r * k * tint[0])), min(255, int(g * k * tint[1])), min(255, int(b * k * tint[2])), a)
    return o
def recolour(im, light, to):
    o = im.copy(); px, po = im.load(), o.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a and abs(r - light[0]) + abs(g - light[1]) + abs(b - light[2]) < 40: po[x, y] = (*to, a)
    return o
def nine(b, c, W, H):
    o = Image.new('RGBA', (W, H)); bw, bh = b.size
    for (sx, sy, dx, dy) in [(0, 0, 0, 0), (bw - c, 0, W - c, 0), (0, bh - c, 0, H - c), (bw - c, bh - c, W - c, H - c)]: o.paste(b.crop((sx, sy, sx + c, sy + c)), (dx, dy))
    for x in range(c, W - c): o.paste(b.crop((bw // 2, 0, bw // 2 + 1, c)), (x, 0)); o.paste(b.crop((bw // 2, bh - c, bw // 2 + 1, bh)), (x, H - c))
    for y in range(c, H - c): o.paste(b.crop((0, bh // 2, c, bh // 2 + 1)), (0, y)); o.paste(b.crop((bw - c, bh // 2, bw, bh // 2 + 1)), (W - c, y))
    mid = b.getpixel((bw // 2, bh // 2))
    for y in range(c, H - c):
        for x in range(c, W - c): o.putpixel((x, y), mid)
    return o
bubble = img(NA + 'hud/dialogue-bubble.png'); cream = bubble.getpixel((158, 30))[:3]; panel0 = nine(bubble, 8, 32, 32)
def ui(out, panel, button, card):
    recolour(panel0, cream, panel).save(out + 'panel.png'); recolour(panel0, cream, button).save(out + 'button.png'); recolour(panel0, cream, card).save(out + 'card.png')
    img(NA + 'hud/faceset-box.png').save(out + 'slot.png')
def col(sheet, n=4, c=0): return [sheet.crop((c * 16, r * 16, c * 16 + 16, r * 16 + 16)) for r in range(n)]
def frames(out, name, sheet): [fr.save(out + f'{name}-{i}.png') for i, fr in enumerate(col(sheet))]

# ---------- green-village ----------
out = base + 'green-village/'; os.makedirs(out, exist_ok=True)
for name, f in [('hero', 'characters/25.png'), ('enemy-basic', 'monsters/18.png'), ('enemy-fast', 'monsters/9.png'), ('enemy-shooter', 'monsters/3.png'), ('enemy-heavy', 'monsters/14.png'), ('boss', 'monsters/8.png')]: frames(out, name, img(NA + f))
img(NA + 'items/kunai.png').save(out + 'shot-0.png'); img(NA + 'items/fireball.png').save(out + 'shot-enemy-0.png')
for n, f in [('pickup-0', 'items/gold-coin.png'), ('pickup-heart', 'items/heart.png'), ('hazard-0', 'items/ice-spike.png'), ('obstacle-0', 'items/jar.png')] : img(NA + f).save(out + n + '.png')
for n in ['fire', 'ice', 'plant', 'rock', 'thunder']: img(NA + f'items/scroll-{n}.png').save(out + f'icon-{n}.png')
ui(out, (255, 246, 226), (96, 170, 80), (255, 238, 205))
ts = img(NA + 'background-elements/tileset.png')
grass = ts.crop((194, 258, 206, 270)); flower_tile = ts.crop((210, 258, 222, 270))   # 12 px interiors: the tile edges carry a dark line
props = {'bush': trim(ts.crop((0, 160, 32, 192))), 'pine': trim(ts.crop((96, 160, 128, 192))), 'flower': trim(ts.crop((16, 128, 32, 144))), 'tuft': trim(ts.crop((0, 128, 16, 144))), 'stump': trim(ts.crop((145, 129, 161, 145)))}
for n, p in props.items(): p.save(out + f'prop-{n}.png')
def village(W, H, seed, name):
    g = Image.new('RGBA', (W, H)); rnd = random.Random(seed)
    for y in range(0, H, 12):
        for x in range(0, W, 12): g.paste(flower_tile if rnd.random() < 0.08 else grass, (x, y))
    keys = ['bush', 'pine', 'flower', 'flower', 'tuft', 'tuft', 'stump']
    for _ in range(40):
        p = props[rnd.choice(keys)]; x, y = rnd.randrange(8, W - 8 - p.width), rnd.randrange(8, H - 8 - p.height)
        if abs(x - W // 2) < 40 and abs(y - H // 2) < 60 and p.width > 16: continue
        g.alpha_composite(p, (x, y))
    g.save(out + name)
village(15 * 16, 33 * 16, 3, 'ground.png'); village(33 * 16, 15 * 16, 4, 'ground-wide.png')

# ---------- pixel-space ----------
out = base + 'pixel-space/'; os.makedirs(out, exist_ok=True)
for name, f in [('hero', 'ships/3.png'), ('enemy-basic', 'ships/2.png'), ('enemy-fast', 'ships/6.png'), ('enemy-shooter', 'ships/4.png'), ('enemy-heavy', 'ships/1.png'), ('boss', 'ships/8.png')]: img(SS + f).save(out + f'{name}-0.png')
img(SS + 'shots/11.png').save(out + 'shot-0.png'); img(SS + 'shots/3.png').save(out + 'shot-enemy-0.png')
gem = img(SS + 'items/gem-3.png'); [gem.crop((i * 20, 0, i * 20 + 20, 20)).save(out + f'pickup-{i}.png') for i in range(4)]
img(SS + 'hud/life-full.png').save(out + 'pickup-heart.png'); img(SS + 'backgrounds/meteor-1.png').save(out + 'hazard-0.png'); img(SS + 'items/crate-1.png').save(out + 'obstacle-0.png')
for i in range(1, 6): img(SS + f'items/power-up-{i}.png').save(out + f'icon-{i}.png')
for n, f in [('planet-a', 'planet-1'), ('planet-b', 'planet-2'), ('moon', 'moon'), ('star', 'star-1'), ('meteor', 'meteor-3')]: img(SS + f'backgrounds/{f}.png').save(out + f'prop-{n}.png')
ui(out, (24, 22, 58), (72, 40, 150), (34, 28, 78))
def space(W, H, seed, name):
    bg = img(SS + 'backgrounds/1.png'); g = Image.new('RGBA', (W, H)); rnd = random.Random(seed)
    for y in range(0, H, bg.height):
        for x in range(0, W, bg.width): g.paste(bg.crop((0, 0, min(bg.width, W - x), min(bg.height, H - y))), (x, y))
    for n in ['planet-a', 'planet-b', 'moon', 'star', 'meteor']:
        p = img(out + f'prop-{n}.png'); x, y = rnd.randrange(8, W - 8 - p.width), rnd.randrange(8, H - 8 - p.height); g.alpha_composite(tone(p, 0.8), (x, y))
    g.save(out + name)
space(15 * 16, 33 * 16, 5, 'ground.png'); space(33 * 16, 15 * 16, 6, 'ground-wide.png')
print('ok')
