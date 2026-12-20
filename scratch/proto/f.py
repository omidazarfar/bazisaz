import json, sys
sys.path.insert(0,'examples/base-games/shrine-guard/build')
from lib import *
objs=[obj('a',100,100,50,50,rect('#ff0000'),tags=['t'],values={'n':1,'k':3}), obj('b',300,100,50,50,rect('#00ff00'),tags=['t'],values={'n':2,'k':4})]
rules=[rule('r1',{'type':'start'},[sv('x',F('C[selk*10+sell]')), sv('y',F('C[selk * 10 + sell + 1]')),
   sv('z',{'value':'k','of':TAG('t',where=W_('n','==',V('sel')))}),
   setv(TAG('t',where=W_('n','==',F('sel + 1'))),'k',9)])]
var=lambda n,i=0:{'name':n,'initial':i,'saved':False}
p={'formatVersion':3,'lists':[],'assets':{},'variables':[var('C.11',70),var('C.12',80),var('C.13',140),var('selk',1),var('sell',2),var('x'),var('y'),var('z'),var('sel',1)],
 'textVariables':[],'startScene':'s','meta':{'name':'F','orientation':'portrait','width':720,'height':1280,'background':'#222222','fontFamily':'Fredoka'},
 'app':{'appId':'com.x.f','versionCode':1,'versionName':'1','icon':None},'ads':{'enabled':False,'testMode':True,'banner':False,'appId':'','bannerId':'','interstitialId':'','rewardedId':''},'sound':True,
 'scenes':[{'id':'s','name':'S','width':720,'height':1280,'background':None,'music':None,'gravity':0,'objects':objs,'prefabs':[],'rules':rules}]}
json.dump(p,open('scratch/proto/f.json','w'))
from lab import Lab
L=Lab('scratch/proto/f.json','scratch/proto/labf')
L.adv(5)
r=L.obs(variables=['x','y','z'],tags=['t'],fields=('values',))['result']
print(r['variables'],[e['values'] for e in r['entities']], r.get('errors'))
L.close()
