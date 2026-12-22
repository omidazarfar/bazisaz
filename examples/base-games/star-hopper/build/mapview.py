"""Draws every level whole, from its map, with the pack's pictures: python3 build/mapview.py [n ...]
Writes docs pictures to ../maps/l<n>.png (30 px a cell: half the game's size). Moving things are drawn where they start,
with a thin line for their path. A look at the whole level; the game itself is checked in the lab."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
os.environ.setdefault('PK', os.path.join(HERE, '..', 'art') + '/')
from PIL import Image, ImageDraw
import lib
from levels import LEVELS, WORLDS, FORT

C = 30
OUT = os.path.join(HERE, '..', 'maps')
os.makedirs(OUT, exist_ok=True)


def pic(f, box=None, w=C, h=C):
    im = lib.op(f)
    if box: im = im.crop(box)
    return im.resize((w, h), Image.LANCZOS)


def draw(n, L):
    rows = L['rows']; H = len(rows); W = len(rows[0])
    look = dict(WORLDS[L['world']]); look.update(FORT if L.get('fort') else {})
    t = look['terrain']; T = t.capitalize()
    im = Image.new('RGBA', (W * C, H * C), look['sky'])
    if look['bg'] != 'fort':
        bgf = {'grass': 'colored_grass', 'desert': 'colored_desert', 'snow': 'blue_land'}[look['bg']]
        bg = lib.op(f'PNG/Backgrounds/{bgf}.png').crop((0, 300, 1024, 1024)).resize((384, 272))
        for x in range(0, W * C, 384): im.alpha_composite(bg, (x, H * C - 332))
    else:
        wall = pic('PNG/Tiles/brickGrey.png'); wall = Image.blend(Image.new('RGBA', wall.size, '#2a3140'), wall, 0.4)
        for y in range(H):
            for x in range(W): im.alpha_composite(wall, (x * C, y * C))
    G = f'PNG/Ground/{T}/{t}'
    solid = lambda c, r: 0 <= r < H and 0 <= c < W and rows[r][c] == '#'
    ground = {k: pic(G + k + '.png') for k in ('', 'Mid', 'Left', 'Right', 'Center')}
    half = {k: pic(G + 'Half' + k + '.png', (0, 0, 128, 74), C, 17) for k in ('_left', '_mid', '_right', '')}
    one = {
        'B': pic('PNG/Tiles/boxCrate.png'), 'c': pic('PNG/Tiles/brickBrown.png'), 'D': pic('PNG/Tiles/lockYellow.png'),
        'o': pic('PNG/Items/coinGold.png', (32, 32, 96, 96), 18, 18), '*': pic('PNG/Items/star.png', (33, 35, 95, 94), 26, 25),
        'h': pic('PNG/HUD/hudHeart_full.png', (15, 27, 110, 110), 22, 20), 'k': pic('PNG/Items/keyYellow.png', (23, 38, 106, 90), 26, 16),
        '^': pic('PNG/Tiles/spikes.png', (0, 64, 128, 128), C, 15), 'J': pic('PNG/Tiles/spring.png', (0, 62, 128, 128), C, 15),
        'C': pic('PNG/Items/flagGreen_down.png', None, 30, 38), 'E': pic('PNG/Items/flagYellow1.png', None, 44, 46),
        'P': pic('PNG/Players/Variable sizes/Green/alienGreen_stand.png', None, 28, 39), 't': pic('PNG/Tiles/sign.png'),
        'S': pic('PNG/Enemies/slimeGreen.png', (12, 60, 116, 128), 31, 20), 'b': pic('PNG/Enemies/slimeBlue.png', (12, 60, 116, 128), 31, 20),
        'n': pic('PNG/Enemies/snail.png', (9, 56, 119, 128), 32, 21), 'm': pic('PNG/Enemies/mouse.png', (10, 65, 117, 128), 31, 18),
        'F': pic('PNG/Enemies/fly.png', (5, 25, 123, 107), 31, 22), 'Z': pic('PNG/Enemies/bee.png', (8, 22, 120, 110), 30, 24),
        'w': pic('PNG/Enemies/saw.png', (7, 7, 121, 121), 34, 34), 'f': pic('PNG/Particles/fireball.png', (42, 40, 86, 88), 20, 22),
        '~': pic('PNG/Tiles/water.png'), 'L': pic('PNG/Tiles/lava.png'), 'd': None,
    }
    top = {'~': pic('PNG/Tiles/waterTop_low.png'), 'L': pic('PNG/Tiles/lavaTop_low.png')}
    d = ImageDraw.Draw(im)
    mv = iter(L.get('moves', [])); sw = iter(L.get('saws', [])); fi = iter(L.get('fires', []))
    cells = sorted((c, r) for r in range(H) for c in range(W))
    for c, r in cells:
        ch = rows[r][c]; x, y = c * C, r * C
        if ch == '#':
            if solid(c, r - 1): g = ground['Center']
            elif solid(c - 1, r) and solid(c + 1, r): g = ground['Mid']
            elif solid(c + 1, r): g = ground['Left']
            elif solid(c - 1, r): g = ground['Right']
            else: g = ground['']
            im.alpha_composite(g, (x, y))
        elif ch in '=_':
            if ch == '_': im.alpha_composite(pic('PNG/Tiles/bridgeA.png', (0, 0, 128, 46), C, 11), (x, y))
            else:
                l = c > 0 and rows[r][c - 1] == '='; rr = c + 1 < W and rows[r][c + 1] == '='
                im.alpha_composite(half['_mid' if l and rr else '_left' if rr else '_right' if l else ''], (x, y))
        elif ch == 'M':
            w, axis, dist, sp = next(mv)
            for i in range(w): im.alpha_composite(half['_mid'], (x + i * C, y))
            ex, ey = (x + dist * C, y) if axis == 'x' else (x, y + dist * C)
            d.line((x + w * C // 2, y + 8, ex + w * C // 2, ey + 8), fill='#ffffff', width=2)
        elif ch in '~L':
            im.alpha_composite(one[ch] if r > 0 and rows[r - 1][c] == ch else top[ch], (x, y))
        elif ch == 'w':
            axis, dist, sp = next(sw)
            if dist:
                ex, ey = (x + dist * C, y) if axis == 'x' else (x, y + dist * C)
                d.line((x + 15, y + 15, ex + 15, ey + 15), fill='#ff5050', width=2)
            im.alpha_composite(one['w'], (x - 2, y - 2))
        elif ch == 'f':
            hgt = next(fi)
            im.alpha_composite(top['L'], (x, y))
            d.line((x + 15, y - hgt * C, x + 15, y + 10), fill='#ff9a3c', width=2)
            im.alpha_composite(one['f'], (x + 5, y - hgt * C))
        elif ch in one and one[ch] is not None:
            o = one[ch]
            ox = x + (C - o.width) // 2
            oy = y + C - o.height if ch in 'SbnmCEPJ^t' else y + (C - o.height) // 2
            im.alpha_composite(o, (ox, oy))
            if ch == 'F': d.line((x + 15, y + 15, x + 15, y + 15 + L.get('fly', 3) * C), fill='#ffffff', width=1)
            if ch == 'Z': d.line((x + 15, y + 15, x + 15 + L.get('bee', 4) * C, y + 15), fill='#ffffff', width=1)
    for c in range(0, W, 10):
        d.text((c * C + 2, 2), str(c), fill='#000000')
    out = os.path.join(OUT, f'l{n}.png'); im.convert('RGB').save(out)
    return out


if __name__ == '__main__':
    which = [int(a) for a in sys.argv[1:]] or range(1, len(LEVELS) + 1)
    for n in which: print(draw(n, LEVELS[n - 1]))
