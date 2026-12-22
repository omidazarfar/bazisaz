"""Small helpers that write Bazisaz JSON: pictures, sounds, objects, rules, actions, amounts.
Pictures come from art/ (the used files of Kenney's Platformer Pack Redux); PK= reads the pack folder itself."""
import io, os, base64
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PK = os.environ.get('PK', os.path.join(HERE, '..', 'art') + '/')
USED = set()
# sounds and music come from other packs of the art library: art/sound-packs/<pack>/... (SK= reads the library itself)
SK = os.environ.get('SK', os.path.join(HERE, '..', 'art', 'sound-packs') + '/')
USED_SOUNDS = set()
_cache = {}
A = {}  # the game's assets


def op(f):
    """A pack picture by its path inside the pack (e.g. 'PNG/Tiles/spikes.png'), as RGBA."""
    USED.add(f)
    if f not in _cache: _cache[f] = Image.open(PK + f).convert('RGBA')
    return _cache[f].copy()


def add(i, im, scale=1.0):
    """Stores a picture as an asset (PNG in a data URL); scale < 1 makes it smaller (smooth: this is vector art)."""
    if scale != 1.0:
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True)
    A[i] = {'type': 'image', 'src': 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()}
    return i


def sound(i, f, music=False):
    """A sound from the art library (f: '<pack>/<path>.ogg') as MP3 in the game: mono, 40 kbit/s music, 48 effects."""
    import subprocess
    USED_SOUNDS.add(f)
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', SK + f, '-ac', '1', '-ar', '22050', '-b:a', '40k' if music else '48k', '-f', 'mp3', '-'], capture_output=True)
    assert r.stdout, r.stderr
    A[i] = {'type': 'sound', 'name': i, 'src': 'data:audio/mpeg;base64,' + base64.b64encode(r.stdout).decode()}
    return i


def obj(id, x, y, w, h, vis, **k):
    o = {'id': id, 'name': k.pop('name', id), 'x': x, 'y': y, 'width': w, 'height': h, 'visual': vis,
         'tags': k.pop('tags', []), 'visible': k.pop('visible', True), 'behaviors': k.pop('behaviors', [])}
    o.update(k); return o


img = lambda a, **k: {'kind': 'image', 'asset': a, **k}
rect = lambda c, **k: {'kind': 'rect', 'color': c, **k}
FONT = 'Fredoka'
TITLEFONT = 'Kenney Future'


def text(t, size, color='#ffffff', align='center', font=FONT, outline='#3b2a1a', **k):
    v = {'kind': 'text', 'text': t, 'color': color, 'size': size, 'align': align, 'font': font, 'outline': outline, 'weight': 'bold'}
    v.update(k); return v


def T(id, x, y, t, size, color='#ffffff', align='center', **k):
    vk = {kk: k.pop(kk) for kk in ('font', 'outline', 'shadow', 'weight') if kk in k}
    return obj(id, x, y, 0, 0, text(t, size, color, align, **vk), **k)


ID = lambda i: {'by': 'id', 'id': i}
TAG = lambda t, **k: {'by': 'tag', 'tag': t, **k}
F = lambda s: {'formula': s}
V = lambda n: {'variable': n}
sv = lambda n, a, op='set': {'type': 'setVariable', 'name': n, 'op': op, 'amount': a}
setv = lambda tgt, n, a, op='set': {'type': 'setValue', 'target': tgt, 'name': n, 'op': op, 'amount': a}
call = lambda n, a1=None: {'type': 'call', 'name': n, **({'a1': a1} if a1 is not None else {})}
snd = lambda n, v=70, **k: {'type': 'playSound', 'sound': n, 'volume': v, **k}
C = lambda n, o, v, **k: {'name': n, 'op': o, 'value': v, **k}
show = lambda t: {'type': 'show', 'target': t}
hide = lambda t: {'type': 'hide', 'target': t}
destroy = lambda t: {'type': 'destroy', 'target': t}
moveTo = lambda t, x, y: {'type': 'moveTo', 'target': t, 'x': x, 'y': y}
goto = lambda s: {'type': 'goToScene', 'scene': s}
wait = lambda s: {'type': 'wait', 'seconds': s}
burst = lambda t, c, n=14: {'type': 'burst', 'target': t, 'color': c, 'count': n}
ftext = lambda t, s, c='#ffe066', size=34: {'type': 'floatText', 'target': t, 'text': s, 'color': c, 'size': size}
effect = lambda t, kind, s=0.3: {'type': 'effect', 'target': t, 'kind': kind, 'seconds': s}
openS = lambda s: [{'type': 'openScreen', 'screen': s, 'pause': True}, {'type': 'pause'}]
closeS = lambda s: {'type': 'closeScreen', 'screen': s}


def rule(id, when, then, cond=None, also=None, sub=None, group='Play', note=None, otherwise=None):
    r = {'id': id, 'when': when, 'condition': cond, 'then': then, 'group': group}
    if also: r['also'] = also
    if sub: r['sub'] = sub
    if note: r['note'] = note
    if otherwise: r['otherwise'] = otherwise
    return r


def fn(id, name, then, in1='', **k):
    """A function: a rule with the trigger `called`."""
    return rule(id, {'type': 'called', 'name': name, 'in1': in1}, then, **k)


_sub = [0]
def sub(cond, then, also=None, otherwise=None, subs=None, id=None):
    _sub[0] += 1
    r = {'id': id or f's{_sub[0]}', 'condition': cond, 'then': then}
    if also: r['also'] = also
    if otherwise: r['otherwise'] = otherwise
    if subs: r['sub'] = subs
    return r


def touch(a, b, **k):
    return {'type': 'touch', 'a': a, 'b': b, **k}


def tapo(t, key=None):
    w = {'type': 'tapObject', 'target': t}
    if key: w['key'] = key
    return w
