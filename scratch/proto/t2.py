import sys, json; sys.path.insert(0, 'examples/base-games/shrine-guard/build')
from lab import Lab, find
L = Lab('scratch/proto/proto.json', 'scratch/proto/lab2')
def foes():
    r = L.obs(variables=['coins','lives','shots','hits','built'], tags=['foe'], fields=('x','y','values'))['result']
    print(L.frame, r['variables'], [(e['instance'], round(e['x']), round(e['y']), e.get('values',{}).get('hp')) for e in r['entities']])
L.adv(150); foes()
L.adv(60); foes()
L.tap(340, 680, 30); foes()
L.adv(90); foes()
L.adv(90); foes()
L.adv(60); foes()   # ~8s: slow applied at 6 s
L.adv(60); foes()
L.adv(120); foes()
r = L.obs(shot=True)
print(find(r, 'screenshotPath') or find(r,'png') or json.dumps(r)[:400])
L.close()
