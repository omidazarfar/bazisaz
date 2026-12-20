# ================= the play scene (run inside build.py): one scene for every room, driven by the room number lv
G = 'Rooms'  # rule group names, for the editor
O_ = []      # objects, drawn in this order
R_ = []      # rules
ROOM_FR = ROOMS
O_.append(obj('room', BX, BY, COLS * CELL, ROWS * CELL, img(ROOM_FR[0], frames=ROOM_FR[1:], frameBy='n'), values={'n': 0}, name='Room picture'))
def pool(prefix, n, vis, tags, **k):
    out = []
    for j in range(1, n + 1):
        o = obj(f'{prefix}{j}', -200, -200, CELL, CELL, vis, tags=tags, visible=False, values={'f': 0}, **k); O_.append(o); out.append(o)
    return out
pool('pl', NP, img('plate-up', frames=['plate-down'], frameBy='f'), ['plate'])
O_.append(obj('goal', -200, -200, 60, 70, img(SPARK[0], frames=SPARK[1:], fps=9), tags=['goal'], name='Sparkle over the stairs (a lesson target too)'))
pool('dr', ND, img('lock'), ['lock'])
pool('gt', NG, img('gate-shut', frames=['gate-open'], frameBy='f'), ['gate'])
pool('cb', NRB, img('or-low', frames=['or-high', 'bl-low', 'bl-high'], frameBy='f'), ['pillar'])
pool('lvr', NLV, img('orb-or', frames=['orb-bl'], frameBy='f'), ['lever'])
pool('ky', NK, img('key'), ['key'])
pool('bo', NB, img('boulder', frames=['boulder-sunk'], frameBy='f'), ['boulder'])
O_.append(obj('hero', -200, -200, CELL, CELL, img(HERO['down'][0], faces=HERO, fps=10), tags=['player'], name='Ninja'))
O_.append(obj('cheer', -200, -200, CELL, CELL, img('nj-cheer'), visible=False, name='Ninja cheering'))

