import sys, json; sys.path.insert(0, 'examples/base-games/shrine-guard/build')
from lab import Lab, find
L = Lab('scratch/proto/proto.json', 'scratch/proto/lab4', picture_scale=2)
L.adv(240)
L.tap(650, 80, 5)  # boom: 1 dmg each
r = L.obs(tags=['foe'], fields=('x','y','values'))['result']
print([(e['instance'], e['values']) for e in r['entities']])
r = L.obs(shot=True); print(find(r,'screenshotPath') or [v for k,v in r['result'].items() if 'png' in str(v)][:2])
L.close()
