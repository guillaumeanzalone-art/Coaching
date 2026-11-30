import {ITEMS} from './rpg-world-items.js'
// Every improvement belongs to an existing unique inventory instance.
// Guaranteed success, no destruction, no changes to catalogue or rarity.
export const MAX_REFINE=15
export const GEMS=Object.freeze({
 ruby:{name:'Rubis de vigueur',color:'#dc7b68',stats:{damage:3},materials:{stone:5,arkane_shard:1},gold:90},
 sapphire:{name:'Saphir de réserve',color:'#8ebaff',stats:{sp:15},materials:{ancient_gel:5,basalt:2},gold:90},
 emerald:{name:'Émeraude de vitalité',color:'#96d78c',stats:{hp:15,defense:1},materials:{bark:4,flax:3},gold:90}
})
export function refineLevel(e){return Number.isInteger(e?.refine)?Math.max(0,Math.min(MAX_REFINE,e.refine)):0}
export function gemFor(e){return refineLevel(e)>=5&&Object.hasOwn(GEMS,e?.gem)?GEMS[e.gem]:null}
export function gearName(e){const name=ITEMS[e?.id]?.name||e?.name||e?.id||'Objet ancien',rank=refineLevel(e);return name+(rank?' +'+rank:'')}
export function effectiveGearStats(e){
 const i=ITEMS[e?.id];if(!i?.slot)return {}
 const s={...i.stats},r=refineLevel(e),add=(k,v)=>{if(v)s[k]=(s[k]||0)+v}
 if(i.slot==='weapon')add('damage',r)
 if(i.slot==='armor'){add('defense',Math.floor(r/2));add('hp',r*2)}
 if(i.slot==='accessory'){add('hp',r);add('sp',r)}
 for(const [k,v] of Object.entries(gemFor(e)?.stats||{}))add(k,v)
 return s
}
const count=(p,id)=>p.bag.filter(e=>e.id===id&&!e.uid).reduce((n,e)=>n+Math.max(0,Math.floor(Number(e.quantity)||0)),0)
const affordable=(p,coins,q)=>Number.isFinite(coins)&&coins>=q.gold&&Object.entries(q.materials).every(([id,n])=>count(p,id)>=n)
function spend(p,q){for(const [id,n] of Object.entries(q.materials)){let left=n;for(const e of [...p.bag])if(e.id===id&&!e.uid&&left>0){const take=Math.min(left,Math.max(0,Math.floor(Number(e.quantity)||0)));e.quantity-=take;left-=take;if(e.quantity<=0)p.bag.splice(p.bag.indexOf(e),1)}}}
export function refineQuote(e){
 if(!e?.uid||!ITEMS[e.id]?.slot)return null
 const rank=refineLevel(e),next=rank+1;if(next>MAX_REFINE)return null
 const material=next<=5?'stone':next<=10?'basalt':'arkane_shard'
 return {rank,next,gold:12+next*8+next*next,materials:{[material]:1+Math.floor((next-1)%5/2)}}
}
export function gemQuote(e,id){
 if(!e?.uid||!ITEMS[e.id]?.slot||refineLevel(e)<5||!Object.hasOwn(GEMS,id)||e.gem===id)return null
 const g=GEMS[id];return {gold:g.gold,materials:g.materials}
}
export function canImprove(p,coins,q){return !!q&&affordable(p,coins,q)}
export function refineGear(p,coins,uid,expected){
 const e=p.bag.find(e=>e.uid===uid),q=refineQuote(e)
 if(!q||q.rank!==expected||!affordable(p,coins,q))return null
 spend(p,q);e.refine=q.next;return {coins:coins-q.gold,entry:e,rank:q.next}
}
export function socketGem(p,coins,uid,id,expected){
 const e=p.bag.find(e=>e.uid===uid),q=gemQuote(e,id)
 if(!q||(gemFor(e)?e.gem:null)!==expected||!affordable(p,coins,q))return null
 spend(p,q);e.gem=id;return {coins:coins-q.gold,entry:e,gem:id}
}