# ---------------- the rules of a move (the same as model.py's Level.move)
OKP = '(t==1)+(t==4)+(t==5)+(t==7)+(t==9)+(t==6)*go+(t==10)*(d==2)+(t==11)*(d==4)+(t==12)*(d==3)+(t==13)*(d==1)+(t==14)*(lev==1)+(t==15)*(lev==0)+(t==8)*(held>0)'
OKB = '(O[c]==0)*(K[c]==0)*((t==1)+(t==4)+(t==5)+(t==9)+(t==3)+(t==6)*go+(t==10)*(d==2)+(t==11)*(d==4)+(t==12)*(d==3)+(t==13)*(d==1)+(t==14)*(lev==1)+(t==15)*(lev==0))'
LEAVE = lambda v: f'1-({v}==10)*(d!=2)-({v}==11)*(d!=4)-({v}==12)*(d!=3)-({v}==13)*(d!=1)'
unlock = lambda cellv: [sv('held', 1, 'subtract'), sv(f'T[{cellv}]', 1), sv('nu', 1, 'add'), sv('du[nu]', V(cellv)), sv('ev.unlock', 1)]
R_ += [
 fn('f-okp', 'okP', [sv('okp', F(OKP))], group=G, note='Can the ninja walk into a cell of terrain t going way d? (okp 1 or 0)'),
 fn('f-okb', 'okB', [sv('okb', F(OKB))], group=G, note='Can a boulder go into cell c of terrain t going way d? (okb)'),
 fn('f-move', 'move', [
     sv('dd', F(f'(d==1)*-{COLS}+(d==2)+(d==3)*{COLS}-(d==4)')), sv('act', 0),
     *[sv(e, 0) for e in ('ev.push', 'ev.fill', 'ev.key', 'ev.unlock', 'ev.lever', 'ev.slide', 'ev.bslide')],
     sv('tc', V('T[pc]')), sv('lv2', F(LEAVE('tc'))), sv('n', F('pc+dd')), sv('tn', V('T[n]')), sv('kb', V('O[n]')), call('snap')],
   in1='d', group=G, note='One move the way d (1 up, 2 right, 3 down, 4 left): push, lever, or walk; then after, or nothing happened',
   sub=[sub(C('lv2', '==', 1), [call('push')], also=[C('kb', '>', 0)]),
        sub(C('lv2', '==', 1), [sv('lev', F('1-lev')), sv('act', 1), sv('ev.lever', 1)], also=[C('kb', '==', 0), C('tn', '==', LEVER)]),
        sub(C('lv2', '==', 1), [call('walk')], also=[C('kb', '==', 0), C('tn', '!=', LEVER)]),
        sub(C('act', '==', 1), [call('after')], otherwise=[call('unsnap'), call('bump')])]),
 fn('f-walk', 'walk', [sv('t', V('tn')), call('okP')], group=G, note='Walk into n (no boulder there)',
    sub=[sub(C('okp', '>=', 1), [sv('pc', V('n')), sv('act', 1), call('arrive')], subs=[sub(C('tn', '==', LOCK), unlock('n'))])]),
 fn('f-push', 'push', [sv('m', F('n+dd')), sv('tm', V('T[m]')), sv('c', V('m')), sv('t', V('tm')), call('okB'),
                       sv('lvb', F(LEAVE('tn'))), sv('t', V('tn')), call('okP'), sv('okp', F('max(okp, tn==6)'))],
    group=G, note='The boulder kb at n goes to m (and on, on ice); the ninja steps into n',
    sub=[sub(C('okb', '==', 1), [sv('O[n]', 0), sv('act', 1), sv('ev.push', 1), sv('bc', V('m')), call('bArrive'), sv('pc', V('n')), call('arrive')],
             also=[C('lvb', '==', 1), C('okp', '>=', 1)])]),
 fn('f-barrive', 'bArrive', [sv('t2', V('T[bc]'))], group=G, note='A boulder arrives at bc: falls into a pit, or stays (and slides on ice)',
    sub=[sub(C('t2', '==', HOLE), [sv('T[bc]', FILLED), sv('bs[kb]', 2), sv('bp[kb]', V('bc')), sv('ev.fill', 1)]),
         sub(C('t2', '!=', HOLE), [sv('bp[kb]', V('bc')), sv('O[bc]', V('kb'))],
             subs=[sub(C('t2', '==', ICE), [sv('bsl', 1), rep(8, 'j', 'bSlide')])])]),
 fn('f-bslide', 'bSlide', [sv('mm', F('bc+dd')), sv('t', V('T[mm]')), sv('c', V('mm')), call('okB')], cond=C('bsl', '==', 1), group=G,
    note='One cell of a boulder sliding on ice',
    sub=[sub(C('okb', '==', 0), [sv('bsl', 0)]),
         sub(C('okb', '==', 1), [sv('O[bc]', 0), sv('bc', V('mm')), sv('ev.bslide', 1), sv('t2', V('T[bc]'))],
             subs=[sub(C('t2', '==', HOLE), [sv('T[bc]', FILLED), sv('bs[kb]', 2), sv('bp[kb]', V('bc')), sv('bsl', 0), sv('ev.fill', 1)]),
                   sub(C('t2', '!=', HOLE), [sv('O[bc]', V('kb')), sv('bp[kb]', V('bc'))], subs=[sub(C('t2', '!=', ICE), [sv('bsl', 0)])])])]),
 fn('f-arrive', 'arrive', [call('pick')], group=G, note='The ninja arrives at pc: a key there is his; on ice he slides on',
    sub=[sub(C('T[pc]', '==', ICE), [sv('sl', 1), rep(8, 'j', 'slide')])]),
 fn('f-pick', 'pick', [sv('k', V('K[pc]')), sv('kp[k]', 0), sv('K[pc]', 0), sv('held', 1, 'add'), sv('ev.key', 1)], cond=C('K[pc]', '>', 0), group=G, note='Pick up the key at pc'),
 fn('f-slide', 'slide', [sv('n2', F('pc+dd')), sv('t', V('T[n2]')), call('okP'), sv('ob', V('O[n2]'))], cond=C('sl', '==', 1), group=G,
    note='One cell of the ninja sliding on ice: stops before what he cannot enter or a boulder, or on a cell that is not ice',
    sub=[sub(C('okp', '==', 0), [sv('sl', 0)]), sub(C('ob', '>', 0), [sv('sl', 0)]),
         sub(C('okp', '==', 1), [sv('pc', V('n2')), sv('ev.slide', 1), call('pick')], also=[C('ob', '==', 0)],
             subs=[sub(C('t', '==', LOCK), unlock('n2')), sub(C('t', '!=', ICE), [sv('sl', 0)])])]),
 fn('f-gates', 'gates', [sv('q', 0), rep(V('np'), 'j', 'plq'), sv('go', F('q>=np'))], group=G, note='Gates are open when every plate has a boulder or the ninja on it'),
 fn('f-plq', 'plq', [sv('c', V('pl[j]')), sv('q', F('q+max(O[c]>0, pc==c)'))], group=G),
 fn('f-after', 'after', [sv('moves', 1, 'add'), sv('gw', V('go')), call('gates'), call('render'), call('fx')], group=G,
    note='A move happened: count it, gates, pictures, sounds; the stairs win',
    sub=[sub(C('T[pc]', '==', EXIT), [call('win')])]),
]
# ---------------- undo: the state before each move is kept in the list H (len(SNAP) numbers a move)
R_ += [
 fn('f-snap', 'snap', [{'type': 'listAdd', 'list': 'H', 'value': V(v), 'text': ''} for v in SNAP], group='Undo', note='Keep the state before a move'),
 fn('f-unsnap', 'unsnap', [rep(len(SNAP), 'j', 'rmLast')], group='Undo', note='Nothing happened: forget the state kept'),
 fn('f-rmlast', 'rmLast', [{'type': 'listRemove', 'list': 'H', 'which': 'last', 'at': 1}], group='Undo'),
 fn('f-undo', 'undo', [{'type': 'listCount', 'list': 'H', 'into': 'hn'}], group='Undo', note='Take the last move back',
    sub=[sub(C('hn', '>=', len(SNAP)), [sv('base', F(f'hn-{len(SNAP)}'))] + [{'type': 'listGet', 'list': 'H', 'at': F(f'base+{i + 1}'), 'into': v} for i, v in enumerate(SNAP)]
             + [call('unsnap'), call('rebuild'), call('gates'), call('renderNow'), snd('s-undo', 45, channel='ui')],
             otherwise=[snd('s-no', 40, channel='ui'), {'type': 'floatText', 'target': ID('b-undo'), 'text': 'NOTHING TO UNDO', 'color': '#ffd45e', 'size': 24}])]),
]
# ---------------- loading a room: terrain from LT, things from LI, then where each pooled object goes
R_ += [
 fn('f-rebuild', 'rebuild', [rep(NC, 'i', 'cell'), rep(NB, 'k', 'bput'), rep(NK, 'k', 'kput'), rep(V('nu'), 'j', 'uput')], group='Load',
    note='Terrain T, boulders O and keys K from the room and the state (after loading and after undo)'),
 fn('f-cell', 'cell', [{'type': 'listGet', 'list': 'LT', 'at': F('off+i'), 'into': 't'}, sv('T[i]', V('t')), sv('O[i]', 0), sv('K[i]', 0)], group='Load',
    note='listGet straight into T[i] is refused by check (2026-12-20), so through t'),
 fn('f-bput', 'bput', [sv('c', V('bp[k]'))], group='Load', sub=[sub(C('bs[k]', '==', 1), [sv('O[c]', V('k'))]), sub(C('bs[k]', '==', 2), [sv('T[c]', FILLED)])]),
 fn('f-kput', 'kput', [sv('c', V('kp[k]')), sv('K[c]', V('k'))], cond=C('kp[k]', '>', 0), group='Load'),
 fn('f-uput', 'uput', [sv('c', V('du[j]')), sv('T[c]', 1)], group='Load'),
 fn('f-scan', 'scan', [sv('t', V('T[i]'))], group='Load', note='Find the plates, gates, locks, pillars, levers and stairs of the room',
    sub=[sub(C('t', '==', PLATE), [sv('np', 1, 'add'), sv('pl[np]', V('i'))]), sub(C('t', '==', GATE), [sv('ng', 1, 'add'), sv('gt[ng]', V('i'))]),
         sub(C('t', '==', LOCK), [sv('nd', 1, 'add'), sv('dp[nd]', V('i'))]), sub(C('t', '>=', RED), [sv('nrb', 1, 'add'), sv('rb[nrb]', V('i')), sv('rc[nrb]', V('t'))], also=[C('t', '<=', BLUE)]),
         sub(C('t', '==', LEVER), [sv('nl', 1, 'add'), sv('lp[nl]', V('i'))]), sub(C('t', '==', EXIT), [sv('ex', V('i'))])]),
]
place = []
for prefix, cnt, var_, num in (('pl', NP, 'pl', 'np'), ('gt', NG, 'gt', 'ng'), ('dr', ND, 'dp', 'nd'), ('cb', NRB, 'rb', 'nrb'), ('lvr', NLV, 'lp', 'nl')):
    for j in range(1, cnt + 1):
        place.append(sub(C(num, '>=', j), [moveTo(ID(f'{prefix}{j}'), cx(f'{var_}.{j}'), cy(f'{var_}.{j}')), show(ID(f'{prefix}{j}'))], otherwise=[hide(ID(f'{prefix}{j}'))]))
