"""The tables of Shrine Guard: defenders, foes, maps, waves. Every number of the balance is here.
Coordinates: the map is a grid of 48 px cells, 15 across and 21 down, starting at screen y = MY.
A path is a line through cell CORNERS (x 0..15, y 0..21; y -1 is under the top bar, 22 under the bottom bar);
the ground two cells wide around it is the road. A spot is a 2x2 pad given by its top-left cell."""

CELL, COLS, ROWS, MY = 48, 15, 21, 136
W, H = 720, 1280
px = lambda x: x * CELL                  # corner x -> screen x
py = lambda y: MY + y * CELL             # corner y -> screen y
PANEL_Y, PANEL_H = 870, 274              # the build / upgrade panel at the bottom of the map...
PANEL_TOP = MY                           # ... or at its top when the selected spot is low

# ---------------------------------------------------------------- defenders (4 kinds x 3 levels)
# cost: build price of level 1, then the price of each upgrade. rate: seconds between attacks. range: radius in px.
# hits: 'all' (ground and flyers) or 'ground'. dmg: damage of one hit (physical: lowered by armour, never below 1/4;
# magic: ignores armour). area: blast radius (mage). slow: speed kept while slowed (monk), slowT seconds.
TOWERS = {
    1: dict(key='archer', name='ARCHER', role='Long range, quick shots. Hits flyers.', hits='all', kind='physical',
            cost=[70, 80, 140], dmg=[9, 15, 26], rate=[0.8, 0.7, 0.55], range=[175, 195, 220],
            char=['CamouflageGreen', 'CamouflageGreen', 'CamouflageRed'], shot='arrow'),
    2: dict(key='ninja', name='NINJA', role='Heavy blows for big foes. Ground only.', hits='ground', kind='physical',
            cost=[90, 110, 170], dmg=[26, 44, 76], rate=[1.1, 1.0, 0.9], range=[125, 135, 150],
            char=['NinjaBlue', 'NinjaBlue', 'NinjaDark'], shot='shuriken', pierce=0.25),
    3: dict(key='monk', name='MONK', role='Slows every foe on the ground near him.', hits='ground', kind='magic',
            cost=[80, 90, 150], dmg=[3, 6, 10], rate=[1.6, 1.4, 1.2], range=[120, 135, 150],
            slow=[0.55, 0.45, 0.35], slowT=1.8, char=['Monk', 'Monk', 'Master'], shot='pulse'),
    4: dict(key='mage', name='MAGE', role='Magic blasts hit a crowd and ignore armour.', hits='all', kind='magic',
            cost=[110, 130, 200], dmg=[16, 28, 46], rate=[1.3, 1.2, 1.1], range=[155, 165, 180], area=[62, 74, 88],
            char=['NinjaMageOrange', 'NinjaMageOrange', 'NinjaMageBlack'], shot='orb'),
}
SELL = 0.6                     # share of what was spent given back when a defender is sold

