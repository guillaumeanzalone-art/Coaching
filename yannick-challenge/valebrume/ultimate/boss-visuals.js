(function(root){
'use strict';
const assets={
 noe:{cell:64,foot:[62,62,63,63,63,63,63,62]},
 jolan:{cell:64,foot:[63,63,63,63,63,63,63,63]},
 jonathan:{cell:96,foot:[92,94,94,92,91,92,94,94]},
};
// Match the in-game roles to the supplied art with the corresponding actions.
const skins={jole:'noe',noan:'jolan',jonathan:'jonathan'};
const folder='boss-characters/';
const images={};
function load(name){return typeof root.Image==='function'?Object.assign(new root.Image(),{src:folder+name+'.webp'}):null}
for(const id of Object.keys(assets))images[id]=load(id);
const ready=(img,w,h)=>img?.complete&&img.naturalWidth===w&&img.naturalHeight===h;
const reducedMotion=()=>!!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const portrait=id=>folder+skins[id]+'-portrait.webp';
function angle(dx,dy){return (Math.round(Math.atan2(dx,dy)/(Math.PI/4))+8)%8}
function update(e,x,y,target){
 const dx=e.x-x,dy=e.y-y,travel=Math.hypot(dx,dy);
 e.visualWalk=(e.visualWalk||0)+travel;
 e.visualMoving=travel>.035;
 const charge=e.cast?.step==='charge'?e.cast.zones?.[0]:null;
 if(e.twinDash)e.visualFace=angle(e.twinDash.dx,e.twinDash.dy);
 else if(charge)e.visualFace=angle(charge.dx,charge.dy);
 else if(Number.isInteger(e.cast?.face))e.visualFace=e.cast.face;
 else if(e.cast?.kind==='jonathan-cone')e.visualFace=angle(Math.cos(e.cast.angle),Math.sin(e.cast.angle));
 else if(e.cast&&target)e.visualFace=angle(target.x-e.x,target.y-e.y);
 else if(e.visualMoving)e.visualFace=angle(dx,dy);
 else if(target&&!(e.release>0))e.visualFace=angle(target.x-e.x,target.y-e.y);
}
function pose(id,e,reduced=false){
 const skin=skins[id],d=assets[skin],face=(e.visualFace||0)%8;
 const {cell}=d,baseline=d.foot[face];
 const moving=id==='jonathan'&&e.visualMoving&&!reduced;
 const lift=moving?Math.max(0,Math.round(Math.sin((e.visualWalk||0)*.35)*2)):0;
 const thrust=id==='jonathan'&&!reduced&&e.release>0?Math.round(e.release*12):0;
 return {skin,cell,baseline,lift,thrust,face};
}
function draw(g,id,e){
 const d=pose(id,e,reducedMotion()),img=images[d.skin];
 if(!ready(img,8*d.cell,d.cell))return false;
 g.save();g.imageSmoothingEnabled=false;
 const a=d.face*Math.PI/4;
 g.translate(Math.round(e.x+Math.sin(a)*d.thrust),Math.round(e.y+Math.cos(a)*d.thrust-d.lift));
 if(e.flash>0)g.globalAlpha=.74;
 g.drawImage(img,d.face*d.cell,0,d.cell,d.cell,-d.cell/2,-d.baseline,d.cell,d.cell);
 g.restore();return true;
}
root.VBBossVisuals={assets,skins,portrait,update,pose,draw};
})(globalThis);
