from lib import *
import tempfile
S1=dict(land='green',seed=5,tuft=.22,marks=[('watch',50,33.4),('roof',32.4,32),('red',44.4,31.4),('shop',36.6,30.6),('torii',38.6,44),('monk',46.8,43),('bear',34.4,43),('barrels',40.4,32.6),('market',47.8,37.2),('flag1',43,34.6),('flag2',36.8,34.4),('bright',29.6,42.8),
  ('lodge',34,15),('torii',38.4,22),('oven',43.6,14),('flag3',37.4,11),('ninjast',44,20),('thatch',52,10.6),('cream',57,18),('market',47,17.6),
  ('round',12,34.4),('inn',18,34.4),('barrels',23,37),('frogst',17,43),('stall',21,44),('tent',12,43),('flag4',24,42.6),
  ('roof',62,34),('thatch',67.4,31.4),('torii',60,42),('sack',65,43.4),('bear',70,42.4),('shop',56.2,31),('flag2',61,37.2),
  ('red',32,60.4),('frogst',43,62),('lodge',45,66),('monk',34.6,66),('oven',52.8,51.2),('cream',25,53.4),('flag1',31,66),('market',43,57.4)],
  trees=[('pine4',.22),('green4',.3),('pink4',.17),('big-pink',.08),('big-green',.1),('pine2',.05),('pink2',.04),('bonsai',.04)],
  deco=dict(props=['stump','bamboo','log','bonsai','boul' if 0 else 'stump'],n=55,floor=[('bush',150),('flower',190),('fern',90),('pebble',50)]))
S2=dict(land='snow',seed=11,tuft=.3,marks=[('igloo',32.8,32),('igloo3',44.6,31.6),('tealsnow',36.8,31),('cryst2',48.6,37.4),('gmonk',46.8,43),('gbear',34.4,43),('igloo2',50,33),('flag4',43.4,34),('lodge',29,42.6),('cryst2',41.6,32.4),
  ('igloo',34,17),('gninja',43.6,15),('igloo3',52,11.4),('flag4',37.4,12),('gfrog',44,20),('lodge',57,17),('tealsnow',47,18),
  ('lodge',12,33.8),('igloo',18,35),('cryst2',17,43),('flag1',24,42.6),('teal',22,36.6),
  ('igloo3',62,34.4),('igloo',67.4,34),('gmonk',60,42.4),('cryst2',65,43.4),('gbear',70,42.4),
  ('igloo',32,60),('gfrog',43,62),('lodge',45,66),('cryst2',34.6,66),('igloo2',52.8,51.2),('igloo3',25,53.4),('flag4',31,66)],
  trees=[('snowp4',.26),('ice4',.3),('white4',.14),('big-white',.12),('snowp2',.06),('ice2',.06),('white2',.04)],
  deco=dict(props=['teal','tealsnow','cryst2','tealsnow','log'],n=60,floor=[('snowbit',230),('ice',60),('pebble',40)]))
S3=dict(land='burnt',seed=23,tuft=.3,marks=[('grave',32.4,32),('oldround',44.6,29.6),('gbear',36.8,30.8),('cryst3',48.6,37.4),('gninja',46.8,43),('gpillar',35,42.8),('gboulder2',50,33),('flag3',43.2,33.8),('grocks',29,42.6),('gpillar',41.4,31.6),
  ('arch',38.4,20.6),('grave',34,15.6),('gboulder3',44,14),('gninja',44,20),('oldhouse',52,10.6),('flag3',37.4,11),('grocks',57,17.6),('cryst1',47,17.6),
  ('oldhouse',12,32.6),('gbear',18,34),('cryst1',17,43),('flag3',24,42.6),('gboulder',22,36.6),
  ('arch',61,42),('grave',62,34.4),('oldround',67.4,32.4),('gfrog',65,43.4),('gpillar',71,42.4),
  ('gboulder2',32,60),('gfrog',43,62),('oldhouse',45,65.6),('cryst3',34.6,66),('grave',52.4,51),('gboulder3',26,53),('flag3',31,66)],
  trees=[('dead4',.5),('dead2',.2),('grocks',.14),('big-gold',.16)],
  deco=dict(props=['gboulder','dstump','cryst1','cryst3','gpillar','dstump'],n=64,floor=[('grock',150),('crystal',60),('pebble',120)]))
# stage 4: the sun desert. The middle (tiles 36-44 x 31-38) stays free for the dry oasis
S4=dict(land='sand',seed=31,tuft=.18,keep=[(36,29,8,10)],marks=[('dome',30.6,31.2),('dhouse',45.4,30.2),('palm',35.2,32.4),('palmb',43.8,32.6),('palm',34.6,36.6),('palmb',44.2,36.8),('lionf',32.4,43.2),('lions',45.8,43.2),('stallr',35.8,44.8),('stally',42.4,44.8),('potr',35.2,39.8),('potg',44.6,39.6),('dtower',49.4,32.8),('awnb',28.6,38.6),
  ('dwall',36.2,21),('dwall',41.8,21),('dlong',29.4,13.6),('dome',44,14.2),('palms',47,19.4),('lionf',37.2,10.8),('dhouse2',52,10.4),('stally',57,17.8),('palm',33.8,19.6),
  ('dmanor',12,32.6),('lions',18,34),('palm',17,43.4),('potr',24,42.6),('dwell',22,36.6),('palmb',13.4,42.4),
  ('fort',61.6,30.6),('dhouse',65,35.2),('dome',68.4,31.2),('lionf',63.4,43.6),('palms2',67.6,42.2),('awng',71.4,38.4),
  ('dlong',30,58.4),('lions',43,62),('dtower',46.2,63.2),('palms2',34,65.6),('dhouse2',52.4,50.4),('dome',25,52.6),('stallr',31,66.4),('dwell',37.4,62.6)],
  trees=[('palm',.28),('palmb',.26),('palms',.14),('palms2',.12),('rocks',.12),('dead2',.08)],
  deco=dict(props=['potr','potg','lamp','sap','vines','dstump','potr'],n=58,floor=[('dry',150),('bones',45),('pebble',90)]))
if __name__=='__main__':
  for n,s in((1,S1),(2,S2),(3,S3),(4,S4)):
    G,t,d=make_map(n,**s);composite(G,t).convert('RGB').save(os.path.join(tempfile.gettempdir(),f'map{n}.png'));print(n,len(t))
  from PIL import Image
  W=Image.new('RGB',(2560,900))
  for i in(1,2,3,4): W.paste(Image.open(os.path.join(tempfile.gettempdir(),f'map{i}.png')).crop((330,290,330+630,290+890)),((i-1)*640,0))
  W.save(os.path.join(tempfile.gettempdir(),'maps.png'))
