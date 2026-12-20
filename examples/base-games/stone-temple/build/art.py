"""Pictures of Stone Temple, cut from the Ninja Adventure pack (CC0): the rooms (one picture per level, drawn from
its terrain), the things that move or change, the ninja and the menus. Only files under art/ are read."""
import os, io, base64
from PIL import Image, ImageDraw, ImageEnhance
from model import *

HERE = os.path.dirname(os.path.abspath(__file__))
PK = os.environ.get('PK', os.path.join(HERE, '..', 'art') + '/')
USED = set()
_cache = {}


def op(f):
    USED.add(f)
    if f not in _cache: _cache[f] = Image.open(PK + f).convert('RGBA')
    return _cache[f]


TS = 'Backgrounds/Tilesets/'
def tile(f, x, y, w=1, h=1): return op(TS + f).crop((int(x * 16), int(y * 16), int((x + w) * 16), int((y + h) * 16)))


def tint(im, rgb, k=1.0):
    """Multiply a picture by a colour (k: how much), keeping its alpha."""
    r, g, b, a = im.split()
    base = Image.merge('RGB', (r, g, b))
    col = Image.new('RGB', im.size, rgb)
    from PIL import ImageChops
    mixed = Image.blend(base, ImageChops.multiply(base, col), k)
    out = mixed.convert('RGBA'); out.putalpha(a); return out


def bright(im, f):
    r, g, b, a = im.split(); rgb = ImageEnhance.Brightness(Image.merge('RGB', (r, g, b))).enhance(f).convert('RGBA'); rgb.putalpha(a); return rgb


def grey(im, f=0.35):
    r, g, b, a = im.split(); rgb = ImageEnhance.Color(Image.merge('RGB', (r, g, b))).enhance(0).convert('RGBA')
    rgb = bright(rgb, f); rgb.putalpha(a); return rgb


# ---------- worlds: the look of each group of six rooms
# wall: (sheet, single-column x, block x0, block columns, top row) for a raised block with a front face
WORLDS = {
    1: dict(name='Sandstone Court', floor=[('TilesetTemple.png', 5, 1), ('TilesetTemple.png', 6, 1)], wall=('TilesetTemple.png', 0, 1, 3, 6), wtint=None,
            exit=('TilesetElement.png', 6, 11), void=(26, 20, 22), music='12 - Temple'),
    2: dict(name='Sunken Halls', floor=[('Interior/TilesetInteriorFloor.png', 16, 14), ('Interior/TilesetInteriorFloor.png', 17, 15)], wall=('TilesetTemple.png', 0, 1, 3, 6), wtint=(150, 175, 150),
            exit=('TilesetElement.png', 9, 11), void=(16, 18, 20), music='30 - Ruins'),
    3: dict(name='Frost Shrine', floor=[('TilesetTemple.png', 9, 0), ('TilesetTemple.png', 9, 0)], wall=('TilesetRelief.png', 0, 1, 3, 0), wtint=None,
            exit=('TilesetElement.png', 7, 11), void=(18, 24, 34), music='18 - Aquatic'),
    4: dict(name='Shadow Sanctum', floor=[('Interior/TilesetInteriorFloor.png', 12, 13), ('Interior/TilesetInteriorFloor.png', 13, 14)], wall=('TilesetTemple.png', 0, 1, 3, 6), wtint=(140, 120, 170),
            exit=('TilesetElement.png', 8, 11), void=(14, 10, 20), music='40 - Crypt'),
}


def wall_tile(w, up, down, left, right):
    sheet, sx, bx, ncol, ty = w['wall']
    if not left and not right: cx = sx
    elif not left: cx = bx
    elif not right: cx = bx + ncol - 1
    else: cx = bx + 1
    def piece(row): return tile(sheet, cx, ty + row)
    if not up and not down:
        im = Image.new('RGBA', (16, 16)); im.paste(piece(0).crop((0, 0, 16, 8)), (0, 0)); im.paste(piece(2).crop((0, 8, 16, 16)), (0, 8)); out = im
    elif not up: out = piece(0)
    elif not down: out = piece(2)
    else: out = piece(1)
    if w['wtint']: out = tint(out, w['wtint'], 0.85)
    return out


def hole_tile(up, down, left, right):
    h = 1 if left and right else 0 if right else 2 if left else 3
    v = 1 if up and down else 0 if down else 2 if up else 3
    return tile('TilesetHole.png', h, v)


def ice_tile(up, down, left, right):
    return tile('TilesetFloor.png', 6, 22)


def arrow_tile(d):
    """A one-way tile: a wooden chevron (Ui/Theme/Theme Wood) with a dark shadow, pointing the way it may be crossed."""
    a = op('Ui/Theme/Theme Wood/arrow_left.png')  # points left
    a = {4: a, 2: a.transpose(Image.FLIP_LEFT_RIGHT), 1: a.transpose(Image.ROTATE_270), 3: a.transpose(Image.ROTATE_90)}[d]
    sh = tint(a, (20, 12, 10), 1.0)
    im = Image.new('RGBA', (16, 16)); d0 = ImageDraw.Draw(im); d0.rectangle((1, 1, 14, 14), fill=(40, 26, 20, 70))
    im.alpha_composite(sh, (0, 1)); im.alpha_composite(bright(a, 1.15), (0, 0)); return im


def room_picture(T, world):
    """The still part of a room (floor, walls, pits, ice, one-way tiles, stairs), 16 px a cell."""
    w = WORLDS[world]
    im = Image.new('RGBA', (COLS * 16, ROWS * 16), w['void'] + (255,))
    t = lambda x, y: T[y * COLS + x + 1] if 0 <= x < COLS and 0 <= y < ROWS else VOID
    solid = lambda v: v in (WALL,)
    for y in range(ROWS):
        for x in range(COLS):
            v = t(x, y)
            if v == VOID: continue
            f = w['floor'][(x + y) % 2]
            im.paste(tile(*f), (x * 16, y * 16))
    for y in range(ROWS):
        for x in range(COLS):
            v = t(x, y); P = (x * 16, y * 16)
            if v == WALL:
                im.alpha_composite(wall_tile(w, t(x, y - 1) == WALL, t(x, y + 1) == WALL, t(x - 1, y) == WALL, t(x + 1, y) == WALL), P)
            elif v == HOLE:
                im.paste(hole_tile(t(x, y - 1) == HOLE, t(x, y + 1) == HOLE, t(x - 1, y) == HOLE, t(x + 1, y) == HOLE), P)
            elif v == ICE:
                im.paste(ice_tile(0, 0, 0, 0), P)
            elif v in ARROW_DIR:
                im.alpha_composite(arrow_tile(ARROW_DIR[v]), P)
            elif v == EXIT:
                im.alpha_composite(tile(*w['exit']), P)
    # a soft shadow under the walls on the floor below them
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
    for y in range(ROWS):
        for x in range(COLS):
            if t(x, y) == WALL and t(x, y + 1) not in (WALL, VOID):
                d.rectangle((x * 16, y * 16 + 16, x * 16 + 15, y * 16 + 18), fill=(0, 0, 0, 60))
    im.alpha_composite(sh)
    return im
