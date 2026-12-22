"""Every menu and button in one lab session, played from the title with ordinary taps and keys:
title -> level select (only 1-1 open, a tap on a locked card refused) -> 1-1 -> pause/resume -> pause/restart ->
the 1-1 route to the flag (win screen, stars kept, 1-2 opened) -> NEXT -> pause/LEVELS (1-2 open, 3 stars on 1-1)
-> 1-2 played carelessly to the fail screen -> TRY AGAIN (hearts back) -> sound off and on.
  python3 build/features.py        results in build/features.json, pictures in test-results/star-hopper/features/"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from lab import Lab
from prove import Run, OUT
from routes import ROUTES

L = Lab(os.path.join(HERE, '..', 'game.json'), os.path.join(OUT, 'features'))
checks, pics = [], {}


def look(ids=(), variables=('unl', 'st.1', 'hp', 'won', 'sn', 'snd')):
    r = L.obs(ids=list(ids), variables=list(variables), fields=('x', 'y', 'visible', 'values'))['result']
    return r['scene'], r['variables'], {e['definition']: e for e in r.get('entities', [])}, r.get('gamePaused')


def check(name, ok, detail=''):
    checks.append({'check': name, 'ok': bool(ok), 'detail': detail}); print(('PASS ' if ok else 'FAIL ') + name, detail)


def shot(name):
    pics[name] = L.shot()


L.adv(30); shot('title')
sc, v, _, _ = look(); check('opens on the title', sc == 'title', sc)
L.tap(640, 276, 50); sc, v, e, _ = look(['s-lk1', 's-lk2']); shot('select-start')
check('PLAY opens the level select', sc == 'select', sc)
check('only 1-1 is open at first', v['unl'] == 1 and not e['s-lk1']['visible'] and e['s-lk2']['visible'], json.dumps(v))
L.tap(515, 219, 40); sc, v, _, _ = look(); check('a locked level does not open', sc == 'select', sc)
L.tap(265, 219, 50); sc, v, e, _ = look(['l1-hero']); check('card 1-1 opens level 1-1', sc == 'l1', sc)
x0 = e['l1-hero']['x']
L.adv(30)
L.tap(1222, 56, 10); sc, v, e, paused = look(['l1-hero']); shot('pause')
check('II opens the pause screen and pauses', paused, str(paused))
L.adv(60, [{'at': 0, 'type': 'hold', 'code': 'ArrowRight', 'frames': 50}]); sc, v, e1, paused = look(['l1-hero'])
check('nothing moves while paused', abs(e1['l1-hero']['x'] - e['l1-hero']['x']) < 1, f"{e['l1-hero']['x']} -> {e1['l1-hero']['x']}")
L.tap(640, 245, 20); sc, v, e, paused = look(['l1-hero']); check('RESUME goes on', not paused, str(paused))
L.adv(60, [{'at': 0, 'type': 'hold', 'code': 'ArrowRight', 'frames': 50}]); sc, v, e, _ = look(['l1-hero'])
check('the hero runs again', e['l1-hero']['x'] > x0 + 100, str(e['l1-hero']['x']))
L.tap(1222, 56, 10); L.tap(640, 341, 50); sc, v, e, paused = look(['l1-hero'])
check('RESTART starts the level again', sc == 'l1' and abs(e['l1-hero']['x'] - x0) < 2 and not paused, f"{sc} x {e['l1-hero']['x']}")
L.adv(30)
# the 1-1 route, as prove.py plays it, in this same session
r = Run.__new__(Run); r.n = 1; r.hero = 'l1-hero'; r.shots = False; r.verbose = False; r.L = L; r.keys = set(); r.log = []; r.hp = 3; r.pics = []
import time; r.t0 = time.time(); r.state()
res = r.follow(ROUTES[1])
sc, v, e, paused = look(['l1-wstars']); shot('win')
check('the flag opens the win screen', v['won'] == 1 and paused, json.dumps(v))
check('the stars of the run are kept as the best of 1-1', v['st.1'] == res['stars'] and v['st.1'] >= 1, f"st.1 {v['st.1']}, run {res['stars']}")
check('winning 1-1 opens 1-2', v['unl'] == 2, str(v['unl']))
check('the win screen shows the stars won', (e['l1-wstars'].get('values') or {}).get('f') == res['stars'], json.dumps(e['l1-wstars'].get('values')))
L.tap(640, 368, 50); sc, v, _, _ = look(); check('NEXT goes to 1-2', sc == 'l2', sc)
L.adv(30); L.tap(1222, 56, 10); L.tap(640, 533, 50)
sc, v, e, _ = look(['s-lk2', 's-lk3', 's-st1']); shot('select-after-win')
check('LEVELS goes back to the select', sc == 'select', sc)
check('1-2 is open now, 1-3 still locked', not e['s-lk2']['visible'] and e['s-lk3']['visible'])
check('the 1-1 card shows its best stars', (e['s-st1'].get('values') or {}).get('f') == v['st.1'], json.dumps(e['s-st1'].get('values')))
L.tap(515, 219, 50); sc, v, _, _ = look(); check('card 1-2 opens 1-2', sc == 'l2', sc)
# a careless player: holds right, never jumps -> falls into the first gap three times
L.adv(0, [{'at': 0, 'type': 'keyDown', 'code': 'ArrowRight'}])
for _ in range(60):
    L.adv(20); sc, v, _, paused = look()
    if v['won'] == 2 and paused: break
L.adv(0, [{'at': 0, 'type': 'keyUp', 'code': 'ArrowRight'}]); L.adv(10)
sc, v, _, paused = look(); shot('fail')
check('three falls open the fail screen', v['won'] == 2 and v['hp'] <= 0 and paused, json.dumps(v))
L.tap(640, 416, 50); sc, v, e, paused = look(['l2-hero'])
check('TRY AGAIN restarts with 3 hearts', sc == 'l2' and v['hp'] == 3 and v['won'] == 0 and not paused, json.dumps(v))
L.adv(30); L.tap(1222, 56, 10); L.tap(640, 437, 10); sc, v, e, _ = look(['l2-sound-t'])
check('SOUND switches the sound off (kept)', v['snd'] == 0, str(v['snd']))
L.tap(640, 437, 10); sc, v, e, _ = look(); check('and on again', v['snd'] == 1, str(v['snd']))
L.close()
out = {'checks': checks, 'passed': sum(c['ok'] for c in checks), 'of': len(checks), 'pictures': pics}
json.dump(out, open(os.path.join(HERE, 'features.json'), 'w'), indent=1)
print(f"{out['passed']} of {out['of']} checks passed")
