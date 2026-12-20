# ================= title, room select and the end (run inside build.py)
# ---- the title: a temple room behind the name
TITLE_MAP = ['#########', '#.......#', '#.##.##.#', '#.#...#.#', '#...E...#', '#.#...#.#', '#.##.##.#', '#.......#', '#########']
def title_picture():
    rows = ['_' * 9] * 4 + TITLE_MAP + ['_' * 9] * 3
    T0 = [VOID] + [CH[c] if c in CH else FLOOR for r in rows for c in r]
    import model as M
    old = M.ROWS; M.ROWS = len(rows)
    import art as AR
    AR.ROWS = len(rows)
    im = room_picture(T0, 1)
    AR.ROWS = old; M.ROWS = old
    for (x, y) in ((3, 9), (5, 11), (6, 6)): im.alpha_composite(ROCK, (x * 16, y * 16))
    return im
add('title-bg', title_picture(), up=5)
TO = [obj('t-bg', 0, 0, 720, 1280, img('title-bg'), name='Title room'),
      obj('t-shade', 0, 0, 720, 300, {'kind': 'rect', 'color': '#120c10'}, opacity=0.6, fixed=True, anchor='top'),
      T('t-name1', 360, 90, 'STONE', 64, '#ffd45e', fixed=True, anchor='top', shadow=True),
      T('t-name2', 360, 170, 'TEMPLE', 64, '#ff9a4a', fixed=True, anchor='top', shadow=True),
      obj('t-hero', 240, 640, 80, 80, img(HERO['right'][0], frames=HERO['right'][1:], fps=5), name='Ninja'),
      T('t-sub', 360, 256, "A young ninja's trials", 32, '#fff3dc', fixed=True, anchor='top', font='Fredoka'),
      obj('t-play', 190, 980, 340, 110, sl('panel', 24), tags=['b-play'], fixed=True, anchor='bottom', enter={'kind': 'pop', 'delay': 0.2}),
      T('t-play-t', 360, 1018, 'PLAY', 36, '#fff3dc', tags=['b-play'], fixed=True, anchor='bottom', enter={'kind': 'pop', 'delay': 0.2}),
      T('t-stars', 360, 1128, '{total} / ' + str(3 * NL), 24, '#ffd45e', fixed=True, anchor='bottom'),
      obj('t-star', 230, 1118, 44, 44, img('star'), fixed=True, anchor='bottom')]
TR = [rule('t-start', {'type': 'start'}, [sv('total', F('+'.join(f'st.{n}' for n in range(1, NL + 1))))], group='Title'),
      rule('t-go', {'type': 'tapObject', 'target': TAG('b-play'), 'key': 'Enter'}, [snd('s-click', 60, channel='ui'), goto('select')], group='Title')]
p['scenes'].insert(0, {'id': 'title', 'name': 'Title', 'width': 720, 'height': 1280, 'background': '#1a1416', 'music': 'm-title', 'gravity': 0, 'weather': 'leaves',
                       'objects': TO, 'prefabs': [], 'rules': TR})
# ---- the room select: six rooms a row, one row per world; a room opens when the one before it is cleared
add('title-dark', bright(title_picture(), 0.32), up=5)
SO_ = [obj('s-bg', 0, 0, 720, 1280, img('title-dark'), name='Back'),
       T('s-title', 360, 40, 'CHOOSE A ROOM', 30, '#ffd45e', fixed=True, anchor='top'),
       obj('s-star', 262, 92, 36, 36, img('star'), fixed=True, anchor='top'),
       T('s-total', 306, 98, '{total} / ' + str(3 * NL), 24, '#fff3dc', 'left', fixed=True, anchor='top')]
SR = [rule('s-start', {'type': 'start'}, [sv('total', F('+'.join(f'st.{n}' for n in range(1, NL + 1))))]
           + [setv(ID(f'ls{n}'), 'f', V(f'st.{n}')) for n in range(1, NL + 1)], group='Rooms',
           sub=[sub(C('unl', '>=', n), [hide(ID(f'lk{n}')), hide(ID(f'lki{n}'))]) for n in range(1, NL + 1)]),
      rule('s-pick', {'type': 'tapObject', 'target': TAG('lvb')}, [snd('s-click', 60, channel='ui'), sv('lv', {'value': 'n', 'of': 'first'}), goto('play')],
           C('n', '<=', V('unl'), of='first'), group='Rooms', otherwise=[snd('s-no', 50, channel='ui'), {'type': 'floatText', 'target': 'first', 'text': 'LOCKED', 'color': '#ffb0a0', 'size': 22}]),
      rule('s-back', {'type': 'tapObject', 'target': TAG('b-back'), 'key': 'Escape'}, [snd('s-click', 50, channel='ui'), goto('title')], group='Rooms')]