LOAD = [sv('off', F(f'(lv-1)*{NC}')), sv('ioff', F('(lv-1)*10')), sv('wd', F(f'ceil(lv/{WPER})')),
        {'type': 'listGet', 'list': 'PAR', 'at': V('lv'), 'into': 'par'}, {'type': 'listGet', 'list': 'PAR2', 'at': V('lv'), 'into': 'par2'},
        {'type': 'listGet', 'list': 'NM', 'at': V('lv'), 'into': 'nm'}, {'type': 'listGet', 'list': 'TIP', 'at': V('lv'), 'into': 'tip'},
        {'type': 'listGet', 'list': 'LI', 'at': F('ioff+1'), 'into': 'pc'}]
LOAD += [{'type': 'listGet', 'list': 'LI', 'at': F(f'ioff+{1 + k}'), 'into': f'bp.{k}'} for k in range(1, NB + 1)]
LOAD += [{'type': 'listGet', 'list': 'LI', 'at': F(f'ioff+{1 + NB + k}'), 'into': f'kp.{k}'} for k in range(1, NK + 1)]
LOAD += [sv(f'bs.{k}', F(f'bp.{k}>0')) for k in range(1, NB + 1)]
LOAD += [sv(v, 0) for v in ('held', 'nu', 'lev', 'moves', 'won', 'np', 'ng', 'nd', 'nrb', 'nl', 'ex')] + [sv(f'du.{k}', 0) for k in range(1, ND + 1)]
LOAD += [sv('bmc', V('bm[lv]')), {'type': 'listRemove', 'list': 'H', 'which': 'all', 'at': 1}, call('rebuild'), rep(NC, 'i', 'scan'), call('gates'),
         setv(ID('room'), 'n', F('lv-1')), moveTo(ID('goal'), F(f'{BX} + (ex - 1) % {COLS} * {CELL} + 10'), F(f'{BY} + floor((ex - 1) / {COLS}) * {CELL}')), call('renderNow')]
