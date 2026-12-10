import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const root = new URL('../public/valebrume/ultimate/', import.meta.url)
const context = vm.createContext({})
for (const name of ['blops.js','chapter/pve.js','twins.js','rescues.js','encounters.js','expansion.js']) {
  vm.runInContext(readFileSync(new URL(name, root), 'utf8'), context)
}
const {VBBlops: blops, VBTwins: twins, VBRescues: rescues, VBEncounters: encounters, VBExpansion: expansion} = context
const drops = (enemy, multiplier, ...rolls) => {
  const rng = () => { assert.ok(rolls.length, 'too many rolls'); return rolls.shift() }
  return Array.from(blops.rollKillLoot({hp:0,...enemy}, 6, 0, rng, multiplier))
}

test('sentinel is an optional secret route with a live normal route', () => {
  const routes = expansion.routeOptions(6, 156, {solo:true})
  assert.ok(routes.some(r => r.id === 'combat'))
  assert.ok(routes.some(r => r.id === 'secret' && r.variant === 'sentinel'))
  assert.ok(!expansion.routeOptions(6, 156, {solo:true, secretSeen:true}).some(r => r.id === 'secret'))
})

test('blessing crosses old drop thresholds with the same number of rolls and rarity', () => {
  assert.equal(drops({blop:'rose'}, 1, .00075, .006).length, 0)
  const result = drops({blop:'rose'}, 2, .00075, .006, .6501)
  assert.deepEqual(result.map(d => d.kind), ['card','sword'])
  assert.equal(result[1].rarity, 1)
  assert.equal(drops({blop:'rose'}, 2, .001, .008).length, 0)
  assert.equal(blops.equipmentRate(.005,.5,2), .015)
  assert.equal(blops.equipmentRate(.8,.5,2), 1)
  const rare = drops({twin:'jole'}, 2, .045, .007)
  assert.deepEqual(rare.map(d => d.kind), ['card','gloves'])
  assert.equal(drops({blop:'rose',summoned:true}, 2).length, 0)
})

test('Lou waits for both twins and preserves the chosen answer on reload', () => {
  const save = {rescues:{},expansion:expansion.normalize(),blops:blops.normalize(),forgeOre:0}
  encounters.migrateLou(save)
  assert.equal(encounters.shortcutAllowed(save, 6), false)
  assert.equal(rescues.discoverLou(save.rescues, twins.FLOOR, {jole:{x:50,y:60}}), null)
  assert.equal(rescues.discoverLou(save.rescues, twins.FLOOR, {jole:{x:50,y:60},noan:{x:200,y:140}}), 'lou')
  save.rescues.lou.answer = 'lucine'
  save.rescues.lou.step = 6
  save.rescues = rescues.normalize(JSON.parse(JSON.stringify(save.rescues)),save)
  assert.equal(save.rescues.lou.answer,'lucine')
  assert.equal(save.rescues.lou.step,6)
  assert.equal(rescues.complete(save,'lou'),true)
  assert.equal(rescues.discoverLou(save.rescues,twins.FLOOR,{jole:{},noan:{}}),null)
})

test('old Twins victories migrate and paid shortcuts require completed bosses at the original price', () => {
  const old = {rescues:{hugo:{done:true}},expansion:expansion.normalize({cleared:20,bosses:[20]})}
  encounters.migrateLou(old)
  assert.equal(old.rescues.lou.done,true)
  assert.equal(encounters.price(21),20)
  assert.equal(encounters.shortcutAllowed(old,21),true)
  assert.equal(encounters.shortcutAllowed(old,26),false)
  old.expansion.cleared = 25
  assert.equal(encounters.shortcutAllowed(old,26),false)
  old.expansion.bosses.push(25)
  assert.equal(encounters.shortcutAllowed(old,26),true)
  assert.equal(encounters.shortcutAllowed(old,22),false)
})