add('lock-icon', tile('TilesetDungeon.png', 0, 0), up=3)
NW = (NL + WPER - 1) // WPER
for w in range(1, NW + 1):
    y0 = 150 + (w - 1) * 236
    SO_.append(T(f's-w{w}', 30, y0 - 4, f'{w}  {WORLDS[w]["name"].upper()}', 23, '#e8dcc8', 'left', fixed=True))
    for i in range(WPER):
        n = (w - 1) * WPER + i + 1
        if n > NL: break
        x = 18 + i * 116; y = y0 + 36
        SO_.append(obj(f'lb{n}', x, y, 104, 120, sl('panel', 24), tags=['lvb'], values={'n': n}, fixed=True))
        SO_.append(T(f'lt{n}', x + 52, y + 24, str(n), 32, '#fff3dc', tags=['lvb'], values={'n': n}, fixed=True))
        SO_.append(obj(f'ls{n}', x + 16, y + 78, 72, 24, img(STRIP[0], frames=STRIP[1:], frameBy='f'), values={'f': 0}, fixed=True))
        SO_.append(obj(f'lk{n}', x, y, 104, 120, sl('panel-dark', 16), tags=['lvb'], values={'n': n}, fixed=True, name=f'Room {n} locked'))
        SO_.append(obj(f'lki{n}', x + 28, y + 36, 48, 48, img('lock-icon'), tags=['lvb', f'lock{n}'], values={'n': n}, fixed=True))
SO_ += [obj('s-back', 250, 1128, 220, 84, sl('panel', 24), tags=['b-back'], fixed=True, anchor='bottom'),
        T('s-back-t', 360, 1158, 'BACK', 24, '#fff3dc', tags=['b-back'], fixed=True, anchor='bottom')]
for o in SO_:
    if o.get('fixed') and 'anchor' not in o and o['id'] != 's-bg': o['anchor'] = 'top'   # the grid stays together on a tall phone
p['scenes'].insert(1, {'id': 'select', 'name': 'Rooms', 'width': 720, 'height': 1280, 'background': '#1a1416', 'music': 'm-title', 'gravity': 0,
                       'objects': SO_, 'prefabs': [], 'rules': SR})
# ---- the end: after the last room
EO = [obj('e-bg', 0, 0, 720, 1280, img('title-bg'), name='Room'),
      obj('e-shade', 0, 0, 720, 1280, {'kind': 'rect', 'color': '#120c10'}, opacity=0.55, fixed=True),
      T('e-1', 360, 220, 'THE TEMPLE', 44, '#ffd45e', fixed=True, anchor='center', shadow=True),
      T('e-2', 360, 290, 'IS YOURS!', 44, '#ff9a4a', fixed=True, anchor='center', shadow=True),
      obj('e-hero', 300, 520, 120, 120, img('nj-cheer'), fixed=True, anchor='center'),
      T('e-3', 360, 716, 'Every trial passed', 32, '#fff3dc', fixed=True, anchor='center', font='Fredoka'),
      obj('e-star', 238, 776, 44, 44, img('star'), fixed=True, anchor='center'),
      T('e-4', 290, 786, '{total} / ' + str(3 * NL), 24, '#ffd45e', 'left', fixed=True, anchor='center'),
      T('e-5', 360, 846, 'Three stars: the fewest moves', 26, '#e8dcc8', fixed=True, anchor='center', font='Fredoka', outline=None),
      obj('e-btn', 230, 960, 260, 96, sl('panel', 24), tags=['b-end'], fixed=True, anchor='center'),
      T('e-btn-t', 360, 994, 'ROOMS', 26, '#fff3dc', tags=['b-end'], fixed=True, anchor='center')]
ER = [rule('e-start', {'type': 'start'}, [sv('total', F('+'.join(f'st.{n}' for n in range(1, NL + 1)))), snd('j-end', 80), {'type': 'effect', 'target': ID('e-hero'), 'kind': 'pop', 'seconds': 0.5}], group='End'),
      rule('e-go', {'type': 'tapObject', 'target': TAG('b-end'), 'key': 'Enter'}, [snd('s-click', 50, channel='ui'), goto('select')], group='End')]
p['scenes'].append({'id': 'end', 'name': 'The end', 'width': 720, 'height': 1280, 'background': '#1a1416', 'music': 'm-title', 'gravity': 0, 'weather': 'leaves',
                    'objects': EO, 'prefabs': [], 'rules': ER})
