"""A scripted player for the official lab: it builds and upgrades by a plan, with ordinary taps on the game's own
spots and buttons, starts the first wave, and plays the map to the end. It never sets a value of the game.
    python3 build/bot.py <map> <plan name> [--speed 1|2] [--call] [--out dir] [--shots]
A plan is a list of steps done in order as soon as the coins allow: ('b', spot, kind) builds, ('u', spot) upgrades,
('s', spot) sells. Plans are in PLANS below (good ones win; poor ones show where a map is lost)."""
import sys, os, json, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from lab import Lab
from data import *
from maps import spot_centre

GAME = os.path.join(HERE, '..', 'game.json')
A_, N_, M_, G_ = 1, 2, 3, 4   # archer, ninja, monk, mage

PLANS = {
    # ---- map 1
    (1, 'good'): [('b', 3, A_), ('b', 4, A_), ('b', 6, N_), ('u', 3), ('b', 7, G_), ('u', 4), ('b', 8, M_), ('u', 7), ('u', 6), ('b', 2, A_), ('u', 3), ('u', 7), ('u', 6), ('u', 4)],
    (1, 'poor'): [('b', 11, A_), ('b', 1, A_)],
    (1, 'archers'): [('b', 3, A_), ('b', 4, A_), ('b', 7, A_), ('b', 8, A_), ('b', 6, A_), ('b', 2, A_), ('b', 9, A_), ('b', 5, A_)],
    # ---- map 2
    (2, 'good'): [('b', 5, A_), ('b', 4, N_), ('b', 8, G_), ('u', 5), ('b', 7, M_), ('b', 2, A_), ('u', 8), ('u', 4), ('b', 6, A_), ('u', 2), ('u', 5), ('u', 8), ('u', 4), ('b', 10, G_), ('u', 6), ('u', 10), ('u', 10)],
    (2, 'poor'): [('b', 5, N_), ('b', 4, N_), ('b', 8, N_), ('u', 5), ('u', 4), ('b', 7, N_), ('u', 8)],
    (2, 'no-area'): [('b', 5, A_), ('b', 4, N_), ('b', 8, A_), ('u', 5), ('b', 7, N_), ('b', 2, A_), ('u', 8), ('u', 4), ('b', 6, A_), ('u', 2), ('u', 5), ('u', 8), ('u', 4), ('b', 10, N_), ('u', 6), ('u', 10), ('u', 10)],
    # ---- map 3
    (3, 'mages'): [('b', 5, A_), ('b', 7, N_), ('b', 6, G_), ('u', 5), ('b', 4, G_), ('b', 8, M_), ('u', 6), ('u', 7), ('b', 12, N_), ('u', 4), ('u', 12), ('b', 10, A_),
                  ('u', 5), ('u', 6), ('u', 7), ('u', 12), ('u', 4), ('b', 11, G_), ('u', 8), ('u', 10), ('u', 11), ('u', 11), ('u', 8), ('u', 10)],
    (3, 'good'): [('b', 5, A_), ('b', 7, N_), ('b', 4, A_), ('b', 6, N_), ('u', 5), ('b', 8, M_), ('u', 4), ('u', 6), ('b', 10, A_), ('u', 7), ('u', 10), ('b', 11, N_), ('u', 4), ('u', 6), ('u', 5), ('u', 11), ('b', 12, A_), ('u', 12), ('u', 7), ('u', 11), ('u', 12), ('u', 10)],
    (3, 'poor'): [('b', 5, A_), ('b', 6, A_), ('b', 4, A_), ('u', 5), ('u', 6), ('u', 4), ('b', 8, A_), ('u', 8), ('u', 5), ('u', 6)],
}
V = ['coins', 'lives', 'wave', 'nw', 'over', 'cdon', 'pan', 'sel', 'pick', 'kills', 'leaked', 'spd', 'stars', 'run']


def panel_top(spot_y):
    return PANEL_TOP if spot_y > 640 else PANEL_Y


