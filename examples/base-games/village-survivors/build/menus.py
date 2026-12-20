# ================= menus: a corner of the cherry village behind them
def scene_pic(dark):
  w,h=20,42;r2=random.Random(9);d=set()
  for y in range(h):
    c=10+round(1.6*math.sin(y/4.2))
    for x in range(c-2,c+2): d.add((x,y))
  for y in range(17,25):
    for x in range(3,17):
      if ((x-10)/6.8)**2+((y-20.6)/3.6)**2<1: d.add((x,y))
  d=fat(d);M=paint(w,h,d,r2,'green',.25)
  for kind,n in(('flower',46),('bush',26),('fern',14)):
    for _ in range(n):
      s,a,b=r2.choice(DECO[kind]);x,y=r2.randrange(0,w),r2.randrange(0,h)
      if not any((x+i,y+j) in d for i in(-1,0,1) for j in(-1,0,1)): M.alpha_composite(st(s,a,b,1,1),(x*16,y*16))
  L=[('roof',2.4,12.4),('red',13.2,12.2),('torii',8.5,13.2),('shop',.8,21.4),('watch',15.6,19),('monk',5.2,17.4),('barrels',14.6,16.6),('flag1',6.8,14.6),('flag4',12.4,14.6),('big-pink',-.6,16),('big-pink',17.6,15.6),('pine4',-2,7.4),('green4',3.4,6.2),('pink4',12,6.6),('pine4',17,7.6),('green4',-1.6,2),('pink4',4.4,1.2),('pine4',14,1.8),('green4',-1.6,26.6),('pink4',16,26.4),('big-green',3,27),('pine4',13,29.6),('pink4',-1.8,30.6),('green4',17.4,31.6),('pine4',2.6,33),('big-pink',13.4,33.6),('green4',-1,36.6),('pine4',15.6,37.4),('pink4',4.6,38.4),('stump',5.4,24.6),('bamboo',15.4,24)]
  for k,x,y in sorted(L,key=lambda a:a[2]+STAMP[a[0]][4]): q=st(*STAMP[k][:5]);B=Image.new('RGBA',M.size);B.paste(q,(int(x*16),int(y*16)));M.alpha_composite(B)
  return Image.blend(M,Image.new('RGBA',M.size,'#0c1f24'),dark) if dark else M
add('menu',scene_pic(0));add('menu-dark',scene_pic(.62))
for s,sky in(('title','t-sky'),('choose','c-sky'),('over','over-sky'),('win','win-sky'),('shop','s-sky')):
  o=O[sky];o.update(x=-140,y=-410,width=1000,height=2100);o['visual']=img('menu' if s=='title' else 'menu-dark');o['behaviors']=[];sc[s]['background']='#3c5a2a';sc[s]['vignette']=False
  if s!='over' and s!='win': sc[s]['music']='m-title'
sc['title']['weather']='leaves'
L=sc['title']['objects'];L.remove(O['t-moon']);at=L.index(O['t-title1'])
text('t-title1',74,'#ffd45e',y=150);text('t-title2',62,'#ff7a45',y=242);O['t-title1']['visual']['text']='VILLAGE'
for a in('t-title1','t-title2'): O[a]['visual'].update(outline='#141b1b',shadow=True)
def actor(i,f,x,y,w,way='down',cell=16,rows=4):
  fr=sheet('m-'+i,f,cell)[way];o=O.get(i) or obj(i,0,0,1,1,{});o.update(x=x,y=y,width=w,height=w);o['visual']=img(fr[0],frames=fr[1:],fps=7);o['behaviors']=[];o['fixed']=True;return o
M_='Actor/Monster/'
actor('t-hero',hero['pl-c1'],296,610,128,cell=32);actor('t-bat1',M_+'RedOctopus/SpriteSheet.png',150,650,84,'right');actor('t-bat2',M_+'Skull/SpriteSheet.png',490,650,84,'left')
f0=add('t-boss0',shadowed(cut(op(BD+'GiantFrog2/Idle.png'),5),(5,30,34,39))[0]);fr=[add(f't-boss{i}',c) for i,c in enumerate(shadowed(cut(op(BD+'GiantFrog2/Idle.png'),5),(5,30,34,39)))]
L[at:at]=[obj('t-king',262,440,196,196,anim(fr,7),fixed=True),actor('t-red',M_+'Bear/SpriteSheet.png',84,552,90,'right'),actor('t-bird',M_+'YellowsBat/SpriteSheet.png',552,545,76,'left')]
actor('c-knight',hero['pl-c1'],112,348,130,cell=32);actor('c-cat',hero['pl-c2'],112,738,130,cell=32);actor('s-cat-pic',hero['pl-c2'],90,918,104,cell=32)
for s in p['scenes']:
  for o in s['objects']:
    x=o['visual']
    if x['kind']=='text' and 'Rogue Cat' in x['text']: x['text']=x['text'].replace('Rogue Cat','Crimson Ninja')
    if x['kind']=='text' and x['text']=='Knight': x['text']='Blue Ninja'
