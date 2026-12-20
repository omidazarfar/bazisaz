import sys, json; sys.path.insert(0, 'examples/base-games/shrine-guard/build')
from lab import Lab, find
L = Lab('scratch/proto/proto.json', 'scratch/proto/lab5')
for i in range(6):
    L.adv(30)
    r = L.obs(tags=['foe'], fields=('x','y'))['result']
    print(L.frame, [(e['instance'], round(e['x']+28), round(e['y']+28)) for e in r['entities']])
L.close()
