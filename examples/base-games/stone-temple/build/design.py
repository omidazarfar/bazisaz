"""Level-design helpers for Stone Temple (not needed to build the game):
  analyse(rows)  fewest moves, pushes, positions, the share of dead ends (positions from which the stairs can no
                 longer be reached), how often random swipes win, and one shortest solution;
  search(...)    a hill climb that changes walls and things of a room to make its shortest solution longer and
                 its dead ends more, keeping the ideas the room is about necessary (used by the shortest solution).
python3 build/design.py <room number>    prints analyse() of a room of levels.py."""
import sys, os, time, random
from collections import deque, defaultdict
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from model import *


def graph(L, limit):
    seen = {L.start: 0}; q = deque([L.start]); rev = defaultdict(list); wins = []
    while q:
        s = q.popleft()
        if L.won(s): wins.append(s); continue
        for d in (1, 2, 3, 4):
            u, ev = L.move(s, d)
            if u is None: continue
            rev[u].append(s)
            if u not in seen:
                seen[u] = seen[s] + 1; q.append(u)
                if len(seen) > limit: return None
    return seen, rev, wins


def analyse(rows, limit=300000, rand=True):
    L = Level(rows); t0 = time.time()
    g = graph(L, limit)
    if g is None: return dict(err='too many positions')
    seen, rev, wins = g
    if not wins: return dict(err='unsolvable', states=len(seen))
    good = set(wins); q = deque(wins)
    while q:
        u = q.popleft()
        for s in rev[u]:
            if s not in good: good.add(s); q.append(s)
    path, _ = L.solve(limit)
    s = L.start; evs = defaultdict(int); gate_pass = 0; arrows = 0; pillars = 0
    for d in path:
        u, ev = L.move(s, d)
        for e in ev: evs[e] += 1
        tt = L.terrain(u, u[0])
        gate_pass += tt == GATE; arrows += tt in ARROW_DIR; pillars += tt in (RED, BLUE)
        s = u
    return dict(par=len(path), pushes=evs['push'], fills=evs['fill'], unlocks=evs['unlock'], levers=evs['lever'], slides=evs['slide'] + evs['bslide'],
                keys=evs['key'], gate=gate_pass, arrows=arrows, pillars=pillars, states=len(seen), dead=1 - len(good) / len(seen),
                rand=L.random_rate(len(path) * 3, 500) if rand else 0, sol=letters(path), secs=round(time.time() - t0, 1))


def show(name, rows, **k):
    r = analyse(rows, **k)
    if 'err' in r: print(f'{name}: {r}'); return r
    print(f"{name}: par {r['par']} pushes {r['pushes']} fills {r['fills']} unlocks {r['unlocks']} levers {r['levers']} slides {r['slides']} gate {r['gate']} "
          f"positions {r['states']} dead {r['dead']:.2f} random {r['rand']:.3f}  {r['sol']} ({r['secs']}s)")
    return r


def search(rows, need, iters=400, seed=1, limit=40000, fixed='', movable='B@kQ', walls=True, verbose=False, target=None, sym=False, wallcells=None, toggle='.#'):
    """need: minimums of the shortest solution, e.g. {'pushes': 4, 'gate': 1, 'fills': 1}.
    fixed: letters never moved; movable: letters that may move to another floor cell. Returns the best rows."""
    r = random.Random(seed)
    def score(rw):
        try: a = analyse(rw, limit, rand=False)
        except AssertionError: return -1, None
        if 'err' in a: return -1, a
        ok = all(a[k] >= v for k, v in need.items())
        sc = a['par'] + 1.5 * a['pushes'] + 12 * a['dead']
        if target and a['par'] > target: sc = target + 1.5 * a['pushes'] + 12 * a['dead'] - (a['par'] - target)
        return (sc if ok else sc / 4), a
    best = [list(x) for x in rows]; bs, ba = score(rows)
    pairs = toggle if isinstance(toggle, list) else [toggle]
    for it in range(iters):
        c = [x[:] for x in best]
        toggle = r.choice(pairs)
        for _ in range(r.choice((1, 1, 2, 3))):
            x, y = r.randrange(1, COLS - 1), r.randrange(1, ROWS - 1)
            ch = c[y][x]
            if ch in fixed: continue
            if ch in movable or not any(ch in tp for tp in pairs):
                if ch not in movable: continue
                x2, y2 = r.randrange(1, COLS - 1), r.randrange(1, ROWS - 1)
                if c[y2][x2] in '.i': c[y2][x2], c[y][x] = ch, c[y2][x2]
            elif walls and ch in toggle and ch not in movable and (wallcells is None or (x, y) in wallcells):
                c[y][x] = toggle[1] if ch == toggle[0] else toggle[0]
                if sym and c[y][COLS - 1 - x] in toggle and x != COLS - 1 - x: c[y][COLS - 1 - x] = c[y][x]
        rw = [''.join(x) for x in c]
        s, a = score(rw)
        if s >= bs:
            if verbose and s > bs: print(it, round(s, 1), a)
            best, bs, ba = c, s, a
    return [''.join(x) for x in best], bs, ba


if __name__ == '__main__':
    from levels import LEVELS
    n = int(sys.argv[1]); show(LEVELS[n - 1]['name'], LEVELS[n - 1]['rows'])


def tidy(rows, limit=300000):
    """Cells nothing can ever reach (the ninja or a boulder, in any position the room can come to) become wall,
    and boulders that can never move go too (wall). The room plays exactly as before."""
    L = Level(rows); g = graph(L, limit)
    seen = g[0]
    used = set(); moved = set()
    for s in seen:
        used.add(s[0]); used.update(s[1]); used.update(s[2])
    starts = set(L.start[1])
    still = {b for b in starts if all(b in s[1] for s in seen)}
    out = [list(r) for r in rows]
    for y in range(ROWS):
        for x in range(COLS):
            i = y * COLS + x + 1; ch = out[y][x]
            if ch in '.B' and (i not in used or i in still): out[y][x] = '#'
    return [''.join(r) for r in out]


def simplify(rows, need, chars='><v^rbi#', into='.#', limit=60000, slack=0):
    """Fewer things for the same puzzle: each one-way tile, pillar, ice cell or inner wall is tried as floor (then
    as wall); the change stays when the shortest solution is no shorter (minus slack), the dead ends no fewer
    (minus 0.05) and the room's ideas still needed. Returns the simpler rows."""
    a0 = analyse(rows, limit, rand=False); cur = [list(r) for r in rows]
    changed = True
    while changed:
        changed = False
        for y in range(1, ROWS - 1):
            for x in range(1, COLS - 1):
                ch = cur[y][x]
                if ch not in chars: continue
                for to in into:
                    if to == ch: continue
                    t = [r[:] for r in cur]; t[y][x] = to
                    rw = [''.join(r) for r in t]
                    try: a = analyse(rw, limit, rand=False)
                    except AssertionError: continue
                    if 'err' in a: continue
                    if a['par'] >= a0['par'] - slack and a['dead'] >= a0['dead'] - 0.05 and all(a[k] >= v for k, v in need.items()):
                        cur = t; changed = True; break
    return [''.join(r) for r in cur]
