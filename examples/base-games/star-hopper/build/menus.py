# ================= title, level select and the ending (run inside build.py)
NL = len(LEVELS)
TOTAL = F(' + '.join(f'st.{n}' for n in range(1, NL + 1)))
fx = dict(fixed=True)


def strip_ground(pre, terrain, cols=22):
    rows = ['.' * cols] * 9 + ['#' * cols] * 3
    return obj(pre + 'ground', 0, 0, cols * 60, 720, {'kind': 'tiles', 'cell': 60, 'rows': rows, 'kinds': {
        '#': {'name': 'Ground', 'color': '#8d6e63', 'tags': ['ground'], 'asset': TERRAIN[terrain]['auto'][0], 'autotile': TERRAIN[terrain]['auto']}}}, locked=True, name='Ground')


def button(pre, id, x, y, w, h, label, pic, tag, size=40, **k):
    return [obj(pre + id, x, y, w, h, img(pic, slice={'left': 26, 'top': 26, 'right': 26, 'bottom': 26}), tags=[tag], name='Button ' + label, **fx, **k),
            T(pre + id + '-t', x + w // 2, y + (h - size) // 2 - 2, label, size, '#ffffff', font=TITLEFONT, outline='#3b2a1a', tags=[tag], **fx, **k)]


# ---------------------------------------------------------------- title
TO = [obj('t-bg', 0, 0, 1280, 600, img(BG['grass'], repeat='x'), name='Hills'),
      strip_ground('t-', 'grass'),
      obj('t-bush', 900, 540 - 54, 120, 54, img(DECOR['bush'][0]), name='Bush'),
      obj('t-hero', 250, 540 - 117, 84, 117, img('h-stand', frames=['h-front'], fps=1), name='Pip',
          behaviors=[{'type': 'animate', 'repeat': 'loop', 'ease': 'smooth', 'keys': [{'t': 0, 'x': 0, 'y': 0, 'angle': 0, 'scale': 1, 'opacity': 1},
                                                                                     {'t': 0.5, 'x': 0, 'y': -60, 'angle': 0, 'scale': 1, 'opacity': 1},
                                                                                     {'t': 1.0, 'x': 0, 'y': 0, 'angle': 0, 'scale': 1, 'opacity': 1},
                                                                                     {'t': 2.2, 'x': 0, 'y': 0, 'angle': 0, 'scale': 1, 'opacity': 1}]}]),
      obj('t-slime', 560, 540 - 41, 62, 41, img(E_SLIME[0], frames=[E_SLIME[1]], fps=4, flip=True), name='Slime',
          behaviors=[{'type': 'patrol', 'axis': 'x', 'distance': 260, 'speed': 70}]),
      obj('t-boss', 1040, 540 - 158, 138, 158, img(E_BOSS[0], frames=[E_BOSS[1]], fps=1), name='King Gloop',
          behaviors=[{'type': 'animate', 'repeat': 'loop', 'ease': 'smooth', 'keys': [{'t': 0, 'x': 0, 'y': 0, 'angle': 0, 'scale': 1, 'opacity': 1},
                                                                                     {'t': 0.6, 'x': 0, 'y': 8, 'angle': -4, 'scale': 1.04, 'opacity': 1},
                                                                                     {'t': 1.2, 'x': 0, 'y': 0, 'angle': 0, 'scale': 1, 'opacity': 1}]}])]
for i, (x, y) in enumerate([(700, 440), (760, 410), (820, 400), (880, 410), (940, 440)]):
    TO.append(obj(f't-coin{i}', x, y, 40, 40, img('i-coin'), name='Coin', behaviors=[{'type': 'wave', 'axis': 'y', 'distance': 8, 'seconds': 1.6}]))
TO += [T('t-name', 640, 40, 'STAR HOPPER', 104, '#ffd23f', font=TITLEFONT, outline='#5a2a00', shadow=True, **fx, anchor='top', enter={'kind': 'from-top'}),
       T('t-sub', 640, 170, 'Hop across three worlds, find every star, beat King Gloop.', 34, '#ffffff', outline='#3b2a1a', **fx, anchor='top')]
TO += button('t-', 'play', 640 - 180, 226, 360, 100, 'PLAY', 'u-green', 'b-play', size=52, anchor='center', enter={'kind': 'pop', 'delay': 0.2})
TO += [obj('t-star', 560, 346, 46, 44, img('i-star'), name='Star', **fx, anchor='center'),
       T('t-stars', 616, 348, '{tst} / ' + str(3 * NL), 38, '#ffffff', 'left', outline='#3b2a1a', **fx, anchor='center')]
TR = [rule('t-start', {'type': 'start'}, [sv('tst', TOTAL)], group='Title',
           sub=[sub(C('snd', '==', 0), [{'type': 'setSound', 'on': False}])]),
      rule('t-go', tapo(TAG('b-play'), 'Enter'), [snd('click', 60, channel='ui'), goto('select')], group='Title')]
p['scenes'].insert(0, {'id': 'title', 'name': 'Title', 'width': 1280, 'height': 720, 'background': '#d0f4f7', 'music': MUSIC['title'], 'gravity': 0,
                       'objects': TO, 'prefabs': [], 'rules': TR})

# ---------------------------------------------------------------- level select: one row per world, a level opens when the one before it is won
SO = [obj('s-bg', 0, 0, 1280, 720, img(BG['grass'], repeat='x'), name='Hills'),
      obj('s-shade', 0, 0, 1280, 720, rect('#0d2236'), opacity=0.35, name='Shade'),
      T('s-title', 640, 18, 'CHOOSE A LEVEL', 50, '#ffd23f', font=TITLEFONT, outline='#3b2a1a', shadow=True, **fx, anchor='top'),
      obj('s-star', 1062, 22, 44, 42, img('i-star'), name='Star', **fx, anchor='top-right'),
      T('s-total', 1114, 22, '{tst} / ' + str(3 * NL), 36, '#ffffff', 'left', outline='#3b2a1a', **fx, anchor='top-right')]
SO += button('s-', 'back', 20, 14, 170, 70, 'BACK', 'u-blue', 'b-back', size=32, anchor='top-left')
SR = [rule('s-start', {'type': 'start'}, [sv('tst', TOTAL)] + [setv(ID(f's-st{n}'), 'f', V(f'st.{n}')) for n in range(1, NL + 1)], group='Levels',
           note='Stars on each card; a lock on every level not yet opened',
           sub=[sub(C('unl', '>=', n), [hide(ID(f's-lk{n}')), hide(ID(f's-lki{n}'))]) for n in range(1, NL + 1)]),
      rule('s-back', tapo(TAG('b-back'), 'Escape'), [snd('click', 60, channel='ui'), goto('title')], group='Levels')]
for w in (1, 2, 3):
    y0 = 104 + (w - 1) * 204
    SO.append(T(f's-w{w}', 150, y0, f'WORLD {w}   {WORLDS[w]["name"].upper()}', 32, '#ffffff', 'left', outline='#3b2a1a', **fx, anchor='center'))
    for i in range(4):
        n = (w - 1) * 4 + i + 1
        if n > NL: continue
        x = 150 + i * 250; y = y0 + 40; L = LEVELS[n - 1]
        pic = 'u-red' if L.get('boss') else 'u-blue'
        SO.append(obj(f's-card{n}', x, y, 230, 150, img(pic, slice={'left': 26, 'top': 26, 'right': 26, 'bottom': 26}), tags=[f'lvl{n}'], name=f'Level {n}', **fx, anchor='center'))
        SO.append(T(f's-num{n}', x + 115, y + 14, f'{w}-{i + 1}', 40, '#ffffff', font=TITLEFONT, outline='#1d3557', tags=[f'lvl{n}'], **fx, anchor='center'))
        SO.append(T(f's-nm{n}', x + 115, y + 60, L['name'], 27, '#ffffff', outline='#1d3557', tags=[f'lvl{n}'], **fx, anchor='center'))
        SO.append(obj(f's-st{n}', x + 52, y + 100, 126, 38, img('u-stars0', frames=['u-stars1', 'u-stars2', 'u-stars3'], frameBy='f'), values={'f': 0}, tags=[f'lvl{n}'], **fx, anchor='center'))
        SO.append(obj(f's-lk{n}', x, y, 230, 150, img('u-crate', slice={'left': 24, 'top': 24, 'right': 24, 'bottom': 24}), tags=[f'lvl{n}'], name=f'Level {n} locked', **fx, anchor='center'))
        SO.append(obj(f's-lki{n}', x + 85, y + 45, 60, 60, img('u-lock'), tags=[f'lvl{n}'], name='Lock', **fx, anchor='center'))
        SR.append(rule(f's-go{n}', tapo(TAG(f'lvl{n}')), [snd('click', 60, channel='ui'), goto(f'l{n}')], C('unl', '>=', n), group='Levels',
                       otherwise=[snd('tick', 60, channel='ui'), ftext('first', 'Win the level before it first', '#ffffff', 26)]))
p['scenes'].insert(1, {'id': 'select', 'name': 'Levels', 'width': 1280, 'height': 720, 'background': '#d0f4f7', 'music': MUSIC['title'], 'gravity': 0,
                       'objects': SO, 'prefabs': [], 'rules': SR})

# ---------------------------------------------------------------- the ending
EO = [obj('e-bg', 0, 0, 1280, 600, img(BG['snow'], repeat='x'), name='Hills'),
      strip_ground('e-', 'snow'),
      obj('e-hero', 760, 540 - 117, 84, 117, img('h-jump', frames=['h-front'], fps=2), name='Pip',
          behaviors=[{'type': 'animate', 'repeat': 'loop', 'ease': 'smooth', 'keys': [{'t': 0, 'x': 0, 'y': 0, 'angle': 0, 'scale': 1, 'opacity': 1},
                                                                                     {'t': 0.4, 'x': 0, 'y': -36, 'angle': 0, 'scale': 1, 'opacity': 1},
                                                                                     {'t': 0.8, 'x': 0, 'y': 0, 'angle': 0, 'scale': 1, 'opacity': 1}]}]),
      obj('e-boss', 900, 540 - 60, 138, 60, img(E_BOSS[2]), name='King Gloop (beaten)', opacity=0.9),
      obj('e-fx', 0, -40, 1280, 40, rect('#ffffff'), opacity=0, name='Confetti', behaviors=[{'type': 'particles', 'preset': 'confetti', 'color': '#ffd23f', 'rate': 30, 'size': 10, 'speed': 1}]),
      T('e-head', 640, 40, 'YOU DID IT!', 96, '#ffd23f', font=TITLEFONT, outline='#5a2a00', shadow=True, **fx, anchor='top', enter={'kind': 'pop'}),
      T('e-sub', 640, 160, 'King Gloop is beaten and the stars shine again.', 32, '#ffffff', outline='#3b2a1a', **fx, anchor='top'),
      obj('e-star', 560, 214, 46, 44, img('i-star'), name='Star', **fx, anchor='top'),
      T('e-stars', 616, 216, '{tst} / ' + str(3 * NL) + ' stars', 38, '#ffffff', 'left', outline='#3b2a1a', **fx, anchor='top')]
EO += button('e-', 'levels', 640 - 380, 268, 340, 90, 'LEVELS', 'u-blue', 'b-elevels', size=40, anchor='center')
EO += button('e-', 'title', 640 + 40, 268, 340, 90, 'TITLE', 'u-green', 'b-etitle', size=40, anchor='center')
ER = [rule('e-start', {'type': 'start'}, [sv('tst', TOTAL), snd('s-win', 90)], group='End'),
      rule('e-levels', tapo(TAG('b-elevels')), [snd('click', 60, channel='ui'), goto('select')], group='End'),
      rule('e-title', tapo(TAG('b-etitle'), 'Enter'), [snd('click', 60, channel='ui'), goto('title')], group='End')]
p['scenes'].append({'id': 'end', 'name': 'The end', 'width': 1280, 'height': 720, 'background': '#d0f4f7', 'music': MUSIC['title'], 'gravity': 2400,
                    'objects': EO, 'prefabs': [], 'rules': ER})
