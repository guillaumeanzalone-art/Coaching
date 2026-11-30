import test from 'node:test'
import assert from 'node:assert/strict'
import {CAREERS,initialCareer,evolveCareer} from '../src/rpg-world-careers.js'
import {masteryForCareer,careerAbility,criticalChance,impactRecovery} from '../src/rpg-world-career-mastery.js'
import {migrateProgress,chooseClass,statsFor,availablePoints,assignSkill,selectedSkill} from '../src/rpg-world-progression.js'
import {normalizeShortcuts,setShortcut,shortcutAbility} from '../src/rpg-world-shortcuts.js'
test('all 31 career masteries are valid and advanced skills replace rather than stack',()=>{
 const names=new Set()
 for(const c of CAREERS){
  const m=masteryForCareer(c)
  if(c.id==='novice'){assert.equal(m,null);continue}
  assert.ok(m&&m.ability.cost>0&&m.ability.cooldown>=4000&&m.ability.range>0)
  names.add(m.ability.name)
  if(c.rank===3){const parent=masteryForCareer(CAREERS.find(x=>x.id===c.parent));assert.deepEqual(m.stats,parent.stats);assert.equal(m.ability.multiplier,Math.round(parent.ability.multiplier*112)/100)}
 }
 assert.equal(names.size,31)
})
test('actual evolution grants only current mastery; existing talents, bag and shortcuts survive',()=>{
 const p=migrateProgress({});assert.ok(initialCareer(p,'warrior',chooseClass));p.nodes=['w_guard'];p.earned=49
 const before=statsFor(p),bag=JSON.stringify(p.bag),points=availablePoints(p)
 assert.ok(assignSkill(p,'career'));assert.ok(setShortcut(p,'skills',0,'career'))
 assert.ok(evolveCareer(p,'branche_0_1',40,chooseClass));const branch=statsFor(p)
 assert.equal(branch.defense,before.defense+4);assert.equal(branch.hp,before.hp+18)
 assert.ok(evolveCareer(p,'branche_0_1_avance',50,chooseClass))
 assert.deepEqual(statsFor(p),branch);assert.equal(JSON.stringify(p.bag),bag);assert.equal(availablePoints(p),points)
 const q=migrateProgress({valebrume:JSON.parse(JSON.stringify(p))});normalizeShortcuts(q)
 assert.equal(q.shortcuts.skills[0],'career');assert.equal(selectedSkill(q).name,'Égide sacrée suprême');assert.equal(shortcutAbility(q,'career').guard,9)
})
test('novice cannot assign mastery, crit bonus follows real career, recovery capped',()=>{
 const p=migrateProgress({});initialCareer(p,'novice',chooseClass);assert.equal(careerAbility(p),null);assert.equal(assignSkill(p,'career'),false);assert.equal(criticalChance(p),.13)
 assert.ok(evolveCareer(p,'metier_3',10,chooseClass));assert.ok(evolveCareer(p,'branche_3_0',40,chooseClass));assert.equal(criticalChance(p),.19)
 assert.deepEqual(impactRecovery({heal:24,mana:8},{hp:95,maxHp:100,sp:89,maxSp:90}),{heal:5,mana:1})
 assert.deepEqual(impactRecovery(null,{hp:10,maxHp:100,sp:10,maxSp:90}),{heal:0,mana:0})
})