MUS = {w: f'm-{w}' for w in WORLDS}
R_ += [rule('load', {'type': 'start'}, LOAD, group='Load', note='Set the room lv up', sub=place + [sub(C('wd', '==', w), [{'type': 'playMusic', 'music': MUS[w], 'fade': 1}]) for w in WORLDS])]
# ---------------- pictures follow the state: render (animated, after a move) and renderNow (at once)
def render(now):
    acts, subs = [], []
    mv = (lambda t, c, s=0.12: moveTo(t, cx(c), cy(c))) if now else (lambda t, c, s=0.12: glide(t, cx(c), cy(c), s, 'out'))
    if now: acts.append(moveTo(ID('hero'), cx('pc'), cy('pc')))
    else:
        subs.append(sub(C('ev.slide', '==', 1), [glide(ID('hero'), cx('pc'), cy('pc'), 0.3, 'linear')], otherwise=[glide(ID('hero'), cx('pc'), cy('pc'), 0.13, 'out')]))
    for k in range(1, NB + 1):
        b = ID(f'bo{k}')
        if now:
            subs.append(sub(C(f'bs.{k}', '>', 0), [mv(b, f'bp.{k}'), setv(b, 'f', F(f'bs.{k}-1')), show(b)], otherwise=[hide(b)]))
        else:
            subs.append(sub(C(f'bs.{k}', '>', 0), [], subs=[sub(C('ev.bslide', '==', 1), [glide(b, cx(f'bp.{k}'), cy(f'bp.{k}'), 0.3, 'linear')], otherwise=[glide(b, cx(f'bp.{k}'), cy(f'bp.{k}'), 0.13, 'out')])]))
    for k in range(1, NK + 1):
        kk = ID(f'ky{k}')
        if now: subs.append(sub(C(f'kp.{k}', '>', 0), [moveTo(kk, cx(f'kp.{k}'), cy(f'kp.{k}')), show(kk)], otherwise=[hide(kk)]))
        else: subs.append(sub(C(f'kp.{k}', '==', 0), [hide(kk)]))
    for j in range(1, ND + 1):
        subs.append(sub(C('nd', '>=', j), [sv('c', V(f'dp.{j}'))], subs=[sub(C('T[c]', '==', LOCK), [show(ID(f'dr{j}'))], otherwise=[hide(ID(f'dr{j}'))])]))
    for j in range(1, NG + 1):
        subs.append(sub(C('ng', '>=', j), [sv('c', V(f'gt.{j}')), setv(ID(f'gt{j}'), 'f', F('max(go, O[c]>0, pc==c)'))]))
    for j in range(1, NP + 1):
        subs.append(sub(C('np', '>=', j), [sv('c', V(f'pl.{j}')), setv(ID(f'pl{j}'), 'f', F('max(O[c]>0, pc==c)'))]))
    for j in range(1, NRB + 1):
        subs.append(sub(C('nrb', '>=', j), [setv(ID(f'cb{j}'), 'f', F(f'(rc.{j}==15)*2+(rc.{j}==14)*(lev==0)+(rc.{j}==15)*(lev==1)'))]))
    for j in range(1, NLV + 1):
        subs.append(sub(C('nl', '>=', j), [setv(ID(f'lvr{j}'), 'f', V('lev'))]))
    subs.append(sub(C('held', '>', 0), [show(ID('h-key')), show(ID('h-keys'))], otherwise=[hide(ID('h-key')), hide(ID('h-keys'))]))
    return acts, subs
