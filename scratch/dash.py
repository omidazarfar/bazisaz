import sys, math; sys.path.insert(0, 'examples/base-games/shrine-guard/build')
from lab import Lab
for m, boss, nw in ((2, 'samurai', 10), (1, 'kslime', 8)):
    L = Lab('examples/base-games/shrine-guard/game.json', f'scratch/dash{m}', scene=f'play{m}', set={'wave': nw - 1, 'cdon': 1, 'cd': 1})
    L.adv(30); prev = None; sp = []
    for i in range(70):
        L.adv(10)
        e = L.obs(tags=[boss], fields=('x', 'y'))['result']['entities']
        if e:
            p = (e[0]['x'], e[0]['y'])
            if prev: sp.append(round(math.dist(p, prev) * 6))
            prev = p
    print(m, boss, 'speed px/s every 1/6 s:', sp)
    r = L.obs(shot=True); print(r['result']['screenshotPath'])
    L.close()
