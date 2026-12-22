"""The levels of Star Hopper as character maps, drawn with a few primitives (cells of 60 px, 12 rows unless said).

Legend (one character per cell):
  .  empty            #  ground (the world's terrain)    B  crate block (solid)
  =  thin platform    _  wooden bridge (solid, thin)     c  crumbling brick (falls 0.45 s after you touch it, back in 2.5 s)
  o  coin             *  star (three per level)          h  heart (+1 heart, at most 3)
  S  green slime      b  blue slime (faster)             n  snail (slow)        m  mouse (fast)
  F  fly (down `fly` cells and back)  Z  bee (right `bee` cells and back)       w  saw (on a rail: `saws`)
  f  fireball (leaps out of lava: `fires`)               M  moving platform (`moves`)
  ^  spikes           ~  water (deadly)   L  lava (deadly)   J  spring
  k  key              D  locked block (opens with a key)
  C  checkpoint       E  exit flag        P  the hero's start
  d  decoration of the world (bush, cactus, rock, torch...)   t  a sign with the next line of `tips`
Walkers (S b n m) patrol from where they stand to the right end of their floor (a wall, spikes or an edge stops them).
`moves`: (width in cells, axis 'x' or 'y', distance in cells, speed px/s), right or down from where M stands, and back.
`saws`: (axis, distance in cells, speed); 0 cells: a saw that only spins. `fires`: how many cells a fireball leaps.
Every list is read in the order the letters appear left to right (top to bottom in one column).
The hero: full jump 4 cells up (242 px), about 5.8 cells across at a run; a tap hops 1.5 cells; a spring 7.8 cells;
a squash bounce 4.5 cells. Keep rises to 3 cells, gaps to 4 (5 is hard), and never a platform right over a take-off."""

WORLDS = {
    1: {'name': 'Clover Hills', 'terrain': 'grass', 'bg': 'grass', 'sky': '#d0f4f7', 'music': 1, 'decor': ['bush', 'grass', 'mushr', 'bush', 'grass', 'fence']},
    2: {'name': 'Sunbaked Dunes', 'terrain': 'sand', 'bg': 'desert', 'sky': '#d0f4f7', 'music': 2, 'decor': ['cactus', 'rock', 'plant', 'cactus', 'grass']},
    3: {'name': 'Frost Fort', 'terrain': 'snow', 'bg': 'snow', 'sky': '#d0f4f7', 'music': 3, 'decor': ['snowpile', 'rock', 'snowpile']},
}
FORT = {'terrain': 'stone', 'bg': 'fort', 'sky': '#2a3140', 'decor': ['torch', 'chain', 'torch', 'window']}


class Map:
    def __init__(self, w, h=12):
        self.w, self.h = w, h
        self.g = [['.'] * w for _ in range(h)]

    def put(self, c, r, ch):
        assert 0 <= c < self.w and 0 <= r < self.h, (c, r, ch)
        self.g[r][c] = ch
        return self

    def fill(self, c0, c1, r0, r1, ch='#'):
        for r in range(r0, r1 + 1):
            for c in range(c0, c1 + 1): self.put(c, r, ch)
        return self

    def ground(self, c0, c1, top=None):
        """Solid ground from row `top` (default: 3 rows from the bottom) down, columns c0..c1."""
        return self.fill(c0, c1, self.h - 3 if top is None else top, self.h - 1, '#')

    def gap(self, c0, c1):
        return self.fill(c0, c1, 0, self.h - 1, '.')

    def pond(self, c0, c1, ch='~', depth=2):
        """A gap filled with water (or lava: 'L') in its last `depth` rows."""
        self.gap(c0, c1)
        return self.fill(c0, c1, self.h - depth, self.h - 1, ch)

    def row(self, c0, r, s):
        for i, ch in enumerate(s):
            if ch != ' ': self.put(c0 + i, r, ch)
        return self

    def plat(self, c0, n, r, ch='='):
        return self.row(c0, r, ch * n)

    def coins(self, c0, r, n):
        return self.row(c0, r, 'o' * n)

    def arc(self, c0, r, n=4):
        """Coins over a jump: n coins, the middle ones at row r, the ends one row lower."""
        for i in range(n):
            self.put(c0 + i, r + (1 if i in (0, n - 1) else 0), 'o')
        return self

    def rows(self):
        return [''.join(r) for r in self.g]


