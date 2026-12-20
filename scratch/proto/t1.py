import sys, json; sys.path.insert(0, 'examples/base-games/shrine-guard/build')
from lab import Lab, find
L = Lab('scratch/proto/proto.json', 'scratch/proto/lab1')
print(json.dumps(L.start)[:600])
L.adv(60)
r = L.obs(variables=['coins','lives','shots','hits'], tags=['foe'])
print(json.dumps(r)[:3000])
L.close()
