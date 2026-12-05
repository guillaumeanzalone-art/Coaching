(function createHub(root){
'use strict';
const A=root.VBAmore,{W,H}=A;
const P=A.landmarks,lucineHouse=Object.freeze(P.lucine),blocks=A.footprints;
const fountain=Object.freeze(P.fountain),celia=Object.freeze({id:'celia',name:'Célia',x:450,y:378,r:10,approach:{x:450,y:406}}),flop=Object.freeze({id:'flop',name:'Flop',x:578,y:391,r:10,approach:{x:578,y:425}});
const stations=Object.freeze([
 {id:'portal',name:'Donjon Ultime',...P.portal,r:23,color:'#a8e8d7',approach:{x:510,y:261}},
 {id:'lou',name:'Lou',x:361,y:304,r:10,color:'#e4c08a',approach:{x:369,y:335}},
 {id:'lucine',name:'Maison de Lucine',x:197,y:330,r:11,color:'#e0c3ff',approach:{x:197,y:359},door:{x:229,y:326}},
 {id:'forge',name:'Hugo',x:961,y:382,r:11,color:'#f2c78e',approach:{x:962,y:414},door:{x:955,y:372}},
 {id:'magicarpe',name:'Magicarpe · Rebirth',x:525,y:725,r:15,color:'#b3e9ee',approach:{x:525,y:697}},
 ...A.stations,
]);
const lou=stations[1],spawn=()=>({x:510,y:477}),houseExit=()=>({x:510,y:270}),point=(_id,x,y)=>({x,y});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function free(x,y,r=9,rescues){if(!Number.isFinite(x)||!Number.isFinite(y))return false;const rad=Math.max(1,Math.min(24,r));if(stations.some(s=>s.r&&(s.id!=='lou'||!rescues||rescues.lou?.done)&&Math.hypot(s.x-x,s.y-y)<s.r+rad)||[celia,flop].some(s=>Math.hypot(s.x-x,s.y-y)<s.r+rad))return false;if(((x-fountain.x)/(42+rad))**2+((y-(fountain.y-31))/(31+rad))**2<1)return false;return [[0,0],[rad,0],[-rad,0],[0,rad],[0,-rad],[rad*.707,rad*.707],[-rad*.707,rad*.707],[rad*.707,-rad*.707],[-rad*.707,-rad*.707]].every(([dx,dy])=>{const a=x+dx,b=y+dy;return A.terrain(a,b)&&!blocks.some(([x1,y1,x2,y2])=>a>=x1&&a<=x2&&b>=y1&&b<=y2)})}
function stationNear(p,rescues){return [...stations,celia,flop].filter(s=>s.id!=='lou'||!rescues||root.VBRescues?.unlocked(rescues,'lou')).map(s=>({s,d:Math.min(Math.hypot(s.x-p.x,s.y-p.y),s.door?Math.hypot(s.door.x-p.x,s.door.y-p.y):Infinity)})).filter(a=>a.d<=52).sort((a,b)=>a.d-b.d)[0]?.s||null}
function nearLou(p){return stationNear(p)?.id==='lou'}
function allySpawn(p){for(const [dx,dy] of [[22,0],[-22,0],[0,22],[0,-22]])if(free(p.x+dx,p.y+dy))return {x:p.x+dx,y:p.y+dy};return spawn()}
function zoneAt(p){return p.x>=0&&p.x<W&&p.y>=0&&p.y<H?'island':null}
function name(p){
 if(A.isTraining(p))return 'Town of Amore · Arène';
 if(A.isSanctuary(p))return 'Town of Amore · Sanctuaire';
 if(p.x>835)return 'Town of Amore · Quartier des Forges';
 if(p.x<350&&p.y<480)return 'Town of Amore · Rue des Maisons';
 if(p.y<297)return 'Town of Amore · Seuil du Donjon';
 if(p.y>650)return 'Town of Amore · Jetée de Magicarpe';
 return 'Town of Amore · Place de la Fontaine';
}
function camera(w,h,p){const scale=Math.max(.6,Math.min(1.25,w/427,h/520));return {id:'island',scale,x:W*scale<=w?(W*scale-w)/2:clamp(p.x*scale-w/2,0,W*scale-w),y:H*scale<=h?(H*scale-h)/2:clamp(p.y*scale-h*.52,0,H*scale-h)}}
let hugo,hugoIdle,lucineArt,portalArt,lucineNpc;
function assets(){if(!hugo){hugo=new Image();hugo.src='town/hugo-town.png';hugoIdle=new Image();hugoIdle.src='town/hugo-idle.png';lucineArt=new Image();lucineArt.src='town/lucine-house.png';portalArt=new Image();portalArt.src='town/portal-animated.png';lucineNpc=new Image();lucineNpc.src='town/lucine-npc.png'}}
 // Nine original frames, 200 ms each. A fixed source crop keeps the feet anchored.
function hugoFrame(clock,reduced=false){return reduced||!Number.isFinite(clock)?0:Math.floor(Math.max(0,clock)*5+1e-8)%9}
function drawHugoIdle(g,img,s,clock,reduced=false){
 if(!img?.complete||img.naturalWidth!==558||img.naturalHeight!==60)return false;
 g.save();g.imageSmoothingEnabled=false;g.fillStyle='#18261c66';g.beginPath();g.ellipse(s.x,s.y,15,4,0,0,Math.PI*2);g.fill();
 g.drawImage(img,hugoFrame(clock,reduced)*62,0,62,60,s.x-25,s.y-60,62,60);g.restore();return true;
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
 g.drawImage(img,f*48,0,48,48,s.x-36,s.y-69,72,72);g.restore();return true;
}
function drawLucineHouse(g,img){
 const {x,y,w,h}=lucineHouse;
 if(!img?.complete||img.naturalWidth!==71||img.naturalHeight!==95)return false;
 g.save();g.imageSmoothingEnabled=false;g.drawImage(img,x-w/2,y-h,w,h);g.restore();return true;
}
function building(g,x,y,w,h,kind){
 const forge=kind==='forge',roof=forge?'#67463b':'#514363',edge=forge?'#382b2b':'#312c46';
 const rect=(a,b,c,d,k)=>{g.fillStyle=k;g.fillRect(Math.round(a),Math.round(b),Math.round(c),Math.round(d))};
 const poly=(pts,k)=>{g.fillStyle=k;g.beginPath();pts.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fill()};
 rect(x-w/2-5,y-7,w+10,12,'#29352766');
 rect(x-w/2,y-h*.62,w,h*.62,'#584838');rect(x-w/2+4,y-h*.62+3,w-8,h*.62-6,forge?'#b18b5d':'#bb9c91');
 for(let i=0;i<4;i++){rect(x-w/2+5,y-h*.58+i*12,w-10,2,'#765c53')}
 poly([[x-w/2-8,y-h*.58],[x,y-h-15],[x+w/2+8,y-h*.58]],edge);
 poly([[x-w/2-3,y-h*.61],[x,y-h-9],[x+w/2+3,y-h*.61]],roof);
 for(let i=1;i<5;i++){const f=i/5,yy=y-h-9+(h*.39+9)*f,ww=(w/2+3)*f;rect(x-ww,yy,ww*2,2,forge?'#95664a':'#827398')}
 rect(x-12,y-39,24,39,'#3a3031');rect(x-8,y-35,16,35,'#684d40');rect(x+4,y-15,3,3,'#e4c584');
 for(const off of [-w*.32,w*.32]){rect(x+off-10,y-45,20,20,'#41333b');rect(x+off-7,y-42,14,14,forge?'#e7a24a':'#c3a7e8');rect(x+off-1,y-42,2,14,'#5d4850')}
 if(forge){rect(x+w*.29,y-h-6,16,30,'#52423d');rect(x+w*.27,y-h-9,22,6,'#806257')}
 label(g,x,y-h-24,forge?'Forge de Hugo':'Maison de Lucine');
}
function draw(canvas,g,p,actors,heroArt,clock,{dummies=[],paintTraining=null,shake=0,rescues={}}={}){
 assets();const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(root.devicePixelRatio||1,2),cw=Math.round(w*dpr),ch=Math.round(h*dpr);
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#377069';g.fillRect(0,0,w,h);
 const motion=root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?0:clock;
 const c=camera(w,h,p),impulse=motion?shake:0,near=stationNear(p,rescues);
 g.save();g.translate(-c.x+Math.sin(motion*115)*impulse,-c.y+Math.cos(motion*95)*impulse*.75);
 g.scale(c.scale,c.scale);g.imageSmoothingEnabled=false;
 A.drawGround(g,c,motion,w,h);
 const visible=[...A.scenery(g,c,motion,w,h,!dummies.length),...actors.map(a=>({y:a.actor.y,draw:()=>heroArt(a.actor,a.role)}))];
 for(const d of dummies)visible.push({y:d.y,draw:()=>A.drawDummy(g,d,true)});
 visible.push({y:lucineHouse.y,draw:()=>{if(!drawLucineHouse(g,lucineArt))building(g,P.lucine.x,P.lucine.y,94,83,'lucine')}},{y:P.forge.y,draw:()=>{if(!root.VBNewArt?.drawForge(g,P.forge.x,P.forge.y,.78))building(g,P.forge.x,P.forge.y,122,98,'forge')}});
 visible.push({y:fountain.y,draw:()=>{if(!root.VBNewArt?.drawFountain(g,fountain,clock)){g.fillStyle='#748b82';g.beginPath();g.ellipse(fountain.x,fountain.y-31,42,31,0,0,Math.PI*2);g.fill()}}},{y:celia.y,draw:()=>{root.VBNewArt?.drawCelia(g,celia,p)}},{y:flop.y,draw:()=>{root.VBNewArt?.drawFlop(g,flop,clock,p)}});
 for(const s of stations){
  if(A.stations.includes(s))continue;
  if(s.id==='lou'&&!root.VBRescues?.unlocked(rescues,'lou'))continue;
  if((s.id==='lucine'||s.id==='forge')&&!root.VBRescues?.unlocked(rescues,s.id==='forge'?'hugo':'lucine')){
   visible.push({y:s.y,draw:()=>{
    if(near?.id===s.id)label(g,s.door.x,s.door.y-14,s.id==='lucine'?'Maison silencieuse':'Forge fermée');
   }});continue;
  }
  visible.push({y:s.y,draw:()=>{
   if(s.id==='lucine'){
    drawLucineNpc(g,lucineNpc,s,p,clock);
    if(near?.id===s.id)label(g,s.x,s.y-76,'Lucine Béthune');return;
   }
   if(s.id==='forge'&&drawHugoIdle(g,hugoIdle,s,clock,!!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)){if(near?.id===s.id)label(g,s.x,s.y-65,'Hugo');return}
   if(s.id==='forge'&&hugo.complete&&hugo.naturalWidth){const h=64,w=h*hugo.naturalWidth/hugo.naturalHeight;g.drawImage(hugo,s.x-w/2,s.y-h,w,h);if(near?.id===s.id)label(g,s.x,s.y-h-9,'Hugo');return}
   if(s.id==='portal'){if(drawPortal(g,portalArt,s,clock,!!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)){return}g.save();g.translate(s.x,s.y);g.scale(1.65,1.65);root.VBArt.drawStation(g,{...s,x:0,y:0},clock,near?.id===s.id);g.restore();return}
   const active=near?.id===s.id;
   root.VBArt.drawStation(g,active?s:{...s,name:''},clock,active);
  }});
 }
 visible.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());paintTraining?.();g.restore();g.setTransform(1,0,0,1,0,0);
}
root.VBSaintCyr={free,stationNear,nearLou,lou,stations,spawn,houseExit,allySpawn,name,zoneAt,point,camera,draw,hugoFrame,drawHugoIdle,drawLucineHouse,lucineHouse,portalFrame,drawPortal,guideForRole,guideFace,drawLucineNpc,fountain,celia,flop,isSanctuary:A.isSanctuary,isTraining:A.isTraining};
})(globalThis);
