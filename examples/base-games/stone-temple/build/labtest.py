"""Plays a list of moves in the official lab (playtest --script) and compares the game's state after every
move with model.py. Usage: python3 build/labtest.py <room> <moves like RRDDL> [--pad] [--frames 16] [--pictures]
Swipes by default; --pad taps the on-screen arrows instead. Prints one line per move and the verdict."""
import sys, os, json, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from model import *
import importlib
LEVELS = importlib.import_module(os.environ.get('LEVELS', 'levels')).LEVELS
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
GAME = os.environ.get('GAME', os.path.join(HERE, '..', 'game.json'))
NB, NK, ND = 6, 3, 3
LET = {'U': 1, 'R': 2, 'D': 3, 'L': 4, 'Z': 5}  # Z: the UNDO button
SW = {1: (0, -220), 2: (220, 0), 3: (0, 220), 4: (-220, 0)}
PADXY = {1: (360, 1078), 2: (462, 1176), 3: (360, 1176), 4: (258, 1176)}
VARS = ['pc', 'held', 'nu', 'lev', 'moves', 'won', 'go'] + [f'bp.{k}' for k in range(1, NB + 1)] + [f'bs.{k}' for k in range(1, NB + 1)] + [f'kp.{k}' for k in range(1, NK + 1)]


def expected(L, s, ev_won):
    p, b, filled, ks, held, opened, lev = s
    return p, sorted(b), sorted(filled), sorted(ks), held, lev


def run(room, moves, pad=False, frames=16, pictures=False, out=None, extra_steps=()):
    L = Level(LEVELS[room - 1]['rows'])
    steps = [{'operation': 'advance', 'frames': 30}]
    f = 30
    ls = LEVELS[room - 1].get('lesson')
    if ls and not os.environ.get('KEEP_LESSON'):
        # a lesson card is up the first time (fresh storage in the lab): a tap anywhere once it has been up 0.6 s
        # goes on, one tap per card
        for k in range(1 + len(ls.get('more', []))):
            steps.append({'operation': 'advance', 'frames': 50, 'inputs': [{'frame': f + 40, 'type': 'tap', 'x': 360, 'y': 640}]}); f += 50
        steps.append({'operation': 'advance', 'frames': 20}); f += 20
    for d in moves:
        if d == 5:  # the UNDO button
            inp = {'frame': f, 'type': 'tap', 'x': 107, 'y': 1141}
        elif pad:
            x, y = PADXY[d]; inp = {'frame': f, 'type': 'tap', 'x': x, 'y': y}
        else:
            dx, dy = SW[d]; inp = {'version': 2, 'frame': f, 'type': 'swipe', 'x': 360, 'y': 560, 'toX': 360 + dx, 'toY': 560 + dy, 'frames': 6}
        steps.append({'operation': 'advance', 'frames': frames, 'inputs': [inp]}); f += frames
        steps.append({'operation': 'observe', 'mode': 'screenshot' if pictures else 'state', 'entityIds': ['hero'], 'fields': ['x', 'y'], 'variables': VARS, 'diagnostics': []})
    steps += list(extra_steps)
    steps.append({'operation': 'close'})
    out = out or tempfile.mkdtemp(prefix='lab-', dir=os.path.join(ROOT, 'test-results'))
    sp = os.path.join(out, 'script.json'); os.makedirs(out, exist_ok=True)
    json.dump({'version': 1, 'steps': steps}, open(sp, 'w'))
    r = subprocess.run(['node', 'scripts/game.mjs', 'playtest', GAME, '--out', out, '--scene', 'play', '--set', f'lv={room}', '--script', sp], cwd=ROOT, capture_output=True, text=True)
    res = json.load(open(os.path.join(out, 'result.json')))
    obs = [o['result'] for o in res['operations'] if o['operation'] == 'observe']
    s = L.start; bad = 0; lines = []; stack = []
    for i, (d, o) in enumerate(zip(moves, obs)):
        if d == 5:
            if stack: s = stack.pop()
        else:
            t, ev = L.move(s, d)
            if t is not None: stack.append(s); s = t
        v = o['variables']
        gb = sorted(v[f'bp.{k}'] for k in range(1, NB + 1) if v[f'bs.{k}'] == 1)
        gf = sorted(v[f'bp.{k}'] for k in range(1, NB + 1) if v[f'bs.{k}'] == 2)
        gk = sorted(v[f'kp.{k}'] for k in range(1, NK + 1) if v[f'kp.{k}'] > 0)
        game = (v['pc'], gb, gf, gk, v['held'], v['lev'])
        want = (s[0], sorted(s[1]), sorted(s[2]), sorted(s[3]), s[4], s[6])
        ok = game == want; bad += not ok
        lines.append(f"{i + 1:3} {NAME.get(d, 'Z')} moves={v['moves']} won={v['won']} {'ok' if ok else 'DIFFERENT game=' + str(game) + ' model=' + str(want)}")
        if L.won(s): break
    return bad, lines, obs, res, out


if __name__ == '__main__':
    room = int(sys.argv[1]); mv = [LET[c] for c in sys.argv[2]]
    bad, lines, obs, res, out = run(room, mv, pad='--pad' in sys.argv, pictures='--pictures' in sys.argv)
    print('\n'.join(lines)); print('errors:', res.get('error'), 'out:', out)
    print('SAME AS THE MODEL' if bad == 0 else f'{bad} DIFFERENCES')