# ---------------------------------------------------------------- foes
# hp, speed (px/s), armour (taken off a physical hit), gold (coins for a kill), lives (taken when it gets through).
# fly: goes straight over everything to the shrine (only archers and mages hit it). heal: hp given to foes near it.
FOES = {
    'slime':   dict(name='Slime', sheet='Actor/Monster/Slime2/Slime2.png', hp=46, speed=46, armour=0, gold=4, lives=1, size=54),
    'racoon':  dict(name='Racoon', sheet='Actor/Monster/Racoon/SpriteSheet.png', hp=32, speed=96, armour=0, gold=4, lives=1, size=54),
    'spider':  dict(name='Spider', sheet='Actor/Monster/SpiderRed/SpriteSheet.png', hp=15, speed=66, armour=0, gold=2, lives=1, size=36),
    'mollusc': dict(name='Shellback', sheet='Actor/Monster/Mollusc/Mollusc.png', hp=120, speed=32, armour=8, gold=10, lives=2, size=54),
    'spirit':  dict(name='Spirit', sheet='Actor/Monster/Spirit/SpriteSheet.png', hp=80, speed=42, armour=0, gold=8, lives=1, size=54, heal=16, healEvery=2.4, healR=120),
    'bat':     dict(name='Bat', sheet='Actor/Monster/BlueBat/SpriteSheet.png', hp=40, speed=68, armour=0, gold=6, lives=1, size=54, fly=True),
    # bosses: one per map
    'kslime':  dict(name='King Slime', boss='GiantSlime', hp=2500, speed=22, armour=0, gold=80, lives=10, size=(186, 156), split=6),
    'samurai': dict(name='Blue Shogun', boss='GiantBlueSamurai', hp=2600, speed=24, armour=6, gold=120, lives=10, size=(192, 144), dash=8),
    'cyclop':  dict(name='Demon Cyclops', boss='DemonCyclop', hp=5200, speed=20, armour=5, gold=150, lives=15, size=(150, 150), summon=7),
}
ELITE = dict(hp=1.6, gold=1.4)    # a "+" foe: stronger, a red outline
# the line under the WAVE banner the first time a foe comes (maps are played in order)
NEWS = {'slime': 'Slimes are coming down the road!', 'racoon': 'New: RACOONS run fast', 'spider': 'New: SPIDER swarms. Mages blast crowds',
        'kslime': 'BOSS: the KING SLIME splits when it falls', 'mollusc': 'New: SHELLBACKS wear armour. Use ninjas, mages',
        'bat': 'New: BATS fly. Only archers and mages hit them', 'samurai': 'BOSS: the BLUE SHOGUN dashes forward',
        'spirit': 'New: SPIRITS heal foes. Strike them first', 'cyclop': 'BOSS: the DEMON CYCLOPS calls bats'}
ELITE_NEWS = 'Red outline: ELITE foes, much tougher'

