import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { WORLD_SPAWN, WORLD_NPCS, WORLD_CREATURES, isWorldWalkable, findWorldPath, worldStorageKey } from '../src/rpg-world.js'
import { worldHeading, WORLD_HEADINGS, worldSkill, worldLevel, worldLevelThreshold } from '../src/rpg-world-actors.js'
import { REGION_MAPS, worldPortalAt } from '../src/rpg-world-zones.js'
import { decodeRoSpr, decodeRoAct } from '../src/rpg-world-ro-assets.js'
import { cameraBasis, projectWorld, pickWorldGround } from '../src/rpg-world-3d.js'
import {ITEMS,DROP_TABLES,MONSTERS,RARITIES,rollDrops,dropRate} from '../src/rpg-world-items.js'
import {CLASSES,nodesFor,migrateProgress,chooseClass,statsFor,damageFor,availablePoints,syncPoints,addItem,equip,unequip,unlockNode,assignSkill,selectedSkill,victory,collectDrop,revealed,sellItem} from '../src/rpg-world-progression.js'
const source = path => readFile(new URL(path, import.meta.url),'utf8')

test('Valebrume has a safe spawn, reachable NPCs and distinct creatures', () => {
  assert.equal(isWorldWalkable(WORLD_SPAWN.x,WORLD_SPAWN.y),true)
  assert.equal(WORLD_NPCS.length,3)
  assert.equal(WORLD_CREATURES.length,3)
  for(const npc of WORLD_NPCS)assert.ok(findWorldPath(WORLD_SPAWN,npc).length>0,npc.id)
  for(const mob of WORLD_CREATURES)assert.ok(findWorldPath(WORLD_SPAWN,mob).length>0,mob.id)
})
test('A* moves one tile at a time and never crosses obstacles', () => {
  for(const target of [{x:5,y:10},{x:17,y:14},{x:3,y:16}]) {
    const path=findWorldPath(WORLD_SPAWN,target)
    assert.ok(path.length>0)
    let prev=WORLD_SPAWN
    for(const step of path) {
      assert.equal(isWorldWalkable(step.x,step.y),true)
      const dx=Math.abs(prev.x-step.x),dy=Math.abs(prev.y-step.y)
      assert.equal(Math.max(dx,dy),1)
      if(dx&&dy){assert.equal(isWorldWalkable(prev.x,step.y),true);assert.equal(isWorldWalkable(step.x,prev.y),true)}
      prev=step
    }
    assert.deepEqual(prev,target)
  }
  assert.deepEqual(findWorldPath(WORLD_SPAWN,{x:7,y:5}),[])
  assert.deepEqual(findWorldPath(WORLD_SPAWN,{x:-1,y:11}),[])
  assert.deepEqual(findWorldPath(WORLD_SPAWN,WORLD_SPAWN),[])
})
test('world profile saves remain local and namespaced', async () => {
  assert.notEqual(worldStorageKey('killian'),worldStorageKey('guillaume'))
  assert.ok(worldStorageKey('a b').includes('%20'))
  const world=await source('../src/rpg-world.js')
  assert.doesNotMatch(world,/from ['"]\.\/supabase/)
  assert.doesNotMatch(world,/supabase\.(?:rpc|from|auth)/)
})
test('RPG exposes only two game modes and the leaderboard', async () => {
  const rpg=await source('../src/rpg.js')
  assert.match(rpg,/mountRpgWorld/)
  assert.match(rpg,/data-rpg-tab="world"/)
  assert.match(rpg,/data-rpg-tab="clicker"/)
  assert.match(rpg,/data-rpg-tab="leaderboard"/)
  assert.doesNotMatch(rpg,/data-rpg-tab="(?:progression|equipment|cases|collection)"/)
  assert.match(rpg,/disposeWorld\?\.\(\)/)
})

test('eight-direction walking includes direct diagonals and all facings', () => {
  assert.deepEqual(findWorldPath({x:11,y:11},{x:13,y:13}),[{x:12,y:12},{x:13,y:13}])
  const headings=new Set([[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]].map(([x,y])=>worldHeading(x,y)))
  assert.equal(headings.size,WORLD_HEADINGS.length)
})
test('every connected region has walkable arrivals, reachable portals and monsters', () => {
  for (const [id,zone] of Object.entries(REGION_MAPS)) {
    assert.equal(isWorldWalkable(zone.spawn.x,zone.spawn.y,id),true)
    for(const p of zone.portals) {
      assert.ok(findWorldPath(zone.spawn,p,id).length>0,id+' '+p.label)
      assert.equal(worldPortalAt(id,p.x,p.y),p)
      assert.equal(isWorldWalkable(p.arrival.x,p.arrival.y,p.to),true)
    }
    for(const m of zone.creatures||[])assert.ok(findWorldPath(zone.spawn,m,id).length>0,m.id)
    for(const n of zone.npcs||[])assert.ok(findWorldPath(zone.spawn,n,id).length>0,n.id)
  }
  assert.ok(REGION_MAPS.ruins.creatures.some(c=>c.boss))
})
test('class skill costs, cooldowns and progression are distinct and deterministic', () => {
  assert.equal(new Set(['warrior','archer','mage'].map(c=>worldSkill(c).name)).size,3)
  assert.ok(worldSkill('archer').range>worldSkill('warrior').range)
  for(const c of ['warrior','archer','mage']) {
    assert.ok(worldSkill(c).cost>0)
    assert.ok(worldSkill(c).cooldown>=2000)
  }
  for(let level=1;level<=20;level++)assert.equal(worldLevel(worldLevelThreshold(level)),level)
})

test('clicker is accessible only as its own mode, Valebrume opens directly without any asset import', async () => {
  const [main,rpg,world,scene]=await Promise.all([source('../src/main.js'),source('../src/rpg.js'),source('../src/rpg-world.js'),source('../src/rpg-world-3d.js')])
  assert.doesNotMatch(main,/mountIdleGame|renderIdleGameScreen/)
  assert.match(rpg,/renderRpgCombatLauncher/)
  assert.match(rpg,/startRpgCombat/)
  assert.doesNotMatch(world,/data-world-combats|onOpenCombats|data-world-assets|data-ro-import|drawRoActor|drawRoTexture/)
  assert.match(rpg,/function savedTab\(\) \{ return 'world' \}/)
  assert.match(world,/createWorld3D/)
  assert.match(scene,/getContext\('webgl'/)
  assert.match(scene,/gl\.enable\(gl\.DEPTH_TEST\)/)
  assert.match(scene,/discard/)
  assert.match(scene,/groundAtlas/)
  assert.doesNotMatch(world,/function diamond/)
})
test('perspective camera projects and raycasts the same ground position on phone and desktop',()=>{
  for(const [width,height] of [[390,580],[1280,750]]) {
    const camera=cameraBasis(11,11,width,height)
    for(const [x,z] of [[11,11],[12,9],[9,10],[12,12],[10.3,11.8]]) {
      const screen=projectWorld(camera,x,0,z),hit=pickWorldGround(camera,screen.x,screen.y)
      assert.ok(screen.depth>0)
      assert.ok(Math.abs(hit.x-x)<1e-8)
      assert.ok(Math.abs(hit.y-z)<1e-8)
    }
    const near=projectWorld(camera,12,0,12),far=projectWorld(camera,10,0,10)
    assert.ok(near.depth<far.depth)
  }
})
test('village tree blocks its cell but the character can walk around it on either side',()=>{
  assert.equal(isWorldWalkable(13,10),false)
  assert.equal(isWorldWalkable(8,12),false)
  const p=findWorldPath({x:9,y:13},{x:7,y:11})
  assert.ok(p.length>=3)
  assert.deepEqual(p.at(-1),{x:7,y:11})
  assert.ok(p.every(c=>isWorldWalkable(c.x,c.y)))
})
test('decode indexed RO SPR 2.1 with RLE, transparent palette index, and strict bounds',()=>{
  const a=new Uint8Array(8+6+4+1024)
  a.set([83,80,1,2,1,0,0,0,2,0,2,0,4,0,0,2,1,2])
  a[a.length-1024+4]=255
  const spr=decodeRoSpr(a.buffer)
  assert.equal(spr.indexed,1)
  assert.deepEqual([...spr.frames[0].data],[0,0,1,2])
  assert.equal(spr.palette[4],255)
  assert.throws(()=>decodeRoSpr(a.buffer.slice(0,20)))
})
test('decode layered ACT 2.5 with frame timing, scale and coordinates',()=>{
  const a=new ArrayBuffer(16+4+32+4+44+4+4+4+4),v=new DataView(a);let p=0
  const u8=n=>{v.setUint8(p,n);p++},u16=n=>{v.setUint16(p,n,true);p+=2},u32=n=>{v.setUint32(p,n,true);p+=4},i32=n=>{v.setInt32(p,n,true);p+=4},f32=n=>{v.setFloat32(p,n,true);p+=4}
  u8(65);u8(67);u8(5);u8(2);u16(1);p+=10
  u32(1);p+=32;u32(1);i32(5);i32(-7);i32(0);i32(1)
  u8(255);u8(255);u8(255);u8(200);f32(1);f32(1.5);i32(0);i32(0);i32(10);i32(20)
  i32(-1);i32(0);i32(0);f32(4)
  const actions=decodeRoAct(a)
  assert.equal(actions[0].delay,100)
  assert.equal(actions[0].frames[0][0].y,-7)
  assert.equal(actions[0].frames[0][0].sy,1.5)
  assert.equal(actions[0].frames[0][0].mirror,true)
  assert.throws(()=>decodeRoAct(a.slice(0,20)))
})


test('new plaza fence matches collision grid and the well has a reachable approach',()=>{
  for(const x of [11,12,13])assert.equal(isWorldWalkable(x,10),false)
  const path=findWorldPath(WORLD_SPAWN,{x:14,y:9})
  assert.ok(path.length>=3)
  assert.deepEqual(path.at(-1),{x:14,y:9})
  assert.ok(path.every(p=>isWorldWalkable(p.x,p.y)))
  assert.ok(path.some(p=>p.x>=14||p.x<=10))
})
test('three-quarter camera tilt is reduced, destination projects into the desktop view',()=>{
  const c=cameraBasis(11,11,1000,630)
  const angle=Math.atan2(Math.abs(c.forward[1]),Math.hypot(c.forward[0],c.forward[2]))*180/Math.PI
  assert.ok(angle>25&&angle<38)
  const p=projectWorld(c,14,0,9)
  assert.ok(p.x>0&&p.x<1000&&p.y>0&&p.y<630)
})
test('impact clock and movement marker are present, and old saves preserve extra fields',async()=>{
  const world=await source('../src/rpg-world.js')
  assert.match(world,/function routeTo\(point\)/)
  assert.match(world,/destination=goal/)
  assert.match(world,/pendingHit=\{mobId:mob\.id,special,at:now\+210,range,/)
  assert.match(world,/resolveHit\(now\)/)
  assert.match(world,/\{\.\.\.old,region:player\.region/)
  assert.match(world,/data-world-journal/)
})

test('Valebrume class confirmation is locked and starter Archer has ranged Tir précis',()=>{
 const p=migrateProgress({xp:0})
 assert.equal(p.classConfirmed,false)
 assert.equal(chooseClass(p,'archer'),true)
 assert.equal(chooseClass(p,'mage'),false)
 assert.equal(statsFor(p).range,4)
 assert.equal(selectedSkill(p).name,'Tir précis')
 assert.equal(selectedSkill(p).range,5)
 assert.equal(p.bag[0].id,'starter_bow')
 assert.ok(p.equipped.weapon)
})
test('legacy warrior choice preserves inventory and credits existing levels exactly once',()=>{
 const save={xp:450,hp:82,coins:70,quest:1,class:'warrior',inventory:[{id:'starter_sword',uid:'old',quantity:1},{id:'gel',quantity:5}],equipped:{weapon:'old'}}
 const p=migrateProgress(save)
 assert.equal(availablePoints(p),3)
 assert.equal(chooseClass(p,'mage'),true)
 assert.ok(p.bag.some(x=>x.uid==='old'))
 assert.equal(p.bag.find(x=>x.id==='gel').quantity,5)
 assert.notEqual(p.equipped.weapon,'old')
 assert.equal(equip(p,'old'),false)
 assert.equal(unlockNode(p,'m_frost'),false)
 assert.equal(unlockNode(p,'m_mana'),true)
 assert.equal(unlockNode(p,'m_frost'),true)
 assert.equal(assignSkill(p,'m_frost'),true)
 const restored=migrateProgress({...save,valebrume:JSON.parse(JSON.stringify(p))})
 assert.equal(restored.classConfirmed,true)
 assert.equal(availablePoints(restored),1)
 assert.equal(statsFor(restored).sp,110)
 assert.equal(selectedSkill(restored).slow,3000)
 syncPoints(restored,450);assert.equal(availablePoints(restored),1)
 syncPoints(restored,800);assert.equal(availablePoints(restored),2)
})
test('all nine monsters have independent exact rates and a distinct signature',()=>{
 assert.deepEqual(Object.keys(DROP_TABLES).sort(),Object.keys(MONSTERS).sort())
 assert.equal(RARITIES.length,7)
 const signatures=new Set()
 for(const [id,table] of Object.entries(DROP_TABLES)){
  for(const d of table){assert.ok(ITEMS[d.id]);assert.ok(d.probability>0&&d.probability<1);assert.ok(Number.isInteger(d.quantity))}
  const signature=table.find(d=>d.signature);assert.ok(signature,id);assert.ok(!signatures.has(signature.id));signatures.add(signature.id)
  assert.deepEqual(rollDrops(id,()=>.99999),[])
  assert.equal(rollDrops(id,()=>0).length,table.length)
 }
 assert.equal(dropRate(DROP_TABLES.wolf[0]),'35 %')
 assert.equal(dropRate(DROP_TABLES.slime[2]),'0,2 %')
 const rolls=[.5,.99,.001,.99];assert.deepEqual(rollDrops('slime',()=>rolls.shift()),[{id:'gel',quantity:1},{id:'moss_heart',quantity:1}])
})
test('bestiary unlock on kill, individual monster/item reveal only on pickup, survives sale and reload',()=>{
 const p=migrateProgress();chooseClass(p,'warrior')
 victory(p,'slime');assert.equal(p.victories.slime,1)
 assert.equal(revealed(p,'slime','gel'),false)
 addItem(p,'gel',3);assert.equal(revealed(p,'slime','gel'),false)
 assert.equal(collectDrop(p,'wolf',{id:'gel',quantity:1}),false)
 assert.equal(collectDrop(p,'slime',{id:'gel',quantity:1}),true)
 assert.equal(revealed(p,'slime','gel'),true)
 assert.equal(revealed(p,'slime','moss_heart'),false)
 assert.equal(revealed(p,'wolf','gel'),false)
 assert.equal(sellItem(p,'gel'),2)
 const next=migrateProgress({valebrume:JSON.parse(JSON.stringify(p))})
 assert.equal(revealed(next,'slime','gel'),true)
 assert.equal(next.bag.find(e=>e.id==='gel').quantity,3)
})
test('equipment modifies real damage, defense and unique effects; items stack only if not equipment',()=>{
 const p=migrateProgress();chooseClass(p,'archer')
 const before=damageFor(p,0)
 assert.equal(unequip(p,'weapon'),true)
 assert.equal(damageFor(p,0),before-3)
 const [bow]=addItem(p,'wolf_bow',2)
 assert.equal(p.bag.filter(x=>x.id==='wolf_bow').length,2)
 assert.equal(equip(p,bow.uid),true)
 assert.equal(damageFor(p,0),before+4)
 assert.equal(statsFor(p).range,4.8)
 const [heart]=addItem(p,'moss_heart')
 equip(p,heart.uid);assert.equal(statsFor(p).healOnHit,2)
 unequip(p,'accessory');assert.equal(statsFor(p).healOnHit,0)
 addItem(p,'fang',2);addItem(p,'fang',3);assert.equal(p.bag.find(e=>e.id==='fang').quantity,5)
})
test('all trees have two branches of two nodes with live passives and assignable abilities',()=>{
 for(const id of Object.keys(CLASSES)){
  const p=migrateProgress({xp:800});chooseClass(p,id)
  for(const branch of CLASSES[id].branches){
   const [first,second]=branch.nodes;assert.equal(unlockNode(p,second.id),false)
   assert.equal(unlockNode(p,first.id),true);assert.equal(unlockNode(p,second.id),true)
   if(second.ability){assert.equal(assignSkill(p,second.id),true);assert.equal(selectedSkill(p).name,second.ability.name)}
  }
  assert.equal(availablePoints(p),0)
 }
})
