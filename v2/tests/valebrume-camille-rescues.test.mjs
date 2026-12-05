import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const root = new URL('../public/valebrume/ultimate/', import.meta.url)
const context = vm.createContext({})
for (const name of ['combat-flow.js', 'blops.js', 'camille.js', 'expansion.js', 'blop-combat.js', 'rescues.js']) {
  vm.runInContext(readFileSync(new URL(name, root), 'utf8'), context)
}
const {VBCamille: camille, VBCombatFlow: flow, VBExpansion: expansion, VBBlops: blops, VBRescues: rescues, VBBlopCombat: gel} = context
const plain = value => JSON.parse(JSON.stringify(value))

test('Camille has deterministic independent stock and retains an optional solo route', () => {
  const found = new Set()
  for (let i = 0; i < 80; i++) {
    const seed = i * 713 + 3
    const stock = camille.stock(seed, 3)
    assert.deepEqual(stock, camille.stock(seed, 3))
    assert.ok(stock.length >= 3 && stock.length <= 5 && new Set(stock).size === stock.length)
    found.add(stock.includes('forbidden'))
    assert.ok(expansion.routeOptions(3, seed, {solo:true}).some(r => r.id === 'camille'))
    assert.ok(!expansion.routeOptions(3, seed, {solo:true, challenge:true}).some(r => r.id === 'camille'))
    assert.ok(!expansion.routeOptions(3, seed, {solo:false}).some(r => r.id === 'camille'))
    assert.equal(camille.offer(6, seed, 3), false)
  }
  assert.equal(found.size, 2)
})

test('Camille persists stats, takes payment once and safely resumes a paid massage', () => {
  const seed = Array.from({length:400}, (_, i) => i * 713 + 3).find(s => ['protein','creatine','infernal'].every(id => camille.stock(s, 3).includes(id)))
  const run = {seed}, save = {essence:39}
  assert.equal(camille.buy({essence:0}, run, 3, 'protein'), 'poor')
  const player = {max:100, baseMax:100, hp:50, mastery:9, speed:100, damage:50, overshoot:true}
  for (const id of ['protein','creatine','infernal']) assert.equal(camille.buy(save, run, 3, id), 'ok')
  assert.equal(camille.buy(save, run, 3, 'protein'), 'unavailable')
  assert.equal(save.essence, 0)
  camille.apply(player, camille.modifiers(run), {addHealth:true})
  assert.equal(player.max, 115)
  assert.equal(player.hp, 65)
  assert.equal(player.damage, 60)
  assert.equal(flow.capacity(player), 115)
  flow.spend(player, 1, 0)
  assert.equal(player.mastery, 7.9)
  const cloned = plain(run)
  camille.normalizeRun(cloned)
  camille.apply(player, camille.modifiers(cloned))
  assert.equal(player.max, 115)
  assert.equal(player.damage, 60)
  let shop = camille.getShop(cloned, 3)
  save.essence = 8
  assert.equal(camille.bookMassage(save, shop), 'ok')
  assert.equal(camille.bookMassage(save, shop), 'unavailable')
  shop = plain(shop)
  assert.equal(camille.completeMassage(player, shop), true)
  assert.equal(player.hp, 115)
  assert.equal(player.overshoot, false)
  assert.equal(camille.completeMassage(player, shop), false)
  assert.equal(save.essence, 0)
  assert.equal(camille.modifiers({seed}).damage, 0)
})

test('old victories and already used services migrate; fresh saves require real rescues', () => {
  const blank = {expansion:expansion.normalize(), blops:blops.normalize(), paragonV3:{owned:[]}}
  assert.deepEqual(plain(rescues.normalize(null, blank)), {})
  blank.expansion.bosses = [8, 15]
  assert.deepEqual(plain(rescues.normalize(null, blank)), {lucine:{done:true},hugo:{done:true}})
  const current = {}
  assert.equal(rescues.discover(current, 8, {blop:'rouge', x:20, y:30}), null)
  assert.equal(rescues.discover(current, 8, {blop:'violet', x:181, y:194}), 'lucine')
  current.lucine.step = 4
  assert.equal(rescues.normalize(plain(current), blank).lucine.step, 4)
  assert.equal(rescues.discover(current, 8, {blop:'violet', x:190, y:195}), 'lucine')
  assert.equal(current.lucine.step, 4)
  assert.equal(rescues.unlocked(current, 'lucine'), false)
  current.lucine.done = true
  assert.equal(rescues.discover(current, 8, {blop:'violet', x:181, y:194}), null)
  assert.equal(rescues.unlocked(rescues.normalize(plain(current), blank), 'lucine'), true)
})

test('Hugo uses real materials and saves the deterministic equipment he makes', () => {
  const save = {expansion:{dust:22}, blops:blops.normalize(), forgeOre:4, rescues:{}}
  assert.equal(blops.craftHugo(save, 'sword'), null)
  save.rescues.hugo = {done:true}
  const sword = blops.craftHugo(save, 'sword')
  const armor = blops.craftHugo(save, 'armor')
  assert.equal(save.expansion.dust, 0)
  assert.equal(save.forgeOre, 0)
  assert.equal(blops.craftHugo(save, 'sword'), null)
  assert.notEqual(sword.id, armor.id)
  assert.deepEqual(plain(blops.normalize(plain(save.blops)).gear), plain([sword,armor]))
})

test('poison ticks once per target and summoned protectors stay reward-free', () => {
  const p = {x:100,y:150,hp:500,r:8}, ally = {x:117,y:150,hp:500,r:8}, calls = []
  const arena = {targets:() => [p,ally], hurt:(actor,n,damageType) => calls.push({actor,n,damageType})}
  const pond = {x:100,y:150,radius:14,d:5,ticks:{}}
  gel.updatePoison(arena, pond, 5)
  gel.updatePoison(arena, pond, 5.2)
  assert.equal(calls.length, 2)
  ally.x += 60
  gel.updatePoison(arena, pond, 5.7)
  assert.equal(calls.length, 3)
  assert.equal(calls[2].actor, p)
  assert.equal(calls[2].damageType, 'poison')
  const king = {id:34,blop:'rouge'}, guard = {hp:15,gelOwner:34,gelShield:4,summoned:true,blop:'rose'}
  assert.equal(gel.protection(king, [guard]), .44)
  gel.clearGel(king, {enemies:() => [guard]})
  assert.equal(gel.protection(king, [guard]), 1)
  assert.equal(blops.rollKillLoot(guard,15,0,() => assert.fail('reward roll for summoned guard')).length, 0)
})
