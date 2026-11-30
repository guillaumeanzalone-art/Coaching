// Ground drops live with their map, so a save cannot retain a slain monster
// while silently discarding its uncollected rewards.
export function restoreGroundLoot(map,walkable,catalogue,tables,now=0){
 const stored=Array.isArray(map.groundLoot)?map.groundLoot:[]
 map.groundLoot=stored.filter(l=>l&&walkable(l.x,l.y)&&typeof l.monster==='string'&&Array.isArray(tables[l.monster])).map(l=>({...l,coins:Math.max(0,Math.floor(Number(l.coins)||0)),items:(Array.isArray(l.items)?l.items:[]).filter(d=>d&&Object.hasOwn(catalogue,d.id)&&tables[l.monster].some(t=>t.id===d.id)&&Number.isSafeInteger(d.quantity)&&d.quantity>0).map(d=>({...d})),at:now-370})).filter(l=>l.coins||l.items.length)
 return map.groundLoot
}
// Prefer a visible ground drop over overlapping monster labels. This changes
// selection only: monsters remain inspection-only and attacks stay directional.
export function worldHitAt(boxes,x,y){
 const hits=boxes.filter(h=>x>=h.l&&x<=h.r&&y>=h.t&&y<=h.b)
 return hits.filter(h=>h.kind==='loot').sort((a,b)=>Math.hypot(x-(a.l+a.r)/2,y-(a.t+a.b)/2)-Math.hypot(x-(b.l+b.r)/2,y-(b.t+b.b)/2))[0]||hits.at(-1)
}
