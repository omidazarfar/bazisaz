"""Every picture of Star Hopper, cut from Kenney's Platformer Pack Redux (CC0). Run inside build.py (exec).
Names: t-<set>-<piece> terrain, h-* hero, e-* enemies, i-* items, d-* decor, u-* interface, bg-* backgrounds."""
from PIL import Image, ImageDraw, ImageEnhance, ImageChops

TL = 'PNG/Tiles/'
IT = 'PNG/Items/'
EN = 'PNG/Enemies/'
HD = 'PNG/HUD/'


def trim(im, box=None):
    return im.crop(box or im.getbbox())


def bright(im, f):
    r, g, b, a = im.split(); rgb = ImageEnhance.Brightness(Image.merge('RGB', (r, g, b))).enhance(f).convert('RGBA'); rgb.putalpha(a); return rgb


def grey(im, f=0.9, alpha=0.55):
    r, g, b, a = im.split(); rgb = ImageEnhance.Color(Image.merge('RGB', (r, g, b))).enhance(0).convert('RGBA')
    rgb = bright(rgb, f); rgb.putalpha(a.point(lambda v: int(v * alpha))); return rgb


def tint(im, rgb, k=1.0):
    r, g, b, a = im.split()
    base = Image.merge('RGB', (r, g, b))
    mixed = Image.blend(base, ImageChops.multiply(base, Image.new('RGB', im.size, rgb)), k)
    out = mixed.convert('RGBA'); out.putalpha(a); return out


