"""The game's own buttons in one lab session from the title, on a fresh phone: the room select (locked and open
rooms), a lesson card, moves, UNDO, RESTART, a win with three stars, NEXT, a win with fewer stars, ROOMS and the
stars and locks shown there. Each check is a lab assertion; the run stops at the first that fails.
python3 build/features.py [out dir]"""
import sys, os, json, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from model import *
from levels import LEVELS
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..')); GAME = os.path.join(HERE, '..', 'game.json')
SOL = json.load(open(os.path.join(HERE, 'solutions.json')))
LET = {'U': 1, 'R': 2, 'D': 3, 'L': 4}
SW = {1: (0, -220), 2: (220, 0), 3: (0, 220), 4: (-220, 0)}
steps = []; f = 0
def adv(n, inputs=()):
    global f
    steps.append({'operation': 'advance', 'frames': n, 'inputs': list(inputs)}); f += n
def tap(x, y, wait=40): adv(wait, [{'frame': f, 'type': 'tap', 'x': x, 'y': y}])
def swipe(d, wait=14):
    dx, dy = SW[d]; adv(wait, [{'version': 2, 'frame': f, 'type': 'swipe', 'x': 360, 'y': 560, 'toX': 360 + dx, 'toY': 560 + dy, 'frames': 6}])
def obs(ids=(), vars=(), shot=False):
    o = {'operation': 'observe', 'mode': 'screenshot' if shot else 'state', 'variables': list(vars), 'diagnostics': []}
    if ids: o['entityIds'] = list(ids); o['fields'] = ['visible', 'values']
    steps.append(o)
def check(path, op, value): steps.append({'operation': 'assert', 'path': path, 'op': op, 'value': value})
def room_xy(n):
    w, i = (n - 1) // 6 + 1, (n - 1) % 6; return 18 + i * 116 + 52, 150 + (w - 1) * 236 + 36 + 60
V = ['lv', 'unl', 'moves', 'won', 'pc', 'st.1', 'st.2', 'bm.1', 'bm.2', 'stars']
adv(40); tap(360, 1035, 80)                                   # title: PLAY
obs(['lk1', 'lk2'], V, shot=True); check('scene', 'eq', 'select'); check('entities.0.visible', 'eq', False); check('entities.1.visible', 'eq', True)
x, y = room_xy(2); tap(x, y, 60); obs((), V); check('scene', 'eq', 'select')   # room 2 is locked
x, y = room_xy(1); tap(x, y, 90); obs((), V); check('scene', 'eq', 'play'); check('variables.lv', 'eq', 1)
tap(360, 640, 50)                                             # the lesson card: Continue
L1 = Level(LEVELS[0]['rows']); start = L1.start[0]
swipe(2); swipe(2); obs((), V); check('variables.moves', 'eq', 2)
tap(107, 1141, 30); obs((), V); check('variables.moves', 'eq', 1); check('variables.pc', 'eq', start + 1)       # UNDO
tap(613, 1141, 80); obs((), V); check('variables.moves', 'eq', 0); check('variables.pc', 'eq', start)           # RESTART
for c in SOL['1']['solution']: swipe(LET[c])
adv(90); obs(['ws1', 'ws2', 'ws3'], V, shot=True)
check('variables.won', 'eq', 1); check('variables.st.1', 'eq', 3); check('variables.bm.1', 'eq', len(SOL['1']['solution'])); check('variables.unl', 'eq', 2)
check('entities.2.values.f', 'eq', 1)
tap(360, 698, 90); obs((), V); check('variables.lv', 'eq', 2); check('variables.moves', 'eq', 0); check('variables.won', 'eq', 0)   # NEXT
tap(360, 640, 50); tap(360, 640, 50)                          # room 2's lesson has two cards
L2 = Level(LEVELS[1]['rows']); slow = 'RL' * 2 + SOL['2']['solution']
assert L2.won(L2.play([LET[c] for c in slow]))
for c in slow: swipe(LET[c])
adv(90); obs(['ws3'], V, shot=True); check('variables.won', 'eq', 1); check('variables.st.2', 'eq', 2); check('entities.0.values.f', 'eq', 0); check('variables.unl', 'eq', 3)
tap(490, 810, 90)                                             # ROOMS on the win screen
obs(['ls1', 'ls2', 'lk3', 'lk4'], V, shot=True); check('scene', 'eq', 'select')
check('entities.0.values.f', 'eq', 3); check('entities.1.values.f', 'eq', 2); check('entities.2.visible', 'eq', False); check('entities.3.visible', 'eq', True)
steps.append({'operation': 'close'})
out = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'test-results', 'stone-temple-features'))
os.makedirs(out, exist_ok=True); sp = os.path.join(out, 'script.json'); json.dump({'version': 1, 'steps': steps}, open(sp, 'w'))
r = subprocess.run(['node', 'scripts/game.mjs', 'playtest', GAME, '--out', out, '--script', sp], cwd=ROOT, capture_output=True, text=True)
res = json.load(open(os.path.join(out, 'result.json')))
print('all checks passed' if res.get('ok') else f"FAILED: {res.get('error')}", f"({len(res.get('assertions', []))} assertions)", out)
for a in res.get('assertions', []):
    if not a.get('ok', a.get('passed', True)): print(a)