# =============================================================================== world 1: Clover Hills
def l1():
    """1-1: run, jump, coins, stars; two slimes to hop over or squash."""
    m = Map(112)
    m.ground(0, 21).put(2, 8, 'P').put(5, 8, 't').put(9, 8, 'd').coins(11, 7, 3)
    m.fill(14, 14, 8, 8).fill(15, 17, 7, 8).coins(15, 5, 3)            # a step up and down
    m.ground(24, 31).arc(21, 6, 4).put(28, 8, 'd')                      # a gap of 2
    m.pond(32, 34).ground(35, 62).arc(32, 6, 3)                          # a pond of 3
    m.fill(40, 44, 8, 8).fill(41, 43, 7, 7).coins(42, 5, 1)             # a hill; a star on a ledge above its right side
    m.plat(45, 3, 4).put(46, 3, '*')
    m.put(48, 8, 'C').put(51, 8, 't').put(56, 8, 'S').coins(55, 6, 3).put(60, 8, 'd')
    m.gap(63, 65).arc(63, 6, 3)
    m.ground(66, 79).fill(67, 67, 8, 8).put(69, 8, 'S').fill(73, 73, 8, 8)   # a slime between two bumps
    m.fill(76, 77, 6, 8).put(76, 5, '*').coins(70, 6, 2)                # a pillar of 3 with a star
    m.gap(80, 82).ground(83, 111)
    m.fill(85, 85, 8, 8).fill(86, 86, 7, 8).fill(87, 91, 6, 8).coins(87, 5, 4)   # stairs to a high ledge
    m.plat(94, 3, 3).put(95, 2, '*')
    m.put(99, 8, 'd').put(103, 8, 'd').put(106, 8, 'E')
    return {'name': 'Hello, Hills', 'world': 1, 'rows': m.rows(),
            'tips': ['Hold the arrows to run. Hold JUMP\nto jump high; tap it again in the air!', 'Jump on a slime\nto squash it!'],
            'goal': 'Reach the yellow flag. Find the 3 stars.'}


def l2():
    """1-2: slimes everywhere; a squash bounces you higher than a jump (two stars want it)."""
    m = Map(122)
    m.ground(0, 14).put(2, 8, 'P').put(4, 8, 't').put(9, 8, 'S').coins(10, 6, 3)
    m.gap(15, 17).arc(15, 6, 3)
    m.ground(18, 36).fill(22, 24, 7, 8).put(22, 6, 'S').coins(22, 4, 3)      # a slime on a block
    m.put(27, 8, 'S').put(31, 8, 'S').put(28, 2, '*').put(34, 8, 'd')        # a star high over the slimes: squash one for the bounce
    m.put(36, 8, 'C')
    m.gap(37, 54).plat(39, 3, 7).plat(44, 3, 6).plat(49, 3, 7).coins(39, 6, 3).coins(49, 6, 3)
    m.put(45, 2, '*').coins(44, 4, 3)
    m.ground(55, 77).fill(64, 64, 7, 8, 'B').put(59, 8, 'b').put(68, 8, 'b').coins(64, 5, 1).put(73, 8, 'd')
    m.gap(78, 80).arc(78, 6, 3)
    m.ground(81, 121).put(84, 8, 'C').put(88, 8, 'S')
    m.fill(97, 97, 6, 8, 'B').put(97, 2, '*').put(93, 8, 'S')                 # a crate tower; a star high above it
    m.coins(100, 7, 4).put(104, 8, 'b').put(110, 8, 'd').put(115, 8, 'E')
    return {'name': 'Slime Slopes', 'world': 1, 'rows': m.rows(),
            'tips': ['A squash bounces you\nhigher than a jump.'],
            'goal': 'Squash slimes for coins. Some stars want a bounce.'}


