import {EXPANSION_RECIPES} from './rpg-world-expansion.js'
// Farming and crafting use the existing Valebrume bag, never official coaching data.
import {ITEMS,RARITIES} from './rpg-world-items.js'
import {addItem} from './rpg-world-progression.js'
export const PLOTS=[{x:8,y:10},{x:11,y:10},{x:14,y:10}]
export const CROPS={
 flax:{name:'Lin',seed:'flax_seed',harvest:'flax',level:1,duration:60000,xp:10,quantity:2},
 root:{name:'Racine runique',seed:'root_seed',harvest:'rune_root',level:2,duration:300000,xp:25,quantity:1}
}
export const farmerLevel=xp=>1+Math.floor(Math.max(0,xp)/30)
export const quantity=(p,id)=>p.bag.filter(e=>e.id===id&&!e.uid).reduce((n,e)=>n+Math.max(0,e.quantity||0),0)
function consume(p,id,n){if(quantity(p,id)<n)return false;for(const e of [...p.bag])if(e.id===id&&!e.uid&&n){const take=Math.min(n,e.quantity);e.quantity-=take;n-=take;if(!e.quantity)p.bag.splice(p.bag.indexOf(e),1)}return true}
export function farmFor(p){
 if(!p.farm){p.farm={xp:0,plots:[null,null,null],unlockedRoot:false};addItem(p,'flax_seed',3)}
 if(farmerLevel(p.farm.xp)>=2&&!p.farm.unlockedRoot){p.farm.unlockedRoot=true;addItem(p,'root_seed',3)}
 return p.farm
}
export function plant(p,index,crop,now){const f=farmFor(p),c=CROPS[crop];if(!Number.isInteger(index)||index<0||index>=3||!c||f.plots[index]||farmerLevel(f.xp)<c.level||!consume(p,c.seed,1))return false;f.plots[index]={crop,plantedAt:now,watered:false,readyAt:null};return true}
export function water(p,index,now){const a=farmFor(p).plots[index];if(!a||a.watered)return false;a.watered=true;a.readyAt=now+CROPS[a.crop].duration;return true}
export function harvest(p,index,now){const f=farmFor(p),a=f.plots[index];if(!a?.watered||now<a.readyAt)return false;const c=CROPS[a.crop];f.plots[index]=null;addItem(p,c.harvest,c.quantity);addItem(p,c.seed,1);f.xp+=c.xp;farmFor(p);return {id:c.harvest,quantity:c.quantity,xp:c.xp}}
export const STANDARD_RATES=[60,25,10,4,.9,.1,0]
export const ADVANCED_RATES=[40,30,18,8,3,.8,.2]
export const RECIPES=Object.freeze(Object.fromEntries([
 ['sword','Épée de la Prairie','warrior','⚔',{gel:3,flax:2},10],
 ['bow','Arc de la Prairie','archer','🏹',{fang:2,flax:2},10],
 ['staff','Bâton de la Prairie','mage','✦',{gel:3,flax:2},10],
 ['royal_sword','Épée des Mousses','warrior','⚔',{king_core:1,ancient_core:1,rune_root:1},30],
 ['royal_bow','Arc des Mousses','archer','🏹',{king_core:1,ancient_core:1,rune_root:1},30],
 ['royal_staff','Bâton des Mousses','mage','✦',{king_core:1,ancient_core:1,rune_root:1},30],...EXPANSION_RECIPES
].map(([id,name,role,icon,ingredients,cost],i)=>[id,{id,name,role,icon,ingredients,cost,rates:id.startsWith('royal_')?ADVANCED_RATES:STANDARD_RATES}])))
export function craftRarity(recipe,rng=Math.random){let roll=rng()*100;for(let i=0;i<recipe.rates.length;i++){roll-=recipe.rates[i];if(roll<0)return i}return recipe.rates.findLastIndex(x=>x>0)}
export function canCraft(p,coins,id){const r=RECIPES[id];return !!r&&coins>=r.cost&&Object.entries(r.ingredients).every(([k,n])=>quantity(p,k)>=n)}
// Synchronous operation; caller persists coins and entire bag in one localStorage write.
export function craft(p,coins,id,rng=Math.random){if(!canCraft(p,coins,id))return null;const r=RECIPES[id],rarity=craftRarity(r,rng),itemId='forge_'+id+'_'+rarity;if(!ITEMS[itemId])return null
 for(const [k,n] of Object.entries(r.ingredients))consume(p,k,n)
 const entry=addItem(p,itemId)[0];p.lastForge={id:entry.id,uid:entry.uid,recipe:id};return {entry,coins:coins-r.cost,rarity,item:ITEMS[itemId],receipt:{...p.lastForge}}
}
