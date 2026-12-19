# A test build that starts at a later stage, for a person to try it without playing the stages before.
# The title and the ninja choice stay; choosing a ninja starts the given stage, with the hero as a player really
# arrives there (values captured from an autoplay run, e.g. arrival-stage4.json). Never the game itself.
#   python3 build/start_at.py 4 build/arrival-stage4.json game.json out.json
import json,sys
stage,arrival,src,out=int(sys.argv[1]),sys.argv[2],sys.argv[3],sys.argv[4]
p=json.load(open(src));vals=json.load(open(arrival))['values']
V={v['name']:v for v in p['variables']}
for k,v in vals.items():
  if k in V and not V[k].get('saved'): V[k]['initial']=v
V['stage']['initial']=stage
def route(o):
  if isinstance(o,dict):
    if o.get('type')=='goToScene' and o.get('scene')=='play': o['scene']=f'play{stage}'
    for v in o.values(): route(v)
  elif isinstance(o,list):
    for x in o: route(x)
route([s for s in p['scenes'] if s['id']=='choose'])
p['meta']['name']=p['meta'].get('name','')+f' (test: starts at stage {stage})'
json.dump(p,open(out,'w'))
print('wrote',out)
