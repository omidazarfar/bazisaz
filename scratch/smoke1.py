import sys, json; sys.path.insert(0, '/home/claude/trial4/examples/base-games/shrine-guard/build')
from lab import Lab
from data import *
from maps import spot_centre
L = Lab('/home/claude/trial4/examples/base-games/shrine-guard/game.json', '/home/claude/trial4/scratch/smoke1', scene='play1')
V = ['coins','lives','wave','run','si','we','cdon','cd','pan','sel','pick','kills','built','ptop','spd','over']
L.adv(30); print(L.vars(V))
cx, cy = spot_centre(MAPS[1]['spots'][2])     # spot 3
L.tap(cx, cy, 20); print('spot tapped', L.vars(V))
r = L.obs(shot=True); print(r['result'].get('screenshot') or [k for k in r['result']][:40])
L.tap(12+88, 870+84+90, 20); print('card 1 picked', L.vars(V))
L.tap(12+88, 870+84+90, 20); print('card 1 bought', L.vars(V))
r = L.obs(tags=['tw','rg'], fields=('x','y','values'))['result']; print([(e['definition'] if 'definition' in e else e.get('id'), round(e['x']), round(e['y']), e['values']) for e in r['entities']])
L.tap(565, 1144+68, 20); print('start', L.vars(V))
L.adv(600); print(L.vars(V))
r = L.obs(shot=True)
L.adv(600); print(L.vars(V))
L.close()
