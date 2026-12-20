import sys,os
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
from lib import *
from maps import S1,S2,S3,S4
ROOT=os.path.abspath(os.path.join(HERE,'..','..','..','..'))+'/';OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'..','game.json')
p=json.load(open(ROOT+'examples/night-survivors.json'));p['assets']=A
sc={s['id']:s for s in p['scenes']};base=sc['play'];O={o['id']:o for s in p['scenes'] for o in s['objects']}
PX='Press Start 2P';TAG=lambda t,**k:{'by':'tag','tag':t,**k};ID=lambda i:{'by':'id','id':i};HERO=TAG('player')
setv=lambda n,a,op='set':{'type':'setVariable','name':n,'op':op,'amount':a}
fm=lambda s:{'formula':s}
snd=lambda n,v=50,**k:{'type':'playSound','sound':n,'volume':v,**k}
C=lambda n,o,v:{'name':n,'op':o,'value':v}
def rule(id,when,then,cond=None,also=None,sub=None,group='Run',note=None,otherwise=None):
  r={'id':id,'when':when,'condition':cond,'then':then,'group':group}
  if also: r['also']=also
  if sub: r['sub']=sub
  if note: r['note']=note
  if otherwise: r['otherwise']=otherwise
  return r
every=lambda s:{'type':'every','seconds':s if isinstance(s,(int,float)) else fm(s)}
# ================= sounds and music of the pack
AU='Audio/';SO=AU+'Sounds/'
for i,f in {'s-fire':'Elemental/Fireball.wav','s-ice':'Magic & Skill/Magic1.wav','s-orb':'Magic & Skill/Magic3.wav','s-boom':'Elemental/Explosion2.wav','s-kunai':'Whoosh & Slash/Slash.wav','s-star':'Whoosh & Slash/Slash3.wav','s-giant':'Whoosh & Slash/Slash5.wav','s-zap':'Magic & Skill/Magic2.wav','s-water':'Elemental/Water5.wav','s-meteor':'Elemental/Explosion4.wav','s-hurt':'Hit & Impact/Impact.wav','s-kill':'Hit & Impact/Hit3.wav','s-gem':'Bonus/Coin.wav','s-alert':'Alert/Alert3.wav','s-bossdie':'Elemental/Explosion6.wav','s-click':'Menu/Accept.wav','s-no':'Menu/Cancel.wav','s-power':'Bonus/PowerUp1.wav','s-jump':'Jump & Bounce/Bounce.wav','s-heal':'Magic & Skill/Heal.wav','s-whirl':'Whoosh & Slash/Whoosh.wav','s-dash':'Whoosh & Slash/Launch.wav','s-perfect':'Bonus/Bonus2.wav','s-ready':'Magic & Skill/Spirit.wav','s-aim':'Magic & Skill/Strange.wav','s-lock':'Menu/Accept5.wav','s-strike':'Whoosh & Slash/Sword2.wav','s-clang':'Hit & Impact/Hit6.wav','s-fuse':'Alert/Alert5.wav','s-run':'Alert/Alert2.wav',
  's-wings':'Creature/Wings2.wav','s-pour':'Elemental/Water3.wav','s-jar':'Bonus/Bonus.wav','s-dig':'Jump & Bounce/Bounce3.wav','s-erupt':'Hit & Impact/Impact4.wav','s-steal':'Hit & Impact/Hit2.wav','s-dive':'Elemental/Explosion3.wav',
  's-drop':'Hit & Impact/Hit7.wav','s-mine':'Elemental/Explosion5.wav','s-twin':'Magic & Skill/Magic4.wav','s-twincut':'Whoosh & Slash/Slash4.wav'}.items(): sound(i,SO+f,'32k',22050)
for i,f in {'j-level':'LevelUp1','j-evolve':'Success2','j-clear':'Secret1','j-over':'GameOver','j-win':'Success1'}.items(): sound(i,AU+f'Jingles/{f}.wav','40k')
for i,f in {'m-title':'4 - Village','m-1':'1 - Adventure Begin','m-2':'19 - Ascension','m-3':'24 - Final Area','m-boss':'17 - Fight','m-4':'13 - Mystical','m-boss4':'34  - Fight'}.items(): sound(i,AU+f'Musics/{f}.ogg','48k',32000)
# ================= variables, lists
for v in('tk','st','bt','bc','wt1','wt2','wt3','wt4','wt5','ok','evo','clear','n','c1Idx','c2Idx','c3Idx','homeX','homeY','inv','perf','hits','gap','side','told','pts','rk','hh','sp','aim','aimT','aimLeft','picks','picksMax','ready','used','fus','hc','pa','pb','qa','qb','hi','fa','fb','sk','dx','dy','dl','ux','uy','ext','ex.1','ex.2','ex.3','ey.1','ey.2','ey.3','kl','pn',*[f'lvl.{i}' for i in range(11,19)],'tx.1','tx.2','tx.3','ty.1','ty.2','ty.3','rage','rageStart','bossHalf','bossX','bossY','bdx','bdy','bdl','l1x','l1y','l2x','l2y','l3x','l3y','kb','tcount','goalOn','gx','gy','gd','shrineHp','shrineOk','totemHp','qinv','wcool','gi','price.spirit','wcount','carry','jcool','oasisOk','sx','sy','tdx','tdy','tdl','told4','toldj'): p['variables'].append({'name':v,'initial':0,'saved':False})
p['variables']+=[{'name':'owned3','initial':0,'saved':True},{'name':'shop.spirit','initial':0,'saved':True},{'name':'stage','initial':1,'saved':False},{'name':'spNeed','initial':38,'saved':False}]
# the fourth ninja (Night Ninja): his mines are card 19 (lvl.19), their fusion with the kunai card 20 (lvl.20);
# tb.k: was pick k the boss (his clones then go for it); fp*: the pictures and name of the fusion scene; hm, hk: hint helpers
p['variables']+=[{'name':v,'initial':0,'saved':False} for v in('lvl.19','lvl.20','tb.1','tb.2','tb.3','fpa','fpb','fpc','fpn','hm','hk')]+[{'name':'owned4','initial':0,'saved':True}]
for v in p['variables']:
  if v['name']=='cap': v['initial']=48
p['textVariables']+=[{'name':f'c{k}Tag','initial':'','saved':False} for k in(1,2,3)]+[{'name':f'c{k}F','initial':'','saved':False} for k in(1,2,3)]+[{'name':'evoName','initial':'','saved':False},{'name':'rank','initial':'','saved':False},{'name':'rankWord','initial':'','saved':False},{'name':'goalWord','initial':'','saved':False}]
WEAP=[('FIRE BOLT','ICE FAN','STORM ORB'),('KUNAI RING','MAGIC STARS','GIANT STARS'),('LEAF RING','FIRE RING','ICE STORM'),('STAR GUARD','BLADE GUARD','FLAME GUARD'),('THUNDER','GEYSER','METEORS')]
WD=[['Hits nearest foe','Two bolts','3 spikes pierce all','5 spikes pierce all','Orbs that explode'],['Kunai all around','More kunai','Storm of stars','Bigger storm','Huge cutting stars'],['Cuts foes near you','Wider ring','Burns foes near you','Wider fire','Freezes a big area'],['Two circling stars','Three stars','Four big blades','Faster blades','Four balls of fire'],['Lightning from sky','Two strikes','Water bursts up','Four geysers','Rocks from the sky']]
PASS=[('SWIFT BOOTS','Run faster'),('BIG HEART','+20 health, heals'),('MAGNET','Pulls gems from far'),('MIGHT','+10% damage'),('HASTE','Fires 8% faster')]
# two finished weapons become one: 1+2, 2+3, 3+4, 4+5, 5+1. Any three weapons always hold at least one pair.
FUSE=[('BURNING STARS','Huge stars on fire'),('BLIZZARD','Spiral of ice stars'),('SUN WHEEL','A wheel of fire'),('VOLCANO','Rocks burst out'),('THUNDER CORE','Orb full of thunder')]
GIFT=[('RICE BOWL','Heals 40 health'),('COIN BAG','+50 gold'),('SPIRIT SCROLL','Fills your special')]
# the Night Ninja's own weapon (card 19: only he starts with it, so only he is offered it) and its fusion with the kunai (card 20)
MINE=('CALTROPS','DYNAMITE','BLAST CRATES');MD=['Spikes behind you','More spikes','Dynamite that blows','Two sticks at once','Crates: huge blasts'];MFUSE=('CLUSTER MINES','Blasts throw kunai');MPART=2
names=[WEAP[w][(0,0,1,1,2)[l]] for w in range(5) for l in range(5)]+[n for n,_ in PASS+FUSE+GIFT for _ in range(5)]+[MINE[(0,0,1,1,2)[l]] for l in range(5)]+[MFUSE[0]]*5
descs=[WD[w][l] for w in range(5) for l in range(5)]+[d for _,d in PASS+FUSE+GIFT for _ in range(5)]+MD+[MFUSE[1]]*5
tags=[('NEW!','LEVEL 2','NEW FORM!','LEVEL 4','FINAL FORM!')[l] for w in range(5) for l in range(5)]+[('NEW!' if l==0 else f'LEVEL {l+1}') for _ in PASS for l in range(5)]+['FUSION!']*25+['GIFT']*15+[('NEW!','LEVEL 2','NEW FORM!','LEVEL 4','FINAL FORM!')[l] for l in range(5)]+['FUSION!']*5
assert max(map(len,descs))<=19,max(descs,key=len)
assert len(names)==100 and names[90]=='CALTROPS' and names[95]=='CLUSTER MINES'  # card c, level l is at (c - 1) * 5 + l
p['lists']=[{'name':'upName','kind':'text','initial':names},{'name':'upDesc','kind':'text','initial':descs},{'name':'upTag','kind':'text','initial':tags},{'name':'pool','kind':'number','initial':[]},{'name':'fuseHint','kind':'text','initial':[' ']+[f'+ {WEAP[w][(0,0,1,1,2)[l]]} = FUSION' for w in range(5) for l in range(5)]+[f'{WEAP[w][2]} + {WEAP[(w+1)%5][2]}' for w in range(5)]+[f'+ {MINE[(0,0,1,1,2)[l]]} = FUSION' for l in range(5)]+[f'{MINE[2]} + {WEAP[MPART-1][2]}']},{'name':'goalWords','kind':'text','initial':[' ','SHRINE SAVED! +15','THE SHRINE FELL']+[f'TOTEMS BROKEN {k}/3' for k in range(4)]+[f'WATER BROUGHT {k}/3' for k in range(4)]},{'name':'rankList','kind':'text','initial':['C','B','A','S']},{'name':'rankGift','kind':'text','initial':['KEEP TRYING!','+40 GOLD','+80 GOLD, HALF HEAL','+150 GOLD, FULL HEAL']}]
# ================= people
hero={'pl-c1':'Actor/CharacterAnimated/NinjaBlue/Separate/Walk.png','pl-c2':'Actor/CharacterAnimated/NinjaRed2/Separate/Walk.png','pl-c3':'Actor/CharacterAnimated/NinjaGreen/Separate/Walk.png','pl-c4':'Actor/CharacterAnimated/NinjaDark/Separate/Walk.png'}
def monster(id,name,w,h,spd,hp,tags=(),fps=8,g=1.5,**k):
  d=f'Actor/Monster/{name}/';f=next(x for x in [d+'SpriteSheet.png',d+name+'.png']+[d+q for q in sorted(os.listdir(PK+d)) if q.endswith('.png') and 'Face' not in q] if os.path.exists(PK+x))
  return obj(id,0,0,w,h,person(f'{id}',f,fps,g),tags=['enemy',*tags],behaviors=[{'type':'chase','targetTag':'player','speed':spd,'space':6}]+([{'type':'attack','targetTag':'player','reach':270,'slot':'big','prepare':.05,'telegraph':1.0,'indicator':'direction','active':.45,'recover':1.8,'cooldown':1.8,'lunge':760,'warnColor':'#ff3b30'}] if 'big' in tags else []),values={'hp':hp,'take':k.pop('take',1)},stands=True,**k)
STG={
 1:dict(name='CHERRY VILLAGE',land=S1,weather='leaves',bg='#6fa32f',music='m-1',bt=95,hurt=5,boss=('KING TOAD',3200),
   foes=[monster('e1-a','YellowsBat',50,46,125,5,fps=12),monster('e1-b','RedOctopus',56,50,85,12),monster('e1-c','Bear',84,80,78,90,('big',),g=1.45,take=.3),monster('e1-d','Spirit',52,52,165,22),monster('e1-e','Mushroom',60,56,70,26,('bomber',))],
   runs=(42,74),waves=[(0,10,(.9,0,0,0,0)),(10,26,(1.4,.4,.04,0,.04)),(26,50,(1.8,1.0,.08,.1,.05)),(50,70,(2.0,1.3,.11,.5,.06)),(70,999,(2.0,1.4,.14,.6,.07))]),
 2:dict(name='FROZEN VALLEY',land=S2,weather='snow',bg='#e8e2ea',music='m-2',bt=100,hurt=7,boss=('BLUE SHOGUN',7800),
   foes=[monster('e2-a','SpiderRed',52,48,150,24,fps=12),monster('e2-b','AxolotBlue',56,56,108,56),monster('e2-c','Panda',88,84,86,230,('big',),g=1.45,take=.3),monster('e2-d','KappaRed',58,60,80,70,('shooter',)),monster('e2-e','Mushroom2',60,56,80,80,('bomber',))],
   runs=(22,52,80),waves=[(0,15,(2.2,.7,.05,0,.06)),(15,35,(2.7,1.2,.1,.14,.06)),(35,60,(3.0,1.6,.15,.2,.07)),(60,999,(3.2,1.8,.2,.25,.08))]),
 3:dict(name='BURNT LANDS',land=S3,weather='embers',bg='#b08e7c',music='m-3',bt=105,hurt=6,boss=('SKY DRAGON',12500),
   foes=[monster('e3-a','Skull',54,54,162,62,fps=10),monster('e3-b','Flam',58,58,118,130,('split',)),monster('e3-c','Cyclope2',92,88,92,520,('big',),g=1.45,take=.3),monster('e3-d','DragonYellow',62,62,85,160,('shooter',)),monster('e3-e','Larva',60,58,86,190,('bomber',))],
   runs=(24,52,82),waves=[(0,15,(2.4,.6,.06,.06,.05)),(15,40,(2.9,1.1,.11,.14,.06)),(40,70,(3.2,1.4,.16,.2,.07)),(70,999,(3.4,1.6,.2,.24,.08))]),
 # stage 4: bring water to the dry oasis. Snakes swarm, lizards press, the grey rex charges, red eyes throw fans of three, moles dig under you
 4:dict(name='SUN DESERT',land=S4,weather='none',bg='#ffad5d',music='m-4',bt=110,hurt=8,boss=('STORM TENGU',27000),
   foes=[monster('e4-a','Snake3',50,48,172,100,fps=10),monster('e4-b','Reptile',58,56,122,210,fps=9),monster('e4-c','Grey Trex',94,88,96,860,('big',),g=1.45,take=.3),monster('e4-d','Eye2',54,58,82,240,('shooter',)),monster('e4-e','Mole2',60,56,98,280,('burrow',))],
   runs=(28,60,88),waves=[(0,15,(2.6,.9,.07,.07,.09)),(15,40,(3.2,1.4,.12,.16,.13)),(40,75,(3.5,1.7,.18,.22,.15)),(75,999,(3.8,1.9,.22,.26,.17))])}
# (2026-12-19: the owner lost the trial's stage 4 again and again, with a test hero far weaker than a real arrival; then
# found a softened stage with a real-arrival hero too easy: "between this and that". Now: the trial's crowd and contact
# damage, a tengu of 27,000, softer dive and whirlwinds, fewer thieves.)
STG[4]['foes'][4]['values'].update(mt=0,mr=0)
# gold racoons come only for the water you carry: quick, weak, they knock it out of your hands
THIEF=monster('thief','GoldRacoon',58,56,275,150,('thief',));THIEF['glow']='#fff3a0'
food=obj('food',0,0,56,56,img(add('food',op('Items/Food/Sushi.png'))),tags=['food'],stands=True,behaviors=[{'type':'lifetime','seconds':20},{'type':'pulse','amount':.12,'seconds':.8}])
mini=monster('mini','Flam',34,34,150,22);mini['values']['hp']=50
for s_ in STG.values():
  for q in s_['foes']:
    q['values']['hp']=round(q['values']['hp']*1.8)
    for b_ in q['behaviors']:
      if b_['type']=='chase': b_['speed']=round(b_['speed']*1.06)
  s_['waves']=[(a,b,tuple(round(v*.72,2) for v in m)) for a,b,m in s_['waves']]
RAID=copy.deepcopy(STG[2]['foes'][1]);RAID['id']='e2-r';RAID['tags']=RAID['tags']+['raider'];next(b_ for b_ in RAID['behaviors'] if b_['type']=='chase')['targetTag']='shrine';RAID['values']['hp']=90
# ================= effects: every one is a strip of the pack
FX='FX/'
def fx(id,f,n,size,fps=18,ratio=1,tags=(),**k): return once(id,frames('f-'+id,FX+f,n),size,round(size*ratio),fps,tags,**k)
def fxs(id,f,n,skip,size,fps,tags=()): return once(id,[add(f'f-{id}{k}',c) for k,c in enumerate(cut(op(FX+f),n)[skip:])],size,size,fps,list(tags))
E=[fx('h-flam','Elemental/Flam/SpriteSheet.png',8,92,24,1.2),fx('h-ice','Elemental/Ice/SpriteSheetB.png',9,100,26),fx('h-cut','Attack/Cut/SpriteSheet.png',4,104,20),fx('h-cutx','Attack/CutX/SpriteSheet.png',4,116,18),fx('h-claw','Attack/ClawDouble/SpriteSheet.png',4,130,16),
   fx('puff','Smoke/Smoke/SpriteSheet.png',6,104,18),fxs('boom','Elemental/Explosion/SpriteSheet.png',9,2,270,20,('boom',)),fxs('blastfx','Elemental/Explosion/SpriteSheet.png',9,2,420,14),
   fx('zap1','Elemental/Thunder/SpriteSheet.png',8,150,18,1.4,('zap',)),fx('zap2','Elemental/WaterPillar/SpriteSheet.png',9,170,16,1.37,('zap',)),fxs('zap3','Elemental/Rock/SpriteSheet.png',14,4,190,18,('zap',)),
   fx('boost','Magic/Boost/SpriteSheet.png',8,330,14,.66),fx('sparks','Magic/Spark/SpriteSheet.png',9,300,14,1.17),fx('warn','Magic/Circle/SpriteSheetOrange.png',4,420,5,1,z=0),fx('quake','Elemental/RockSpike/SpriteSheet.png',10,150,18,.89,('quake',)),fx('healfx','Magic/Circle/SpriteSheetSpark.png',6,220,14)]
for e in E:
  if e['id'] in('zap1','zap2'): e['stands']=False
E+=[fx('slash1','Slash/SpriteSheetSlash02.png',6,420,20,.76),fx('slash2','Slash/SpriteSheetMulti.png',9,330,22),fx('shock','Magic/Circle/SpriteSheetWhite.png',4,380,14),fx('landing','Magic/Circle/SpriteSheetSpark.png',6,200,16),obj('strike',0,0,300,300,{'kind':'rect','color':'#000000'},opacity=0,tags=['strike'],behaviors=[{'type':'lifetime','seconds':.12}]),fxs('eboom','Elemental/Explosion/SpriteSheet.png',9,2,200,18,('eboom',))]
def warm(im):
  # the same blow in fire colours: white stays white, light blue turns yellow, dark blue turns red
  q=im.copy();px=q.load()
  for y in range(q.height):
    for x in range(q.width):
      a,b,c,t=px[x,y]
      if t and c>a+12: px[x,y]=(255,196,64,t) if a>120 else (232,84,34,t)
  return q
def fxw(id,f,n,size,fps,ratio=1,tags=()): return once(id,[add(f'f-{id}{k}',c) for k,c in enumerate(cut(warm(op(FX+f)),n))],size,round(size*ratio),fps,list(tags))
E+=[fxw('fcut','Slash/SpriteSheetSlash02.png',6,250,18,.76),fxw('fring','Slash/SpriteSheetCircular.png',7,230,20),fx('fburst','Elemental/Flam/SpriteSheet.png',8,190,17,1.2),fxs('lava','Elemental/Rock/SpriteSheetB.png',14,7,200,15,('lava',)),
  obj('slice',0,0,190,190,{'kind':'rect','color':'#000000'},opacity=0,tags=['slice'],behaviors=[{'type':'lifetime','seconds':.12}]),
  obj('ldot',0,0,34,34,{'kind':'rect','color':'#ff5a2a','radius':17,'outline':'#ffe9a0'},tags=['spot'],z=5,behaviors=[{'type':'lifetime','seconds':.5},{'type':'pulse','amount':.3,'seconds':.12}])]
