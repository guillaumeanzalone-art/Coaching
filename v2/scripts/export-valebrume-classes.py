# Source sprite() and rows from the uploaded valebrume_classes_pack.zip (dessiner.py).
# Re-export the 64 supplied portraits; additionally verify original RGBA pixels.
from PIL import Image,ImageDraw
from pathlib import Path
import hashlib,json,sys
out=Path(sys.argv[1] if len(sys.argv)>1 else 'public/valebrume/classes')
rows=[('Guerrier','sword','#a75d49',[('Chevalier','sword','#8e6861','Chevalier royal'),('Croisé','shield','#68768d','Paladin')]),('Mage','staff','#82679c',[('Sorcier','staff','#965e82','Archimage'),('Sage','book','#838858','Professeur')]),('Marchand','cart','#a98248',[('Forgeron','hammer','#846c53','Maître forgeron'),('Alchimiste','potion','#608272','Créateur')]),('Voleur','knife','#6d708d',[('Assassin','knife','#6f526c','Lame fantôme'),('Roublard','knife','#64765d','Ombre')]),('Archer','bow','#858451',[('Chasseur','bow','#947052','Tireur d’élite'),('Ménestrel','lute','#996377','Virtuose')]),('Acolyte','cross','#a38162',[('Prêtre','cross','#8d6271','Grand prêtre'),('Moine','fist','#a77050','Champion')])]
def shade(h,k):
 rgb=tuple(int(h[i:i+2],16) for i in (1,3,5));return tuple(min(255,round(v*k)) for v in rgb)
def sprite(role,col,r,a):
 im=Image.new('RGBA',(48,64));d=ImageDraw.Draw(im);ink='#302331';gold='#edbd79';steel='#bfc6c1';pale='#f3bd94' if not a else '#dfa580';hair='#774539' if not a else '#464265';lo=shade(col,.62);hi=shade(col,1.24)
 def p(c,*pts):d.polygon(pts,fill=c,outline=ink)
 def l(c,*pts,w=1):d.line(pts,fill=c,width=w)
 def dot(c,x,y):d.point((x,y),fill=c)
 robe=role in ('staff','cross','book'); heavy=role in ('sword','shield','hammer'); lean=role in ('knife','bow','fist')
 if robe or r>=2:
  p(lo,(24,26),(33,27),(34,39),(38,53+r),(30,57),(25,52),(22,54),(21,41));l(col,(33,34),(35,51),(32,54));l(gold,(34,53),(37,53))
 p('#59434a',(25,41),(32,40),(34,45),(32,52),(36,55),(37,58),(28,58),(27,54),(27,49))
 p('#704b42',(19,41),(26,42),(26,46),(23,52),(24,55),(23,58),(15,58),(15,55),(18,52),(18,46));l('#b07e63',(19,52),(19,54),(16,56));l('#957364',(29,53),(30,55),(35,56))
 skirt=51 if robe else 45 if heavy else 43
 p(col,(19,25),(27,24),(33,28),(32,35),(31,39),(34,skirt-2),(28,skirt),(24,skirt-3),(19,skirt),(16,skirt-2),(18,37),(16,31));l(hi,(19,30),(23,28),(28,29));l(lo,(30,31),(29,37),(31,skirt-3));l(gold if r>0 else '#956950',(18,37),(23,38),(31,37),w=2);dot('#fff0ad',24,37)
 if robe:
  l(gold,(21,30),(23,33),(22,46));l(hi,(26,40),(26,46),(29,49));l(lo,(18,48),(21,48));
 if heavy:
  p(steel if r else hi,(20,28),(27,26),(31,29),(29,33),(26,35),(21,34));l(lo,(21,33),(26,34),(29,32));l('#f0e5ca',(22,29),(26,28),(28,29))
 if r>=2:
  p(hi,(28,27),(32,25),(36,28),(34,32),(30,31));l(gold,(29,28),(32,26),(34,28));l(gold,(18,42),(21,43),(23,41))
 if r>=3:
  l(gold,(29,40),(30,45));l('#ffdf96',(27,31),(27,34));dot('#fbe0b4',25,30)
 p(pale,(18,15),(26,13),(30,17),(29,22),(26,26),(21,26),(18,23),(16,21),(17,20));l('#af7767',(26,23),(24,25),(21,25));dot(ink,19,20);dot(ink,24,19)
 if not a:
  p(hair,(16,19),(16,14),(18,12),(19,9),(22,11),(26,9),(29,12),(31,16),(29,21),(27,22),(26,16),(23,18),(22,15),(19,18));l('#bd7e5a',(18,14),(21,12),(25,13))
 else:
  p(hair,(16,18),(16,14),(19,11),(24,10),(28,11),(31,14),(32,20),(33,25),(29,29),(26,27),(27,21),(26,16),(23,15),(20,17));l('#8b779b',(19,13),(24,12),(28,14));l('#8b779b',(30,19),(30,24),(29,26))
 if r>=2 and role in ('shield','bow','staff','cross','book','knife'):
  p(col,(15,15),(18,10),(25,9),(30,11),(32,16),(28,17),(24,13),(19,15));l(gold,(17,14),(22,12),(26,12),(29,14));dot('#ffecab',23,11)
 if role in ('sword','knife','none'):
  end=(3,51) if role=='sword' else (7,46) if role=='knife' else (10,45)
  x,y=end;p(steel,(x,y),(x+1,y-4),(15,36),(18,39),(x+4,y-1));l('#f9e5c7',(x+2,y-2),(15,38));l(gold,(14,36),(17,40),w=2);l(ink,(16,39),(21,34),w=2)
 if role in ('staff','cross'):
  l(ink,(10,54),(14,15),w=4);l('#ba8257',(10,53),(14,16),w=2)
  if role=='staff':p('#e7ac91',(10,12),(14,7),(18,11),(16,17),(12,17));dot('#fff0c6',13,11)
  else:l(gold,(9,13),(19,13),w=3);l(gold,(14,8),(14,18),w=3)
 if role=='bow':
  l('#f1d6b3',(17,21),(16,49));l(ink,(17,21),(11,25),(8,34),(10,43),(16,49),w=4);l(gold,(17,21),(11,25),(8,34),(10,43),(16,49),w=2)
 if role=='hammer':
  l(ink,(9,16),(18,39),w=4);l('#a97755',(9,16),(18,39),w=2);p(steel,(4,17),(7,10),(17,14),(15,21));l('#f2d9b2',(7,13),(15,16))
 if role=='shield':
  p('#a38c71',(5,30),(11,27),(18,29),(18,39),(13,46),(7,42));p(col,(8,32),(12,30),(16,31),(15,39),(12,43),(9,40));l(gold,(12,32),(12,40));l(gold,(10,36),(14,36))
 if role in ('potion','book','lute','cart','fist'):
  if role=='book':p('#7c4c4e',(4,31),(12,28),(19,32),(18,42),(11,38),(5,41));l('#eacbaa',(6,32),(12,30),(17,33));l(gold,(12,31),(12,37))
  if role=='potion':p('#75ae91',(9,30),(13,30),(13,34),(17,38),(15,43),(8,43),(6,39),(9,35));l(gold,(9,30),(13,30));l('#d4dfaa',(9,38),(12,37))
  if role=='lute':p('#be895e',(5,38),(8,34),(12,36),(18,28),(21,29),(15,38),(16,42),(11,46),(6,44));l(gold,(9,43),(18,31))
  if role=='cart':p('#8a604b',(3,41),(13,39),(17,42),(14,49),(5,50));d.ellipse((5,46,10,52),fill=ink,outline=gold);l(gold,(5,42),(13,42),(19,35))
  if role=='fist':p(gold,(9,31),(13,28),(18,29),(20,34),(17,38),(11,37));l('#fff0b1',(11,32),(14,30),(17,31))
 p(hi,(19,27),(22,29),(21,33),(18,36),(15,35),(17,29));p(pale,(16,34),(19,34),(19,37),(17,39),(14,37));dot('#fbe2bb',16,35)
 return im