class Bot:
    def __init__(self, m, out, speed=2, scene=None, set=None):
        self.m = m; self.M = MAPS[m]
        self.L = Lab(GAME, out, scene=scene or f'play{m}', set=set)
        self.log = []; self.speed = speed
        self.spots = {i: dict(k=0, l=0) for i in range(1, len(self.M['spots']) + 1)}

    def v(self): return self.L.vars(V)

    def tap(self, x, y, wait=6): self.L.tap(x, y, wait)

    def select(self, i):
        cx, cy = spot_centre(self.M['spots'][i - 1]); self.tap(cx, cy, 8); return panel_top(cy)

    def build(self, i, k):
        pt = self.select(i); x = 98 + 176 * (k - 1); y = pt + 175
        self.tap(x, y, 6); self.tap(x, y, 8)
        v = self.v()
        ok = v['pan'] == 0
        if not ok: self.tap(668, pt + 46, 6)    # close
        return ok

    def upgrade(self, i):
        pt = self.select(i); self.tap(290, pt + 208, 8)
        self.tap(668, pt + 46, 6)

    def sell(self, i):
        pt = self.select(i); self.tap(580, pt + 208, 8)

    def run(self, plan, call=False, max_seconds=600, shots=None):
        t0 = time.time(); L = self.L
        L.adv(30)
        if self.speed == 2: self.tap(581, 62, 4)
        step = 0; started = False; last_wave = -1; shot_at = None
        while True:
            v = self.v()
            if v['over']: break
            if shot_at is not None and L.frame >= shot_at: L.obs(shot=True); shot_at = None
            if L.frame / 60 > max_seconds: self.log.append('time out'); break
            if v['wave'] != last_wave:
                lk = L.vars([f'lk.{i}' for i in range(1, len(FOES) + 1)]); lk = {list(FOES)[int(k.split('.')[1]) - 1]: n for k, n in lk.items() if n}
                self.log.append(f"wave {v['wave']}: lives {v['lives']} coins {v['coins']} at {L.frame / 60:.0f}s" + (f' leaked so far {lk}' if lk else '')); last_wave = v['wave']
                if shots is not None and v['wave'] in shots: shot_at = L.frame + 420
            if step < len(plan):
                s = plan[step]; i = s[1]
                need = None
                if s[0] == 'b': need = TOWERS[s[2]]['cost'][0]
                elif s[0] == 'u': need = TOWERS[self.spots[i]['k']]['cost'][self.spots[i]['l']] if self.spots[i]['l'] < 3 else 0
                if s[0] == 's' or v['coins'] >= need:
                    before = v['coins']
                    if s[0] == 'b':
                        if self.build(i, s[2]): self.spots[i] = dict(k=s[2], l=1)
                    elif s[0] == 'u':
                        if self.spots[i]['l'] < 3: self.upgrade(i); self.spots[i]['l'] += 1
                    else: self.sell(i); self.spots[i] = dict(k=0, l=0)
                    after = self.v()['coins']
                    self.log.append(f"  {L.frame / 60:.0f}s {s} coins {before}->{after}")
                    step += 1; continue
            if not started:
                self.tap(565, 1144 + 68, 6); started = True; continue
            if call and v['cdon'] == 1: self.tap(565, 1144 + 68, 6); self.log.append(f"  {L.frame / 60:.0f}s called the next wave early"); continue
            L.adv(30)
        v = self.v()
        lk = L.vars([f'lk.{i}' for i in range(1, len(FOES) + 1)]); lk = {list(FOES)[int(k.split('.')[1]) - 1]: n for k, n in lk.items() if n}
        res = dict(leaks=lk, map=self.m, result='won' if v['over'] == 1 else 'lost' if v['over'] == 2 else 'unfinished', lives=v['lives'], wave=v['wave'],
                   stars=v['stars'], kills=v['kills'], leaked=v['leaked'], seconds=round(L.frame / 60, 1), wall=round(time.time() - t0),
                   steps=step, speed=self.speed)
        return res

    def close(self): self.L.close()


if __name__ == '__main__':
    m = int(sys.argv[1]); name = sys.argv[2]
    speed = 2 if '--speed' not in sys.argv else int(sys.argv[sys.argv.index('--speed') + 1])
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(HERE, '..', '..', '..', '..', 'test-results', f'shrine-guard-{m}-{name}')
    b = Bot(m, out, speed)
    res = b.run(PLANS[(m, name)], call='--call' in sys.argv, shots=set(range(1, 13)) if '--shots' in sys.argv else None)
    b.close()
    print('\n'.join(b.log)); print(json.dumps(res))
