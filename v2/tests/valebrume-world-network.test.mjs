import {test} from 'node:test'
import assert from 'node:assert/strict'
import {REGION_MAPS} from '../src/rpg-world-zones.js'
import {worldEdges,worldSafeArrival,NEW_REGIONS} from '../src/rpg-world-geography.js'
import {isWorldWalkable,findWorldPath,WORLD_CREATURES} from '../src/rpg-world.js'
import {SPAWN_CONFIG,BOSS_CONFIG,enterMap,tickPopulation} from '../src/rpg-world-ecology.js'
import {DROP_TABLES} from '../src/rpg-world-items.js'
import {monsterRank,healthDisplay} from '../src/rpg-world-monster-hud.js'
import {worldMapHtml} from '../src/rpg-world-map-ui.js'
test('all 21 outdoor maps are connected, have walkable exits and bidirectional portals',()=>{
 const maps=Object.entries(REGION_MAPS).filter(([,z])=>z.map),seen=new Set(['town']),q=['town']
 for(let i=0;i<q.length;i++)for(const p of REGION_MAPS[q[i]].portals)if(REGION_MAPS[p.to].map&&!seen.has(p.to)){seen.add(p.to);q.push(p.to)}
 assert.equal(maps.length,21);assert.equal(seen.size,21);assert.equal(worldEdges(REGION_MAPS).length,28)
 for(const [id,z] of maps){
  for(const p of z.portals){assert.ok(isWorldWalkable(p.x,p.y,id),id+' exit '+p.to);assert.ok(isWorldWalkable(p.arrival.x,p.arrival.y,p.to),id+' arrival '+p.to);assert.ok(REGION_MAPS[p.to].portals.some(q=>q.to===id));assert.ok(worldSafeArrival(p.to,p.arrival,REGION_MAPS[p.to].portals))}
  for(const a of z.portals)for(const b of z.portals)if(a!==b)assert.ok(findWorldPath(a,b,id).length,id+' path '+a.to+' '+b.to)
  if(NEW_REGIONS[id])assert.ok(z.features.length&&z.landmark)
 }
})
test('minimum populations and drop tables, no duplication after save and reload, original boss intervals',()=>{
 assert.equal(SPAWN_CONFIG.town.slime.min,5);assert.equal(BOSS_CONFIG.ancient.interval,1800000);assert.equal(BOSS_CONFIG.king.interval,7200000)
 for(const [id,z] of Object.entries(REGION_MAPS).filter(([,z])=>z.map)){
  const templates=id==='town'?WORLD_CREATURES:z.creatures,root={next:1,maps:{}},now=1000
  const opts={templates,walkable:(x,y)=>isWorldWalkable(x,y,id),portals:z.portals,player:z.spawn,npcs:z.npcs||[],rng:()=>.5}
  let map=enterMap(root,id,now,templates);tickPopulation(root,id,map,now,opts)
  if(z.safe)assert.equal(map.actors.length,0)
  for(const [species,cfg] of Object.entries(SPAWN_CONFIG[id]||{})){const mobs=map.actors.filter(a=>a.species===species);assert.equal(mobs.length,cfg.min,id+' '+species);assert.ok(DROP_TABLES[species]?.length);assert.ok(mobs.every(a=>!worldSafeArrival(id,a,z.portals)))}
  if(id==='town'){tickPopulation(root,id,map,now+7200000,opts);assert.equal(map.actors.filter(a=>a.species==='ancient').length,1);assert.equal(map.actors.filter(a=>a.species==='king').length,1)}
  const clone=JSON.parse(JSON.stringify(root)),ids=map.actors.map(a=>a.id).sort();map=enterMap(clone,id,now,templates);tickPopulation(clone,id,map,now,opts);assert.deepEqual(map.actors.map(a=>a.id).sort(),ids)
 }
})
test('boss marks and exact current HP after hit, selected target only numeric',()=>{
 const mob={species:'ancient',hp:160,maxHp:160,hitAt:0};assert.equal(monsterRank(mob),'mini');assert.equal(monsterRank({species:'king'}),'boss');assert.equal(monsterRank({species:'slime',summoned:true}),'summon');assert.equal(monsterRank({species:'slime'}),null)
 assert.equal(healthDisplay(mob,1000,true),null);mob.hitAt=2000;mob.hp=117;assert.deepEqual(healthDisplay(mob,2001,true),{hp:117,max:160,ratio:117/160,numeric:true})
 mob.hp=120;assert.equal(healthDisplay(mob,2010,true).hp,120);assert.equal(healthDisplay(mob,2010,false).numeric,false);assert.equal(healthDisplay(mob,8500,false),null);mob.hp=0;assert.equal(healthDisplay(mob,2100,true),null)
})
test('world atlas contains exactly the true connections and discovered map state',()=>{
 const html=worldMapHtml('capital',{maps:{town:{},capital:{}}})
 assert.equal([...html.matchAll(/data-world-node=/g)].length,21);assert.equal([...html.matchAll(/data-world-link=/g)].length,28);assert.match(html,/data-world-node="capital" data-discovered="true" data-world-current="true"/);assert.match(html,/2 \/ 21 zones découvertes/)
})
