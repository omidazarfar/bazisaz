# ================= one play scene per level (run inside build.py: uses p, LEVELS, WORLDS, the pictures and lib)
CELL = 60
SOLID = set('#B=_cDM')          # what a walker can stand on
HERO_W, HERO_H = HERO_SIZE
ENEMY = {   # letter: (pictures, box w, h, speed, squash picture, kind)
    'S': (E_SLIME[:2], 62, 41, 80, E_SLIME[2], 'walker'),
    'b': (E_SLIMEB[:2], 62, 41, 150, E_SLIMEB[2], 'walker'),
    'n': (E_SNAIL[:2], 64, 42, 45, E_SNAIL[2], 'walker'),
    'm': (E_MOUSE[:2], 62, 37, 210, E_MOUSE[2], 'walker'),
    'F': (E_FLY[:2], 62, 43, 100, E_FLY[2], 'fly'),
    'Z': (E_BEE[:2], 60, 47, 120, E_BEE[2], 'bee'),
}


def runs(rows, ch):
    """Horizontal runs of one character: (row, first col, length)."""
    out = []
    for r, line in enumerate(rows):
        c = 0
        while c < len(line):
            if line[c] == ch:
                c0 = c
                while c < len(line) and line[c] == ch: c += 1
                out.append((r, c0, c - c0))
            else:
                c += 1
    return out


def cells(rows, ch):
    """Cells of one character in reading order left to right, then top to bottom."""
    return sorted(((c, r) for r, line in enumerate(rows) for c, x in enumerate(line) if x == ch))


def walk_end(rows, c, r):
    """The last column a walker standing at (c, r) can reach going right."""
    W = len(rows[0]); H = len(rows)
    e = c
    while e + 1 < W and rows[r][e + 1] not in SOLID and rows[r][e + 1] != '^' and r + 1 < H and rows[r + 1][e + 1] in SOLID:
        e += 1
    return e


