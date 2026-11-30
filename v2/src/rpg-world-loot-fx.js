import {ITEMS,RARITIES,RARITY_COLORS} from './rpg-world-items.js'
import {inventoryIconPixels} from './rpg-world-inventory-art.js'
const GOLD='#e9cd80',LIMIT=24
const clamp=(v)=>Math.max(0,Math.min(1,v))
export function lootAppearance(pile){
 const items=(pile.items||[]).filter(d=>ITEMS[d.id])
 const best=items.reduce((b,d)=>!b||ITEMS[d.id].rarity>ITEMS[b.id].rarity?d:b,null)
 const rarity=best?ITEMS[best.id].rarity:0
 return {id:best?.id||'gold',rarity,color:best?RARITY_COLORS[rarity]:GOLD,name:best?ITEMS[best.id].name:'Or',count:items.length,beam:rarity>=2}
}
export function lootLabel(pile){
 const a=lootAppearance(pile)
 return {name:a.count?a.name+(a.count>1?' +'+(a.count-1):''):(pile.coins||0)+' or',color:a.color}
}
export function lootSprite(id){
 const c=document.createElement('canvas');c.width=64;c.height=64
 const g=c.getContext('2d')
 if(id==='gold'){
  for(const [x,y] of [[15,39],[35,43],[25,32]]){g.fillStyle='#75532e';g.fillRect(x,y,17,12);g.fillStyle='#d5a74a';g.fillRect(x+2,y,13,9);g.fillStyle='#ffe29a';g.fillRect(x+4,y+1,9,3);g.fillStyle='#9f7135';g.fillRect(x+7,y+4,3,5)}
 }else{
  const pixels=inventoryIconPixels(id)
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){const col=pixels[y*32+x];if(col){g.fillStyle=col;g.fillRect(8+x*1.5,9+y*1.5,1.5,1.5)}}
 }
 return c
}
export function pickupFeedback(list,pile,drop,gold,now){
 if(!drop&&!gold)return
 const i=ITEMS[drop?.id],rarity=i?.rarity??0
 list.push({x:pile.x,y:pile.y,id:i?drop.id:'gold',name:i?i.name:gold+' or',quantity:i?drop.quantity:null,rarity,color:i?RARITY_COLORS[rarity]:GOLD,at:now})
 if(list.length>LIMIT)list.splice(0,list.length-LIMIT)
}
export function activePickups(list,now){return list.filter(e=>now-e.at>=0&&now-e.at<(e.rarity>=4?2000:650))}
export function pickupPosition(e,player,now){
 const t=clamp((now-e.at)/400),ease=t*t*(3-2*t)
 return {x:e.x+(player.drawX-e.x)*ease,y:e.y+(player.drawY-e.y)*ease,z:.35+Math.sin(t*Math.PI)*.7+t*.7,t}
}
export function drawLootFeedback(ctx,scene,loot,pickups,player,now,w,h,reduced=false){
 const visible=p=>p.depth>0&&p.x>=-30&&p.x<=w+30&&p.y>=-30&&p.y<=h+60
 for(const pile of loot){
  const a=lootAppearance(pile);if(!a.beam||scene.occluded(pile.x,pile.y,.5))continue
  const p=scene.project(pile.x,pile.y,.1),top=scene.project(pile.x,pile.y,a.rarity>=4?2.3:1.35)
  if(!visible(p)||top.depth<=0)continue
  const pulse=reduced?1:.8+.2*Math.sin((now-pile.at)/220)
  ctx.save();const gradient=ctx.createLinearGradient(p.x,p.y,top.x,top.y);gradient.addColorStop(0,a.color+'88');gradient.addColorStop(1,a.color+'00')
  ctx.globalAlpha=pulse;ctx.fillStyle=gradient;ctx.beginPath();ctx.moveTo(p.x-9,p.y);ctx.lineTo(top.x-2,top.y);ctx.lineTo(top.x+2,top.y);ctx.lineTo(p.x+9,p.y);ctx.closePath();ctx.fill()
  if(!reduced){for(let j=0;j<(a.rarity>=4?4:2);j++){const t=((now-pile.at)/900+j*.26)%1;ctx.globalAlpha=(1-t)*.8;ctx.fillStyle=a.color;ctx.fillRect(p.x+Math.sin(j*3+t*4)*8,p.y+(top.y-p.y)*t,2,2)}}
  ctx.restore()
 }
 for(const e of activePickups(pickups,now)){
  const age=now-e.at
  if(age<400&&!reduced){const q=pickupPosition(e,player,now),p=scene.project(q.x,q.y,q.z);if(visible(p)&&!scene.occluded(q.x,q.y,q.z)){ctx.save();ctx.globalAlpha=1-q.t*.5;ctx.fillStyle=e.color;ctx.beginPath();ctx.arc(p.x,p.y,4*(1-q.t)+2,0,Math.PI*2);ctx.fill();ctx.restore()}}
  if(e.rarity<4&&age<650){const p=scene.project(player.drawX,player.drawY,1.65);if(visible(p)){ctx.save();ctx.globalAlpha=1-age/650;ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.strokeStyle='#142a28';ctx.lineWidth=3;const label='+'+(e.quantity?' '+e.name+' ×'+e.quantity:e.name);ctx.strokeText(label,p.x,p.y-(reduced?0:age*.025));ctx.fillStyle=e.color;ctx.fillText(label,p.x,p.y-(reduced?0:age*.025));ctx.restore()}}
 }
 const rare=activePickups(pickups,now).filter(e=>e.rarity>=4).at(-1)
 if(rare){const age=now-rare.at,alpha=Math.min(1,(2000-age)/300);ctx.save();ctx.globalAlpha=alpha;const bw=Math.min(290,w-20),x=(w-bw)/2,y=h*.23;ctx.fillStyle='#172c25ee';ctx.strokeStyle=rare.color;ctx.lineWidth=2;ctx.fillRect(x,y,bw,52);ctx.strokeRect(x,y,bw,52);ctx.textAlign='center';ctx.fillStyle=rare.color;ctx.font='bold 11px system-ui';ctx.fillText('BUTIN '+RARITIES[rare.rarity].toUpperCase(),w/2,y+17);ctx.font='bold 14px system-ui';ctx.fillText(rare.name,w/2,y+36,bw-14);ctx.restore()}
}
