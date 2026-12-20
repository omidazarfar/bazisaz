import sys, json; sys.path.insert(0, 'examples/base-games/shrine-guard/build')
from lab import Lab, find
L = Lab('scratch/proto/proto.json', 'scratch/proto/lab6')
V=['built','covt','anyt']
L.adv(30)
L.tap(480, 300, 20); print('fixed cover over spot2', L.vars(V))
L.tap(340, 700, 20); print('world cover over spot1', L.vars(V))
L.tap(600, 1000, 20); print('empty ground', L.vars(V))
L.tap(480, 360, 20); print('spot2 uncovered part', L.vars(V))
L.close()
