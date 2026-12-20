# ================= pictures (run inside build.py): every asset of the game
from PIL import Image, ImageDraw
world_of = lambda n: (n - 1) // WPER + 1
# the rooms: one still picture each (floor, walls, pits, ice, one-way tiles, stairs)
ROOMS = [add(f'room{n}', room_picture(parse(L['rows'])[0], world_of(n)), up=5) for n, L in enumerate(LEVELS, 1)]

def cell(im, dx=0, dy=0):
    c = Image.new('RGBA', (16, 16)); c.alpha_composite(im, (dx, dy)); return c

# the ninja: four ways, four steps each (the pack's NinjaGreen), and his pose with arms up for a cleared room
NJ = op('Actor/Character/NinjaGreen/SpriteSheet.png')
def shadowed(c):
    b = Image.new('RGBA', (16, 16)); ImageDraw.Draw(b).ellipse((3, 12, 12, 15), fill=(20, 15, 20, 90)); b.alpha_composite(c); return b
HERO = {way: [add(f'nj-{way}{r}', shadowed(NJ.crop((c * 16, r * 16, c * 16 + 16, r * 16 + 16))), up=5) for r in range(4)] for c, way in enumerate(('down', 'up', 'left', 'right'))}
add('nj-cheer', shadowed(NJ.crop((16, 96, 32, 112))), up=5)
# boulder (TilesetNature rock) and the same rock sunk in a pit (darker, a little lower)
ROCK = tile('TilesetNature.png', 17, 17)
add('boulder', ROCK, up=5)
sunk = bright(ROCK, 0.55); add('boulder-sunk', cell(sunk.crop((0, 0, 16, 14)), 0, 2), up=5)
# key: GoldKey in the middle of a cell
add('key', cell(op('Items/Treasure/GoldKey.png'), 2, 4), up=5)
add('key-icon', op('Items/Treasure/GoldKey.png'), up=5)
# locked door: a block with a keyhole (TilesetDungeon)
add('lock', tile('TilesetDungeon.png', 0, 0), up=5)
# gate: iron bars (TilesetTemple) when shut; open, only the stubs in the floor show
BARS = op(TS + 'TilesetTemple.png').crop((94, 206, 110, 222))
add('gate-shut', BARS, up=5)
add('gate-open', cell(BARS.crop((0, 12, 16, 16)), 0, 12), up=5)
# pressure plate up / pressed (TilesetDungeon)
add('plate-up', tile('TilesetDungeon.png', 0, 1), up=5); add('plate-down', tile('TilesetDungeon.png', 1, 1), up=5)
# colour pillars: orange and blue, raised (TilesetDungeon blocks) or sunk into the floor (the sunk frame, tinted)
def sunk_block(im):
    # the same block sunk into the floor: only its top shows, darker, a dark rim around it
    c = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(c); d.rectangle((1, 1, 14, 14), fill=(20, 16, 18, 200))
    top = bright(im.crop((1, 1, 15, 12)), 0.62); top = top.resize((12, 10), 0); c.alpha_composite(top, (2, 3)); return c
OR, BL = tile('TilesetDungeon.png', 0, 3), tile('TilesetDungeon.png', 0, 2)
add('or-low', sunk_block(OR), up=5); add('or-high', OR, up=5)
add('bl-low', sunk_block(BL), up=5); add('bl-high', BL, up=5)
# the lever: an orb on a pedestal; its colour is the colour of the pillars that are up
add('orb-or', tile('TilesetDungeon.png', 7, 2), up=5); add('orb-bl', tile('TilesetDungeon.png', 4, 2), up=5)
# stars for the rating (Items/Symbol/Sun), and a dark one for a star not won
SUN = op('Items/Symbol/Sun.png')
add('star', SUN, up=3); add('star-off', grey(SUN, 0.35), up=3)
STRIP = []
for s in range(4):
    im = Image.new('RGBA', (72, 24))
    for k in range(3): im.alpha_composite(SUN if k < s else grey(SUN, 0.35), (k * 24, 0))
    STRIP.append(add(f'stars{s}', im, up=1))
# panels and buttons (Ui/Theme/Theme Wood, nine-sliced)
add('panel', op('Ui/Theme/Theme Wood/nine_path_panel.png'), up=4)
add('panel-dark', op('Ui/Theme/Theme Wood/nine_path_bg.png'), up=4)
add('panel-in', op('Ui/Theme/Theme Wood/nine_path_panel_2.png'), up=4)
sl = lambda a, k=20: img(a, slice={'left': k, 'top': k, 'right': k, 'bottom': k})
# arrows of the on-screen pad (Ui/Input/Keyboard)
for w_, f_ in (('up', 'KeyUp'), ('down', 'KeyDown'), ('left', 'KeyLeft'), ('right', 'KeyRight')): add(f'pad-{w_}', op(f'Ui/Input/Keyboard/{f_}.png'), up=7)
# the stairs' glow: a soft light (FX/Environment/Raylight)
# ================= sounds and music of the pack (nobody has listened to the choice yet: see README)
SO = 'Audio/Sounds/'
for i, f in {'s-step': 'Menu/Move1.wav', 's-bump': 'Hit & Impact/Hit1.wav', 's-push': 'Hit & Impact/Impact3.wav', 's-fill': 'Hit & Impact/Impact5.wav',
             's-key': 'Bonus/Coin.wav', 's-unlock': 'Menu/Accept5.wav', 's-lever': 'Hit & Impact/Hit6.wav', 's-slide': 'Whoosh & Slash/Whoosh.wav',
             's-gate': 'Magic & Skill/Spirit.wav', 's-gateshut': 'Hit & Impact/Impact2.wav', 's-undo': 'Menu/Cancel.wav', 's-click': 'Menu/Accept.wav',
             's-no': 'Menu/Cancel2.wav'}.items():
    sound(i, SO + f)
for i, f in {'j-clear': 'Success1', 'j-end': 'Success2'}.items(): sound(i, f'Audio/Jingles/{f}.wav', '40k', 24000)
for w, W in WORLDS.items(): sound(f'm-{w}', f'Audio/Musics/{W["music"]}.ogg', '40k', 24000)
sound('m-title', 'Audio/Musics/33 - Calm Village.ogg', '40k', 24000)
# effects of the pack: a golden sparkle over the stairs, a puff of dust, a white ring
SPK = op('FX/Magic/Spark/SpriteSheet.png'); SPARK = [add(f'spark{k}', SPK.crop((k * 30, 0, k * 30 + 30, 35)), up=2) for k in range(9)]
SMK = op('FX/Smoke/Smoke/SpriteSheet.png'); PUFF = [add(f'puff{k}', SMK.crop((k * 32, 0, k * 32 + 32, 32)), up=3) for k in range(6)]
RNG = op('FX/Magic/Circle/SpriteSheetWhite.png'); RING = [add(f'ring{k}', RNG.crop((k * 32, 0, k * 32 + 32, 32)), up=3) for k in range(4)]
