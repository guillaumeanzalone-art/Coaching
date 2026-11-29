import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PRAIRIE_WIDTH,PRAIRIE_HEIGHT,PRAIRIE_EXIT,PRAIRIE_LANDING,MAIN_ROAD,FORD_ROAD,ORCHARD_ROAD,PRAIRIE_HUNT,PRAIRIE_TREES,PRAIRIE_HILL_CELLS,prairieSurface,prairieRoadLength,prairieSectors,prairieSafe,prairieSectorKey,prairieSectorDecor,prairieSectorVisible} from '../src/rpg-world-prairie.js'
import {worldDimensions,findWorldPath,isWorldWalkable,WORLD_CREATURES,WORLD_NPCS} from '../src/rpg-world.js'
import {REGION_MAPS} from '../src/rpg-world-zones.js'
import {SPAWN_CONFIG,BOSS_CONFIG,enterMap,tickPopulation,spawnActor} from '../src/rpg-world-ecology.js'
import {movementSpeed,migrateProgress} from '../src/rpg-world-progression.js'
import {cameraBasis,projectWorld} from '../src/rpg-world-3d.js'
const point=([x,y])=>({x,y})
function walkLine(line){
 let dist=0,steps=0
 for(let i=1;i<line.length;i++){
  const a=point(line[i-1]),b=point(line[i]);assert.ok(isWorldWalkable(a.x,a.y),JSON.stringify(a));assert.ok(isWorldWalkable(b.x,b.y),JSON.stringify(b))
  const path=findWorldPath(a,b);assert.ok(path.length,'unreachable '+JSON.stringify(b))
  let prev=a;for(const p of path){dist+=Math.hypot(p.x-prev.x,p.y-prev.y);steps++;prev=p}
 }
 return {dist,steps,seconds:dist/movementSpeed(migrateProgress({}))}
}
test('single prairie, real main route and ford, return path, unchanged other maps and portal count',()=>{
 assert.deepEqual(worldDimensions('town'),{width:PRAIRIE_WIDTH,height:PRAIRIE_HEIGHT});assert.deepEqual(worldDimensions('forest'),{width:23,height:19})
 assert.equal(REGION_MAPS.town.portals.length,6);assert.deepEqual(REGION_MAPS.forest.portals.find(p=>p.to==='town').arrival,PRAIRIE_LANDING)
 const direct=walkLine(MAIN_ROAD),back=walkLine([...MAIN_ROAD].reverse()),ford=walkLine(FORD_ROAD),orchard=walkLine(ORCHARD_ROAD)
 assert.ok(direct.seconds>=120&&direct.seconds<=180,JSON.stringify(direct))
 assert.ok(Math.abs(back.dist-direct.dist)<1e-6)
 console.log('PRAIRIE route simulation',JSON.stringify({dimensions:[PRAIRIE_WIDTH,PRAIRIE_HEIGHT],direct,back,ford,orchard,roadLength:prairieRoadLength()}))
 assert.ok(isWorldWalkable(PRAIRIE_EXIT.x,PRAIRIE_EXIT.y))
 for(const p of REGION_MAPS.town.portals)assert.ok(findWorldPath({x:11,y:11},p).length,p.to)
 for(let y=1;y<PRAIRIE_HEIGHT-1;y++){const wet=Array.from({length:20},(_,i)=>273+i).filter(x=>prairieSurface(x,y)==='water');for(const x of wet)assert.equal(isWorldWalkable(x,y),false)}
 assert.equal(prairieSurface(282,54),'bridge');assert.equal(prairieSurface(282,92),'ford')
 for(const [x,y] of [...PRAIRIE_TREES,...PRAIRIE_HILL_CELLS])assert.equal(isWorldWalkable(x,y),false)
})
test('same camera scale everywhere; only bounded nearby sector windows',()=>{
 for(const [w,h] of [[1000,650],[390,550]]){
  const height=(x,z)=>{const c=cameraBasis(x,z,w,h,'town');return projectWorld(c,x,0,z).y-projectWorld(c,x,1.52,z).y}
  assert.ok(Math.abs(height(11,11)-height(282,54))<1e-8);assert.ok(Math.abs(height(11,11)-height(540,70))<1e-8)
 }
 const a=prairieSectors(11,11,27),b=prairieSectors(282,54,27),c=prairieSectors(542,70,27)
 assert.ok([a,b,c].every(z=>z.length<=25));assert.ok(!a.some(x=>b.some(y=>x.id===y.id)))
})
test('original population bounds, migration retains IDs HP and timers, bosses remote and no duplicate on reload',()=>{
 const root={next:1,maps:{}},now=1000,map=enterMap(root,'town',now,WORLD_CREATURES)
 const opt={templates:WORLD_CREATURES,walkable:isWorldWalkable,portals:REGION_MAPS.town.portals,player:{x:11,y:11},npcs:WORLD_NPCS,rng:()=>.37}
 const old=spawnActor(root,WORLD_CREATURES[0],{x:9,y:10});old.hp=17;map.actors.push(old);map.pending.slime.pop()
 const timers=JSON.stringify(map.bosses);tickPopulation(root,'town',map,now,opt)
 assert.equal(old.hp,17);assert.equal(JSON.stringify(map.bosses),timers);assert.equal(map.actors.filter(a=>a.species==='slime').length,5)
 assert.equal(SPAWN_CONFIG.town.slime.max,8);assert.equal(BOSS_CONFIG.ancient.interval,1800000);assert.equal(BOSS_CONFIG.king.interval,7200000)
 tickPopulation(root,'town',map,now+7200000,opt)
 for(const a of map.actors){const zones=PRAIRIE_HUNT[a.species];assert.ok(zones?.some(z=>a.x>=z.x1&&a.x<=z.x2&&a.y>=z.y1&&a.y<=z.y2),a.species);assert.ok(!prairieSafe(a.x,a.y),a.species)}
 const ids=map.actors.map(a=>a.id),saved=JSON.parse(JSON.stringify(root)),again=enterMap(saved,'town',now+7200000,WORLD_CREATURES)
 tickPopulation(saved,'town',again,now+7200000,opt);assert.deepEqual(again.actors.map(a=>a.id),ids)
})

test('sector index contains every tree exactly once and culling retains camera-visible ground',()=>{
 for(const [x,y] of PRAIRIE_TREES){const [sx,sy]=prairieSectorKey(x,y).split(',').map(Number);assert.equal(prairieSectorDecor(sx,sy).trees.filter(a=>a[0]===x&&a[1]===y).length,1)}
 for(const [w,h] of [[1000,650],[390,550]])for(const [x,z] of [[11,11],[282,54],[543,70]]){
  const c=cameraBasis(x,z,w,h,'town'),sectors=prairieSectors(x,z,27),visible=sectors.filter(s=>prairieSectorVisible(c,s.sx,s.sy))
  assert.ok(visible.length>0&&visible.length<sectors.length)
  for(let a=x-20;a<=x+20;a++)for(let b=z-20;b<=z+20;b++){const q=projectWorld(c,a,0,b);if(q.depth>.1&&q.depth<60&&q.x>=0&&q.x<=w&&q.y>=0&&q.y<=h){const [sx,sy]=prairieSectorKey(a,b).split(',').map(Number);assert.ok(prairieSectorVisible(c,sx,sy),'visible tile rejected')}}
  console.log('PRAIRIE visible sectors',w,x,z,visible.length,'/',sectors.length)
 }
})
