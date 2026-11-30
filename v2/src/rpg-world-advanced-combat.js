// Advanced combat is session-local. All effects are driven by confirmed impacts.
import {moveOnGrid} from './rpg-world-movement-stick.js'
export const DODGE={cost:10,cooldown:2200,duration:260,invulnerable:180,distance:2}
export function dodgePath(origin,direction,walkable){
 const n=Math.hypot(direction?.x||0,direction?.y||0);if(!n)return []
 const dir={x:direction.x/n,y:direction.y/n},points=[];let p={...origin}
 for(let i=0;i<20;i++){const next=moveOnGrid(p,{x:dir.x*DODGE.distance/20,y:dir.y*DODGE.distance/20},walkable);if(Math.hypot(next.x-p.x,next.y-p.y)<.01)break;points.push(next);p=next}
 return points
}
export function dodgePosition(origin,points,elapsed){
 if(!points.length)return origin
 const t=Math.max(0,Math.min(points.length,elapsed/DODGE.duration*points.length)),i=Math.floor(t),a=i?points[i-1]:origin,b=points[Math.min(i,points.length-1)]
 return {x:a.x+(b.x-a.x)*(t-i),y:a.y+(b.y-a.y)*(t-i)}
}
export function comboImpact(previous,{id,kind,target},now){
 if(previous&&id<=previous.id)return {state:previous,multiplier:1,triggered:false}
 const chain=previous&&previous.target===target&&now-previous.at<=2400&&previous.kind!==kind
 const count=chain?Math.min(3,previous.count+1):1
 return {state:{id,kind,target,at:now,count},multiplier:chain?1+.075*(count-1):1,triggered:!!chain}
}
export const ELEMENTS={frost:{name:'Givre',color:'#9bdbff'},fire:{name:'Braise',color:'#ffad75'},venom:{name:'Venin',color:'#a9e292'},arcane:{name:'Arcane',color:'#c7a6ff'}}
export function elementalImpact(previous,element,now,boss=false){
 const active=previous&&previous.until>now?previous:null
 if(!ELEMENTS[element])return {state:active,multiplier:1,root:0,slow:0}
 const reaction=!!active&&active.element!==element
 return {state:{element,until:now+4000},multiplier:reaction?(boss?1.10:1.20):1,root:0,slow:element==='frost'?(boss?1000:2000):0,reaction}
}
export function elementalDefense(status,now){return status?.element==='venom'&&status.until>now?0.85:1}
export function bossPhase(m){
 if(!m?.dungeonBoss||!m.maxHp||m.hp<=0)return null
 const enraged=m.hp/m.maxHp<=.5
 return {enraged,cooldown:Math.max(2000,(m.aoeCooldown||4500)*(enraged?.75:1)),radius:(m.aoeRadius||2)+(enraged?.35:0),delay:Math.max(850,(m.aoeDelay||1250)-(enraged?150:0)),damage:m.aoeDamage||25}
}
