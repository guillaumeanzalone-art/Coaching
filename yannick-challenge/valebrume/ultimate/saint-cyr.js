(function createHub(root){
'use strict';
const A=root.VBAmore,{W,H}=A;
const P=A.landmarks,lucineHouse=Object.freeze(P.lucine),blocks=A.footprints;
const fountain=Object.freeze(P.fountain),celia=Object.freeze({id:'celia',name:'Célia',...P.celia,r:10,approach:{x:615,y:493}}),flop=Object.freeze({id:'flop',name:'Flop',...P.flop,r:10,approach:{x:786,y:511}});
const stations=Object.freeze([
 {id:'portal',name:'Donjon Ultime',...P.portal,r:23,color:'#a8e8d7',approach:{x:700,y:280}},
 {id:'lou',name:'Lou',...P.shortcut,r:10,color:'#e4c08a',approach:{x:815,y:310}},
 {id:'lucine',name:'Maison de Lucine',x:299,y:445,r:11,color:'#e0c3ff',approach:{x:299,y:477},door:{x:P.lucine.x,y:P.lucine.y}},
 {id:'forge',name:'Hugo',x:1277,y:434,r:11,color:'#f2c78e',approach:{x:1277,y:464},door:{x:1265,y:414}},
 {id:'magicarpe',name:'Clara Magicarpe',...P.dock,r:12,color:'#b3e9ee',approach:{x:782,y:994}},
 {id:'marvin',name:'Marvin · Tourments',...P.marvin,r:12,color:'#e6b079',approach:{x:608,y:683}},
 ...A.stations,
]);
const lou=stations[1],spawn=()=>({...P.spawn}),houseExit=spawn,point=(_id,x,y)=>({x,y});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const townActors=[...stations,celia,flop];
const rescueByStation={lou:'lou',lucine:'lucine',forge:'hugo'};
const available=(s,rescues)=>!rescues||!rescueByStation[s.id]||!!root.VBRescues?.unlocked(rescues,rescueByStation[s.id]);
const diagonal=Math.SQRT1_2;
const shoreSamples=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[diagonal,diagonal],[-diagonal,diagonal],[diagonal,-diagonal],[-diagonal,-diagonal]];
function free(x,y,r=9,rescues){
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 const rad=Math.max(1,Math.min(24,r));
 if(townActors.some(s=>s.r&&available(s,rescues)&&Math.hypot(s.x-x,s.y-y)<s.r+rad))return false;
 if(((x-fountain.x)/(42+rad))**2+((y-(fountain.y-31))/(31+rad))**2<1)return false;
 if(blocks.some(([x1,y1,x2,y2])=>(x-clamp(x,x1,x2))**2+(y-clamp(y,y1,y2))**2<rad**2))return false;
 return shoreSamples.every(([dx,dy])=>A.terrain(x+dx*rad,y+dy*rad));
}
function stationNear(p,rescues){
 let nearest=null,best=53;
 for(const s of townActors){
  const active=available(s,rescues);
  if(!active&&!s.door)continue;
  const distance=Math.min(active?Math.hypot(s.x-p.x,s.y-p.y):Infinity,s.door?Math.hypot(s.door.x-p.x,s.door.y-p.y):Infinity);
  if(distance<best){nearest=s;best=distance}
 }
 return nearest;
}
function nearLou(p){return stationNear(p)?.id==='lou'}
function allySpawn(p){for(const [dx,dy] of [[22,0],[-22,0],[0,22],[0,-22]])if(free(p.x+dx,p.y+dy))return {x:p.x+dx,y:p.y+dy};return spawn()}
function zoneAt(p){return p.x>=0&&p.x<W&&p.y>=0&&p.y<H?'island':null}
function name(p){return 'Amore · '+A.district(p);}
function camera(w,h,p){
 const v=root.VBPresentation.worldView(w,h,{width:W,height:H},p,{landscapeHeight:410,portraitHeight:490,lookX:22,lookY:14});
 return {id:'island',scale:v.scale,x:v.left*v.scale,y:v.top*v.scale};
}
const cameraViews=new WeakMap();
function followCamera(canvas,w,h,p,clock,motion){
 const target=camera(w,h,p),old=cameraViews.get(canvas);
 if(old&&motion&&old.scale===target.scale&&clock>old.clock&&clock-old.clock<.35&&Math.hypot(p.x-old.px,p.y-old.py)<140){
  const mix=1-Math.exp(-11*(clock-old.clock));
  target.x=old.x+(target.x-old.x)*mix;target.y=old.y+(target.y-old.y)*mix;
 }
 cameraViews.set(canvas,{...target,clock,px:p.x,py:p.y});
 return target;
}
let hugo,hugoIdle,lucineArt,portalArt,lucineNpc;
function assets(){if(!hugo){hugo=new Image();hugo.src='town/hugo-town.png';hugoIdle=new Image();hugoIdle.src='town/hugo-idle.png';lucineArt=new Image();lucineArt.src='town/lucine-house.png';portalArt=new Image();portalArt.src='town/portal-animated.png';lucineNpc=new Image();lucineNpc.src='town/lucine-npc.png'}}
 // Nine original frames, 200 ms each. A fixed source crop keeps the feet anchored.
function hugoFrame(clock,reduced=false){return reduced||!Number.isFinite(clock)?0:Math.floor(Math.max(0,clock)*5+1e-8)%9}
function drawHugoIdle(g,img,s,clock,reduced=false){
 if(!img?.complete||img.naturalWidth!==558||img.naturalHeight!==60)return false;
 g.save();g.imageSmoothingEnabled=false;
 root.VBFeet.shadow(g,s.x,s.y,13,3);
 root.VBFeet.draw(g,img,hugoFrame(clock,reduced)*62,0,62,60,s.x,s.y);
 g.restore();return true;
}
function label(g,x,y,text){g.font='bold 12px system-ui';g.textAlign='center';g.fillStyle='#13242bdd';g.fillRect(x-text.length*3.4-5,y-14,text.length*6.8+10,18);g.fillStyle='#f6e5bb';g.fillText(text,x,y)}
// Original 41 frames at 150ms. Crop and anchor remain constant.
function portalFrame(clock,reduced=false){return reduced||!Number.isFinite(clock)?0:Math.floor(Math.max(0,clock)/.15+1e-8)%41}
function drawPortal(g,img,s,clock,reduced=false){
 if(!img?.complete||img.naturalWidth!==651||img.naturalHeight!==864)return false;
 const f=portalFrame(clock,reduced);g.save();g.imageSmoothingEnabled=false;
 g.drawImage(img,(f%7)*93,Math.floor(f/7)*144,93,144,s.x-46.5,s.y-144,93,144);g.restore();return true;
}
// The supplied GIF is a turntable of eight directions, not an idle cycle.
function guideForRole(role){return role==='mage'?{name:'Guillaume Anzalone',role:'warrior'}:{name:'Lucine Béthune',role:'mage'}}
function guideFace(s,p){const dx=p.x-s.x,dy=p.y-s.y;return Math.hypot(dx,dy)>115||Math.hypot(dx,dy)<1?0:(Math.round(Math.atan2(dx,dy)/(Math.PI/4))+8)%8}
function drawLucineNpc(g,img,s,p,clock=0){
 if(root.VBNewArt?.drawLucine(g,s,p,clock))return true;
 if(!img?.complete||img.naturalWidth!==384||img.naturalHeight!==48)return false;
 const f=guideFace(s,p);g.save();g.imageSmoothingEnabled=false;
 root.VBFeet.draw(g,img,f*48,0,48,48,s.x,s.y,1.35);g.restore();return true;
}
function drawLucineHouse(g,img){
 const {x,y,w,h}=lucineHouse;
 if(!img?.complete||img.naturalWidth!==71||img.naturalHeight!==95)return false;
 g.save();g.imageSmoothingEnabled=false;g.drawImage(img,x-w/2,y-h,w,h);g.restore();return true;
}
function draw(canvas,g,p,actors,heroArt,clock,{dummies=[],paintTraining=null,shake=0,rescues={},endgame,options={},overview=false,louis=false,maxence=false}={}){
 assets();
 const frame=overview?{w:W,h:H,dx:1,dy:1}:root.VBPresentation.surface(canvas,g,options.quality);
 const {w,h,dx,dy}=frame;
 const animated=!overview&&options.animations!==false&&!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const t=animated?clock:0,near=overview?null:stationNear(p,rescues);
 const c=overview?{scale:1,x:0,y:0}:followCamera(canvas,w,h,p,clock,animated);
 const x=Math.round((-c.x+Math.sin(t*115)*(animated?shake:0))*dx);
 const y=Math.round((-c.y+Math.cos(t*95)*(animated?shake*.75:0))*dy);
 const density=Math.min(dx,dy);
 g.imageSmoothingEnabled=false;
 g.setTransform(c.scale*density,0,0,c.scale*density,x,y);
 const lucine=available(stations[2],rescues),hugoActive=available(stations[3],rescues);
 A.drawGround(g,c,t,w,h);
 const visible=[...A.scenery(g,c,t,w,h,!dummies.length,{lucine,hugo:hugoActive,hero:p,louis}),
  ...actors.map(a=>({y:a.actor.y,draw:()=>heroArt(a.actor,a.role)}))];
 const collection=root.VBEndgameArt;
 if(endgame&&collection)for(const d of collection.displays(endgame,true)){
  if(A.onScreen(c,d.x,d.y,w,h,85))visible.push({y:d.y,draw:()=>collection.drawDisplay(g,d.id,d.x,d.y,d.complete)});
 }
 for(const d of dummies)visible.push({y:d.y,draw:()=>A.drawDummy(g,d,true)});
 function actor(s,paint,labelText=s.name,radius=12,margin=60){
  if(!A.onScreen(c,s.x,s.y,w,h,140))return;
  visible.push({y:s.y,draw:()=>{
   if(radius)root.VBFeet.shadow(g,s.x,s.y,radius,3);
   paint();
   if(near?.id===s.id&&labelText)label(g,s.x,s.y-margin,labelText);
  }});
 }
 if(maxence)actor({x:435,y:804},()=>root.VBChapterArt?.draw(g,'jester','base','south',0,435,804,.83),'Maxence');
 actor(fountain,()=>root.VBNewArt?.drawFountain(g,fountain,t),'',0);
 actor(celia,()=>root.VBNewArt?.drawCelia(g,celia,p));
 actor(flop,()=>root.VBNewArt?.drawFlop(g,flop,t,p));
 for(const s of stations){
  if(A.stations.includes(s))continue;
  if(!available(s,rescues)){
   if(s.door&&near?.id===s.id)actor(s,()=>{},s.id==='lucine'?'Maison silencieuse':'Forge fermée',0,24);
   continue;
  }
  if(s.id==='lucine')actor(s,()=>drawLucineNpc(g,lucineNpc,s,p,t),'Lucine Béthune');
  else if(s.id==='forge')actor(s,()=>{
   if(drawHugoIdle(g,hugoIdle,s,t,!animated))return;
   if(hugo.complete&&hugo.naturalWidth)root.VBFeet.draw(g,hugo,0,0,hugo.naturalWidth,hugo.naturalHeight,s.x,s.y,64/hugo.naturalHeight);
  },'Hugo',0);
  else if(s.id==='marvin'||s.id==='magicarpe')actor(s,()=>collection?.drawNpc(g,s.id==='marvin'?'marvin':'clara',s.x,s.y,t));
  else if(s.id==='portal')actor(s,()=>drawPortal(g,portalArt,s,t,!animated),'',0);
  else if(s.id==='lou')actor(s,()=>root.VBArt.drawLou(g,s,t,1),'Lou',0);
 }
 visible.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());
 root.VBAmoreArt?.air(g,c,t,w,h,options.quality);
 paintTraining?.();
 g.setTransform(1,0,0,1,0,0);
}
async function exportMap({rescues={},endgame}={}){
 assets();
 await Promise.all([
  root.VBAmoreArt.ready(),root.VBNewArt.townArtReady(),root.VBArt.louArtReady(),
  root.VBEndgameArt.townArtReady(endgame),
  ...[hugo,hugoIdle,portalArt,lucineNpc].map(img=>img.decode())
 ]);
 const canvas=root.document.createElement('canvas');
 canvas.width=W;canvas.height=H;
 draw(canvas,canvas.getContext('2d'),spawn(),[],null,0,{rescues,endgame,overview:true});
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG indisponible')),'image/png'));
}
root.VBSaintCyr={free,stationNear,nearLou,lou,stations,spawn,houseExit,allySpawn,name,zoneAt,point,camera,draw,exportMap,hugoFrame,drawHugoIdle,drawLucineHouse,lucineHouse,portalFrame,drawPortal,guideForRole,guideFace,drawLucineNpc,fountain,celia,flop,isSanctuary:A.isSanctuary,isTraining:A.isTraining};
})(globalThis);
