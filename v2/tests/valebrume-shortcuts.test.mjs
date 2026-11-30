import {test} from 'node:test'
import assert from 'node:assert/strict'
import {migrateProgress,chooseClass,assignSkill,statsFor} from '../src/rpg-world-progression.js'
import {normalizeShortcuts,setShortcut,shortcutSkills,shortcutAbility,potionCount,shortcutRemaining} from '../src/rpg-world-shortcuts.js'
test('legacy selected talent and potion migrate; empty slots stay empty on reload',()=>{
 const p=migrateProgress({valebrume:{classId:'archer',classConfirmed:true,nodes:['a_range','a_snare'],activeSkill:'a_snare'}})
 assert.deepEqual(normalizeShortcuts(p),{skills:['a_snare',null,null,null],potions:['potion',null]})
 assert.ok(setShortcut(p,'skills',0,null));assert.ok(setShortcut(p,'potions',0,null))
 const q=migrateProgress({valebrume:JSON.parse(JSON.stringify(p))});assert.deepEqual(normalizeShortcuts(q),{skills:[null,null,null,null],potions:[null,null]})
})
test('only acquired active class abilities; no duplicated shortcut or changes to stats',()=>{
 const p=migrateProgress({});chooseClass(p,'archer');p.nodes=['a_range','a_snare'];normalizeShortcuts(p);const s=statsFor(p)
 assert.deepEqual(shortcutSkills(p).map(x=>x.id),['starter','career','a_snare'])
 assert.equal(setShortcut(p,'skills',1,'a_range'),false);assert.equal(setShortcut(p,'skills',1,'a_double'),false);assert.equal(setShortcut(p,'skills',1,'m_frost'),false)
 assert.ok(setShortcut(p,'skills',1,'a_snare'));assert.ok(setShortcut(p,'skills',0,'a_snare'));assert.deepEqual(p.shortcuts.skills,['a_snare','starter',null,null]);assert.deepEqual(statsFor(p),s)
 assert.equal(shortcutRemaining(shortcutAbility(p,'a_snare'),2000,1000),2000)
 assert.equal(setShortcut(p,'potions',1,'mana_potion'),false);assert.ok(setShortcut(p,'potions',1,'potion'));assert.deepEqual(p.shortcuts.potions,[null,'potion'])
})
test('healing potion count matches bag reserve and preserves zero assignment',()=>{
 const p=migrateProgress({valebrume:{classId:'archer',classConfirmed:true,bag:[{id:'potion',quantity:2}]}})
 normalizeShortcuts(p);assert.equal(potionCount(p,{potions:3}),5)
 p.bag=[];assert.equal(potionCount(p,{potions:0}),0);assert.equal(normalizeShortcuts(p).potions[0],'potion')
})