def tint(im,light,dark):
  q=im.copy();px=q.load()
  for y in range(q.height):
    for x in range(q.width):
      a,b,c,t=px[x,y]
      if t and c>a+12: px[x,y]=light+(t,) if a>120 else dark+(t,)
  return q
def fxt(id,f,n,size,fps,light,dark,ratio=1,tags=()): return once(id,[add(f'f-{id}{k}',c) for k,c in enumerate(cut(tint(op(FX+f),light,dark),n))],size,round(size*ratio),fps,list(tags))
E+=[fxt('gring','Slash/SpriteSheetCircular.png',7,520,20,(200,255,150),(40,150,60)),fxt('gshock','Magic/Circle/SpriteSheetWhite.png',4,560,14,(220,255,190),(80,190,90)),fx('leafs','Elemental/Plant/SpriteSheet.png',8,360,16),
  obj('bloom',0,0,540,540,{'kind':'rect','color':'#000000'},opacity=0,tags=['bloom'],behaviors=[{'type':'lifetime','seconds':.12}]),
  obj('bdot',0,0,40,40,{'kind':'rect','color':'#ff3b30','radius':20,'outline':'#ffe9a0'},tags=['bdot'],z=5,behaviors=[{'type':'lifetime','seconds':1.15},{'type':'pulse','amount':.3,'seconds':.15}]),
  obj('bflame',0,0,124,150,anim(frames('bfl',FX+'Elemental/Flam/SpriteSheet.png',8),14),tags=['bfire'],behaviors=[{'type':'lifetime','seconds':1.5}])]
