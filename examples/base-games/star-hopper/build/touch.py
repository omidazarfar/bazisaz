"""The on-screen touch controls in the lab (synthetic pointer events, two fingers at once), in level 1-1:
hold the right arrow -> Pip runs right; hold the left arrow -> runs left; a short and a long press of the jump
button -> a low and a high jump; the right arrow held by one finger while another presses jump -> a running jump.
  python3 build/touch.py        results in build/touch.json"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from lab import Lab
from prove import OUT

L = Lab(os.path.join(HERE, '..', 'game.json'), os.path.join(OUT, 'touch'), scene='l1')
LEFT, RIGHT, JUMP = (99, 629), (269, 629), (1176, 624)   # centres of the three discs (play.py, "touch controls")
checks = []


def hero():
    r = L.obs(ids=['l1-hero'], fields=('x', 'y', 'vx', 'vy', 'grounded'))['result']
    return [e for e in r['entities'] if e['definition'] == 'l1-hero'][0]


def hold(pos, frames, pid, at=0):
    return {'at': at, 'version': 2, 'type': 'hold', 'pointerId': pid, 'x': pos[0], 'y': pos[1], 'frames': frames}


def check(name, ok, detail=''):
    checks.append({'check': name, 'ok': bool(ok), 'detail': detail}); print(('PASS ' if ok else 'FAIL ') + name, detail)


def peak(frames, pid):
    """press jump for `frames`, return how high Pip rose (px)"""
    y0 = hero()['y']; top = y0
    L.adv(2, [hold(JUMP, frames, pid)])
    for _ in range(40):
        L.adv(2); h = hero(); top = min(top, h['y'])
        if h.get('grounded') and h['y'] >= y0 - 1: break
    return round(y0 - top)


L.adv(60)
h0 = hero()
L.adv(40, [hold(RIGHT, 40, 2)]); h1 = hero()
check('holding the right arrow runs right', h1['x'] - h0['x'] > 150, f"x {round(h0['x'])} -> {round(h1['x'])}")
L.adv(30); h2 = hero()
L.adv(30, [hold(LEFT, 30, 3)]); h3 = hero()
check('holding the left arrow runs left', h2['x'] - h3['x'] > 100, f"x {round(h2['x'])} -> {round(h3['x'])}")
L.adv(30)
low = peak(3, 4); L.adv(20); high = peak(30, 5)
check('a short press of jump hops low, a long press jumps high', 40 < low < 140 and high > 200 and high > 1.6 * low, f'low {low} px, high {high} px')
L.adv(20); h4 = hero()
L.adv(40, [hold(RIGHT, 40, 6), hold(JUMP, 20, 7, at=10)]); h5 = hero()
check('one finger on the right arrow, another on jump: a running jump', h5['x'] - h4['x'] > 150 and h5['y'] < h4['y'] - 60,
      f"x {round(h4['x'])} -> {round(h5['x'])}, y {round(h4['y'])} -> {round(h5['y'])}")
L.close()
out = {'checks': checks, 'passed': sum(c['ok'] for c in checks), 'of': len(checks)}
json.dump(out, open(os.path.join(HERE, 'touch.json'), 'w'), indent=1)
print(f"{out['passed']} of {out['of']} checks passed")
