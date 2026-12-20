"""Pictures of rooms as the game draws them, through the real room select: one lab session, a tap on each room's
button, a picture, then ROOMS. python3 build/gallery.py <out dir> [first last] [--scale 2]"""
import sys, os, json, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
GAME = os.environ.get('GAME', os.path.join(HERE, '..', 'game.json'))
out = os.path.abspath(sys.argv[1]); a = int(sys.argv[2]) if len(sys.argv) > 2 else 1; b = int(sys.argv[3]) if len(sys.argv) > 3 else 24
steps = [{'operation': 'advance', 'frames': 40}]; f = 40
for n in range(a, b + 1):
    w, i = (n - 1) // 6 + 1, (n - 1) % 6
    x, y = 18 + i * 116 + 52, 150 + (w - 1) * 236 + 36 + 60
    steps += [{'operation': 'advance', 'frames': 60, 'inputs': [{'frame': f, 'type': 'tap', 'x': x, 'y': y}]}, {'operation': 'observe', 'mode': 'screenshot'}]; f += 60
    # a lesson card takes the first tap (Continue; only once it has been up 0.6 s); the second goes to ROOMS
    steps += [{'operation': 'advance', 'frames': 50, 'inputs': [{'frame': f + 40, 'type': 'tap', 'x': 72, 'y': 52}]}]; f += 50
    steps += [{'operation': 'advance', 'frames': 90, 'inputs': [{'frame': f, 'type': 'tap', 'x': 72, 'y': 52}]}]; f += 90  # the room select's fade and tap grace
steps.append({'operation': 'close'})
os.makedirs(out, exist_ok=True); sp = os.path.join(out, 'script.json'); json.dump({'version': 1, 'steps': steps}, open(sp, 'w'))
args = ['node', 'scripts/game.mjs', 'playtest', GAME, '--out', out, '--scene', 'select', '--set', 'unl=24', '--script', sp]
if '--scale' in sys.argv: args += ['--picture-scale', sys.argv[sys.argv.index('--scale') + 1]]
r = subprocess.run(args, cwd=ROOT, capture_output=True, text=True)
res = json.load(open(os.path.join(out, 'result.json')))
print('ok' if res.get('ok') else res.get('error'), sorted(p for p in os.listdir(out) if p.endswith('.png')))
