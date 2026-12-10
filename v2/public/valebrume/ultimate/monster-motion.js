(function(root){
'use strict';
const directions=['south','south-east','east','north-east','north','north-west','west','south-west'];
const face=(x,y)=>(Math.round(Math.atan2(x,y)/(Math.PI/4))+8)%8;
const patterns={
 squelette:[
  {id:'slash',clip:'slash',range:56,reach:54,width:13,time:.57,rest:.68},
  {id:'bone',clip:'special',range:105,reach:100,width:15,time:.94,rest:1.04,power:1.25}
 ],
 goule:[
  {id:'claw',clip:'attack',range:59,reach:57,width:14,time:.55,rest:.68,power:.76,repeat:true},
  {id:'pounce',clip:'special',range:111,reach:103,width:14,time:.78,rest:1.02,dash:true,poison:true}
 ],
 spectre:[
  {id:'orb',clip:'attack',range:190,time:.66,rest:.96,shot:true},
  {id:'blink',clip:'move',range:170,time:.53,rest:.72,blink:true},
  {id:'haunt',clip:'special',range:158,time:.94,rest:1.05,radius:36,target:true}
 ],
 revenant:[
  {id:'axe',clip:'attack',range:72,reach:66,width:17,time:.81,rest:1.16,power:1.15},
  {id:'crush',clip:'crush',range:108,time:1.03,rest:1.35,radius:37,target:true,wave:true},
  {id:'armored',clip:'move',range:141,reach:125,width:17,time:.94,rest:1.22,dash:true,power:1.20}
 ],
 cinder:[
  {id:'magma-slam',clip:'attack',range:64,time:1.04,rest:1.24,radius:36},
  {id:'magma-wave',clip:'attack',range:120,time:1.20,rest:1.43,radius:34,reach:112,target:true,wave:true,power:.86}
 ],
 gwer:[
  {id:'gwer-crush',clip:'attack',range:82,time:1,rest:1.20,radius:53,power:1.24},
  {id:'gwer-charge',clip:'attack',range:245,reach:190,width:20,time:1.02,rest:1.33,dash:true},
  {id:'gwer-curse',clip:'attack',range:240,time:1.32,rest:1.46,radius:39,target:true,wave:true}
 ]
};
const kind=e=>e.gwer?'gwer':e.expansionKind==='cinder'?'cinder':e.undead;
const def=(e,id)=>patterns[kind(e)]?.find(v=>v.id===id);
const ready=i=>i?.complete&&i.naturalWidth;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const images=new Map();
function art(e){return root.VBMonsterClips?.[kind(e)]}
function preload(floor){
 const pool=floor>=31?['cinder']:floor===25?['gwer','spectre','revenant']:['squelette','goule','spectre','revenant'];
 for(const id of pool){
  for(const key of Object.keys(root.VBMonsterClips?.[id]||{}))image(id,key);
 }
}
function image(id,key){
 const src=root.VBMonsterClips?.[id]?.[key]?.path||'monsters/'+id+'-'+key+'.png';
 if(!images.has(src)&&typeof root.Image==='function')images.set(src,Object.assign(new root.Image(),{src}));
 return images.get(src);
}
function getPose(e,t,dead=false){
 const clips=art(e);if(!clips)return null;
 const cast=e.cast?.monster&&def(e,e.cast.monster),state=e.monsterAfter;
 let key=dead?'death':cast?cast.clip:state&&state.until>t?state.clip:e.monsterMoving?'move':'idle';
 if(!clips[key])key=key==='death'?'idle':cast&&clips.attack?'attack':clips.move&&key!=='idle'?'move':'idle';
 const clip=clips[key];if(!clip)return null;
 const direction=e.monsterFace||0;
 let row=clip.directions.indexOf(directions[direction]),flip=false;
 if(row<0){
  let best=9;
  for(const [i,d] of clip.directions.entries()){
   const index=directions.indexOf(d),mirror=(8-index)%8;
   const distance=n=>Math.min(Math.abs(n-direction),8-Math.abs(n-direction));
   const direct=distance(index),reflected=clip.directions.includes(directions[mirror])?Infinity:distance(mirror)+.25;
   if(Math.min(direct,reflected)<best){
    best=Math.min(direct,reflected);row=i;flip=reflected<direct;
   }
  }
 }
 const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const cue=clip.cues?.[clip.directions[row]]??clip.cue??Math.max(1,Math.floor(clip.frames*.62));
 let frame;
 if(dead)frame=clamp(Math.floor((t-e.deathAt)*10),0,clip.frames-1);
 else if(cast)frame=clamp(Math.floor((1-e.cast.time/e.cast.max)*cue),0,cue-1);
 else if(state?.until>t&&state.clip===key){
  const start=state.impact?cue:0;
  frame=clamp(start+Math.floor((t-state.at)*(state.clip==='hit'&&kind(e)==='cinder'?13:10)),0,clip.frames-1);
 }else if(key==='move')frame=Math.floor((e.monsterWalk||0)/5)%clip.frames;
 else frame=Math.floor(t*9+(e.id||0))%clip.frames;
 return {clip,key,row,flip,frame:reduced&&!dead&&!cast?0:frame};
}
function draw(g,e,t,dead=false){
 const pose=getPose(e,t,dead);if(!pose)return false;
 const {clip,key,row,flip,frame}=pose,img=image(kind(e),key);
 if(!ready(img))return false;
 const [w,h]=clip.cell,foot=clip.feet[row][frame];
 const scale=e.expansionKind==='cinder'?.64:e.gwer?.78:.87;
 g.save();g.imageSmoothingEnabled=false;
 if(dead)g.globalAlpha=Math.min(1,Math.max(0,(e.deathAt+1.35-t)*4));
 const lift=e.monsterDash?.poison?Math.round(Math.sin(Math.PI*(1-e.monsterDash.left/e.monsterDash.total))*12):0;
 g.translate(Math.round(e.x),Math.round(e.y));
 if(flip)g.scale(-1,1);
 g.drawImage(img,frame*w,row*h,w,h,-Math.round(w*scale/2),-Math.round(foot*scale+lift),Math.round(w*scale),Math.round(h*scale));
 g.restore();return true;
}
function moveVisual(e,x,y){
 const dx=e.x-x,dy=e.y-y,dist=Math.hypot(dx,dy);
 e.monsterMoving=dist>.035;
 if(e.monsterMoving){e.monsterWalk=(e.monsterWalk||0)+dist;e.monsterFace=face(dx,dy)}
}
function vector(x,y){const n=Math.hypot(x,y)||1;return [x/n,y/n]}
function aimPoint(e,focus,max,free,radius=4){
 const [dx,dy]=vector(focus.x-e.x,focus.y-e.y);
 let distance=0;
 for(let n=4;n<=max;n+=4){if(!free(e.x+dx*n,e.y+dy*n,radius))break;distance=n}
 return {x:e.x+dx*distance,y:e.y+dy*distance,dx,dy,distance};
}
function cast(e,focus,d,engine,echo=false){
 const distance=Math.hypot(e.x-focus.x,e.y-focus.y);
 const point=aimPoint(e,focus,d.reach||Math.min(distance,125),engine.free,d.dash?e.r:4);
 const target=d.target?point:e;
 const time=echo?(engine.tactical?.()?root.VBChapterPve.ordinary.echoWarning:.31):e.gwer&&e.hp<e.max*.45?d.time*.83:d.time;
 const shape=d.radius?{kind:'circle',x:target.x,y:target.y,radius:d.radius}:
  d.shot||d.blink?{kind:'circle',x:e.x,y:e.y,radius:d.shot?17:15}:
  {kind:'line',x:e.x,y:e.y,tx:point.x,ty:point.y,width:d.width};
 e.monsterFace=face(focus.x-e.x,focus.y-e.y);
 e.cast={...shape,monster:d.id,time,max:time,dx:point.dx,dy:point.dy,distance:point.distance,echo};
}
function projection(e,engine,dx,dy,mult,angle=0){
 const sx=Math.cos(angle)*dx-Math.sin(angle)*dy,sy=Math.sin(angle)*dx+Math.cos(angle)*dy;
 engine.shot({x:e.x+sx*8,y:e.y+sy*8,vx:sx*116,vy:sy*116,d:e.damage*mult,enemy:true,ttl:2.1,r:6,
  monsterOrb:true,bolt:true,damageType:e.expansionKind==='cinder'?'fireResist':e.undead==='spectre'||e.gwer?'darkResist':'physicalResist'});
}
function hitArea(e,c,d,engine){
 const radius=c.radius;
 for(const actor of engine.targets()){
  const inside=c.kind==='circle'?Math.hypot(actor.x-c.x,actor.y-c.y)<radius+actor.r:engine.segment(actor,c)<c.width+actor.r;
  if(inside&&(!engine.tactical?.()||engine.line(c,actor)))engine.hurt(actor,e.damage*(d.power||1),e.expansionKind==='cinder'?'fireResist':e.undead==='spectre'||d.id==='gwer-curse'?'darkResist':'physicalResist');
 }
 engine.effect({kind:'ring',x:c.kind==='circle'?c.x:c.tx,y:c.kind==='circle'?c.y:c.ty,r:radius||18,t:.25,max:.25,color:e.expansionKind==='cinder'?'#ffa36e':e.undead==='spectre'?'#86e2e8':'#d6b49b'});
}
function impact(e,c,d,engine){
 const now=engine.clock();
 const recovery=engine.tactical?.()&&e.undead==='revenant'&&!d.dash?root.VBChapterPve.ordinary.heavyOpening:.5;
 e.monsterAfter={clip:d.clip,at:now,until:now+Math.min(recovery,d.rest),impact:true};
 e.cd=e.gwer&&e.hp<e.max*.45?d.rest*.79:d.rest;
 if(d.blink){
  for(const sign of [1,-1]){
   const x=e.x+c.dy*sign*52,y=e.y-c.dx*sign*52;
   if(engine.free(x,y,e.r)&&engine.path(e,{x,y},e.r)){e.x=x;e.y=y;break}
  }
  engine.effect({kind:'ring',x:e.x,y:e.y,r:21,t:.3,max:.3,color:'#94d7df'});
 }else if(d.shot)projection(e,engine,c.dx,c.dy,1);
 else if(d.dash){
  e.monsterDash={dx:c.dx,dy:c.dy,left:c.distance,total:c.distance||1,hit:[],poison:d.poison,damage:e.damage*(d.power||1)};
 }else{
  hitArea(e,c,d,engine);
  if(d.wave)for(const a of [-.38,0,.38])projection(e,engine,c.dx,c.dy,.75,a);
 }
 if(d.repeat&&!c.echo)e.monsterFollowAt=now+(engine.tactical?.()?root.VBChapterPve.ordinary.echoGap:.25);
}
function stepDash(e,dt,engine){
 const dash=e.monsterDash,step=Math.min(dash.left,(e.gwer?202:174)*dt),x=e.x,y=e.y;
 engine.move(e,dash.dx*step,dash.dy*step);
 dash.left-=step;
 for(const [i,actor] of engine.targets().entries()){
  if(dash.hit.includes(i)||Math.hypot(actor.x-e.x,actor.y-e.y)>e.r+actor.r+3)continue;
  dash.hit.push(i);engine.hurt(actor,dash.damage,'physicalResist');
 }
 if(dash.left<=0||Math.hypot(e.x-x,e.y-y)<.025){
  if(dash.poison)engine.hazard({kind:'crypt-miasma',x:e.x,y:e.y,radius:25,time:1,max:1,life:2.15,damage:e.damage*.22,hitAt:{}});
  e.monsterDash=null;
 }
}
function think(e,dt,engine){
 const beforeX=e.x,beforeY=e.y,now=engine.clock();
 e.monsterMoving=false;e.flash=Math.max(0,(e.flash||0)-dt);
 e.slow=Math.max(0,(e.slow||0)-dt);
 if(e.monsterDash){stepDash(e,dt,engine);moveVisual(e,beforeX,beforeY);return}
 e.cd=(e.cd||0)-dt;
 if(e.cast){
  const c=e.cast,d=def(e,c.monster);
  if(!d){e.cast=null;return}
  c.time-=dt;
  if(c.time<=0){e.cast=null;impact(e,c,d,engine)}
  return;
 }
 const targets=engine.targets();
 if(!targets.length)return;
 const focus=targets.reduce((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)<=Math.hypot(b.x-e.x,b.y-e.y)?a:b);
 const dx=focus.x-e.x,dy=focus.y-e.y,distance=Math.hypot(dx,dy),[x,y]=vector(dx,dy);
 const list=patterns[kind(e)];
 if(e.monsterFollowAt&&now>=e.monsterFollowAt){
  e.monsterFollowAt=null;
  if(!engine.tactical?.()||distance<=list[0].range+12&&engine.line(e,focus)){cast(e,focus,list[0],engine,true);return}
 }
 if(e.monsterAfter?.until>now||e.monsterFollowAt)return;
 const turn=e.monsterTurn||0;
 let d=list[turn%list.length];
 if(engine.tactical?.()&&turn%3===2&&(focus.still||0)>=root.VBChapterPve.ordinary.stationary){
  const pressure=e.undead==='spectre'?list[2]:e.undead==='goule'||e.undead==='squelette'?list[1]:null;
  if(pressure&&distance<=pressure.range)d=pressure;
 }
 if(distance>d.range&&distance<=list[0].range)d=list[0];
 if(e.cd<=0&&distance<=d.range&&engine.line(e,focus)){
  cast(e,focus,d,engine);e.monsterTurn=(e.monsterTurn||0)+1;return;
 }
 const speed=e.speed*(e.slow>0?.72:1);
 if(e.undead==='spectre'&&distance<69)engine.move(e,-x*speed*dt,-y*speed*dt);
 else if(distance>(e.undead==='spectre'?118:Math.min(d.range*.64,e.r+focus.r+10))||!engine.line(e,focus))engine.pursuit(e,{x,y},speed,dt,focus);
 moveVisual(e,beforeX,beforeY);
}
function miasma(h,engine){
 const now=engine.clock();
 for(const [i,a] of engine.targets().entries()){
  if(now<(h.hitAt[i]||0)||Math.hypot(a.x-h.x,a.y-h.y)>h.radius+a.r)continue;
  h.hitAt[i]=now+.54;engine.hurt(a,h.damage,'darkResist');
 }
}
function flinch(e,now){
 if(e.cast||e.monsterDash||e.monsterAfter?.until>now)return;
 e.monsterAfter={clip:'hit',at:now,until:now+(kind(e)==='cinder'?.32:.18)};
}
const vulnerable=(e,t)=>e.undead==='revenant'&&e.monsterAfter?.impact&&e.monsterAfter.until>t?1.18:1;
root.VBMonsterMotion={patterns,preload,draw,think,miasma,flinch,vulnerable,getPose};
})(globalThis);
