/* Original procedural pixel-art silhouettes for the expansion. */
(function art(root){
'use strict';
const legacyBossKinds={35:'titan',40:'mother',45:'king',50:'watcher',55:'devourer',60:'nameless'};
const palettes={cinder:['#291b20','#593b35','#a54e37','#f18748','#ffdb83'],demon:['#2c2029','#773d3b','#b95d47','#eea269','#fff0a7'],flare:['#512b35','#b3462d','#ec7239','#ffb54e','#fff3ae'],hollow:['#1e2138','#3a4267','#6776a6','#a2b9d1','#d4f4ff'],shade:['#1a192e','#3d3158','#7663a1','#b49cda','#f0dcff'],prism:['#222a43','#455e83','#749bc5','#a6dcf3','#f0feff']};
function drawEnemy(g,e,clock,floor){const kind=e.nightmareArt||e.secret||e.expansionKind||(e.legacyChapter?legacyBossKinds[floor]:null);if(!kind&&!e.dummy)return false;g.save();g.translate(Math.round(e.x),Math.round(e.y));let c=kind==='sentinel'?['#28262c','#6a6051','#a28c65','#d7c49b','#fff1c1']:kind==='oracle'?['#2a2339','#543e66','#9577ae','#d0a6de','#ffe0f5']:palettes[kind]||palettes[floor<=45?'cinder':'shade'],[dark,mid,base,light,glow]=c;
const r=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))},p=(pts,color)=>{g.fillStyle=color;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(Math.round(x),Math.round(y)):g.moveTo(Math.round(x),Math.round(y)));g.closePath();g.fill()},oval=(x,y,rx,ry,color)=>{g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()};
const boss=(!!e.nightmareArt||!!e.secret||!!(e.legacyChapter&&legacyBossKinds[floor]))&&e.type==='boss'&&!e.dummy,bob=Math.round(Math.sin(clock*5+e.id)*2),walk=e.cast?0:Math.round(Math.sin(clock*8+e.id)*3),pulse=Math.sin(clock*5+e.id);
oval(0,1,e.r+6,5,'#12141b99');if(e.elite){g.strokeStyle='#e2b875';g.lineWidth=1;g.beginPath();g.ellipse(0,1,e.r+8,7,0,0,Math.PI*2);g.stroke()}
if(e.nightmare){g.strokeStyle='#e291b6';g.globalAlpha=.72;g.lineWidth=1;g.beginPath();g.ellipse(0,0,e.r+7,7,0,0,Math.PI*2);g.stroke();g.globalAlpha=1}if(e.flash>0)g.globalAlpha=.76;
function stone(x,y,w,h){r(x,y,w,h,dark);r(x+2,y+2,w-4,h-4,base);r(x+2,y+2,w-4,3,light);r(x+w-4,y+4,2,h-7,mid)}
function eye(x,y,w=4){r(x,y,w,2,glow)}
function crystal(x,y,w,h){p([[x,y-h],[x+w,y-h*.45],[x+w*.55,y],[x-w*.55,y],[x-w,y-h*.45]],dark);p([[x,y-h+2],[x+w-2,y-h*.45],[x,y-2],[x-w+2,y-h*.45]],base);p([[x,y-h+2],[x,y-2],[x-w+2,y-h*.45]],light);r(x-1,y-h*.55,2,h*.2,glow)}
function flame(x,y,w,h){p([[x-w,y],[x-w-2,y-h*.42],[x-w*.55,y-h*.64],[x-3,y-h*.47],[x+2,y-h],[x+w*.7,y-h*.57],[x+w,y-h*.25],[x+w-2,y]],mid);p([[x-w*.7,y-2],[x-w*.5,y-h*.43],[x+2,y-h*.73],[x+w*.65,y-h*.36],[x+w*.45,y-2]],light);p([[x-3,y-2],[x-3,y-h*.3],[x+2,y-h*.48],[x+5,y-2]],glow)}
function humanoid(hood=false){r(-9,-12+walk,7,12,dark);r(3,-12-walk,7,12,dark);r(-7,-12+walk,4,8,mid);r(4,-12-walk,4,8,base);p([[-13,-11],[-10,-33],[10,-33],[13,-11],[5,-7],[-5,-7]],dark);p([[-10,-12],[-7,-31],[7,-31],[10,-12],[0,-9]],base);r(-3,-29,6,16,mid);r(-17,-31,6,15,mid);r(11,-31,6,15,mid);if(hood){p([[-12,-33],[0,-49],[12,-33],[6,-26],[-6,-26]],dark);p([[-9,-34],[0,-45],[9,-34],[4,-28],[-4,-28]],base);r(-6,-35,12,8,dark)}else{stone(-9,-46,18,16)}eye(-6,-34);eye(2,-34)}
if(e.dummy){r(-3,-32,6,34,'#674530');r(-15,-4,30,5,'#92704b');r(-19,-29,38,5,'#a67a4c');oval(0,-29,13,15,'#3c2922');oval(0,-29,11,13,'#c6a575');oval(0,-29,7,9,'#984d3e');oval(0,-29,3,4,'#ecd6a2');r(-4,-49,8,8,'#997653')}
else if(kind==='cinder'){for(const [x,y,w,h] of [[-13,-15+walk,11,15],[3,-15-walk,11,15],[-17,-42,34,30],[-27,-35,12,21],[15,-35,12,21],[-11,-55,22,17]])stone(x,y,w,h);p([[-4,-40],[4,-33],[-2,-27],[7,-18],[1,-28],[-6,-32]],glow);eye(-7,-47);eye(3,-47);r(-20,-32,3,6,light);r(18,-29,3,6,light)}
else if(kind==='demon'){humanoid();p([[-9,-43],[-17,-56],[-4,-48]],dark);p([[9,-43],[17,-56],[4,-48]],dark);p([[-12,-26],[-26,-37],[-20,-13],[-13,-16]],mid);p([[12,-26],[26,-37],[20,-13],[13,-16]],mid);p([[9,-9],[21,-5],[27,-14],[24,-1],[13,1]],light)}
else if(kind==='flare'){g.translate(0,bob-5);flame(0,-5,15,36);flame(-15,-4,4,13);flame(15,-7,4,12);eye(-6,-19);eye(3,-19)}
else if(kind==='hollow'){humanoid();crystal(0,-14,8,22);stone(-21,-37,11,21);stone(10,-37,11,21);crystal(-16,-32,5,12);crystal(16,-32,5,12)}
else if(kind==='shade'){g.translate(0,bob);p([[-15,-3],[-10,-28],[-12,-40],[0,-55],[12,-40],[10,-28],[15,-3],[5,-10],[0,-1],[-5,-10]],dark);p([[-11,-6],[-7,-30],[-8,-39],[0,-48],[8,-39],[7,-30],[11,-6],[0,-15]],base);r(-7,-39,14,9,dark);eye(-5,-36,3);eye(2,-36,3);p([[9,-14],[23,-29],[20,-13],[12,-9]],light)}
else if(kind==='prism'){g.translate(0,bob-5);crystal(0,-3,15,38);crystal(-20,-8,5,15);crystal(20,-8,5,15);r(-4,-23,8,5,dark);eye(-3,-22,6)}
else if(boss){g.scale(1.35,1.35);
 if(kind==='sentinel'){for(const [x,y,w,h] of [[-13,-15,11,15],[3,-15,11,15],[-16,-43,32,31],[-11,-58,22,18]])stone(x,y,w,h);p([[-23,-42],[-12,-35],[-13,-11],[-23,-3],[-33,-12],[-34,-35]],dark);p([[-23,-38],[-15,-32],[-16,-12],[-23,-7],[-30,-14],[-30,-32]],light);crystal(-23,-14,5,16);r(17,-48,5,47,mid);r(12,-52,15,7,base);eye(-7,-47);eye(3,-47);crystal(0,-18,6,16)}
 else if(kind==='oracle'){g.translate(0,bob);p([[-25,-2],[-16,-35],[-12,-45],[0,-61],[12,-45],[16,-35],[25,-2],[0,-12]],dark);p([[-20,-5],[-11,-36],[0,-56],[11,-36],[20,-5],[0,-16]],base);oval(0,-42,10,8,dark);eye(-6,-42,12);crystal(0,-15,8,21);for(let i=0;i<3;i++){const a=i*2.094+clock*.8;crystal(Math.cos(a)*31,-26+Math.sin(a)*9,5,17)}}
 else if(kind==='titan'){for(const [x,y,w,h] of [[-14,-16,12,16],[3,-16,12,16],[-20,-44,40,31],[-30,-39,13,24],[17,-39,13,24],[-13,-59,26,19]])stone(x,y,w,h);flame(0,-42,10,18);eye(-8,-49,5);eye(3,-49,5)}
 else if(kind==='mother'){p([[-26,-2],[-16,-37],[-10,-45],[10,-45],[16,-37],[26,-2]],dark);flame(0,-2,23,53);stone(-10,-60,20,20);eye(-6,-49);eye(2,-49);flame(-26,-13,7,30);flame(26,-13,7,30)}
 else if(kind==='king'){humanoid();p([[-12,-46],[-15,-61],[-5,-55],[0,-65],[5,-55],[15,-61],[12,-46]],light);r(-14,-49,28,4,glow);p([[15,-6],[15,-55],[21,-67],[25,-55],[22,-6]],dark);p([[17,-17],[18,-55],[21,-63],[23,-55],[20,-17]],glow)}
 else if(kind==='watcher'){g.translate(0,bob);crystal(0,-4,22,61);oval(0,-33,14,10,dark);oval(0,-33,10,6,light);oval(0,-33,4,5,glow);for(let i=0;i<5;i++){const a=i*6.283/5+clock*.4;crystal(Math.cos(a)*33,-21+Math.sin(a)*10,5,14)}}
 else if(kind==='devourer'){p([[-29,-8],[-24,-30],[-14,-48],[0,-57],[14,-48],[24,-30],[29,-8],[13,0],[-13,0]],dark);p([[-25,-9],[-21,-30],[-12,-44],[12,-44],[21,-30],[25,-9]],base);oval(0,-25,17,15,dark);for(let i=-12;i<=12;i+=6){p([[i-2,-38],[i+3,-38],[i,-31]],glow);p([[i-2,-12],[i+3,-12],[i,-19]],light)}eye(-13,-43);eye(9,-43)}
 else{p([[-26,0],[-18,-35],[-13,-49],[0,-66],[13,-49],[18,-35],[26,0],[10,-8],[0,2],[-10,-8]],dark);p([[-20,-5],[-13,-36],[0,-60],[13,-36],[20,-5],[0,-19]],mid);r(-11,-43,22,15,dark);eye(-7,-37,4);eye(3,-37,4);crystal(0,-12,8,18);g.strokeStyle=glow;g.globalAlpha=.45+.15*pulse;g.beginPath();g.arc(0,-40,34,Math.PI,Math.PI*2);g.stroke()}
}
g.restore();g.save();g.translate(Math.round(e.x),Math.round(e.y));if(!boss&&!e.dummy){const h=kind==='cinder'?63:kind==='shade'?61:kind==='hollow'?56:51;if(e.hp<e.max||e.flash>0||e.cast){r(-16,-h,32,4,'#16171c');r(-15,-h+1,30*Math.max(0,e.hp/e.max),2,e.elite?'#e1ba76':'#da8875')}if(e.cast){r(-1,-h-9,2,5,'#ffb56e');r(-1,-h-2,2,2,'#ffb56e')}}if(e.burnUntil>clock)r(-e.r,-5,3,3,'#ff8b45');if(e.poisonUntil>clock)r(e.r-2,-5,3,3,'#9bdb71');g.restore();return true}
const louIdle=new Image();let louIdleReady=false;louIdle.onload=()=>{louIdleReady=louIdle.naturalWidth===256&&louIdle.naturalHeight===256};louIdle.src='lou/idle-v3.png';
function louIdleFrame(clock,reduced=false){return reduced?0:Math.floor(Math.max(0,Number(clock)||0)*6+1e-8)%16}
const npcs={lou:{hair:'#674039',robe:'#ad664d',trim:'#f1ca8f',skin:'#e3ae89'},forge:{hair:'#a77c63',robe:'#665c53',trim:'#cb9c63',skin:'#dcb69b'},paragon:{hair:'#d1c2d7',robe:'#73538c',trim:'#d7b6f6',skin:'#e4c4ae'}};
// Kept for older callers, with matched canvas/backing ratios in the standard renderer.
function louPixelAspect(canvas){const sx=canvas?.clientWidth/canvas?.width,sy=canvas?.clientHeight/canvas?.height;return Number.isFinite(sx)&&sx>0&&Number.isFinite(sy)&&sy>0?sy/sx:1}
function drawLou(g,s,clock,aspect=1){
 if(!louIdleReady)return false;
 const reduced=!!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const frame=louIdleFrame(s.moving?clock*1.6:clock,reduced);
 const lift=s.moving&&!reduced?Math.abs(Math.round(Math.sin(clock*20)*2)):0;
 g.save();g.translate(Math.round(s.x),Math.round(s.y));g.fillStyle='#21191a88';g.beginPath();g.ellipse(0,0,11,3,0,0,Math.PI*2);g.fill();
 g.scale(s.direction===-1?-aspect:aspect,1);g.imageSmoothingEnabled=false;
 if(root.VBFeet)root.VBFeet.draw(g,louIdle,(frame%4)*64,Math.floor(frame/4)*64,64,64,0,-lift);
 else g.drawImage(louIdle,(frame%4)*64,Math.floor(frame/4)*64,64,64,-32,-63-lift,64,64);
 g.restore();return true;
}
function drawStation(g,s,clock,near=false){g.save();g.translate(s.x,s.y);const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))},poly=(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()},oval=(x,y,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()};
if(near){g.strokeStyle='#e7d0a5';g.lineWidth=1;g.beginPath();g.ellipse(0,0,21,9,0,0,Math.PI*2);g.stroke()}
if(s.id==='lou'&&drawLou(g,{x:0,y:0},clock,louPixelAspect(g.canvas))){g.fillStyle=s.color;g.font='bold 9px system-ui';g.textAlign='center';g.fillText(s.name,0,-70);g.restore();return}
if(npcs[s.id]){const n=npcs[s.id];oval(0,0,12,4,'#271d1c99');r(-7,-8,5,8,'#2e2527');r(2,-8,5,8,'#2e2527');poly([[-11,-8],[-8,-29],[8,-29],[11,-8],[0,-4]],'#382a30');poly([[-8,-9],[-6,-27],[6,-27],[8,-9],[0,-6]],n.robe);r(-3,-27,6,20,n.trim);r(-13,-25,5,12,n.robe);r(8,-25,5,12,n.robe);r(-13,-15,4,4,n.skin);r(9,-15,4,4,n.skin);r(-8,-44,16,15,n.hair);r(-6,-40,12,11,n.skin);r(-5,-36,3,2,'#48333b');r(2,-36,3,2,'#48333b');r(-8,-43,16,4,n.hair);if(s.id==='lou'){poly([[-11,-42],[0,-51],[11,-42]],n.robe);r(-10,-43,20,3,n.trim);r(-12,-19,6,7,'#a37b45')}else if(s.id==='forge'){r(-7,-31,14,7,n.hair);r(15,-32,4,25,'#8e6e4a');r(11,-35,12,7,'#a7a5a0');r(12,-34,10,2,'#dad1c0')}else{r(16,-44,3,43,'#927752');oval(17,-45,5,6,'#ad80db');oval(17,-46,2,3,'#f4dbff')}}
else if(s.id==='magicarpe'){oval(0,-5,25,11,'#443a35');oval(0,-8,22,10,'#7b9b9f');oval(0,-9,18,7,'#324e5e');let x=Math.sin(clock*1.5)*9;oval(x,-9,8,4,'#e1aa54');poly([[x-6,-9],[x-13,-15],[x-13,-4]],'#b86d48');r(x+4,-11,2,2,'#3c2922')}
else if(s.id==='training'){r(-3,-28,6,29,'#73513b');r(-14,-3,28,4,'#a17a50');r(-16,-28,32,5,'#aa8459');oval(0,-25,11,13,'#c7aa7a');oval(0,-25,7,9,'#984d3e');oval(0,-25,3,4,'#ead2a0')}
else if(s.id==='portal'){r(-22,-45,44,45,'#332e35');r(-19,-42,38,40,'#74736b');r(-14,-38,28,36,'#273b3b');oval(0,-20,11,15,'#527c72');oval(0,-20,7,12,'#8ac9aa');r(-23,-4,46,5,'#a18a62')}
else if(s.id==='exit'){r(-20,-8,40,9,'#49362d');r(-19,-7,38,5,'#a98959')}
g.fillStyle=s.color;g.font='bold 9px system-ui';g.textAlign='center';g.fillText(s.name,0,s.id==='magicarpe'?-24:s.id==='exit'?-12:-55);g.restore()}
function drawPet(g,p,clock,d){if(!d)return;const x=Math.round(Math.max(28,Math.min(332,p.x+17))),y=Math.round(Math.max(120,Math.min(390,p.y+9))),b=Math.round(Math.sin(clock*6)*2);g.save();g.translate(x,y);const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},poly=(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};g.fillStyle='#151a1d99';g.beginPath();g.ellipse(0,0,9,3,0,0,Math.PI*2);g.fill();g.translate(0,b);if(p.petRank>=3){g.strokeStyle=d.color;g.lineWidth=1;g.globalAlpha=.6;g.beginPath();g.ellipse(0,-6,12,10,0,0,Math.PI*2);g.stroke();g.globalAlpha=1}if(p.petRank>=5){g.scale(1.25,1.25);r(-2,-24,4,4,'#ffe9a4');r(-10,-19,2,2,d.color);r(9,-19,2,2,d.color)}if(d.stat==='heal'){poly([[-8,-2],[-8,-9],[-4,-13],[4,-13],[8,-9],[8,-2]],'#334a32');poly([[-6,-3],[-6,-8],[-3,-11],[3,-11],[6,-8],[6,-3]],d.color);r(-3,-8,2,3,'#28382a');r(2,-8,2,3,'#28382a');r(-1,-16,3,5,'#c2de96')}else if(d.stat==='damage'){poly([[-7,-1],[-9,-9],[-4,-15],[-1,-10],[3,-20],[8,-10],[7,-2]],'#813c36');poly([[-5,-2],[-5,-9],[2,-16],[5,-8],[5,-2]],d.color);r(-3,-6,6,3,'#fff0af')}else{poly([[0,-22],[9,-11],[0,-2],[-9,-11]],'#604986');poly([[0,-19],[6,-11],[0,-5],[-6,-11]],d.color);r(-1,-15,2,6,'#f3eaff')}g.restore()}
function drawWeapon(g,p,x,y){const k=p.weaponKind,angle=Math.atan2(p.fy||0,p.fx||0),swing=p.attackAnim>0?Math.sin(p.attackAnim/.32*Math.PI):0;g.save();g.translate(x+Math.cos(angle)*9,y-20+Math.sin(angle)*5);g.rotate(angle+(k==='axe'?-.8+swing*1.6:k==='dagger'?.3*swing:0));const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},poly=(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};if(k==='dagger'){for(const off of [-5,5]){r(-4,off-1,8,3,'#79573d');poly([[3,off-3],[15,off],[3,off+3]],'#cbdce9');r(1,off-4,2,8,'#9b7955')}}else if(k==='axe'){r(-10,-2,31,4,'#78533a');poly([[14,-11],[25,-9],[28,0],[25,9],[14,11],[17,0]],'#c1b6a1');r(22,-6,3,12,'#e1d6be')}else if(k==='spear'){r(-15,-1,43,3,'#9b754e');poly([[25,-5],[38,0],[25,5]],'#d2e0eb');r(25,-2,6,4,'#9daebd')}else if(k==='crossbow'){r(-8,-3,25,6,'#916b4a');r(1,-13,4,26,'#b8c5c6');g.strokeStyle='#e2d2b2';g.lineWidth=1;g.beginPath();g.moveTo(3,-13);g.lineTo(-5,0);g.lineTo(3,13);g.stroke();r(9,-1,14,2,'#dbe8f0')}g.restore()}
function drawGearAura(g,p,x,y,clock){const rarity=Math.max(p.weaponRarity||0,p.armorRarity||0),color=root.VBBlops?.rarity[rarity]?.color;if(!color||rarity<2)return;const t=root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?0:clock;g.save();if(p.armorRarity>=2){g.strokeStyle=root.VBBlops.rarity[p.armorRarity].color;g.globalAlpha=.5;g.lineWidth=1;g.beginPath();g.ellipse(x,y+1,13+(p.armorRarity>=4?3:0),4,0,0,Math.PI*2);g.stroke();if(p.armorRarity>=4){g.fillStyle=g.strokeStyle;g.fillRect(x-11,y-26,3,3);g.fillRect(x+8,y-26,3,3)}}if(p.weaponRarity>=2){const a=Math.atan2(p.fy||0,p.fx||0),wx=x+Math.cos(a)*15,wy=y-20+Math.sin(a)*8;g.fillStyle=root.VBBlops.rarity[p.weaponRarity].color;g.globalAlpha=.75;for(let i=0;i<Math.min(5,p.weaponRarity);i++){const angle=t*3+i*6.283/p.weaponRarity;g.fillRect(Math.round(wx+Math.cos(angle)*8),Math.round(wy+Math.sin(angle)*9),p.weaponRarity>=4?2:1,2)}}if(rarity===5){g.strokeStyle=color;g.globalAlpha=.65;g.beginPath();g.ellipse(x,y,18,6,0,0,Math.PI*2);g.stroke()}g.restore()}
// Cosmetic three-strike combo: never changes attack damage, range, cooldown or position.
const warriorIdle=new Image(),warriorCombo=new Image();
warriorIdle.src='heroes/anzalone-idle.png';warriorCombo.src='heroes/anzalone-combo.png';
const validIdle=img=>img?.complete&&img.naturalWidth===476&&img.naturalHeight===408;
const validCombo=img=>img?.complete&&img.naturalWidth===360&&img.naturalHeight===270;
function swordHero(p){return !p.weaponKind||p.weaponKind==='sword'}
function startWarriorCombo(p,clock,duration,length=3){
 const prior=p.combo,continuous=prior&&clock>=prior.at&&clock<=prior.at+prior.duration+.12;
 p.combo={stage:continuous?(prior.stage+1)%Math.max(1,Math.min(3,length)):0,at:clock,duration:Math.max(.05,Number.isFinite(duration)?duration:.69),face:p.face||0};
 return p.combo.stage;
}
function warriorComboFrame(p,clock,reduced=false){
 const q=p.combo;if(!q||!Number.isFinite(q.at)||!Number.isFinite(q.duration)||q.duration<=0||!Number.isInteger(q.stage)||q.stage<0||q.stage>2||!Number.isFinite(clock))return null;
 const t=(clock-q.at)/q.duration;if(t<0||t>=1||q.stage===2&&t>=.86)return null;
 if(reduced)return [2,5,10][q.stage];
 const frames=[[0,1,2,3],[4,5,6,6],[7,8,9,10,11]][q.stage];
 return frames[Math.min(frames.length-1,Math.floor(t/(q.stage===2?.86:1)*frames.length))];
}
function drawNewWarrior(g,p,x,y,clock,idle=warriorIdle,combo=warriorCombo,reduced=!!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
 if(!swordHero(p))return false;
 const frame=validCombo(combo)?warriorComboFrame(p,clock,reduced):null;
 if(frame===null&&!validIdle(idle)&&!validCombo(combo))return false;
 const face=frame!==null?p.combo.face:p.face,flip=face>=1&&face<=3;
 g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.imageSmoothingEnabled=false;
 if(frame!==null){g.drawImage(combo,(frame%4)*90,Math.floor(frame/4)*90,90,90,-40.5,-69.3,81,81)}
 else if(validIdle(idle)){const f=reduced?0:Math.floor(Math.max(0,clock)*5+1e-8)%41,bob=p.moving&&!reduced?Math.round(Math.sin((p.walk||0)*Math.PI/2)*1.5):0;g.drawImage(idle,(f%7)*68,Math.floor(f/7)*68,68,68,-39.1,-65.55+bob,78.2,78.2)}
 else g.drawImage(combo,0,0,90,90,-40.5,-69.3,81,81);
 g.restore();return true;
}
root.VBArt={louArtReady:()=>louIdle.decode(),drawEnemy,drawStation,drawPet,drawWeapon,drawGearAura,drawLou,louPixelAspect,louIdleFrame,startWarriorCombo,warriorComboFrame,drawNewWarrior,comboReady:()=>validCombo(warriorCombo)};
})(globalThis);