def same_canvas(ims, align='bottom'):
    """Pads pictures to one size (centred across, on the bottom) so an animation does not jump."""
    W = max(i.width for i in ims); H = max(i.height for i in ims)
    out = []
    for im in ims:
        c = Image.new('RGBA', (W, H)); c.alpha_composite(im, ((W - im.width) // 2, H - im.height if align == 'bottom' else (H - im.height) // 2)); out.append(c)
    return out


# ---------------------------------------------------------------- terrain: one set per world look
TERRAIN = {}   # set -> {'auto': [16 asset ids], 'half': (left, mid, right, single) images}
for s, pre in (('grass', 'grass'), ('sand', 'sand'), ('snow', 'snow'), ('stone', 'stone')):
    G = f'PNG/Ground/{s.capitalize()}/'
    for piece in ('', 'Mid', 'Left', 'Right', 'Center'):
        add(f't-{s}{piece.lower()}', op(G + pre + piece + '.png'))
    auto = []
    for b in range(16):   # neighbours: 1 up, 2 right, 4 down, 8 left
        if b & 1: auto.append(f't-{s}center')
        elif b & 2 and b & 8: auto.append(f't-{s}mid')
        elif b & 2: auto.append(f't-{s}left')
        elif b & 8: auto.append(f't-{s}right')
        else: auto.append(f't-{s}')
    half = [op(G + pre + n + '.png') for n in ('Half_left', 'Half_mid', 'Half_right', 'Half')]
    TERRAIN[s] = {'auto': auto, 'half': [trim(h, (0, 0, 128, 74)) for h in half]}

add('t-crate', op(TL + 'boxCrate.png'))
add('t-brick', op(TL + 'brickBrown.png'))
add('t-brickgrey', op(TL + 'brickGrey.png'))
add('t-lock', op(TL + 'lockYellow.png'))
add('t-water', op(TL + 'water.png')); add('t-watertop', op(TL + 'waterTop_low.png'))
add('t-lava', op(TL + 'lava.png')); add('t-lavatop', op(TL + 'lavaTop_low.png'))
LIQ = {'~': ['t-watertop', 't-water'], 'L': ['t-lavatop', 't-lava']}
add('t-bridge', trim(op(TL + 'bridgeA.png'), (0, 0, 128, 46)))
add('t-spikes', trim(op(TL + 'spikes.png'), (0, 64, 128, 128)))
add('t-spring', trim(op(TL + 'spring.png'), (0, 62, 128, 128)))
add('t-sprung', trim(op(TL + 'sprung.png'), (0, 36, 128, 128)))
crum = op(TL + 'brickBrown.png')
add('t-crumble', crum)
cr2 = crum.copy(); d = ImageDraw.Draw(cr2)
for seg in [((30, 0), (52, 40), (40, 70), (64, 128)), ((100, 0), (84, 50), (96, 128))]:
    d.line(seg, fill=(90, 58, 30, 255), width=5)
add('t-crumble2', cr2)


def platform_picture(s, n):
    """A run of n half tiles: left, middle..., right (one cell: the single half)."""
    key = f'p-{s}-{n}'
    if key in A: return key
    L, M, R, S1 = TERRAIN[s]['half']
    if n == 1: return add(key, S1, 0.5)
    im = Image.new('RGBA', (128 * n, 74))
    for i in range(n): im.alpha_composite(L if i == 0 else R if i == n - 1 else M, (128 * i, 0))
    return add(key, im, 0.5)


def bridge_picture(n):
    key = f'p-bridge-{n}'
    if key in A: return key
    br = trim(op(TL + 'bridgeA.png'), (0, 0, 128, 46))
    im = Image.new('RGBA', (128 * n, 46))
    for i in range(n): im.alpha_composite(br, (128 * i, 0))
    return add(key, im, 0.5)

# ---------------------------------------------------------------- the hero: Kenney's green alien
P = 'PNG/Players/Variable sizes/Green/alienGreen_'
HERO_FR = dict(zip(['stand', 'walk1', 'walk2', 'jump', 'hit', 'front', 'duck'],
                   same_canvas([op(P + k + '.png') for k in ['stand', 'walk1', 'walk2', 'jump', 'hit', 'front', 'duck']])))
for k, im in HERO_FR.items(): add('h-' + k, im, 0.5)
HERO_SIZE = (56, 78)   # its box; the canvas is 140 x 197

# ---------------------------------------------------------------- enemies
def enemy(name, files, box, scale=0.5):
    ims = [trim(op(EN + f + '.png'), box) for f in files]
    for f, im in zip(files, ims): add('e-' + f, im, scale)
    return ['e-' + f for f in files]

E_SLIME = enemy('slime', ['slimeGreen', 'slimeGreen_move', 'slimeGreen_hit'], (12, 60, 116, 128))
E_SLIMEB = enemy('slimeb', ['slimeBlue', 'slimeBlue_move', 'slimeBlue_hit'], (12, 60, 116, 128))
E_FLY = enemy('fly', ['fly', 'fly_move', 'fly_dead'], (5, 25, 123, 107))
E_BEE = enemy('bee', ['bee', 'bee_move', 'bee_dead'], (8, 22, 120, 110))
E_SNAIL = enemy('snail', ['snail', 'snail_move', 'snail_shell'], (9, 56, 119, 128))
E_MOUSE = enemy('mouse', ['mouse', 'mouse_move', 'mouse_dead'], (10, 65, 117, 128))
E_SAW = enemy('saw', ['saw', 'saw_move'], (7, 7, 121, 121))
E_BOSS = enemy('boss', ['barnacle', 'barnacle_attack', 'barnacle_dead'], (18, 23, 110, 128), scale=1.0)
E_FROG = enemy('frog', ['frog', 'frog_move'], (9, 31, 119, 128))
add('e-fireball', trim(op('PNG/Particles/fireball.png')))

# ---------------------------------------------------------------- items
add('i-coin', trim(op(IT + 'coinGold.png')), 0.6)
star = trim(op(IT + 'star.png'))
add('i-star', star, 0.8)
add('i-stardim', grey(star, 1.0, 0.45), 0.8)
add('i-heart', trim(op(HD + 'hudHeart_full.png')), 0.5)
add('i-key', trim(op(IT + 'keyYellow.png')), 0.6)
for c in ('Green', 'Yellow'):
    for k in ('1', '2', '_down'):
        add(f'i-flag{c.lower()}{k}', op(IT + f'flag{c}{k}.png'), 0.6)
add('i-exitsign', op(TL + 'signExit.png'), 0.6)
add('i-sign', op(TL + 'sign.png'), 0.6)
add('i-brickbit', op('PNG/Particles/brickBrown.png'))

# ---------------------------------------------------------------- decor by world look
DECOR = {}
for k, f, crop in (('bush', 'bush', (0, 51, 128, 128)), ('grass', 'grass', (34, 60, 94, 128)), ('mushr', 'mushroomRed', (28, 73, 100, 128)),
                   ('mushb', 'mushroomBrown', None), ('fence', 'fence', (0, 33, 128, 128)), ('cactus', 'cactus', (27, 24, 102, 128)),
                   ('rock', 'rock', (0, 55, 128, 128)), ('plant', 'plantPurple', (11, 71, 117, 128)), ('snowpile', 'snow', (2, 99, 127, 128)),
                   ('signr', 'signRight', None), ('chain', 'chain', None), ('window', 'window', None)):
    im = op(TL + f + '.png'); im = trim(im, crop) if crop else trim(im)
    DECOR[k] = (add('d-' + k, im, 0.5), im.width // 2, im.height // 2)
for k in ('torch1', 'torch2', 'torchOff'):
    add('d-' + k, trim(op(TL + k + '.png'), (41, 12, 87, 116)), 0.6)

# ---------------------------------------------------------------- interface
def plain_box(f, fill_from=(20, 64)):
    """A pack box with its middle sign painted over in its own colour: a button or panel for nine-slicing."""
    im = op(TL + f + '.png'); px = im.load(); col = px[fill_from]
    d = ImageDraw.Draw(im); d.rectangle((22, 22, 105, 105), fill=col)
    return im
add('u-yellow', plain_box('boxItem'))
add('u-green', plain_box('lockGreen'))
add('u-blue', plain_box('lockBlue'))
add('u-red', plain_box('lockRed'))
add('u-crate', op(TL + 'boxCrate.png'))
add('u-lock', trim(op(TL + 'lockYellow.png')), 0.5)
add('u-heart', trim(op(HD + 'hudHeart_full.png')), 0.5)
add('u-heart0', trim(op(HD + 'hudHeart_empty.png')), 0.5)
add('u-coin', trim(op(HD + 'hudCoin.png')), 0.5)
add('u-key', trim(op(HD + 'hudKey_yellow.png')), 0.5)
add('u-key0', trim(op(HD + 'hudKey_yellow_empty.png')), 0.5)
add('u-face', trim(op(HD + 'hudPlayer_green.png')), 0.6)
board = trim(op(TL + 'signRight.png'), (9, 4, 118, 64))   # the arrow board of the sign, without its post


def silhouette(im, fill=(255, 255, 255, 255), edge=(90, 58, 26, 255), grow=7):
    """The shape of a picture in one colour with an outline: a clear icon for a button."""
    from PIL import ImageFilter
    a = im.split()[3].point(lambda v: 255 if v > 90 else 0)
    pad = grow + 2
    big = Image.new('L', (im.width + 2 * pad, im.height + 2 * pad)); big.paste(a, (pad, pad))
    out = Image.new('RGBA', big.size, (0, 0, 0, 0))
    out.paste(Image.new('RGBA', big.size, edge), (0, 0), big.filter(ImageFilter.MaxFilter(2 * grow + 1)))
    out.paste(Image.new('RGBA', big.size, fill), (0, 0), big)
    return out
def triangle(w=110, h=120, k=4):
    """A rounded white triangle with the pack's brown edge, pointing right (the pack has no interface arrows)."""
    big = Image.new('RGBA', (w * k, h * k)); d = ImageDraw.Draw(big)
    m = 10 * k
    pts = [(m, m), (w * k - m, h * k // 2), (m, h * k - m)]
    d.polygon(pts, fill=(90, 58, 26, 255)); d.line(pts + [pts[0]], fill=(90, 58, 26, 255), width=14 * k, joint='curve')
    inner = [(m + 9 * k, m + 16 * k), (w * k - m - 18 * k, h * k // 2), (m + 9 * k, h * k - m - 16 * k)]
    d.polygon(inner, fill=(255, 255, 255, 255)); d.line(inner + [inner[0]], fill=(255, 255, 255, 255), width=6 * k, joint='curve')
    return big.resize((w, h), Image.LANCZOS)
def disc(d=160, k=4):
    """A round touch button: white with the pack's brown rim (the pack has no buttons)."""
    big = Image.new('RGBA', (d * k, d * k)); dr = ImageDraw.Draw(big)
    dr.ellipse((2 * k, 2 * k, (d - 2) * k, (d - 2) * k), fill=(90, 58, 26, 255))
    dr.ellipse((9 * k, 9 * k, (d - 9) * k, (d - 9) * k), fill=(255, 255, 255, 255))
    return big.resize((d, d), Image.LANCZOS)
add('u-disc', disc())
arrow = triangle()
add('u-right', arrow)
add('u-left', arrow.transpose(Image.FLIP_LEFT_RIGHT))
add('u-up', arrow.rotate(90, expand=True))
# star rows for the level cards: 0..3 lit
for k in range(4):
    row = Image.new('RGBA', (3 * 66, 62))
    for i in range(3): row.alpha_composite(star if i < k else grey(star, 1.0, 0.4), (i * 66, 0))
    add(f'u-stars{k}', row, 0.5)

# ---------------------------------------------------------------- backgrounds: the pack's skies, a strip of hills cut for a wide screen
BG = {}
for k, f, fac in (('grass', 'colored_grass', 1.0), ('desert', 'colored_desert', 1.0), ('snow', 'blue_land', 1.0), ('shroom', 'blue_shroom', 1.0)):
    im = op('PNG/Backgrounds/' + f + '.png')
    BG[k] = add('bg-' + k, im.crop((0, 300, 1024, 1024)), 0.75)   # 768 x 543: sky to the foot of the hills
# the fort: grey bricks, darkened, as a far wall
wall = Image.new('RGBA', (512, 512))
for x in range(4):
    for y in range(4): wall.alpha_composite(op(TL + 'brickGrey.png'), (x * 128, y * 128))
BG['fort'] = add('bg-fort', bright(wall, 0.42), 0.5)

# ---------------------------------------------------------------- sounds and music (other CC0 packs of the art library)
MUSIC = {'title': sound('m-title', 'prehistoric-platformer/music/theme-2.ogg', True),
         1: sound('m-w1', 'prehistoric-platformer/music/theme-1.ogg', True),
         2: sound('m-w2', 'prehistoric-platformer/music/theme-7.ogg', True),
         3: sound('m-w3', 'prehistoric-platformer/music/theme-3.ogg', True),
         'boss': sound('m-boss', 'rpg-battle-system/music/theme-13.ogg', True)}
sound('s-win', 'medieval-fantasy/sounds/victory-1.ogg')
sound('s-roar', 'medieval-fantasy/sounds/monster-1.ogg')
sound('s-hurt', 'prehistoric-platformer/sound/hit-1.ogg')
sound('s-lose', 'kenney-space-shooter/Bonus/sfx_lose.ogg')
sound('s-crack', 'prehistoric-platformer/sound/wood-2.ogg')
