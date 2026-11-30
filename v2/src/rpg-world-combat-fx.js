// Presentation only. All positions, events and clocks come from the combat engine.
// No random calls: visuals must never perturb combat RNG or loot.
export const COMBAT_FX_LIMIT=64
const clamp=v=>Math.max(0,Math.min(1,v))
const TAU=Math.PI*2
export const effectLifetime=kind=>({slash:300,impact:340,critical:470,wall:210,release:220,death:480,earth:420,heal:450,damage:950,dash:350}[kind]||300)
export function appendCombatEffect(list,e){list.push(e);if(list.length>COMBAT_FX_LIMIT)list.splice(0,list.length-COMBAT_FX_LIMIT)}
export function effectProgress(e,now){const age=now-e.at,duration=effectLifetime(e.kind);return age<0||age>=duration?null:age/duration}
export function hitTint(tint,hitAt,now,deathAt){
 const t=Number.isFinite(hitAt)?clamp(1-(now-hitAt)/160):0
 const flash=now>=hitAt?t*t:0,death=deathAt===undefined?1:1-.43*clamp((now-deathAt)/480)
 return tint.map((v,i)=>(v+([1,.72,.56][i]-v)*flash)*death)
}
function visible(p,w,h){return p&&p.depth>0&&p.x>=-100&&p.x<=w+100&&p.y>=-100&&p.y<=h+100}
function segment(ctx,x,y,tx,ty,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.stroke()}
function ring(ctx,x,y,r,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke()}
function sparks(ctx,x,y,t,color,count,size,seed=0,axis=0){
 for(let i=0;i<count;i++){
  const angle=axis+i*2.399963+seed,travel=(7+i%4*4)*t*size
  const dx=Math.cos(angle),dy=Math.sin(angle)
  ctx.globalAlpha=(1-t)*.9;segment(ctx,x+dx*travel,y+dy*travel,x+dx*(travel+5*size*(1-t)),y+dy*(travel+5*size*(1-t)),i%3===0?'#fff4d2':color,i%3===0?2:1.4)
 }
}
export function drawCombatEffects(ctx,scene,effects,shots,now,w,h,reduced=false){
 for(const shot of shots){
  if(scene.occluded(shot.x,shot.y,.88))continue
  const travel=Math.max(0,shot.range-shot.remaining),tail=Math.min(.48,travel)
  const a=scene.project(shot.x-shot.dir.x*tail,shot.y-shot.dir.y*tail,.88),b=scene.project(shot.x,shot.y,.88)
  if(!visible(b,w,h)||a.depth<=0)continue
  const archer=shot.role==='archer',color=shot.ability?.color||(archer?'#f4e3b2':'#b8a7ff')
  ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x)||0)
  const length=Math.min(24,Math.hypot(b.x-a.x,b.y-a.y))
  if(archer){
   segment(ctx,-length,0,0,0,'#805336',3);segment(ctx,-length,-.6,0,-.6,color,1.3)
   ctx.fillStyle='#e6ece2';ctx.beginPath();ctx.moveTo(3,0);ctx.lineTo(-4,-2.5);ctx.lineTo(-4,2.5);ctx.closePath();ctx.fill()
   if(length>8){segment(ctx,-length,0,-length+4,-3,'#e1cba0',1.5);segment(ctx,-length,0,-length+4,3,'#e1cba0',1.5)}
  }else{
   if(!reduced){ctx.globalAlpha=.4;segment(ctx,-length,0,0,0,color,7);ctx.globalAlpha=1}
   segment(ctx,-length,0,0,0,color,3);ctx.fillStyle='#fff4dc';ctx.beginPath();ctx.arc(0,0,3.2,0,TAU);ctx.fill()
  }
  ctx.restore()
 }
 for(const e of effects){
  const t=effectProgress(e,now);if(t===null||scene.occluded(e.x,e.y,.7))continue
  const a=scene.project(e.x,e.y,e.kind==='earth'||e.kind==='death'? .12:1.05)
  if(!visible(a,w,h))continue
  ctx.save();ctx.globalAlpha=1-t;ctx.lineCap='round';ctx.lineJoin='round'
  const color=e.color||'#fff2bf'
  if(e.kind==='damage'){
   const critical=String(e.value).startsWith('CRIT '),heal=String(e.value).startsWith('+')
   const scale=critical&&!reduced?1+.22*Math.max(0,1-t*6):1
   ctx.translate(a.x,a.y-t*40);ctx.scale(scale,scale);ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='900 '+(critical?22:heal?15:18)+'px system-ui';ctx.lineWidth=critical?4:3;ctx.strokeStyle='#20272a';ctx.strokeText(e.value,0,0);ctx.fillStyle=color;ctx.fillText(e.value,0,0)
  }else if(e.kind==='dash'){
   const b=scene.project(e.tx,e.ty,.3);if(!reduced&&b.depth>0){for(let i=0;i<3;i++)segment(ctx,a.x,a.y+i*4,b.x,b.y+i*4,color,2-i*.4)}else ring(ctx,a.x,a.y,9,color,1.5)
  }else if(e.kind==='slash'){
   const b=scene.project(e.tx,e.ty,.75)
   if(b.depth>0){
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)
    if(len>1){const angle=Math.atan2(dy,dx),radius=Math.min(44,len),cx=a.x,cy=a.y
     ctx.translate(cx,cy);ctx.rotate(angle)
     const sweep=.25+t*.8
     ctx.globalAlpha=(1-t)*.5;ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,radius,-.95,sweep);ctx.arc(0,0,radius*.60,sweep,-.95,true);ctx.closePath();ctx.fill()
     ctx.globalAlpha=1-t;ctx.strokeStyle='#fff6df';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,radius,-.95,sweep);ctx.stroke()
    }
   }
  }else if(e.kind==='impact'||e.kind==='critical'||e.kind==='wall'||e.kind==='release'){
   const critical=e.kind==='critical',size=critical?1.35:e.kind==='release'?.65:1
   ring(ctx,a.x,a.y,3+t*14*size,color,critical?2.5:1.5)
   if(!reduced)sparks(ctx,a.x,a.y,t,color,critical?12:e.kind==='wall'?5:7,size,e.at%7)
  }else if(e.kind==='earth'||e.kind==='death'||e.kind==='heal'){
   const size=e.kind==='earth'?26:e.kind==='death'?19:15
   ring(ctx,a.x,a.y,4+t*size,color,2)
   if(!reduced)sparks(ctx,a.x,a.y,t,color,e.kind==='earth'?10:6,1,e.at%5)
  }
  ctx.restore()
 }
}
