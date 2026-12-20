"""The rules of Stone Temple in Python: the same rules the game's own rules follow (see README, "The rules").
Used by the builder to check every level and to find its fewest moves (a breadth-first search), and by
tests to write the move lists the lab plays. Change a rule here and in build.py's move rules together."""
from collections import deque
import random

COLS, ROWS = 9, 10
# terrain codes: the same numbers the game keeps in its values T.1..T.90
VOID, FLOOR, WALL, HOLE, ICE, PLATE, GATE, EXIT, LOCK, FILLED = 0, 1, 2, 3, 4, 5, 6, 7, 8, 9
AR, AL, AD, AU = 10, 11, 12, 13          # one-way tiles: right, left, down, up
RED, BLUE, LEVER = 14, 15, 16
# directions as the game numbers them: 1 up, 2 right, 3 down, 4 left
DELTA = {1: -COLS, 2: 1, 3: COLS, 4: -1}
ARROW_DIR = {AR: 2, AL: 4, AD: 3, AU: 1}
NAME = {1: 'U', 2: 'R', 3: 'D', 4: 'L'}
CH = {'_': VOID, '.': FLOOR, '#': WALL, 'o': HOLE, 'i': ICE, '+': PLATE, 'G': GATE, 'E': EXIT, 'L': LOCK,
      '>': AR, '<': AL, 'v': AD, '^': AU, 'r': RED, 'b': BLUE, 'T': LEVER}
# items over terrain: '@' ninja, 'B' boulder, 'k' key (on floor); 'Q' boulder on ice, '*' boulder on a plate, 'j' ninja on ice


def parse(rows):
    assert len(rows) == ROWS, f'{len(rows)} rows'
    T = [VOID] * (COLS * ROWS + 1)  # 1-based like the game
    player, boulders, keys = 0, [], []
    for y, row in enumerate(rows):
        assert len(row) == COLS, f'row {y} is {len(row)} long: {row!r}'
        for x, c in enumerate(row):
            i = y * COLS + x + 1
            if c == '@': player = i; T[i] = FLOOR
            elif c == 'j': player = i; T[i] = ICE
            elif c == 'B': boulders.append(i); T[i] = FLOOR
            elif c == 'Q': boulders.append(i); T[i] = ICE
            elif c == '*': boulders.append(i); T[i] = PLATE
            elif c == 'k': keys.append(i); T[i] = FLOOR
            else: T[i] = CH[c]
    for i in range(1, COLS * ROWS + 1):
        x, y = (i - 1) % COLS, (i - 1) // COLS
        if x in (0, COLS - 1) or y in (0, ROWS - 1):
            assert T[i] in (VOID, WALL, LEVER, LOCK), f'cell {x},{y} on the edge must be solid'
    assert player, 'no ninja'
    return T, player, tuple(sorted(boulders)), tuple(sorted(keys))


