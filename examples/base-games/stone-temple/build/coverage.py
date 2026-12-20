"""A walk through a room that looks for every kind of event (push, pit, key, door, lever, slides, gates, blocked
moves) using model.py, then plays it in the lab and compares every step. Usage:
  [LEVELS=testlevels GAME=test.json] python3 build/coverage.py <room> [moves=80] [seed=1] [--undo]"""
import sys, os, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from labtest import *
from collections import Counter


def nearest(L, s, want, depth=14):
    """Shortest move list from s to a move whose events include one of want (breadth-first, bounded)."""
    from collections import deque
    prev = {s: None}; q = deque([s])
    while q:
        u = q.popleft()
        k = 0; x = u
        while prev[x]: x = prev[x][0]; k += 1
        if k >= depth: continue
        for d in (1, 2, 3, 4):
            t, ev = L.move(u, d)
            if t is None or L.won(t): continue
            evs = ev + (['gate'] if L.gate_open(t) != L.gate_open(u) else [])
            if any(e in want for e in evs):
                path = [d]; x = u
                while prev[x]: x, dd = prev[x]; path.append(dd)
                return path[::-1]
            if t not in prev: prev[t] = (u, d); q.append(t)
    return None


def walk(L, n, seed, undo=False):
    r = random.Random(seed); s = L.start; seen = Counter(); out = []; stack = []
    KINDS = ['push', 'fill', 'key', 'unlock', 'lever', 'slide', 'bslide', 'gate']
    while len(out) < n:
        if undo and stack and r.random() < 0.15:
            out.append(5); s = stack.pop(); seen['undo'] += 1; continue
        rare = sorted(KINDS, key=lambda e: seen[e])
        for e in rare[:3]:
            path = nearest(L, s, {e}) if seen[e] < 3 else None
            if path: break
        if path:
            for d in path[:-1] + [path[-1]]:
                t, ev = L.move(s, d); out.append(d); seen.update(ev or ['step'])
                if L.gate_open(t) != L.gate_open(s): seen['gate'] += 1
                stack.append(s); s = t
            continue
        opts = []
        for d in (1, 2, 3, 4):
            t, ev = L.move(s, d)
            if t is None: opts.append((5 + seen['blocked'], d, None, ['blocked'])); continue
            if L.won(t): opts.append((1000, d, t, ev)); continue  # avoid winning: keep exploring
            gate = L.gate_open(t) != L.gate_open(s)
            score = min([seen[e] for e in ev] + [seen['gate'] if gate else 99, seen['step'] + 3 if not ev else 99]) + r.random() * 2
            opts.append((score, d, t, ev + (['gate'] if gate else [])))
        opts.sort(key=lambda o: o[0]); sc, d, t, ev = opts[0]
        out.append(d); seen.update(ev or ['step'])
        if t is not None: stack.append(s); s = t
    return out, seen


if __name__ == '__main__':
    room = int(sys.argv[1]); n = int(sys.argv[2]) if len(sys.argv) > 2 else 80; seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1
    L = Level(LEVELS[room - 1]['rows'])
    mv, seen = walk(L, n, seed, '--undo' in sys.argv)
    print('events in the walk:', dict(seen))
    bad, lines, obs, res, out = run(room, mv, frames=14)
    print('\n'.join(l for l in lines if 'DIFF' in l)[:4000])
    print(f'{len(lines)} moves compared, {bad} different; lab error: {res.get("error")}')
