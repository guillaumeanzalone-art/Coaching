import test from 'node:test'
import assert from 'node:assert/strict'
import {ITEMS} from '../src/rpg-world-items.js'
import {refineGear,socketGem,refineQuote,gemQuote,effectiveGearStats,refineLevel,gearName,gemFor} from '../src/rpg-world-refinement.js'
import {migrateProgress,chooseClass,addItem,equip,statsFor,unequip} from '../src/rpg-world-progression.js'
function fixture(){const p=migrateProgress({});chooseClass(p,'warrior');for(const id of ['stone','basalt','arkane_shard','bark','flax','ancient_gel'])addItem(p,id,100);const a=addItem(p,'arkane_blade')[0],b=addItem(p,'arkane_blade')[0];equip(p,a.uid);return {p,a,b}}
test('15 guaranteed improvements consume exact materials and gold, affect only the chosen instance',()=>{
 const {p,a,b}=fixture();let coins=10000,initial=statsFor(p).damage
 for(let rank=0;rank<15;rank++){const q=refineQuote(a),[id,n]=Object.entries(q.materials)[0],qty=p.bag.find(e=>e.id===id).quantity,old=coins,r=refineGear(p,coins,a.uid,rank);assert.ok(r);coins=r.coins;assert.equal(coins,old-q.gold);assert.equal(p.bag.find(e=>e.id===id).quantity,qty-n);assert.equal(refineLevel(a),rank+1)}
 assert.equal(refineQuote(a),null);assert.equal(refineLevel(b),0);assert.equal(statsFor(p).damage,initial+15);assert.equal(effectiveGearStats(a).damage,ITEMS.arkane_blade.stats.damage+15);assert.equal(effectiveGearStats(b).damage,ITEMS.arkane_blade.stats.damage)
 const before=JSON.stringify(p);assert.equal(refineGear(p,coins,a.uid,15),null);assert.equal(JSON.stringify(p),before);assert.ok(gearName(a).endsWith(' +15'))
})
test('unaffordable, stale, and invalid requests never debit resources',()=>{
 const {p,a}=fixture(),before=JSON.stringify(p)
 for(const [coins,uid,rank] of [[0,a.uid,0],[1000,a.uid,2],[1000,'nonexistent',0]])assert.equal(refineGear(p,coins,uid,rank),null)
 assert.equal(socketGem(p,1000,a.uid,'ruby',null),null);assert.equal(JSON.stringify(p),before)
})
test('one socket unlocks at +5; replacement is paid and does not stack; reload preserves uid',()=>{
 const {p,a,b}=fixture();a.refine=5;let coins=1000,base=statsFor(p).damage
 assert.ok(gemQuote(a,'ruby'));let r=socketGem(p,coins,a.uid,'ruby',null);assert.ok(r);coins=r.coins;assert.equal(statsFor(p).damage,base+3)
 const before=JSON.stringify(p);assert.equal(socketGem(p,coins,a.uid,'emerald',null),null);assert.equal(socketGem(p,coins,a.uid,'ruby','ruby'),null);assert.equal(JSON.stringify(p),before)
 r=socketGem(p,coins,a.uid,'emerald','ruby');assert.ok(r);assert.equal(statsFor(p).damage,base);assert.equal(gemFor(a).stats.hp,15)
 const q=migrateProgress({valebrume:JSON.parse(JSON.stringify(p))});assert.equal(q.equipped.weapon,a.uid);assert.equal(q.bag.find(e=>e.uid===a.uid).gem,'emerald');assert.equal(gemFor(b),null);assert.deepEqual(statsFor(q),statsFor(p))
 equip(q,b.uid);assert.equal(statsFor(q).damage,base-5)
})
test('armor and accessory refinement are bounded and apply only while equipped',()=>{
 const {p}=fixture();const a=addItem(p,'forest_mail')[0],b=addItem(p,'arkane_seal')[0];a.refine=15;b.refine=15
 const s=statsFor(p);equip(p,a.uid);equip(p,b.uid);const q=statsFor(p)
 assert.equal(q.hp,s.hp+ITEMS.forest_mail.stats.hp+30+ITEMS.arkane_seal.stats.hp+15)
 assert.equal(q.defense,s.defense+ITEMS.forest_mail.stats.defense+7+ITEMS.arkane_seal.stats.defense)
 assert.equal(q.sp,s.sp+15);unequip(p,'armor');unequip(p,'accessory');assert.deepEqual(statsFor(p),s)
 assert.equal(refineLevel({refine:999}),15);assert.equal(refineLevel({refine:2.5}),0)
})
