(function(root){
'use strict';
const W=1136,H=848;
const landmarks={
 plaza:{x:510,y:424},fountain:{x:510,y:399},portal:{x:510,y:218},
 lucine:{x:229,y:304,w:107,h:143},lou:{x:331,y:274},
 forge:{x:955,y:356},sanctuary:{x:708,y:244},dock:{x:525,y:718}
};
const islands=[
 [[86,235],[107,162],[160,119],[247,98],[339,105],[419,83],[537,81],[615,98],[683,112],[745,149],[771,219],[762,293],[781,348],[778,429],[761,499],[779,575],[747,650],[690,708],[625,745],[542,769],[463,755],[386,740],[295,751],[208,721],[153,672],[120,593],[103,522],[100,443],[76,370],[75,292]],
 [[847,238],[885,207],[958,197],[1024,215],[1061,268],[1075,351],[1060,437],[1077,503],[1038,571],[985,609],[922,599],[872,572],[843,509],[838,434],[853,382],[833,310]]
];
const bridges=[{x:747,y:374,w:124,h:68,kind:'stone'},{x:748,y:522,w:122,h:58,kind:'wood'}];
const yard={x:212,y:520,w:217,h:151};
const dummyPoints=[{x:268,y:584},{x:371,y:584}];
const houses=[
 {x:159,y:242,kind:0,name:'Maison du Tisserand'},
 {x:331,y:274,kind:0,name:'Maison de Lou',lou:true},
 {x:214,y:438,kind:1,name:'Maison des Herbes'},
 {x:914,y:525,kind:2,name:'Maison des Bateliers'},
];
const roads=[
 {w:88,stone:true,points:[[510,432],[510,292],[510,237]]},
 {w:67,stone:true,points:[[507,418],[644,407],[750,408],[866,408],[951,408]]},
 {w:58,stone:true,points:[[500,434],[385,392],[300,366],[194,366],[132,333],[132,287]]},
 {w:50,points:[[300,367],[302,309],[273,270],[168,277]]},
 {w:50,points:[[359,392],[342,456],[312,523],[312,613]]},
 {w:55,points:[[537,485],[542,561],[532,630],[525,728]]},
 {w:47,points:[[550,545],[666,551],[753,551],[869,551],[980,547],[1009,475],[978,408]]},
 {w:51,stone:true,points:[[631,410],[666,346],[706,301],[708,255]]},
 {w:39,points:[[437,594],[469,672],[525,699],[625,665],[694,608],[677,551]]}
];
const props=[
 ['sign',510,316,'Donjon Ultime ↑'],['sign',365,425,'← Maisons'],['sign',654,449,'Forge →'],['sign',639,346,'Sanctuaire ↑'],
 ['sign',429,550,'← Arène'],['sign',562,661,'Jetée ↓'],
 ['stall',406,335,0],['stall',604,331,1],
 ['bench',431,463],['bench',584,471],['bench',731,288],['bench',570,688],
 ['flowerbox',415,419],['flowerbox',616,420],['flowerbox',235,335],['flowerbox',349,295],
 ['lamp',470,257],['lamp',550,257],['lamp',400,435],['lamp',623,453],['lamp',730,363],['lamp',868,379],['lamp',864,445],
 ['lamp',214,510],['lamp',422,517],['lamp',674,283],['lamp',485,694],
 ['anvil',1019,374],['ore',922,374],['cart',1020,335],['rack',906,370],['crate',984,371],['barrel',1001,350],
 ['rack',321,535],['weights',244,632],['weights',397,636],['fence',222,551],['fence',412,551],
 ['stone',674,258],['stone',742,263],['flowerbox',667,299],['flowerbox',749,304],
 ['barrel',493,717],['crate',567,714],['flowerbox',163,287],['bench',281,321],
];
const trees=[
 [110,233,1],[142,170,2],[235,165,0],[286,194,1],[357,157,2],[403,212,0],[433,164,1],
 [576,161,1],[610,232,0],[658,185,2],[738,192,1],[746,321,0],[140,410,2],[118,491,1],
 [167,534,0],[170,653,1],[210,686,0],[277,708,1],[388,699,2],[470,704,0],[589,725,1],
 [661,691,0],[704,641,2],[743,615,1],[720,490,0],[595,621,1],[474,560,2],
 [874,299,2],[900,254,1],[994,263,0],[1034,312,2],[1046,424,1],[1015,541,0],[959,579,2]
];
const footprints=[
 ...houses.map(h=>[h.x-30,h.y-34,h.x+30,h.y-2]),
 [landmarks.lucine.x-38,landmarks.lucine.y-41,landmarks.lucine.x+38,landmarks.lucine.y-4],
 [landmarks.forge.x-53,landmarks.forge.y-43,landmarks.forge.x+54,landmarks.forge.y-3],
 [landmarks.sanctuary.x-31,landmarks.sanctuary.y-42,landmarks.sanctuary.x+31,landmarks.sanctuary.y-7],
 ...trees.map(([x,y])=>[x-5,y-7,x+5,y+2]),
 ...props.filter(([kind])=>['stall','cart','anvil','rack'].includes(kind)).map(([kind,x,y])=>[x-(kind==='stall'?18:10),y-7,x+(kind==='stall'?18:10),y+1]),
];
const serviceLots=[{id:'camille',name:'Réserve du marché',x:397,y:337},{id:'river-house',name:'Maison des Bateliers',x:914,y:525}];
function contains(poly,x,y){
 let inside=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }
 return inside;
}
function terrain(x,y){return islands.some(p=>contains(p,x,y))||bridges.some(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y+4&&y<=b.y+b.h-4)}
const area=(p,x,y,w,h)=>p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h;
function isTraining(p){return area(p,yard.x-18,yard.y-10,yard.w+36,yard.h+26)}
function isSanctuary(p){return area(p,640,201,125,124)}
const stations=[
 {id:'training',name:'Arène d’entraînement',x:321,y:648,r:0,approach:{x:321,y:647}},
 {id:'lou-home',name:'Maison de Lou',x:331,y:296,r:0,approach:{x:331,y:301}},
 {id:'market',name:'Marché de la Fontaine',x:601,y:351,r:0,approach:{x:601,y:361}},
 {id:'sanctuary',name:'Sanctuaire',x:708,y:265,r:0,approach:{x:708,y:278}},
];
const img=Object.fromEntries(Object.entries({grass:'new-art/grass.png',water:'new-art/water.png',oak:'town/amore-v2/tree.png',cottage:'town/amore-v2/house.png',shrine:'town/amore-v2/shrine.png',market:'town/amore-v2/market.png',quay:'town/quay.png',lou:'town/lou-garden.png'})
 .map(([k,src])=>[k,typeof root.Image==='function'?Object.assign(new root.Image(),{src}):null]));
const ready=i=>i?.complete&&i.naturalWidth;
const rand=(x,y)=>((Math.imul(x,73856093)^Math.imul(y,19349663))>>>0)%997/997;
const r=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
function shape(g,points){g.beginPath();for(const [i,[x,y]] of points.entries()){if(i)g.lineTo(x,y);else g.moveTo(x,y)}g.closePath()}
function fill(g,points,c){shape(g,points);g.fillStyle=c;g.fill()}
function ellipse(g,x,y,w,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()}
function road(g,parts,width,color){
 g.beginPath();g.lineWidth=width;g.lineJoin=g.lineCap='round';g.strokeStyle=color;
 for(const [i,[x,y]] of parts.entries()){if(i)g.lineTo(x,y);else g.moveTo(x,y)}g.stroke();
}
function tile(g,i,fallback){return ready(i)?g.createPattern(i,'repeat')||fallback:fallback}
function roadTile(g,stone){
 const c=root.document.createElement('canvas');c.width=48;c.height=32;
 const t=c.getContext('2d');
 r(t,0,0,48,32,stone?'#b4a890':'#c6af7f');
 if(stone){
  for(let j=0;j<4;j++)for(let i=-1;i<4;i++){
   const x=i*12+(j%2)*6,y=j*8;
   r(t,x+1,y+1,11,7,['#bdb19a','#c4b79e','#b9ac94'][Math.abs(i+j)%3]);
   r(t,x+2,y+2,8,1,'#cfc2a8');
  }
 }else for(let i=0;i<36;i++)r(t,Math.floor(rand(i,87)*49),Math.floor(rand(i,33)*33),2,1,i%3?'#c2a778':'#cfba8d');
 return g.createPattern(c,'repeat');
}
let ground,terrainFlags;
function prepareGround(){
 const flags=String(!!ready(img.grass))+String(!!ready(img.water));
 if(ground&&flags===terrainFlags)return ground;
 if(typeof root.document?.createElement!=='function')return null;
 const c=root.document.createElement('canvas');c.width=W;c.height=H;
 const g=c.getContext('2d');if(!g)return null;
 g.imageSmoothingEnabled=false;
 r(g,0,0,W,H,tile(g,img.water,'#24565c'));
 r(g,0,0,W,H,'#204b5666');
 const paving=roadTile(g,true),earth=roadTile(g,false);
 for(const island of islands){
  shape(g,island);g.lineJoin='round';g.lineWidth=22;g.strokeStyle='#40777a';g.stroke();
  g.lineWidth=15;g.strokeStyle='#699687';g.stroke();
  g.lineWidth=9;g.strokeStyle='#92795b';g.stroke();
  g.lineWidth=4;g.strokeStyle='#b9a477';g.stroke();
  g.fillStyle=tile(g,img.grass,'#78844c');g.fill();
  g.save();shape(g,island);g.clip();
  r(g,0,0,W,H,'#6073443b');
  for(let y=90;y<H;y+=9)for(let x=35;x<W;x+=11){
   const n=rand(x,y),patch=Math.sin(x/39+y/72)+Math.sin(y/25-x/73);
   if(n<.68)r(g,x+n*10,y,3+(n>.36?2:0),2,patch>.4?'#8f995350':patch<-.35?'#4c6b3b64':'#888c4955');
   if(n<.085){r(g,x+3,y+1,1,3,'#4e7045');r(g,x+2,y,2,2,'#acaa64')}
  }
  for(const spot of serviceLots){
   ellipse(g,spot.x,spot.y+3,42,19,'#63744a');
   ellipse(g,spot.x,spot.y,38,16,'#a49d69');
  }
  for(const path of roads){
   road(g,path.points,path.w+5,path.stone?'#726f5a':'#948658');
   road(g,path.points,path.w,path.stone?'#aaa18b':'#baa374');
   road(g,path.points,path.w-7,path.stone?paving:earth);
  }
  ellipse(g,510,426,145,111,'#6c685b');
  ellipse(g,510,424,140,106,'#baae93');
  // Staggered stones clipped to the circular square.
  g.save();g.beginPath();g.ellipse(510,424,138,104,0,0,Math.PI*2);g.clip();
  for(let y=318;y<530;y+=9)for(let x=370+(y%2?7:0);x<655;x+=15){
   const n=rand(x,y);
   r(g,x,y,14,8,n<.25?'#b6a58d':n>.72?'#c9b9a2':'#c3b39a');
   r(g,x+1,y+1,12,1,'#d7c6aa');
  }
  g.restore();
  ellipse(g,510,211,70,50,'#555455');
  ellipse(g,510,209,64,46,'#7f7973');
  for(let n=0;n<3;n++)r(g,468+n*3,234+n*6,84-n*6,5,n%2?'#aba18b':'#9b9180');
  ellipse(g,510,376,53,44,'#988d7b');ellipse(g,510,374,50,40,'#b1aa94');
  r(g,yard.x-5,yard.y-5,yard.w+10,yard.h+10,'#83754d');
  r(g,yard.x,yard.y,yard.w,yard.h,'#b48e5f');
  for(let i=0;i<330;i++){
   const px=yard.x+rand(i,35)*yard.w,py=yard.y+rand(i,238)*yard.h;
   r(g,px,py,3,1,i%3?'#a98055':'#c5a672');
  }
  for(const [x,y] of [[239,548],[345,548]]){
   g.save();g.strokeStyle='#d3b480';g.lineWidth=2;g.setLineDash([6,5]);g.beginPath();
   g.ellipse(x+29,y+40,30,19,0,0,Math.PI*2);g.stroke();g.restore();
  }
  ellipse(g,708,253,62,54,'#698376');ellipse(g,708,253,56,48,'#91a496');
  g.strokeStyle='#d3c59a';g.lineWidth=2;g.beginPath();g.ellipse(708,253,47,37,0,0,Math.PI*2);g.stroke();
  g.restore();
 }
 for(const b of bridges){
  const stone=b.kind==='stone';
  r(g,b.x,b.y+2,b.w,b.h+2,'#304450');
  r(g,b.x,b.y,b.w,b.h,stone?'#8f8a78':'#876344');
  r(g,b.x,b.y+5,b.w,b.h-10,stone?'#b8aa91':'#ad8256');
  if(stone){
   g.save();g.beginPath();g.rect(b.x,b.y+5,b.w,b.h-10);g.clip();
   for(let j=0;j<7;j++)for(let i=-1;i<9;i++){
    const x=b.x+i*16+(j%2)*8,y=b.y+5+j*9;
    r(g,x,y,15,8,['#baa98b','#c2b397','#ae9e85'][Math.floor(rand(x,y)*3)]);
    r(g,x+1,y+1,13,1,'#d0bea0');
   }
   g.restore();
  }else for(let x=b.x;x<b.x+b.w;x+=9){r(g,x,b.y+6,1,b.h-12,'#79553d');r(g,x+1,b.y+7,2,b.h-14,'#c49b65')}
  for(const y of [b.y,b.y+b.h-5]){
   r(g,b.x,y,b.w,5,stone?'#5c5960':'#614f42');
   for(let x=b.x+4;x<b.x+b.w;x+=24)r(g,x,y,5,5,stone?'#cac4a9':'#ac8253');
  }
 }
 // Small verge details follow the same shore as the collision mask.
 for(const island of islands)for(const [i,[x,y]] of island.entries()){
  const [tx,ty]=island[(i+1)%island.length];
  for(let j=1;j<=4;j++){
   const n=rand(i*17+j,x),k=j/5,px=Math.round(x+(tx-x)*k),py=Math.round(y+(ty-y)*k);
   if(bridges.some(b=>Math.abs(py-(b.y+b.h/2))<b.h/2+7&&px>b.x-12&&px<b.x+b.w+12))continue;
   if(n<.46){r(g,px-4,py-2,7,4,'#586758');r(g,px-3,py-3,5,3,'#8e9271');r(g,px-2,py-4,2,1,'#b3af85')}
   else if(n>.7)for(let k=-2;k<=2;k+=2){r(g,px+k,py-7+Math.abs(k),1,7-Math.abs(k),'#506c47');r(g,px+k,py-8+Math.abs(k),1,2,'#b9a67c')}
  }
 }
 // Small landing by Magicarpe, painted on the existing bank.
 r(g,479,709,89,29,'#806044');
 for(let x=481;x<566;x+=9){r(g,x,711,8,26,'#bd9467');r(g,x,711,7,2,'#d5a77b')}
 ground=c;terrainFlags=flags;return c;
}
const facades=[
 [[0,33],[40,4],[78,40],[74,47],[74,97],[5,97],[5,43],[0,40]],
 [[65,51],[97,4],[130,38],[127,46],[127,94],[77,94],[77,65],[65,65]],
 [[121,48],[153,5],[190,48],[186,53],[187,93],[132,93],[132,52],[121,53]],
];
function drawHouse(g,h){
 if(ready(img.cottage)){
  ellipse(g,h.x,h.y,43,9,'#263b315e');
  g.save();g.translate(h.x,h.y);if(h.kind===2)g.scale(-1,1);
  if(h.lou){g.filter='hue-rotate(25deg)';g.drawImage(img.cottage,-42,-90,84,90);g.filter='none'}
  else g.drawImage(img.cottage,-51,-110);
  g.restore();
  if(h.lou){r(g,h.x-29,h.y+8,26,12,'#766643');for(let i=0;i<5;i++)drawFlower(g,h.x-27+i*5,h.y+13,h.x+i)}
  return;
 }
 const src=h.lou?img.lou:img.quay,poly=h.lou?[[199,156],[242,125],[278,150],[275,212],[200,212]]:facades[h.kind];
 const xs=poly.map(v=>v[0]),ys=poly.map(v=>v[1]);
 const center=(Math.max(...xs)+Math.min(...xs))/2,base=Math.max(...ys);
 ellipse(g,h.x,h.y,37,8,'#2b442875');
 if(ready(src)){
  g.save();g.translate(h.x-center,h.y-base);shape(g,poly);g.clip();g.drawImage(src,0,0);g.restore();
 }else{
  r(g,h.x-30,h.y-58,60,58,'#b1a181');
  fill(g,[[h.x-35,h.y-51],[h.x,h.y-91],[h.x+35,h.y-51]],'#39374e');
  r(g,h.x-7,h.y-26,15,26,'#60423e');
 }
 if(h.lou){r(g,h.x-49,h.y+12,27,19,'#82774d');for(let i=0;i<6;i++)r(g,h.x-46+i*4,h.y+15,2,11,'#b8bd65')}
}
const foliage=new Map();
function treeTop(kind,seed){
 const key=kind*7+seed;
 if(foliage.has(key))return foliage.get(key);
 const c=root.document.createElement('canvas');c.width=42;c.height=39;
 const g=c.getContext('2d'),colors=[
  ['#254536','#365a3e','#507747','#759553','#a4b768'],
  ['#293e3d','#36534b','#4a7060','#66917a','#96aa86'],
  ['#3e4d35','#536742','#72814a','#9a9d57','#c1b96a'],
 ][kind];
 const crowns=kind===1?[[21,10,8,10],[14,20,9,12],[23,19,12,11],[27,28,10,7]]
  :kind===2?[[13,19,11,10],[25,15,12,10],[29,24,11,9],[17,27,13,9]]
  :[[11,22,10,9],[17,13,12,11],[26,12,12,11],[31,22,10,11],[22,27,14,9]];
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const n=rand(x+seed*119,y+kind*23);
  let edge=Infinity;
  for(const [a,b,rx,ry] of crowns){
   edge=Math.min(edge,((x-a)/(rx+seed%3*.4))**2+((y-b)/ry)**2);
  }
  if(edge>1+(n-.5)*.24)continue;
  const light=clampTone(Math.floor((1-y/40)*3.1+(1-x/42)*.55+n*1.6)-(edge>.82?1:0));
  r(g,x,y,1,1,colors[light]);
 }
 foliage.set(key,c);return c;
}
const clampTone=n=>Math.max(0,Math.min(4,n));
function drawTree(g,x,y,kind,t){
 if(kind!==1&&ready(img.oak)){
  ellipse(g,x+5,y,25,7,'#233c304e');g.save();g.translate(x,y);
  if(kind===2)g.scale(-1,1);g.drawImage(img.oak,-33,-68);g.restore();return;
 }
 const seed=(x+y)%7,scale=kind===1?1.7:kind===2?1.38:1.75;
 ellipse(g,x+6,y+2,kind===2?20:28,7,'#263f3260');
 r(g,x-6,y-29,11,31,'#403d33');r(g,x-4,y-30,7,30,'#6d5640');
 r(g,x-2,y-21,2,18,'#987454');r(g,x-8,y-2,14,2,'#483f32');
 const sway=t?Math.round(Math.sin(t*.85+x)*1.4):0;
 g.drawImage(treeTop(kind,seed),Math.round(x-21*scale)+sway,Math.round(y-17-33*scale),Math.round(42*scale),Math.round(39*scale));
}
function drawFlower(g,x,y,seed){
 for(let i=0;i<9;i++){
  const a=rand(seed,i),xx=x+a*24-12,yy=y-rand(i,seed+20)*8;
  r(g,xx,yy,2,4,'#526e42');r(g,xx-1,yy-2,4,3,i%3===0?'#ead6a4':i%3===1?'#e7b079':'#b389a8');
 }
}
function drawProp(g,prop,t){
 const [id,x,y,arg]=prop;
 const box=(dx,dy,w,h,c)=>r(g,x+dx,y+dy,w,h,c);
 if(id==='lamp'){
  box(-2,-30,4,32,'#443e42');box(-6,-34,12,10,'#534747');box(-4,-32,8,6,'#ebc889');
  if(t)ellipse(g,x,y-28,10+Math.sin(t*7+x),8,'#fdd17a30');
 }else if(id==='stall'){
  if(ready(img.market)){g.save();g.translate(x,y);if(arg)g.scale(-1,1);g.drawImage(img.market,-41,-75);g.restore();return}
  ellipse(g,x,y+1,32,8,'#3f503867');box(-28,-26,56,23,'#664c3d');box(-25,-21,50,5,'#be915a');
  box(-25,-43,3,41,'#644739');box(22,-43,3,41,'#644739');
  const tone=['#a35452','#627c88','#8a7353'][arg];
  box(-29,-45,58,14,'#483b3c');for(let i=0;i<7;i++)box(-28+i*8,-44,8,i%2?15:13,i%2?'#ead1a2':tone);
  for(let i=0;i<8;i++)box(-20+i*5,-27,4,4,['#b9785a','#dbab6e','#838858'][i%3]);
 }else if(id==='bench'){
  box(-16,-9,32,6,'#685248');box(-16,-14,32,4,'#a27955');box(-13,-6,3,8,'#463c3d');box(10,-6,3,8,'#463c3d');
 }else if(id==='flowerbox'){
  box(-15,-6,30,9,'#694f41');box(-13,-5,26,2,'#bf9366');drawFlower(g,x,y-8,x);
 }else if(id==='sign'){
  box(-2,-25,4,27,'#644c3c');g.font='bold 11px Georgia';g.textAlign='center';
  const width=Math.ceil(g.measureText(arg).width+14);
  box(-width/2,-26,width,16,'#4e4037');box(-width/2+2,-25,width-4,2,'#b69965');
  g.fillStyle='#ffedc5';g.fillText(arg,x,y-15);
 }else if(id==='furnace'){
  box(-16,-26,33,27,'#745953');box(-12,-34,22,10,'#887164');box(-21,-14,41,5,'#a47b62');
  box(-8,-14,16,14,'#431f20');box(-6,-9+(t?Math.sin(t*8)*3:0),12,8,'#db6e42');box(-4,-5,8,4,'#ffb766');
 }else if(id==='altar'||id==='stone'){
  box(-10,-23,20,25,'#4e5e5e');box(-8,-25,15,19,'#8e9a8b');box(-3,-17,2,9,'#bfd0a1');box(-6,-15,9,2,'#bfd0a1');
  if(id==='altar'){box(-17,-18,34,4,'#d0bb92');box(-13,-25,3,7,'#ebaa6c');box(10,-25,3,7,'#ebaa6c')}
 }else if(id==='fence'||id==='rack'){
  box(-22,-14,44,5,'#8a6a4f');box(-22,-6,44,3,'#9b7955');box(-21,-17,4,20,'#695343');box(18,-17,4,20,'#695343');
  if(id==='rack')for(let i=-12;i<=12;i+=8){box(i,-24,2,17,'#c1c3ba');box(i-1,-14,4,2,'#caa775')}
 }else if(id==='weights'||id==='anvil'){
  box(-13,-14,26,6,'#52606a');box(-9,-16,18,3,'#89908d');box(-5,-8,10,8,'#423f46');
  if(id==='weights'){box(-16,-19,5,17,'#413e46');box(11,-19,5,17,'#413e46')}
 }else{
  const wide=id==='cart'?19:id==='barrel'?8:11;
  box(-wide,-14,wide*2,15,'#654838');box(-wide+2,-12,wide*2-4,11,'#9c7350');box(-wide,-10,wide*2,2,'#b58e61');
  if(id==='ore')for(let i=0;i<4;i++)box(-9+i*5,-15,4,4,i%2?'#91a3a0':'#6d8b8b');
  if(id==='cart'){ellipse(g,x-13,y,6,6,'#403637');ellipse(g,x+13,y,6,6,'#403637')}
 }
}
function waterMotion(g,c,t,w,h){
 if(!t)return;
 const x0=Math.max(0,Math.floor(c.x/c.scale/24)*24),y0=Math.max(0,Math.floor(c.y/c.scale/24)*24);
 for(let y=y0;y<Math.min(H,y0+h/c.scale+36);y+=24)for(let x=x0;x<Math.min(W,x0+w/c.scale+36);x+=24){
  const n=rand(x,y);
  if(n<.42&&!terrain(x,y)){
   const phase=(t*.58+n*2.7)%1;
   if(phase>.45)r(g,x+phase*8,y,4+Math.floor(n*8),1,'#9bd0b642');
  }
 }
}
function drawGround(g,c,t,w,h){
 const base=prepareGround();
 if(base)g.drawImage(base,0,0);
 else for(const i of islands)fill(g,i,'#7e8748');
 waterMotion(g,c,t,w,h);
 for(const [x,y,seed] of [[394,365,3],[619,490,10],[458,508,11],[585,514,19],[663,273,21],[743,283,26],[741,305,22],[255,458,12],[169,322,20],[374,677,24]])drawFlower(g,x,y,seed);
}
function drawNpc(g,x,y,index,t){
 const bob=Math.round(Math.sin(t*2+index)*1.3);
 ellipse(g,x,y+1,9,3,'#30463477');
 r(g,x-6,y-20+bob,12,17,['#5e6578','#8e534f','#7a6c4a'][index%3]);
 r(g,x-5,y-26+bob,10,9,'#d4ad81');r(g,x-7,y-28+bob,14,5,'#54404a');
 r(g,x-4,y-4,3,5,'#463b39');r(g,x+1,y-4,3,5,'#463b39');
}
function scenery(g,c,t,w,h,showDummies=true){
 const shown=(x,y)=>x*c.scale>=c.x-130&&x*c.scale<=c.x+w+130&&y*c.scale>=c.y-15&&y*c.scale<=c.y+h+120;
 const draw=[];
 for(const item of houses)if(shown(item.x,item.y))draw.push({y:item.y,draw:()=>drawHouse(g,item)});
 for(const tree of trees){const [x,y,k]=tree;if(shown(x,y))draw.push({y,draw:()=>drawTree(g,x,y,k,t)})}
 for(const item of props){const [,x,y]=item;if(shown(x,y))draw.push({y,draw:()=>drawProp(g,item,t)})}
 const shrine=landmarks.sanctuary;
 if(shown(shrine.x,shrine.y))draw.push({y:shrine.y,draw:()=>{
  if(ready(img.shrine))g.drawImage(img.shrine,shrine.x-48,shrine.y-101);
  else drawProp(g,['altar',shrine.x,shrine.y],t);
 }});
 if(showDummies)for(const d of dummyPoints)if(shown(d.x,d.y))draw.push({y:d.y,draw:()=>drawDummy(g,d,false)});
 if(shown(955,356)&&t)draw.push({y:353,draw:()=>{
  for(let i=0;i<3;i++){
   const phase=(t*.52+i/3)%1;
   ellipse(g,991+phase*16,253-phase*31,3+6*phase,2+4*phase,'#b4b1a0'+(Math.round((1-phase)*55)+16).toString(16));
  }
 }});
 for(const [index,x,y] of [[0,596,371],[1,269,391],[2,976,430],[3,598,652]]){
  const px=x+Math.sin(t*.6+index)*16;
  if(shown(px,y))draw.push({y,draw:()=>drawNpc(g,px,y,index,t)});
 }
 return draw;
}
function drawDummy(g,d,active){
 const dx=d.flash>0?Math.round(Math.sin(d.flash*95)*3):0,x=d.x+dx,y=d.y;
 ellipse(g,x,y+1,16,5,'#483f3588');r(g,x-2,y-27,4,31,'#6e503e');
 r(g,x-12,y-19,25,3,'#9f8052');r(g,x-7,y-28,14,18,d.flash>0?'#f7ecd5':'#bc9665');
 r(g,x-6,y-39,12,11,'#746a5d');r(g,x-5,y-39,11,3,'#a49a87');
 if(active){g.fillStyle='#f6ddb6';g.font='bold 10px Georgia';g.textAlign='center';g.fillText('Mannequin',x,y-45)}
}
root.VBAmore={W,H,landmarks,bridges,serviceLots,terrain,footprints,stations,yard,dummyPoints,isTraining,isSanctuary,drawGround,scenery,drawDummy};
})(globalThis);
