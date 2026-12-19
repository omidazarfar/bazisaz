import json,base64,io,random,re,math,os,subprocess,copy
from PIL import Image,ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(os.path.join(HERE,'..','..','..','..'))+'/'
PK=os.environ.get('PK',os.path.join(HERE,'..','art')+'/');USED=set()
def op(f):
  USED.add(f);return Image.open(PK+f).convert('RGBA')
A={}
def add(i,im,up=1):
  if up>1: im=im.resize((im.width*up,im.height*up),0)
  b=io.BytesIO();c=im.getcolors(250)
  im.save(b,'PNG',optimize=True);A[i]={'type':'image','src':'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode(),'pixel':16};return i
def sound(i,f,rate='40k',ar=24000,ss=None):
  USED.add(f);r=subprocess.run(['ffmpeg','-v','error','-i',PK+f,'-ac','1','-ar',str(ar),'-b:a',rate,'-f','mp3','-'],capture_output=True);assert r.stdout,r.stderr
  A[i]={'type':'sound','name':i,'src':'data:audio/mpeg;base64,'+base64.b64encode(r.stdout).decode()};return i
U=50
def obj(id,x,y,w,h,vis,**k): return {'id':id,'name':k.pop('name',id),'x':x,'y':y,'width':w,'height':h,'visual':vis,'tags':k.pop('tags',[]),'visible':k.pop('visible',True),'behaviors':k.pop('behaviors',[]),**k}
img=lambda a,**k:{'kind':'image','asset':a,**k}
sl=lambda a,k=25:img(a,slice={'left':k,'top':k,'right':k,'bottom':k})
def cut(im,n,h=None): w=im.width//n;return [im.crop((k*w,0,(k+1)*w,h or im.height)) for k in range(n)]
def frames(i,f,n,up=1): return [add(f'{i}{k}',c,up) for k,c in enumerate(cut(op(f),n))]
def anim(fr,fps,**k): return img(fr[0],frames=fr[1:]+[fr[0]],fps=fps,**k)
def once(id,fr,w,h,fps,tags=(),**k): return obj(id,0,0,w,h,img(fr[0],frames=fr[1:],fps=fps,once=True),tags=list(tags),behaviors=[{'type':'lifetime','seconds':max(.1,round(len(fr)/fps,2))}]+k.pop('more',[]),z=k.pop('z',3),**k)
# ---------- floors: 6 lands in one sheet, 11x7 tiles each, all joined by the same rules
F=op('Backgrounds/Tilesets/TilesetFloor.png')
J=json.load(open(ROOT+'examples/village-survivors/art/path-joins.json'))['tiles']
bits={tuple(c=='1' for c in k):[tuple(q) for q in v] for k,v in J.items()}
D8=[(0,-1),(1,-1),(1,0),(1,1),(0,1),(-1,1),(-1,0),(-1,-1)]
LAND={'sand':(0,-7),'pink':(11,-7),'lime':(0,0),'green':(11,0),'snow':(0,7),'burnt':(11,7)}
def paint(W,H,dirt,rnd,land,tuft=.3):
  ox,oy=LAND[land];f=lambda x,y:F.crop(((x+ox)*16,(y+oy)*16,(x+ox)*16+16,(y+oy)*16+16))
  G=Image.new('RGBA',(W*16,H*16));plain=Image.new('RGBA',(16,16),F.getpixel(((2+ox)*16+4,(12+oy)*16+2)));tufts=[f(x,12) for x in range(5)]
  for y in range(H):
    for x in range(W):
      if (x,y) in dirt:
        b=[(x+a,y+c) in dirt or not(0<=x+a<W and 0<=y+c<H) for a,c in D8]
        for i in(1,3,5,7): b[i]=b[i] and b[i-1] and b[(i+1)%8]
        q=bits.get(tuple(b)) or bits[tuple([True]*8)];k=rnd.choice(q) if len(q)==1 or rnd.random()<.12 else q[0];G.paste(f(*k),(x*16,y*16))
      else: G.paste(rnd.choice(tufts) if rnd.random()<tuft else plain,(x*16,y*16))
  return G
def fat(d):
  o=set(d)
  for x,y in d: o|={(x+1,y),(x,y+1),(x+1,y+1)}
  return o
TS={'H':op('Backgrounds/Tilesets/TilesetHouse.png'),'N':op('Backgrounds/Tilesets/TilesetNature.png'),'V':op('Backgrounds/Tilesets/TilesetVillageAbandoned.png'),'D':op('Backgrounds/Tilesets/TilesetDesert.png')}
def st(s,x,y,w,h): return TS[s].crop((int(x*16),int(y*16),int((x+w)*16),int((y+h)*16)))
STAMP={ # sheet, x, y, w, h, how much of its foot is solid (0: walk through)
 'roof':('H',0,0,4,3,.45),'cream':('H',4,0,4,3,.45),'red':('H',12,0,4,3,.45),'shop':('H',16,0,3,3,.45),'inn':('H',19,0,4,3,.45),'oven':('H',23,0,3,3,.45),'bright':('H',26,0,3,3,.45),
 'torii':('H',0,5,3,2,0),'watch':('H',16,6,3,5,.3),'thatch':('H',25,7,4,7,.3),'lodge':('H',25,14,4,5,.4),'round':('H',29,4,3,4,.45),'market':('H',16,16,3,2,.4),'stall':('H',19,16,3,2,.4),'barrels':('H',16,15,3,1,.6),
 'sack':('H',16,11,2,2,.5),'igloo':('H',0,11,3,3,.45),'igloo2':('H',3,11,3,3,.45),'igloo3':('H',6,11,3,3,.45),'hut':('H',19,19,3,3,.45),
 'bear':('H',1,15,2,3,.45),'monk':('H',3,15,2,2,.5),'frogst':('H',3,17,2,2,.5),'ninjast':('H',5,17,2,2,.5),
 'gbear':('H',1,19,2,3,.45),'gmonk':('H',3,19,2,2,.5),'gfrog':('H',3,21,2,2,.5),'gninja':('H',5,21,2,2,.5),'gpillar':('H',0,19,1,3,.35),'arch':('H',29,20,3,3,0),
 'flag1':('H',23,20,1,2,0),'flag2':('H',25,20,1,2,0),'flag3':('H',28,20,1,2,0),'flag4':('H',27,20,1,2,0),'tent':('H',0,7,3,3,.4),
 'pine2':('N',2,0,2,2,0),'green2':('N',0,0,2,2,0),'pink2':('N',14,0,2,2,0),'dead2':('N',4,0,2,2,0),'bonsai':('N',6,0,2,2,0),'snowp2':('N',8,0,2,2,0),'white2':('N',12,0,2,2,0),'ice2':('N',10,0,2,2,0),
 'pine4':('N',0,2,4,3,0),'green4':('N',4,2,4,3,0),'white4':('N',8,2,4,3,0),'pink4':('N',12,2,4,3,0),'dead4':('N',0,5,4,3,0),'snowp4':('N',4,5,4,3,0),'ice4':('N',8,5,4,3,0),
 'rocks':('N',12,5,4,3,.4),'grocks':('N',16,5,4,3,.4),'big-pink':('N',0,18,3,3,0),'big-green':('N',3,18,3,3,0),'big-white':('N',6,18,3,3,0),'big-gold':('N',9,18,3,3,0),
 'stump':('N',2,8,2,2,.5),'dstump':('N',0,8,2,2,.5),'teal':('N',0,12,2,2,.5),'tealsnow':('N',2,12,2,2,.5),'gboulder':('N',15,14,2,2,.5),'gboulder2':('N',17,14,4,3,.4),'gboulder3':('N',21,14,2,3,.4),'cryst1':('N',7,14,2,2,.5),'cryst2':('N',7,16,2,2,.5),'cryst3':('N',9,16,2,2,.5),
 'bamboo':('N',11,8,1,3,0),'log':('N',12,14,1,2,0),'c1':('N',0,14,1,1,0),'c2':('N',1,14,1,1,0),'c3':('N',2,14,1,1,0),
 'oldhouse':('V',12,6,4,5,.42),'oldround':('V',16,5,4,5,.42),'grave':('V',4,0,4,3,.4)}
# stage 4, the desert (TilesetDesert): domed houses, palms, lion statues, market stalls
STAMP.update({'dome':('D',0,0,3,3,.45),'dtower':('D',3,0,3,5,.3),'dhouse':('D',6,0,4,3,.45),'dlong':('D',10,0,6,4,.45),'dhouse2':('D',16,0,4,4,.45),'dwell':('D',0,3,2,2,.5),'lamp':('D',2,3,1,2,0),
 'dmanor':('D',6,3,4,4,.45),'palms':('D',10,4,4,3,0),'palms2':('D',10,7,4,3,0),'palm':('D',10,10,2,2,0),'palmb':('D',12,10,2,2,0),'fort':('D',14,4,3,6,.3),'dwall':('D',17,4,3,3,.4),
 'lionf':('D',0,6,2,3,.45),'lions':('D',0,9,2,3,.45),'awnb':('D',6,7,2,2,.4),'basin':('D',8,7,2,2,.5),'awng':('D',6,9,2,2,.4),'stallr':('D',2,10,2,2,.4),'stally':('D',4,10,2,2,.4),
 'potr':('D',6,11,1,1,.5),'potg':('D',7,11,1,1,.5),'vines':('D',8,10,2,2,0),'sap':('D',14,10,1,1,0)})
DECO={'bush':[('N',x,10) for x in(0,1,3,4,5,8)],'flower':[('N',0,11),('N',1,11),('N',3,11),('N',6,11),('N',2,11)],'fern':[('N',4,11),('N',5,11)],'snowbit':[('N',5,12),('N',10,12),('N',10,13),('N',4,12),('N',8,13),('N',9,13)],'grock':[('N',17,17),('N',18,17),('N',19,17),('N',6,14)],'crystal':[('N',0,14),('N',3,14),('N',2,14)],'pebble':[('N',15,18),('N',16,18),('N',17,18),('N',11,12)],'ice':[('N',1,14),('N',2,14)],
 'bones':[('D',16,11),('D',17,11),('D',18,11),('D',19,11)],'dry':[('D',8,9),('D',9,9),('D',14,10),('D',14,11)]}
def make_map(n,land,seed,marks,trees,deco,tuft=.3,W=80,H=80,paths=True,keep=()):
  rnd=random.Random(seed);C=40;dirt=set()
  for y in range(H):
    for x in range(W):
      if ((x-C)/7.4)**2+((y-C)/5.4)**2<1+.2*math.sin(math.atan2(y-C,x-C)*3+seed): dirt.add((x,y))
  def road(x,y,dx,dy,k):
    for i in range(k):
      if rnd.random()<.3: (y,x)=(y+rnd.choice((-1,1)),x) if dx else (y,x+rnd.choice((-1,1)))
      for a in range(2): dirt.add((x+(0 if dx else a),y+(a if dx else 0)))
      x+=dx;y+=dy;dirt.add((x,y))
    return x,y
  ends=[road(C,C-4,0,-1,27),road(C-1,C+4,0,1,28),road(C-6,C,-1,0,24),road(C+6,C,1,0,25)]
  for ex,ey in ends:
    for y in range(ey-3,ey+4):
      for x in range(ex-4,ex+5):
        if ((x-ex)/4)**2+((y-ey)/2.7)**2<1: dirt.add((x,y))
  bx,by=road(40,24,1,0,15);road(bx,by,0,-1,6);road(28,40,0,1,13);road(39,56,1,0,14)
  dirt={(x,y) for x,y in fat(dirt) if 3<x<W-4 and 3<y<H-4};G=paint(W,H,dirt,rnd,land,tuft)
  things=[];busy=set();near=lambda x,y,w,h,m=0:{(a,b) for a in range(int(x)-m,int(x+w)+m+1) for b in range(int(y)-m,int(y+h)+m+1)}
  def put(k,x,y,m=1): s=STAMP[k];things.append((k,x,y,s[3],s[4]));busy.update(near(x,y,s[3]-1,s[4]-1,m))
  for x,y,w,h in keep: busy.update(near(x,y,w,h))  # room left free for a goal (the oasis of stage 4)
  for k,x,y in marks: put(k,x,y)
  small=deco.get('props',[])
  for _ in range(deco.get('n',60)):
    x,y=rnd.randrange(6,74),rnd.randrange(6,74);k=rnd.choice(small)
    if not(near(x,y,*STAMP[k][3:5],m=1)&busy) and (x,y) not in dirt and (abs(x-39)>4 or abs(y-39)>4): put(k,x,y)
  spots=[];noise=[(rnd.uniform(6,74),rnd.uniform(6,74),rnd.uniform(5,9)) for _ in range(13)];names,wts=zip(*trees)
  for y10 in range(158):
    for x10 in range(156):
      if rnd.random()>.5: continue
      x,y=x10/2,y10/2;edge=min(x,y,76-x,77-y);dense=1 if edge<4.5 else .75 if any(math.hypot(x-a,(y-b)*1.1)<r for a,b,r in noise) else .08
      if rnd.random()>dense: continue
      k=rnd.choices(names,wts)[0];w,h=STAMP[k][3:5];gap=2.1 if dense>.5 else 4.5
      if near(x,y+h-1.5,w-1,1.5,m=1)&busy or any(c in dirt for c in near(x,y+1,w-1,h-1)): continue
      if any(abs(x+w/2-a)<gap*1.25 and abs(y+h-b)<gap*.8 for a,b in spots): continue
      if abs(x-39)<5 and abs(y-38)<4: continue
      spots.append((x+w/2,y+h));things.append((k,x,y,w,h))
  for kind,cnt in deco['floor']:
    for _ in range(cnt):
      s,a,b=rnd.choice(DECO[kind]);x,y=rnd.randrange(3,W-3),rnd.randrange(3,H-3)
      if not(near(x,y,1,1)&dirt) and (x,y) not in busy: G.alpha_composite(st(s,a,b,1,1),(x*16+rnd.randrange(0,6),y*16+rnd.randrange(0,6)))
  things.sort(key=lambda a:a[2]+a[4]);return G,things,dirt
def scenery(n,G,things):
  for i in range(4):
    for j in range(4): add(f'g{n}-{i}{j}',G.crop((i*320,j*320,i*320+320,j*320+320)))
  o=[obj(f'ground{i}{j}',i*1000,j*1000,1000,1000,img(f'g{n}-{i}{j}'),name='Ground') for j in range(4) for i in range(4)]
  walls=[]
  for i,(k,x,y,w,h) in enumerate(things):
    if 'v-'+k not in A: add('v-'+k,st(*STAMP[k][:5]))
    o.append(obj(f'th{i}',round(x*U,1),round(y*U,1),w*U,h*U,img('v-'+k),name=k,stands=True));q=STAMP[k][5]
    if q: walls.append(obj(f'wall{len(walls)}',round((x+w*.1)*U,1),round((y+h-h*q)*U,1),round(w*.8*U,1),round(h*q*U*.8,1),{'kind':'rect','color':'#000000'},name='Wall',tags=['wall'],opacity=0))
  return o+walls
def composite(G,things):
  M=G.copy()
  for k,x,y,w,h in sorted(things,key=lambda a:a[2]+a[4]):
    im=st(*STAMP[k][:5]);B=Image.new('RGBA',M.size);B.paste(im,(int(x*16),int(y*16)));M.alpha_composite(B)
  return M
# ---------- people
def sheet(i,f,cell=16,rows=4,foot=True):
  im=op(f);o={};n=cell+2
  def one(c,r):
    b=Image.new('RGBA',(n,n));q=im.crop((c*cell,r*cell,c*cell+cell,r*cell+cell))
    if cell==32: q=q.crop((6,8,26,28));b=Image.new('RGBA',(22,22));ImageDraw.Draw(b).ellipse((4,15,17,20),fill=(20,30,30,110));b.alpha_composite(q,(1,0));return b
    ImageDraw.Draw(b).ellipse((3,13,14,17),fill=(20,30,30,105));b.alpha_composite(q,(1,0));return b
  for c,way in enumerate(('down','up','left','right')): o[way]=[add(f'{i}-{way}{r}',one(c,r)) for r in range(rows)]
  return o
def person(i,f,fps=8,g=1.0,cell=16): s=sheet(i,f,cell);return img(s['down'][0],faces=s,fps=fps,**({'grow':g} if g!=1 else {}))
