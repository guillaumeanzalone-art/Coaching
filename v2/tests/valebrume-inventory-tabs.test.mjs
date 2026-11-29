import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ITEMS,SLOTS} from '../src/rpg-world-items.js'
import {migrateProgress,chooseClass,addItem,equip,unequip,statsFor,damageFor} from '../src/rpg-world-progression.js'
import {equipmentAppearance} from '../src/rpg-world-equipment.js'
import {filterInventory,inventoryIconSvg,inventoryHasLocalIcon} from '../src/rpg-world-inventory-art.js'
import {inventoryComparison} from '../src/rpg-world-progression-ui.js'
test('all known items have local art and empty slots are neutral',()=>{
 for(const [id,i] of Object.entries(ITEMS)){assert.ok(inventoryHasLocalIcon(id),id);const svg=inventoryIconSvg(id);assert.match(svg,/viewBox="0 0 32 32"/);assert.match(svg,/<path/)}
 for(const slot of SLOTS)assert.match(inventoryIconSvg(slot,{empty:true}),/opacity=".45"/)
 assert.notEqual(inventoryIconSvg('starter_bow'),inventoryIconSvg('wolf_bow'))
 assert.notEqual(inventoryIconSvg('wolf_coat'),inventoryIconSvg('potion'))
})
test('filters preserve the inventory and respect real slots and class restrictions',()=>{
 const p=migrateProgress({});chooseClass(p,'archer');const entries=[{id:'starter_bow'},{id:'starter_sword'},{id:'wolf_coat'},{id:'potion'},{id:'flax'}],before=JSON.stringify(entries)
 assert.equal(filterInventory(entries,p,'all').length,5)
 assert.equal(filterInventory(entries,p,'equipment').length,3)
 assert.deepEqual(filterInventory(entries,p,'consumables').map(x=>x.id),['potion'])
 assert.deepEqual(filterInventory(entries,p,'materials').map(x=>x.id),['flax'])
 assert.deepEqual(filterInventory(entries,p,'equipment','weapon').map(x=>x.id),['starter_bow'])
 assert.deepEqual(filterInventory(entries,p,'equipment','armor').map(x=>x.id),['wolf_coat'])
 assert.equal(JSON.stringify(entries),before)
})
test('real appearance and stats change only on equip, persist and revert on removal',()=>{
 const p=migrateProgress({});chooseClass(p,'archer')
 const before=damageFor(p,0),weapon=p.bag.find(x=>x.uid===p.equipped.weapon),moon=addItem(p,'wolf_bow')[0],coat=addItem(p,'wolf_coat')[0]
 assert.equal(equipmentAppearance(p).weapon,'bow-wood');assert.equal(damageFor(p,0),before)
 assert.deepEqual(inventoryComparison(ITEMS.wolf_bow,ITEMS[weapon.id]),[{key:'damage',value:7,delta:4},{key:'range',value:.8,delta:.8}])
 assert.ok(equip(p,moon.uid));assert.ok(equip(p,coat.uid))
 assert.equal(equipmentAppearance(p).weapon,'bow-moon');assert.equal(equipmentAppearance(p).armor,'travel-coat')
 assert.equal(damageFor(p,0),before+4);assert.equal(statsFor(p).defense,3)
 const restored=migrateProgress({valebrume:JSON.parse(JSON.stringify(p))})
 assert.deepEqual(equipmentAppearance(restored),equipmentAppearance(p));assert.deepEqual(statsFor(restored),statsFor(p))
 assert.ok(unequip(restored,'weapon'));assert.equal(equipmentAppearance(restored).weapon,null)
 assert.ok(unequip(restored,'armor'));assert.equal(equipmentAppearance(restored).armor,null)
})
