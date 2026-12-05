import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const root = new URL('../public/valebrume/ultimate/', import.meta.url)
class Image {
  set src(path) {
    this.complete = true
    const sizes = path.includes('jolan-action') ? [704,264] : path.includes('noe-action') ? [704,176]
      : path.includes('jonathan') ? [768,96] : [512,64]
    ;[this.naturalWidth,this.naturalHeight] = sizes
  }
}
const context = vm.createContext({Image})
for (const name of ['encounter-health.js','twins.js','jonathan.js','boss-visuals.js']) {
  vm.runInContext(readFileSync(new URL(name, root), 'utf8'), context)
}
const {VBEncounterHealth: health, VBBossVisuals: art, VBJonathan: jonathan} = context

test('ordinary growth is bounded and high health is reserved for the elite leader', () => {
  const mob = {type:'wolf',undead:'goule'}
  assert.equal(health.hp(mob,12),82)
  assert.ok(health.hp(mob,25)>health.hp(mob,12))
  assert.equal(health.hp(mob,90),health.hp(mob,900))
  assert.equal(health.hp({...mob,elite:true},12),90)
  assert.equal(health.hp({...mob,elite:true,champion:true},12),633)
  assert.equal(health.hp({...mob,elite:true,champion:true},12,{eliteAffix:1.15}),728)
  assert.equal(health.hp(mob,12,{player:{damage:10000}}),health.hp(mob,12))
})

test('boss, optional and endless budgets are separate, and death survives migration', () => {
  const boss = {type:'boss',speed:22,hp:245,max:245}
  assert.equal(health.hp(boss,8),520)
  assert.equal(health.hp({...boss,secret:'sentinel'},6),385)
  assert.equal(health.hp(boss,3,{side:'rift'}),1740)
  assert.ok(health.hp(boss,65,{nightmare:true})>health.hp(boss,65))
  assert.equal(health.hp(boss,500),health.hp(boss,50000))
  const live = {...boss,hp:123}
  const dead = {...boss,hp:0}
  health.apply(live,8,{},true)
  health.apply(dead,8,{},true)
  assert.equal(live.hp,261)
  assert.equal(dead.hp,0)
  assert.equal(live.speed,22)
})

test('both twins have separate health pools and the original clips match their attack phases', () => {
  assert.equal(health.hp({type:'boss',twin:'jole'},20),250)
  assert.equal(health.hp({type:'boss',twin:'noan'},20),365)
  assert.notEqual(art.portrait('jole'),art.portrait('noan'))
  const joe = {cast:{step:'fan',time:.3,max:.8}}
  const noan = {cast:{step:'heal',time:.3,max:.8}}
  for (const [id,e] of [['jole',joe],['noan',noan]]) {
    assert.equal(art.pose(id,e).useClip,true,id)
    assert.equal(art.pose(id,e,true).cell,64,id)
    e.cast=null
    e.release=.24
    assert.equal(art.pose(id,e).useClip,true,id)
  }
})

test('Jonathan keeps native dimensions and faces the locked impact point', () => {
  const boss = jonathan.create(1,180,254)
  boss.cast = jonathan.cast(boss,{x:260,y:254})
  art.update(boss,boss.x,boss.y,{x:100,y:254},1/60)
  const pose = art.pose('jonathan',boss)
  assert.equal(boss.r,24)
  assert.equal(pose.face,2)
  assert.equal(pose.cell,96)
  assert.equal(pose.baseline,94)
})
