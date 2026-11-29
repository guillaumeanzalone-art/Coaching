import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { WORLD_SPAWN, WORLD_NPCS, WORLD_CREATURES, isWorldWalkable, findWorldPath, worldStorageKey } from '../src/rpg-world.js'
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
      assert.equal(Math.abs(prev.x-step.x)+Math.abs(prev.y-step.y),1)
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
