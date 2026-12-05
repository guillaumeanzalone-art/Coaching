(function(root){
'use strict';
const assets={
 noe:{cell:64,foot:[62,62,63,63,63,63,63,62],actionFoot:74,frames:11,theme:'air'},
 jolan:{cell:64,foot:[63,63,63,63,63,63,63,63],actionFoot:75,frames:17,theme:'food'},
 jonathan:{cell:96,foot:[92,94,94,92,91,92,94,94]},
};
// Match the in-game roles to the supplied art with the corresponding actions.
const skins={jole:'noe',noan:'jolan',jonathan:'jonathan'};
const folder='boss-characters/';
const images={};
function load(name){return typeof root.Image==='function'?Object.assign(new root.Image(),{src:folder+name+'.webp'}):null}
for(const [id,d] of Object.entries(assets))images[id]={base:load(id),action:d.frames?load(id+'-action'):null};
const ready=(img,w,h)=>img?.complete&&img.naturalWidth===w&&img.naturalHeight===h;
const reducedMotion=()=>!!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const portrait=id=>folder+skins[id]+'-portrait.webp';
function angle(dx,dy){return (Math.round(Math.atan2(dx,dy)/(Math.PI/4))+8)%8}
function update(e,x,y,target,dt){
 const dx=e.x-x,dy=e.y-y,travel=Math.hypot(dx,dy);
 e.visualWalk=(e.visualWalk||0)+travel;
 e.visualMoving=travel>.035;
 const charge=e.cast?.step==='charge'?e.cast.zones?.[0]:null;
 if(e.twinDash)e.visualFace=angle(e.twinDash.dx,e.twinDash.dy);
 else if(charge)e.visualFace=angle(charge.dx,charge.dy);
 else if(e.cast?.kind==='jonathan-cone')e.visualFace=angle(Math.cos(e.cast.angle),Math.sin(e.cast.angle));
 else if(e.cast&&target)e.visualFace=angle(target.x-e.x,target.y-e.y);
 else if(e.visualMoving)e.visualFace=angle(dx,dy);
 else if(target&&!(e.release>0))e.visualFace=angle(target.x-e.x,target.y-e.y);
 if(e.enraged)e.visualRage=(e.visualRage||0)+dt;
}
function actionFrame(e,skin){
 const a=assets[skin],cast=e.cast,step=cast?.step;
 const wind=cast?clamp(1-cast.time/Math.max(.01,cast.max),0,1):0;
 const released=clamp(1-(e.release||0)/.24,0,1);
 if(a.theme==='air'){
  if(e.release>0)return Math.min(10,4+Math.floor(released*7));
  if(step&&root.VBTwins.isAirStep(step)&&!cast.waitingForPlanes)return Math.min(3,Math.floor(wind*4));
 }
 if(a.theme==='food'){
  if(step==='heal')return Math.min(11,Math.floor(wind*12));
  if(e.twinDash||e.release>0)return Math.min(16,14+Math.floor(released*3));
  if(step||e.enraged&&e.visualRage<.85)return Math.min(13,11+Math.floor(wind*3));
  if(e.enraged&&!e.visualMoving)return 16;
 }
 return null;
}
function pose(id,e,reduced=false){
 const skin=skins[id],d=assets[skin],face=(e.visualFace||0)%8;
 const clip=reduced?null:actionFrame(e,skin);
 const useClip=clip!==null&&ready(images[skin].action,704,Math.ceil(d.frames/8)*88);
 const cell=useClip?88:d.cell,index=useClip?clip:face,baseline=useClip?d.actionFoot:d.foot[face];
 const moving=e.visualMoving&&!reduced&&!useClip;
 const lift=moving?Math.max(0,Math.round(Math.sin((e.visualWalk||0)*.35)*2)):0;
 const thrust=id==='jonathan'&&!reduced&&e.release>0?Math.round(e.release*12):0;
 return {skin,cell,index,baseline,lift,thrust,face,useClip};
}
function draw(g,id,e,{fallen=false}={}){
 const d=pose(id,e,reducedMotion()||fallen),img=images[d.skin][d.useClip?'action':'base'];
 if(!ready(img,8*d.cell,d.useClip?Math.ceil(assets[d.skin].frames/8)*88:d.cell))return false;
 g.save();g.imageSmoothingEnabled=false;
 if(fallen){g.translate(Math.round(e.x),Math.round(e.y-11));g.rotate(id==='jole'?-Math.PI/2:Math.PI/2);g.globalAlpha=.78}
 else{
  const a=d.face*Math.PI/4;
  g.translate(Math.round(e.x+Math.sin(a)*d.thrust),Math.round(e.y+Math.cos(a)*d.thrust-d.lift));
  if(d.useClip&&d.face>=5)g.scale(-1,1);
  if(e.flash>0)g.globalAlpha=.74;
 }
 g.drawImage(img,(d.index%8)*d.cell,Math.floor(d.index/8)*d.cell,d.cell,d.cell,-d.cell/2,fallen?-d.cell/2:-d.baseline,d.cell,d.cell);
 g.restore();return true;
}
root.VBBossVisuals={assets,skins,portrait,update,pose,draw};
})(globalThis);