nodes=[('novice','Novice','none','#977053',0),('super_novice','Super novice','none','#a48658',2)]
edges=[('novice','super_novice')]
for i,(name,role,c,branches) in enumerate(rows):
 sid=f'metier_{i}';nodes.append((sid,name,role,c,1));edges.append(('novice',sid))
 for j,(name,role,c,adv) in enumerate(branches):
  nid=f'branche_{i}_{j}';nodes.extend([(nid,name,role,c,2),(nid+'_avance',adv,role,c,3)]);edges.extend([(sid,nid),(nid,nid+'_avance')])
digest=hashlib.sha256()
atlas=Image.new('RGBA',(384,512))
for i,(id,name,role,col,rank) in enumerate(nodes):
 for a in (0,1):
  im=sprite(role,col,rank,a);digest.update(im.tobytes())
  path=out/id/('ab'[a]+'.png');path.parent.mkdir(parents=True,exist_ok=True);im.save(path)
  idx=i*2+a;atlas.paste(im,((idx%8)*48,(idx//8)*64))
assert digest.hexdigest()=='08a6abc24d56223d28629d326f7c3510956cf5448630b1748fb4aa218c13afe8',digest.hexdigest()
atlas.save(out/'atlas.png')
meta={'cellule':[48,64],'ancrage_sol':[24,58],'pose':'repos, trois-quarts gauche','note':'Sprites composites du pack fourni, utilisés pour le catalogue; animations et équipement en jeu restent séparés.','classes':[dict(id=id,nom=name,rang=rank,sprites=[f'{id}/a.png',f'{id}/b.png']) for id,name,role,col,rank in nodes],'evolutions':edges}
(out/'classes.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2),encoding='utf-8')
print('64 exact RGBA sprites verified:',digest.hexdigest())
