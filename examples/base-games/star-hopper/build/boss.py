# ================= King Gloop, the boss of the last level (run inside build.py, before play.py)
# He waits 2.5 s, then walks the hall back and forth, hopping. Land on his head three times. After a hit he glows
# (1.5 s: he cannot be hurt, and his touch is harmless from above) and drops two blue slimes. From the second hit on
# he opens his mouth every 3 s (a 0.8 s warning: orange flash) and spits a fireball each way along the floor (jump
# them); with one life left he also spits a fan of three upward. Beaten, he melts away and the exit flag appears.
# (No speed-up: setBehavior on his patrol speed made him jump to another place; see TRIAL-REPORT.md.)
BOSS_W, BOSS_H = 138, 158


def boss_objects(n, L, O, PF, pre):
    rows = L['rows']; W = len(rows[0]) * 60
    x0 = 60 * 2
    dist = W - 60 - BOSS_W - x0 + 18          # his right edge reaches the right wall: no safe corner
    O.append(obj(pre + 'boss', x0, 540 - BOSS_H, BOSS_W, BOSS_H, img(E_BOSS[0]), tags=['boss'], hitboxInset=10, values={'state': 0, 'inv': 0},
                 name='King Gloop', shadow=True,
                 behaviors=[{'type': 'patrol', 'axis': 'x', 'distance': dist, 'speed': 120, 'onlyIn': [1]},
                            {'type': 'animate', 'repeat': 'loop', 'ease': 'smooth', 'onlyIn': [1],
                             'keys': [{'t': 0, 'x': 0, 'y': 0, 'angle': 0, 'scale': 1, 'opacity': 1}, {'t': 0.3, 'x': 0, 'y': -30, 'angle': -5, 'scale': 1, 'opacity': 1},
                                      {'t': 0.6, 'x': 0, 'y': 0, 'angle': 0, 'scale': 1, 'opacity': 1}, {'t': 0.75, 'x': 0, 'y': 0, 'angle': 0, 'scale': 1, 'opacity': 1}]}]))
    O.append(obj(pre + 'bossbar-back', 440, 662, 400, 28, rect('#3b2a1a', radius=12), fixed=True, anchor='bottom', name='Boss bar (back)'))
    O.append(obj(pre + 'bossbar', 446, 667, 388, 18, {'kind': 'bar', 'variable': 'bhp', 'max': 3, 'color': '#c86bff', 'back': '#2a1f30'}, fixed=True, anchor='bottom', name='Boss bar'))
    O.append(T(pre + 'bossname', 640, 620, 'KING GLOOP', 32, '#f2c6ff', fixed=True, anchor='bottom', font=TITLEFONT, outline='#3b2a1a'))
    PF.append(obj(pre + 'bfire', 0, 0, 40, 44, img('e-fireball'), tags=['hazard', 'fireball'], hitboxInset=6, glow='#ff7a1a',
                  behaviors=[{'type': 'lifetime', 'seconds': 6}], name='Boss fireball'))
    PF.append(obj(pre + 'minion', 0, 0, 62, 41, img(E_SLIMEB[0], frames=[E_SLIMEB[1]], fps=4, flip=True), tags=['enemy'], values={'k': ord('b')}, hitboxInset=5,
                  behaviors=[{'type': 'body', 'gravity': True, 'solidTag': 'ground', 'bounce': 0, 'edges': 'none', 'oneWay': False},
                             {'type': 'patrol', 'axis': 'x', 'distance': 360, 'speed': 140}], name='Little gloop'))


