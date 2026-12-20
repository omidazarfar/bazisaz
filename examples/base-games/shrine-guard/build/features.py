"""Every button of Shrine Guard in one lab session from the title, on fresh storage: title, map select (a locked map
refuses), building (pick, then confirm), upgrade, sell, a refused upgrade, the panel moving to the top for a low pad,
closing it by tapping open ground, speed, pause (the clock stands still), START, CALL early (the bonus is paid),
RESTART, a whole map won by a scripted build (stars and the next map unlocked), the map select after it, the next map,
a map lost, RETRY.
python3 build/features.py [out dir]   -> prints each check; exits 1 if one fails."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from lab import Lab
from data import *
from maps import spot_centre
from bot import Bot, PLANS, V

out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', '..', '..', 'test-results', 'shrine-guard-features')
results = []
def check(name, ok, got=None):
    results.append((name, bool(ok), got)); print(('PASS ' if ok else 'FAIL ') + name + ('' if got is None else f'   ({got})'), flush=True)

b = Bot.__new__(Bot); b.m = 1; b.M = MAPS[1]; b.speed = 2; b.log = []; b.spots = {i: dict(k=0, l=0) for i in range(1, len(MAPS[1]['spots']) + 1)}
b.L = Lab(os.path.join(HERE, '..', 'game.json'), out)
L = b.L
def ent(ids=(), tags=(), fields=('values', 'visible')):
    r = L.obs(ids=ids, tags=tags, fields=fields)['result']
    return r['entities']
def byid(ids): return {e['definition']: e for e in ent(ids=ids)}
def state(names=V):
    r = L.obs(variables=list(names))['result']; v = dict(r['variables']); v['_scene'] = r['scene']; v['_paused'] = r['gamePaused']; return v

L.adv(40); check('starts on the title', state()['_scene'] == 'title')
L.tap(360, 1040, 60); check('PLAY opens the map select', state()['_scene'] == 'maps')
e = byid(['mlk1', 'mlk2', 'mlk3']); check('only map 1 is open', e['mlk1']['visible'] is False and e['mlk2']['visible'] and e['mlk3']['visible'])
L.tap(360, 160 + 300 + 138, 60); check('a locked map refuses', state()['_scene'] == 'maps')
L.tap(360, 160 + 138, 70); v = state(); check('map 1 opens: 220 coins, 20 lives, wave 0', v['_scene'] == 'play1' and (v['coins'], v['lives'], v['wave']) == (MAPS[1]['coins'], 20, 0), (v['coins'], v['lives'], v['wave']))
# ---- build: pick, then confirm
pt = b.select(3); v = state(); check('a tap on a pad opens the build panel', v['pan'] == 1 and v['sel'] == 3, (v['pan'], v['sel']))
b.tap(98, pt + 175, 8); v = state(); check('the first tap on ARCHER only picks it', v['pick'] == 1 and v['coins'] == 220, (v['pick'], v['coins']))
r = byid(['m1-rview']); check('...and shows its range at the pad', r['m1-rview']['visible'] is True)
b.tap(98, pt + 175, 8); v = state(); check('the second tap builds it (70 coins)', v['coins'] == 150 and v['pan'] == 0, (v['coins'], v['pan']))
sp = byid(['m1-sp3'])['m1-sp3']['values']; check('the pad keeps an archer of level 1', (sp['k'], sp['l'], sp['s']) == (1, 1, 70), sp)
# ---- upgrade, then sell
b.select(3); v = state(['pan', 'ucost', 'refund']); check('a built pad opens the upgrade panel (upgrade 80, sell +42)', (v['pan'], v['ucost'], v['refund']) == (2, 80, 42), v)
L.tap(290, PANEL_Y + 208, 8); v = state(['coins', 'sell', 'pan'])
tw = [x for x in ent(tags=['tw']) if x['values']['n'] == 3]
check('UPGRADE pays 80 and puts a level-2 archer there', v['coins'] == 70 and v['sell'] == 2 and len(tw) == 1 and tw[0]['definition'] == 'm1-tw12', (v, [x['definition'] for x in tw]))
L.tap(580, PANEL_Y + 208, 8); v = state(['coins', 'pan'])
sp = byid(['m1-sp3'])['m1-sp3']['values']; tw = [x for x in ent(tags=['tw', 'rg']) if x['values']['n'] == 3]
check('SELL gives back 60% (+90) and clears the pad', v['coins'] == 160 and sp['k'] == 0 and not tw and v['pan'] == 0, (v, sp, len(tw)))
# ---- a low pad: the panel goes to the top of the map
cx, cy = spot_centre(MAPS[1]['spots'][10]); L.tap(cx, cy, 8); v = state(['ptop', 'pan', 'sel'])
check('for a low pad the panel moves to the top', v['ptop'] == PANEL_TOP and v['pan'] == 1 and v['sel'] == 11, v)
L.tap(98 + 176 * 2, PANEL_TOP + 175, 6); L.tap(98 + 176 * 2, PANEL_TOP + 175, 8); v = state()
check('a monk is built from the top panel (80)', v['coins'] == 80, v['coins'])
L.tap(cx, cy, 8); L.tap(290, PANEL_TOP + 208, 8); v = state(['coins', 'sell'])
check('an upgrade the coins cannot pay is refused', v['coins'] == 80 and v['sell'] == 1, v)
L.tap(560, 300, 8); v = state(); check('a tap on open ground closes the panel', v['pan'] == 0, v['pan'])
# ---- speed and pause
L.tap(581, 62, 6); v = state(); check('the speed button makes it 2x', v['spd'] == 2, v['spd'])
L.tap(581, 62, 6); v = state(); check('...and 1x again', v['spd'] == 1, v['spd'])
L.tap(565, 1212, 30); v = state(['wave', 'run', 'wt']); check('START sends wave 1', v['wave'] == 1 and v['run'] == 1, v)
L.adv(120)
pos = lambda: {f['instance']: (f['x'], f['y']) for f in ent(tags=['foe'], fields=('x', 'y'))}
import math
p0 = pos(); L.adv(30); p1 = pos(); L.tap(581, 62, 2); p2 = pos(); L.adv(30); p3 = pos()
i = next(k for k in p0 if k in p3); d1 = math.dist(p0[i], p1[i]); d2 = math.dist(p2[i], p3[i])
check('at 2x a slime walks twice as far in the same time', 1.7 < d2 / max(d1, 1e-6) < 2.3, f'{d1:.1f} px then {d2:.1f} px in 30 frames')
v1 = state(['wt']); L.tap(669, 62, 10); v = state(['paused', 'wt']); check('the pause button pauses the game', v['_paused'] and v['paused'] == 1, v)
L.adv(90); v2 = state(['wt']); check('while paused the wave clock stands still', v2['wt'] == v['wt'], (v['wt'], v2['wt']))
L.tap(360, 550, 10); v = state(['paused']); check('RESUME goes on', v['paused'] == 0 and not v['_paused'], v)
for _ in range(40):
    L.adv(30)
    if state(['cdon'])['cdon'] == 1: break
v = state(['cdon', 'bonus', 'coins', 'wave']); check('after the wave is out, the next one counts down with a bonus', v['cdon'] == 1 and v['bonus'] > 0, v)
c0 = v['coins']; L.tap(565, 1212, 4); v2 = state(['wave', 'coins', 'bonus'])
check('CALL sends the next wave at once and pays the bonus', v2['wave'] == 2 and v2['coins'] >= c0 + v['bonus'] - 2, (v['bonus'], c0, v2))
# ---- restart, then win the map with the good plan
L.tap(669, 62, 10); L.tap(360, 680, 70); v = state(V + ['paused']); check('RESTART starts the map again', (v['wave'], v['coins'], v['lives'], v['paused']) == (0, 220, 20, 0), v)
res = b.run(PLANS[(1, 'good')]); v = state(['over', 'stars', 'st.1', 'unl', 'lives'])
check('the good build wins map 1', res['result'] == 'won', res)
check('the win screen gives 3 stars for 18+ lives, saves them and opens map 2', v['over'] == 1 and v['stars'] == 3 and v['st.1'] == 3 and v['unl'] == 2, v)
w = byid(['m1-wstars'])['m1-wstars']; check('...and shows three stars', w['visible'] and w['values']['f'] == 3, w)
L.tap(440, 830, 70); v = state(); check('MAPS goes to the map select', v['_scene'] == 'maps')
e = byid(['mlk2', 'mlk3', 'ms1']); check('map 2 is open now, map 3 not, map 1 shows 3 stars', e['mlk2']['visible'] is False and e['mlk3']['visible'] and e['ms1']['values']['f'] == 3, e)
L.tap(360, 160 + 300 + 138, 70); v = state(); check(f"map 2 opens: {MAPS[2]['coins']} coins", v['_scene'] == 'play2' and v['coins'] == MAPS[2]['coins'], (v['_scene'], v['coins']))
# ---- lose map 2 with nothing built: call every wave at once
L.tap(581, 62, 4)
for _ in range(300):
    v = state(['over', 'cdon', 'wave', 'lives'])
    if v['over']: break
    L.tap(565, 1212, 4); L.adv(30)
v = state(['over', 'lives', 'wave']); check('with nothing built the shrine falls', v['over'] == 2 and v['lives'] == 0, v)
lo = byid(['m2-lt'])['m2-lt']; check('...and the lose screen shows', lo['visible'] is True)
L.tap(360, 670, 70); v = state(); check('RETRY starts map 2 again', v['_scene'] == 'play2' and (v['wave'], v['lives'], v['over'], v['coins']) == (0, 20, 0, MAPS[2]['coins']), v)
L.obs(shot=True)
L.close()
bad = [r for r in results if not r[1]]
print(f'{len(results) - len(bad)} of {len(results)} checks passed')
json.dump([{'check': n, 'ok': o, 'got': str(g)} for n, o, g in results], open(os.path.join(out, 'features.json'), 'w'), indent=1)
sys.exit(1 if bad else 0)
