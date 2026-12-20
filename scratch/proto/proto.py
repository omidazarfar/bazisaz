"""Prototype: route walkers, a tower's range circle, aimed homing shots, own-value hp, exit, setBehavior on route."""
import json, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else 'scratch/proto/proto.json'
def obj(id, x, y, w, h, vis, **k):
    o = {'id': id, 'name': k.pop('name', id), 'x': x, 'y': y, 'width': w, 'height': h, 'visual': vis,
         'tags': k.pop('tags', []), 'visible': k.pop('visible', True), 'behaviors': k.pop('behaviors', [])}
    o.update(k); return o
rect = lambda c, **k: {'kind': 'rect', 'color': c, **k}
ell = lambda c, **k: {'kind': 'ellipse', 'color': c, **k}
ID = lambda i: {'by': 'id', 'id': i}
TAG = lambda t, **k: {'by': 'tag', 'tag': t, **k}
F = lambda s: {'formula': s}
def rule(id, when, then, cond=None, **k):
    r = {'id': id, 'when': when, 'condition': cond, 'then': then}; r.update(k); return r

pts = [(100, 100), (100, 500), (600, 500), (600, 900), (300, 900), (300, 1200)]
objs = [obj(f'p{i:02d}', x - 10, y - 10, 20, 20, ell('#ffffff'), tags=['wp1'], name=f'p{i:02d}') for i, (x, y) in enumerate(pts, 1)]
objs.append(obj('exit', 300 - 60, 1200 - 40, 120, 80, rect('#884400'), tags=['exit']))
objs.append(obj('sp1', 300, 640, 80, 80, rect('#996633'), tags=['spot'], values={'n': 1}))
objs.append(obj('sp2', 440, 300, 80, 80, rect('#996633'), tags=['spot'], values={'n': 2}))
objs.append(obj('hud', 20, 20, 0, 0, {'kind': 'text', 'text': 'coins {coins} lives {lives}', 'color': '#ffffff', 'size': 30, 'align': 'left'}, fixed=True))
pre = [
    obj('foe', 0, 0, 56, 56, ell('#33cc33'), tags=['foe', 'walker'], values={'hp': 30, 'mhp': 30, 'gold': 4}, barOf='hp',
        behaviors=[{'type': 'route', 'tag': 'wp1', 'speed': 120, 'end': 'stop'}]),
    obj('rg', 0, 0, 400, 400, ell('#ffffff'), tags=['rng'], values={'n': 0}, round=True, opacity=0.15),
    obj('tw', 0, 0, 64, 64, rect('#cc2222'), tags=['tower'], values={'n': 0}),
    obj('arrow', 0, 0, 12, 32, rect('#ffee00'), tags=['shot'], values={'d': 10},
        behaviors=[{'type': 'homing', 'targetTag': 'foe', 'turn': 720}, {'type': 'lifetime', 'seconds': 2}]),
]
rules = [
    rule('spawn', {'type': 'every', 'seconds': 1.5}, [{'type': 'spawn', 'prefab': 'foe', 'at': ID('p01')},
        {'type': 'setValue', 'target': TAG('foe', where={'name': 'init', 'op': '==', 'value': 0}), 'name': 'hp', 'op': 'multiply', 'amount': 3},
        {'type': 'setValue', 'target': TAG('foe', where={'name': 'init', 'op': '==', 'value': 0}), 'name': 'init', 'op': 'set', 'amount': 1}]),
    rule('build', {'type': 'tapObject', 'target': TAG('spot')},
         [{'type': 'spawn', 'prefab': 'rg', 'at': 'first'}, {'type': 'spawn', 'prefab': 'tw', 'at': 'first'},
          {'type': 'setValue', 'target': TAG('rng', where={'name': 'n', 'op': '==', 'value': 0}), 'name': 'n', 'op': 'set', 'amount': {'value': 'n', 'of': 'first'}},
          {'type': 'setVariable', 'name': 'built', 'op': 'add', 'amount': 1}]),
    rule('fire', {'type': 'eachEvery', 'target': TAG('rng'), 'seconds': F('0.8 / spd')},
         [{'type': 'shoot', 'from': 'first', 'prefab': 'arrow', 'pattern': 'aimed', 'count': 1, 'direction': 0, 'spread': 5, 'speed': F('600 * spd'), 'aimTag': 'foe'},
          {'type': 'setVariable', 'name': 'shots', 'op': 'add', 'amount': 1}],
         {'name': '', 'op': '==', 'value': 1, 'of': 'first', 'touching': 'foe'}),
    rule('hit', {'type': 'touch', 'a': TAG('shot'), 'b': TAG('foe')},
         [{'type': 'setValue', 'target': 'second', 'name': 'hp', 'op': 'subtract', 'amount': F('first.d')}, {'type': 'destroy', 'target': 'first'},
          {'type': 'setVariable', 'name': 'hits', 'op': 'add', 'amount': 1}]),
    rule('die', {'type': 'value', 'target': TAG('foe'), 'name': 'hp', 'op': '<=', 'value': 0},
         [{'type': 'setVariable', 'name': 'coins', 'op': 'add', 'amount': F('first.gold')}, {'type': 'destroy', 'target': 'first'}]),
    rule('leak', {'type': 'touch', 'a': TAG('foe'), 'b': TAG('exit')},
         [{'type': 'setVariable', 'name': 'lives', 'op': 'subtract', 'amount': 1}, {'type': 'destroy', 'target': 'first'}]),
    rule('slow', {'type': 'after', 'seconds': 6},
         [{'type': 'setBehavior', 'target': TAG('foe'), 'behavior': 'route', 'setting': 'speed', 'op': 'multiply', 'amount': 0.25}]),
    rule('boom', {'type': 'tapObject', 'target': TAG('bbtn')}, [{'type': 'spawn', 'prefab': 'boom', 'at': ID('p02')}, {'type': 'setVariable', 'name': 'booms', 'op': 'add', 'amount': 1}]),
    rule('boomhit', {'type': 'touch', 'a': TAG('boom'), 'b': TAG('foe')}, [{'type': 'setValue', 'target': 'second', 'name': 'hp', 'op': 'subtract', 'amount': 45}, {'type': 'setVariable', 'name': 'bhits', 'op': 'add', 'amount': 1}]),
    rule('midspawn', {'type': 'after', 'seconds': 0.5}, [{'type': 'spawn', 'prefab': 'foe', 'at': ID('p04')}]),
    rule('cov', {'type': 'tapObject', 'target': TAG('cover')}, [{'type': 'setVariable', 'name': 'covt', 'op': 'add', 'amount': 1}]),
    rule('anytap', {'type': 'tap'}, [{'type': 'setVariable', 'name': 'anyt', 'op': 'add', 'amount': 1}]),
    rule('spdbtn', {'type': 'tapObject', 'target': TAG('sbtn')}, [{'type': 'setVariable', 'name': 'spd', 'op': 'set', 'amount': 2}]),
]
pre.append(obj('boom', 0, 0, 500, 500, ell('#ff8800'), tags=['boom'], round=True, opacity=0.4, behaviors=[{'type': 'lifetime', 'seconds': 0.3}]))
objs.append(obj('bb', 600, 40, 100, 80, rect('#ff0000'), tags=['bbtn'], fixed=True))
objs.append(obj('cover1', 420, 280, 160, 60, rect('#ffffff'), tags=['cover'], fixed=True))
objs.append(obj('cover2', 290, 690, 160, 60, rect('#eeeeee'), tags=['cover']))
objs.append(obj('sb', 480, 40, 100, 80, rect('#0000ff'), tags=['sbtn'], fixed=True))

var = lambda n, i=0: {'name': n, 'initial': i, 'saved': False}
p = {'formatVersion': 3, 'lists': [], 'assets': {}, 'variables': [var('coins', 100), var('lives', 20), var('spd', 1), var('built'), var('shots'), var('hits'), var('booms'), var('bhits'), var('covt'), var('anyt')],
     'textVariables': [], 'startScene': 'play',
     'meta': {'name': 'Proto', 'orientation': 'portrait', 'width': 720, 'height': 1280, 'background': '#2d5a27', 'fontFamily': 'Fredoka'},
     'app': {'appId': 'com.bazisaz.proto', 'versionCode': 1, 'versionName': '1.0', 'icon': None},
     'ads': {'enabled': False, 'testMode': True, 'banner': False, 'appId': '', 'bannerId': '', 'interstitialId': '', 'rewardedId': ''},
     'sound': True,
     'scenes': [{'id': 'play', 'name': 'Play', 'width': 720, 'height': 1280, 'background': None, 'music': None, 'gravity': 0,
                 'objects': objs, 'prefabs': pre, 'rules': rules}]}
json.dump(p, open(OUT, 'w'))
print('wrote', OUT)
