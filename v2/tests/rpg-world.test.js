import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { WORLD_SPAWN, WORLD_NPCS, WORLD_CREATURES, isWorldWalkable, findWorldPath, worldStorageKey } from '../src/rpg-world.js'
import { worldHeading, WORLD_HEADINGS, worldSkill, worldLevel, worldLevelThreshold } from '../src/rpg-world-actors.js'
import { REGION_MAPS, worldPortalAt } from '../src/rpg-world-zones.js'
import { decodeRoSpr, decodeRoAct } from '../src/rpg-world-ro-assets.js'
import { cameraBasis, projectWorld, pickWorldGround } from '../src/rpg-world-3d.js'
import {SPAWN_CONFIG,BOSS_CONFIG,enterMap,tickPopulation,removeActor,bossWaves,resetBossCombat,chooseSpawn} from '../src/rpg-world-ecology.js'
import {CROPS,RECIPES,PLOTS,farmFor,farmerLevel,plant,water,harvest,craft,craftRarity,quantity} from '../src/rpg-world-crafting.js'
import {ITEMS,DROP_TABLES,MONSTERS,RARITIES,rollDrops,dropRate} from '../src/rpg-world-items.js'
import {CLASSES,nodesFor,migrateProgress,chooseClass,statsFor,damageFor,availablePoints,syncPoints,addItem,equip,unequip,unlockNode,assignSkill,selectedSkill,victory,collectDrop,revealed,sellItem} from '../src/rpg-world-progression.js'
import {revealPlan,forgeRevealHtml,finalReelsHtml,FORGE_REVEAL_MS} from '../src/rpg-world-forge-reveal.js'
const source = path => readFile(new URL(path, import.meta.url),'utf8')

