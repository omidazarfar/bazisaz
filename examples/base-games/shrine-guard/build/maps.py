"""Map pictures from the pack's tilesets: grass, the road (two cells wide around each path line, joined by an
autotile), trees and rocks where nothing stands, the stone pads of the spots, the cave the foes come from and the
shrine they go to. Also `check_map` (spots off the road, near it) and an ASCII preview: python3 build/maps.py"""
import random, math
from PIL import Image, ImageDraw
from art import op, tile, bright, tint, TS
from data import *

# the floor sheet holds six lands, 11 x 7 tiles each; the road is the "inside" of its autotile
LAND = {'sand': (0, 0), 'pink': (11, 0), 'lime': (0, 7), 'green': (11, 7), 'snow': (0, 14), 'burnt': (11, 14)}


def road_cells(paths):
    """Cells of the road: every cell whose centre is within half a cell (Chebyshev) of a path line."""
    cells = set()
    for name, pts in paths.items():
        if name == 'F': continue
        for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
            for cx in range(-1, COLS + 1):
                for cy in range(-3, ROWS + 3):
                    mx, my = cx + 0.5, cy + 0.5
                    if x1 == x2:   # vertical
                        if abs(mx - x1) <= 0.5 and min(y1, y2) - 0.5 <= my <= max(y1, y2) + 0.5: cells.add((cx, cy))
                    else:
                        if abs(my - y1) <= 0.5 and min(x1, x2) - 0.5 <= mx <= max(x1, x2) + 0.5: cells.add((cx, cy))
    return cells


def path_length(pts):
    return sum(abs(x2 - x1) + abs(y2 - y1) for (x1, y1), (x2, y2) in zip(pts, pts[1:])) * CELL


def dist_to_path(x, y, pts):
    best = 1e9
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        ax, ay, bx, by = px(x1), py(y1), px(x2), py(y2)
        L = (bx - ax) ** 2 + (by - ay) ** 2
        t = 0 if L == 0 else max(0, min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L))
        best = min(best, math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y))
    return best


def spot_centre(s):
    return px(s[0] + 1), py(s[1] + 1)


def check_map(M):
    road = road_cells(M['paths']); bad = []
    used = set()
    for i, s in enumerate(M['spots'], 1):
        cs = {(s[0] + a, s[1] + b) for a in (0, 1) for b in (0, 1)}
        if cs & road: bad.append(f'spot {i} {s} is on the road')
        if cs & used: bad.append(f'spot {i} {s} overlaps another spot')
        if not all(0 <= c < COLS and 0 <= r < ROWS for c, r in cs): bad.append(f'spot {i} {s} is off the map')
        used |= cs
        cx, cy = spot_centre(s)
        d = min(dist_to_path(cx, cy, p) for k, p in M['paths'].items() if k != 'F')
        if d > 150: bad.append(f'spot {i} {s} is {d:.0f} px from the road')
    return bad


def preview(M):
    road = road_cells(M['paths']); rows = []
    spot = {}
    for i, s in enumerate(M['spots'], 1):
        for a in (0, 1):
            for b in (0, 1): spot[(s[0] + a, s[1] + b)] = str(i % 10) if i < 10 else chr(ord('a') + i - 10)
    for r in range(ROWS):
        rows.append(''.join(spot.get((c, r), '#' if (c, r) in road else '.') for c in range(COLS)))
    return '\n'.join(rows)


def autotile(land, cells, W, H, rnd, tuft=0.25, x0=0, y0=0):
    """Paint grass with the road cells (an autotile of the floor sheet). Cells are (c, r) with c in x0..x0+W."""
    ox, oy = LAND[land]
    F = op(TS + 'TilesetFloor.png')
    f = lambda x, y: F.crop(((x + ox) * 16, (y + oy) * 16, (x + ox) * 16 + 16, (y + oy) * 16 + 16))
    plain = Image.new('RGBA', (16, 16), F.getpixel(((2 + ox) * 16 + 4, (5 + oy) * 16 + 2)))
    tufts = [f(x, 5) for x in range(5)]
    G = Image.new('RGBA', (W * 16, H * 16))
    for j in range(H):
        for i in range(W):
            c, r = i + x0, j + y0
            if (c, r) not in cells:
                G.paste(rnd.choice(tufts) if rnd.random() < tuft else plain, (i * 16, j * 16)); continue
            n, e, s, w = ((c, r - 1) in cells, (c + 1, r) in cells, (c, r + 1) in cells, (c - 1, r) in cells)
            if n and e and s and w:
                ne, se, sw, nw = ((c + 1, r - 1) in cells, (c + 1, r + 1) in cells, (c - 1, r + 1) in cells, (c - 1, r - 1) in cells)
                if not se: t = (5, 1)
                elif not sw: t = (6, 1)
                elif not ne: t = (5, 2)
                elif not nw: t = (6, 2)
                else: t = (1, 1)
            else:
                t = ({(False, True, True, False): (0, 0), (False, True, True, True): (1, 0), (False, False, True, True): (2, 0),
                      (True, True, True, False): (0, 1), (True, False, True, True): (2, 1),
                      (True, True, False, False): (0, 2), (True, True, False, True): (1, 2), (True, False, False, True): (2, 2)}
                     .get((n, e, s, w), (1, 1)))
            G.paste(f(*t), (i * 16, j * 16))
    return G


