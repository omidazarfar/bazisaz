"""Plays levels in the official lab with ordinary keys (ArrowLeft/ArrowRight/Space), following a route per level
(routes.py), and says whether the flag was reached, with how many hearts, coins and stars.

  python3 build/prove.py 3            route of level 3 (a fixture start in scene l3)
  python3 build/prove.py all          every level, results kept in build/proofs.json
  python3 build/prove.py 3 --careless the careless player: holds right and jumps every 0.6 s
  python3 build/prove.py 3 --idle     a player who holds right and never jumps
  --shots: a picture at every jump; --game other.json

Route steps (routes.py):  ('R', x) hold right until the hero's x >= x      ('L', x) hold left until x <= x
  ('J', frames) press jump for that many frames (the run goes on)   ('W', frames) wait   ('S',) let go of the arrows
  ('G',) wait until standing   ('U', object id, field, op, value) wait until an object's field passes (a platform's x)
  ('V', name, op, value) wait until a game value passes
  ('B',) the boss of level 12: drop on him from the right platform until he is beaten
  ('K', enemy id[, (lo, hi), hold, dir]) run at an enemy (dir 0: wait for it) and jump to come down on it (a squash)
  ('O', hazard id[, (lo, hi), hold]) run at a moving hazard (a saw) and jump over it
  ('F', fireball id, platform id, column x, feet y) riding a platform: cross a fireball's column only while it is below"""
import sys, os, json, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from lab import Lab
from routes import ROUTES

GAME = os.path.join(HERE, '..', 'game.json')
OUT = os.path.join(HERE, '..', '..', '..', '..', 'test-results', 'star-hopper')
OPS = {'>': lambda a, b: a > b, '>=': lambda a, b: a >= b, '<': lambda a, b: a < b, '<=': lambda a, b: a <= b, '==': lambda a, b: a == b}
VARS = ['hp', 'coins', 'sn', 'won', 'bhp', 'key']


