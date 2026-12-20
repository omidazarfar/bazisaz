"""Writes Shrine Guard's game.json: python3 build/build.py [out.json]   (needs Pillow and ffmpeg)
PK=<pack folder>/ reads the pictures from the pack instead of art/ (then python3 build/copy_art.py copies the used ones).
The map of this file is in the README ("Map of the builder")."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from data import *
from lib import *
from art import USED
import pictures as P
from play import play_scene
from menus import title_scene, maps_scene

OUT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('-') else os.path.join(HERE, '..', 'game.json')

p = {'formatVersion': 3, 'lists': [], 'assets': A, 'variables': [], 'textVariables': [], 'scenes': [], 'startScene': 'title',
     'meta': {'name': 'Shrine Guard', 'orientation': 'portrait', 'width': W, 'height': H, 'background': '#1d2b1a',
              'fontFamily': 'Fredoka', 'transition': 'fade', 'feedback': 'subtle',
              'audio': {'music': 55, 'effects': 100, 'ui': 80, 'duck': True, 'vary': 8, 'crossfade': 0.8}},
     'app': {'appId': 'com.bazisaz.shrineguard', 'versionCode': 1, 'versionName': '1.0', 'icon': None},
     'ads': {'enabled': False, 'testMode': True, 'banner': False, 'appId': '', 'bannerId': '', 'interstitialId': '', 'rewardedId': ''},
     'sound': True}
p['meta']['design'] = {
    'genre': 'other', 'action': 'tap a stone pad beside the road to build a defender; tap a defender to upgrade or sell it',
    'objective': f'hold every wave of {len(MAPS)} maps; each monster that reaches the shrine costs lives',
    'loop': ['read the next wave', 'build or upgrade with the coins of the last kills', 'start or call the wave', 'watch where foes slip through', 'adapt'],
    'decisions': [{'choice': 'which defender on which pad', 'consequence': 'archers and mages hit flyers, ninjas cut through armour, mages blast swarms, monks slow; the wrong mix lets a kind through'},
                  {'choice': 'upgrade one defender or build another', 'consequence': 'upgrades give range and damage at one point; new pads cover more road'},
                  {'choice': 'call the next wave early', 'consequence': 'more coins now, but two waves on the road at once'}],
    'riskReward': 'calling a wave early pays coins for every second left on the clock',
    'progression': 'three maps: one road and three foes; two roads, armour and flyers; two long roads, healers and everything',
    'difficulty': 'waves grow in number and mix; elite foes (red outline) later; a boss at the end of each map',
    'variety': ['slimes', 'fast racoons', 'spider swarms', 'armoured shellbacks', 'healing spirits', 'flying bats', 'three bosses'],
    'lose': 'lives reach 0: the shrine falls (RETRY or MAPS)',
    'onboarding': 'map 1: an arrow over a pad says TAP A PAD TO BUILD; the build panel explains each defender before it is bought',
    'identity': 'Ninja Adventure pixel art (CC0): a meadow, a snowy pass, burnt ruins',
    'minimal': 'No hero to steer. Refused taps say why where tapped: NEED MORE COINS on a card or UPGRADE, MAX LEVEL, a grey INCOMING call button; other guarded taps sit under a pause or end screen.'}


def var(n, i=0, saved=False): p['variables'].append({'name': n, 'initial': i, 'saved': saved})
var('unl', 1, True)
for m in MAPS: var(f'st.{m}', 0, True)
for n in ['map', 'coins', 'lives', 'wave', 'nw', 'si', 'we', 'wt', 'run', 'cd', 'cdon', 'over', 'paused', 'pan', 'sel', 'pick', 'ptop', 'pbot',
          'kills', 'leaked', 'bonus', 'cds', 'built', 'zero', 'nt', 'kk', 'pw', 'gain', 'lost', 'fn', 'ok', 'selk', 'sell', 'sels', 'scy', 'scx',
          'pk', 'pay', 'rr', 'justpicked', 'hasnews', 'uf', 'refund', 'ucost', 'stars', 'nop', 'total'] + [f'pk{i}' for i in (1, 2, 3)] + [f'pn{i}' for i in (1, 2, 3)]:
    var(n)
var('spd', 1)
for i in range(1, len(FOES) + 1): var(f'lk.{i}')
for k, T_ in TOWERS.items():
    for l in (1, 2, 3):
        var(f'C.{k}{l}', T_['cost'][l - 1]); var(f'R.{k}{l}', T_['range'][l - 1])
p['textVariables'] = [{'name': n, 'initial': '', 'saved': False} for n in ('pinfo', 'tname', 'tinfo', 'tnext', 'news')]

p['scenes'].append(title_scene())
p['scenes'].append(maps_scene())
for m in MAPS:
    sc, lists = play_scene(m)
    p['scenes'].append(sc)
    for name, items in lists.items(): p['lists'].append({'name': name, 'kind': 'text' if name.startswith('NEWS') else 'number', 'initial': items})

# leave out pictures and sounds no scene uses (elite looks of foes that never come elite, spare frames)
used_text = json.dumps(p['scenes'])
for a in [a for a in A if '"' + a + '"' not in used_text]: del A[a]
json.dump(p, open(OUT, 'w'), separators=(',', ':'))
open(os.path.join(HERE, 'used-files.txt'), 'w').write('\n'.join(sorted(USED)) + '\n')
print(f'wrote {OUT}: {os.path.getsize(OUT) // 1024} KB, {len(MAPS)} maps, {len(A)} assets, '
      + ', '.join(f'{s["id"]} {len(s["objects"])} objects {len(s["prefabs"])} prefabs {len(s["rules"])} rules' for s in p['scenes']))