for a,size in(('t-play-word',34),('t-shop-word',28),('t-gold',20),('over-title',46),('win-title',38),('s-title',46),('c-title',34),('s-gold',24)): text(a,size)
text('t-gold',20,'#fff3dc');text('c-title',30,'#ffd45e');text('c-n1',25);text('c-n2',25);text('c-lockt',18);O['c-lockt']['visual']['text']='LOCKED: 150 GOLD IN SHOP'
for box,word in [(f'{a}-box',f'{a}-word') for a in('t-play','t-shop','c-back','s-back','over-retry','over-shop','over-title','win-retry','win-shop','win-title')]:
  if box in O and word in O: O[word]['y']=O[box]['y']+O[box]['height']/2-O[word]['visual']['size']*.55
text('over-title',46,'#ff7a6a')
for s in p['scenes']:
  if s['id'] in('choose','over','win','shop'):
    for o in s['objects']:
      if o.get('fixed') and o['height']<1200: o['anchor']='center'
# ---------- both ninjas can be played for now. To lock the crimson one again: False here, and rename the saved value 'owned2' so testers do not keep it
UNLOCK_ALL=True
if UNLOCK_ALL:
  sc['choose']['objects']=[o for o in sc['choose']['objects'] if 'lock2' not in o['tags']]
  for r in sc['choose']['rules']:
    if r['id']=='r-56': r['sub']=[]
    if r['id']=='r-58': r['condition']=None;r.pop('otherwise',None)
  sc['choose']['rules']=[r for r in sc['choose']['rules'] if r['id']!='r-56'];sc['title']['rules'].append(rule('all-open',{'type':'start'},[setv('owned2',1),setv('owned3',1),setv('owned4',1)],note='For testing: every ninja is open'))
# ---------- three ninjas, each with its own special attack
CH=sc['choose'];text('c-title',30,'#ffd45e',y=108)
O['c-green']=actor('c-green',hero['pl-c3'],110,0,140,cell=32);_c3=[obj('c-card3',60,0,600,270,sl('panel'),fixed=True,tags=['pick3']),O['c-green']]
O['c-green']['tags']=['pick3']
for t_,txt in(('c-n3','Green Ninja'),('c-d3','Starts with'),('c-w3','Leaf Ring')):
  q=copy.deepcopy(O[t_.replace('3','2')]);q['id']=t_;q['visual']['text']=txt;q['tags']=['pick3'];_c3.append(q)
_i=CH['objects'].index(O['c-back-box']);CH['objects'][_i:_i]=_c3
for q in _c3: O[q['id']]=q
# the fourth: the Night Ninja (the pack's NinjaDark), his mines and his smoke clones
O['c-dark']=actor('c-dark',hero['pl-c4'],110,0,140,cell=32);O['c-dark']['tags']=['pick4'];_c4=[obj('c-card4',60,0,600,214,sl('panel'),fixed=True,tags=['pick4']),O['c-dark']]
for t_,txt in(('c-n4','Night Ninja'),('c-d4','Starts with'),('c-w4','Caltrops')):
  q=copy.deepcopy(O[t_.replace('4','2')]);q['id']=t_;q['visual']['text']=txt;q['tags']=['pick4'];_c4.append(q)
_c4[-1]['visual']['color']='#d2b8ff'
_i=CH['objects'].index(O['c-back-box']);CH['objects'][_i:_i]=_c4
for q in _c4: O[q['id']]=q
SPC=(('SHADOW STRIKE','Hits one foe hard'),('FIRE CUT','Burns a whole line'),('LEAF STORM','Cuts all around it'),('SMOKE CLONES','Clones hunt for you'))
# four cards of 214 between the title and BACK (they were three of 270)
for k,y in enumerate((166,388,610,832),1):
  O[f'c-card{k}'].update(y=y,height=214);O[('c-knight','c-cat','c-green','c-dark')[k-1]].update(x=110,y=y+62,width=130,height=130)
  O[f'c-n{k}']['y']=y+20;O[f'c-d{k}'].update(y=y+64);O[f'c-d{k}']['visual']['size']=16;O[f'c-w{k}'].update(y=y+88)
  for a in('a','b','c'): O.pop(f'c-s{k}{a}',None)
  CH['objects']=[o for o in CH['objects'] if not (o['id'].startswith(f'c-s{k}') and o['id'][-1] in 'abc' and len(o['id'])==6)]
  i_=CH['objects'].index(O[f'c-w{k}'])+1
  CH['objects'][i_:i_]=[T(f'c-s{k}a',470,y+122,'Special attack',16,'#cfd8dc',fixed=True,tags=[f'pick{k}']),T(f'c-s{k}b',470,y+146,SPC[k-1][0],22,'#ffd45e',fixed=True,tags=[f'pick{k}']),T(f'c-s{k}c',470,y+180,SPC[k-1][1],16,'#ffffff',fixed=True,tags=[f'pick{k}'])]