def l3():
    """1-3: springs throw you high (18 rows: the camera climbs); flies guard the gaps."""
    m = Map(118, 18)
    G = 15   # ground top row
    m.ground(0, 26, G).put(2, 14, 'P').put(5, 14, 't').put(10, 14, 'J')
    m.fill(13, 20, 9, 10).coins(14, 8, 6).put(19, 8, 'd').put(16, 5, '*')   # a high island; a star above it
    m.put(23, 14, 'S')
    m.gap(27, 30).put(28, 11, 'F').arc(27, 12, 4)                              # a fly over the first gap
    m.ground(31, 52, G).put(34, 14, 'C').put(38, 14, 'J').fill(41, 48, 8, 9).coins(42, 7, 5).put(46, 7, 'S').put(51, 14, 'd')
    m.gap(53, 60).plat(55, 3, 12).put(55, 8, '*').put(57, 8, 'F')             # a platform in a wide gap, a star in a fly's way
    m.ground(61, 117, G).put(64, 14, 'C').put(67, 14, 'J').fill(70, 76, 8, 9).put(72, 7, 'S').coins(70, 6, 2)
    m.fill(81, 86, 8, 9).coins(82, 6, 4).put(78, 7, 'F').put(79, 14, 'J').put(84, 3, '*').put(85, 7, 'd')
    m.put(90, 14, 'S').put(96, 14, 'd').put(100, 14, 'J').fill(103, 112, 8, 14).put(110, 7, 'E').coins(104, 7, 3)
    return {'name': 'Spring Fling', 'world': 1, 'rows': m.rows(), 'fly': 3,
            'tips': ['Land on a spring\nto fly high!'],
            'goal': 'Bounce on springs. Mind the flies.'}


def l4():
    """1-4: bridges over a lake with gaps, bees and flies, slimes on the bridges: world 1 all together."""
    m = Map(126)
    m.ground(0, 12).put(2, 8, 'P').put(5, 8, 't').put(9, 8, 'S')
    m.pond(13, 44)
    for c0, c1 in ((19, 20), (28, 29), (37, 38)): m.fill(c0, c1, 9, 11)       # stone posts
    m.plat(13, 4, 9, '_').plat(21, 5, 9, '_').plat(30, 4, 9, '_').plat(39, 6, 9, '_')   # bridges with gaps between
    m.put(16, 6, 'Z').put(23, 8, 'S').put(31, 8, 'b').coins(13, 7, 4).coins(21, 7, 2).put(23, 5, '*').plat(22, 3, 6)
    m.ground(45, 60).put(46, 8, 'C').put(50, 8, 'J').plat(53, 6, 4).coins(53, 3, 3).put(56, 2, '*').put(59, 8, 'S')
    m.pond(61, 79).plat(62, 2, 9, '_').plat(67, 2, 8, '_').plat(73, 2, 8, '_').plat(78, 2, 9, '_')
    m.put(65, 6, 'F').put(71, 6, 'F').put(76, 6, 'F').coins(67, 6, 2).coins(73, 6, 2)
    m.ground(80, 125).put(82, 8, 'C').put(86, 8, 'b').fill(90, 92, 7, 8).put(90, 6, 'S').put(96, 8, 'J')
    m.plat(99, 6, 4).put(103, 3, '*').coins(99, 3, 3).put(100, 6, 'Z').put(108, 8, 'S').put(112, 8, 'd').put(118, 8, 'E')
    return {'name': 'Bridge Run', 'world': 1, 'rows': m.rows(), 'fly': 2, 'bee': 4,
            'tips': ['Bees and flies\ncan be squashed too.'],
            'goal': 'Cross the lake on the bridges.'}


# =============================================================================== world 2: Sunbaked Dunes
def l5():
    """2-1: spikes: first on flat ground, then between platforms; snails."""
    m = Map(124)
    m.ground(0, 22).put(2, 8, 'P').put(5, 8, 't').row(10, 8, '^^').put(15, 8, 'd').row(18, 8, '^^^').arc(17, 5, 5)
    m.gap(23, 25).ground(26, 44).put(28, 8, 'n').row(33, 8, '^^^^').coins(33, 5, 4).fill(40, 41, 7, 8).put(40, 6, 'n')
    m.put(43, 8, 'C')
    m.ground(45, 70).row(46, 8, '^' * 18).plat(47, 3, 6).plat(52, 2, 5).plat(57, 3, 6).plat(62, 2, 5).coins(52, 4, 2).coins(62, 4, 2)
    m.row(54, 8, '..').put(55, 7, '*')                                       # a star in a gap of the spikes: drop in, hop out
    m.put(67, 8, 'n').put(69, 8, 'd')
    m.gap(71, 74).arc(71, 6, 4)
    m.ground(75, 123).put(76, 8, 'C').fill(80, 82, 7, 8).row(80, 6, '^^').put(82, 5, 'o').put(85, 8, 'n')
    m.fill(88, 89, 7, 8).row(90, 8, '^^^').fill(93, 94, 7, 8).put(91, 4, '*')    # a star over the spikes: a lower jump
    m.put(98, 8, 'n').row(102, 8, '^^').fill(106, 108, 6, 8).put(107, 5, '*')
    m.coins(111, 7, 3).put(114, 8, 'd').put(118, 8, 'E')
    return {'name': 'Cactus Spikes', 'world': 2, 'rows': m.rows(),
            'tips': ['Spikes hurt.\nJump over them!'],
            'goal': 'Spikes everywhere. Look before you land.'}