class Run:
    def __init__(self, n, game=GAME, shots=False, tag=''):
        self.n = n; self.hero = f'l{n}-hero'; self.shots = shots; self.verbose = '-v' in sys.argv
        self.L = Lab(game, os.path.join(OUT, f'l{n}{tag}'), scene=f'l{n}')
        self.keys = set(); self.log = []; self.hp = 3; self.t0 = time.time(); self.pics = []
        self.state()

    def state(self, ids=()):
        r = self.L.obs(ids=[self.hero] + list(ids), variables=VARS, fields=('x', 'y', 'vx', 'vy', 'grounded', 'visible', 'width', 'values'))['result']
        self.v = r['variables']; self.ents = {e['definition']: e for e in r.get('entities', [])}
        lastx = self.h['x'] if getattr(self, 'h', None) else None
        lastf = getattr(self, 'lastf', 0); self.lastf = self.L.frame
        self.h = self.ents.get(self.hero)
        if lastx is not None and self.h and lastx - self.h['x'] > 300 + 6.5 * (self.L.frame - lastf):
            self.fell = True                                   # sent back to a flag faster than running: the route is off
        if self.v.get('hp', 3) < self.hp:
            self.log.append(f"heart lost at x {round(self.h['x']) if self.h else '?'} (frame {self.L.frame})")
        self.hp = self.v.get('hp', 3)
        return self.h

    def set_keys(self, want):
        ins = [{'at': 0, 'type': 'keyUp', 'code': k} for k in self.keys - want] + [{'at': 0, 'type': 'keyDown', 'code': k} for k in want - self.keys]
        if ins: self.L.adv(0, ins)
        self.keys = set(want)

    def done(self):
        return self.v.get('won', 0) != 0

    def step(self, frames=2):
        self.L.adv(frames); self.state()

    def follow(self, route, limit=3600):
        start = self.L.frame
        self.fell = False
        for st in route:
            if self.done() or self.L.frame - start > limit: break
            if self.fell and '--keep-going' not in sys.argv:
                self.log.append('fell back to a flag: route stopped'); break
            k = st[0]
            if self.verbose: print('  step', st, 'at x', round(self.h['x']) if self.h else None, 'y', round(self.h['y']) if self.h else None, 'frame', self.L.frame, 'hp', self.v.get('hp'), 'stars', self.v.get('sn'), file=sys.stderr)
            if k in ('R', 'L'):
                self.set_keys({'ArrowRight' if k == 'R' else 'ArrowLeft'})
                last, since = None, self.L.frame
                while not self.done() and self.L.frame - start < limit:
                    x = self.h['x'] if self.h else 0
                    if last is None or abs(x - last) > 2: last, since = x, self.L.frame
                    elif self.L.frame - since > 120:
                        self.log.append(f'stuck at x {round(x)} on step {st}'); return self.result()
                    if (k == 'R' and x >= st[1]) or (k == 'L' and x <= st[1]): break
                    sp = abs(self.h.get('vx', 0)) / 60.0 if self.h else 0     # px a frame now
                    self.step(max(1, min(240, int(abs(st[1] - x) / sp))) if sp > 5.5 else 2)
            elif k == 'J':
                self.L.adv(0, [{'at': 0, 'type': 'hold', 'code': 'Space', 'frames': st[1]}])
                if self.shots: self.pics.append(self.L.shot())
            elif k == 'W':
                self.step(st[1])
            elif k == 'S':
                self.set_keys(set())
            elif k == 'G':
                self.step()
                while not self.done() and not (self.h and self.h.get('grounded')) and self.L.frame - start < limit: self.step(3)
            elif k == 'U':
                _, oid, field, op, val = st
                while self.L.frame - start < limit:
                    self.state([oid]); e = self.ents.get(oid)
                    if e and OPS[op](e[field], val): break
                    if self.verbose and (self.L.frame - start) % 120 == 0: print('    U', self.L.frame, oid, e and round(e[field]), file=sys.stderr)
                    self.L.adv(2)
            elif k == 'K':
                # squash: jump when the hero and the enemy will meet while the hero is coming down (30-50 frames from now);
                # too close and closing: step back first. The enemy's speed is read from two looks.
                _, eid = st[:2]; lo, hi = (st[2] if len(st) > 2 else (30, 48)); hold = st[3] if len(st) > 3 else 20
                d = 1 if len(st) < 5 else st[4]
                go = {'ArrowRight'} if d > 0 else {'ArrowLeft'} if d < 0 else set()
                self.set_keys(go)
                prev = None
                while not self.done() and self.L.frame - start < limit:
                    self.state([eid]); e = self.ents.get(eid)
                    if not e: break
                    ve = None if prev is None else (e['x'] - prev) / 2.0
                    prev = e['x']
                    hv = self.h.get('vx', 0) / 60.0
                    gap = (e['x'] + e.get('width', 62) / 2) - (self.h['x'] + 28)
                    rel = None if ve is None else hv - ve
                    T = gap / rel if rel else None
                    if d > 0 and gap < -40 or d < 0 and gap > 40:
                        self.log.append(f'{eid} already behind: not squashed'); self.set_keys(set()); break
                    if self.verbose: print('    K', self.L.frame, 'hero', round(self.h['x']), round(hv, 2), 'enemy', round(e['x']), ve, 'T', T and round(T), file=sys.stderr)
                    if T is not None and self.h.get('grounded') and (d == 0 or abs(hv) > 5.5 or self.keys != go):
                        if lo <= T <= hi:
                            self.L.adv(0, [{'at': 0, 'type': 'hold', 'code': 'Space', 'frames': hold}]); self.set_keys(go)
                            for _ in range(40):          # until it is squashed (gone) or the hero is down again: then let go
                                self.L.adv(2); self.state([eid])
                                if eid not in self.ents or (self.h.get('grounded') and _ > 4): break
                            self.set_keys(set()); break
                        if 0 < T < lo and abs(gap) < 260:      # too close: back off a little
                            self.set_keys({'ArrowLeft'} if d >= 0 else {'ArrowRight'}); self.L.adv(8); self.set_keys(set()); prev = None; continue
                        if self.keys != go: self.set_keys(go)
                    self.L.adv(2)
            elif k == 'O':
                # over: run at a moving hazard and jump when the hero's front will reach it in lo..hi frames
                _, oid = st[:2]; lo, hi = (st[2] if len(st) > 2 else (6, 14)); hold = st[3] if len(st) > 3 else 30
                self.set_keys({'ArrowRight'})
                prev = None
                while not self.done() and self.L.frame - start < limit:
                    self.state([oid]); e = self.ents.get(oid)
                    if not e: break
                    ve = None if prev is None else (e['x'] - prev) / 2.0
                    prev = e['x']
                    hv = self.h.get('vx', 0) / 60.0
                    gap = e['x'] - (self.h['x'] + 56)
                    if gap + e.get('width', 60) + 56 < 0:
                        break                                   # already past it
                    if ve is not None and hv > 5.5 and self.h.get('grounded'):
                        T = gap / (hv - ve) if hv != ve else 999
                        if self.verbose: print('    O', self.L.frame, 'hero', round(self.h['x']), 'haz', round(e['x']), ve, 'T', round(T), file=sys.stderr)
                        if lo <= T <= hi:
                            self.L.adv(0, [{'at': 0, 'type': 'hold', 'code': 'Space', 'frames': hold}]); break
                        if T < lo:                              # too close: step back and come again
                            self.set_keys({'ArrowLeft'}); self.L.adv(16); self.set_keys({'ArrowRight'}); prev = None; continue
                    self.L.adv(2)
            elif k == 'F':
                # riding a platform past a fireball's column [cx, cx + 40]: stay at the platform's back; cross (walking
                # forward, quickly) only while the fireball is well below the hero's feet; otherwise hold back
                _, fid, pid, cx = st[:4]; feet = st[4] if len(st) > 4 else 480
                self.set_keys(set()); prev = None; t0 = self.L.frame
                while not self.done() and self.L.frame - t0 < 900:
                    self.state([fid, pid]); f = self.ents.get(fid); pl = self.ents.get(pid)
                    if not f or not pl or not self.h: break
                    if self.h['y'] > feet:                       # fell off
                        self.log.append(f'fell off {pid} at x {round(self.h["x"])}'); break
                    vy = None if prev is None else f['y'] - prev
                    prev = f['y']
                    x, off = self.h['x'], self.h['x'] - pl['x']
                    if x > cx + 46: break                          # through
                    safe = vy is not None and f['y'] >= feet + 30 and (vy > 0 or f['y'] >= 600)
                    if self.verbose: print('    F', self.L.frame, 'hero', round(x), 'off', round(off), 'fire', round(f['y']), vy, safe, file=sys.stderr)
                    if x + 56 >= cx - 24:                          # at the column
                        if safe and off < 120: want = {'ArrowRight'}
                        elif not safe and off > 6 and x > cx - 56 - 30: want = {'ArrowLeft'}   # hold the spot: the platform slides under
                        else: want = set()
                    else:
                        want = set()                                 # ride; keep the room behind for waiting at the column
                    self.set_keys(want)
                    self.L.adv(2)
                self.set_keys(set())
            elif k == 'B':
                # the boss: wait on the right platform (x 1320-1500, top 360), drop on King Gloop when he is under it
                # and not glowing, climb back after the bounce; on the floor, get back up from the right of the platform
                t0 = self.L.frame
                while not self.done() and self.v.get('bhp', 3) > 0 and self.L.frame - t0 < 5400:
                    self.state(['l12-boss']); b = self.ents.get('l12-boss')
                    if not b: break
                    on_plat = self.h['y'] < 300 and self.h.get('grounded') and 1250 < self.h['x'] < 1500
                    on_floor = self.h['y'] > 440 and self.h.get('grounded')
                    inv = (b.get('values') or {}).get('inv', 0)
                    if on_plat:
                        if 1135 <= b['x'] <= 1290 and not inv:
                            self.set_keys({'ArrowLeft'}); self.L.adv(14); self.set_keys(set()); self.L.adv(6)
                            self.set_keys({'ArrowRight'}); self.L.adv(16); self.set_keys(set()); continue
                        want = {'ArrowRight'} if self.h['x'] < 1380 else {'ArrowLeft'} if self.h['x'] > 1440 else set()
                        self.set_keys(want); self.L.adv(4); continue
                    if on_floor:
                        if self.h['x'] < 1505:
                            self.set_keys({'ArrowRight'}); self.L.adv(4); continue
                        self.set_keys(set()); self.L.adv(0, [{'at': 0, 'type': 'hold', 'code': 'Space', 'frames': 30}])
                        self.L.adv(14); self.set_keys({'ArrowLeft'}); self.L.adv(16); self.set_keys(set()); continue
                    self.L.adv(4)
                self.set_keys(set())
            elif k == 'V':
                _, name, op, val = st
                while self.L.frame - start < limit and not OPS[op](self.v.get(name, 0), val): self.step()
        # after the route: keep the last keys a little, then wait for the result screen
        for _ in range(12):
            if self.done(): break
            self.step(15)
        self.set_keys(set())
        self.step(100)
        return self.result()

    def result(self):
        self.state()
        won = self.v.get('won') == 1; lost = self.v.get('won') == 2
        return {'level': self.n, 'result': 'won' if won else 'lost' if lost else 'unfinished', 'hearts': self.v.get('hp'), 'coins': self.v.get('coins'),
                'stars': self.v.get('sn'), 'frames': self.L.frame, 'gameSeconds': round(self.L.frame / 60, 1), 'x': round(self.h['x']) if self.h else None,
                'log': self.log, 'wallSeconds': round(time.time() - self.t0)}

    def close(self):
        self.L.close()


