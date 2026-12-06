# Builds the B2 navigation demo "Narrow Ways" on top of `node scripts/game.mjs new blank <file>`.
# Usage: python3 make-narrow-ways.py <file.json>   (the file made by `game.mjs new blank`; rewritten in place)
import json, sys
path = sys.argv[1]
p = json.load(open(path))
p['meta'].update({'name': 'Narrow Ways', 'background': '#141a22'})
p['app'].update({'appId': 'com.bazisaz.narrowways'})
p['variables'] = [{'name': 'score', 'initial': 0, 'saved': False}, {'name': 'best', 'initial': 0, 'saved': True},
                  {'name': 'lives', 'initial': 3, 'saved': False}, {'name': 'hurt', 'initial': 0, 'saved': False}]
rect = lambda color, r=6, shade=False: {'kind': 'rect', 'color': color, 'radius': r, **({'shade': True} if shade else {})}
text = lambda t, size, color='#ffffff', align='center': {'kind': 'text', 'text': t, 'color': color, 'size': size, 'weight': 'bold', 'align': align}
def obj(id, x, y, w, h, visual, tags=(), behaviors=(), **more):
    return {'id': id, 'name': id, 'x': x, 'y': y, 'width': w, 'height': h, 'visual': visual, 'tags': list(tags), 'visible': True, 'behaviors': list(behaviors), **more}
body = lambda: {'type': 'body', 'gravity': False, 'solidTag': 'wall', 'bounce': 0, 'edges': 'stop', 'oneWay': False}
def chaser(speed):
    # chase.fit: the way must fit this enemy's own width and height (B2). Waits at the nearest reachable place when none does.
    return {'type': 'chase', 'targetTag': 'player', 'speed': speed, 'avoidTag': 'wall', 'fit': True, 'space': 6}
W, H = 720, 1280

start = {'id': 'start', 'name': 'Start', 'width': W, 'height': H, 'background': '#141a22', 'music': 'music:happy', 'gravity': 0, 'sky': 'none',
         'objects': [
             obj('title', 360, 300, 0, 0, text('NARROW WAYS', 84, '#ffd23f'), fixed=True),
             obj('sub1', 360, 430, 0, 0, text('Small imps slip through narrow gaps.', 30, '#ef9a9a'), fixed=True),
             obj('sub2', 360, 480, 0, 0, text('Big brutes must find a wide way round.', 30, '#ce93d8'), fixed=True),
             obj('sub3', 360, 530, 0, 0, text('The gold door opens and shuts.', 30, '#ffe082'), fixed=True),
             obj('play', 210, 700, 300, 120, rect('#43a047', 30, True), ['btn-play'], fixed=True),
             obj('play-word', 360, 730, 0, 0, text('PLAY', 56), ['btn-play'], fixed=True),
             obj('best-text', 360, 900, 0, 0, text('Best {best}', 36, '#b0bec5'), fixed=True),
         ], 'prefabs': [],
         'rules': [{'id': 'go', 'when': {'type': 'tapObject', 'target': {'by': 'tag', 'tag': 'btn-play'}, 'key': 'Enter'}, 'condition': None, 'then': [{'type': 'playSound', 'sound': 'click'}, {'type': 'resetVariables'}, {'type': 'goToScene', 'scene': 'arena'}]}]}

walls = []
def row(prefix, y, gaps, h=40):
    x = 0
    for i, (gx, gw) in enumerate(gaps + [(W, 0)]):
        if gx > x: walls.append(obj(f'{prefix}{i}', x, y, gx - x, h, rect('#546e7a', 4, True), ['wall']))
        x = gx + gw
# Row A: a narrow gap (70 px: imps only) and a wide one (230 px: everyone).
row('a', 380, [(90, 70), (430, 230)])
# Row B: a narrow gap at the right (70 px) and the door's opening (240 px, the gold door shuts it).
row('b', 760, [(130, 240), (590, 70)])
door = obj('door', 130, 760, 240, 40, rect('#ffb300', 4, True), ['wall'])
pillars = [obj('p1', 250, 560, 60, 80, rect('#455a64', 6, True), ['wall']), obj('p2', 520, 940, 60, 80, rect('#455a64', 6, True), ['wall'])]
player = obj('player', 320, 1080, 72, 72, rect('#42a5f5', 18, True), ['player'],
             [body(), {'type': 'steer', 'speed': 300, 'control': 'stick', 'upTag': '', 'downTag': '', 'leftTag': '', 'rightTag': '', 'face': False}])
