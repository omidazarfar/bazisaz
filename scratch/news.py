import sys; sys.path.insert(0, '/home/claude/trial4/examples/base-games/shrine-guard/build')
from lab import Lab
L = Lab('/home/claude/trial4/examples/base-games/shrine-guard/game.json', '/home/claude/trial4/scratch/news', scene='play2')
L.adv(30); L.tap(581, 62, 4)
L.tap(565, 1212, 30)
for i in range(3):
    L.adv(60); r = L.obs(ids=['m2-banner', 'm2-banner2', 'm2-newsbg'], fields=('visible',), variables=['wave','hasnews'])['result']
    print(L.frame, r['variables'], [(e['definition'], e['visible']) for e in r['entities']])
# call waves 2 and 3 quickly to see the shellback news
for w in range(2):
    for _ in range(40):
        L.adv(30)
        if L.vars(['cdon'])['cdon'] == 1: break
    L.tap(565, 1212, 100)
r = L.obs(shot=True, variables=['wave','news'])['result']; print(r['variables'], r['screenshotPath'])
L.close()
