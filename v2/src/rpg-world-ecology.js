import {PRAIRIE_HUNT,prairieActorNeedsRelocation} from './rpg-world-prairie.js'
import {WORLD_POP,worldSafeArrival} from './rpg-world-geography.js'
import {EXPANSION_POP,safeArrival} from './rpg-world-expansion.js'
// All population and event timings use epoch milliseconds. Inject clock/rng only in tests.
const box=(x1,y1,x2,y2)=>({x1,y1,x2,y2})
const pop=(min,max,zones,respawn=[8000,20000],extra=[35000,70000])=>({min,max,zones,respawn,extra})
export const SPAWN_CONFIG={
 ...WORLD_POP,
 town:{
  slime:pop(5,8,PRAIRIE_HUNT.slime),
  wolf:pop(1,1,PRAIRIE_HUNT.wolf),golem:pop(1,1,PRAIRIE_HUNT.golem)
 },
 forest:{...EXPANSION_POP.forest,'forest-slime':pop(1,1,[box(7,9,9,11)]),'forest-wolf':pop(1,1,[box(14,8,16,10)]),'forest-golem':pop(1,1,[box(16,11,19,13)]),'wolf-chief':pop(1,1,[box(14,10,19,13)],[1800000,1800000])},
 marsh:EXPANSION_POP.marsh,stonewatch:EXPANSION_POP.stonewatch,
 ruins:{'ruin-golem':pop(1,1,[box(8,9,10,11)]),'ruin-wolf':pop(1,1,[box(13,8,15,10)]),'ruin-boss':pop(1,1,[box(17,10,19,12)],[60000,90000])}
}
export const BOSS_CONFIG={
 ancient:{interval:30*60*1000,zones:PRAIRIE_HUNT.ancient,template:{id:'ancient',kind:'slime',name:'Mousselet Ancien',maxHp:160,damage:15,reward:110,coins:35,color:'#c7e18e',boss:true,eventBoss:true,magic:true,aoeRadius:1.6,aoeDamage:26,aoeDelay:1100,aoeCooldown:4500}},
 king:{interval:2*60*60*1000,zones:PRAIRIE_HUNT.king,template:{id:'king',kind:'slime',name:'Roi des Mousses',maxHp:480,damage:22,reward:350,coins:120,color:'#ffd276',boss:true,eventBoss:true,magic:true,aoeRadius:2.5,aoeDamage:40,aoeDelay:1200,aoeCooldown:3700}}
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const randomDelay=(range,rng)=>range[0]+Math.floor(rng()*(range[1]-range[0]+1))
export function ecologyFor(p){return p.ecology||=( {next:1,maps:{}} )}
export function chooseSpawn(zones,occupied,walkable,portals,player,rng=Math.random,avoid=[]){
 const cells=new Map()
 for(const z of zones)for(let y=z.y1;y<=z.y2;y++)for(let x=z.x1;x<=z.x2;x++){
  const q={x,y}
  if(walkable(x,y)&&(!player||dist(q,player)>1)&&!portals.some(a=>dist(q,a)<=2)&&!occupied.some(a=>dist(q,a)<.99)&&!avoid.some(a=>dist(q,a)<.99))cells.set(x+','+y,q)
 }
 const list=[...cells.values()];return list.length?list[Math.min(list.length-1,Math.floor(rng()*list.length))]:null
}
export function spawnActor(root,template,position,extra={}){
 const species=template.id
 return {...template,...position,...extra,id:species+'#'+root.next++,species,hp:template.maxHp,homeX:position.x,homeY:position.y,drawX:position.x,drawY:position.y,hitAt:0,attackAt:0,moveAt:0,move:null}
}
export function enterMap(root,id,now,templates){
 let map=root.maps[id]
 if(!map){map=root.maps[id]={actors:[],pending:{},extra:{},bosses:{},visited:now}
 for(const [species,cfg] of Object.entries(SPAWN_CONFIG[id]||{})){map.pending[species]=Array.from({length:cfg.min},()=>({due:now}));map.extra[species]=now+cfg.extra[0]}
 if(id==='town')for(const [species,cfg] of Object.entries(BOSS_CONFIG))map.bosses[species]={due:now+cfg.interval,active:null}
 }
 // Populate a newly introduced species once, without touching existing timers.
 for(const [species,cfg] of Object.entries(SPAWN_CONFIG[id]||{}))if(!Object.hasOwn(map.pending,species)){map.pending[species]=Array.from({length:Math.max(0,cfg.min-map.actors.filter(a=>a.species===species&&a.hp>0).length)},()=>({due:now}));map.extra[species]=now+cfg.extra[0]}
 // Existing persisted actors retain HP, ids, position and wave flags; transient animation clocks reset.
 for(const a of map.actors){a.drawX=a.x;a.drawY=a.y;a.move=null;a.hitAt=0;a.attackAt=0;a.moveAt=0;a.rootUntil=0;a.slowUntil=0;a.cast=null;a.aoeAt=0;a.recoverUntil=0;a.vulnerableUntil=0;a.aggroUntil=0}
 return map
}
export function tickPopulation(root,id,map,now,{templates,walkable,portals=[],player,npcs=[],rng=Math.random,announce=()=>{}}){
 let changed=false
 const spawnWalkable=(x,y)=>walkable(x,y)&&!safeArrival(id,{x,y},portals)&&!worldSafeArrival(id,{x,y},portals)
 const occupied=()=>[...map.actors.filter(a=>a.hp>0),...npcs]
 if(id==='town'&&map.prairieVersion!==1){for(const a of map.actors){if(a.hp<=0||!prairieActorNeedsRelocation(a))continue;const owner=a.summoned&&map.actors.find(m=>m.id===a.owner);const zone=owner?[box(owner.x-3,owner.y-3,owner.x+3,owner.y+3)]:a.summoned?PRAIRIE_HUNT.king:PRAIRIE_HUNT[a.species];const pos=chooseSpawn(zone,occupied(),spawnWalkable,portals,player,rng);if(pos){Object.assign(a,pos,{homeX:pos.x,homeY:pos.y,drawX:pos.x,drawY:pos.y,move:null,cast:null});changed=true}}map.prairieVersion=1;changed=true}
 for(const [species,cfg] of Object.entries(SPAWN_CONFIG[id]||{})){
  const template=templates.find(t=>t.id===species);if(!template)continue
  let count=map.actors.filter(a=>a.hp>0&&a.species===species&&!a.summoned).length
  const pending=map.pending[species]||=([])
  while(count+pending.length<cfg.min){pending.push({due:now+randomDelay(cfg.respawn,rng)});changed=true}
  for(let i=pending.length-1;i>=0;i--){
   const entry=pending[i];if(entry.due>now||count>=cfg.max)continue
   const pos=chooseSpawn(cfg.zones,occupied(),spawnWalkable,portals,player,rng,entry.avoid?[entry.avoid]:[])
   if(!pos){entry.due=now+3000;changed=true;continue}
   map.actors.push(spawnActor(root,template,pos));pending.splice(i,1);count++;changed=true
  }
  if(count+pending.length>=cfg.max)continue
  if(now>=(map.extra[species]??Infinity)){
   map.extra[species]=now+randomDelay(cfg.extra,rng);changed=true
   if(count>=cfg.min&&rng()<.5){const pos=chooseSpawn(cfg.zones,occupied(),spawnWalkable,portals,player,rng);if(pos)map.actors.push(spawnActor(root,template,pos))}
  }
 }
 if(id==='town')for(const [species,cfg] of Object.entries(BOSS_CONFIG)){
  const event=map.bosses[species]||=( {due:now+cfg.interval,active:null} )
  const live=map.actors.find(a=>a.hp>0&&a.species===species)
  if(live){event.active=live.id;if(now>=event.due){event.due=now+cfg.interval;changed=true}continue}
  event.active=null
  if(now<event.due)continue
  const pos=chooseSpawn(cfg.zones,occupied(),spawnWalkable,portals,player,rng)
  if(!pos)continue
  const a=spawnActor(root,cfg.template,pos,{waves:[]});map.actors.push(a);event.active=a.id;event.due=now+cfg.interval;changed=true
  announce(a.name+' est apparu dans la Prairie de l’Aube !')
 }
 return changed
}
export function removeActor(map,id,actor,now,rng=Math.random){
 const i=map.actors.indexOf(actor);if(i>=0)map.actors.splice(i,1)
 if(actor.summoned)return
 const cfg=SPAWN_CONFIG[id]?.[actor.species]
 if(cfg){const count=map.actors.filter(a=>a.hp>0&&a.species===actor.species&&!a.summoned).length,pending=map.pending[actor.species]||=[]
 while(count+pending.length<cfg.min)pending.push({due:now+randomDelay(cfg.respawn,rng),avoid:{x:actor.x,y:actor.y}})}
 if(actor.eventBoss){const event=map.bosses[actor.species];if(event){event.active=null;if(event.due<=now)event.due=now+BOSS_CONFIG[actor.species].interval}removeSummons(map,actor.id)}
}
export function removeSummons(map,owner){for(let i=map.actors.length-1;i>=0;i--)if(map.actors[i].summoned&&map.actors[i].owner===owner)map.actors.splice(i,1)}
export function bossWaves(root,map,boss,template,{walkable,portals=[],player,npcs=[],rng=Math.random}){
 if(boss.species!=='king'||boss.hp<=0)return []
 boss.waves||=[]
 const spawned=[]
 for(const [threshold,count] of [[.70,3],[.35,4]])if(boss.hp/boss.maxHp<=threshold&&!boss.waves.includes(threshold)){
  boss.waves.push(threshold)
  const zone=[box(boss.x-3,boss.y-3,boss.x+3,boss.y+3)]
  for(let i=0;i<count;i++){const pos=chooseSpawn(zone,[...map.actors,...npcs],walkable,portals,player,rng);if(pos){const a=spawnActor(root,template,pos,{summoned:true,owner:boss.id,name:'Mousselet invoqué',reward:0,coins:0});map.actors.push(a);spawned.push(a)}}
 }
 return spawned
}
export function resetBossCombat(map){for(const a of [...map.actors])if(a.eventBoss){removeSummons(map,a.id);a.hp=a.maxHp;a.waves=[];a.cast=null;a.aoeAt=0}}
