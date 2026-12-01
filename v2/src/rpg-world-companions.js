import {moveOnGrid} from './rpg-world-movement-stick.js'
export const PETS=Object.freeze({
 slime:{name:'Mousselet apprivoisé',species:'slime',material:'gel',quantity:8,victories:5,stat:'hp',bonus:3},
 wolf:{name:'Louvebrume apprivoisée',species:'wolf',material:'fang',quantity:6,victories:8,stat:'damage',bonus:1,mount:true},
 golem:{name:'Petit Roclin',species:'golem',material:'stone',quantity:8,victories:8,stat:'defense',bonus:.5}
})
export const petLevel=e=>Math.min(5,1+Math.floor(Math.max(0,Number(e?.xp)||0)/10))
export function companions(p){
 const raw=p?.companions,owned={}
 for(const id of Object.keys(PETS)){const e=raw?.owned?.[id];if(e&&typeof e==='object')owned[id]={xp:Math.min(40,Math.max(0,Math.floor(Number(e.xp)||0)))}}
 const active=Object.hasOwn(owned,raw?.active)?raw.active:null
 return {owned,active,mounted:!!(active&&PETS[active].mount&&petLevel(owned[active])>=5&&raw?.mounted===true)}
}
export function normalizeCompanions(p){p.companions=companions(p);return p.companions}
export function tameRequirements(p,id){
 const d=PETS[id];if(!d)return null
 const s=companions(p),have=p.bag.filter(e=>e.id===d.material&&!e.uid).reduce((n,e)=>n+Math.max(0,Math.floor(Number(e.quantity)||0)),0),wins=p.victories?.[d.species]||0
 return {have,wins,ready:!s.owned[id]&&wins>=d.victories&&have>=d.quantity}
}
export function tame(p,id){
 const q=tameRequirements(p,id);if(!q?.ready||!p.classConfirmed)return false
 const d=PETS[id],s=normalizeCompanions(p);let left=d.quantity
 for(const e of [...p.bag])if(e.id===d.material&&!e.uid&&left>0){const n=Math.min(left,Math.max(0,Math.floor(Number(e.quantity)||0)));e.quantity-=n;left-=n;if(e.quantity<=0)p.bag.splice(p.bag.indexOf(e),1)}
 s.owned[id]={xp:0};if(!s.active)s.active=id;return true
}
export function summonPet(p,id){const s=companions(p);if(id!==null&&!Object.hasOwn(s.owned,id))return false;s.active=id;s.mounted=false;p.companions=s;return true}
export function mountPet(p,value){const s=companions(p);if(value&&(!s.active||!PETS[s.active].mount||petLevel(s.owned[s.active])<5))return false;s.mounted=!!value;p.companions=s;return true}
export function petVictory(p){const s=companions(p);if(!s.active)return false;const e=s.owned[s.active],before=petLevel(e);e.xp=Math.min(40,e.xp+1);p.companions=s;return petLevel(e)>before}
export function petStats(p){const s=companions(p);if(!s.active)return {};if(s.mounted)return {moveSpeed:.15};const d=PETS[s.active];return {[d.stat]:Math.floor(d.bonus*petLevel(s.owned[s.active]))}}
export function followPet(previous,player,walkable,dt){
 const origin={x:player.drawX,y:player.drawY},dir=player.aim||{x:0,y:1},target={x:origin.x-dir.x*.95-dir.y*.45,y:origin.y-dir.y*.95+dir.x*.45}
 let a=previous?.region===player.region?previous:null
 if(!a||Math.hypot(a.x-origin.x,a.y-origin.y)>6)a={...origin,region:player.region}
 const dx=target.x-a.x,dy=target.y-a.y,n=Math.hypot(dx,dy),step=Math.min(n,Math.max(0,dt)*6.5)
 const b=n>.15?moveOnGrid(a,{x:dx/n*step,y:dy/n*step},walkable):a
 return {x:b.x,y:b.y,region:player.region,moving:Math.hypot(b.x-a.x,b.y-a.y)>.005,flip:dx-dy<0}
}
