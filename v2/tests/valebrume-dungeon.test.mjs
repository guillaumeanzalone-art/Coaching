import test from 'node:test'
import assert from 'node:assert/strict'
import {DUNGEON_IDS,DUNGEON_REGIONS,DUNGEON_REWARD,beginDungeon,enterDungeonRoom,dungeonPortals,canEnterDungeon,clearDungeonRoom,leaveDungeon,dungeonObjective} from '../src/rpg-world-dungeon.js'
import {REGION_MAPS} from '../src/rpg-world-zones.js'
import {enterMap,spawnActor,tickPopulation,removeActor} from '../src/rpg-world-ecology.js'
import {isWorldWalkable,findWorldPath} from '../src/rpg-world.js'
import {ITEMS} from '../src/rpg-world-items.js'
test('three rooms have traversable entrances, exits and encounters',()=>{
 const entrance=REGION_MAPS.ruins.portals.find(p=>p.to===DUNGEON_IDS[0])
 assert.ok(entrance&&isWorldWalkable(entrance.x,entrance.y,'ruins'))
 const p={},root={maps:{},next:1};beginDungeon(p,root)
 for(const id of DUNGEON_IDS){
  const z=DUNGEON_REGIONS[id],map=enterMap(root,id,1000,[])
  enterDungeonRoom(p,root,id,map,spawnActor)
  assert.ok(isWorldWalkable(z.spawn.x,z.spawn.y,id))
  for(const a of [...map.actors,...z.portals]){assert.ok(isWorldWalkable(a.x,a.y,id));assert.ok(findWorldPath(z.spawn,a,id).length)}
  assert.equal(dungeonPortals(p,id,z.portals).length,1)
  assert.equal(dungeonObjective(p,id,map.actors).includes('restant'),true)
 }
})
test('finite encounters, saved health, guarded progression, one reward per run and exclusive first clear',()=>{
 let p={},root={maps:{},next:1};beginDungeon(p,root)
 assert.equal(canEnterDungeon(p,'town',DUNGEON_IDS[0]),false)
 assert.equal(canEnterDungeon(p,'ruins',DUNGEON_IDS[0]),true)
 for(let run=0;run<2;run++){
  if(run)beginDungeon(p,root)
  for(const [i,id] of DUNGEON_IDS.entries()){
   let map=enterMap(root,id,1000,[]);enterDungeonRoom(p,root,id,map,spawnActor)
   assert.equal(map.actors.length,i===2?1:3)
   const next=DUNGEON_IDS[i+1];if(next)assert.equal(canEnterDungeon(p,id,next),false)
   assert.equal(clearDungeonRoom(p,id,map),null)
   map.actors[0].hp=1
   ;[p,root]=JSON.parse(JSON.stringify([p,root]));map=enterMap(root,id,2000,[]);enterDungeonRoom(p,root,id,map,spawnActor)
   assert.equal(map.actors[0].hp,1)
   for(const a of [...map.actors])removeActor(map,id,a,2000,()=>.5)
   tickPopulation(root,id,map,99999999,{templates:[],walkable:()=>true,portals:[],rng:()=>.5})
   assert.equal(map.actors.length,0)
   const reward=clearDungeonRoom(p,id,map)
   assert.equal(dungeonPortals(p,id,DUNGEON_REGIONS[id].portals).length,2)
   assert.equal(clearDungeonRoom(p,id,map),null)
   if(next){assert.equal(reward.finished,false);assert.equal(canEnterDungeon(p,id,next),true)}
   else{assert.equal(reward.xp,DUNGEON_REWARD.xp);assert.equal(reward.coins,DUNGEON_REWARD.coins);assert.equal(reward.item,run?null:'arkane_seal')}
  }
  leaveDungeon(p,root);assert.equal(p.dungeon.active,false);assert.equal(p.dungeon.completions,run+1);assert.equal(Object.keys(root.maps).length,0)
 }
 assert.equal(ITEMS.arkane_seal.slot,'accessory');assert.equal(ITEMS.arkane_seal.rarity,4)
})