def l6():
    """2-2: crumbling bricks over canyons; fast mice."""
    m = Map(126)
    m.ground(0, 16).put(2, 8, 'P').put(5, 8, 't').put(11, 8, 'm')
    m.gap(17, 26).row(17, 9, 'cccccccccc').coins(18, 7, 8)
    m.ground(27, 40).put(29, 8, 'C').put(34, 8, 'm').put(38, 8, 'd')
    m.gap(41, 52).row(42, 8, 'cc').row(45, 7, 'cc').row(48, 6, 'cc').row(51, 7, 'cc').put(48, 3, '*').coins(45, 5, 2)
    m.ground(53, 70).fill(57, 58, 7, 8).put(60, 8, 'm').put(64, 8, 'n').put(68, 8, 'C')
    m.gap(71, 84).row(72, 8, 'ccc').row(77, 8, 'ccc').row(82, 8, 'ccc').put(78, 4, '*').coins(72, 6, 3)
    m.ground(85, 125).put(88, 8, 'm').row(92, 8, '^^^').fill(96, 98, 7, 8).put(97, 6, 'o')
    m.gap(99, 104).ground(99, 104, 11).row(99, 10, '^^^^^^').row(99, 7, 'cccccc').put(102, 4, '*')   # spikes under the last bridge
    m.put(108, 8, 'm').put(112, 8, 'd').put(120, 8, 'E')
    return {'name': 'Crumble Canyon', 'world': 2, 'rows': m.rows(),
            'tips': ['Cracked bricks fall\nsoon after you land.\nKeep moving!'],
            'goal': 'Cracked bricks fall. Do not stop on them.'}


def l7():
    """2-3: moving platforms across wide gaps and a lift up a cliff; bees (14 rows)."""
    m = Map(124, 14)
    G = 11
    m.ground(0, 12, G).put(2, 10, 'P').put(5, 10, 't').put(9, 10, 'n')
    m.gap(13, 26).put(14, 9, 'M').coins(16, 7, 6).put(20, 4, 'Z')
    m.ground(27, 36, G).put(29, 10, 'C').put(33, 10, 'n')
    m.gap(37, 44).ground(37, 44, 13).row(37, 12, '^' * 8).put(38, 4, 'M').coins(38, 2, 3)   # a lift over spikes, up to a cliff
    m.ground(45, 49, 4).put(47, 3, '*')
    m.gap(50, 64).put(51, 4, 'M').put(58, 7, 'M').coins(52, 2, 3).put(56, 1, 'Z')
    m.ground(65, 76, 6).put(67, 5, 'C').put(72, 5, 'm').put(75, 2, '*')
    m.gap(77, 96).put(78, 7, 'M').put(85, 8, 'M').put(83, 3, 'Z').coins(80, 5, 3).coins(87, 6, 3).put(92, 4, '*')
    m.ground(97, 123, G).put(99, 10, 'C').put(104, 10, 'n').row(108, 10, '^^').put(113, 10, 'd').put(118, 10, 'E')
    return {'name': 'Drifting Sands', 'world': 2, 'rows': m.rows(), 'bee': 3,
            'moves': [(3, 'x', 8, 110), (3, 'y', 5, 90), (3, 'x', 4, 120), (3, 'x', 4, 120), (3, 'x', 5, 130), (3, 'x', 5, 130)],
            'tips': ['Ride the moving\nplatforms!'],
            'goal': 'Ride the platforms over the dunes.'}


