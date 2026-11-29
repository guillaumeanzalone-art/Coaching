import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {CAREERS,CAREER_BY_ID,careerFor,careerAvailable,initialCareer,evolveCareer} from '../src/rpg-world-careers.js'
import {migrateProgress,chooseClass,unlockNode,statsFor,availablePoints,addItem} from '../src/rpg-world-progression.js'
test('32 exact supplied class designs and complete graph',async()=>{
 assert.equal(CAREERS.length,32)
 const metadata=JSON.parse(await readFile(new URL('../public/valebrume/classes/classes.json',import.meta.url)))
 assert.deepEqual(metadata.classes.map(c=>[c.id,c.nom,c.rang]),CAREERS.map(c=>[c.id,c.name,c.rank]))
 assert.deepEqual(metadata.evolutions,CAREERS.filter(c=>c.parent).map(c=>[c.parent,c.id]))
 for(const c of CAREERS)for(const v of ['a','b']){const png=await readFile(new URL('../public/valebrume/classes/'+c.id+'/'+v+'.png',import.meta.url));assert.equal(png.readUInt32BE(16),48);assert.equal(png.readUInt32BE(20),64)}
})
test('all seven starting choices and all specializations preserve existing combat stats and equipment',()=>{
 for(const c of CAREERS.filter(c=>c.rank===1)){
  const p=migrateProgress({});assert.ok(initialCareer(p,c.id,chooseClass));assert.equal(careerFor(p).id,c.id)
  assert.equal(p.classId,c.role);p.earned=49;const snapshot=JSON.stringify({...p,careerId:undefined}),before=statsFor(p)
  for(const branch of CAREERS.filter(n=>n.parent===c.id)){
   const clone=structuredClone(p);assert.equal(careerAvailable(clone,branch.id,39),false);assert.ok(evolveCareer(clone,branch.id,40,chooseClass))
   const advanced=CAREERS.find(n=>n.parent===branch.id);assert.equal(evolveCareer(clone,advanced.id,49,chooseClass),false);assert.ok(evolveCareer(clone,advanced.id,50,chooseClass))
   assert.deepEqual(statsFor(clone),before);assert.equal(JSON.stringify({...clone,careerId:undefined}),snapshot)
   assert.equal(careerFor(migrateProgress({valebrume:clone})).id,advanced.id)
  }
 }
})
test('novice progression, level gates, no points lost or reset, legacy role retained',()=>{
 const p=migrateProgress({});assert.ok(initialCareer(p,'novice',chooseClass));p.earned=24;assert.equal(unlockNode(p,'w_guard'),false)
 assert.equal(evolveCareer(p,'metier_1',9,chooseClass),false);addItem(p,'gel',4)
 const n=structuredClone(p);assert.ok(evolveCareer(n,'super_novice',25,chooseClass));assert.equal(availablePoints(n),24)
 assert.ok(evolveCareer(p,'metier_1',10,chooseClass));assert.equal(p.classId,'mage');assert.equal(availablePoints(p),24);assert.ok(p.bag.some(e=>e.id==='gel'&&e.quantity===4))
 assert.ok(p.bag.some(e=>e.id==='starter_sword'));assert.ok(p.bag.some(e=>e.id==='starter_staff'&&e.uid===p.equipped.weapon))
 const old=migrateProgress({valebrume:{classId:'archer',classConfirmed:true,nodes:['a_range'],earned:8}})
 assert.equal(careerFor(old).id,'metier_4');assert.equal(availablePoints(old),7)
 assert.equal(evolveCareer(old,'branche_0_0',50,chooseClass),false)
})