test('Valebrume has a safe spawn, reachable NPCs and distinct creatures', () => {
  assert.equal(isWorldWalkable(WORLD_SPAWN.x,WORLD_SPAWN.y),true)
  assert.equal(WORLD_NPCS.length,3)
  assert.equal(WORLD_CREATURES.length,3)
  for(const npc of WORLD_NPCS)assert.ok(findWorldPath(WORLD_SPAWN,npc).length>0,npc.id)
  for(const mob of WORLD_CREATURES)assert.ok(findWorldPath(WORLD_SPAWN,mob).length>0,mob.id)
})
test('A* moves one tile at a time and never crosses obstacles', () => {
  for(const target of [{x:5,y:10},{x:17,y:14},{x:3,y:15}]) {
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
  assert.deepEqual(findWorldPath(WORLD_SPAWN,{x:3,y:16}),[]) // tree trunk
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
    // Modern creatures are species templates; coordinates belong to the actual spawned actors.
    const templates=id==='town'?WORLD_CREATURES:zone.creatures||[]
    const root={next:1,maps:{}},now=1000,map=enterMap(root,id,now,templates)
    tickPopulation(root,id,map,now,{templates,walkable:(x,y)=>isWorldWalkable(x,y,id),portals:zone.portals,player:zone.spawn,npcs:zone.npcs||[],rng:()=>.5})
    for(const [species,cfg] of Object.entries(SPAWN_CONFIG[id]||{})){
      const actors=map.actors.filter(a=>a.species===species)
      assert.equal(actors.length,cfg.min,id+' '+species+' population')
      for(const actor of actors)assert.ok(findWorldPath(zone.spawn,actor,id).length>0,id+' '+actor.id)
    }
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
  assert.match(rpg,/function savedTab\(\) \{ return 'ultimate' \}/)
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
  assert.match(world,/pendingHit=\{id:\+\+attackSequence,origin,dir,role:classKey,special,at:now\+210,range,/)
  assert.match(world,/resolveHit\(now\)/)
  assert.match(world,/\{\.\.\.old,region:player\.region/)
  assert.match(await source('../src/rpg-world-hud.js'),/data-world-journal/);assert.match(world,/hud.message\(message\)/)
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
test('all monsters have independent exact rates and a distinct signature',()=>{
 assert.deepEqual(Object.keys(DROP_TABLES).sort(),Object.keys(MONSTERS).sort())
 assert.equal(RARITIES.length,7)
 const signatures=new Set()
 for(const [id,table] of Object.entries(DROP_TABLES)){
  for(const d of table){assert.ok(ITEMS[d.id]);assert.ok(d.probability>0&&d.probability<=1);assert.ok(Number.isInteger(d.quantity))}
  const signature=table.find(d=>d.signature);assert.ok(signature,id);assert.ok(!signatures.has(signature.id));signatures.add(signature.id)
  assert.deepEqual(rollDrops(id,()=>.99999),table.filter(d=>d.probability===1).map(d=>({id:d.id,quantity:d.quantity})))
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

test('population starts at five and schedules independent random replacement positions and deadlines',()=>{
 const now=100000,root={next:1,maps:{}},map=enterMap(root,'town',now,WORLD_CREATURES)
 const rng=(()=>{let seed=43;return ()=>((seed=seed*16807%2147483647)/2147483647)})()
 const opt={templates:WORLD_CREATURES,walkable:(x,y)=>isWorldWalkable(x,y,'town'),portals:REGION_MAPS.town.portals,player:WORLD_SPAWN,npcs:WORLD_NPCS,rng}
 const wild=()=>map.actors.filter(a=>a.species==='slime'&&!a.summoned)
 tickPopulation(root,'town',map,now,opt);assert.equal(wild().length,5)
 const dead=wild().slice(0,2);for(const a of dead)removeActor(map,'town',a,now,rng)
 assert.equal(wild().length,3);assert.equal(map.pending.slime.length,2)
 const deadlines=map.pending.slime.map(a=>a.due).sort((a,b)=>a-b)
 assert.notEqual(...deadlines);assert.ok(deadlines.every(t=>t>=now+8000&&t<=now+20000))
 tickPopulation(root,'town',map,deadlines[0]-1,opt);assert.equal(wild().length,3)
 tickPopulation(root,'town',map,deadlines[0],opt);assert.equal(wild().length,4)
 const restored=JSON.parse(JSON.stringify(root)),ret=enterMap(restored,'town',deadlines[0],WORLD_CREATURES)
 assert.equal(ret.pending.slime.length,1);assert.equal(ret.actors.filter(a=>a.species==='slime').length,4)
 tickPopulation(restored,'town',ret,deadlines[1],opt);assert.equal(ret.actors.filter(a=>a.species==='slime').length,5)
 for(let t=now+70000;t<now+900000;t+=70000)tickPopulation(restored,'town',ret,t,opt)
 assert.ok(ret.actors.filter(a=>a.species==='slime').length<=8)
 assert.equal(new Set(ret.actors.map(a=>a.x+','+a.y)).size,ret.actors.length)
 assert.ok(ret.actors.every(a=>opt.walkable(a.x,a.y)&&Math.hypot(a.x-opt.player.x,a.y-opt.player.y)>1&&!opt.portals.some(p=>Math.hypot(a.x-p.x,a.y-p.y)<=2)))
 assert.equal(chooseSpawn([{x1:1,y1:1,x2:1,y2:1}],[],()=>false,[],opt.player,rng),null)
})
test('independent boss timers survive portal/reload and skip missed appearances; waves are one-shot',()=>{
 const root={next:1,maps:{}},now=5000,map=enterMap(root,'town',now,WORLD_CREATURES)
 const opt={templates:WORLD_CREATURES,walkable:(x,y)=>isWorldWalkable(x,y,'town'),portals:REGION_MAPS.town.portals,player:WORLD_SPAWN,npcs:WORLD_NPCS,rng:()=>.37}
 tickPopulation(root,'town',map,now,opt)
 tickPopulation(root,'town',map,now+1800000-1,opt);assert.equal(map.actors.filter(a=>a.eventBoss).length,0)
 tickPopulation(root,'town',map,now+1800000,opt);assert.equal(map.actors.filter(a=>a.species==='ancient').length,1)
 tickPopulation(root,'town',map,now+7200000,opt);assert.equal(map.actors.filter(a=>a.species==='king').length,1)
 const r=JSON.parse(JSON.stringify(root)),m=enterMap(r,'town',now+20000000,WORLD_CREATURES)
 tickPopulation(r,'town',m,now+20000000,opt);assert.equal(m.actors.filter(a=>a.eventBoss).length,2)
 const king=m.actors.find(a=>a.species==='king');king.hp=king.maxHp*.69
 const first=bossWaves(r,m,king,WORLD_CREATURES[0],opt);assert.equal(first.length,3)
 assert.equal(bossWaves(r,m,king,WORLD_CREATURES[0],opt).length,0)
 king.hp=king.maxHp*.34;assert.equal(bossWaves(r,m,king,WORLD_CREATURES[0],opt).length,4)
 assert.ok(m.actors.filter(a=>a.summoned).every(a=>a.reward===0&&a.coins===0))
 assert.equal(king.waves.length,2)
 const n=m.actors.filter(a=>a.species==='slime'&&!a.summoned).length
 removeActor(m,'town',king,now+20000000,opt.rng);assert.equal(m.actors.filter(a=>a.summoned).length,0);assert.equal(m.actors.filter(a=>a.species==='slime').length,n)
 tickPopulation(r,'town',m,now+20000001,opt);assert.equal(m.actors.filter(a=>a.species==='king').length,0)
})
test('farm maturity and level are saved without combat XP; harvesting is single use',()=>{
 const p=migrateProgress({xp:200});chooseClass(p,'mage');const f=farmFor(p);assert.equal(f.plots.length,3);assert.equal(quantity(p,'flax_seed'),3)
 assert.equal(plant(p,0,'root',0),false)
 for(let i=0;i<3;i++){assert.ok(plant(p,i,'flax',0));assert.equal(harvest(p,i,100000),false);assert.ok(water(p,i,1000));assert.equal(water(p,i,2000),false);assert.equal(harvest(p,i,60999),false)}
 const restored=migrateProgress({xp:200,valebrume:JSON.parse(JSON.stringify(p))})
 for(let i=0;i<3;i++){assert.ok(harvest(restored,i,61000));assert.equal(harvest(restored,i,61000),false)}
 assert.equal(restored.farm.xp,30);assert.equal(farmerLevel(restored.farm.xp),2);assert.equal(quantity(restored,'flax'),6);assert.equal(quantity(restored,'root_seed'),3);assert.equal(restored.earned,2)
 assert.ok(plant(restored,0,'root',62000));assert.ok(water(restored,0,62000));assert.ok(harvest(restored,0,362000));assert.equal(quantity(restored,'rune_root'),1)
})
test('forge weights total 100, resources consumed once, real equipped damage and rare results',()=>{
 const p=migrateProgress({xp:0});chooseClass(p,'warrior');farmFor(p)
 addItem(p,'gel',3);addItem(p,'flax',2)
 for(const r of Object.values(RECIPES))assert.ok(Math.abs(r.rates.reduce((a,b)=>a+b,0)-100)<1e-9)
 const prior=damageFor(p,0),result=craft(p,20,'sword',()=>.97);assert.equal(result.rarity,3);assert.equal(result.coins,10);assert.equal(quantity(p,'gel'),0);assert.equal(quantity(p,'flax'),0)
 assert.equal(craft(p,10,'sword',()=>0),null);assert.ok(equip(p,result.entry.uid));assert.ok(damageFor(p,0)>prior)
 const r=migrateProgress({valebrume:JSON.parse(JSON.stringify(p))});assert.equal(damageFor(r,0),damageFor(p,0));assert.equal(craft(r,10,'sword',()=>.999),null)
 assert.equal(craftRarity(RECIPES.sword,()=>.995),4)
 addItem(r,'king_core');addItem(r,'ancient_core');addItem(r,'rune_root')
 const unique=craft(r,50,'royal_sword',()=>.999);assert.equal(unique.rarity,6);assert.ok(equip(r,unique.entry.uid));assert.equal(statsFor(r).healOnHit,5)
})


test('forge reveal matches every single committed rarity and never rolls again',()=>{
 const expected=[['ore','anvil','flame'],['ore','anvil','green'],['ore','anvil','blue'],['anvil','violet','violet'],['gold','gold','gold'],['iris','iris','iris'],['king','king','king']]
 const jackpots=['','','','','PETIT JACKPOT','GROS JACKPOT','JACKPOT UNIQUE']
 let count=0
 for(const [rarity,roll] of [.2,.55,.8,.92,.97,.995,.999].entries()){
  const p=migrateProgress({});chooseClass(p,'warrior')
  addItem(p,'king_core');addItem(p,'ancient_core');addItem(p,'rune_root')
  const result=craft(p,30,'royal_sword',()=>{count++;return roll})
  assert.equal(result.rarity,rarity)
  const saved=JSON.parse(JSON.stringify(p)),plan=revealPlan(saved.lastForge)
  assert.equal(plan.rarity,rarity);assert.deepEqual(plan.symbols,expected[rarity]);assert.equal(plan.jackpot,jackpots[rarity])
  assert.equal(plan.item,ITEMS[result.entry.id])
  assert.equal(saved.bag.filter(e=>e.uid===plan.uid).length,1)
  assert.equal(result.coins,0);assert.equal(quantity(saved,'king_core'),0)
  assert.equal((forgeRevealHtml(saved.lastForge).match(/data-reel=/g)||[]).length,3)
  assert.match(forgeRevealHtml(saved.lastForge),/data-vb-skip/)
  assert.equal((finalReelsHtml(saved.lastForge).match(/data-stop=/g)||[]).length,3)
  assert.equal(craft(saved,0,'royal_sword',()=>{throw Error('unexpected reroll')}),null)
  assert.deepEqual(revealPlan(saved.lastForge).symbols,plan.symbols)
 }
 assert.equal(count,7);assert.equal(FORGE_REVEAL_MS,2550)
})


test('supplied monster atlas layout and animation clocks are valid',async()=>{
 const {MONSTER_SHEETS,MONSTER_ANIMATIONS,monsterFrame,monsterSheet}=await import('../src/rpg-world-monster-sprites.js')
 const {readFile}=await import('node:fs/promises')
 for(const [id,sheet] of Object.entries(MONSTER_SHEETS)){
  const png=await readFile(new URL('../public/valebrume/monsters/'+id+'.png',import.meta.url))
  assert.equal(png.readUInt32BE(16),sheet.cell[0]*6)
  assert.equal(png.readUInt32BE(20),sheet.cell[1]*5)
 }
 assert.deepEqual(Object.values(MONSTER_ANIMATIONS).map(a=>a.count),[4,6,4,1,3])
 assert.equal(monsterSheet('ancient'),'king')
 assert.deepEqual(monsterFrame({move:{}},475),{action:'move',frame:5})
 assert.deepEqual(monsterFrame({cast:{start:1000,impact:2000}},1750),{action:'attack',frame:3})
 assert.deepEqual(monsterFrame({hitAt:1000},1050),{action:'hurt',frame:0})
 assert.deepEqual(monsterFrame({deathAt:1000},1330),{action:'death',frame:2})
})


test('equipment appearances follow equipped instances only, preserving combat data and reload',async()=>{
 const {equipmentAppearance,appearanceKey,actorPose}=await import('../src/rpg-world-equipment.js')
 const p=migrateProgress({xp:200});chooseClass(p,'archer')
 const initial=equipmentAppearance(p),before=damageFor(p,200)
 assert.equal(initial.weapon,'bow-wood');assert.equal(initial.armor,null)
 const [bow]=addItem(p,'wolf_bow'),[coat]=addItem(p,'wolf_coat'),[rec]=addItem(p,'forge_bow_0')
 assert.deepEqual(equipmentAppearance(p),initial);assert.equal(damageFor(p,200),before)
 assert.ok(equip(p,bow.uid));assert.ok(equip(p,coat.uid))
 assert.deepEqual(equipmentAppearance(p),{weapon:'bow-moon',armor:'travel-coat',accessory:null})
 assert.ok(equip(p,rec.uid));assert.equal(equipmentAppearance(p).weapon,'bow-recurve')
 const restored=migrateProgress({xp:200,valebrume:JSON.parse(JSON.stringify(p))})
 assert.equal(appearanceKey(equipmentAppearance(restored)),appearanceKey(equipmentAppearance(p)))
 unequip(restored,'weapon');unequip(restored,'armor')
 assert.deepEqual(equipmentAppearance(restored),{weapon:null,armor:null,accessory:null})
 for(const i of Object.values(ITEMS))if(i.slot)assert.ok(i.visual)
 assert.notEqual(actorPose(0,1,'attack').handY,actorPose(0,2,'attack').handY)
 assert.notEqual(actorPose(0,1,'walk').handY,actorPose(0,3,'walk').handY)
})
test('transparent exported equipment atlas matches all editable source pixels',async()=>{
 const {CELL,PIECES,PALETTE,pixelAtlas}=await import('../src/rpg-world-equipment-art.js')
 const {readFile}=await import('node:fs/promises'),{inflateSync}=await import('node:zlib')
 const {width,height,data}=pixelAtlas(),png=await readFile(new URL('../public/valebrume/equipment/atlas.png',import.meta.url))
 assert.equal(png.readUInt32BE(16),width);assert.equal(png.readUInt32BE(20),height)
 const chunks={};for(let at=8;at<png.length;){const len=png.readUInt32BE(at),name=png.toString('ascii',at+4,at+8);(chunks[name]||=[]).push(png.subarray(at+8,at+8+len));at+=len+12}
 assert.equal(chunks.tRNS[0][0],0);assert.equal(chunks.PLTE[0].length,PALETTE.length*3)
 const raw=inflateSync(Buffer.concat(chunks.IDAT))
 for(let y=0;y<height;y++){assert.equal(raw[y*(width+1)],0);assert.deepEqual([...raw.subarray(y*(width+1)+1,(y+1)*(width+1))],[...data.subarray(y*width,(y+1)*width)])}
 for(const [i,name] of PIECES.entries()){let count=0;for(let y=0;y<CELL;y++)for(let x=0;x<CELL;x++)count+=Number(data[(Math.floor(i/4)*CELL+y)*width+i%4*CELL+x]!==0);assert.ok(count>10,name)}
})


test('quest journal mirrors existing quest state, counters, markers and exact rewards',async()=>{
 const {questView}=await import('../src/rpg-world-quests.js')
 const q={quest:0,kills:9,questStart:0}
 assert.equal(questView(q).marker,'!');assert.equal(questView(q).count,0)
 q.quest=1;q.questStart=9;q.kills=11
 assert.equal(questView(q).count,2);assert.equal(questView(q).marker,null)
 q.kills=12;assert.equal(questView(q).marker,'?')
 q.quest=2;assert.equal(questView(q).completed,true);assert.equal(questView(q).marker,null)
 assert.equal(questView(q).rewards,'100 XP · 40 or · 3 potions')
})
test('Archer and Warrior atlases match source pixels in all 144 poses per class and layer',async()=>{
 const {actorAtlas,actorPixels,newActorPose,ACTOR_ACTIONS}=await import('../src/rpg-world-actor-art.js')
 const {inflateSync}=await import('node:zlib')
 for(const role of ['archer','warrior'])for(const layer of ['body','near']){
  const {width,height,data}=actorAtlas(role,layer),png=await readFile(new URL('../public/valebrume/actors/'+role+'-'+layer+'.png',import.meta.url))
  assert.equal(png.readUInt32BE(16),width);assert.equal(png.readUInt32BE(20),height)
  const chunks={};for(let at=8;at<png.length;){const len=png.readUInt32BE(at),name=png.toString('ascii',at+4,at+8);(chunks[name]||=[]).push(png.subarray(at+8,at+8+len));at+=len+12}
  assert.equal(chunks.tRNS[0][0],0)
  const raw=inflateSync(Buffer.concat(chunks.IDAT))
  for(let y=0;y<height;y++)assert.deepEqual(raw.subarray(y*(width+1)+1,(y+1)*(width+1)),Buffer.from(data.subarray(y*width,(y+1)*width)))
 }
 for(let dir=0;dir<8;dir++)for(const [action,count] of ACTOR_ACTIONS)for(let step=0;step<count;step++){
  const a=actorPixels('archer',dir,step,action),w=actorPixels('warrior',dir,step,action)
  assert.notDeepEqual(a,w);assert.ok(a.some(x=>x));assert.ok(w.some(x=>x))
  assert.ok(a.subarray(76*64,77*64).some(Boolean));assert.ok(w.subarray(76*64,77*64).some(Boolean))
 }
 assert.notEqual(newActorPose('archer',0,0,'attack').handX,newActorPose('archer',0,1,'attack').handX)
 assert.notEqual(newActorPose('warrior',0,1,'attack').handY,newActorPose('warrior',0,2,'attack').handY)
})

test('inventory comparison uses the actual item bonus, including lost stats and empty slot',async()=>{
 const {inventoryComparison,materialUsage}=await import('../src/rpg-world-progression-ui.js')
 assert.deepEqual(inventoryComparison(ITEMS.wolf_bow,ITEMS.starter_bow),[{key:'damage',value:7,delta:4},{key:'range',value:.8,delta:.8}])
 assert.deepEqual(inventoryComparison(ITEMS.starter_bow,ITEMS.wolf_bow),[{key:'damage',value:3,delta:-4},{key:'range',value:0,delta:-.8}])
 assert.deepEqual(inventoryComparison(ITEMS.starter_bow,undefined),[{key:'damage',value:3,delta:null}])
 assert.match(materialUsage('flax'),/Arc de la Prairie/)
 assert.match(materialUsage('root_seed'),/Paysan niveau 2/)
 assert.match(materialUsage('stone'),/Aucune recette connue/)
})