def l8():
    """2-4: everything of the dunes at once: spikes, crumbling bricks, platforms, mice and bees."""
    m = Map(130)
    m.ground(0, 14).put(2, 8, 'P').put(6, 8, 'd').row(11, 8, '^^')
    m.gap(15, 24).put(16, 8, 'M').put(20, 4, 'Z').coins(17, 6, 5)
    m.ground(25, 38).put(27, 8, 'C').row(31, 8, '^^').fill(34, 35, 7, 8).put(36, 8, 'm')
    m.gap(39, 50).row(40, 8, 'cc').row(44, 7, 'cc').row(48, 8, 'cc').put(44, 3, '*').put(42, 2, 'Z')
    m.ground(51, 64).put(53, 8, 'C').put(56, 8, 'n').row(60, 8, '^^^').coins(59, 5, 5)
    m.gap(65, 80).put(66, 8, 'M').row(74, 7, 'ccc').put(78, 5, 'h').coins(74, 5, 3)
    m.ground(81, 129).put(83, 8, 'C').put(86, 8, 'm').fill(90, 92, 6, 8).row(93, 8, '^^^^').fill(97, 99, 6, 8).put(95, 4, '*')
    m.put(101, 8, 'm').put(105, 8, 'n')
    m.gap(108, 113).ground(108, 113, 11).row(108, 10, '^^^^^^').row(108, 8, 'cccccc').put(110, 2, '*')
    m.coins(116, 7, 3).put(120, 8, 'd').put(124, 8, 'E')
    return {'name': 'Dune Gauntlet', 'world': 2, 'rows': m.rows(), 'bee': 3,
            'moves': [(3, 'x', 5, 120), (3, 'x', 4, 110)],
            'tips': [],
            'goal': 'Everything the dunes have, all at once.'}


# =============================================================================== world 3: Frost Fort
def l9():
    """3-1: saws on rails in the snow; blue slimes; springs (14 rows)."""
    m = Map(126, 14)
    G = 11
    m.ground(0, 18, G).put(2, 10, 'P').put(5, 10, 't').put(11, 10, 'w').put(16, 10, 'd')
    m.gap(19, 22).ground(23, 40, G).put(39, 10, 'd').put(30, 7, 'w').fill(33, 35, 8, 10).put(36, 10, 'C')
    m.gap(41, 47).plat(43, 3, 9).put(44, 4, 'w').coins(43, 8, 3)
    m.ground(48, 66, G).put(51, 10, 'J').plat(53, 8, 4).put(60, 3, '*').put(63, 10, 'd').put(65, 10, 'C')
    m.gap(67, 80).plat(68, 2, 8).plat(72, 2, 7).plat(76, 2, 8).put(70, 4, 'w').put(74, 9, 'w').coins(72, 5, 2).put(73, 3, '*')
    m.ground(81, 125, G).put(83, 10, 'b').put(87, 10, 'w').put(92, 10, 'd').put(95, 10, 'J').plat(98, 7, 4)
    m.put(101, 3, '*').put(100, 7, 'w').coins(98, 3, 3).put(108, 10, 'b').put(113, 10, 'd').put(119, 10, 'E')
    return {'name': 'Frozen Steps', 'world': 3, 'rows': m.rows(),
            'saws': [('x', 4, 130), ('y', 2, 90), ('y', 2, 100), ('y', 3, 120), ('y', 1, 60), ('x', 3, 140), ('x', 5, 150)],
            'tips': ['Saws cannot be squashed.\nWatch their rails.'],
            'goal': 'Saws spin in the snow. Time your jumps.'}


