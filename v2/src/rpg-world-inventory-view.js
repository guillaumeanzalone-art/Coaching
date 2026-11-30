// Presentation-only helpers. Never mutate the bag or equipped slots.
export const INVENTORY_SORTS=[['default','Ordre du sac'],['rarity','Rareté'],['name','Nom'],['quantity','Quantité']]
const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').trim()
export function sortBag(entries,catalogue,{search='',sort='default'}={}){
 const q=normalize(search)
 const rows=entries.filter(e=>!q||normalize(catalogue[e.id]?.name||e.name||e.id).includes(q))
 const name=e=>catalogue[e.id]?.name||e.name||e.id
 const alpha=(a,b)=>String(name(a)).localeCompare(String(name(b)),'fr',{sensitivity:'base'})
 if(sort==='rarity')rows.sort((a,b)=>(catalogue[b.id]?.rarity??-1)-(catalogue[a.id]?.rarity??-1)||alpha(a,b))
 else if(sort==='name')rows.sort(alpha)
 else if(sort==='quantity')rows.sort((a,b)=>(b.quantity||1)-(a.quantity||1)||alpha(a,b))
 return rows
}
export function equipmentProjection(p,entry,catalogue,canEquip,readStats){
 const item=catalogue[entry?.id]
 if(!entry?.uid||!item?.slot||!canEquip(p,item))return null
 const before=readStats(p),after=readStats({...p,equipped:{...p.equipped,[item.slot]:entry.uid}})
 return Object.keys(before).filter(key=>Number.isFinite(before[key])&&Number.isFinite(after[key])&&before[key]!==after[key]).map(key=>({key,before:before[key],after:after[key],delta:Math.round((after[key]-before[key])*10000)/10000}))
}
export function rotatePreview(dir,step){return ((dir+step)%8+8)%8}
