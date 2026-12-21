"""A picture of each map mid-wave on a tall phone (the lab's phone-portrait layout, 390 x 844), from the map's start:
the good plan's first two defenders are built through the real panel, then the waves are called.
python3 build/phone.py [out dir]"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from lab import Lab
from data import *
from maps import spot_centre
from bot import PLANS
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', '..', '..', 'test-results', 'shrine-guard-phone')
EXTRA = 844 * W / 390 - H                 # the lab's view is in design units: 720 wide, 1558 tall; the map is centred
world = lambda x, y: (x, y + EXTRA / 2)   # a point of the map, as tapped
# the bottom bar sits below y 1280 there, where the lab refuses taps: START / CALL are pressed with their key (Space)
SPACE = [{'at': 0, 'type': 'hold', 'code': 'Space', 'frames': 1}]
for m in MAPS:
    L = Lab(os.path.join(HERE, '..', 'game.json'), os.path.join(out, f'map{m}'), scene=f'play{m}', extra=['--layout', 'phone-portrait'])
    L.adv(30)
    for st in PLANS[(m, 'good')][:2]:
        cx, cy = spot_centre(MAPS[m]['spots'][st[1] - 1]); pt = PANEL_TOP if cy > 640 else PANEL_Y
        L.tap(*world(cx, cy), 8); L.tap(*world(98 + 176 * (st[2] - 1), pt + 175), 6); L.tap(*world(98 + 176 * (st[2] - 1), pt + 175), 8)
    L.adv(8, SPACE)
    for _ in range(3):
        L.adv(60 * 12); L.adv(8, SPACE)
    L.adv(60 * 6)
    r = L.obs(shot=True, variables=['wave', 'lives', 'coins'])['result']; print(m, r['variables'], r['view'], r['screenshotPath'])
    L.close()