a_, s_ = render(False); R_.append(fn('f-render', 'render', a_, group='Pictures', sub=s_, note='Move the pictures to the state, smoothly'))
a_, s_ = render(True); R_.append(fn('f-rendernow', 'renderNow', a_, group='Pictures', sub=s_, note='Put the pictures where the state says, at once (load, undo)'))
# ---------------- what a move sounds and looks like
R_ += [
 fn('f-fx', 'fx', [], group='Feedback', note='One answer per move, the strongest first',
    sub=[sub(C('ev.fill', '==', 1), [{'type': 'send', 'name': 'sink'}]),
         sub(C('ev.push', '==', 1), [snd('s-push', 70)], subs=[sub(C('kb', '==', k), [{'type': 'spawn', 'prefab': 'puff', 'at': ID(f'bo{k}')}]) for k in range(1, NB + 1)]),
         sub(C('ev.key', '==', 1), [snd('s-key', 70), {'type': 'burst', 'target': ID('hero'), 'color': '#ffd54a', 'count': 14}, {'type': 'floatText', 'target': ID('hero'), 'text': '+KEY', 'color': '#ffd54a', 'size': 30}]),
         sub(C('ev.unlock', '==', 1), [snd('s-unlock', 70), {'type': 'vfx', 'effect': 'reward', 'at': ID('hero'), 'scale': 0.8}]),
         sub(C('ev.lever', '==', 1), [snd('s-lever', 70), {'type': 'shake', 'strength': 3, 'axis': 'up'}]),
         sub(C('ev.slide', '==', 1), [snd('s-slide', 55)]),
         sub(C('ev.bslide', '==', 1), [snd('s-slide', 45, pitch=-3)]),
         sub(C('go', '>', V('gw')), [snd('s-gate', 70), {'type': 'floatText', 'target': ID('hero'), 'text': 'GATE OPEN', 'color': '#bdf3ff', 'size': 26}],
             subs=[sub(C('ng', '>=', j), [{'type': 'spawn', 'prefab': 'ring', 'at': ID(f'gt{j}')}]) for j in range(1, NG + 1)]),
         sub(C('go', '<', V('gw')), [snd('s-gateshut', 60)]),
         sub(C('ev.push', '==', 0), [snd('s-step', 30)], also=[C('ev.slide', '==', 0), C('ev.lever', '==', 0), C('ev.key', '==', 0), C('ev.unlock', '==', 0)])]),
 rule('sink', {'type': 'message', 'name': 'sink'}, [{'type': 'wait', 'seconds': 0.14}, snd('s-fill', 75), {'type': 'shake', 'strength': 4, 'axis': 'up'}], group='Feedback',
      note='A boulder fell into a pit: it shows sunk once it got there',
      sub=[sub(C(f'bs.{k}', '==', 2), [setv(ID(f'bo{k}'), 'f', 1), {'type': 'spawn', 'prefab': 'puff', 'at': ID(f'bo{k}')}], also=[C('kb', '==', k)]) for k in range(1, NB + 1)]),
 fn('f-bump', 'bump', [snd('s-bump', 30)], group='Feedback', note='Nothing moved: a soft knock'),
]
# ---------------- input: swipes, the pad, undo, restart, rooms
DIRS = (('up', 1), ('right', 2), ('down', 3), ('left', 4))
for w_, dn in DIRS:
    R_.append(rule(f'sw-{w_}', {'type': 'swipe', 'direction': w_}, [call('move', dn)], C('won', '==', 0), group='Input'))
    R_.append(rule(f'pad-{w_}', {'type': 'tapObject', 'target': ID(f'pad-{w_}')}, [call('move', dn), {'type': 'effect', 'target': ID(f'pad-{w_}'), 'kind': 'pop', 'seconds': 0.15}], C('won', '==', 0), group='Input'))
