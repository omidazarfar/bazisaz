"""Reading the Ninja Adventure pack (CC0): only files under art/ (or PK) are read, and each read file is noted in USED,
so copy_art.py can copy exactly the used files into art/."""
import os
from PIL import Image, ImageDraw, ImageEnhance, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
PK = os.environ.get('PK', os.path.join(HERE, '..', 'art') + '/')
USED = set()
_cache = {}


def op(f):
    USED.add(f)
    if f not in _cache: _cache[f] = Image.open(PK + f).convert('RGBA')
    return _cache[f]


TS = 'Backgrounds/Tilesets/'
def tile(f, x, y, w=1, h=1, size=16):
    return op(TS + f).crop((int(x * size), int(y * size), int((x + w) * size), int((y + h) * size)))


def bright(im, f):
    r, g, b, a = im.split(); rgb = ImageEnhance.Brightness(Image.merge('RGB', (r, g, b))).enhance(f).convert('RGBA'); rgb.putalpha(a); return rgb


def grey(im, f=0.35):
    r, g, b, a = im.split(); rgb = ImageEnhance.Color(Image.merge('RGB', (r, g, b))).enhance(0).convert('RGBA')
    rgb = bright(rgb, f); rgb.putalpha(a); return rgb


def tint(im, rgb, k=1.0):
    r, g, b, a = im.split(); base = Image.merge('RGB', (r, g, b)); col = Image.new('RGB', im.size, rgb)
    mixed = Image.blend(base, ImageChops.multiply(base, col), k); out = mixed.convert('RGBA'); out.putalpha(a); return out


def outline(im, rgb, alpha=255):
    """A one-pixel outline of colour rgb around the picture's shape."""
    a = im.split()[3]; out = Image.new('RGBA', (im.width + 2, im.height + 2))
    sh = Image.new('RGBA', out.size)
    for dx, dy in ((0, 1), (2, 1), (1, 0), (1, 2)):
        m = Image.new('L', out.size); m.paste(a, (dx, dy)); sh.paste(Image.new('RGBA', out.size, rgb + (alpha,)), (0, 0), m)
    sh.alpha_composite(im, (1, 1)); return sh


def frames(f, n, w=None, h=None, row=0):
    im = op(f); w = w or im.width // n; h = h or im.height
    return [im.crop((k * w, row * h, k * w + w, row * h + h)) for k in range(n)]


def shadow_under(im, alpha=95, wide=0.75):
    """The picture standing on a soft dark ellipse (seen from above)."""
    out = Image.new('RGBA', im.size); d = ImageDraw.Draw(out)
    w = im.width * wide; x0 = (im.width - w) / 2
    d.ellipse((x0, im.height - im.height * 0.26, x0 + w, im.height - 1), fill=(20, 24, 20, alpha))
    out.alpha_composite(im); return out
