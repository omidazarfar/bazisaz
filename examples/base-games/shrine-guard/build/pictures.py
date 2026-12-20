"""Every picture and sound of Shrine Guard, cut from the Ninja Adventure pack (CC0). Pixel art is scaled x3
(one pack pixel = 3 design pixels; a 16 px tile = one 48 px cell)."""
from PIL import Image, ImageDraw
from art import op, tile, frames, bright, grey, tint, outline, shadow_under, TS
from lib import add, sound, A
from data import *
from maps import map_picture

K = 3
CH = 'Actor/Character/'
TW = 'TilesetTowers.png'

# ---------------------------------------------------------------- maps
MAPPIC = {}
for m in MAPS:
    G, extra = map_picture(m)
    MAPPIC[m] = (add(f'map{m}', G, up=K), extra)
    # a small picture for the map select card
    add(f'mapthumb{m}', G.crop((0, extra * 16, COLS * 16, (extra + ROWS) * 16)).resize((COLS * 16 // 2 * 2, ROWS * 16 // 2 * 2), 0), up=1)

# ---------------------------------------------------------------- the shrine at the end of the road, the pads
H_ = 'TilesetHouse.png'
gate = tile(H_, 0, 5, 3, 2)
shrine = Image.new('RGBA', (64, 40)); shrine.alpha_composite(tile(H_, 3, 15, 2, 2), (0, 8)); shrine.alpha_composite(tile(H_, 3, 15, 2, 2).transpose(Image.FLIP_LEFT_RIGHT), (32, 8))
shrine.alpha_composite(gate, (8, 0))
add('shrine', shrine, up=K)
add('shrine-hit', tint(shrine, (255, 90, 90), 0.8), up=K)
PAD = tile('TilesetTemple.png', 5, 3, 2, 2)
add('pad', PAD, up=K)
add('pad-sel', bright(PAD, 1.35), up=K)

# ---------------------------------------------------------------- defenders: 4 kinds x 3 levels
TB = {1: [None, (0, 1), (3, 0)], 2: [None, (0, 2), (9, 1)], 3: [None, (6, 1), (6, 2)], 4: [None, (9, 0), (9, 2)]}   # TilesetTowers cells (32 px) for levels 2, 3
FLAG = {1: (25, 20), 2: (22, 20), 3: (26, 20), 4: (27, 20)}    # banners (TilesetHouse) per kind


def char_frame(name, col=0, row=0):
    return op(CH + name + '/SpriteSheet.png').crop((col * 16, row * 16, col * 16 + 16, row * 16 + 16))


TOWERPIC = {}
for k, T_ in TOWERS.items():
    for l in (1, 2, 3):
        c = T_['char'][l - 1]
        if l == 1:
            im = Image.new('RGBA', (32, 44))
            im.alpha_composite(tile(H_, *FLAG[k], 1, 2), (22, 10))
            ch = shadow_under(char_frame(c), 110, 0.8)
            im.alpha_composite(ch, (8, 22))
        else:
            im = Image.new('RGBA', (32, 44))
            bx, by = TB[k][l - 1]
            b = op(TS + TW).crop((bx * 32, by * 32, bx * 32 + 32, by * 32 + 32))
            im.alpha_composite(b, (0, 12))
            if l == 3: im.alpha_composite(tile(H_, *FLAG[k], 1, 2), (0, 8))
            im.alpha_composite(char_frame(c), (8, 0))
        TOWERPIC[(k, l)] = add(f'tw{k}{l}', im, up=K)
        # the attack pose for a short flash when it fires
        a = im.copy(); ch = char_frame(c, 0, 4)
        if l == 1: a = Image.new('RGBA', im.size); a.alpha_composite(tile(H_, *FLAG[k], 1, 2), (22, 10)); a.alpha_composite(shadow_under(ch, 110, 0.8), (8, 22))
        else:
            a = Image.new('RGBA', im.size); a.alpha_composite(b, (0, 12))
            if l == 3: a.alpha_composite(tile(H_, *FLAG[k], 1, 2), (0, 8))
            a.alpha_composite(ch, (8, 0))
        add(f'twa{k}{l}', a, up=K)
    # the card picture (level 1 look, no flag) for the build menu, and a grey one when coins are short
    ic = shadow_under(char_frame(T_['char'][0]), 110, 0.8)
    add(f'icon{k}', ic, up=4); add(f'icon{k}-off', grey(ic, 0.55), up=4)

# ---------------------------------------------------------------- foes: four ways, four steps
FOEFACES = {}
def faces_of(sheet, up, elite=False, cell=16, alpha=100):
    im = op(sheet); o = {}
    for c, way in enumerate(('down', 'up', 'left', 'right')):
        fr = []
        for r in range(4):
            q = im.crop((c * cell, r * cell, c * cell + cell, r * cell + cell))
            if elite: q = outline(q, (230, 40, 40))
            else: p = Image.new('RGBA', (cell + 2, cell + 2)); p.alpha_composite(q, (1, 1)); q = p
            fr.append(q)
        o[way] = fr
    return o


for key, Fd in FOES.items():
    if 'boss' in Fd: continue
    for elite in (False, True):
        up = 2 if key == 'spider' else K
        fs = faces_of(Fd['sheet'], up, elite)
        ids = {}
        for way, fr in fs.items():
            ids[way] = []
            for i, q in enumerate(fr):
                q = shadow_under(q if not Fd.get('fly') else q, 0 if Fd.get('fly') else 90, 0.7)
                ids[way].append(add(f'f-{key}{"+" if elite else ""}-{way}{i}', q, up=up))
        FOEFACES[(key, elite)] = ids
    fc = Image.new('RGBA', (38, 38)); fc.alpha_composite(op(Fd['sheet']).crop((0, 0, 16, 16)).resize((32, 32), 0), (3, 3))
    add(f'face-{key}', fc, up=2)

# bosses: a strip of frames, facing down
BOSSFR = {}
for key, Fd in FOES.items():
    if 'boss' not in Fd: continue
    b = 'Actor/Boss/' + Fd['boss'] + '/'
    if key == 'kslime': fr = frames(b + 'Idle.png', 5)
    elif key == 'samurai': fr = [q.crop((16, 0, 80, 48)) for q in frames(b + 'Walk.png', 6)]
    else: fr = frames(b + 'Walk.png', 6)
    BOSSFR[key] = [add(f'b-{key}{i}', shadow_under(q, 90, 0.6), up=3) for i, q in enumerate(fr)]
    add(f'face-{key}', op(b + 'Faceset.png'), up=2)

# ---------------------------------------------------------------- shots and effects
def point_up(im):
    return im.rotate(90, expand=True)   # pack pictures point right; shots must point up

arrow = op('FX/Projectile/Arrow.png'); add('arrow', point_up(arrow), up=K)
SHUR = [add(f'shur{i}', q, up=K) for i, q in enumerate(frames('FX/Projectile/Shuriken.png', 2))]
ORB = [add(f'orb{i}', q, up=K) for i, q in enumerate(frames('FX/Projectile/EnergyBall.png', 4))]
BOOM = [add(f'boom{i}', q, up=K) for i, q in enumerate(frames('FX/Elemental/Explosion/SpriteSheet.png', 9))]
RINGW = frames('FX/Magic/Circle/SpriteSheetWhite.png', 4)
PULSE = [add(f'pulse{i}', tint(q, (150, 220, 255), 0.9), up=4) for i, q in enumerate(RINGW)]
HEAL = [add(f'heal{i}', tint(q, (120, 255, 140), 0.9), up=4) for i, q in enumerate(RINGW)]
PUFF = [add(f'puff{i}', q, up=K) for i, q in enumerate(frames('FX/Smoke/Smoke/SpriteSheet.png', 6))]
CUT = [add(f'cut{i}', q, up=K) for i, q in enumerate(frames('FX/Attack/Cut/SpriteSheet.png', 4))]
SPARK = [add(f'spark{i}', q, up=2) for i, q in enumerate(frames('FX/Magic/Spark/SpriteSheet.png', 9))]
SUMMON = [add(f'summon{i}', tint(q, (255, 120, 120), 0.8), up=4) for i, q in enumerate(RINGW)]

# ---------------------------------------------------------------- interface
UI = 'Ui/Theme/Theme Wood/'
add('panel', op(UI + 'nine_path_panel.png'), up=4)
add('bar', op(UI + 'nine_path_bg.png'), up=4)
add('panel2', op(UI + 'nine_path_panel_2.png'), up=4)
add('panel-dark', op(UI + 'nine_path_bg.png'), up=4)
add('btn', op(UI + 'button_normal.png'), up=4)
add('btn-off', op(UI + 'button_disabled.png'), up=4)
add('btn-hi', op(UI + 'button_hover.png'), up=4)
add('coin', op('Items/Treasure/GoldCoin.png'), up=5)
COIN = [add(f'coin{i}', q, up=4) for i, q in enumerate(frames('Items/Treasure/Coin2.png', 4))]
add('heart', op('Ui/Receptacle/IconHeart.png'), up=4)
SUN = op('Items/Symbol/Sun.png')
add('star', SUN, up=2); add('star-off', grey(SUN, 0.35), up=2)
STRIP = []
for s in range(4):
    im = Image.new('RGBA', (72, 24))
    for j in range(3): im.alpha_composite(SUN if j < s else grey(SUN, 0.35), (j * 24, 0))
    STRIP.append(add(f'stars{s}', im, up=1))
add('lock', tile('TilesetDungeon.png', 0, 0), up=4)
add('upg', op('Items/Symbol/Upgrade.png'), up=3)

# ---------------------------------------------------------------- sounds and music (chosen by name; see README)
SO = 'Audio/Sounds/'
for i, f in {'s-click': 'Menu/Accept.wav', 's-no': 'Menu/Cancel2.wav', 's-build': 'Hit & Impact/Impact3.wav', 's-upg': 'Bonus/PowerUp1.wav',
             's-sell': 'Bonus/Coin3.wav', 's-coin': 'Bonus/Coin.wav', 's-arrow': 'Whoosh & Slash/Launch.wav', 's-shur': 'Whoosh & Slash/Slash.wav',
             's-orb': 'Magic & Skill/Magic1.wav', 's-boom': 'Elemental/Explosion2.wav', 's-pulse': 'Magic & Skill/Spirit.wav', 's-hit': 'Hit & Impact/Hit1.wav',
             's-leak': 'Hit & Impact/Impact5.wav', 's-wave': 'Alert/Alert2.wav', 's-boss': 'Alert/Alert6.wav', 's-heal': 'Magic & Skill/Heal.wav',
             's-split': 'Elemental/Bubble2.wav', 's-dash': 'Whoosh & Slash/Slash4.wav', 's-summon': 'Magic & Skill/Strange.wav', 's-call': 'Bonus/Bonus.wav',
             's-select': 'Menu/Move1.wav', 's-die': 'Hit & Impact/Hit5.wav'}.items():
    sound(i, SO + f)
for i, f in {'j-win': 'Success3', 'j-lose': 'GameOver', 'j-star': 'Success1'}.items(): sound(i, f'Audio/Jingles/{f}.wav', '40k', 24000)
for m, M in MAPS.items(): sound(f'm-{m}', f'Audio/Musics/{M["music"]}.ogg', '40k', 24000)
sound('m-title', 'Audio/Musics/1 - Adventure Begin.ogg', '40k', 24000)
sound('m-boss', 'Audio/Musics/17 - Fight.ogg', '40k', 24000)
