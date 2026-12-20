"""Writes Stone Temple's game.json: python3 build/build.py [out.json]   (needs Pillow and ffmpeg)
The map of this file is in the README ("Map of the builder")."""
import sys, os, json, hashlib, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from model import *
from art import *
from lib import *
import importlib
LEVELS = importlib.import_module(os.environ.get('LEVELS', 'levels')).LEVELS   # LEVELS=testlevels builds the test rooms

OUT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('-') else os.path.join(HERE, '..', 'game.json')
NL = len(LEVELS)                      # rooms; every place that counts them reads NL
NB, NK, ND, NG, NP, NRB, NLV = 6, 3, 3, 3, 4, 16, 2   # pools: boulders, keys, locked doors, gates, plates, colour blocks, levers
CELL, BX, BY = 80, 0, 150             # one cell on screen, top-left of the board
NC = COLS * ROWS
WPER = 6                              # rooms per world
SNAP = ['pc'] + [f'bp.{k}' for k in range(1, NB + 1)] + [f'bs.{k}' for k in range(1, NB + 1)] + [f'kp.{k}' for k in range(1, NK + 1)] + ['held', 'nu'] + [f'du.{k}' for k in range(1, ND + 1)] + ['lev', 'moves']

# ---------------------------------------------------------------- levels: check, solve, cache
SOL = os.path.join(HERE, 'solutions.json' if os.environ.get('LEVELS', 'levels') == 'levels' else 'solutions-test.json')
cache = json.load(open(SOL)) if os.path.exists(SOL) else {}
PAR, ITEMS, TERR = [], [], []
for n, L in enumerate(LEVELS, 1):
    lvl = Level(L['rows']); key = hashlib.sha1('\n'.join(L['rows']).encode()).hexdigest()[:12]
    if cache.get(str(n), {}).get('key') != key:
        path, states = lvl.solve()
        assert path, f'room {n} ({L["name"]}) cannot be solved'
        cache[str(n)] = {'key': key, 'name': L['name'], 'par': len(path), 'solution': letters(path), 'states': states}
        print(f'room {n}: fewest moves {len(path)} ({states} positions searched)')
    PAR.append(cache[str(n)]['par'])
    T0, p, b, k = parse(L['rows'])
    assert len(b) <= NB and len(k) <= NK, f'room {n}: too many boulders or keys'
    cnt = lambda v: sum(1 for t in T0 if t == v)
    assert cnt(PLATE) <= NP and cnt(GATE) <= NG and cnt(LOCK) <= ND and cnt(RED) + cnt(BLUE) <= NRB and cnt(LEVER) <= NLV and cnt(EXIT) == 1, f'room {n}: pool too small'
    TERR += T0[1:]
    ITEMS += [p] + list(b) + [0] * (NB - len(b)) + list(k) + [0] * (NK - len(k))
for k in list(cache):
    if int(k) > NL: del cache[k]
json.dump(cache, open(SOL, 'w'), indent=1)
PAR2 = [p + math.ceil(p / 3) + 1 for p in PAR]   # two stars up to here

# ---------------------------------------------------------------- the project
p = {'formatVersion': 3, 'lists': [], 'assets': A, 'variables': [], 'textVariables': [], 'scenes': [], 'startScene': 'title',
     'meta': {'name': 'Stone Temple', 'orientation': 'portrait', 'width': 720, 'height': 1280, 'background': '#1a1416',
              'fontFamily': 'Fredoka', 'transition': 'fade', 'feedback': 'subtle',
              'audio': {'music': 55, 'effects': 100, 'ui': 80, 'duck': True, 'vary': 6, 'crossfade': 0.8}},
     'app': {'appId': 'com.bazisaz.stonetemple', 'versionCode': 1, 'versionName': '1.0', 'icon': None},
     'ads': {'enabled': False, 'testMode': True, 'banner': False, 'appId': '', 'bannerId': '', 'interstitialId': '', 'rewardedId': ''},
     'sound': True}
