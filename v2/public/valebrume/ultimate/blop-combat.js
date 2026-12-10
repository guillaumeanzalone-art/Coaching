(function(root){
'use strict';
const pve=root.VBChapterPve;
const normal={rose:{range:100,speed:115,count:1},orange:{range:90,speed:144,count:1},ambre:{range:100,speed:105,count:2},cyan:{range:163,speed:133,count:2},bleu:{range:149,speed:120,count:2},vert:{range:105,speed:117,count:1},violet:{range:135,speed:128,count:2},rouge:{range:120,speed:140,count:2}};
const names={splash:'Splash gélatineux',rain:'Pluie de Blops empoisonnés',charge:'Triple charge',jump:'Saut et reproduction',waves:'Déluge royal',realm:'Royaume empoisonné',royalCharge:'Charge royale',royalJump:'Reproduction massive',guard:'Protection royale',burst:'Explosion du royaume'};
const violetOrder=[['splash','rain','charge','jump'],['rain','charge','jump','splash'],['jump','splash','charge','rain'],['charge','rain','jump','splash']];
const kingOrder=[['waves','realm','royalCharge','royalJump'],['guard','realm','royalCharge','royalJump','waves'],['royalJump','royalCharge','waves','realm','guard'],['burst','royalCharge','guard','realm','royalJump','waves']];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const tone=id=>root.VBBlops.colors[id].color;
const victims=a=>a.targets().filter(t=>t.hp>0);
const zone=(x,y,radius)=>({kind:'circle',x,y,radius});
const stage=e=>pve.rank(e)+1;
const airborne=e=>e.cast?.kind==='gel-jump'&&e.cast.time>e.cast.max*.1&&e.cast.time<e.cast.max*.83;
function cast(e,kind,duration,fields){e.cast={kind,time:duration,max:duration,gel:e.blop,...fields};return e.cast}
function spray(e,a,direction,{count=1,spread=.23,speed=125,damage=e.damage,r=5}={}){
 for(let i=0;i<count;i++){
  const t=direction+(i-(count-1)/2)*spread;
  a.shots().push({x:e.x+Math.cos(t)*(e.r+2),y:e.y+Math.sin(t)*(e.r+2),vx:Math.cos(t)*speed,vy:Math.sin(t)*speed,d:damage,enemy:true,ttl:2.4,r,gel:e.blop,damageType:'physical',gelPhase:(e.id+i)*.91});
 }
}
function splash(a,id,x,y,r=14){a.effect({kind:'gel-splash',x,y,r,gel:id,t:.43,max:.43})}
function strikeZone(a,z,damage,type='physical'){
 for(const t of victims(a))if(distance(t,z)<z.radius+t.r)a.hurt(t,damage,type);
}
function lanes(opening,count,rotation=0){
 const arc=Math.PI/3,full=Math.PI*2;
 return Array.from({length:count},(_,i)=>opening+arc/2+(full-arc)*(i+.5)/count+rotation);
}
function landing(e,a,focus,r){
 const n=distance(e,focus),x=e.x+(focus.x-e.x)*Math.min(1,112/Math.max(1,n)),y=e.y+(focus.y-e.y)*Math.min(1,112/Math.max(1,n));
 for(const [dx,dy] of [[0,0],[30,0],[-30,0],[0,30],[0,-30]])if(a.free(x+dx,y+dy,e.r))return zone(x+dx,y+dy,r);
 return zone(e.x,e.y,r);
}
function rainfall(e,a,focus,phase,royal){
 const z=landing(e,a,focus,royal?22:23),d=angle(e,focus);
 const zones=[z];
 for(const [side,r,da] of [[1,60,1.52],[-1,62,-1.52],[1,107,.76],[-1,116,-.83],[1,80,2.4]]){
  if(zones.length>=(royal?phase+3:phase+1))break;
  const x=z.x+Math.cos(d+da)*r,y=z.y+Math.sin(d+da)*r*side;
  if(a.free(x,y,10)&&zones.every(v=>distance(v,{x,y})>=38))zones.push(zone(x,y,royal?20:19));
 }
 return zones;
}
function startCharge(e,a,focus){
 const move=e.gelMove,t=angle(e,focus),dx=Math.cos(t),dy=Math.sin(t);
 let tx=e.x,ty=e.y;
 for(let i=0;i<58;i++){
  const x=tx+dx*3,y=ty+dy*3;if(!a.free(x,y,e.r))break;
  tx=x;ty=y;
 }
 const last=move.phase>=3&&move.left===1;
 cast(e,'line',last?.93:move.left%2===0?.73:.62,{x:e.x,y:e.y,tx,ty,dx,dy,width:e.r*.72});
}
function startBoss(e,a,focus){
 const phase=stage(e),royal=e.blop==='rouge',order=(royal?kingOrder:violetOrder)[phase-1];
 const nextPhase=e.gelPhase!==phase;
 if(nextPhase){e.gelPhase=phase;if(royal)e.gelIndex=0}
 const index=e.gelIndex||0;
 let id=order[index%order.length];e.gelIndex=index+1;
 if(index>1&&focus.still>.80&&index%3===2&&e.gelLast!==(royal?'realm':'rain'))id=royal?'realm':'rain';
 e.gelLast=id;
 const move=e.gelMove={id,phase,royal};
 const direction=angle(e,focus);
 const title=royal?['Le souverain','La prolifération','La couronne vacille','La chute du royaume'][phase-1]:phase===4?'Dernière phase':'';
 a.announce(nextPhase&&title?title+' · '+names[id]:names[id]);
 if(id==='charge'||id==='royalCharge'){
  move.left=Math.min(5,royal?phase+2:phase===4?4:3);startCharge(e,a,focus);
 }else if(id==='rain'||id==='realm'){
  cast(e,'gel-rain',royal?1.12:1.04,{zones:rainfall(e,a,focus,phase,royal),angle:direction});
 }else if(id==='jump'||id==='royalJump'){
  const z=landing(e,a,focus,royal?51:43);
  cast(e,'gel-jump',.96,{...z,kind:'gel-jump',angle:direction,fromX:e.x,fromY:e.y});
 }else if(id==='guard')cast(e,'gel-pond',.81,{x:e.x,y:e.y,radius:45});
 else if(id==='splash')cast(e,'fan',.72,{x:e.x,y:e.y,angle:direction,spread:phase>=2?3:2});
 else{
  move.wave=0;move.total=id==='burst'?4:phase===1?2:3;
  move.gap=direction;
  cast(e,'gel-wave',id==='burst'?1.55:.91,{x:e.x,y:e.y,radius:48,opening:direction,angle:direction});
 }
}
function vulnerable(e,seconds){e.gelMove=null;e.rush=null;e.cd=seconds;e.gelExpose=seconds}
function clearGel(e,a){
 for(const b of a.enemies())if(b.gelOwner===e.id)b.hp=0;
}
function summons(e,a,move,protect=false){
 const max=move.royal?(move.phase===1?3:4):2;
 const composition=protect?['rose','ambre','cyan','bleu']:move.royal?['rose','orange','cyan','vert']:['rose','rose'];
 const existing=a.enemies().filter(x=>x.gelOwner===e.id&&x.hp>0);
 const requested=Math.max(0,Math.min(protect?3:move.royal?move.phase+1:2,max-existing.length));
 let count=0;
 for(let i=0;i<12&&count<requested;i++){
  const t=i*Math.PI/6,range=e.r+25,x=e.x+Math.cos(t)*range,y=e.y+Math.sin(t)*range;
  const at={x,y};
  if(!a.free(x,y,14)||victims(a).some(v=>distance(v,at)<27)||a.enemies().some(b=>b.hp>0&&distance(b,at)<b.r+13))continue;
  const child=a.spawn(composition[count],x,y);
  if(child){child.gelOwner=e.id;if(protect){child.gelOrbit=t;child.gelShield=7.5;child.cd=1.5}count++}
 }
}
function onCast(e,a,c,focus){
 const m=e.gelMove;
 if(!m){spray(e,a,c.angle,{count:normal[e.blop].count,speed:normal[e.blop].speed});splash(a,e.blop,e.x,e.y,9);e.cd=e.blop==='orange'?1:1.3;return}
 if(c.kind==='line'){
  e.rush={dx:c.dx,dy:c.dy,tx:c.tx,ty:c.ty,hit:[],speed:(m.royal?246:216)*(1+(m.phase-1)*.059)};return;
 }
 if(c.kind==='gel-rain'){
  for(const z of c.zones){
   strikeZone(a,z,e.damage*.83);splash(a,e.blop,z.x,z.y,z.radius*1.35);
   a.hazard({...z,kind:'gel-poison',gel:e.blop,life:m.royal?4.7:3.6,max:m.royal?4.7:3.6,d:e.damage*.19,ticks:{}});
  }
 }else if(c.kind==='gel-jump'){
  e.x=c.x;e.y=c.y;strikeZone(a,c,e.damage);splash(a,e.blop,c.x,c.y,c.radius);
  for(const t of lanes(angle(e,focus),m.royal?8:5))spray(e,a,t,{speed:92,damage:e.damage*.52});
  summons(e,a,m);
 }else if(c.kind==='gel-pond'){
  summons(e,a,m,true);splash(a,e.blop,e.x,e.y,31);
 }else if(c.kind==='gel-wave'){
  const t=m.wave,offset=t%2?.24:-.18;
  const directions=m.id==='burst'?lanes(m.gap,13,offset):Array.from({length:9},(_,i)=>m.gap+(i-4)*.24+offset);
  for(const direction of directions)spray(e,a,direction,{speed:(m.id==='burst'?105:116)+t*7,damage:e.damage*.72,r:4});
  splash(a,e.blop,e.x,e.y,29);
  if(++m.wave<m.total){
   cast(e,'gel-wave',m.id==='burst'?.52:.55,{x:e.x,y:e.y,radius:40,opening:m.gap,angle:m.gap+offset});return;
  }
 }else{
  spray(e,a,c.angle,{count:c.spread*2+1,speed:141,damage:e.damage*.85});splash(a,e.blop,e.x,e.y,21);
 }
 vulnerable(e,c.kind==='gel-wave'&&m.id==='burst'?1.45:m.phase===1?1.12:.94);
}
function think(e,dt,a){
 const focus=victims(a).sort((x,y)=>distance(e,x)-distance(e,y))[0];if(!focus)return;
 e.cd-=dt;e.flash=Math.max(0,e.flash-dt);e.slow=Math.max(0,e.slow-dt);e.gelExpose=Math.max(0,(e.gelExpose||0)-dt);
 const t=angle(e,focus),dx=Math.cos(t),dy=Math.sin(t),range=distance(e,focus),boss=e.type==='boss';
 if(e.gelShield>0){
  const owner=a.enemies().find(b=>b.id===e.gelOwner&&b.hp>0);
  if(owner){e.gelShield-=dt;e.gelOrbit+=dt*1.35;const x=owner.x+Math.cos(e.gelOrbit)*(owner.r+25),y=owner.y+Math.sin(e.gelOrbit)*(owner.r+25);a.move(e,(x-e.x)*Math.min(1,dt*11),(y-e.y)*Math.min(1,dt*11));return}
  e.gelShield=0;
 }
 if(e.rush){
  const q=e.rush,m=e.gelMove,remaining=distance(e,{x:q.tx,y:q.ty}),speed=Math.min(q.speed*dt,remaining);
  const before={x:e.x,y:e.y},steps=Math.max(1,Math.ceil(speed/3));
  for(let i=0;i<steps;i++){
   const x=e.x+q.dx*speed/steps,y=e.y+q.dy*speed/steps;
   if(a.free(x,y,e.r)){e.x=x;e.y=y}
   victims(a).forEach((v)=>{const key=v===a.targets()[0]?'hero':'ally';if(!q.hit.includes(key)&&distance(e,v)<e.r+v.r){q.hit.push(key);a.hurt(v,e.damage,'physical')}});
  }
  if(remaining<=speed+.1||distance(e,before)<.05){
   e.rush=null;splash(a,e.blop,e.x,e.y,28);
   if(m.royal&&remaining<=speed+.1)for(const side of [-1,1])spray(e,a,Math.atan2(q.dy,q.dx)+side*1.9,{count:2,speed:103,damage:e.damage*.56,r:4});
   if(--m.left>0)startCharge(e,a,focus);else vulnerable(e,m.royal?1.74:1.62);
  }
  return;
 }
 if(e.cast){const c=e.cast;c.time-=dt;if(c.time<=0){e.cast=null;onCast(e,a,c,focus)}return}
 if(boss){
  if(e.blop==='rouge'&&stage(e)>=3&&a.clock()>=(e.gelDripAt||0)){
   e.gelDripAt=a.clock()+.47;
   const t=e.gelDripAt*7;splash(a,e.blop,e.x+Math.cos(t)*e.r,e.y+Math.sin(t)*e.r*.5,9);
  }
  if(e.cd<=0&&!a.threatActive?.()){startBoss(e,a,focus);return}
  if(e.gelExpose<=0&&range>94)a.pursuit(e,{x:dx,y:dy},e.speed*pve.tempo(e),dt,focus);
  return;
 }
 const q=normal[e.blop];
 if(e.cd<=0&&range<q.range&&a.line(e,focus)){cast(e,'fan',e.blop==='orange'?.46:.64,{x:e.x,y:e.y,angle:t,spread:q.count===2?1:0});return}
 if(range>Math.max(e.r+focus.r+4,q.range*.58)||!a.line(e,focus))a.pursuit(e,{x:dx,y:dy},e.speed*(e.slow>0?.7:1),dt,focus);
}
function updatePoison(a,h,clock){
 for(const t of victims(a)){
  const key=t===a.targets()[0]?'hero':'ally';
  if(distance(h,t)<h.radius+t.r&&(h.ticks[key]||0)<=clock){h.ticks[key]=clock+.65;a.hurt(t,h.d,'poison')}
 }
}
function protection(e,enemies){
 if(e.blop==='rouge'&&enemies.some(b=>b.gelOwner===e.id&&b.hp>0&&b.gelShield>0))return .44;
 return e.gelExpose>0?1.16:1;
}
function fragment(g,id,x,y,vx,vy,t,r=5){
 const height=3+Math.round(Math.sin(t*23)*1.3),color=tone(id);
 g.save();g.translate(Math.round(x),Math.round(y-5));g.rotate(Math.atan2(vy,vx));g.fillStyle='#322532';
 g.fillRect(-r,-height,r*2,height*2);g.fillRect(-r-2,-height+1,3,Math.max(2,height*2-2));
 g.fillStyle=color;g.fillRect(-r+1,-height+1,r*2-2,height*2-2);g.fillRect(-r-2,0,3,2);
 g.fillStyle='#fff0c990';g.fillRect(Math.floor(r/4),-height+1,Math.max(1,Math.floor(r/2)),1);g.restore();
}
function paintSplash(g,e){
 const gain=1-e.t/e.max;
 g.fillStyle=tone(e.gel);
 for(let i=0;i<12;i++){
  const a=i*2.39996,r=e.r*gain*(.5+(i%4)*.23),s=2+i%3;
  g.fillRect(Math.round(e.x+Math.cos(a)*r-s/2),Math.round(e.y+Math.sin(a)*r*.62-Math.sin(gain*Math.PI)*(5+i%5)),s,Math.max(1,s-1));
 }
}
function paintPoison(g,h,t){
 g.save();g.translate(h.x,h.y);g.scale(1,.68);g.globalAlpha=Math.min(.92,h.life/.75);
 g.fillStyle=h.gel==='rouge'?'#412337':'#30204e';g.beginPath();g.arc(0,0,h.radius,0,Math.PI*2);g.fill();
 g.strokeStyle=h.gel==='rouge'?'#ad526d':'#9b69cf';g.lineWidth=2;g.stroke();
 for(let i=0;i<16;i++){
  const a=i*2.4,r=h.radius*(.23+(i%5)*.14),y=Math.sin(a)*r;
  g.fillStyle=Math.sin(t*3+i)>0?'#9670bc':'#61395f';g.fillRect(Math.round(Math.cos(a)*r),Math.round(y),2+i%3,2);
 }
 g.restore();
}
root.VBBlopCombat={think,stage,airborne,clearGel,splash,updatePoison,protection,fragment,paintSplash,paintPoison};
})(globalThis);
