"""Prints, for every room: fewest moves, pushes, positions, dead ends and how often random swipes (three times
the fewest moves) win; writes build/analysis.json. python3 build/analyse_all.py"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from design import analyse
from levels import LEVELS
out = {}
for n, L in enumerate(LEVELS, 1):
    a = analyse(L['rows'], 400000)
    a.pop('secs', None); out[n] = dict(name=L['name'], **a)
    print(f"{n:2} {L['name']:24} par {a['par']:2} pushes {a['pushes']:2} fills {a['fills']} keys {a['unlocks']} orb {a['levers']} slides {a['slides']:2} "
          f"gate {a['gate']} positions {a['states']:6} dead {a['dead']:.2f} random {a['rand']:.3f}", flush=True)
json.dump(out, open(os.path.join(HERE, 'analysis.json'), 'w'), indent=1)