R_ += [rule('undo-btn', {'type': 'tapObject', 'target': TAG('b-undo'), 'key': 'KeyE'}, [call('undo')], C('won', '==', 0), group='Input', note='E on a keyboard'),
       rule('restart-btn', {'type': 'tapObject', 'target': TAG('b-restart'), 'key': 'KeyR'}, [snd('s-click', 50, channel='ui'), {'type': 'restartScene'}], C('won', '==', 0), group='Input'),
       rule('menu-btn', {'type': 'tapObject', 'target': TAG('b-menu'), 'key': 'Escape'}, [snd('s-click', 50, channel='ui'), goto('select')], group='Input')]
# ---------------- winning a room
R_ += [
 fn('f-win', 'win', [sv('won', 1), sv('stars', F('1+(moves<=par2)+(moves<=par)')), sv('prevst', V('st[lv]')), sv('st[lv]', F('max(st[lv], stars)')),
                     sv('unl', F(f'min({NL}, max(unl, lv+1))')), snd('j-clear', 80, duck=True), {'type': 'burst', 'target': ID('hero'), 'color': '#ffe27a', 'count': 30},
                     {'type': 'send', 'name': 'won'}], group='Win', note='Stars: 3 at the fewest moves, 2 up to par2, else 1; best moves and the next room are kept on the phone',
    sub=[sub(C('bm[lv]', '==', 0), [sv('bm[lv]', V('moves'))]), sub(C('moves', '<', V('bm[lv]')), [sv('bm[lv]', V('moves'))])]),
 rule('won', {'type': 'message', 'name': 'won'}, [{'type': 'wait', 'seconds': 0.2}, moveTo(ID('cheer'), cx('pc'), cy('pc')), hide(ID('hero')), show(ID('cheer')),
       {'type': 'effect', 'target': ID('cheer'), 'kind': 'pop', 'seconds': 0.3}, sv('bmc', V('bm[lv]')), {'type': 'wait', 'seconds': 0.7},
       setv(ID('ws1'), 'f', 1), setv(ID('ws2'), 'f', F('stars>=2')), setv(ID('ws3'), 'f', F('stars>=3')),
       {'type': 'openScreen', 'screen': 'win', 'pause': False}], group='Win',
      sub=[sub(C('lv', '>=', NL), [{'type': 'setText', 'target': ID('w-next-t'), 'text': 'FINISH'}])]),
 rule('w-next', {'type': 'tapObject', 'target': TAG('b-next'), 'key': 'Enter'}, [snd('s-click', 50, channel='ui')], C('won', '==', 1), group='Win',
      sub=[sub(C('lv', '<', NL), [sv('lv', 1, 'add'), {'type': 'restartScene'}], otherwise=[goto('end')])]),
 rule('w-again', {'type': 'tapObject', 'target': TAG('b-again')}, [snd('s-click', 50, channel='ui'), {'type': 'restartScene'}], C('won', '==', 1), group='Win'),
 rule('w-rooms', {'type': 'tapObject', 'target': TAG('b-rooms')}, [snd('s-click', 50, channel='ui'), goto('select')], C('won', '==', 1), group='Win'),
]
# ---------------- the screen around the board
def button(id, x, y, w, h, word, tag, size=22, **k):
    return [obj(id, x, y, w, h, sl('panel', 24), tags=[tag], fixed=True, **k), T(id + '-t', x + w / 2, y + h / 2 - size * 0.55, word, size, '#fff3dc', tags=[tag], fixed=True, **k)]