class Level:
    def __init__(self, rows):
        self.T0, p, b, k = parse(rows)
        self.plates = [i for i, t in enumerate(self.T0) if t == PLATE]
        self.start = (p, b, frozenset(), k, 0, frozenset(), 0)  # ninja, boulders, filled holes, keys on floor, keys held, unlocked doors, lever

    def terrain(self, s, i):
        if i in s[2]: return FILLED
        if i in s[5]: return FLOOR
        return self.T0[i] if 0 < i < len(self.T0) else VOID

    def gate_open(self, s):
        p, b = s[0], s[1]
        return all(c in b or c == p for c in self.plates)

    def can_enter(self, s, i, d, who, gate_open, held):
        return self._enter(self.terrain(s, i), d, who, gate_open, held, s[6])

    @staticmethod
    def _enter(t, d, who, gate_open, held, lev):
        """Can the ninja ('p', no boulder there) or a boulder ('b') go into terrain t going way d?"""
        if t in (FLOOR, ICE, PLATE, FILLED): return True
        if t == EXIT: return who == 'p'
        if t == HOLE: return who == 'b'
        if t == GATE: return gate_open
        if t in ARROW_DIR: return ARROW_DIR[t] == d
        if t == RED: return lev == 1
        if t == BLUE: return lev == 0
        if t == LOCK: return who == 'p' and held > 0
        return False

    def move(self, s, d):
        """Returns (new state, events) or (None, why) when nothing happens. Events say what the game shows."""
        p, b, filled, ks, held, opened, lev = s
        T0 = self.T0; NT = len(T0); enter = self._enter
        def ter(i):
            if i in filled: return FILLED
            if i in opened: return FLOOR
            return T0[i] if 0 < i < NT else VOID
        dd = DELTA[d]
        go = self.gate_open(s)
        tc = ter(p)
        if tc in ARROW_DIR and ARROW_DIR[tc] != d: return None, 'arrow'
        n = p + dd
        ev = []
        tn = ter(n)
        if n in b:
            m = n + dd
            if tn in ARROW_DIR and ARROW_DIR[tn] != d: return None, 'boulder-arrow'
            if m in b or m in ks or m == p: return None, 'blocked'
            if not enter(ter(m), d, 'b', go, held, lev): return None, 'blocked'
            # the ninja may step into a gate held open by the boulder he pushes out of it
            if not (tn == GATE or enter(tn, d, 'p', go, held, lev)): return None, 'blocked'
            b = set(b); b.discard(n); ev.append('push')
            while True:
                tm = ter(m)
                if tm == HOLE:
                    filled = filled | {m}; ev.append('fill'); break
                b.add(m)
                if tm != ICE: break
                mm = m + dd
                if mm in b or mm in ks or mm == n or not enter(ter(mm), d, 'b', go, held, lev): break
                b.discard(m); m = mm; ev.append('bslide')
            b = tuple(sorted(b))
            p = n
        elif tn == LEVER:
            return (p, b, filled, ks, held, opened, 1 - lev), ['lever']
        elif enter(tn, d, 'p', go, held, lev):
            if tn == LOCK: held -= 1; opened = opened | {n}; ev.append('unlock')
            p = n
        else:
            return None, 'blocked'
        # what the ninja finds where he arrived, then the slide on ice
        while True:
            if p in ks: ks = tuple(x for x in ks if x != p); held += 1; ev.append('key')
            t = ter(p)
            if t == EXIT: ev.append('win'); break
            if t != ICE: break
            nn = p + dd
            tnn = ter(nn)
            if nn in b or not enter(tnn, d, 'p', go, held, lev): break
            if tnn == LOCK: held -= 1; opened = opened | {nn}; ev.append('unlock')
            p = nn; ev.append('slide')
        return (p, b, filled, ks, held, opened, lev), ev

    def won(self, s):
        return self.terrain(s, s[0]) == EXIT

    def solve(self, limit=400000):
        """Breadth-first: the fewest moves, one shortest solution, and how many states can be reached."""
        start = self.start
        prev = {start: None}
        q = deque([start])
        while q:
            s = q.popleft()
            if self.won(s):
                path = []
                while prev[s]:
                    s0, d = prev[s]; path.append(d); s = s0
                return path[::-1], len(prev)
            for d in (1, 2, 3, 4):
                t, ev = self.move(s, d)
                if t is not None and t not in prev:
                    prev[t] = (s, d); q.append(t)
                    if len(prev) > limit: return None, len(prev)
        return None, len(prev)

    def reachable(self, limit=400000):
        seen = {self.start}; q = deque([self.start]); wins = 0; dead = 0
        while q:
            s = q.popleft()
            if self.won(s): wins += 1; continue
            for d in (1, 2, 3, 4):
                t, ev = self.move(s, d)
                if t is not None and t not in seen:
                    seen.add(t); q.append(t)
        return len(seen), wins

    def play(self, moves):
        s = self.start
        for d in moves:
            t, ev = self.move(s, d)
            if t is not None: s = t
        return s

    def random_rate(self, length, tries=2000, seed=1):
        """How often random swipes (only moves that do something count) win within `length` moves."""
        r = random.Random(seed); won = 0
        for _ in range(tries):
            s = self.start; k = 0; guard = 0
            while k < length and guard < length * 20:
                guard += 1
                t, ev = self.move(s, r.choice((1, 2, 3, 4)))
                if t is None: continue
                s = t; k += 1
                if self.won(s): won += 1; break
        return won / tries


def letters(path): return ''.join(NAME[d] for d in path)
