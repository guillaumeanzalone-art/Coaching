import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { WORLD_SPAWN, WORLD_NPCS, WORLD_CREATURES, isWorldWalkable, findWorldPath, worldStorageKey } from '../src/rpg-world.js'
import { worldHeading, WORLD_HEADINGS, worldSkill, worldLevel, worldLevelThreshold } from '../src/rpg-world-actors.js'
import { REGION_MAPS, worldPortalAt } from '../src/rpg-world-zones.js'
const source = path => readFile(new URL(path, import.meta.url),'utf8')

test('Valebrume has a safe spawn, reachable NPCs and distinct creatures', () => {
  assert.equal(isWorldWalkable(WORLD_SPAWN.x,WORLD_SPAWN.y),true)
  assert.equal(WORLD_NPCS.length,3)
  assert.equal(WORLD_CREATURES.length,3)
  for(const npc of WORLD_NPCS)assert.ok(findWorldPath(WORLD_SPAWN,npc).length>0,npc.id)
  for(const mob of WORLD_CREATURES)assert.ok(findWorldPath(WORLD_SPAWN,mob).length>0,mob.id)
})
test('A* moves one tile at a time and never crosses obstacles', () => {
  for(const target of [{x:5,y:10},{x:17,y:14},{x:3,y:16}]) {
    const path=findWorldPath(WORLD_SPAWN,target)
    assert.ok(path.length>0)
    let prev=WORLD_SPAWN
    for(const step of path) {
      assert.equal(isWorldWalkable(step.x,step.y),true)
      const dx=Math.abs(prev.x-step.x),dy=Math.abs(prev.y-step.y)
      assert.equal(Math.max(dx,dy),1)
      if(dx&&dy){assert.equal(isWorldWalkable(prev.x,step.y),true);assert.equal(isWorldWalkable(step.x,prev.y),true)}
      prev=step
    }
    assert.deepEqual(prev,target)
  }
  assert.deepEqual(findWorldPath(WORLD_SPAWN,{x:7,y:5}),[])
  assert.deepEqual(findWorldPath(WORLD_SPAWN,{x:-1,y:11}),[])
  assert.deepEqual(findWorldPath(WORLD_SPAWN,WORLD_SPAWN),[])
})
test('world profile saves remain local and namespaced', async () => {
  assert.notEqual(worldStorageKey('killian'),worldStorageKey('guillaume'))
  assert.ok(worldStorageKey('a b').includes('%20'))
  const world=await source('../src/rpg-world.js')
  assert.doesNotMatch(world,/from ['"]\.\/supabase/)
  assert.doesNotMatch(world,/supabase\.(?:rpc|from|auth)/)
})
test('RPG has a new exploration tab without removing the legacy progression', async () => {
  const rpg=await source('../src/rpg.js')
  assert.match(rpg,/mountRpgWorld/)
  assert.match(rpg,/data-rpg-tab="world"/)
  assert.match(rpg,/data-rpg-tab="progression"/)
  assert.match(rpg,/data-rpg-tab="equipment"/)
  assert.match(rpg,/disposeWorld\?\.\(\)/)
})

test('eight-direction walking includes direct diagonals and all facings', () => {
  assert.deepEqual(findWorldPath({x:11,y:11},{x:13,y:13}),[{x:12,y:12},{x:13,y:13}])
  const headings=new Set([[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]].map(([x,y])=>worldHeading(x,y)))
  assert.equal(headings.size,WORLD_HEADINGS.length)
})
test('every connected region has walkable arrivals, reachable portals and monsters', () => {
  for (const [id,zone] of Object.entries(REGION_MAPS)) {
    assert.equal(isWorldWalkable(zone.spawn.x,zone.spawn.y,id),true)
    for(const p of zone.portals) {
      assert.ok(findWorldPath(zone.spawn,p,id).length>0,id+' '+p.label)
      assert.equal(worldPortalAt(id,p.x,p.y),p)
      assert.equal(isWorldWalkable(p.arrival.x,p.arrival.y,p.to),true)
    }
    for(const m of zone.creatures||[])assert.ok(findWorldPath(zone.spawn,m,id).length>0,m.id)
    for(const n of zone.npcs||[])assert.ok(findWorldPath(zone.spawn,n,id).length>0,n.id)
  }
  assert.ok(REGION_MAPS.ruins.creatures.some(c=>c.boss))
})
test('class skill costs, cooldowns and progression are distinct and deterministic', () => {
  assert.equal(new Set(['warrior','archer','mage'].map(c=>worldSkill(c).name)).size,3)
  assert.ok(worldSkill('archer').range>worldSkill('warrior').range)
  for(const c of ['warrior','archer','mage']) {
    assert.ok(worldSkill(c).cost>0)
    assert.ok(worldSkill(c).cooldown>=2000)
  }
  for(let level=1;level<=20;level++)assert.equal(worldLevel(worldLevelThreshold(level)),level)
})
