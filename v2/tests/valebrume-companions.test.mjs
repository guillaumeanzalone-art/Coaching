import test from 'node:test'
import assert from 'node:assert/strict'
import {companions,tame,tameRequirements,summonPet,mountPet,petVictory,petStats,petLevel,followPet} from '../src/rpg-world-companions.js'
function fixture(){return {classConfirmed:true,bag:[{id:'gel',quantity:8},{id:'fang',quantity:6},{id:'stone',quantity:8}],victories:{slime:5,wolf:8,golem:8}}}
test('taming requires actual victories and consumes materials once',()=>{
 const p=fixture();p.victories.slime=4;const before=JSON.stringify(p)
 assert.equal(tame(p,'slime'),false);assert.equal(JSON.stringify(p),before)
 p.victories.slime=5;assert.equal(tameRequirements(p,'slime').ready,true);assert.ok(tame(p,'slime'));assert.equal(tame(p,'slime'),false);assert.equal(p.bag.some(e=>e.id==='gel'),false);assert.deepEqual(petStats(p),{hp:3})
 assert.ok(tame(p,'wolf'));assert.ok(tame(p,'golem'));assert.equal(companions(p).active,'slime')
})
test('only active companion levels and contributes stats; wolf mount replaces its passive',()=>{
 const p=fixture();tame(p,'slime');tame(p,'wolf');assert.ok(summonPet(p,'wolf'));assert.equal(mountPet(p,true),false)
 for(let i=0;i<60;i++)petVictory(p)
 assert.equal(petLevel(companions(p).owned.wolf),5);assert.equal(companions(p).owned.wolf.xp,40);assert.equal(companions(p).owned.slime.xp,0);assert.deepEqual(petStats(p),{damage:5})
 assert.ok(mountPet(p,true));assert.deepEqual(petStats(p),{moveSpeed:.15})
 const saved=JSON.parse(JSON.stringify(p));assert.equal(companions(saved).mounted,true)
 assert.ok(summonPet(saved,'slime'));assert.equal(companions(saved).mounted,false);assert.deepEqual(petStats(saved),{hp:3});assert.ok(summonPet(saved,null));assert.deepEqual(petStats(saved),{})
})
test('invalid saved active and mount state cannot grant benefits',()=>{
 const p=fixture();p.companions={owned:{wolf:{xp:2},unknown:{xp:999}},active:'wolf',mounted:true};assert.equal(companions(p).mounted,false);assert.equal(companions(p).owned.unknown,undefined)
 assert.equal(summonPet(p,'golem'),false);assert.deepEqual(petStats(p),{damage:1});p.companions.active='unknown';assert.deepEqual(petStats(p),{})
})
test('following respects grid collisions and resets on region changes',()=>{
 const player={drawX:2,drawY:2,region:'town',aim:{x:-1,y:0}},walk=(x,y)=>x<=2
 let pet=null;for(let i=0;i<100;i++){pet=followPet(pet,player,walk,.05);assert.ok(Math.round(pet.x)<=2)}
 const next=followPet(pet,{...player,region:'forest',drawX:10,drawY:10},()=>true,.05)
 assert.equal(next.region,'forest');assert.ok(Math.hypot(next.x-10,next.y-10)<.4)
})
