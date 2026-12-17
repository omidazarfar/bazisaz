"""Village Survivors: Night Survivors (same rules and weapons, a five-minute run) in a hand-planned village.
Everything the game shows is cut from art/ (Pixel-boy and AAA, CC0; see art/SOURCES.md). Run:
    python3 examples/village-survivors/build.py      writes examples/village-survivors.json
The parts worth copying into another game: paint() lays a floor whose paths join up, put()/S1() place landmarks first
and the forest fills only what is left, person() makes a character that faces four ways, btn()/panel make one set of
windows and buttons, text() keeps one letter everywhere."""
import json,base64,io,random,re,math,os
from PIL import Image,ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__))+'/';S=HERE+'art/'
p=json.load(open(HERE+'../night-survivors.json'))
p['assets']={};A=p['assets'];op=lambda f:Image.open(f).convert('RGBA')
sc={s['id']:s for s in p['scenes']};pl=sc['play'];P={o['id']:o for o in pl['prefabs']};O={o['id']:o for s in p['scenes'] for o in s['objects']}
def add(i,im,up=4):
  if up>1: im=im.resize((im.width*up,im.height*up),0)
  b=io.BytesIO()
  im.save(b,'PNG',optimize=True)
  A[i]={'type':'image','src':'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode(),'pixel':16};return i
V=op(S+'village.png');F=op(S+'floor.png');AN=op(S+'animated.png')
v=lambda x,y,w=1,h=1:V.crop((x*16,y*16,(x+w)*16,(y+h)*16));f=lambda x,y:F.crop((x*16,y*16,x*16+16,y*16+16))
SPAWN=1.7;HP1=700;HP2=2200
U=50 # world units a tile
def obj(id,x,y,w,h,vis,**k): return {'id':id,'name':k.pop('name',id),'x':x,'y':y,'width':w,'height':h,'visual':vis,'tags':k.pop('tags',[]),'visible':True,'behaviors':k.pop('behaviors',[]),**k}
img=lambda a,**k:{'kind':'image','asset':a,**k}
# ---------- ground: the artist's own joining rules (art/path-joins.json)
bits={tuple(c=='1' for c in k):[tuple(q) for q in v_] for k,v_ in json.load(open(S+'path-joins.json'))['tiles'].items()}
D8=[(0,-1),(1,-1),(1,0),(1,1),(0,1),(-1,1),(-1,0),(-1,-1)]
def paint(W,H,dirt,rnd,flowers=True):
  G=Image.new('RGBA',(W*16,H*16));plain=Image.new('RGBA',(16,16),F.getpixel((2*16+4,12*16+2)))
  tufts=[f(x,12) for x in range(0,5)]
  for y in range(H):
    for x in range(W):
      if (x,y) in dirt:
        b=[(x+a,y+c) in dirt or not(0<=x+a<W and 0<=y+c<H) for a,c in D8]
        for i in(1,3,5,7): b[i]=b[i] and b[i-1] and b[(i+1)%8]
        q=bits.get(tuple(b)) or bits[tuple([True]*8)]
        k=rnd.choice(q) if len(q)==1 or rnd.random()<.12 else q[0]
        G.paste(f(*k),(x*16,y*16))
      else: G.paste(rnd.choice(tufts) if rnd.random()<.42 else plain,(x*16,y*16))
  return G
def solid_blobs(d):
  # a path is at least two wide everywhere, as the joining pictures expect
  o=set(d)
  for (x,y) in d: o|={(x+1,y),(x,y+1),(x+1,y+1)}
  return o
rnd=random.Random(5);W=H=80
dirt=set();C=40
for y in range(H):
  for x in range(W):
    if ((x-C)/7.2)**2+((y-C)/5.2)**2<1+.18*math.sin(math.atan2(y-C,x-C)*3): dirt.add((x,y))
def road(x,y,dx,dy,n):
  for i in range(n):
    if rnd.random()<.28: (y,x)=(y+rnd.choice((-1,1)),x) if dx else (y,x+rnd.choice((-1,1)))
    for a in range(2): dirt.add((x+(0 if dx else a),y+(a if dx else 0)))
    x+=dx;y+=dy
    dirt.add((x,y))
  return x,y
ends=[road(C,C-4,0,-1,27),road(C-1,C+4,0,1,28),road(C-6,C,-1,0,24),road(C+6,C,1,0,25)]
for ex,ey in ends:
  for y in range(ey-3,ey+4):
    for x in range(ex-4,ex+5):
      if ((x-ex)/4)**2+((y-ey)/2.7)**2<1: dirt.add((x,y))
bx,by=road(40,24,1,0,15);road(bx,by,0,-1,6);road(28,40,0,1,13);road(39,56,1,0,14)
dirt={(x,y) for x,y in solid_blobs(dirt) if 3<x<W-4 and 3<y<H-4}
ground=paint(W,H,dirt,rnd)
# ---------- what stands in the village
things=[];busy=set()
def near(x,y,w,h,m=0): return {(a,b) for a in range(int(x)-m,int(x+w)+m+1) for b in range(int(y)-m,int(y+h)+m+1)}
def put(name,x,y,w,h,base=None,m=0):
  things.append((name,x,y,w,h,base));busy.update(near(x,y,w-1,h-1,m))
stamps={'house':(12,6,4,5),'round':(16,5,4,5),'hut':(0,0,4,3),'kiln':(4,0,4,3),'ruin':(8,0,3,3),'cabin':(11,3,3,3),'cabin2':(11,0,3,3),'tower':(14,0,3,5),'deck':(17,0,3,3),'statue':(0,3,2,2),'frog':(9,5,2,2),'pillar':(2,3,1,3),'cart':(9,7,2,2),'trunk':(7,8,2,4),'fence':(9,9,3,2),'log':(6,6,1,2),'mosslog':(6,9,1,2),'arch':(17,3,3,2),'tree':(0,6,4,3),'tree2':(0,9,4,3),'bush':(4,6,2,2),'bush2':(4,9,2,2),'pot':(4,4,1,1),'pot2':(5,4,1,1),'post':(11,6,1,1),'stone':(3,4,1,2),'stumpA':(7,7,1,1),'stumpB':(8,7,1,1),'boulder':(7,5,2,2)}
for n,(x,y,w,h) in stamps.items(): add('v-'+n,v(x,y,w,h).crop((0,0,w*16,h*16)))
S1=lambda n,x,y,m=1,**k: put(n,x,y,stamps[n][2],stamps[n][3],m=m)
# the square
S1('frog',39,34);S1('house',32.5,30.5);S1('round',44,30);S1('cart',47.6,37);S1('tower',50,33.5);S1('cabin',30.5,42.5);S1('statue',46.6,43.2);S1('trunk',34.6,44.4);S1('pot',37,35);S1('pot2',42.2,35.2);S1('pot',36.2,34.4);S1('fence',42.6,45.6);S1('kiln',50,42.6)
# north: ruins
S1('hut',34,17);S1('ruin',43.6,14);S1('pillar',37,11);S1('pillar',43,9.4);S1('arch',45,19);S1('statue',36.4,22);S1('tower',56,17.5);S1('round',51,12)
# west: forest camp
S1('deck',12,35);S1('cabin2',18,34.6);S1('mosslog',17,43);S1('log',21,44.2);S1('kiln',13,43);S1('frog',22,36.6)
# east: old farm
S1('house',62,33);S1('round',67.5,34);S1('cart',60,42.4);S1('fence',64,43.4);S1('trunk',70,41.8);S1('hut',56.4,30)
# south: ruins and stumps
S1('ruin',33,60);S1('arch',43,62);S1('cabin',44.6,68);S1('trunk',34,66);S1('statue',42.6,57.8);S1('house',52.6,50.6);S1('hut',25.6,53.6);S1('pillar',31,66)
for _ in range(60):
  x,y=rnd.randrange(6,74),rnd.randrange(6,74)
  n=rnd.choice(['pot','pot2','stumpA','stumpB','stone','stumpA','boulder','log','mosslog'])
  if not(near(x,y,*stamps[n][2:],m=1)&busy) and (x,y) not in dirt: S1(n,x,y)
# forest: thick at the edge, groves inside, nothing on a path
spots=[]
noise=[(rnd.uniform(6,74),rnd.uniform(6,74),rnd.uniform(5,9)) for _ in range(13)]
for y10 in range(0,79*2):
  for x10 in range(0,78*2):
    if rnd.random()>.5: continue
    x,y=x10/2,y10/2;edge=min(x,y,76-x,77-y)
    dense=1 if edge<4.5 else .75 if any(math.hypot(x-a,(y-b)*1.1)<r for a,b,r in noise) else .07
    if rnd.random()>dense: continue
    big=rnd.random()<.72;w,h=(4,3) if big else (2,2);gap=2.1 if dense>.5 else 4.5
    if near(x,y+h-1.5,w-1,1.5,m=1)&busy or any(c in dirt for c in near(x,y+1,w-1,h-1)): continue
    if any(abs(x+w/2-a)<gap*1.25 and abs(y+h-b)<gap*.8 for a,b in spots): continue
    if abs(x-39)<5 and abs(y-38)<4: continue
    spots.append((x+w/2,y+h));things.append((('tree' if rnd.random()<.8 else 'tree2') if big else ('bush' if rnd.random()<.8 else 'bush2'),x,y,w,h,None))
# grass, flowers and stones painted on the ground
G=ground
def deco(im,n):
  for _ in range(n):
    x,y=rnd.randrange(3,W-3),rnd.randrange(3,H-3)
    if not(near(x,y,1,1)&dirt): G.alpha_composite(im,(x*16+rnd.randrange(0,6),y*16+rnd.randrange(0,6)))
deco(v(4,5),90);deco(v(5,5),90);deco(v(4,8),40);deco(v(5,8),40);deco(AN.crop((0,0,16,16)),0)
for im,n in ((v(6,3,1,2),10),(v(7,3,1,2),14),(v(10,3,1,2),10)): deco(im,n)
for i in range(4):
  for j in range(4): add(f'g{i}{j}',G.crop((i*320,j*320,i*320+320,j*320+320)),2)
floor=[obj(f'ground{i}{j}',i*1000,j*1000,1000,1000,img(f'g{i}{j}'),name='Ground') for j in range(4) for i in range(4)]
for k in range(4): add(f'flower-{k}',AN.crop((k*16,0,k*16+16,16)))
fl_=[]
while len(fl_)<46:
  x,y=rnd.randrange(5,75),rnd.randrange(5,75)
  if (x,y) not in dirt and (x,y) not in busy: fl_.append(obj(f'flower{len(fl_)}',x*U,y*U,U,U,img('flower-0',frames=['flower-1','flower-2','flower-3'],fps=5),name='Flower'))
things.sort(key=lambda a:a[2]+a[4])
scen=[]
for i,(n,x,y,w,h,_) in enumerate(things): scen.append(obj(f'th{i}',round(x*U,1),round(y*U,1),w*U,h*U,img('v-'+n),name=n,stands=True))
# what the hero cannot walk through: a house, a ruin, a big stump. Only the foot of it is solid (an invisible box
# at the bottom, a little narrower than the picture), so the hero still goes behind the roof.
FOOT={'house':.42,'round':.42,'hut':.45,'kiln':.45,'ruin':.4,'cabin':.45,'cabin2':.45,'tower':.34,'statue':.4,'pillar':.3,'cart':.5,'trunk':.28,'stumpB':.55,'boulder':.55}
walls=[]
for i,(n,x,y,w,h,_) in enumerate(things):
  if n in FOOT:
    fh=h*FOOT[n];walls.append(obj(f'wall{len(walls)}',round((x+w*.08)*U,1),round((y+h-fh)*U,1),round(w*.84*U,1),round(fh*U,1),{'kind':'rect','color':'#000000'},name='Wall',tags=['wall'],opacity=0))
pl['objects']=floor+fl_+scen+walls+[o for o in pl['objects'] if not o['id'].startswith('decor')]
# the hero stops at walls; walkers go round them (bats and ghosts fly over)
for k in ('pl-c1','pl-c2'): P[k]['behaviors'].insert(1,{'type':'body','gravity':False,'solidTag':'wall','bounce':0,'edges':'none','oneWay':False})
for k in ('en-slime','en-skel','boss1','boss2'):
  for b in P[k]['behaviors']:
    if b['type']=='chase': b['avoidTag']='wall';b['fit']=True
pl['background']='#8fa32f'
# ---------- people: four ways, four steps
def sheet(i,path,rows=4):
  im=op(path);o={}
  def foot(c,r):
    b=Image.new('RGBA',(18,18));ImageDraw.Draw(b).ellipse((3,13,14,17),fill=(24,40,24,105));b.alpha_composite(im.crop((c*16,r*16,c*16+16,r*16+16)),(1,0));return b
  for c,way in enumerate(('down','up','left','right')): o[way]=[add(f'{i}-{way}{r}',foot(c,r)) for r in range(rows)]
  return o
def person(i,path,w,fps=8,g=1.0,rows=4):
  s=sheet(i,path,rows);return img(s['down'][0],faces=s,fps=fps,**({'grow':g} if g!=1 else {}))
def cast(i,path,w,h,fps,g): o=P[i];o.update(width=w,height=h);o['visual']=person(i,path,w,fps,g);o['stands']=True;o['shadow']=False
NB=S+'silver-ninja.png';SG=S+'samurai-green.png'
cast('pl-c1',NB,56,56,9,1.5);cast('pl-c2',S+'crimson-ninja.png',56,56,9,1.5)
cast('en-bat',S+'m-bluebat.png',50,44,12,1.5);cast('en-slime',S+'m-slime.png',56,48,8,1.6);cast('en-skel',S+'m-skull.png',56,60,8,1.5);cast('en-ghost',S+'m-spirit.png',54,54,8,1.5)
def strip(i,path,n,fps,w,h,g=1.0):
  im=op(path);cw=im.width//n;fr=[add(f'{i}-f{k}',im.crop((k*cw,0,(k+1)*cw,im.height))) for k in range(n)]
  P[i].update(width=w,height=h);P[i]['visual']=img(fr[0],frames=fr[1:]+[fr[0]],fps=fps,**({'grow':g} if g!=1 else {}));P[i]['stands']=True;P[i]['shadow']=False
strip('boss1',S+'boss-samurai-walk.png',6,6,190,95,1.15);strip('boss2',S+'boss-tengu-walk.png',10,8,190,190,1.15)
P['boss2']['behaviors']=[b for b in P['boss2']['behaviors'] if b['type']!='rotate']
for b,c in(('boss1','#ff5a3c'),('boss2','#4fd2ff')): P[b]['glow']=c
# ---------- every weapon hits and sounds its own way; every boss has one attack the player sees coming
R={r['id']:r for r in pl['rules']}
def hit(r,effect,color,scale,sound,vol,flash,keep=()):
  r['then']=[a for a in r['then'] if a['type'] not in('flash',) and not(a['type']=='spawn' and a.get('prefab')=='spark')]
  head=[{'type':'vfx','effect':effect,'at':'second','from':'first','color':color,'scale':scale},{'type':'playSound','sound':sound,'volume':vol}]
  tail=[{'type':'flash','target':'second','color':flash,'seconds':0.1}]
  r['then']=head+r['then']+tail
hit(R['r-16'],'impact','#7fe0ff',1.0,'pop',22,'#9be8ff')          # wand: a cyan pop
hit(R['r-17'],'hit','#f2f6ff',0.8,'knock',14,'#ffffff')            # knives: a steel tick
hit(R['r-18'],'hit','#ffe14d',1.4,'zap',24,'#fff3a0')              # lightning: a big yellow crackle
hit(R['r-19'],'hit','#ff9a3c',0.9,'clang',12,'#ffd08a')            # holy stars: an orange clang
R['r-15']['then']+=[{'type':'flash','target':{'by':'tag','tag':'enemy','spot':{'is':'on','tag':'aura'}},'color':'#7dff9a','seconds':0.15},{'type':'vfx','effect':'shockwave','at':{'by':'tag','tag':'player'},'color':'#7dff9a','scale':1.3},{'type':'playSound','sound':'bubble','volume':8}]
R['r-13']['then'].append({'type':'playSound','sound':'slash','volume':14})
R['r-14']['then']=[a if a.get('sound')!='boom' else {**a,'sound':'zap','volume':30} for a in R['r-14']['then']]
import copy
def prefab(id,w,h,vis,**k):
  q=copy.deepcopy(P['gem']);q.update(id=id,name=id,width=w,height=h,visual=vis,tags=k.pop('tags',[]),behaviors=k.pop('behaviors',[]),**k);[q.pop(k_,None) for k_ in ('stands','shadow','glow','values')];pl['prefabs'].append(q);P[id]=q
# boss 1, the brute: stops, shows a red line to the hero for a second, then charges along it
P['boss1']['behaviors'].append({'type':'attack','targetTag':'player','reach':220,'slot':'boss','prepare':0.1,'telegraph':1.0,'indicator':'direction','active':0.5,'recover':0.8,'cooldown':2.2,'lunge':800,'warnColor':'#ff3b30'})
pl['rules']+=[
 {'id':'boss1-warn','when':{'type':'attackPhase','target':{'by':'id','id':'boss1'},'phase':'telegraph'},'condition':None,'then':[{'type':'vfx','effect':'warning','at':'first','scale':1.4},{'type':'playSound','sound':'servo','volume':45}],'group':'Boss','note':'The brute shows where it will charge'},
 {'id':'boss1-go','when':{'type':'attackPhase','target':{'by':'id','id':'boss1'},'phase':'active'},'condition':None,'then':[{'type':'playSound','sound':'whoosh','volume':60},{'type':'shake','strength':6}],'group':'Boss'},
 {'id':'boss1-hurt','when':{'type':'touch','phase':'stay','every':0.3,'a':{'by':'tag','tag':'player'},'b':{'by':'tag','tag':'boss1'}},'condition':{'of':{'by':'tag','tag':'boss1'},'name':'attacking','op':'==','value':1},'then':[{'type':'setVariable','name':'hp','op':'subtract','amount':18},{'type':'vfx','effect':'damage','at':'first'},{'type':'playSound','sound':'thud','volume':55}],'group':'Boss','note':'Only the charge itself hurts this much'},
]
P['boss1']['tags']=['enemy','boss','boss1']
# boss 2, the dragon: roars and a red ring shows how far its stomp reaches, then the ring turns blue and hurts
RING=560
prefab('stomp-warn',RING,RING,{'kind':'ellipse','color':'#ff3b30'},opacity=0.28,behaviors=[{'type':'attach','targetTag':'boss2','offsetX':-(RING-170)/2,'offsetY':-(RING-170)/2},{'type':'lifetime','seconds':1.3}],z=-1)
prefab('stomp',RING,RING,{'kind':'ellipse','color':'#4fd2ff'},opacity=0.55,tags=['stomp'],behaviors=[{'type':'attach','targetTag':'boss2','offsetX':-(RING-170)/2,'offsetY':-(RING-170)/2},{'type':'lifetime','seconds':0.3}],z=-1)
P['boss2']['tags']=['enemy','boss','boss2']
P['boss2']['behaviors'].append({'type':'attack','targetTag':'player','reach':140,'slot':'boss','prepare':0.1,'telegraph':1.3,'indicator':'none','active':0.3,'recover':1.0,'cooldown':2.8,'lunge':0,'warnColor':'#4fd2ff'})
pl['rules']+=[
 {'id':'boss2-warn','when':{'type':'attackPhase','target':{'by':'id','id':'boss2'},'phase':'telegraph'},'condition':None,'then':[{'type':'spawn','prefab':'stomp-warn','at':'first'},{'type':'vfx','effect':'warning','at':'first','scale':1.6},{'type':'playSound','sound':'servo','volume':45}],'group':'Boss','note':'A red ring shows the stomp'},
 {'id':'boss2-stomp','when':{'type':'attackPhase','target':{'by':'id','id':'boss2'},'phase':'active'},'condition':None,'then':[{'type':'spawn','prefab':'stomp','at':'first'},{'type':'vfx','effect':'bigImpact','at':'first','scale':1.2},{'type':'playSound','sound':'boom','volume':65}],'group':'Boss'},
 {'id':'boss2-hurt','when':{'type':'touch','a':{'by':'tag','tag':'player'},'b':{'by':'tag','tag':'stomp'}},'condition':None,'then':[{'type':'setVariable','name':'hp','op':'subtract','amount':24},{'type':'vfx','effect':'damage','at':'first'}],'group':'Boss','note':'Inside the ring when it turns blue'},
]
# ---------- things that fly
def piece(i,path,up=4): im=op(path);return add(i,im.crop(im.getbbox()),up)
P['gem'].update(width=30,height=30,stands=True);cr=Image.new('RGBA',(9,10));d=ImageDraw.Draw(cr)
d.polygon([(4,0),(8,4),(4,9),(0,4)],fill='#10243a');d.polygon([(4,1),(7,4),(4,8),(1,4)],fill='#2fa8ff');d.polygon([(4,1),(4,4),(1,4)],fill='#c9f3ff');d.line((4,4,6,4),fill='#7fd4ff')
add('gem',cr,5);P['gem']['visual']=img('gem')
P['wshot'].update(width=30,height=30);piece('bolt',S+'fireball.png');P['wshot']['visual']=img('bolt',grow=1.7);P['wshot']['glow']='#ff8a2a'
piece('kunai',S+'kunai.png');P['knife'].update(width=44,height=20);P['knife']['visual']=img('kunai',grow=1.4)
add('star',op(S+'shuriken.png').crop(op(S+'shuriken.png').getbbox()))
for i in range(1,5): O[f'blade{i}']['visual']=img('star',grow=1.15);O[f'blade{i}']['stands']=True
def strip(i,path,size=32,up=4): im=op(path);return [add(f'{i}{k}',im.crop((k*size,0,k*size+size,size)),up) for k in range(im.width//size)]
z=strip('zap',S+'fx-bolt.png');P['zap']['visual']=img(z[0],frames=z[1:],fps=20,grow=1.2);P['zap']['glow']='#58c8ff'
pf=strip('puff',S+'fx-puff.png');hk=strip('spark',S+'fx-spark.png')
def once(id,fr,size,fps): return obj(id,0,0,size,size,img(fr[0],frames=fr[1:],fps=fps,once=True),behaviors=[{'type':'lifetime','seconds':round(len(fr)/fps,2)}],z=3)
pl['prefabs']+= [once('puff',pf,110,16),once('spark',hk,84,24)]
rg=Image.new('RGBA',(80,80));d=ImageDraw.Draw(rg);d.ellipse((1,1,78,78),fill=(255,214,92,34),outline=(255,232,140,190));d.ellipse((4,4,75,75),outline=(255,240,180,70));add('ring',rg,4);O['aura']['visual']=img('ring');O['aura']['opacity']=.9
for r in pl['rules']:
  if r['id']=='r-33': r['then']=[a for a in r['then'] if a['type']!='burst'];i=[a['type'] for a in r['then']].index('spawn');r['then'].insert(i,{'type':'spawn','prefab':'puff','at':'first','limit':40})
  if r['id'] in('r-16','r-17'): r['then'].insert(0,{'type':'spawn','prefab':'spark','at':'second','limit':30})
def faster(x):
  if isinstance(x,dict):
    if x.get('name')=='time' and x.get('op') in('>=','<','==') and x.get('value') in range(1,601): x['value']=x['value']//2
    for q in x.values(): faster(q)
  elif isinstance(x,list):
    for q in x: faster(q)
for r in pl['rules']:
  if r['id'] in('r-7','r-30','r-32'): faster(r)
  if r['id']=='r-30':
    for q in r['sub']:
      for a in q['then']:
        m=re.match(r'(\d+)(?: \+ \(random\(1, 100\) <= (\d+)\))?$',a['count']['formula']);mean=(int(m[1])+int(m[2] or 0)/100)*SPAWN;a['count']={'formula':f'{int(mean)} + (random(1, 100) <= {round((mean%1)*100)})'}
P['boss1']['values']['hp']=HP1;P['boss2']['values']['hp']=HP2
def bossmax(x):
  if isinstance(x,dict):
    if x.get('name')=='bossMax': x['amount']={900:HP1,2500:HP2}.get(x['amount'],x['amount'])
    for q in x.values(): bossmax(q)
  elif isinstance(x,list):
    for q in x: bossmax(q)
bossmax(pl['rules'])
O['aura']['behaviors'][0].update(offsetX=28-122.5,offsetY=28-122.5);next(b for b in O['pivot']['behaviors'] if b['type']=='attach').update(offsetX=18,offsetY=18)
# the hero shows faintly through whatever it walks behind
for n in('1','2'):
  h=P['pl-c'+n];pl['prefabs'].append(obj('through-c'+n,0,0,h['width'],h['height'],json.loads(json.dumps(h['visual'])),opacity=.42,z=1,behaviors=[{'type':'attach','targetTag':'player','offsetX':0,'offsetY':0}]))
for q in next(r for r in pl['rules'] if r['id']=='r-4')['sub']:
  for a in list(q['then']):
    if a['type']=='spawn': q['then'].append({**a,'prefab':a['prefab'].replace('pl-','through-')})
# ---------- interface: one wooden theme, one letter
add('ui-slot',op(S+'slot.png'),5)
def btn(name,light,mid,dark,edge='#141b1b'):
  im=Image.new('RGBA',(16,16));d=ImageDraw.Draw(im);d.rectangle((1,0,14,15),fill=edge);d.rectangle((0,1,15,14),fill=edge);d.rectangle((1,1,14,14),fill=mid);d.rectangle((2,1,13,2),fill=light);d.rectangle((1,12,14,14),fill=dark);d.point([(1,1),(14,1)],fill=light);add(name,im,5)
btn('b-green','#b6d53c','#71aa34','#397b44');btn('b-orange','#ffb06a','#f2703d','#a93b3b');btn('b-grey','#8b93af','#5a6988','#3a4466');btn('b-red','#ff8a7a','#e43b44','#9e2835')
pn=Image.new('RGBA',(16,16));d=ImageDraw.Draw(pn);d.rectangle((1,0,14,15),fill='#141b1b');d.rectangle((0,1,15,14),fill='#141b1b');d.rectangle((1,1,14,14),fill='#ffb45a');d.rectangle((2,2,14,14),fill='#f2703d');d.rectangle((3,3,12,12),fill='#a93b3b');d.rectangle((4,4,12,12),fill='#2e3a34');d.point([(1,1),(14,1),(1,14),(14,14)],fill='#ffe6a8');add('panel',pn,5)
sl=lambda a,k=25:img(a,slice={'left':k,'top':k,'right':k,'bottom':k})
col={'#43a047':'b-green','#6d4c41':'b-orange','#546e7a':'b-grey','#8e2424':'b-red','#263055':'panel','#1c2440':'panel'}
for s in p['scenes']:
  for o in s['objects']:
    x=o['visual']
    if x['kind']=='rect' and x.get('outline') and x['color'] in col: o['visual']=sl(col[x['color']])
    if x['kind']=='image' and x['asset']=='art-btn-wide': o['visual']=sl('b-orange')
    if x['kind']=='image' and x['asset']=='art-panel': o['visual']=sl('panel')
PX='Press Start 2P'
def text(i,size=None,color=None,**k):
  o=O[i];o['visual'].update(font=PX,**({'size':size} if size else {}),**({'color':color} if color else {}));o.update(k)
# every word in the same pixel letter; it is wider than Fredoka, so about 0.62 of the size
for s in p['scenes']:
  for o in s['objects']:
    if o['visual']['kind']=='text': o['visual']['font']=PX;o['visual']['size']=max(16,round(o['visual']['size']*.6));o['visual']['outline']='#141b1b'
def keys(o): return {a:o[a] for a in('fixed','screen') if a in o}
# upgrade cards
ic=[S+'scroll-fire.png',S+'kunai.png',S+'scroll-plant.png',S+'shuriken.png',S+'scroll-thunder.png',S+'water-pot.png',S+'life-pot.png',S+'gold-key.png',S+'sword.png',S+'bow.png']
def sq(path):
  im=op(path);im=im.crop(im.getbbox());n=max(14,max(im.size)+2);o=Image.new('RGBA',(n,n));o.alpha_composite(im,((n-im.width)//2,(n-im.height)//2));return o
for i,q in enumerate(ic): add(f'up-{i}',sq(q),5)
ld=next(l for l in p['lists'] if l['name']=='upDesc')
ld['initial']=['Hits nearest enemy','Knives all around','Burns close enemies','Stars circle you','Strikes at random','Run faster','+20 health, heals','Pulls gems from far','+10% damage','Fires 8% faster']
for k in(1,2,3):
  c=O[f'card{k}-box'];y=380+(k-1)*236;c.update(x=50,y=y,width=620,height=216);c['visual']=sl('panel')
  ix=pl['objects'].index(c);kp=keys(c)
  pl['objects'][ix+1:ix+1]=[obj(f'slot{k}',88,y+36,144,144,sl('ui-slot',30),tags=c['tags'],**kp),obj(f'icon{k}',108,y+56,104,104,img('up-0',frames=[f'up-{i}' for i in range(10)],frameBy='pic'),tags=c['tags'],values={'pic':1},**kp)]
  for part,dy,size,color in(('name',38,28,'#ffd45e'),('lvl',82,18,'#9ee6ff'),('desc',126,20,'#fff3dc')):
    o=O[f'card{k}-{part}'];o.update(x=262,y=y+dy);o['visual'].update(size=size,color=color,align='left')
def after(then):
  i=0
  while i<len(then):
    a=then[i]
    if a['type']=='listGet' and a['list']=='pool' and str(a['into']).startswith('card'):
      then.insert(i+1,{'type':'setValue','target':{'by':'id','id':'icon'+a['into'][4]},'name':'pic','op':'set','amount':{'variable':a['into']}});i+=1
    i+=1
for r in pl['rules']: after(r['then'])
O['lv-dim'].update(x=-200,y=-500,width=1120,height=2300);O['lv-dim']['visual']={'kind':'rect','color':'#0c1514'};O['lv-dim']['opacity']=.72
text('lv-title',52,'#ffd45e',y=250);text('lv-hint',20,'#ffffff',y=326)
# heads-up display
text('lvtext',20,'#ffffff',x=66,y=78);text('clock',30,'#ffffff',x=358,y=40);text('killtext',20,'#ffffff',x=510,y=42);text('goldtext',20,'#ffd45e',x=510,y=78)
O['killtext']['visual'].update(text='{kills}',align='left');O['goldtext']['visual'].update(text='{runGold:int}',align='left')
for a,path in(('i-skull',S+'red-skull.png'),('i-coin',S+'gold-coin.png'),('i-heart',S+'heart.png')):
  im=op(path);im=im.crop((64,0,80,16)) if a=='i-heart' else im.crop((0,0,16,16));add(a,im.crop(im.getbbox()),4)
ix=pl['objects'].index(O['goldtext'])+1
pl['objects'][ix:ix]=[obj('hi-skull',464,38,32,30,img('i-skull'),fixed=True),obj('hi-coin',468,76,24,24,img('i-coin'),fixed=True),obj('hi-heart',16,36,42,39,img('i-heart'),fixed=True)]
O['hpbar'].update(x=64,y=42,width=200,height=26);O['hpbar']['visual'].update(color='#ef4b3f',back='#2e2230')
O['xpbar']['visual'].update(color='#37b6ff',back='#16273a');O['xpbar'].update(height=18)
O['bossbar']['visual'].update(color='#ff7a2f',back='#2e2230');O['bossbar'].update(y=150,height=24);text('bosstext',22,'#ffd45e',y=182)
pz=A['b-orange'];bt=Image.open(io.BytesIO(base64.b64decode(pz['src'].split(',')[1]))).resize((16,16),0);d=ImageDraw.Draw(bt);d.rectangle((5,4,6,11),fill='#fff3dc');d.rectangle((9,4,10,11),fill='#fff3dc');add('b-pause',bt,5);O['obj-1vjflo']['visual']=img('b-pause');O['obj-1vjflo'].update(x=620,y=30,width=80,height=80)
for a in('obj-brb80v','obj-4kcvc5','obj-gvmv97','obj-4ouutj','giveup-word'): text(a,24,'#ffffff')
for a,b in(('obj-brb80v','obj-t1qpzp'),('obj-4kcvc5','obj-zaaoh1'),('obj-gvmv97','obj-90vjv5'),('obj-4ouutj','obj-4q6xfx'),('giveup-word','giveup-box')): O[a]['y']=O[b]['y']+O[b]['height']/2-14
text('obj-v1k3xe',44,'#ffd45e');O['obj-tqifjg'].update(x=-200,y=-500,width=1120,height=2300)
# cloud shadows drift over the village; leaves fall
fg=op(S+'fog.png');q=fg.load()
for y in range(fg.height):
  for x in range(fg.width): q[x,y]=(20,50,40,255) if q[x,y][3]>0 else (0,0,0,0)
add('cloud',fg,2)
pl['objects'][len(floor)+len(fl_)+len(scen):len(floor)+len(fl_)+len(scen)]=[obj(f'cloud{i}{j}',i*1500-300,j*900-200,1400,770,img('cloud'),opacity=.10,parallax=1.25,z=2,name='Cloud shadow') for i in range(3) for j in range(5)]
pl['weather']='leaves';pl['vignette']=False;pl['music']='music:adventure'
# ---------- menus: a real corner of the village behind them
def scene_pic(dark):
  w,h=20,42;r2=random.Random(9);d=set()
  for y in range(h):
    c=10+round(1.6*math.sin(y/4.2));
    for x in range(c-2,c+2): d.add((x,y))
  for y in range(17,24):
    for x in range(3,17):
      if ((x-10)/6.6)**2+((y-20)/3.2)**2<1: d.add((x,y))
  d=solid_blobs(d);M=paint(w,h,d,r2)
  for _ in range(16): M.alpha_composite(v(r2.choice((4,5)),5),(r2.choice((r2.randrange(0,70),r2.randrange(230,300))),r2.randrange(100,600)))
  st=[('house',3,10.5),('round',13.2,9.8),('cabin',1.5,21.6),('tower',15.4,20),('statue',6,16.6),('pot',13,16),('pot2',7.6,15),('tree',-1.5,15.2),('tree',17,15.6),('tree',-2,6),('tree',4.2,4.6),('tree',11.6,5),('tree',16.6,5.2),('bush',8.2,7),('tree',-1.4,26.4),('tree',16.2,27),('tree',2.2,28.6),('tree',13.4,30.2),('tree',-1.8,31.6),('tree',17.4,32.6),('tree',3.4,34),('tree',12,35.4),('tree',-1,37),('tree',15.6,38),('tree',5.2,39),('tree',-1,1),('tree',7,0),('tree',14.6,.6),('stumpA',6,26),('log',15.4,25.4)]
  for n,x,y in sorted(st,key=lambda a:a[2]+stamps[a[0]][3]):
    im=v(*stamps[n]);B=Image.new('RGBA',M.size);B.paste(im,(int(x*16),int(y*16)));M.alpha_composite(B)
  if dark: M=Image.blend(M,Image.new('RGBA',M.size,'#0c1f24'),dark)
  return M
add('menu',scene_pic(0),2);add('menu-dark',scene_pic(.62),2)
for s,sky in(('title','t-sky'),('choose','c-sky'),('over','over-sky'),('win','win-sky'),('shop','s-sky')):
  o=O[sky];o.update(x=-140,y=-410,width=1000,height=2100);o['visual']=img('menu' if s=='title' else 'menu-dark');o.pop('behaviors',None);o['behaviors']=[];sc[s]['background']='#3c5a2a';sc[s]['vignette']=False
sc['title']['weather']='leaves'
L=sc['title']['objects'];L.remove(O['t-moon']);at=L.index(O['t-title1'])
text('t-title1',74,'#ffd45e',y=170);text('t-title2',62,'#ff7a45',y=262)
O['t-title1']['visual']['text']='VILLAGE';
for a in('t-title1','t-title2'): O[a]['visual'].update(outline='#141b1b',shadow=True)
def actor(i,path,x,y,w,way='down'):
  fr=sheet('m-'+i,path)[way];o=O.get(i) or obj(i,0,0,1,1,{});o.update(x=x,y=y,width=w,height=w);o['visual']=img(fr[0],frames=fr[1:],fps=7);o['behaviors']=[];o['fixed']=True;return o
actor('t-hero',NB,300,600,120);actor('t-bat1',S+'slime.png',150,640,84,'right');actor('t-bat2',S+'skeleton.png',490,640,90,'left')
L[at:at]=[actor('t-red',S+'red-skull.png',92,560,76,'right'),actor('t-bird',S+'firebird.png',560,555,76,'left')]
actor('c-knight',NB,112,348,130);actor('c-cat',S+'crimson-ninja.png',112,738,130);actor('s-cat-pic',S+'crimson-ninja.png',90,918,104)
for s in p['scenes']:
  for o in s['objects']:
    x=o['visual']
    if x['kind']=='text' and 'Rogue Cat' in x['text']: x['text']=x['text'].replace('Rogue Cat','Crimson Ninja')
    if x['kind']=='text' and x['text']=='Knight': x['text']='Silver Ninja'
for a,size in(('t-play-word',34),('t-shop-word',28),('t-gold',20),('over-title',46),('win-title',38),('s-title',46),('c-title',34),('s-gold',24)): text(a,size)
text('t-gold',20,'#fff3dc');text('c-title',30,'#ffd45e');text('c-n1',25);text('c-n2',25);text('c-lockt',18);O['c-lockt']['visual']['text']='LOCKED: 150 GOLD IN SHOP'
for box,word in(('t-play-box','t-play-word'),('t-shop-box','t-shop-word'),('c-back-box','c-back-word'),('s-back-box','s-back-word'),('over-retry-box','over-retry-word'),('over-shop-box','over-shop-word'),('over-title-box','over-title-word'),('win-retry-box','win-retry-word'),('win-shop-box','win-shop-word'),('win-title-box','win-title-word')):
  if box in O and word in O: O[word]['y']=O[box]['y']+O[box]['height']/2-O[word]['visual']['size']*.55
text('over-title',46,'#ff7a6a')
for s in p['scenes']:
  for o in s['objects']:
    if o.get('fixed') and (s['id'] in('choose','over','win','shop') or o.get('screen') or (s['id']=='play' and (o['id'].startswith('obj-') or o['id'].startswith('giveup')) and o['id']!='obj-1vjflo')) and o['height']<1200: o['anchor']='center'
for o in pl['prefabs']+pl['objects']:
  if o.get('stands'): print(o['id'],'z',o.pop('z')) if 'z' in o else None
P['wshot']['z']=P['knife']['z']=2;P['zap']['z']=3
# ---------- the game grows: after 1:40 and 3:20 the same creatures come back bigger and in new colours, shots change colour
# with the weapon's level, and the light of the day changes (day, sunset, night, cold dawn).
import colorsys,tempfile
TMP=tempfile.mkdtemp()
def tint(path,name,shift,sat=0.0,mul=1.0):
  im=op(path);px=im.load()
  for y in range(im.height):
    for x in range(im.width):
      r,g,b,a=px[x,y]
      if a==0: continue
      h,sa,va=colorsys.rgb_to_hsv(r/255,g/255,b/255)
      if sa<0.25 and va>0.2: sa=min(1,sa+sat)
      r,g,b=colorsys.hsv_to_rgb((h+shift)%1,sa,min(1,va*mul));px[x,y]=(round(r*255),round(g*255),round(b*255),a)
  f=f'{TMP}/{name}.png';im.save(f);return f
def kin(base,new,path,shift,grow,hpx,spx,glow,sat=0.0,mul=1.0):
  q=copy.deepcopy(P[base]);q['id']=new;q['name']=new;q['width']=round(q['width']*grow);q['height']=round(q['height']*grow)
  q['values']['hp']=round(q['values']['hp']*hpx)
  for b in q['behaviors']:
    if b['type']=='chase': b['speed']=round(b['speed']*spx)
  q['glow']=glow;pl['prefabs'].append(q);P[new]=q
  q['visual']=person(new,tint(path,new,shift,sat,mul),q['width'],P[base]['visual'].get('fps',8),P[base]['visual'].get('grow',1.0))
  q['stands']=True
# each tier is a different real creature, not a recolour
for base,(p2,p3) in (('en-bat',('m-yellowbat','m-owl')),('en-slime',('m-slime2','m-mole')),('en-skel',('m-skullblue','m-beast2')),('en-ghost',('m-spirit2','m-flam'))):
  kin(base,base+'-2',S+p2+'.png',0,1.22,1.5,1.05,'#6fb7ff' if base!='en-slime' else '#ff6f6f')
  kin(base,base+'-3',S+p3+'.png',0,1.45,2.6,1.1,'#d06fff')
def stage(t): return '' if t<100 else '-2' if t<200 else '-3'
for sub in R['r-30']['sub']:
  t=next((c['value'] for c in [sub['condition']] if c and c.get('name')=='time' and c.get('op')=='>='),0)
  for a in sub['then']:
    if a.get('type')=='spawn' and a['prefab'] in('en-bat','en-slime','en-skel','en-ghost'): a['prefab']+=stage(t)
# every weapon level fires a DIFFERENT shot in a DIFFERENT pattern (real projectile art from the pack):
#   wand   1-3 one fireball (two at 3)  |  4-6 a fan of three long ice spikes  |  7+ two big energy balls and a ring of eight sparks
#   knives 1-3 a ring of kunai          |  4-6 a ring of spinning magic shuriken  |  7+ a ring of big shuriken and a wider ring of long kunai
def frames(name,path,n):
  im=op(path);w=im.width//n;return [add(f'{name}{k}',im.crop((k*w,0,(k+1)*w,im.height))) for k in range(n)]
def anim(fr,fps,g=1.0): return img(fr[0],frames=fr[1:]+[fr[0]],fps=fps,grow=g)
P['wshot'].update(width=30,height=30);P['wshot']['visual']=anim(frames('fb',S+'fx-Fireball.png',4),14,1.7);P['wshot']['glow']='#ff8a2a'
life=lambda s:[{'type':'lifetime','seconds':s}]
prefab('wice',70,24,anim(frames('ice',S+'fx-IceSpike.png',8),20),tags=['wshot'],behaviors=life(1.2),z=2);P['wice']['glow']='#7fe0ff'
prefab('wbig',64,64,anim(frames('bge',S+'fx-BigEnergyBall.png',4),12,1.2),tags=['wshot'],behaviors=life(1.6),z=2);P['wbig']['glow']='#58c8ff'
prefab('wspark',30,30,anim(frames('eb',S+'fx-EnergyBall.png',4),14,1.3),tags=['wshot'],behaviors=life(0.8),z=2);P['wspark']['glow']='#9be8ff'
prefab('kstar',40,40,anim(frames('sm',S+'fx-ShurikenMagic.png',2),16,1.2),tags=['kshot'],behaviors=life(1.0),z=2)
prefab('kbig',56,56,anim(frames('bs',S+'fx-BigShuriken.png',2),14,1.1),tags=['kshot'],behaviors=life(1.1),z=2)
prefab('kkunai',74,18,img(add('bk',op(S+'fx-BigKunai.png'))),tags=['kshot'],behaviors=life(1.0),z=2)
def shoot(prefab,pattern,count,speed,spread=0,direction=0,aim=''): return {'type':'shoot','from':{'by':'tag','tag':'player'},'prefab':prefab,'pattern':pattern,'count':count,'direction':direction,'spread':spread,'speed':speed,'aimTag':aim}
def tierrule(base,rid,lo,hi,var,acts,every,note):
  r=copy.deepcopy(base);r.pop('also',None);r.update(id=rid,note=note);r['when']={'type':'every','seconds':{'formula':every}}
  r['condition']={'name':var,'op':'>=','value':lo}
  if hi: r['also']=[{'name':var,'op':'<=','value':hi}]
  r['then']=acts;pl['rules'].append(r);R[rid]=r
R['r-12']['also']=[{'name':'lvl.1','op':'<=','value':3}];R['r-13']['also']=[{'name':'lvl.2','op':'<=','value':3}]
snd=lambda n,v:{'type':'playSound','sound':n,'volume':v}
tierrule(R['r-12'],'r-12b',4,6,'lvl.1',[shoot('wice','aimed',3,900,26,0,'enemy'),snd('laser',20)],'(1.0 - 0.08 * lvl.1) * haste','Magic Wand, level 4-6: a fan of three ice spikes')
tierrule(R['r-12'],'r-12c',7,0,'lvl.1',[shoot('wbig','aimed',2,640,12,0,'enemy'),shoot('wspark','ring',8,520),snd('laser',24),snd('powerup',10)],'(1.35 - 0.05 * lvl.1) * haste','Magic Wand, level 7+: two big energy balls and a ring of sparks')
tierrule(R['r-13'],'r-13b',4,6,'lvl.2',[shoot('kstar','ring',{'formula':'4 + lvl.2'},560),snd('slash',16)],'(2.0 - 0.12 * lvl.2) * haste','Knife Ring, level 4-6: spinning magic shuriken')
tierrule(R['r-13'],'r-13c',7,0,'lvl.2',[shoot('kbig','ring',8,480),shoot('kkunai','ring',12,700,0,15),snd('slash',22),snd('thud',12)],'(2.3 - 0.08 * lvl.2) * haste','Knife Ring, level 7+: big shuriken and a wider ring of long kunai')
# higher weapon levels also hit harder to look at: an extra burst when the wand / knives are at tier 2+
for rid,lv,col in (('r-16','lvl.1','#ffb0ff'),('r-17','lvl.2','#fff3a0')):
  R[rid].setdefault('sub',[]).append({'id':rid+'-t2','condition':{'name':lv,'op':'>=','value':7},'then':[{'type':'vfx','effect':'shockwave','at':'second','from':'first','color':col,'scale':1.1},{'type':'playSound','sound':'boom','volume':10}]})
# the light of the day
R['r-4']['then'].append({'type':'setLook','look':'none'})
R['r-7']['sub']+=[{'id':'look-1','condition':{'name':'time','op':'==','value':100},'then':[{'type':'setLook','look':'warm'},{'type':'floatText','text':'Sunset','at':{'by':'tag','tag':'player'}}] if False else [{'type':'setLook','look':'warm'}]},{'id':'look-2','condition':{'name':'time','op':'==','value':200},'then':[{'type':'setLook','look':'night'}]},{'id':'look-3','condition':{'name':'time','op':'==','value':300},'then':[{'type':'setLook','look':'cold'}]}]
# ---------- combos, boss rewards, and power that shows
for nm,ini in (('combo',0),('frenzy',0)): p['variables'].append({'name':nm,'initial':ini,'saved':False})
bt=copy.deepcopy([o for o in pl['objects'] if o['id']=='bosstext'][0])
bt.update(id='combotext',name='combotext',y=216,tags=['comboui'],visible=False);bt['visual'].update(text='COMBO {combo} / 40',size=24,color='#ff9a3c')
ft=copy.deepcopy(bt);ft.update(id='frenzytext',name='frenzytext',tags=['frenzyui'],visible=False);ft['visual'].update(text='FRENZY  {frenzy}s',size=30,color='#ffd45e')
pl['objects']+=[bt,ft]
prefab('nova',760,760,{'kind':'ellipse','color':'#ffd45e'},opacity=0.35,tags=['nova'],behaviors=[{'type':'attach','targetTag':'player','offsetX':-352,'offsetY':-352},{'type':'lifetime','seconds':0.4}],z=-1)
# a combo METER: every kill adds one, it leaks one every half second, a crowd fills it; full = FRENZY for 8 s (a gold nova each second)
R['r-33']['then']=[a for a in R['r-33']['then'] if a['type']!='destroy']+[{'type':'setVariable','name':'combo','op':'add','amount':1}]+[a for a in R['r-33']['then'] if a['type']=='destroy']
R['r-33']['sub']=[
 {'id':'combo-show','condition':{'name':'combo','op':'>=','value':3},'also':[{'name':'frenzy','op':'==','value':0}],'then':[{'type':'show','target':{'by':'tag','tag':'comboui'}}]},
 {'id':'combo-full','condition':{'name':'combo','op':'>=','value':40},'also':[{'name':'frenzy','op':'==','value':0}],'then':[
   {'type':'setVariable','name':'frenzy','op':'set','amount':8},{'type':'hide','target':{'by':'tag','tag':'comboui'}},{'type':'show','target':{'by':'tag','tag':'frenzyui'}},
   {'type':'spawn','prefab':'nova','at':{'by':'tag','tag':'player'}},{'type':'vfx','effect':'combo','at':{'by':'tag','tag':'player'},'scale':2.2},
   {'type':'floatText','target':{'by':'tag','tag':'player'},'text':'FRENZY!','color':'#ffd45e','size':34},
   {'type':'playSound','sound':'powerup','volume':60},{'type':'shake','strength':10},{'type':'setOpacity','target':{'by':'id','id':'halo'},'opacity':0.5},{'type':'setColor','target':{'by':'id','id':'halo'},'color':'#ffd45e'}]}]
pl['rules']+=[
 {'id':'combo-leak','when':{'type':'every','seconds':0.5},'condition':{'name':'combo','op':'>','value':0},'also':[{'name':'frenzy','op':'==','value':0}],'then':[{'type':'setVariable','name':'combo','op':'subtract','amount':1}],
  'sub':[{'id':'combo-hide','condition':{'name':'combo','op':'<','value':3},'then':[{'type':'hide','target':{'by':'tag','tag':'comboui'}}]}],'group':'Combo','note':'The meter leaks one every half second; only a crowd of kills keeps it climbing'},
 {'id':'frenzy-tick','when':{'type':'every','seconds':1},'condition':{'name':'frenzy','op':'>','value':0},'then':[{'type':'setVariable','name':'frenzy','op':'subtract','amount':1},
   {'type':'spawn','prefab':'nova','at':{'by':'tag','tag':'player'}},{'type':'vfx','effect':'shockwave','at':{'by':'tag','tag':'player'},'color':'#ffd45e','scale':2.6},{'type':'playSound','sound':'zap','volume':25}],
  'sub':[{'id':'frenzy-end','condition':{'name':'frenzy','op':'<=','value':0},'then':[{'type':'setVariable','name':'combo','op':'set','amount':0},{'type':'hide','target':{'by':'tag','tag':'frenzyui'}},{'type':'setOpacity','target':{'by':'id','id':'halo'},'opacity':0.1}]}],'group':'Combo','note':'Frenzy: a gold nova every second for 8 seconds'},
 {'id':'nova-hit','when':{'type':'touch','a':{'by':'tag','tag':'nova'},'b':{'by':'tag','tag':'enemy'}},'condition':None,'then':[{'type':'setValue','target':'second','name':'hp','op':'subtract','amount':22},{'type':'flash','target':'second','color':'#fff3a0','seconds':0.1}],'group':'Combo'}]
R['r-4']['then']+=[{'type':'setVariable','name':'combo','op':'set','amount':0},{'type':'setVariable','name':'frenzy','op':'set','amount':0},{'type':'hide','target':{'by':'tag','tag':'comboui'}},{'type':'hide','target':{'by':'tag','tag':'frenzyui'}},{'type':'setOpacity','target':{'by':'id','id':'halo'},'opacity':0}]
# a boss falling: the first gives a gold shower, full health and a nova; the last one's fall plays before the win screen
R['r-32']['sub'].append({'id':'boss-reward','condition':{'name':'time','op':'<','value':300},'then':[
  {'type':'vfx','effect':'bigImpact','at':'first','scale':1.8},{'type':'vfx','effect':'defeat','at':'first','color':'#ffd45e','scale':2.5},
  {'type':'spawn','prefab':'gem','at':'first','count':40,'limit':190},{'type':'spawn','prefab':'nova','at':{'by':'tag','tag':'player'}},
  {'type':'setVariable','name':'hp','op':'add','amount':15},{'type':'floatText','target':{'by':'tag','tag':'player'},'text':'BOSS DOWN! +HP','color':'#ffd45e','size':28},
  {'type':'slowMotion','amount':0.3,'seconds':1.2},{'type':'zoomPunch','amount':0.12,'seconds':0.4},{'type':'playSound','sound':'powerup','volume':70}]})
for sub in R['r-32']['sub']:
  if sub['id']=='s-31': sub['then']=[{'type':'vfx','effect':'bigImpact','at':'first','scale':2.2},{'type':'vfx','effect':'defeat','at':'first','color':'#4fd2ff','scale':3.0},{'type':'slowMotion','amount':0.25,'seconds':1.6},{'type':'wait','seconds':1.4}]+sub['then']
# the hero's power shows: a halo that changes colour with the hero's level, bigger lightning, a bigger garlic aura
halo=copy.deepcopy(P['nova']);halo.update(id='halo',name='halo',x=0,y=0,width=190,height=190,opacity=0,tags=[],visible=True,z=-1)
halo['behaviors']=[{'type':'attach','targetTag':'player','offsetX':-67,'offsetY':-67}];halo['visual']={'kind':'ellipse','color':'#8fd6ff'}
pl['objects'].append(halo)
for lv,col,op in ((4,'#8fd6ff',0.16),(9,'#ffd45e',0.24),(14,'#ff9ae6',0.32),(19,'#ffffff',0.4)):
  pl['rules'].append({'id':f'halo-{lv}','when':{'type':'variable','name':'level','op':'>=','value':lv},'condition':None,'then':[{'type':'setColor','target':{'by':'id','id':'halo'},'color':col},{'type':'setOpacity','target':{'by':'id','id':'halo'},'opacity':op},{'type':'vfx','effect':'powerUp','at':{'by':'tag','tag':'player'},'color':col,'scale':1.3}],'group':'Power'})
R['r-14']['then'].append({'type':'resize','target':{'by':'tag','tag':'zap'},'width':{'formula':'150 + 24 * lvl.5'},'height':{'formula':'150 + 24 * lvl.5'}})
pl['rules'].append({'id':'aura-grows','when':{'type':'called','name':'apply','in1':'pick'},'condition':{'name':'lvl.3','op':'>=','value':1},'then':[
  {'type':'resize','target':{'by':'tag','tag':'aura'},'width':{'formula':'245 + 30 * lvl.3'},'height':{'formula':'245 + 30 * lvl.3'}},
  {'type':'setBehavior','target':{'by':'tag','tag':'aura'},'behavior':'attach','setting':'offsetX','op':'set','amount':{'formula':'28 - (245 + 30 * lvl.3) / 2'}},
  {'type':'setBehavior','target':{'by':'tag','tag':'aura'},'behavior':'attach','setting':'offsetY','op':'set','amount':{'formula':'28 - (245 + 30 * lvl.3) / 2'}}],'group':'Power'})
# the longer the run, the harder a touch hurts: 3 at the start, 17 at five minutes. Standing still in a corner stops working.
for a in R['r-8']['then']:
  if a.get('type')=='setVariable' and a.get('name')=='hp': a['amount']={'formula':'3 + time / 22'}
used=json.dumps([p['scenes'],p['lists']])
for a in [a for a in A if f'"{a}"' not in used]: del A[a]
left=sorted({o['visual'].get('asset') for s in p['scenes'] for o in s['objects']+s['prefabs'] if o['visual']['kind']=='image'}-set(A));print('missing',left)
p['meta'].update(name='Village Survivors',background='#3c5a2a');p['app']['appId']='com.example.villagesurvivors'
json.dump(p,open(HERE+'../village-survivors.json','w'),ensure_ascii=False);print('objects',len(pl['objects']),'assets',len(A),sum(len(a['src']) for a in A.values())*3//4096,'KB')