def careless(n, game=GAME, every=36, jump=True, limit=7200):
    """Holds right the whole time; jumps (a full press) every `every` frames, or never."""
    r = Run(n, game, tag='-careless' if jump else '-idle')
    r.set_keys({'ArrowRight'})
    f = 0
    while not r.done() and f < limit:
        if jump and f % every == 0: r.L.adv(0, [{'at': 0, 'type': 'hold', 'code': 'Space', 'frames': 18}])
        r.step(6); f += 6
    out = r.result(); r.close()
    out['player'] = f'holds right, jumps every {every} frames' if jump else 'holds right, never jumps'
    return out


def careless_after(n, upto, game=GAME, every=36, limit=7200):
    """Follows the level's route up to the step `upto` (e.g. past a locked gate a careless player never opens),
    then holds right and jumps every `every` frames like careless()."""
    r = Run(n, game, tag='-careless-after')
    route = ROUTES[n]
    r.follow(route[:route.index(upto)])
    x0 = round(r.h['x']) if r.h else None
    r.set_keys({'ArrowRight'})
    f = 0
    while not r.done() and f < limit:
        if f % every == 0: r.L.adv(0, [{'at': 0, 'type': 'hold', 'code': 'Space', 'frames': 18}])
        r.step(6); f += 6
    out = r.result(); r.close()
    out['player'] = f'follows the route to x {x0}, then holds right and jumps every {every} frames'
    return out


