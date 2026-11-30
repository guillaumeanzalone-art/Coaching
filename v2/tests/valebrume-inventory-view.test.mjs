import test from 'node:test'
import assert from 'node:assert/strict'
import {sortBag,equipmentProjection,rotatePreview} from '../src/rpg-world-inventory-view.js'
const catalogue={bow:{name:'Arc des Mousses',rarity:6,slot:'weapon'},sword:{name:'Épée',rarity:2,slot:'weapon'},gel:{name:'Gel',rarity:0}}
const entries=[{id:'gel',quantity:6},{id:'sword',uid:'s'},{id:'bow',uid:'b'}]
test('search ignores accents and case; sorts do not mutate saved order',()=>{
 const snapshot=JSON.stringify(entries)
 assert.deepEqual(sortBag(entries,catalogue,{search:'EPEE'}),[entries[1]])
 assert.deepEqual(sortBag(entries,catalogue,{sort:'rarity'}),[entries[2],entries[1],entries[0]])
 assert.deepEqual(sortBag(entries,catalogue,{sort:'name'}),[entries[2],entries[1],entries[0]])
 assert.equal(sortBag(entries,catalogue,{sort:'quantity'})[0],entries[0])
 assert.equal(JSON.stringify(entries),snapshot)
})
test('equipment projection replaces only candidate slot on a copy',()=>{
 const p={bag:entries,equipped:{weapon:'s',armor:'coat'}},snapshot=JSON.stringify(p)
 const stats=x=>({damage:x.equipped.weapon==='b'?24:20,range:x.equipped.weapon==='b'?4.8:4,defense:3})
 assert.deepEqual(equipmentProjection(p,entries[2],catalogue,()=>true,stats),[{key:'damage',before:20,after:24,delta:4},{key:'range',before:4,after:4.8,delta:.8}])
 assert.equal(equipmentProjection(p,entries[2],catalogue,()=>false,stats),null)
 assert.equal(equipmentProjection(p,entries[0],catalogue,()=>true,stats),null)
 assert.equal(JSON.stringify(p),snapshot)
})
test('avatar preview wraps eight directions',()=>{
 assert.equal(rotatePreview(0,-1),7);assert.equal(rotatePreview(7,1),0)
 assert.deepEqual(Array.from({length:8},(_,i)=>rotatePreview(0,i)),[0,1,2,3,4,5,6,7])
})
