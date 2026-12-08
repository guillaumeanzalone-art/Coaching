(function(root){
'use strict';
const A=root.VBChapterArt,C=root.VBChapterCombat;
function circle(g,point,r,style='#ffd188'){
 g.beginPath();g.arc(point.x,point.y,r,0,Math.PI*2);g.strokeStyle=style;g.lineWidth=1.6;g.stroke();
}
function warning(g,e,now){
 const s=e.chapter;if(!s)return;
 g.save();
 if(e.hp<=0&&e.chapterKind==='magmablob'&&!e.summoned&&!s.finalBlast)circle(g,e,32,'#ffd880');
 for(const w of s.wells||[]){
  if(w.until<=now)continue;
  A.fx(g,'gas',w.x,w.y,w.radius*1.7,-now*.51,.58);
  circle(g,w,w.radius,'#e1a2ff');
 }
 const q=s.action;
 if(q){
  const elapsed=Math.max(0,now-q.at),charge=Math.min(1,elapsed/q.wait);
  const stroke=q.damageType==='darkResist'?'#dcaffc':'#ffc371';
  g.fillStyle=q.damageType==='darkResist'?'#7b38a64a':'#d552334a';g.strokeStyle=stroke;g.lineWidth=1.7;
  if(q.event==='cone'||q.event==='double'){
   const o=q.origin,angular=q.arc||.8;
   if(!q.idx){g.beginPath();g.moveTo(o.x,o.y);g.arc(o.x,o.y,q.length,q.aim-angular,q.aim+angular);g.closePath();g.fill();g.stroke();}
   else circle(g,q.pos,q.radius,stroke);
  }else if(q.event==='dash'||q.event==='beam'){
   const d=q.width||e.r*.68;g.save();g.globalAlpha=.35+charge*.17;
   g.beginPath();g.moveTo(q.origin.x,q.origin.y);g.lineTo(q.pos.x,q.pos.y);g.lineWidth=d*2;g.stroke();g.restore();
   g.beginPath();g.moveTo(q.origin.x,q.origin.y);g.lineTo(q.pos.x,q.pos.y);g.setLineDash([6,5]);g.stroke();
  }else if(q.zones){
   for(const zone of q.zones.slice(q.idx)){
    A.fx(g,'gas',zone.x,zone.y,zone.radius*1.55,elapsed*.3,.43);
    circle(g,zone,zone.radius,stroke);
    if(zone===q.zones[q.idx])circle(g,zone,Math.max(4,zone.radius*(1-charge)),stroke);
   }
  }else if(q.radius)circle(g,q.pos||q.origin,q.radius,stroke);
  else if(q.event==='blink')circle(g,q.pos,19,stroke);
 }
 g.restore();
}
function actor(g,e,now,reduced){
 const s=e.chapter,pose=C.pose(e,now),face=A.direction(s.dir);
 g.save();g.globalAlpha*=pose.alpha;
 root.VBFeet.shadow(g,e.x,e.y,e.r*.83,Math.max(2,e.r*.21));
 A.draw(g,pose.kind,pose.key,face,reduced?0:pose.frame,e.x,e.y,e.artScale);
 if(e.chapterKind==='jester'&&e.hp<=0&&now>e.chapter.deadAt+.64){
  g.globalAlpha=1;
  root.VBFeet.shadow(g,e.x+53,e.y+8,11,3);
  A.draw(g,'kaoutar','base','south-west',0,e.x+53,e.y+8,.9);
 }
 if(e.chapterKind==='portier'&&e.hp>0&&(now<s.born+s.intro||s.action?.clip==='ignite')){
  const sign=Math.cos(s.dir)>=0?1:-1;A.fx(g,'lighter',e.x+sign*17,e.y-27,15);
 }
 if(e.chapterKind==='jester'&&e.hp>0)A.fx(g,'crown',e.x,e.y-55,25);
 if(e.type!=='boss'&&e.hp>0){
  g.fillStyle='#24202b';g.fillRect(e.x-13,e.y-48,26,3);
  g.fillStyle=e.theme;g.fillRect(e.x-13,e.y-48,26*e.hp/e.max,3);
 }
 g.restore();
}
function effect(g,e,staticEffects){
 const progress=1-e.t/e.max,scale=staticEffects?1:.45+.55*Math.sin(progress*Math.PI*.65);
 return A.fx(g,e.art,e.x,e.y,e.size*scale,e.angle||0,1-progress*.55);
}
function shot(g,s){
 const key=s.chapterFx==='rock'?'rock':s.chapterFx==='blade'?'cone':s.chapterFx==='crate'?'crate':s.chapterFx==='void'?'../ui/run-art/corruption':'blast';
 if(key.startsWith('../')){
  const image=A.image(key+'.png');if(!A.ready(image))return false;
  const r=s.r*2.7;
  g.drawImage(image,Math.round(s.x-r/2),Math.round(s.y-r/2),r,r);return true;
 }
 return A.fx(g,key,s.x,s.y,s.r*3.4,Math.atan2(s.vy,s.vx));
}
root.VBChapterRender={warning,actor,effect,shot};
})(globalThis);