# scenery stamps (sheet, x, y, w, h in tiles)
ST = {'N': 'TilesetNature.png', 'H': 'TilesetHouse.png', 'V': 'TilesetVillageAbandoned.png', 'R': 'TilesetRelief.png'}
def stamp(s, x, y, w, h): return tile(ST[s], x, y, w, h)

DECOR = {
    'lime': dict(trees=[('N', 0, 2, 4, 3), ('N', 4, 2, 4, 3), ('N', 0, 0, 2, 2), ('N', 6, 0, 2, 2), ('N', 12, 2, 4, 3)],
                 small=[('N', x, 10, 1, 1) for x in (0, 1, 3, 4, 5)] + [('N', x, 11, 1, 1) for x in (0, 1, 2, 3, 6)],
                 rocks=[('N', 12, 5, 4, 3), ('N', 2, 8, 2, 2)], props=[('H', 0, 0, 4, 3), ('H', 4, 0, 4, 3), ('N', 11, 8, 1, 3)]),
    'snow': dict(trees=[('N', 4, 5, 4, 3), ('N', 8, 5, 4, 3), ('N', 8, 0, 2, 2), ('N', 10, 0, 2, 2), ('N', 8, 2, 4, 3)],
                 small=[('N', x, y, 1, 1) for x, y in ((5, 12), (10, 12), (10, 13), (4, 12), (8, 13), (9, 13))],
                 rocks=[('N', 0, 12, 2, 2), ('N', 2, 12, 2, 2)], props=[('H', 0, 11, 3, 3), ('H', 3, 11, 3, 3)]),
    'burnt': dict(trees=[('N', 0, 5, 4, 3), ('N', 4, 0, 2, 2)],
                  small=[('N', x, y, 1, 1) for x, y in ((17, 17), (18, 17), (19, 17), (15, 18), (16, 18), (17, 18))],
                  rocks=[('N', 16, 5, 4, 3), ('N', 15, 14, 2, 2), ('N', 17, 14, 4, 3), ('N', 0, 8, 2, 2)],
                  props=[('V', 12, 6, 4, 5), ('V', 16, 5, 4, 5), ('V', 4, 0, 4, 3)]),
}


def map_picture(m, extra=6, seed=None):
    """The whole map as one picture in pack pixels: the 15 x 21 grid plus `extra` rows of grass above and below
    (a tall phone shows more than the design). Returns (picture, rows above)."""
    M = MAPS[m]; rnd = random.Random(seed if seed is not None else 1000 + m)
    # the road goes on up out of the picture (a tall phone shows what is above the map)
    road = road_cells({k: [(p[0][0], -extra - 2)] + p for k, p in M['paths'].items()})
    H = ROWS + 2 * extra
    G = autotile(M['land'], road, COLS, H, rnd, x0=0, y0=-extra)
    D = DECOR[M['land']]
    busy = set(road)
    for s in M['spots']:
        busy |= {(s[0] + a, s[1] + b) for a in range(-1, 3) for b in range(-1, 3)}
    # the cave mouths (top) and the shrine (bottom) keep their places free
    for k, pts in M['paths'].items():
        x, y = pts[0]; busy |= {(x + a, y + b) for a in range(-3, 3) for b in range(-3, 4)}
        x, y = pts[-1]; busy |= {(x + a, y + b) for a in range(-3, 3) for b in range(-6, 1)}
    things = []
    def free(c, r, w, h, pad=0):
        return not any((c + a, r + b) in busy for a in range(-pad, w + pad) for b in range(-pad, h + pad))
    def put(st, c, r):
        w, h = st[3], st[4]; things.append((st, c, r)); busy.update({(c + a, r + b) for a in range(w) for b in range(h)})
    # a few houses or ruins, then trees and rocks, then small plants
    for st in D['props']:
        for _ in range(60):
            c, r = rnd.randrange(-1, COLS - 1), rnd.randrange(-extra, ROWS + extra - 2)
            if free(c, r, st[3], st[4], 1): put(st, c, r); break
    cells = [(c, r) for r in range(-extra - 1, ROWS + extra) for c in range(-2, COLS)]
    rnd.shuffle(cells)
    for c, r in cells:
        outside = r < 0 or r >= ROWS - 1 or c <= 0 or c >= COLS - 2
        if rnd.random() > (0.55 if outside else 0.10): continue
        st = rnd.choice(D['trees'] * 2 + D['rocks'])
        if free(c, r, st[3], st[4]): put(st, c, r)
    for _ in range(260):
        st = rnd.choice(D['small']); c, r = rnd.randrange(0, COLS), rnd.randrange(-extra, ROWS + extra)
        if free(c, r, 1, 1): put(st, c, r)
    things.sort(key=lambda t: t[2] + t[0][4])
    for st, c, r in things:
        G.alpha_composite(stamp(*st), (c * 16, (r + extra) * 16)) if c >= 0 else G.alpha_composite(stamp(*st).crop((-c * 16, 0, st[3] * 16, st[4] * 16)), (0, (r + extra) * 16))
    return G, extra


if __name__ == '__main__':
    for m, M in MAPS.items():
        print(f'map {m} {M["name"]}: ' + ', '.join(f'path {k} {path_length(p) / CELL:.0f} cells' for k, p in M['paths'].items()))
        for b in check_map(M): print('  PROBLEM', b)
        print(preview(M)); print()