# the design plan (design_review reads it; the game never does)
p['meta']['design'] = {
    'genre': 'puzzle', 'action': 'swipe (or tap the arrows) to move a young ninja one cell; walk into stones to push them',
    'objective': f'reach the stairs of each of {NL} temple rooms, in as few moves as you can',
    'loop': ['read the room', 'plan the pushes', 'move', 'undo or restart when a stone is stuck', 'reach the stairs'],
    'decisions': [{'choice': 'which stone goes to the plate and which into the pit, and in which order', 'consequence': 'a stone pushed into a corner or the wrong pit never moves again: the room cannot be finished without UNDO'},
                  {'choice': 'which orb to use and when', 'consequence': 'raised pillars and one-way tiles wall the ninja off if used in the wrong order'}],
    'riskReward': 'three stars only for the fewest moves the room allows (found by search), two for a few more',
    'progression': 'four worlds of six rooms in one data-driven scene (the room number lv picks the room): one new idea every few rooms, then combined',
    'difficulty': 'fewest moves rise from 10 to 45; dead-end positions from none to more than 90 per cent of a room',
    'variety': ['sandstone court: stones, plates, gates', 'sunken halls: pits, keys, locks', 'frost shrine: ice and one-way tiles', 'shadow sanctum: the orb and its pillars'],
    'lose': 'no losing on purpose: a stone stuck for good is the failure, UNDO and RESTART the retry',
    'onboarding': 'a lesson card the first time each idea appears, next to the thing it is about; a one-line tip under every room name',
    'identity': 'Ninja Adventure pixel art (CC0): four temple worlds, each with its own floor, walls and music',
    'minimal': 'no timer, enemies or lives: the challenge is thinking, not reflexes (genre-puzzle); one play scene holds every room'}
def var(n, i=0, saved=False): p['variables'].append({'name': n, 'initial': i, 'saved': saved})
var('unl', 1, True)
for n in range(1, NL + 1): var(f'st.{n}', 0, True); var(f'bm.{n}', 0, True)
for n in ['lv', 'pc', 'd', 'dd', 'n', 'm', 'mm', 'tn', 'tm', 'tc', 't', 't2', 'okp', 'okb', 'lv2', 'lvb', 'go', 'gw', 'held', 'lev', 'nu', 'moves', 'won', 'act',
          'kb', 'bc', 'c', 'q', 'i', 'j', 'k', 'sl', 'bsl', 'off', 'ioff', 'par', 'par2', 'stars', 'ex', 'hn', 'base', 'n2', 'ob', 'wd', 'bmc', 'total', 'np', 'ng', 'nd', 'nrb', 'nl',
          'ev.push', 'ev.fill', 'ev.key', 'ev.unlock', 'ev.lever', 'ev.slide', 'ev.bslide', 'prevst']:
    var(n, 1 if n == 'lv' else 0)
for n, cnt in (('pl', NP), ('gt', NG), ('dp', ND), ('rb', NRB), ('rc', NRB), ('lp', NLV), ('bp', NB), ('bs', NB), ('kp', NK), ('du', ND)):
    for k in range(1, cnt + 1): var(f'{n}.{k}')
for a in ('T', 'O', 'K'):
    for i in range(0, NC + 1): var(f'{a}.{i}')   # .0 stays 0: a cell outside the board is solid
p['lists'] = [{'name': 'LT', 'kind': 'number', 'initial': TERR}, {'name': 'LI', 'kind': 'number', 'initial': ITEMS},
              {'name': 'PAR', 'kind': 'number', 'initial': PAR}, {'name': 'PAR2', 'kind': 'number', 'initial': PAR2},
              {'name': 'NM', 'kind': 'text', 'initial': [L['name'] for L in LEVELS]}, {'name': 'TIP', 'kind': 'text', 'initial': [L['tip'] for L in LEVELS]},
              {'name': 'H', 'kind': 'number', 'initial': []}]
p['textVariables'] = [{'name': 'nm', 'initial': '', 'saved': False}, {'name': 'tip', 'initial': '', 'saved': False}]

# cell → screen
cx = lambda c: F(f'{BX} + (({c}) - 1) % {COLS} * {CELL}')
cy = lambda c: F(f'{BY} + floor((({c}) - 1) / {COLS}) * {CELL}')

exec(open(os.path.join(HERE, 'pictures.py')).read())
exec(open(os.path.join(HERE, 'play.py')).read())
exec(open(os.path.join(HERE, 'menus.py')).read())

json.dump(p, open(OUT, 'w'), separators=(',', ':'))
open(os.path.join(HERE, 'used-files.txt'), 'w').write('\n'.join(sorted(USED)) + '\n')
print(f'wrote {OUT}: {os.path.getsize(OUT) // 1024} KB, {NL} rooms, {len(A)} assets')
