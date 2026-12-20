"""The title and the map select."""
from lib import *
from data import *
from art import op, bright
import pictures as P

NM = len(MAPS)
DIFF = {1: 'EASY', 2: 'MEDIUM', 3: 'HARD'}


def title_scene():
    mapid, extra = P.MAPPIC[1]
    o = [obj('t-bg', 0, MY - extra * CELL, W, (ROWS + 2 * extra) * CELL, img(mapid), name='Map'),
         obj('t-shade', 0, -200, W, 1680, rect('#120c10'), opacity=0.45, fixed=True, anchor='center'),
         obj('t-board', 60, 150, 600, 300, sl('panel', 24), fixed=True, anchor='top'),
         T('t-name1', 360, 200, 'SHRINE', 64, '#ffd45e', fixed=True, anchor='top', shadow=True),
         T('t-name2', 360, 290, 'GUARD', 64, '#ff9a4a', fixed=True, anchor='top', shadow=True),
         T('t-sub', 360, 384, 'Hold the road. Guard the shrine.', 26, '#fff3dc', fixed=True, anchor='top', font=FR)]
    # the four defenders at their best, and the foes coming
    for i, k in enumerate(TOWERS):
        o.append(obj(f't-tw{k}', 48 + i * 160, 560, 96, 132, img(P.TOWERPIC[(k, 3 if i % 2 else 2)]), fixed=True, anchor='center',
                     enter={'kind': 'pop', 'delay': 0.15 * i}))
        o.append(T(f't-twn{k}', 96 + i * 160, 706, TOWERS[k]['name'], 24, '#fff3dc', fixed=True, anchor='center'))
    for i, key in enumerate(['slime', 'racoon', 'spider', 'mollusc', 'spirit', 'bat']):
        f = P.FOEFACES[(key, False)]['down']
        sz = 54 if key != 'spider' else 36
        o.append(obj(f't-foe{i}', 70 + i * 100, 790 + (54 - sz) // 2, sz, sz, img(f[0], frames=f[1:], fps=6), fixed=True, anchor='center'))
    o += [obj('t-play', 190, 980, 340, 120, sl('btn', 12), tags=['b-play'], fixed=True, anchor='bottom', enter={'kind': 'pop', 'delay': 0.3}),
          T('t-play-t', 360, 1024, 'PLAY', 40, '#fff3dc', fixed=True, anchor='bottom', enter={'kind': 'pop', 'delay': 0.3}),
          obj('t-starbg', 220, 1118, 280, 68, sl('bar', 20), fixed=True, anchor='bottom'),
          obj('t-star', 252, 1132, 40, 40, img('star'), fixed=True, anchor='bottom'),
          T('t-stars', 304, 1140, '{total} / ' + str(3 * NM), 24, '#ffd45e', 'left', fixed=True, anchor='bottom')]
    r = [rule('t-start', {'type': 'start'}, [sv('total', F(' + '.join(f'st.{m}' for m in MAPS)))], group='Title'),
         rule('t-go', tapO(TAG('b-play'), 'Enter'), [snd('s-click', 60, channel='ui'), goto('maps')], group='Title')]
    return {'id': 'title', 'name': 'Title', 'width': W, 'height': H, 'background': '#1d2b1a', 'music': 'm-title', 'gravity': 0, 'weather': 'leaves',
            'objects': o, 'prefabs': [], 'rules': r}


def maps_scene():
    mapid, extra = P.MAPPIC[1]
    o = [obj('s-bg', 0, MY - extra * CELL, W, (ROWS + 2 * extra) * CELL, img(mapid), name='Map'),
         obj('s-shade', 0, -200, W, 1680, rect('#120c10'), opacity=0.6, fixed=True, anchor='center'),
         T('s-title', 360, 40, 'CHOOSE A MAP', 32, '#ffd45e', fixed=True, anchor='top'),
         obj('s-star', 262, 92, 36, 36, img('star'), fixed=True, anchor='top'),
         T('s-total', 308, 100, '{total} / ' + str(3 * NM), 24, '#fff3dc', 'left', fixed=True, anchor='top')]
    r = [rule('s-start', {'type': 'start'}, [sv('total', F(' + '.join(f'st.{m}' for m in MAPS)))] + [setv(ID(f'ms{m}'), 'f', V(f'st.{m}')) for m in MAPS], group='Maps',
              sub=[sub(C('unl', '>=', m), [hide(ID(f'mlk{m}')), hide(ID(f'mlki{m}')), hide(ID(f'mlkt{m}'))]) for m in MAPS]),
         rule('s-pick', tapO(TAG('mapb')), [snd('s-click', 60, channel='ui'), sv('map', VAL('m'))], C('m', '<=', V('unl'), of='first'), group='Maps',
              sub=[sub(C('map', '==', m), [goto(f'play{m}')]) for m in MAPS]),
         rule('s-locked', tapO(TAG('mapb')), [snd('s-no', 50, channel='ui'), floatT('first', 'WIN THE MAP BEFORE', '#ffb0a0', 24)], C('m', '>', V('unl'), of='first'), group='Maps'),
         rule('s-back', tapO(TAG('b-back'), 'Escape'), [snd('s-click', 50, channel='ui'), goto('title')], group='Maps')]
    for m, M in MAPS.items():
        y = 160 + (m - 1) * 300
        nw = len(M['waves'])
        o += [obj(f'mb{m}', 30, y, 660, 276, sl('panel', 24), tags=['mapb'], values={'m': m}, fixed=True, anchor='top'),
              obj(f'mth{m}', 52, y + 22, 165, 231, img(f'mapthumb{m}'), values={'m': m}, fixed=True, anchor='top'),
              T(f'mn{m}', 240, y + 34, M['name'].upper(), 26, '#ffe9a8', 'left', values={'m': m}, fixed=True, anchor='top'),
              T(f'md{m}', 240, y + 82, f'{DIFF[m]} - {nw} waves', 24, '#fff3dc', 'left', values={'m': m}, fixed=True, anchor='top', font=FR, outline='#3a2418'),
              T(f'mi{m}', 240, y + 116, 'New: ' + {1: 'slimes, racoons, spiders', 2: 'shellbacks, bats, two roads', 3: 'spirits that heal, two long roads'}[m], 22,
                '#e8d8b0', 'left', values={'m': m}, fixed=True, anchor='top', font=FR, outline='#3a2418'),
              obj(f'mbf{m}', 240, y + 150, 64, 64, img('face-' + {1: 'kslime', 2: 'samurai', 3: 'cyclop'}[m]), values={'m': m}, fixed=True, anchor='top'),
              obj(f'ms{m}', 330, y + 162, 162, 54, img(P.STRIP[0], frames=P.STRIP[1:], frameBy='f'), values={'f': 0}, fixed=True, anchor='top'),
              obj(f'mlk{m}', 30, y, 660, 276, sl('panel-dark', 16), values={'m': m}, fixed=True, anchor='top', opacity=0.92, name=f'Map {m} locked'),
              obj(f'mlki{m}', 324, y + 70, 72, 72, img('lock'), values={'m': m}, fixed=True, anchor='top'),
              T(f'mlkt{m}', 360, y + 170, 'LOCKED', 26, '#c8b8a0', values={'m': m}, fixed=True, anchor='top')]
    o += [obj('s-back', 250, 1120, 220, 90, sl('btn', 12), tags=['b-back'], fixed=True, anchor='bottom'),
          T('s-back-t', 360, 1150, 'BACK', 26, '#fff3dc', fixed=True, anchor='bottom')]
    return {'id': 'maps', 'name': 'Maps', 'width': W, 'height': H, 'background': '#1d2b1a', 'music': 'm-title', 'gravity': 0,
            'objects': o, 'prefabs': [], 'rules': r}