HUD = [obj('hud-bg', 0, 0, 720, 146, sl('panel-dark', 16), fixed=True, anchor='top', name='Top bar'),
       *button('b-menu', 12, 18, 148, 70, 'ROOMS', 'b-menu', 23, anchor='top-left'),
       T('h-num', 436, 18, 'ROOM {lv}', 23, '#ffd45e', fixed=True, anchor='top'),
       T('h-name', 436, 50, '{nm}', 24, '#fff3dc', fixed=True, anchor='top'),
       T('h-tip', 360, 96, '{tip}', 26, '#e8dcc8', fixed=True, anchor='top', font='Fredoka', outline=None)]
BOT = 958
HUD += [obj('bot-bg', 0, BOT, 720, 1280 - BOT, sl('panel-dark', 16), fixed=True, anchor='bottom', name='Bottom bar'),
        T('h-moves', 30, BOT + 26, 'MOVES {moves}', 23, '#fff3dc', 'left', fixed=True, anchor='bottom'),
        obj('h-star', 520, BOT + 14, 42, 42, img('star'), fixed=True, anchor='bottom'),
        T('h-par', 570, BOT + 24, '{par}', 24, '#ffd45e', 'left', fixed=True, anchor='bottom'),
        obj('h-key', 300, BOT + 20, 60, 40, img('key-icon'), fixed=True, anchor='bottom', visible=False),
        T('h-keys', 366, BOT + 26, 'x{held}', 23, '#ffd54a', 'left', fixed=True, anchor='bottom', visible=False, tags=['keyhud'])]
