"""Proof of every room in the official lab: python3 build/prove.py [first last] [--wrong 2]
For each room: its shortest solution (solutions.json, found by model.py's breadth-first search) is swiped in the
lab from the room's start; the game must say won after exactly that many moves, with the state equal to the
model's after every move. Then --wrong N shuffled orders of the same moves are swiped: each must not win.
Writes build/proofs.json."""
import sys, os, json, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from labtest import *
SOL = json.load(open(os.path.join(HERE, 'solutions.json')))
a = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 1
b = int(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2].isdigit() else len(LEVELS)
nw = int(sys.argv[sys.argv.index('--wrong') + 1]) if '--wrong' in sys.argv else 2
PF = os.path.join(HERE, 'proofs.json'); proofs = json.load(open(PF)) if os.path.exists(PF) else {}
for n in range(a, b + 1):
    sol = SOL[str(n)]['solution']; mv = [LET[c] for c in sol]
    bad, lines, obs, res, out = run(n, mv, frames=14)
    last = obs[len(mv) - 1]['variables'] if len(obs) >= len(mv) else {}
    won_at = next((i + 1 for i, o in enumerate(obs) if o['variables']['won'] == 1), None)
    ok = bad == 0 and won_at == len(mv) and last.get('moves') == len(mv)
    rec = {'name': LEVELS[n - 1]['name'], 'par': len(mv), 'solution': sol, 'lab': {'won_after_moves': won_at, 'moves_counter': last.get('moves'), 'state_diffs': bad, 'error': res.get('error')}, 'proved': ok, 'wrong': []}
    L = Level(LEVELS[n - 1]['rows']); r = random.Random(n)
    tries = 0
    while len(rec['wrong']) < nw and tries < 200:
        tries += 1; w = mv[:]; r.shuffle(w)
        if L.won(L.play(w)) or w == mv: continue
        bad2, lines2, obs2, res2, _ = run(n, w, frames=14)
        won2 = any(o['variables']['won'] == 1 for o in obs2)
        rec['wrong'].append({'moves': letters(w), 'lab_won': won2, 'state_diffs': bad2})
    rec['wrong_all_failed'] = all(not x['lab_won'] for x in rec['wrong'])
    proofs[str(n)] = rec
    print(f"room {n:2} {rec['name']:24} par {len(mv):2}: {'PROVED' if ok else 'NOT PROVED'} (won after {won_at}, counter {last.get('moves')}, diffs {bad}); "
          f"wrong orders: {len(rec['wrong'])} tried, {'all failed' if rec['wrong_all_failed'] else 'ONE WON'}", flush=True)
    json.dump(proofs, open(PF, 'w'), indent=1)