O['c-back-box'].update(y=1072,height=86);O['c-back-word']['y']=1072+43-13
CH['rules'].append(rule('pick-4',{'type':'tapObject','target':TAG('pick4')},[setv('char',4),snd('s-click',60),{'type':'goToScene','scene':'play'}],C('owned4','==',1),group='Run',otherwise=[snd('s-no',60),{'type':'floatText','target':ID('c-card4'),'text':'BUY IT IN THE SHOP','color':'#ffd45e','size':26}]))
CH['rules'].append(rule('pick-3',{'type':'tapObject','target':TAG('pick3')},[setv('char',3),snd('s-click',60),{'type':'goToScene','scene':'play'}],C('owned3','==',1),group='Run',otherwise=[snd('s-no',60),{'type':'floatText','target':ID('c-card3'),'text':'BUY IT IN THE SHOP','color':'#ffd45e','size':26}]))
for o in CH['objects']:
  if o.get('fixed') and o['height']<1200: o['anchor']='center'
# ---------- the shop: one more power, and the third ninja
SH_=sc['shop'];text('s-title',46,y=70);text('s-gold',24,y=150)
def item(k,y):
  O[f's-{k}'].update(y=y,height=122);O[f's-{k}-n'].update(y=y+18);O[f's-{k}-n']['visual']['size']=22;O[f's-{k}-a'].update(y=y+66);O[f's-{k}-a']['visual']['size']=16
  O[f's-{k}-l'].update(y=y+20);O[f's-{k}-l']['visual']['size']=18;O[f's-{k}-p'].update(y=y+70);O[f's-{k}-p']['visual']['size']=20
_sp=[copy.deepcopy(O[f's-greed{x}']) for x in('','-n','-a','-l','-p')]
for q,x in zip(_sp,('','-n','-a','-l','-p')):
  q['id']=f's-spirit{x}';q['tags']=['buy-spirit']
  if x=='-n': q['visual']['text']='Spirit'
  if x=='-a': q['visual']['text']='Special charges 8% faster'
  if x=='-l': q['visual']['text']='Lv {shop.spirit}/5'
  if x=='-p': q['visual']['text']='{price.spirit:int} g'
_i=SH_['objects'].index(O['s-cat']);SH_['objects'][_i:_i]=_sp
for q in _sp: O[q['id']]=q
for k,y in(('might',212),('vital',346),('greed',480),('spirit',614)): item(k,y)
O['s-cat'].update(x=60,y=752,width=290,height=232);O['s-cat-pic'].update(x=153,y=772,width=104,height=104)
for t_,y in(('s-cat-n',900),('s-cat-p',944),('s-cat-o',944)): O[t_].update(x=205,y=y);O[t_]['visual']['align']='center'
O['s-cat-n']['visual']['size']=16
O['s-gr-pic']=actor('s-gr-pic',hero['pl-c3'],463,772,104,cell=32);O['s-gr-pic']['tags']=['buy-gr']
_g=[obj('s-gr',370,752,290,232,sl('panel'),fixed=True,tags=['buy-gr']),O['s-gr-pic']]
for t_,src,txt,tg in(('s-gr-n','s-cat-n','Green Ninja',['buy-gr']),('s-gr-p','s-cat-p','300 g',['buy-gr','gr-price']),('s-gr-o','s-cat-o','OWNED',['buy-gr','gr-owned'])):
  q=copy.deepcopy(O[src]);q['id']=t_;q['x']=515;q['visual']['text']=txt;q['tags']=tg;_g.append(q);O[t_]=q
