import {ITEMS,RARITY_COLORS} from './rpg-world-items.js'
import {PALETTE} from './rpg-world-equipment-art.js'
// Equipment appearance comes from the actual catalogue ID, never a cosmetic bonus.
const families={
 moss:['#344e3a','#638b50','#afc878'],wolf:['#41495b','#78869c','#b9d1e4'],
 forest:['#2f5949','#548e72','#b5de97'],stone:['#454b58','#858c9d','#c5cbd6'],
 arkane:['#4b355d','#9276b6','#f3d09a'],ash:['#443953','#827aa0','#d3c3ef'],
 royal:['#514634','#a88b4f','#f4e3a8'],plain:['#4f4b51','#849094','#d3e2db']
}
export function equipmentProfile(id){
 const i=ITEMS[id];if(!i?.slot)return null
 let family='plain'
 if(/^(moss_|ancient_|king_)/.test(id))family='moss'
 else if(/wolf_|alpha_/.test(id))family='wolf'
 else if(/forest_|thorn_/.test(id))family='forest'
 else if(/roclin_|stone_|basalt_/.test(id))family='stone'
 else if(/arkane_/.test(id))family='arkane'
 else if(/ash_|marsh_/.test(id))family='ash'
 else if(/royal_/.test(id))family='royal'
 const [dark,mid,light]=families[family]
 return {id,slot:i.slot,model:i.visual,rarity:i.rarity,family,dark,mid,light,accent:RARITY_COLORS[i.rarity]||RARITY_COLORS[0],starter:id.startsWith('starter_')}
}
export function gearPixelColor(profile,index,model){
 const base=PALETTE[index];if(!index||!profile||profile.starter||model==='arrow')return base
 const {dark,mid,light,accent,rarity}=profile
 // Preserve outlines, grips and bowstrings; dye only material and gem layers.
 if(model.startsWith('bow-')){
  if(index===7||index===3)return mid
  if(index===9||index===4)return light
  if(index===16)return rarity>=3?accent:light
  if(index===15)return accent
 }else if(model==='sword'){
  if(index===6)return rarity>=4?light:mid
  if(index===18)return rarity>=3?accent:light
  if(index===15)return rarity>=2?accent:base
 }else if(model==='staff'){
  if(index===16)return rarity>=2?accent:mid
  if(index===18)return light
  if(index===3)return mid
 }else if(model==='vest'||model.startsWith('coat-')){
  if([7,11].includes(index))return dark
  if([8,12].includes(index))return mid
  if([9,10,14,6].includes(index))return light
  if(index===15)return accent
 }else if(model==='charm'||model==='crown'){
  if(index===15)return rarity>=2?accent:mid
  if(index===14||index===18)return light
 }
 return base
}
// Keep the previous public appearance fields intact for compatibility.
export function detailedAppearance(visual,ids){return {...visual,items:Object.fromEntries(Object.entries(ids).filter(([slot,id])=>visual[slot]&&ITEMS[id]?.slot===slot))}}
export function gearAppearanceKey(a){const base=[a?.weapon||'-',a?.armor||'-',a?.accessory||'-'].join('/');return a?.items?base+'|'+['weapon','armor','accessory'].map(k=>a.items[k]||'-').join('/'):base}
