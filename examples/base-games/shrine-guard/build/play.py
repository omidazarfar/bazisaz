"""The play scene of one map: the map, its spots, the shrine, the top bar, the next-wave bar, the build and upgrade
panels, pause / win / lose screens, every foe and defender prefab, and the rules of waves, defenders and foes.
play_scene(m) returns the scene and the lists it needs (lists are the game's, so each map has its own names)."""
import math
from lib import *
from data import *
from maps import spot_centre, path_length
import pictures as P

PANEL_DY = PANEL_TOP - PANEL_Y
TICK = 0.05                           # the wave clock's step (seconds of game time at 1x)
TOWER_W, TOWER_H = 96, 132            # a defender's picture (32 x 44 pack pixels x 3)
LEVEL_KEYS = [(k, l) for k in TOWERS for l in (1, 2, 3)]


def cost(k, l): return TOWERS[k]['cost'][l - 1]


def foe_codes(M):
    """Every (kind, elite, path) the map's waves use, numbered from 1 (the code the wave lists keep)."""
    codes = []
    for wv in M['waves']:
        for kind, n, gap, path, delay in wv:
            k, e = kind_of(kind)
            path = 'F' if FOES[k].get('fly') else path
            if (k, e, path) not in codes: codes.append((k, e, path))
    return codes


def wave_news(m):
    seen, elite, out = set(), False, []
    for mm in sorted(MAPS):
        for wv in MAPS[mm]['waves']:
            line = ''
            for kind, *_ in wv:
                k, e = kind_of(kind)
                if k not in seen and not line: line = NEWS[k]
                seen.add(k)
                if e and not elite and not line: line = ELITE_NEWS
                elite = elite or e
            if mm == m: out.append(line)
    return out


def wave_lists(m, M, codes):
    ST, SK, WI, WE, PK, PN = [], [], [], [], [], []
    kinds = list(FOES)
    for wv in M['waves']:
        ev = []
        for kind, n, gap, path, delay in wv:
            k, e = kind_of(kind); path = 'F' if FOES[k].get('fly') else path
            for i in range(n): ev.append((round(delay + i * gap, 2), codes.index((k, e, path)) + 1))
        ev.sort()
        WI.append(len(ST) + 1)
        for t, c in ev: ST.append(t); SK.append(c)
        WE.append(len(ST))
        # the preview: up to three kinds, the biggest groups first (a boss always first)
        tot = {}
        for kind, n, *_ in wv:
            k, e = kind_of(kind); tot[k] = tot.get(k, 0) + n
        top = sorted(tot.items(), key=lambda kv: (-('boss' in FOES[kv[0]]), -kv[1]))[:3]
        for i in range(3):
            if i < len(top): PK.append(kinds.index(top[i][0]) + 1); PN.append(top[i][1])
            else: PK.append(0); PN.append(0)
    news = wave_news(m)
    return {f'ST{m}': ST, f'SK{m}': SK, f'WI{m}': WI, f'WE{m}': WE, f'PK{m}': PK, f'PN{m}': PN,
            f'NEWS{m}': news, f'HASNEWS{m}': [1 if n else 0 for n in news]}