def level_scene(n, L):
    rows = L['rows']; H = len(rows) * CELL; W = len(rows[0]) * CELL
    fort = L.get('fort', False)
    look = dict(WORLDS[L['world']]); look.update(FORT if fort else {}); look.update(L.get('look', {}))
    ter = look['terrain']
    sid = f'l{n}'
    pre = f'{sid}-'
    O, PF, R = [], [], []
    o = lambda id, *a, **k: obj(pre + id, *a, **k)
    # ---------------------------------------------------------------- scenery
    if look['bg'] == 'fort':
        O.append(o('bg', 0, 0, W, H, img(BG['fort'], repeat='x'), parallax=0.5, locked=True, name='Fort wall'))
    else:
        O.append(o('bg', 0, H - 663, W, 543, img(BG[look['bg']], repeat='x'), parallax=0.35, locked=True, name='Hills'))
    dec = look['decor']
    for i, (c, r) in enumerate(cells(rows, 'd')):
        k = dec[(c * 7 + r * 3) % len(dec)]
        if k == 'torch':
            O.append(o(f'dec{i}', c * CELL + 16, r * CELL + 2, 28, 62, img('d-torch1', frames=['d-torch2'], fps=6), name='Torch', glow='#ffb347'))
        else:
            a, w, h = DECOR[k]; w = round(w * 0.94); h = round(h * 0.94)
            y = r * CELL if k in ('chain', 'window') else (r + 1) * CELL - h
            O.append(o(f'dec{i}', c * CELL + (CELL - w) // 2, y, w, h, img(a), name='Decor ' + k))
    # fireballs, drawn behind the lava they leap from
    fires = L.get('fires', [])
    for i, (c, r) in enumerate(cells(rows, 'f')):
        hgt = fires[i] if i < len(fires) else 4
        top = (r - hgt) * CELL
        O.append(o(f'fire{i}', c * CELL + 10, top, 40, 44, img('e-fireball'), tags=['hazard', 'fireball'], hitboxInset=6, glow='#ff7a1a',
                   behaviors=[{'type': 'patrol', 'axis': 'y', 'distance': hgt * CELL + 70, 'speed': 260}], name='Fireball'))
    # liquids: a picture (tiles with no group) and a deadly box a little under the surface
    liq_rows = [''.join(ch if ch in '~L' else 'L' if ch == 'f' else '.' for ch in line) for line in rows]   # a fireball's cell is lava too
    if any(ch != '.' for line in liq_rows for ch in line):
        kinds = {}
        for ch, (top, deep) in LIQ.items():
            kinds[ch] = {'name': 'Water' if ch == '~' else 'Lava', 'color': '#4fc3f7' if ch == '~' else '#ff7043', 'tags': [], 'asset': top,
                         'autotile': [deep if b & 1 else top for b in range(16)]}
        O.append(o('liquid', 0, 0, W, H, {'kind': 'tiles', 'cell': CELL, 'rows': liq_rows, 'kinds': kinds}, locked=True, name='Water and lava'))
        for ch in '~L':
            for (r, c0, ln) in runs(liq_rows, ch):
                if r > 0 and liq_rows[r - 1][c0] == ch: continue
                O.append(o(f'liq{r}x{c0}', c0 * CELL + 6, r * CELL + 26, ln * CELL - 12, H - r * CELL - 26, rect('#ff0000'), tags=['deadly', 'water' if ch == '~' else 'lava'],
                           opacity=0, name='Deadly ' + ('water' if ch == '~' else 'lava')))
    # ---------------------------------------------------------------- ground
    t_rows = [''.join(ch if ch in '#B' else '.' for ch in line) for line in rows]
    O.append(o('ground', 0, 0, W, H, {'kind': 'tiles', 'cell': CELL, 'rows': t_rows, 'kinds': {
        '#': {'name': 'Ground', 'color': '#8d6e63', 'tags': ['ground'], 'asset': TERRAIN[ter]['auto'][0], 'autotile': TERRAIN[ter]['auto']},
        'B': {'name': 'Crate', 'color': '#a1887f', 'tags': ['ground'], 'asset': 't-crate'}}}, locked=True, name='Ground'))
    for (r, c0, ln) in runs(rows, '='):
        O.append(o(f'plat{r}x{c0}', c0 * CELL, r * CELL, ln * CELL, 35, img(platform_picture(ter, ln)), tags=['ground'], name='Platform'))
    for (r, c0, ln) in runs(rows, '_'):
        O.append(o(f'bridge{r}x{c0}', c0 * CELL, r * CELL, ln * CELL, 22, img(bridge_picture(ln)), tags=['ground'], name='Bridge'))
    moves = L.get('moves', [])
    for i, (c, r) in enumerate(cells(rows, 'M')):
        w, axis, dist, speed = moves[i]
        O.append(o(f'mp{i}', c * CELL, r * CELL, w * CELL, 35, img(platform_picture(ter, w)), tags=['ground', 'mover'],
                   behaviors=[{'type': 'patrol', 'axis': axis, 'distance': dist * CELL, 'speed': speed}], name='Moving platform'))
    for i, (c, r) in enumerate(cells(rows, 'c')):
        O.append(o(f'crum{i}', c * CELL, r * CELL, CELL, CELL, img('t-crumble'), tags=['ground', 'crumble'], values={'st': 0}, name='Crumbling brick'))
    for i, (c, r) in enumerate(cells(rows, 'D')):
        O.append(o(f'lock{i}', c * CELL, r * CELL, CELL, CELL, img('t-lock'), tags=['ground', 'lock'], name='Locked block'))
    for (r, c0, ln) in runs(rows, '^'):
        O.append(o(f'spk{r}x{c0}', c0 * CELL, r * CELL + 30, ln * CELL, 30, img('t-spikes', repeat='x'), tags=['hazard', 'spikes'], hitboxInset=6, name='Spikes'))
    for i, (c, r) in enumerate(cells(rows, 'J')):
        O.append(o(f'spring{i}', c * CELL + 2, r * CELL + 32, CELL - 4, 28, img('t-spring'), tags=['spring'], name='Spring'))
    saws = L.get('saws', [])
    for i, (c, r) in enumerate(cells(rows, 'w')):
        axis, dist, speed = saws[i] if i < len(saws) else ('x', 3, 120)
        b = [{'type': 'rotate', 'speed': 400}]
        if dist: b.append({'type': 'patrol', 'axis': axis, 'distance': dist * CELL, 'speed': speed})
        O.append(o(f'saw{i}', c * CELL - 4, r * CELL - 4, 68, 68, img(E_SAW[0], frames=[E_SAW[1]], fps=8), tags=['hazard', 'saw'], round=True, hitboxInset=8, behaviors=b, name='Saw'))
    # ---------------------------------------------------------------- flags, signs, pickups
    tips = L.get('tips', [])
    for i, (c, r) in enumerate(cells(rows, 't')):
        O.append(o(f'sign{i}', c * CELL, r * CELL, CELL, CELL, img('i-sign'), name='Sign'))
        if i < len(tips):
            O.append(o(f'tip{i}', c * CELL + 30, r * CELL - 30 - 38 * (tips[i].count('\n') + 1), 0, 0, text(tips[i], 34, '#ffffff', outline='#3b2a1a', font=FONT), name='Tip'))
    for i, (c, r) in enumerate(cells(rows, 'C')):
        x = c * CELL + 6; y = (r + 1) * CELL - 76
        O.append(o(f'cpf{i}', x, y, 48, 76, img('i-flaggreen_down'), name='Checkpoint (down)'))
        O.append(o(f'cpu{i}', x, y, 76, 76, img('i-flaggreen1', frames=['i-flaggreen2'], fps=5), visible=False, name='Checkpoint (up)'))
        # the zone that counts: the flag's column from the top of the level to its foot, so a jump over the flag counts too
        O.append(o(f'cp{i}', c * CELL + 10, -200, 40, (r + 1) * CELL + 200, rect('#00ff00'), tags=['checkpoint'], values={'on': 0, 'n': i}, opacity=0,
                   name='Checkpoint zone'))
    for i, (c, r) in enumerate(cells(rows, 'E')):
        O.append(o('exitsign', c * CELL - 70, (r + 1) * CELL - 76, 76, 76, img('i-exitsign'), name='Exit sign'))
        O.append(o('exit', c * CELL, (r + 1) * CELL - 100, 96, 100, img('i-flagyellow1', frames=['i-flagyellow2'], fps=5),
                   visible=not L.get('boss'), name='Exit flag', glow='#ffe066'))
        O.append(o('goal', c * CELL + 10, -200, 70, (r + 1) * CELL + 200, rect('#ffff00'), tags=['goal'], opacity=0,
                   visible=not L.get('boss'), name='Finish column (invisible trigger)'))
    for i, (c, r) in enumerate(cells(rows, 'o')):
        O.append(o(f'coin{i}', c * CELL + 12, r * CELL + 12, 36, 36, img('i-coin'), tags=['coin'], name='Coin'))
    ncoins = len(cells(rows, 'o'))
    stars = cells(rows, '*')
    assert len(stars) == 3, f'level {n}: {len(stars)} stars'
    for k, (c, r) in enumerate(stars, 1):
        O.append(o(f'star{k}', c * CELL + 5, r * CELL + 5, 50, 48, img('i-star'), tags=['star', f'star{k}'], glow='#fff3a0',
                   behaviors=[{'type': 'pulse', 'amount': 0.12, 'seconds': 1.1}, {'type': 'particles', 'preset': 'sparkle', 'color': '#fff6b0', 'rate': 4, 'size': 5, 'speed': 0.6}], name=f'Star {k}'))
    for i, (c, r) in enumerate(cells(rows, 'h')):
        O.append(o(f'heart{i}', c * CELL + 8, r * CELL + 10, 44, 40, img('i-heart'), tags=['heart'], behaviors=[{'type': 'pulse', 'amount': 0.15, 'seconds': 0.8}], name='Heart'))
    for i, (c, r) in enumerate(cells(rows, 'k')):
        O.append(o(f'key{i}', c * CELL + 5, r * CELL + 14, 50, 32, img('i-key'), tags=['key'], glow='#ffe066',
                   behaviors=[{'type': 'wave', 'axis': 'y', 'distance': 6, 'seconds': 1.4}], name='Key'))
    # ---------------------------------------------------------------- enemies
    for ch, (pics, w, h, speed, dead, kind) in ENEMY.items():
        PF.append(obj(f'{pre}squash-{ch}', 0, 0, w, h if kind != 'walker' else max(14, h // 3), img(dead), behaviors=[{'type': 'lifetime', 'seconds': 0.4}], name='Squashed'))
        for i, (c, r) in enumerate(cells(rows, ch)):
            if kind == 'walker':
                e = walk_end(rows, c, r)
                dist = (e - c) * CELL + CELL - w
                b = [{'type': 'patrol', 'axis': 'x', 'distance': dist, 'speed': speed}] if dist >= 20 else []
                x, y = c * CELL + 2, (r + 1) * CELL - h
            elif kind == 'fly':
                b = [{'type': 'patrol', 'axis': 'y', 'distance': L.get('fly', 3) * CELL, 'speed': speed}]
                x, y = c * CELL + (CELL - w) // 2, r * CELL + (CELL - h) // 2
            else:
                b = [{'type': 'patrol', 'axis': 'x', 'distance': L.get('bee', 4) * CELL, 'speed': speed}]
                x, y = c * CELL + (CELL - w) // 2, r * CELL + (CELL - h) // 2
            O.append(o(f'en{ch}{i}', x, y, w, h, img(pics[0], frames=pics[1:], fps=4 if kind == 'walker' else 10, flip=True), tags=['enemy'],
                       values={'k': ord(ch)}, hitboxInset=5, behaviors=b, name={'S': 'Slime', 'b': 'Blue slime', 'n': 'Snail', 'm': 'Mouse', 'F': 'Fly', 'Z': 'Bee'}[ch]))
    # ---------------------------------------------------------------- the hero
    (pc, pr), = cells(rows, 'P')
    hero = obj('hero', pc * CELL + 2, (pr + 1) * CELL - HERO_H, HERO_W, HERO_H,
               img('h-stand', moveFrames=['h-walk1', 'h-walk2'], airFrames=['h-jump'], hurtFrames=['h-hit'], fps=10, flip=True, blend=0.06),
               tags=['player'], health=1000, invincible=1.2, name='Pip',
               behaviors=[{'type': 'body', 'gravity': True, 'solidTag': 'ground', 'bounce': 0, 'edges': 'none', 'oneWay': False},
                          {'type': 'walker', 'speed': 360, 'control': 'buttons', 'leftTag': 'b-left', 'rightTag': 'b-right', 'accel': 0.08, 'decel': 0.06, 'turn': 0.06, 'air': 0.85},
                          {'type': 'jumper', 'jumpSpeed': 1080, 'maxJumps': 1, 'on': 'button', 'buttonTag': 'b-jump', 'variable': True, 'feel': 'pro', 'coyote': 0.1, 'buffer': 0.12, 'cut': 0.45},
                          {'type': 'camera', 'lock': 'free', 'smooth': 0.2, 'deadZone': 40, 'lookAhead': 160, 'settle': True}])
    hero['id'] = pre + 'hero'
    O.append(hero)
    O.append(o('pit', -300, H - 24, W + 600, 24, rect('#000000'), tags=['deadly', 'pit'], opacity=0, name='Fall catcher'))
    O.append(o('wallL', -60, -600, 60, H + 600, rect('#000000'), tags=['ground'], opacity=0, name='Left edge'))
    O.append(o('wallR', W, -600, 60, H + 600, rect('#000000'), tags=['ground'], opacity=0, name='Right edge'))
    if L.get('boss'):
        boss_objects(n, L, O, PF, pre)
    # ---------------------------------------------------------------- HUD, controls, screens
    hud(O, pre, n, L, ncoins)
    R += level_rules(n, L, pre, ncoins)
    if L.get('boss'):
        R += boss_rules(n, L, pre)
    scene = {'id': sid, 'name': f'{(n - 1) // 4 + 1}-{(n - 1) % 4 + 1} {L["name"]}', 'width': W, 'height': H,
             'background': look['sky'], 'music': MUSIC[L.get('music', WORLDS[L['world']]['music'])], 'gravity': 2400,
             'objects': O, 'prefabs': PF, 'rules': R}
    if look.get('weather'): scene['weather'] = look['weather']
    if fort: scene['vignette'] = True
    return scene


def hud(O, pre, n, L, ncoins):
    o = lambda id, *a, **k: obj(pre + id, *a, fixed=True, **k)
    tl = {'anchor': 'top-left'}
    for k in (1, 2, 3):
        O.append(o(f'hh{k}', 16 + (k - 1) * 58, 14, 52, 46, img('u-heart0', frames=['u-heart'], frameBy='f'), values={'f': 1}, name=f'Heart {k}', **tl))
    O.append(o('hcoin', 200, 12, 50, 50, img('u-coin'), name='Coin icon', **tl))
    O.append(T(pre + 'hcoins', 258, 14, '{coins}', 42, '#ffffff', 'left', fixed=True, anchor='top-left', outline='#5a3a1a'))
    for k in (1, 2, 3):
        O.append(o(f'hs{k}', 350 + (k - 1) * 52, 14, 48, 46, img('i-stardim', frames=['i-star'], frameBy='f'), values={'f': 0}, name=f'Star slot {k}', **tl))
    if 'k' in ''.join(L['rows']):
        O.append(o('hkey', 520, 18, 50, 40, img('u-key0', frames=['u-key'], frameBy='f'), values={'f': 0}, name='Key slot', **tl))
    O.append(o('pause', 1180, 14, 84, 84, img('u-yellow', slice={'left': 26, 'top': 26, 'right': 26, 'bottom': 26}), tags=['b-pause'], anchor='top-right', name='Pause button'))
    O.append(T(pre + 'pause-t', 1222, 32, 'II', 40, '#5a3a1a', fixed=True, anchor='top-right', tags=['b-pause'], outline=None, font=TITLEFONT))
    # touch controls: two arrows for the left thumb, a big jump for the right
    for id, x, tag, icon, w in (('bl', 24, 'b-left', 'u-left', 150), ('br', 194, 'b-right', 'u-right', 150), ('bj', 1096, 'b-jump', 'u-up', 160)):
        y = 720 - 16 - w
        anc = 'bottom-left' if x < 640 else 'bottom-right'
        O.append(o(id, x, y, w, w, img('u-disc'), tags=[tag], opacity=0.42, anchor=anc, name='Button ' + tag[2:]))
        iw = 64 if icon != 'u-up' else 80; ih = 70 if icon != 'u-up' else 74
        O.append(o(id + 'i', x + (w - iw) // 2, y + (w - ih) // 2, iw, ih, img(icon), tags=[tag], opacity=0.9, anchor=anc, name='Icon ' + tag[2:]))
    # the level's name and goal for a few seconds
    O.append(T(pre + 'banner', 640, 120, f'{(n - 1) // 4 + 1}-{(n - 1) % 4 + 1}  {L["name"].upper()}', 58, '#ffd23f', fixed=True, anchor='top', font=TITLEFONT, outline='#5a2a00', shadow=True))
    O.append(T(pre + 'goaltext', 640, 200, L.get('goal', 'Reach the yellow flag. Find the 3 stars.'), 36, '#ffffff', fixed=True, anchor='top', outline='#3b2a1a'))
    # screens over the game
    screen_panel(O, pre, 'pause', 'PAUSED', [('resume', 'RESUME', 'u-green', 'Enter'), ('restart', 'RESTART', 'u-yellow', 'KeyR'),
                                              ('sound', 'SOUND: ON', 'u-blue', 'KeyM'), ('levels', 'LEVELS', 'u-blue', '')])
    screen_panel(O, pre, 'win', 'LEVEL CLEAR!' if not L.get('boss') else 'YOU WON!',
                 [('next', 'NEXT' if n < len(LEVELS) else 'FINISH', 'u-green', 'Enter'), ('replay', 'REPLAY', 'u-yellow', 'KeyR'), ('wlevels', 'LEVELS', 'u-blue', '')],
                 extra=[obj(pre + 'wstars', 640 - 132, 146, 264, 82, img('u-stars0', frames=['u-stars1', 'u-stars2', 'u-stars3'], frameBy='f'), values={'f': 0},
                            fixed=True, screen='win', anchor='center', name='Stars won'),
                        T(pre + 'wcoins', 640, 240, 'Coins  {coins} / ' + str(ncoins), 38, '#ffffff', fixed=True, screen='win', anchor='center', outline='#3b2a1a'),
                        T(pre + 'wbest', 640, 284, 'Best: {bst} of 3 stars', 32, '#ffe9a8', fixed=True, screen='win', anchor='center', outline='#3b2a1a')], top=66)
    screen_panel(O, pre, 'fail', 'OUT OF HEARTS', [('retry', 'TRY AGAIN', 'u-green', 'Enter'), ('flevels', 'LEVELS', 'u-blue', '')],
                 extra=[T(pre + 'ftip', 640, 250, L.get('failtip', 'Green flags save your place.\nHearts refill when you try again.'), 32, '#ffffff', fixed=True, screen='fail', anchor='center', outline='#3b2a1a')])


def screen_panel(O, pre, scr, title, buttons, extra=(), top=None):
    """A dark veil, a crate panel, a title and big buttons, all of the screen `scr`."""
    nb = len(buttons)
    ph = 150 + nb * 96 + (len(extra) and 150)
    py = top if top is not None else (720 - ph) // 2
    k = dict(fixed=True, screen=scr, anchor='center')
    O.append(obj(pre + scr + '-veil', -400, -400, 2080, 1520, rect('#10141c'), opacity=0.6, name='Veil', **k))
    O.append(obj(pre + scr + '-panel', 640 - 260, py, 520, ph, img('u-crate', slice={'left': 24, 'top': 24, 'right': 24, 'bottom': 24}), name='Panel', **k))
    O.append(T(pre + scr + '-title', 640, py + 34, title, 46, '#ffd23f', font=TITLEFONT, outline='#3b2a1a', shadow=True, name='Title', **k))
    for e in extra: O.append(e)
    y = py + 112 + (len(extra) and 150)
    for (id, label, pic, key) in buttons:
        O.append(obj(pre + id, 640 - 170, y, 340, 80, img(pic, slice={'left': 26, 'top': 26, 'right': 26, 'bottom': 26}), tags=[pre + 'b-' + id], name='Button ' + label, **k))
        O.append(T(pre + id + '-t', 640, y + 18, label, 40, '#ffffff', font=TITLEFONT, outline='#3b2a1a', tags=[pre + 'b-' + id], **k))
        y += 96


def level_rules(n, L, pre, ncoins):
    H = ID(pre + 'hero')
    nxt = f'l{n + 1}' if n < len(LEVELS) else 'end'
    G = 'Level'
    R = []
    hudset = [setv(ID(pre + f'hh{k}'), 'f', F(f'hp >= {k}')) for k in (1, 2, 3)]
    R.append(rule(pre + 'start', {'type': 'start'}, [sv('lv', n), sv('opened', 0), sv('hp', 3), sv('hurt', 0), sv('dead', 0), sv('won', 0), sv('coins', 0), sv('sn', 0),
                                                    sv('key', 0), sv('bst', V(f'st.{n}')), {'type': 'setSound', 'on': True},
                                                    effect(ID(pre + 'banner'), 'pop', 0.5), wait(2.6), effect(ID(pre + 'banner'), 'fadeOut', 0.6), effect(ID(pre + 'goaltext'), 'fadeOut', 0.6)],
                  group=G, note='A fresh try: 3 hearts, no coins or stars yet; the name of the level for a moment',
                  sub=[sub(C('snd', '==', 0), [{'type': 'setSound', 'on': False}, {'type': 'setText', 'target': ID(pre + 'sound-t'), 'text': 'SOUND: OFF'}])]))
    R.append(fn(pre + 'hud', 'hud', hudset, group=G, note='Hearts in the corner follow hp'))
    # pickups
    R.append(rule(pre + 'coin', touch(TAG('player'), TAG('coin')), [sv('coins', 1, 'add'), burst('second', '#ffd23f', 8), snd('coin', 55), destroy('second')], group='Pickups'))
    for k in (1, 2, 3):
        R.append(rule(pre + f'star{k}', touch(TAG('player'), TAG(f'star{k}')),
                      [sv('sn', 1, 'add'), setv(ID(pre + f'hs{k}'), 'f', 1), effect(ID(pre + f'hs{k}'), 'pop', 0.4), {'type': 'feedback', 'event': 'collect', 'target': 'second', 'color': '#ffe066'},
                       burst('second', '#fff3a0', 26), snd('powerup', 75), ftext('second', 'STAR!', '#fff3a0', 40), destroy('second')], group='Pickups'))
    R.append(rule(pre + 'heart', touch(TAG('player'), TAG('heart')), [sv('hp', F('min(3, hp + 1)')), call('hud'), burst('second', '#ff6b81', 16), snd('chime', 70),
                                                                    ftext('second', '+1 HEART', '#ff8fa3', 32), destroy('second')], group='Pickups'))
    R.append(rule(pre + 'key', touch(TAG('player'), TAG('key')), [sv('key', 1), setv(ID(pre + 'hkey'), 'f', 1), effect(ID(pre + 'hkey'), 'pop', 0.4), burst('second', '#ffe066', 20),
                                                                snd('magic', 70), ftext('second', 'KEY!', '#ffe066', 36), destroy('second')], group='Pickups')
             if 'k' in ''.join(L['rows']) else None)
    R.append(rule(pre + 'lock', touch(TAG('player'), TAG('lock')), [sv('key', 0), setv(ID(pre + 'hkey'), 'f', 0), sv('opened', 1), burst('second', '#ffd23f', 24), snd('clang', 70),
                                                                  ftext('second', 'OPEN!', '#ffe066', 34), {'type': 'effect', 'target': TAG('lock'), 'kind': 'dissolve', 'seconds': 0.3}],
                  C('key', '==', 1), group='Pickups', note='The key opens the whole gate (every locked block) at once',
                  otherwise=[ftext('second', 'LOCKED: find the key', '#ffffff', 28)], also=[C('opened', '==', 0)])
             if 'D' in ''.join(L['rows']) else None)
    # enemies and hazards
    R.append(rule(pre + 'stomp', touch(TAG('player'), TAG('enemy'), **{'from': 'above'}),
                  [{'type': 'push', 'target': 'first', 'vx': 0, 'vy': -1150}, snd('bonk', 75), burst('second', '#9be15d', 14), sv('coins', 1, 'add'), ftext('second', '+1', '#ffe066', 30)],
                  C('won', '==', 0), group='Enemies', note='Landing on an enemy squashes it (a flat picture for a moment) and bounces you up',
                  sub=[sub(C('k', '==', ord(ch), of='second'), [{'type': 'spawn', 'prefab': f'{pre}squash-{ch}', 'at': 'second'}, destroy('second')]) for ch in ENEMY]))
    R.append(rule(pre + 'side', touch(TAG('player'), TAG('enemy'), **{'from': 'side'}), [call('hurt')], group='Enemies'))
    R.append(rule(pre + 'hazard', touch(TAG('player'), TAG('hazard'), phase='stay', every=0.25), [call('hurt')], group='Enemies',
                  note='Spikes, saws and fireballs hurt again while touched (a first-contact touch let a hero who landed back on spikes stand on them)'))
    R.append(rule(pre + 'deadly', touch(TAG('player'), TAG('deadly')), [call('fall')], group='Enemies'))
    R.append(fn(pre + 'hurt', 'hurt', [sv('hurt', 1), sv('hp', 1, 'subtract'), call('hud'), {'type': 'damage', 'target': H, 'amount': 1, 'push': 560},
                                       {'type': 'flash', 'target': H, 'color': '#ff3b47', 'seconds': 0.4}, snd('s-hurt', 85), {'type': 'vibrate', 'ms': 60}],
                cond=C('hurt', '==', 0), also=[C('won', '==', 0)], group='Enemies', note='One heart lost, a push back, a moment safe',
                sub=[sub(C('hp', '<=', 0), [call('lose')], otherwise=[wait(1.2), sv('hurt', 0)])]))
    R.append(fn(pre + 'fall', 'fall', [sv('dead', 1), sv('hurt', 1), sv('hp', 1, 'subtract'), call('hud'), snd('splash', 70), {'type': 'shake', 'strength': 8}],
                cond=C('dead', '==', 0), also=[C('won', '==', 0)], group='Enemies', note='Water, lava or a fall: a heart, and back to the last flag',
                sub=[sub(C('hp', '<=', 0), [call('lose')], otherwise=[wait(0.5), {'type': 'respawn', 'target': H}, {'type': 'flash', 'target': H, 'color': '#ffffff', 'seconds': 0.4},
                                                                       sv('dead', 0), wait(1.0), sv('hurt', 0)])]))
    R.append(fn(pre + 'lose', 'lose', [sv('dead', 1), sv('won', 2), snd('s-lose', 85), wait(0.9)] + openS('fail'), group='Enemies'))
    # springs, crumbling bricks, flags
    R.append(rule(pre + 'spring', touch(TAG('player'), TAG('spring'), **{'from': 'above'}),
                  [{'type': 'push', 'target': 'first', 'vx': 0, 'vy': -1500}, {'type': 'setImage', 'target': 'second', 'asset': 't-sprung'}, snd('bounce', 80),
                   wait(0.25), {'type': 'setImage', 'target': 'second', 'asset': 't-spring'}], group='World'))
    R.append(rule(pre + 'crumble', touch(TAG('player'), TAG('crumble')),
                  [setv('second', 'st', 1), {'type': 'setImage', 'target': 'second', 'asset': 't-crumble2'}, snd('s-crack', 70), wait(0.45),
                   {'type': 'burst', 'target': 'second', 'color': '#b5764a', 'count': 12}, hide('second'), wait(2.5), show('second'),
                   {'type': 'setImage', 'target': 'second', 'asset': 't-crumble'}, effect('second', 'fadeIn', 0.3), setv('second', 'st', 0)],
                  C('st', '==', 0, of='second'), group='World', note='A brick cracks when you land on it, falls 0.45 s later and comes back after 2.5 s'))
    R.append(rule(pre + 'flag', touch(TAG('player'), TAG('checkpoint')),
                  [setv('second', 'on', 1), {'type': 'checkpoint', 'target': 'first'}, snd('chime', 70)], C('on', '==', 0, of='second'), group='World',
                  note='Passing a flag (at any height) saves the place to come back to',
                  sub=[sub(C('n', '==', i, of='second'), [hide(ID(pre + f'cpf{i}')), show(ID(pre + f'cpu{i}')), effect(ID(pre + f'cpu{i}'), 'pop', 0.4),
                                                          burst(ID(pre + f'cpu{i}'), '#7ed957', 18), ftext(ID(pre + f'cpu{i}'), 'CHECKPOINT', '#c8ffb0', 30)])
                       for i in range(len(cells(L['rows'], 'C')))]))
    R.append(rule(pre + 'exit', touch(TAG('player'), TAG('goal')),
                  [sv('won', 1), sv(f'st.{n}', F(f'max(st.{n}, sn)')), sv(f'bc.{n}', F(f'max(bc.{n}, coins)')), sv('unl', F(f'max(unl, {min(n + 1, len(LEVELS))})')),
                   sv('bst', V(f'st.{n}')), setv(ID(pre + 'wstars'), 'f', V('sn')),
                   {'type': 'setBehavior', 'target': H, 'behavior': 'walker', 'setting': 'speed', 'op': 'set', 'amount': 0},
                   {'type': 'feedback', 'event': 'victory', 'target': ID(pre + 'exit')}, burst(ID(pre + 'exit'), '#ffe066', 40), snd('s-win', 90), wait(1.3)] + openS('win'),
                  C('won', '==', 0), group='World', note='The flag: keep the best stars and coins, open the next level, show the result'))
    # buttons
    R.append(rule(pre + 'pause', tapo(TAG('b-pause'), 'KeyP'), [snd('click', 60, channel='ui')] + openS('pause'), C('won', '==', 0), group='Buttons'))
    R.append(rule(pre + 'resume', tapo(TAG(pre + 'b-resume'), 'Enter'), [snd('click', 60, channel='ui'), closeS('pause'), {'type': 'resume'}], group='Buttons'))
    for b in ('restart', 'replay', 'retry'):
        R.append(rule(pre + b, tapo(TAG(pre + 'b-' + b), 'KeyR'), [snd('click', 60, channel='ui'), closeS('pause'), closeS('win'), closeS('fail'), {'type': 'resume'}, {'type': 'restartScene'}], group='Buttons'))
    for b in ('levels', 'wlevels', 'flevels'):
        R.append(rule(pre + b, tapo(TAG(pre + 'b-' + b)), [snd('click', 60, channel='ui'), {'type': 'resume'}, goto('select')], group='Buttons'))
    R.append(rule(pre + 'next', tapo(TAG(pre + 'b-next'), 'Enter'), [snd('click', 60, channel='ui'), {'type': 'resume'}, goto(nxt)], group='Buttons'))
    R.append(rule(pre + 'sound', tapo(TAG(pre + 'b-sound'), 'KeyM'), [sv('snd', 0), {'type': 'setSound', 'on': False}, {'type': 'setText', 'target': ID(pre + 'sound-t'), 'text': 'SOUND: OFF'}],
                  C('snd', '==', 1), group='Buttons',
                  otherwise=[sv('snd', 1), {'type': 'setSound', 'on': True}, {'type': 'setText', 'target': ID(pre + 'sound-t'), 'text': 'SOUND: ON'}, snd('click', 60, channel='ui')]))
    has = {'coin': 'o', 'heart': 'h', 'spring': 'J', 'crumble': 'c', 'hazard': '^wf', 'lock': 'D', 'key': 'k', 'flag': 'C'}
    allc = ''.join(L['rows'])
    def needed(r):
        for tag, chars in has.items():
            if r['id'] in (pre + tag,) and not any(ch in allc for ch in chars) and not (tag == 'hazard' and L.get('boss')):
                return False
        return True
    return [r for r in R if r and needed(r)]


for n, L in enumerate(LEVELS, 1):
    p['scenes'].append(level_scene(n, L))
