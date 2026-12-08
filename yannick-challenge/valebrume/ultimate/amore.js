(function(root){
'use strict';

// Authored routes and landmarks in world pixels. Only the terrain sampling grid uses 16 px cells.
const W=1632,H=1216, tileSize=16;
const landmarks={
 plaza:{x:704,y:497},fountain:{x:704,y:474},portal:{x:704,y:235},
 lucine:{x:316,y:420,w:107,h:143},lou:{x:436,y:334},home:{x:522,y:415},
 forge:{x:1244,y:412},sanctuary:{x:766,y:835},dock:{x:782,y:965},
 spawn:{x:704,y:570},celia:{x:615,y:465},flop:{x:786,y:484},
 shortcut:{x:814,y:289},market:{x:891,y:420},marvin:{x:574,y:682},
 workshop:{x:688,y:908}
};
const bridges=[
 {x:977,y:421,w:170,h:76,kind:'bridgeStone'},
 {x:977,y:604,w:161,h:70,kind:'bridgeWood'}
];
const yard={x:219,y:667,w:286,h:198};
const dummyPoints=[{x:314,y:741},{x:421,y:773}];
const pond={x:795,y:894,rx:75,ry:44};
const river=[[1150,80,54],[1104,205,47],[1063,333,49],[1063,482,46],[1047,621,47],[1074,743,48],[1149,890,58],[1128,1045,63],[1170,1216,63]];
const boundary=[[96,215],[162,153],[357,120],[521,72],[782,69],[1003,91],[1244,103],[1423,191],[1513,316],[1538,521],[1527,780],[1466,907],[1320,1009],[1180,1095],[1005,1137],[778,1169],[551,1140],[328,1118],[187,1059],[101,942],[88,739],[97,592],[63,419]];
function inside(poly,x,y){
 let hit=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
 }
 return hit;
}
function ellipse(x,y,cx,cy,rx,ry){return ((x-cx)/rx)**2+((y-cy)/ry)**2<=1;}
function riverAt(x,y){
 let i=river.findIndex(row=>y<row[1]);
 if(i<=0)i=i===0?1:river.length-1;
 const [ax,ay,aw]=river[i-1],[bx,by,bw]=river[i],t=Math.max(0,Math.min(1,(y-ay)/(by-ay)));
 return Math.abs(x-(ax+(bx-ax)*t))<aw+(bw-aw)*t;
}
function water(x,y){return riverAt(x,y)||ellipse(x,y,pond.x,pond.y,pond.rx,pond.ry);}
function terrain(x,y){
 return inside(boundary,x,y)&&(!water(x,y)||bridges.some(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y+13&&y<=b.y+b.h-13));
}
const area=(p,x,y,w,h)=>p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h;
function isTraining(p){return area(p,yard.x-12,yard.y-10,yard.w+24,yard.h+26);}
function isSanctuary(p){return area(p,715,788,185,158);}
function district(p){
 if(isTraining(p))return 'Arène d’entraînement';
 if(p.y>925&&p.x<1030)return 'Atelier des briques';
 if(p.x>511&&p.x<664&&p.y>598&&p.y<760)return 'Autel des Tourments';
 if(isSanctuary(p))return 'Sanctuaire';
 if(p.x>1095)return 'Quartier des Forges';
 if(p.x<402&&p.y<615)return 'Quartier des Enchantements';
 if(p.x<553&&p.y<525)return 'Rue des Maisons';
 if(p.y<340)return 'Seuil du Donjon';
 return 'Place d’Amore';
}

// Wide loops approach each essential door or station from more than one direction.
const roads=[
 ['pave',92,[[705,486],[693,364],[703,272],[704,218]]],
 ['pave',78,[[776,475],[859,457],[969,459],[1145,459],[1247,469],[1362,510]]],
 ['pave',68,[[630,485],[524,512],[406,500],[315,471],[233,489]]],
 ['dirt',48,[[234,485],[210,408],[216,340],[292,323],[398,359],[500,359],[569,379],[623,422]]],
 ['dirt',54,[[493,504],[482,579],[431,640],[376,703],[386,806],[461,901],[565,947],[698,974]]],
 ['dirt',58,[[706,548],[740,658],[706,730],[668,820],[671,927],[713,986],[850,994],[960,931]]],
 ['dirt',45,[[736,645],[845,617],[972,639],[1149,639],[1221,650],[1327,613],[1370,515]]],
 ['dirt',44,[[231,490],[212,573],[252,639],[325,665],[426,668]]],
 ['dirt',43,[[660,855],[737,822],[866,821],[942,876],[960,931]]],
 ['dirt',44,[[1261,650],[1266,760],[1338,810],[1409,772],[1455,630],[1421,540],[1370,515]]]
];
function course(x,y,points,width){
 const r=width/2;
 for(let i=1;i<points.length;i++){
  const [ax,ay]=points[i-1],[bx,by]=points[i],dx=bx-ax,dy=by-ay;
  if(x<Math.min(ax,bx)-r||x>Math.max(ax,bx)+r||y<Math.min(ay,by)-r||y>Math.max(ay,by)+r)continue;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  if((ax+t*dx-x)**2+(ay+t*dy-y)**2<r*r)return true;
 }
 return false;
}
function groundAt(x,y){
 if(water(x,y))return 'water';
 if(!inside(boundary,x,y))return 'wild';
 if(inside([[512,611],[622,606],[654,632],[656,698],[611,750],[512,739],[500,700]],x,y))return 'torment';
 if(ellipse(x,y,704,477,147,98)||ellipse(x,y,1246,458,119,72)||ellipse(x,y,707,211,91,67))return 'pave';
 if(roads.some(([kind,width,points])=>kind==='pave'&&course(x,y,points,width)))return 'pave';
 if(ellipse(x,y,348,760,126,82)||ellipse(x,y,691,924,106,88)||ellipse(x,y,824,987,146,58)||roads.some(([kind,width,points])=>kind==='dirt'&&course(x,y,points,width)))return 'dirt';
 return 'grass';
}
const stations=[
 {id:'training',name:'Arène d’entraînement',x:386,y:810,r:0,approach:{x:386,y:827}},
 {id:'lou-home',name:'Maison de Lou',x:436,y:361,r:0,approach:{x:436,y:374}},
 {id:'anzalone-home',name:'Maison d’Anzalone',x:522,y:436,r:0,approach:{x:522,y:452}},
 {id:'market',name:'Marché de la Fontaine',...landmarks.market,r:0,approach:{x:891,y:442}},
 {id:'sanctuary',name:'Sanctuaire',x:766,y:835,r:0,approach:{x:721,y:832}}
];

const buildings=[
 ['house',229,325,124],['cottage',332,284,124],['louHouse',436,334,146],
 ['heroHouse',522,415,150],['house',184,527,121],
 ['cottage',1356,680,138],['house',1410,787,125],
 ['lucineHouse',316,420,108],['forge',1244,412,151],['workbench',672,908,138],
 ['shrine',766,831,102],['altar',548,648,124]
];
const treePlots=[
 [155,255,1],[202,222],[324,196],[439,197,1],[485,239],[564,163],[616,188,1],[821,197],[886,246,1],[944,295],
 [150,350],[157,448,1],[267,401],[370,400,1],[377,464],[139,591],[187,673],[208,778,1],[183,860],
 [255,929],[327,906],[424,952,1],[499,852],[590,804],[626,778,1],[642,926],[694,1060],[557,1052,1],
 [752,1078,1],[874,1083],[964,1012],[981,874,1],[900,771],[940,734,1],[938,560,1],[874,563],
 [1190,290],[1280,287,1],[1370,314],[1415,404,1],[1481,470],[1460,573,1],[1188,552],[1281,599],
 [1161,709,1],[1229,794],[1280,884,1],[1388,856],[1361,934],[994,278],
 [164,188,1],[370,142],[468,145,1],[591,107],[753,131,1],[921,148],
 [1438,260],[1480,348,1],[1468,630],[1488,747],[1268,974],[1227,1013,1],
 [1009,1091],[922,1087,1],[590,1079],[435,1059,1],[345,1056],[236,996,1],[146,910],[129,729],[114,618]
];
const objects=[
 ['market',880,403,113],['market',967,386,94],['gardenStone',583,408,43],['gardenStone',827,444,42],
 ['planter',568,477,38],['planter',839,491,34],['bench',562,547,43],['bench',831,537,43],
 ['lantern',590,526,30],['lantern',821,524,31],['lantern',646,319,35],['lantern',758,327,35],
 ['lantern',969,433,34],['lantern',1142,430,33],['lantern',351,458,33],['lantern',476,400,30],
 ['crystal',634,239,53],['crystal',770,229,56],['ruins',607,213,50],['ruins',796,208,48],
 ['blueGarden',270,420,43],['blueGarden',342,450,42],['blueGarden',238,432,44],['planter',256,493,29],
 ['gardenStone',357,426,35],['gardenStone',255,424,35],['planter',501,433,33],['bench',547,439,38],
 ['anvil',1295,431,45],['rack',1156,410,40],['ore',1180,428,45],['cart',1360,431,59],['logs',1322,414,47],
 ['furnace',1202,434,47,'hugo'],['lantern',1366,480,34],['planter',1340,500,40],
 ['rack',248,729,42],['logs',465,713,45],['woodFence',243,824,60],['woodFence',457,833,61],
 ['banner',508,689,25],['banner',635,677,25],['lantern',620,733,33],['redCrystal',610,636,33],['redCrystal',514,647,30],
 ['brickCrate',638,955,36],['brickCrate',716,938,39],['bench',716,1007,45],['lantern',681,981,33],
 ['planter',834,1005,39],['gardenStone',907,983,35],['lantern',914,1001,29],
 ['shrub',695,859,44],['shrub',864,852,49],['shrub',915,893,42],['shrub',743,936,35]
];
const garden=[
 [574,434],[614,401],[790,394],[851,423],[852,530],[578,552],[668,552],[816,366],
 [234,416],[274,467],[363,470],[346,404],[348,350],[466,347],[512,447],[553,419],
 [217,636],[251,641],[460,635],[468,864],[320,867],[207,775],[570,775],[609,733],[646,752],
 [618,906],[658,964],[738,1027],[863,1018],[896,877],[921,939],[985,835],
 [1205,503],[1288,512],[1398,442],[1168,583],[1200,606],[1390,678],[1373,809]
];
const footprints=[
 ...buildings.map(([kind,x,y,w])=>[x-w*.31,y-(kind==='altar'?18:kind==='forge'?47:kind==='shrine'?12:33),x+w*.31,y-3]),
 ...treePlots.map(([x,y])=>[x-6,y-9,x+6,y+3]),
 ...objects.filter(([type])=>['anvil','cart','rack','furnace','bench','woodFence','market'].includes(type)).map(([type,x,y,w])=>[x-w*.34,y-(type==='market'?18:6),x+w*.34,y+1]),
 ...[[565,874],[602,895],[624,924],[876,878],[893,909],[893,943],[927,975]].map(([x,y])=>[x-15,y-14,x+15,y+2])
];
// The gallery plinths are always present; construction changes only the display above them.
const serviceLots=[{id:'camille',name:'Marché des préparations',x:966,y:389},{id:'river-house',name:'Maison des Bateliers',x:1356,y:680}];
function onScreen(c,x,y,width,height,pad=115){
 const left=c.left??c.x/c.scale,top=c.top??c.y/c.scale;
 return x>=left-pad&&y>=top-pad&&x<=left+width/c.scale+pad&&y<=top+height/c.scale+pad;
}
function drawGround(...args){root.VBAmoreArt?.ground(...args);}
function scenery(...args){return root.VBAmoreArt?.scenery(...args)||[];}
function drawDummy(...args){return root.VBAmoreArt?.dummy(...args);}
root.VBAmore={W,H,tileSize,landmarks,bridges,yard,dummyPoints,pond,footprints,stations,serviceLots,
 buildings,treePlots,objects,garden,terrain,groundAt,district,isTraining,isSanctuary,onScreen,drawGround,scenery,drawDummy};
})(globalThis);