def totempics():
  pil=st(*STAMP['gpillar'][:5]);px=pil.load()
  for y in range(pil.height):
    for x in range(pil.width):
      a,b,c,t=px[x,y]
      if t: v=(a+b+c)//3;px[x,y]=(min(255,v+70),max(0,v-30),max(0,v-40),t) if v>40 else (a,b,c,t)
  fl=cut(op(FX+'Elemental/Flam/SpriteSheet.png'),8);o=[]
  for k in range(4):
    q=Image.new('RGBA',(40,84));d=ImageDraw.Draw(q);d.ellipse((2,70,37,83),fill=(255,90,20,90+20*(k%2)));d.ellipse((8,73,31,81),fill=(255,170,40,120));q.alpha_composite(pil,(12,34))
    f=fl[(2,3,4,3)[k]];f=f.resize((round(f.width*1.5),round(f.height*1.5)),0);q.alpha_composite(f,(20-f.width//2,max(0,40-f.height)));o.append(add(f'totem{k}',q))
  return o
E+=[obj('totem',0,0,130,273,anim(totempics(),8),tags=['enemy','totem'],values={'hp':2400,'take':1},stands=True,touch={'priority':10,'padding':10}),obj('tbar',0,0,130,16,{'kind':'bar','variable':'totemHp','max':2400,'color':'#ff7a3a','back':'#2e2230'},tags=['tbar'],z=5,behaviors=[{'type':'attach','targetTag':'totem','offsetX':0,'offsetY':-24}])]
def thin():
  q=Image.new('RGBA',(24,24));d=ImageDraw.Draw(q)
  for a in range(0,360,90): d.arc((1,1,22,22),a+12,a+78,fill='#ffe9a0',width=1)
  return q
def corners(c):
  q=Image.new('RGBA',(28,28));d=ImageDraw.Draw(q)
  for (x,y),(b,e) in(((1,1),(1,1)),((26,1),(-1,1)),((1,26),(1,-1)),((26,26),(-1,-1))): d.line((x,y,x+6*b,y),fill=c,width=2);d.line((x,y,x,y+6*e),fill=c,width=2)
  return q
E+=[obj('aimring',0,0,78,78,img(add('thin',thin())),tags=['aimring'],z=5),obj('bigring',0,0,170,170,img(add('cor1',corners('#ffd45e'))),tags=['aimring'],z=5,behaviors=[{'type':'pulse','amount':.1,'seconds':.2}]),obj('bossring',0,0,300,300,img(add('cor2',corners('#ff5a4a'))),tags=['aimring'],z=5,behaviors=[{'type':'pulse','amount':.12,'seconds':.2}])]
def lockpic(n):
  q=Image.new('RGBA',(28,28));d=ImageDraw.Draw(q)
  for a,b in(((1,1),(1,1)),((26,1),(-1,1)),((1,26),(1,-1)),((26,26),(-1,-1))): d.line((a[0],a[1],a[0]+7*b[0],a[1]),fill='#ff4a3a',width=2);d.line((a[0],a[1],a[0],a[1]+7*b[1]),fill='#ff4a3a',width=2)
  for k in range(n): d.rectangle((14-n*3+k*6,12,14-n*3+k*6+3,16),fill='#ffffff')
  return q
E+=[obj(f'spot{n}',0,0,150,150,img(add(f'spot{n}',lockpic(n))),tags=['spot'],z=6,behaviors=[{'type':'lifetime','seconds':1.2},{'type':'pulse','amount':.12,'seconds':.2}]) for n in(1,2,3)]+[obj('autospot',0,0,10,10,{'kind':'rect','color':'#000000'},opacity=0,tags=['autospot'],behaviors=[{'type':'lifetime','seconds':.5}])]
def emote(id,k,w,h,life,up=0):
  im=op(f'Ui/Emote/emote{k}.png');q=Image.new('RGBA',(im.width,im.height+up));q.paste(im,(0,0));return obj(id,0,0,w,h,img(add('em-'+id,q)),z=3,behaviors=[{'type':'lifetime','seconds':life},{'type':'pulse','amount':.15,'seconds':.4}])
E+=[emote('dizzy',3,64,190,1.6,28),emote('bang',22,66,61,1.1),emote('lbang',22,78,72,1.8)]
E[-1]['tags']=['lbang']
bm=op('Items/Projectile/Bomb.png');wc=cut(op(FX+'Magic/Circle/SpriteSheetOrange.png'),4);mk=[]
for k in range(6):
  q=Image.new('RGBA',(64,64));d=ImageDraw.Draw(q);d.ellipse((2,2,61,61),fill=(226,50,40,(70,110)[k%2]),outline=(255,230,160,255));rr=30-k*5;d.ellipse((32-rr,32-rr,32+rr,32+rr),outline=(255,255,255,255));q.alpha_composite(bm,(26,25));mk.append(add(f'mark{k}',q))
MARK=obj('mark',0,0,220,220,img(mk[0],frames=mk[1:],fps=5,once=True),tags=['mark'],behaviors=[{'type':'lifetime','seconds':1.35}],z=0)
RUN={1:('WildBoar/SpriteSheet.png',92,86,470),2:('Horse/SpriteSheetBlackSide.png',126,88,560),3:('Lion/SpriteSheetRedSide.png',150,80,640),4:('Hyena/SpriteSheet.png',100,92,690)}
def runner(n,side):
  f,w,h,spd=RUN[n];ids=[]
  for k,c in enumerate(cut(op('Actor/Animal/'+f),2)):
    if side<0: c=c.transpose(Image.FLIP_LEFT_RIGHT)
    ids.append(add(f'run{n}{"L" if side<0 else "R"}{k}',c))
  return obj('runL' if side<0 else 'runR',0,0,w,h,anim(ids,10),tags=['ehit','runner'],stands=True,behaviors=[{'type':'mover','vx':spd*side,'vy':0,'speedVariable':'','atEdge':'nothing'},{'type':'lifetime','seconds':3.0}])
# shots point up, as the engine turns them the way they fly
rot=lambda im:im.rotate(90,expand=True)
def shot(id,fr,w,h,life,tags,fps=14,**k):
  ids=[add(f'{id}{i}',c) for i,c in enumerate(fr)];return obj(id,0,0,w,h,anim(ids,fps) if len(ids)>1 else img(ids[0]),tags=list(tags),behaviors=[{'type':'lifetime','seconds':life}]+k.pop('more',[]),z=2,**k)
PR=FX+'Projectile/'
ice=[rot(c) for c in cut(op(PR+'IceSpike.png'),8)];big=cut(op(PR+'BigEnergyBall.png'),4);fb=cut(op(PR+'Fireball.png'),4);eb=cut(op(PR+'EnergyBall.png'),4);ku=[rot(op(PR+'Kunai.png'))];sm=cut(op(PR+'ShurikenMagic.png'),2);bs=cut(op(PR+'BigShuriken.png'),2);rk=cut(op(PR+'SpriteSheetRock.png'),4)
SH=[shot('w-fire',fb,62,62,1.5,['w-fire']),shot('w-ice',ice,42,76,.9,['w-ice'],20),shot('w-orb',big,96,96,1.8,['w-orb'],12),shot('w-kunai',ku,20,56,.95,['w-kn']),shot('w-star',sm,56,56,1.1,['w-kn'],18),shot('w-giant',bs,128,128,1.5,['w-kn','giant'],16),
    shot('e-spit',eb,48,48,3.2,['ehit']),shot('e-ice',ice,44,80,3.0,['ehit'],20),shot('e-fire',fb,72,72,3.0,['ehit']),shot('quakeshot',[Image.new('RGBA',(4,4))],40,40,.75,['quakeshot'])]
# ---------- fused weapons: drawn from the pack's own pieces
def burnstar():
  fl=cut(op(FX+'Particle/Fire.png'),8);o=[]
  for k in range(4):
    q=Image.new('RGBA',(40,40));d=ImageDraw.Draw(q);d.ellipse((4,4,35,35),fill=(255,130,20,90));d.ellipse((9,9,30,30),fill=(255,220,90,150))
    for i in range(12): a=(i/12+k/48)*2*math.pi;p=fl[(i+k)%5];q.alpha_composite(p,(int(20+14*math.cos(a)-p.width/2),int(20+14*math.sin(a)-p.height/2)))
    b=bs[k%2].copy();px=b.load()
    for y in range(b.height):
      for x in range(b.width):
        c=px[x,y]
        if c[3] and sum(c[:3])>120: v=sum(c[:3])//3;px[x,y]=(255,min(255,90+v//2),min(255,v//2),255)
    q.alpha_composite(b,(20-b.width//2,20-b.height//2));o.append(q)
  return o
def froststar():
  o=[]
  for c in sm:
    q=c.copy();px=q.load()
    for y in range(q.height):
      for x in range(q.width):
        a,b,d_,t=px[x,y]
        if t: v=(a+b+d_)//3;px[x,y]=(min(255,v*3//4+20),min(255,v+40),255,255) if v>90 else (40,110,190,255)
    o.append(q)
  return o
def core():
  th=cut(op(FX+'Elemental/Thunder/SpriteSheet.png'),8);o=[]
  for k in range(4):
    q=Image.new('RGBA',(48,48));d=ImageDraw.Draw(q);d.ellipse((3,3,44,44),fill=(255,230,90,60));d.ellipse((7,7,40,40),fill='#5a3fb0',outline='#ffe27a');d.ellipse((11,11,36,36),fill='#8a6cf0');d.ellipse((16,15,27,26),fill='#e9dcff')
    for i in range(3): t=th[(2,4,5)[(i+k)%3]].rotate(120*i+k*40,expand=True);q.alpha_composite(t,(max(0,min(48-t.width,24-t.width//2+round(8*math.cos(i*2.1+k)))),max(0,min(48-t.height,24-t.height//2+round(8*math.sin(i*2.1+k))))))
    o.append(q)
  return o
def bolt():
  o=[]
  for k in(0,1):
    q=Image.new('RGBA',(11,34));d=ImageDraw.Draw(q);P=[(5,0),(2 if k else 8,9),(7 if k else 3,16),(2 if k else 8,24),(5,33)];d.line(P,fill='#f2b02e',width=5);d.line(P,fill='#fffbe0',width=2);o.append(q)
  return o
BURN,FROST,CORE=burnstar(),froststar(),core()
SH+=[shot('w-burn',BURN,138,138,1.5,['w-burn'],14),shot('w-frost',FROST,64,64,1.25,['w-frost'],18),shot('w-core',CORE,150,150,3.2,['w-core'],12),shot('w-bolt',bolt(),34,104,.42,['w-bolt'],20),shot('lavashot',[Image.new('RGBA',(4,4))],40,40,.82,['lavashot'])]
def wheelpic(s):
  R_=176;im=Image.new('RGBA',(R_,R_));d=ImageDraw.Draw(im);c=R_/2;b0=cut(op(FX+'Elemental/Flam/SpriteSheet.png'),8)
  d.ellipse((8,8,R_-9,R_-9),fill=(255,110,20,60),outline=(255,214,90,255),width=2);d.ellipse((30,30,R_-31,R_-31),fill=(255,170,40,34),outline=(255,150,40,170))
  for i in range(7):
    a=i/7*2*math.pi
    for rr,k,bend,big in((30,1,0,.8),(48,3,.22,1),(68,(2,3,4,3)[(s+i)%4],.5,1.25)):
      f=b0[k];f=f.resize((round(f.width*big),round(f.height*big)),0).rotate(-math.degrees(a+bend)-100,expand=True);im.alpha_composite(f,(max(0,min(R_-f.width,int(c+rr*math.cos(a+bend)-f.width/2))),max(0,min(R_-f.height,int(c+rr*math.sin(a+bend)-f.height/2)))))
  return im
WH=[add(f'wheel{s}',wheelpic(s)) for s in range(4)]
WHEEL=obj('wheel',0,0,560,560,anim(WH,10),tags=['wheel'],visible=False,opacity=.92,behaviors=[{'type':'attach','targetTag':'player','offsetX':28-280,'offsetY':28-280},{'type':'rotate','speed':170}])
# ---------- the ring around the hero: leaves, then fire, then ice (4 steps each)
def ringpic(kind,s):
  R_=96;im=Image.new('RGBA',(R_,R_));d=ImageDraw.Draw(im);c=R_/2
  if kind==0:
    d.ellipse((3,3,92,92),fill=(150,220,60,34));src=cut(op(FX+'Particle/Leaf.png'),6);N=18
    for i in range(N): a=(i+s/4)/N*2*math.pi;q=src[(i+s)%6].rotate(-math.degrees(a),expand=True);im.alpha_composite(q,(int(c+41*math.cos(a)-q.width/2),int(c+41*math.sin(a)-q.height/2)))
  if kind==1:
    d.ellipse((4,4,91,91),fill=(255,120,20,46));src=cut(op(FX+'Particle/Fire.png'),8);N=20
    for i in sorted(range(N),key=lambda i:math.sin(i/N*2*math.pi)): a=i/N*2*math.pi;q=src[(i*3+s*2)%5];im.alpha_composite(q,(max(0,min(84,int(c+41*math.cos(a)-6))),max(0,min(84,int(c+41*math.sin(a)-8)))))
  if kind==2:
    d.ellipse((2,2,93,93),fill=(140,220,255,60));src=cut(op(FX+'Particle/Snow.png'),7);sp=cut(op(FX+'Particle/Spark.png'),7);d.ellipse((2,2,93,93),outline=(235,250,255,220));rr=random.Random(4)
    for i in range(26): a=(i+s/4)/26*2*math.pi;q=src[(i+s)%4+1];im.alpha_composite(q,(max(0,min(88,int(c+43*math.cos(a)-4))),max(0,min(88,int(c+43*math.sin(a)-4)))))
    for i in range(16): a=rr.random()*6.28+s*.2;r=rr.uniform(8,38);q=sp[(i+s)%7];im.alpha_composite(q,(int(c+r*math.cos(a)-5),int(c+r*math.sin(a)-4)))
  return im
rings=[add(f'ring{k}{s}',ringpic(k,s)) for k in range(3) for s in range(4)]
def on(n,im): o=Image.new('RGBA',(n,n));o.alpha_composite(im,((n-im.width)//2,(n-im.height)//2));return o
sh=cut(op(PR+'Shuriken.png'),2);bl=[add('bl0',on(24,sh[0])),add('bl1',on(24,bs[0])),add('bl2',on(24,fb[1].resize((22,22),0)))]
# ================= bosses: walk, wind up, strike
def pad(fr,n,dx=0,dy=0): 
  o=[]
  for c in fr: q=Image.new('RGBA',(n,n));q.paste(c,((n-c.width)//2+dx,(n-c.height)//2+dy));o.append(q)
  return o
def shadowed(fr,box): 
  o=[]
  for c in fr: q=Image.new('RGBA',c.size);ImageDraw.Draw(q).ellipse(box,fill=(20,30,30,100));q.alpha_composite(c);o.append(q)
  return o
BD='Actor/Boss/'
BOX={}
def rage_fx(n):
  w,h=BOX[n];rw,rh=round(w*1.25),round(h*1.3);fr=[]
  for k,c in enumerate(cut(op(FX+'Magic/Aura/SpriteSheet.png'),5)):
    q=c.copy();px=q.load()
    for y in range(q.height):
      for x in range(q.width):
        a,b,c_,t=px[x,y]
        if t: px[x,y]=(255,max(30,b//3),20,t)
    fr.append(add(f'rage{k}',q))
  return obj('ragefx',0,0,rw,rh,anim(fr,12),opacity=.55,tags=['ragefx'],behaviors=[{'type':'attach','targetTag':'boss','offsetX':(w-rw)/2,'offsetY':(h-rh)/2-14}])
def boss(n):
  if n==1:
    walk=cut(op(BD+'GiantFrog2/Idle.png'),5);ch=cut(op(BD+'GiantFrog2/Charge.png'),7);at=cut(op(BD+'GiantFrog2/Jump.png'),6)+cut(op(BD+'GiantFrog2/Attack.png'),3);fr=shadowed(walk+ch+at,(5,30,34,39));w,h,g=180,150,1.6;spd=105
  if n==2:
    d='GiantBlueSamurai/';a=cut(op(BD+d+'ChargeLeft.png'),3);i0=cut(op(BD+d+'Idle.png'),6)[0]
    # the small sheet has the same body in a smaller cell: put it where the big cell has it
    bb=a[0].getbbox();b0=i0.getbbox();wk=[]
    for c in cut(op(BD+d+'Walk.png'),6): q=Image.new('RGBA',(96,96));q.paste(c,(bb[0]-b0[0],bb[1]-b0[1]));wk.append(q)
    walk=wk;ch=a;at=cut(op(BD+d+'AttackLeft.png'),4)+cut(op(BD+d+'AttackRight.png'),4);fr=walk+ch+at;box=(8,28,88,96);fr=[c.crop((0,10,96,96)) for c in fr];w,h,g=200,150,2.1;spd=120
  if n==3:
    d='DragonBlue/';hd,wg,b1,b2,be=[op(BD+d+x+'.png') for x in('Head','Wing','Body1','Body2','BodyEnd')];fr=[]
    def dragon(s,wing,up,mouth=0):
      q=Image.new('RGBA',(150,130));ImageDraw.Draw(q).ellipse((38,112,112,128),fill=(20,20,20,90));cx,cy=75,64-up
      tail=[(be,86),(b1,66),(b2,48),(b1,30)]
      for k,(im,dy) in enumerate(tail): x=cx+round(12*math.sin(s/6*2*math.pi+k*.9));q.alpha_composite(im,(x-im.width//2,max(0,min(130-im.height,cy-24+dy-im.height//2+10))))
      R=wg.rotate(wing,resample=0,expand=True,center=None);L=R.transpose(Image.FLIP_LEFT_RIGHT)
      # the wing picture is the right half's mirror: its root is at the lower left
      q.alpha_composite(L,(max(0,cx-8-L.width),max(0,cy-34)));q.alpha_composite(R,(min(150-R.width,cx+8),max(0,cy-34)))
      q.alpha_composite(hd,(cx-hd.width//2,max(0,cy-22+mouth)));return q
    walk=[dragon(s,round(14*math.sin(s/6*2*math.pi)),round(3*math.sin(s/6*2*math.pi))) for s in range(6)];ch=[dragon(s,24,-2-s,2) for s in range(3)];at=[dragon(s,-20,6,4) for s in range(3)];fr=walk+ch+at;w,h,g=230,190,1.75;spd=115
  if n==4:
    # the three sheets put the feet at different heights: line them up, then one box for all (76x60)
    d='TenguRed/'
    def al(c,dy): q=Image.new('RGBA',(82,82));q.paste(c,(0,dy));return q.crop((3,22,79,82))
    walk=[al(c,23) for c in cut(op(BD+d+'Walk.png'),10)];ch=[al(c,0) for c in cut(op(BD+d+'Attack.png'),15)[:6]];at=[al(c,10) for c in cut(op(BD+d+'Trans.png'),11)[:9]]
    walk=shadowed(walk,(20,53,56,60));ch=shadowed(ch,(20,53,56,60));fr=walk+ch+at;w,h,g=228,180,1;spd=125
  ids=[add(f'boss{n}-{i}',c) for i,c in enumerate(fr)];nw,nc,na=len(walk),len(ch),len(at);BOX[n]=(w,h)
  if n==2:
    global CLONE
    CLONE=obj('clone',0,0,150,112,anim(ids[:nw],10,grow=g),opacity=.78,tags=['enemy','clone'],values={'hp':380,'take':1},stands=True,behaviors=[{'type':'chase','targetTag':'player','speed':165,'space':6},{'type':'attack','targetTag':'player','reach':260,'slot':'big','prepare':.05,'telegraph':.8,'indicator':'direction','active':.4,'recover':1.2,'cooldown':1.6,'lunge':700,'warnColor':'#5aa0ff'},{'type':'afterimage','every':.06,'fade':.3,'count':5,'color':'#7fb0ff','alpha':.5,'when':'moving','speed':60},{'type':'lifetime','seconds':8}])
  o=obj('boss',0,0,w,h,img(ids[0],frames=ids[1:],frameBy='pose',grow=g),tags=['enemy','boss'],behaviors=[{'type':'chase','targetTag':'player','speed':spd}],values={'hp':STG[n]['boss'][1],'pose':0,'take':.55,'isb':1},stands=True,touch={'priority':20,'padding':20})
  return o,nw,nc,na,spd
# ================= interface: one letter, one kind of window
add('ui-slot',op('Ui/Theme/Theme Wood/nine_path_panel.png') if os.path.exists(PK+'Ui/Theme/Theme Wood/nine_path_panel.png') else Image.open(ROOT+'examples/village-survivors/art/slot.png').convert('RGBA'),5)
def btn(name,light,mid,dark,edge='#141b1b'):
  im=Image.new('RGBA',(16,16));d=ImageDraw.Draw(im);d.rectangle((1,0,14,15),fill=edge);d.rectangle((0,1,15,14),fill=edge);d.rectangle((1,1,14,14),fill=mid);d.rectangle((2,1,13,2),fill=light);d.rectangle((1,12,14,14),fill=dark);d.point([(1,1),(14,1)],fill=light);add(name,im,5);return im
btn('b-green','#b6d53c','#71aa34','#397b44');bt_=btn('b-orange','#ffb06a','#f2703d','#a93b3b').copy();btn('b-grey','#8b93af','#5a6988','#3a4466');btn('b-red','#ff8a7a','#e43b44','#9e2835')
def panel(name,a,b,c,body):
  pn=Image.new('RGBA',(16,16));d=ImageDraw.Draw(pn);d.rectangle((1,0,14,15),fill='#141b1b');d.rectangle((0,1,15,14),fill='#141b1b');d.rectangle((1,1,14,14),fill=a);d.rectangle((2,2,14,14),fill=b);d.rectangle((3,3,12,12),fill=c);d.rectangle((4,4,12,12),fill=body);d.point([(1,1),(14,1),(1,14),(14,14)],fill='#ffe6a8');add(name,pn,5)
panel('panel','#ffb45a','#f2703d','#a93b3b','#2e3a34');panel('slotbox','#8b93af','#5a6988','#3a4466','#1d2630')
d=ImageDraw.Draw(bt_);d.rectangle((5,4,6,11),fill='#fff3dc');d.rectangle((9,4,10,11),fill='#fff3dc');add('b-pause',bt_,5)
col={'#43a047':'b-green','#6d4c41':'b-orange','#546e7a':'b-grey','#8e2424':'b-red','#263055':'panel','#1c2440':'panel'}
for s in p['scenes']:
  for o in s['objects']:
    x=o['visual']
    if x['kind']=='rect' and x.get('outline') and x['color'] in col: o['visual']=sl(col[x['color']])
    if x['kind']=='image' and x['asset']=='art-btn-wide': o['visual']=sl('b-orange')
    if x['kind']=='image' and x['asset']=='art-panel': o['visual']=sl('panel')
    if x['kind']=='text': x['font']=PX;x['size']=max(16,round(x['size']*.6));x['outline']='#141b1b'
def text(i,size=None,color=None,**k):
  o=O[i];o['visual'].update(font=PX,**({'size':size} if size else {}),**({'color':color} if color else {}));o.update(k)
def T(id,x,y,txt,size,color='#ffffff',align='center',**k): return obj(id,x,y,0,0,{'kind':'text','text':txt,'size':size,'color':color,'align':align,'font':PX,'outline':'#141b1b'},**k)
keys=lambda o:{a:o[a] for a in('fixed','screen') if a in o}
SK='Ui/Skill Icon/Spell/'
def icon(f):
  im=op(f);im=im.crop(im.getbbox());n=max(16,max(im.size));return on(n,im)
IC=[SK+'Fireball.png',SK+'BookIce.png',SK+'Explosion.png','Items/Projectile/Kunai.png',SK+'MagicWeapon.png','Items/Projectile/Shuriken.png',SK+'BookPlant.png',SK+'BookFire.png',SK+'BookIce.png',SK+'Counter.png',SK+'Cut.png',SK+'OrbFire.png',SK+'BookThunder.png',SK+'WaterCanon.png',SK+'RockSpike.png',SK+'BookWind.png',SK+'Heal.png',SK+'LuckUpgrade.png',SK+'AttackUpgrade.png',SK+'Upgrade.png']
IC=[f if os.path.exists(PK+f) else SK+'Vision.png' for f in IC]
for i,f in enumerate(IC): add(f'up-{i}',icon(f),5)
bag=lambda f:(lambda q:on(max(q.size)+2,q))((lambda q:q.crop(q.getbbox()))(op(f)))
FUI=[BURN[0],FROST[0],wheelpic(1).resize((44,44),0),on(30,cut(op(FX+'Elemental/Rock/SpriteSheetB.png'),14)[3]),CORE[0]]
for i,im in enumerate(FUI+[bag('Items/Food/Sushi.png'),bag('Items/Treasure/Money.png'),bag(next(f for f in('Items/Object/ScrollPlant.png','Items/Treasure/GoldCoin.png') if os.path.exists(PK+f)))]): add(f'up-{20+i}',im,4)
# the Night Ninja's cards: up-28..30 his three weapon forms (the pack's caltrop, dynamite, crate), up-31 the cluster mine fusion
for i,f in enumerate(('Items/Projectile/Caltrop.png','Items/Projectile/Dynamite.png','Items/Projectile/CrateDynamite.png')): add(f'up-{28+i}',icon(f),5)
def clusterpic():
  q=Image.new('RGBA',(44,44));d=ImageDraw.Draw(q);d.ellipse((4,4,39,39),fill=(150,90,230,70));d.ellipse((10,10,33,33),fill=(220,190,255,90))
  k=op('FX/Projectile/Kunai.png').convert('RGBA')
  for i in range(8): a=i*45;t=k.rotate(-a,expand=True,resample=0);q.alpha_composite(t,(int(22+15*math.cos(math.radians(a))-t.width/2),int(22+15*math.sin(math.radians(a))-t.height/2)))
  c=op('Items/Projectile/CrateDynamite.png');q.alpha_composite(c,(14,14));return q
CLUS=clusterpic();add('up-31',CLUS,4)
panel('panel-gold','#fff0a0','#ffd45e','#c98a1c','#5a3414')
def badge(im):
  q=Image.new('RGBA',(34,34));d=ImageDraw.Draw(q);d.rectangle((0,0,33,33),fill='#141b1b');d.rectangle((1,1,32,32),fill='#ffd45e');d.rectangle((3,3,30,30),fill='#8a5a1c');d.rectangle((4,4,29,29),fill='#2a1a10')
  i=im.crop(im.getbbox());k=26/max(i.size);i=i.resize((max(1,round(i.width*k)),max(1,round(i.height*k))),0);q.alpha_composite(i,(17-i.width//2,17-i.height//2));return q
for k,im in enumerate(FUI+[CLUS],1): add(f'badge{k}',badge(im),3)
UPF=dict(frames=[f'up-{i}' for i in range(1,32)],frameBy='pic')
FU=[obj('fu-dim',-200,-500,1120,2300,{'kind':'rect','color':'#140a04'},opacity=.62,fixed=True,tags=['fuui'],visible=False),T('fu-t',360,330,'FUSION!',60,'#ffd45e',fixed=True,anchor='center',tags=['fuui'],visible=False),
  obj('fu-a',120,500,150,150,img('up-0',**UPF),values={'pic':0},fixed=True,anchor='center',tags=['fuui','fuab'],visible=False),obj('fu-b',450,500,150,150,img('up-0',**UPF),values={'pic':0},fixed=True,anchor='center',tags=['fuui','fuab'],visible=False),
  T('fu-plus',360,548,'+',56,'#ffffff',fixed=True,anchor='center',tags=['fuui','fuab'],visible=False),obj('fu-c',250,465,220,220,img('up-0',**UPF),values={'pic':0},fixed=True,anchor='center',tags=['fuui'],visible=False),
  T('fu-n',360,730,'{evoName}',36,'#ffffff',fixed=True,anchor='center',tags=['fuui'],visible=False)]
BADGES=[obj(f'fb{k}',634,150,64,64,img(f'badge{k}'),fixed=True,tags=['fbadge'],visible=False) for k in range(1,7)]
WN=[w[0] for w in WEAP]
BOOK=[obj('bk-dim',-200,-500,1120,2300,{'kind':'rect','color':'#0b1620'},opacity=.75,fixed=True,tags=['book'],visible=False),obj('bk-box',40,170,640,960,sl('panel'),fixed=True,anchor='center',tags=['book'],visible=False),
  T('bk-t',360,214,'FUSION BOOK',34,'#ffd45e',fixed=True,anchor='center',tags=['book'],visible=False),T('bk-s',360,262,'Two weapons at level 3',16,'#cfd8dc',fixed=True,anchor='center',tags=['book'],visible=False),T('bk-s2',360,288,'make one great weapon',16,'#cfd8dc',fixed=True,anchor='center',tags=['book'],visible=False)]
# six fusions: the five of every ninja, then the Night Ninja's own (his mines + the kunai). Rows 122 apart so six fit above BACK
for k in range(6):
  y=318+k*122;a,b=(k,(k+1)%5) if k<5 else (None,MPART-1)
  ia='up-28' if a is None else (f'up-{a*3}' if a else 'up-0');ib=f'up-{b*3}' if b else 'up-0'
  nm,ds=FUSE[k] if k<5 else MFUSE;wl=f'{WN[a]} + {WN[b]}' if k<5 else f'{MINE[0]} + {WN[b]}  (NIGHT NINJA)'
  BOOK+=[obj(f'bk-a{k}',64,y,64,64,img(ia),fixed=True,anchor='center',tags=['book'],visible=False),T(f'bk-p{k}',148,y+20,'+',28,'#ffffff',fixed=True,anchor='center',tags=['book'],visible=False),
    obj(f'bk-b{k}',168,y,64,64,img(ib),fixed=True,anchor='center',tags=['book'],visible=False),T(f'bk-e{k}',254,y+20,'=',28,'#ffffff',fixed=True,anchor='center',tags=['book'],visible=False),
    obj(f'bk-c{k}',276,y-8,80,80,img(f'badge{k+1}'),fixed=True,anchor='center',tags=['book'],visible=False),
    T(f'bk-n{k}',372,y+4,nm,16,'#ffd45e',align='left',fixed=True,anchor='center',tags=['book'],visible=False),T(f'bk-d{k}',372,y+32,ds,13,'#ffffff',align='left',fixed=True,anchor='center',tags=['book'],visible=False),
    T(f'bk-w{k}',64,y+78,wl,12,'#9fb3ba' if k<5 else '#d2b8ff',align='left',fixed=True,anchor='center',tags=['book'],visible=False)]
BOOK+=[obj('bk-back',210,1052,300,84,sl('b-grey'),fixed=True,anchor='center',tags=['book','bk-close'],visible=False),T('bk-bw',360,1082,'BACK',24,'#ffffff',fixed=True,anchor='center',tags=['book','bk-close'],visible=False)]
for k in(1,2,3):
  c=O[f'card{k}-box'];y=380+(k-1)*236;c.update(x=40,y=y,width=640,height=216);c['visual']=sl('panel');ix=base['objects'].index(c);kp=keys(c)
  base['objects'][ix+1:ix+1]=[obj(f'slot{k}',74,y+36,144,144,sl('slotbox'),tags=c['tags'],**kp),obj(f'icon{k}',98,y+60,96,96,img('up-0',frames=[f'up-{i}' for i in range(1,32)],frameBy='pic'),tags=c['tags'],values={'pic':0},**kp)]
  base['objects'].insert(base['objects'].index(O[f'card{k}-desc'])+1,obj(f'card{k}-fuse',240,y+166,0,0,{'kind':'text','text':'{c%dF}'%k,'size':16,'color':'#ffb45a','align':'left','font':PX,'outline':'#141b1b'},tags=c['tags'],**kp))
  if k==1: base['objects'].insert(ix+1,obj('card1-gold',30,y-10,660,236,sl('panel-gold'),tags=['card1','fgold'],visible=False,behaviors=[],**kp))
  for part,dy,size,color in(('name',74,27,'#ffffff'),('lvl',38,20,'#ffd45e'),('desc',128,21,'#d9ecd0')):
    o=O[f'card{k}-{part}'];o.update(x=240,y=y+dy);o['visual'].update(size=size,color=color,align='left',font=PX)
  O[f'card{k}-lvl']['visual']['text']='{c%dTag}'%k
O['lv-dim'].update(x=-200,y=-500,width=1120,height=2300);O['lv-dim']['visual']={'kind':'rect','color':'#0c1514'};O['lv-dim']['opacity']=.72
text('lv-title',52,'#ffd45e',y=250);text('lv-hint',20,'#ffffff',y=326)
text('lvtext',20,'#ffffff',x=66,y=78);text('clock',30,'#ffffff',x=358,y=40);text('killtext',20,'#ffffff',x=510,y=42);text('goldtext',20,'#ffd45e',x=510,y=78)
O['killtext']['visual'].update(text='{kills}',align='left');O['goldtext']['visual'].update(text='{runGold:int}',align='left')
add('i-skull',(lambda q:q.crop(q.getbbox()))(op('Actor/Monster/Skull/SpriteSheet.png').crop((0,0,16,16))),4);add('i-coin',(lambda q:q.crop(q.getbbox()))(op('Items/Treasure/GoldCoin.png')),4);hr=Image.open(ROOT+'examples/village-survivors/art/heart.png').convert('RGBA').crop((64,0,80,16));add('i-heart',hr.crop(hr.getbbox()),4)
ix=base['objects'].index(O['goldtext'])+1
base['objects'][ix:ix]=[obj('hi-skull',464,38,32,30,img('i-skull'),fixed=True),obj('hi-coin',468,76,24,24,img('i-coin'),fixed=True),obj('hi-heart',16,36,42,39,img('i-heart'),fixed=True)]
O['hpbar'].update(x=64,y=42,width=200,height=26);O['hpbar']['visual'].update(color='#ef4b3f',back='#2e2230');O['xpbar']['visual'].update(color='#37b6ff',back='#16273a');O['xpbar'].update(height=18)
O['bossbar']['visual'].update(color='#ff5a3c',back='#2e2230');O['bossbar'].update(x=190,y=168,width=440,height=24);text('bosstext',22,'#ffd45e',x=190,y=134);O['bosstext']['visual']['align']='left'
O['obj-1vjflo']['visual']=img('b-pause');O['obj-1vjflo'].update(x=620,y=30,width=80,height=80)
for b,y in(('obj-t1qpzp',385),('obj-zaaoh1',585),('obj-90vjv5',685),('obj-4q6xfx',785)): O[b].update(y=y,height=88)
O['giveup-box'].update(y=885,height=70);O['obj-3i9zn2'].update(height=720)
_m=O['obj-3i9zn2']['tags'][0];_i=base['objects'].index(O['obj-4ouutj'])+1
base['objects'][_i:_i]=[obj('bk-btn',190,485,340,88,sl('b-green'),fixed=True,anchor='center',tags=[_m,'bk-open'],visible=False),T('bk-word',360,516,'FUSION BOOK',22,'#ffffff',fixed=True,anchor='center',tags=[_m,'bk-open'],visible=False)]
for a,b in(('obj-brb80v','obj-t1qpzp'),('obj-4kcvc5','obj-zaaoh1'),('obj-gvmv97','obj-90vjv5'),('obj-4ouutj','obj-4q6xfx'),('giveup-word','giveup-box')): text(a,24,'#ffffff');O[a]['y']=O[b]['y']+O[b]['height']/2-13
text('obj-v1k3xe',44,'#ffd45e');O['obj-tqifjg'].update(x=-200,y=-500,width=1120,height=2300)
def bigbtn(who='NinjaBlue',col=('#2f8fd0','#9be8ff','#1d4f86')):
  im=Image.new('RGBA',(40,40));d=ImageDraw.Draw(im);d.ellipse((1,1,38,38),fill='#141b1b');d.ellipse((2,2,37,37),fill=col[0]);d.arc((3,3,36,36),200,340,fill=col[1],width=2);d.arc((3,3,36,36),20,160,fill=col[2],width=3)
  f=op(f'Actor/CharacterAnimated/{who}/Separate/Attack.png').crop((64,32,96,64));f=f.crop(f.getbbox());im.alpha_composite(f,(20-f.width//2,20-f.height//2));return im
add('sp-btn',bigbtn());add('sp-btn2',bigbtn('NinjaRed2',('#f0702a','#ffe08a','#9c2f1c')));add('sp-btn3',bigbtn('NinjaGreen',('#4caf50','#c8ff9a','#1f6b2e')));add('sp-btn4',bigbtn('NinjaDark',('#7a4fd0','#e2c8ff','#3a1f6e')))
SPEC=[obj('sp-back',62,110,206,20,{'kind':'rect','color':'#141b1b'},fixed=True),obj('sp-bar',65,113,200,14,{'kind':'bar','variable':'sp','max':38,'maxVariable':'spNeed','color':'#4fd2ff','back':'#1a2c44'},fixed=True),
  obj('sp-btn',556,560,150,150,img('sp-btn',frames=['sp-btn2','sp-btn3','sp-btn4'],frameBy='pic'),values={'pic':0},tags=['sp-btn','spui'],fixed=True,anchor='center',visible=False,touch={'padding':14},behaviors=[{'type':'pulse','amount':.1,'seconds':.5}]),T('sp-word',631,716,'STRIKE!',20,'#8ff2f5',fixed=True,anchor='center',tags=['spui'],visible=False),
  T('aim-t',360,250,'CHOOSE YOUR TARGET',28,'#ffffff',fixed=True,anchor='center',tags=['aimui'],visible=False),obj('aim-bk',206,300,308,24,{'kind':'rect','color':'#141b1b'},fixed=True,anchor='center',tags=['aimui'],visible=False),obj('aim-bar',210,304,300,16,{'kind':'bar','variable':'aimLeft','max':30,'color':'#ffd45e','back':'#3a2a1c'},fixed=True,anchor='center',tags=['aimui'],visible=False)]
DASH=SPEC
RESULT=[obj('rs-dim',-200,-500,1120,2300,{'kind':'rect','color':'#0c1514'},opacity=.72),obj('rs-box',70,330,580,610,sl('panel')),T('rs-t',360,372,'STAGE CLEAR!',32,'#ffd45e'),T('rs-rank',360,438,'{rank}',120,'#ffffff'),T('rs-a',360,590,'Hits taken  {hits}',22,'#ffffff'),T('rs-b',360,626,'Charges dodged  {perf}',22,'#8ff2f5'),T('rs-c',360,662,'Kills  {kills}',22,'#ffffff'),T('rs-g',360,700,'{goalWord}',20,'#ffd45e'),T('rs-d',360,744,'{rankWord}',22,'#b6f06a'),obj('rs-btn',200,800,320,96,sl('b-green'),tags=['rs-go']),T('rs-go',360,834,'CONTINUE',28,'#ffffff')]
for o in RESULT: o['screen']='result';o['fixed']=True;o['anchor']='center'
# the combo meter and the word in the middle of the screen
HUD=[obj('bn-box',60,236,600,150,sl('panel'),fixed=True,tags=['banner'],visible=False),T('bn-small',360,262,'',20,'#ffd45e',fixed=True,tags=['banner'],visible=False),T('bn-big',360,302,'',34,'#ffffff',fixed=True,tags=['banner'],visible=False)]
for o in HUD:
  if o['id'].startswith('bn-'): o['anchor']='center'
  pass
def zonepic():
  q=Image.new('RGBA',(92,60));d=ImageDraw.Draw(q);d.ellipse((1,1,90,58),fill=(120,210,255,40),outline=(150,230,255,200));d.ellipse((8,6,83,53),outline=(150,230,255,90))
  for k in range(10): a=k/10*2*math.pi;x,y=46+40*math.cos(a),30+25*math.sin(a);d.point([(round(x),round(y))],fill=(255,255,255,230))
  return q
SHRINE=[obj('szone',1777,1555,460,300,img(add('szone',zonepic(),5)),tags=['szone','shrine-ui'],opacity=.8),obj('shrine',1942,1640,130,130,img(add('shrine',st(*STAMP['monk'][:5]))),tags=['shrine','shrine-ui'],stands=True),
  obj('sbar',1945,1616,124,14,{'kind':'bar','variable':'shrineHp','max':100,'color':'#4fd2ff','back':'#1a2c44'},tags=['shrine-ui'],z=4)]
SPOTS=[(2000,1300),(2900,2000),(1960,2800)]
def comppic(icon):
  q=Image.new('RGBA',(26,26));d=ImageDraw.Draw(q);d.ellipse((0,0,25,25),fill='#141b1b');d.ellipse((1,1,24,24),fill='#ffd45e');d.ellipse((3,3,22,22),fill='#2a1a10')
  i=icon.crop(icon.getbbox());k=16/max(i.size);i=i.resize((max(1,round(i.width*k)),max(1,round(i.height*k))),0);q.alpha_composite(i,(13-i.width//2,13-i.height//2));return q
add('comp2',comppic(st(*STAMP['monk'][:5])),3);add('comp3',comppic(cut(op(FX+'Elemental/Flam/SpriteSheet.png'),8)[3]),3)
# ================= stage 4: the dry oasis, the water to bring, the tengu's shadow, the moles' marks
WATER='Items/Object/Water.png';add('comp4',comppic(op(WATER)),3)
OASIS=(2000,1730);JSPOTS=[(3550,1900),(520,2120),(2150,3550)]  # the oasis is in the middle; the waters at the ends of three roads
def blob(W_,H_,s,seed=3):
  cx,cy=W_/2,H_/2;rx,ry=W_/2*s,H_/2*s;m=set()
  for y in range(H_):
    for x in range(W_):
      a=math.atan2((y+.5-cy)/ry,(x+.5-cx)/rx);r=math.hypot((x+.5-cx)/rx,(y+.5-cy)/ry)
      if r<.97*(1+.06*math.sin(3*a+seed)+.04*math.sin(5*a+2*seed)): m.add((x,y))
  return m
def oasispics():
  # drawn in the pack's colours at the map's own pixel size (96x76 art pixels = 300x238): a stone rim, cracked mud, then water at 1/3, 2/3, full
  W_,H_=96,76;rim=blob(W_,H_,1.0);mud=blob(W_,H_,.82);rr=random.Random(8);cracks=[];o=[]
  for _ in range(10):
    x,y=rr.uniform(24,72),rr.uniform(18,58);pts=[(x,y)]
    for _ in range(3): x+=rr.uniform(-7,7);y+=rr.uniform(-4,4);pts.append((x,y))
    cracks.append(pts)
  edge=lambda m,x,y:any((x+a,y+b) not in m for a,b in((1,0),(-1,0),(0,1),(0,-1)))
  for k in range(4):
    q=Image.new('RGBA',(W_,H_));px=q.load()
    for (x,y) in rim: px[x,y]=(20,27,27,255) if edge(rim,x,y) else (210,179,125,255) if (x,y+3) not in rim else (236,213,173,255)
    for (x,y) in mud: px[x,y]=(150,96,58,255) if edge(mud,x,y) else (201,140,86,255)
    d=ImageDraw.Draw(q)
    for c in cracks: d.line(c,fill=(150,96,58,255))
    if k:
      wat=blob(W_,H_,.82*(.52,.76,1.0)[k-1],seed=3+k)
      for (x,y) in wat: px[x,y]=(242,234,241,255) if (x,y-1) not in wat else (61,166,189,255) if ((x,y+1) not in wat or (x,y+2) not in wat) else (95,205,228,255)
      if k==3:
        for x,y in((30,30),(58,26),(44,44),(66,40)): px[x,y]=(255,255,255,255);px[x+1,y]=(242,234,241,255)
    o.append(add(f'oasis{k}',q))
  return o
OP=oasispics()
def jarpic(k):
  q=Image.new('RGBA',(28,30));d=ImageDraw.Draw(q);d.ellipse((1,19,26,29),fill=(120,220,255,60+50*k));d.ellipse((5,21,22,28),fill=(190,245,255,90+50*k));q.alpha_composite(op(WATER),(2,0));return q
def shadowpic(lock):
  q=Image.new('RGBA',(84,56));d=ImageDraw.Draw(q);c=(255,59,48,255) if lock else (255,138,60,230)
  d.ellipse((2,2,81,53),fill=(40,16,30,105));d.ellipse((16,12,67,43),fill=(40,16,30,70));d.ellipse((2,2,81,53),outline=c,width=2 if lock else 1)
  if lock:
    for a,b,e,f in((42,4,42,14),(42,42,42,52),(4,28,16,28),(68,28,80,28)): d.line((a,b,e,f),fill=c,width=2)
  return q
def markpic(k):
  q=Image.new('RGBA',(40,26));d=ImageDraw.Draw(q);d.ellipse((1,1,38,24),fill=(110,62,30,70+50*k),outline=(120,58,24,255));d.ellipse((8,6,31,19),outline=(255,220,150,160+60*k))
  for a,b,e,f in((20,4,18,11),(20,22,23,15),(6,13,13,12),(34,13,27,14)): d.line((a,b,e,f),fill=(90,40,16,255))
  return q
def sandy(im,light=(255,226,170),dark=(196,128,62)):
  q=im.copy();px=q.load()
  for y in range(q.height):
    for x in range(q.width):
      a,b,c,t=px[x,y]
      if t: px[x,y]=(light if a+b+c>500 else dark)+(t,)
  return q
def whirlpics():
  sp=[sandy(c) for c in cut(op(FX+'Magic/Spirit/SpriteSheet.png'),5)];o=[]
  for k in range(5):
    q=Image.new('RGBA',(40,40))
    for j in range(3): w_=sp[(k+2*j)%5].rotate(120*j+k*24,expand=True);q.alpha_composite(w_,(20-w_.width//2,20-w_.height//2))
    o.append(add(f'whirl{k}',q))
  return o
def featherpic():
  q=op('Items/Resource/feather.png').rotate(45,expand=True,resample=0);px=q.load()
  for y in range(q.height):
    for x in range(q.width):
      a,b,c,t=px[x,y]
      if t: v=(a+b+c)//3;px[x,y]=((70,24,40,255) if v<120 else (200,40,52,255) if v<200 else (255,120,110,255))
  return q.crop(q.getbbox())
TSHADOW=obj('tshadow',0,0,260,173,img(add('tsh0',shadowpic(0)),frames=[add('tsh1',shadowpic(1))],frameBy='pic'),values={'pic':0},tags=['tshadow'],z=0,behaviors=[{'type':'chase','targetTag':'player','speed':200},{'type':'pulse','amount':.06,'seconds':.3},{'type':'lifetime','seconds':4}])
D4=[obj('jar',0,0,88,94,anim([add(f'jar{k}',jarpic(k)) for k in range(2)],3),tags=['jar'],stands=True,behaviors=[{'type':'pulse','amount':.1,'seconds':.6}]),THIEF,TSHADOW,
  obj('tblast',0,0,216,136,{'kind':'rect','color':'#000000'},opacity=0,tags=['tblast'],behaviors=[{'type':'lifetime','seconds':.3}]),
  fx('dustring','Smoke/SmokeCircular/SpriteSheet.png',8,400,16,.47),dict(copy.deepcopy(next(e for e in E if e['id']=='quake')),id='quakefx',name='quakefx',tags=[],width=230,height=205),fx('digfx','Smoke/SmokeCircular/SpriteSheet.png',8,160,18,.47),fx('splash','Elemental/Water/SpriteSheet.png',11,300,16,.82),
  obj('whirl',0,0,130,130,anim(whirlpics(),12),tags=['whirl'],z=2,hitboxInset=22,behaviors=[{'type':'lifetime','seconds':3.2}]),
  shot('e-feather',[featherpic()],40,56,3.0,['ehit'],hitboxInset=6),shot('e-sand',[tint(c,(236,170,255),(120,46,190)) for c in eb],50,50,3.0,['ehit']),
  obj('mmark',0,0,132,86,anim([add(f'mmark{k}',markpic(k)) for k in range(2)],6),tags=['mmark'],z=0,behaviors=[{'type':'lifetime','seconds':1.15}])]
def goalbits(n):
  if n==1: return []
  return [obj('compass',0,0,88,88,img(f'comp{n}'),visible=False,z=6,tags=['compass'],behaviors=[{'type':'pulse','amount':.12,'seconds':.4}]),
    T('goal-t',360,206,{2:'GUARD THE SHRINE {shrineHp:int}%',3:'BREAK THE TOTEMS {tcount}/3',4:'WATER FOR THE OASIS {wcount}/3'}[n],18,'#8ff2f5',fixed=True)]+[obj(f'tspot{k}',x-5,y-5,10,10,{'kind':'rect','color':'#000000'},opacity=0) for k,(x,y) in enumerate(SPOTS,1) if n==3]+\
    ([obj(f'jspot{k}',x-5,y-5,10,10,{'kind':'rect','color':'#000000'},opacity=0) for k,(x,y) in enumerate(JSPOTS,1)]+[obj('janchor',0,0,10,10,{'kind':'rect','color':'#000000'},opacity=0)] if n==4 else [])
def oasisbits():
  # under everything: the oasis and its ring (shown while you carry water, and for good once it is full: then it heals)
  x,y=OASIS;return [obj('oasis',x-150,y-119,300,238,img(OP[0],frames=OP[1:],frameBy='pic'),values={'pic':0},tags=['oasis']),obj('ozone',x-220,y-165,440,330,img('szone'),tags=['ozone'],visible=False,opacity=.85,behaviors=[{'type':'pulse','amount':.05,'seconds':.7}])]
CARRY=obj('carried',0,0,50,50,img(add('carried',(lambda q:q.crop(q.getbbox()))(op(WATER)))),tags=['carried'],visible=False,z=6,behaviors=[{'type':'attach','targetTag':'player','offsetX':3,'offsetY':-58}])
# ================= rules
BASE={r['id']:r for r in base['rules']}
hurt=lambda f:{'type':'setValue','target':'second','name':'hp','op':'subtract','amount':fm(f'{f} * second.take')}
white={'type':'flash','target':'second','color':'#ffffff','seconds':.08};put=lambda q,at,n=None,**k:{'type':'spawn','prefab':q,'at':at,**({'limit':n} if n else {}),**k}
die=lambda t:{'type':'destroy','target':t};touch=lambda a,b='enemy',**k:{'type':'touch','a':TAG(a),'b':TAG(b),**k}
shoot=lambda q,pat,n,spd,spread=0,dir=0,aim='enemy',frm=HERO:{'type':'shoot','from':frm,'prefab':q,'pattern':pat,'count':fm(n) if isinstance(n,str) else n,'direction':dir,'spread':spread,'speed':spd,'aimTag':aim if pat=='aimed' else ''}
beh=lambda t,b,s,a:{'type':'setBehavior','target':t,'behavior':b,'setting':s,'op':'set','amount':a if not isinstance(a,str) else fm(a)}
show=lambda t:{'type':'show','target':TAG(t)};hide=lambda t:{'type':'hide','target':TAG(t)};call=lambda n,**k:{'type':'call','name':n,**k}
words=lambda small,big:[{'type':'setText','target':ID('bn-small'),'text':small},{'type':'setText','target':ID('bn-big'),'text':big},show('banner'),{'type':'effect','target':ID('bn-box'),'kind':'pop','seconds':.3}]
SPD='(250 + 35 * lvl.6) * (1 - 0.15 * carry)'
def skill_rules(R,n,s,ouch):
  # the strike: kills fill a meter; full, a button appears. Time nearly stops, you tap a foe, the hero cuts it down and is back
  free=[C('clear','==',0)];SEEN=dict(spot={'is':'on','tag':'view'})
  R.append(rule('meter',every(.1),[setv('sp',fm('min(spNeed, sp + 0.25 * bossAlive)')),setv('picksMax',fm('1 + (level >= 9) + (level >= 18)'))],C('aim','==',0),free,group='Strike',note='A boss fight fills it slowly too'))
  R.append(rule('ready',every(.1),[setv('ready',1),show('spui'),{'type':'effect','target':ID('sp-btn'),'kind':'pop','seconds':.4},snd('s-ready',70)],C('sp','>=',{'variable':'spNeed'}),[C('ready','==',0),C('clear','==',0)],group='Strike',sub=[{'id':'rd-a','condition':C('used','==',0),'then':words('SPECIAL READY','TAP IT!')+[{'type':'wait','seconds':2.2},hide('banner')]}]))
  R.append(rule('aim',{'type':'tapObject','target':TAG('sp-btn'),'key':'Space'},[setv('aim',1),setv('used',1,'add'),setv('picks',0),setv('aimT',0),setv('aimLeft',30),hide('spui'),hide('banner'),show('aimui'),show('dark'),{'type':'setText','target':ID('aim-t'),'text':'CHOOSE YOUR TARGET'},put('aimring',TAG('enemy',**SEEN),60),put('bigring',TAG('big',**SEEN),8),put('bossring',TAG('boss',**SEEN),1),snd('s-aim',70),{'type':'slowMotion','amount':.1,'seconds':.15}],C('ready','==',1),[C('aim','==',0),C('clear','==',0)],group='Strike',sub=[{'id':'am-a','condition':C('picksMax','>=',2),'then':[{'type':'setText','target':ID('aim-t'),'text':'CHOOSE {picksMax} TARGETS'}]},{'id':'am-b','condition':C('char','==',2),'then':[{'type':'setText','target':ID('aim-t'),'text':'CUT THROUGH WHO?'}]},{'id':'am-c','condition':C('char','==',2),'also':[C('picksMax','>=',2)],'then':[{'type':'setText','target':ID('aim-t'),'text':'CHOOSE {picksMax} CUTS'}]},{'id':'am-d','condition':C('char','==',3),'then':[{'type':'setText','target':ID('aim-t'),'text':'PICK THE STORM CENTER'}]},{'id':'am-e','condition':C('char','==',3),'also':[C('picksMax','>=',2)],'then':[{'type':'setText','target':ID('aim-t'),'text':'CHOOSE {picksMax} STORMS'}]},{'id':'am-f','condition':C('char','==',4),'then':[{'type':'setText','target':ID('aim-t'),'text':'WHO DO THE CLONES HUNT?'}]},{'id':'am-g','condition':C('char','==',4),'also':[C('picksMax','>=',2)],'then':[{'type':'setText','target':ID('aim-t'),'text':'CHOOSE {picksMax} HUNTS'}]}]))
  R.append(rule('aim-time',every(.01),[setv('aimT',1,'add'),setv('aimLeft',1,'subtract'),hide('banner'),{'type':'slowMotion','amount':.1,'seconds':.15}],C('aim','==',1),group='Strike',note='Time runs at a tenth while you choose: three seconds',sub=[{'id':'at-a','condition':C('aimT','>=',30),'also':[C('picks','==',0),C('bossAlive','==',0)],'then':[setv('aimT',-20),put('autospot',TAG('enemy',pick='random',**SEEN))]},{'id':'at-c','condition':C('aimT','>=',30),'also':[C('picks','==',0),C('bossAlive','>=',1)],'then':[setv('aimT',-20),put('autospot',TAG('boss',**SEEN))]},{'id':'at-d','condition':C('aimLeft','<=',-12),'also':[C('picks','==',0)],'then':[setv('aim',0),setv('ready',0),hide('aimui'),hide('dark'),die(TAG('aimring'))]},{'id':'at-b','condition':C('aimT','>=',30),'also':[C('picks','>=',1)],'then':[call('strike')]}]))
  # tb: was it the boss? The boss's ring is 300 wide (the others 78 and 170); a pick made for you (10 wide) is on the boss when one is out
  lock=[setv('picks',1,'add'),setv('tx[picks]',fm('first.x + first.width / 2')),setv('ty[picks]',fm('first.y + first.height / 2')),setv('tb[picks]',fm('(first.width >= 250) + (first.width < 20) * (bossAlive >= 1)')),snd('s-lock',70)]
  mark3=[{'id':f'lk-{k}','condition':C('picks','==',k),'then':[put(f'spot{k}','first')]} for k in(1,2,3)]+[{'id':'lk-line','condition':C('char','==',2),'then':[call('line')]}]
  full=[{'id':'lk-go','condition':C('picks','>=',{'variable':'picksMax'}),'then':[call('strike')]}]
  R.append(rule('pick',{'type':'tapObject','target':TAG('aimring'),'assist':80},lock,C('aim','==',1),[C('picks','<',{'variable':'picksMax'}),C('aimT','>=',2)],group='Strike',sub=mark3+full))
  R.append(rule('pick-auto',{'type':'eachEvery','target':TAG('autospot'),'seconds':.004},lock+[die(TAG('autospot')),call('strike')],C('aim','==',1),[C('picks','==',0)],group='Strike',note='Nobody chosen in time: the boss, or somebody near',sub=[{**q,'id':q['id']+'b'} for q in mark3]))
  hit=lambda k:[{'type':'moveTo','target':ID('anchor'),'x':fm(f'tx.{k} - 5'),'y':fm(f'ty.{k} - 5')},{'type':'glide','target':TAG('shade'),'x':fm(f'tx.{k} - 45'),'y':fm(f'ty.{k} - 45'),'seconds':.12,'ease':'in'},{'type':'wait','seconds':.12},put('strike',ID('anchor')),put('slash1',ID('anchor')),put('slash2',ID('anchor')),put('shock',ID('anchor')),snd('s-strike',80),snd('s-boom',40),{'type':'shake','strength':14},{'type':'zoomPunch','amount':1.12,'seconds':.25},{'type':'wait','seconds':.16}]
  # green: a storm of leaves where it lands, three turns of it, everything around is cut
  bloom=lambda k:[{'type':'moveTo','target':ID('anchor'),'x':fm(f'tx.{k} - 5'),'y':fm(f'ty.{k} - 5')},{'type':'glide','target':TAG('shade'),'x':fm(f'tx.{k} - 45'),'y':fm(f'ty.{k} - 45'),'seconds':.12,'ease':'in'},{'type':'wait','seconds':.12},
    put('bloom',ID('anchor')),put('gring',ID('anchor')),put('shock',ID('anchor')),snd('s-strike',80),snd('s-giant',60),{'type':'shake','strength':10},{'type':'wait','seconds':.12},
    put('bloom',ID('anchor')),put('gring',ID('anchor')),snd('s-giant',50),{'type':'wait','seconds':.12},put('bloom',ID('anchor')),put('gring',ID('anchor')),snd('s-water',60),{'type':'zoomPunch','amount':1.12,'seconds':.25},{'type':'shake','strength':14},{'type':'wait','seconds':.14}]
  # night: smoke clones. Where it lands, three clones step out of purple smoke and hunt on their own for a few seconds
  # (round the boss if the boss was picked, else the nearest foes). Not a blow but helpers that stay.
  tri=lambda k,dx,dy:{'type':'moveTo','target':ID('anchor'),'x':fm(f'tx.{k} - 5 + {dx}'),'y':fm(f'ty.{k} - 5 + {dy}')}
  twins=lambda k:[{'type':'moveTo','target':ID('anchor'),'x':fm(f'tx.{k} - 5'),'y':fm(f'ty.{k} - 5')},{'type':'glide','target':TAG('shade'),'x':fm(f'tx.{k} - 45'),'y':fm(f'ty.{k} - 45'),'seconds':.12,'ease':'in'},{'type':'wait','seconds':.12},
    put('twinpuff',ID('anchor')),put('twinring',ID('anchor')),snd('s-twin',80),snd('s-strike',50),{'type':'shake','strength':9}]+\
    [a for dx,dy in((0,-100),(87,50),(-87,50)) for a in(tri(k,dx,dy),put('twin',ID('anchor'),count=fm(f'1 - tb.{k}')),put('twinb',ID('anchor'),count=fm(f'tb.{k}')),put('puff',ID('anchor')))]+\
    [{'type':'zoomPunch','amount':1.1,'seconds':.25},{'type':'wait','seconds':.16}]
  R.append(rule('twin-cuts',{'type':'touch','phase':'stay','every':.3,'a':TAG('twin'),'b':TAG('enemy')},[{'type':'setValue','target':'second','name':'hp','op':'subtract','amount':fm('second.isb * bossMax * (0.0006 + 0.0016 * second.take) + (1 - second.isb) * (30 + 9 * level) * might * max(0.55, second.take)')},white,put('h-twin','second',14)],group='Strike',note='Each clone cuts what it touches three times a second; on a boss a little, for as long as it lives'))
  R.append(rule('twin-sound',{'type':'eachEvery','target':TAG('twin'),'seconds':.8},[snd('s-twincut',16)],group='Strike'))
  R.append(rule('bloom-cuts',touch('bloom'),[{'type':'setValue','target':'second','name':'hp','op':'subtract','amount':fm('second.isb * bossMax * (0.01 + 0.017 * second.take) + (1 - second.isb) * (60 + 20 * level) * might * max(0.55, second.take)')},white,put('h-cut','second',20)],group='Strike',note='Three turns: everything near the chosen foe is cut three times'))
  # crimson: a line through the whole screen. out, across, and then everything on the line burns
  R.append(rule('line',{'type':'called','name':'line'},[setv('dx',fm('tx[picks] - homeX - 28')),setv('dy',fm('ty[picks] - homeY - 28')),setv('dl',fm('max(1, sqrt(dx * dx + dy * dy))')),setv('ux',fm('dx / dl')),setv('uy',fm('dy / dl')),setv('ext',fm('min(330 / max(0.01, abs(ux)), 620 / max(0.01, abs(uy)))')),setv('ex[picks]',fm('ux * ext')),setv('ey[picks]',fm('uy * ext')),{'type':'repeat','times':9,'into':'kl','name':'linedot'}],group='Strike'))
  R.append(rule('linedot',{'type':'called','name':'linedot'},[{'type':'moveTo','target':ID('anchor'),'x':fm('homeX + 23 + ex[picks] * (kl - 5) / 4'),'y':fm('homeY + 23 + ey[picks] * (kl - 5) / 4')},put('ldot',ID('anchor'))],group='Strike'))
  R.append(rule('slice',{'type':'called','name':'slice'},[{'type':'moveTo','target':ID('anchor'),'x':fm('homeX + 23 + ex[pn] * (kl - 5) / 4'),'y':fm('homeY + 23 + ey[pn] * (kl - 5) / 4')},put('slice',ID('anchor')),put('fcut',ID('anchor')),put('fburst',ID('anchor')),put('fring',ID('anchor'),count=fm('kl % 2'))],group='Strike'))
  run_=lambda x,y,sec,ease:[{'type':'glide','target':TAG('shade'),'x':fm(x),'y':fm(y),'seconds':sec,'ease':ease},{'type':'wait','seconds':sec}]
  lines=lambda k:[snd('s-dash',70),*run_(f'homeX - 17 + ex.{k}',f'homeY - 17 + ey.{k}',.14,'in'),snd('s-strike',80),*run_(f'homeX - 17 - ex.{k}',f'homeY - 17 - ey.{k}',.2,'smooth'),setv('pn',k),{'type':'repeat','times':9,'into':'kl','name':'slice'},snd('s-boom',60),snd('s-fire',60),{'type':'shake','strength':16},{'type':'zoomPunch','amount':1.12,'seconds':.25},{'type':'wait','seconds':.18}]
  R.append(rule('slice-cuts',touch('slice'),[{'type':'setValue','target':'second','name':'hp','op':'subtract','amount':fm('second.isb * bossMax * (0.012 + 0.02 * second.take) + (1 - second.isb) * (90 + 28 * level) * might * max(0.55, second.take)')},white,put('h-flam','second',24)],group='Strike',note='Weaker than the blue blow for one foe, but it takes the whole line'))
  R.append(rule('strike',{'type':'called','name':'strike'},[setv('aim',2),setv('inv',1),setv('ready',0),setv('sp',0),setv('spNeed',fm('min(420, 38 + 1.3 * time) * (1 - 0.08 * shop.spirit)')),hide('aimui'),hide('banner'),die(TAG('aimring')),{'type':'slowMotion','amount':.6,'seconds':.5},{'type':'setOpacity','target':HERO,'opacity':.01},{'type':'setOpacity','target':TAG('through'),'opacity':0},put('shade1',HERO,count=fm('char == 1')),put('shade2',HERO,count=fm('char == 2')),put('shade3',HERO,count=fm('char == 3')),put('shade4',HERO,count=fm('char == 4')),put('puff',HERO),snd('s-dash',80)],C('aim','==',1),group='Strike',sub=[{'id':'st-1','condition':C('char','==',1),'then':hit(1)+[call('strike2')]},{'id':'st-2','condition':C('char','==',2),'then':lines(1)+[call('strike2')]},{'id':'st-3','condition':C('char','==',3),'then':bloom(1)+[call('strike2')]},{'id':'st-4','condition':C('char','==',4),'then':twins(1)+[call('strike2')]}]))
  for who,blow in((1,hit),(2,lines),(3,bloom),(4,twins)): R.append(rule(f'strike2-{who}',{'type':'called','name':'strike2'},blow(2)+[call('strike3')],C('picks','>=',2),[C('char','==',who)],group='Strike'))
  R.append(rule('strike2-0',{'type':'called','name':'strike2'},[call('home')],C('picks','<',2),group='Strike'))
  for who,blow in((1,hit),(2,lines),(3,bloom),(4,twins)): R.append(rule(f'strike3-{who}',{'type':'called','name':'strike3'},blow(3)+[call('home')],C('picks','>=',3),[C('char','==',who)],group='Strike'))
  R.append(rule('strike3-0',{'type':'called','name':'strike3'},[call('home')],C('picks','<',3),group='Strike'))
  R.append(rule('home',{'type':'called','name':'home'},[{'type':'moveTo','target':ID('anchor'),'x':fm('homeX + 23'),'y':fm('homeY + 23')},{'type':'glide','target':TAG('shade'),'x':fm('homeX - 17'),'y':fm('homeY - 17'),'seconds':.14,'ease':'out'},{'type':'wait','seconds':.15},die(TAG('shade')),hide('dark'),{'type':'setOpacity','target':HERO,'opacity':1},{'type':'setOpacity','target':TAG('through'),'opacity':.4},put('landing',HERO),snd('s-perfect',40),setv('hp',fm('min(maxHp, hp + 8)')),{'type':'floatText','target':HERO,'text':'+8','color':'#8dff6a','size':28},setv('aim',0),{'type':'wait','seconds':.5},setv('inv',0)],group='Strike',note='Back where it stood; half a second more of safety'))
  R.append(rule('where',{'type':'eachEvery','target':HERO,'seconds':.05},[setv('homeX',fm('first.x')),setv('homeY',fm('first.y'))],C('aim','==',0),group='Strike'))
  R.append(rule('hero-waits',{'type':'called','name':'strike'},[beh(HERO,'steer','speed',50),{'type':'wait','seconds':.9},beh(HERO,'steer','speed',SPD)],group='Strike'))
  R.append(rule('strike-cuts',touch('strike'),[{'type':'setValue','target':'second','name':'hp','op':'subtract','amount':fm('second.isb * bossMax * (0.04 + 0.07 * second.take) + (1 - second.isb) * (130 + 42 * level) * might * max(0.55, second.take)')},white,put('h-claw','second',20)],group='Strike',note='A boss loses 8% of its life, 21% when it is dizzy'))
  # the big ones: armour, a warned charge, then dizzy and soft
  big=TAG('big')
  R.append(rule('big-warns',{'type':'attackPhase','target':big,'phase':'telegraph'},[snd('s-fuse',35),put('bang','first')],group='Skill',sub=[{'id':'bw-a','condition':C('told','==',0),'then':[setv('told',1),*words('IT CHARGES!','STEP ASIDE'),{'type':'wait','seconds':1.6},hide('banner')]}]))
  R.append(rule('big-goes',{'type':'attackPhase','target':big,'phase':'active'},[setv('hh',{'variable':'hits'})],group='Skill'))
  R.append(rule('big-dizzy',{'type':'attackPhase','target':big,'phase':'recover'},[{'type':'setValue','target':'first','name':'take','op':'set','amount':3},put('dizzy','first'),{'type':'flash','target':'first','color':'#ffd45e','seconds':.3}],group='Skill',note='Tired: everything hurts it three times as much',sub=[{'id':'bd-a','condition':C('hits','==',{'variable':'hh'}),'then':[setv('perf',1,'add'),setv('sp',fm('min(spNeed, sp + spNeed * 0.15)')),{'type':'floatText','target':'first','text':'DODGED!','color':'#8ff2f5','size':30},snd('s-perfect',45)]}]))
  R.append(rule('big-armour',{'type':'attackPhase','target':big,'phase':'cooldown'},[{'type':'setValue','target':'first','name':'take','op':'set','amount':.3}],group='Skill'))
  R.append(rule('big-hits',{'type':'touch','phase':'stay','every':.4,'a':HERO,'b':big},ouch(round(s['hurt']*2.5))+[{'type':'shake','strength':8}],C('inv','==',0),[{'of':'second','name':'attacking','op':'==','value':1},C('clear','==',0)],group='Skill'))
  # bombs: land where you stand; they hurt the crowd as well
  if n!=4: R.append(rule('bomb-throw',{'type':'eachEvery','target':TAG('bomber'),'seconds':3.8},[put('mark',HERO,n),snd('s-fuse',20)],C('clear','==',0),[C('st','>',3)],group='Skill'))
  if n!=4: R.append(rule('bomb-bursts',{'type':'eachEvery','target':TAG('mark'),'seconds':1.25},[put('eboom','first'),snd('s-boom',45),{'type':'shake','strength':5}],group='Skill'))
  if n!=4: R.append(rule('bomb-hits-hero',{'type':'touch','a':HERO,'b':TAG('eboom')},ouch(round(s['hurt']*2.4)),C('inv','==',0),[C('clear','==',0)],group='Skill'))
  if n!=4: R.append(rule('bomb-hits-crowd',{'type':'touch','a':TAG('eboom'),'b':TAG('enemy')},[{'type':'setValue','target':'second','name':'hp','op':'subtract','amount':60*n*n},white],group='Skill'))
  # stampede: nine lanes, two of them free
  lanes=range(9)
  for k,t in enumerate(s['runs']):
    R.append(rule(f'run-{k+1}',{'type':'variable','name':'st','op':'>=','value':t},[call('stampede')],C('clear','==',0),group='Skill'))
  R.append(rule('stampede',{'type':'called','name':'stampede'},[setv('gap',fm('pick(1, 2, 5, 6)')),setv('side',fm('random(0, 1)')),*words('STAMPEDE!','FIND THE GAP'),snd('s-run',80),{'type':'shake','strength':5}]+[put('lbang',ID(f'lane{"LR"[q]}{i}'),count=fm(f'(side == {q}) * (gap != {i}) * (gap != {i-1})')) for q in(0,1) for i in lanes]+[{'type':'wait','seconds':1.7},hide('banner'),snd('s-meteor',40)],group='Skill'))
  R.append(rule('lane-runs',{'type':'eachEvery','target':TAG('lbang'),'seconds':1.5},[put('runR','first',count=fm('side == 0')),put('runL','first',count=fm('side == 1')),die('first')],group='Skill',note='They come where the signs were, so the gap stays where you saw it'))
def goal_rules(R,n,s,ouch):
  if n==1: return
  R.append(rule('compass',{'type':'eachEvery','target':HERO,'seconds':.05},[setv('gd',fm('max(1, sqrt((gx - homeX - 28) * (gx - homeX - 28) + (gy - homeY - 28) * (gy - homeY - 28)))')),{'type':'moveTo','target':ID('compass'),'x':fm('homeX - 16 + (gx - homeX - 28) / gd * 250'),'y':fm('homeY - 16 + (gy - homeY - 28) / gd * 250')},{'type':'hide','target':ID('compass')}],group='Goal',note='A sign beside the hero shows the way to the goal',sub=[{'id':'cp-a','condition':C('goalOn','==',1),'also':[C('gd','>',560),C('aim','==',0)],'then':[{'type':'show','target':ID('compass')}]}]))
  if n==2:
    R.append(rule('goal-start',{'type':'start'},[setv('shrineHp',100),setv('shrineOk',1),setv('goalOn',1),setv('gx',2007),setv('gy',1705),setv('wcool',0),{'type':'wait','seconds':2.6},*words('ENEMIES WANT THE SHRINE','GUARD IT!'),snd('s-alert',50),{'type':'wait','seconds':2.6},hide('banner')],group='Goal'))
    R.append(rule('raiders',every(2.6),[put('e2-r','offscreen',count=fm('1 + (st >= 45)'))],C('shrineOk','==',1),[C('st','>=',5),C('clear','==',0),C('cap','>',{'count':'enemy'})],group='Goal',note='Blue axolotls go for the shrine, not for you'))
    R.append(rule('raid',{'type':'touch','phase':'stay','every':.5,'a':TAG('raider'),'b':TAG('shrine')},[setv('shrineHp',.55,'subtract'),{'type':'flash','target':'second','color':'#ff3b30','seconds':.15}],C('shrineOk','==',1),group='Goal',sub=[{'id':'rd-w','condition':C('wcool','<=',0),'then':[setv('wcool',9),snd('s-alert',45),*words('THE SHRINE','IS UNDER ATTACK!'),{'type':'wait','seconds':1.6},hide('banner')]}]))
    R.append(rule('shrine-fights',every(2),[{'type':'setValue','target':TAG('enemy',spot={'is':'on','tag':'szone'}),'name':'hp','op':'subtract','amount':fm('12 + 0.6 * level')},put('h-ice',TAG('enemy',spot={'is':'on','tag':'szone'}),8),put('shock',ID('shrine')),snd('s-ice',25)],C('shrineOk','==',1),group='Goal',note='The shrine hits the foes in its ring a little'))
    R.append(rule('raid-cool',every(1),[setv('wcool',fm('max(0, wcool - 1)'))],group='Goal'))
    R.append(rule('shrine-heals',every(1),[setv('hp',fm('min(maxHp, hp + 3)')),put('healfx',HERO,1)],{'of':HERO,'touching':'szone','name':'','op':'==','value':1},[C('shrineOk','==',1),C('hp','<',{'variable':'maxHp'})],group='Goal',note='Standing in the blue ring heals you'))
    R.append(rule('shrine-falls',every(.2),[setv('shrineOk',0),setv('goalOn',0),setv('rageStart',1),put('blastfx',ID('shrine')),put('puff',ID('shrine')),die(TAG('shrine-ui')),put('puff',TAG('raider')),die(TAG('raider')),{'type':'shake','strength':16},snd('s-bossdie',70),{'type':'setText','target':ID('goal-t'),'text':'THE SHRINE FELL'},*words('THE SHRINE FELL!','BOSS GETS ANGRY'),{'type':'wait','seconds':2.5},hide('banner')],C('shrineOk','==',1),[C('shrineHp','<=',0)],group='Goal',sub=[{'id':'sf-a','condition':C('bossAlive','==',1),'then':[call('enrage')]}]))
  if n==3:
    R.append(rule('goal-start',{'type':'start'},[{'type':'wait','seconds':3.2},call('nexttotem')],group='Goal'))
    R.append(rule('nexttotem',{'type':'called','name':'nexttotem'},[setv('goalOn',1),snd('s-alert',60)],C('bossAlive','==',0),group='Goal',sub=[{'id':f'nt-{k}','condition':C('tcount','==',k-1),'then':[put('totem',ID(f'tspot{k}')),put('tbar',ID(f'tspot{k}')),setv('gx',x),setv('gy',y)]} for k,(x,y) in enumerate(SPOTS,1)]+[{'id':'nt-w','condition':C('tcount','==',0),'then':words('FIND THE FIRE TOTEMS','BREAK ALL 3!')+[{'type':'wait','seconds':2.6},hide('banner')]}]))
    R.append(rule('totem-life',{'type':'eachEvery','target':TAG('totem'),'seconds':.1},[setv('totemHp',fm('first.hp'))],group='Goal'))
    R.append(rule('totem-calls',{'type':'eachEvery','target':TAG('totem'),'seconds':3.0},[put('e3-b','first'),put('e3-a','first')],C('clear','==',0),[C('cap','>',{'count':'enemy'})],group='Goal'))
    R.append(rule('totem-falls',{'type':'value','target':TAG('totem'),'name':'hp','op':'<=','value':0},[setv('tcount',1,'add'),setv('goalOn',0),die(TAG('tbar')),put('blastfx','first'),put('food','first'),setv('sp',fm('min(spNeed, sp + spNeed * 0.3)')),setv('runGold',20,'add'),{'type':'shake','strength':14},snd('s-bossdie',70),{'type':'slowMotion','amount':.4,'seconds':.5},*words('TOTEM BROKEN','{tcount} OF 3'),{'type':'wait','seconds':2.0},hide('banner')],group='Goal',note='Each totem broken: the dragon will be 12% weaker',
      sub=[{'id':'tf-a','condition':C('tcount','<',3),'then':[{'type':'wait','seconds':.6},call('nexttotem')]},{'id':'tf-b','condition':C('tcount','>=',3),'then':[*words('ALL TOTEMS BROKEN!','THE DRAGON COMES'),setv('st',fm(f"max(st, {s['bt']} - 6)")),{'type':'wait','seconds':2.4},hide('banner')]}]))
  if n==4:
    # bring three waters, one at a time, from far out to the dry oasis. Carrying is slower and draws thieves
    OX,OY=OASIS;ON={'of':HERO,'touching':'ozone','name':'','op':'==','value':1}
    R.append(rule('goal-start',{'type':'start'},[{'type':'wait','seconds':3.2},call('nextjar')],group='Goal'))
    R.append(rule('nextjar',{'type':'called','name':'nextjar'},[setv('goalOn',1),snd('s-alert',60)],C('bossAlive','==',0),group='Goal',sub=[{'id':f'nj-{k}','condition':C('wcount','==',k-1),'then':[put('jar',ID(f'jspot{k}')),setv('gx',x),setv('gy',y)]} for k,(x,y) in enumerate(JSPOTS,1)]+[{'id':'nj-w','condition':C('wcount','==',0),'then':words('THE OASIS IS DRY','BRING IT 3 WATERS')+[{'type':'wait','seconds':2.6},hide('banner')]}]))
    R.append(rule('jar-take',{'type':'touch','phase':'stay','every':.1,'a':HERO,'b':TAG('jar')},[setv('carry',1),die('second'),show('carried'),show('ozone'),setv('gx',OX),setv('gy',OY),beh(HERO,'steer','speed',SPD),put('healfx',HERO),snd('s-jar',60),{'type':'floatText','target':HERO,'text':'WATER!','color':'#8ff2f5','size':30},put('thief','offscreen',count=fm('2 + wcount'))],C('carry','==',0),[C('jcool','<=',0),C('clear','==',0)],group='Goal',note='Carrying water: 15% slower, and thieves come for it',
      sub=[{'id':'jt-w','condition':C('toldj','==',0),'then':[setv('toldj',1),*words('TAKE IT TO THE OASIS','WATCH FOR THIEVES!'),{'type':'wait','seconds':2.4},hide('banner')]}]))
    R.append(rule('thieves',every(4.0),[put('thief','offscreen')],C('carry','==',1),[C('clear','==',0),C('cap','>',{'count':'enemy'})],group='Goal',note='Gold racoons keep coming while you carry'))
    R.append(rule('steal',{'type':'touch','a':HERO,'b':TAG('thief')},[setv('carry',0),hide('carried'),hide('ozone'),beh(HERO,'steer','speed',SPD),setv('tdx',fm('first.x - second.x')),setv('tdy',fm('first.y - second.y')),setv('tdl',fm('max(1, sqrt(tdx * tdx + tdy * tdy))')),
      setv('gx',fm('clamp(first.x + 28 + tdx / tdl * 230, 300, 3700)')),setv('gy',fm('clamp(first.y + 28 + tdy / tdl * 230, 300, 3700)')),{'type':'moveTo','target':ID('janchor'),'x':fm('gx - 5'),'y':fm('gy - 5')},put('jar',ID('janchor')),setv('jcool',.8),put('splash',ID('janchor')),put('puff','second'),die('second'),
      snd('s-steal',70),snd('s-pour',40),{'type':'shake','strength':6},{'type':'floatText','target':HERO,'text':'THIEF!','color':'#ffd45e','size':32}],C('carry','==',1),[C('clear','==',0)],group='Goal',note='A thief knocks the water out of your hands and runs: it lands away from it'))
    R.append(rule('jar-unstick',every(.5),[{'type':'moveTo','target':TAG('jar'),'x':fm('homeX - 16'),'y':fm('homeY - 30')},setv('gx',fm('homeX + 28')),setv('gy',fm('homeY + 16'))],{'of':TAG('jar'),'touching':'wall','name':'','op':'==','value':1},group='Goal',note='Water that fell into a house comes back to your feet'))
    R.append(rule('jar-cool',every(.1),[setv('jcool',fm('max(0, jcool - 0.1)'))],C('jcool','>',0),group='Goal'))
    R.append(rule('water-in',every(.1),[setv('carry',0),setv('wcount',1,'add'),setv('goalOn',0),hide('carried'),hide('ozone'),beh(HERO,'steer','speed',SPD),{'type':'setValue','target':ID('oasis'),'name':'pic','op':'set','amount':{'variable':'wcount'}},put('splash',ID('oasis')),put('healfx',HERO),
      setv('hp',fm('min(maxHp, hp + 25)')),setv('sp',fm('min(spNeed, sp + spNeed * 0.3)')),setv('runGold',20,'add'),{'type':'shake','strength':10},snd('s-pour',80),snd('j-clear',50),{'type':'slowMotion','amount':.4,'seconds':.5},{'type':'floatText','target':HERO,'text':'+25','color':'#8dff6a','size':28},*words('WATER BROUGHT','{wcount} OF 3'),{'type':'wait','seconds':2.0},hide('banner')],ON,[C('carry','==',1),C('clear','==',0)],group='Goal',note='Each water heals 25, and the tengu will be 12% weaker',
      sub=[{'id':'wi-a','condition':C('wcount','<',3),'then':[{'type':'wait','seconds':.6},call('nextjar')]},{'id':'wi-b','condition':C('wcount','>=',3),'then':[setv('oasisOk',1),show('ozone'),*words('THE OASIS LIVES!','ITS WATER HEALS YOU'),setv('st',fm(f"max(st, {s['bt']} - 6)")),{'type':'wait','seconds':2.4},hide('banner')]}]))
    R.append(rule('oasis-heals',every(1),[setv('hp',fm('min(maxHp, hp + 3)')),put('healfx',HERO,1)],ON,[C('oasisOk','==',1),C('hp','<',{'variable':'maxHp'})],group='Goal',note='The full oasis heals you in its ring'))
def stage4_rules(R,s,ouch):
  # the tengu's fall and its whirlwinds hurt once each (a short guard after, like the quake)
  guard=[{'type':'shake','strength':10},setv('qinv',1),{'type':'wait','seconds':.7},setv('qinv',0)]
  R.append(rule('dive-hits-hero',{'type':'touch','a':HERO,'b':TAG('tblast')},ouch(round(s['hurt']*2.8))+guard,C('clear','==',0),[C('inv','==',0),C('qinv','==',0)],group='Boss',note='Standing in the red shadow when the tengu lands'))
  R.append(rule('whirl-hits-hero',{'type':'touch','a':HERO,'b':TAG('whirl')},ouch(round(s['hurt']*1.6))+guard,C('clear','==',0),[C('inv','==',0),C('qinv','==',0)],group='Boss'))
  R.append(rule('shadow-where',{'type':'eachEvery','target':TAG('tshadow'),'seconds':.05},[setv('sx',fm('first.x + first.width / 2')),setv('sy',fm('first.y + first.height / 2'))],group='Boss',note='Where the tengu will fall'))
  # moles: every few seconds one dives, marks where you stand, slides there under the sand and bursts out a second later
  MS=next(b_ for b_ in s['foes'][4]['behaviors'] if b_['type']=='chase')['speed']
  me=lambda nm,a:{'type':'setValue','target':'first','name':nm,'op':'set','amount':a};mt=lambda op,v:{'of':'first','name':'mt','op':op,'value':v}
  R.append(rule('burrow',{'type':'eachEvery','target':TAG('burrow'),'seconds':.1},[{'type':'setValue','target':'first','name':'mt','op':'add','amount':1}],C('clear','==',0),group='Enemies',note='Moles dig in, mark where you stand, and burst out there a second later',
    sub=[{'id':'bu-0','condition':{'of':'first','name':'mr','op':'==','value':0},'then':[me('mr',1),me('mt',fm('random(-14, 6)'))]},
         {'id':'bu-a','condition':mt('==',30),'then':[beh('first','chase','speed',0),{'type':'setOpacity','target':'first','opacity':.3},me('take',.2),me('mx',fm('homeX + 28 - first.width / 2')),me('my',fm('homeY + 28 - first.height / 2')),put('digfx','first'),put('mmark',HERO),snd('s-dig',35)]},
         {'id':'bu-b','condition':mt('==',31),'then':[{'type':'glide','target':'first','x':fm('first.mx'),'y':fm('first.my'),'seconds':.9,'ease':'smooth'}]},
         {'id':'bu-c','condition':mt('>=',41),'then':[{'type':'setOpacity','target':'first','opacity':1},me('take',1),beh('first','chase','speed',MS),put('quake','first'),put('digfx','first'),snd('s-erupt',40),me('mt',fm('random(-12, 0)'))]}]))
def rules(n,s,nw,nc,na,spd):
  bname,bhp=s['boss'];R=[]
  first=[{'type':'resetVariables'},setv('maxHp',fm('100 + 25 * shop.vital')),setv('hp',{'variable':'maxHp'}),setv('spNeed',fm('38 * (1 - 0.08 * shop.spirit)'))] if n==1 else [setv('maxHp',fm('max(100, maxHp)')),setv('hp',fm('min(maxHp, max(60, hp + 40))'))]
  start=first+([setv('cap',56)] if n==4 else [])+[setv('stage',n),setv('st',0),setv('bossAlive',0),setv('clear',0),setv('bt',0),setv('inv',0),setv('aim',0),setv('ready',0),setv('hits',0),setv('perf',0),setv('tcount',0),setv('goalOn',0),setv('rage',0),setv('rageStart',0),setv('shrineOk',0),setv('qinv',0),setv('wcount',0),setv('carry',0),setv('jcool',0),setv('oasisOk',0)]
  sub=[]
  # the starting weapon: card c for the first three; the Night Ninja's own mines are card 19
  for c in(1,2,3,4): sub.append({'id':f'born{c}','condition':C('char','==',c),'then':([setv(f'lvl.{c if c<4 else 19}',1)] if n==1 else [])+[put(f'pl-c{c}',ID('home')),put(f'through-c{c}',ID('home'))]+([{'type':'setValue','target':ID('sp-btn'),'name':'pic','op':'set','amount':c-1},{'type':'setText','target':ID('sp-word'),'text':{2:'FIRE CUT!',3:'LEAF STORM!',4:'CLONES!'}[c]}] if c>1 else [])})
  sub+=[{'id':'born-go','condition':None,'then':[call('recompute'),beh(HERO,'steer','speed',SPD)]+words(f'STAGE {n}',s['name'])+[snd('j-evolve' if n>1 else 'j-clear',60),{'type':'wait','seconds':2.2},hide('banner')]}]
  R.append(rule('start',{'type':'start'},start,sub=sub))
  R.append(rule('clock',every(1),[setv('time',1,'add'),setv('st',1,'add')],C('clear','==',0)))
  R.append(rule('boss-comes',every(.5),[setv('bossAlive',1),setv('bossMax',fm(f'{bhp} * (1 - 0.12 * (tcount + wcount))')),setv('bossHp',{'variable':'bossMax'}),setv('bossHalf',fm('bossMax / 2')),setv('rage',0),setv('bt',0),put('boss','offscreen'),{'type':'setValue','target':TAG('boss'),'name':'hp','op':'set','amount':{'variable':'bossMax'}},show('bossui'),snd('s-alert',80),{'type':'shake','strength':14},{'type':'playMusic','music':'m-boss4' if n==4 else 'm-boss','fade':.6},call('bosswords')],C('st','>=',s['bt']),[C('bossAlive','==',0),C('clear','==',0),C('aim','==',0)],group='Boss',sub=([{'id':'bc-t','condition':C('stage','==',3),'then':[die(TAG('totem')),die(TAG('tbar')),setv('goalOn',0)]},{'id':'bc-z','condition':C('stage','==',3),'also':[C('tcount','==',0)],'then':[setv('rageStart',1)]}] if n!=4 else [])+([{'id':'bc-w','condition':C('stage','==',4),'then':[die(TAG('jar')),setv('carry',0),setv('goalOn',0),hide('carried'),beh(HERO,'steer','speed',SPD)]},{'id':'bc-w2','condition':C('stage','==',4),'also':[C('oasisOk','==',0)],'then':[hide('ozone')]},{'id':'bc-z4','condition':C('stage','==',4),'also':[C('wcount','==',0)],'then':[setv('rageStart',1)]}] if n==4 else [])+[{'id':'bc-r','condition':C('rageStart','==',1),'then':[{'type':'wait','seconds':2.2},call('enrage')]}]))
  R.append(rule('boss-angry',every(.2),[call('enrage')],C('bossAlive','==',1),[C('rage','==',0),C('bossHp','<=',{'variable':'bossHalf'}),C('clear','==',0)],group='Boss',note='Half its life gone: it gets angry'))
  R.append(rule('enrage',{'type':'called','name':'enrage'},[setv('rage',1),put('ragefx',TAG('boss')),{'type':'flash','target':TAG('boss'),'color':'#ff3b30','seconds':.5},{'type':'shake','strength':16},snd('s-alert',80),snd('s-bossdie',40),{'type':'zoomPunch','amount':1.1,'seconds':.4},*words(bname,'IS ANGRY!'),{'type':'wait','seconds':1.8},hide('banner')],C('rage','==',0),group='Boss',note='Faster, and every attack grows'))
  R.append(rule('boss-where',{'type':'eachEvery','target':TAG('boss'),'seconds':.05},[setv('bossX',fm('first.x + first.width / 2')),setv('bossY',fm('first.y + first.height / 2'))],group='Boss'))
  R.append(rule('boss-words',{'type':'called','name':'bosswords'},words('DANGER',bname)+[{'type':'wait','seconds':1.8},hide('banner')],group='Boss'))
  ouch=lambda a:[setv('hp',a,'subtract'),setv('hits',1,'add'),{'type':'flash','target':HERO,'color':'#ff1744','seconds':.15},snd('s-hurt',45)]
  R.append(rule('contact',every(.5),ouch(s['hurt']),{'of':HERO,'touching':'enemy','name':'','op':'==','value':1},[C('clear','==',0),C('inv','==',0)]))
  R.append(rule('shot-hits-hero',{'type':'touch','a':HERO,'b':TAG('ehit')},ouch(round(s['hurt']*2.2))+[die('second'),{'type':'shake','strength':6}],C('clear','==',0),[C('inv','==',0)]))
  if n!=4: R.append(rule('fire-hits-hero',{'type':'touch','a':HERO,'b':TAG('bfire')},ouch(round(s['hurt']*1.8))+[{'type':'shake','strength':6},setv('qinv',1),{'type':'wait','seconds':.7},setv('qinv',0)],C('clear','==',0),[C('inv','==',0),C('qinv','==',0)]))
  R.append(rule('quake-hits-hero',{'type':'touch','a':HERO,'b':TAG('quake')},ouch(round(s['hurt']*2.5))+[{'type':'shake','strength':8},setv('qinv',1),{'type':'wait','seconds':.7},setv('qinv',0)],C('clear','==',0),[C('inv','==',0),C('qinv','==',0)]))
  if n==4: stage4_rules(R,s,ouch)
  skill_rules(R,n,s,ouch);goal_rules(R,n,s,ouch)
  R.append(rule('dead',{'type':'variable','name':'hp','op':'<=','value':0},[call('endRun'),{'type':'goToScene','scene':'over'}]))
  for k in('r-10','r-11'): R.append(copy.deepcopy(BASE[k]))
  # weapons: every one has three forms, at level 1, 3 and 5 (the cards stop at 5)
  w=lambda id,sec,acts,v,lo,hi,note: R.append(rule(id,every(sec),acts,C(v,'>=',lo),[C(v,'<=',hi),C('clear','==',0)],group='Weapons',note=note))
  w('fire-1','(0.95 - 0.1 * lvl.1) * haste',[shoot('w-fire','aimed','lvl.1',780,14),snd('s-fire',22)],'lvl.1',1,2,'Fire bolt')
  w('fire-2','0.85 * haste',[shoot('w-ice','aimed','2 * lvl.1 - 3',900,34),snd('s-ice',22)],'lvl.1',3,4,'Ice fan: goes through everyone')
  w('fire-3','1.25 * haste',[shoot('w-orb','aimed',2,560,30),snd('s-orb',30)],'lvl.1',5,5,'Storm orbs: explode')
  w('knife-1','(2.0 - 0.2 * lvl.2) * haste',[shoot('w-kunai','ring','4 + 2 * lvl.2',640),snd('s-kunai',26)],'lvl.2',1,2,'Kunai ring')
  w('knife-2','1.6 * haste',[shoot('w-star','ring','5 + lvl.2',460),snd('s-star',26),{'type':'wait','seconds':.18},shoot('w-star','ring','5 + lvl.2',460,0,22)],'lvl.2',3,4,'Magic stars: two rings')
  w('knife-3','2.3 * haste',[shoot('w-giant','ring',5,400),snd('s-giant',34)],'lvl.2',5,5,'Giant stars')
  rnd=TAG('enemy',pick='random')
  w('sky-1','(2.2 - 0.3 * lvl.5) * haste',[put('zap1',rnd,count={'variable':'lvl.5'}),snd('s-zap',30)],'lvl.5',1,2,'Thunder')
  w('sky-2','2.2 * haste',[put('zap2',rnd,count=fm('lvl.5 - 1')),snd('s-water',30)],'lvl.5',3,4,'Geyser')
  w('sky-3','2.4 * haste',[put('zap3',rnd,count=3),snd('s-meteor',34),{'type':'shake','strength':3}],'lvl.5',5,5,'Meteors')
  R.append(rule('ring-hurts',every(.5),[{'type':'setValue','target':TAG('enemy',spot={'is':'on','tag':'aura'}),'name':'hp','op':'subtract','amount':fm('(2 + 2 * lvl.3) * might')}],C('lvl.3','>=',1),[C('lvl.3','<=',5)],group='Weapons'))
  h=lambda t,f,acts=(),**k: R.append(rule('hit-'+t,touch(t),[hurt(f),white,*acts],group='Weapons',**k))
  h('w-fire','(8 + 4 * lvl.1) * might',[put('h-flam','second',26),die('first')]);h('w-ice','(10 + 4 * lvl.1) * might',[put('h-ice','second',26)])
  R.append(rule('hit-w-orb',touch('w-orb'),[put('boom','first',14),snd('s-boom',26),die('first')],group='Weapons'));h('boom','(26 + 8 * lvl.1) * might')
  h('w-kn','(7 + 4 * lvl.2) * might',sub=[{'id':'kn-a','condition':C('lvl.2','<',3),'then':[put('h-cut','second',24)]},{'id':'kn-b','condition':C('lvl.2','>=',3),'also':[C('lvl.2','<',5)],'then':[put('h-cutx','second',24)]},{'id':'kn-c','condition':C('lvl.2','>=',5),'then':[put('h-claw','second',24)]}])
  h('zap','(18 + 10 * lvl.5) * might');h('blade','(8 + 5 * lvl.4) * might',[put('h-cut','second',24)]);
  # fused: the two weapons inside it stop (their level goes to 6)
  one=[C('clear','==',0)];fw=lambda i,k,sec,acts,note: R.append(rule(i,every(sec),acts,C(f'lvl.{k}','>=',1),one,group='Fusion',note=note))
  fw('fus-burn',11,'1.0 * haste',[shoot('w-burn','aimed',5,600,66),snd('s-fire',26),snd('s-giant',20)],'Fire + stars: huge burning stars that go through and explode')
  fw('fus-frost',12,.17,[setv('sk',19,'add'),{**shoot('w-frost','ring',3,430),'direction':fm('sk % 120')}],'Stars + ice: a spiral that never stops')
  fw('fus-frost-s',12,.9,[snd('s-ice',20)],'Its sound')
  fw('fus-wheel',13,.25,[{'type':'setValue','target':TAG('enemy',spot={'is':'on','tag':'wheel'}),'name':'hp','op':'subtract','amount':fm('(20 + 2 * level) * might')},put('h-flam',TAG('enemy',pick='random',spot={'is':'on','tag':'wheel'}),8)],'Ring + guard: a wheel of fire around you')
  fw('fus-wheel-s',13,1.2,[snd('s-fire',18)],'Its sound')
  fw('fus-lava',14,'2.3 * haste',[setv('sk',18,'add'),{**shoot('lavashot','ring',10,560),'direction':fm('sk % 36')},snd('s-meteor',36),{'type':'shake','strength':5}],'Guard + meteors: the earth bursts in growing circles')
  R.append(rule('lava-grows',{'type':'eachEvery','target':TAG('lavashot'),'seconds':.26},[put('lava','first',40)],group='Fusion'))
  fw('fus-core',15,'1.7 * haste',[shoot('w-core','aimed',1,200),snd('s-orb',34)],'Thunder + orb: a slow ball that throws lightning')
  R.append(rule('core-bolts',{'type':'eachEvery','target':TAG('w-core'),'seconds':.34},[{**shoot('w-bolt','ring',6,780,frm='first'),'direction':{'random':[0,59]}},snd('s-zap',12)],group='Fusion'))
  # the Night Ninja's mines: laid where he stands, so the crowd that follows him walks into them.
  # 1-2 caltrops (spikes that last), 3-4 dynamite (a blast a second later), 5 crates (a big blast); fused with the kunai: cluster mines
  w('mine-1','(1.45 - 0.2 * lvl.19) * haste',[put('caltrop',HERO,16),snd('s-drop',14)],'lvl.19',1,2,'Caltrops: spikes behind you')
  w('mine-2','(1.5 - 0.15 * lvl.19) * haste',[put('dyn',HERO,6),put('caltrop',HERO,16),snd('s-drop',16)],'lvl.19',3,4,'Dynamite: blows up a second later')
  w('mine-2b','(1.5 - 0.15 * lvl.19) * haste',[{'type':'wait','seconds':.45},put('dyn',HERO,6)],'lvl.19',4,4,'Level 4: a second stick')
  w('mine-3','1.7 * haste',[put('crate',HERO,4),put('caltrop',HERO,16),snd('s-drop',18),{'type':'wait','seconds':.5},put('caltrop',HERO,16)],'lvl.19',5,5,'Blast crates')
  R.append(rule('dyn-blows',{'type':'eachEvery','target':TAG('dyn'),'seconds':1.05},[put('mboom','first',10),snd('s-mine',26),die('first')],group='Weapons'))
  # crates and cluster mines are real mines: they blow when a foe comes near (the boss that follows you too), at the latest after 2.6 s
  cblow=[put('mboom2','first',6),put('puff','first'),snd('s-mine',34),snd('s-boom',18),{'type':'shake','strength':4},die('first')]
  R.append(rule('crate-blows',{'type':'eachEvery','target':TAG('crate'),'seconds':2.6},cblow,group='Weapons'))
  R.append(rule('crate-near',{'type':'near','a':TAG('crate'),'b':TAG('enemy'),'distance':120},cblow,group='Weapons',note='A foe steps near: it blows'))
  R.append(rule('hit-caltrop',{'type':'touch','phase':'stay','every':.45,'a':TAG('caltrop'),'b':TAG('enemy')},[hurt('(9 + 5 * lvl.19) * might'),white,put('h-cut','second',16)],group='Weapons',note='A caltrop cuts what stands on it'))
  h('mboom','(26 + 9 * lvl.19) * might');h('mboom2','(50 + 14 * lvl.19) * might');h('mboom3','(80 + 5 * level) * might');h('w-clus','(26 + 3 * level) * might',[put('h-cut','second',16)])
  fw('fus-mines',20,'1.15 * haste',[put('cmine',HERO,4),put('caltrop',HERO,16),snd('s-drop',18)],'Mines + kunai: a crate that bursts into a ring of kunai')
  mblow=[put('mboom3','first',6),put('kburst','first',6),{**shoot('w-clus','ring',12,640,frm='first'),'direction':{'random':[0,29]}},snd('s-mine',36),snd('s-giant',22),{'type':'shake','strength':5},die('first')]
  R.append(rule('cmine-blows',{'type':'eachEvery','target':TAG('cmine'),'seconds':2.6},mblow,group='Fusion'))
  R.append(rule('cmine-near',{'type':'near','a':TAG('cmine'),'b':TAG('enemy'),'distance':130},mblow,group='Fusion',note='A foe steps near: it bursts'))
  h('w-burn','(52 + 4 * level) * might',[put('h-flam','second',10)]);h('w-frost','(20 + 2 * level) * might',[put('h-ice','second',20)]);h('lava','(55 + 5 * level) * might');h('w-core','(40 + 4 * level) * might');h('w-bolt','(28 + 2.5 * level) * might',[put('h-cut','second',16)])
  # enemies
  for a,(t0,t1,m) in enumerate(s['waves']):
    acts=[]
    for q,r in zip(s['foes'],m):
      if r: acts.append(put(q['id'],'offscreen',count=fm(f"{int(r)} + (random(1, 100) <= {round((r%1)*100)})")))
    R.append(rule(f'wave-{a+1}',every(.5),acts,C('cap','>',{'count':'enemy'}),[C('st','>=',t0),C('st','<',t1),C('clear','==',0)],group='Enemies'))
  if n in(2,3): R.append(rule('spit',{'type':'eachEvery','target':TAG('shooter'),'seconds':2.6},[shoot('e-ice' if n==2 else 'e-spit','aimed',1,250 if n==2 else 290,0,0,'player','first')],C('clear','==',0),group='Enemies'))
  if n==4: R.append(rule('spit',{'type':'eachEvery','target':TAG('shooter'),'seconds':3.2},[shoot('e-sand','aimed',3,235,30,0,'player','first'),snd('s-orb',14)],C('clear','==',0),group='Enemies',note='Red eyes: a fan of three'))
  R.append(rule('big-drops-food',{'type':'value','target':TAG('big'),'name':'hp','op':'<=','value':0},[put('food','first',3)],group='Enemies'));R.append(rule('boss-food',every(11),[put('food',TAG('enemy',pick='random'),3)],C('bossAlive','==',1),group='Boss',note='Something to eat during a boss'));R.append(rule('eat',{'type':'touch','a':HERO,'b':TAG('food')},[setv('hp',fm('min(maxHp, hp + 20)')),put('healfx',HERO),die('second'),snd('s-heal',50),{'type':'floatText','target':HERO,'text':'+20','color':'#b6f06a','size':30}],group='Enemies',note='A sushi heals 20'))
  if n==3: R.append(rule('split',{'type':'value','target':TAG('split'),'name':'hp','op':'<=','value':0},[put('mini','first',count=2)],group='Enemies'))
  # boss: 2.6 s after you, 1 s winding up, 0.9 s striking
  c1,c2,c3,c4=(20,38,47,62) if n==4 else (26,36,45,60);bo=TAG('boss')
  pose=f'(bc < {c1}) * (bc % {nw}) + (bc >= {c1}) * (bc < {c2}) * ({nw} + min({nc-1}, floor((bc - {c1}) * {nc} / {c2-c1}))) + (bc >= {c2}) * (bc < {c3}) * ({nw+nc} + min({na-1}, floor((bc - {c2}) * {na} / {c3-c2}))) + (bc >= {c3}) * (floor(bc / 4) % 2)'
  if n==4: pose=f'(bc < {c1}) * (bc % {nw}) + (bc >= {c1}) * (bc < {c2}) * ({nw} + min({nc-1}, bc - {c1})) + (bc >= {c2}) * (bc < {c3}) * ({nw+nc} + min({na-1}, bc - {c2})) + (bc >= {c3}) * (floor(bc / 4) % 2)'
  at=lambda k,acts,i:{'id':f'b-{i}','condition':C('bc','==',k),'then':acts}
  strike={1:[at(c2,[beh(bo,'chase','speed',560),snd('s-jump',60)],'go'),at(c2+6,[beh(bo,'chase','speed',0),put('quake',bo),shoot('quakeshot','ring','8 + 2 * rage',230,aim='',frm=bo),snd('s-meteor',60),{'type':'shake','strength':12}],'land')],
          2:[at(8,[put('clone',bo,count=fm('1 + rage')),put('puff',bo),snd('s-dash',60),{'type':'floatText','target':bo,'text':'SHADOW COPY!','color':'#9fc8ff','size':28}],'clone'),at(c2,[beh(bo,'chase','speed',430),snd('s-giant',60),shoot('e-ice','ring','12 + 2 * rage',300,aim='',frm=bo)],'go'),at(c2+4,[snd('s-giant',60),shoot('e-ice','ring','12 + 2 * rage',300,0,15,'',bo)],'two'),at(c2+6,[beh(bo,'chase','speed',0)],'stop')],
          3:[at(c1,[setv('bdx',fm('homeX + 28 - bossX')),setv('bdy',fm('homeY + 28 - bossY')),setv('bdl',fm('max(1, sqrt(bdx * bdx + bdy * bdy))')),setv('l1x',fm('bdx / bdl')),setv('l1y',fm('bdy / bdl')),setv('l2x',fm('l1x * 0.88 - l1y * 0.47')),setv('l2y',fm('l1x * 0.47 + l1y * 0.88')),setv('l3x',fm('l1x * 0.88 + l1y * 0.47')),setv('l3y',fm('l1y * 0.88 - l1x * 0.47')),{'type':'repeat','times':8,'into':'kb','name':'bdots'}],'aim'),
     {'id':'b-breath','condition':C('bc','>=',c2),'also':[C('bc','<=',c2+7)],'then':[setv('kb',fm(f'bc - {c2} + 1')),call('bflames')]},at(c2,[snd('s-fire',80),snd('s-meteor',50),{'type':'shake','strength':8}],'roar'),
     at(c2+8,[snd('s-fire',60),shoot('e-fire','ring','10 + 4 * rage',290,0,8,'',bo),{'type':'shake','strength':8}],'three')],
          4:[at(c1+1,[put('tshadow',HERO),beh(TAG('tshadow'),'chase','speed','(250 + 35 * lvl.6) * (0.72 + 0.2 * rage)'),snd('s-wings',70)],'shadow'),
     {'id':'b-tell','condition':C('bc','==',c1+1),'also':[C('told4','==',0)],'then':[setv('told4',1),*words('THE TENGU DIVES','RUN FROM ITS SHADOW'),{'type':'wait','seconds':2.4},hide('banner')]},
     at(c1+6,[{'type':'setValue','target':bo,'name':'take','op':'set','amount':0},put('dustring',bo),{'type':'glide','target':bo,'x':fm('bossX - 114'),'y':fm('bossY - 1500'),'seconds':.45,'ease':'in'},snd('s-wings',70)],'up'),
     at(c1+12,[beh(TAG('tshadow'),'chase','speed',0),{'type':'setValue','target':TAG('tshadow'),'name':'pic','op':'set','amount':1},{'type':'flash','target':TAG('tshadow'),'color':'#ff3b30','seconds':.3},snd('s-alert',60)],'lock'),
     at(c2,[{'type':'moveTo','target':bo,'x':fm('sx - 114'),'y':fm('sy - 1340')},{'type':'glide','target':bo,'x':fm('sx - 114'),'y':fm('sy - 172'),'seconds':.36,'ease':'in'},snd('s-dash',70)],'dive'),
     at(c2+4,[put('tblast',TAG('tshadow')),put('dustring',TAG('tshadow')),put('puff',TAG('tshadow')),put('quakefx',TAG('tshadow')),shoot('e-feather','ring','8 + 4 * rage',270,0,0,'',bo),die(TAG('tshadow')),{'type':'setValue','target':bo,'name':'take','op':'set','amount':.55},{'type':'shake','strength':14},snd('s-dive',70),snd('s-boom',40)],'land'),
     {'id':'b-whirl','condition':C('bc','==',c2+4),'also':[C('rage','==',1)],'then':[shoot('whirl','ring',4,170,0,45,'',bo),{'type':'wait','seconds':.3},shoot('e-feather','ring',12,240,0,15,'',bo),snd('s-wings',50)]}]}[n]
  if n==3:
    pt=lambda j:{'type':'moveTo','target':ID('banchor'),'x':fm(f'bossX + l{j}x * (80 + 112 * kb) - 5'),'y':fm(f'bossY + l{j}y * (80 + 112 * kb) - 5')}
    R.append(rule('bdots',{'type':'called','name':'bdots'},[pt(1),put('bdot',ID('banchor'))],group='Boss',note='Where the fire will run: red dots first',sub=[{'id':'bdr','condition':C('rage','==',1),'then':[pt(2),put('bdot',ID('banchor')),pt(3),put('bdot',ID('banchor'))]}]))
    R.append(rule('bflames',{'type':'called','name':'bflames'},[pt(1),put('bflame',ID('banchor'))],group='Boss',note='The breath: one line of fire, three when angry',sub=[{'id':'bfr','condition':C('rage','==',1),'then':[pt(2),put('bflame',ID('banchor')),pt(3),put('bflame',ID('banchor'))]}]))
  R.append(rule('boss-acts',every(.1),[setv('bt',1,'add'),setv('bc',fm(f'bt % {c4}')),{'type':'setValue','target':bo,'name':'pose','op':'set','amount':fm(pose)},setv('bossHp',{'value':'hp','of':bo})],C('bossAlive','==',1),[C('rage','==',0)],group='Boss',
    sub=[at(0,[beh(bo,'chase','speed',f'{spd} * (1 + 0.15 * rage)'),{'type':'setValue','target':bo,'name':'take','op':'set','amount':.55}],'walk'),at(c3,[beh(bo,'chase','speed',0),{'type':'setValue','target':bo,'name':'take','op':'set','amount':2.4},put('dizzy',bo),{'type':'floatText','target':bo,'text':'HIT IT NOW!','color':'#ffd45e','size':32},{'type':'flash','target':bo,'color':'#ffd45e','seconds':.4}],'tired'),at(c1,[beh(bo,'chase','speed',0),put('warn',bo),snd('s-alert',30)],'warn')]+strike))
  R.append(rule('boss-acts-r',every(.085),[setv('bt',1,'add'),setv('bc',fm(f'bt % {c4}')),{'type':'setValue','target':bo,'name':'pose','op':'set','amount':fm(pose)},setv('bossHp',{'value':'hp','of':bo})],C('bossAlive','==',1),[C('rage','==',1)],group='Boss',
    sub=[at(0,[beh(bo,'chase','speed',f'{spd} * (1 + 0.15 * rage)'),{'type':'setValue','target':bo,'name':'take','op':'set','amount':.55}],'walk'),at(c3,[beh(bo,'chase','speed',0),{'type':'setValue','target':bo,'name':'take','op':'set','amount':2.4},put('dizzy',bo),{'type':'floatText','target':bo,'text':'HIT IT NOW!','color':'#ffd45e','size':32},{'type':'flash','target':bo,'color':'#ffd45e','seconds':.4}],'tired'),at(c1,[beh(bo,'chase','speed',0),put('warn',bo),snd('s-alert',30)],'warn')]+strike))
  if n==1: R.append(rule('quake-grows',{'type':'eachEvery','target':TAG('quakeshot'),'seconds':.3},[put('quake','first',30)],group='Boss'))
  nxt=[call('endRun'),{'type':'goToScene','scene':'win'}] if n==max(STG) else [{'type':'goToScene','scene':f'play{n+1}'}]
  R.append(rule('boss-falls',{'type':'value','target':bo,'name':'hp','op':'<=','value':0},[setv('clear',1),setv('bossAlive',0),hide('bossui'),setv('runGold',60*n,'add'),setv('kills',1,'add'),put('blastfx','first'),put('gem','first',count=30),die('first'),die(TAG('ragefx')),die(TAG('twin')),setv('rage',0),snd('s-bossdie',80),{'type':'shake','strength':20},{'type':'slowMotion','amount':.3,'seconds':.8},{'type':'zoomPunch','amount':1.15,'seconds':.5},put('puff',TAG('enemy',each=True) if False else 'first'),die(TAG('enemy')),die(TAG('ehit'))]+([die(TAG('whirl')),die(TAG('tshadow')),die(TAG('mmark'))] if n==4 else [])+[call('stageclear')],group='Boss'))
  R.append(rule('stage-clear',{'type':'called','name':'stageclear'},[{'type':'wait','seconds':.6},beh(TAG('gem'),'chase','range',4000),*words('BOSS DEFEATED','STAGE CLEAR!' if n<max(STG) else 'YOU SAVED US!'),snd('j-clear',70),put('sparks',HERO),{'type':'wait','seconds':3.0},hide('banner'),setv('gi',fm('1 + (stage == 2) * (1 + (shrineOk == 0)) + (stage == 3) * (3 + tcount) + (stage == 4) * (7 + wcount)')),{'type':'listGet','list':'goalWords','at':{'variable':'gi'},'into':'goalWord'},setv('pts',fm('100 - 3 * hits + 3 * min(perf, 10) + 15 * shrineOk * (stage == 2) + 5 * tcount * (stage == 3) + 5 * wcount * (stage == 4)')),setv('rk',fm('1 + (pts >= 45) + (pts >= 75) + (pts >= 100)')),{'type':'listGet','list':'rankList','at':{'variable':'rk'},'into':'rank'},{'type':'listGet','list':'rankGift','at':{'variable':'rk'},'into':'rankWord'},setv('runGold',fm('(rk == 2) * 40 + (rk == 3) * 80 + (rk == 4) * 150'),'add'),setv('hp',fm('max(hp, (rk == 4) * maxHp)')),setv('hp',fm('min(maxHp, hp + (rk == 3) * maxHp / 2)')),{'type':'openScreen','screen':'result','pause':True},snd('j-evolve',60)],group='Boss'))
  R.append(rule('go-on',{'type':'tapObject','target':TAG('rs-go')},[snd('s-click',60),{'type':'closeScreen','screen':'result'},*nxt],group='Boss',note='Between two lands: the natural place for a break (later, an advertisement)'));R.append(rule('kill',{'type':'value','target':TAG('enemy'),'name':'hp','op':'<=','value':0},[setv('kills',1,'add'),setv('runGold',{'random':[0,2]},'add'),setv('sp',fm('min(spNeed, sp + 1.7 * (aim == 0))')),put('puff','first',20),put('gem','first',90),snd('s-kill',10),beh(TAG('gem'),'chase','range','150 + 60 * lvl.8'),die('first')],C('clear','==',0),group='Enemies'))
  R.append(rule('take-gem',{'type':'touch','a':HERO,'b':TAG('gem')},[setv('xp',fm('stage * 1.75'),'add'),die('second'),snd('s-gem',9)],group='Enemies'))
  # level up
  R.append(rule('level',every(.1),[setv('level',1,'add'),setv('xp',{'variable':'xpNeed'},'subtract'),setv('xpNeed',fm('xpNeed * 1.14 + 2')),call('offer')],C('xp','>=',{'variable':'xpNeed'}),group='Level up'))
  offer=[setv('fus',fm('max('+', '.join([f'{i} * (lvl.{i} >= 3) * (lvl.{i} <= 5) * (lvl.{i%5+1} >= 3) * (lvl.{i%5+1} <= 5)' for i in range(1,6)]+[f'6 * (lvl.19 >= 3) * (lvl.19 <= 5) * (lvl.{MPART} >= 3) * (lvl.{MPART} <= 5)'])+')')),hide('fgold'),hide('banner'),{'type':'listRemove','list':'pool','which':'all'},{'type':'repeat','times':10,'into':'k','name':'consider'},call('consider19'),{'type':'listCount','list':'pool','into':'n'},{'type':'listShuffle','list':'pool'}]
  for k in(1,2,3): offer+=[{'type':'listGet','list':'pool','at':k,'into':f'card{k}'}]+([setv('card1',fm('(fus > 0) * (fus <= 5) * (10 + fus) + (fus == 6) * 20 + (fus == 0) * card1'))] if k==1 else [])+[setv(f'card{k}',fm(f'card{k} + (card{k} == 0) * {15+k}')),call('hint',a1={'variable':f'card{k}'}),{'type':'listGet','list':'fuseHint','at':{'variable':'hi'},'into':f'c{k}F'},setv(f'c{k}Next',fm(f'min(5, lvl[card{k}] + 1)')),setv(f'c{k}Idx',fm(f'(card{k} - 1) * 5 + c{k}Next'))]+[{'type':'listGet','list':l,'at':{'variable':f'c{k}Idx'},'into':f'c{k}{v}'} for l,v in(('upName','Name'),('upDesc','Desc'),('upTag','Tag'))]+[{'type':'setValue','target':ID(f'icon{k}'),'name':'pic','op':'set','amount':fm(f'(card{k} <= 5) * ((card{k} - 1) * 3 + (c{k}Next >= 3) + (c{k}Next >= 5)) + (card{k} > 5) * (card{k} <= 18) * (card{k} + 9) + (card{k} == 19) * (28 + (c{k}Next >= 3) + (c{k}Next >= 5)) + (card{k} == 20) * 31')}]
  R.append(rule('offer',{'type':'called','name':'offer'},offer+[{'type':'wait','seconds':.05},{'type':'openScreen','screen':'levelup','pause':True},snd('j-level',50)],group='Level up'))
  R.append(rule('offer-gold',{'type':'called','name':'offer'},[show('fgold')],C('fus','>',0),group='Fusion',note='The first card is the fusion, in gold'))
  R.append(rule('hint',{'type':'called','name':'hint','in1':'hc'},[setv('pa',fm('hc % 5 + 1')),setv('pb',fm('(hc + 3) % 5 + 1')),setv('qa',fm('lvl[pa] * (lvl[pa] <= 5)')),setv('qb',fm('lvl[pb] * (lvl[pb] <= 5)')),setv('hm',fm('lvl.19 * (lvl.19 <= 5)')),setv('hk',fm(f'lvl.{MPART} * (lvl.{MPART} <= 5)')),
    setv('hi',fm(f'1 + (hc <= 5) * (1 - (hc == {MPART}) * (hm > 0)) * ((qa > 0) * (qa >= qb) * ((pa - 1) * 5 + qa) + (qb > qa) * ((pb - 1) * 5 + qb)) + (hc == {MPART}) * (hm > 0) * (30 + hm) + (hc >= 11) * (hc <= 15) * (hc + 15) + (hc == 19) * (hk > 0) * ({(MPART-1)*5} + hk) + (hc == 20) * 36'))],group='Fusion',note='Under a weapon card: which of your weapons it can fuse with'))
  # a weapon comes back until its last form; quick boots, heart and the others come up every second time and stop at 3
  R.append(rule('consider19',{'type':'called','name':'consider19'},[{'type':'listAdd','list':'pool','value':19,'text':''}],C('lvl.19','>=',1),[C('lvl.19','<',5)],group='Level up',note="The Night Ninja's mines come back until their last form"))
  R.append(rule('consider',{'type':'called','name':'consider'},[setv('ok',fm('(k <= 5) * (lvl[k] < 5) + (k > 5) * (lvl[k] < 3) * ((k + level) % 2 == 0)'))],group='Level up',sub=[{'id':'cn-a','condition':C('ok','>=',1),'then':[{'type':'listAdd','list':'pool','value':{'variable':'k'},'text':''}]}]))
  R.append(rule('pool-low',{'type':'called','name':'offer'},[{'type':'listAdd','list':'pool','value':v,'text':''} for v in(7,9,10)],C('n','<',3),group='Level up') if False else rule('pool-note',{'type':'called','name':'never'},[],group='Level up'))
  for k in(1,2,3): R.append(rule(f'pick{k}',{'type':'tapObject','target':TAG(f'card{k}')},[call('apply',a1={'variable':f'card{k}'}),{'type':'closeScreen','screen':'levelup'}],group='Level up'))
  R.append(rule('apply',{'type':'called','name':'apply','in1':'pick'},[setv('lvl[pick]',1,'add'),setv('evo',fm('(pick <= 5) * ((lvl[pick] == 3) + (lvl[pick] == 5)) * ((pick - 1) * 5 + lvl[pick]) + (pick == 19) * ((lvl.19 == 3) + (lvl.19 == 5)) * (90 + lvl.19)'))],group='Level up',sub=[
    {'id':'ap-a','condition':C('pick','==',6),'then':[beh(HERO,'steer','speed',SPD)]},{'id':'ap-b','condition':C('pick','==',7),'then':[setv('maxHp',20,'add'),setv('hp',20,'add'),put('healfx',HERO),snd('s-heal',50)]},
    {'id':'ap-f','condition':C('pick','>=',11),'also':[C('pick','<=',15)],'then':[setv('fa',fm('pick - 10')),setv('fb',fm('fa % 5 + 1')),setv('lvl[fa]',6),setv('lvl[fb]',6),setv('fpa',fm('(fa - 1) * 3 + 1')),setv('fpb',fm('(fb - 1) * 3 + 1')),setv('fpc',fm('19 + fa')),setv('fpn',fm('(9 + fa) * 5 + 1')),call('fused')]},
    {'id':'ap-m','condition':C('pick','==',20),'then':[setv('lvl.19',6),setv(f'lvl.{MPART}',6),setv('fpa',29),setv('fpb',(MPART-1)*3+1),setv('fpc',31),setv('fpn',96),call('fused')]},
    {'id':'ap-g','condition':C('pick','==',16),'then':[setv('hp',fm('min(maxHp, hp + 40)')),put('healfx',HERO),snd('s-heal',50)]},{'id':'ap-h','condition':C('pick','==',17),'then':[setv('runGold',50,'add'),snd('s-gem',40)]},{'id':'ap-i','condition':C('pick','==',18),'then':[setv('sp',{'variable':'spNeed'})]},
    {'id':'ap-c','condition':None,'then':[call('recompute'),snd('s-power',40)]},{'id':'ap-d','condition':C('evo','>',0),'then':[call('evolve')]}]))
  R.append(rule('evolve',{'type':'called','name':'evolve'},[{'type':'listGet','list':'upName','at':{'variable':'evo'},'into':'evoName'},put('boost',HERO),put('sparks',HERO),snd('j-evolve',70),{'type':'slowMotion','amount':.35,'seconds':.7},{'type':'zoomPunch','amount':1.14,'seconds':.5},*words('YOUR WEAPON IS NOW','{evoName}'),{'type':'wait','seconds':1.7},hide('banner')],group='Level up',note='The moment a weapon changes form'))
  R.append(rule('fused',{'type':'called','name':'fused'},[{'type':'listGet','list':'upName','at':{'variable':'fpn'},'into':'evoName'},
    {'type':'setValue','target':ID('fu-a'),'name':'pic','op':'set','amount':{'variable':'fpa'}},{'type':'setValue','target':ID('fu-b'),'name':'pic','op':'set','amount':{'variable':'fpb'}},{'type':'setValue','target':ID('fu-c'),'name':'pic','op':'set','amount':{'variable':'fpc'}},
    {'type':'moveTo','target':ID('fu-a'),'x':120,'y':500,'space':'design'},{'type':'moveTo','target':ID('fu-b'),'x':450,'y':500,'space':'design'},show('fuui'),{'type':'hide','target':ID('fu-c')},{'type':'effect','target':ID('fu-a'),'kind':'pop','seconds':.3},{'type':'effect','target':ID('fu-b'),'kind':'pop','seconds':.3},
    {'type':'slowMotion','amount':.08,'seconds':3.4},snd('j-evolve',80),snd('s-power',60),
    {'type':'glide','target':ID('fu-a'),'x':285,'y':500,'seconds':.1,'ease':'in','space':'design'},{'type':'glide','target':ID('fu-b'),'x':285,'y':500,'seconds':.1,'ease':'in','space':'design'},{'type':'wait','seconds':.1},
    hide('fuab'),{'type':'show','target':ID('fu-c')},{'type':'effect','target':ID('fu-c'),'kind':'pop','seconds':.4},{'type':'flash','target':ID('fu-c'),'color':'#ffffff','seconds':.02},snd('s-bossdie',60),snd('s-boom',50),{'type':'shake','strength':14},{'type':'zoomPunch','amount':1.2,'seconds':.6},
    put('boost',HERO),put('sparks',HERO),put('shock',HERO),put('blastfx',HERO),{'type':'wait','seconds':.15},hide('fuui')],group='Fusion',note='Time almost stops: the two weapons fly into each other'))
  RAD='(250 + 34 * lvl.3)';FV=lambda j:10+j if j<=5 else 20  # badge j shows fusion card 10+j; the sixth is the Night Ninja's (card 20)
  R.append(rule('recompute',{'type':'called','name':'recompute'},[setv('might',fm('(1 + 0.1 * (lvl.9 + shop.might))')),setv('haste',fm('1 - 0.08 * lvl.10')),setv('wt3',fm('(lvl.3 >= 3) + (lvl.3 >= 5)')),setv('wt4',fm('(lvl.4 >= 3) + (lvl.4 >= 5)')),
    {'type':'resize','target':ID('aura'),'width':fm(RAD),'height':fm(RAD)},beh(ID('aura'),'attach','offsetX',f'28 - {RAD} / 2'),beh(ID('aura'),'attach','offsetY',f'28 - {RAD} / 2'),{'type':'hide','target':ID('aura')},hide('wheel'),hide('blade'),{'type':'setValue','target':TAG('blade'),'name':'form','op':'set','amount':{'variable':'wt4'}},beh(TAG('pivot'),'rotate','speed','150 + 32 * lvl.4'),hide('flames'),hide('fbadge')]+[{'type':'moveTo','target':ID(f'fb{k}'),'x':634,'y':fm('150 + 72 * (0' + ''.join(f' + (lvl.{FV(j)} >= 1)' for j in range(1,k)) + ')'),'space':'design'} for k in range(1,7)],group='Level up',
    sub=[{'id':f'rc-f{k}','condition':C(f'lvl.{FV(k)}','>=',1),'then':[{'type':'show','target':ID(f'fb{k}')}]} for k in range(1,7)]+[{'id':'rc-w','condition':C('lvl.13','>=',1),'then':[show('wheel')]},{'id':'rc-a','condition':C('lvl.3','>=',1),'also':[C('lvl.3','<=',5)],'then':[{'type':'show','target':ID('aura')}]}]+[{'id':f'rc-b{i}','condition':C('lvl.4','>=',max(1,i-1)),'also':[C('lvl.4','<=',5)],'then':[{'type':'show','target':ID(f'blade{i}')}]} for i in(1,2,3,4)]+[{'id':'rc-g','condition':C('level','>=',12),'then':[show('flames')]}]))
  R.append(rule('ring-turns',every(.12),[setv('tk',1,'add'),{'type':'setValue','target':ID('aura'),'name':'pic','op':'set','amount':fm('wt3 * 4 + tk % 4')}],C('lvl.3','>=',1),group='Weapons'))
  R.append(rule('book-open',{'type':'tapObject','target':TAG('bk-open')},[snd('s-click',60),hide(_m),show('book')],group='Book'))
  R.append(rule('book-close',{'type':'tapObject','target':TAG('bk-close')},[snd('s-click',60),hide('book'),show(_m)],group='Book'))
  for r in base['rules']:
    if r['id'].startswith('rule-'):
      q=copy.deepcopy(r)
      if n>1:
        for k,a in enumerate(q['then']):
          if a['type']=='restartScene': q['then'][k]={'type':'goToScene','scene':'play'}
      R.append(q)
  # a totem is counted after the weapons have hit, and before 'kill' takes it away
  for late in('totem-falls',):
    ix=[i for i,r_ in enumerate(R) if r_['id']==late]
    if ix: q_=R.pop(ix[0]);R.insert(next(i for i,r_ in enumerate(R) if r_['id']=='kill'),q_)
  for r_ in R:
    if r_['id']=='boss-acts-r':
      r_['sub']=copy.deepcopy(r_['sub'])
      for q in r_['sub']: q['id']+='-r'
  return [r for r in R if r['id']!='pool-note']
# ================= scenes
keep=[o for o in base['objects'] if not o['id'].startswith('decor')]
for o in keep:
  if o['id']=='aura': o['visual']=img(rings[0],frames=rings[1:],frameBy='pic');o['values']={'pic':0};o['stands']=False;o.pop('z',None);o.pop('opacity',None)
  if o['id']=='pivot': next(b for b in o['behaviors'] if b['type']=='attach').update(offsetX=18,offsetY=18)
  if o['id'].startswith('blade'):
    o['visual']=img(bl[0],frames=bl[1:],frameBy='form');o['values']={'form':0};o['z']=2;b=next(b for b in o['behaviors'] if b['type']=='attach');cx,cy=b['offsetX']+o['width']/2,b['offsetY']+o['height']/2;o.update(width=76,height=76);b.update(offsetX=cx-38,offsetY=cy-38)
gem=next(o for o in base['prefabs'] if o['id']=='gem');gem.update(width=30,height=30,stands=True);cr=Image.new('RGBA',(9,10));d=ImageDraw.Draw(cr)
d.polygon([(4,0),(8,4),(4,9),(0,4)],fill='#10243a');d.polygon([(4,1),(7,4),(4,8),(1,4)],fill='#2fa8ff');d.polygon([(4,1),(4,4),(1,4)],fill='#c9f3ff');d.line((4,4,6,4),fill='#7fd4ff');add('gem',cr,3);gem['visual']=img('gem')
def ninja(id):
  o=copy.deepcopy(next(q for q in base['prefabs'] if q['id']==id));o.update(width=56,height=56,stands=True);o.pop('shadow',None);o.pop('z',None);o['visual']=person(id,hero[id],9,1.6,32)
  o['behaviors'].insert(1,{'type':'body','gravity':False,'solidTag':'wall','bounce':0,'edges':'none','oneWay':False});return o
HR=[ninja('pl-c1'),ninja('pl-c2')]
for _c in('pl-c3','pl-c4'): _g=ninja('pl-c1');_g['id']=_c;_g['visual']=person(_c,hero[_c],9,1.6,32);HR.append(_g)
LANE=[obj(f'lane{q}{i}',0,0,10,10,{'kind':'rect','color':'#000000'},opacity=0,tags=['lane'],behaviors=[{'type':'attach','targetTag':'player','offsetX':23+sx,'offsetY':23+(i-4)*150}]) for q,sx in(('L',-312),('R',312)) for i in range(9)]
def glow(im,c=(120,235,255)):
  q=Image.new('RGBA',(im.width+6,im.height+6));a=im.getchannel('A').point(lambda v:255 if v else 0);f=Image.new('RGBA',im.size,c+(255,))
  for dx,dy in((1,3),(5,3),(3,1),(3,5),(2,2),(4,4),(2,4),(4,2)): q.paste(f,(dx,dy),a)
  q.alpha_composite(im,(3,3));return q
def shades(f,n): im=op(f);return [add(f'shade{n}{k}',glow(im.crop((64,k*32,96,k*32+32)).crop((6,8,26,28)),((120,235,255),(255,150,50),(140,255,120),(190,140,255))[n-1])) for k in range(3)]
GL=('#7ff0ff','#ff8a3a','#8dff7a','#b98cff')
SHADE=[obj(f'shade{n}',0,0,90,90,anim(shades(f'Actor/CharacterAnimated/{c}/Separate/Roll.png',n),18,grow=1.5),tags=['shade'],z=7,behaviors=[{'type':'afterimage','every':.02,'fade':.35,'count':12,'color':GL[n-1],'alpha':.8,'when':'moving','speed':100},{'type':'streak','seconds':.3,'width':46,'color':GL[n-1],'when':'moving'},{'type':'lifetime','seconds':3}]) for n,c in((1,'NinjaBlue'),(2,'NinjaRed2'),(3,'NinjaGreen'),(4,'NinjaDark'))]
VIEW=[obj('banchor',0,0,10,10,{'kind':'rect','color':'#000000'},opacity=0),obj('view',0,0,690,1380,{'kind':'rect','color':'#000000'},opacity=0,tags=['view'],behaviors=[{'type':'attach','targetTag':'player','offsetX':28-345,'offsetY':28-690}]),obj('anchor',0,0,10,10,{'kind':'rect','color':'#000000'},opacity=0),obj('dark',0,0,1500,2600,{'kind':'rect','color':'#0a1030'},opacity=.5,tags=['dark'],visible=False,z=1,behaviors=[{'type':'attach','targetTag':'player','offsetX':28-750,'offsetY':28-1300}])]
TH=[obj(o['id'].replace('pl-','through-'),0,0,56,56,copy.deepcopy(o['visual']),opacity=.4,z=1,tags=['through'],behaviors=[{'type':'attach','targetTag':'player','offsetX':0,'offsetY':0}]) for o in HR]
# ---------- the Night Ninja's things: mines that lie where he stood, his own blasts (purple, so they never look like the
# bombers' orange ones that hurt you), and the smoke clones of his special. Every tag here is his own: nothing shared treats them specially.
VIO=(190,140,255)
def nightcol(im,ramp=((236,214,255),(176,120,246),(104,58,180),(46,24,84))):
  # a picture of the pack in night colours, by how light each pixel is
  q=im.copy();px=q.load()
  for y in range(q.height):
    for x in range(q.width):
      a,b,c,t=px[x,y]
      if t: v=(a+b+c)//3;px[x,y]=ramp[0 if v>200 else 1 if v>140 else 2 if v>90 else 3]+(t,)
  return q
nitem=lambda f,c=VIO:glow(op(f),c)
NX=[add(f'f-nboom{k}',nightcol(c)) for k,c in enumerate(cut(op(FX+'Elemental/Explosion/SpriteSheet.png'),9)[2:])]
def twinlook():
  im=op(hero['pl-c4']);o={}
  for c,way in enumerate(('down','up','left','right')): o[way]=[add(f'tw-{way}{r}',glow(im.crop((c*32,r*32,c*32+32,r*32+32)).crop((6,8,26,28)),VIO)) for r in range(4)]
  return img(o['down'][0],faces=o,fps=12,grow=1.6)
TWIN=obj('twin',0,0,66,66,twinlook(),tags=['twin'],opacity=.9,z=6,behaviors=[{'type':'chase','targetTag':'enemy','speed':520,'spread':70},{'type':'afterimage','every':.05,'fade':.3,'count':4,'color':'#b98cff','alpha':.55,'when':'moving','speed':80},{'type':'lifetime','seconds':5.5}])
TWINB=copy.deepcopy(TWIN);TWINB.update(id='twinb',name='twinb');TWINB['behaviors'][0]['targetTag']='boss'
NIGHTP=[obj('caltrop',0,0,46,46,img(add('caltrop',nitem('Items/Projectile/Caltrop.png'))),tags=['caltrop'],z=0,behaviors=[{'type':'lifetime','seconds':5.5}]),
  obj('dyn',0,0,50,50,img(add('dyn',nitem('Items/Projectile/Dynamite.png',(255,214,90)))),tags=['dyn'],z=0,behaviors=[{'type':'pulse','amount':.18,'seconds':.14},{'type':'lifetime','seconds':1.5}]),
  obj('crate',0,0,66,66,img(add('crate',nitem('Items/Projectile/CrateDynamite.png',(255,214,90)))),tags=['crate'],z=0,behaviors=[{'type':'pulse','amount':.14,'seconds':.16},{'type':'lifetime','seconds':3}]),
  obj('cmine',0,0,88,88,img('up-31'),tags=['cmine'],z=0,behaviors=[{'type':'pulse','amount':.14,'seconds':.16},{'type':'rotate','speed':120},{'type':'lifetime','seconds':3}]),
  once('mboom',NX,220,220,20,['mboom'],z=0),once('mboom2',NX,330,330,16,['mboom2'],z=0),once('mboom3',NX,340,340,16,['mboom3'],z=0),
  once('kburst',[add(f'f-kb{k}',c) for k,c in enumerate(cut(op(FX+'Projectile/Kunai/SpriteSheet.png'),11))],300,300,18),
  shot('w-clus',[glow(rot(op(PR+'Kunai.png')),VIO)],26,64,.8,['w-clus']),
  TWIN,TWINB,once('twinpuff',[add(f'f-tp{k}',nightcol(c)) for k,c in enumerate(cut(op(FX+'Smoke/Smoke/SpriteSheet.png'),6))],230,230,14),
  once('twinring',[add(f'f-twr{k}',nightcol(c,((226,196,255),(176,120,246),(120,70,200),(70,36,130)))) for k,c in enumerate(cut(op(FX+'Magic/Circle/SpriteSheetWhite.png'),4))],420,420,14),
  once('h-twin',[add(f'f-htw{k}',nightcol(c)) for k,c in enumerate(cut(op(FX+'Attack/CutDouble/SpriteSheet.png'),5))],110,110,22)]
fl=frames('flame',FX+'Magic/Aura/SpriteSheet.png',5);FLM=obj('flames',0,0,128,122,anim(fl,12),tags=['flames'],visible=False,opacity=.75,z=0,behaviors=[{'type':'attach','targetTag':'player','offsetX':-36,'offsetY':-52}])
fg=op('FX/Environment/Fog.png');fg=fg.resize((fg.width,fg.height));q=fg.load()
for y in range(fg.height):
  for x in range(fg.width): q[x,y]=(20,40,50,255) if q[x,y][3]>0 else (0,0,0,0)
add('cloud',fg)
scenes=[];MAP={}
for n,s in STG.items():
  G,t,dirt=make_map(n,**s['land']);MAP[n]=(G,t);b,nw,nc,na,spd=boss(n)
  clouds=[obj(f'cloud{i}{j}',i*1500-300,j*900-200,1400,770,img('cloud'),opacity=.09,parallax=1.25,z=2,name='Cloud shadow') for i in range(3) for j in range(5)]
  K=copy.deepcopy(keep);hud0=next(i for i,o in enumerate(K) if o.get('fixed'));face=obj('boss-face',92,128,82,82,img(add(f'face{n}',op(BD+('GiantFrog2','GiantBlueSamurai','DragonBlue','TenguRed')[n-1]+'/Faceset.png'))),fixed=True,tags=['bossui'],visible=False)
  next(o for o in K if o['id']=='bosstext')['visual']['text']=s['boss'][0]
  lv=next(i for i,o in enumerate(K) if o.get('screen')=='levelup')
  sce=scenery(n,G,t);au_=[o for o in K if o['id']=='aura'];K=[o for o in K if o['id']!='aura'];lv-=1
  if n==4:
    for x,y in JSPOTS+[OASIS]: assert (x//U,y//U) in dirt and (x//U,(y+40)//U) in dirt,('not on a road',x,y)
  objs=sce[:16]+(copy.deepcopy(SHRINE[:1]) if n==2 else [])+(oasisbits() if n==4 else [])+au_+[copy.deepcopy(WHEEL)]+sce[16:]+(copy.deepcopy(SHRINE[1:]) if n==2 else [])+clouds+copy.deepcopy(LANE+VIEW)+[copy.deepcopy(FLM)]+([copy.deepcopy(CARRY)] if n==4 else [])+K[:lv]+copy.deepcopy(DASH)+copy.deepcopy(HUD+BADGES)+goalbits(n)+[face]+K[lv:]+copy.deepcopy(FU+BOOK)+copy.deepcopy(RESULT)
  sid='play' if n==1 else f'play{n}'
  scenes.append({**{k:v for k,v in base.items() if k not in('objects','prefabs','rules','id','name','background','music')},'id':sid,'name':f'Stage {n}','background':s['bg'],'music':s['music'],'weather':s['weather'],**({'look':s['look']} if 'look' in s else {}),'vignette':False,'objects':objs,'prefabs':copy.deepcopy(HR+TH+s['foes']+([mini] if n==3 else [])+[b,gem,food,MARK,*SHADE,runner(n,1),runner(n,-1),rage_fx(n)]+([CLONE] if n==2 else [])+([RAID] if n==2 else [])+(D4 if n==4 else [])+E+SH+NIGHTP),'rules':rules(n,s,nw,nc,na,spd)})
for s_ in scenes:
  if s_['id']=='play4':
    made=set()
    def refs(x):
      if isinstance(x,dict):
        for k_,v_ in x.items():
          if k_=='prefab': made.add(v_)
          elif k_=='prefabs' and isinstance(v_,list): made.update(v_)
          else: refs(v_)
      elif isinstance(x,list):
        for q in x: refs(q)
    refs([s_['rules'],s_['objects'],s_['prefabs']])
    s_['prefabs']=[q for q in s_['prefabs'] if q['id'] in made]
ix=p['scenes'].index(base);p['scenes'][ix:ix+1]=scenes
for s in scenes:
  for o in s['objects']:
    if o.get('fixed') and (o.get('screen') or o['id'].startswith('obj-') or o['id'].startswith('giveup')) and o['id']!='obj-1vjflo' and o['height']<1200: o['anchor']='center'
exec(open(os.path.join(HERE,'menus.py')).read())
used=json.dumps([p['scenes'],p['lists']])
for a in [a for a in A if f'"{a}"' not in used]: del A[a]
# the design plan (meta.design: read by `game.mjs design`, never by the game)
DESIGN={"genre": "arena", "action": "steer a ninja with one thumb; weapons fire by themselves", "objective": "survive four lands and beat each boss; in the last one, bring three waters to the dry oasis", "loop": ["move through the crowd", "collect gems", "pick an upgrade", "do the stage goal", "read and dodge the boss"], "decisions": [{"choice": "which upgrade or fusion to take", "consequence": "a different weapon set and playstyle for the rest of the run"}, {"choice": "carry the water now or clear the gold racoons first", "consequence": "carrying is 15% slower and a thief knocks the water away; each water makes the tengu 12% weaker"}, {"choice": "spend the special on the crowd or save it for the boss", "consequence": "a full meter at the boss fight takes a large part of its life"}], "riskReward": "the stage goals pull you away from safe ground for a weaker boss and healing (shrine ring, full oasis)", "progression": "four lands, each with new foes, a new goal and a boss with its own warned attack; bosses get angry at half life", "difficulty": "waves grow each stage; stage 4 allows more foes at once", "variety": ["survive", "guard the shrine", "break the totems", "carry water to the oasis"], "lose": "health reaches 0; retry the same stage with the weapons you had", "onboarding": "a banner names the goal at the start of each stage and the first time each new danger appears", "identity": "Ninja Adventure pixel art (CC0), Press Start 2P text"}
p['meta'].update(name='Village Survivors',background='#3c5a2a');p['meta']['design']=DESIGN;p['app']['appId']='com.example.villagesurvivors'
json.dump(p,open(OUT,'w'),ensure_ascii=False)
im=sum(len(a['src']) for a in A.values() if a['type']=='image')*3//4096;au=sum(len(a['src']) for a in A.values() if a['type']=='sound')*3//4096
print('objects',[len(s['objects']) for s in scenes],'assets',len(A),'pictures',im,'KB sounds',au,'KB, files used',len(USED))
