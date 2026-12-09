(function(root){
'use strict';
const metadata=root.VBNewArtMetadata;
const ready=img=>!!(img?.complete&&img.naturalWidth>0);
const load=src=>{if(typeof root.Image!=='function')return null;const img=new root.Image();img.src=src;return img};
const images={warriorSkin:load('new-art/anzalone-v2.png'),warrior:load('new-art/anzalone.png'),lucine:load('new-art/lucine.png'),forge:load('new-art/forge.png'),fountain:load('new-art/fountain.png'),celia:load('new-art/celia.png'),flop:load('new-art/flop-idle.png'),flopCoin:load('new-art/flop-coin.png'),cave:load('new-art/room/1-10-room.png'),shore:load('new-art/shore.png')};
const amberIdleImage=load('new-art/anzalone_gelee_sud_idle.png');
let amberIdleFrame;
function amberIdle(){
 if(amberIdleFrame||!ready(amberIdleImage))return amberIdleFrame;
 const frame=root.document.createElement('canvas');
 frame.width=64;frame.height=64;
 const ctx=frame.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(amberIdleImage,0,0);
 const image=ctx.getImageData(0,0,64,64);
 const pixels=image.data;
 // The supplied PNG has a white background. Remove white connected to the edges.
 const queue=[];
 for(let i=0;i<64;i++)queue.push(i,4032+i,i*64,i*64+63);
 for(let i=0;i<queue.length;i++){
  const index=queue[i],offset=index*4;
  if(!pixels[offset+3]||pixels[offset]<250||pixels[offset+1]<250||pixels[offset+2]<250)continue;
  pixels[offset+3]=0;
  if(index%64>0)queue.push(index-1);
  if(index%64<63)queue.push(index+1);
  if(index>=64)queue.push(index-64);
  if(index<4032)queue.push(index+64);
 }
 ctx.putImageData(image,0,0);
 amberIdleFrame=frame;
 return frame;
}
const reduced=()=>!!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const directions=['south','south-east','east','north-east','north','north-west','west','south-west'];
const direction=face=>directions[(8-((Math.round(face||0)%8+8)%8))%8];
function frameAt(frames,ms,loop){
 if(!frames?.length)return null;
 const total=frames.reduce((n,f)=>n+f.durationMs,0);
 if(!Number.isFinite(ms))ms=0;
 let t=loop?((ms%total)+total)%total:Math.max(0,Math.min(total-1,ms));
 for(const f of frames){if(t<f.durationMs)return f;t-=f.durationMs}
 return frames[frames.length-1];
}
function drawFrames(g,id,kind,dir,ms,x,y,scale=1,frames=null){
 const m=metadata?.[id],img=images[id==='anzalone'?'warrior':'lucine'],info=m?.animations?.[kind]?.[dir];
 if(!info||!ready(img))return false;
 const f=frameAt(frames||info.frames,ms,info.loop&&!frames);
 if(!f)return false;
 g.save();g.imageSmoothingEnabled=false;
 if(id==='lucine'&&root.VBFeet)root.VBFeet.draw(g,img,f.x,f.y,f.w,f.h,x,y,scale,m.originPx.x);
 else g.drawImage(img,f.x,f.y,f.w,f.h,Math.round(x-m.originPx.x*scale),Math.round(y-m.originPx.y*scale),f.w*scale,f.h*scale);
 g.restore();return true;
}
const isSword=p=>p.weaponEquipped!==false&&(!p.weaponKind||p.weaponKind==='sword');
const comboFrames=Object.freeze([[0,13],[13,22],[22,36]]);
function comboInfo(p,t){
 const c=p.combo;
 if(!c||!Number.isInteger(c.stage)||c.stage<0||c.stage>2||!(c.duration>0)||t<c.at||t>=c.at+c.duration)return null;
 return c;
}
const animCounts={idle:1,walk:6,run:8,dash:6,punch:6,hook:8,uppercut:8,sword:9,kick:6};
const animSheets=Object.fromEntries(Object.keys(animCounts).map(k=>[k,load('new-art/anzalone-v3/'+(k==='sword'?'sword-clean':k)+'.webp')]));
// Only this visual profile changes when replacing a blade. The grip stays at (0,0).
const weaponLooks={
 basic:{steel:'#aebad3',light:'#edf2ef',edge:'#42435d',guard:'#cb9e64',hilt:'#644640'},
};
function drawAnchoredSword(g,p,x,y,anchor){
 const [dx,dy,angle]=anchor,look=weaponLooks[p.weaponArt?.visual]||weaponLooks.basic;
 const tint=root.VBBlops?.colors?.[p.weaponArt?.color]?.color;
 g.save();
 g.translate(Math.round(x)+dx,Math.round(y)+dy);
 g.rotate(angle);
 const px=(a,b,w,h,color)=>{g.fillStyle=color;g.fillRect(a,b,w,h)};
 px(-3,-25,7,23,look.edge);px(-2,-28,5,4,look.edge);px(-1,-30,3,2,look.edge);
 px(-2,-24,5,21,tint||look.steel);px(-1,-27,3,4,look.light);px(-2,-23,1,18,look.light);
 px(-6,-4,13,4,look.edge);px(-5,-3,11,2,look.guard);
 px(-2,0,5,7,look.edge);px(-1,0,3,6,look.hilt);px(-3,6,7,2,look.guard);
 g.restore();
}
function hasAnimation(k){const im=animSheets[k];return ready(im)&&im.naturalWidth===96*animCounts[k]&&im.naturalHeight===768}
const live=(a,t)=>a&&a.duration>0&&t>=a.at&&t<a.at+a.duration;
function animationPose(p,t,still=false){
 if(p.animAttack?.poseUntil>t)t=p.animAttack.poseAt;
 let kind='idle',face=p.face||0,progress=0;
 const a=p.animAttack,c=comboInfo(p,t),sk=p.skillArt;
 if(p.dash>0){kind='dash';face=Math.hypot(p.dx||0,p.dy||0)>.1?(Math.round(Math.atan2(-(p.dx||0),p.dy||0)/(Math.PI/4))+8)%8:face;progress=1-p.dash/(p.dashDuration||.22)}
 else if(live(a,t)){
  kind=a.kind;face=a.face??face;progress=(t-a.at)/a.duration;
  if(a.spin&&!still&&progress>.18&&progress<.87)face=(face+Math.round((progress-.18)/.69*8))%8;
 }
 else if(live(sk,t)){
  kind=isSword(p)?'sword':p.weaponKind==='gloves'?'punch':'idle';face=sk.face;
  const elapsed=t-sk.at;
  progress=elapsed/sk.duration;
  if(sk.impact)progress=elapsed<sk.impact?elapsed/sk.impact*sk.activeFrame:sk.activeFrame+(elapsed-sk.impact)/(sk.duration-sk.impact)*(1-sk.activeFrame);
 }
 else if(c&&isSword(p)){kind='sword';face=c.face;progress=(t-c.at)/c.duration}
 else if(p.attackAnim>0&&(isSword(p)||p.weaponKind==='gloves')){kind=isSword(p)?'sword':'punch';progress=1-p.attackAnim/.32}
 else if(p.moving){kind=p.running&&hasAnimation('run')?'run':'walk';progress=((p.walk||0)*(kind==='run'?.25:.20))%1}
 const row=(8-((Math.round(face||0)%8+8)%8))%8,count=animCounts[kind]||1;
 const sequence=live(a,t)&&a.kind===kind?a.frames:null,steps=sequence?.length||count;
 if(live(a,t)&&a.kind===kind&&Number.isFinite(a.impact)&&a.duration>a.impact){
  const elapsed=t-a.at,active=a.activeFrame;
  progress=elapsed<a.impact?(elapsed/a.impact)*active:active+(elapsed-a.impact)/(a.duration-a.impact)*(1-active);
 }
 const index=still?(kind==='idle'||kind==='walk'||kind==='run'?0:Math.floor(steps/2)):Math.max(0,Math.min(steps-1,Math.floor(progress*steps)));
 let bladeTilt=0;
 if(live(a,t)&&!still){
  if(a.rising)bladeTilt=Math.sin(progress*Math.PI)*.52;
  else if(a.vertical)bladeTilt=(.50-progress)*1.7;
 }
 return {kind,row,frame:sequence?.[index]??index,face,bladeTilt};
}
function drawWarriorAnimation(g,p,x,y,t){
 if(p.npcGuide||!hasAnimation('idle'))return false;
 const a=animationPose(p,t,reduced());if(!hasAnimation(a.kind))return false;
 const pose={face:a.face,bob:0,active:false,progress:0,stage:0};
 const grounds=root.VBFeet&&['idle','walk','run'].includes(a.kind);
 const bodyY=grounds?y+80-root.VBFeet.anchor(animSheets[a.kind],a.frame*96,a.row*96,96,96,48).y:y;
 const anchors=root.VBWeaponAnchors;
 const hand=isSword(p)?(anchors?.[a.kind]?.[a.row]?.[a.frame]||anchors?.idle?.[a.row]?.[0]):null;
 const anchor=hand&&a.bladeTilt?[hand[0],hand[1],hand[2]+(a.row>4?-a.bladeTilt:a.bladeTilt),hand[3]]:hand;
 if(anchor?.[3])drawAnchoredSword(g,p,x,bodyY,anchor);
 const armor=p.armorId==='ambre-armor'&&a.kind==='idle'&&a.row===0&&!p.hit?amberIdle():null;
 g.save();g.imageSmoothingEnabled=false;
 if(armor&&root.VBFeet)root.VBFeet.draw(g,armor,0,0,64,64,x,y);
 else if(armor)g.drawImage(armor,Math.round(x)-32,Math.round(y)-64);
 else g.drawImage(animSheets[a.kind],a.frame*96,a.row*96,96,96,Math.round(x)-48,Math.round(bodyY)-80,96,96);
 g.restore();
 if(anchor&&!anchor[3])drawAnchoredSword(g,p,x,bodyY,anchor);
 if(p.weaponEquipped&&p.weaponKind==='gloves'&&['idle','walk','run'].includes(a.kind))drawSkinGloves(g,p,x,y,pose);
 return true;
}
function usesCombo(p,t){const a=animationPose(p,t);if(!p.npcGuide&&a.kind==='sword'&&hasAnimation('sword'))return true;const c=comboInfo(p,t);return (!ready(images.warriorSkin)||p.npcGuide)&&ready(images.warrior)&&isSword(p)&&!!c&&direction(c.face)==='south'}
// The supplied 4x4 sheet consists of poses, not walk/attack animation frames.
// Keep the new character visible throughout combat, with a procedural weapon swing.
const skinDirections=Object.freeze([{frame:0,flip:false},{frame:4,flip:true},{frame:7,flip:false},{frame:10,flip:false},{frame:8,flip:false},{frame:9,flip:false},{frame:6,flip:false},{frame:4,flip:false}]);
function warriorSkinPose(p,t,still=false){
 const face=((Math.round(p.face||0)%8)+8)%8,base=skinDirections[face];
 const c=comboInfo(p,t),sk=p.skillArt,skill=sk&&t>=sk.at&&t<sk.at+sk.duration;
 const active=!!(c||skill||p.attackAnim>0),stage=c?.stage||0;
 let frame=base.frame,flip=base.flip,bob=0;
 if(p.hit>0){if(face===0)frame=15}
 else if(p.dash>0){if(!still)bob=-2}
 else if(active){if(face===0)frame=[11,14,12][stage];else if(face===1||face===7)frame=5}
 else if(p.moving){if(face===1||face===7)frame=Math.floor((p.walk||0)*2)%2?4:5;if(!still)bob=-Math.round((1+Math.sin((p.walk||0)*Math.PI))*1.2)}
 else if(face===0&&!still&&Math.floor(Math.max(0,t)*5)%31===29)frame=3;
 const progress=c?Math.min(1,Math.max(0,(t-c.at)/c.duration)):skill?Math.min(1,Math.max(0,(t-sk.at)/sk.duration)):Math.min(1,Math.max(0,1-(p.attackAnim||0)/.32));
 return {frame,flip,bob,active,stage,progress:still?.55:progress,face};
}
function drawSkinSword(g,p,x,y,pose){
 const angle0=pose.face*Math.PI/4+Math.PI/2,angle=pose.active?angle0+([-1.15,1.15,-2.8][pose.stage]||0)+(pose.stage===1?-1:1)*pose.progress*(pose.stage===2?5.6:2.3):pose.face>=3&&pose.face<=5?-.95:1.04;
 const side=pose.face>=1&&pose.face<=3?-1:1,handX=side*(pose.face===2||pose.face===6?8:15),handY=-22+pose.bob;
 const tint=root.VBBlops?.colors?.[p.weaponArt?.color]?.color;
 g.save();g.translate(Math.round(x+handX),Math.round(y+handY));g.rotate(angle);g.imageSmoothingEnabled=false;
 const rect=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(a,b,w,h)};
 rect(-8,-2,10,4,'#352822');rect(-7,-1,8,2,'#9b7955');rect(0,-6,3,12,'#42362b');rect(1,-5,2,10,'#c6a463');
 g.beginPath();g.moveTo(3,-3);g.lineTo(27,-3);g.lineTo(34,0);g.lineTo(27,3);g.lineTo(3,3);g.closePath();g.fillStyle='#8495a5';g.fill();g.strokeStyle='#303743';g.lineWidth=1;g.stroke();rect(4,-2,23,2,tint||'#dce8ed');
 if(p.weaponArt?.rank){g.globalAlpha=Math.min(.65,.12+p.weaponArt.rank*.035);rect(4,-4,24,1,tint||'#f1c87b')}
 g.restore();
}
function drawSkinGloves(g,p,x,y,pose){
 const angle=pose.face*Math.PI/4+Math.PI/2,dx=Math.cos(angle),dy=Math.sin(angle),reach=pose.active?Math.sin(pose.progress*Math.PI)*12:0;
 const tint=root.VBBlops?.rarity?.[p.weaponRarity||0]?.color||'#aaa9a1';
 g.save();g.imageSmoothingEnabled=false;
 for(const side of [-1,1]){
 const xx=Math.round(x-dy*side*15+dx*(6+(side===1?reach:0))),yy=Math.round(y-23+dx*side*4+dy*(4+(side===1?reach:0))+pose.bob);
 g.fillStyle='#2d2730';g.fillRect(xx-4,yy-3,9,8);g.fillStyle='#725846';g.fillRect(xx-3,yy-2,7,5);g.fillStyle=tint;g.fillRect(xx-3,yy-3,7,3);g.fillStyle='#dad3bd';g.fillRect(xx-2,yy-3,2,2);g.fillRect(xx+1,yy-3,2,2);
 }g.restore();
}
function drawWarriorSkin(g,p,x,y,t){
 if(p.npcGuide||!ready(images.warriorSkin)||images.warriorSkin.naturalWidth!==256||images.warriorSkin.naturalHeight!==256)return false;
 const pose=warriorSkinPose(p,t,reduced()),back=pose.face>=3&&pose.face<=5;
 if(back&&isSword(p))drawSkinSword(g,p,x,y,pose);
 g.save();g.translate(Math.round(x),Math.round(y+pose.bob));if(pose.flip)g.scale(-1,1);g.imageSmoothingEnabled=false;
 g.drawImage(images.warriorSkin,(pose.frame%4)*64,Math.floor(pose.frame/4)*64,64,64,-32,-62,64,64);g.restore();
 if(!back&&isSword(p))drawSkinSword(g,p,x,y,pose);
 if(p.weaponKind==='gloves')drawSkinGloves(g,p,x,y,pose);
 return true;
}
function drawWarrior(g,p,x,y,t){
 if(drawWarriorAnimation(g,p,x,y,t))return true;
 if(drawWarriorSkin(g,p,x,y,t))return true;
 if(!ready(images.warrior)||!isSword(p)||!metadata?.anzalone)return false;
 const still=reduced(),dir=direction(p.face);
 if(p.hit>0){return drawFrames(g,'anzalone','hit',dir,still?0:(.265-p.hit)*1000,x,y,1.12)}
 if(p.dash>0){const d=Number.isFinite(p.dx)&&Number.isFinite(p.dy)&&Math.hypot(p.dx,p.dy)>.1?directions[(Math.round(Math.atan2(p.dx,p.dy)/(Math.PI/4))+8)%8]:dir;return drawFrames(g,'anzalone','dash',d,still?0:(.265-p.dash)*1000,x,y,1.12)}
 const sk=p.skillArt;
 if(sk&&t>=sk.at&&t<sk.at+sk.duration&&direction(sk.face)==='south'){
   if(drawFrames(g,'anzalone',sk.kind,'south',still?Math.min(350,sk.duration*500):(t-sk.at)*1000,x,y,1.12))return true;
 }
 const c=comboInfo(p,t);
 if(c&&direction(c.face)==='south'){
  const info=metadata.anzalone.animations['combo-long'].south;
  const [a,b]=comboFrames[c.stage],fs=info.frames.slice(a,b),ms=fs.reduce((n,f)=>n+f.durationMs,0);
  if(drawFrames(g,'anzalone','combo-long','south',still?ms*.5:ms*(t-c.at)/c.duration,x,y,1.12,fs))return true;
 }
 const anim=p.moving?'walk':'idle';return drawFrames(g,'anzalone',anim,dir,still?0:t*1000,x,y,1.12);
}
function drawLucine(g,s,p,t=0){const dx=p.x-s.x,dy=p.y-s.y,face=Math.hypot(dx,dy)>115||Math.hypot(dx,dy)<1?0:(Math.round(Math.atan2(dx,dy)/(Math.PI/4))+8)%8;return drawFrames(g,'lucine','idle',directions[face],reduced()?0:t*1000,s.x,s.y,1.12)}
function drawCelia(g,s,p){if(!ready(images.celia))return false;const dx=p.x-s.x,dy=p.y-s.y,i=Math.hypot(dx,dy)>115||Math.hypot(dx,dy)<1?0:(Math.round(Math.atan2(dx,dy)/(Math.PI/4))+8)%8;g.save();g.imageSmoothingEnabled=false;if(root.VBFeet)root.VBFeet.draw(g,images.celia,i*48,0,48,48,s.x,s.y,1.35);else g.drawImage(images.celia,i*48,0,48,48,s.x-36,s.y-69,72,72);g.restore();return true}
function flopPose(s,p,t,reduce=false){
 const dx=(p?.x??s.x)-s.x,dy=(p?.y??s.y+100)-s.y,d=Math.hypot(dx,dy),face=d>115||d<1?0:(Math.round(Math.atan2(dx,dy)/(Math.PI/4))+8)%8;
 const phase=((Math.max(0,Number(t)||0)%12)+12)%12;
 return !reduce&&phase<8.2&&(d>70||face===0)?{coin:true,index:Math.min(40,Math.floor(phase*5+1e-8))}:{coin:false,index:face};
}
function drawFlop(g,s,t,p){if(!ready(images.flop))return false;const pose=flopPose(s,p,t,reduced()),coin=pose.coin&&ready(images.flopCoin);g.save();g.imageSmoothingEnabled=false;
 if(coin){const f=pose.index;g.drawImage(images.flopCoin,(f%7)*68,Math.floor(f/7)*68,68,68,s.x-51,s.y-85.5,102,102)}
 else {g.drawImage(images.flop,(pose.coin?0:pose.index)*48,0,48,48,s.x-36,s.y-70.5,72,72)}g.restore();return true}
const caveBlocks=Object.freeze([{x:29,y:132,w:57,h:20},{x:263,y:111,w:67,h:17},{x:27,y:249,w:59,h:31},{x:284,y:246,w:49,h:31},{x:253,y:369,w:75,h:29}].map(Object.freeze));
function caveRoom(room){return {...room,mapArt:'cave-v1',blocks:caveBlocks.map(b=>({...b}))}}
function caveFree(x,y,r){if(x-r<22||x+r>338||y-r<108||y+r>400)return false;return caveBlocks.every(b=>Math.hypot(x-Math.max(b.x,Math.min(x,b.x+b.w)),y-Math.max(b.y,Math.min(y,b.y+b.h)))>=r)}
const caveSlots=Object.freeze(Array.from({length:6},(_,j)=>Array.from({length:7},(_,i)=>[60+i*40,158+j*36])).flat().filter(([x,y])=>Math.hypot(x-180,y-365)>55&&caveFree(x,y,18)));
const doorPositions=Object.freeze([123.75,213.75]);
function chooseDoors(options,seed,floor,nextRequired,canReturn){
 const normal={id:'combat'},rare=options.filter(v=>['secret','pact'].includes(v.id)),other=options.filter(v=>v.id!=='combat'),n=(((seed>>>0)^Math.imul(floor,0x9e3779b1))>>>0);
 const pick=pool=>pool.length?pool[n%pool.length]:normal;
 const camille=options.find(v=>v.id==='camille'),sentinel=options.find(v=>v.variant==='sentinel');
 const advance=nextRequired?{id:nextRequired}:(camille||sentinel||pick(rare.length?rare:canReturn?options:other));
 const pair=canReturn?[{id:'return'},advance]:nextRequired?[advance,advance]:[normal,advance];
 if(!nextRequired&&camille&&sentinel)pair.splice(1,0,sentinel);
 if(n&1)pair.reverse();
 const positions=pair.length===3?[108,178,248]:doorPositions;
 return pair.map((d,i)=>({...root.VBRunUI.room(d.id,d.variant),route:['boss','checkpoint'].includes(d.id)?'combat':d.id,id:d.id,variant:d.variant,x:positions[i],y:125}));
}
function doorAt(doors,p){return doors.find(d=>Math.abs(p.x-d.x)<=11&&p.y<=130&&p.y>=105)||null}
function drawDoors(g,doors,clock){
 if(!ready(images.cave))return;
 g.save();g.imageSmoothingEnabled=false;
 for(const d of doors){
 const x=d.x-11.25;
 g.fillStyle='#141221';g.fillRect(x,30,22.5,76.6);
 for(let y=56;y<107;y+=25)g.drawImage(images.cave,80,80,16,16,x,y,22.5,25);
 const shade=g.createLinearGradient(0,30,0,85);shade.addColorStop(0,'#141221');shade.addColorStop(1,'#14122100');g.fillStyle=shade;g.fillRect(x,30,22.5,55);
 g.fillStyle=d.color;g.globalAlpha=.5;g.fillRect(Math.round(x-2),34,2,73);g.fillRect(Math.round(x+22.5),34,2,73);g.globalAlpha=1;
 const bx=Math.round(d.x)-13;
 g.fillStyle='#1b1729';g.fillRect(bx,94,26,25);g.strokeStyle=d.color;g.lineWidth=1;g.strokeRect(bx+.5,94.5,25,24);
 g.fillStyle=d.color;
 for(const [dx,dy] of [[-1,-1],[24,-1],[-1,23],[24,23]])g.fillRect(bx+dx,94+dy,3,3);
 root.VBRunUI.drawIcon(g,d.icon,bx+5,98,16);
 g.font='bold 8px system-ui, sans-serif';g.textAlign='center';g.textBaseline='middle';
 const short=d.name==='Chambre de l’Oubliée'?'L’Oubliée':d.name==='Sanctuaire interdit'?'Sanctuaire':d.name==='Retour au village'?'Retour':d.name;
 const width=Math.ceil(g.measureText(short).width)+10;
 g.fillStyle='#171723e9';g.fillRect(Math.round(d.x-width/2),119,width,13);
 g.fillStyle=d.color;g.fillText(short,d.x,126);
 }
 g.restore();
}
function drawCave(g){if(!ready(images.cave))return false;g.save();g.imageSmoothingEnabled=false;g.fillStyle='#191626';g.fillRect(0,0,360,500);g.drawImage(images.cave,0,30,360,400);g.restore();return true}
function drawForge(g,x,y,scale=1){if(!ready(images.forge))return false;g.save();g.imageSmoothingEnabled=false;g.drawImage(images.forge,12,20,121,105,x-78.5*scale,y-136*scale,157*scale,136*scale);g.restore();return true}
function drawFountain(g,s,t){if(!ready(images.fountain))return false;const f=reduced()?0:Math.floor(Math.max(0,t)/.12)%16;g.save();g.imageSmoothingEnabled=false;g.drawImage(images.fountain,f*48,0,48,48,s.x-48,s.y-90,96,96);g.restore();return true}
// PixelLab Wang tile mapping: TL=1, TR=2, BL=4, BR=8.
// Central arena is always contiguous and preserves existing portal, wave and boss spawn slots.
const wang=Object.freeze([6,5,2,3,10,1,4,13,7,14,11,0,9,8,15,12]);
let cacheKey='',cache=null;
function island(floor,seed){
 const key=floor+'|'+(seed>>>0);if(cacheKey===key&&cache)return cache;
 let state=((seed>>>0)^Math.imul(floor,0x9e3779b1))>>>0;
 const rng=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const phase=Array.from({length:8},()=>rng()*Math.PI*2);
 const wave=(v,a,b)=>.65*Math.sin(v/39+phase[a])+.35*Math.sin(v/19+phase[b]);
 const left=y=>16+15*wave(y,0,1),right=y=>344+8*wave(y,2,3);
 const top=x=>96+15*wave(x,4,5),bottom=x=>416+15*wave(x,6,7);
 const cols=23,rows=32,vertices=Array.from({length:rows+1},(_,j)=>Array.from({length:cols+1},(_,i)=>{const x=i*16,y=j*16;return +(x>=left(y)&&x<=right(y)&&y>=top(x)&&y<=bottom(x))}));
 const masks=Array.from({length:rows},(_,j)=>Array.from({length:cols},(_,i)=>vertices[j][i]+2*vertices[j][i+1]+4*vertices[j+1][i]+8*vertices[j+1][i+1]));
 const ripples=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)if(masks[j][i]===0&&rng()<.28)ripples.push({x:i*16+3+rng()*6,y:j*16+3+rng()*8,phase:rng()*Math.PI*2});
 cacheKey=key;return cache={key,vertices,masks,ripples,cols,rows};
}
function groundAt(a,x,y){const i=Math.floor(x/16),j=Math.floor(y/16);if(i<0||j<0||i>=a.cols||j>=a.rows)return false;const u=x/16-i,v=y/16-j,q=a.vertices;return q[j][i]*(1-u)*(1-v)+q[j][i+1]*u*(1-v)+q[j+1][i]*(1-u)*v+q[j+1][i+1]*u*v>=.5}
function freeIsland(floor,seed,x,y,r){const a=island(floor,seed);return [[0,0],[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]].every(([dx,dy])=>groundAt(a,x+dx*r,y+dy*r))}
function drawIslandBase(g,floor,seed,room){
 if(!ready(images.shore))return false;const a=island(floor,seed);g.save();g.imageSmoothingEnabled=false;
 for(let j=0;j<a.rows;j++)for(let i=0;i<a.cols;i++){const f=wang[a.masks[j][i]];g.drawImage(images.shore,f%4*16,Math.floor(f/4)*16,16,16,i*16,j*16,16,16)}
 // The existing solid obstacles are kept visible and collision-compatible, including resumed runs.
 for(const b of room?.blocks||[]){g.fillStyle='#414b37';g.fillRect(b.x+2,b.y+3,b.w,b.h);g.fillStyle='#657451';g.fillRect(b.x,b.y,b.w,b.h);g.fillStyle='#9da374';g.fillRect(b.x+2,b.y+2,b.w-4,4);g.fillStyle='#505c45';g.fillRect(b.x+2,b.y+b.h-5,b.w-4,3)}
 g.restore();return true;
}
function drawWater(g,floor,seed,t){if(reduced())return;const a=island(floor,seed);g.save();g.fillStyle='#a1d6ce';for(const r of a.ripples){const alpha=.05+.055*(1+Math.sin(t*1.35+r.phase))/2;g.globalAlpha=alpha;g.fillRect(Math.round(r.x+Math.sin(t*.7+r.phase)*2),Math.round(r.y),4,1)}g.restore()}
root.VBNewArt={townArtReady:()=>Promise.all([images.fountain,images.celia,images.flop,images.lucine].map(img=>img.decode())),direction,frameAt,readyWarrior:()=>ready(images.warrior),usesCombo,drawWarrior,animationPose,drawWarriorAnimation,warriorSkinPose,drawWarriorSkin,drawLucine,drawCelia,drawFlop,flopPose,caveRoom,caveFree,caveSlots,drawCave,chooseDoors,doorAt,drawDoors,caveReady:()=>ready(images.cave),drawForge,drawFountain,island,freeIsland,drawIslandBase,drawWater,shoreReady:()=>ready(images.shore)};
})(globalThis);