def imp(id, x, y): return obj(id, x, y, 40, 40, rect('#ef5350', 12), ['enemy', 'imp'], [body(), chaser(170)])
def brute(id, x, y): return obj(id, x, y, 130, 130, rect('#ab47bc', 20, True), ['enemy', 'brute'], [body(), chaser(115)])
gates = [obj('spawn-left', 60, 40, 10, 10, rect('#000000', 0), ['spawn-point'], visible=False), obj('spawn-right', 600, 40, 10, 10, rect('#000000', 0), ['spawn-point'], visible=False)]
hud = [obj('score-text', 24, 24, 0, 0, text('Score {score}', 34, '#ffffff', 'left'), fixed=True),
       obj('lives-text', 696, 24, 0, 0, text('Lives {lives}', 34, '#ff8a80', 'right'), fixed=True)]
lose = 'lose-life'
arena = {'id': 'arena', 'name': 'Arena', 'width': W, 'height': H, 'background': '#1c2833', 'music': 'music:happy', 'gravity': 0, 'sky': 'none',
         'objects': walls + [door] + pillars + [player, imp('imp1', 120, 120), imp('imp2', 520, 150), brute('brute1', 280, 80)] + gates + hud,
         'prefabs': [imp('imp', 0, 0), brute('brute', 0, 0)],
         'rules': [
             {'id': 'door-shut', 'group': 'Door', 'note': 'The door shuts for 3 s, then opens for 3 s', 'when': {'type': 'every', 'seconds': 6}, 'condition': None,
              'then': [{'type': 'show', 'target': {'by': 'id', 'id': 'door'}}, {'type': 'wait', 'seconds': 3}, {'type': 'hide', 'target': {'by': 'id', 'id': 'door'}}]},
             {'id': 'score', 'when': {'type': 'every', 'seconds': 1}, 'condition': None, 'then': [{'type': 'setVariable', 'name': 'score', 'op': 'add', 'amount': 1}]},
             {'id': 'more-imps', 'group': 'Waves', 'when': {'type': 'every', 'seconds': 5}, 'condition': None,
              'then': [{'type': 'spawn', 'prefab': 'imp', 'at': {'by': 'tag', 'tag': 'spawn-point'}, 'maxAlive': 8}]},
             {'id': 'more-brutes', 'group': 'Waves', 'when': {'type': 'every', 'seconds': 12}, 'condition': None,
              'then': [{'type': 'spawn', 'prefab': 'brute', 'at': {'by': 'id', 'id': 'spawn-right'}, 'maxAlive': 3}]},
             {'id': 'touch', 'group': 'Lives', 'when': {'type': 'touch', 'a': {'by': 'tag', 'tag': 'player'}, 'b': {'by': 'tag', 'tag': 'enemy'}}, 'condition': {'name': 'hurt', 'op': '==', 'value': 0},
              'then': [{'type': 'setVariable', 'name': 'hurt', 'op': 'set', 'amount': 1}, {'type': 'setVariable', 'name': 'lives', 'op': 'subtract', 'amount': 1},
                       {'type': 'flash', 'target': {'by': 'id', 'id': 'player'}, 'color': '#ff3b47', 'seconds': 0.5}, {'type': 'playSound', 'sound': 'hit'}, {'type': 'shake', 'strength': 10},
                       {'type': 'destroy', 'target': 'second'}, {'type': 'wait', 'seconds': 1.2}, {'type': 'setVariable', 'name': 'hurt', 'op': 'set', 'amount': 0}]},
             {'id': 'over', 'group': 'Lives', 'when': {'type': 'variable', 'name': 'lives', 'op': '<=', 'value': 0}, 'condition': None,
              'then': [{'type': 'setVariable', 'name': 'best', 'op': 'max', 'amount': {'variable': 'score'}}, {'type': 'playSound', 'sound': 'lose'}, {'type': 'goToScene', 'scene': 'game-over'}]},
         ]}
over = {'id': 'game-over', 'name': 'Game over', 'width': W, 'height': H, 'background': '#1d1d2b', 'music': None, 'gravity': 0, 'sky': 'none',
        'objects': [obj('over-title', 360, 420, 0, 0, text('GAME OVER', 88, '#ffd23f'), fixed=True),
                    obj('over-score', 360, 560, 0, 0, text('Score {score}   Best {best}', 40), fixed=True),
                    obj('again-btn', 180, 700, 360, 120, rect('#43a047', 30, True), ['btn-again'], fixed=True),
                    obj('again', 360, 730, 0, 0, text('PLAY AGAIN', 48), ['btn-again'], fixed=True)],
        'prefabs': [], 'rules': [{'id': 'again', 'when': {'type': 'tapObject', 'target': {'by': 'tag', 'tag': 'btn-again'}, 'key': 'Enter'}, 'condition': None, 'then': [{'type': 'resetVariables'}, {'type': 'goToScene', 'scene': 'arena'}]}]}
p['scenes'] = [start, arena, over]
p['startScene'] = 'start'
json.dump(p, open(path, 'w'), ensure_ascii=False, indent=1)
print('wrote', path)