if __name__ == '__main__':
    a = sys.argv[1:]
    if '--careless-after' in a:     # e.g. prove.py 11 --careless-after 2700 : careless play past the locked gate
        n, upto = int(a[0]), ('R', int(a[a.index('--careless-after') + 1]))
        out = careless_after(n, upto)
        print(json.dumps(out))
        json.dump(out, open(os.path.join(HERE, f'proofs-careless-after-{n}.json'), 'w'), indent=1)
        sys.exit(0)
    game = a[a.index('--game') + 1] if '--game' in a else GAME
    which = list(ROUTES) if a and a[0] == 'all' else [int(a[0])]
    res = {}
    for n in which:
        if '--careless' in a and '--idle' in a: out = {'careless': careless(n, game), 'idle': careless(n, game, jump=False)}
        elif '--careless' in a: out = careless(n, game)
        elif '--idle' in a: out = careless(n, game, jump=False)
        else:
            r = Run(n, game, shots='--shots' in a)
            out = r.follow(ROUTES[n]); out['pictures'] = r.pics; r.close()
        res[n] = out
        print(json.dumps(out))
    if a and a[0] == 'all':
        suffix = '-careless' if '--careless' in a else '-idle' if '--idle' in a else ''
        json.dump(res, open(os.path.join(HERE, f'proofs{suffix}.json'), 'w'), indent=1)
