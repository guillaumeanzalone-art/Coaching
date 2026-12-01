import {chooseSpawn,spawnActor,SPAWN_CONFIG} from './rpg-world-ecology.js'
export const EVENTS=Object.freeze({
 fields:{name:'Défense des Champs de Sureau',species:'slime',xp:85,coins:35},
 forest:{name:'Invasion des Ronces',species:'forest-wolf',xp:150,coins:60,zones:[{x1:7,y1:7,x2:10,y2:13},{x1:14,y1:8,x2:19,y2:13}]},
 ruins:{name:'Réveil des Sentinelles',species:'ruin-golem',xp:220,coins:85,zones:[{x1:7,y1:8,x2:11,y2:12},{x1:13,y1:8,x2:19,y2:12}]}
})
export const EVENT_INTERVAL=15*60*1000
export const EVENT_DURATION=5*60*1000
export const EVENT_COUNT=4
const purge=map=>{for(let i=map.actors.length-1;i>=0;i--)if(map.actors[i].dynamicEvent)map.actors.splice(i,1)}
// Timers are epoch-based, per saved region. No catch-up waves after an absence.
export function tickRegionalEvent(root,region,map,now,{templates,walkable,portals=[],player,npcs=[],announce=()=>{}}){
 const cfg=EVENTS[region];if(!cfg)return false
 let e=map.regionalEvent
 if(!e){map.regionalEvent={status:'waiting',due:now+60000,completed:0};return true}
 if(e.status==='active'){
  if(now<e.end&&map.actors.some(a=>a.dynamicEvent===e.id&&a.hp>0))return false
  purge(map);e.status='expired';e.due=now+EVENT_INTERVAL;announce('Événement terminé sans victoire : '+cfg.name);return true
 }
 if(now<e.due)return false
 const template=templates.find(t=>t.id===cfg.species),zones=cfg.zones||SPAWN_CONFIG[region]?.[cfg.species]?.zones
 if(!template||!zones?.length)return false
 const chosen=[],occupied=[...map.actors.filter(a=>a.hp>0),...npcs]
 // Reserve all four locations before spawning, so a partially full map never loses a wave.
 for(let i=0;i<EVENT_COUNT;i++){
  const pos=chooseSpawn(zones,[...occupied,...chosen],(x,y)=>walkable(x,y)&&Math.hypot(x-(player?.x??-100),y-(player?.y??-100))>2.5,portals,player,()=>.5)
  if(!pos){e.due=now+15000;return true}chosen.push(pos)
 }
 purge(map);const id=region+':'+now
 e=map.regionalEvent={id,status:'active',end:now+EVENT_DURATION,due:now+EVENT_DURATION+EVENT_INTERVAL,killed:0,total:EVENT_COUNT,completed:e.completed||0}
 for(let i=0;i<chosen.length;i++){const elite=i===chosen.length-1;const a=spawnActor(root,{...template,name:(elite?'Champion · ':'Envahisseur · ')+template.name,maxHp:Math.max(1,Math.round(template.maxHp*(elite?1.5:.85))),damage:Math.max(1,Math.round((template.damage||8)*(elite?1.2:.85))),reward:0,coins:0},chosen[i],{summoned:true,dynamicEvent:id,eventElite:elite});map.actors.push(a)}
 announce('Événement : '+cfg.name+' · 5 minutes !');return true
}
export function eventVictory(region,map,mob,now){
 const cfg=EVENTS[region],e=map.regionalEvent
 if(!cfg||!e||e.status!=='active'||mob.dynamicEvent!==e.id||now>=e.end||mob.hp!==0)return null
 e.defeated||=[]
 if(e.defeated.includes(mob.id))return null
 e.defeated.push(mob.id);e.killed=e.defeated.length
 if(e.killed<EVENT_COUNT)return {finished:false,killed:e.killed}
 e.status='completed';e.completed=(e.completed||0)+1;e.due=now+EVENT_INTERVAL;purge(map)
 return {finished:true,xp:cfg.xp,coins:cfg.coins,item:'regional_insignia'}
}
export function regionalEventView(region,map,now){
 const cfg=EVENTS[region];if(!cfg)return null
 const e=map?.regionalEvent
 if(!e)return {name:cfg.name,status:'unvisited',completed:0,seconds:null}
 const active=e.status==='active'&&now<e.end
 return {name:cfg.name,status:active?'active':e.status==='active'?'expired':e.status,completed:e.completed||0,killed:e.killed||0,total:EVENT_COUNT,seconds:Math.max(0,Math.ceil(((active?e.end:e.due)-now)/1000)),xp:cfg.xp,coins:cfg.coins}
}
export function eventTime(seconds){if(seconds===null)return 'À découvrir';if(seconds===0)return 'Prêt à actualiser sur place';return Math.floor(seconds/60)+' min '+String(seconds%60).padStart(2,'0')+' s'}
