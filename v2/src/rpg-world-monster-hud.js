// Presentation only. No changes to damage, health, events or persisted actors.
export function monsterRank(m){return m.summoned?'summon':m.species==='ancient'||m.species==='wolf-chief'?'mini':m.species==='king'||m.species==='ruin-boss'||m.boss?'boss':null}
export function healthDisplay(m,now,selected=false){return m.hp>0&&m.hitAt>0&&(selected||now-m.hitAt<6500)?{hp:m.hp,max:m.maxHp,ratio:Math.max(0,Math.min(1,m.hp/m.maxHp)),numeric:selected}:null}
export const RANK_LABELS={mini:'Mini-boss',boss:'Boss',summon:'Invocation'}
