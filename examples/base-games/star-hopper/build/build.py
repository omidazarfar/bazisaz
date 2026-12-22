"""Writes Star Hopper's game.json: python3 build/build.py [out.json]   (needs Pillow)
PK=<the pack folder>/ reads Kenney's Platformer Pack Redux itself instead of art/ (then run copy_art.py).
LEVELS=<module> builds other level data (a test build). The map of this builder is in the README."""
import sys, os, json, importlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import lib
from lib import *
LV = importlib.import_module(os.environ.get('LEVELS', 'levels'))
LEVELS, WORLDS, FORT = LV.LEVELS, LV.WORLDS, LV.FORT

OUT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('-') else os.path.join(HERE, '..', 'game.json')
NL = len(LEVELS)

p = {'formatVersion': 3, 'lists': [], 'assets': lib.A, 'variables': [], 'textVariables': [], 'scenes': [], 'startScene': 'title',
     'meta': {'name': 'Star Hopper', 'orientation': 'landscape', 'width': 1280, 'height': 720, 'background': '#d0f4f7',
              'fontFamily': 'Fredoka', 'transition': 'fade', 'feedback': 'responsive',
              'audio': {'music': 55, 'effects': 100, 'ui': 80, 'duck': True, 'vary': 6, 'crossfade': 0.8}},
     'app': {'appId': 'com.bazisaz.starhopper', 'versionCode': 1, 'versionName': '1.0', 'icon': None},
     'ads': {'enabled': False, 'testMode': True, 'banner': False, 'appId': '', 'bannerId': '', 'interstitialId': '', 'rewardedId': ''},
     'sound': True}
p['meta']['design'] = {
    'genre': 'platformer', 'action': 'run with the two arrow buttons (left thumb) and jump with the big button (right thumb); a short tap hops, a long press jumps high, a second press in the air jumps again (owner, 2026-12-22: players expect a double jump)',
    'objective': f'reach the yellow flag of each of {NL} short levels in three worlds and find the three stars hidden in each; beat King Gloop at the end',
    'loop': ['read the next jump or enemy', 'run and jump', 'squash or avoid enemies', 'grab coins and stars', 'reach a flag'],
    'decisions': [{'choice': 'take the risky high route to a star, or the safe low road', 'consequence': 'a star (kept as the level best) or a lost heart and a walk back from the last flag'},
                  {'choice': 'squash an enemy or jump over it', 'consequence': 'a squash bounces you high and gives a coin; a side touch costs a heart'}],
    'riskReward': 'stars sit over pits, behind enemies and on crumbling bricks; the level card keeps the best number of stars',
    'progression': 'three worlds of four levels: Clover Hills (jump, slimes, springs, flies), Sunbaked Dunes (spikes, crumbling bricks, moving platforms), Frost Fort (saws, lava and fireballs, keys and locks, the boss)',
    'difficulty': 'gaps from 2 to 5 cells, from single slimes to timing over moving platforms and fireballs; checkpoints before the hard parts',
    'variety': ['grass hills with ponds', 'desert of spikes and crumbling bricks', 'snowy cliffs with saws', 'a dark fort of lava and fireballs', 'a boss arena'],
    'lose': 'three hearts per try: an enemy or spikes take one, water, lava or a fall take one and send you back to the last flag; none left: try again',
    'onboarding': 'a sign beside each new thing says it in one line; the level name and goal show for 3 seconds',
    'identity': "Kenney's Platformer Pack Redux (CC0): flat bright vector cartoon, clearly unlike the pixel-art Ninja Adventure of the other base games",
    'minimal': 'no shop, upgrades or lives across levels: every level is a short self-contained try'}


def var(n, i=0, saved=False): p['variables'].append({'name': n, 'initial': i, 'saved': saved})
var('unl', 1, True); var('snd', 1, True)
for n in range(1, NL + 1): var(f'st.{n}', 0, True); var(f'bc.{n}', 0, True)
for n in ['lv', 'hp', 'hurt', 'dead', 'won', 'coins', 'sn', 'key', 'opened', 'bst', 'tst', 'bhp', 'binv', 'bph']:
    var(n, 3 if n == 'hp' else 0)

exec(open(os.path.join(HERE, 'pictures.py')).read())
exec(open(os.path.join(HERE, 'boss.py')).read())
exec(open(os.path.join(HERE, 'play.py')).read())
exec(open(os.path.join(HERE, 'menus.py')).read())

json.dump(p, open(OUT, 'w'), separators=(',', ':'))
open(os.path.join(HERE, 'used-files.txt'), 'w').write('\n'.join(sorted(lib.USED)) + '\n')
open(os.path.join(HERE, 'used-sounds.txt'), 'w').write('\n'.join(sorted(lib.USED_SOUNDS)) + '\n')
print(f'wrote {OUT}: {os.path.getsize(OUT) // 1024} KB, {NL} levels, {len(lib.A)} pictures')