# ---------------------------------------------------------------- maps
# hpx: every foe's life on this map is multiplied by it.
# paths: name -> corner points. 'F' is the flyers' line. waves: a list of groups (kind, count, gap s, path, delay s).
MAPS = {
    1: dict(name='Bamboo Meadow', land='lime', music='4 - Village', coins=220, lives=20, gap=12, hpx=1.3,
            paths={'A': [(4, -2), (4, 4), (11, 4), (11, 10), (4, 10), (4, 16), (11, 16), (11, 21)]},
            spots=[(6, 1), (1, 5), (6, 6), (8, 6), (12, 6), (1, 11), (6, 12), (8, 12), (12, 11), (1, 14), (6, 17)],
            waves=[
                [('slime', 6, 1.7, 'A', 0)],
                [('slime', 10, 1.3, 'A', 0)],
                [('slime', 6, 1.4, 'A', 0), ('racoon', 5, 1.2, 'A', 9)],
                [('racoon', 6, 0.9, 'A', 0), ('slime', 10, 1.1, 'A', 4)],
                [('spider', 18, 0.45, 'A', 0), ('slime', 5, 1.2, 'A', 7)],
                [('racoon', 10, 0.8, 'A', 0), ('slime+', 8, 1.3, 'A', 6)],
                [('spider', 24, 0.4, 'A', 0), ('racoon+', 6, 0.9, 'A', 6), ('slime+', 6, 1.2, 'A', 10)],
                [('kslime', 1, 1, 'A', 0), ('slime', 8, 1.6, 'A', 3), ('spider', 14, 0.5, 'A', 10)],
            ]),
    2: dict(name='Frost Pass', land='snow', music='18 - Aquatic', coins=240, lives=20, gap=12, hpx=1.0,
            paths={'A': [(2, -2), (2, 7), (7, 7), (7, 12), (12, 12), (12, 17), (6, 17), (6, 21)],
                   'B': [(13, -2), (13, 3), (9, 3), (9, 7), (7, 7), (7, 12), (12, 12), (12, 17), (6, 17), (6, 21)],
                   'F': [(8, -2), (6, 21)]},
            spots=[(4, 3), (6, 2), (11, 4), (4, 8), (9, 8), (12, 9), (4, 13), (9, 13), (13, 14), (3, 18), (8, 18)],
            waves=[
                [('slime', 8, 1.3, 'A', 0)],
                [('slime', 6, 1.4, 'B', 0), ('racoon', 6, 1.0, 'A', 5)],
                [('mollusc', 4, 2.6, 'A', 0), ('slime', 8, 1.2, 'B', 2)],
                [('bat', 6, 1.4, 'F', 0), ('racoon', 8, 0.9, 'B', 3)],
                [('mollusc', 6, 2.0, 'B', 0), ('spider', 18, 0.45, 'A', 2)],
                [('bat', 8, 1.1, 'F', 0), ('slime+', 8, 1.1, 'A', 0), ('racoon', 10, 0.8, 'B', 6)],
                [('mollusc', 7, 1.7, 'A', 0), ('mollusc', 7, 1.7, 'B', 1), ('spider', 22, 0.4, 'A', 8)],
                [('racoon+', 12, 0.7, 'B', 0), ('bat', 12, 0.9, 'F', 4), ('slime+', 12, 0.9, 'A', 2)],
                [('mollusc+', 8, 1.5, 'A', 0), ('spider', 30, 0.33, 'B', 2), ('bat', 10, 0.9, 'F', 8)],
                [('samurai', 1, 1, 'A', 0), ('mollusc+', 6, 2.0, 'B', 4), ('bat', 10, 1.1, 'F', 10), ('racoon+', 10, 0.8, 'B', 14)],
            ]),
    3: dict(name='Ember Ruins', land='burnt', music='24 - Final Area', coins=340, lives=20, gap=14, hpx=0.85,
            paths={'A': [(2, -2), (2, 9), (5, 9), (5, 14), (2, 14), (2, 18), (7, 18), (7, 21)],
                   'B': [(13, -2), (13, 5), (9, 5), (9, 10), (13, 10), (13, 18), (7, 18), (7, 21)],
                   'F': [(7, -2), (7, 21)]},
            spots=[(4, 1), (10, 1), (6, 3), (3, 6), (6, 7), (11, 6), (7, 11), (10, 11), (10, 14), (3, 15), (3, 19), (9, 19), (12, 19)],
            waves=[
                [('slime', 6, 1.4, 'A', 0), ('slime', 6, 1.4, 'B', 0.7)],
                [('racoon', 8, 0.9, 'A', 0), ('spirit', 2, 4, 'B', 1), ('slime', 6, 1.2, 'B', 2)],
                [('mollusc', 4, 2.2, 'B', 0), ('spider', 14, 0.45, 'A', 1)],
                [('bat', 6, 1.3, 'F', 0), ('spirit', 2, 3, 'A', 2), ('slime', 8, 1.1, 'A', 3)],
                [('racoon', 10, 0.8, 'B', 0), ('mollusc', 5, 2.0, 'A', 2), ('spider', 14, 0.4, 'B', 6)],
                [('spirit', 3, 2.5, 'B', 0), ('mollusc', 5, 2.0, 'B', 1), ('bat', 6, 1.2, 'F', 4), ('slime+', 6, 1.1, 'A', 0)],
                [('spider', 24, 0.35, 'A', 0), ('spider', 24, 0.35, 'B', 1), ('racoon+', 8, 0.8, 'A', 8)],
                [('mollusc+', 5, 1.8, 'A', 0), ('spirit', 3, 2.0, 'A', 2), ('mollusc+', 5, 1.8, 'B', 1), ('bat', 8, 1.0, 'F', 6)],
                [('racoon+', 14, 0.6, 'B', 0), ('slime+', 12, 0.8, 'A', 0), ('spirit', 3, 2.0, 'B', 4), ('bat', 8, 0.9, 'F', 8)],
                [('mollusc+', 8, 1.4, 'B', 0), ('spider', 30, 0.3, 'A', 0), ('spirit', 5, 2.0, 'A', 6), ('bat', 12, 0.7, 'F', 6)],
                [('slime+', 16, 0.7, 'A', 0), ('racoon+', 16, 0.6, 'B', 0), ('mollusc+', 6, 1.5, 'A', 8), ('spirit', 5, 2.2, 'B', 6), ('bat', 12, 0.7, 'F', 10)],
                [('cyclop', 1, 1, 'B', 0), ('mollusc+', 6, 2.0, 'A', 3), ('spirit', 4, 3.0, 'B', 6), ('spider', 30, 0.35, 'A', 10), ('bat', 10, 1.0, 'F', 14)],
            ]),
}
STARS = (18, 10)   # lives left for 3 stars, for 2 stars (otherwise 1)


def kind_of(k):
    """'slime+' -> ('slime', True)"""
    return (k[:-1], True) if k.endswith('+') else (k, False)
