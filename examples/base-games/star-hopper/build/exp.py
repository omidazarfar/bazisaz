"""Experiment (not part of the game): hero feel, Kenney tiles in a tiles visual, a moving platform, a stomp, a spring."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
os.environ.setdefault('PK', os.path.join(HERE, '..', '..', '..', '..', 'art-library', 'kenney-platformer-redux') + '/')
import lib
from lib import *
from PIL import Image

CELL = 60
G = 'PNG/Ground/Grass/'
for n in ['grass', 'grassMid', 'grassLeft', 'grassRight', 'grassCenter', 'grassHalf_left', 'grassHalf_mid', 'grassHalf_right', 'grassHalf']:
    add('g-' + n, op(G + n + '.png'))
auto = []
for b in range(16):   # bit 1 up, 2 right, 4 down, 8 left
    if b & 1: auto.append('g-grassCenter')
    elif b & 2 and b & 8: auto.append('g-grassMid')
    elif b & 2: auto.append('g-grassLeft')
    elif b & 8: auto.append('g-grassRight')
    else: auto.append('g-grass')

P = 'PNG/Players/Variable sizes/Green/alienGreen_'
fr = {k: op(P + k + '.png') for k in ['stand', 'walk1', 'walk2', 'jump', 'hit']}
W = max(i.width for i in fr.values()); H = max(i.height for i in fr.values())
for k, im in fr.items():
    c = Image.new('RGBA', (W, H)); c.alpha_composite(im, ((W - im.width) // 2, H - im.height)); add('h-' + k, c)
print('hero canvas', W, H)
add('slime', op('PNG/Enemies/slimeGreen.png').crop((12, 60, 116, 128)))
add('slime2', op('PNG/Enemies/slimeGreen_move.png').crop((12, 60, 116, 128)))
add('spring', op('PNG/Tiles/spring.png').crop((0, 64, 128, 128)))
add('spikes', op('PNG/Tiles/spikes.png').crop((0, 64, 128, 128)))
plat = Image.new('RGBA', (384, 128))
for i, n in enumerate(['grassHalf_left', 'grassHalf_mid', 'grassHalf_right']): plat.alpha_composite(op(G + n + '.png'), (i * 128, 0))
bb = plat.getbbox(); print('half bbox', bb)
add('plat3', plat.crop((0, 0, 384, bb[3])))

rows = ['.' * 60] * 12
rows = [list(r) for r in rows]
for c in range(60):
    if c in range(14, 17) or c in range(30, 34): continue
    rows[10][c] = 'g'; rows[11][c] = 'g'
for c in range(20, 24): rows[7][c] = 'g'
for c in range(40, 43):
    for r in range(7, 10): rows[r][c] = 'g'
rows = [''.join(r) for r in rows]
tiles = obj('level', 0, 0, 60 * CELL, 12 * CELL, {'kind': 'tiles', 'cell': CELL, 'rows': rows,
            'kinds': {'g': {'name': 'Grass', 'color': '#6d4c41', 'tags': ['ground'], 'asset': 'g-grass', 'autotile': auto}}})
HW, HH = 54, round(54 * H / W)
HX, HY = {'platform': (1900, 300), 'stomp': (1560, 300), 'spring': (2690, 400), 'spikes': (2900, 300), 'crumble': (3300, 380), 'lock': (3380, 500), 'vplat': (3050, 200)}.get(os.environ.get('EXP', ''), (120, 600 - HH))
hero = obj('hero', HX, HY, HW, HH,
           img('h-stand', moveFrames=['h-walk1', 'h-walk2'], airFrames=['h-jump'], hurtFrames=['h-hit'], fps=10, flip=True, blend=0.06),
           tags=['player'], health=1000, invincible=1.0,
           behaviors=[{'type': 'body', 'gravity': True, 'solidTag': 'ground', 'bounce': 0, 'edges': 'none', 'oneWay': False},
                      {'type': 'walker', 'speed': 360, 'control': 'buttons', 'leftTag': 'b-left', 'rightTag': 'b-right', 'accel': 0.08, 'decel': 0.06, 'turn': 0.06, 'air': 0.85},
                      {'type': 'jumper', 'jumpSpeed': 1080, 'maxJumps': 2, 'on': 'button', 'buttonTag': 'b-jump', 'variable': True, 'feel': 'pro', 'coyote': 0.1, 'buffer': 0.12, 'cut': 0.45},
                      {'type': 'camera', 'lock': 'free', 'smooth': 0.2, 'deadZone': 40, 'lookAhead': 160, 'settle': True}])
objs = [tiles,
        obj('slime', 1500, 600 - 40, 62, 40, img('slime', frames=['slime2'], fps=4, flip=True), tags=['enemy'], hitboxInset=4,
            behaviors=[{'type': 'patrol', 'axis': 'x', 'distance': 200, 'speed': 90}]),
        obj('mplat', 1860, 480, 180, 40, img('plat3'), tags=['ground'], behaviors=[{'type': 'patrol', 'axis': 'x', 'distance': 240, 'speed': 120}]),
        obj('spring', 2700, 600 - 30, 60, 30, img('spring'), tags=['spring']),
        obj('spikes', 2880, 600 - 30, 120, 30, img('spikes', repeat='x'), tags=['hazard'], hitboxInset=4),
        obj('crum', 3300, 480, 60, 60, img('g-grass'), tags=['ground', 'crumble']),
        obj('lock', 3480, 540, 60, 60, img('g-grass'), tags=['ground', 'lock']),
        obj('vplat', 3000, 300, 180, 40, img('plat3'), tags=['ground'], behaviors=[{'type': 'patrol', 'axis': 'y', 'distance': 200, 'speed': 100}]),
        obj('pit', 0, 700, 3600, 20, rect('#000000'), tags=['pit'], opacity=0),
        hero,
        obj('bl', 20, 560, 140, 140, rect('#ffffff', radius=70), tags=['b-left'], fixed=True, opacity=0.3, anchor='bottom-left'),
        obj('br', 180, 560, 140, 140, rect('#ffffff', radius=70), tags=['b-right'], fixed=True, opacity=0.3, anchor='bottom-left'),
        obj('bj', 1120, 560, 140, 140, rect('#ffffff', radius=70), tags=['b-jump'], fixed=True, opacity=0.3, anchor='bottom-right'),
        T('info', 640, 20, 'stomps {stomps}  hurts {hurts}  springs {springs}', 30, fixed=True)]
rules = [rule('stomp', touch(TAG('player'), TAG('enemy'), **{'from': 'above'}), [sv('stomps', 1, 'add'), destroy('second'), {'type': 'push', 'target': 'first', 'vx': 0, 'vy': -700}]),
         rule('hurt', touch(TAG('player'), TAG('enemy'), **{'from': 'side'}), [sv('hurts', 1, 'add'), {'type': 'damage', 'target': 'first', 'amount': 0, 'push': 500}]),
         rule('spike', touch(TAG('player'), TAG('hazard')), [sv('hurts', 1, 'add'), {'type': 'damage', 'target': 'first', 'amount': 0, 'push': 500}]),
         rule('spring', touch(TAG('player'), TAG('spring'), **{'from': 'above'}), [sv('springs', 1, 'add'), {'type': 'push', 'target': 'first', 'vx': 0, 'vy': -1500}]),
         rule('crum', touch(TAG('player'), TAG('crumble'), **{'from': 'above'}), [sv('springs', 10, 'add'), wait(0.4), hide('second'), wait(1.5), show('second')]),
         rule('lockr', touch(TAG('player'), TAG('lock')), [sv('stomps', 10, 'add'), destroy('second')]),
         rule('pit', touch(TAG('player'), TAG('pit')), [sv('hurts', 1, 'add'), {'type': 'respawn', 'target': 'first'}])]
p = {'formatVersion': 3, 'lists': [], 'assets': lib.A, 'textVariables': [],
     'variables': [{'name': n, 'initial': 0, 'saved': False} for n in ['stomps', 'hurts', 'springs']],
     'scenes': [{'id': 'exp', 'name': 'Experiment', 'width': 60 * CELL, 'height': 12 * CELL, 'background': '#d0f4f7', 'music': None,
                 'gravity': 2400, 'objects': objs, 'prefabs': [], 'rules': rules}],
     'startScene': 'exp',
     'meta': {'name': 'Experiment', 'orientation': 'landscape', 'width': 1280, 'height': 720, 'background': '#d0f4f7', 'fontFamily': 'Fredoka', 'feedback': 'responsive'},
     'app': {'appId': 'com.bazisaz.exp', 'versionCode': 1, 'versionName': '1.0', 'icon': None},
     'ads': {'enabled': False, 'testMode': True, 'banner': False, 'appId': '', 'bannerId': '', 'interstitialId': '', 'rewardedId': ''},
     'sound': True}
out = os.path.join(HERE, '..', '..', '..', '..', 'scratch', 'exp.json')
json.dump(p, open(out, 'w'))
print('wrote', out, os.path.getsize(out) // 1024, 'KB')