def boss_rules(n, L, pre):
    B = ID(pre + 'boss'); G = 'Boss'
    face = lambda i: {'type': 'setImage', 'target': B, 'asset': E_BOSS[i]}
    R = [rule(pre + 'bstart', {'type': 'start'}, [sv('bhp', 3), sv('bph', 1), wait(2.5), setv(B, 'state', 1), snd('s-roar', 90), {'type': 'shake', 'strength': 6}],
              group=G, note='King Gloop waits while the name shows, then comes'),
         rule(pre + 'bstomp', touch(TAG('player'), TAG('boss'), **{'from': 'above'}),
              [setv('second', 'inv', 1), sv('bhp', 1, 'subtract'), {'type': 'push', 'target': 'first', 'vx': 0, 'vy': -1150}, face(2),
               {'type': 'flash', 'target': 'second', 'color': '#ffffff', 'seconds': 0.5}, {'type': 'shake', 'strength': 14}, snd('boom', 70), snd('s-roar', 90),
               burst('second', '#d88cff', 30), {'type': 'feedback', 'event': 'hit', 'target': 'second', 'strength': 1.5}],
              C('inv', '==', 0, of='second'), also=[C('won', '==', 0), C('bhp', '>', 0)], group=G,
              note='A hit: he flashes, glows for 1.5 s and drops two little gloops',
              sub=[sub(C('bhp', '<=', 0), [call('bossdown')],
                       otherwise=[{'type': 'spawn', 'prefab': pre + 'minion', 'at': B, 'count': 2, 'scatter': 120}, ftext(B, f'OUCH!', '#f2c6ff', 44),
                                  wait(1.5), face(0), setv(B, 'inv', 0)])]),
         rule(pre + 'bside', touch(TAG('player'), TAG('boss'), phase='stay', every=0.2), [call('hurt')], C('inv', '==', 0, of='second'), group=G,
              note='Touching him hurts while he is not glowing (checked again and again: standing inside him is no hiding place)'),
         rule(pre + 'battack', {'type': 'eachEvery', 'target': TAG('boss'), 'seconds': 3.0},
              [face(1), {'type': 'flash', 'target': 'first', 'color': '#ff9a3c', 'seconds': 0.8}, snd('magic', 60), wait(0.8),
               {'type': 'shoot', 'from': B, 'prefab': pre + 'bfire', 'pattern': 'single', 'count': 1, 'direction': 180, 'spread': 10, 'speed': 330},
               {'type': 'shoot', 'from': B, 'prefab': pre + 'bfire', 'pattern': 'single', 'count': 1, 'direction': 0, 'spread': 10, 'speed': 330},
               snd('whoosh', 60), wait(0.4)],
              C('state', '==', 1, of='first'), also=[C('bhp', '<=', 2), C('bhp', '>', 0), C('inv', '==', 0, of='first')], group=G,
              note='After the first hit: a warning (mouth open, orange flash), then a fireball each way along the floor; the last phase adds a fan upward',
              sub=[sub(C('bhp', '==', 1), [{'type': 'shoot', 'from': B, 'prefab': pre + 'bfire', 'pattern': 'spread', 'count': 3, 'direction': -90, 'spread': 100, 'speed': 300}]),
                   sub(C('inv', '==', 0, of='first'), [face(0)])]),
         fn(pre + 'bossdown', 'bossdown',
            [setv(B, 'state', 2), face(2), snd('boom', 90), {'type': 'shake', 'strength': 20}, {'type': 'slowMotion', 'amount': 0.4, 'seconds': 0.8},
             burst(B, '#d88cff', 50), destroy(TAG('enemy')), destroy(TAG('fireball')), wait(1.0), {'type': 'effect', 'target': B, 'kind': 'dissolve', 'seconds': 1.0},
             wait(1.0), show(ID(pre + 'exit')), show(ID(pre + 'goal')), effect(ID(pre + 'exit'), 'pop', 0.5), burst(ID(pre + 'exit'), '#ffe066', 40), snd('powerup', 80),
             ftext(ID(pre + 'exit'), 'THE WAY HOME IS OPEN!', '#ffe066', 40), hide(ID(pre + 'bossbar')), hide(ID(pre + 'bossbar-back')), hide(ID(pre + 'bossname'))],
            group=G, note='Beaten: he melts away, his slimes and fireballs go, the flag appears')]
    return R