def play_scene(m):
    M = MAPS[m]; nw = len(M['waves']); pre = f'm{m}'
    codes = foe_codes(M)
    lists = wave_lists(m, M, codes)
    objs, prefabs, rules = [], [], []
    mapid, extra = P.MAPPIC[m]

    # ------------------------------------------------------------ the map, the road markers, the shrine, the spots
    objs.append(obj(f'{pre}-map', 0, MY - extra * CELL, W, (ROWS + 2 * extra) * CELL, img(mapid), name='Map', locked=True))
    route = {}                    # path name -> route tag
    starts = {}                   # path name -> id of its first marker
    for P_, pts in M['paths'].items():
        tag = f'r{m}{P_}'; route[P_] = tag
        for i, (x, y) in enumerate(pts):
            mid = f'{pre}-{P_}{i:02d}'
            objs.append(obj(mid, px(x) - 6, py(y) - 6, 12, 12, rect('#ffffff'), name=f'{P_}{i:02d}', tags=[tag, 'mk'] if P_ != 'F' else [tag],
                            values={'k': i}, opacity=0))
            if i == 0: starts[P_] = mid
        if P_ == 'A' and m == 1:
            # copies for children that start mid-road (a route always starts at its first marker): group r1As{j}
            for j in range(1, len(pts)):
                for i, (x, y) in enumerate(pts[j:], j):
                    objs.append(obj(f'{pre}-{P_}s{j}-{i:02d}', px(x) - 6, py(y) - 6, 12, 12, rect('#ffffff'), name=f's{j}-{i:02d}', tags=[f'{tag}s{j}'], opacity=0))
    ends = sorted({M['paths'][p][-1] for p in M['paths']})
    ex, ey = ends[0]
    # one marker at the shrine alone: flyers made anywhere (the boss's bats) go straight there
    objs.append(obj(f'{pre}-X00', px(ex) - 6, py(ey) - 6, 12, 12, rect('#ffffff'), name='X00', tags=[f'r{m}X'], opacity=0))
    objs.append(obj(f'{pre}-shrine', px(ex) - 96, py(ey) - 108, 192, 120, img('shrine'), name='Shrine', tags=['shrine', 'exit'], z=4, stands=True, hitboxInset=40))
    for i, s in enumerate(M['spots'], 1):
        objs.append(obj(f'{pre}-sp{i}', px(s[0]), py(s[1]), 96, 96, img('pad'), name=f'Spot {i}', tags=['spot'], values={'n': i, 'k': 0, 'l': 0, 's': 0}, z=1))
    objs.append(obj(f'{pre}-selring', 0, 0, 96, 96, img('pad-sel'), name='Selected spot', visible=False, z=2))
    objs.append(obj(f'{pre}-rview', 0, 0, 100, 100, ell('#ffffff', outline='#ffffff'), name='Range', opacity=0.16, visible=False, z=3))
    # a hint on the first map before the first wave
    if m == 1:
        cx, cy = spot_centre(M['spots'][2])
        objs.append(obj(f'{pre}-hintarrow', cx - 24, cy - 120, 48, 48, img('upg'), name='Hint arrow', tags=['hint'], z=9,
                        behaviors=[{'type': 'wave', 'axis': 'y', 'distance': 10, 'seconds': 0.8}], rotation=180))
        objs.append(T(f'{pre}-hinttext', cx, cy - 170, 'TAP A PAD TO BUILD', 22, '#fff3c4', tags=['hint'], z=9))
    # the wave banner
    objs.append(T(f'{pre}-banner', 360, 520, 'WAVE {wave}', 56, '#ffe9a8', name='Banner', visible=False, fixed=True, anchor='center', z=20, shadow=True))
    objs.append(obj(f'{pre}-newsbg', 20, 588, 680, 64, sl('bar', 20), name='News strip', visible=False, fixed=True, anchor='center', z=19, opacity=0.9))
    objs.append(T(f'{pre}-banner2', 360, 604, '{news}', 26, '#fff3c4', name='News line', visible=False, fixed=True, anchor='center', z=20, font=FR, outline='#1a1012'))
    objs.append(T(f'{pre}-bossban', 360, 520, 'BOSS!', 72, '#ff6a5a', name='Boss banner', visible=False, fixed=True, anchor='center', z=20, shadow=True))

    # ------------------------------------------------------------ the top bar
    hud = [obj(f'{pre}-top', 0, 0, W, 124, sl('bar', 24), name='Top bar'),
           obj(f'{pre}-heart', 18, 34, 56, 48, img('heart')),
           T(f'{pre}-lives', 82, 42, '{lives}', 30, '#ffffff', 'left'),
           obj(f'{pre}-coin', 176, 32, 50, 50, img('coin')),
           T(f'{pre}-coins', 226, 42, '{coins}', 30, '#ffe066', 'left'),
           T(f'{pre}-wave', 446, 28, 'WAVE', 20, '#e8d8b0'),
           T(f'{pre}-wave2', 446, 58, '{wave}/' + str(nw), 28, '#ffffff'),
           obj(f'{pre}-spd', 540, 20, 82, 84, sl('btn', 12), tags=['b-spd']),
           T(f'{pre}-spdt', 581, 50, '{spd}x', 24, '#fff3dc', tags=[]),
           obj(f'{pre}-pause', 628, 20, 82, 84, sl('btn', 12), tags=['b-pause']),
           T(f'{pre}-pauset', 669, 50, 'II', 26, '#fff3dc', tags=[])]
    for o in hud: o['fixed'] = True; o['anchor'] = 'top'; o['z'] = 30
    objs += hud
    # ------------------------------------------------------------ the next-wave bar and the call button
    by = 1144
    bot = [obj(f'{pre}-bot', 0, by, W, 136, sl('bar', 24), name='Bottom bar'),
           T(f'{pre}-next', 30, by + 18, 'NEXT', 20, '#e8d8b0', 'left', tags=['pv']),
           T(f'{pre}-lastw', 30, by + 62, 'LAST WAVE', 22, '#ffd0a0', 'left', visible=False)]
    faces = ['face-' + k for k in FOES]
    for i in range(3):
        x = 24 + i * 128
        bot.append(obj(f'{pre}-pv{i + 1}', x, by + 44, 60, 60, img(faces[0], frames=faces[1:], frameBy='f'), name=f'Preview {i + 1}',
                       values={'f': 0}, tags=['pv']))
        bot.append(T(f'{pre}-pvn{i + 1}', x + 64, by + 66, 'x{pn' + str(i + 1) + '}', 24, '#ffffff', 'left', tags=['pv']))
    bot += [obj(f'{pre}-call', 424, by + 14, 282, 108, sl('btn', 12), tags=['b-call'], name='Call button'),
            obj(f'{pre}-calloff', 424, by + 14, 282, 108, sl('btn-off', 12), tags=['cl-busy'], name='Call button (busy)', visible=False),
            T(f'{pre}-cl-start', 565, by + 52, 'START', 30, '#fff3dc', tags=['cl-start']),
            T(f'{pre}-cl-call', 565, by + 34, 'CALL NOW', 22, '#fff3dc', tags=['cl-call'], visible=False),
            T(f'{pre}-cl-bonus', 565, by + 68, '+{bonus}', 22, '#ffe066', tags=['cl-call'], visible=False),
            T(f'{pre}-cl-in', 565, by + 96, 'in {cds} s', 18, '#e8d8b0', tags=['cl-call'], visible=False),
            T(f'{pre}-cl-busy', 565, by + 56, 'INCOMING', 22, '#c8b8a0', tags=['cl-busy'], visible=False)]
    for o in bot: o['fixed'] = True; o['anchor'] = 'bottom'; o['z'] = 30
    objs += bot

    # ------------------------------------------------------------ the build panel and the upgrade panel (world objects: they sit over the map)
    def pan(o, screen):
        o['screen'] = screen; o['tags'] = o['tags'] + ['pan']; o['z'] = 40; return o
    y0 = PANEL_Y
    bp = [obj(f'{pre}-bbg', 0, y0, W, PANEL_H, sl('bar', 24), tags=['panbg'], name='Build panel'),
          T(f'{pre}-binfo', 28, y0 + 22, '{pinfo}', 23, '#fff3dc', 'left', font=FR, outline='#3a2418'),
          obj(f'{pre}-bx', 636, y0 + 14, 64, 64, sl('btn', 12), tags=['b-close']), T(f'{pre}-bxt', 668, y0 + 32, 'X', 24, '#fff3dc', tags=[]),
          obj(f'{pre}-pickhi', 0, 0, 172, 182, sl('btn-hi', 12), name='Picked card', visible=False)]
    for i, (k, T_) in enumerate(TOWERS.items()):
        x = 12 + i * 176; y = y0 + 84
        bp += [obj(f'{pre}-card{k}', x + 6, y + 6, 160, 170, sl('btn', 12), tags=['card'], values={'k': k}),
               obj(f'{pre}-cardi{k}', x + 38, y + 6, 96, 96, img(f'icon{k}'), values={'k': k}),
               T(f'{pre}-cardn{k}', x + 86, y + 108, T_['name'], 20, '#fff3dc', values={'k': k}),
               obj(f'{pre}-cardc{k}', x + 34, y + 134, 28, 28, img('coin')),
               T(f'{pre}-cardp{k}', x + 66, y + 138, str(cost(k, 1)), 24, '#ffe066', 'left', values={'k': k}),
               obj(f'{pre}-veil{k}', x + 6, y + 6, 160, 170, sl('panel-dark', 16), tags=['veil', f'veil{k}'], opacity=0.7)]
    up = [obj(f'{pre}-ubg', 0, y0, W, PANEL_H, sl('bar', 24), tags=['panbg'], name='Upgrade panel'),
          obj(f'{pre}-uicon', 22, y0 + 26, 96, 132, img(P.TOWERPIC[(1, 1)], frames=[P.TOWERPIC[kl] for kl in LEVEL_KEYS[1:]], frameBy='f'), values={'f': 0}),
          T(f'{pre}-uname', 140, y0 + 24, '{tname}', 26, '#ffe9a8', 'left'),
          obj(f'{pre}-ustars', 400, y0 + 18, 108, 36, img(P.STRIP[1], frames=P.STRIP[2:], frameBy='f'), values={'f': 0}),
          T(f'{pre}-uinfo', 140, y0 + 66, '{tinfo}', 23, '#fff3dc', 'left', font=FR, outline='#3a2418'),
          T(f'{pre}-unext', 140, y0 + 128, '{tnext}', 23, '#c8f0a0', 'left', font=FR, outline='#3a2418'),
          obj(f'{pre}-bx2', 636, y0 + 14, 64, 64, sl('btn', 12), tags=['b-close']), T(f'{pre}-bxt2', 668, y0 + 32, 'X', 24, '#fff3dc', tags=[]),
          obj(f'{pre}-ub', 140, y0 + 160, 300, 96, sl('btn', 12), tags=['b-upg', 'u-can']),
          T(f'{pre}-ubt', 290, y0 + 180, 'UPGRADE', 22, '#fff3dc', tags=['u-can']),
          obj(f'{pre}-ubc', 236, y0 + 218, 28, 28, img('coin'), tags=['u-can']),
          T(f'{pre}-ubp', 270, y0 + 222, '{ucost}', 24, '#ffe066', 'left', tags=['u-can']),
          obj(f'{pre}-ubmax', 140, y0 + 160, 300, 96, sl('btn-off', 12), tags=['u-max'], visible=False),
          T(f'{pre}-ubmaxt', 290, y0 + 198, 'MAX LEVEL', 22, '#c8b8a0', tags=['u-max'], visible=False),
          obj(f'{pre}-sb', 460, y0 + 160, 240, 96, sl('btn', 12), tags=['b-sell']),
          T(f'{pre}-sbt', 580, y0 + 180, 'SELL', 22, '#fff3dc', tags=[]),
          obj(f'{pre}-sbc', 540, y0 + 218, 28, 28, img('coin')),
          T(f'{pre}-sbp', 574, y0 + 222, '+{refund}', 24, '#ffe066', 'left', tags=[])]
    objs += [pan(o, 'build') for o in bp] + [pan(o, 'upg') for o in up]

    # ------------------------------------------------------------ pause, win and lose screens (over the game, fixed)
    def scr(o, screen):
        o['screen'] = screen; o['fixed'] = True; o['anchor'] = 'center'; o['z'] = 50; return o
    shade = lambda i: obj(i, 0, -200, W, 1680, rect('#120c10'), opacity=0.62)
    ps = [shade(f'{pre}-pshade'), obj(f'{pre}-ppan', 150, 380, 420, 520, sl('panel', 24)),
          T(f'{pre}-pt', 360, 420, 'PAUSED', 34, '#ffe9a8'),
          obj(f'{pre}-pr', 210, 500, 300, 100, sl('btn', 12), tags=['b-resume']), T(f'{pre}-prt', 360, 536, 'RESUME', 26, '#fff3dc', tags=[]),
          obj(f'{pre}-prs', 210, 630, 300, 100, sl('btn', 12), tags=['b-retry']), T(f'{pre}-prst', 360, 666, 'RESTART', 26, '#fff3dc', tags=[]),
          obj(f'{pre}-pm', 210, 760, 300, 100, sl('btn', 12), tags=['b-maps']), T(f'{pre}-pmt', 360, 796, 'MAPS', 26, '#fff3dc', tags=[])]
    last = m == max(MAPS)
    ws = [shade(f'{pre}-wshade'), obj(f'{pre}-wpan', 110, 300, 500, 660, sl('panel', 24)),
          T(f'{pre}-wt', 360, 340, 'VICTORY!', 40, '#ffe066', shadow=True),
          T(f'{pre}-wt2', 360, 400, 'THE SHRINE IS SAFE' if not last else 'YOU SAVED THE LAND!', 20, '#fff3dc'),
          obj(f'{pre}-wstars', 216, 450, 288, 96, img(P.STRIP[0], frames=P.STRIP[1:], frameBy='f'), values={'f': 0}, name='Stars won'),
          T(f'{pre}-wl', 360, 566, '{lives} lives left', 26, '#fff3dc', font=FR),
          T(f'{pre}-wl2', 360, 604, '3 stars: 18+ lives, 2 stars: 10+', 22, '#e8d8b0', font=FR, outline=None),
          obj(f'{pre}-wn', 210, 650, 300, 100, sl('btn', 12), tags=['b-nextmap' if not last else 'b-maps']),
          T(f'{pre}-wnt', 360, 686, 'NEXT MAP' if not last else 'MAPS', 26, '#fff3dc', tags=[]),
          obj(f'{pre}-wr', 210, 780, 140, 100, sl('btn', 12), tags=['b-retry']), T(f'{pre}-wrt', 280, 816, 'RETRY', 20, '#fff3dc', tags=[]),
          obj(f'{pre}-wm', 370, 780, 140, 100, sl('btn', 12), tags=['b-maps']), T(f'{pre}-wmt', 440, 816, 'MAPS', 20, '#fff3dc', tags=[])]
    ls = [shade(f'{pre}-lshade'), obj(f'{pre}-lpan', 110, 360, 500, 520, sl('panel', 24)),
          T(f'{pre}-lt', 360, 400, 'THE SHRINE', 34, '#ff8a7a', shadow=True), T(f'{pre}-lt2', 360, 446, 'HAS FALLEN', 34, '#ff8a7a', shadow=True),
          T(f'{pre}-lw', 360, 520, 'You held until wave {wave}/' + str(nw), 22, '#fff3dc', font=FR),
          T(f'{pre}-lh', 360, 560, 'Try other defenders or spots', 22, '#e8d8b0', font=FR, outline=None),
          obj(f'{pre}-lr', 210, 620, 300, 100, sl('btn', 12), tags=['b-retry']), T(f'{pre}-lrt', 360, 656, 'RETRY', 26, '#fff3dc', tags=[]),
          obj(f'{pre}-lm', 210, 750, 300, 100, sl('btn', 12), tags=['b-maps']), T(f'{pre}-lmt', 360, 786, 'MAPS', 26, '#fff3dc', tags=[])]
    objs += [scr(o, 'pause') for o in ps] + [scr(o, 'win') for o in ws] + [scr(o, 'lose') for o in ls]

    # ------------------------------------------------------------ prefabs: foes
    def foe_prefab(pid, k, e, path, rtag):
        Fd = FOES[k]; s = Fd['size']; boss = 'boss' in Fd
        w_, h_ = s if isinstance(s, tuple) else (s, s)
        hp = round(Fd['hp'] * M.get('hpx', 1) * (ELITE['hp'] if e else 1)); gold = round(Fd['gold'] * (ELITE['gold'] if e else 1))
        tags = ['foe', 'flyer' if Fd.get('fly') else 'walker', k]
        if boss: tags.append('boss')
        if Fd.get('heal'): tags.append('healer')
        if boss:
            fr = P.BOSSFR[k]; vis = img(fr[0], frames=fr[1:], fps=6)
        else:
            f = P.FOEFACES[(k, e)]; vis = img(f['down'][0], faces=f, fps=7)
        o = obj(pid, 0, 0, w_, h_, vis, tags=tags, name=f'{Fd["name"]}{" +" if e else ""} ({path})',
                values={'hp': hp, 'mhp': hp, 'ar': Fd['armour'], 'gold': gold, 'lv': Fd['lives'], 'sf': 1, 'slw': 0, 'init': 0, 'seg': 0, 'split': Fd.get('split', 0), 'kd': list(FOES).index(k) + 1},
                barOf='hp', behaviors=[{'type': 'route', 'tag': rtag, 'speed': Fd['speed'], 'end': 'stop'}], z=12 if Fd.get('fly') else 6,
                stands=not Fd.get('fly'))
        if boss: o['hitboxInset'] = round(min(w_, h_) * 0.3)   # a big picture, a body the size of the road
        else: o['hitboxInset'] = 8 if w_ > 40 else 4
        return o
    CODE = {}
    for c, (k, e, path) in enumerate(codes, 1):
        pid = f'{pre}-e{c}'; CODE[c] = (pid, path)
        prefabs.append(foe_prefab(pid, k, e, path, route[path]))
    if m == 1:
        nA = len(M['paths']['A'])
        for j in range(1, nA):
            prefabs.append(foe_prefab(f'{pre}-kid{j}', 'slime', False, 'A', f'r{m}As{j}'))
    kinds = {k for k, *_ in codes}
    if 'cyclop' in kinds: prefabs.append(foe_prefab(f'{pre}-sbat', 'bat', False, 'X', f'r{m}X'))

    # ------------------------------------------------------------ prefabs: defenders, their range, their shots
    for k, l in LEVEL_KEYS:
        T_ = TOWERS[k]; R = T_['range'][l - 1]
        prefabs.append(obj(f'{pre}-tw{k}{l}', 0, 0, TOWER_W, TOWER_H, img(P.TOWERPIC[(k, l)]), tags=['tw'], values={'n': 0}, z=6, stands=True,
                           name=f'{T_["name"]} {l}', **({'glow': '#ffe28a'} if l == 3 else {})))
        prefabs.append(obj(f'{pre}-rg{k}{l}', 0, 0, 2 * R, 2 * R, ell('#ffffff'), tags=['rg', f'rg{k}{l}'], values={'n': 0}, round=True, opacity=0,
                           name=f'{T_["name"]} {l} range', z=0))
        d = T_['dmg'][l - 1]
        if T_['shot'] == 'arrow':
            prefabs.append(obj(f'{pre}-sh{k}{l}', 0, 0, 15, 39, img('arrow'), tags=['pshot'], values={'d': d}, z=10,
                               behaviors=[{'type': 'homing', 'targetTag': 'foe', 'turn': 900}, {'type': 'lifetime', 'seconds': 1.2}]))
        elif T_['shot'] == 'shuriken':
            prefabs.append(obj(f'{pre}-sh{k}{l}', 0, 0, 30 + 6 * l, 30 + 6 * l, img(P.SHUR[0], frames=P.SHUR[1:], fps=16), tags=['nshot'], values={'d': d}, z=10,
                               behaviors=[{'type': 'homing', 'targetTag': 'walker', 'turn': 900}, {'type': 'lifetime', 'seconds': 1.0}]))
        elif T_['shot'] == 'orb':
            prefabs.append(obj(f'{pre}-sh{k}{l}', 0, 0, 36 + 6 * l, 36 + 6 * l, img(P.ORB[0], frames=P.ORB[1:], fps=12), tags=['mshot'], values={'d': d, 'lv': l}, z=10,
                               glow='#ff9a3a', behaviors=[{'type': 'homing', 'targetTag': 'foe', 'turn': 600}, {'type': 'lifetime', 'seconds': 1.6}]))
            a = T_['area'][l - 1]
            prefabs.append(obj(f'{pre}-bl{l}', 0, 0, 2 * a, 2 * a, img(P.BOOM[0], frames=P.BOOM[1:], fps=20, once=True), tags=['blast'], values={'d': d}, round=True, z=11,
                               behaviors=[{'type': 'lifetime', 'seconds': 0.45}]))
        else:   # the monk's pulse
            prefabs.append(obj(f'{pre}-pu{l}', 0, 0, 2 * R, 2 * R, img(P.PULSE[0], frames=P.PULSE[1:], fps=10, once=True), tags=['pulse'], opacity=0.8,
                               values={'d': d, 'sf': T_['slow'][l - 1], 'st': T_['slowT']}, round=True, z=5, behaviors=[{'type': 'lifetime', 'seconds': 0.4}]))
    healR = FOES['spirit']['healR']
    if 'spirit' in kinds: prefabs.append(obj(f'{pre}-heal', 0, 0, 2 * healR, 2 * healR, img(P.HEAL[0], frames=P.HEAL[1:], fps=10, once=True), tags=['healring'], round=True,
                       opacity=0.85, z=5, behaviors=[{'type': 'lifetime', 'seconds': 0.4}]))
    prefabs.append(obj(f'{pre}-puff', 0, 0, 72, 72, img(P.PUFF[0], frames=P.PUFF[1:], fps=14, once=True), tags=['fx'], z=9, behaviors=[{'type': 'lifetime', 'seconds': 0.45}]))
    prefabs.append(obj(f'{pre}-dust', 0, 0, 120, 120, img(P.PUFF[0], frames=P.PUFF[1:], fps=12, once=True), tags=['fx'], z=9, behaviors=[{'type': 'lifetime', 'seconds': 0.5}]))
    prefabs.append(obj(f'{pre}-cut', 0, 0, 72, 72, img(P.CUT[0], frames=P.CUT[1:], fps=20, once=True), tags=['fx'], z=11, behaviors=[{'type': 'lifetime', 'seconds': 0.22}]))
    prefabs.append(obj(f'{pre}-spark', 0, 0, 90, 105, img(P.SPARK[0], frames=P.SPARK[1:], fps=18, once=True), tags=['fx'], z=11, behaviors=[{'type': 'lifetime', 'seconds': 0.5}]))
    if 'cyclop' in kinds: prefabs.append(obj(f'{pre}-summon', 0, 0, 200, 200, img(P.SUMMON[0], frames=P.SUMMON[1:], fps=10, once=True), tags=['fx'], z=5, behaviors=[{'type': 'lifetime', 'seconds': 0.4}]))

    # ------------------------------------------------------------ rules
    G = lambda g: (lambda r: (r.__setitem__('group', g), r)[1])
    SPOT = TAG('spot', where=W_('n', '==', V('sel')))
    live = C('over', '==', 0)
    notpaused = C('paused', '==', 0)
    # --- start
    st = [sv('map', m), sv('coins', M['coins']), sv('lives', M['lives']), sv('wave', 0), sv('nw', nw), sv('si', 1), sv('we', 0), sv('wt', 0),
          sv('run', 0), sv('cd', 0), sv('cdon', 0), sv('spd', 1), sv('over', 0), sv('paused', 0), sv('pan', 0), sv('sel', 0), sv('pick', 0),
          sv('ptop', PANEL_Y), sv('pbot', PANEL_Y + PANEL_H), sv('kills', 0), sv('leaked', 0), sv('bonus', 0), sv('cds', 0), sv('built', 0),
          sv('zero', 0), sv('stars', 0)] + [sv(f'lk.{i}', 0) for i in range(1, len(FOES) + 1)] + [call('preview')]
    rules.append(rule(f'{pre}-start', {'type': 'start'}, st, group='Start'))
    # --- the wave clock
    spawn_sub = sub(C('si', '<=', V('we')), [listGet(f'ST{m}', V('si'), 'nt')],
                    subs=[sub(C('nt', '<=', V('wt')), [listGet(f'SK{m}', V('si'), 'kk'), call('spawnk'), sv('si', 1, 'add')])])
    tick = rule(f'{pre}-tick', EVERY(TICK), [], live, group='Waves', note='the wave clock: spawns, the countdown to the next wave, the win',
                sub=[sub(C('run', '==', 1), [sv('wt', F(f'{TICK} * spd'), 'add')],
                         subs=[spawn_sub,
                               sub(C('si', '>', V('we')), [sv('run', 0)],
                                   subs=[sub(C('wave', '<', nw), [sv('cdon', 1), sv('cd', M['gap'])])])]),
                     sub(C('cdon', '==', 1), [sv('cd', F(f'{TICK} * spd'), 'subtract'), sv('cds', F('ceil(cd)')), sv('bonus', F('max(floor(cd * 1.5), 0)'))],
                         subs=[sub(C('cd', '<=', 0), [call('nextwave')])]),
                     sub(C('wave', '==', nw), [call('win')], also=[C('run', '==', 0), C('zero', '==', {'count': 'foe'})])])
    rules.append(tick)
    rules.append(fn(f'{pre}-nextwave', 'nextwave',
                    [sv('wave', 1, 'add'), listGet(f'WI{m}', V('wave'), 'si'), listGet(f'WE{m}', V('wave'), 'we'), sv('wt', 0), sv('run', 1), sv('cdon', 0),
                     *([hide(TAG('hint'))] if m == 1 else []), call('preview'), snd('s-wave', 55), show(ID(f'{pre}-banner')), effect(ID(f'{pre}-banner'), 'pop', 0.4),
                     listGet(f'HASNEWS{m}', V('wave'), 'hasnews'), listGet(f'NEWS{m}', V('wave'), 'news')],
                    group='Waves', sub=[sub(C('wave', '==', nw), [hide(ID(f'{pre}-banner')), show(ID(f'{pre}-bossban')), effect(ID(f'{pre}-bossban'), 'pop', 0.5),
                                                                  snd('s-boss', 70), {'type': 'playMusic', 'music': 'm-boss', 'fade': 1.0}, {'type': 'shake', 'strength': 8},
                                                                  {'type': 'wait', 'seconds': 2.2}, hide(ID(f'{pre}-bossban'))],
                                        otherwise=[{'type': 'wait', 'seconds': 1.6}, hide(ID(f'{pre}-banner'))]),
                                        sub(C('hasnews', '==', 1), [show(ID(f'{pre}-newsbg')), show(ID(f'{pre}-banner2')), effect(ID(f'{pre}-banner2'), 'fadeIn', 0.3),
                                                                    {'type': 'wait', 'seconds': 3.5}, hide(ID(f'{pre}-newsbg')), hide(ID(f'{pre}-banner2'))])]))
    # the preview of the next wave
    pv = [sv('pw', F('wave + 1'))]
    pvs = [sub(C('pw', '<=', nw), [listGet(f'PK{m}', F(f'(pw - 1) * 3 + {i}'), f'pk{i}') for i in (1, 2, 3)]
               + [listGet(f'PN{m}', F(f'(pw - 1) * 3 + {i}'), f'pn{i}') for i in (1, 2, 3)]
               + [setv(ID(f'{pre}-pv{i}'), 'f', F(f'pk{i} - 1')) for i in (1, 2, 3)] + [show(TAG('pv')), hide(ID(f'{pre}-lastw'))],
               subs=[sub(C(f'pk{i}', '==', 0), [hide(ID(f'{pre}-pv{i}')), hide(ID(f'{pre}-pvn{i}'))]) for i in (2, 3)]),
           sub(C('pw', '>', nw), [hide(TAG('pv')), show(ID(f'{pre}-lastw'))])]
    rules.append(fn(f'{pre}-preview', 'preview', pv, sub=pvs, group='Waves'))
    # the call button: start, or call the next wave early for a bonus
    rules.append(rule(f'{pre}-call', tapO(TAG('b-call'), 'Space'), [], live, also=[notpaused, C('wave', '<', nw)], group='Waves',
                      sub=[sub(C('wave', '==', 0), [snd('s-call', 60, channel='ui'), call('nextwave')]),
                           sub(C('cdon', '==', 1), [sv('coins', V('bonus'), 'add'), floatT(ID(f'{pre}-cl-bonus'), '+{bonus}', '#ffe066', 34),
                                                    snd('s-call', 70, channel='ui'), call('nextwave')], also=[C('wave', '>', 0)])]))
    # what the call button shows
    rules.append(rule(f'{pre}-callshow', EVERY(0.1), [], group='Waves', sub=[
        sub(C('wave', '==', 0), [show(TAG('cl-start')), show(ID(f'{pre}-call')), hide(TAG('cl-call')), hide(TAG('cl-busy'))]),
        sub(C('cdon', '==', 1), [hide(TAG('cl-start')), show(ID(f'{pre}-call')), show(TAG('cl-call')), hide(TAG('cl-busy'))]),
        sub(C('cdon', '==', 0), [hide(TAG('cl-start')), hide(ID(f'{pre}-call')), hide(TAG('cl-call')), show(TAG('cl-busy'))], also=[C('wave', '>', 0)])]))
    # spawning one foe (kk is its code)
    init_new = [setb(TAG('foe', where=W_('init', '==', 0)), 'route', 'speed', V('spd'), 'multiply'), setv(TAG('foe', where=W_('init', '==', 0)), 'init', 1)]
    rules.append(fn(f'{pre}-spawnk', 'spawnk', [], group='Waves',
                    sub=[sub(C('kk', '==', c), [spawn(pid, ID(starts[path]))] + init_new) for c, (pid, path) in CODE.items()]))
    # --- foes
    rules.append(rule(f'{pre}-kill', {'type': 'value', 'target': TAG('foe'), 'name': 'hp', 'op': '<=', 'value': 0},
                      [sv('gain', VAL('gold')), sv('coins', V('gain'), 'add'), sv('kills', 1, 'add'), floatT('first', '+{gain}', '#ffe066', 26),
                       spawn(f'{pre}-puff', 'first'), snd('s-die', 40, vary=30)], group='Foes',
                      sub=[sub(C('lv', '>=', 10, of='first'), [spawn(f'{pre}-dust', 'first'), {'type': 'shake', 'strength': 10}, snd('s-boom', 70)])]
                      + ([sub(C('seg', '==', j, of='first'), [spawn(f'{pre}-kid{j + 1 if j + 1 < len(M["paths"]["A"]) else j}', 'first', count=FOES['kslime']['split'], scatter=40), snd('s-split', 70)] + init_new,
                              also=[C('split', '>', 0, of='first')]) for j in range(0, len(M['paths']['A']))] if m == 1 else [])
                      + [sub(None, [destroy('first')])]))
    if m == 1:
        rules.append(rule(f'{pre}-seg', {'type': 'touch', 'a': TAG('kslime'), 'b': TAG('mk')}, [setv('first', 'seg', VAL('k', 'second'))], group='Foes',
                          note='the King Slime remembers the last turn it passed, so its children walk on from there'))
    rules.append(rule(f'{pre}-leak', {'type': 'touch', 'a': TAG('foe'), 'b': TAG('exit')},
                      [sv('lost', VAL('lv')), sv('lives', F('max(lives - lost, 0)')), sv('leaked', V('lost'), 'add'),
                       {'type': 'flash', 'target': ID(f'{pre}-shrine'), 'color': '#ff4040', 'seconds': 0.35},
                       {'type': 'shake', 'strength': 7}, snd('s-leak', 70), floatT(ID(f'{pre}-shrine'), '-{lost}', '#ff6a5a', 34)], live, group='Foes',
                      note='lk.N counts the lives taken by foes of kind N (for testing)',
                      sub=[sub(C('kd', '==', i, of='first'), [sv(f'lk.{i}', V('lost'), 'add')]) for i in range(1, len(FOES) + 1) if list(FOES)[i - 1] in kinds or list(FOES)[i - 1] == 'bat']
                          + [sub(None, [destroy('first')]), sub(C('lives', '<=', 0), [call('lose')])]))
    # healers
    Sp = FOES['spirit']
    if 'spirit' in kinds: rules.append(rule(f'{pre}-healer', {'type': 'eachEvery', 'target': TAG('healer'), 'seconds': F(f'{Sp["healEvery"]} / spd')},
                      [spawn(f'{pre}-heal', 'first'), snd('s-heal', 25, vary=20)], group='Foes'))
    if 'spirit' in kinds: rules.append(rule(f'{pre}-healhit', {'type': 'touch', 'a': TAG('healring'), 'b': TAG('foe')},
                      [setv('second', 'hp', F(f'min(second.hp + {Sp["heal"]}, second.mhp)'))], group='Foes'))
    # bosses
    if any(k == 'samurai' for k, *_ in codes):
        Sm = FOES['samurai']
        rules.append(rule(f'{pre}-dash', {'type': 'eachEvery', 'target': TAG('samurai'), 'seconds': F(f'{Sm["dash"]} / spd')},
                          [setb('first', 'route', 'speed', 2.6, 'multiply'), snd('s-dash', 70), {'type': 'flash', 'target': 'first', 'color': '#7fd4ff', 'seconds': 0.3},
                           floatT('first', 'DASH!', '#7fd4ff', 30), {'type': 'wait', 'seconds': F('1.3 / spd')}, setb('first', 'route', 'speed', 1 / 2.6, 'multiply')], group='Foes'))
    if any(k == 'cyclop' for k, *_ in codes):
        Cy = FOES['cyclop']
        rules.append(rule(f'{pre}-summon', {'type': 'eachEvery', 'target': TAG('cyclop'), 'seconds': F(f'{Cy["summon"]} / spd')},
                          [spawn(f'{pre}-summon', 'first'), spawn(f'{pre}-sbat', 'first', count=3, scatter=50), snd('s-summon', 70), floatT('first', 'RISE!', '#ff8a7a', 30)] + init_new,
                          group='Foes'))
    # slowing wears off
    rules.append(rule(f'{pre}-slowtick', EVERY(0.1), [setv(TAG('foe', where=W_('slw', '>', 0)), 'slw', F('0.1 * spd'), 'subtract')], group='Foes'))
    rules.append(rule(f'{pre}-unslow', {'type': 'value', 'target': TAG('foe'), 'name': 'slw', 'op': '<=', 'value': 0},
                      [setb('first', 'route', 'speed', F('1 / first.sf'), 'multiply'), setv('first', 'sf', 1),
                       {'type': 'setEffect', 'place': 'object', 'target': 'first', 'kind': 'tint', 'setting': 'alpha', 'amount': 0, 'color': '#7fd4ff'}],
                      C('sf', '<', 1, of='first'), group='Foes'))
    # --- defenders fire
    for k, l in LEVEL_KEYS:
        T_ = TOWERS[k]; ground = T_['hits'] == 'ground'
        cond = {'name': '', 'op': '==', 'value': 1, 'of': 'first', 'touching': 'walker' if ground else 'foe'}
        pose = [sv('fn', VAL('n')), {'type': 'setImage', 'target': TAG('tw', where=W_('n', '==', V('fn'))), 'asset': f'twa{k}{l}'},
                {'type': 'wait', 'seconds': 0.18}, {'type': 'setImage', 'target': TAG('tw', where=W_('n', '==', V('fn'))), 'asset': P.TOWERPIC[(k, l)]}]
        if T_['shot'] == 'pulse':
            act = [spawn(f'{pre}-pu{l}', 'first'), snd('s-pulse', 22, vary=20)]
        else:
            spd_ = {'arrow': 760, 'shuriken': 620, 'orb': 560}[T_['shot']]
            act = [{'type': 'shoot', 'from': 'first', 'prefab': f'{pre}-sh{k}{l}', 'pattern': 'aimed', 'count': 1, 'direction': 0, 'spread': 5,
                    'speed': F(f'{spd_} * spd'), 'aimTag': 'walker' if ground else 'foe'},
                   snd({'arrow': 's-arrow', 'shuriken': 's-shur', 'orb': 's-orb'}[T_['shot']], 18, vary=25)]
        rules.append(rule(f'{pre}-fire{k}{l}', {'type': 'eachEvery', 'target': TAG(f'rg{k}{l}'), 'seconds': F(f'{T_["rate"][l - 1]} / spd')},
                          act + pose, cond, group='Defenders'))
    rules.append(rule(f'{pre}-hitp', {'type': 'touch', 'a': TAG('pshot'), 'b': TAG('foe')},
                      [setv('second', 'hp', F('max(first.d - second.ar, ceil(first.d / 4))'), 'subtract'), {'type': 'flash', 'target': 'second', 'color': '#ffffff', 'seconds': 0.08},
                       snd('s-hit', 14, vary=40), destroy('first')], group='Defenders'))
    pierce = TOWERS[2]['pierce']
    rules.append(rule(f'{pre}-hitn', {'type': 'touch', 'a': TAG('nshot'), 'b': TAG('walker')},
                      [setv('second', 'hp', F(f'max(first.d - second.ar * {pierce}, ceil(first.d / 4))'), 'subtract'), spawn(f'{pre}-cut', 'second'),
                       {'type': 'flash', 'target': 'second', 'color': '#ffffff', 'seconds': 0.1}, snd('s-hit', 22, vary=30), destroy('first')], group='Defenders'))
    rules.append(rule(f'{pre}-hitm', {'type': 'touch', 'a': TAG('mshot'), 'b': TAG('foe')}, [snd('s-boom', 30, vary=25)], group='Defenders',
                      sub=[sub(C('lv', '==', l, of='first'), [spawn(f'{pre}-bl{l}', 'second')]) for l in (1, 2, 3)] + [sub(None, [destroy('first')])]))
    rules.append(rule(f'{pre}-blast', {'type': 'touch', 'a': TAG('blast'), 'b': TAG('foe')},
                      [setv('second', 'hp', F('first.d'), 'subtract'), {'type': 'flash', 'target': 'second', 'color': '#ffb060', 'seconds': 0.12}], group='Defenders'))
    rules.append(rule(f'{pre}-pulse', {'type': 'touch', 'a': TAG('pulse'), 'b': TAG('walker')},
                      [setv('second', 'hp', F('first.d'), 'subtract'), setv('second', 'slw', VAL('st'))], group='Defenders',
                      sub=[sub(C('sf', '==', 1, of='second'), [setb('second', 'route', 'speed', F('first.sf'), 'multiply'), setv('second', 'sf', VAL('sf')),
                                                               {'type': 'setEffect', 'place': 'object', 'target': 'second', 'kind': 'tint', 'setting': 'alpha', 'amount': 0.45, 'color': '#7fd4ff'}])]))

    # --- selecting a spot, building, upgrading, selling
    rules.append(rule(f'{pre}-spot', tapO(TAG('spot')), [sv('ok', F('(pan == 0) + (pbot < first.y) + (ptop > first.y + 96)'))], live, also=[notpaused], group='Build',
                      note='a tap that lands on the panel also reaches the spot under it: ok is 0 then',
                      sub=[sub(C('ok', '>', 0), [], subs=[
                          sub(C('sel', '==', VAL('n')), [call('closepan')], also=[C('pan', '>', 0)],
                              otherwise=[sv('sel', VAL('n')), sv('selk', VAL('k')), sv('sell', VAL('l')), sv('sels', VAL('s')), sv('scy', F('first.y + 48')),
                                         sv('scx', F('first.x + 48')), moveTo(ID(f'{pre}-selring'), F('first.x'), F('first.y')), show(ID(f'{pre}-selring')),
                                         snd('s-select', 40, channel='ui'), call('placepan')],
                              subs=[])])]))
    # place the panel away from the spot, then open the right one
    rules.append(fn(f'{pre}-placepan', 'placepan', [], group='Build', sub=[
        sub(C('scy', '>', 640), [moveBy(TAG('pan'), 0, PANEL_DY), sv('ptop', PANEL_TOP), sv('pbot', PANEL_TOP + PANEL_H)], also=[C('ptop', '==', PANEL_Y)]),
        sub(C('scy', '<=', 640), [moveBy(TAG('pan'), 0, -PANEL_DY), sv('ptop', PANEL_Y), sv('pbot', PANEL_Y + PANEL_H)], also=[C('ptop', '==', PANEL_TOP)]),
        sub(C('selk', '==', 0), [closeS('upg'), openS('build'), sv('pan', 1), sv('pick', 0), hide(ID(f'{pre}-pickhi')), hide(ID(f'{pre}-rview')),
                                 stext('pinfo', 'Choose a defender. Tap it again to build.'), call('veils')],
            otherwise=[closeS('build'), openS('upg'), sv('pan', 2), call('upginfo')])]))
    rules.append(fn(f'{pre}-closepan', 'closepan', [closeS('build'), closeS('upg'), sv('pan', 0), sv('sel', 0), hide(ID(f'{pre}-selring')), hide(ID(f'{pre}-rview'))], group='Build'))
    rules.append(rule(f'{pre}-close', tapO(TAG('b-close'), 'Escape'), [snd('s-click', 40, channel='ui'), call('closepan')], C('pan', '>', 0), group='Build'))
    rules.append(rule(f'{pre}-tapmap', {'type': 'tap'}, [call('closepan')], C('pan', '>', 0), group='Build', note='a tap on open ground closes the panel'))
    rules.append(rule(f'{pre}-panbg', tapO(TAG('panbg')), [sv('nop', 0)], group='Build', note='the panel itself is not open ground'))
    # the range circle at the selected spot (range in rr)
    showrange = [{'type': 'resize', 'target': ID(f'{pre}-rview'), 'width': F('rr * 2'), 'height': F('rr * 2')},
                 moveTo(ID(f'{pre}-rview'), F('scx - rr'), F('scy - rr')), show(ID(f'{pre}-rview'))]
    rules.append(fn(f'{pre}-veils', 'veils', [], group='Build',
                    sub=[sub(C('coins', '>=', cost(k, 1)), [hide(ID(f'{pre}-veil{k}'))], otherwise=[show(ID(f'{pre}-veil{k}'))]) for k in TOWERS]))
    rules.append(rule(f'{pre}-veiltick', EVERY(0.25), [call('veils')], C('pan', '==', 1), group='Build'))
    card_info = [sub(C('pk', '==', k), [stext('pinfo', f'{T_["name"]}: {T_["role"]}\nDamage {T_["dmg"][0]}, range {T_["range"][0]}' + (f', slows to {int(T_["slow"][0] * 100)}%' if 'slow' in T_ else '')
                                              + (f', blast {T_["area"][0]}' if 'area' in T_ else '') + '. Tap again to build.'), sv('rr', T_['range'][0])])
                 for k, T_ in TOWERS.items()]
    rules.append(rule(f'{pre}-card', tapO(TAG('card')), [sv('pk', VAL('k')), sv('justpicked', 0)], C('pan', '==', 1), also=[notpaused, live], group='Build', sub=[
        sub(C('pick', '!=', V('pk')), [sv('pick', V('pk')), sv('justpicked', 1), snd('s-select', 40, channel='ui'),
                                       moveTo(ID(f'{pre}-pickhi'), F('(pk - 1) * 176 + 12'), F('ptop + 84')), show(ID(f'{pre}-pickhi'))] + showrange,
            id=f'{pre}-card-pick'),
        sub(C('pick', '==', V('pk')), [], also=[C('justpicked', '==', 0)], subs=[
            sub(C('coins', '>=', F('C[pk * 10 + 1]')), [sv('pay', F('C[pk * 10 + 1]')), sv('coins', V('pay'), 'subtract'), setv(SPOT, 'k', V('pk')), setv(SPOT, 'l', 1),
                                                       setv(SPOT, 's', V('pay')), sv('selk', V('pk')), sv('sell', 1), sv('built', 1, 'add'), call('place'), call('closepan'),
                                                       snd('s-build', 70)],
                otherwise=[snd('s-no', 50, channel='ui'), floatT('first', 'NEED MORE COINS', '#ffb0a0', 22)])],
            id=f'{pre}-card-buy')] + card_info))
    # make the defender of (selk, sell) at the selected spot
    place = []
    for k, l in LEVEL_KEYS:
        place.append(sub(C('selk', '==', k), [spawn(f'{pre}-tw{k}{l}', SPOT), spawn(f'{pre}-rg{k}{l}', SPOT)], also=[C('sell', '==', l)]))
    rules.append(fn(f'{pre}-place', 'place', [], group='Build', sub=place + [sub(None, [
        moveBy(TAG('tw', where=W_('n', '==', 0)), 0, -(TOWER_H - 96) / 2 - 10), setv(TAG('tw', where=W_('n', '==', 0)), 'n', V('sel')),
        setv(TAG('rg', where=W_('n', '==', 0)), 'n', V('sel')), spawn(f'{pre}-dust', SPOT), effect(TAG('tw', where=W_('n', '==', V('sel'))), 'pop', 0.35)])]))
    # the upgrade panel's words
    ui = [sv('uf', F('(selk - 1) * 3 + sell - 1')), setv(ID(f'{pre}-uicon'), 'f', V('uf')), setv(ID(f'{pre}-ustars'), 'f', F('sell - 1')),
          sv('refund', F(f'floor(sels * {SELL})')), sv('ucost', F('C[selk * 10 + sell + 1]')), sv('rr', F('R[selk * 10 + sell]'))] + showrange
    usub = []
    for k, T_ in TOWERS.items():
        def stats(l):
            s = f'Damage {T_["dmg"][l - 1]}, range {T_["range"][l - 1]}'
            if 'slow' in T_: s += f', slow {int(100 - T_["slow"][l - 1] * 100)}%'
            if 'area' in T_: s += f', blast {T_["area"][l - 1]}'
            return s
        for l in (1, 2, 3):
            nxt = ('Next: ' + stats(l + 1)) if l < 3 else 'Top level reached'
            usub.append(sub(C('selk', '==', k), [stext('tname', T_['name']), stext('tinfo', stats(l) + f'\nEvery {T_["rate"][l - 1]} s. ' + ('Hits flyers.' if T_['hits'] == 'all' else 'Ground only.')),
                                                 stext('tnext', nxt)], also=[C('sell', '==', l)]))
    usub.append(sub(C('sell', '<', 3), [show(TAG('u-can')), hide(TAG('u-max'))], otherwise=[hide(TAG('u-can')), show(TAG('u-max'))]))
    rules.append(fn(f'{pre}-upginfo', 'upginfo', ui, group='Build', sub=usub))
    rules.append(rule(f'{pre}-upg', tapO(TAG('b-upg')), [], C('pan', '==', 2), also=[C('sell', '<', 3), notpaused, live], group='Build', sub=[
        sub(C('coins', '>=', V('ucost')), [sv('coins', V('ucost'), 'subtract'), sv('sels', V('ucost'), 'add'), destroy(TAG('tw', where=W_('n', '==', V('sel')))),
                                          destroy(TAG('rg', where=W_('n', '==', V('sel')))), sv('sell', 1, 'add'), setv(SPOT, 'l', V('sell')), setv(SPOT, 's', V('sels')),
                                          call('place'), call('upginfo'), snd('s-upg', 70), spawn(f'{pre}-spark', SPOT)],
            otherwise=[snd('s-no', 50, channel='ui'), floatT('first', 'NEED MORE COINS', '#ffb0a0', 22)])]))
    rules.append(rule(f'{pre}-sell', tapO(TAG('b-sell')), [sv('coins', V('refund'), 'add'), destroy(TAG('tw', where=W_('n', '==', V('sel')))),
                                                           destroy(TAG('rg', where=W_('n', '==', V('sel')))), setv(SPOT, 'k', 0), setv(SPOT, 'l', 0), setv(SPOT, 's', 0),
                                                           spawn(f'{pre}-dust', SPOT), floatT(SPOT, '+{refund}', '#ffe066', 30), snd('s-sell', 70), call('closepan')],
                      C('pan', '==', 2), also=[notpaused, live], group='Build'))
    # --- speed, pause, win, lose, buttons
    rules.append(rule(f'{pre}-speed', tapO(TAG('b-spd'), 'KeyX'), [snd('s-click', 50, channel='ui')], also=[notpaused], group='Buttons', sub=[
        sub(C('spd', '==', 1), [sv('spd', 2), setb(TAG('foe'), 'route', 'speed', 2, 'multiply')],
            otherwise=[sv('spd', 1), setb(TAG('foe'), 'route', 'speed', 0.5, 'multiply')])]))
    rules.append(rule(f'{pre}-pause', tapO(TAG('b-pause'), 'KeyP'), [sv('paused', 1), call('closepan'), openS('pause', True), snd('s-click', 50, channel='ui')],
                      notpaused, also=[live], group='Buttons'))
    rules.append(rule(f'{pre}-resume', tapO(TAG('b-resume'), 'Escape'), [sv('paused', 0), closeS('pause'), snd('s-click', 50, channel='ui')], C('paused', '==', 1), group='Buttons'))
    rules.append(rule(f'{pre}-retry', tapO(TAG('b-retry')), [snd('s-click', 50, channel='ui'), {'type': 'restartScene'}], group='Buttons'))
    rules.append(rule(f'{pre}-maps', tapO(TAG('b-maps')), [snd('s-click', 50, channel='ui'), goto('maps')], group='Buttons'))
    if m < max(MAPS):
        rules.append(rule(f'{pre}-nextmap', tapO(TAG('b-nextmap'), 'Enter'), [snd('s-click', 50, channel='ui'), goto(f'play{m + 1}')], C('over', '==', 1), group='Buttons'))
    s3, s2 = STARS
    rules.append(fn(f'{pre}-win', 'win', [sv('over', 1), call('closepan'), sv('stars', F(f'1 + (lives >= {s2}) + (lives >= {s3})')), sv(f'st.{m}', V('stars'), 'max'),
                                          sv('unl', min(m + 1, max(MAPS)), 'max'), setv(ID(f'{pre}-wstars'), 'f', V('stars')),
                                          {'type': 'playMusic', 'music': '', 'fade': 0.5}, snd('j-win', 80), openS('win', True)],
                    group='End'))
    rules.append(fn(f'{pre}-lose', 'lose', [sv('over', 2), call('closepan'), {'type': 'playMusic', 'music': '', 'fade': 0.5}, snd('j-lose', 80), openS('lose', True)], group='End'))

    scene = {'id': f'play{m}', 'name': M['name'], 'width': W, 'height': H, 'background': '#1d2b1a', 'music': f'm-{m}', 'gravity': 0,
             'objects': objs, 'prefabs': prefabs, 'rules': rules}
    if M['land'] == 'snow': scene['weather'] = 'snow'
    if M['land'] == 'burnt': scene['weather'] = 'embers'
    if M['land'] == 'lime': scene['weather'] = 'leaves'
    return scene, lists
