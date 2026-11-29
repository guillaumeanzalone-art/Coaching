import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {inflateSync} from 'node:zlib'
import {TOWN_TREES,TREE_MODELS,townTree,crownBlocks,canopyObstructs,TOWN_CAMERA} from '../src/rpg-world-town-art.js'
import {npcAtlas,npcPixels,NPC_IDS,NPC_PALETTE} from '../src/rpg-world-npc-art.js'
import {cameraBasis,projectWorld,pickWorldGround} from '../src/rpg-world-3d.js'
import {isWorldWalkable,findWorldPath,WORLD_NPCS,WORLD_SPAWN} from '../src/rpg-world.js'
import {REGION_MAPS} from '../src/rpg-world-zones.js'
test('three branching silhouettes, collision only at trunk cells, clear routes to original portals',()=>{
 assert.equal(Object.keys(TREE_MODELS).length,3)
 for(const [x,z,kind] of TOWN_TREES){
  const model=townTree(x,z,kind)
  assert.ok(model.paths.length>=3);assert.ok(model.paths[0][0][3]>model.paths[0].at(-1)[3])
  assert.equal(isWorldWalkable(x,z),false)
  assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>isWorldWalkable(x+a,z+b)))
 }
 for(const p of REGION_MAPS.town.portals){assert.equal(isWorldWalkable(p.x,p.y),true);assert.ok(findWorldPath(WORLD_SPAWN,p).length)}
 assert.deepEqual(REGION_MAPS.town.portals.filter(p=>['forest','home','farm'].includes(p.to)).map(p=>[p.x,p.y,p.to]),[[543,70,'forest'],[16,8,'home'],[18,8,'farm']])
 assert.deepEqual(WORLD_NPCS.map(n=>[n.id,n.x,n.y]),[['guide',12,7],['forge',17,9],['merchant',9,12]])
})
test('town camera wider than previous and ground picking reversible, other regions unchanged',()=>{
 for(const [w,h] of [[1000,650],[390,550],[320,450]]){
  const c=cameraBasis(11,11,w,h,'town'),old=cameraBasis(11,11,w,h,'forest')
  assert.ok(c.tan>old.tan);assert.ok(c.eye[1]>old.eye[1])
  for(const [x,z] of [[11,11],[10,12],[13,9]]){const p=projectWorld(c,x,0,z),q=pickWorldGround(c,p.x,p.y);assert.ok(Math.abs(q.x-x)<1e-8&&Math.abs(q.y-z)<1e-8)}
 }
 assert.equal(TOWN_CAMERA.lead,1.05)
})
test('ray intersections fade only relevant crowns and release when target leaves',()=>{
 const crown={center:[0,2,0],radii:[1,1,1]}
 assert.equal(crownBlocks([4,5,4],[-1,1,-1],crown),true)
 assert.equal(canopyObstructs([4,5,4],[[4,0,4]],[crown]),false)
 assert.equal(canopyObstructs([4,5,4],[[-1,1,-1]],[crown,{center:[20,2,20],radii:[1,1,1]}]),true)
})
test('NPC silhouettes and PNGs are distinct, transparent and grounded',async()=>{
 const masks=new Set()
 for(const id of NPC_IDS){
  const data=npcPixels(id);masks.add([...data].map(x=>+!!x).join(''));assert.ok(data.subarray(76*64,77*64).some(Boolean))
  const png=await readFile(new URL('../public/valebrume/npcs/'+id+'.png',import.meta.url)),chunks={}
  assert.equal(png.readUInt32BE(16),64);assert.equal(png.readUInt32BE(20),80)
  for(let at=8;at<png.length;){const len=png.readUInt32BE(at),name=png.toString('ascii',at+4,at+8);(chunks[name]||=[]).push(png.subarray(at+8,at+8+len));at+=len+12}
  assert.equal(chunks.tRNS[0][0],0);assert.equal(chunks.PLTE[0].length,NPC_PALETTE.length*3)
  const raw=inflateSync(Buffer.concat(chunks.IDAT));for(let y=0;y<80;y++)assert.deepEqual(raw.subarray(y*65+1,(y+1)*65),Buffer.from(data.subarray(y*64,(y+1)*64)))
 }
 assert.equal(masks.size,3);assert.equal(npcAtlas().width,192)
})