_i=SH_['objects'].index(O['s-back-box']);SH_['objects'][_i:_i]=_g
O['s-nt-pic']=actor('s-nt-pic',hero['pl-c4'],0,772,104,cell=32);O['s-nt-pic']['tags']=['buy-nt']
_n=[obj('s-nt',0,752,290,232,sl('panel'),fixed=True,tags=['buy-nt']),O['s-nt-pic']]
for t_,src,txt,tg in(('s-nt-n','s-cat-n','Night Ninja',['buy-nt']),('s-nt-p','s-cat-p','450 g',['buy-nt','nt-price']),('s-nt-o','s-cat-o','OWNED',['buy-nt','nt-owned'])):
  q=copy.deepcopy(O[src]);q['id']=t_;q['visual']['text']=txt;q['tags']=tg;_n.append(q);O[t_]=q
SH_['objects'][_i:_i]=_n;O['s-gr']=_g[0];O['s-nt']=_n[0]
for pre,word,x in(('s-cat','Crimson',60),('s-gr','Green',262),('s-nt','Night',464)):
  O[pre].update(x=x,width=196);O[pre+'-pic'].update(x=x+50,y=768,width=96,height=96);cx=x+98
  O[pre+'-n'].update(x=cx,y=874);O[pre+'-n']['visual']['text']=word
  q=copy.deepcopy(O[pre+'-n']);q['id']=pre+'-n2';q['y']=898;q['visual']['text']='Ninja';O[q['id']]=q;SH_['objects'].insert(SH_['objects'].index(O[pre+'-n'])+1,q)
  for t_ in('-p','-o'): O[pre+t_].update(x=cx,y=938)
O['s-back-box'].update(y=1040,height=90);O['s-back-word']['y']=1040+45-13
for r_ in SH_['rules']:
  if r_['id']=='r-61': _b=copy.deepcopy(r_)
  if r_['id']=='r-66': _c=copy.deepcopy(r_)
  if r_['id']=='r-65':
    r_['then']+=[setv('price.spirit',fm('30 + 30 * shop.spirit'))];r_['sub'].append({'id':'s-gr','condition':C('owned3','==',1),'then':[{'type':'hide','target':TAG('gr-price')},{'type':'show','target':TAG('gr-owned')}]});r_['sub'].append({'id':'s-nt','condition':C('owned4','==',1),'then':[{'type':'hide','target':TAG('nt-price')},{'type':'show','target':TAG('nt-owned')}]})
_s=json.loads(json.dumps(_b).replace('might','spirit'));_s['id']='buy-spirit';SH_['rules'].append(_s)
_n=json.loads(json.dumps(_c).replace('owned2','owned4').replace('buy-cat','buy-nt').replace('150','450'));_n['id']='buy-night';SH_['rules'].append(_n)
_c=json.loads(json.dumps(_c).replace('owned2','owned3').replace('buy-cat','buy-gr').replace('150','300'));_c['id']='buy-green';SH_['rules'].append(_c)
for o in SH_['objects']:
  if o.get('fixed') and o['height']<1200: o['anchor']='center'
MP={'click':'s-click','knock':'s-no','powerup':'s-power','win':'j-win','lose':'j-over'}
def voices(x):
  if isinstance(x,dict):
    if x.get('type')=='playSound' and x.get('sound') in MP: x['sound']=MP[x['sound']]
    for q in x.values(): voices(q)
  elif isinstance(x,list):
    for q in x: voices(q)
voices(p['scenes'])

for s in p['scenes']:
  for o in s['objects']:
    x=o['visual']
    if x['kind']=='text': x['text']=x['text'].replace('Magic Wand','Fire Bolt').replace('Knife Ring','Kunai Ring')
# lost in the second or third land: go on from there, with the weapons you had
for r in sc['over']['rules']:
  if r['id']=='r-68': r['sub']=[{'id':'ov-a','condition':C('stage','>=',2),'then':[{'type':'setText','target':ID('over-retry-word'),'text':'RETRY STAGE {stage}'}]}]
  if r['id']=='r-69':
    r['condition']=C('stage','>=',2);r['otherwise']=r['then'];r['then']=[snd('s-click',60),setv('hp',{'variable':'maxHp'}),setv('runGold',0),setv('sp',0)]
    r['sub']=[{'id':'ov-b','condition':C('stage','==',2),'then':[{'type':'goToScene','scene':'play2'}]},{'id':'ov-c','condition':C('stage','==',3),'then':[{'type':'goToScene','scene':'play3'}]},{'id':'ov-d','condition':C('stage','==',4),'then':[{'type':'goToScene','scene':'play4'}]}]
O['over-retry-word']['visual']['size']=min(O['over-retry-word']['visual']['size'],22)
