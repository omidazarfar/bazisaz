import sys, json; sys.path.insert(0, 'examples/base-games/shrine-guard/build')
from lab import Lab, find
L = Lab('scratch/proto/proto.json', 'scratch/proto/lab3')
V=['coins','lives','shots','hits','built','booms','bhits','spd']
def foes(tags=('foe',)):
    r = L.obs(variables=V, tags=list(tags), fields=('x','y','values'))['result']
    print(L.frame, r['variables'], [(e['id'] if 'id' in e else e.get('definition'), e['instance'], round(e['x']), round(e['y']), e.get('values',{})) for e in r['entities']])
L.adv(300)
foes()
# tap the spot to build, then tap it again (tower on top, circle on top)
L.tap(340, 680, 30); foes(('rng','tower'))
L.tap(340, 680, 30); foes(('rng','tower'))
L.tap(480, 340, 30); foes(('rng','tower'))   # sp2
# boom at p02 (100,500) — foes passing there
L.tap(650, 80, 5); foes()
L.adv(20); foes()
L.tap(530, 80, 5)
L.adv(120); foes()
L.close()