def l10():
    """3-2: into the fort: lava pools with leaping fireballs, moving platforms over lava."""
    m = Map(126)
    m.ground(0, 12).put(2, 8, 'P').put(5, 8, 't').put(9, 5, 'd')
    m.pond(13, 16, 'L').put(14, 10, 'f').arc(13, 6, 4)
    m.ground(17, 30).put(20, 8, 'b').put(24, 5, 'd').put(27, 8, 'C')
    m.pond(31, 48, 'L').put(32, 8, 'M').put(37, 10, 'f').coins(34, 6, 3).coins(40, 6, 3).put(39, 3, '*')
    m.ground(49, 62).put(51, 8, 'C').fill(54, 56, 7, 8).put(55, 6, 'b').put(59, 5, 'd')
    m.pond(63, 80, 'L').plat(66, 2, 7).plat(71, 2, 6).plat(76, 2, 7).put(68, 10, 'f').put(73, 10, 'f').put(78, 10, 'f')
    m.put(71, 2, '*').coins(66, 5, 2).coins(76, 5, 2)
    m.ground(81, 94).put(83, 8, 'C').put(86, 5, 'd').put(88, 8, 'b').fill(92, 94, 6, 8).put(93, 5, 'h')
    m.pond(95, 106, 'L').put(96, 7, 'M').put(102, 10, 'f').put(100, 3, '*')
    m.ground(107, 125).put(110, 8, 'b').put(113, 5, 'd').put(119, 8, 'E')
    return {'name': 'Lava Moat', 'world': 3, 'fort': True, 'rows': m.rows(),
            'moves': [(3, 'x', 13, 120), (3, 'x', 7, 110)],
            'fires': [5, 4, 5, 5, 5, 4],
            'tips': ['Fireballs leap from the lava.\nWait for them, then go!'],
            'goal': 'Cross the lava. Watch the fireballs.'}


def l11():
    """3-3: the gate is locked; the key waits at the end of the shelf above the hall (16 rows)."""
    m = Map(124, 16)
    G = 13
    m.ground(0, 123, G).put(2, 12, 'P').put(5, 12, 't').put(9, 12, 'J')
    m.fill(12, 38, 8, 8).fill(20, 21, 8, 8, '.').fill(30, 31, 8, 8, '.')         # the shelf, two holes back down
    m.put(17, 7, 'd').put(24, 7, 'b').put(33, 5, 'w').coins(13, 6, 3).coins(25, 6, 4).put(31, 4, '*').put(37, 7, 'k')
    m.put(18, 12, 'b').put(27, 12, 'w').put(14, 9, 'd').put(34, 9, 'd')        # the hall under the shelf
    m.fill(41, 41, 0, 9).fill(41, 41, 10, 12, 'D').put(39, 12, 'C')             # the wall and its locked gate
    m.pond(46, 53, 'L', 3).put(47, 11, 'M').put(51, 13, 'f').put(50, 7, '*')
    m.put(57, 12, 'C').put(62, 12, 'b').put(66, 12, 'w').put(63, 9, 'd')
    m.pond(71, 80, 'L', 3).put(72, 11, 'M').put(76, 13, 'f').put(79, 6, '*')
    m.put(83, 12, 'C').put(87, 12, 'b').put(93, 8, 'w').fill(96, 98, 10, 12).put(97, 9, 'h').put(101, 12, 'b').put(106, 9, 'd')
    m.put(113, 12, 'E')
    return {'name': 'Key Keep', 'world': 3, 'fort': True, 'rows': m.rows(),
            'moves': [(3, 'x', 4, 100), (3, 'x', 5, 110)],
            'saws': [('x', 4, 140), ('y', 2, 90), ('x', 3, 140), ('y', 2, 90)],
            'fires': [6, 6],
            'tips': ['The gate is locked.\nThe key is up on the shelf.'],
            'goal': 'Find the key. Open the gate.'}


def l12():
    """3-4: King Gloop's hall: the boss (boss.py). Three stars: one on each side platform, one only a squash bounce reaches."""
    m = Map(28)
    m.fill(0, 0, 0, 11).fill(27, 27, 0, 11)
    m.ground(1, 26).put(25, 8, 'P').plat(3, 3, 6).plat(22, 3, 6).put(4, 5, '*').put(23, 5, '*').put(13, 3, '*')
    m.put(1, 8, 'E').put(2, 4, 'd').put(25, 4, 'd').put(9, 3, 'd').put(18, 3, 'd')
    return {'name': 'King Gloop', 'world': 3, 'fort': True, 'boss': True, 'rows': m.rows(), 'music': 'boss',
            'goal': 'Jump on King Gloop three times!', 'failtip': 'Jump over his fireballs.\nLand on his head when he is not glowing.'}


LEVELS = [l1(), l2(), l3(), l4(), l5(), l6(), l7(), l8(), l9(), l10(), l11(), l12()]
