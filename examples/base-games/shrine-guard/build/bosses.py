"""A close look at each map's boss in the lab: a fixture start on the map with the wave before the last done, its countdown
running and many coins (recorded by the lab as a fixture start, not a playthrough), the good plan built through the real panel, then
the boss wave. Watches the King Slime's children walk on from where it fell (not back to the road's start), the
Shogun's dash (its route speed jumps), the Cyclops's bats; pictures of each.
python3 build/bosses.py [out dir]"""
import sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from bot import Bot, PLANS
from data import *

out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', '..', '..', 'test-results', 'shrine-guard-bosses')
ok_all = True
for m, M in MAPS.items():
    nw = len(M['waves'])
    b = Bot(m, os.path.join(out, f'map{m}'), speed=2, set={'wave': nw - 1, 'coins': 1500, 'cdon': 1, 'cd': 3})
    L = b.L
    L.adv(30); L.tap(581, 62, 4)
    for st in PLANS[(m, 'good')]:
        if st[0] == 'b': b.build(st[1], st[2]); b.spots[st[1]] = dict(k=st[2], l=1)
        elif st[0] == 'u' and b.spots[st[1]]['l'] < 3: b.upgrade(st[1]); b.spots[st[1]]['l'] += 1
    boss = [k for k, *_ in M['waves'][-1] if 'boss' in FOES[kind_of(k)[0]]][0]
    seen = {'shot': False}; notes = []; prev = None; last_pos = None; first_seen = None
    for i in range(260):
        L.adv(20)
        r = L.obs(tags=[boss], fields=('x', 'y', 'values'), variables=['over', 'lives', 'wave'])['result']
        bo = r['entities']
        if bo:
            e = bo[0]; first_seen = first_seen or L.frame; last_pos = (e['x'], e['y'], e['values'].get('seg'))
            if prev:
                d = math.dist((e['x'], e['y']), prev) / 20 * 60
                if boss == 'samurai' and d > 2 * FOES['samurai']['speed'] * 1.8 and not any(n.startswith('dash') for n in notes): notes.append(f'dash seen: {d:.0f} px/s at 2x (walks {2 * FOES["samurai"]["speed"]})')
            prev = (e['x'], e['y'])
            if not seen['shot'] and L.frame - first_seen > 300: L.obs(shot=True); seen['shot'] = True
        if boss == 'cyclop' and bo:
            bats = L.obs(tags=['bat'], fields=('x', 'y'))['result']['entities']
            near = [x for x in bats if math.dist((x['x'], x['y']), (bo[0]['x'], bo[0]['y'])) < 150]
            if near and not any(n.startswith('summon') for n in notes): notes.append(f'summon: {len(near)} bats appeared beside the Cyclops'); L.obs(shot=True)
        if boss == 'kslime' and first_seen and not bo and not any(n.startswith('split') for n in notes):
            kids = L.obs(tags=['slime'], fields=('x', 'y'))['result']['entities']
            kids = [k for k in kids if k['definition'].startswith('m1-kid')]
            if kids:
                dmin = min(math.dist((k['x'], k['y']), last_pos[:2]) for k in kids)
                notes.append(f'split: {len(kids)} children, nearest {dmin:.0f} px from where the King fell (seg {last_pos[2]}), routes {sorted({k["definition"] for k in kids})}')
                L.adv(60); kids2 = [k for k in L.obs(tags=['slime'], fields=('x', 'y'))['result']['entities'] if k['definition'].startswith('m1-kid')]
                ys = [k['y'] for k in kids2]
                notes.append(f'one second later they are at y {sorted(round(y) for y in ys)} (the road start is at y {py(-2)})')
                L.obs(shot=True)
        if r['variables']['over']: break
    v = L.vars(['over', 'lives', 'wave'])
    print(f'map {m} boss {FOES[boss]["name"]}: over={v["over"]} lives={v["lives"]} wave={v["wave"]}; ' + '; '.join(notes), flush=True)
    b.close()
