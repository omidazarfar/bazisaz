"""Small helpers that write Bazisaz JSON: assets, objects, rules, actions, amounts."""
import io, base64, subprocess, json
from art import op, PK, USED

A = {}  # the game's assets


def add(i, im, up=1):
    if up > 1: im = im.resize((im.width * up, im.height * up), 0)
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True)
    A[i] = {'type': 'image', 'src': 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(), 'pixel': 16}
    return i


def sound(i, f, rate='32k', ar=22050, music=False):
    USED.add(f)
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', PK + f, '-ac', '1', '-ar', str(ar), '-b:a', rate, '-f', 'mp3', '-'], capture_output=True)
    assert r.stdout, r.stderr
    A[i] = {'type': 'sound', 'name': i, 'src': 'data:audio/mpeg;base64,' + base64.b64encode(r.stdout).decode()}
    return i


def obj(id, x, y, w, h, vis, **k):
    o = {'id': id, 'name': k.pop('name', id), 'x': x, 'y': y, 'width': w, 'height': h, 'visual': vis,
         'tags': k.pop('tags', []), 'visible': k.pop('visible', True), 'behaviors': k.pop('behaviors', [])}
    o.update(k); return o


img = lambda a, **k: {'kind': 'image', 'asset': a, **k}
PX = 'Press Start 2P'
def text(t, size, color='#ffffff', align='center', font=PX, outline='#1a1012', **k):
    v = {'kind': 'text', 'text': t, 'color': color, 'size': size, 'align': align, 'font': font, 'outline': outline}
    v.update(k); return v


def T(id, x, y, t, size, color='#ffffff', align='center', **k):
    vk = {kk: k.pop(kk) for kk in ('font', 'outline', 'shadow', 'weight') if kk in k}
    return obj(id, x, y, 0, 0, text(t, size, color, align, **vk), **k)


ID = lambda i: {'by': 'id', 'id': i}
TAG = lambda t: {'by': 'tag', 'tag': t}
F = lambda s: {'formula': s}
V = lambda n: {'variable': n}
sv = lambda n, a, op='set': {'type': 'setVariable', 'name': n, 'op': op, 'amount': a}
setv = lambda tgt, n, a, op='set': {'type': 'setValue', 'target': tgt, 'name': n, 'op': op, 'amount': a}
call = lambda n, a1=None: {'type': 'call', 'name': n, **({'a1': a1} if a1 is not None else {})}
rep = lambda times, into, n: {'type': 'repeat', 'times': times, 'into': into, 'name': n}
snd = lambda n, v=60, **k: {'type': 'playSound', 'sound': n, 'volume': v, **k}
C = lambda n, o, v, **k: {'name': n, 'op': o, 'value': v, **k}
show = lambda t: {'type': 'show', 'target': t}
hide = lambda t: {'type': 'hide', 'target': t}
moveTo = lambda t, x, y: {'type': 'moveTo', 'target': t, 'x': x, 'y': y}
glide = lambda t, x, y, s, ease='smooth': {'type': 'glide', 'target': t, 'x': x, 'y': y, 'seconds': s, 'ease': ease}
goto = lambda s: {'type': 'goToScene', 'scene': s}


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
