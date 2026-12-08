# Writes the ten visual-effects recipes (milestone 2, D) into docs/agents/recipes.json (replacing earlier vfx-* ones).
# Run: python3 scripts/vfx/recipes.py && npm run learning
import json, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
path = root / 'docs/agents/recipes.json'
book = json.loads(path.read_text())
S = 'level-1'
PLAYER = 'بازیکن'
def obj(i, x, y, w, h, color, tags=(), behaviors=(), **more):
    o = {'id': i, 'name': i.capitalize(), 'x': x, 'y': y, 'width': w, 'height': h, 'visual': {'kind': 'rect', 'color': color, 'radius': 14}, 'tags': list(tags), 'behaviors': list(behaviors)}
    o.update(more)
    return o
def ref(i): return {'by': 'id', 'id': i}
def tag(t): return {'by': 'tag', 'tag': t}
def add(name, initial=0): return ['add_value', {'name': name, 'initial': initial}]
def put(o): return ['add_object', {'scene': S, 'object': o}]
def prefab(o): return ['add_prefab', {'scene': S, 'prefab': o}]
def rule(when, then, **more): return ['add_rule', {'scene': S, 'rule': {'when': when, 'then': then, **more}}]
def count(n): return {'type': 'setVariable', 'name': n, 'op': 'add', 'amount': 1}
dark = ['change_scene', {'scene': S, 'changes': {'gravity': 0, 'sky': None, 'background': '#141826'}}]
mover = lambda vx, vy=0, edge='wrap': {'type': 'mover', 'vx': vx, 'vy': vy, 'speedVariable': '', 'atEdge': edge}
SRC = 'The BLINKSTRIKE engine evaluation (blinkstrike/docs/08-ENGINE-EVALUATION.md: "no line/segment visual or afterimage effect", "a streak or afterimage along the blink"); milestone 2, D.'
R = []
R.append({
 'id': 'vfx-dash-trail', 'title': 'Dash trail: a ribbon of light behind a fast move',
 'use': 'A hero that dashes, a thrown blade, a comet: a continuous ribbon that narrows and fades behind it, only while it moves.',
 'learnedFrom': SRC,
 'experience': 'Speed you can see: the path of the move hangs in the air for a moment, so a dash reads as fast even in a still frame.',
 'how': ['The `streak` behavior on the moving object: colour, endColor (its tail), width at the object, seconds (its length in time), when "moving" (or "dashing" for a dash behavior, "fast" above a speed).', 'A `vfx` "dash" at the start of the move adds a puff behind it.', 'The ribbon is the same at any frame rate and never draws a line across the screen after a teleport.'],
 'customize': ['A shorter `seconds` (0.12) for a snappy flick, longer (0.4) for a heavy sweep.', 'blend "normal" on a light background (glowing "add" fades out on white).'],
 'mistakes': ['A streak with when "always" on every spawned enemy: ribbons everywhere hide the play (and past 24 the newest are not drawn).'],
 'calls': [dark, add('dashes'), put(obj('hero', 100, 600, 80, 80, '#4fc3f7', [PLAYER], [mover(420), {'type': 'streak', 'color': '#7fe7ff', 'endColor': '#2a6cff', 'width': 22, 'seconds': 0.25, 'when': 'moving', 'blend': 'add'}])),
           rule({'type': 'every', 'seconds': 1}, [{'type': 'vfx', 'effect': 'dash', 'at': ref('hero'), 'angle': 180}, count('dashes')])],
 'tips': ['observe_playtest "vfx.trailList" shows the ribbon: samples kept, pieces drawn, the longest piece.'],
 'test': {'seconds': 2.5, 'expect': [{'value': 'dashes', 'atLeast': 2}]},
})
R.append({
 'id': 'vfx-blink-afterimage', 'title': 'Blink: a beam along the path and afterimages behind',
 'use': 'A teleport or blink: a narrowing beam from where it was to where it lands, and fading copies of the hero along fast moves.',
 'learnedFrom': SRC,
 'experience': 'The blink reads as one sharp stroke of light from A to B instead of a jump cut.',
 'how': ['Play `vfx` "blink" with `at` the hero and `toward` the landing point BEFORE moving it: the beam runs from where it is to where it goes.', 'Then move it (moveTo, glide).', 'The `afterimage` behavior leaves copies of the hero while it moves fast (when "fast", speed 900), each fading in `fade` seconds; a picture\'s copies show its animation frame.'],
 'customize': ['color "" keeps the hero\'s own colours in its afterimages; a tint (cyan) reads as energy.'],
 'mistakes': ['Playing the beam after the move: it then starts at the landing point and has nowhere to go.'],
 'calls': [dark, add('blinks'), put(obj('hero', 100, 600, 80, 80, '#4fc3f7', [PLAYER], [{'type': 'afterimage', 'every': 0.03, 'fade': 0.25, 'count': 6, 'color': '#7fe7ff', 'alpha': 0.5, 'when': 'fast', 'speed': 900}])),
           put(obj('spot', 500, 600, 40, 40, '#2a3350')),
           rule({'type': 'every', 'seconds': 1}, [{'type': 'vfx', 'effect': 'blink', 'at': ref('hero'), 'toward': ref('spot')}, {'type': 'glide', 'target': ref('hero'), 'x': 480, 'y': 580, 'seconds': 0.12, 'ease': 'smooth'}, count('blinks')])],
 'test': {'seconds': 2.5, 'expect': [{'value': 'blinks', 'atLeast': 2}]},
})
R.append({
 'id': 'vfx-directional-slash', 'title': 'Directional slash: the swing faces the enemy',
 'use': 'A melee attack: a swept arc of light from the attacker toward its target, matching the direction of the hit.',
 'learnedFrom': SRC,
 'experience': 'The player sees which way the blow went; the arc and the hit agree.',
 'how': ['`vfx` "slash" with `at` the attacker and `toward` the target: the arc is centred on the line from one to the other.', 'Keep its radius near the attack\'s real reach (`scale`): it is only a picture, never the hit area; a bigger arc promises hits that do not land.', 'With no `toward`, it faces the way the attacker moves, else the way it faces.'],
 'customize': ['"slashHeavy" for a finisher (wider, a second arc, a light shake).', 'style "pixel" or "retro" for a hard-edged arc.'],
 'calls': [dark, add('swings'), put(obj('hero', 300, 700, 80, 80, '#4fc3f7', [PLAYER])), put(obj('enemy', 420, 560, 80, 80, '#ef5350', ['enemy'])),
           rule({'type': 'every', 'seconds': 0.8}, [{'type': 'vfx', 'effect': 'slash', 'at': ref('hero'), 'toward': ref('enemy'), 'scale': 1.3}, count('swings')])],
 'test': {'seconds': 2.5, 'expect': [{'value': 'swings', 'atLeast': 3}]},
})
R.append({
 'id': 'vfx-layered-hit', 'title': 'Layered hit: flash, sparks, ring, shake and sound as one effect',
 'use': 'Every hit on an enemy: one named effect of the game that composes the library\'s heavy hit with the game\'s own sound.',
 'learnedFrom': SRC,
 'experience': 'Each hit lands: a white pop, sparks away from the attacker, a ring, a tiny freeze and a sound, together and in proportion.',
 'how': ['set_effect makes a named effect: `preset` "hitHeavy" (flash, sparks, ring, 0.06 s hit-stop, shake), `color` the enemy\'s, and `parts` adding a sound.', 'The rule plays it by id with `from` the attacker, so the sparks fly away from the blow.', 'Under reduced motion its shake and hit-stop are left out by themselves.'],
 'customize': ['"hit" for ordinary hits and "hitCritical" for rare ones: heavy feedback on every hit gets tiring.'],
 'calls': [dark, ['set_effect', {'effect': {'id': 'enemyHit', 'preset': 'hitHeavy', 'color': '#ff5a5f', 'parts': [{'kind': 'sound', 'sound': 'hit'}], 'about': 'Every hit on an enemy.'}}],
           put(obj('hero', 315, 900, 90, 90, '#4fc3f7', [PLAYER])), put(obj('enemy', 315, 300, 90, 90, '#ef5350', ['enemy'], health=50)),
           rule({'type': 'tapObject', 'target': tag('enemy')}, [{'type': 'damage', 'target': 'first', 'amount': 1}, {'type': 'vfx', 'effect': 'enemyHit', 'at': 'first', 'from': ref('hero')}, count('score')])],
 'test': {'seconds': 3, 'tapEvery': 0.5, 'tapAt': {'x': 360, 'y': 345}, 'expect': [{'value': 'score', 'atLeast': 2}]},
})
R.append({
 'id': 'vfx-projectile-impact', 'title': 'Projectile impact on the surface it hits',
 'use': 'Shots hitting walls or enemies: a small splash on the hit surface, sparks flying back along the shot.',
 'learnedFrom': SRC,
 'how': ['On the touch of a shot and a wall: `vfx` "impact" with `at` the wall, `from` the shot and `place` "contact": it sits on the wall\'s edge where the shot met it and its sparks fly back.', 'Destroy the shot after the effect (the effect plays where it was).'],
 'calls': [dark, add('impacts'), put(obj('hero', 315, 1000, 90, 90, '#4fc3f7', [PLAYER])), put(obj('wall', 160, 200, 400, 60, '#5c6bc0', ['wall'])),
           prefab(obj('shot', 0, 0, 20, 40, '#ffe27a', ['shot'], [mover(0, -900, 'remove')])),
           rule({'type': 'every', 'seconds': 0.4}, [{'type': 'spawn', 'prefab': 'shot', 'at': ref('hero')}]),
           rule({'type': 'touch', 'a': tag('shot'), 'b': tag('wall')}, [{'type': 'vfx', 'effect': 'impact', 'at': 'second', 'from': 'first', 'place': 'contact'}, {'type': 'destroy', 'target': 'first'}, count('impacts')])],
 'test': {'seconds': 3, 'expect': [{'value': 'impacts', 'atLeast': 3}]},
})
R.append({
 'id': 'vfx-enemy-death', 'title': 'Enemy defeat: burst in its colour, then gone',
 'use': 'An enemy destroyed: a glow, pieces of its colour thrown out and falling, a ring, soft smoke.',
 'learnedFrom': SRC,
 'how': ['Play `vfx` "defeat" with `color` the enemy\'s colour BEFORE destroying it (or at its place): the effect needs its position.', 'Its pieces fall with gravity and are gone within 0.8 s; nothing they do touches the game.'],
 'calls': [dark, put(obj('hero', 315, 1000, 90, 90, '#4fc3f7', [PLAYER])), put(obj('enemy', 315, 300, 90, 90, '#ef5350', ['enemy'])),
           rule({'type': 'tapObject', 'target': tag('enemy')}, [{'type': 'vfx', 'effect': 'defeat', 'at': 'first', 'color': '#ef5350'}, {'type': 'destroy', 'target': 'first'}])],
 'test': {'seconds': 2, 'tapEvery': 0.5, 'tapAt': {'x': 360, 'y': 345}, 'expect': [{'group': 'enemy', 'is': 0}]},
})
R.append({
 'id': 'vfx-boss-warning', 'title': 'Boss warning, then the slam',
 'use': 'A big attack: red rings close in where it will land, then the slam (a shockwave, debris, a shake). The warning is critical: never dropped by the effect budget.',
 'learnedFrom': SRC,
 'experience': 'The player sees the danger before it lands and has time to move.',
 'how': ['A sequence: `vfx` "warning" (0.6 s of closing rings, critical priority), wait as long as the warning, then the hit and `vfx` "bigImpact".', 'Effects started by a sequence step belong to it: stop or restart the sequence (the boss dies) and they go at once.', 'The warning is only a picture: the timing of the danger is the sequence\'s (or the attack behavior\'s telegraph).'],
 'mistakes': ['A strong screen tint while warnings show: it can hide them (check_game notes it).'],
 'calls': [dark, add('slams'), put(obj('boss', 260, 300, 200, 200, '#8e24aa', ['boss'])),
           ['change_scene', {'scene': S, 'changes': {'sequences': [{'id': 'slam', 'autoStart': True, 'steps': [{'do': [{'type': 'vfx', 'effect': 'warning', 'at': ref('boss'), 'scale': 1.5}]}, {'wait': 0.6}, {'do': [{'type': 'vfx', 'effect': 'bigImpact', 'at': ref('boss')}, count('slams')]}]}]}}]],
 'test': {'seconds': 2, 'expect': [{'value': 'slams', 'is': 1}]},
})
R.append({
 'id': 'vfx-shockwave', 'title': 'Shockwave ring from a stomp',
 'use': 'A ground pound, a stomp, an explosion\'s edge: a wide ring going out, with dust.',
 'learnedFrom': SRC,
 'how': ['`vfx` "shockwave" (two thin rings growing wide) and "dust" together, at the bottom of the stomper (`place` "bottom").', 'Unlike the `shockwave` action it does not bend the picture, so it also shows on a slow phone.'],
 'calls': [dark, add('stomps'), put(obj('stomper', 300, 700, 120, 120, '#ffb347')),
           rule({'type': 'every', 'seconds': 1}, [{'type': 'vfx', 'effect': 'shockwave', 'at': ref('stomper'), 'place': 'bottom'}, {'type': 'vfx', 'effect': 'dust', 'at': ref('stomper'), 'place': 'bottom', 'angle': -90}, count('stomps')])],
 'test': {'seconds': 2.5, 'expect': [{'value': 'stomps', 'atLeast': 2}]},
})
R.append({
 'id': 'vfx-reusable-profiles', 'title': 'Reusable effect profiles and a game-wide style',
 'use': 'One place for a game\'s effects: named effects used by every rule, and one style (neon, retro, minimal, fantasy, pixel) for the whole game.',
 'learnedFrom': SRC,
 'how': ['set_effect for each moment the game repeats ("pickup", "playerHurt"): a preset, a colour, extra parts.', 'change_settings meta "vfx": a style. Every `vfx` action without its own `style` uses it, and the engine\'s moments (hit, damage, defeat, dash, collect, attack, land, victory) also play the library\'s effect in it.', 'Change the look of the whole game later by changing the style or a profile, not every rule.', "No doubles: a rule's own vfx of the same kind (a preset, or an effect made from it like `pickup` from reward) on the same object within 0.1 s replaces the moment's effect (in either order), so a coin's `pickup` is the one seen, not pickup plus the style's reward. Other kinds layer."],
 'calls': [dark, ['change_settings', {'meta': {'vfx': 'neon'}}],
           ['set_effect', {'effect': {'id': 'pickup', 'preset': 'reward', 'color': '#ffd54a', 'parts': [{'kind': 'sound', 'sound': 'coin'}]}}],
           put(obj('hero', 60, 600, 80, 80, '#4fc3f7', [PLAYER], [mover(300)])),
           prefab(obj('coin', 0, 0, 40, 40, '#ffd54a', ['coin'])),
           rule({'type': 'start'}, [{'type': 'spawn', 'prefab': 'coin', 'at': 'inView', 'count': 6}]),
           rule({'type': 'touch', 'a': tag(PLAYER), 'b': tag('coin')}, [{'type': 'vfx', 'effect': 'pickup', 'at': 'second'}, {'type': 'destroy', 'target': 'second'}, count('score')])],
 'test': {'seconds': 4, 'expect': [{'value': 'score', 'atLeast': 0}]},
})
R.append({
 'id': 'vfx-resource-safe', 'title': 'Effects that stay cheap in a crowded fight',
 'use': 'A swarm game: effects on every kill without filling the budget or the screen.',
 'learnedFrom': SRC,
 'how': ['Ribbons and afterimages only on the hero (and with when "moving"), never "always" on every spawned enemy.', 'Frequent moments get cheap cosmetic presets ("spark", "reward", "hit"); heavy ones ("hitCritical", "bigImpact") are rare.', 'The budget (480 particles, 48 shapes, 64 afterimages, 24 ribbons) drops cosmetic effects first and never drops a critical one; observe_playtest "vfx.dropped" shows what was dropped.', 'Effects started by a sequence go with it; outlive only when asked.'],
 'calls': [dark, add('kills'), put(obj('hero', 315, 1000, 80, 80, '#4fc3f7', [PLAYER], [{'type': 'streak', 'color': '#7fe7ff', 'width': 14, 'seconds': 0.2, 'when': 'moving'}])),
           prefab(obj('bat', 0, 0, 50, 50, '#ef5350', ['enemy'], [{'type': 'lifetime', 'seconds': 0.6}])),
           rule({'type': 'every', 'seconds': 0.1}, [{'type': 'spawn', 'prefab': 'bat', 'at': 'inView'}]),
           rule({'type': 'every', 'seconds': 0.1}, [{'type': 'vfx', 'effect': 'spark', 'at': tag('enemy')}, count('kills')])],
 'test': {'seconds': 3, 'expect': [{'value': 'kills', 'atLeast': 20}]},
})
# Append as text so the hand-formatted recipes above keep their bytes; rerunning replaces only the vfx ones.
text = path.read_text()
cut = text.find(',\n  {\n   "id": "vfx-')
if cut < 0:
    cut = text.rstrip().rfind('\n ]')
    tail = text[cut:]
else:
    tail = '\n ]\n}\n'
head = text[:cut]
body = ',\n'.join('\n'.join('  ' + line for line in json.dumps(r, ensure_ascii=False, indent=1).split('\n')) for r in R)
path.write_text(head + ',\n' + body + '\n ]\n}\n')
print('recipes:', len(json.loads(path.read_text())['recipes']))
