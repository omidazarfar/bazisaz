# test-only copies of the game: start in stage 4 with a mid-game hero; never shipped
import json,sys
src,out,mode=sys.argv[1],sys.argv[2],sys.argv[3]
p=json.load(open(src));p['startScene']='play4'
V={v['name']:v for v in p['variables']}
for k,v in {'stage':4,'level':12,'lvl.1':3,'lvl.2':3,'lvl.3':1,'maxHp':150,'hp':150,'xpNeed':400,'char':1}.items(): V[k]['initial']=v
s=[s for s in p['scenes'] if s['id']=='play4'][0];O={o['id']:o for o in s['objects']}
if mode=='goal':
  O['jspot1'].update(x=2245,y=1995)
if mode=='boss':
  for r in s['rules']:
    if r['id']=='boss-comes': r['condition']={'name':'st','op':'>=','value':5}
    if r['id'].startswith('wave-'): r['then']=[]
if mode=='mole':
  for r in s['rules']:
    if r['id'].startswith('wave-'):
      for a in r['then']: a['prefab']='e4-e'
json.dump(p,open(out,'w'))