PAD = 96; PX0 = 360 - PAD // 2; PY0 = BOT + 72
for w_, x_, y_ in (('up', PX0, PY0), ('left', PX0 - PAD - 6, PY0 + PAD + 2), ('right', PX0 + PAD + 6, PY0 + PAD + 2), ('down', PX0, PY0 + PAD + 2)):
    HUD.append(obj(f'pad-{w_}', x_, y_, 91, 91, img(f'pad-{w_}'), fixed=True, anchor='bottom', tags=['pad'], name=f'Pad {w_}'))
HUD += button('b-undo', 14, BOT + 140, 190, 90, 'UNDO', 'b-undo', 23, anchor='bottom') + button('b-restart', 516, BOT + 140, 190, 90, 'RESTART', 'b-restart', 23, anchor='bottom')
# the win screen (over the game)
WIN = [obj('w-dim', 0, 0, 720, 1280, {'kind': 'rect', 'color': '#0c0a0e'}, opacity=0.55, fixed=True, screen='win', name='Dim'),
       obj('w-panel', 90, 330, 540, 560, sl('panel', 24), fixed=True, screen='win', anchor='center'),
       T('w-title', 360, 380, 'ROOM CLEAR!', 30, '#ffd45e', fixed=True, screen='win', anchor='center')]
for k in (1, 2, 3):
    WIN.append(obj(f'ws{k}', 360 - 150 + (k - 1) * 105, 440 + (12 if k != 2 else 0), 90, 90, img('star-off', frames=['star'], frameBy='f'), values={'f': 0}, fixed=True, screen='win', anchor='center'))
WIN += [T('w-moves', 360, 566, 'Moves {moves}    Best {bmc}', 30, '#fff3dc', fixed=True, screen='win', anchor='center', font='Fredoka'),
        T('w-par', 360, 606, 'Fewest possible: {par}', 26, '#e8dcc8', fixed=True, screen='win', anchor='center', font='Fredoka', outline=None),
        *button('w-next', 200, 650, 320, 96, 'NEXT ROOM', 'b-next', 24, screen='win', anchor='center'),
        *button('w-again', 110, 770, 236, 84, 'REPLAY', 'b-again', 23, screen='win', anchor='center'),
        *button('w-rooms', 374, 770, 236, 84, 'ROOMS', 'b-rooms', 23, screen='win', anchor='center')]
PREF = [obj('puff', 0, 0, 96, 96, img(PUFF[0], frames=PUFF[1:], fps=14, once=True), behaviors=[{'type': 'lifetime', 'seconds': 0.42}], z=5, name='Dust puff'),
        obj('ring', 0, 0, 96, 96, img(RING[0], frames=RING[1:], fps=10, once=True), behaviors=[{'type': 'lifetime', 'seconds': 0.4}], z=5, name='Ring')]
# ---------------- lessons: shown the first time a room that brings something new is played (levels.py: lesson)
TUT = []
for n, L in enumerate(LEVELS, 1):
    if 'lesson' not in L: continue
    ls = L['lesson']; steps = []
    for k, x in enumerate([ls] + ls.get('more', [])):
        st = {'id': 'abc'[k], 'text': x['text'], 'why': x['why']}
        if x.get('target'): st['target'] = ID(x['target'])
        if x.get('gesture'): st['gesture'] = x['gesture']
        steps.append(st)
    TUT.append({'id': ls['id'], 'start': 'action', 'steps': steps})
    R_.append(rule(f'lesson-{n}', {'type': 'start'}, [{'type': 'wait', 'seconds': 0.3}, {'type': 'tutorial', 'name': ls['id'], 'op': 'start'}], C('lv', '==', n), group='Lessons'))
assert len(TUT) <= 8, 'check allows at most 8 tutorials in a scene: join lessons (levels.py, more=)'
p['scenes'].append({'id': 'play', 'name': 'Play', 'width': 720, 'height': 1280, 'background': '#1a1416', 'music': None, 'gravity': 0,
                    'objects': O_ + HUD + WIN, 'prefabs': PREF, 'rules': R_, 'tutorials': TUT})
